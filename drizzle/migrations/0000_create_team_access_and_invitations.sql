create type public.app_role as enum ('admin', 'gerente', 'atendente');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create index user_roles_user_id_idx on public.user_roles (user_id);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  email text not null,
  status text not null default 'convidado' check (status in ('ativo', 'convidado')),
  invited_by uuid,
  created_at timestamptz not null default now()
);
grant select, delete on public.team_members to authenticated;
grant all on public.team_members to service_role;
alter table public.team_members enable row level security;
create unique index team_members_email_lower_idx on public.team_members (lower(email));
create index team_members_user_id_idx on public.team_members (user_id);

create table public.team_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role public.app_role not null,
  status text not null default 'pendente' check (status in ('pendente', 'aceito', 'cancelado')),
  invited_by uuid not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.team_invitations to authenticated;
grant all on public.team_invitations to service_role;
alter table public.team_invitations enable row level security;
create unique index team_invitations_pending_email_idx on public.team_invitations (lower(email)) where status = 'pendente';
create index team_invitations_invited_by_idx on public.team_invitations (invited_by);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members
    where user_id = (select auth.uid())
  )
$$;
revoke execute on function public.is_team_member() from public, anon;
grant execute on function public.is_team_member() to authenticated, service_role;

create policy "Membros podem ver as funcoes da equipe"
on public.user_roles for select to authenticated
using ((select auth.uid()) = user_id or (select public.is_team_member()));

create policy "Membros podem ver a equipe"
on public.team_members for select to authenticated
using ((select public.is_team_member()));

create policy "Administradores podem remover membros"
on public.team_members for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Administradores podem ver convites"
on public.team_invitations for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Administradores podem criar convites"
on public.team_invitations for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')) and invited_by = (select auth.uid()));

create policy "Administradores podem atualizar convites"
on public.team_invitations for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Administradores podem excluir convites"
on public.team_invitations for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.handle_new_team_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invitation record;
begin
  if not exists (select 1 from public.team_members) then
    insert into public.team_members (user_id, email, status)
    values (new.id, lower(new.email), 'ativo');
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
    return new;
  end if;

  select * into invitation
  from public.team_invitations
  where lower(email) = lower(new.email) and status = 'pendente'
  limit 1;

  if not found then
    raise exception 'Este acesso exige um convite da equipe.';
  end if;

  insert into public.team_members (user_id, email, status, invited_by)
  values (new.id, lower(new.email), 'convidado', invitation.invited_by);
  insert into public.user_roles (user_id, role) values (new.id, invitation.role);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_team_user();

create or replace function public.handle_team_user_confirmed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    update public.team_members set status = 'ativo' where user_id = new.id;
    update public.team_invitations
      set status = 'aceito', accepted_at = now()
      where lower(email) = lower(new.email) and status = 'pendente';
  end if;
  return new;
end;
$$;

create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_team_user_confirmed();