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
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-2 px-5 py-6">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground"><Compass className="h-5 w-5" /></div>
          <div><div className="font-display text-lg leading-none">Rota Atende</div><div className="text-xs opacity-60">viagens & passeios</div></div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm opacity-80 transition hover:bg-sidebar-accent hover:opacity-100"
              activeProps={{ className: "!bg-sidebar-accent !opacity-100 font-medium" }}>
              <Icon className="h-4 w-4" />{label}
              {to === "/atendimento" && unread > 0 && <span className="ml-auto rounded-full bg-sidebar-primary px-2 text-xs text-sidebar-primary-foreground">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="m-3 rounded-lg bg-sidebar-accent p-3 text-xs">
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
    <header className="flex flex-wrap items-end justify-between gap-4 border-b px-8 py-6">
      <div><h1 className="font-display text-3xl text-foreground">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}</div>
      {actions}
    </header>
  );
}
export function TagBadge({ tag, onRemove }: { tag: string; onRemove?: () => void }) {
  const tone = tag === "fechado" ? "bg-success/15 text-success" : tag === "aguardando pagamento" ? "bg-warning/25 text-secondary-foreground" : tag.startsWith("interesse:") ? "bg-primary/10 text-primary" : "bg-secondary text-secondary-foreground";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      {tag.startsWith("interesse:") ? `🎯 ${tag.slice(10)}` : tag}
      {onRemove && <button onClick={onRemove} className="opacity-60 hover:opacity-100" aria-label={`Remover ${tag}`}>×</button>}
    </span>
  );
}
