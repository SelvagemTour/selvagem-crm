import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { crmQueryOptions } from "@/lib/crm.functions";
import { aiSettingsQueryOptions } from "@/lib/ai.functions";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CrmRouteError, CrmNotFound } from "@/components/app/CrmRouteError";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  Bot,
  FilterX,
  Info,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  User,
} from "lucide-react";
import { TagBadge } from "@/components/app/AppShell";
import { ago, brl, useStore } from "@/lib/store";
import { BUFFER_SIZE } from "@/lib/ai-mock";
import { customerReservationCount } from "@/lib/reservation-sales";
import { getSalesStage } from "@/lib/sales-funnel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export const Route = createFileRoute("/_authenticated/atendimento")({
  validateSearch: z.object({ c: z.string().optional() }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(crmQueryOptions),
      context.queryClient.ensureQueryData(aiSettingsQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "Monitor de conversas — Selvagem CRM" },
      { name: "description", content: "Monitor das últimas mensagens do WhatsApp e resumo cumulativo de cada cliente." },
      { property: "og:title", content: "Monitor de conversas — Selvagem CRM" },
      { property: "og:description", content: "Últimas mensagens e resumo de IA, sem envio pelo sistema." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Atendimento,
  errorComponent: CrmRouteError,
  notFoundComponent: CrmNotFound,
});

function Atendimento() {
  const { customers, setTags, markRead, tours, channels } = useStore();
  const { data: ai } = useSuspenseQuery(aiSettingsQueryOptions);
  const { c: sel } = Route.useSearch();

  const [query, setQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState("todos");
  const [tourId, setTourId] = useState("todos");
  const [tagFilter, setTagFilter] = useState("todas");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [periodFilter, setPeriodFilter] = useState("todos");
  const [newTag, setNewTag] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const conversations = useMemo(
    () =>
      customers
        .filter((c) => c.buffer.length > 0 || c.summary)
        .sort((a, b) => b.lastInteraction - a.lastInteraction),
    [customers]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of conversations) {
      for (const t of c.tags) set.add(t);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [conversations]);

  const activeFilterCount =
    (channelFilter !== "todos" ? 1 : 0) +
    (tourId !== "todos" ? 1 : 0) +
    (tagFilter !== "todas" ? 1 : 0) +
    (statusFilter !== "todas" ? 1 : 0) +
    (periodFilter !== "todos" ? 1 : 0);

  const hasAnyFilter = activeFilterCount > 0 || query.trim() !== "";

  const clearFilters = () => {
    setQuery("");
    setChannelFilter("todos");
    setTourId("todos");
    setTagFilter("todas");
    setStatusFilter("todas");
    setPeriodFilter("todos");
  };

  const list = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();

    return conversations.filter((customer) => {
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
      if (
        periodFilter === "parado_24h" &&
        (getSalesStage(customer) === "fechado" || elapsed <= 24 * 60 * 60 * 1000)
      ) {
        return false;
      }

      return true;
    });
  }, [conversations, query, channelFilter, tourId, tagFilter, statusFilter, periodFilter]);

  const active = sel ? list.find((c) => c.id === sel) : list[0];

  useEffect(() => {
    if (active?.unread) markRead(active.id);
    end.current?.scrollIntoView();
  }, [active?.id, active?.buffer.at(-1)?.id, active?.unread]);

  if (conversations.length === 0) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="mb-2 font-display text-2xl font-bold">Monitor de conversas</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Nenhuma conversa sincronizada. Conecte a Evolution e cadastre o webhook para receber as próximas
          mensagens enviadas e recebidas no WhatsApp. Conversas antigas não são importadas automaticamente.
        </p>
        <p className="mb-4 text-sm text-muted-foreground">
          O CRM apenas observa: você continua conversando pelo WhatsApp. Aqui ficam as últimas oito mensagens
          e o resumo acumulado.
        </p>
        <Link to="/configuracoes" search={{ tab: "evolution" }} className="mt-4 inline-block text-sm underline">
          Abrir Evolution API nas Configurações
        </Link>
      </div>
    );
  }

  const getChannelLabel = (customer: { instance?: string; channelName?: string }) =>
    customer.instance
      ? channels.find((ch) => ch.instance === customer.instance)?.channelName ??
        customer.channelName ??
        customer.instance
      : undefined;

  const tour = active ? tours.find((t) => t.id === active.interestTourId) : undefined;
  const activeChannelLabel = active ? getChannelLabel(active) : undefined;

  const detailsPanel = active && (
    <div className="space-y-6">
      <div>
        <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Tags</div>
        <div className="flex flex-wrap gap-1">
          {active.tags.map((t) => (
            <TagBadge
              key={t}
              tag={t}
              onRemove={() =>
                setTags(
                  active.id,
                  active.tags.filter((x) => x !== t)
                )
              }
            />
          ))}
          {active.tags.length === 0 && (
            <p className="text-xs text-muted-foreground">Nenhuma tag aplicada.</p>
          )}
        </div>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const tag = newTag.trim();
            if (tag) {
              setTags(active.id, [...new Set([...active.tags, tag])]);
              setNewTag("");
            }
          }}
        >
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="ex: fechado"
            className="h-8"
          />
          <Button type="submit" size="sm" variant="outline" aria-label="Adicionar tag">
            <Plus className="h-3 w-3" />
          </Button>
        </form>
      </div>

      <div>
        <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Cobrança</div>
        {active.pendingPayment ? (
          <div className="rounded-lg border p-3 text-sm">
            {active.pendingPayment.method} de {brl(active.pendingPayment.value)}
            <div
              className={`text-xs ${
                active.pendingPayment.expiresAt < Date.now() ? "text-destructive" : "text-muted-foreground"
              }`}
            >
              {active.pendingPayment.expiresAt < Date.now() ? "Expirado" : "Expira"}{" "}
              {new Date(active.pendingPayment.expiresAt).toLocaleString("pt-BR")}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Sem cobrança registrada.</p>
        )}
      </div>

      <div>
        <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
          Passeio de interesse
        </div>
        {tour ? (
          <div className="overflow-hidden rounded-lg border bg-card">
            {tour.image && (
              <img src={tour.image} alt={tour.name} className="h-32 w-full object-cover" />
            )}
            <div className="space-y-1 p-3">
              <div className="flex items-start gap-1.5 text-sm font-semibold">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{tour.name}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {tour.location ? `${tour.location} · ` : ""}
                {brl(tour.price)}
              </div>
              {tour.link && (
                <a
                  href={tour.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block pt-1 text-xs font-medium text-primary hover:underline"
                >
                  Abrir página do passeio
                </a>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum passeio vinculado.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid h-[calc(100dvh-132px)] grid-cols-1 lg:h-[calc(100dvh-24px)] lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)_320px]">
      {/* Lista de conversas (no celular, aparece sozinha quando nenhuma conversa está aberta) */}
      <div className={`flex min-h-0 flex-col border-r ${sel ? "hidden lg:flex" : "flex"}`}>
        <div className="space-y-2.5 border-b px-3 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold">Monitor de conversas</div>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant={activeFilterCount > 0 ? "default" : "outline"}
                  size="icon"
                  className="relative h-8 w-8 shrink-0"
                  aria-label="Abrir filtros de conversas"
                  title="Filtrar conversas"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {activeFilterCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Filtrar conversas</span>
                  {hasAnyFilter && (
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
                    <Label htmlFor="chat-filter-channel" className="text-xs text-muted-foreground">
                      Canal / número
                    </Label>
                    <select
                      id="chat-filter-channel"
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
                    <Label htmlFor="chat-filter-tour" className="text-xs text-muted-foreground">
                      Passeio de interesse
                    </Label>
                    <select
                      id="chat-filter-tour"
                      className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                      value={tourId}
                      onChange={(e) => setTourId(e.target.value)}
                    >
                      <option value="todos">Todos os passeios</option>
                      <option value="sem_passeio">Sem passeio definido</option>
                      {tours.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="chat-filter-tag" className="text-xs text-muted-foreground">
                      Tag
                    </Label>
                    <select
                      id="chat-filter-tag"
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
                    <Label htmlFor="chat-filter-status" className="text-xs text-muted-foreground">
                      Situação
                    </Label>
                    <select
                      id="chat-filter-status"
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
                    <Label htmlFor="chat-filter-period" className="text-xs text-muted-foreground">
                      Período
                    </Label>
                    <select
                      id="chat-filter-period"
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
                  {list.length} de {conversations.length} conversas exibidas
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nome, WhatsApp, tag..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          {hasAnyFilter && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                {list.length} de {conversations.length} conversas
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="font-medium text-primary hover:underline"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {list.map((c) => {
            const label = getChannelLabel(c);
            return (
              <Link
                key={c.id}
                to="/atendimento"
                search={{ c: c.id }}
                className={`block border-b px-4 py-3 hover:bg-muted ${active?.id === c.id ? "bg-muted" : ""}`}
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{ago(c.lastInteraction)}</span>
                </div>
                {label && (
                  <div className="mt-0.5">
                    <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                      {label}
                    </span>
                  </div>
                )}
                <div className="mt-0.5 truncate text-xs text-muted-foreground">{c.buffer.at(-1)?.text}</div>
                {c.unread > 0 && (
                  <span className="mt-1 inline-block rounded-full bg-accent px-2 text-xs text-accent-foreground">
                    {c.unread} nova
                  </span>
                )}
              </Link>
            );
          })}
          {list.length === 0 && (
            <div className="space-y-2 p-6 text-center text-xs text-muted-foreground">
              <p>Nenhuma conversa encontrada com os filtros atuais.</p>
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Conversa aberta (no celular, só aparece após clicar em uma conversa) */}
      {active ? (
        <div className={`min-h-0 min-w-0 flex-col ${sel ? "flex" : "hidden lg:flex"}`}>
          <div className="border-b bg-card px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Link
                  to="/atendimento"
                  search={{}}
                  aria-label="Voltar para lista de conversas"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border hover:bg-muted lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold">{active.name}</span>
                    {activeChannelLabel && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                        {activeChannelLabel}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">+{active.phone}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button type="button" variant="outline" size="sm" className="h-8 xl:hidden">
                      <Info className="mr-1.5 h-3.5 w-3.5" />
                      Detalhes
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-80 max-w-[90vw] overflow-y-auto">
                    <SheetHeader className="mb-4 border-b pb-3 text-left">
                      <SheetTitle>Informações da conversa</SheetTitle>
                    </SheetHeader>
                    {detailsPanel}
                  </SheetContent>
                </Sheet>
                <Link
                  to="/clientes/$id"
                  params={{ id: active.id }}
                  className="text-sm text-primary hover:underline"
                >
                  Ver perfil
                </Link>
                <DeleteCustomer id={active.id} name={active.name} conversation />
              </div>
            </div>

            <div className="mt-3 flex gap-3 rounded-lg bg-primary/8 p-3 ring-1 ring-primary/20">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="text-sm">
                <span className="font-medium text-primary">Resumo acumulado · </span>
                {active.summary ||
                  (ai.enabled
                    ? "Aguardando o primeiro resumo da IA."
                    : "Configure a OpenAI para gerar resumos.")}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1">
              {active.tags.map((t) => (
                <TagBadge key={t} tag={t} />
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/40 px-4 py-4 sm:px-6">
            <div className="text-center text-xs text-muted-foreground">
              Buffer enxuto: últimas {BUFFER_SIZE} mensagens
            </div>
            {active.buffer.map((m) => (
              <div key={m.id} className={`flex ${m.from === "cliente" ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-line break-words rounded-lg px-4 py-2 text-sm shadow-sm ${
                    m.from === "cliente"
                      ? "bg-card"
                      : m.from === "bot"
                        ? "bg-secondary"
                        : "bg-primary text-primary-foreground"
                  }`}
                >
                  {m.image && <img src={m.image} alt="" className="mb-2 rounded-lg" />}
                  {m.text}
                  <div className="mt-1 flex items-center gap-1 text-[10px] opacity-60">
                    {m.from === "bot" ? (
                      <Bot className="h-3 w-3" />
                    ) : m.from === "agente" ? (
                      <User className="h-3 w-3" />
                    ) : null}
                    {m.from} · {ago(m.at)}
                  </div>
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>

          <div className="space-y-1 border-t bg-card p-3 text-sm sm:p-4">
            <p className="font-medium">Somente leitura · Continue a conversa no WhatsApp</p>
            <p className="text-xs text-muted-foreground">
              Últimas {BUFFER_SIZE} mensagens · Atualização automática a cada 5 segundos ·{" "}
              {ai.enabled ? "IA ativa" : "IA pausada ou não configurada"}
            </p>
            {ai.lastError && (
              <p role="alert" className="text-xs text-destructive">
                Não foi possível atualizar o resumo. As mensagens e o resumo anterior foram preservados.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="hidden place-items-center p-8 text-center text-sm text-muted-foreground lg:grid">
          Nenhuma conversa corresponde aos filtros selecionados.
        </div>
      )}

      {/* Coluna direita desktop: Tags, Cobrança e Passeio de interesse */}
      {active && (
        <aside className="hidden overflow-y-auto border-l p-5 xl:block">{detailsPanel}</aside>
      )}
    </div>
  );
}
