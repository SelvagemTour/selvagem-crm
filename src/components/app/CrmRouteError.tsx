import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";

export function CrmRouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryError = useQueryErrorResetBoundary();
  return <div className="mx-auto max-w-lg space-y-4 p-8"><h1 className="font-display text-xl font-bold">Não foi possível abrir o CRM</h1><p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : "Verifique seu acesso e tente novamente."}</p><div className="flex gap-3"><Button onClick={async () => { queryError.reset(); await router.invalidate(); reset(); }}>Tentar novamente</Button><Link to="/auth" className="inline-flex items-center text-sm underline">Voltar ao login</Link></div></div>;
}

export function CrmNotFound() {
  return <div className="space-y-3 p-8"><h1 className="font-display text-xl font-bold">Página não encontrada</h1><Link to="/painel" className="text-sm underline">Voltar ao painel</Link></div>;
}