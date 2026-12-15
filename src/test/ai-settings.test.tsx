import { Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ save: vi.fn(), info: { isAdmin: true, hasKey: false, enabled: false, model: "gpt-4o-mini", lastError: null, lastSuccessAt: null } }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => mocks.save }));
vi.mock("@/lib/ai.functions", () => ({ aiSettingsOperation: mocks.save, aiSettingsQueryOptions: { queryKey: ["ai-settings"], queryFn: async () => mocks.info } }));
import { AiSettings } from "@/components/app/AiSettings";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

afterEach(() => { cleanup(); vi.clearAllMocks(); });
function mount(isAdmin = true) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  queryClient.setQueryData(["ai-settings"], { ...mocks.info, isAdmin });
  render(<QueryClientProvider client={queryClient}><Suspense fallback="Carregando"><AiSettings /></Suspense></QueryClientProvider>);
}
describe("configuração administrativa da OpenAI", () => {
  it("salva a chave e a ativação usando a operação protegida", async () => {
    mocks.save.mockResolvedValue({ ...mocks.info, hasKey: true, enabled: true });
    mount();
    fireEvent.change(screen.getByLabelText("Chave da OpenAI"), { target: { value: "sk-chave-ficticia-somente-teste" } });
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Testar chave e salvar" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ data: { action: "save", model: "gpt-4o-mini", enabled: true, apiKey: "sk-chave-ficticia-somente-teste" } }, expect.anything()));
    await waitFor(() => expect(screen.getByLabelText("Chave da OpenAI")).toHaveValue(""));
  });
  it("não oferece controles de configuração a membros sem administração", () => {
    mount(false);
    expect(screen.queryByLabelText("Chave da OpenAI")).not.toBeInTheDocument();
    expect(screen.getByText("Somente administradores podem alterar a chave e ativar a IA.")).toBeInTheDocument();
  });
});