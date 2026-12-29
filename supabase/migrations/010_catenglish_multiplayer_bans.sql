-- Durable, multiplayer-only account bans. No learning, billing, or guest fingerprint effects.
begin;
create table catenglish_private.multiplayer_bans (
  account_id uuid primary key references catenglish_private.accounts(id) on delete cascade,
  ban_id uuid not null unique default gen_random_uuid(),
  reason text not null check (length(reason) between 3 and 160),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create table catenglish_private.multiplayer_ban_audit (
  id uuid primary key default gen_random_uuid(),
  target_id uuid not null references catenglish_private.accounts(id) on delete cascade,
  actor_id uuid references catenglish_private.accounts(id) on delete set null,
  ban_id uuid not null,
  action text not null check(action in ('ban','unban')),
  reason text not null check(length(reason) between 3 and 160),
  at timestamptz not null default now(),
  expires_at timestamptz
);
create index multiplayer_ban_audit_target on catenglish_private.multiplayer_ban_audit(target_id,at desc);
alter table catenglish_private.multiplayer_bans enable row level security;
alter table catenglish_private.multiplayer_ban_audit enable row level security;
revoke all on table catenglish_private.multiplayer_bans,catenglish_private.multiplayer_ban_audit from public,anon,authenticated,service_role;

create function catenglish_private.multiplayer_account(p_hash text)
returns uuid language sql stable set search_path=pg_catalog as $$
 select a.id from catenglish_private.sessions s
 join catenglish_private.accounts a on a.account_key=s.payload->>'emailNormalized'
 where p_hash ~ '^[0-9a-f]{64}$' and s.token_hash=p_hash
 and s.payload->>'tokenHashHex'=s.token_hash
 and a.profile->>'emailNormalized'=a.account_key
 and s.payload->>'playerId'=a.profile->>'playerId'
 and case when jsonb_typeof(s.payload->'expiresAt')='number'
 then (s.payload->>'expiresAt')::numeric > extract(epoch from now())*1000 else false end
$$;
-- status identifies the socket only to the trusted server; never forward account_id.
create function public.catenglish_multiplayer_status(p_hash text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare uid uuid; is_admin boolean; ban jsonb;
begin
 uid:=catenglish_private.multiplayer_account(p_hash);
 if uid is null then return jsonb_build_object('accountId',null,'admin',false,'ban',null); end if;
 select exists(select 1 from catenglish_private.user_roles where account_id=uid and role='admin') into is_admin;
 if not is_admin then
 select jsonb_build_object('reason',reason,'untilMs',case when expires_at is null then null else floor(extract(epoch from expires_at)*1000) end)
 into ban from catenglish_private.multiplayer_bans where account_id=uid and (expires_at is null or expires_at>now());
 end if;
 return jsonb_build_object('accountId',uid,'admin',is_admin,'ban',ban);
end $$;
create function public.catenglish_multiplayer_bans_list(p_hash text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare items jsonb;
begin
 if catenglish_private.owner_fitting_account(p_hash) is null then return jsonb_build_object('authorized',false); end if;
 select coalesce(jsonb_agg(to_jsonb(b)),'[]'::jsonb) into items from (
 select m.ban_id as "banId", left(coalesce(a.profile->>'nickname','Player'),48) as nickname,m.reason,
 floor(extract(epoch from m.created_at)*1000) as "atMs",
 case when m.expires_at is null then null else floor(extract(epoch from m.expires_at)*1000) end as "untilMs"
 from catenglish_private.multiplayer_bans m join catenglish_private.accounts a on a.id=m.account_id
 where (m.expires_at is null or m.expires_at>now())
 and not exists(select 1 from catenglish_private.user_roles r where r.account_id=m.account_id and r.role='admin')
 order by m.created_at desc limit 100
 ) b;
 return jsonb_build_object('authorized',true,'items',items);
end $$;
-- actor session/role and bound target session are resolved and locked in one
-- transaction. The only client-facing target is an ephemeral room presence.
create function public.catenglish_multiplayer_ban_write(p_hash text,p_target_hash text,p_ban_id uuid,p_reason text,p_duration_seconds integer,p_permanent boolean,p_unban boolean)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
declare actor uuid; target uuid; bid uuid; expiry timestamptz; previous_expiry timestamptz;
begin
 actor:=catenglish_private.owner_fitting_account(p_hash);
 if actor is null then return jsonb_build_object('authorized',false); end if;
 -- CAS and payment paths already lock storage_state before account/session
 -- changes. Acquire that same row first, without changing its revision. This
 -- prevents a cycle with save_rows holding a target account while waiting on
 -- an actor/target session. 009 takes role then session, never storage_state.
 perform 1 from catenglish_private.storage_state where id=1 for update;
 if not found or catenglish_private.owner_fitting_account(p_hash) is distinct from actor then
   return jsonb_build_object('authorized',false);
 end if;
 perform 1 from catenglish_private.user_roles where account_id=actor and role='admin' for share;
 if not found then return jsonb_build_object('authorized',false); end if;
 perform 1 from catenglish_private.sessions where token_hash=p_hash for share;
 if not found or catenglish_private.owner_fitting_account(p_hash) is distinct from actor then return jsonb_build_object('authorized',false); end if;
 if p_reason is null or length(btrim(p_reason)) not between 3 and 160 or p_reason ~ '[[:cntrl:]]' or p_unban is null or p_permanent is null then return jsonb_build_object('authorized',true,'ok',false); end if;
 if p_unban then
   if p_ban_id is null or p_target_hash is not null or p_permanent or p_duration_seconds is not null then return jsonb_build_object('authorized',true,'ok',false); end if;
   select account_id into target from catenglish_private.multiplayer_bans where ban_id=p_ban_id;
 else
   if p_ban_id is not null or (p_permanent and p_duration_seconds is not null) or
      (not p_permanent and (p_duration_seconds is null or p_duration_seconds not between 60 and 2592000)) then return jsonb_build_object('authorized',true,'ok',false); end if;
   target:=catenglish_private.multiplayer_account(p_target_hash);
 end if;
 if target is null or target=actor then return jsonb_build_object('authorized',true,'ok',false); end if;
 -- FOR UPDATE prevents concurrent target role insertion through its FK.
 perform 1 from catenglish_private.accounts where id=target for update;
 if not found or exists(select 1 from catenglish_private.user_roles where account_id=target and role='admin') then return jsonb_build_object('authorized',true,'ok',false); end if;
 if not p_unban then
   perform 1 from catenglish_private.sessions where token_hash=p_target_hash for share;
   if not found or catenglish_private.multiplayer_account(p_target_hash) is distinct from target then return jsonb_build_object('authorized',true,'ok',false); end if;
   if exists(select 1 from catenglish_private.multiplayer_bans where account_id=target and (expires_at is null or expires_at>now())) then return jsonb_build_object('authorized',true,'ok',false); end if;
   expiry:=case when p_permanent then null else now()+make_interval(secs=>p_duration_seconds) end;
   bid:=gen_random_uuid();
   insert into catenglish_private.multiplayer_bans(account_id,ban_id,reason,expires_at)
   values(target,bid,btrim(p_reason),expiry)
   on conflict(account_id) do update set ban_id=excluded.ban_id,reason=excluded.reason,expires_at=excluded.expires_at,created_at=now();
 else
   delete from catenglish_private.multiplayer_bans where account_id=target and ban_id=p_ban_id returning ban_id,expires_at into bid,previous_expiry;
   if not found then return jsonb_build_object('authorized',true,'ok',false); end if;
 end if;
 insert into catenglish_private.multiplayer_ban_audit(target_id,actor_id,ban_id,action,reason,expires_at)
 values(target,actor,bid,case when p_unban then 'unban' else 'ban' end,btrim(p_reason),case when p_unban then previous_expiry else expiry end);
 return jsonb_build_object('authorized',true,'ok',true,'accountId',target,'banId',bid,'untilMs',case when expiry is null then null else floor(extract(epoch from expiry)*1000) end);
end $$;
revoke all on function catenglish_private.multiplayer_account(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_multiplayer_status(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_multiplayer_bans_list(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_multiplayer_ban_write(text,text,uuid,text,integer,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_multiplayer_status(text),public.catenglish_multiplayer_bans_list(text),public.catenglish_multiplayer_ban_write(text,text,uuid,text,integer,boolean,boolean) to service_role;
commit;
