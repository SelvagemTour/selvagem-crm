create function public.crm_ai_configured() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.crm_ai_secrets s join public.crm_ai_settings c on c.id=s.id where c.enabled) $$;
revoke all on function public.crm_ai_configured() from public,anon;
grant execute on function public.crm_ai_configured() to authenticated,service_role;
create or replace function public.crm_append_message(_phone text, _name text, _message jsonb, _receipt_id text default null) returns jsonb language plpgsql security invoker set search_path=public as $$
declare c public.crm_customers; n bigint; b jsonb; mid text; begin
if _receipt_id is not null then
insert into public.crm_webhook_receipts(id) values(_receipt_id) on conflict do nothing;
if not found then return null; end if;
end if;
n := floor(extract(epoch from clock_timestamp())*1000)::bigint;
insert into public.crm_customers(phone,data) values(_phone,jsonb_build_object('name',coalesce(nullif(_name,''),_phone),'phone',_phone,'createdAt',n,'lastInteraction',n,'tags',jsonb_build_array('novo lead'),'summary','','buffer','[]'::jsonb,'purchases','[]'::jsonb,'unread',0)) on conflict(phone) do nothing;
select * into c from public.crm_customers where phone=_phone for update;
mid:=_message->>'id';
if exists(select 1 from jsonb_array_elements(c.data->'buffer') x where x->>'id'=mid) then return c.data||jsonb_build_object('id',c.id); end if;
select coalesce(jsonb_agg(v order by ord),'[]'::jsonb) into b from (select v,ord from jsonb_array_elements((c.data->'buffer')||jsonb_build_array(_message)) with ordinality t(v,ord) order by ord desc limit 8) q;
c.data:=c.data||jsonb_build_object('id',c.id,'buffer',b,'lastInteraction',n,'unread',coalesce((c.data->>'unread')::int,0)+case when _message->>'from'='cliente' then 1 else 0 end);
if _message->>'from'='cliente' and (coalesce(c.data->>'summary','')='' or not public.crm_ai_configured()) then c.data:=c.data||jsonb_build_object('summary',left(_message->>'text',500)); end if;
update public.crm_customers set data=c.data,updated_at=now() where id=c.id;
return c.data;
end $$;