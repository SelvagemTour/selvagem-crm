import { z } from "zod";
/** Formato do evento MESSAGES_UPSERT da Evolution API (campos usados). */
export const evolutionUpsertSchema = z.object({
  event: z.string().max(100),
  instance: z.string().max(100).optional(),
  data: z.object({
    key: z.object({ remoteJid: z.string().max(200), fromMe: z.boolean().optional(), id: z.string().max(150).optional() }),
    pushName: z.string().max(200).optional(),
    message: z.object({ conversation: z.string().max(10000).optional(), extendedTextMessage: z.object({ text: z.string().max(10000) }).optional() }).passthrough().optional(),
  }).passthrough(),
});
export type EvolutionUpsert = z.infer<typeof evolutionUpsertSchema>;
export function parseIncoming(p: EvolutionUpsert) {
  if (!/messages[._]upsert/i.test(p.event) || p.data.key.fromMe) return null;
  const text = p.data.message?.conversation ?? p.data.message?.extendedTextMessage?.text;
  if (!text || !/^\d{8,15}@s\.whatsapp\.net$/.test(p.data.key.remoteJid)) return null;
  return { phone: p.data.key.remoteJid.split("@")[0] ?? "", name: p.data.pushName, text };
}
export const samplePayload = (phone: string, name: string, text: string): EvolutionUpsert => ({
  event: "messages.upsert", instance: "agencia-principal",
  data: { key: { remoteJid: `${phone}@s.whatsapp.net`, fromMe: false, id: crypto.randomUUID().slice(0, 12).toUpperCase() }, pushName: name, message: { conversation: text } },
});
/** Espelhamento: aceita mensagens do cliente e as enviadas pela equipe no próprio WhatsApp. */
export function parseMirrored(p: EvolutionUpsert) {
  if (!/messages[._]upsert/i.test(p.event)) return null;
  const text = p.data.message?.conversation ?? p.data.message?.extendedTextMessage?.text;
  if (!text || !/^\d{8,15}@s\.whatsapp\.net$/.test(p.data.key.remoteJid)) return null;
  const fromMe = Boolean(p.data.key.fromMe);
  return { phone: p.data.key.remoteJid.split("@")[0] ?? "", name: fromMe ? undefined : p.data.pushName, text, from: (fromMe ? "agente" : "cliente") as "agente" | "cliente" };
}
