-- Catenglish ONLY. Apply to its own Supabase project, never MONO.
-- Existing custom auth remains server-side; browser roles cannot read password
-- hashes, session hashes, user progress or the cross-account rewards ledger.
begin;
create schema if not exists catenglish_private;
revoke all on schema catenglish_private from public, anon, authenticated, service_role;
create table if not exists catenglish_private.account_store (
  id integer primary key check (id = 1),
  revision integer not null default 0 check (revision >= 0),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and (payload->'version') is not distinct from '3'::jsonb
    and jsonb_typeof(payload->'accounts') is not distinct from 'object'
    and jsonb_typeof(payload->'sessions') is not distinct from 'object'
    and jsonb_typeof(payload->'referralCodes') is not distinct from 'object'
    and jsonb_typeof(payload->'claimedSocialPosts') is not distinct from 'object'
    and jsonb_typeof(payload->'socialCooldownByActor') is not distinct from 'object'
    and jsonb_typeof(payload->'claimedCryptoPayments') is not distinct from 'object'
    and octet_length(payload::text) <= 16777216
  ),
  updated_at timestamptz not null default now()
);
alter table catenglish_private.account_store enable row level security;
revoke all on catenglish_private.account_store from public, anon, authenticated, service_role;
insert into catenglish_private.account_store(id, payload) values
  (1, '{"version":3,"accounts":{},"sessions":{},"referralCodes":{},"claimedSocialPosts":{},"socialCooldownByActor":{},"claimedCryptoPayments":{}}'::jsonb)
on conflict (id) do nothing;

-- SECURITY DEFINER lets only the dedicated server role use these narrowly
-- scoped RPCs; table and schema need not be exposed via PostgREST.
create or replace function public.catenglish_account_store_read()
returns jsonb language sql stable security definer set search_path = pg_catalog
as $$
  select jsonb_build_object('revision', revision, 'payload', payload)
  from catenglish_private.account_store where id = 1
$$;
create or replace function public.catenglish_account_store_write(
  p_expected_revision integer, p_payload jsonb
)
returns boolean language plpgsql volatile security definer set search_path = pg_catalog
as $$
begin
  if p_expected_revision is null or p_expected_revision < 0 or p_payload is null
    or octet_length(p_payload::text) > 16777216 then
    raise exception 'Invalid Catenglish account snapshot' using errcode = '22023';
  end if;
  update catenglish_private.account_store
  set revision = revision + 1, payload = p_payload, updated_at = now()
  where id = 1 and revision = p_expected_revision;
  return found;
end;
$$;
revoke all on function public.catenglish_account_store_read() from public, anon, authenticated, service_role;
revoke all on function public.catenglish_account_store_write(integer,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.catenglish_account_store_read() to service_role;
grant execute on function public.catenglish_account_store_write(integer,jsonb) to service_role;
commit;
