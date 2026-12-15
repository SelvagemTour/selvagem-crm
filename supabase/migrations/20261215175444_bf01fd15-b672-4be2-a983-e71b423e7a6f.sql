CREATE OR REPLACE FUNCTION public.crm_delete_customer(_id text, _mode text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.crm_is_member() THEN RAISE EXCEPTION 'Acesso CRM negado'; END IF;
 IF _mode NOT IN ('conversation','customer') OR _mode IS NULL OR length(_id)>100 THEN RAISE EXCEPTION 'Exclusão inválida'; END IF;
 IF _mode='customer' THEN
  DELETE FROM public.crm_customers WHERE id=_id;
 ELSE
  UPDATE public.crm_customers SET data=data||jsonb_build_object('buffer','[]'::jsonb,'summary','','unread',0),updated_at=now() WHERE id=_id;
 END IF;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.crm_delete_customer(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crm_delete_customer(text,text) TO authenticated;
COMMENT ON FUNCTION public.crm_delete_customer(text,text) IS 'Members may clear a CRM conversation or delete a CRM customer; reservation profiles, reservations and webhook receipts remain untouched.';

CREATE OR REPLACE FUNCTION public.crm_phone_key(_phone text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE WHEN length(digits) IN (12,13) AND left(digits,2)='55' THEN substr(digits,3) ELSE digits END FROM (SELECT regexp_replace(coalesce(_phone,''),'[^0-9]','','g') AS digits) p
$$;
REVOKE ALL ON FUNCTION public.crm_phone_key(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crm_phone_key(text) TO authenticated,service_role;
COMMENT ON FUNCTION public.crm_phone_key(text) IS 'Canonical exact phone key, ignoring punctuation and optional Brazil country code; does not guess missing digits.';
CREATE INDEX IF NOT EXISTS profiles_crm_phone_idx ON public.profiles(public.crm_phone_key(phone));

CREATE OR REPLACE FUNCTION public.crm_reservation_sales(_customer_ids text[]) RETURNS TABLE(customer_id text,purchases jsonb,total_sales numeric,reservation_count bigint) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.crm_is_member() THEN RAISE EXCEPTION 'Acesso CRM negado'; END IF;
 IF coalesce(array_length(_customer_ids,1),0)>500 THEN RAISE EXCEPTION 'Limite de clientes excedido'; END IF;
 RETURN QUERY
 WITH matched AS (
  SELECT c.id AS cid,r.id AS rid,r.tour_id,r.date,r.amount,
   row_number() OVER (PARTITION BY c.id ORDER BY r.date DESC,r.id) AS rn
  FROM public.crm_customers c
  JOIN public.profiles p ON public.crm_phone_key(p.phone)=public.crm_phone_key(c.phone) AND length(public.crm_phone_key(p.phone))>=8
  JOIN public.reservations r ON r.customer_id=p.id AND r.status='confirmed'
  WHERE c.id=ANY(_customer_ids)
 )
 SELECT m.cid,coalesce(jsonb_agg(jsonb_build_object('id',m.rid::text,'tourId',coalesce(m.tour_id::text,''),'date',m.date::text,'value',greatest(coalesce(m.amount,0),0),'status',CASE WHEN m.date<CURRENT_DATE THEN 'realizado' ELSE 'agendado' END) ORDER BY m.date,m.rid) FILTER (WHERE m.rn<=1000),'[]'::jsonb),sum(greatest(coalesce(m.amount,0),0)),count(*)
 FROM matched m GROUP BY m.cid;
END $$;
REVOKE ALL ON FUNCTION public.crm_reservation_sales(text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crm_reservation_sales(text[]) TO authenticated;
COMMENT ON FUNCTION public.crm_reservation_sales(text[]) IS 'Authenticated CRM members see only confirmed reservation values and tours matched by exact normalized phone to requested CRM customers; no unrelated profiles or private reservation fields are exposed.';