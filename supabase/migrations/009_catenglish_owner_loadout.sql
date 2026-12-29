-- Owner-only visual slots; does not alter purchases, balances, rewards or user progress.
begin;
create table if not exists catenglish_private.owner_loadout_preferences (
  account_id uuid primary key references catenglish_private.user_roles(account_id) on delete cascade,
  loadout jsonb not null check (jsonb_typeof(loadout)='array' and jsonb_array_length(loadout)<=32),
  updated_at timestamptz not null default now()
);
alter table catenglish_private.owner_loadout_preferences enable row level security;
revoke all on table catenglish_private.owner_loadout_preferences from public,anon,authenticated,service_role;
create or replace function public.catenglish_owner_loadout_read(p_token_hash text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare owner_id uuid; equipped jsonb; old_fitting jsonb;
begin
  owner_id:=catenglish_private.owner_fitting_account(p_token_hash);
  if owner_id is null then return jsonb_build_object('authorized',false); end if;
  select loadout into equipped from catenglish_private.owner_loadout_preferences where account_id=owner_id;
  if not found then
    select jsonb_build_object('kind',kind,'id',item_id) into old_fitting from catenglish_private.owner_fitting_preferences where account_id=owner_id;
  end if;
  return jsonb_build_object('authorized',true,'loadout',equipped,'legacy',old_fitting);
end $$;
create or replace function public.catenglish_owner_loadout_write(p_token_hash text,p_loadout jsonb)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
declare owner_id uuid; item jsonb;
begin
  owner_id:=catenglish_private.owner_fitting_account(p_token_hash);
  if owner_id is null then return jsonb_build_object('authorized',false); end if;
  -- Serialize both legacy and unified writes on the same role row before testing the new preference.
  perform 1 from catenglish_private.user_roles where account_id=owner_id and role='admin' for update;
  if not found then return jsonb_build_object('authorized',false); end if;
  perform 1 from catenglish_private.sessions where token_hash=p_token_hash for share;
  if not found or catenglish_private.owner_fitting_account(p_token_hash) is distinct from owner_id then return jsonb_build_object('authorized',false); end if;
  if p_loadout is null or jsonb_typeof(p_loadout)<>'array' then return jsonb_build_object('authorized',true,'invalid',true); end if;
  if jsonb_array_length(p_loadout)>32 then return jsonb_build_object('authorized',true,'invalid',true); end if;
  for item in select value from jsonb_array_elements(p_loadout) loop
    if jsonb_typeof(item)<>'object' then return jsonb_build_object('authorized',true,'invalid',true); end if;
    if (select count(*) from jsonb_object_keys(item))<>2 or jsonb_typeof(item->'kind') is distinct from 'string' or jsonb_typeof(item->'id') is distinct from 'string'
      or item->>'kind' not in ('outfit','persona','toy','decor','wish','state','crypto') or item->>'id' !~ '^[A-Za-z0-9_-]{1,128}$' then
      return jsonb_build_object('authorized',true,'invalid',true);
    end if;
  end loop;
  insert into catenglish_private.owner_loadout_preferences(account_id,loadout) values(owner_id,p_loadout)
  on conflict(account_id) do update set loadout=excluded.loadout,updated_at=now();
  -- Migration 008 compatibility: multiplayer authority reads the saved Architect descriptor.
  if p_loadout @> '[{"kind":"outfit","id":"owner-architect"}]'::jsonb then
    insert into catenglish_private.owner_fitting_preferences(account_id,kind,item_id)
      values(owner_id,'outfit','owner-architect')
      on conflict(account_id) do update set kind=excluded.kind,item_id=excluded.item_id,updated_at=now();
  else
    delete from catenglish_private.owner_fitting_preferences where account_id=owner_id;
  end if;
  return jsonb_build_object('authorized',true,'loadout',p_loadout);
end $$;
-- The legacy single-slot writer is only for migration before first unified save.
create or replace function public.catenglish_owner_fitting_write(p_token_hash text,p_kind text,p_item_id text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
declare owner_id uuid;
begin
  owner_id := catenglish_private.owner_fitting_account(p_token_hash);
  if owner_id is null then return jsonb_build_object('authorized',false); end if;
  -- Lock the role row before mutation. Revocation either wins this lock and denies,
  -- or subsequently cascades away the preference. Lock exact session as well.
  -- Serialize both legacy and unified writes on the same role row before testing the new preference.
  perform 1 from catenglish_private.user_roles where account_id=owner_id and role='admin' for update;
  if not found then return jsonb_build_object('authorized',false); end if;
  perform 1 from catenglish_private.sessions where token_hash=p_token_hash for share;
  if not found or catenglish_private.owner_fitting_account(p_token_hash) is distinct from owner_id
    then return jsonb_build_object('authorized',false); end if;
  if exists(select 1 from catenglish_private.owner_loadout_preferences where account_id=owner_id) then
    return jsonb_build_object('authorized',true,'invalid',true); end if;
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

revoke all on function public.catenglish_owner_fitting_write(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_owner_fitting_write(text,text,text) to service_role;
revoke all on function public.catenglish_owner_loadout_read(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_owner_loadout_write(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_owner_loadout_read(text) to service_role;
grant execute on function public.catenglish_owner_loadout_write(text,jsonb) to service_role;
commit;
