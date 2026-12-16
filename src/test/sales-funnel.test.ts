import { describe, expect, it } from "vitest";
import { customerStageValue, getSalesStage, tagsForSalesStage } from "@/lib/sales-funnel";
import { customers } from "./fixtures/mock-data";

describe("funil de vendas", () => {
  it("mantém Mariana em aguardando pagamento mesmo com tag de interesse", () => {
    expect(getSalesStage({ ...customers[0]!, purchases: [], reservationCount: 0 })).toBe("pagamento");
  });

  it("move um interessado para fechado removendo a cobrança pendente da etapa", () => {
    const tags = tagsForSalesStage(["interesse:Pipa Day Trip", "aguardando pagamento"], "fechado");
    expect(tags).toContain("fechado");
    expect(tags).not.toContain("aguardando pagamento");
    expect(tags).toContain("interesse:Pipa Day Trip");
  });

  it("marca um lead sem passeio como interessado ao mudar de etapa", () => {
    const tags = tagsForSalesStage(["novo lead"], "interessado");
    expect(tags).toContain("interesse:A definir");
  });

  it("usa o valor pendente de R$ 560 da Mariana no funil", () => {
    expect(customerStageValue({ ...customers[0]!, purchases: [], reservationCount: 0 })).toBe(560);
  });
  it("prioriza vendas confirmadas sobre cobrança pendente", () => {
    const customer = { ...customers[0]!, totalSales: 300, reservationCount: 1 };
    expect(getSalesStage(customer)).toBe("fechado");
    expect(customerStageValue(customer)).toBe(300);
  });
});
