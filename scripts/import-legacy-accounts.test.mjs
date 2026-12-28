import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect,transfer,makeRpc,TARGET} from './import-legacy-accounts.mjs';
const empty=()=>({version:3,accounts:{},sessions:{},referralCodes:{},claimedSocialPosts:{},socialCooldownByActor:{},claimedCryptoPayments:{}});
function fixture(){
 const p=empty(), e='fixture@example.invalid', h='a'.repeat(64);
 p.accounts[e]={emailNormalized:e,playerId:'fixture',saltHex:'b'.repeat(32),passcodeHashHex:'c'.repeat(128),progress:{completed:['lesson-1'],xp:12,custom:null}};
 p.sessions[h]={tokenHashHex:h,emailNormalized:e,playerId:'fixture',expiresAt:Date.now()+60000};
 p.referralCodes.CODE=e; p.claimedSocialPosts.url={emailNormalized:e}; p.socialCooldownByActor.fixture={claimCount:1}; p.claimedCryptoPayments['d'.repeat(64)]={emailNormalized:e,itemId:'test'};
 return inspect(Buffer.from(JSON.stringify(p)));
}
function db(initial=empty(),rev=0,unknown=false){
 let state=initial,revision=rev,writes=0;
 return {writes:()=>writes,rpc:async(n,b)=>{
  if(n.endsWith('_read'))return {revision,payload:structuredClone(state)};
  writes++; if(b.p_expected_revision!==revision)return false;
  state=structuredClone(b.p_payload);revision++;
  if(unknown)throw Error('simulated timeout');return true;
 }};
}
test('validated source retains every collection, password hash and session',()=>{const f=fixture();assert.equal(f.counts.accounts,1);assert.equal(f.counts.sessions,1);assert.equal(Object.values(f.counts).reduce((a,b)=>a+b),6);assert.equal(f.payload.accounts['fixture@example.invalid'].progress.xp,12)});
test('dry run does not write and apply requires exact operator confirmation',async()=>{let f=fixture(),d=db();assert.equal((await transfer(f,d.rpc)).status,'dry-run-only');await assert.rejects(transfer(f,d.rpc,{apply:true,expectedHash:'bad',expectedAccounts:1}));assert.equal(d.writes(),0)});
test('exact import and replay no-op',async()=>{let f=fixture(),d=db();assert.equal((await transfer(f,d.rpc,{apply:true,expectedHash:f.sha256,expectedAccounts:1})).status,'verified-import');assert.equal((await transfer(f,d.rpc,{apply:true})).status,'already-exact');assert.equal(d.writes(),1)});
test('nonempty destination, zero source, malformed input and wrong project rejected',async()=>{let f=fixture();await assert.rejects(transfer(f,db(empty(),1).rpc));await assert.rejects(transfer(inspect(Buffer.from(JSON.stringify(empty()))),db().rpc));assert.throws(()=>inspect(Buffer.from('{}')));assert.throws(()=>makeRpc({url:'https://wrong.supabase.co',key:'sb_secret_mock'}));assert.throws(()=>makeRpc({url:TARGET,key:'sb_publishable_mock'}))});
test('lost response verified once and not replayed',async()=>{let f=fixture(),d=db(empty(),0,true);assert.equal((await transfer(f,d.rpc,{apply:true,expectedHash:f.sha256,expectedAccounts:1})).status,'verified-after-uncertain-write');assert.equal(d.writes(),1)});
test('integration: actual 001+002 PostgreSQL fixture imports exact snapshot and ordinary roles cannot read it', async()=>{
 const {PGlite}=await import('@electric-sql/pglite');
 const {readFileSync}=await import('node:fs');
 const pg=new PGlite();
 try{
  await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for(const file of ['001_catenglish_account_store.sql','002_catenglish_relational_studio.sql']) await pg.exec(readFileSync(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
  await pg.exec('set role service_role');
  const rpc=async(name,body={})=> name.endsWith('_read')
   ? (await pg.query('select public.catenglish_account_store_read() as r')).rows[0].r
   : (await pg.query('select public.catenglish_account_store_write($1,$2::jsonb) as r',[body.p_expected_revision,JSON.stringify(body.p_payload)])).rows[0].r;
  const source=fixture();
  assert.equal((await transfer(source,rpc,{apply:true,expectedHash:source.sha256,expectedAccounts:1})).status,'verified-import');
  await pg.exec('reset role; set role anon');
  await assert.rejects(pg.query('select public.catenglish_account_store_read()'));
 }finally{await pg.close()}
});
