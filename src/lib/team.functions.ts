import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type TeamRole = "admin" | "gerente" | "atendente";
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
    const { data: members, error } = await context.supabase
      .from("team_members")
      .select("id, user_id, email, status, created_at")
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar a equipe.");

    const userIds = members.map((member) => member.user_id);
    const { data: roles, error: rolesError } = await context.supabase
      .from("user_roles")
      .select("user_id, role")
      .in("user_id", userIds);
    if (rolesError) throw new Error("Não foi possível carregar as permissões.");

    const { data: isAdmin, error: adminError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (adminError) throw new Error("Não foi possível validar seu acesso.");

    return {
      currentUserId: context.userId,
      isAdmin: Boolean(isAdmin),
      members: members.map((member) => ({
        id: member.id,
        userId: member.user_id,
        email: member.email,
        status: member.status,
        createdAt: member.created_at,
        role: roles.find((role) => role.user_id === member.user_id)?.role ?? null,
      })) satisfies TeamMemberDTO[],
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
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Somente administradores podem convidar membros.");

    const { data: existingMember } = await context.supabase
      .from("team_members")
      .select("id")
      .ilike("email", data.email)
      .maybeSingle();
    if (existingMember) throw new Error("Este e-mail já faz parte da equipe.");

    const { data: invitation, error } = await context.supabase
      .from("team_invitations")
      .insert({ email: data.email, role: data.role, invited_by: context.userId })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("Já existe um convite pendente para este e-mail.");
      throw new Error("Não foi possível registrar o convite.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: `${requestOrigin()}/auth`,
    });
    if (inviteError) {
      console.error("Falha ao enviar convite de equipe:", inviteError.message);
      await context.supabase.from("team_invitations").delete().eq("id", invitation.id);
      throw new Error("Não foi possível enviar o convite. Tente novamente.");
    }

    return { ok: true as const };
  });
