import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { saveSchema, deleteSchema, datasetSchema, statuses } from "./volunteer-schemas";
import type { Database } from "@/integrations/supabase/types";

export const getExamples = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Não foi possível conectar ao sistema.");
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data, error } = await db.from("example_datasets").select("data").eq("id", 1).single();
  if (error) throw new Error("Não foi possível carregar os exemplos.");
  return datasetSchema.parse(data.data);
});

export const getWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ page: z.number().int().min(0).max(10000).default(0) }))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const from = data.page * 100;
    const [v, a, e, vc, ac, ec, pc, cc, dc, xc, events] = await Promise.all([
      db
        .from("volunteers")
        .select("id,name,email,phone,skills,availability,created_at")
        .order("created_at", { ascending: false })
        .range(from, from + 99),
      db
        .from("activities")
        .select("id,name,description,date,time,location,capacity,created_at")
        .order("created_at", { ascending: false })
        .range(from, from + 99),
      db
        .from("enrollments")
        .select("id,volunteer_id,activity_id,status,created_at,volunteers(name),activities(name)")
        .order("created_at", { ascending: false })
        .range(from, from + 99),
      db.from("volunteers").select("id", { count: "exact", head: true }),
      db.from("activities").select("id", { count: "exact", head: true }),
      db.from("enrollments").select("id", { count: "exact", head: true }),
      db.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "Pendente"),
      db
        .from("enrollments")
        .select("id", { count: "exact", head: true })
        .eq("status", "Confirmada"),
      db.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "Concluída"),
      db.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "Cancelada"),
      db
        .from("integration_events")
        .select("id", { count: "exact", head: true })
        .eq("delivery_status", "pending"),
    ]);
    if ([v, a, e, vc, ac, ec, pc, cc, dc, xc, events].some((r) => r.error))
      throw new Error("Não foi possível carregar seus registros. Tente novamente.");
    return {
      volunteers: v.data ?? [],
      activities: (a.data ?? []).map((a) => ({ ...a, time: a.time.slice(0, 5) })),
      enrollments: (e.data ?? []).map((r) => ({
        ...r,
        status: (statuses as readonly string[]).includes(r.status)
          ? (r.status as (typeof statuses)[number])
          : ("Pendente" as const),
      })),
      counts: {
        volunteers: vc.count ?? 0,
        activities: ac.count ?? 0,
        enrollments: ec.count ?? 0,
        pending: pc.count ?? 0,
        confirmed: cc.count ?? 0,
        completed: dc.count ?? 0,
        cancelled: xc.count ?? 0,
      },
      pendingEvents: events.count ?? 0,
    };
  });

export const saveRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(saveSchema)
  .handler(async ({ context, data }) => {
    const db = context.supabase;

    if (data.kind === "enrollments" && data.values.status !== "Cancelada") {
      const [{ data: activity, error: actErr }, { count, error: cntErr }] = await Promise.all([
        db.from("activities").select("capacity").eq("id", data.values.activity_id).single(),
        db
          .from("enrollments")
          .select("id", { count: "exact", head: true })
          .eq("activity_id", data.values.activity_id)
          .neq("status", "Cancelada")
          .neq("id", data.id ?? "00000000-0000-0000-0000-000000000000"),
      ]);

      if (actErr || cntErr || !activity) {
        throw new Error("Não foi possível verificar as vagas da atividade.");
      }
      if ((count ?? 0) >= activity.capacity) {
        throw new Error("Esta atividade já atingiu o limite máximo de vagas.");
      }
    }

    const query =
      data.kind === "volunteers"
        ? data.id
          ? db.from("volunteers").update(data.values).eq("id", data.id)
          : db.from("volunteers").insert({ ...data.values, user_id: context.userId })
        : data.kind === "activities"
          ? data.id
            ? db.from("activities").update(data.values).eq("id", data.id)
            : db.from("activities").insert({ ...data.values, user_id: context.userId })
          : data.id
            ? db.from("enrollments").update(data.values).eq("id", data.id)
            : db.from("enrollments").insert({ ...data.values, user_id: context.userId });
    const { data: record, error } = await query.select("id").single();
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Este voluntário já está inscrito nesta atividade."
          : "Não foi possível salvar. Confira os campos e tente novamente.",
      );
    return { id: record.id };
  });

export const deleteRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(deleteSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from(data.kind).delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir este registro.");
    return { ok: true };
  });

export const getOptions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ term: z.string().trim().max(100).default("") }))
  .handler(async ({ context, data }) => {
    const term = data.term.replace(/[%_\\]/g, "");
    const [v, a] = await Promise.all([
      context.supabase
        .from("volunteers")
        .select("id,name")
        .ilike("name", `%${term}%`)
        .order("name")
        .limit(200),
      context.supabase
        .from("activities")
        .select("id,name")
        .ilike("name", `%${term}%`)
        .order("name")
        .limit(200),
    ]);
    if (v.error || a.error) throw new Error("Não foi possível carregar as opções.");
    return { volunteers: v.data ?? [], activities: a.data ?? [] };
  });

export const getNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [list, unread] = await Promise.all([
      context.supabase
        .from("coordinator_notifications")
        .select("id,title,message,read_at,created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase
        .from("coordinator_notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null),
    ]);
    if (list.error || unread.error) throw new Error("Não foi possível carregar as notificações.");
    return { items: list.data ?? [], unread: unread.count ?? 0 };
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("coordinator_notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null);
    if (error) throw new Error("Não foi possível atualizar as notificações.");
    return { ok: true };
  });
