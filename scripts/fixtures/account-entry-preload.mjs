// Local HTTP smoke only: intercept the fixture RPC host with actual isolated
// PostgreSQL. No production credentials, network or backing store are used.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { MemoryAccountPersistenceAdapter } from '../../src/engine/accountPersistenceTestFixtures.ts';
import { ServerAccountStore } from '../../src/engine/serverAccountStore.ts';
import { createInitialProgress } from '../../src/engine/progressEngine.ts';
import { inspect, transfer } from '../import-legacy-accounts.mjs';

const pg = new PGlite();
await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
for (const migration of (await readdir(new URL('../../supabase/migrations/',import.meta.url))).filter(n=>n.endsWith('.sql')).sort()) {
  await pg.exec(await readFile(new URL(`../../supabase/migrations/${migration}`, import.meta.url), 'utf8'));
}
await pg.exec('set role service_role');
const queries = {
  catenglish_account_store_read: ['select public.catenglish_account_store_read() as result', () => []],
  catenglish_account_store_write: ['select public.catenglish_account_store_write($1,$2::jsonb) as result', b => [b.p_expected_revision, JSON.stringify(b.p_payload)]],
  catenglish_studio_read: ['select public.catenglish_studio_read($1,$2,$3,$4) as result', b => [b.p_token_hash,b.p_days,b.p_limit,b.p_offset]],
  catenglish_studio_business_read: ['select public.catenglish_studio_business_read($1,$2) as result', b=>[b.p_token_hash,b.p_days]],
  catenglish_owner_loadout_read: ['select public.catenglish_owner_loadout_read($1) as result', b=>[b.p_token_hash]],
  catenglish_owner_loadout_write: ['select public.catenglish_owner_loadout_write($1,$2::jsonb) as result', b=>[b.p_token_hash,JSON.stringify(b.p_loadout)]],
  catenglish_owner_fitting_read: ['select public.catenglish_owner_fitting_read($1) as result', b=>[b.p_token_hash]],
  catenglish_owner_fitting_write: ['select public.catenglish_owner_fitting_write($1,$2,$3) as result', b=>[b.p_token_hash,b.p_kind,b.p_item_id]],
  catenglish_multiplayer_status: ['select public.catenglish_multiplayer_status($1) as result',b=>[b.p_hash]],
  catenglish_multiplayer_bans_list: ['select public.catenglish_multiplayer_bans_list($1) as result',b=>[b.p_hash]],
  catenglish_multiplayer_ban_write: ['select public.catenglish_multiplayer_ban_write($1,$2,$3,$4,$5,$6,$7) as result',b=>[b.p_hash,b.p_target_hash,b.p_ban_id,b.p_reason,b.p_duration_seconds,b.p_permanent,b.p_unban]],
  catenglish_record_product_event: ['select public.catenglish_record_product_event($1) as result', b => [b.p_name]],
};
const rpc = async (name, body = {}) => {
  const q = queries[name];
  assert.ok(q, 'fixture RPC allowlist');
  return (await pg.query(q[0], q[1](body))).rows[0].result;
};
if (process.env.CATENGLISH_TEST_EMPTY_STORE !== '1') {
  const legacy = new MemoryAccountPersistenceAdapter();
  const store = new ServerAccountStore(legacy);
  const progress = createInitialProgress('adults');
  progress.xp = 321;
  const account = await store.registerAccount({ email: 'legacy@example.invalid', password: 'fixture-password-only', playerId: 'fixture-legacy', nickname: 'Test Legacy', progress });
  assert.ok(account.ok);
  const owner=await store.registerAccount({email:'owner@example.invalid',password:'fixture-admin-password-only',playerId:'fixture-owner',nickname:'Test Owner',progress:createInitialProgress('adults')});
  assert.ok(owner.ok);
  const source = inspect(Buffer.from(JSON.stringify(await legacy.load())));
  assert.equal((await transfer(source, rpc, { apply: true, expectedHash: source.sha256, expectedAccounts: 2 })).status, 'verified-import');
  await pg.exec('reset role');
  await pg.query("insert into catenglish_private.user_roles(account_id,role) select id,'admin' from catenglish_private.accounts where account_key=$1",['owner@example.invalid']);
  await pg.exec('set role service_role');
  if(process.env.CATENGLISH_TEST_BUSINESS_SAMPLE==='1'){
    // Synthetic browser fixture only, local PGlite. No provider API or real funds.
    const tokenHash=createHash('sha256').update(account.token).digest('hex');
    const created=(await pg.query('select public.catenglish_platega_start($1,$2,$3) as result',[tokenHash,'11111111-1111-4111-8111-111111111111','mini-coin-pouch'])).rows[0].result;
    assert.ok(created.orderId);
    const paid=(await pg.query('select public.catenglish_platega_apply($1,$2,$3,$4,$5,$6) as result',[created.orderId,'22222222-2222-4222-8222-222222222222',149,'RUB','CONFIRMED','local-fixture'])).rows[0].result;
    assert.equal(paid.granted,true);
    for(const name of ['visit_started','landing_viewed','audience_age_adults','audience_setup_started','quicksetup_completed','first_lesson_completed'])await rpc('catenglish_record_product_event',{p_name:name});
  }
}
// Test process only: SIGUSR2 is enabled explicitly by the local browser
// harness to revoke the synthetic owner role while its cookie stays valid.
// Never add a production HTTP endpoint or inspect real accounts for this.
if (process.env.CATENGLISH_TEST_ALLOW_ROLE_REVOKE === '1') {
  process.on('SIGUSR2', () => {
    void pg.transaction(async tx => {
      await tx.exec('reset role');
      await tx.query("delete from catenglish_private.user_roles where account_id=(select id from catenglish_private.accounts where account_key=$1)",['owner@example.invalid']);
      await tx.exec('set role service_role');
    }).catch(error => { console.error('Synthetic role revoke failed',error.message); process.exitCode=1; });
  });
}
globalThis.fetch = async (input, init) => {
  const url = new URL(String(input));
  // Never report or delegate arbitrary URLs/credentials to real network.
  assert.equal(url.origin, 'https://catenglish-fixture.supabase.co');
  assert.equal(init?.method, 'POST');
  assert.equal(new Headers(init?.headers).get('apikey'), 'sb_secret_fixture_not_real');
  assert.equal(init?.redirect, 'error');
  if (process.env.CATENGLISH_TEST_UNAVAILABLE_STORE === '1') return new Response('{}', {status:503});
  return Response.json(await rpc(url.pathname.split('/').at(-1), JSON.parse(String(init?.body))));
};
