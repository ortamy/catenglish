import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';
const migration=n=>readFileSync(new URL('../migrations/'+n,import.meta.url),'utf8');
const hash='a'.repeat(64),other='b'.repeat(64),txid='c'.repeat(64),network='tron-mainnet',contract='41a614f803b6fd780986a42c78ec9c7f77e6ded13c',recipient='41'+'d'.repeat(40),recipient2='41'+'e'.repeat(40);
const req='11111111-1111-4111-8111-111111111111',req2='22222222-2222-4222-8222-222222222222';
test('candidate durability: service-only account-bound invoice, unique recipient/txid, atomic cosmetic entitlement, stale CAS and idempotency',async()=>{
 const db=new PGlite(),v=async(q,p=[]) => (await db.query(q,p)).rows[0].v;
 const read=()=>v('select public.catenglish_account_store_read() v');
 const write=(r,p)=>v('select public.catenglish_account_store_write($1,$2::jsonb) v',[r,JSON.stringify(p)]);
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
  await db.exec(migration('001_catenglish_account_store.sql'));
  const p=(await read()).payload,now=new Date().toISOString(), one='a@example.invalid',two='b@example.invalid';
  const user=(email,playerId)=>({emailNormalized:email,emailDisplay:email,playerId,nickname:'Fixture',linkedAt:now,lastSyncedAt:now,
    verifiedCryptoItemIds:[],progress:{coins:60,xp:0,ownedCryptoItemIds:[]}});
  p.accounts[one]=user(one,'one');p.accounts[two]=user(two,'two');
  p.sessions[hash]={emailNormalized:one,playerId:'one',tokenHashHex:hash,expiresAt:Date.now()+3600000};
  p.sessions[other]={emailNormalized:two,playerId:'two',tokenHashHex:other,expiresAt:Date.now()+3600000};
  p.claimedCryptoPayments['F'.repeat(64)]={emailNormalized:one,itemId:'glitch-ripple',redeemedAt:now};
  assert.equal(await write(0,p),true);
  for(const name of ['002_catenglish_relational_studio.sql','003_catenglish_platega.sql','004_catenglish_audience_counts.sql',
    '005_catenglish_studio_business.sql','006_catenglish_visit_learning_counts.sql','007_catenglish_practice_counts.sql',
    '008_catenglish_owner_fitting.sql','009_catenglish_owner_loadout.sql'])
    await db.exec(migration(name));
  // The parallel moderation PR may not yet be in this draft's base; test it whenever present.
  if(existsSync(new URL('../migrations/010_catenglish_multiplayer_bans.sql',import.meta.url))) await db.exec(migration('010_catenglish_multiplayer_bans.sql'));
  await db.exec(migration('011_catenglish_crypto_invoice_candidate.sql'));
  // Frozen SQL quote cannot silently diverge from catalog prices.
  const catalogSource=readFileSync(new URL('../../src/engine/cryptoStoreEngine.ts',import.meta.url),'utf8');
  const catalogSection=catalogSource.split('export const CRYPTO_DROP_CATALOG:')[1].split('const VALID_CRYPTO_IDS')[0];
  const quotes=[...catalogSection.matchAll(/id: '([^']+)'[\s\S]*?priceUsdt: ([0-9.]+),/g)];
  assert.equal(quotes.length,10);
  for(const quote of quotes) assert.equal(String(await v('select catenglish_private.crypto_quote_units($1) v',[quote[1]])),String(Math.round(Number(quote[2])*1_000_000)));
  const start=(h,r,item='ember-step')=>v('select public.catenglish_crypto_start($1,$2,$3) v',[h,r,item]);
  const get=(h,id)=>v('select public.catenglish_crypto_read($1,$2) v',[h,id]);
  const bind=(h,id,invoice,address)=>v('select public.catenglish_crypto_bind($1,$2,$3,$4) v',[h,id,invoice,address]);
  const commit=(h,id,ms,{tx=txid,net=network,token=contract,to=recipient,amount=5000000,block=123}={})=>
    v('select public.catenglish_crypto_commit($1,$2,$3,$4,$5,$6,$7,$8,$9) v',[h,id,tx,net,token,to,amount,ms,block]);
  await db.exec('set role anon');await assert.rejects(start(hash,req));await assert.rejects(db.query('select * from catenglish_private.crypto_orders'));
  await db.exec('reset role;set role authenticated');await assert.rejects(start(hash,req));await db.exec('reset role;set role service_role');
  assert.deepEqual(await start('x',req),{authorized:false});
  let o=await start(hash,req); assert.equal(o.created,true);assert.equal(o.amountUnits,'5000000');assert.equal(o.state,'creating');assert.equal(o.recipientHex,null);
  assert.equal((await start(hash,req)).orderId,o.orderId);assert.equal((await start(hash,req2)).orderId,o.orderId);
  assert.equal((await start(hash,req,'glitch-ripple')).conflict,true);assert.deepEqual(await get(other,o.orderId),{authorized:false});
  assert.deepEqual(await bind(other,o.orderId,'fake',recipient),{authorized:false});
  o=await bind(hash,o.orderId,'invoice-1',recipient);assert.equal(o.state,'pending');assert.equal(o.recipientHex,recipient);
  assert.equal((await bind(hash,o.orderId,'invoice-1',recipient)).orderId,o.orderId);
  const otherOrder=await start(other,req);
  await assert.rejects(bind(other,otherOrder.orderId,'invoice-2',recipient));
  const o2=await bind(other,otherOrder.orderId,'invoice-2',recipient2);
  const before=await read();
  assert.deepEqual(await commit(other,o.orderId,o.createdAtMs),{authorized:false});
  for(const opts of [{net:'tron-testnet'},{token:'41'+'1'.repeat(40)},{to:recipient2},{amount:4999999},{amount:5000001},{tx:'f'.repeat(64)}]) {
    const result=await commit(hash,o.orderId,o.createdAtMs,opts);assert.equal(result.granted,false);
  }
  assert.equal((await commit(hash,o.orderId,o.createdAtMs-1)).granted,false); assert.deepEqual(await read(),before);
  const result=await commit(hash,o.orderId,o.createdAtMs);assert.equal(result.granted,true);assert.equal(result.alreadyGranted,false);
  const after=await read();assert.equal(after.revision,before.revision+1);
  assert.deepEqual(after.payload.accounts[one].verifiedCryptoItemIds,['ember-step']);
  assert.deepEqual(after.payload.accounts[one].progress.ownedCryptoItemIds,['ember-step']);
  assert.deepEqual(after.payload.accounts[two].verifiedCryptoItemIds,[]);assert.equal(after.payload.accounts[one].progress.coins,60);
  assert.equal(await write(before.revision,before.payload),false);
  assert.equal((await commit(hash,o.orderId,o.createdAtMs)).alreadyGranted,true);assert.deepEqual(await read(),after);
  assert.equal((await commit(other,o2.orderId,o2.createdAtMs,{to:recipient2})).granted,false);
  assert.equal((await commit(hash,o.orderId,o.createdAtMs,{tx:'1'.repeat(64)})).granted,false);
  assert.equal((await start(hash,req2)).alreadyOwned,true);
  await assert.rejects(db.query('select * from catenglish_private.crypto_orders'));
  await db.exec('reset role');
  assert.equal(await v("select count(*)::int v from catenglish_private.crypto_orders where granted_at is not null"),1);
  assert.deepEqual(await read(),after);
  await db.exec(migration('011_catenglish_crypto_invoice_candidate.sql'));assert.deepEqual(await read(),after);
  // Recreated account with the same email has a new internal UUID; must never own the old invoice.
  const deleted=structuredClone(after.payload);delete deleted.accounts[one];delete deleted.sessions[hash];
  assert.equal(await write(after.revision,deleted),true);
  const nowState=await read();nowState.payload.accounts[one]=user(one,'replacement');
  nowState.payload.sessions[hash]={emailNormalized:one,playerId:'replacement',tokenHashHex:hash,expiresAt:Date.now()+3600000};
  assert.equal(await write(nowState.revision,nowState.payload),true);
  assert.deepEqual(await get(hash,o.orderId),{authorized:false});
  assert.deepEqual((await read()).payload.accounts[one].progress.ownedCryptoItemIds,[]);
 }finally{await db.close();}
});
