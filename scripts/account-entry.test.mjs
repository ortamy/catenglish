import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { WebSocket } from 'ws';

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
  return { base, request, ready, exit, close, diagnostic: () => diagnostic };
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

test('real multiplayer websocket uses server identities and DB roles; forged claims, guest access and session replacement fail closed', {timeout: 60000}, async () => {
  const server = await launch(false);
  const peers = [];
  const json=(body,headers={})=>({method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  const join = {type:'room:join',roomId:'auth-fixture',playerId:'caller-chosen-admin-id',nickname:'FixtureCat',catPersona:'classic',equippedOutfits:['owner-architect'],professorAccessories:false,isVerifiedAdmin:true,isAccountLinked:true};
  async function connect(token, origin=server.base) {
    const ws = new WebSocket(server.base.replace('http:', 'ws:')+'/ws/multiplayer',{headers:{Origin:origin,...(token?{Cookie:'catenglish_session='+encodeURIComponent(token)}:{})}});
    peers.push(ws);
    const queue=[];
    ws.on('message', data => queue.push(JSON.parse(String(data))));
    await once(ws,'open');
    const send = value => ws.send(JSON.stringify(value));
    const take = async (predicate) => {
      const until = Date.now()+5000;
      while(Date.now()<until) {
        const i = queue.findIndex(predicate);
        if(i>=0) return queue.splice(i,1)[0];
        await delay(15);
      }
      throw Error('Expected multiplayer event not received');
    };
    send(join);
    const welcome = await take(x=>x.type==='room:welcome');
    return {ws,send,take,welcome,id:welcome.selfPlayerId,self:welcome.players.find(p=>p.playerId===welcome.selfPlayerId)};
  }
  try {
    assert.equal((await server.ready()).status,200);
    const login = await server.request('/api/auth/login',json({email:'owner@example.invalid',password:'fixture-admin-password-only'}));
    assert.equal(login.status,200); const admin=(await login.json()).token;
    const otherLogin = await server.request('/api/auth/login',json({email:'legacy@example.invalid',password:'fixture-password-only'}));
    assert.equal(otherLogin.status,200); const other=(await otherLogin.json()).token;
    const unsaved=await connect(admin);
    assert.equal(unsaved.self.isVerifiedAdmin,true);assert.ok(!unsaved.self.equippedOutfits.includes('owner-architect'));
    unsaved.ws.terminate();
    const saved=await server.request('/api/admin/owner-fitting',{method:'PUT',headers:{Authorization:'Bearer '+admin,'Content-Type':'application/json'},body:JSON.stringify({descriptor:{kind:'outfit',id:'owner-architect'}})});
    assert.equal(saved.status,200);
    const owner = await connect(admin);
    const guest = await connect();
    const ordinary = await connect(other);
    const cross = await connect(admin,'http://unrelated.invalid');
    assert.equal(owner.self.isVerifiedAdmin,true);
    assert.deepEqual(owner.self.equippedOutfits,['owner-architect']);
    for(const p of [guest,ordinary,cross]) {
      assert.equal(p.self.isVerifiedAdmin,false);
      assert.ok(!p.self.equippedOutfits.includes('owner-architect'));
      assert.notEqual(p.id,owner.id);
      assert.notEqual(p.id,join.playerId);
      assert.ok(!JSON.stringify(p.welcome).includes(admin));
    }
    assert.equal(new Set([owner.id,guest.id,ordinary.id,cross.id]).size,4);
    guest.send({type:'player:appearance',nickname:'FakeAdmin',catPersona:'classic',equippedOutfits:['owner-architect'],professorAccessories:false,isVerifiedAdmin:true});
    const fake=(await guest.take(e=>e.type==='player:updated'&&e.player.playerId===guest.id)).player;assert.equal(fake.isVerifiedAdmin,false);assert.ok(!fake.equippedOutfits.includes('owner-architect'));
    const command = {type:'moderation:apply',action:'jail',targetPlayerId:guest.id,reason:'Fixture moderation',durationSeconds:5};
    guest.send({...command,targetPlayerId:ordinary.id});
    assert.equal((await guest.take(e=>e.type==='moderation:error')).code,'FORBIDDEN');
    owner.send(command);
    const effect=await guest.take(e=>e.type==='moderation:state'&&e.playerId===guest.id&&e.effect==='jail');
    assert.ok(effect.untilMs > Date.now());
    assert.deepEqual(effect.anchor,guest.self.pos);
    assert.equal((await owner.take(e=>e.type==='moderation:applied')).targetPlayerId,guest.id);
    assert.equal((await guest.take(e=>e.type==='moderation:notice')).action,'jail');
    guest.send({type:'player:move',pos:{x:999,y:999,z:999},yaw:0,action:'walk'});
    await delay(100);
    const anchored=await owner.take(e=>e.type==='player:moved'&&e.playerId===guest.id);
    assert.deepEqual(anchored.pos,guest.self.pos);
    await delay(1050);
    owner.send({...command,action:'unjail',durationSeconds:undefined});
    assert.equal((await guest.take(e=>e.type==='moderation:state'&&e.effect==='jail'&&e.untilMs===null)).untilMs,null);
    await delay(1050);
    owner.send({...command,action:'mute'});
    await guest.take(e=>e.type==='moderation:state'&&e.effect==='mute');
    guest.send({type:'chat:send',text:'muted fixture chat'});
    await delay(1050);
    owner.send({...command,action:'unmute',durationSeconds:undefined});
    await guest.take(e=>e.type==='moderation:state'&&e.effect==='mute'&&e.untilMs===null);
    guest.send({type:'chat:send',text:'unmuted fixture chat'});
    assert.equal((await owner.take(e=>e.type==='chat:message'&&e.message.text==='unmuted fixture chat')).message.playerId,guest.id);
    await delay(1100);
    const guestClosed=once(guest.ws,'close');
    owner.send({...command,action:'kick',durationSeconds:undefined});
    assert.equal((await guestClosed)[0],4003);
    const oldClosed = once(owner.ws,'close');
    // Successful account switching in this browser invalidates the active room socket.
    const switchAccount = await server.request('/api/auth/login',json({email:'legacy@example.invalid',password:'fixture-password-only'},{Cookie:'catenglish_session='+encodeURIComponent(admin)}));
    assert.equal(switchAccount.status,200);
    assert.equal((await oldClosed)[0],4001);
    const switched = await connect((await switchAccount.json()).token);
    assert.equal(switched.self.isVerifiedAdmin,false);
    const logout = await server.request('/api/auth/logout',json({}, {Authorization:'Bearer '+admin}));
    assert.equal(logout.status,200);
    const revoked = await connect(admin);
    assert.equal(revoked.self.isVerifiedAdmin,false);
    assert.ok(!revoked.self.equippedOutfits.includes('owner-architect'));
  } finally { for(const socket of peers) socket.terminate(); await server.close(); }
});

test('owner loadout HTTP: real multi-slot persistence, legacy compatibility, role denial and no purchased ownership', {timeout:55000}, async()=>{
  const server=await launch(false);
  const login=(email,password)=>server.request('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  const auth=token=>({headers:{Authorization:`Bearer ${token}`}});
  const get=token=>server.request('/api/admin/owner-loadout',auth(token));
  const put=(token,loadout)=>server.request('/api/admin/owner-loadout',{method:'PUT',headers:{...auth(token).headers,'Content-Type':'application/json'},body:JSON.stringify({loadout})});
  try{
    await server.ready();
    assert.equal((await server.request('/api/admin/owner-loadout')).status,401);
    const ordinary=await(await login('legacy@example.invalid','fixture-password-only')).json();
    const owner=await(await login('owner@example.invalid','fixture-admin-password-only')).json();
    const arch={kind:'outfit',id:'owner-architect'},aura={kind:'crypto',id:'aurora-halo-ring'};
    const loadout=[arch,aura,{kind:'crypto',id:'starlight-pawprints'}];
    assert.equal((await get(ordinary.token)).status,403);
    assert.equal((await put(ordinary.token,loadout)).status,403);
    const legacy=await server.request('/api/admin/owner-fitting',{method:'PUT',headers:{...auth(owner.token).headers,'Content-Type':'application/json'},body:JSON.stringify({descriptor:arch})});
    assert.equal(legacy.status,200);
    assert.deepEqual(await(await get(owner.token)).json(),{authorized:true,loadout:[arch]});
    assert.equal((await put(owner.token,[{kind:'crypto',id:'made-up'}])).status,400);
    assert.equal((await put(owner.token,[aura,aura])).status,400);
    assert.deepEqual(await(await put(owner.token,loadout)).json(),{authorized:true,loadout});
    assert.equal((await server.request('/api/admin/owner-fitting',{method:'PUT',headers:{...auth(owner.token).headers,'Content-Type':'application/json'},body:JSON.stringify({descriptor:null})})).status,400);
    const next=await(await login('owner@example.invalid','fixture-admin-password-only')).json();
    assert.deepEqual(await(await get(next.token)).json(),{authorized:true,loadout});
    assert.deepEqual(await(await server.request('/api/admin/owner-fitting',auth(next.token))).json(),{authorized:true,descriptor:arch});
    assert.equal(next.progress.coins,owner.progress.coins);
    assert.deepEqual(next.progress.ownedOutfitIds,owner.progress.ownedOutfitIds);
    assert.deepEqual(next.progress.ownedCryptoItemIds,owner.progress.ownedCryptoItemIds);
    const cookie=await login('owner@example.invalid','fixture-admin-password-only');
    const cross=await server.request('/api/admin/owner-loadout',{method:'PUT',headers:{Cookie:cookie.headers.get('set-cookie').split(';')[0],Origin:'https://evil.example.invalid','Content-Type':'application/json'},body:JSON.stringify({loadout:[]})});
    assert.equal(cross.status,403);
    assert.deepEqual(await(await put(next.token,[aura])).json(),{authorized:true,loadout:[aura]});
    assert.deepEqual(await(await server.request('/api/admin/owner-fitting',auth(next.token))).json(),{authorized:true,descriptor:null});
    await server.request('/api/auth/logout',{method:'POST',headers:{...auth(next.token).headers,'Content-Type':'application/json'},body:'{}'});
    assert.equal((await get(next.token)).status,403);
  }finally{await server.close();}
});

test('signed-in multiplayer account ban persists through fresh login; private revocation restores rooms without changing learning or guests', {timeout:65000}, async()=>{
 const server=await launch(false),peers=[];
 const login=async(owner=false)=>{const r=await server.request('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(owner?{email:'owner@example.invalid',password:'fixture-admin-password-only'}:{email:'legacy@example.invalid',password:'fixture-password-only'})});assert.equal(r.status,200);return r.json();};
 async function connect(token,roomId='ban-fixture',expectBan=false){
  const ws=new WebSocket(server.base.replace('http:','ws:')+'/ws/multiplayer',{headers:{Origin:server.base,...(token?{Cookie:'catenglish_session='+encodeURIComponent(token)}:{})}});
  const events=[];peers.push(ws);const closed=once(ws,'close');ws.on('message',e=>events.push(JSON.parse(String(e))));
  await once(ws,'open');const send=m=>ws.send(JSON.stringify(m));
  const take=async predicate=>{const until=Date.now()+8000;while(Date.now()<until){const i=events.findIndex(predicate);if(i>=0)return events.splice(i,1)[0];await delay(15);}throw Error('Missing event: '+events.map(e=>e.type));};
  send({type:'room:join',roomId,playerId:'caller-forged',nickname:'FixtureCat',catPersona:'classic',equippedOutfits:[],professorAccessories:false,isAccountLinked:true});
  if(expectBan){const notice=await take(e=>e.type==='ban:notice');assert.equal((await closed)[0],4004);assert.ok(!events.some(e=>e.type==='room:welcome'));return {notice};}
  const welcome=await take(e=>e.type==='room:welcome');
  return {ws,send,take,closed,id:welcome.selfPlayerId,self:welcome.players.find(p=>p.playerId===welcome.selfPlayerId),events};
 }
 try{
  await server.ready();
  const admin=await login(true),ordinary=await login(),fresh=await login();
  const owner=await connect(admin.token),target=await connect(ordinary.token),second=await connect(fresh.token,'ban-other-room'),guest=await connect();
  assert.equal(target.self.isAccountLinked,true);assert.equal(guest.self.isAccountLinked,false);
  const ban={type:'ban:apply',targetPlayerId:target.id,reason:'Synthetic moderation test',permanent:true};
  guest.send(ban);assert.equal((await guest.take(e=>e.type==='ban:error')).code,'FORBIDDEN');
  target.send(ban);assert.equal((await target.take(e=>e.type==='ban:error')).code,'FORBIDDEN');
  owner.send({...ban,targetPlayerId:guest.id});assert.equal((await owner.take(e=>e.type==='ban:error')).code,'TARGET_UNAVAILABLE');
  await delay(1050);
  owner.send({...ban,targetPlayerId:owner.id});assert.equal((await owner.take(e=>e.type==='ban:error')).code,'TARGET_UNAVAILABLE');
  await delay(1050);
  owner.send(ban);const receipt=await owner.take(e=>e.type==='ban:applied');assert.equal(receipt.action,'ban');
  const listed=await owner.take(e=>e.type==='ban:list');assert.equal(listed.items.length,1);assert.equal(listed.items[0].banId,receipt.banId);assert.equal(listed.items[0].untilMs,null);
  for(const p of [target,second]){assert.equal((await p.take(e=>e.type==='ban:notice')).reason,ban.reason);assert.equal((await p.closed)[0],4004);}
  assert.ok(!guest.events.some(e=>e.type.startsWith('ban:')));
  const loggedAgain=await login();
  const blocked=await connect(loggedAgain.token,'another-room',true);assert.deepEqual(blocked.notice,{type:'ban:notice',reason:ban.reason,untilMs:null});
  const me=await server.request('/api/auth/me',{headers:{Authorization:'Bearer '+loggedAgain.token}});assert.equal(me.status,200);assert.equal((await me.json()).progress.xp,321);
  await delay(1050);
  guest.send({type:'ban:revoke',banId:receipt.banId,reason:'Unauthorized'});assert.equal((await guest.take(e=>e.type==='ban:error')).code,'FORBIDDEN');
  owner.send({type:'ban:revoke',banId:receipt.banId,reason:'Fixture release'});
  assert.equal((await owner.take(e=>e.type==='ban:applied')).action,'unban');
  assert.deepEqual((await owner.take(e=>e.type==='ban:list')).items,[]);
  const restored=await connect(loggedAgain.token,'another-room');assert.equal(restored.self.isAccountLinked,true);
  // No account details, email, or private reasons appear in ordinary players.
  assert.ok(!JSON.stringify(restored.self).includes('legacy@example.invalid'));
  assert.equal((await server.request('/api/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+admin.token,'Content-Type':'application/json'},body:'{}'})).status,200);
  assert.equal((await owner.closed)[0],4001);
 }finally{for(const p of peers)p.terminate();await server.close();}
});
