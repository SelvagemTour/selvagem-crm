import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutDashboard, MessagesSquare, Users, Workflow, Compass, Search, KanbanSquare, Settings, LogOut } from "lucide-react";
import { StoreProvider, useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

const nav = [
  { to: "/painel", label: "Painel", icon: LayoutDashboard },
  { to: "/funil", label: "Funil de vendas", icon: KanbanSquare },
  { to: "/atendimento", label: "Monitor de conversas", icon: MessagesSquare },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/fluxos", label: "Automações", icon: Workflow },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return <StoreProvider><ConnectedShell>{children}</ConnectedShell></StoreProvider>;
}

function ConnectedShell({ children }: { children: ReactNode }) {
  const { customers, evolution } = useStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [isComercial, setIsComercial] = useState(false);
  const unread = customers.reduce((sum, customer) => sum + customer.unread, 0);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    void supabase.rpc("crm_is_comercial").then(({ data }) => setIsComercial(!!data));
  }, []);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const visibleNav = nav.filter((item) => !(isComercial && item.to === "/fluxos"));

  return (
    <div className="flex min-h-screen bg-background font-sans text-foreground">
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:w-60">
        <Link to="/painel" className="flex items-center gap-3 px-3 py-5 lg:px-4" aria-label="Selvagem CRM — Painel">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm"><Compass className="h-5 w-5" /></div>
          <div className="hidden min-w-0 lg:block"><div className="flex items-center gap-1.5 font-display text-sm font-bold">Selvagem <span className="rounded bg-primary px-1.5 text-[10px] text-primary-foreground">CRM</span></div><div className="truncate text-xs text-muted-foreground">Inteligência do WhatsApp</div></div>
        </Link>
        <Link to="/clientes" className="mx-4 mb-4 hidden items-center gap-2 rounded-lg bg-card px-3 py-2 text-sm text-muted-foreground ring-1 ring-border lg:flex"><Search className="h-4 w-4" />Buscar clientes</Link>
        <nav className="flex-1 space-y-0.5 px-2 lg:px-3" aria-label="Menu principal"><div className="mb-2 hidden px-3 text-xs font-medium text-muted-foreground lg:block">Menu</div>
          {visibleNav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/painel" }} title={label}
              className="flex items-center justify-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/75 transition hover:bg-sidebar-accent/70 hover:text-sidebar-foreground lg:justify-start"
              activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground font-semibold shadow-sm ring-1 ring-sidebar-border" }}>
              <Icon className="h-4 w-4 shrink-0" /><span className="hidden lg:inline">{label}</span>
              {to === "/atendimento" && unread > 0 && <span className="ml-auto hidden rounded-md bg-destructive px-1.5 text-xs font-semibold text-destructive-foreground lg:inline">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="m-3 hidden rounded-xl bg-card p-3 text-xs shadow-sm ring-1 ring-border lg:block">
          <div className="flex items-center gap-2 font-medium"><span className={`h-2 w-2 rounded-full ${evolution.status === "conectado" ? "bg-success" : "bg-warning"}`} />WhatsApp: {evolution.status.replace("_", " ")}</div>
          <div className="mt-1 text-muted-foreground">Conversas da equipe</div>
        </div>
        <div className="border-t p-2 lg:p-3">
          <Link to="/configuracoes" title="Configurações" className="flex items-center justify-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/75 hover:bg-sidebar-accent lg:justify-start" activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground font-semibold" }}><Settings className="h-4 w-4" /><span className="hidden lg:inline">Configurações</span></Link>
          <div className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-card p-2 ring-1 ring-border lg:justify-start">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">{email ? email[0]?.toUpperCase() : "•"}</div>
            <div className="hidden min-w-0 flex-1 lg:block"><div className="truncate text-xs font-semibold">{email || "Minha conta"}</div><div className="text-[10px] text-muted-foreground">Conta conectada</div></div>
            <button type="button" onClick={signOut} aria-label="Sair da conta" title="Sair da conta" className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-2 lg:p-3"><div className="min-h-full overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">{children}</div></main>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b px-6 py-5 lg:px-8">
      <div><h1 className="font-display text-2xl font-bold tracking-tight text-foreground">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}</div>
      {actions}
    </header>
  );
}

export function TagBadge({ tag, onRemove }: { tag: string; onRemove?: () => void }) {
  const tone = tag === "fechado" ? "bg-success/15 text-success" : tag === "aguardando pagamento" ? "bg-warning/25 text-secondary-foreground" : tag.startsWith("interesse:") ? "bg-primary/10 text-primary" : "bg-secondary text-secondary-foreground";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-current/15 ${tone}`}>
      {tag.startsWith("interesse:") ? tag.slice(10) : tag}
      {onRemove && <button onClick={onRemove} className="opacity-60 hover:opacity-100" aria-label={`Remover ${tag}`}>×</button>}
    </span>
  );
}
