import { describe, it, expect } from "vitest";
import {
  volunteerSchema,
  activitySchema,
  enrollmentSchema,
  summarize,
} from "@/features/workspace/data/volunteer-schemas";
describe("Regras do voluntariado", () => {
  it("aceita exatamente os quatro status solicitados", () => {
    const base = {
      volunteer_id: "00000000-0000-4000-8000-000000000001",
      activity_id: "00000000-0000-4000-8000-000000000002",
    };
    for (const status of ["Pendente", "Confirmada", "Concluída", "Cancelada"])
      expect(enrollmentSchema.safeParse({ ...base, status }).success).toBe(true);
    expect(enrollmentSchema.safeParse({ ...base, status: "Aprovada" }).success).toBe(false);
  });
  it("rejeita e-mail inválido no cadastro", () => {
    expect(
      volunteerSchema.safeParse({
        name: "Ana Oliveira",
        email: "invalido",
        phone: "11999990101",
        skills: "",
        availability: "",
      }).success,
    ).toBe(false);
  });
  it("exige quantidade positiva e inteira de vagas", () => {
    const base = {
      name: "Mutirão",
      description: "",
      date: "2026-12-05",
      time: "09:00",
      location: "Centro Comunitário",
    };
    expect(activitySchema.safeParse({ ...base, capacity: 0 }).success).toBe(false);
    expect(activitySchema.safeParse({ ...base, capacity: 1.5 }).success).toBe(false);
    expect(activitySchema.safeParse({ ...base, capacity: 20 }).success).toBe(true);
  });
  it("dashboard separa inscrições pendentes e confirmadas", () => {
    const counts = summarize({
      volunteers: [],
      activities: [],
      enrollments: [
        { id: "1", volunteer_id: "a", activity_id: "b", status: "Pendente", created_at: "" },
        { id: "2", volunteer_id: "a", activity_id: "b", status: "Confirmada", created_at: "" },
        { id: "3", volunteer_id: "a", activity_id: "b", status: "Cancelada", created_at: "" },
      ],
    });
    expect(counts.pending).toBe(1);
    expect(counts.confirmed).toBe(1);
    expect(counts.enrollments).toBe(3);
  });
});
