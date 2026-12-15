import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Compass, Eye, EyeOff, KeyRound, LockKeyhole, Mail, MessageCircle, ShieldCheck, Workflow } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

const authImage = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=630&fit=crop";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ redirect: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Entrar — Selvagem CRM" },
      { name: "description", content: "Acesse o Selvagem CRM e gerencie o atendimento e as vendas da sua agência." },
      { property: "og:title", content: "Entrar — Selvagem CRM" },
      { property: "og:description", content: "Acesso seguro ao CRM da sua agência de turismo." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: authImage },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: authImage },
    ],
  }),
  component: AuthPage,
});

type AuthMode = "login" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const destination = search.redirect?.startsWith("/") && !search.redirect.startsWith("//") ? search.redirect : "/painel";

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void navigate({ to: destination, replace: true });
    });
  }, [destination, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) throw resetError;
        setNotice("Enviamos um link para redefinir sua senha. Confira sua caixa de entrada.");
        return;
      }
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice("Conta criada! Confirme seu e-mail para liberar o acesso ao sistema.");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
      toast.success("Bem-vindo ao Selvagem CRM!");
      await navigate({ to: destination, replace: true });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      if (message.includes("Invalid login credentials")) setError("E-mail ou senha incorretos. Confira os dados e tente novamente.");
      else if (message.includes("convite") || message.includes("invite")) setError("Este e-mail precisa de um convite da equipe para criar uma conta.");
      else if (message.includes("already registered")) setError("Este e-mail já possui uma conta. Entre com sua senha.");
      else setError("Não foi possível concluir agora. Revise os dados e tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError("");
    setNotice("");
  };

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <img src={authImage} alt="Praia paradisíaca vista do alto" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-primary/75" />
        <div className="relative flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-card text-primary shadow-lg"><Compass className="h-6 w-6" /></div><div><div className="font-display text-xl font-extrabold">Selvagem CRM</div><div className="text-sm opacity-75">Turismo, vendas e relacionamento</div></div></div>
        <div className="relative max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-card/10 px-3 py-1.5 text-sm ring-1 ring-card/20"><ShieldCheck className="h-4 w-4" />Sua operação em um só lugar</div>
          <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight">Mais passeios vendidos. Menos oportunidades perdidas.</h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed opacity-80">Acompanhe as conversas do WhatsApp, preserve os combinados e organize cada negociação com resumos inteligentes.</p>
          <div className="mt-10 grid grid-cols-3 gap-4">{[
            { icon: MessageCircle, label: "Monitor de conversas" },
            { icon: Workflow, label: "Automações visuais" },
            { icon: CheckCircle2, label: "Funil de vendas" },
          ].map(({ icon: Icon, label }) => <div key={label} className="rounded-xl bg-card/10 p-4 ring-1 ring-card/15"><Icon className="mb-3 h-5 w-5" /><span className="text-sm font-medium">{label}</span></div>)}</div>
        </div>
        <p className="relative text-sm opacity-65">{"\n"}</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden"><div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Compass className="h-5 w-5" /></div><span className="font-display text-xl font-extrabold">Selvagem CRM</span></div>
          <div className="mb-8">
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-secondary text-secondary-foreground ring-1 ring-border"><KeyRound className="h-5 w-5" /></div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">{mode === "login" ? "Bem-vindo de volta" : mode === "signup" ? "Criar sua conta" : "Recuperar senha"}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mode === "login" ? "Entre com seus dados para acessar o painel da equipe." : mode === "signup" ? "Use a conta do Supabase conectado. O acesso ao CRM é reservado aos administradores e membros convidados." : "Informe seu e-mail e enviaremos um link seguro para criar uma nova senha."}</p>
          </div>

          {mode !== "forgot" && <div className="mb-6 grid grid-cols-2 rounded-lg bg-secondary p-1"><button type="button" onClick={() => switchMode("login")} className={`rounded-md px-4 py-2 text-sm font-semibold transition ${mode === "login" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Entrar</button><button type="button" onClick={() => switchMode("signup")} className={`rounded-md px-4 py-2 text-sm font-semibold transition ${mode === "signup" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Criar conta</button></div>}

          {notice ? <div className="rounded-xl border border-success/30 bg-success/10 p-5 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/15 text-success"><Mail className="h-6 w-6" /></div><h3 className="mt-4 font-display text-lg font-bold">Confira seu e-mail</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{notice}</p><Button className="mt-5" variant="outline" onClick={() => switchMode("login")}>Voltar para o login</Button></div> : (
            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-2"><Label htmlFor="email">E-mail</Label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@suaagencia.com.br" className="h-11 pl-10" /></div></div>
              {mode !== "forgot" && <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Senha</Label>{mode === "login" && <button type="button" onClick={() => switchMode("forgot")} className="text-xs font-semibold hover:underline">Esqueci minha senha</button>}</div><div className="relative"><LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" className="h-11 px-10" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>}
              {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
              <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? "Aguarde..." : mode === "login" ? "Entrar no sistema" : mode === "signup" ? "Criar conta" : "Enviar link de recuperação"}{!loading && <ArrowRight className="ml-2 h-4 w-4" />}</Button>
              {mode === "forgot" && <Button type="button" variant="ghost" className="w-full" onClick={() => switchMode("login")}>Voltar para o login</Button>}
            </form>
          )}
          <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">Acesso protegido. Ao continuar, você entra no ambiente seguro da sua equipe.</p>
          <Link to="/" className="sr-only">Página inicial</Link>
        </div>
      </section>
    </main>
  );
}
