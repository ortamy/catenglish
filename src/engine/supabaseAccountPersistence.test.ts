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
    adapter: (projectRef = 'catenglish-fixture') => new SupabaseAccountPersistenceAdapter({
      projectRef,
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
  assert.throws(() => new SupabaseAccountPersistenceAdapter({ projectRef: 'test', url: 'http://test.supabase.co', serviceKey: 'sb_secret_fixture_not_real' }));
  assert.throws(() => new SupabaseAccountPersistenceAdapter({ projectRef: 'test', url: 'https://test.supabase.co', serviceKey: 'sb_publishable_fixture' }));
  assert.throws(() => new SupabaseAccountPersistenceAdapter({ projectRef: 'test', url: 'https://test.supabase.co.example.invalid', serviceKey: 'sb_secret_fixture_not_real' }));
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
    projectRef:'catenglish-fixture',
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


test('startup checks exactly the selected durable store, accepts explicit empty selection and never writes/resets', async () => {
  const fixture = localSupabaseFixture();
  const adapter = fixture.adapter();
  await adapter.verifyStorageReady();
  assert.throws(() => fixture.adapter('another-project'), /explicitly selected dedicated/);
  assert.throws(() => fixture.adapter(''), /explicitly selected dedicated/);
  assert.deepEqual(fixture.requests, ['catenglish_account_store_read']);
  assert.ok((await register(new ServerAccountStore(fixture.adapter()), 'existing-a')).ok);
  assert.ok((await register(new ServerAccountStore(fixture.adapter()), 'existing-b')).ok);
  const before = fixture.snapshot;
  await adapter.verifyStorageReady();
  assert.deepEqual(fixture.snapshot, before, 'startup does not reset existing data');
  assert.equal(fixture.requests.filter(r => r.endsWith('_write')).length, 2);
  fixture.setCorrupt(true);
  await assert.rejects(adapter.verifyStorageReady(), /invalid snapshot/);
  fixture.setCorrupt(false);
  fixture.setOutage(true);
  await assert.rejects(adapter.verifyStorageReady(), /unavailable/);
});

test('server environment requires the dedicated Supabase identity, with no alternative database or file fallback', () => {
  const env = {
    CATENGLISH_SUPABASE_URL: 'https://catenglish-fixture.supabase.co',
    CATENGLISH_SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_fixture_not_real',
    CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF: 'catenglish-fixture',
  };
  assert.equal(createAccountPersistenceAdapterFromEnv(env).driver, 'supabase');
  // Old configuration names, even if present in a previous deployment,
  // cannot select another driver. Their values are not consulted.
  for (const stale of ['auto', 'file', 'memory', 'firestore', 'postgres']) {
    assert.equal(createAccountPersistenceAdapterFromEnv({...env, AUTH_STORAGE_DRIVER: stale}).driver, 'supabase');
    assert.throws(() => createAccountPersistenceAdapterFromEnv({AUTH_STORAGE_DRIVER: stale}), /FRESH_START_PROJECT_REF/);
  }
  for (const name of Object.keys(env) as Array<keyof typeof env>) {
    assert.throws(() => createAccountPersistenceAdapterFromEnv({...env,[name]:''}));
  }
  assert.throws(() => createAccountPersistenceAdapterFromEnv({...env, CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF:'other-project'}), /explicitly selected dedicated/);
  assert.throws(() => createAccountPersistenceAdapterFromEnv({...env, CATENGLISH_SUPABASE_SERVICE_ROLE_KEY:'sb_publishable_fixture'}), /server-only/);
});

test('payment readiness remains a server-only RPC and fails closed on unconfirmed readiness', async () => {
  let ready: unknown = false;
  const adapter = new SupabaseAccountPersistenceAdapter({
    projectRef:'catenglish-fixture', url:'https://catenglish-fixture.supabase.co',serviceKey:'sb_secret_fixture_not_real',
    fetcher: async (url,init) => {
      assert.match(String(url), /catenglish_platega_ready$/);
      assert.equal(init?.method,'POST');
      assert.deepEqual(JSON.parse(String(init?.body)), {});
      return Response.json(ready);
    },
  });
  assert.equal(await adapter.plategaReady(), false);
  ready = { ready: true };
  assert.equal(await adapter.plategaReady(), false);
  ready = true;
  assert.equal(await adapter.plategaReady(), true);
});

test('owner QA capability only accepts the durable hashed-session role response', async () => {
  const seen: unknown[] = [];
  let response: unknown = {authorized:false};
  const adapter = new SupabaseAccountPersistenceAdapter({
    projectRef:'catenglish-fixture',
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
