import type { Customer } from "./types";
import { customerReservationCount, customerTotalSales } from "./reservation-sales";

export type SalesStage = "novo" | "interessado" | "pagamento" | "fechado";

export const FUNNEL_STAGES: { id: SalesStage; label: string; shortLabel: string; description: string }[] = [
  { id: "novo", label: "Novos leads", shortLabel: "Novos", description: "Primeiro contato ainda sem passeio definido" },
  { id: "interessado", label: "Interessados", shortLabel: "Interessados", description: "Já demonstraram interesse em um passeio" },
  { id: "pagamento", label: "Aguardando pagamento", shortLabel: "Pagamento", description: "Reserva apresentada, aguardando PIX ou link" },
  { id: "fechado", label: "Vendas fechadas", shortLabel: "Fechados", description: "Clientes com compra confirmada" },
];

export function getSalesStage(customer: Customer): SalesStage {
  if (customerReservationCount(customer) > 0) return "fechado";
  if (customer.tags.includes("fechado")) return "fechado";
  if (customer.tags.includes("aguardando pagamento")) return "pagamento";
  if (customer.tags.some((tag) => tag.startsWith("interesse:"))) return "interessado";
  return "novo";
}

export function tagsForSalesStage(tags: string[], stage: SalesStage): string[] {
  const next = tags.filter((tag) => tag !== "fechado" && tag !== "aguardando pagamento" && (stage !== "novo" || !tag.startsWith("interesse:")));
  if (stage === "interessado" && !next.some((tag) => tag.startsWith("interesse:"))) next.push("interesse:A definir");
  if (stage === "fechado") next.push("fechado");
  if (stage === "pagamento") next.push("aguardando pagamento");
  return [...new Set(next)];
}

export function customerStageValue(customer: Customer): number {
  if (customerReservationCount(customer) > 0) return customerTotalSales(customer);
  if (customer.pendingPayment) return customer.pendingPayment.value;
  const latestPurchase = customer.purchases.at(-1);
  return latestPurchase?.value ?? 0;
}
