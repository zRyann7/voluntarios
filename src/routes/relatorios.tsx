import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/features/workspace/components/workspace-views";
import { pageHead } from "@/lib/route-head";
export const Route = createFileRoute("/relatorios")({
  head: () =>
    pageHead(
      "Relatórios",
      "Consulte e exporte indicadores de voluntariado, atividades e inscrições.",
    ),
  component: Reports,
});
