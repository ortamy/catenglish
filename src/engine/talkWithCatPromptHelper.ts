import { CatOutfitId } from '../types/learning';
import { CAT_OUTFIT_CATALOG } from './catOutfitShopEngine';

export function summarizeOutfitsForPrompt(equippedOutfits: CatOutfitId[]): string {
  if (!equippedOutfits.length) return 'none';
  return equippedOutfits
    .map((id) => CAT_OUTFIT_CATALOG.find((item) => item.id === id)?.name)
    .filter((name): name is string => Boolean(name))
    .slice(0, 4)
    .join(', ');
}
