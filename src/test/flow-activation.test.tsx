import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn() }));
vi.mock("@/lib/store", () => ({ useStore: () => ({ flows: [{ id: "f", name: "Meu fluxo", active: false, execution: "simulation", trigger: { type: "mensagem_recebida" }, steps: [{ id: "s", type: "mensagem", config: { text: "Olá" } }] }], saveFlow: mocks.save, deleteFlow: mocks.remove, logs: [], customers: [] }) }));
vi.mock("@/lib/crm.functions", () => ({ crmQueryOptions: { queryKey: ["crm"] } }));
vi.mock("@/components/flows/FlowCanvas", () => ({ FlowCanvas: () => <div>Editor</div> }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: object) => ({ options }), Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
import { Route } from "@/routes/_authenticated/fluxos";
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function mount() {
  const Component = Route.options.component!;
  render(<QueryClientProvider client={new QueryClient()}><Component /></QueryClientProvider>);
}
describe("ativação explícita", () => {
  it("salvar mantém o fluxo pausado", async () => {
    mocks.save.mockImplementation(async value => value); mount();
    fireEvent.click(screen.getByRole("button", { name: /^Salvar$/ }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalled());
    expect(mocks.save.mock.calls[0]?.[0]).toMatchObject({ active: false });
  });
  it("envio real só é salvo após confirmação", async () => {
    mocks.save.mockImplementation(async value => value); mount();
    fireEvent.change(screen.getByRole("combobox", { name: "Modo de execução" }), { target: { value: "live" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e ativar" }));
    expect(mocks.save).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toHaveTextContent("mensagens reais");
    fireEvent.click(screen.getByRole("button", { name: "Confirmar ativação real" }));
    await waitFor(() => expect(mocks.save.mock.calls[0]?.[0]).toMatchObject({ active: true, execution: "live" }));
  });
  it("falha ao salvar permanece visível e não fecha confirmação", async () => {
    mocks.save.mockRejectedValue(new Error("Falha ao salvar")); mount();
    fireEvent.change(screen.getByRole("combobox", { name: "Modo de execução" }), { target: { value: "live" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e ativar" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar ativação real" }));
    await waitFor(() => expect(screen.getByRole("alertdialog")).toHaveTextContent("Falha ao salvar"));
  });
});
