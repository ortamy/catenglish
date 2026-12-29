import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const sql=name=>readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8');

test('real PostgreSQL: role-bound multi-slot loadout persists, isolated and cascades on revocation',async()=>{
  const db=new PGlite();
  const field=async(q,p=[]) => (await db.query(q,p)).rows[0].v;
  const read=hash=>field('select public.catenglish_owner_loadout_read($1) v',[hash]);
  const legacyWrite=(hash,kind,id)=>field('select public.catenglish_owner_fitting_write($1,$2,$3) v',[hash,kind,id]);
  const write=(hash,loadout)=>field('select public.catenglish_owner_loadout_write($1,$2::jsonb) v',[hash,JSON.stringify(loadout)]);
  const setRole=async(role)=>{await db.exec('reset role');if(role)await db.exec('set role '+role);};
  const hash1='a'.repeat(64),hash2='b'.repeat(64),hash3='c'.repeat(64),expired='d'.repeat(64),forged='e'.repeat(64);
  const keyA='qa@example.invalid',keyB='other@example.invalid';
  try{
    await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
    await db.exec(sql('001_catenglish_account_store.sql'));
    await db.exec(sql('002_catenglish_relational_studio.sql'));
    await db.exec(sql('008_catenglish_owner_fitting.sql'));
    await db.exec(sql('009_catenglish_owner_loadout.sql'));
    const profile=(email,playerId)=>({emailNormalized:email,playerId,linkedAt:new Date().toISOString()});
    const a=await field('insert into catenglish_private.accounts(account_key,profile) values($1,$2::jsonb) returning id v',[keyA,JSON.stringify(profile(keyA,'player-a'))]);
    const b=await field('insert into catenglish_private.accounts(account_key,profile) values($1,$2::jsonb) returning id v',[keyB,JSON.stringify(profile(keyB,'player-b'))]);
    await db.query("insert into catenglish_private.user_roles(account_id,role) values($1,'admin'),($2,'admin')",[a,b]);
    const session=async(hash,email,playerId,expiresAt=Date.now()+3600000)=>db.query('insert into catenglish_private.sessions(token_hash,payload) values($1,$2::jsonb)',[hash,JSON.stringify({tokenHashHex:hash,emailNormalized:email,playerId,expiresAt})]);
    await session(hash1,keyA,'player-a');await session(hash2,keyA,'player-a');await session(hash3,keyB,'player-b');
    await session(expired,keyA,'player-a',Date.now()-3600000);await session(forged,keyA,'player-b');
    await db.query('insert into catenglish_private.learning_progress(account_id,payload) values($1,$2::jsonb)',[a,JSON.stringify({coins:210,ownedOutfitIds:[],ownedCryptoItemIds:[]})]);

    // Actual PostgreSQL installed definitions must take an exclusive lock on the same
    // administrator role row before checking/inserting either preference path.
    for(const signature of ['public.catenglish_owner_loadout_write(text,jsonb)','public.catenglish_owner_fitting_write(text,text,text)']){
      const def=await field('select pg_get_functiondef($1::regprocedure) v',[signature]);
      assert.match(def,/from catenglish_private\.user_roles where account_id=owner_id and role='admin' for update;/i);
      assert.ok(def.indexOf('for update;')<def.indexOf('catenglish_private.owner_loadout_preferences'));
    }
    const arch={kind:'outfit',id:'owner-architect'}, aura={kind:'crypto',id:'aurora-halo-ring'};
    const loadout=[arch,aura];
    for(const role of ['anon','authenticated','service_role']){
      await setRole(role);
      await assert.rejects(db.query('select * from catenglish_private.owner_loadout_preferences'));
      await assert.rejects(db.query('delete from catenglish_private.owner_loadout_preferences'));
      if(role!=='service_role'){await assert.rejects(read(hash1));await assert.rejects(write(hash1,loadout));await assert.rejects(legacyWrite(hash1,'outfit','owner-architect'));}
    }
    await setRole('service_role');
    assert.deepEqual(await read(hash1),{authorized:true,loadout:null,legacy:null});
    assert.deepEqual(await legacyWrite(hash1,'outfit','owner-architect'),{authorized:true,descriptor:arch});
    assert.deepEqual(await write(hash1,loadout),{authorized:true,loadout});
    assert.deepEqual(await legacyWrite(hash2,null,null),{authorized:true,invalid:true});
    assert.deepEqual(await field('select public.catenglish_owner_fitting_read($1) v',[hash2]),{authorized:true,descriptor:arch});
    assert.deepEqual(await read(hash2),{authorized:true,loadout,legacy:null});
    assert.deepEqual(await read(hash3),{authorized:true,loadout:null,legacy:null});
    for(const bad of [expired,forged,'unknown',null]){assert.deepEqual(await read(bad),{authorized:false});assert.deepEqual(await write(bad,loadout),{authorized:false});}
    assert.deepEqual(await write(hash1,[{kind:'other',id:'fake'}]),{authorized:true,invalid:true});
    await setRole(null);
    assert.deepEqual(await field('select payload v from catenglish_private.learning_progress where account_id=$1',[a]),{coins:210,ownedOutfitIds:[],ownedCryptoItemIds:[]});
    assert.equal(await field('select count(*)::int v from catenglish_private.account_ledger'),0);
    await db.query('delete from catenglish_private.user_roles where account_id=$1',[a]);
    assert.equal(await field('select count(*)::int v from catenglish_private.owner_loadout_preferences where account_id=$1',[a]),0);
    assert.equal(await field('select count(*)::int v from catenglish_private.owner_fitting_preferences where account_id=$1',[a]),0);
    await setRole('service_role');assert.deepEqual(await read(hash1),{authorized:false});
  }finally{await db.close();}
});
