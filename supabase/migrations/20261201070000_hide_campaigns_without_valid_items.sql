begin;

create or replace function public.bpv_product_showcase()
returns jsonb language sql security definer set search_path=pg_catalog,bpv as $$
 select jsonb_build_object(
 'server_time',now(),
 'version',md5(coalesce((select string_agg(id::text||':'||revision::text,',' order by id) from bpv.product_campaigns),'')),
 'next_change_at',(select min(t) from (select starts_at t from bpv.product_campaigns where state='published' and starts_at>now() union all select ends_at from bpv.product_campaigns where state='published' and ends_at>now() union all select ((item->>'expiresOn')::date+1)::timestamp at time zone 'America/Sao_Paulo' from bpv.product_campaigns c cross join lateral jsonb_array_elements(c.snapshot->'items') item where c.state='published' and c.starts_at<=now() and c.ends_at>now() and item->>'expiresOn' is not null and ((item->>'expiresOn')::date+1)::timestamp at time zone 'America/Sao_Paulo'>now()) schedule),
 'campaigns',coalesce((select jsonb_agg(
   (snapshot - 'items') || jsonb_build_object('id',id,'revision',revision,'items',
     (select jsonb_agg(item || jsonb_build_object('product',(item->'product') - 'imageSource' - 'imageAuthorized' - 'imageApproved' - 'noGtinReason')) from jsonb_array_elements(snapshot->'items') item where item->>'expiresOn' is null or (item->>'expiresOn')::date >= (now() at time zone 'America/Sao_Paulo')::date))
   order by coalesce((snapshot->>'priority')::integer,50) desc,starts_at desc,id)
 from bpv.product_campaigns where state='published' and starts_at<=now() and ends_at>now()
 and exists (select 1 from jsonb_array_elements(snapshot->'items') item where item->>'expiresOn' is null or (item->>'expiresOn')::date >= (now() at time zone 'America/Sao_Paulo')::date)),'[]'));
$$;

revoke all on function public.bpv_product_showcase() from public,anon,authenticated;
grant execute on function public.bpv_product_showcase() to service_role;
commit;
