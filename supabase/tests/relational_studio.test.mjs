import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const legacySql = readFileSync(new URL('../migrations/001_catenglish_account_store.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/002_catenglish_relational_studio.sql', import.meta.url), 'utf8');

const adminHash = 'a'.repeat(64), userHash = 'b'.repeat(64), expiredHash = 'c'.repeat(64), forgedHash = 'd'.repeat(64);
const adminEmail = 'admin@example.invalid', userEmail = 'learner@example.invalid';

test('real PostgreSQL: preserve legacy data, revisions and rewards; deny unauthorized Studio; retain privacy-safe events', async () => {
  const db = new PGlite();
  const field = async (query, params = [], key = 'value') => (await db.query(query, params)).rows[0][key];
  const read = () => field('select public.catenglish_account_store_read() as value');
  const save = (revision, payload) => field('select public.catenglish_account_store_write($1,$2::jsonb) as value', [revision, JSON.stringify(payload)]);
  const studio = (hash, days = 30, limit = 50, offset = 0) => field('select public.catenglish_studio_read($1,$2,$3,$4) as value', [hash,days,limit,offset]);
  const event = name => field('select public.catenglish_record_product_event($1) as value',[name]);
  const role = async name => { await db.exec('reset role'); if(name) await db.exec('set role '+name); };
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await db.exec(legacySql);
    const initial = (await read()).payload;
    const now = new Date().toISOString();
    const past = new Date(Date.now()-24*3600_000).toISOString();
    const admin = {
      emailNormalized: adminEmail, emailDisplay:'ADMIN@example.invalid', playerId:'test-admin-player',
      nickname:'Admin fixture', linkedAt:past, lastSyncedAt:now, saltHex:'test-salt',
      passcodeHashHex:'test-hash', progress:{xp:100,coins:7,ownedCryptoItemIds:['fixture'],
        socialGrowth:{myReferralCode:'CAT-AAA'},lessonRecords:{a:{completedCount:1},b:{completedCount:0},c:{completedCount:'not number'}}},
      verifiedCryptoItemIds:['fixture'], referralCode:'CAT-AAA', arbitrary:{future:true}
    };
    const learner = { ...admin,emailNormalized:userEmail,emailDisplay:userEmail,playerId:'test-learner-player',
      nickname:'Learner fixture',linkedAt:now,lastSyncedAt:past,progress:null,referralCode:'CAT-BBB' };
    const sess = (hash, account, expiresAt = Date.now()+3600_000) => ({
      tokenHashHex:hash,emailNormalized:account.emailNormalized,playerId:account.playerId,createdAtIso:now,expiresAt
    });
    const fixture = {...initial,
      futureEnvelope:{version:4}, accounts:{[adminEmail]:admin,[userEmail]:learner,'legacy-scalar':false,'legacy-array':['progress'],'legacy-null':null},
      sessions:{[adminHash]:sess(adminHash,admin),[userHash]:sess(userHash,learner),
        [expiredHash]:sess(expiredHash,admin,Date.now()-3600_000),
        [forgedHash]:{...sess(forgedHash,admin),playerId:learner.playerId}},
      referralCodes:{'CAT-AAA':adminEmail,'CAT-BBB':userEmail},
      claimedSocialPosts:{'https://example.invalid/social':{emailNormalized:adminEmail,playerId:admin.playerId,claimedAtIso:now}},
      socialCooldownByActor:{[admin.playerId]:{lastClaimMs:123,claimCount:2}},
      claimedCryptoPayments:{['a'.repeat(64)]:{emailNormalized:adminEmail,itemId:'fixture',redeemedAt:now}}
    };
    await role('service_role');
    assert.equal(await save(0,fixture),true);
    await role(null);
    await db.exec(migration);
    assert.deepEqual(await read(), { revision:1,payload:fixture });
    assert.equal(await field("select count(*)::int as value from catenglish_private.accounts"),5);
    assert.equal(await field("select count(*)::int as value from catenglish_private.learning_progress"),2);
    assert.equal(await field("select count(*)::int as value from catenglish_private.account_credentials"),2);
    assert.equal(await field("select count(*)::int as value from catenglish_private.account_ledger"),5);
    assert.equal(await field("select count(*)::int as value from catenglish_private.accounts where profile ? 'passcodeHashHex' or profile ? 'saltHex' or (jsonb_typeof(profile)='object' and profile ? 'progress')"),0);
    const tables=['accounts','account_credentials','learning_progress','sessions','account_ledger','storage_state','user_roles','product_events_daily'];
    for (const table of tables) {
      assert.equal(await field("select relrowsecurity as value from pg_class where oid=$1::regclass",['catenglish_private.'+table]),true);
      for(const name of ['anon','authenticated','service_role']){
        await role(name);
        await assert.rejects(db.query('select * from catenglish_private.'+table));
        await assert.rejects(db.query('delete from catenglish_private.'+table));
        if (name!=='service_role') {
          await assert.rejects(read());
          await assert.rejects(studio(adminHash));
          await assert.rejects(event('warmup_started'));
        }
        await role(null);
      }
    }
    await role('service_role');
    assert.deepEqual(await studio(adminHash),{authorized:false});
    await role(null);
    const adminId = await field("select id as value from catenglish_private.accounts where account_key=$1",[adminEmail]);
    await db.query("insert into catenglish_private.user_roles(account_id,role) values($1,'admin')",[adminId]);
    await role('service_role');
    assert.deepEqual(await studio(userHash),{authorized:false});
    assert.deepEqual(await studio(expiredHash),{authorized:false});
    assert.deepEqual(await studio(forgedHash),{authorized:false});
    assert.deepEqual(await studio(null),{authorized:false});
    assert.deepEqual(await studio('fake'),{authorized:false});
    const empty = await studio(adminHash,7);
    assert.equal(empty.authorized,true);
    assert.equal(empty.analyticsSince,null);
    assert.equal(empty.totalUsers,2);
    assert.equal(empty.activeToday,1);
    assert.equal(empty.registeredToday,1);
    assert.equal(empty.daily.length,7);
    assert.equal(empty.users.find(x=>x.id===adminId).lessons,1);
    assert.equal(empty.users.find(x=>x.nickname==='Learner fixture').lessons,0);
    for(const secret of [adminEmail,userEmail,'test-salt','test-hash','test-admin-player',adminHash,'verifiedCryptoItemIds','ownedCryptoItemIds']){
      assert.equal(JSON.stringify(empty).includes(secret),false);
    }
    assert.equal(await event('warmup_started'),true);
    assert.equal(await event('warmup_completed'),true);
    assert.equal(await event('warmup_started'),true);
    assert.equal(await event('private@example.invalid'),false);
    assert.equal(await event(null),false);
    const dashboard = await studio(adminHash,1,1,1);
    assert.equal(dashboard.users.length,1);
    assert.equal(dashboard.users[0].id,adminId);
    assert.equal(dashboard.totalUserRows,2);
    assert.equal(dashboard.daily.length,1);
    assert.equal(dashboard.daily[0].events,3);
    assert.deepEqual(dashboard.daily[0].eventCounts,{warmup_started:2,warmup_completed:1});
    assert.equal(dashboard.analyticsSince,dashboard.daily[0].day);
    assert.equal((await studio(adminHash,999,999,-2)).days,90);

    const revised = structuredClone(fixture);
    revised.accounts[adminEmail].progress.coins=123;
    revised.accounts[adminEmail].nickname='New nickname';
    revised.accounts[adminEmail].lastSyncedAt=now;
    assert.equal(await save(1,revised),true);
    assert.equal(await save(1,fixture),false);
    assert.deepEqual(await read(),{revision:2,payload:revised});
    assert.equal((await studio(adminHash)).users.find(x=>x.id===adminId).nickname,'New nickname');
    await assert.rejects(save(2,{version:3}));
    assert.deepEqual(await read(),{revision:2,payload:revised});
    await role(null);
    await db.exec(migration);
    assert.deepEqual(await read(),{revision:2,payload:revised});
    assert.equal((await studio(adminHash)).daily.at(-1).events,3);

    // Secret/identity changes revoke approval, even if normalized email remains.
    const changed = structuredClone(revised);
    changed.accounts[adminEmail].passcodeHashHex='different-test-hash';
    assert.equal(await save(2,changed),true);
    assert.deepEqual(await studio(adminHash),{authorized:false});
    await db.query("insert into catenglish_private.user_roles(account_id,role) values($1,'admin')",[adminId]);
    assert.equal((await studio(adminHash)).authorized,true);
    const removed = structuredClone(changed);
    delete removed.accounts[adminEmail];
    delete removed.sessions[adminHash];
    delete removed.claimedCryptoPayments['a'.repeat(64)];
    assert.equal(await save(3,removed),true);
    assert.equal(await field("select count(*)::int as value from catenglish_private.user_roles"),0);
    const recreated = structuredClone(changed);
    assert.equal(await save(4,recreated),true);
    assert.notEqual(await field("select id as value from catenglish_private.accounts where account_key=$1",[adminEmail]),adminId);
    assert.deepEqual(await studio(adminHash),{authorized:false});
  } finally { await db.close(); }
});
