begin;

-- Campaigns may overlap in time when their products do not. Keep the
-- transaction lock so concurrent publications cannot bypass the check.
create or replace function public.bpv_write_product_campaign(p_actor uuid,p_id uuid,p_expected_revision bigint,p_snapshot jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,bpv as $$
declare c bpv.product_campaigns; s timestamptz; e timestamptz; conflict_title text;
begin
 if not public.bpv_has_permission(p_actor,'promotions.manage') then raise exception 'FORBIDDEN'; end if;
 perform pg_advisory_xact_lock(hashtextextended('bpv.product_campaigns.publish',0));
 select * into c from bpv.product_campaigns where id=p_id for update;
 if p_expected_revision is null or p_expected_revision<>coalesce(c.revision,0) then raise exception 'REVISION_CONFLICT'; end if;
 if p_snapshot is null then
   if c.id is null then raise exception 'NOT_FOUND'; end if;
   update bpv.product_campaigns set state='withdrawn',revision=revision+1,updated_at=now(),updated_by=p_actor where id=p_id returning * into c;
 else
   s=(p_snapshot->>'starts_at')::timestamptz; e=(p_snapshot->>'ends_at')::timestamptz;
   if s is null or e is null or e<=s or e<=now() or jsonb_typeof(p_snapshot->'items') is distinct from 'array' then raise exception 'INVALID_CAMPAIGN'; end if;
   if jsonb_array_length(p_snapshot->'items') not between 1 and 100 or coalesce(length(trim(p_snapshot->>'title')),0)=0 then raise exception 'INVALID_CAMPAIGN'; end if;
   select existing.snapshot->>'title' into conflict_title
   from bpv.product_campaigns existing
   where existing.id<>p_id and existing.state='published'
     and tstzrange(existing.starts_at,existing.ends_at,'[)') && tstzrange(s,e,'[)')
     and exists (select 1 from jsonb_array_elements(existing.snapshot->'items') old_item
       join jsonb_array_elements(p_snapshot->'items') new_item
         on old_item->'product'->>'id'=new_item->'product'->>'id')
   limit 1;
   if conflict_title is not null then raise exception 'CAMPAIGN_PRODUCT_CONFLICT: %', conflict_title; end if;
   insert into bpv.product_campaigns(id,revision,state,snapshot,starts_at,ends_at,updated_by)
     values(p_id,1,'published',p_snapshot,s,e,p_actor)
   on conflict(id) do update set revision=product_campaigns.revision+1,state='published',snapshot=excluded.snapshot,starts_at=s,ends_at=e,updated_at=now(),updated_by=p_actor returning * into c;
 end if;
 insert into bpv.product_campaign_revisions(campaign_id,revision,snapshot,state,actor) values(c.id,c.revision,c.snapshot,c.state,p_actor);
 return jsonb_build_object('id',c.id,'revision',c.revision,'state',c.state);
end $$;

create or replace function public.bpv_product_showcase()
returns jsonb language sql security definer set search_path=pg_catalog,bpv as $$
 select jsonb_build_object(
 'server_time',now(),
 'version',md5(coalesce((select string_agg(id::text||':'||revision::text,',' order by id) from bpv.product_campaigns),'')),
 'next_change_at',(select min(t) from (select starts_at t from bpv.product_campaigns where state='published' and starts_at>now() union all select ends_at from bpv.product_campaigns where state='published' and ends_at>now() union all select ((item->>'expiresOn')::date+1)::timestamp at time zone 'America/Sao_Paulo' from bpv.product_campaigns c cross join lateral jsonb_array_elements(c.snapshot->'items') item where c.state='published' and c.starts_at<=now() and c.ends_at>now() and item->>'expiresOn' is not null and ((item->>'expiresOn')::date+1)::timestamp at time zone 'America/Sao_Paulo'>now()) schedule),
 'campaigns',coalesce((select jsonb_agg(
   (snapshot - 'items') || jsonb_build_object('id',id,'revision',revision,'items',
     (select coalesce(jsonb_agg(item || jsonb_build_object('product',(item->'product') - 'imageSource' - 'imageAuthorized' - 'imageApproved' - 'noGtinReason')),'[]'::jsonb) from jsonb_array_elements(snapshot->'items') item where item->>'expiresOn' is null or (item->>'expiresOn')::date >= (now() at time zone 'America/Sao_Paulo')::date))
   order by coalesce((snapshot->>'priority')::integer,50) desc,starts_at desc,id)
 from bpv.product_campaigns where state='published' and starts_at<=now() and ends_at>now()),'[]'));
$$;

revoke all on function public.bpv_write_product_campaign(uuid,uuid,bigint,jsonb),public.bpv_product_showcase() from public,anon,authenticated;
grant execute on function public.bpv_write_product_campaign(uuid,uuid,bigint,jsonb),public.bpv_product_showcase() to service_role;
commit;
