import { z } from "zod";
/** Formato do evento MESSAGES_UPSERT da Evolution API (campos usados). */
export const evolutionUpsertSchema = z.object({
  event: z.string(),
  instance: z.string().optional(),
  data: z.object({
    key: z.object({ remoteJid: z.string(), fromMe: z.boolean().optional(), id: z.string().optional() }),
    pushName: z.string().optional(),
    message: z.object({ conversation: z.string().optional(), extendedTextMessage: z.object({ text: z.string() }).optional() }).passthrough().optional(),
  }).passthrough(),
});
export type EvolutionUpsert = z.infer<typeof evolutionUpsertSchema>;
export function parseIncoming(p: EvolutionUpsert) {
  if (!/messages[._]upsert/i.test(p.event) || p.data.key.fromMe) return null;
  const text = p.data.message?.conversation ?? p.data.message?.extendedTextMessage?.text;
  if (!text) return null;
  return { phone: p.data.key.remoteJid.split("@")[0] ?? "", name: p.data.pushName, text };
}
export const samplePayload = (phone: string, name: string, text: string): EvolutionUpsert => ({
  event: "messages.upsert", instance: "agencia-principal",
  data: { key: { remoteJid: `${phone}@s.whatsapp.net`, fromMe: false, id: crypto.randomUUID().slice(0, 12).toUpperCase() }, pushName: name, message: { conversation: text } },
});
