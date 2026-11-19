import type { Customer, Msg, Tour } from "./types";
export const BUFFER_SIZE = 8;

/** Mantém só as últimas N mensagens (buffer enxuto). */
export function pushBuffer(buffer: Msg[], msg: Msg): Msg[] {
  return [...buffer, msg].slice(-BUFFER_SIZE);
}

/** "IA" mock: analisa o buffer e devolve resumo + tags. Trocar por chamada real ao gateway de IA depois. */
export function analyze(c: Customer, tours: Tour[]): { summary: string; tags: string[]; interestTourId?: string | undefined } {
  const text = c.buffer.filter((m) => m.from === "cliente").map((m) => m.text.toLowerCase()).join(" ");
  const tour = tours.find((t) => t.keywords.some((k) => text.includes(k))) ?? tours.find((t) => t.id === c.interestTourId);
  const tags = new Set(c.tags.filter((t) => !t.startsWith("interesse:") && !["aguardando pagamento", "fechado", "negociando"].includes(t)));
  let stage = "conversando";
  if (/paguei|comprovante|pago|transferi/.test(text)) { tags.add("fechado"); stage = "pagamento informado"; }
  else if (/pix|pagar|link|reserv|fechar|quero/.test(text)) { tags.add("aguardando pagamento"); stage = "pronto para pagar"; }
  else if (/quanto|preço|preco|valor|desconto/.test(text)) { tags.add("negociando"); stage = "pesquisando preço"; }
  if (tour) tags.add(`interesse:${tour.name}`);
  const people = text.match(/(\d+)\s*(pessoas|adultos|somos)/)?.[1] ?? text.match(/somos\s*(\d+)/)?.[1];
  const last = c.buffer.filter((m) => m.from === "cliente").at(-1)?.text;
  const summary = [
    tour ? `Interesse em ${tour.name}` : "Ainda sem passeio definido",
    people ? `para ${people} pessoas` : null,
    `— etapa: ${stage}.`,
    last ? `Última fala: "${last.slice(0, 80)}"` : null,
  ].filter(Boolean).join(" ");
  return { summary, tags: [...tags], interestTourId: tour?.id };
}
