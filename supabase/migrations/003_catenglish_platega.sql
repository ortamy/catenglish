-- CatEnglish only, after verified legacy import + 002. No direct access from browser roles.
begin;
create table if not exists catenglish_private.platega_orders (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null, -- retained identity, never reassigned after account deletion
  request_id uuid not null,
  tariff_id text not null,
  amount_rub integer not null check(amount_rub between 1 and 10000),
  coins integer not null check(coins > 0 and coins <= 10000),
  provider_id uuid unique,
  payment_url text,
  state text not null default 'creating' check(state in ('creating','pending','confirmed','canceled','disputed','partially_refunded','chargebacked','review_required')),
  granted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(account_id,request_id)
);
create table if not exists catenglish_private.platega_events (
  order_id uuid not null references catenglish_private.platega_orders(id),
  provider_id uuid not null,
  event_key text not null,
  status text not null,
  received_at timestamptz not null default now(),
  primary key(provider_id,event_key)
);
alter table catenglish_private.platega_orders enable row level security;
alter table catenglish_private.platega_events enable row level security;
revoke all on catenglish_private.platega_orders,catenglish_private.platega_events from public,anon,authenticated,service_role;

create or replace function catenglish_private.platega_account(p_hash text)
returns uuid language sql stable set search_path=pg_catalog as $$
  select a.id from catenglish_private.sessions s
    join catenglish_private.accounts a on a.account_key=s.payload->>'emailNormalized'
    where s.token_hash=p_hash and p_hash ~ '^[0-9a-f]{64}$'
      and s.payload->>'tokenHashHex'=s.token_hash
      and a.profile->>'emailNormalized'=a.account_key
      and s.payload->>'playerId'=a.profile->>'playerId'
      and case when jsonb_typeof(s.payload->'expiresAt')='number'
          then (s.payload->>'expiresAt')::numeric>extract(epoch from now())*1000 else false end
$$;
create or replace function catenglish_private.platega_public(p catenglish_private.platega_orders)
returns jsonb language sql stable set search_path=pg_catalog as $$
  select jsonb_build_object('orderId',p.id,'tariffId',p.tariff_id,'amountRub',p.amount_rub,'coins',p.coins,
    'state',p.state,'providerId',p.provider_id,'paymentUrl',case when p.state='pending' then p.payment_url else null end,
    'granted',p.granted_at is not null)
$$;
create or replace function public.catenglish_platega_ready()
returns boolean language sql stable security definer set search_path=pg_catalog as $$
  select exists(select 1 from catenglish_private.storage_state where id=1 and revision>=1)
    and exists(select 1 from catenglish_private.accounts)
$$;
create or replace function public.catenglish_platega_start(p_hash text,p_request uuid,p_tariff text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare uid uuid; o catenglish_private.platega_orders; amount int; credit int; payer text;
begin
  -- Serialize with account snapshot writes and all payment grants.
  perform 1 from catenglish_private.storage_state where id=1 for update;
  uid:=catenglish_private.platega_account(p_hash);
  if uid is null then return jsonb_build_object('authorized',false); end if;
  case p_tariff
    when 'mini-coin-pouch' then amount:=149; credit:=100;
    when 'starter-coin-pouch' then amount:=290; credit:=250;
    when 'scholar-wardrobe-pass' then amount:=790; credit:=800;
    when 'meowland-collector-pack' then amount:=1990; credit:=2400;
    when 'academy-supporter-pack' then amount:=4990; credit:=6500;
    else raise exception 'Unknown tariff' using errcode='22023';
  end case;
  select account_key into strict payer from catenglish_private.accounts where id=uid;
  select * into o from catenglish_private.platega_orders where account_id=uid and request_id=p_request;
  if found then
    if o.tariff_id<>p_tariff then return jsonb_build_object('authorized',true,'conflict',true); end if;
    return catenglish_private.platega_public(o)||jsonb_build_object('authorized',true,'created',false);
  end if;
  -- Uncertain creations, unconfirmed links and unresolved refunds must not spawn duplicate charges.
  select * into o from catenglish_private.platega_orders where account_id=uid
    and tariff_id=p_tariff and state in ('creating','pending','review_required','disputed')
    order by created_at desc limit 1;
  if found then return catenglish_private.platega_public(o)||jsonb_build_object('authorized',true,'created',false); end if;
  insert into catenglish_private.platega_orders(account_id,request_id,tariff_id,amount_rub,coins)
    values(uid,p_request,p_tariff,amount,credit) returning * into o;
  return catenglish_private.platega_public(o)||jsonb_build_object('authorized',true,'created',true,'payerEmail',payer);
end
$$;
create or replace function public.catenglish_platega_read(p_hash text,p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare uid uuid; o catenglish_private.platega_orders;
begin
  uid:=catenglish_private.platega_account(p_hash);
  if uid is null then return jsonb_build_object('authorized',false); end if;
  select * into o from catenglish_private.platega_orders where id=p_order and account_id=uid;
  if not found then return jsonb_build_object('authorized',false); end if;
  return catenglish_private.platega_public(o)||jsonb_build_object('authorized',true);
end
$$;
create or replace function public.catenglish_platega_bind(p_order uuid,p_provider uuid,p_url text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare o catenglish_private.platega_orders;
begin
  select * into strict o from catenglish_private.platega_orders where id=p_order for update;
  if p_provider is null or p_url is null or length(p_url)>4096 or p_url not like 'https://%' then raise exception 'Invalid payment' using errcode='22023'; end if;
  if o.provider_id is not null and o.provider_id<>p_provider then raise exception 'Provider mismatch'; end if;
  update catenglish_private.platega_orders set provider_id=p_provider,
    payment_url=p_url,state=case when state='creating' then 'pending' else state end,updated_at=now()
    where id=p_order returning * into o;
  return catenglish_private.platega_public(o);
end
$$;
create or replace function public.catenglish_platega_apply(p_order uuid,p_provider uuid,p_amount numeric,p_currency text,p_status text,p_event_key text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare o catenglish_private.platega_orders; bal numeric; pay_rev numeric; next_state text; inserted boolean;
begin
  if p_order is null or p_provider is null or p_status is null or p_event_key is null or length(p_event_key)>128
    or p_status not in ('CONFIRMED','PENDING','CANCELED','DISPUTED','PARTIALLY_REFUNDED','CHARGEBACKED') then
    raise exception 'Invalid callback' using errcode='22023'; end if;
  -- Same lock order as account_store_write; any old CAS writer misses after credit.
  perform 1 from catenglish_private.storage_state where id=1 for update;
  select * into strict o from catenglish_private.platega_orders where id=p_order for update;
  if (o.provider_id is not null and o.provider_id<>p_provider) or p_amount is distinct from o.amount_rub::numeric
    or p_currency is distinct from 'RUB' then raise exception 'Payment mismatch' using errcode='22023'; end if;
  insert into catenglish_private.platega_events(order_id,provider_id,event_key,status)
    values(p_order,p_provider,p_event_key,p_status) on conflict do nothing;
  inserted:=found;
  if not inserted then
    if not exists(select 1 from catenglish_private.platega_events where provider_id=p_provider and event_key=p_event_key and order_id=p_order and status=p_status) then
      raise exception 'Event identity mismatch'; end if;
    if p_status='CONFIRMED' and o.granted_at is not null and o.state='disputed' then
      update catenglish_private.platega_orders set state='confirmed',updated_at=now() where id=p_order returning * into o;
    end if;
    return catenglish_private.platega_public(o);
  end if;
  next_state:=lower(p_status);
  if o.state='chargebacked' then next_state:='chargebacked';
  elsif o.state='partially_refunded' and p_status<>'CHARGEBACKED' then next_state:='partially_refunded';
  elsif o.granted_at is not null and p_status in ('PENDING','CANCELED') then next_state:=o.state;
  elsif p_status='PENDING' and o.state not in ('creating','pending') then next_state:=o.state;
  end if;
  if p_status='CONFIRMED' and o.granted_at is null and next_state='confirmed' then
    select case when jsonb_typeof(payload->'coins')='number' then (payload->>'coins')::numeric else null end,
           case when jsonb_typeof(payload->'paidCoinsRevision')='number' then (payload->>'paidCoinsRevision')::numeric else 0 end
      into bal,pay_rev from catenglish_private.learning_progress where account_id=o.account_id;
    if bal is null or bal<0 or bal<>trunc(bal) or bal+o.coins>1000000
      or pay_rev is null or pay_rev<0 or pay_rev<>trunc(pay_rev) or pay_rev>=2147483646 then
      next_state:='review_required'; -- paid, but missing account/balance or limit: never silently drop credit
    else
      update catenglish_private.learning_progress set payload=jsonb_set(jsonb_set(payload,'{coins}',to_jsonb(bal+o.coins)), '{paidCoinsRevision}',to_jsonb(pay_rev+1),true)
        where account_id=o.account_id;
      update catenglish_private.storage_state set revision=revision+1,updated_at=now() where id=1;
      o.granted_at:=now();
    end if;
  end if;
  update catenglish_private.platega_orders set provider_id=p_provider,state=next_state,granted_at=o.granted_at,updated_at=now()
    where id=p_order returning * into o;
  return catenglish_private.platega_public(o);
end
$$;
revoke all on function catenglish_private.platega_account(text),catenglish_private.platega_public(catenglish_private.platega_orders) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_platega_ready(),public.catenglish_platega_start(text,uuid,text),public.catenglish_platega_read(text,uuid),public.catenglish_platega_bind(uuid,uuid,text),public.catenglish_platega_apply(uuid,uuid,numeric,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_platega_ready(),public.catenglish_platega_start(text,uuid,text),public.catenglish_platega_read(text,uuid),public.catenglish_platega_bind(uuid,uuid,text),public.catenglish_platega_apply(uuid,uuid,numeric,text,text,text) to service_role;
commit;
