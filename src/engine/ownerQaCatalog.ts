import { CAT_OUTFIT_CATALOG, CAT_OUTFIT_SETS, CAT_PERSONA_CATALOG } from './catOutfitShopEngine.ts';
import { CAT_DECOR_CATALOG, CAT_EMOTE_CATALOG, CAT_STATE_CATALOG, CAT_TOY_CATALOG, CAT_WISH_CATALOG } from './catCareAndCatalogEngine.ts';
import { CRYPTO_DROP_CATALOG } from './cryptoStoreEngine.ts';
import { OWNER_ARCHITECT_ID } from './ownerArchitect.ts';
import type { CatOutfitId } from '../types/learning.ts';
import type { ShopPreviewDescriptor } from '../three/shopInteractive3D';

export interface QaCatalogEntry {
  descriptor: ShopPreviewDescriptor;
  name: string;
  ruName?: string;
  esName?: string;
  accentHex: string;
  price?: number;
  crypto: boolean;
  ownerOnly?: boolean;
}
type CatalogSource = { id: string; name: string; ruName?: string; esName?: string; accentHex?: string; price?: number };
function entries(kind: ShopPreviewDescriptor['kind'], source: readonly CatalogSource[]): QaCatalogEntry[] {
  return source.map(item => ({
    descriptor: { kind, id: item.id }, name: item.name, ruName: item.ruName, esName: item.esName,
    accentHex: item.accentHex ?? '#6ED3A7', price: item.price, crypto: kind === 'crypto',
  }));
}
export const QA_CATALOG: QaCatalogEntry[] = [
  { descriptor:{kind:'outfit',id:OWNER_ARCHITECT_ID},name:'Catenglish Architect',ruName:'Catenglish Architect',esName:'Catenglish Architect',accentHex:'#6ED3A7',crypto:false,ownerOnly:true },
  ...entries('set', CAT_OUTFIT_SETS), ...entries('outfit', CAT_OUTFIT_CATALOG),
  ...entries('persona', CAT_PERSONA_CATALOG), ...entries('toy', CAT_TOY_CATALOG),
  ...entries('emote', CAT_EMOTE_CATALOG), ...entries('decor', CAT_DECOR_CATALOG),
  ...entries('wish', CAT_WISH_CATALOG), ...entries('state', CAT_STATE_CATALOG),
  ...entries('crypto', CRYPTO_DROP_CATALOG),
];
export const qaCatalogKey = (entry: QaCatalogEntry) => entry.descriptor.kind + ':' + entry.descriptor.id;

/** Role-gated fitting renderer helper, never modifies account progress/ownership. */
export function resolveQaFittingOutfits(descriptor: ShopPreviewDescriptor): CatOutfitId[] | null {
  if (descriptor.kind === 'outfit') {
    if(descriptor.id===OWNER_ARCHITECT_ID)return [OWNER_ARCHITECT_ID];
    const item = CAT_OUTFIT_CATALOG.find(entry => entry.id === descriptor.id);
    return item ? [item.id] : null;
  }
  if (descriptor.kind === 'set') {
    const set = CAT_OUTFIT_SETS.find(entry => entry.id === descriptor.id);
    return set ? [...set.itemIds] : null;
  }
  return null;
}

/** Exact current-catalog allowlist; rejects unknown, malformed, or retired entries. */
export function parseQaFittingDescriptor(value: unknown): ShopPreviewDescriptor | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as { kind?: unknown; id?: unknown };
  if (typeof input.kind !== 'string' || typeof input.id !== 'string' || Object.keys(input).length !== 2) return null;
  const entry = QA_CATALOG.find(e => e.descriptor.kind === input.kind && e.descriptor.id === input.id);
  return entry ? { ...entry.descriptor } : null;
}
