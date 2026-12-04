import { CRYPTO_WALLET_CONFIG } from '../config/cryptoWalletConfig.ts';
import type {
  CryptoDropItem,
  CryptoFilterTab,
  CryptoItemId,
  CryptoLoadout,
} from '../types/cryptoStore.ts';
import type { UserProgress } from '../types/learning.ts';

export const CRYPTO_FILTER_TABS: { id: CryptoFilterTab; label: string }[] = [
  { id: 'all', label: 'All Crypto' },
  { id: 'location-bundles', label: 'Location Bundles' },
  { id: 'trails-fx', label: 'Trails & FX' },
  { id: 'cats-props', label: 'Cats & Props' },
];

export const CRYPTO_DROP_CATALOG: CryptoDropItem[] = [
  {
    id: 'neon-rooftop-night',
    name: 'Neon Rooftop Night',
    category: 'location-bundles',
    filterGroup: 'location-bundles',
    slotLabel: '3D Location',
    rarity: 'Mythic Drop',
    dropCode: 'DROP-01',
    priceUsdt: 9.0,
    tagline: 'Cyber-tokyo terrace with neon beacon pylons and wet-slate reflections.',
    description:
      'Transforms your 3D stage into an obsidian night rooftop lined with glowing cyan skyline beacons, steam vents, and cool moonlight rim highlights.',
    accentHex: '#06B6D4',
    secondaryHex: '#EC4899',
    noPayToWinNote: 'Purely cosmetic 3D atmosphere — zero gameplay shortcuts.',
    locationTheme: {
      skyHex: '#070B14',
      fogHex: '#0B1222',
      floorHex: '#111827',
      gridHex: '#0891B2',
      keyLightHex: '#38BDF8',
      rimLightHex: '#F472B6',
      accentPropStyle: 'neon',
    },
  },
  {
    id: 'cozy-rainy-study',
    name: 'Cozy Rainy Study',
    category: 'location-bundles',
    filterGroup: 'location-bundles',
    slotLabel: '3D Location',
    rarity: 'Limited Vault',
    dropCode: 'DROP-02',
    priceUsdt: 7.5,
    tagline: 'Midnight amber desk lamp, falling rain streaks, and warm slate oak.',
    description:
      'Brings a tranquil lo-fi rainy conservatory atmosphere to 3D scenes with amber lamp lighting, drifting silver raindrops, and indigo glass windows.',
    accentHex: '#F59E0B',
    secondaryHex: '#60A5FA',
    noPayToWinNote: 'Purely cosmetic 3D atmosphere — zero gameplay shortcuts.',
    locationTheme: {
      skyHex: '#0E1525',
      fogHex: '#131D31',
      floorHex: '#1E2530',
      gridHex: '#475569',
      keyLightHex: '#FBBF24',
      rimLightHex: '#60A5FA',
      accentPropStyle: 'rainy',
    },
  },
  {
    id: 'astral-cat-lounge',
    name: 'Astral Cat Lounge',
    category: 'location-bundles',
    filterGroup: 'location-bundles',
    slotLabel: '3D Location',
    rarity: 'Edition 100',
    dropCode: 'DROP-03',
    priceUsdt: 12.0,
    tagline: 'Zero-gravity observatory with orbiting golden rings and starlight fog.',
    description:
      'Surrounds the stage in deep celestial twilight with suspended gold-brass astrolabe rings, floating crystal stars, and violet rim illumination.',
    accentHex: '#A78BFA',
    secondaryHex: '#FBBF24',
    noPayToWinNote: 'Purely cosmetic 3D atmosphere — zero gameplay shortcuts.',
    locationTheme: {
      skyHex: '#0D0A1E',
      fogHex: '#161130',
      floorHex: '#1B1638',
      gridHex: '#7C3AED',
      keyLightHex: '#DDD6FE',
      rimLightHex: '#FBBF24',
      accentPropStyle: 'astral',
    },
  },
  {
    id: 'starlight-pawprints',
    name: 'Starlight Pawprints',
    category: 'trails-fx',
    filterGroup: 'trails-fx',
    slotLabel: 'Trail & FX',
    rarity: 'Limited Vault',
    dropCode: 'FX-01',
    priceUsdt: 4.5,
    tagline: 'Glowing gold-and-mint celestial pawprints left along every path.',
    description:
      'Leaves crisp radiant 3D pawprints that softly pulse and fade across the stage floor whenever your cat walks, trots, or pounces.',
    accentHex: '#34D399',
    secondaryHex: '#FDE047',
    noPayToWinNote: 'Visual footprint trail only — identical movement speed.',
    trailFx: {
      style: 'paw',
      primaryHex: '#34D399',
      secondaryHex: '#FDE047',
      glowHex: '#6EE7B7',
    },
  },
  {
    id: 'ember-step',
    name: 'Ember Step',
    category: 'trails-fx',
    filterGroup: 'trails-fx',
    slotLabel: 'Trail & FX',
    rarity: 'Limited Vault',
    dropCode: 'FX-02',
    priceUsdt: 5.0,
    tagline: 'Volcanic amber embers and rising warm spark shards on motion.',
    description:
      'Ignites glowing coral-orange ember steps with buoyant spark crystals trailing every jump and quick dash.',
    accentHex: '#FB923C',
    secondaryHex: '#EF4444',
    noPayToWinNote: 'Visual footprint trail only — identical movement speed.',
    trailFx: {
      style: 'ember',
      primaryHex: '#FB923C',
      secondaryHex: '#EF4444',
      glowHex: '#FDE68A',
    },
  },
  {
    id: 'glitch-ripple',
    name: 'Glitch Ripple',
    category: 'trails-fx',
    filterGroup: 'trails-fx',
    slotLabel: 'Trail & FX',
    rarity: 'Mythic Drop',
    dropCode: 'FX-03',
    priceUsdt: 6.5,
    tagline: 'TRON-cyan holographic pulse rings & pixel voxels under each paw.',
    description:
      'Renders sharp concentric cyan data ripples and floating wireframe micro-cubes synchronized to your cat trajectory.',
    accentHex: '#22D3EE',
    secondaryHex: '#E11D48',
    noPayToWinNote: 'Visual footprint trail only — identical movement speed.',
    trailFx: {
      style: 'ripple',
      primaryHex: '#22D3EE',
      secondaryHex: '#E11D48',
      glowHex: '#67E8F9',
    },
  },
  {
    id: 'prism-dust',
    name: 'Prism Dust',
    category: 'trails-fx',
    filterGroup: 'trails-fx',
    slotLabel: 'Trail & FX',
    rarity: 'Edition 100',
    dropCode: 'FX-04',
    priceUsdt: 5.5,
    tagline: 'Refracted octahedron crystal motes shimmering behind turns.',
    description:
      'Scatters crisp geometric prism shards in pastel rose, aqua, and gold refraction along your movement vector.',
    accentHex: '#F472B6',
    secondaryHex: '#38BDF8',
    noPayToWinNote: 'Visual footprint trail only — identical movement speed.',
    trailFx: {
      style: 'prism',
      primaryHex: '#F472B6',
      secondaryHex: '#38BDF8',
      glowHex: '#C084FC',
    },
  },
  {
    id: 'aurora-halo-ring',
    name: 'Aurora Halo Ring',
    category: 'accessories-auras',
    filterGroup: 'cats-props',
    slotLabel: 'Aura & Acc',
    rarity: 'Mythic Drop',
    dropCode: 'AURA-01',
    priceUsdt: 8.0,
    tagline: 'Hovering dual-ring mint-cyan halo tuned above Pink Cat’s bow.',
    description:
      'A weightless kinetic halo ring rotating cleanly above the cat silhouette without hiding hats, headphones, or Pink Teacher Cat’s ear bow.',
    accentHex: '#10B981',
    secondaryHex: '#22D3EE',
    noPayToWinNote: 'Wearable aura effect — zero bonus XP or answer hints.',
    auraFx: {
      style: 'halo',
      primaryHex: '#10B981',
      secondaryHex: '#22D3EE',
    },
  },
  {
    id: 'cyber-prism-satellites',
    name: 'Cyber Prism Satellites',
    category: 'accessories-auras',
    filterGroup: 'cats-props',
    slotLabel: 'Aura & Acc',
    rarity: 'Edition 100',
    dropCode: 'AURA-02',
    priceUsdt: 9.5,
    tagline: 'Twin obsidian-and-gold crystal satellites orbiting in sync.',
    description:
      'Pairs two precision faceted diamond satellites orbiting smoothly at shoulder height with subtle amber-gold reflections.',
    accentHex: '#F59E0B',
    secondaryHex: '#38BDF8',
    noPayToWinNote: 'Wearable aura effect — zero bonus XP or answer hints.',
    auraFx: {
      style: 'satellites',
      primaryHex: '#F59E0B',
      secondaryHex: '#38BDF8',
    },
  },
  {
    id: 'gambit-velvet-vault',
    name: 'Velvet Vault Gambit FX',
    category: 'gambit-flair',
    filterGroup: 'cats-props',
    slotLabel: 'Gambit FX',
    rarity: 'Mythic Drop',
    dropCode: 'GAMBIT-01',
    priceUsdt: 11.0,
    tagline: 'Crimson-gold pact aura & obsidian pedestal skin for Gambit runs.',
    description:
      'Dresses Cat Gambit risk-reward moments in deep crimson tension pulses, brushed brass trim, and obsidian card aura effects.',
    accentHex: '#EF4444',
    secondaryHex: '#FBBF24',
    noPayToWinNote: 'Atmospheric tension flair only — Gambit odds stay 100% fair.',
    auraFx: {
      style: 'gambit-vault',
      primaryHex: '#EF4444',
      secondaryHex: '#FBBF24',
    },
  },
];

const VALID_CRYPTO_IDS = new Set<string>(CRYPTO_DROP_CATALOG.map((i) => i.id));

export const EMPTY_CRYPTO_LOADOUT: CryptoLoadout = {
  locationId: null,
  trailId: null,
  auraId: null,
  gambitFlairId: null,
};

export function isValidCryptoItemId(id: string): id is CryptoItemId {
  return VALID_CRYPTO_IDS.has(id);
}

export function getCryptoDropById(id: CryptoItemId | string | null | undefined): CryptoDropItem | null {
  if (!id) return null;
  return CRYPTO_DROP_CATALOG.find((item) => item.id === id) ?? null;
}

export function estimateTrxAmount(priceUsdt: number): number {
  return Math.round(priceUsdt * CRYPTO_WALLET_CONFIG.estimatedTrxPerUsdt * 10) / 10;
}

export function filterCryptoCatalog(tab: CryptoFilterTab): CryptoDropItem[] {
  if (tab === 'all') return CRYPTO_DROP_CATALOG;
  return CRYPTO_DROP_CATALOG.filter((item) => item.filterGroup === tab);
}

export function isValidTronTxid(txid: string): boolean {
  const trimmed = txid.trim();
  if (!trimmed) return true; // TXID is optional
  return /^[0-9a-fA-F]{16,64}$/.test(trimmed);
}

export function resolveEffectiveCryptoLoadout(progress: UserProgress): CryptoLoadout {
  const owned = new Set<CryptoItemId>(
    (progress.ownedCryptoItemIds ?? []).filter((id): id is CryptoItemId => isValidCryptoItemId(id))
  );
  const raw = progress.equippedCryptoLoadout;
  if (!raw) return { ...EMPTY_CRYPTO_LOADOUT };

  return {
    locationId: raw.locationId && owned.has(raw.locationId) ? raw.locationId : null,
    trailId: raw.trailId && owned.has(raw.trailId) ? raw.trailId : null,
    auraId: raw.auraId && owned.has(raw.auraId) ? raw.auraId : null,
    gambitFlairId:
      raw.gambitFlairId && owned.has(raw.gambitFlairId) ? raw.gambitFlairId : null,
  };
}

export function isCryptoItemEquipped(loadout: CryptoLoadout, itemId: CryptoItemId): boolean {
  return (
    loadout.locationId === itemId ||
    loadout.trailId === itemId ||
    loadout.auraId === itemId ||
    loadout.gambitFlairId === itemId
  );
}

export function applyEquipCryptoItem(
  loadout: CryptoLoadout,
  item: CryptoDropItem,
  mode: 'equip' | 'toggle' = 'toggle'
): CryptoLoadout {
  const next = { ...loadout };
  switch (item.category) {
    case 'location-bundles':
      next.locationId = mode === 'toggle' && next.locationId === item.id ? null : item.id;
      break;
    case 'trails-fx':
      next.trailId = mode === 'toggle' && next.trailId === item.id ? null : item.id;
      break;
    case 'accessories-auras':
      next.auraId = mode === 'toggle' && next.auraId === item.id ? null : item.id;
      break;
    case 'gambit-flair':
      next.gambitFlairId =
        mode === 'toggle' && next.gambitFlairId === item.id ? null : item.id;
      break;
  }
  return next;
}

export function unlockCryptoItemInProgress(
  prev: UserProgress,
  itemId: CryptoItemId,
  autoEquip = true
): { nextProgress: UserProgress; newlyUnlocked: boolean } {
  const item = getCryptoDropById(itemId);
  if (!item) {
    return { nextProgress: prev, newlyUnlocked: false };
  }

  const owned = new Set<CryptoItemId>(
    (prev.ownedCryptoItemIds ?? []).filter((id): id is CryptoItemId => isValidCryptoItemId(id))
  );
  const newlyUnlocked = !owned.has(itemId);
  owned.add(itemId);

  const currentLoadout = resolveEffectiveCryptoLoadout({
    ...prev,
    ownedCryptoItemIds: Array.from(owned),
  });
  const nextLoadout = autoEquip
    ? applyEquipCryptoItem(currentLoadout, item, 'equip')
    : currentLoadout;

  return {
    newlyUnlocked,
    nextProgress: {
      ...prev,
      ownedCryptoItemIds: Array.from(owned),
      equippedCryptoLoadout: nextLoadout,
    },
  };
}

export function toggleEquipCryptoItemInProgress(
  prev: UserProgress,
  itemId: CryptoItemId
): UserProgress {
  const item = getCryptoDropById(itemId);
  if (!item) return prev;
  const owned = new Set<CryptoItemId>(
    (prev.ownedCryptoItemIds ?? []).filter((id): id is CryptoItemId => isValidCryptoItemId(id))
  );
  if (!owned.has(itemId)) return prev;

  const currentLoadout = resolveEffectiveCryptoLoadout(prev);
  const nextLoadout = applyEquipCryptoItem(currentLoadout, item, 'toggle');

  return {
    ...prev,
    equippedCryptoLoadout: nextLoadout,
  };
}
