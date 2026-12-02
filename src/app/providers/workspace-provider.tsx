import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getWorkspace, getExamples } from "@/features/workspace/data/volunteer.functions";
import { summarize, type Dataset } from "@/features/workspace/data/volunteer-schemas";
const empty: Dataset = { volunteers: [], activities: [], enrollments: [] };
function useWorkspaceValue() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      setUser(session?.user ?? null);
      setReady(true);
      setDemo(false);
      setPage(0);
      if (event === "SIGNED_OUT") queryClient.removeQueries({ queryKey: ["workspace"] });
      else void queryClient.invalidateQueries({ queryKey: ["workspace"] });
      void router.invalidate();
    });
    return () => subscription.unsubscribe();
  }, [queryClient, router]);
  const examples = useQuery({
    queryKey: ["examples"],
    queryFn: () => getExamples(),
    staleTime: Infinity,
  });
  const actual = useQuery({
    queryKey: ["workspace", user?.id, page],
    queryFn: () => getWorkspace({ data: { page } }),
    enabled: ready && !!user && !demo,
    retry: 1,
  });
  const isDemo = !user || demo;
  const data = !ready ? empty : isDemo ? (examples.data ?? empty) : (actual.data ?? empty);
  const counts = isDemo ? summarize(data) : (actual.data?.counts ?? summarize(empty));
  return {
    user,
    ready,
    isDemo,
    demo,
    setDemo,
    page,
    setPage,
    data,
    counts,
    loading: !ready || (isDemo ? examples.isPending : actual.isPending),
    error: isDemo ? examples.error : actual.error,
    pendingEvents: actual.data?.pendingEvents ?? 0,
    refresh: () => queryClient.invalidateQueries({ queryKey: ["workspace"] }),
    signOut: () => supabase.auth.signOut(),
  };
}
type WorkspaceValue = ReturnType<typeof useWorkspaceValue>;
const WorkspaceContext = createContext<WorkspaceValue | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const value = useWorkspaceValue();
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("Workspace provider missing");
  return ctx;
}
