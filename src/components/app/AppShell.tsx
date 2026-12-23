import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  Compass,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Users,
  Workflow,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StoreProvider, useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

const SIDEBAR_STORAGE_KEY = "selvagem-crm:sidebar-collapsed";

const nav = [
  { to: "/painel", label: "Painel", shortLabel: "Painel", icon: LayoutDashboard },
  { to: "/funil", label: "Funil de vendas", shortLabel: "Funil", icon: KanbanSquare },
  { to: "/atendimento", label: "Monitor de conversas", shortLabel: "Conversas", icon: MessagesSquare },
  { to: "/clientes", label: "Clientes", shortLabel: "Clientes", icon: Users },
  { to: "/fluxos", label: "Automações", shortLabel: "Fluxos", icon: Workflow },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <ConnectedShell>{children}</ConnectedShell>
    </StoreProvider>
  );
}

function ConnectedShell({ children }: { children: ReactNode }) {
  const { customers, evolution } = useStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [isComercial, setIsComercial] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const unread = customers.reduce((sum, customer) => sum + customer.unread, 0);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    void supabase.rpc("crm_is_comercial").then(({ data }) => setIsComercial(!!data));
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");
    } catch {
      // ignora erro de armazenamento local
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignora erro de armazenamento local
      }
      return next;
    });
  };

  const signOut = async () => {
    setMobileOpen(false);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const visibleNav = nav.filter((item) => !(isComercial && item.to === "/fluxos"));
  const bottomNav = visibleNav.filter((item) => item.to !== "/fluxos").slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground lg:flex-row">
      {/* Topo mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/painel" className="flex min-w-0 items-center gap-2" aria-label="Selvagem CRM — Painel">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Compass className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-1.5 truncate font-display text-sm font-bold">
              Selvagem{" "}
              <span className="rounded bg-primary px-1.5 text-[10px] text-primary-foreground">CRM</span>
            </div>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            title={`WhatsApp: ${evolution.status.replace("_", " ")}`}
            className={`h-2.5 w-2.5 rounded-full ${evolution.status === "conectado" ? "bg-success" : "bg-warning"}`}
          />
          <Link
            to="/clientes"
            aria-label="Buscar clientes"
            className="grid h-9 w-9 place-items-center rounded-lg text-sidebar-foreground/80 hover:bg-sidebar-accent"
          >
            <Search className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Gaveta mobile */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="flex w-72 max-w-[85vw] flex-col bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="border-b border-sidebar-border px-4 py-4 text-left">
            <SheetTitle className="flex items-center gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Compass className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-display text-sm font-bold">
                  Selvagem{" "}
                  <span className="rounded bg-primary px-1.5 text-[10px] text-primary-foreground">CRM</span>
                </div>
                <div className="truncate text-xs font-normal text-muted-foreground">
                  Inteligência do WhatsApp
                </div>
              </div>
            </SheetTitle>
          </SheetHeader>

          <Link
            to="/clientes"
            onClick={() => setMobileOpen(false)}
            className="mx-4 mt-4 flex items-center gap-2 rounded-lg bg-card px-3 py-2.5 text-sm text-muted-foreground ring-1 ring-border"
          >
            <Search className="h-4 w-4" />
            Buscar clientes
          </Link>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu mobile">
            <div className="mb-2 px-3 text-xs font-medium text-muted-foreground">Menu</div>
            {visibleNav.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: to === "/painel" }}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/80 transition hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                activeProps={{
                  className:
                    "!bg-sidebar-accent !text-sidebar-foreground font-semibold shadow-sm ring-1 ring-sidebar-border",
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
                {to === "/atendimento" && unread > 0 && (
                  <span className="ml-auto rounded-md bg-destructive px-1.5 py-0.5 text-xs font-semibold text-destructive-foreground">
                    {unread}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="mx-3 mb-3 rounded-xl bg-card p-3 text-xs shadow-sm ring-1 ring-border">
            <div className="flex items-center gap-2 font-medium">
              <span
                className={`h-2 w-2 rounded-full ${evolution.status === "conectado" ? "bg-success" : "bg-warning"}`}
              />
              WhatsApp: {evolution.status.replace("_", " ")}
            </div>
            <div className="mt-1 text-muted-foreground">Conversas da equipe</div>
          </div>

          <div className="border-t border-sidebar-border p-3">
            <Link
              to="/configuracoes"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent"
              activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground font-semibold" }}
            >
              <Settings className="h-4 w-4" />
              <span>Configurações</span>
            </Link>
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-card p-2 ring-1 ring-border">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                {email ? email[0]?.toUpperCase() : "•"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold">{email || "Minha conta"}</div>
                <div className="text-[10px] text-muted-foreground">Conta conectada</div>
              </div>
              <button
                type="button"
                onClick={signOut}
                aria-label="Sair da conta"
                title="Sair da conta"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Sidebar desktop recolhível */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[72px]" : "w-60"
        }`}
      >
        <div
          className={`flex items-center py-5 ${collapsed ? "flex-col gap-3 px-2" : "justify-between gap-2 px-4"}`}
        >
          <Link
            to="/painel"
            className="flex min-w-0 items-center gap-3"
            aria-label="Selvagem CRM — Painel"
            title="Selvagem CRM"
          >
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-display text-sm font-bold">
                  Selvagem{" "}
                  <span className="rounded bg-primary px-1.5 text-[10px] text-primary-foreground">CRM</span>
                </div>
                <div className="truncate text-xs text-muted-foreground">Inteligência do WhatsApp</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <Link
          to="/clientes"
          title="Buscar clientes"
          className={`mb-4 flex items-center gap-2 rounded-lg bg-card py-2 text-sm text-muted-foreground ring-1 ring-border transition hover:text-foreground ${
            collapsed ? "mx-3 justify-center px-0" : "mx-4 px-3"
          }`}
        >
          <Search className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Buscar clientes</span>}
        </Link>

        <nav className={`flex-1 space-y-0.5 ${collapsed ? "px-2" : "px-3"}`} aria-label="Menu principal">
          {!collapsed && <div className="mb-2 px-3 text-xs font-medium text-muted-foreground">Menu</div>}
          {visibleNav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/painel" }}
              title={label}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/75 transition hover:bg-sidebar-accent/70 hover:text-sidebar-foreground ${
                collapsed ? "justify-center" : "justify-start"
              }`}
              activeProps={{
                className:
                  "!bg-sidebar-accent !text-sidebar-foreground font-semibold shadow-sm ring-1 ring-sidebar-border",
              }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
              {to === "/atendimento" && unread > 0 && (
                collapsed ? (
                  <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-destructive" />
                ) : (
                  <span className="ml-auto rounded-md bg-destructive px-1.5 text-xs font-semibold text-destructive-foreground">
                    {unread}
                  </span>
                )
              )}
            </Link>
          ))}
        </nav>

        {collapsed ? (
          <div
            className="mx-auto my-3 grid h-9 w-9 place-items-center rounded-xl bg-card shadow-sm ring-1 ring-border"
            title={`WhatsApp: ${evolution.status.replace("_", " ")}`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${evolution.status === "conectado" ? "bg-success" : "bg-warning"}`}
            />
          </div>
        ) : (
          <div className="m-3 rounded-xl bg-card p-3 text-xs shadow-sm ring-1 ring-border">
            <div className="flex items-center gap-2 font-medium">
              <span
                className={`h-2 w-2 rounded-full ${evolution.status === "conectado" ? "bg-success" : "bg-warning"}`}
              />
              WhatsApp: {evolution.status.replace("_", " ")}
            </div>
            <div className="mt-1 text-muted-foreground">Conversas da equipe</div>
          </div>
        )}

        <div className={`border-t border-sidebar-border ${collapsed ? "p-2" : "p-3"}`}>
          <Link
            to="/configuracoes"
            title="Configurações"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/75 hover:bg-sidebar-accent ${
              collapsed ? "justify-center" : "justify-start"
            }`}
            activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground font-semibold" }}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Configurações</span>}
          </Link>
          <div
            className={`mt-2 flex items-center rounded-lg bg-card ring-1 ring-border ${
              collapsed ? "flex-col gap-1.5 p-1.5" : "gap-2 p-2"
            }`}
          >
            <div
              title={email || "Minha conta"}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
            >
              {email ? email[0]?.toUpperCase() : "•"}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold">{email || "Minha conta"}</div>
                <div className="text-[10px] text-muted-foreground">Conta conectada</div>
              </div>
            )}
            <button
              type="button"
              onClick={signOut}
              aria-label="Sair da conta"
              title="Sair da conta"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main className="min-w-0 flex-1 p-2 pb-20 lg:p-3 lg:pb-3">
        <div className="min-h-full overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">
          {children}
        </div>
      </main>

      {/* Barra inferior mobile */}
      <nav
        aria-label="Atalhos rápidos"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sidebar-border bg-sidebar/95 backdrop-blur pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
          {bottomNav.map(({ to, shortLabel, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/painel" }}
              className="relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] text-sidebar-foreground/70 transition hover:bg-sidebar-accent/70"
              activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground font-semibold" }}
            >
              <Icon className="h-4 w-4" />
              <span>{shortLabel}</span>
              {to === "/atendimento" && unread > 0 && (
                <span className="absolute right-4 top-1 rounded-full bg-destructive px-1 text-[9px] font-bold leading-4 text-destructive-foreground">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
      <div className="min-w-0">
        <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap gap-2 sm:w-auto">{actions}</div>}
    </header>
  );
}

export function TagBadge({ tag, onRemove }: { tag: string; onRemove?: () => void }) {
  const tone =
    tag === "fechado"
      ? "bg-success/15 text-success"
      : tag === "aguardando pagamento"
        ? "bg-warning/25 text-secondary-foreground"
        : tag.startsWith("interesse:")
          ? "bg-primary/10 text-primary"
          : "bg-secondary text-secondary-foreground";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-current/15 ${tone}`}
    >
      {tag.startsWith("interesse:") ? tag.slice(10) : tag}
      {onRemove && (
        <button onClick={onRemove} className="opacity-60 hover:opacity-100" aria-label={`Remover ${tag}`}>
          ×
        </button>
      )}
    </span>
  );
}
