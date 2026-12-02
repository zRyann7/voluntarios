import { createFileRoute } from "@tanstack/react-router";
import { RecordsView } from "@/features/workspace/components/workspace-views";
import { pageHead } from "@/lib/route-head";
export const Route = createFileRoute("/inscricoes")({
  head: () =>
    pageHead(
      "Inscrições",
      "Gerencie inscrições pendentes, confirmadas, concluídas e canceladas no Conecta Voluntários.",
    ),
  component: Enrollments,
});
function Enrollments() {
  return <RecordsView kind="enrollments" />;
}
