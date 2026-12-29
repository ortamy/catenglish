-- Owner-only visual preference, never a purchase or learning-progress mutation.
begin;
create table if not exists catenglish_private.owner_fitting_preferences (
  account_id uuid primary key references catenglish_private.user_roles(account_id) on delete cascade,
  kind text not null check (kind in ('outfit','set','persona','toy','emote','decor','wish','state','crypto')),
  item_id text not null check (item_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  updated_at timestamptz not null default now()
);
alter table catenglish_private.owner_fitting_preferences enable row level security;
revoke all on table catenglish_private.owner_fitting_preferences from public,anon,authenticated,service_role;

-- Role FK cascades on revocation, account deletion, and identity/credential replacement.
-- The exact hashed session identity, expiry and admin role are rechecked at the RPC.
create or replace function catenglish_private.owner_fitting_account(p_token_hash text)
returns uuid language sql stable set search_path=pg_catalog as $$
  select a.id from catenglish_private.sessions s
  join catenglish_private.accounts a on a.account_key=s.payload->>'emailNormalized'
  join catenglish_private.user_roles r on r.account_id=a.id and r.role='admin'
  where p_token_hash ~ '^[0-9a-f]{64}$' and s.token_hash=p_token_hash
    and s.payload->>'tokenHashHex'=s.token_hash
    and a.profile->>'emailNormalized'=a.account_key
    and s.payload->>'playerId'=a.profile->>'playerId'
    and case when jsonb_typeof(s.payload->'expiresAt')='number'
      then (s.payload->>'expiresAt')::numeric > extract(epoch from now())*1000 else false end
$$;

create or replace function public.catenglish_owner_fitting_read(p_token_hash text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare owner_id uuid; fitting jsonb;
begin
  owner_id := catenglish_private.owner_fitting_account(p_token_hash);
  if owner_id is null then return jsonb_build_object('authorized',false); end if;
  select jsonb_build_object('kind',kind,'id',item_id) into fitting
    from catenglish_private.owner_fitting_preferences where account_id=owner_id;
  return jsonb_build_object('authorized',true,'descriptor',fitting);
end $$;

create or replace function public.catenglish_owner_fitting_write(p_token_hash text,p_kind text,p_item_id text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
declare owner_id uuid;
begin
  owner_id := catenglish_private.owner_fitting_account(p_token_hash);
  if owner_id is null then return jsonb_build_object('authorized',false); end if;
  -- Lock the role row before mutation. Revocation either wins this lock and denies,
  -- or subsequently cascades away the preference. Lock exact session as well.
  perform 1 from catenglish_private.user_roles where account_id=owner_id and role='admin' for key share;
  if not found then return jsonb_build_object('authorized',false); end if;
  perform 1 from catenglish_private.sessions where token_hash=p_token_hash for share;
  if not found or catenglish_private.owner_fitting_account(p_token_hash) is distinct from owner_id
    then return jsonb_build_object('authorized',false); end if;
  if p_kind is null and p_item_id is null then
    delete from catenglish_private.owner_fitting_preferences where account_id=owner_id;
  elsif p_kind is null or p_item_id is null or p_kind not in ('outfit','set','persona','toy','emote','decor','wish','state','crypto') or p_item_id !~ '^[A-Za-z0-9_-]{1,128}$' then
    return jsonb_build_object('authorized',true,'invalid',true);
  else
    insert into catenglish_private.owner_fitting_preferences(account_id,kind,item_id)
    values(owner_id,p_kind,p_item_id)
    on conflict(account_id) do update set kind=excluded.kind,item_id=excluded.item_id,updated_at=now();
  end if;
  return jsonb_build_object('authorized',true,'descriptor',
    case when p_kind is null then null else jsonb_build_object('kind',p_kind,'id',p_item_id) end);
end $$;

revoke all on function catenglish_private.owner_fitting_account(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_owner_fitting_read(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_owner_fitting_write(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_owner_fitting_read(text) to service_role;
grant execute on function public.catenglish_owner_fitting_write(text,text,text) to service_role;
commit;
