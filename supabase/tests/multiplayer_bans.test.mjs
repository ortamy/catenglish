import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const sql=name=>readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8');
test('multiplayer-only durable ban, session/role/target enforcement and revocation in real SQL',async()=>{
 const db=new PGlite(),hash=n=>n.repeat(64);
 const f=async(q,p=[])=>(await db.query(q,p)).rows[0].v;
 const role=async(r)=>{await db.exec('reset role');if(r)await db.exec('set role '+r);};
 const status=h=>f('select public.catenglish_multiplayer_status($1) v',[h]);
 const list=h=>f('select public.catenglish_multiplayer_bans_list($1) v',[h]);
 const write=(h,t,id,reason='Fixture only',duration=null,permanent=true,unban=false)=>f('select public.catenglish_multiplayer_ban_write($1,$2,$3,$4,$5,$6,$7) v',[h,t,id,reason,duration,permanent,unban]);
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
  for(const n of ['001_catenglish_account_store.sql','002_catenglish_relational_studio.sql','008_catenglish_owner_fitting.sql','009_catenglish_owner_loadout.sql','010_catenglish_multiplayer_bans.sql'])await db.exec(sql(n));
  const account=async(n,admin)=>{
   const email=n+'@example.invalid',playerId='player-'+n;
   const id=await f('insert into catenglish_private.accounts(account_key,profile) values($1,$2::jsonb) returning id v',[email,JSON.stringify({emailNormalized:email,playerId,nickname:n})]);
   if(admin)await db.query("insert into catenglish_private.user_roles(account_id,role) values($1,'admin')",[id]);
   return {email,playerId,id};
  };
  const owner=await account('owner',true),target=await account('target',false),otherAdmin=await account('otheradmin',true);
  const session=async(h,a,expiry=Date.now()+3600000,playerId=a.playerId)=>db.query('insert into catenglish_private.sessions(token_hash,payload) values($1,$2::jsonb)',[h,JSON.stringify({tokenHashHex:h,playerId,emailNormalized:a.email,expiresAt:expiry})]);
  await session(hash('a'),owner);await session(hash('b'),target);await session(hash('c'),target);await session(hash('d'),otherAdmin);
  await session(hash('e'),owner,Date.now()-5000);await session(hash('f'),target,Date.now()+5000,'forged');
  await db.query('insert into catenglish_private.learning_progress(account_id,payload) values($1,$2::jsonb)',[target.id,JSON.stringify({coins:210,xp:321})]);
  for(const r of ['anon','authenticated','service_role']){
   await role(r);
   await assert.rejects(db.query('select * from catenglish_private.multiplayer_bans'));
   await assert.rejects(db.query('select * from catenglish_private.multiplayer_ban_audit'));
   if(r!=='service_role'){await assert.rejects(status(hash('a')));await assert.rejects(list(hash('a')));await assert.rejects(write(hash('a'),hash('b'),null));}
  }
  await role('service_role');
  const ownerLoadout=[{kind:'outfit',id:'owner-architect'},{kind:'crypto',id:'aurora-halo-ring'}];
  assert.deepEqual(await f('select public.catenglish_owner_loadout_write($1,$2::jsonb) v',[hash('a'),JSON.stringify(ownerLoadout)]),{authorized:true,loadout:ownerLoadout});
  assert.deepEqual(await status(hash('f')),{accountId:null,admin:false,ban:null});
  for(const h of [hash('b'),hash('e'),hash('f'),'invalid']){
   assert.deepEqual(await list(h),{authorized:false});assert.deepEqual(await write(h,hash('b'),null),{authorized:false});
  }
  for(const h of [hash('a'),hash('d'),hash('f'),null])assert.deepEqual(await write(hash('a'),h,null),{authorized:true,ok:false});
  assert.equal((await write(hash('a'),hash('b'),null,'ok',null,true)).ok,false);
  assert.equal((await write(hash('a'),hash('b'),null,'Fixture only',5,false)).ok,false);
  assert.equal((await write(hash('a'),hash('b'),null,'Fixture only',60,true)).ok,false);
  const banned=await write(hash('a'),hash('b'),null);
  assert.equal(banned.ok,true);assert.equal(banned.accountId,target.id);assert.equal(banned.untilMs,null);
  assert.deepEqual((await status(hash('c'))).ban,{reason:'Fixture only',untilMs:null});
  assert.deepEqual(await write(hash('a'),hash('c'),null),{authorized:true,ok:false});
  const items=(await list(hash('a'))).items;
  assert.equal(items.length,1);assert.equal(items[0].banId,banned.banId);assert.equal(items[0].nickname,'target');assert.ok(!JSON.stringify(items).includes(target.id));assert.ok(!JSON.stringify(items).includes(target.email));
  assert.deepEqual(await write(hash('b'),null,banned.banId,'Revoke fixture',null,false,true),{authorized:false});
  assert.equal((await write(hash('a'),null,banned.banId,'Revoke fixture',null,false,true)).ok,true);
  assert.equal((await status(hash('c'))).ban,null);
  assert.deepEqual(await f('select public.catenglish_owner_loadout_read($1) v',[hash('a')]),{authorized:true,loadout:ownerLoadout,legacy:null});
  assert.deepEqual(await f('select public.catenglish_owner_fitting_read($1) v',[hash('a')]),{authorized:true,descriptor:ownerLoadout[0]});
  const finite=await write(hash('a'),hash('b'),null,'Finite only',60,false);
  assert.ok(finite.untilMs>Date.now());assert.equal((await status(hash('b'))).ban.reason,'Finite only');
  await role(null);
  await db.query('update catenglish_private.multiplayer_bans set expires_at=now()-interval \'1 second\' where account_id=$1',[target.id]);
  assert.deepEqual(await f('select payload v from catenglish_private.learning_progress where account_id=$1',[target.id]),{coins:210,xp:321});
  assert.equal(await f('select count(*)::int v from catenglish_private.account_ledger'),0);
  assert.equal(await f('select count(*)::int v from catenglish_private.multiplayer_ban_audit'),3);
  await role('service_role');assert.equal((await status(hash('b'))).ban,null);assert.deepEqual((await list(hash('a'))).items,[]);
  const next=await write(hash('a'),hash('b'),null);assert.equal(next.ok,true);assert.notEqual(next.banId,banned.banId);
  await role(null);await db.query("insert into catenglish_private.user_roles(account_id,role) values($1,'admin')",[target.id]);
  await role('service_role');assert.equal((await status(hash('b'))).ban,null);assert.equal((await status(hash('b'))).admin,true);
  await role(null);await db.query('delete from catenglish_private.user_roles where account_id=$1',[owner.id]);
  await role('service_role');assert.deepEqual(await write(hash('a'),null,next.banId,'Revoke fixture',null,false,true),{authorized:false});
  assert.deepEqual(await f('select public.catenglish_owner_loadout_read($1) v',[hash('a')]),{authorized:false});
  await role(null);assert.equal(await f('select count(*)::int v from catenglish_private.owner_loadout_preferences where account_id=$1',[owner.id]),0);
 }finally{await db.close();}
});
