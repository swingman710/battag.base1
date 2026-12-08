-- Equipment removal: write-time guards ported from the D1 batch in recovered v27.
-- Each write may carry "unlinked" ({projectId,id}): abort if any QA/QC record still references the asset.
-- Each write may carry "linked_ids": abort if any referenced asset has been removed (archived) meanwhile.
begin;
create or replace function public.qaqc_commit(writes jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare w jsonb; a jsonb; affected integer;
begin
 for w in select value from jsonb_array_elements(writes) loop
  if w ? 'unlinked' and exists (
   select 1 from public.records r
   where r.kind not in ('panel','project','audit','label-batch','restore')
    and r.data::jsonb->>'projectId' = w->'unlinked'->>'projectId'
    and w->'unlinked'->>'id' in (r.data::jsonb->>'panelId', r.data::jsonb->>'assetId', r.data::jsonb->>'equipmentId',
     r.data::jsonb->>'fromId', r.data::jsonb->>'toId', r.data::jsonb#>>'{fields,equipmentId}')
  ) then raise exception 'QAQC_CONFLICT' using errcode='40001'; end if;
  if exists (
   select 1 from jsonb_array_elements_text(coalesce(w->'linked_ids','[]'::jsonb)) l(id)
   join public.records r on r.id = 'panel:' || l.id
   where coalesce(r.data::jsonb->>'archivedAt','') <> ''
  ) then raise exception 'QAQC_CONFLICT' using errcode='40001'; end if;
  if w->>'expected' is null then
   insert into public.records(id,kind,data) values(w->>'id',w->>'kind',w->>'data') on conflict(id) do nothing;
  else
   update public.records set data=w->>'data' where id=w->>'id' and kind=w->>'kind' and coalesce((data::jsonb->>'revision')::integer,0)=(w->>'expected')::integer;
  end if;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'QAQC_CONFLICT' using errcode='40001'; end if;
  a:=w->'audit';
  insert into public.records(id,kind,data) values(a->>'id',a->>'kind',a->>'data');
 end loop;
end;
$$;
revoke all on function public.qaqc_commit(jsonb) from public, anon, authenticated;
grant execute on function public.qaqc_commit(jsonb) to service_role;
commit;
