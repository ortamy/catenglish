import { CAT_OUTFIT_CATALOG, CAT_OUTFIT_SETS, CAT_PERSONA_CATALOG, previewOutfitWithEquipped, previewOutfitSetWithEquipped } from './catOutfitShopEngine.ts';
import { CAT_TOY_CATALOG,CAT_DECOR_CATALOG,CAT_WISH_CATALOG,CAT_STATE_CATALOG,CAT_EMOTE_CATALOG, STARTER_STATE_ID } from './catCareAndCatalogEngine.ts';
import { CRYPTO_DROP_CATALOG, EMPTY_CRYPTO_LOADOUT, applyEquipCryptoItem } from './cryptoStoreEngine.ts';
import { OWNER_ARCHITECT_ID } from './ownerArchitect.ts';
import { parseQaFittingDescriptor } from './ownerQaCatalog.ts';
import type { ShopPreviewDescriptor } from '../three/shopInteractive3D';
import type { CatOutfitId, CatPersonaId, CatToyId, CatDecorId, CatWishId, CatStateId, UserProgress } from '../types/learning.ts';

export type OwnerLoadout = ShopPreviewDescriptor[];
const key=(d:ShopPreviewDescriptor)=>d.kind+':'+d.id;
function slot(d:ShopPreviewDescriptor):string {
  if(d.kind==='outfit')return d.id===OWNER_ARCHITECT_ID?'architect':'outfit:'+CAT_OUTFIT_CATALOG.find(x=>x.id===d.id)?.slot;
  if(d.kind==='crypto')return 'crypto:'+CRYPTO_DROP_CATALOG.find(x=>x.id===d.id)?.category;
  if(d.kind==='decor')return key(d);
  return d.kind;
}
/** Strict loadout allowlist. Sets are expanded into normal slot items on equip. */
export function parseOwnerLoadout(value:unknown):OwnerLoadout|null {
  if(!Array.isArray(value)||value.length>32)return null;
  const out:OwnerLoadout=[];const slots=new Set<string>();
  for(const raw of value){
    const d=parseQaFittingDescriptor(raw);
    if(!d||d.kind==='set'||d.kind==='emote'||slots.has(slot(d)))return null;
    slots.add(slot(d));out.push(d);
  }
  if(slots.has('architect')&&out.some(d=>d.kind==='outfit'&&d.id!==OWNER_ARCHITECT_ID))return null;
  return out;
}
export function toggleOwnerLoadout(current:OwnerLoadout,raw:unknown):OwnerLoadout {
  const d=parseQaFittingDescriptor(raw);if(!d||d.kind==='emote')return current;
  if(d.kind==='set'){
    const set=CAT_OUTFIT_SETS.find(x=>x.id===d.id);if(!set)return current;
    const outfitIds=current.filter(x=>x.kind==='outfit').map(x=>x.id as CatOutfitId);
    const equipped=set.itemIds.every(id=>outfitIds.includes(id));
    const next=equipped?outfitIds.filter(id=>!set.itemIds.includes(id)):previewOutfitSetWithEquipped(outfitIds.filter(id=>id!==OWNER_ARCHITECT_ID),set.id);
    return [...current.filter(x=>x.kind!=='outfit'),...next.map(id=>({kind:'outfit' as const,id}))];
  }
  if(current.some(x=>key(x)===key(d)))return current.filter(x=>key(x)!==key(d));
  if(d.kind==='outfit'){
    const outfitIds=current.filter(x=>x.kind==='outfit').map(x=>x.id as CatOutfitId);
    const next=d.id===OWNER_ARCHITECT_ID?[OWNER_ARCHITECT_ID]:previewOutfitWithEquipped(outfitIds.filter(id=>id!==OWNER_ARCHITECT_ID),d.id as CatOutfitId);
    return [...current.filter(x=>x.kind!=='outfit'),...next.map(id=>({kind:'outfit' as const,id}))];
  }
  return [...current.filter(x=>slot(x)!==slot(d)),d].slice(0,32);
}
export function migrateOwnerFitting(value:unknown):OwnerLoadout {
  return toggleOwnerLoadout([],value);
}
export function ownerAppearance(loadout:OwnerLoadout) {
  const first=(kind:ShopPreviewDescriptor['kind'])=>loadout.find(x=>x.kind===kind)?.id;
  let crypto={...EMPTY_CRYPTO_LOADOUT};
  for(const d of loadout.filter(x=>x.kind==='crypto')){
    const item=CRYPTO_DROP_CATALOG.find(x=>x.id===d.id);if(item)crypto=applyEquipCryptoItem(crypto,item,'equip');
  }
  return {
    outfits:loadout.filter(x=>x.kind==='outfit').map(x=>x.id as CatOutfitId),
    persona:(first('persona')??CAT_PERSONA_CATALOG[0]?.id??'classic') as CatPersonaId,
    toy:(first('toy')??null) as CatToyId|null,
    decor:loadout.filter(x=>x.kind==='decor').map(x=>x.id as CatDecorId),
    wish:(first('wish')??null) as CatWishId|null,
    state:(first('state')??STARTER_STATE_ID) as CatStateId,
    crypto
  };
}
/**
 * Shop view only: catalog entitlement is derived from current admin role, not account ownership.
 * Do not pass this display projection into sync, reward, progress, inventory or multiplayer paths.
 */
export function ownerShopProjection(progress:UserProgress,loadout:OwnerLoadout):UserProgress {
  const a=ownerAppearance(loadout);
  return {...progress,ownedOutfitIds:CAT_OUTFIT_CATALOG.map(x=>x.id),equippedOutfitIds:a.outfits.filter(x=>x!==OWNER_ARCHITECT_ID),professorAccessories:a.outfits.includes('professor-set'),
    activeCatPersona:a.persona,ownedToyIds:CAT_TOY_CATALOG.map(x=>x.id),activeToyId:a.toy,ownedDecorIds:CAT_DECOR_CATALOG.map(x=>x.id),equippedDecorIds:a.decor,
    ownedEmoteIds:CAT_EMOTE_CATALOG.map(x=>x.id),ownedWishIds:CAT_WISH_CATALOG.map(x=>x.id),activeWishId:a.wish,
    ownedStateIds:CAT_STATE_CATALOG.map(x=>x.id),activeStateId:a.state,
    ownedCryptoItemIds:CRYPTO_DROP_CATALOG.map(x=>x.id),equippedCryptoLoadout:a.crypto};
}
