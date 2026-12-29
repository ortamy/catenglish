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
    assert.deepEqual(QA_CATALOG.filter(e=>e.descriptor.kind===kind).map(e=>e.descriptor.id),entries.map(e=>e.id));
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
