import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => mocks.remove }));
vi.mock("@/lib/crm.functions", () => ({ deleteCrmCustomer: mocks.remove, deleteAllCrmCustomers: mocks.remove, getCrm: vi.fn(), crmQueryOptions: { queryKey: ["crm"] } }));
import { DeleteAllCustomers, DeleteCustomer } from "@/components/app/DeleteCustomer";
const customer = { id: "c1", name: "Contato", tags: ["cliente"], summary: "Resumo", buffer: [{ id: "msg" }], purchases: [{ id: "venda" }], unread: 1 };
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function mount(conversation: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["crm"], { customers: [customer], logs: [{ customerId: "c1" }] });
  render(<QueryClientProvider client={client}><DeleteCustomer id="c1" name="Contato" conversation={conversation} /></QueryClientProvider>);
  return client;
}
describe("exclusões confirmadas", () => {
  it("exclusão em massa aguarda confirmação e limpa cards somente após sucesso", async () => {
    mocks.remove.mockResolvedValue({ deleted: 1 });
    const client = new QueryClient();
    client.setQueryData(["crm"], { customers: [customer], logs: [{ customerId: "c1" }] });
    render(<QueryClientProvider client={client}><DeleteAllCustomers count={1} /></QueryClientProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Excluir todos os cards" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Excluir todos$/ }));
    await waitFor(() => expect(client.getQueryData(["crm"])).toEqual({ customers: [], logs: [] }));
    expect(mocks.remove.mock.calls[0]?.[0]).toEqual({ data: { confirmation: "EXCLUIR" } });
  });
  it("excluir conversa exige confirmação e preserva cliente, tags e vendas", async () => {
    mocks.remove.mockResolvedValue({ ok: true }); const client = mount(true);
    fireEvent.click(screen.getByRole("button", { name: "Excluir conversa de Contato" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir conversa" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith({ data: { id: "c1", mode: "conversation" } }, expect.anything()));
    await waitFor(() => expect(client.getQueryData<{ customers: typeof customer[] }>(["crm"])?.customers[0]?.summary).toBe(""));
    expect(client.getQueryData<{ customers: typeof customer[] }>(["crm"])?.customers[0]).toMatchObject({ id: "c1", tags: ["cliente"], purchases: [{ id: "venda" }], buffer: [] });
  });
  it("excluir cliente remove contato e registros associados da lista", async () => {
    mocks.remove.mockResolvedValue({ ok: true }); const client = mount(false);
    fireEvent.click(screen.getByRole("button", { name: "Excluir cliente de Contato" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir cliente e conversa" }));
    await waitFor(() => expect(client.getQueryData(["crm"])).toEqual({ customers: [], logs: [] }));
    expect(mocks.remove.mock.calls[0]?.[0]).toEqual({ data: { id: "c1", mode: "customer" } });
  });
  it("falha na exclusão mantém os dados e permite tentar novamente", async () => {
    mocks.remove.mockRejectedValue(new Error("Falha ao excluir")); const client = mount(true);
    fireEvent.click(screen.getByRole("button", { name: "Excluir conversa de Contato" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir conversa" }));
    await screen.findByRole("alert");
    expect(client.getQueryData<{ customers: typeof customer[] }>(["crm"])?.customers).toEqual([customer]);
  });
});
