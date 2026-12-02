begin;

create table bpv.product_campaign_drafts (
 id uuid primary key,
 revision bigint not null default 1,
 snapshot jsonb not null,
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 updated_by uuid not null references auth.users(id)
);
create table bpv.product_campaign_draft_revisions (
 campaign_id uuid not null references bpv.product_campaign_drafts(id),
 revision bigint not null,
 snapshot jsonb not null,
 actor uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 primary key(campaign_id,revision)
);
alter table bpv.product_campaign_drafts enable row level security;
alter table bpv.product_campaign_draft_revisions enable row level security;
revoke all on bpv.product_campaign_drafts,bpv.product_campaign_draft_revisions from public,anon,authenticated;
grant select,insert,update on bpv.product_campaign_drafts to service_role;
grant select,insert on bpv.product_campaign_draft_revisions to service_role;

create function public.bpv_list_product_campaign_drafts(p_actor uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,bpv as $$
begin
 if not public.bpv_has_permission(p_actor,'promotions.manage') then raise exception 'FORBIDDEN'; end if;
 return coalesce((select jsonb_agg(snapshot || jsonb_build_object('id',id,'remoteRevision',revision) order by updated_at desc,id) from bpv.product_campaign_drafts where deleted_at is null),'[]');
end $$;

create function public.bpv_write_product_campaign_draft(p_actor uuid,p_id uuid,p_expected_revision bigint,p_snapshot jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,bpv as $$
declare c bpv.product_campaign_drafts;
begin
 if not public.bpv_has_permission(p_actor,'promotions.manage') then raise exception 'FORBIDDEN'; end if;
 if p_expected_revision is null or p_expected_revision<0 or p_snapshot is null or jsonb_typeof(p_snapshot)<>'object'
    or octet_length(p_snapshot::text)>262144 then raise exception 'INVALID_DRAFT'; end if;
 select * into c from bpv.product_campaign_drafts where id=p_id for update;
 if p_expected_revision<>coalesce(c.revision,0) or c.deleted_at is not null then raise exception 'REVISION_CONFLICT'; end if;
 insert into bpv.product_campaign_drafts(id,revision,snapshot,updated_by) values(p_id,1,p_snapshot,p_actor)
 on conflict(id) do update set revision=product_campaign_drafts.revision+1,snapshot=excluded.snapshot,updated_at=now(),updated_by=p_actor
 where product_campaign_drafts.revision=p_expected_revision returning * into c;
 if not found then raise exception 'REVISION_CONFLICT'; end if;
 insert into bpv.product_campaign_draft_revisions(campaign_id,revision,snapshot,actor) values(c.id,c.revision,c.snapshot,p_actor);
 return jsonb_build_object('id',c.id,'remoteRevision',c.revision,'updated_at',c.updated_at);
end $$;

create function public.bpv_delete_product_campaign_draft(p_actor uuid,p_id uuid,p_expected_revision bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog,bpv as $$
declare c bpv.product_campaign_drafts;
begin
 if not public.bpv_has_permission(p_actor,'promotions.manage') then raise exception 'FORBIDDEN'; end if;
 if p_expected_revision is null or p_expected_revision<0 then raise exception 'INVALID_REVISION'; end if;
 select * into c from bpv.product_campaign_drafts where id=p_id for update;
 if not found or c.revision<>p_expected_revision or c.deleted_at is not null then raise exception 'REVISION_CONFLICT'; end if;
 update bpv.product_campaign_drafts set revision=revision+1,deleted_at=now(),updated_at=now(),updated_by=p_actor where id=p_id returning * into c;
 insert into bpv.product_campaign_draft_revisions(campaign_id,revision,snapshot,actor) values(c.id,c.revision,c.snapshot,p_actor);
 return jsonb_build_object('id',c.id,'remoteRevision',c.revision,'deleted',true);
end $$;

revoke all on function public.bpv_list_product_campaign_drafts(uuid),public.bpv_write_product_campaign_draft(uuid,uuid,bigint,jsonb),public.bpv_delete_product_campaign_draft(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.bpv_list_product_campaign_drafts(uuid),public.bpv_write_product_campaign_draft(uuid,uuid,bigint,jsonb),public.bpv_delete_product_campaign_draft(uuid,uuid,bigint) to service_role;
commit;
