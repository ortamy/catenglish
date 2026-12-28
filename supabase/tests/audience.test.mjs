import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const sql=n=>readFileSync(new URL('../migrations/'+n,import.meta.url),'utf8');
test('Audience migration stores only finite anonymous daily counters, retains earlier events and denies direct guest inserts',async()=>{
 const db=new PGlite();
 try {
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
  await db.exec(sql('001_catenglish_account_store.sql'));await db.exec(sql('002_catenglish_relational_studio.sql'));
  await db.exec(sql('003_catenglish_platega.sql'));await db.exec(sql('004_catenglish_audience_counts.sql'));
  const event=async(name)=>(await db.query('select public.catenglish_record_product_event($1) as result',[name])).rows[0].result;
  await db.exec('set role service_role');
  assert.equal(await event('quicksetup_completed'),true);assert.equal(await event('audience_age_kids'),true);assert.equal(await event('audience_age_kids'),true);assert.equal(await event('audience_for_child'),true);
  assert.equal(await event('audience_age_2013'),false);assert.equal(await event('child@example.invalid'),false);
  await db.exec('reset role');const rows=(await db.query('select event_name,event_count::int from catenglish_private.product_events_daily order by event_name')).rows;
  assert.deepEqual(rows,[{event_name:'audience_age_kids',event_count:2},{event_name:'audience_for_child',event_count:1},{event_name:'quicksetup_completed',event_count:1}]);
  await db.exec('set role anon');await assert.rejects(event('audience_age_teens'));
 }finally{await db.close();}
});
