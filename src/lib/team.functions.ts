import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type TeamRole = "admin" | "gerente" | "atendente" | "comercial";
export interface TeamMemberDTO {
  id: string;
  userId: string;
  email: string;
  status: string;
  createdAt: string;
  role: TeamRole | null;
}

export const getTeamDirectory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("crm_is_member");
    if (accessError || !allowed) throw new Error("Sua conta não tem acesso ao CRM. Solicite um convite ao administrador.");
    const { data: members, error } = await context.supabase
      .from("crm_team_members")
      .select("id, user_id, email, role, status, created_at")
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar a equipe.");

    const { data: isAdmin, error: adminError } = await context.supabase.rpc("crm_is_admin");
    if (adminError) throw new Error("Não foi possível validar seu acesso.");

    const { data: invitations, error: invitationError } = await context.supabase
      .from("crm_team_invitations")
      .select("id,email,role,created_at")
      .eq("status", "pendente")
      .order("created_at", { ascending: true })
      .limit(100);
    if (invitationError) throw new Error("Não foi possível carregar os convites.");

    return {
      currentUserId: context.userId,
      isAdmin: Boolean(isAdmin),
      members: [...members.map((member) => ({
        id: member.id,
        userId: member.user_id,
        email: member.email,
        status: member.status,
        createdAt: member.created_at,
        role: member.role as TeamRole,
      })), ...(invitations ?? []).map((invitation) => ({ id: invitation.id, userId: "", email: invitation.email, role: invitation.role as TeamRole, status: "convidado", createdAt: invitation.created_at }))] satisfies TeamMemberDTO[],
    };
  });

export const teamQueryOptions = queryOptions({
  queryKey: ["team-directory"],
  queryFn: () => getTeamDirectory(),
});

function requestOrigin(): string {
  const request = getRequest();
  const url = new URL(request.url);
  const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
  return sandboxHost ? `https://${sandboxHost}` : url.origin;
}

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    email: z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(255),
    role: z.enum(["admin", "gerente", "atendente"]),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("crm_is_admin");
    if (!isAdmin) throw new Error("Somente administradores podem convidar membros.");

    const { data: existingMember } = await context.supabase
      .from("crm_team_members")
      .select("id")
      .ilike("email", data.email)
      .maybeSingle();
    if (existingMember) throw new Error("Este e-mail já faz parte da equipe.");

    const { data: invitation, error } = await context.supabase
      .from("crm_team_invitations")
      .insert({ email: data.email, role: data.role, invited_by: context.userId })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("Já existe um convite pendente para este e-mail.");
      throw new Error("Não foi possível registrar o convite.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existingAccount, error: accountError } = await supabaseAdmin
      .from("profiles").select("id,email").eq("email", data.email).maybeSingle();
    if (accountError) {
      await context.supabase.from("crm_team_invitations").delete().eq("id", invitation.id);
      throw new Error("Não foi possível verificar a conta convidada.");
    }
    if (existingAccount?.email) {
      const { error: memberError } = await supabaseAdmin.from("crm_team_members").insert({ user_id: existingAccount.id, email: existingAccount.email, role: data.role, status: "ativo" });
      if (memberError) {
        await context.supabase.from("crm_team_invitations").delete().eq("id", invitation.id);
        throw new Error("Não foi possível liberar o acesso ao CRM.");
      }
      const { error: statusError } = await supabaseAdmin.from("crm_team_invitations").update({ status: "aceito" }).eq("id", invitation.id);
      if (statusError) throw new Error("Acesso liberado, mas não foi possível atualizar o convite. Atualize a equipe antes de tentar novamente.");
      return { ok: true as const, existingAccount: true };
    }
    const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: `${requestOrigin()}/auth`,
    });
    if (inviteError) {
      console.error("Falha ao enviar convite de equipe:", inviteError.message);
      await context.supabase.from("crm_team_invitations").delete().eq("id", invitation.id);
      throw new Error("Não foi possível enviar o convite. Tente novamente.");
    }

    return { ok: true as const, existingAccount: false };
  });
