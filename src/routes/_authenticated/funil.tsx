import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type DragEvent } from "react";
import {
  ArrowRight,
  Calendar,
  Clock,
  FilterX,
  GripVertical,
  MapPin,
  MessageCircle,
  Search,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { DeleteAllCustomers, DeleteCustomer } from "@/components/app/DeleteCustomer";
import { LeadDetailSheet } from "@/components/app/LeadDetailSheet";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { customerReservationCount } from "@/lib/reservation-sales";
import { ago, brl, useStore } from "@/lib/store";
import { customerStageValue, FUNNEL_STAGES, getSalesStage, tagsForSalesStage, type SalesStage } from "@/lib/sales-funnel";
import type { Customer } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/funil")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({
    meta: [
      { title: "Funil de vendas — Selvagem CRM" },
      { name: "description", content: "Acompanhe cada oportunidade, mova leads entre etapas e veja o valor em negociação." },
      { property: "og:title", content: "Funil de vendas — Selvagem CRM" },
      { property: "og:description", content: "Funil comercial completo para passeios e vendas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Funil,
});

const stageDots: Record<SalesStage, string> = {
  novo: "bg-muted-foreground",
  interessado: "bg-chart-1",
  pagamento: "bg-warning",
  fechado: "bg-success",
};

function cardValue(customer: Customer): number {
  const base = customerStageValue(customer);
  return base > 0 ? base : (customer.estimatedValue ?? 0);
}

function Funil() {
  const { customers, tours, channels, setTags } = useStore();
  const [query, setQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState("todos");
  const [tourId, setTourId] = useState("todos");
  const [tagFilter, setTagFilter] = useState("todas");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [periodFilter, setPeriodFilter] = useState("todos");
  const [dragging, setDragging] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<SalesStage | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of customers) {
      for (const t of c.tags) set.add(t);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [customers]);

  const hasFilters =
    query.trim() !== "" ||
    channelFilter !== "todos" ||
    tourId !== "todos" ||
    tagFilter !== "todas" ||
    statusFilter !== "todas" ||
    periodFilter !== "todos";

  const clearFilters = () => {
    setQuery("");
    setChannelFilter("todos");
    setTourId("todos");
    setTagFilter("todas");
    setStatusFilter("todas");
    setPeriodFilter("todos");
  };

  const filtered = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();

    return customers.filter((customer) => {
      const searchable = [
        customer.name,
        customer.phone,
        customer.email ?? "",
        customer.city ?? "",
        customer.ownerName ?? "",
        customer.notes ?? "",
        customer.summary,
        customer.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();

      if (q && !searchable.includes(q)) return false;

      if (channelFilter !== "todos" && customer.instance !== channelFilter) return false;

      if (tourId === "sem_passeio" && customer.interestTourId) return false;
      if (tourId !== "todos" && tourId !== "sem_passeio" && customer.interestTourId !== tourId) return false;

      if (tagFilter !== "todas" && !customer.tags.includes(tagFilter)) return false;

      const hasReservation = customerReservationCount(customer) > 0;
      if (statusFilter === "com_reserva" && !hasReservation) return false;
      if (statusFilter === "sem_reserva" && hasReservation) return false;
      if (statusFilter === "pagamento_pendente" && !customer.pendingPayment) return false;

      const elapsed = now - customer.lastInteraction;
      if (periodFilter === "hoje" && elapsed > 24 * 60 * 60 * 1000) return false;
      if (periodFilter === "7d" && elapsed > 7 * 24 * 60 * 60 * 1000) return false;
      if (periodFilter === "30d" && elapsed > 30 * 24 * 60 * 60 * 1000) return false;
      if (periodFilter === "parado_24h" && (getSalesStage(customer) === "fechado" || elapsed <= 24 * 60 * 60 * 1000)) {
        return false;
      }

      return true;
    });
  }, [customers, query, channelFilter, tourId, tagFilter, statusFilter, periodFilter]);

  const totalOpen = filtered
    .filter((customer) => getSalesStage(customer) !== "fechado")
    .reduce((sum, customer) => sum + cardValue(customer), 0);
  const pending = filtered.filter((customer) => getSalesStage(customer) === "pagamento");
  const closed = filtered.filter((customer) => getSalesStage(customer) === "fechado");
  const closedRevenue = closed.reduce((sum, customer) => sum + customerStageValue(customer), 0);
  const conversion = filtered.length ? Math.round((closed.length / filtered.length) * 100) : 0;

  const moveCustomer = (customerId: string, stage: SalesStage) => {
    const customer = customers.find((item) => item.id === customerId);
    if (!customer || getSalesStage(customer) === stage) return;
    setTags(customer.id, tagsForSalesStage(customer.tags, stage));
    const label = FUNNEL_STAGES.find((item) => item.id === stage)?.label;
    toast.success(`${customer.name} movido para ${label}.`);
  };

  const drop = (event: DragEvent<HTMLElement>, stage: SalesStage) => {
    event.preventDefault();
    const customerId = event.dataTransfer.getData("text/plain") || dragging;
    if (customerId) moveCustomer(customerId, stage);
    setDragging(null);
    setOverStage(null);
  };

  const attention = customers.filter(
    (customer) =>
      getSalesStage(customer) !== "fechado" &&
      ((customer.pendingPayment && customer.pendingPayment.expiresAt < Date.now()) ||
        Date.now() - customer.lastInteraction > 24 * 60 * 60 * 1000)
  );

  const selectedCustomer = selectedId ? customers.find((c) => c.id === selectedId) ?? null : null;

  return (
    <div>
      <PageHeader
        title="Funil de vendas"
        subtitle="Clique em qualquer card para editar informações completas do lead, notas e follow-up."
        actions={
          <div className="flex flex-wrap gap-2">
            <DeleteAllCustomers count={customers.length} />
            <Button asChild>
              <Link to="/atendimento">
                Abrir atendimento
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        }
      />
      <div className="space-y-6 p-4 lg:p-8">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumo do funil">
          {[
            {
              label: "Oportunidades ativas",
              value: String(filtered.length - closed.length),
              detail: `${filtered.length} exibidos de ${customers.length}`,
              icon: Users,
            },
            {
              label: "Valor em negociação",
              value: brl(totalOpen),
              detail: "Estimado, pendente ou associado",
              icon: TrendingUp,
            },
            {
              label: "Aguardando pagamento",
              value: brl(pending.reduce((sum, customer) => sum + (customer.pendingPayment?.value ?? 0), 0)),
              detail: `${pending.length} reservas nesta etapa`,
              icon: Wallet,
            },
            {
              label: "Receita confirmada",
              value: brl(closedRevenue),
              detail: `${conversion}% de conversão no filtro`,
              icon: TrendingUp,
            },
          ].map(({ label, value, detail, icon: Icon }) => (
            <div key={label} className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 font-display text-2xl font-bold tracking-tight">{value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{detail}</div>
            </div>
          ))}
        </section>

        <section className="rounded-xl border bg-card p-4 space-y-3" aria-label="Filtros do funil">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar nome, WhatsApp, e-mail, cidade, notas, tags..."
                className="pl-9"
              />
            </div>
            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                <FilterX className="mr-1.5 h-4 w-4" />
                Limpar filtros
              </Button>
            )}
            <span className="shrink-0 text-sm text-muted-foreground">
              {filtered.length} de {customers.length} leads
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <select
              aria-label="Filtrar por canal / número"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={channelFilter}
              onChange={(event) => setChannelFilter(event.target.value)}
            >
              <option value="todos">Todos os canais</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.instance}>
                  {ch.channelName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por passeio"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={tourId}
              onChange={(event) => setTourId(event.target.value)}
            >
              <option value="todos">Todos os passeios</option>
              <option value="sem_passeio">Sem passeio definido</option>
              {tours.map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tag"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={tagFilter}
              onChange={(event) => setTagFilter(event.target.value)}
            >
              <option value="todas">Todas as tags</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por situação"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="todas">Todas as situações</option>
              <option value="com_reserva">Com reserva confirmada</option>
              <option value="pagamento_pendente">Pagamento pendente</option>
              <option value="sem_reserva">Sem reserva</option>
            </select>

            <select
              aria-label="Filtrar por período"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={periodFilter}
              onChange={(event) => setPeriodFilter(event.target.value)}
            >
              <option value="todos">Qualquer período</option>
              <option value="hoje">Últimas 24 horas</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="30d">Últimos 30 dias</option>
              <option value="parado_24h">Parados há +24h</option>
            </select>
          </div>
        </section>

        <section aria-label="Quadro do funil" className="overflow-x-auto pb-3">
          <div className="grid min-w-[1040px] grid-cols-4 gap-4">
            {FUNNEL_STAGES.map((stage) => {
              const items = filtered
                .filter((customer) => getSalesStage(customer) === stage.id)
                .sort((a, b) => b.lastInteraction - a.lastInteraction);
              const stageValue = items.reduce((sum, customer) => sum + cardValue(customer), 0);
              return (
                <div
                  key={stage.id}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setOverStage(stage.id);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node)) setOverStage(null);
                  }}
                  onDrop={(event) => drop(event, stage.id)}
                  className={`rounded-xl border p-3 transition ${
                    overStage === stage.id ? "border-primary bg-primary/5 ring-2 ring-primary/10" : "bg-secondary/60"
                  }`}
                >
                  <div className="mb-4 px-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${stageDots[stage.id]}`} />
                      <h2 className="text-sm font-bold">{stage.label}</h2>
                      <span className="ml-auto rounded-md bg-card px-2 py-0.5 text-xs font-semibold ring-1 ring-border">
                        {items.length}
                      </span>
                    </div>
                    <p className="mt-2 min-h-8 text-xs leading-relaxed text-muted-foreground">{stage.description}</p>
                    <div className="mt-2 text-xs font-semibold">{brl(stageValue)}</div>
                  </div>
                  <div className="space-y-3">
                    {items.map((customer) => (
                      <FunnelCard
                        key={customer.id}
                        customer={customer}
                        dragging={dragging === customer.id}
                        onOpen={() => setSelectedId(customer.id)}
                        onDragStart={(event) => {
                          setDragging(customer.id);
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", customer.id);
                        }}
                        onDragEnd={() => {
                          setDragging(null);
                          setOverStage(null);
                        }}
                        onMove={(stageId) => moveCustomer(customer.id, stageId)}
                      />
                    ))}
                    {items.length === 0 && (
                      <div className="grid min-h-32 place-items-center rounded-lg border border-dashed bg-card/50 p-4 text-center text-xs text-muted-foreground">
                        Arraste um lead para esta etapa
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold">Oportunidades que pedem atenção</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Cobranças expiradas ou contatos sem interação há mais de 24 horas.
              </p>
            </div>
            <span className="rounded-full bg-warning/20 px-3 py-1 text-xs font-semibold">
              {attention.length} pendências
            </span>
          </div>
          <div className="divide-y">
            {attention.map((customer) => (
              <div key={customer.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                  {customer.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId(customer.id)}
                    className="text-left font-semibold hover:underline"
                  >
                    {customer.name}
                  </button>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {customer.pendingPayment?.expiresAt && customer.pendingPayment.expiresAt < Date.now()
                      ? "Pagamento expirado"
                      : `Sem interação há ${ago(customer.lastInteraction)}`}{" "}
                    · {FUNNEL_STAGES.find((stage) => stage.id === getSalesStage(customer))?.label}
                  </p>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/atendimento" search={{ c: customer.id }}>
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Retomar conversa
                  </Link>
                </Button>
              </div>
            ))}
            {attention.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Nenhuma oportunidade atrasada. Bom trabalho!
              </p>
            )}
          </div>
        </section>
      </div>

      <LeadDetailSheet customer={selectedCustomer} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function FunnelCard({
  customer,
  dragging,
  onOpen,
  onDragStart,
  onDragEnd,
  onMove,
}: {
  customer: Customer;
  dragging: boolean;
  onOpen: () => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onMove: (stage: SalesStage) => void;
}) {
  const { tours, channels } = useStore();
  const tour = tours.find((item) => item.id === (customer.pendingPayment?.tourId ?? customer.interestTourId));
  const channelLabel = customer.instance
    ? channels.find((ch) => ch.instance === customer.instance)?.channelName ??
      customer.channelName ??
      customer.instance
    : undefined;
  const value = cardValue(customer);

  return (
    <article
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("button, a, select, input")) return;
        onOpen();
      }}
      className={`cursor-pointer rounded-xl border bg-card p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        dragging ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start gap-2">
        <GripVertical className="mt-0.5 h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpen}
            className="block w-full truncate text-left text-sm font-bold hover:underline"
          >
            {customer.name}
          </button>
          <p className="mt-0.5 text-xs text-muted-foreground">+{customer.phone}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {ago(customer.lastInteraction)}
          </span>
          <DeleteCustomer id={customer.id} name={customer.name} compact />
        </div>
      </div>

      {(channelLabel || customer.ownerName || customer.nextFollowUp) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          {channelLabel && (
            <span className="rounded bg-secondary px-1.5 py-0.5 font-medium text-secondary-foreground">
              {channelLabel}
            </span>
          )}
          {customer.ownerName && (
            <span className="flex items-center gap-0.5">
              <UserCheck className="h-3 w-3" />
              {customer.ownerName}
            </span>
          )}
          {customer.nextFollowUp && (
            <span className="flex items-center gap-0.5">
              <Calendar className="h-3 w-3" />
              {new Date(`${customer.nextFollowUp}T12:00:00`).toLocaleDateString("pt-BR")}
            </span>
          )}
        </div>
      )}

      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
        {customer.summary || customer.notes || "Clique para adicionar detalhes e qualificar este lead."}
      </p>

      {tour && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{tour.name}</span>
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap gap-1">
        {customer.tags
          .filter((tag) => tag !== "fechado" && tag !== "aguardando pagamento")
          .slice(0, 2)
          .map((tag) => (
            <TagBadge key={tag} tag={tag} />
          ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="text-sm font-bold">{value ? brl(value) : "Valor a definir"}</span>
        <Link
          to="/atendimento"
          search={{ c: customer.id }}
          aria-label={`Abrir conversa com ${customer.name}`}
          className="grid h-7 w-7 place-items-center rounded-md bg-secondary hover:bg-muted"
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </Link>
      </div>

      <select
        aria-label={`Mover ${customer.name} de etapa`}
        value={getSalesStage(customer)}
        onChange={(event) => onMove(event.target.value as SalesStage)}
        className="mt-3 h-8 w-full rounded-md border bg-background px-2 text-xs text-muted-foreground"
      >
        {FUNNEL_STAGES.map((stage) => (
          <option key={stage.id} value={stage.id}>
            {stage.label}
          </option>
        ))}
      </select>
    </article>
  );
}
