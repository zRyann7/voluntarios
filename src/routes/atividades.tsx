import { createFileRoute } from "@tanstack/react-router";
import { RecordsView } from "@/features/workspace/components/workspace-views";
import { pageHead } from "@/lib/route-head";
export const Route = createFileRoute("/atividades")({
  head: () =>
    pageHead(
      "Atividades",
      "Organize atividades sociais, datas, locais e vagas no Conecta Voluntários.",
    ),
  component: Activities,
});
function Activities() {
  return <RecordsView kind="activities" />;
}
