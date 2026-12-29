import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyStoredAccountFile, SupabaseAccountPersistenceAdapter, AccountStorageConflictError, createAccountPersistenceAdapterFromEnv } from './accountPersistenceAdapter.ts';
import { ServerAccountStore, SESSION_TTL_MS } from './serverAccountStore.ts';
import { createInitialProgress } from './progressEngine.ts';
import { redactCloudProgress, preserveDeviceAiConfig, isCloudProgressSnapshot } from './cloudProgressPrivacy.ts';
import { readFileSync } from 'node:fs';
import type { StoredAccountFile } from './accountPersistenceAdapter.ts';

function localSupabaseFixture() {
  let revision = 0;
  let snapshot = createEmptyStoredAccountFile();
  let outage = false;
  let corrupt = false;
  const requests: string[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input);
    assert.equal(init?.method, 'POST');
    assert.equal(init?.redirect, 'error');
    assert.equal(new Headers(init?.headers).get('apikey'), 'sb_secret_fixture_not_real');
    requests.push(url.split('/').at(-1)!);
    if (outage) return new Response('{}', { status: 503 });
    if (url.endsWith('/catenglish_account_store_read')) {
      return Response.json({ revision, payload: corrupt ? null : structuredClone(snapshot) });
    }
    assert.ok(url.endsWith('/catenglish_account_store_write'));
    const body = JSON.parse(String(init?.body));
    if (body.p_expected_revision !== revision) return Response.json(false);
    snapshot = structuredClone(body.p_payload);
    revision++;
    return Response.json(true);
  };
  return {
    adapter: (importGate?: { projectRef: string; minimumAccounts: number }) => new SupabaseAccountPersistenceAdapter({
      importGate,
      url: 'https://catenglish-fixture.supabase.co',
      serviceKey: 'sb_secret_fixture_not_real',
      fetcher,
    }),
    get snapshot(): StoredAccountFile { return structuredClone(snapshot); },
    requests,
    setOutage: (value: boolean) => { outage = value; },
    setCorrupt: (value: boolean) => { corrupt = value; },
  };
}
const register = (store: ServerAccountStore, id: string, progress = createInitialProgress('teens')) =>
  store.registerAccount({ email: id + '@example.invalid', password: 'local-test-password-only',
    playerId: id, nickname: 'Test Cat', progress });

test('Supabase REST adapter preserves hashed auth/session and profile through independent server restarts', async () => {
  const fixture = localSupabaseFixture();
  const a = new ServerAccountStore(fixture.adapter());
  const initial = createInitialProgress('adults');
  initial.xp = 120;
  initial.profileBio = 'English learner';
  initial.aiProviderConfig!.paidApiKey = 'device-only-fixture-key';
  initial.ownedCryptoItemIds = ['aurora-halo-ring'];
  const registered = await register(a, 'fixture', initial);
  assert.ok(registered.ok);
  assert.deepEqual(registered.progress.ownedCryptoItemIds, []);
  assert.equal(registered.progress.aiProviderConfig?.paidApiKey, '');
  assert.equal(fixture.snapshot.accounts['fixture@example.invalid'].progress.profileBio, 'English learner');
  const persisted = JSON.stringify(fixture.snapshot);
  for (const secret of ['local-test-password-only', registered.token, 'device-only-fixture-key']) {
    assert.ok(!persisted.includes(secret), 'raw credentials are absent from cloud storage');
  }
  assert.match(Object.keys(fixture.snapshot.sessions)[0], /^[0-9a-f]{64}$/);
  const b = new ServerAccountStore(fixture.adapter());
  const loaded = await b.getSessionAccount(registered.token);
  assert.ok(loaded.ok);
  assert.equal(loaded.progress.xp, 120);
  const synced = await b.syncProgress(registered.token, { ...loaded.progress, xp: 145, profileBio: 'B1 learner' }, 'Updated Cat');
  assert.ok(synced.ok);
  const loginGuest = { ...initial, ownedCryptoItemIds: ['neon-rooftop-night' as const] };
  const relogin = await new ServerAccountStore(fixture.adapter()).loginAccount({
    email: 'FIXTURE@example.invalid', passcode: 'local-test-password-only', guestProgress: loginGuest,
  });
  assert.ok(relogin.ok);
  assert.deepEqual(relogin.progress.ownedCryptoItemIds, []);
  assert.equal(relogin.account.nickname, 'Updated Cat');
  assert.ok(relogin.progress.xp >= 145);
  await b.revokeToken(registered.token);
  assert.equal((await a.getSessionAccount(registered.token)).ok, false);
  assert.equal((await a.getSessionAccount(relogin.token, Date.now() + SESSION_TTL_MS + 1)).ok, false);
});

test('two independently loaded writers cannot replace one another; retry preserves both account inserts', async () => {
  const fixture = localSupabaseFixture();
  const a = fixture.adapter(), b = fixture.adapter();
  const sa = await a.load(), sb = await b.load();
  await a.save(sa);
  await assert.rejects(b.save(sb), AccountStorageConflictError);
  const results = await Promise.all([
    register(new ServerAccountStore(fixture.adapter()), 'alpha'),
    register(new ServerAccountStore(fixture.adapter()), 'beta'),
  ]);
  assert.ok(results.every(r => r.ok));
  assert.deepEqual(Object.keys(fixture.snapshot.accounts).sort(), ['alpha@example.invalid','beta@example.invalid']);
});

test('storage outage, malformed response, unsafe origin, anon credential fail closed', async () => {
  const fixture = localSupabaseFixture();
  const adapter = fixture.adapter();
  fixture.setOutage(true);
  await assert.rejects(adapter.load(), /unavailable/);
  fixture.setOutage(false);
  fixture.setCorrupt(true);
  await assert.rejects(adapter.load(), /invalid snapshot/);
  await assert.rejects(adapter.save(createEmptyStoredAccountFile()), /fresh loaded snapshot/);
  assert.throws(() => new SupabaseAccountPersistenceAdapter({ url: 'http://test.supabase.co', serviceKey: 'sb_secret_fixture_not_real' }));
  assert.throws(() => new SupabaseAccountPersistenceAdapter({ url: 'https://test.supabase.co', serviceKey: 'sb_publishable_fixture' }));
  assert.throws(() => new SupabaseAccountPersistenceAdapter({ url: 'https://test.supabase.co.example.invalid', serviceKey: 'sb_secret_fixture_not_real' }));
});

test('redaction is nonmutating and restoring a profile keeps local provider credentials', () => {
  const local = createInitialProgress();
  local.aiProviderConfig!.paidApiKey = 'only-in-browser';
  const cloud = redactCloudProgress(local);
  assert.equal(local.aiProviderConfig!.paidApiKey, 'only-in-browser');
  assert.equal(cloud.aiProviderConfig!.paidApiKey, '');
  assert.equal(preserveDeviceAiConfig(cloud,local).aiProviderConfig!.paidApiKey,'only-in-browser');
});


test('progress boundary accepts migrated current snapshots and rejects broken shape', () => {
  const initial = createInitialProgress();
  assert.equal(isCloudProgressSnapshot(initial), true);
  assert.equal(isCloudProgressSnapshot({}), false);
  assert.equal(isCloudProgressSnapshot({ ...initial, xp: Infinity }), false);
  assert.equal(isCloudProgressSnapshot({ ...initial, lessonRecords: { broken: null } }), false);
  assert.equal(isCloudProgressSnapshot({ ...initial, aiProviderConfig: 'bad' }), false);
});

test('autosync depends on identity, not changing account lastSyncedAt response', () => {
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.match(app, /const linkedAccountIdentity = linkedAccount\?\.email \?\? null/);
  assert.match(app, /\[authToken, linkedAccountIdentity, progress, guestProfile.nickname, updateProgress\]/);
  assert.match(app, /\[linkedAccountIdentity, progress, guestProfile.nickname, syncLinkedAccountNow\]/);
  assert.doesNotMatch(app, /\[linkedAccount, progress, guestProfile.nickname, syncLinkedAccountNow\]/);
});

test('Studio and aggregate event RPCs are restricted to the dedicated service transport', async () => {
  const requests: Array<{name:string;body:unknown}> = [];
  const adapter = new SupabaseAccountPersistenceAdapter({
    url:'https://catenglish-fixture.supabase.co',
    serviceKey:'sb_secret_fixture_not_real',
    fetcher: async (url,init) => {
      const name=String(url).split('/').at(-1)!;
      assert.equal(new Headers(init?.headers).get('apikey'),'sb_secret_fixture_not_real');
      requests.push({name,body:JSON.parse(String(init?.body))});
      return Response.json(name==='catenglish_studio_read'?{authorized:false}:true);
    },
  });
  assert.deepEqual(await adapter.readStudio('not-a-hash',30,0),{authorized:false});
  assert.equal(requests.length,0);
  assert.deepEqual(await adapter.readStudio('a'.repeat(64),7,50),{authorized:false});
  assert.equal(await adapter.recordProductEvent('warmup_started'),true);
  assert.deepEqual(requests,[
    {name:'catenglish_studio_read',body:{p_token_hash:'a'.repeat(64),p_days:7,p_limit:50,p_offset:50}},
    {name:'catenglish_record_product_event',body:{p_name:'warmup_started'}},
  ]);
});

test('stale cookie from another account cannot receive the first account progress', async () => {
  const fixture=localSupabaseFixture();
  const store=new ServerAccountStore(fixture.adapter());
  const a=await register(store,'account-a');
  const b=await register(store,'account-b');
  assert.ok(a.ok && b.ok);
  const wrong=await store.syncProgress(b.token,{...a.progress,xp:999},undefined,{
    expectedAccount:{email:a.account.email,playerId:a.account.playerId},
  });
  assert.ok(!wrong.ok);assert.equal(wrong.status,403);
  const valid=await store.getSessionAccount(b.token);
  assert.ok(valid.ok);assert.notEqual(valid.progress.xp,999);
});


test('startup migration gate rejects empty, incomplete or wrong-project stores without writing', async () => {
  const fixture = localSupabaseFixture();
  const gate = { projectRef: 'catenglish-fixture', minimumAccounts: 2 };
  const adapter = fixture.adapter(gate);
  await assert.rejects(adapter.verifyStorageReady(), /readiness check failed/);
  assert.equal(fixture.requests.filter(r => r.endsWith('_write')).length, 0);
  assert.throws(() => fixture.adapter({ ...gate, projectRef: 'another-project' }), /Invalid Catenglish imported-store/);
  assert.throws(() => fixture.adapter({ ...gate, minimumAccounts: 0 }), /Invalid Catenglish imported-store/);
  assert.ok((await register(new ServerAccountStore(fixture.adapter()), 'migration-a')).ok);
  await assert.rejects(adapter.verifyStorageReady(), /readiness check failed/);
  assert.ok((await register(new ServerAccountStore(fixture.adapter()), 'migration-b')).ok);
  await adapter.verifyStorageReady();
  assert.equal(fixture.requests.filter(r => r.endsWith('_write')).length, 2);
  fixture.setOutage(true);
  await assert.rejects(adapter.verifyStorageReady(), /unavailable/);
});

test('production Supabase env requires independently checked project and positive imported count', () => {
  const names = ['NODE_ENV', 'K_SERVICE', 'AUTH_STORAGE_DRIVER', 'CATENGLISH_SUPABASE_URL',
    'CATENGLISH_SUPABASE_SERVICE_ROLE_KEY', 'CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF',
    'CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS', 'CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF'] as const;
  const previous = new Map(names.map(n => [n, process.env[n]]));
  try {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_STORAGE_DRIVER = 'supabase';
    process.env.CATENGLISH_SUPABASE_URL = 'https://catenglish-fixture.supabase.co';
    process.env.CATENGLISH_SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_fixture_not_real';
    delete process.env.CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF;
    delete process.env.CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS;
    delete process.env.CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF;
    const create = () => createAccountPersistenceAdapterFromEnv('unused-file-location');
    assert.throws(create, /requires the verified migration/);
    process.env.CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF = 'wrong-project';
    process.env.CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS = '2';
    assert.throws(create, /Invalid Catenglish imported-store/);
    process.env.CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF = 'catenglish-fixture';
    for (const count of ['0', '1.5', '01', '99999999999999999']) {
      process.env.CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS = count;
      assert.throws(create, /requires the verified migration/);
    }
    process.env.CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS = '2';
    assert.equal(create().driver, 'supabase');
    process.env.CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF = 'catenglish-fixture';
    assert.throws(create, /Choose either fresh start/);
    delete process.env.CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF;
    delete process.env.CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS;
    process.env.CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF = 'other-project';
    assert.throws(create, /Fresh start requires/);
    process.env.CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF = 'catenglish-fixture';
    assert.equal(create().driver, 'supabase');
  } finally {
    for (const [name, value] of previous) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('owner QA capability only accepts the durable hashed-session role response', async () => {
  const seen: unknown[] = [];
  let response: unknown = {authorized:false};
  const adapter = new SupabaseAccountPersistenceAdapter({
    url:'https://catenglish-fixture.supabase.co',serviceKey:'sb_secret_fixture_not_real',
    fetcher: async (_url,init) => { seen.push(JSON.parse(String(init?.body))); return Response.json(response); },
  });
  assert.equal(await adapter.readOwnerQaCapability('invalid'),false);
  assert.equal(seen.length,0);
  assert.equal(await adapter.readOwnerQaCapability('a'.repeat(64)),false);
  response={authorized:'true'};
  assert.equal(await adapter.readOwnerQaCapability('a'.repeat(64)),false);
  response={authorized:true,users:[{secret:'not returned'}]};
  assert.equal(await adapter.readOwnerQaCapability('a'.repeat(64)),true);
  assert.deepEqual(seen[0],{p_token_hash:'a'.repeat(64),p_days:7,p_limit:1,p_offset:0});
});
