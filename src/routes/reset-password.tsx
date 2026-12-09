import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Compass, KeyRound, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — Selvagem CRM" },
      { name: "description", content: "Crie uma nova senha para acessar o Selvagem CRM." },
      { property: "og:title", content: "Redefinir senha — Selvagem CRM" },
      { property: "og:description", content: "Recupere seu acesso ao Selvagem CRM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (params.get("type") === "recovery") setReady(true);
    else setError("Este link de recuperação é inválido ou já foi utilizado. Solicite um novo link.");
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) { setError("A nova senha precisa ter pelo menos 8 caracteres."); return; }
    if (password !== confirmation) { setError("As senhas não coincidem."); return; }
    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) { setError("Não foi possível alterar a senha. Solicite um novo link e tente novamente."); return; }
    toast.success("Senha atualizada com sucesso!");
    await navigate({ to: "/painel", replace: true });
  };

  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-lg sm:p-8">
        <div className="mb-8 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Compass className="h-5 w-5" /></div><span className="font-display text-xl font-extrabold">Selvagem CRM</span></div>
        <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-secondary ring-1 ring-border"><KeyRound className="h-5 w-5" /></div>
        <h1 className="font-display text-2xl font-extrabold">Crie uma nova senha</h1>
        <p className="mt-2 text-sm text-muted-foreground">Escolha uma senha segura com pelo menos 8 caracteres.</p>
        {ready ? <form onSubmit={submit} className="mt-7 space-y-5">
          <div className="space-y-2"><Label htmlFor="new-password">Nova senha</Label><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 pl-10" /></div></div>
          <div className="space-y-2"><Label htmlFor="confirm-password">Confirme a nova senha</Label><Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="h-11" /></div>
          {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
          <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? "Salvando..." : "Salvar nova senha"}</Button>
        </form> : <div className="mt-6"><div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error || "Validando seu link..."}</div><Button asChild variant="outline" className="mt-5 w-full"><Link to="/auth">Solicitar novo link</Link></Button></div>}
      </section>
    </main>
  );
}
