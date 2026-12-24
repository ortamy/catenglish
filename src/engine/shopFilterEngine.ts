import type { CryptoDropItem, CryptoItemId } from '../types/cryptoStore.ts';
import type {
  CatDecorId,
  CatEmoteId,
  CatItemRarity,
  CatItemSource,
  CatOutfitId,
  CatStateId,
  CatToyId,
  CatWishId,
  ShopUnlockCondition,
  UserProgress,
} from '../types/learning.ts';
import type { PlategaTariff } from '../types/platega.ts';
import type {
  CatDecorSpec,
  CatEmoteSpec,
  CatStateSpec,
  CatToySpec,
  CatWishSpec,
} from './catCareAndCatalogEngine.ts';
import type {
  CatOutfitItem,
  CatOutfitSetQuote,
  CatOutfitSlot,
} from './catOutfitShopEngine.ts';
import { resolveShopAvailabilityStatus } from './shopUnlockEngine.ts';

export type ShopSlotFilter = 'all' | CatOutfitSlot;
export type ShopRarityFilter = 'all' | CatItemRarity;
export type ShopCatalogCategory =
  | 'all'
  | 'outfits'
  | 'sets'
  | 'packs'
  | 'toys'
  | 'emotes'
  | 'wishes'
  | 'states'
  | 'decor'
  | 'crypto';
export type ShopAvailabilityFilter =
  | 'all'
  | 'owned'
  | 'unowned'
  | 'unlocked'
  | 'locked-quest'
  | 'affordable';
export type ShopSourceFilter = 'all' | 'coins' | 'crypto';

export interface ShopFilterCriteria {
  catalogCategory: ShopCatalogCategory;
  sourceFilter: ShopSourceFilter;
  slotFilter: ShopSlotFilter;
  rarityFilter: ShopRarityFilter;
  statusFilter: ShopAvailabilityFilter;
  searchQuery: string;
}

export const SLOT_LABELS: Record<CatOutfitSlot, string> = {
  head: 'Headwear',
  neck: 'Neckwear',
  top: 'Coat / Blazer',
  paws: 'Paw Cuffs',
  back: 'Backwear',
  face: 'Eyewear',
};

export function resolveCryptoRarityTier(rawRarity: CryptoDropItem['rarity']): CatItemRarity {
  if (rawRarity === 'Edition 100') return 'legendary';
  if (rawRarity === 'Mythic Drop') return 'mythic';
  return 'rare';
}

export function matchesShopAvailabilityFilter(params: {
  filter: ShopAvailabilityFilter;
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
  isOwned: boolean;
  source: CatItemSource;
  price: number;
  unlockCondition?: ShopUnlockCondition;
}): boolean {
  const { filter, progress, isOwned, source, price, unlockCondition } = params;
  if (filter === 'all') return true;

  const resolution = resolveShopAvailabilityStatus({
    progress,
    isOwned,
    source,
    price,
    unlockCondition,
  });

  if (filter === 'owned') return resolution.status === 'owned';
  if (filter === 'unowned') return resolution.status !== 'owned';
  if (filter === 'unlocked') {
    return resolution.status === 'owned' || resolution.status === 'unlocked';
  }
  if (filter === 'locked-quest') {
    return resolution.status === 'locked-quest' || resolution.status === 'chest-only';
  }
  if (filter === 'affordable') return resolution.canAfford;
  return true;
}

export function filterShopOutfits(params: {
  catalog: readonly CatOutfitItem[];
  criteria: ShopFilterCriteria;
  ownedOutfitSet: ReadonlySet<CatOutfitId>;
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatOutfitItem[] {
  const { catalog, criteria, ownedOutfitSet, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'outfits') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((item) => {
    if (criteria.slotFilter !== 'all' && item.slot !== criteria.slotFilter) return false;
    if (criteria.rarityFilter !== 'all' && item.rarity !== criteria.rarityFilter) return false;
    const isOwned = ownedOutfitSet.has(item.id);
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned,
        source: item.source,
        price: item.price,
        unlockCondition: item.unlockCondition,
      })
    ) {
      return false;
    }
    if (!q) return true;
    const levelLabel = item.unlockCondition?.kind === 'cefr-level' ? item.unlockCondition.level : '';
    const haystack = `${item.name} ${item.ruName ?? ''} ${item.esName ?? ''} ${item.slot} ${SLOT_LABELS[item.slot]} ${item.rarity} ${item.source} ${levelLabel} ${item.description} ${item.ruDescription} ${item.esDescription ?? ''} ${item.setId ?? ''}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function filterShopSets(params: {
  quotes: readonly CatOutfitSetQuote[];
  criteria: ShopFilterCriteria;
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatOutfitSetQuote[] {
  const { quotes, criteria, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'sets') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return quotes.filter((quote) => {
    if (
      criteria.rarityFilter !== 'all' &&
      !quote.items.some((item) => item.rarity === criteria.rarityFilter)
    ) {
      return false;
    }
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned: quote.isFullyOwned,
        source: quote.isBundlePurchasable ? 'shop' : 'milestone',
        price: quote.missingBundlePrice,
      })
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = `${quote.set.name} ${quote.set.ruName ?? ''} ${quote.set.esName ?? ''} ${quote.set.subtitle} ${quote.set.ruSubtitle} ${quote.set.esSubtitle ?? ''} ${quote.items.map((i) => `${i.name} ${i.ruName ?? ''} ${i.esName ?? ''} ${i.rarity}`).join(' ')}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function filterShopToys(params: {
  catalog: readonly CatToySpec[];
  criteria: ShopFilterCriteria;
  ownedToyIds: readonly CatToyId[];
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatToySpec[] {
  const { catalog, criteria, ownedToyIds, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'toys') return [];
  if (criteria.slotFilter !== 'all') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((toy) => {
    if (criteria.rarityFilter !== 'all' && toy.rarity !== criteria.rarityFilter) return false;
    const isOwned = ownedToyIds.includes(toy.id);
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned,
        source: toy.source,
        price: toy.price,
        unlockCondition: toy.unlockCondition,
      })
    ) {
      return false;
    }
    if (!q) return true;
    return `${toy.name} ${toy.ruName} ${toy.esName} ${toy.rarity} ${toy.description} ${toy.ruDescription} ${toy.esDescription} toy meowland`
      .toLowerCase()
      .includes(q);
  });
}

export function filterShopEmotes(params: {
  catalog: readonly CatEmoteSpec[];
  criteria: ShopFilterCriteria;
  ownedEmoteIds: readonly CatEmoteId[];
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatEmoteSpec[] {
  const { catalog, criteria, ownedEmoteIds, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'emotes') return [];
  if (criteria.slotFilter !== 'all') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((emote) => {
    if (criteria.rarityFilter !== 'all' && emote.rarity !== criteria.rarityFilter) return false;
    const isOwned = ownedEmoteIds.includes(emote.id);
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned,
        source: emote.source,
        price: emote.price,
        unlockCondition: emote.unlockCondition,
      })
    ) {
      return false;
    }
    if (!q) return true;
    return `${emote.name} ${emote.ruName} ${emote.esName} ${emote.rarity} ${emote.description} ${emote.ruDescription} ${emote.esDescription} emote emotion`
      .toLowerCase()
      .includes(q);
  });
}

export function filterShopWishes(params: {
  catalog: readonly CatWishSpec[];
  criteria: ShopFilterCriteria;
  ownedWishIds: readonly CatWishId[];
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatWishSpec[] {
  const { catalog, criteria, ownedWishIds, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'wishes') return [];
  if (criteria.slotFilter !== 'all') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((wish) => {
    if (criteria.rarityFilter !== 'all' && wish.rarity !== criteria.rarityFilter) return false;
    const isOwned = ownedWishIds.includes(wish.id);
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned,
        source: wish.source,
        price: wish.price,
        unlockCondition: wish.unlockCondition,
      })
    ) {
      return false;
    }
    if (!q) return true;
    return `${wish.name} ${wish.ruName} ${wish.esName} ${wish.rarity} ${wish.description} ${wish.ruDescription} ${wish.esDescription} wish care feed water nap lost toy`
      .toLowerCase()
      .includes(q);
  });
}

export function filterShopStates(params: {
  catalog: readonly CatStateSpec[];
  criteria: ShopFilterCriteria;
  ownedStateIds: readonly CatStateId[];
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatStateSpec[] {
  const { catalog, criteria, ownedStateIds, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'states') return [];
  if (criteria.slotFilter !== 'all') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((st) => {
    if (criteria.rarityFilter !== 'all' && st.rarity !== criteria.rarityFilter) return false;
    const isOwned = ownedStateIds.includes(st.id);
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned,
        source: st.source,
        price: st.price,
        unlockCondition: st.unlockCondition,
      })
    ) {
      return false;
    }
    if (!q) return true;
    return `${st.name} ${st.ruName} ${st.esName} ${st.rarity} ${st.description} ${st.ruDescription} ${st.esDescription} state mood focus stretch joy`
      .toLowerCase()
      .includes(q);
  });
}

export function filterShopDecor(params: {
  catalog: readonly CatDecorSpec[];
  criteria: ShopFilterCriteria;
  ownedDecorIds: readonly CatDecorId[];
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
}): CatDecorSpec[] {
  const { catalog, criteria, ownedDecorIds, progress } = params;
  if (criteria.sourceFilter === 'crypto') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'decor') return [];
  if (criteria.slotFilter !== 'all') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((decor) => {
    if (criteria.rarityFilter !== 'all' && decor.rarity !== criteria.rarityFilter) return false;
    const isOwned = ownedDecorIds.includes(decor.id);
    if (
      !matchesShopAvailabilityFilter({
        filter: criteria.statusFilter,
        progress,
        isOwned,
        source: decor.source,
        price: decor.price,
        unlockCondition: decor.unlockCondition,
      })
    ) {
      return false;
    }
    if (!q) return true;
    return `${decor.name} ${decor.ruName} ${decor.esName} ${decor.rarity} ${decor.description} ${decor.ruDescription} ${decor.esDescription} decor room home`
      .toLowerCase()
      .includes(q);
  });
}

export function filterShopCryptoItems(params: {
  catalog: readonly CryptoDropItem[];
  criteria: ShopFilterCriteria;
  ownedCryptoSet: ReadonlySet<CryptoItemId>;
}): CryptoDropItem[] {
  const { catalog, criteria, ownedCryptoSet } = params;
  if (criteria.sourceFilter === 'coins') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'crypto') return [];
  if (criteria.slotFilter !== 'all') return [];
  const q = criteria.searchQuery.trim().toLowerCase();

  return catalog.filter((item) => {
    if (
      criteria.rarityFilter !== 'all' &&
      resolveCryptoRarityTier(item.rarity) !== criteria.rarityFilter
    ) {
      return false;
    }
    const owned = ownedCryptoSet.has(item.id);
    if (criteria.statusFilter === 'owned' && !owned) return false;
    if (criteria.statusFilter === 'unowned' && owned) return false;
    if (criteria.statusFilter === 'unlocked' && !owned) return false;
    if (criteria.statusFilter === 'locked-quest') return false;
    if (criteria.statusFilter === 'affordable') return false;
    if (!q) return true;
    return `${item.name} ${item.slotLabel} ${item.rarity} ${item.dropCode} ${item.tagline} ${item.description} crypto usdt trx`
      .toLowerCase()
      .includes(q);
  });
}

export function filterShopPacks(params: {
  tariffs: readonly PlategaTariff[];
  criteria: ShopFilterCriteria;
}): PlategaTariff[] {
  const { tariffs, criteria } = params;
  if (criteria.sourceFilter !== 'all') return [];
  if (criteria.catalogCategory !== 'all' && criteria.catalogCategory !== 'packs') return [];
  if (criteria.slotFilter !== 'all') return [];
  if (criteria.rarityFilter !== 'all') return [];
  if (
    criteria.statusFilter === 'owned' ||
    criteria.statusFilter === 'affordable' ||
    criteria.statusFilter === 'locked-quest'
  ) {
    return [];
  }
  const q = criteria.searchQuery.trim().toLowerCase();
  return tariffs.filter((tariff) => {
    if (!q) return true;
    return `${tariff.name} ${tariff.ruName} ${tariff.description} ${tariff.ruDescription} ${tariff.badgeText} pack coins rub`
      .toLowerCase()
      .includes(q);
  });
}
