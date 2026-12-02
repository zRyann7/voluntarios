import { Bell } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  getNotifications,
  markNotificationsRead,
} from "@/features/workspace/data/volunteer.functions";
export function NotificationBell({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const fetchFn = useServerFn(getNotifications);
  const markFn = useServerFn(markNotificationsRead);
  const q = useQuery({
    queryKey: ["workspace", "notifications", userId],
    queryFn: () => fetchFn(),
    refetchInterval: 60000,
  });
  const mark = useMutation({
    mutationFn: () => markFn(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workspace", "notifications"] }),
  });
  const unread = q.data?.unread ?? 0;
  return (
    <Popover
      onOpenChange={(open) => {
        if (!open && unread) mark.mutate();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notificações da coordenação${unread ? `, ${unread} novas` : ""}`}
        >
          <Bell size={18} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">
          Notificações da coordenação
        </div>
        <div className="max-h-80 overflow-y-auto">
          {q.data?.items.map((n) => (
            <div
              key={n.id}
              className={`border-b border-border px-4 py-3 last:border-0 ${n.read_at ? "" : "bg-success-soft"}`}
            >
              <p className="text-xs font-semibold">{n.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {new Date(n.created_at).toLocaleString("pt-BR")}
              </p>
            </div>
          ))}
          {!q.data?.items.length && (
            <p className="empty-state">
              {q.isPending ? "Carregando…" : "Nenhuma notificação ainda."}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
