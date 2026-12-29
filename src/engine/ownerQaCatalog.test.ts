import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QA_CATALOG,qaCatalogKey} from './ownerQaCatalog.ts';
import {CAT_OUTFIT_CATALOG,CAT_OUTFIT_SETS,CAT_PERSONA_CATALOG} from './catOutfitShopEngine.ts';
import {CAT_DECOR_CATALOG,CAT_EMOTE_CATALOG,CAT_STATE_CATALOG,CAT_TOY_CATALOG,CAT_WISH_CATALOG} from './catCareAndCatalogEngine.ts';
import {CRYPTO_DROP_CATALOG} from './cryptoStoreEngine.ts';

test('QA exposes every real catalog entry as a unique visual descriptor, never owned inventory',()=>{
  const sources={outfit:CAT_OUTFIT_CATALOG,set:CAT_OUTFIT_SETS,persona:CAT_PERSONA_CATALOG,decor:CAT_DECOR_CATALOG,emote:CAT_EMOTE_CATALOG,state:CAT_STATE_CATALOG,toy:CAT_TOY_CATALOG,wish:CAT_WISH_CATALOG,crypto:CRYPTO_DROP_CATALOG};
  assert.equal(new Set(QA_CATALOG.map(qaCatalogKey)).size,QA_CATALOG.length);
  for(const [kind,entries] of Object.entries(sources)){
    assert.deepEqual(QA_CATALOG.filter(e=>e.descriptor.kind===kind&&!e.ownerOnly).map(e=>e.descriptor.id),entries.map(e=>e.id));
  }
  for(const e of QA_CATALOG)assert.equal(e.crypto,e.descriptor.kind==='crypto');
});

test('owner cosmetic fitting resolves only canonical outfits and sets; crypto never becomes an outfit entitlement',async()=>{
  const {resolveQaFittingOutfits}=await import('./ownerQaCatalog.ts');
  for(const outfit of CAT_OUTFIT_CATALOG)assert.deepEqual(resolveQaFittingOutfits({kind:'outfit',id:outfit.id}),[outfit.id]);
  for(const set of CAT_OUTFIT_SETS)assert.deepEqual(resolveQaFittingOutfits({kind:'set',id:set.id}),set.itemIds);
  for(const crypto of CRYPTO_DROP_CATALOG)assert.equal(resolveQaFittingOutfits({kind:'crypto',id:crypto.id}),null);
  assert.equal(resolveQaFittingOutfits({kind:'outfit',id:'not-valid'}),null);
});

test('owner fitting API accepts only exact canonical descriptors, including crypto preview only',async()=>{
  const {parseQaFittingDescriptor}=await import('./ownerQaCatalog.ts');
  for(const e of QA_CATALOG)assert.deepEqual(parseQaFittingDescriptor(e.descriptor),e.descriptor);
  for(const bad of [null,[],{}, {kind:'outfit',id:'unknown'}, {kind:'crypto',id:CRYPTO_DROP_CATALOG[0].id,paid:true}, {kind:'outfit',id:CAT_OUTFIT_CATALOG[0].id,accountId:'other'}])
    assert.equal(parseQaFittingDescriptor(bad),null);
});

test('Architect is private, canonical, no-price, excluded from purchases and ordinary equipment',async()=>{
 const {OWNER_ARCHITECT_ID,isOwnerArchitectActive}=await import('./ownerArchitect.ts');
 const {resolveQaFittingOutfits,parseQaFittingDescriptor}=await import('./ownerQaCatalog.ts');
 const {isValidCatOutfitId,purchaseOutfitInProgress,resolveEffectiveEquippedOutfits}=await import('./catOutfitShopEngine.ts');
 const {createInitialProgress}=await import('./progressEngine.ts');
 const item=QA_CATALOG.find(e=>e.ownerOnly);assert.equal(item?.descriptor.id,OWNER_ARCHITECT_ID);assert.equal(QA_CATALOG.filter(e=>e.ownerOnly).length,1);assert.equal(item?.price,undefined);assert.equal(item?.crypto,false);
 assert.equal(isValidCatOutfitId(OWNER_ARCHITECT_ID),false);assert.ok(!CAT_OUTFIT_CATALOG.some(e=>e.id===OWNER_ARCHITECT_ID));assert.ok(!CAT_OUTFIT_SETS.some(e=>e.itemIds.includes(OWNER_ARCHITECT_ID)));assert.ok(!CRYPTO_DROP_CATALOG.some(e=>String(e.id)===OWNER_ARCHITECT_ID));
 const d={kind:'outfit',id:OWNER_ARCHITECT_ID} as const;assert.deepEqual(parseQaFittingDescriptor(d),d);assert.deepEqual(resolveQaFittingOutfits(d),[OWNER_ARCHITECT_ID]);assert.equal(isOwnerArchitectActive(true,'saved',d),true);for(const status of ['loading','saving','local','denied'])assert.equal(isOwnerArchitectActive(true,status,d),false);assert.equal(isOwnerArchitectActive(false,'saved',d),false);
 const progress=createInitialProgress();const forged={...progress,equippedOutfitIds:[OWNER_ARCHITECT_ID],ownedOutfitIds:[OWNER_ARCHITECT_ID]};assert.ok(!resolveEffectiveEquippedOutfits(forged).includes(OWNER_ARCHITECT_ID));const buy=purchaseOutfitInProgress(progress,OWNER_ARCHITECT_ID);assert.equal(buy.purchased,false);assert.equal(buy.nextProgress,progress);
});
