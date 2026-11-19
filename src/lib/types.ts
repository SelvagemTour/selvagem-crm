export type MsgFrom = "cliente" | "agente" | "bot";
export interface Msg { id: string; from: MsgFrom; text: string; at: number; image?: string }
export interface Tour { id: string; name: string; location: string; price: number; image: string; description: string; keywords: string[] }
export interface Purchase { id: string; tourId: string; date: string; value: number; status: "realizado" | "agendado" | "pendente" }
export interface Customer {
  id: string; name: string; phone: string; email?: string; city?: string; createdAt: number;
  tags: string[]; summary: string; interestTourId?: string; lastInteraction: number;
  buffer: Msg[]; purchases: Purchase[]; unread: number;
  pendingPayment?: { value: number; method: "PIX" | "Link"; expiresAt: number; tourId: string };
}
export type TriggerType = "tag_aplicada" | "sem_resposta" | "pagamento_pendente" | "mensagem_recebida";
export type StepType = "aguardar" | "lembrar_pagamento" | "followup_passeio" | "mensagem" | "aplicar_tag" | "remover_tag";
export interface Step { id: string; type: StepType; config: { minutes?: number; text?: string; tag?: string; discount?: number; withPhotos?: boolean } }
export interface Flow { id: string; name: string; active: boolean; trigger: { type: TriggerType; value?: string; minutes?: number }; steps: Step[] }
export interface DispatchLog { id: string; customerId: string; flowId: string; flowName: string; action: string; text: string; at: number; status: "enviado" | "falhou" | "simulado" }
export interface EvolutionConfig { url: string; apiKey: string; instance: string; status: "desconectado" | "aguardando_qr" | "conectado"; webhookUrl: string }
