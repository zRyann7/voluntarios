import { useState, useEffect, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { saveRecord, getOptions } from "@/features/workspace/data/volunteer.functions";
import { saveSchema, statuses } from "@/features/workspace/data/volunteer-schemas";
import { useWorkspace } from "@/app/providers/workspace-provider";
export type RecordKind = "volunteers" | "activities" | "enrollments";
export type EditableRecord = { id: string; [key: string]: unknown };
const labels = { volunteers: "voluntário", activities: "atividade", enrollments: "inscrição" };
export function RecordForm({
  kind,
  record,
  onClose,
}: {
  kind: RecordKind;
  record: EditableRecord | null;
  onClose: () => void;
}) {
  const { refresh } = useWorkspace();
  const qc = useQueryClient();
  const save = useServerFn(saveRecord);
  const optionsFn = useServerFn(getOptions);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [options, setOptions] = useState<{
    volunteers: { id: string; name: string }[];
    activities: { id: string; name: string }[];
  }>({ volunteers: [], activities: [] });
  const [term, setTerm] = useState("");
  useEffect(() => {
    if (kind !== "enrollments") return;
    const timeout = setTimeout(() => {
      void optionsFn({ data: { term } })
        .then(setOptions)
        .catch(() => setError("Não foi possível carregar as opções."));
    }, 250);
    return () => clearTimeout(timeout);
  }, [kind, term, optionsFn]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const raw = Object.fromEntries(form.entries());
    const parsed = saveSchema.safeParse({
      kind,
      ...(record ? { id: record.id } : {}),
      values: raw,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Confira os campos.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await save({ data: parsed.data });
      await refresh();
      toast.success(
        kind === "enrollments" && !record
          ? "Inscrição salva. A coordenação foi notificada."
          : "Registro salvo com sucesso.",
      );
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  function field(name: string, label: string, type = "text", required = true) {
    return (
      <label className="field-label">
        {label}
        <input
          className="field-input"
          name={name}
          type={type}
          required={required}
          maxLength={name === "email" ? 255 : name === "phone" ? 25 : 200}
          defaultValue={String(record?.[name] ?? "")}
        />
      </label>
    );
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {record ? "Editar" : "Cadastrar"} {labels[kind]}
          </DialogTitle>
          <DialogDescription>Informações do cadastro</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {kind === "volunteers" && (
            <>
              {field("name", "Nome completo")}
              {field("email", "E-mail", "email")}
              {field("phone", "Telefone", "tel")}
              {field("skills", "Habilidades", "text", false)}
              {field("availability", "Disponibilidade", "text", false)}
            </>
          )}
          {kind === "activities" && (
            <>
              {field("name", "Nome da atividade")}
              <label className="field-label">
                Descrição
                <textarea
                  className="field-input"
                  name="description"
                  maxLength={2000}
                  defaultValue={String(record?.["description"] ?? "")}
                />
              </label>
              <div className="grid grid-cols-2 gap-4">
                {field("date", "Data", "date")}
                {field("time", "Horário", "time")}
              </div>
              {field("location", "Local")}
              <label className="field-label">
                Quantidade de vagas
                <input
                  name="capacity"
                  className="field-input"
                  type="number"
                  min={1}
                  max={10000}
                  required
                  defaultValue={Number(record?.["capacity"] ?? 20)}
                />
              </label>
            </>
          )}
          {kind === "enrollments" && (
            <>
              <label className="field-label">
                Buscar opções
                <input
                  className="field-input"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Nome do voluntário ou atividade"
                  maxLength={100}
                />
              </label>
              <label className="field-label">
                Voluntário
                <select
                  name="volunteer_id"
                  className="field-input"
                  required
                  defaultValue={String(record?.["volunteer_id"] ?? "")}
                >
                  <option value="">Selecione um voluntário</option>
                  {options.volunteers.map((v) => (
                    <option value={v.id} key={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Atividade
                <select
                  name="activity_id"
                  className="field-input"
                  required
                  defaultValue={String(record?.["activity_id"] ?? "")}
                >
                  <option value="">Selecione uma atividade</option>
                  {options.activities.map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Status
                <select
                  name="status"
                  className="field-input"
                  defaultValue={String(record?.["status"] ?? "Pendente")}
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          {record && (
            <p className="text-xs text-muted-foreground">
              Data do cadastro: {new Date(String(record["created_at"])).toLocaleDateString("pt-BR")}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando…" : "Salvar cadastro"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
