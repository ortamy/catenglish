-- Candidate migration only; DO NOT apply until dedicated Catenglish store/backup and provider approval.
-- No production payment route or provider is enabled by these private tables/RPCs.
begin;
create table if not exists catenglish_private.crypto_orders (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null, -- retain financial identity; never transfer on recreated login
  request_id uuid not null,
  item_id text not null,
  network text not null default 'tron-mainnet' check(network='tron-mainnet'),
  token_contract_hex text not null default '41a614f803b6fd780986a42c78ec9c7f77e6ded13c'
    check(token_contract_hex='41a614f803b6fd780986a42c78ec9c7f77e6ded13c'),
  amount_units bigint not null check(amount_units > 0),
  provider_invoice_id text unique,
  recipient_hex text unique check(recipient_hex ~ '^41[0-9a-f]{40}$'),
  state text not null default 'creating' check(state in ('creating','pending','confirmed')),
  created_at timestamptz not null default now(),
  bound_at timestamptz,
  expires_at timestamptz,
  granted_at timestamptz,
  txid text unique check(txid ~ '^[0-9a-f]{64}$'),
  block_number bigint check(block_number > 0),
  block_ms bigint check(block_ms > 0),
  unique(account_id, request_id),
  check ((state='creating' and provider_invoice_id is null and recipient_hex is null and bound_at is null and expires_at is null and txid is null and granted_at is null and block_number is null and block_ms is null)
    or (state='pending' and provider_invoice_id is not null and recipient_hex is not null and bound_at is not null and expires_at is not null and expires_at>bound_at and txid is null and granted_at is null and block_number is null and block_ms is null)
    or (state='confirmed' and provider_invoice_id is not null and recipient_hex is not null and bound_at is not null and expires_at is not null and expires_at>bound_at and txid is not null and granted_at is not null and block_number is not null and block_ms is not null))
);
alter table catenglish_private.crypto_orders enable row level security;
revoke all on catenglish_private.crypto_orders from public,anon,authenticated,service_role;
-- Same exact immutable UUID identity checks as existing payment session lookup, without modifying Platega.
create or replace function catenglish_private.crypto_checkout_account(p_hash text)
returns uuid language sql stable set search_path=pg_catalog as $$
  select a.id from catenglish_private.sessions s join catenglish_private.accounts a on a.account_key=s.payload->>'emailNormalized'
    where s.token_hash=p_hash and p_hash ~ '^[0-9a-f]{64}$' and s.payload->>'tokenHashHex'=s.token_hash
      and a.profile->>'emailNormalized'=a.account_key and s.payload->>'playerId'=a.profile->>'playerId'
      and case when jsonb_typeof(s.payload->'expiresAt')='number'
        then (s.payload->>'expiresAt')::numeric>extract(epoch from now())*1000 else false end
$$;
-- Deliberate price freeze at current catalog version. Later changes require reviewed migration/API contract.
create or replace function catenglish_private.crypto_quote_units(p_item text)
returns bigint language sql immutable set search_path=pg_catalog as $$
  select case p_item when 'neon-rooftop-night' then 9000000 when 'cozy-rainy-study' then 7500000
    when 'astral-cat-lounge' then 12000000 when 'starlight-pawprints' then 4500000 when 'ember-step' then 5000000
    when 'glitch-ripple' then 6500000 when 'prism-dust' then 5500000 when 'aurora-halo-ring' then 8000000
    when 'cyber-prism-satellites' then 9500000 when 'gambit-velvet-vault' then 11000000 else null end::bigint
$$;
create or replace function catenglish_private.crypto_order_public(o catenglish_private.crypto_orders)
returns jsonb language sql stable set search_path=pg_catalog as $$
  select jsonb_build_object('orderId',o.id,'accountId',o.account_id,'itemId',o.item_id,'amountUnits',o.amount_units::text,
    'network',o.network,'tokenContractHex',o.token_contract_hex,'recipientHex',o.recipient_hex,'state',o.state,
    'createdAtMs',floor(extract(epoch from o.bound_at)*1000),'expiresAtMs',floor(extract(epoch from o.expires_at)*1000),
    'txid',o.txid,'granted',o.granted_at is not null)
$$;
-- Service-only candidate RPC contracts. Do not call from browser; server derives hash from current session.
create or replace function public.catenglish_crypto_start(p_hash text,p_request uuid,p_item text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare uid uuid; quote_units bigint; o catenglish_private.crypto_orders;
begin
  if p_request is null then raise exception 'Invalid request' using errcode='22023'; end if;
  quote_units:=catenglish_private.crypto_quote_units(p_item);
  if quote_units is null then raise exception 'Unknown item' using errcode='22023'; end if;
  perform 1 from catenglish_private.storage_state where id=1 for update;
  uid:=catenglish_private.crypto_checkout_account(p_hash);
  if uid is null then return jsonb_build_object('authorized',false); end if;
  select * into o from catenglish_private.crypto_orders where account_id=uid and request_id=p_request;
  if found then
    if o.item_id<>p_item then return jsonb_build_object('authorized',true,'conflict',true); end if;
    return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true,'created',false);
  end if;
  if exists(select 1 from catenglish_private.accounts where id=uid and coalesce(profile->'verifiedCryptoItemIds','[]'::jsonb) ? p_item)
    then return jsonb_build_object('authorized',true,'alreadyOwned',true); end if;
  -- Reconcile the existing unbound/active invoice instead of creating duplicate instructions.
  select * into o from catenglish_private.crypto_orders where account_id=uid and item_id=p_item
    and (state='creating' or (state='pending' and expires_at>now())) order by created_at desc limit 1;
  if found then return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true,'created',false); end if;
  insert into catenglish_private.crypto_orders(account_id,request_id,item_id,amount_units)
    values(uid,p_request,p_item,quote_units) returning * into o;
  return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true,'created',true);
end
$$;
create or replace function public.catenglish_crypto_read(p_hash text,p_order uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare uid uuid; o catenglish_private.crypto_orders;
begin
  uid:=catenglish_private.crypto_checkout_account(p_hash);
  if uid is null then return jsonb_build_object('authorized',false); end if;
  select * into o from catenglish_private.crypto_orders where id=p_order and account_id=uid;
  if not found then return jsonb_build_object('authorized',false); end if;
  return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true);
end
$$;
-- Called only after trusted provider allocation of one unique, owner-approved invoice address.
-- Unique constraints permanently forbid reusing a recipient/address or provider invoice (including expired orders).
create or replace function public.catenglish_crypto_bind(p_hash text,p_order uuid,p_invoice text,p_recipient text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare uid uuid; o catenglish_private.crypto_orders;
begin
  if p_invoice is null or p_invoice !~ '^[A-Za-z0-9:_-]{1,128}$' or p_recipient is null or p_recipient !~ '^41[0-9a-f]{40}$'
    or p_recipient='41'||repeat('0',40) or p_recipient='41a614f803b6fd780986a42c78ec9c7f77e6ded13c' then
    raise exception 'Invalid deposit allocation' using errcode='22023'; end if;
  uid:=catenglish_private.crypto_checkout_account(p_hash);
  if uid is null then return jsonb_build_object('authorized',false); end if;
  select * into o from catenglish_private.crypto_orders where id=p_order and account_id=uid for update;
  if not found then return jsonb_build_object('authorized',false); end if;
  if o.state<>'creating' then
    if o.provider_invoice_id=p_invoice and o.recipient_hex=p_recipient then return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true); end if;
    raise exception 'Invoice conflict' using errcode='22023';
  end if;
  update catenglish_private.crypto_orders set provider_invoice_id=p_invoice,recipient_hex=p_recipient,state='pending',
    bound_at=now(),expires_at=now()+interval '30 minutes' where id=o.id returning * into o;
  return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true);
end
$$;
-- A trusted server must first validate pinned network, token event, exact base units and solidified success via verifier.
-- Never expose browser access; DB does not independently query chain. Exact proof contract is rechecked here.
create or replace function public.catenglish_crypto_commit(p_hash text,p_order uuid,p_txid text,p_network text,p_contract text,p_recipient text,p_amount bigint,p_block_ms bigint,p_block_number bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare uid uuid; o catenglish_private.crypto_orders; acct record; progress jsonb; verified jsonb; owned jsonb;
begin
  if p_txid is null or p_txid !~ '^[0-9a-f]{64}$' or p_block_ms is null or p_block_ms<=0
    or p_block_number is null or p_block_number<=0 then raise exception 'Invalid proof' using errcode='22023'; end if;
  -- Lock the compatibility CAS revision before any orders/progress; stale snapshot writers fail their CAS.
  perform 1 from catenglish_private.storage_state where id=1 for update;
  uid:=catenglish_private.crypto_checkout_account(p_hash);
  if uid is null then return jsonb_build_object('authorized',false); end if;
  select * into o from catenglish_private.crypto_orders where id=p_order and account_id=uid for update;
  if not found then return jsonb_build_object('authorized',false); end if;
  if o.state='creating' or p_network is distinct from o.network or p_contract is distinct from o.token_contract_hex
     or p_recipient is distinct from o.recipient_hex or p_amount is distinct from o.amount_units
     or p_block_ms<floor(extract(epoch from o.bound_at)*1000) or p_block_ms>floor(extract(epoch from o.expires_at)*1000)
     or p_block_ms>floor(extract(epoch from now())*1000)+60000 then
    return jsonb_build_object('authorized',true,'state','conflict','granted',false); end if;
  if o.state='confirmed' then
    if p_txid=o.txid and p_block_ms=o.block_ms and p_block_number=o.block_number then
      return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true,'alreadyGranted',true); end if;
    return jsonb_build_object('authorized',true,'state','conflict','granted',false);
  end if;
  if exists(select 1 from catenglish_private.crypto_orders where txid=p_txid)
    or exists(select 1 from catenglish_private.account_ledger where kind='claimedCryptoPayments' and lower(entry_key)=p_txid)
    then return jsonb_build_object('authorized',true,'state','conflict','granted',false); end if;
  select account_key,profile into strict acct from catenglish_private.accounts where id=uid;
  select payload into progress from catenglish_private.learning_progress where account_id=uid;
  verified:=coalesce(acct.profile->'verifiedCryptoItemIds','[]'::jsonb);
  owned:=coalesce(progress->'ownedCryptoItemIds','[]'::jsonb);
  if progress is null or jsonb_typeof(progress)<>'object' or jsonb_typeof(verified)<>'array' or jsonb_typeof(owned)<>'array'
    or verified ? o.item_id then return jsonb_build_object('authorized',true,'state','review_required','granted',false); end if;
  update catenglish_private.accounts set profile=jsonb_set(profile,'{verifiedCryptoItemIds}',verified||jsonb_build_array(o.item_id),true) where id=uid;
  update catenglish_private.learning_progress set payload=jsonb_set(payload,'{ownedCryptoItemIds}',
    case when owned ? o.item_id then owned else owned||jsonb_build_array(o.item_id) end,true) where account_id=uid;
  insert into catenglish_private.account_ledger(kind,entry_key,payload) values('claimedCryptoPayments',p_txid,
    jsonb_build_object('emailNormalized',acct.account_key,'itemId',o.item_id,'redeemedAt',now()));
  update catenglish_private.storage_state set revision=revision+1,updated_at=now() where id=1;
  update catenglish_private.crypto_orders set state='confirmed',txid=p_txid,block_number=p_block_number,block_ms=p_block_ms,granted_at=now()
    where id=o.id returning * into o;
  return catenglish_private.crypto_order_public(o)||jsonb_build_object('authorized',true,'alreadyGranted',false);
end
$$;
revoke all on function catenglish_private.crypto_checkout_account(text),catenglish_private.crypto_quote_units(text),catenglish_private.crypto_order_public(catenglish_private.crypto_orders) from public,anon,authenticated,service_role;
revoke all on function public.catenglish_crypto_start(text,uuid,text),public.catenglish_crypto_read(text,uuid),public.catenglish_crypto_bind(text,uuid,text,text),public.catenglish_crypto_commit(text,uuid,text,text,text,text,bigint,bigint,bigint) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_crypto_start(text,uuid,text),public.catenglish_crypto_read(text,uuid),public.catenglish_crypto_bind(text,uuid,text,text),public.catenglish_crypto_commit(text,uuid,text,text,text,text,bigint,bigint,bigint) to service_role;
commit;
