import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, Wallet, CheckCircle2, Workflow, ChevronRight, Sparkles, MessageCircle, MapPin, Clock } from "lucide-react";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { ago, brl, useStore } from "@/lib/store";
import type { Customer } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/painel")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({ meta: [{ title: "Painel — Selvagem CRM" }, { name: "description", content: "Visão geral de leads, pagamentos pendentes e automações da sua agência." }, { property: "og:title", content: "Painel — Selvagem CRM" }, { property: "og:description", content: "Visão geral de leads, pagamentos pendentes e automações." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

const columns: { key: string; label: string; dot: string; match: (c: Customer) => boolean }[] = [
  { key: "novo", label: "Novos leads", dot: "bg-muted-foreground", match: (c) => !c.tags.some((t) => t.startsWith("interesse:") || t === "aguardando pagamento" || t === "fechado") },
  { key: "int", label: "Interessados", dot: "bg-accent-foreground", match: (c) => c.tags.some((t) => t.startsWith("interesse:")) && !c.tags.includes("aguardando pagamento") && !c.tags.includes("fechado") },
  { key: "pag", label: "Aguardando pagamento", dot: "bg-warning", match: (c) => c.tags.includes("aguardando pagamento") && !c.tags.includes("fechado") },
  { key: "fec", label: "Fechados", dot: "bg-success", match: (c) => c.tags.includes("fechado") },
];

function Dashboard() {
  const { customers, flows, logs, tours } = useStore();
  const pending = customers.filter((c) => c.tags.includes("aguardando pagamento"));
  const closed = customers.filter((c) => c.tags.includes("fechado"));
  const stats = [
    { l: "Leads ativos", v: customers.length, icon: Users, to: "/clientes" as const },
    { l: `Aguardando pagamento · ${brl(pending.reduce((a, c) => a + (c.pendingPayment?.value ?? 0), 0))}`, v: pending.length, icon: Wallet, to: "/atendimento" as const },
    { l: "Vendas fechadas", v: closed.length, icon: CheckCircle2, to: "/clientes" as const },
    { l: `Automações ativas · ${logs.length} disparos`, v: flows.filter((f) => f.active).length, icon: Workflow, to: "/fluxos" as const },
  ];
  const tourName = (id?: string) => tours.find((t) => t.id === id)?.name;
  return (
    <div>
      <PageHeader title="Bem-vindo de volta!" subtitle="Acompanhe seus leads, pagamentos e vendas em um só lugar." actions={<Link to="/funil" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90">Abrir funil completo</Link>} />
      <div className="space-y-6 p-6 lg:p-8">
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-secondary p-2 pl-2 ring-1 ring-border">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="h-4 w-4" /></div>
          <p className="flex-1 text-sm text-muted-foreground"><span className="font-semibold text-foreground">Resumo com IA ativo.</span> Cada conversa ganha resumo e etiquetas automaticamente.</p>
          <Link to="/atendimento" className="rounded-lg bg-card px-3 py-1.5 text-sm font-medium shadow-sm ring-1 ring-border hover:bg-muted">Ver conversas</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ l, v, icon: Icon, to }) => (
            <Link key={l} to={to} className="group rounded-xl bg-card p-4 ring-1 ring-border transition hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Icon className="h-4 w-4" /></div>
                <span className="flex items-center text-sm text-muted-foreground group-hover:text-foreground">Ver detalhes <ChevronRight className="h-4 w-4" /></span>
              </div>
              <div className="mt-4 font-display text-2xl font-bold">{v}</div>
              <div className="text-sm text-muted-foreground">{l}</div>
            </Link>
          ))}
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-base font-bold">Funil de vendas</h2><Link to="/funil" className="flex items-center gap-1 text-sm font-semibold hover:underline">Ver funil completo <ChevronRight className="h-4 w-4" /></Link></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {columns.map((col) => {
              const items = customers.filter(col.match).sort((a, b) => b.lastInteraction - a.lastInteraction);
              return (
                <div key={col.key} className="rounded-xl bg-secondary/60 p-2 ring-1 ring-border">
                  <div className="mb-2 flex items-center gap-2 px-2 py-1 text-sm font-semibold">
                    <span className={`h-2 w-2 rounded-full ${col.dot}`} />{col.label}
                    <span className="ml-auto rounded-md bg-card px-1.5 text-xs ring-1 ring-border">{items.length}</span>
                  </div>
                  <div className="space-y-2">
                    {items.map((c) => (
                      <Link key={c.id} to="/atendimento" search={{ c: c.id }} className="block rounded-lg bg-card p-3 shadow-sm ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md">
                        <div className="flex flex-wrap gap-1">{c.tags.slice(0, 2).map((t) => <TagBadge key={t} tag={t} />)}</div>
                        <div className="mt-2 text-sm font-semibold">{c.name}</div>
                        <div className="line-clamp-2 text-xs text-muted-foreground">{c.summary}</div>
                        {(c.pendingPayment || tourName(c.interestTourId)) && (
                          <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs ring-1 ring-border">
                            {c.pendingPayment ? <><Wallet className="h-3 w-3" />{brl(c.pendingPayment.value)}</> : <><MapPin className="h-3 w-3" />{tourName(c.interestTourId)}</>}
                          </div>
                        )}
                        <div className="mt-3 flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">{c.name[0]}</span>
                          <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{c.buffer.length}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{ago(c.lastInteraction)}</span>
                        </div>
                      </Link>
                    ))}
                    {items.length === 0 && <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">Nenhum lead</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
