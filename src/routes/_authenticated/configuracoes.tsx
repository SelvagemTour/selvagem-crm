import { crmQueryOptions } from "@/lib/crm.functions";
import { aiSettingsQueryOptions } from "@/lib/ai.functions";
import { EvolutionSettings } from "@/components/app/EvolutionSettings";
import { SimulatorPanel } from "@/components/app/SimulatorPanel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AiSettings } from "@/components/app/AiSettings";
import { CrmRouteError, CrmNotFound } from "@/components/app/CrmRouteError";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock3, Mail, Plus, ShieldCheck, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { inviteTeamMember, teamQueryOptions, type TeamRole } from "@/lib/team.functions";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; flow?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(typeof search["flow"] === "string" ? { flow: search["flow"] } : {}),
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(teamQueryOptions),
      context.queryClient.ensureQueryData(crmQueryOptions),
      context.queryClient.ensureQueryData(aiSettingsQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "Configurações — Selvagem CRM" },
      { name: "description", content: "Configure os resumos com OpenAI e organize os acessos da equipe." },
      { property: "og:title", content: "Configurações — Selvagem CRM" },
      { property: "og:description", content: "OpenAI, equipe e permissões do Selvagem CRM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Configuracoes,
  errorComponent: CrmRouteError,
  notFoundComponent: CrmNotFound,
});

const roleLabels: Record<TeamRole, string> = { admin: "Administrador", gerente: "Gerente", atendente: "Atendente", comercial: "Comercial" };
const roleDescriptions: Record<TeamRole, string> = {
  admin: "Acesso ao CRM e gestão dos convites da equipe.",
  gerente: "Acesso às páginas de atendimento, clientes, vendas e automações.",
  atendente: "Acesso às páginas operacionais do CRM, sem gestão de convites.",
  comercial: "Acesso restrito ao número comercial próprio e seus clientes, sem automações.",
};

function Configuracoes() {
  const { data } = useSuspenseQuery(teamQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = ["equipe", "ia", "evolution", "simulador"].includes(search.tab ?? "") ? search.tab! : "equipe";
  const queryClient = useQueryClient();
  const invite = useServerFn(inviteTeamMember);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("atendente");
  const [saving, setSaving] = useState(false);

  const active = data.members.filter((member) => member.status === "ativo").length;
  const invited = data.members.filter((member) => member.status === "convidado").length;
  const admins = data.members.filter((member) => member.role === "admin").length;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await invite({ data: { email, role } });
      toast.success(result.existingAccount ? `Acesso ao CRM liberado para ${email}. Use a senha já existente.` : `Convite enviado para ${email}.`);
      setEmail("");
      setRole("atendente");
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: teamQueryOptions.queryKey });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar o convite.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Configurações"
        subtitle="Gerencie equipe, OpenAI, Evolution API e testes de automações."
        actions={
          <Button onClick={() => setOpen(true)} disabled={!data.isAdmin} title={!data.isAdmin ? "Somente administradores podem convidar" : undefined}>
            <Plus className="mr-2 h-4 w-4" />
            Convidar membro
          </Button>
        }
      />
      <div className="space-y-6 p-4 lg:p-8">
        <Tabs value={tab} onValueChange={(value) => void navigate({ search: (prev) => ({ ...prev, tab: value }) })}>
          <TabsList className="mb-6 flex h-auto flex-wrap justify-start">
            <TabsTrigger value="equipe">Equipe</TabsTrigger>
            {data.isAdmin && <TabsTrigger value="ia">Inteligência Artificial</TabsTrigger>}
            <TabsTrigger value="evolution">Conexão WhatsApp</TabsTrigger>
            {data.isAdmin && <TabsTrigger value="simulador">Simulador</TabsTrigger>}
          </TabsList>
          {data.isAdmin && (
            <TabsContent value="ia">
              <AiSettings />
            </TabsContent>
          )}
          <TabsContent value="evolution">
            <EvolutionSettings />
          </TabsContent>
          {data.isAdmin && (
            <TabsContent value="simulador">
              <SimulatorPanel requestedFlow={search.flow} />
            </TabsContent>
          )}
          <TabsContent value="equipe" className="space-y-6">
            <section className="grid gap-4 sm:grid-cols-3" aria-label="Resumo da equipe">
              {[
                { label: "Membros ativos", value: active, detail: `${data.members.length} pessoas na equipe`, icon: Users },
                { label: "Convites pendentes", value: invited, detail: "Aguardando confirmação do e-mail", icon: Mail },
                { label: "Administradores", value: admins, detail: "Podem gerenciar novos acessos", icon: ShieldCheck },
              ].map(({ label, value, detail, icon: Icon }) => (
                <div key={label} className="flex items-center gap-4 rounded-xl border bg-card p-5">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">{label}</div>
                    <div className="font-display text-2xl font-bold">{value}</div>
                    <div className="text-xs text-muted-foreground">{detail}</div>
                  </div>
                </div>
              ))}
            </section>

            {!data.isAdmin && (
              <div className="flex items-center gap-3 rounded-xl border bg-secondary p-4 text-sm">
                <ShieldCheck className="h-5 w-5 shrink-0 text-muted-foreground" />
                <p>
                  <span className="font-semibold">Visualização da equipe.</span> Somente administradores podem enviar convites.
                </p>
              </div>
            )}

            <section className="overflow-hidden rounded-xl border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold">Membros da equipe</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Contas com acesso ao Selvagem CRM.</p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{data.members.length} membros</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm">
                  <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">E-mail</th>
                      <th className="px-3 py-3">Função</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Entrada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.members.map((member) => (
                      <tr key={member.id} className="border-t">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="grid h-9 w-9 place-items-center rounded-full bg-accent font-bold text-accent-foreground">
                              {member.email[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div className="font-semibold">{member.email}</div>
                              {member.userId === data.currentUserId && <div className="text-xs text-muted-foreground">Sua conta</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold">
                            <UserCog className="h-3.5 w-3.5" />
                            {member.role ? roleLabels[member.role] : "Sem função"}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          {member.status === "ativo" ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                              <CheckCircle2 className="h-4 w-4" />
                              Ativo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                              <Clock3 className="h-4 w-4" />
                              Convite enviado
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right text-xs text-muted-foreground">
                          {new Date(member.createdAt).toLocaleDateString("pt-BR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <div className="mb-4">
                <h2 className="font-display text-base font-bold">Níveis de acesso</h2>
                <p className="mt-1 text-sm text-muted-foreground">Escolha a função adequada ao convidar cada pessoa.</p>
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                {(Object.keys(roleLabels) as TeamRole[]).map((item) => (
                  <div key={item} className="rounded-xl border bg-card p-5">
                    <div className="flex items-center gap-2 font-semibold">
                      <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                      {roleLabels[item]}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{roleDescriptions[item]}</p>
                  </div>
                ))}
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Convidar um membro</DialogTitle>
            <DialogDescription>A pessoa receberá um e-mail para confirmar o acesso e definir a senha.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="invite-email">E-mail do membro</Label>
              <Input
                id="invite-email"
                type="email"
                required
                autoComplete="off"
                placeholder="membro@suaagencia.com.br"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Função de acesso</Label>
              <Select value={role} onValueChange={(value) => setRole(value as TeamRole)}>
                <SelectTrigger aria-label="Função de acesso">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(roleLabels) as TeamRole[]).map((item) => (
                    <SelectItem key={item} value={item}>
                      {roleLabels[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs leading-relaxed text-muted-foreground">{roleDescriptions[role]}</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                <Mail className="mr-2 h-4 w-4" />
                {saving ? "Enviando..." : "Enviar convite"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
