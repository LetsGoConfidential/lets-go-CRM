create schema if not exists lgd_private;
create table if not exists lgd_private.records(id text primary key, body jsonb not null, rev integer not null);
create table if not exists lgd_private.assets(path text primary key, object_key text unique not null, metadata jsonb not null default '{}', bytes bigint not null, etag text not null, uploaded timestamptz not null default now());
alter table lgd_private.records enable row level security;
alter table lgd_private.assets enable row level security;
revoke all on lgd_private.records,lgd_private.assets from anon,authenticated,public;
grant usage on schema lgd_private to service_role;
grant select,insert,update,delete on lgd_private.records,lgd_private.assets to service_role;
insert into storage.buckets(id,name,public) values ('workspace-private','workspace-private',false) on conflict do nothing;

-- Only the Next server may access the workspace after checking membership.
create or replace function public.lgd_workspace(op text, args jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 item jsonb;
 n integer := 0;
 changes jsonb := '[]';
 previous lgd_private.assets;
begin
 if op='read' then
  return (select coalesce(jsonb_agg(r),'[]') from lgd_private.records r where
    case args->>'scope'
     when 'all' then true
     when 'staff' then id like 'hr:%'
     when 'workspace' then id not like 'hr:%'
     when 'brief' then id not like 'hr:%' and id not like 'desk:%'
     when 'routing' then body->>'kind' in ('Shift','Member','Lead')
     when 'one' then id=args->>'id'
     else false end);
 elsif op='receipts' then
  return (select coalesce(jsonb_agg(x),'[]') from (select id,body->>'at' as at from lgd_private.records where id like 'system:notice:%' order by id desc limit 2)x);
 elsif op='remove' then
  perform 1 from lgd_private.records r join jsonb_to_recordset(args->'items') as j(id text,rev int)
    on r.id=j.id and r.rev=j.rev order by r.id for update of r;
  get diagnostics n=row_count;
  if n<>jsonb_array_length(args->'items') then return '0'; end if;
  update lgd_private.records set body=body||jsonb_build_object('deleted',true,'removal',args->'removal'),rev=rev+1
   where id in (select value->>'id' from jsonb_array_elements(args->'items'));
  return to_jsonb(n);
 elsif op='write' then
  for item in select value from jsonb_array_elements(args) loop
   if (item->>'dependent')::boolean and n<>1 then
    n:=0;
   else
    case item->>'mode'
     when 'update' then
      update lgd_private.records set body=item->'body',rev=rev+1 where id=item->>'id' and rev=(item->>'rev')::int;
     when 'insert' then
      insert into lgd_private.records(id,body,rev) values(item->>'id',item->'body',1);
     when 'ignore' then
      insert into lgd_private.records(id,body,rev) values(item->>'id',item->'body',1) on conflict do nothing;
     when 'save' then
      insert into lgd_private.records as r(id,body,rev) values(item->>'id',item->'body',1)
       on conflict(id) do update set body=excluded.body,rev=r.rev+1 where r.rev=(item->>'rev')::int;
     when 'receipt' then
      insert into lgd_private.records as r(id,body,rev) values('system:noon',item->'body',1)
       on conflict(id) do update set body=excluded.body,rev=r.rev+1;
     else raise exception 'Unknown write';
    end case;
    get diagnostics n=row_count;
   end if;
   changes:=changes||to_jsonb(n);
  end loop;
  return changes;
 elsif op='list' then
  return (select coalesce(jsonb_agg(a),'[]') from lgd_private.assets a where starts_with(path,args->>'prefix'));
 elsif op='head' then
  return (select to_jsonb(a) from lgd_private.assets a where path=args->>'path');
 elsif op in ('put','delete') then
  perform pg_advisory_xact_lock(hashtextextended(args->>'path',0));
  select * into previous from lgd_private.assets where path=args->>'path';
  if (args ? 'match' and previous.etag is distinct from args->>'match') or
     (args ? 'absent' and previous.path is not null) then return '{"conflict":true}'; end if;
  if op='delete' then
   delete from lgd_private.assets where path=args->>'path';
  else
   insert into lgd_private.assets(path,object_key,metadata,bytes,etag)
    values(args->>'path',args->>'key',args->'metadata',(args->>'bytes')::bigint,args->>'etag')
    on conflict(path) do update set object_key=excluded.object_key,metadata=excluded.metadata,bytes=excluded.bytes,etag=excluded.etag,uploaded=now();
  end if;
  return jsonb_build_object('previous',to_jsonb(previous));
 end if;
 raise exception 'Unknown operation';
end $$;
revoke all on function public.lgd_workspace(text,jsonb) from public,anon,authenticated;
grant execute on function public.lgd_workspace(text,jsonb) to service_role;
