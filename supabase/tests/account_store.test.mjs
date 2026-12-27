import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const sql = readFileSync(new URL('../migrations/001_catenglish_account_store.sql', import.meta.url), 'utf8');
test('real PostgreSQL: schema isolation, RLS, RPC grants, CAS, stale write rejection, replay', async () => {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await db.exec(sql);
    const table = await db.query("select relrowsecurity from pg_class where oid='catenglish_private.account_store'::regclass");
    assert.equal(table.rows[0].relrowsecurity, true);
    for(const role of ['anon','authenticated','service_role']) {
      await db.exec('set role '+role);
      await assert.rejects(db.query('select payload from catenglish_private.account_store'));
      if(role!=='service_role') {
        await assert.rejects(db.query('select public.catenglish_account_store_read()'));
        await assert.rejects(db.query("select public.catenglish_account_store_write(0,'{}'::jsonb)"));
      }
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    let [{snapshot}] = (await db.query('select public.catenglish_account_store_read() as snapshot')).rows;
    assert.equal(snapshot.revision,0);
    assert.equal(snapshot.payload.version,3);
    const updated={...snapshot.payload,accounts:{'test@example.invalid':{fixture:true}}};
    assert.equal((await db.query('select public.catenglish_account_store_write($1,$2::jsonb) as saved',[0,JSON.stringify(updated)])).rows[0].saved,true);
    assert.equal((await db.query('select public.catenglish_account_store_write($1,$2::jsonb) as saved',[0,JSON.stringify(snapshot.payload)])).rows[0].saved,false);
    await assert.rejects(db.query('select public.catenglish_account_store_write($1,$2::jsonb)',[1,JSON.stringify({version:3})]));
    await db.exec('reset role');
    await db.exec(sql); // exact migration replay is idempotent, no reset
    await db.exec('set role service_role');
    [{snapshot}] = (await db.query('select public.catenglish_account_store_read() as snapshot')).rows;
    assert.deepEqual(snapshot,{revision:1,payload:updated});
  } finally { await db.close(); }
});
