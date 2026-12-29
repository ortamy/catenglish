import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ownerAppearance,ownerShopProjection,parseOwnerLoadout,toggleOwnerLoadout,migrateOwnerFitting} from './ownerLoadout.ts';
import {CAT_OUTFIT_CATALOG,CAT_OUTFIT_SETS,isValidCatOutfitId} from './catOutfitShopEngine.ts';
import {CRYPTO_DROP_CATALOG} from './cryptoStoreEngine.ts';
import {createInitialProgress} from './progressEngine.ts';
import {QA_CATALOG} from './ownerQaCatalog.ts';

test('current and future catalog items derive owner access without mutating canonical progress',()=>{
  const p=createInitialProgress('adults');const before=JSON.stringify(p);
  const projected=ownerShopProjection(p,[]);
  assert.deepEqual(projected.ownedOutfitIds,CAT_OUTFIT_CATALOG.map(i=>i.id));
  assert.deepEqual(projected.ownedCryptoItemIds,CRYPTO_DROP_CATALOG.map(i=>i.id));
  assert.equal(JSON.stringify(p),before);
  assert.equal(projected.coins,p.coins);
  assert.equal(isValidCatOutfitId('owner-architect'),false);
  for(const entry of QA_CATALOG){
    const next=toggleOwnerLoadout([],entry.descriptor);
    assert.ok(parseOwnerLoadout(next),entry.name);
  }
});
test('slot exclusion, set compatibility, crypto aura and Architect coexist independently',()=>{
  const arch={kind:'outfit',id:'owner-architect'};
  const aura={kind:'crypto',id:'aurora-halo-ring'};
  let state=migrateOwnerFitting(arch);
  state=toggleOwnerLoadout(state,aura);
  assert.deepEqual(ownerAppearance(state).outfits,['owner-architect']);
  assert.equal(ownerAppearance(state).crypto.auraId,'aurora-halo-ring');
  state=toggleOwnerLoadout(state,{kind:'crypto',id:'cyber-prism-satellites'});
  assert.equal(ownerAppearance(state).crypto.auraId,'cyber-prism-satellites');
  assert.equal(state.filter(x=>x.kind==='crypto').length,1);
  state=toggleOwnerLoadout(state,{kind:'set',id:CAT_OUTFIT_SETS[0].id});
  assert.ok(!ownerAppearance(state).outfits.includes('owner-architect'));
  assert.ok(parseOwnerLoadout(state));
  state=toggleOwnerLoadout(state,arch);
  assert.deepEqual(ownerAppearance(state).outfits,['owner-architect']);
});
test('unknown, duplicate, malformed and unauthorized-style descriptors fail validation',()=>{
  for(const v of [null,{},[{kind:'crypto',id:'fake'}],[{kind:'crypto',id:'aurora-halo-ring',paid:true}],[{kind:'crypto',id:'aurora-halo-ring'},{kind:'crypto',id:'cyber-prism-satellites'}],[{kind:'outfit',id:'owner-architect'},{kind:'outfit',id:'professor-set'}],[{kind:'emote',id:'fake'}]])assert.equal(parseOwnerLoadout(v),null);
});
