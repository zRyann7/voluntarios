import { createFileRoute } from "@tanstack/react-router";
import { RecordsView } from "@/features/workspace/components/workspace-views";
import { pageHead } from "@/lib/route-head";
export const Route = createFileRoute("/voluntarios")({
  head: () =>
    pageHead(
      "Voluntários",
      "Cadastre e acompanhe pessoas, habilidades e disponibilidade no Conecta Voluntários.",
    ),
  component: Volunteers,
});
function Volunteers() {
  return <RecordsView kind="volunteers" />;
}
