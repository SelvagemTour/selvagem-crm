import { Link } from "@tanstack/react-router";
import { LayoutDashboard, MessagesSquare, Users, Workflow, PlugZap, FlaskConical, Compass } from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";

const nav = [
  { to: "/", label: "Painel", icon: LayoutDashboard },
  { to: "/atendimento", label: "Atendimento", icon: MessagesSquare },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/fluxos", label: "Automações", icon: Workflow },
  { to: "/evolution", label: "Evolution API", icon: PlugZap },
  { to: "/simulador", label: "Simulador", icon: FlaskConical },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { customers, evolution } = useStore();
  const unread = customers.reduce((s, c) => s + c.unread, 0);
  return (
    <div className="flex min-h-screen bg-background font-sans">
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r border-sidebar-border lg:w-60 bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-2 border-b border-sidebar-border px-3 py-5 lg:px-5">
          <div className="grid h-9 w-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><Compass className="h-5 w-5" /></div>
          <div className="hidden lg:block"><div className="font-display text-base font-bold leading-none tracking-tight">Rota Atende</div><div className="mt-1 text-[11px] uppercase tracking-wider opacity-50">Central de atendimento</div></div>
        </div>
        <nav className="flex-1 space-y-0.5 px-2 py-4 lg:px-3"><div className="mb-2 hidden px-3 text-[11px] font-semibold uppercase tracking-wider opacity-40 lg:block">Menu</div>
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
              title={label} className="relative flex items-center justify-center gap-3 rounded-md px-3 py-2 text-sm opacity-70 lg:justify-start transition hover:bg-sidebar-accent hover:opacity-100"
              activeProps={{ className: "!bg-sidebar-accent !opacity-100 font-medium before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:rounded-full before:bg-sidebar-primary" }}>
              <Icon className="h-4 w-4 shrink-0" /><span className="hidden lg:inline">{label}</span>
              {to === "/atendimento" && unread > 0 && <span className="ml-auto hidden rounded-full lg:inline bg-sidebar-primary px-2 text-xs text-sidebar-primary-foreground">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="m-3 hidden rounded-md border border-sidebar-border p-3 text-xs lg:block">
          <div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${evolution.status === "conectado" ? "bg-success" : "bg-warning"}`} />WhatsApp: {evolution.status.replace("_", " ")}</div>
          <div className="mt-1 opacity-60">Dados de demonstração</div>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b bg-card px-6 py-5 lg:px-8">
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
