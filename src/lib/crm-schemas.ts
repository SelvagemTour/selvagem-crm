import { z } from 'zod';
export const messageSchema = z.object({ id: z.string().min(1).max(200), from: z.enum(['cliente','agente','bot']), text: z.string().max(10000), at: z.number().nonnegative(), image: z.string().url().optional() });
export const customerSchema = z.object({
  id: z.string().min(1).max(100), phone: z.string().regex(/^\d{8,15}$/), name: z.string().min(1).max(200),
  email: z.string().max(255).optional(), city: z.string().max(200).optional(), createdAt: z.number(), lastInteraction: z.number(),
  tags: z.array(z.string().max(100)).max(100), aiTags: z.array(z.string().max(100)).max(100).optional(), manualTags: z.array(z.string().max(100)).max(100).optional(), summary: z.string().max(5000), interestTourId: z.string().max(100).optional(),
  buffer: z.array(messageSchema).max(8), unread: z.number().int().nonnegative(), totalSales: z.number().nonnegative().optional(), reservationCount: z.number().int().nonnegative().optional(),
  purchases: z.array(z.object({id:z.string(),tourId:z.string(),date:z.string(),value:z.number().nonnegative(),status:z.enum(['realizado','agendado','pendente'])})).max(1000),
  pendingPayment: z.object({ value:z.number().nonnegative(), method:z.enum(['PIX','Link']), expiresAt:z.number(), tourId:z.string() }).optional(),
  instance: z.string().max(100).optional(),
  channelName: z.string().max(200).optional(),
  source: z.string().max(100).optional(),
  ownerName: z.string().max(120).optional(),
  travelDate: z.string().max(40).optional(),
  peopleCount: z.number().int().min(1).max(500).optional(),
  estimatedValue: z.number().nonnegative().max(10000000).optional(),
  nextFollowUp: z.string().max(40).optional(),
  notes: z.string().max(10000).optional(),
});
export const flowSchema = z.object({ id:z.string().min(1).max(100),name:z.string().max(200),active:z.boolean(),execution:z.enum(['simulation','live']).optional().default('simulation'),trigger:z.object({type:z.enum(['tag_aplicada','sem_resposta','pagamento_pendente','mensagem_recebida']),value:z.string().max(200).optional(),minutes:z.number().nonnegative().optional()}),steps:z.array(z.object({id:z.string(),type:z.enum(['aguardar','lembrar_pagamento','followup_passeio','mensagem','aplicar_tag','remover_tag','condicao']),config:z.object({minutes:z.number().nonnegative().optional(),text:z.string().max(10000).optional(),tag:z.string().max(100).optional(),discount:z.number().min(0).max(100).optional(),withPhotos:z.boolean().optional()})})).max(200),graph:z.object({nodes:z.array(z.object({id:z.string(),position:z.object({x:z.number(),y:z.number()})})).max(201),edges:z.array(z.object({id:z.string(),source:z.string(),target:z.string(),sourceHandle:z.string().optional()})).max(400)}).optional()});
export const tourSchema=z.object({id:z.string().min(1).max(100),name:z.string().min(1).max(200),location:z.string().max(200),price:z.number().nonnegative(),image:z.union([z.string().url(),z.literal('')]),description:z.string().optional().default(''),keywords:z.array(z.string().max(100)).max(50)});
export function validateEvolutionUrl(value: string): string {
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if(url.protocol !== 'https:' || url.username || url.password || url.port && url.port !== '443' || host === 'localhost' || !host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':') || /\.(localhost|local|internal|test|invalid)$/.test(host)) throw new Error('Use o endereço HTTPS público do servidor Evolution.');
  url.search='';url.hash='';
  return url.toString().replace(/\/$/, '');
}
export function tokensMatch(expected: string, actual: string): boolean {
  let difference=expected.length ^ actual.length;
  for(let i=0;i<expected.length;i++) difference |= expected.charCodeAt(i) ^ (actual.charCodeAt(i) || 0);
  return expected.length >= 32 && difference === 0;
}
