import type { Customer, Flow, Tour } from "@/lib/types";
const h = 3600_000, now = Date.now();
export const tours: Tour[] = [
  { id: "t1", name: "Passeio de Buggy nas Dunas", location: "Genipabu, RN", price: 280, image: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=600", description: "Buggy com ou sem emoção, lagoas e dromedários. Saída 8h, retorno 14h.", keywords: ["buggy", "dunas", "genipabu"] },
  { id: "t2", name: "Mergulho em Maracajaú", location: "Maracajaú, RN", price: 190, image: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600", description: "Piscinas naturais a 7 km da costa, snorkel incluso.", keywords: ["mergulho", "maracajaú", "maracajau", "snorkel", "piscinas"] },
  { id: "t3", name: "Catamarã Pôr do Sol", location: "Rio Potengi, RN", price: 150, image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=600", description: "2h navegando no pôr do sol com open bar de sucos.", keywords: ["catamarã", "catamara", "pôr do sol", "por do sol", "barco"] },
  { id: "t4", name: "Pipa Day Trip", location: "Praia da Pipa, RN", price: 220, image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600", description: "Dia inteiro em Pipa com parada na Baía dos Golfinhos.", keywords: ["pipa", "golfinhos"] },
];
let seq = 0;
const m = (from: "cliente" | "agente" | "bot", text: string, ago: number) => ({ id: `seed-${++seq}`, from, text, at: now - ago });
export const customers: Customer[] = [
  { id: "c1", name: "Mariana Costa", phone: "5584999112233", email: "mariana@email.com", city: "São Paulo, SP", createdAt: now - 30 * 24 * h, tags: ["interesse:Passeio de Buggy nas Dunas", "aguardando pagamento"], summary: "Quer o buggy com emoção para 2 adultos no dia 12. Aceitou o valor, aguardando o PIX.", interestTourId: "t1", lastInteraction: now - 3 * h, unread: 1,
    buffer: [m("cliente", "Oi! Quanto fica o buggy para 2 pessoas?", 5 * h), m("agente", "Olá Mariana! Fica R$ 560 para os dois, com emoção 🌵", 4.8 * h), m("cliente", "Perfeito, pode reservar dia 12. Me manda o PIX", 3.2 * h), m("bot", "PIX gerado: R$ 560,00 — válido por 2h.", 3 * h)],
    purchases: [{ id: "p1", tourId: "t3", date: "2025-12-20", value: 300, status: "realizado" }], pendingPayment: { value: 560, method: "PIX", expiresAt: now - 1 * h, tourId: "t1" } },
  { id: "c2", name: "Rafael Lima", phone: "5521988776655", city: "Rio de Janeiro, RJ", createdAt: now - 5 * 24 * h, tags: ["interesse:Mergulho em Maracajaú"], summary: "Perguntou sobre mergulho em Maracajaú para família de 4. Sumiu depois do preço.", interestTourId: "t2", lastInteraction: now - 26 * h, unread: 0,
    buffer: [m("cliente", "Vocês fazem mergulho em Maracajaú?", 27 * h), m("agente", "Fazemos sim! R$ 190 por pessoa, snorkel incluso.", 26.5 * h), m("cliente", "Somos 4, vou ver com a família", 26 * h)], purchases: [] },
  { id: "c3", name: "Juliana Rocha", phone: "5511977554433", email: "ju.rocha@email.com", city: "Campinas, SP", createdAt: now - 90 * 24 * h, tags: ["fechado", "cliente recorrente"], summary: "Fechou Pipa Day Trip para sábado. Já é cliente recorrente.", interestTourId: "t4", lastInteraction: now - 50 * h, unread: 0,
    buffer: [m("cliente", "Paguei o PIX da Pipa!", 51 * h), m("bot", "Pagamento confirmado ✅ Até sábado!", 50 * h)],
    purchases: [{ id: "p2", tourId: "t1", date: "2025-07-10", value: 560, status: "realizado" }, { id: "p3", tourId: "t2", date: "2025-07-12", value: 380, status: "realizado" }, { id: "p4", tourId: "t4", date: "2026-11-28", value: 440, status: "agendado" }] },
];
export const flows: Flow[] = [
  { id: "f1", name: "Régua de pagamento pendente", active: true, trigger: { type: "pagamento_pendente" }, steps: [
    { id: "s1", type: "lembrar_pagamento", config: { text: "Oi {nome}! Seu PIX de R$ {valor} para {passeio} expira em breve ⏳ Garanta sua vaga!" } },
    { id: "s2", type: "aguardar", config: { minutes: 60 } },
    { id: "s3", type: "lembrar_pagamento", config: { text: "Última chamada, {nome}! Ainda seguramos sua vaga no {passeio}." } } ] },
  { id: "f2", name: "Follow-up de interesse sem resposta", active: true, trigger: { type: "sem_resposta", minutes: 1440 }, steps: [
    { id: "s4", type: "followup_passeio", config: { withPhotos: true, discount: 10, text: "Oi {nome}, lembrei de você! O {passeio} está com 10% OFF esta semana 🌊" } },
    { id: "s5", type: "aplicar_tag", config: { tag: "follow-up enviado" } } ] },
  { id: "f3", name: "Boas-vindas ao fechar", active: false, trigger: { type: "tag_aplicada", value: "fechado" }, steps: [
    { id: "s6", type: "mensagem", config: { text: "Obrigado pela compra, {nome}! Em breve enviamos o voucher do {passeio} 🎉" } } ] },
];
