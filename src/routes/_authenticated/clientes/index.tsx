import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { LeadDetailSheet } from "@/components/app/LeadDetailSheet";
import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FilterX, Search, SlidersHorizontal } from "lucide-react";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { customerReservationCount, customerTotalSales } from "@/lib/reservation-sales";
import { getSalesStage } from "@/lib/sales-funnel";
import { ago, brl, useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/clientes/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({
    meta: [
      { title: "Clientes — Selvagem CRM" },
      { name: "description", content: "CRM de turismo com todos os leads que falaram pelo WhatsApp." },
      { property: "og:title", content: "Clientes — Selvagem CRM" },
      { property: "og:description", content: "CRM de turismo com leads do WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Clientes,
});

function Clientes() {
  const { customers, tours, channels } = useStore();
  const [q, setQ] = useState("");
  const [channelFilter, setChannelFilter] = useState("todos");
  const [tourFilter, setTourFilter] = useState("todos");
  const [tagFilter, setTagFilter] = useState("todas");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [periodFilter, setPeriodFilter] = useState("todos");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of customers) {
      for (const t of c.tags) set.add(t);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [customers]);

  const activeFilterCount =
    (channelFilter !== "todos" ? 1 : 0) +
    (tourFilter !== "todos" ? 1 : 0) +
    (tagFilter !== "todas" ? 1 : 0) +
    (statusFilter !== "todas" ? 1 : 0) +
    (periodFilter !== "todos" ? 1 : 0);

  const hasFilters = q.trim() !== "" || activeFilterCount > 0;

  const clearFilters = () => {
    setQ("");
    setChannelFilter("todos");
    setTourFilter("todos");
    setTagFilter("todas");
    setStatusFilter("todas");
    setPeriodFilter("todos");
  };

  const list = useMemo(() => {
    const now = Date.now();
    const term = q.trim().toLowerCase();

    return customers.filter((c) => {
      const searchable = [
        c.name,
        c.phone,
        c.email ?? "",
        c.city ?? "",
        c.ownerName ?? "",
        c.notes ?? "",
        c.summary,
        c.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();

      if (term && !searchable.includes(term)) return false;
      if (channelFilter !== "todos" && c.instance !== channelFilter) return false;
      if (tourFilter === "sem_passeio" && c.interestTourId) return false;
      if (tourFilter !== "todos" && tourFilter !== "sem_passeio" && c.interestTourId !== tourFilter) return false;
      if (tagFilter !== "todas" && !c.tags.includes(tagFilter)) return false;

      const hasReservation = customerReservationCount(c) > 0;
      if (statusFilter === "com_reserva" && !hasReservation) return false;
      if (statusFilter === "sem_reserva" && hasReservation) return false;
      if (statusFilter === "pagamento_pendente" && !c.pendingPayment) return false;

      const elapsed = now - c.lastInteraction;
      if (periodFilter === "hoje" && elapsed > 24 * 60 * 60 * 1000) return false;
      if (periodFilter === "7d" && elapsed > 7 * 24 * 60 * 60 * 1000) return false;
      if (periodFilter === "30d" && elapsed > 30 * 24 * 60 * 60 * 1000) return false;
      if (
        periodFilter === "parado_24h" &&
        (getSalesStage(c) === "fechado" || elapsed <= 24 * 60 * 60 * 1000)
      ) {
        return false;
      }

      return true;
    });
  }, [customers, q, channelFilter, tourFilter, tagFilter, statusFilter, periodFilter]);

  const selectedCustomer = selectedId ? customers.find((c) => c.id === selectedId) ?? null : null;

  return (
    <div>
      <PageHeader
        title="Clientes & Leads"
        subtitle="Clique em qualquer cliente para editar informações completas, tags e anotações."
      />
      <div className="space-y-4 p-4 lg:p-8">
        <section className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 sm:p-4" aria-label="Filtros de clientes">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar nome, WhatsApp, e-mail, cidade, notas, tags..."
              className="pl-9"
            />
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant={activeFilterCount > 0 ? "default" : "outline"}
                size="sm"
                className="relative h-9 gap-2"
                aria-label="Abrir filtros de canais, passeios e tags"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Filtros</span>
                {activeFilterCount > 0 && (
                  <span className="grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Filtrar clientes</span>
                {hasFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={clearFilters}
                  >
                    <FilterX className="mr-1 h-3.5 w-3.5" />
                    Limpar
                  </Button>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="space-y-1">
                  <Label htmlFor="clients-filter-channel" className="text-xs text-muted-foreground">
                    Canal / número
                  </Label>
                  <select
                    id="clients-filter-channel"
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                    value={channelFilter}
                    onChange={(e) => setChannelFilter(e.target.value)}
                  >
                    <option value="todos">Todos os canais</option>
                    {channels.map((ch) => (
                      <option key={ch.id} value={ch.instance}>
                        {ch.channelName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="clients-filter-tour" className="text-xs text-muted-foreground">
                    Passeio de interesse
                  </Label>
                  <select
                    id="clients-filter-tour"
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                    value={tourFilter}
                    onChange={(e) => setTourFilter(e.target.value)}
                  >
                    <option value="todos">Todos os passeios</option>
                    <option value="sem_passeio">Sem passeio definido</option>
                    {tours.map((tour) => (
                      <option key={tour.id} value={tour.id}>
                        {tour.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="clients-filter-tag" className="text-xs text-muted-foreground">
                    Tag
                  </Label>
                  <select
                    id="clients-filter-tag"
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                    value={tagFilter}
                    onChange={(e) => setTagFilter(e.target.value)}
                  >
                    <option value="todas">Todas as tags</option>
                    {allTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="clients-filter-status" className="text-xs text-muted-foreground">
                    Situação
                  </Label>
                  <select
                    id="clients-filter-status"
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="todas">Todas as situações</option>
                    <option value="com_reserva">Com reserva confirmada</option>
                    <option value="pagamento_pendente">Pagamento pendente</option>
                    <option value="sem_reserva">Sem reserva</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="clients-filter-period" className="text-xs text-muted-foreground">
                    Período
                  </Label>
                  <select
                    id="clients-filter-period"
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value)}
                  >
                    <option value="todos">Qualquer período</option>
                    <option value="hoje">Últimas 24 horas</option>
                    <option value="7d">Últimos 7 dias</option>
                    <option value="30d">Últimos 30 dias</option>
                    <option value="parado_24h">Parados há +24h</option>
                  </select>
                </div>
              </div>

              <div className="border-t pt-2 text-xs text-muted-foreground">
                {list.length} de {customers.length} clientes exibidos
              </div>
            </PopoverContent>
          </Popover>

          {hasFilters && (
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
              <FilterX className="mr-1.5 h-4 w-4" />
              Limpar
            </Button>
          )}

          <span className="shrink-0 text-sm text-muted-foreground">
            {list.length} de {customers.length} clientes
          </span>
        </section>

        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[780px] text-sm">
            <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Cliente</th>
                <th className="p-3">Canal</th>
                <th className="p-3">Responsável</th>
                <th className="p-3">Tags</th>
                <th className="p-3">Reservas</th>
                <th className="p-3">Total em vendas</th>
                <th className="p-3">Última interação</th>
                <th className="p-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const channelLabel = c.instance
                  ? channels.find((ch) => ch.instance === c.instance)?.channelName ?? c.channelName ?? c.instance
                  : "—";
                return (
                  <tr
                    key={c.id}
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest("button, a")) return;
                      setSelectedId(c.id);
                    }}
                    className="cursor-pointer border-t hover:bg-muted/50"
                  >
                    <td className="p-3">
                      <Link to="/clientes/$id" params={{ id: c.id }} className="font-medium hover:text-primary">
                        {c.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">+{c.phone}</div>
                    </td>
                    <td className="p-3">
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        {channelLabel}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground">{c.ownerName || "—"}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.map((t) => (
                          <TagBadge key={t} tag={t} />
                        ))}
                      </div>
                    </td>
                    <td className="p-3">{customerReservationCount(c)}</td>
                    <td className="p-3">{brl(customerTotalSales(c))}</td>
                    <td className="p-3 text-muted-foreground">{ago(c.lastInteraction)}</td>
                    <td className="p-3">
                      <DeleteCustomer id={c.id} name={c.name} />
                    </td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    Nenhum cliente encontrado com os filtros atuais.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LeadDetailSheet customer={selectedCustomer} onClose={() => setSelectedId(null)} />
    </div>
  );
}
