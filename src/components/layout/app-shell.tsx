import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  ClipboardList,
  ChartNoAxesCombined,
  HeartHandshake,
  PanelLeft,
  ChevronRight,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { useWorkspace } from "@/app/providers/workspace-provider";
import { RecordForm } from "@/features/records/components/record-form";
import { toast } from "sonner";
import { NotificationBell } from "@/components/layout/notification-bell";

const nav = [
  { name: "Dashboard", to: "/" as const, icon: LayoutDashboard },
  { name: "Voluntários", to: "/voluntarios" as const, icon: Users },
  { name: "Atividades", to: "/atividades" as const, icon: CalendarDays },
  { name: "Inscrições", to: "/inscricoes" as const, icon: ClipboardList },
  { name: "Relatórios", to: "/relatorios" as const, icon: ChartNoAxesCombined },
];

export function SignInDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  async function handleEmailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setAuthError("");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Acesso realizado com sucesso.");
        onClose();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          toast.success("Conta criada e conectada com sucesso.");
          onClose();
        } else {
          toast.success("Conta criada! Verifique seu e-mail ou faça login.");
          setMode("signin");
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível autenticar.";
      setAuthError(
        msg.includes("Invalid login credentials")
          ? "E-mail ou senha incorretos."
          : msg.includes("already registered")
            ? "Este e-mail já possui cadastro. Faça login."
            : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  async function login(provider: "google" | "lovable") {
    setBusy(true);
    setAuthError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (!result.redirected) onClose();
    } catch {
      toast.error("Login social indisponível neste domínio. Use e-mail e senha acima.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <div className="brand-mark mb-4">
            <HeartHandshake />
          </div>
          <DialogTitle>
            {mode === "signin"
              ? "Entre no Conecta Voluntários"
              : "Criar conta no Conecta Voluntários"}
          </DialogTitle>
          <DialogDescription>
            Acesse sua conta para cadastrar e gerenciar voluntários, atividades e inscrições.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleEmailAuth} className="space-y-3">
          <label className="field-label">
            E-mail
            <input
              className="field-input"
              type="email"
              required
              placeholder="coordenacao@organizacao.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field-label">
            Senha
            <input
              className="field-input"
              type="password"
              required
              minLength={6}
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {authError && (
            <p role="alert" className="text-xs text-destructive">
              {authError}
            </p>
          )}
          <Button type="submit" className="h-10 w-full" disabled={busy}>
            {busy
              ? "Processando..."
              : mode === "signin"
                ? "Entrar com E-mail"
                : "Criar conta e entrar"}
          </Button>
          <div className="text-center">
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setAuthError("");
              }}
            >
              {mode === "signin"
                ? "Ainda não tem conta? Cadastre-se aqui"
                : "Já possui conta? Fazer login"}
            </button>
          </div>
        </form>

        <div className="relative my-1 flex items-center justify-center">
          <span className="border-t border-border w-full" />
          <span className="bg-background px-2 text-[10px] uppercase text-muted-foreground">ou</span>
          <span className="border-t border-border w-full" />
        </div>

        <Button
          variant="outline"
          className="h-10 w-full"
          disabled={busy}
          onClick={() => login("google")}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          Continuar com Google
        </Button>
        <Button
          variant="outline"
          className="h-10 w-full"
          disabled={busy}
          onClick={() => login("lovable")}
        >
          <LovableMark />
          Continuar com Lovable
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [login, setLogin] = useState(false);
  const [form, setForm] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = nav.find((n) => n.to === pathname)?.name ?? "Dashboard";
  const { user, isDemo, setDemo, demo, signOut } = useWorkspace();
  return (
    <>
      <aside className={`app-sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="brand-row flex items-center gap-3 px-6 py-8">
          <div className="brand-mark">
            <HeartHandshake size={24} />
          </div>
          {!collapsed && (
            <div className="sidebar-copy text-[15px] font-bold leading-5">
              Conecta
              <span className="block text-[12px] font-medium text-nav-muted">Voluntários</span>
            </div>
          )}
        </div>
        <div className="px-4">
          <p className="sidebar-copy mb-3 px-3 text-[9px] font-semibold uppercase tracking-widest text-nav-muted">
            Gestão do voluntariado
          </p>
          <nav className="space-y-1">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                title={n.name}
                className={`nav-item ${pathname === n.to ? "active" : ""}`}
              >
                <n.icon size={18} />
                {!collapsed && <span className="sidebar-copy">{n.name}</span>}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-auto px-4 pb-6">
          {!collapsed && (
            <div className="sidebar-copy mb-6 border-t border-nav-active px-3 pt-5">
              <HeartHandshake className="mb-3 text-primary" size={23} />
              <p className="text-xs font-semibold">Juntos, fazemos a diferença.</p>
              <p className="mt-2 text-[11px] leading-5 text-nav-muted">
                Cada pessoa conectada é uma nova possibilidade de transformação.
              </p>
            </div>
          )}
          <div className="flex items-center gap-3 border-t border-nav-active px-2 pt-5">
            <div className="avatar-initial">{user ? "CV" : "EX"}</div>
            {!collapsed && (
              <div className="sidebar-copy min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">
                  {user?.email ?? "Conta demonstrativa"}
                </p>
                <p className="mt-1 text-[10px] text-nav-muted">
                  {user ? "Minha organização" : "Dados de exemplo"}
                </p>
              </div>
            )}
            {user && (
              <Button variant="ghost" size="icon" title="Sair" onClick={() => void signOut()}>
                <LogOut size={15} />
              </Button>
            )}
          </div>
        </div>
      </aside>
      <div className={`app-main ${collapsed ? "collapsed" : ""}`}>
        <header className="app-header">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(!collapsed)}
              aria-label="Alternar menu lateral"
            >
              <PanelLeft size={18} />
            </Button>
            <div className="flex items-center gap-2 text-xs">
              <span className="mobile-hide text-muted-foreground">Visão geral</span>
              <ChevronRight size={12} className="mobile-hide text-muted-foreground" />
              <span className="font-semibold">{current}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="mobile-hide flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Conectando boas ações
            </span>
            {user ? (
              <>
                <NotificationBell userId={user.id} />
                <div className="avatar-initial">CV</div>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setLogin(true)}>
                Entrar <ArrowUpRight size={14} />
              </Button>
            )}
          </div>
        </header>
        <main className="page-content">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <ShieldCheck size={16} className="text-primary" />
              <span>
                {isDemo ? (
                  <>
                    <strong>Modo de demonstração</strong>
                    <span className="mobile-hide text-muted-foreground">
                      {" "}
                      · Os registros exibidos são exemplos.
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Seus registros</strong>
                    <span className="mobile-hide text-muted-foreground">
                      {" "}
                      · Acesso privado e seguro.
                    </span>
                  </>
                )}
              </span>
            </div>
            {user ? (
              <Button variant="ghost" size="sm" onClick={() => setDemo(!demo)}>
                {demo ? "Ver meus registros" : "Ver exemplos"}
                <ChevronRight size={12} />
              </Button>
            ) : (
              <Button variant="link" size="sm" onClick={() => setLogin(true)}>
                Acessar minha conta
                <ArrowUpRight size={12} />
              </Button>
            )}
          </div>
          {children}
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-9 py-5 text-[11px] text-muted-foreground">
          <span>
            Conecta Voluntários · Desafio 3 (Tecnologia para o Impacto Social) — Desenvolvido por{" "}
            <strong className="font-semibold text-foreground">Ryan Rodrigues</strong>
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck size={12} />
            Seus dados, protegidos.
          </span>
        </footer>
      </div>
      <SignInDialog open={login} onClose={() => setLogin(false)} />
      {form && <RecordForm kind="volunteers" record={null} onClose={() => setForm(false)} />}
    </>
  );
}
