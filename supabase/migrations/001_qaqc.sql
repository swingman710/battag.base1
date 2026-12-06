-- Run once in a NEW Supabase project. Preserve original text JSON records and revision semantics.
begin;
create table if not exists public.records (
 id text primary key, kind text not null, data text not null,
 sequence bigint generated always as identity,
 constraint qaqc_valid_json check (jsonb_typeof(data::jsonb) = 'object')
);
create index if not exists qaqc_records_kind on public.records(kind);
alter table public.records enable row level security;
revoke all on public.records from public, anon, authenticated;
grant select, insert, update, delete on public.records to service_role;
grant usage, select on sequence public.records_sequence_seq to service_role;
-- Aggregate a single JSON value rather than allowing PostgREST's default row cap to truncate the workspace.
create or replace function public.qaqc_read_rows(include_audit boolean default false)
returns jsonb language sql stable security invoker set search_path = '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'data',data) order by sequence),'[]'::jsonb)
 from public.records where include_audit or kind <> 'audit';
$$;
-- Each call is one transaction: a stale revision aborts all records and audit entries.
create or replace function public.qaqc_commit(writes jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare w jsonb; a jsonb; affected integer;
begin
 for w in select value from jsonb_array_elements(writes) loop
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
create or replace function public.qaqc_restore(rows jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
 insert into public.records(id,kind,data) select x->>'id',x->>'kind',x->>'data' from jsonb_array_elements(rows) x;
end;
$$;
create or replace function public.qaqc_insert_delivery(row_data jsonb)
returns void language sql security invoker set search_path = '' as $$
 insert into public.records(id,kind,data) values(row_data->>'id','delivery',row_data->>'data') on conflict(id) do nothing;
$$;
revoke all on function public.qaqc_read_rows(boolean),public.qaqc_commit(jsonb),public.qaqc_restore(jsonb),public.qaqc_insert_delivery(jsonb) from public, anon, authenticated;
grant execute on function public.qaqc_read_rows(boolean),public.qaqc_commit(jsonb),public.qaqc_restore(jsonb),public.qaqc_insert_delivery(jsonb) to service_role;
insert into storage.buckets(id,name,public) values('qaqc-private','qaqc-private',false) on conflict(id) do update set public=false;
commit;
