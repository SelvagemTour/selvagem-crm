import { z } from "zod";
import type { Customer, Tour } from "./types";
import { tagsForSalesStage, type SalesStage } from "./sales-funnel";

export const AI_MODELS = ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"] as const;

export const aiResultSchema = z.object({
  summary: z.string().min(1).max(1500),
  stage: z.enum(["novo", "interessado", "pagamento", "fechado"]),
  tour: z.string().max(200).nullable().optional(),
  tags: z.array(z.string().max(60)).max(5).optional(),
});
export type AiResult = z.infer<typeof aiResultSchema>;

export function buildMessages(customer: Customer, tours: Tour[]) {
  const system = [
    "Você é o analista de um CRM de agência de turismo e passeios. A equipe conversa com o cliente pelo WhatsApp; você só observa.",
    "O sistema guarda apenas as últimas mensagens, então o resumo é a memória permanente do cliente.",
    "Atualize o resumo anterior com as novas mensagens: mantenha fatos importantes (passeio, data, nº de pessoas, crianças, valores, forma de pagamento, objeções, combinados) e descarte o que ficou desatualizado.",
    "Escreva em português, em no máximo 4 frases objetivas.",
    "Etapas: novo (sem passeio definido), interessado (demonstrou interesse num passeio), pagamento (recebeu valor/PIX/link e falta pagar), fechado (pagamento ou reserva confirmados).",
    'Responda somente JSON: {"summary": string, "stage": "novo"|"interessado"|"pagamento"|"fechado", "tour": nome exato do passeio do catálogo ou null, "tags": até 3 tags curtas extras em minúsculas}.',
  ].join("\n");
  const catalog = tours.length ? tours.map((t) => `- ${t.name} (${t.location})`).join("\n") : "(catálogo vazio: use o nome do passeio citado na conversa)";
  const chat = customer.buffer.map((m) => `${m.from === "cliente" ? "Cliente" : "Equipe"}: ${m.text}`).join("\n");
  const user = `Catálogo de passeios:\n${catalog}\n\nCliente: ${customer.name}\nTags atuais: ${customer.tags.join(", ") || "nenhuma"}\nResumo anterior: ${customer.summary || "nenhum"}\n\nÚltimas mensagens:\n${chat}`;
  return [{ role: "system" as const, content: system }, { role: "user" as const, content: user }];
}

const SYSTEM_TAGS = new Set(["novo lead", "fechado", "aguardando pagamento"]);

/** Converte a análise da IA em resumo, tags e passeio, preservando as tags manuais da equipe. */
export function applyAiResult(customer: Customer, tours: Tour[], result: AiResult) {
  const tour = result.tour ? tours.find((t) => t.name.toLowerCase() === result.tour!.toLowerCase()) : undefined;
  const tourName = tour?.name ?? result.tour?.trim();
  let tags = customer.tags.filter((t) => !SYSTEM_TAGS.has(t) && !t.startsWith("interesse:"));
  const stage: SalesStage = result.stage;
  if (stage !== "novo" && tourName) tags.push(`interesse:${tourName}`);
  else { const old = customer.tags.find((t) => t.startsWith("interesse:")); if (stage !== "novo" && old) tags.push(old); }
  tags = tagsForSalesStage(tags, stage);
  if (stage === "novo") tags.unshift("novo lead");
  for (const t of result.tags ?? []) { const v = t.trim().toLowerCase(); if (v && !SYSTEM_TAGS.has(v) && !v.startsWith("interesse:")) tags.push(v); }
  return { summary: result.summary.trim(), tags: [...new Set(tags)].slice(0, 20), interestTourId: tour?.id ?? customer.interestTourId };
}
