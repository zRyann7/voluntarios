import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/workspace/components/workspace-views";
import { pageHead } from "@/lib/route-head";
import { queryOptions } from "@tanstack/react-query";
import { getExamples } from "@/features/workspace/data/volunteer.functions";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Dashboard",
      "Acompanhe voluntários, atividades sociais e inscrições no Conecta Voluntários.",
    ),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(
      queryOptions({ queryKey: ["examples"], queryFn: () => getExamples(), staleTime: Infinity }),
    ),
  component: Dashboard,
});
