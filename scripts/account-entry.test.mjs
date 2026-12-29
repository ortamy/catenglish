import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repo = fileURLToPath(new URL('../', import.meta.url));
const fixture = fileURLToPath(new URL('./fixtures/account-entry-preload.mjs', import.meta.url));
async function launch(empty, overrides = {}) {
  const reservation = createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const { port } = reservation.address();
  await new Promise((resolve, reject) => reservation.close(e => e ? reject(e) : resolve()));
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', PORT: String(port),
    CATENGLISH_SUPABASE_URL: 'https://catenglish-fixture.supabase.co',
    CATENGLISH_SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_fixture_not_real',
    CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF: 'catenglish-fixture',
    CATENGLISH_TEST_EMPTY_STORE: empty ? '1' : '0',
    ...overrides,
  };
  const child = spawn(process.execPath, ['--import', 'tsx', '--import', fixture, 'server.ts'], {
    cwd: repo, env, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let diagnostic = '';
  child.stderr.setEncoding('utf8');
  child.stdout.setEncoding('utf8');
  child.stderr.on('data', text => { diagnostic = (diagnostic + text).slice(-3000); });
  child.stdout.on('data', text => { diagnostic = (diagnostic + text).slice(-3000); });
  const exit = once(child, 'exit');
  const base = `http://127.0.0.1:${port}`;
  const close = async () => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM'); await exit; };
  const ready = async () => {
    const deadline = Date.now() + 20_000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw Error('Fixture server unexpectedly exited: ' + diagnostic);
      try { return await request('/api/health'); } catch { await delay(100); }
    }
    throw Error('Fixture server did not become ready: ' + diagnostic);
  };
  const request = (url, options = {}) => fetch(base + url, { ...options, signal: AbortSignal.timeout(5000) });
  return { request, ready, exit, close, diagnostic: () => diagnostic };
}

for (const [name, overrides, diagnosticPattern] of [
  ['unconfigured project', { CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF: '', AUTH_STORAGE_DRIVER: 'file' }, /FRESH_START_PROJECT_REF/],
  ['wrong project', { CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF: 'wrong-project' }, /explicitly selected dedicated/],
  ['unavailable database', { CATENGLISH_TEST_UNAVAILABLE_STORE: '1', AUTH_STORAGE_DRIVER: 'firestore' }, /storage unavailable/],
]) {
  test('production entry refuses to listen on ' + name, { timeout: 25000 }, async () => {
    const server = await launch(true, overrides);
    try {
      const [code] = await Promise.race([server.exit, delay(18000, undefined, { ref: false }).then(() => { throw Error('Server did not exit'); })]);
      assert.notEqual(code, 0);
      assert.match(server.diagnostic(), diagnosticPattern);
      await assert.rejects(server.request('/api/health'));
    } finally { await server.close(); }
  });
}

test('production HTTP entry point serves migrated login, isolated sync, admin denial and logout from real SQL fixture', { timeout: 55000 }, async () => {
  const server = await launch(false);
  const json = (body, token) => ({ method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const auth = token => ({ headers: { Authorization: `Bearer ${token}` } });
  try {
    const health = await server.ready();
    assert.equal(health.status, 200);
    assert.equal((await health.json()).authStorage, 'supabase');
    const studio = await server.request('/studio');
    assert.equal(studio.status, 200);
    assert.match(await studio.text(), /id="root"/);
    assert.equal((await server.request('/api/auth/me')).status, 401);
    const login = await server.request('/api/auth/login', json({ email: 'legacy@example.invalid', password: 'fixture-password-only' }));
    assert.equal(login.status, 200);
    assert.match(login.headers.get('set-cookie'), /HttpOnly/);
    const account = await login.json();
    assert.equal(account.progress.xp, 321);
    assert.equal(account.account.playerId, 'fixture-legacy');
    assert.equal((await server.request('/api/admin/studio', auth(account.token))).status, 403);
    const adminLogin=await server.request('/api/auth/login',json({email:'owner@example.invalid',password:'fixture-admin-password-only'}));
    assert.equal(adminLogin.status,200);const admin=await adminLogin.json();
    const visit=await server.request('/api/analytics/event',json({name:'visit_started',meta:{email:'never-record@example.invalid'}}));
    assert.equal((await visit.json()).accepted,true);
    const ownerStudio=await server.request('/api/admin/studio?days=7',auth(admin.token));assert.equal(ownerStudio.status,200);
    const metrics=await ownerStudio.json();assert.equal(metrics.authorized,true);assert.equal(metrics.business.authorized,true);
    assert.equal(metrics.business.confirmedGrossRub,0);assert.equal(metrics.business.confirmedPayments,0);
    assert.ok(metrics.business.visitCoverageSince);assert.equal(metrics.daily.at(-1).eventCounts.visit_started,1);
    assert.ok(!JSON.stringify(metrics).includes('never-record@example.invalid'));
    assert.equal((await server.request('/api/auth/logout',json({},admin.token))).status,200);
    assert.equal((await server.request('/api/admin/studio',auth(admin.token))).status,403);
    const wrongScope = await server.request('/api/auth/sync', json({ progress: account.progress, expectedAccount: { email: 'other@example.invalid', playerId: 'other' } }, account.token));
    assert.equal(wrongScope.status, 403);
    const synced = await server.request('/api/auth/sync', json({ progress: { ...account.progress, xp: 337 }, expectedAccount: { email: account.account.email, playerId: account.account.playerId } }, account.token));
    assert.equal(synced.status, 200);
    const reloaded = await server.request('/api/auth/me', auth(account.token));
    assert.equal((await reloaded.json()).progress.xp, 337);
    assert.equal((await server.request('/api/auth/logout', json({}, account.token))).status, 200);
    assert.equal((await server.request('/api/auth/me', auth(account.token))).status, 401);
  } finally { await server.close(); }
});

// An explicitly selected dedicated project may be empty; this is not an account reset.
test('production entry accepts a deliberately selected fresh empty database without granting admin', {timeout:25000}, async()=>{
  const server=await launch(true);
  try {
    const health=await server.ready();
    assert.equal(health.status,200);
    assert.equal((await health.json()).authStorage,'supabase');
    assert.equal((await server.request('/api/auth/me')).status,401);
    assert.equal((await server.request('/api/admin/studio')).status,401);
    const status=await server.request('/api/platega/status');
    assert.equal((await status.json()).livePaymentsAvailable,false);
  } finally {await server.close();}
});

test('owner fitting HTTP entry persists separately across sessions; denies guests and normal users', {timeout:55000}, async()=>{
  const server=await launch(false);
  const login=(email,password)=>server.request('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  const get=token=>server.request('/api/admin/owner-fitting',{headers:{Authorization:`Bearer ${token}`}});
  const put=(token,body)=>server.request('/api/admin/owner-fitting',{method:'PUT',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
  try{
    await server.ready();
    assert.equal((await server.request('/api/admin/owner-fitting')).status,401);
    const ordinary=await (await login('legacy@example.invalid','fixture-password-only')).json();
    const owner=await (await login('owner@example.invalid','fixture-admin-password-only')).json();
    assert.equal((await get(ordinary.token)).status,403);
    assert.equal((await put(ordinary.token,{descriptor:{kind:'outfit',id:'professor-set'}})).status,403);
    assert.equal((await put(ordinary.token,{descriptor:{kind:'outfit',id:'owner-architect'}})).status,403);
    assert.deepEqual(await (await get(owner.token)).json(),{authorized:true,descriptor:null});
    assert.equal((await put(owner.token,{descriptor:{kind:'crypto',id:'fake',paid:true}})).status,400);
    assert.equal((await put(owner.token,{descriptor:{kind:'outfit',id:'professor-set'},accountId:'other'})).status,400);
    const fitted=await put(owner.token,{descriptor:{kind:'outfit',id:'professor-set'}});
    assert.equal(fitted.status,200);assert.match(fitted.headers.get('cache-control'),/no-store/);
    assert.deepEqual(await fitted.json(),{authorized:true,descriptor:{kind:'outfit',id:'professor-set'}});
    const nextSession=await (await login('owner@example.invalid','fixture-admin-password-only')).json();
    assert.deepEqual(await (await get(nextSession.token)).json(),{authorized:true,descriptor:{kind:'outfit',id:'professor-set'}});
    assert.equal(nextSession.progress.coins,owner.progress.coins);
    assert.deepEqual(nextSession.progress.ownedOutfitIds,owner.progress.ownedOutfitIds);
    assert.deepEqual(nextSession.progress.ownedCryptoItemIds,owner.progress.ownedCryptoItemIds);
    const cookie=await login('owner@example.invalid','fixture-admin-password-only');
    const cookieHeader=cookie.headers.get('set-cookie').split(';')[0];
    const cross=await server.request('/api/admin/owner-fitting',{method:'PUT',headers:{Cookie:cookieHeader,Origin:'https://evil.example.invalid','Content-Type':'application/json'},body:JSON.stringify({descriptor:null})});
    assert.equal(cross.status,403);
    const architect={kind:'outfit',id:'owner-architect'};
    assert.deepEqual(await (await put(nextSession.token,{descriptor:architect})).json(),{authorized:true,descriptor:architect});
    assert.deepEqual(await (await get(nextSession.token)).json(),{authorized:true,descriptor:architect});
    assert.deepEqual(await (await put(nextSession.token,{descriptor:null})).json(),{authorized:true,descriptor:null});
    await server.request('/api/auth/logout',{method:'POST',headers:{Authorization:`Bearer ${nextSession.token}`,'Content-Type':'application/json'},body:'{}'});
    assert.equal((await get(nextSession.token)).status,403);
  }finally{await server.close();}
});
