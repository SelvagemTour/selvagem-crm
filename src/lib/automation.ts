import type { Customer, Step, Tour } from "./types";

export interface AutomationMessage {
  text: string;
  image?: string | undefined;
}

export function fillAutomationTemplate(template: string, customer: Customer, tours: Tour[]): string {
  const tour = tours.find((item) => item.id === (customer.pendingPayment?.tourId ?? customer.interestTourId));
  return template
    .replaceAll("{nome}", customer.name.split(" ")[0] ?? "")
    .replaceAll("{passeio}", tour?.name ?? "passeio")
    .replaceAll("{valor}", String(customer.pendingPayment?.value ?? tour?.price ?? ""));
}

/** Shared by the isolated simulator and the live Evolution executor. */
export function buildAutomationMessage(step: Step, customer: Customer, tours: Tour[]): AutomationMessage {
  let text = fillAutomationTemplate(step.config.text ?? "", customer, tours);
  let image: string | undefined;

  if (step.type === "lembrar_pagamento" && customer.pendingPayment) {
    text += `\n💳 ${customer.pendingPayment.method}: R$ ${customer.pendingPayment.value} · expira ${new Date(customer.pendingPayment.expiresAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }

  if (step.type === "followup_passeio") {
    const tour = tours.find((item) => item.id === customer.interestTourId);
    if (tour) {
      text += `\n📍 ${tour.location}\n💰 De R$ ${tour.price} por R$ ${Math.round(tour.price * (1 - (step.config.discount ?? 0) / 100))}`;
      if (step.config.withPhotos && tour.image) image = tour.image;
    }
  }

  return { text, ...(image ? { image } : {}) };
}

export function automationAction(step: Step): string {
  if (step.type === "lembrar_pagamento") return "Lembrete de pagamento";
  if (step.type === "followup_passeio") return "Follow-up de passeio";
  return "Mensagem";
}
