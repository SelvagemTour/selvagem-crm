create table public.crm_ai_secrets (id text primary key default 'primary' check(id='primary'), encrypted_openai_key text not null, updated_at timestamptz not null default now());
grant all on public.crm_ai_secrets to service_role;
alter table public.crm_ai_secrets enable row level security;
create table public.crm_ai_settings (id text primary key default 'primary' check(id='primary'), model text not null default 'gpt-4o-mini', enabled boolean not null default true, last_error text, updated_at timestamptz not null default now());
grant select on public.crm_ai_settings to authenticated; grant all on public.crm_ai_settings to service_role;
alter table public.crm_ai_settings enable row level security;
create policy crm_ai_settings_read on public.crm_ai_settings for select to authenticated using ((select public.crm_is_active_member()));