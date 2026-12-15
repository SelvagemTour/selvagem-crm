import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate = (input: unknown) => input;
  const builder = { middleware: () => builder, inputValidator: (validator: typeof validate) => { validate = validator; return builder; }, handler: (handler: (input: { data: unknown; context: unknown }) => Promise<unknown>) => (input: { data: unknown }) => handler({ data: validate(input.data), context: {} }) };
  return builder;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { sendCrmMessage, createConversation } from "@/lib/crm.functions";

describe("CRM somente observador", () => {
  it("bloqueia envio mesmo se o endpoint for chamado diretamente", async () => {
    await expect(sendCrmMessage({ data: { id: "test", text: "Não enviar" } })).rejects.toThrow("somente leitura");
  });
  it("não cria conversa manual pelo CRM", async () => {
    await expect(createConversation({ data: { phone: "5584991122334", name: "Teste" } })).rejects.toThrow("automaticamente");
  });
});