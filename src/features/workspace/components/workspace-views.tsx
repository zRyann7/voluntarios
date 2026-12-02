import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Users,
  CalendarDays,
  Clock,
  CheckCheck,
  ArrowUpRight,
  ArrowRight,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Download,
  Search,
  Leaf,
  BookOpen,
  HeartHandshake,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import community from "@/assets/community-volunteers.png.asset.json";
import { useWorkspace } from "@/app/providers/workspace-provider";
import { CreateAction } from "@/components/actions/create-action";
import { deleteRecord } from "@/features/workspace/data/volunteer.functions";
import type { RecordKind, EditableRecord } from "@/features/records/components/record-form";
import type { Activity } from "@/features/workspace/data/volunteer-schemas";
const date = (value: string) =>
  new Date(value.length === 10 ? value + "T12:00:00" : value).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("");
export function Heading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="page-heading">{title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
export function Stats() {
  const { counts } = useWorkspace();
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {[
        {
          label: "Total de voluntários",
          value: counts.volunteers,
          icon: Users,
          color: "bg-blue-soft text-blue",
          detail: "Pessoas que fazem a diferença",
        },
        {
          label: "Total de atividades",
          value: counts.activities,
          icon: CalendarDays,
          color: "bg-success-soft text-primary",
          detail: "Oportunidades de transformação",
        },
        {
          label: "Inscrições pendentes",
          value: counts.pending,
          icon: Clock,
          color: "bg-warning-soft text-warning",
          detail: "Aguardando confirmação",
        },
        {
          label: "Inscrições confirmadas",
          value: counts.confirmed,
          icon: CheckCheck,
          color: "bg-blue-soft text-blue",
          detail: "Tudo pronto para participar",
        },
      ].map((s) => (
        <div className="stat-card" key={s.label}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">{s.label}</span>
            <div className={`stat-icon ${s.color}`}>
              <s.icon size={20} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold">{s.value.toLocaleString("pt-BR")}</p>
          <p className="mt-3 text-[10px] text-muted-foreground">{s.detail}</p>
        </div>
      ))}
    </div>
  );
}
export function EnrollmentTable({ limit }: { limit?: number }) {
  const { data } = useWorkspace();
  const rows = limit ? data.enrollments.slice(0, limit) : data.enrollments;
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Voluntário</th>
            <th>Atividade</th>
            <th>Data da inscrição</th>
            <th>Status</th>
            {!limit && <th>Ações</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const embedded = e as typeof e & {
              volunteers?: { name: string } | null;
              activities?: { name: string } | null;
            };
            const name =
              embedded.volunteers?.name ??
              data.volunteers.find((v) => v.id === e.volunteer_id)?.name ??
              "Voluntário";
            return (
              <tr key={e.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="avatar-initial">{initials(name)}</div>
                    <span className="font-semibold whitespace-nowrap">{name}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap">
                  {embedded.activities?.name ??
                    data.activities.find((a) => a.id === e.activity_id)?.name ??
                    "Atividade"}
                </td>
                <td className="whitespace-nowrap text-muted-foreground">{date(e.created_at)}</td>
                <td>
                  <span className={`status status-${e.status}`}>{e.status}</span>
                </td>
                {!limit && (
                  <td>
                    <div className="flex">
                      <CreateAction
                        kind="enrollments"
                        label="Editar inscrição"
                        record={{ ...e }}
                        iconOnly
                      />
                      <DeleteAction kind="enrollments" record={{ ...e }} />
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <div className="empty-state">Nenhuma inscrição encontrada.</div>}
    </div>
  );
}
function DeleteAction({ kind, record }: { kind: RecordKind; record: EditableRecord }) {
  const { isDemo, refresh } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const remove = useServerFn(deleteRecord);
  async function confirm() {
    setBusy(true);
    try {
      await remove({ data: { kind, id: record.id } });
      await refresh();
      setOpen(false);
      toast.success("Registro excluído.");
    } catch {
      toast.error("Não foi possível excluir.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        title="Excluir registro"
        onClick={() => {
          if (isDemo) {
            toast("Os exemplos não podem ser excluídos.");
            return;
          }
          setOpen(true);
        }}
      >
        <Trash2 size={14} />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Excluir este registro?</DialogTitle>
          <DialogDescription>
            Esta ação não pode ser desfeita. As inscrições relacionadas também serão excluídas.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirm} disabled={busy}>
              {busy ? "Excluindo…" : "Excluir"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
function ActivityCard({
  activity,
  index = 0,
  editable = false,
}: {
  activity: Activity;
  index?: number;
  editable?: boolean;
}) {
  const { data } = useWorkspace();
  const [detail, setDetail] = useState(false);
  const icons = [HeartHandshake, Leaf, BookOpen];
  const Icon = icons[index % 3] ?? HeartHandshake;
  const enrolled = data.enrollments.filter(
    (e) => e.activity_id === activity.id && e.status !== "Cancelada",
  ).length;
  return (
    <>
      <article className="activity-card">
        <div className="activity-cover">
          {index % 3 === 0 ? (
            <img src={community.url} alt="Voluntários preparando doações" />
          ) : (
            <div
              className={`flex h-full items-center justify-center ${index % 3 === 1 ? "bg-success-soft text-primary" : "bg-blue-soft text-blue"}`}
            >
              <Icon size={46} strokeWidth={1} />
            </div>
          )}
          <span className="date-tag">{date(activity.date)}</span>
        </div>
        <div className="p-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <h3 className="text-[13px] font-bold leading-5">{activity.name}</h3>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              title="Ver atividade"
              onClick={() => setDetail(true)}
            >
              <ArrowUpRight size={14} />
            </Button>
          </div>
          <p className="mb-2 flex items-center gap-2 text-[10px] text-muted-foreground">
            <MapPin size={12} />
            {activity.location}
          </p>
          <p className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <Clock size={12} />
            {activity.time}h
          </p>
          <div className="mt-4 flex justify-between border-t border-border pt-3 text-[10px]">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Users size={12} />
              {activity.capacity} vagas
            </span>
            <span className="text-primary">{enrolled} inscrições nesta página</span>
          </div>
          {editable && (
            <div className="mt-3 flex justify-end">
              <CreateAction
                kind="activities"
                label="Editar atividade"
                record={{ ...activity }}
                iconOnly
              />
              <DeleteAction kind="activities" record={{ ...activity }} />
            </div>
          )}
        </div>
      </article>
      <Dialog open={detail} onOpenChange={setDetail}>
        <DialogContent>
          <DialogTitle>{activity.name}</DialogTitle>
          <DialogDescription>{activity.description || "Sem descrição."}</DialogDescription>
          <p className="text-sm">
            {date(activity.date)} · {activity.time}h
          </p>
          <p className="text-sm text-muted-foreground">
            {activity.location} · {activity.capacity} vagas
          </p>
          <CreateAction kind="enrollments" label="Nova inscrição" />
        </DialogContent>
      </Dialog>
    </>
  );
}
function ProgressOverview() {
  const { counts } = useWorkspace();
  const total = counts.enrollments;
  const entries = [
    { name: "Confirmadas", value: counts.confirmed, color: "bg-primary", text: "text-primary" },
    { name: "Pendentes", value: counts.pending, color: "bg-warning", text: "text-warning" },
    { name: "Concluídas", value: counts.completed, color: "bg-blue", text: "text-blue" },
    {
      name: "Canceladas",
      value: counts.cancelled,
      color: "bg-muted-foreground",
      text: "text-muted-foreground",
    },
  ];
  return (
    <div>
      <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-muted">
        {entries.map((e) => (
          <div
            key={e.name}
            className={e.color}
            style={{ width: `${total ? (e.value / total) * 100 : 0}%` }}
          />
        ))}
      </div>
      <div className="mt-6 space-y-5">
        {entries.map((e) => (
          <div className="flex justify-between text-xs" key={e.name}>
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className={`h-2 w-2 rounded-full ${e.color}`} />
              {e.name}
            </span>
            <span className="font-semibold">
              {e.value}
              <span className="ml-3 text-[10px] font-normal text-muted-foreground">
                {total ? Math.round((e.value / total) * 100) : 0}%
              </span>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-2 border-t border-border pt-4 text-[10px] text-muted-foreground">
        <ClipboardList size={14} />
        {total} inscrições no total
      </div>
    </div>
  );
}
function MonthlyChart() {
  const { data, isDemo } = useWorkspace();
  const now = new Date();
  const months = Array.from(
    { length: 6 },
    (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1),
  );
  const values = months.map((m) => ({
    v: data.volunteers.filter((v) => {
      const d = new Date(v.created_at);
      return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear();
    }).length,
    e: data.enrollments.filter((e) => {
      const d = new Date(e.created_at);
      return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear();
    }).length,
  }));
  const max = Math.max(1, ...values.flatMap((v) => [v.v, v.e]));
  return (
    <>
      <div className="mt-3 flex gap-4 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-primary" />
          Voluntários
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-blue-soft" />
          Inscrições
        </span>
        <span className="ml-auto">{isDemo ? "Exemplos" : "Página atual"}</span>
      </div>
      <div className="chart-columns chart-grid">
        {values.map((v, i) => (
          <div className="chart-group" key={i} title={`${v.v} voluntários · ${v.e} inscrições`}>
            <div className="chart-bar" style={{ height: `${(v.v / max) * 100}%` }} />
            <div className="chart-bar alt" style={{ height: `${(v.e / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-around text-[10px] text-muted-foreground">
        {months.map((m) => (
          <span key={m.toISOString()}>
            {m.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}
          </span>
        ))}
      </div>
    </>
  );
}
export function Dashboard() {
  const { data, error, loading, isDemo } = useWorkspace();
  return (
    <>
      <Heading
        title="Dashboard"
        subtitle="Uma visão do impacto que estamos construindo juntos."
        action={<CreateAction kind="volunteers" label="Novo voluntário" />}
      />
      {error && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {error.message}
        </p>
      )}
      <Stats />
      <section className="community-feature mt-6">
        <img src={community.url} alt="Equipe de voluntários organizando doações de alimentos" />
        <div className="feature-copy">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest">
            Pequenas ações. Grandes mudanças.
          </div>
          <h2 className="text-2xl font-bold leading-8">
            O próximo impacto começa
            <br className="mobile-hide" /> com uma conexão.
          </h2>
          <p className="mt-2 text-xs leading-5 opacity-90">
            Pessoas, oportunidades e um propósito em comum.
          </p>
          <Button asChild variant="secondary" size="sm" className="mt-4">
            <Link to="/atividades">
              Explorar atividades
              <ArrowRight size={13} />
            </Link>
          </Button>
        </div>
      </section>
      <div className="mt-7 grid gap-7 xl:grid-cols-[1.7fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">Atividades recentes</h2>
            <Link
              to="/atividades"
              className="flex items-center gap-1 text-[11px] font-semibold text-primary"
            >
              Ver todas
              <ArrowRight size={12} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {data.activities.slice(0, 3).map((a, i) => (
              <ActivityCard key={a.id} activity={a} index={i} />
            ))}
          </div>
          {!data.activities.length && (
            <div className="empty-state">
              {loading ? "Carregando atividades…" : "Nenhuma atividade cadastrada."}
            </div>
          )}
        </section>
        <section className="border-l border-border pl-0 xl:pl-7">
          <h2 className="section-title">Acompanhamento de inscrições</h2>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Cada etapa, um passo para transformar.
          </p>
          <ProgressOverview />
        </section>
      </div>
      <div className="mt-8 grid gap-7 xl:grid-cols-[1.7fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">Inscrições recentes</h2>
            <Link
              to="/inscricoes"
              className="flex items-center gap-1 text-[11px] font-semibold text-primary"
            >
              Ver todas
              <ArrowRight size={12} />
            </Link>
          </div>
          <div className="overflow-hidden rounded-lg border border-border bg-background">
            <EnrollmentTable limit={4} />
          </div>
        </section>
        <section className="border-l border-border pl-0 xl:pl-7">
          <h2 className="section-title">Participação nos últimos meses</h2>
          <MonthlyChart />
        </section>
      </div>
      <p className="mt-7 text-[10px] text-muted-foreground">
        {isDemo
          ? "Todos os indicadores acima correspondem exclusivamente aos dados de exemplo."
          : "Indicadores totais atualizados a partir dos seus registros."}
      </p>
    </>
  );
}
export function RecordsView({ kind }: { kind: RecordKind }) {
  const { data, counts, page, setPage, isDemo, loading, error } = useWorkspace();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Todos");
  const names = { volunteers: "Voluntários", activities: "Atividades", enrollments: "Inscrições" };
  const records = data[kind];
  const filtered = records.filter(
    (r) =>
      ("name" in r ? r.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) : true) &&
      ("status" in r ? status === "Todos" || r.status === status : true),
  );
  return (
    <>
      <Heading
        title={names[kind]}
        subtitle={
          {
            volunteers: "Pessoas que compartilham o propósito de transformar.",
            activities: "Organize oportunidades e mobilize boas ações.",
            enrollments: "Acompanhe cada participação, do início à conclusão.",
          }[kind]
        }
        action={
          <CreateAction
            kind={kind}
            label={
              {
                volunteers: "Novo voluntário",
                activities: "Nova atividade",
                enrollments: "Nova inscrição",
              }[kind]
            }
          />
        }
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <label className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
          <input
            className="field-input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
            placeholder={`Buscar ${names[kind].toLowerCase()}`}
            aria-label={`Buscar ${names[kind].toLowerCase()}`}
          />
        </label>
        {kind === "enrollments" && (
          <select
            className="field-input w-auto"
            aria-label="Filtrar status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["Todos", "Pendente", "Confirmada", "Concluída", "Cancelada"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <span className="text-xs text-muted-foreground">
          {counts[kind]} registros {isDemo ? "de exemplo" : ""}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error.message}
        </p>
      )}
      {kind === "volunteers" && (
        <div className="overflow-x-auto rounded-lg border border-border bg-background">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nome completo</th>
                <th>Contato</th>
                <th>Habilidades</th>
                <th>Disponibilidade</th>
                <th>Cadastro</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.volunteers
                .filter((v) => v.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
                .map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="avatar-initial">{initials(v.name)}</div>
                        <span className="whitespace-nowrap font-semibold">{v.name}</span>
                      </div>
                    </td>
                    <td>
                      <p>{v.email}</p>
                      <p className="mt-1 text-muted-foreground">{v.phone}</p>
                    </td>
                    <td>{v.skills || "—"}</td>
                    <td>{v.availability || "—"}</td>
                    <td className="whitespace-nowrap">{date(v.created_at)}</td>
                    <td>
                      <div className="flex">
                        <CreateAction
                          kind={kind}
                          label="Editar voluntário"
                          record={{ ...v }}
                          iconOnly
                        />
                        <DeleteAction kind={kind} record={{ ...v }} />
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      {kind === "activities" && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.activities
            .filter((a) => a.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
            .map((a, i) => (
              <ActivityCard activity={a} index={i} editable key={a.id} />
            ))}
        </div>
      )}
      {kind === "enrollments" && <FilteredEnrollments search={search} status={status} />}
      {(!filtered.length || loading) && (
        <div className="empty-state">
          {loading ? "Carregando registros…" : "Nenhum registro encontrado."}
        </div>
      )}
      {!isDemo && (
        <div className="mt-6 flex items-center justify-end gap-3 text-xs text-muted-foreground">
          <span>Página {page + 1} · até 100 registros por página</span>
          <Button
            variant="outline"
            size="icon"
            title="Página anterior"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="Próxima página"
            disabled={(page + 1) * 100 >= counts[kind]}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </>
  );
}
function FilteredEnrollments({ search, status }: { search: string; status: string }) {
  const { data } = useWorkspace();
  const rows = data.enrollments.filter((e) => {
    const row = e as typeof e & {
      volunteers?: { name: string } | null;
      activities?: { name: string } | null;
    };
    const name =
      row.volunteers?.name ?? data.volunteers.find((v) => v.id === e.volunteer_id)?.name ?? "";
    const activity =
      row.activities?.name ?? data.activities.find((a) => a.id === e.activity_id)?.name ?? "";
    return (
      (status === "Todos" || e.status === status) &&
      (name + " " + activity).toLocaleLowerCase().includes(search.toLocaleLowerCase())
    );
  });
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-background">
      <table className="data-table">
        <thead>
          <tr>
            <th>Voluntário</th>
            <th>Atividade</th>
            <th>Data da inscrição</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const row = e as typeof e & {
              volunteers?: { name: string } | null;
              activities?: { name: string } | null;
            };
            return (
              <tr key={e.id}>
                <td className="font-semibold">
                  {row.volunteers?.name ??
                    data.volunteers.find((v) => v.id === e.volunteer_id)?.name}
                </td>
                <td>
                  {row.activities?.name ??
                    data.activities.find((a) => a.id === e.activity_id)?.name}
                </td>
                <td>{date(e.created_at)}</td>
                <td>
                  <span className={`status status-${e.status}`}>{e.status}</span>
                </td>
                <td>
                  <div className="flex">
                    <CreateAction
                      kind="enrollments"
                      label="Editar inscrição"
                      record={{ ...e }}
                      iconOnly
                    />
                    <DeleteAction kind="enrollments" record={{ ...e }} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
export function Reports() {
  const { counts, pendingEvents, isDemo, data } = useWorkspace();
  function download() {
    const rows = [
      ["Indicador", "Quantidade"],
      ["Voluntários", counts.volunteers],
      ["Atividades", counts.activities],
      ["Inscrições", counts.enrollments],
      ["Pendentes", counts.pending],
      ["Confirmadas", counts.confirmed],
      ["Concluídas", counts.completed],
      ["Canceladas", counts.cancelled],
    ];
    const blob = new Blob(["\uFEFF" + rows.map((r) => r.join(";")).join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conecta-relatorio${isDemo ? "-exemplos" : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <Heading
        title="Relatórios"
        subtitle="Transforme participação em uma visão clara do seu impacto."
        action={
          <Button variant="outline" onClick={download}>
            <Download size={16} />
            Exportar indicadores
          </Button>
        }
      />
      <Stats />
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="section-title">Situação das inscrições</h2>
          <ProgressOverview />
        </section>
        <section>
          <h2 className="section-title">Participação nos últimos meses</h2>
          <MonthlyChart />
        </section>
      </div>
      <section className="mt-9 border-t border-border pt-7">
        <h2 className="section-title">Automação de novas inscrições</h2>
        <div className="mt-4 flex items-center gap-3">
          <div className="stat-icon bg-blue-soft text-blue">
            <ArrowUpRight />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {isDemo ? "Integração preparada" : `${pendingEvents} eventos aguardando integração`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Make · Não conectado</p>
          </div>
        </div>
      </section>
      <p className="mt-8 text-xs text-muted-foreground">
        {isDemo
          ? "Relatório demonstrativo. Nenhum exemplo é contabilizado como registro real."
          : `Totais da sua conta. Gráfico com registros da página atual (${data.enrollments.length} inscrições).`}
      </p>
    </>
  );
}
