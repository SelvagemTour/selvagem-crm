import { describe, expect, it } from "vitest";
import { applyAiResult, buildMessages } from "@/lib/ai-summary";
import { evolutionUpsertSchema, parseMirrored } from "@/lib/evolution";
import type { Customer } from "@/lib/types";

const customer: Customer = { id: "test", name: "Contato", phone: "5584991122334", createdAt: 0, lastInteraction: 0, summary: "Passeio para duas pessoas no sábado, valor de R$ 300.", tags: ["vip", "família", "interesse:Barco", "aguardando pagamento"], aiTags: ["interesse:Barco", "aguardando pagamento"], buffer: [{ id: "m1", from: "cliente", text: "Agora vamos na segunda-feira", at: 1 }, { id: "m2", from: "agente", text: "Combinado, mantemos o valor", at: 2 }], purchases: [], unread: 0 };

describe("CRM observador e resumo acumulado", () => {
  it("envia o resumo anterior e as duas partes da conversa para análise, sem responder ao cliente", () => {
    const messages = buildMessages(customer, []);
    expect(messages[0]?.content).toContain("você só observa");
    expect(messages[1]?.content).toContain(customer.summary);
    expect(messages[1]?.content).toContain("Cliente: Agora vamos na segunda-feira");
    expect(messages[1]?.content).toContain("Equipe: Combinado, mantemos o valor");
  });
  it("substitui tags anteriores da IA sem apagar tags manuais", () => {
    const result = applyAiResult(customer, [], { summary: "Passeio confirmado na segunda-feira para duas pessoas, R$ 300.", stage: "fechado", tour: "Barco", tags: ["segunda-feira"] });
    expect(result.tags).toEqual(expect.arrayContaining(["vip", "família", "fechado", "segunda-feira"]));
    expect(result.tags).not.toContain("aguardando pagamento");
    expect(result.aiTags).not.toContain("vip");
    expect(result.summary).toBe("Passeio confirmado na segunda-feira para duas pessoas, R$ 300.");
  });
  it("não trata uma tag manual como automática só por seu nome", () => {
    const result = applyAiResult({ ...customer, tags: ["fechado", "vip"], aiTags: [] }, [], { summary: "Cliente ainda está avaliando.", stage: "novo" });
    expect(result.tags).toEqual(expect.arrayContaining(["fechado", "vip", "novo lead"]));
  });
  it("uma tag manual citada pela IA nunca passa a ser propriedade automática", () => {
    const first = applyAiResult({ ...customer, tags: ["vip"], aiTags: [], manualTags: ["vip"] }, [], { summary: "Cliente prefere passeio particular.", stage: "novo", tags: ["vip"] });
    expect(first.aiTags).not.toContain("vip");
    const second = applyAiResult({ ...customer, ...first, manualTags: ["vip"] }, [], { summary: "Passeio em avaliação.", stage: "novo", tags: [] });
    expect(second.tags).toContain("vip");
  });
  it("preserva cem tags manuais sem exceder o limite de leitura", () => {
    const manualTags = Array.from({ length: 100 }, (_, i) => `manual-${i}`);
    const result = applyAiResult({ ...customer, tags: manualTags, manualTags, aiTags: [] }, [], { summary: "Cliente avaliando o passeio.", stage: "novo", tags: ["extra"] });
    expect(result.tags).toEqual(manualTags);
    expect(result.aiTags).toEqual([]);
  });
  it("espelha respostas da equipe sem trocar o nome do cliente pelo nome do atendente", () => {
    const event = evolutionUpsertSchema.parse({ event: "MESSAGES_UPSERT", data: { key: { id: "sent", remoteJid: "5584991122334@s.whatsapp.net", fromMe: true }, pushName: "Atendente", message: { conversation: "Data confirmada" } } });
    expect(parseMirrored(event)).toEqual({ phone: customer.phone, name: undefined, text: "Data confirmada", from: "agente" });
  });
  it("ignora grupos e aceita mensagens individuais recebidas", () => {
    const event = { event: "messages.upsert", data: { key: { remoteJid: "5584991122334@s.whatsapp.net", fromMe: false }, pushName: "Contato", message: { conversation: "Olá" } } };
    expect(parseMirrored(evolutionUpsertSchema.parse(event))?.from).toBe("cliente");
    expect(parseMirrored(evolutionUpsertSchema.parse({ ...event, data: { ...event.data, key: { remoteJid: "123@g.us" } } }))).toBeNull();
  });
});