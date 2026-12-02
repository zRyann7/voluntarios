import { z } from "zod";
export const statuses = ["Pendente", "Confirmada", "Concluída", "Cancelada"] as const;
export const volunteerSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome completo.").max(100),
  email: z.string().trim().email("Informe um e-mail válido.").max(255),
  phone: z
    .string()
    .trim()
    .min(8, "Informe um telefone válido.")
    .max(25)
    .regex(/^[\d\s()+-]+$/, "Use apenas números e símbolos de telefone."),
  skills: z.string().trim().max(500),
  availability: z.string().trim().max(500),
});
export const activitySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da atividade.").max(150),
  description: z.string().trim().max(2000),
  date: z.iso.date("Informe uma data válida."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe um horário válido."),
  location: z.string().trim().min(2, "Informe o local.").max(200),
  capacity: z.coerce.number().int().min(1, "Informe ao menos uma vaga.").max(10000),
});
export const enrollmentSchema = z.object({
  volunteer_id: z.uuid("Selecione um voluntário."),
  activity_id: z.uuid("Selecione uma atividade."),
  status: z.enum(statuses),
});
export const saveSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("volunteers"), id: z.uuid().optional(), values: volunteerSchema }),
  z.object({ kind: z.literal("activities"), id: z.uuid().optional(), values: activitySchema }),
  z.object({ kind: z.literal("enrollments"), id: z.uuid().optional(), values: enrollmentSchema }),
]);
export const deleteSchema = z.object({
  kind: z.enum(["volunteers", "activities", "enrollments"]),
  id: z.uuid(),
});
export type Volunteer = z.infer<typeof volunteerSchema> & { id: string; created_at: string };
export type Activity = z.infer<typeof activitySchema> & { id: string; created_at: string };
export type Enrollment = z.infer<typeof enrollmentSchema> & { id: string; created_at: string };
export type Dataset = {
  volunteers: Volunteer[];
  activities: Activity[];
  enrollments: Enrollment[];
};
export const datasetSchema = z.object({
  volunteers: z.array(volunteerSchema.extend({ id: z.string(), created_at: z.string() })),
  activities: z.array(activitySchema.extend({ id: z.string(), created_at: z.string() })),
  enrollments: z.array(
    z.object({
      id: z.string(),
      volunteer_id: z.string(),
      activity_id: z.string(),
      status: z.enum(statuses),
      created_at: z.string(),
    }),
  ),
});
export function summarize(data: Dataset) {
  return {
    volunteers: data.volunteers.length,
    activities: data.activities.length,
    enrollments: data.enrollments.length,
    pending: data.enrollments.filter((e) => e.status === "Pendente").length,
    confirmed: data.enrollments.filter((e) => e.status === "Confirmada").length,
    completed: data.enrollments.filter((e) => e.status === "Concluída").length,
    cancelled: data.enrollments.filter((e) => e.status === "Cancelada").length,
  };
}
