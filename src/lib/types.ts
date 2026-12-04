export type MsgFrom = "cliente" | "agente" | "bot";
export interface Msg { id: string; from: MsgFrom; text: string; at: number; image?: string | undefined }
export interface Tour { id: string; name: string; location: string; price: number; image: string; description: string; keywords: string[] }
export interface Purchase { id: string; tourId: string; date: string; value: number; status: "realizado" | "agendado" | "pendente" }
export interface Customer {
  id: string; name: string; phone: string; email?: string | undefined; city?: string | undefined; createdAt: number;
  tags: string[]; summary: string; interestTourId?: string | undefined; lastInteraction: number;
  buffer: Msg[]; purchases: Purchase[]; unread: number;
  pendingPayment?: { value: number; method: "PIX" | "Link"; expiresAt: number; tourId: string } | undefined;
}
export type TriggerType = "tag_aplicada" | "sem_resposta" | "pagamento_pendente" | "mensagem_recebida";
export type StepType = "aguardar" | "lembrar_pagamento" | "followup_passeio" | "mensagem" | "aplicar_tag" | "remover_tag" | "condicao" | "gerar_pix" | "mover_funil";
export interface Step { id: string; type: StepType; config: { minutes?: number | undefined; text?: string | undefined; tag?: string | undefined; discount?: number | undefined; withPhotos?: boolean | undefined; image?: string | undefined; buttons?: string[] | undefined; stage?: string | undefined } }
export interface FlowNode { id: string; position: { x: number; y: number }; step: Step | null }
export interface FlowEdge { id: string; source: string; target: string; sourceHandle?: string | null | undefined }
export interface FlowGraph { nodes: FlowNode[]; edges: FlowEdge[] }
export interface Flow { id: string; name: string; active: boolean; trigger: { type: TriggerType; value?: string | undefined; minutes?: number | undefined }; steps: Step[]; graph?: FlowGraph | undefined }
export interface DispatchLog { id: string; customerId: string; flowId: string; flowName: string; action: string; text: string; at: number; status: "enviado" | "falhou" | "simulado" }
export interface EvolutionConfig { url: string; apiKey: string; instance: string; status: "desconectado" | "aguardando_qr" | "conectado"; webhookUrl: string }
