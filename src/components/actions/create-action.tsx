import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/app/providers/workspace-provider";
import {
  RecordForm,
  type RecordKind,
  type EditableRecord,
} from "@/features/records/components/record-form";
import { SignInDialog } from "@/components/layout/app-shell";

export function CreateAction({
  kind,
  label,
  record = null,
  iconOnly = false,
}: {
  kind: RecordKind;
  label: string;
  record?: EditableRecord | null;
  iconOnly?: boolean;
}) {
  const { user, isDemo, setDemo } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState(false);
  return (
    <>
      <Button
        variant={iconOnly ? "ghost" : "default"}
        size={iconOnly ? "icon" : "default"}
        title={label}
        onClick={() => {
          if (!user) {
            setLogin(true);
            return;
          }
          if (isDemo) {
            setDemo(false);
            if (record) {
              toast("Os exemplos não podem ser editados.");
              return;
            }
          }
          setOpen(true);
        }}
      >
        {iconOnly ? (
          <span className="text-xs">✎</span>
        ) : (
          <>
            <Plus size={16} />
            {label}
          </>
        )}
      </Button>
      <SignInDialog open={login} onClose={() => setLogin(false)} />
      {open && <RecordForm kind={kind} record={record} onClose={() => setOpen(false)} />}
    </>
  );
}
