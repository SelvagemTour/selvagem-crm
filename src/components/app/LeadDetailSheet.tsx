import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Calendar,
  ExternalLink,
  MessageCircle,
  Phone,
  Plus,
  Save,
  Sparkles,
  UserCheck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { TagBadge } from "@/components/app/AppShell";
import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { customerReservationCount, customerTotalSales } from "@/lib/reservation-sales";
import { FUNNEL_STAGES, getSalesStage, tagsForSalesStage, type SalesStage } from "@/lib/sales-funnel";
import { brl, useStore } from "@/lib/store";
import type { Customer } from "@/lib/types";

const LEAD_SOURCES = [
  "WhatsApp",
  "Instagram",
  "Indicação",
  "Site",
  "Tráfego pago",
  "Outro",
];

interface LeadDetailSheetProps {
  customer: Customer | null;
  onClose: () => void;
}

export function LeadDetailSheet({ customer, onClose }: LeadDetailSheetProps) {
  const { tours, channels, updateCustomer, setTags } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [source, setSource] = useState("WhatsApp");
  const [ownerName, setOwnerName] = useState("");
  const [interestTourId, setInterestTourId] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [peopleCount, setPeopleCount] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [notes, setNotes] = useState("");
  const [newTag, setNewTag] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!customer) return;
    setName(customer.name);
    setEmail(customer.email ?? "");
    setCity(customer.city ?? "");
    setSource(customer.source ?? "WhatsApp");
    setOwnerName(customer.ownerName ?? "");
    setInterestTourId(customer.interestTourId ?? "");
    setEstimatedValue(customer.estimatedValue !== undefined ? String(customer.estimatedValue) : "");
    setTravelDate(customer.travelDate ?? "");
    setPeopleCount(customer.peopleCount !== undefined ? String(customer.peopleCount) : "");
    setNextFollowUp(customer.nextFollowUp ?? "");
    setNotes(customer.notes ?? "");
    setNewTag("");
  }, [customer]);

  const channelLabel = customer?.instance
    ? channels.find((ch) => ch.instance === customer.instance)?.channelName ??
      customer.channelName ??
      customer.instance
    : undefined;

  const currentStage = customer ? getSalesStage(customer) : "novo";
  const stageLabel = FUNNEL_STAGES.find((s) => s.id === currentStage)?.label ?? "Novos leads";
  const totalSales = customer ? customerTotalSales(customer) : 0;
  const reservationCount = customer ? customerReservationCount(customer) : 0;

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!customer) return;
    if (!name.trim()) {
      toast.error("O nome do lead não pode ficar vazio.");
      return;
    }

    const parsedValue = estimatedValue.trim() === "" ? undefined : Number(estimatedValue.replace(",", "."));
    if (parsedValue !== undefined && (!Number.isFinite(parsedValue) || parsedValue < 0)) {
      toast.error("Informe um valor estimado válido.");
      return;
    }

    const parsedPeople = peopleCount.trim() === "" ? undefined : Number(peopleCount);
    if (parsedPeople !== undefined && (!Number.isInteger(parsedPeople) || parsedPeople < 1 || parsedPeople > 500)) {
      toast.error("Informe uma quantidade de pessoas válida (1 a 500).");
      return;
    }

    setSaving(true);
    try {
      await updateCustomer(customer.id, {
        name: name.trim(),
        email: email.trim(),
        city: city.trim(),
        source,
        ownerName: ownerName.trim(),
        interestTourId,
        travelDate,
        nextFollowUp,
        notes: notes.trim(),
        ...(parsedValue !== undefined ? { estimatedValue: parsedValue } : {}),
        ...(parsedPeople !== undefined ? { peopleCount: parsedPeople } : {}),
      });
      toast.success("Informações do lead salvas.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o lead.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = () => {
    if (!customer) return;
    const tag = newTag.trim();
    if (!tag) return;
    setTags(customer.id, [...new Set([...customer.tags, tag])]);
    setNewTag("");
  };

  const handleStageChange = (stage: SalesStage) => {
    if (!customer || getSalesStage(customer) === stage) return;
    setTags(customer.id, tagsForSalesStage(customer.tags, stage));
    const label = FUNNEL_STAGES.find((item) => item.id === stage)?.label;
    toast.success(`${customer.name} movido para ${label}.`);
  };

  return (
    <Sheet open={Boolean(customer)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        {customer && (
          <div className="space-y-6 pb-8">
            <SheetHeader className="space-y-2 border-b pb-4">
              <div className="flex flex-wrap items-center gap-2 pr-6">
                {channelLabel && (
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                    {channelLabel}
                  </span>
                )}
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {stageLabel}
                </span>
              </div>
              <SheetTitle className="font-display text-xl">{customer.name}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />+{customer.phone}
                </span>
                <span>Desde {new Date(customer.createdAt).toLocaleDateString("pt-BR")}</span>
              </SheetDescription>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" asChild>
                  <Link to="/atendimento" search={{ c: customer.id }}>
                    <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                    Abrir conversa
                  </Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/clientes/$id" params={{ id: customer.id }}>
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    Ver perfil completo
                  </Link>
                </Button>
              </div>
            </SheetHeader>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border bg-card p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5" />
                  Vendas confirmadas
                </div>
                <div className="mt-1 font-display text-lg font-bold">{brl(totalSales)}</div>
                <div className="text-xs text-muted-foreground">
                  {reservationCount} {reservationCount === 1 ? "reserva" : "reservas"}
                </div>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <Label htmlFor="lead-stage" className="text-xs text-muted-foreground">
                  Etapa do funil
                </Label>
                <select
                  id="lead-stage"
                  value={currentStage}
                  onChange={(e) => handleStageChange(e.target.value as SalesStage)}
                  className="mt-1.5 h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                >
                  {FUNNEL_STAGES.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {customer.summary && (
              <div className="flex gap-2.5 rounded-lg bg-primary/8 p-3 text-sm ring-1 ring-primary/20">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <div className="text-xs font-semibold text-primary">Resumo da IA</div>
                  <p className="mt-0.5 leading-relaxed text-foreground">{customer.summary}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Tags do lead</Label>
              <div className="flex flex-wrap gap-1.5">
                {customer.tags.map((tag) => (
                  <TagBadge
                    key={tag}
                    tag={tag}
                    onRemove={() => setTags(customer.id, customer.tags.filter((item) => item !== tag))}
                  />
                ))}
                {customer.tags.length === 0 && (
                  <span className="text-xs text-muted-foreground">Nenhuma tag aplicada.</span>
                )}
              </div>
              <div className="flex gap-2 pt-1">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Adicionar tag (ex: vip, casal, orçamento)"
                  className="h-9"
                />
                <Button type="button" variant="outline" size="sm" className="h-9" onClick={handleAddTag}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Adicionar
                </Button>
              </div>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4 border-t pt-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <UserCheck className="h-4 w-4 text-primary" />
                Dados completos do CRM
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="lead-name">Nome do cliente</Label>
                  <Input id="lead-name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-email">E-mail</Label>
                  <Input
                    id="lead-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cliente@email.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-city">Cidade / UF</Label>
                  <Input
                    id="lead-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: São Paulo - SP"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-source">Origem do lead</Label>
                  <select
                    id="lead-source"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    {LEAD_SOURCES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-owner">Responsável</Label>
                  <Input
                    id="lead-owner"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Ex: Sofia"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="lead-tour">Passeio de interesse</Label>
                  <select
                    id="lead-tour"
                    value={interestTourId}
                    onChange={(e) => setInterestTourId(e.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="">Sem passeio definido</option>
                    {tours.map((tour) => (
                      <option key={tour.id} value={tour.id}>
                        {tour.name} ({brl(tour.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-value">Valor estimado (R$)</Label>
                  <Input
                    id="lead-value"
                    type="number"
                    min="0"
                    step="0.01"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    placeholder="0,00"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-people">Qtd. de pessoas</Label>
                  <Input
                    id="lead-people"
                    type="number"
                    min="1"
                    max="500"
                    value={peopleCount}
                    onChange={(e) => setPeopleCount(e.target.value)}
                    placeholder="Ex: 2"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-travel-date">Data prevista da viagem</Label>
                  <Input
                    id="lead-travel-date"
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-followup" className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    Próximo follow-up
                  </Label>
                  <Input
                    id="lead-followup"
                    type="date"
                    value={nextFollowUp}
                    onChange={(e) => setNextFollowUp(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="lead-notes">Anotações internas</Label>
                  <Textarea
                    id="lead-notes"
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferências, objeções, detalhes da negociação..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <DeleteCustomer id={customer.id} name={customer.name} onDeleted={onClose} />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Fechar
                  </Button>
                  <Button type="submit" disabled={saving}>
                    <Save className="mr-1.5 h-4 w-4" />
                    {saving ? "Salvando…" : "Salvar alterações"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
