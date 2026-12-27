-- Catenglish ONLY, after 001. Private normalized rows with a compatibility CAS RPC.
-- Existing credentials, sessions, progress, referrals, redemptions and the exact
-- revision survive the transaction. No direct client or service_role table access.
begin;
lock table catenglish_private.account_store in access exclusive mode;

create table if not exists catenglish_private.storage_state (
  id integer primary key check (id = 1),
  revision integer not null check (revision >= 0),
  envelope jsonb not null check (jsonb_typeof(envelope) = 'object'),
  updated_at timestamptz not null
);
create table if not exists catenglish_private.accounts (
  id uuid primary key default gen_random_uuid(),
  account_key text not null unique,
  profile jsonb not null
);
create table if not exists catenglish_private.account_credentials (
  account_id uuid primary key references catenglish_private.accounts(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);
create table if not exists catenglish_private.learning_progress (
  account_id uuid primary key references catenglish_private.accounts(id) on delete cascade,
  payload jsonb not null
);
create table if not exists catenglish_private.sessions (
  token_hash text primary key,
  payload jsonb not null
);
create table if not exists catenglish_private.account_ledger (
  kind text not null check (kind in ('referralCodes','claimedSocialPosts','socialCooldownByActor','claimedCryptoPayments')),
  entry_key text not null,
  payload jsonb not null,
  primary key(kind, entry_key)
);
-- No default admins and no admin self-registration/role assertion over HTTP.
create table if not exists catenglish_private.user_roles (
  account_id uuid primary key references catenglish_private.accounts(id) on delete cascade,
  role text not null check (role = 'admin'),
  granted_at timestamptz not null default now()
);
create table if not exists catenglish_private.product_events_daily (
  day date not null,
  event_name text not null,
  event_count bigint not null check(event_count > 0),
  primary key(day,event_name)
);

alter table catenglish_private.storage_state enable row level security;
alter table catenglish_private.accounts enable row level security;
alter table catenglish_private.account_credentials enable row level security;
alter table catenglish_private.learning_progress enable row level security;
alter table catenglish_private.sessions enable row level security;
alter table catenglish_private.account_ledger enable row level security;
alter table catenglish_private.user_roles enable row level security;
alter table catenglish_private.product_events_daily enable row level security;
revoke all on all tables in schema catenglish_private from public, anon, authenticated, service_role;

-- Keep all values (including JSON null and legacy unknown fields). Same shape,
-- same write bound, same compare-and-swap contract; do not accept an invalid
-- snapshot just because the new on-disk layout can accommodate it.
create or replace function catenglish_private.valid_snapshot(p jsonb)
returns boolean language sql immutable set search_path = pg_catalog as $$
  select p is not null and jsonb_typeof(p) = 'object'
    and p->'version' is not distinct from '3'::jsonb
    and jsonb_typeof(p->'accounts') is not distinct from 'object'
    and jsonb_typeof(p->'sessions') is not distinct from 'object'
    and jsonb_typeof(p->'referralCodes') is not distinct from 'object'
    and jsonb_typeof(p->'claimedSocialPosts') is not distinct from 'object'
    and jsonb_typeof(p->'socialCooldownByActor') is not distinct from 'object'
    and jsonb_typeof(p->'claimedCryptoPayments') is not distinct from 'object'
    and octet_length(p::text) <= 16777216
$$;
create or replace function catenglish_private.save_rows(p jsonb)
returns void language plpgsql volatile set search_path = pg_catalog as $$
begin
  -- Do not retain an admin grant if the account's identity/credentials change.
  -- A deleted/re-registered account receives a fresh UUID as well.
  delete from catenglish_private.user_roles r using catenglish_private.accounts a
  where r.account_id = a.id and p->'accounts' ? a.account_key and (
    a.profile->'playerId' is distinct from p->'accounts'->a.account_key->'playerId'
    or a.profile->'emailNormalized' is distinct from p->'accounts'->a.account_key->'emailNormalized'
    or a.profile->'linkedAt' is distinct from p->'accounts'->a.account_key->'linkedAt'
    or (select c.payload from catenglish_private.account_credentials c where c.account_id = a.id)
       is distinct from (select jsonb_object_agg(k,v) from jsonb_each(
          case when jsonb_typeof(p->'accounts'->a.account_key) = 'object'
               then p->'accounts'->a.account_key else '{}'::jsonb end) x(k,v)
          where k in ('passcodeHashHex','saltHex'))
  );

  insert into catenglish_private.accounts(account_key, profile)
    select k, case when jsonb_typeof(v) = 'object'
      then v - 'progress' - 'passcodeHashHex' - 'saltHex' else v end
      from jsonb_each(p->'accounts') x(k,v)
  on conflict(account_key) do update set profile=excluded.profile
    where accounts.profile is distinct from excluded.profile;

  with incoming as (
    select a.id, (select jsonb_object_agg(k,v) from jsonb_each(
      case when jsonb_typeof(e.value) = 'object' then e.value else '{}'::jsonb end
    ) x(k,v) where k in ('passcodeHashHex','saltHex')) as payload
    from jsonb_each(p->'accounts') e join catenglish_private.accounts a on a.account_key=e.key
  )
  insert into catenglish_private.account_credentials(account_id,payload)
    select id,payload from incoming where payload is not null
  on conflict(account_id) do update set payload=excluded.payload
    where account_credentials.payload is distinct from excluded.payload;
  delete from catenglish_private.account_credentials c using catenglish_private.accounts a
    where c.account_id=a.id and not coalesce(
      (p->'accounts'->a.account_key ?| array['passcodeHashHex','saltHex'])
      and jsonb_typeof(p->'accounts'->a.account_key)='object', false);

  insert into catenglish_private.learning_progress(account_id,payload)
    select a.id,e.value->'progress' from jsonb_each(p->'accounts') e
    join catenglish_private.accounts a on a.account_key=e.key
    where jsonb_typeof(e.value)='object' and e.value ? 'progress'
  on conflict(account_id) do update set payload=excluded.payload
    where learning_progress.payload is distinct from excluded.payload;
  delete from catenglish_private.learning_progress l using catenglish_private.accounts a
    where l.account_id=a.id and not coalesce(
      p->'accounts'->a.account_key ? 'progress'
      and jsonb_typeof(p->'accounts'->a.account_key)='object', false);
  delete from catenglish_private.accounts a where not (p->'accounts' ? a.account_key);

  insert into catenglish_private.sessions(token_hash,payload)
    select k,v from jsonb_each(p->'sessions') x(k,v)
  on conflict(token_hash) do update set payload=excluded.payload
    where sessions.payload is distinct from excluded.payload;
  delete from catenglish_private.sessions s where not (p->'sessions' ? s.token_hash);

  insert into catenglish_private.account_ledger(kind,entry_key,payload)
    select section.k, e.key,e.value from unnest(
      array['referralCodes','claimedSocialPosts','socialCooldownByActor','claimedCryptoPayments']
    ) section(k) cross join lateral jsonb_each(p->section.k) e
  on conflict(kind,entry_key) do update set payload=excluded.payload
    where account_ledger.payload is distinct from excluded.payload;
  delete from catenglish_private.account_ledger l where not (p->l.kind ? l.entry_key);
end
$$;

-- One-time backfill, including any extra root fields. Replaying this migration
-- never re-imports the frozen 001 backup over newer live row data.
do $$
declare initial record;
begin
  if not exists(select 1 from catenglish_private.storage_state where id=1) then
    select revision,payload,updated_at into strict initial from catenglish_private.account_store where id=1;
    if not catenglish_private.valid_snapshot(initial.payload) then
      raise exception 'Invalid legacy Catenglish snapshot' using errcode='22023';
    end if;
    perform catenglish_private.save_rows(initial.payload);
    insert into catenglish_private.storage_state(id,revision,envelope,updated_at)
    values(1, initial.revision, initial.payload - array['accounts','sessions','referralCodes',
      'claimedSocialPosts','socialCooldownByActor','claimedCryptoPayments'], initial.updated_at);
  end if;
end
$$;

create or replace function public.catenglish_account_store_read()
returns jsonb language sql stable security definer set search_path=pg_catalog as $$
  select jsonb_build_object('revision', s.revision, 'payload', s.envelope || jsonb_build_object(
    'accounts', coalesce((
      select jsonb_object_agg(a.account_key,
        case when jsonb_typeof(a.profile)='object' then
          a.profile || coalesce(c.payload,'{}'::jsonb)
            || case when l.account_id is not null then jsonb_build_object('progress',l.payload) else '{}'::jsonb end
        else a.profile end)
      from catenglish_private.accounts a
      left join catenglish_private.account_credentials c on c.account_id=a.id
      left join catenglish_private.learning_progress l on l.account_id=a.id
    ),'{}'::jsonb),
    'sessions', coalesce((select jsonb_object_agg(t.token_hash,t.payload) from catenglish_private.sessions t),'{}'::jsonb),
    'referralCodes',coalesce((select jsonb_object_agg(l.entry_key,l.payload) from catenglish_private.account_ledger l where l.kind='referralCodes'),'{}'::jsonb),
    'claimedSocialPosts',coalesce((select jsonb_object_agg(l.entry_key,l.payload) from catenglish_private.account_ledger l where l.kind='claimedSocialPosts'),'{}'::jsonb),
    'socialCooldownByActor',coalesce((select jsonb_object_agg(l.entry_key,l.payload) from catenglish_private.account_ledger l where l.kind='socialCooldownByActor'),'{}'::jsonb),
    'claimedCryptoPayments',coalesce((select jsonb_object_agg(l.entry_key,l.payload) from catenglish_private.account_ledger l where l.kind='claimedCryptoPayments'),'{}'::jsonb)
  ))
  from catenglish_private.storage_state s where id=1
$$;

-- Refuse a first cutover if reconstruction differs at all from the original
-- trusted legacy snapshot. On replay newer row revisions intentionally differ.
do $$
declare before_cutover record; reconstructed jsonb;
begin
  select revision,payload into strict before_cutover from catenglish_private.account_store where id=1;
  reconstructed := public.catenglish_account_store_read();
  if (reconstructed->>'revision')::integer = before_cutover.revision
    and reconstructed->'payload' is distinct from before_cutover.payload then
    raise exception 'Catenglish backfill did not round-trip the legacy snapshot';
  end if;
end
$$;

create or replace function public.catenglish_account_store_write(p_expected_revision integer,p_payload jsonb)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog as $$
begin
  if p_expected_revision is null or p_expected_revision<0
    or not coalesce(catenglish_private.valid_snapshot(p_payload),false) then
    raise exception 'Invalid Catenglish account snapshot' using errcode='22023';
  end if;
  -- UPDATE locks the revision row so stale parallel writes cannot mutate any
  -- account, session, revision or ledger data. All rows commit atomically.
  update catenglish_private.storage_state
    set revision=revision+1, envelope=p_payload-array['accounts','sessions','referralCodes',
      'claimedSocialPosts','socialCooldownByActor','claimedCryptoPayments'],updated_at=now()
    where id=1 and revision=p_expected_revision;
  if not found then return false; end if;
  perform catenglish_private.save_rows(p_payload);
  return true;
end
$$;

-- Accept only known, non-identifying product event names. Never retain arbitrary
-- metadata, UTM strings, email, IP, session or user identifiers. Counts are
-- client-reported events, not distinct users, revenue or conversion attribution.
create or replace function public.catenglish_record_product_event(p_name text)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog as $$
begin
  if p_name is null or not (p_name = any(array[
    'warmup_started','warmup_completed','first_lesson_started','first_lesson_completed',
    'signup_after_success','invite_tab_viewed','invite_link_copied','invite_code_entered',
    'cat_card_copied','cat_card_downloaded','crate_unlock_attempted','partner_cta_clicked',
    'goal_question_viewed','goal_question_answered','goal_question_skipped',
    'quicksetup_completed','quicksetup_skipped','boat_voyage_started','boat_voyage_completed',
    'boat_return_clicked','lesson_task_correct','spin_earned','spin_used','line_match',
    'nudge_used','blast_used','absorb_done','promotion_chosen','boss_result','session_length',
    'purchase','hero_cta_click','scroll_to_demo','demo_start','demo_phrase_completed',
    'resident_pass_viewed','resident_pass_shared'
  ])) then return false; end if;
  insert into catenglish_private.product_events_daily(day,event_name,event_count)
  values((now() at time zone 'UTC')::date,p_name,1)
  on conflict(day,event_name) do update set event_count=product_events_daily.event_count+1;
  return true;
end
$$;

-- Historic data may include malformed dates; only parse the app's ISO format.
create or replace function catenglish_private.safe_timestamp(p text)
returns timestamptz language plpgsql immutable set search_path=pg_catalog as $$
begin
  if p is null or p !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$'
    then return null; end if;
  return p::timestamptz;
exception when datetime_field_overflow or invalid_datetime_format then return null;
end
$$;

create or replace function public.catenglish_studio_read(
  p_token_hash text,p_days integer default 30,p_limit integer default 50,p_offset integer default 0
)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare
  current_day date := (now() at time zone 'UTC')::date;
  period_days integer := least(90,greatest(1,coalesce(p_days,30)));
  page_size integer := least(100,greatest(1,coalesce(p_limit,50)));
  page_offset integer := least(100000,greatest(0,coalesce(p_offset,0)));
  result jsonb;
begin
  -- Authorization is verified against the authoritative, non-expired legacy
  -- session *and* private role on a DB-generated identity. No email allowlist.
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' or not exists(
    select 1 from catenglish_private.sessions s
    join catenglish_private.accounts a on a.account_key=s.payload->>'emailNormalized'
    join catenglish_private.user_roles r on r.account_id=a.id and r.role='admin'
    where s.token_hash=p_token_hash and s.payload->>'tokenHashHex'=s.token_hash
      and a.profile->>'emailNormalized'=a.account_key
      and s.payload->>'playerId'=a.profile->>'playerId'
      and case when jsonb_typeof(s.payload->'expiresAt')='number'
          then (s.payload->>'expiresAt')::numeric > extract(epoch from now())*1000
          else false end
  ) then return jsonb_build_object('authorized',false); end if;

  with u as materialized (
    select a.id, left(coalesce(a.profile->>'nickname','CatLearner'),20) as nickname,
      catenglish_private.safe_timestamp(a.profile->>'linkedAt') as created_at,
      catenglish_private.safe_timestamp(a.profile->>'lastSyncedAt') as synced_at
    from catenglish_private.accounts a
    where jsonb_typeof(a.profile)='object' and a.profile->>'emailNormalized'=a.account_key
  ), daily_registrations as (
    select (created_at at time zone 'UTC')::date as day,count(*) n
    from u group by 1
  ), daily_events as (
    select e.day,sum(e.event_count) n,jsonb_object_agg(e.event_name,e.event_count) counts
    from catenglish_private.product_events_daily e
    where e.day between current_day-period_days+1 and current_day
    group by e.day
  ), page as (
    select * from u order by created_at desc nulls last,id limit page_size offset page_offset
  ), page_data as (
    select p.*, (select count(*) from jsonb_each(
      case when jsonb_typeof(l.payload->'lessonRecords')='object' then l.payload->'lessonRecords' else '{}'::jsonb end
    ) record(key,value) where case when jsonb_typeof(record.value->'completedCount')='number'
      then (record.value->>'completedCount')::numeric>0 else false end) lessons
    from page p left join catenglish_private.learning_progress l on l.account_id=p.id
  )
  select jsonb_build_object(
    'authorized',true,
    'totalUsers',(select count(*) from u),
    'registeredToday',(select count(*) from u where (created_at at time zone 'UTC')::date=current_day),
    'activeToday',(select count(*) from u where (synced_at at time zone 'UTC')::date=current_day),
    'days',period_days,
    'analyticsSince',(select min(day) from catenglish_private.product_events_daily),
    'totalUserRows',(select count(*) from u),
    'users',coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'nickname',nickname,'createdAt',created_at,'lastActive',synced_at,'lessons',lessons
    ) order by created_at desc nulls last,id) from page_data),'[]'::jsonb),
    'daily',coalesce((select jsonb_agg(jsonb_build_object(
      'day',current_day-period_days+1+days.i,
      'registrations',coalesce(dr.n,0),
      'events',coalesce(de.n,0),
      'eventCounts',coalesce(de.counts,'{}'::jsonb)
    ) order by days.i)
      from generate_series(0,period_days-1) days(i)
      left join daily_registrations dr on dr.day=current_day-period_days+1+days.i
      left join daily_events de on de.day=current_day-period_days+1+days.i
    ),'[]'::jsonb)
  ) into result;
  return result;
end
$$;

revoke all on function catenglish_private.valid_snapshot(jsonb) from public,anon,authenticated,service_role;
revoke all on function catenglish_private.save_rows(jsonb) from public,anon,authenticated,service_role;
revoke all on function catenglish_private.safe_timestamp(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_account_store_read() from public,anon,authenticated,service_role;
revoke all on function public.catenglish_account_store_write(integer,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_record_product_event(text) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_studio_read(text,integer,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_account_store_read() to service_role;
grant execute on function public.catenglish_account_store_write(integer,jsonb) to service_role;
grant execute on function public.catenglish_record_product_event(text) to service_role;
grant execute on function public.catenglish_studio_read(text,integer,integer,integer) to service_role;
commit;
