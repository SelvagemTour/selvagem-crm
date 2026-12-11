import { describe, expect, it } from "vitest";
import { analyze, pushBuffer, BUFFER_SIZE } from "@/lib/ai-mock";
import { tours } from "./fixtures/mock-data";
import type { Customer } from "@/lib/types";
const base = (texts: string[]): Customer => ({ id: "x", name: "A", phone: "1", createdAt: 0, tags: [], summary: "", lastInteraction: 0, purchases: [], unread: 0,
  buffer: texts.map((t, i) => ({ id: String(i), from: "cliente", text: t, at: i })) });
describe("buffer enxuto e tags", () => {
  it("mantém apenas as últimas mensagens", () => {
    let b = base([]).buffer; for (let i = 0; i < 20; i++) b = pushBuffer(b, { id: String(i), from: "cliente", text: `m${i}`, at: i });
    expect(b).toHaveLength(BUFFER_SIZE); expect(b.at(-1)?.text).toBe("m19");
  });
  it("marca interesse e aguardando pagamento", () => {
    const r = analyze(base(["quero o buggy, me manda o pix"]), tours);
    expect(r.tags).toContain("interesse:Passeio de Buggy nas Dunas"); expect(r.tags).toContain("aguardando pagamento");
  });
  it("marca fechado quando cliente paga", () => {
    expect(analyze(base(["paguei o mergulho"]), tours).tags).toContain("fechado");
  });
});
