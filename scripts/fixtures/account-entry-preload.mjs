// Local HTTP smoke only: intercept the fixture RPC host with actual isolated
// PostgreSQL. No production credentials, network or backing store are used.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { MemoryAccountPersistenceAdapter } from '../../src/engine/accountPersistenceAdapter.ts';
import { ServerAccountStore } from '../../src/engine/serverAccountStore.ts';
import { createInitialProgress } from '../../src/engine/progressEngine.ts';
import { inspect, transfer } from '../import-legacy-accounts.mjs';

const pg = new PGlite();
await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
for (const migration of ['001_catenglish_account_store.sql', '002_catenglish_relational_studio.sql']) {
  await pg.exec(await readFile(new URL(`../../supabase/migrations/${migration}`, import.meta.url), 'utf8'));
}
await pg.exec('set role service_role');
const queries = {
  catenglish_account_store_read: ['select public.catenglish_account_store_read() as result', () => []],
  catenglish_account_store_write: ['select public.catenglish_account_store_write($1,$2::jsonb) as result', b => [b.p_expected_revision, JSON.stringify(b.p_payload)]],
  catenglish_studio_read: ['select public.catenglish_studio_read($1,$2,$3,$4) as result', b => [b.p_token_hash,b.p_days,b.p_limit,b.p_offset]],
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
  const source = inspect(Buffer.from(JSON.stringify(await legacy.load())));
  assert.equal((await transfer(source, rpc, { apply: true, expectedHash: source.sha256, expectedAccounts: 1 })).status, 'verified-import');
}
globalThis.fetch = async (input, init) => {
  const url = new URL(String(input));
  // Never report or delegate arbitrary URLs/credentials to real network.
  assert.equal(url.origin, 'https://catenglish-fixture.supabase.co');
  assert.equal(init?.method, 'POST');
  assert.equal(new Headers(init?.headers).get('apikey'), 'sb_secret_fixture_not_real');
  assert.equal(init?.redirect, 'error');
  return Response.json(await rpc(url.pathname.split('/').at(-1), JSON.parse(String(init?.body))));
};
