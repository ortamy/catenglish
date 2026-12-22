export type CryptoDropCategory =
  | 'location-bundles'
  | 'trails-fx'
  | 'accessories-auras'
  | 'gambit-flair';

export type CryptoFilterTab =
  | 'all'
  | 'location-bundles'
  | 'trails-fx'
  | 'cats-props';

export type CryptoItemId =
  | 'neon-rooftop-night'
  | 'cozy-rainy-study'
  | 'astral-cat-lounge'
  | 'starlight-pawprints'
  | 'ember-step'
  | 'glitch-ripple'
  | 'prism-dust'
  | 'aurora-halo-ring'
  | 'cyber-prism-satellites'
  | 'gambit-velvet-vault';

export type CryptoCheckoutState =
  | 'Ready'
  | 'Awaiting Transfer'
  | 'Confirming'
  | 'Unlocked';

export type CryptoVerificationStatus =
  | 'idle'
  | 'submitting'
  | 'confirmed'
  | 'unconfirmed_on_chain'
  | 'network_unavailable'
  | 'invalid_txid';

export interface CryptoLocationThemeSpec {
  skyHex: string;
  fogHex: string;
  floorHex: string;
  gridHex: string;
  keyLightHex: string;
  rimLightHex: string;
  accentPropStyle: 'neon' | 'rainy' | 'astral';
}

export interface CryptoTrailFxSpec {
  style: 'paw' | 'ember' | 'ripple' | 'prism';
  primaryHex: string;
  secondaryHex: string;
  glowHex: string;
}

export interface CryptoAuraSpec {
  style: 'halo' | 'satellites' | 'gambit-vault';
  primaryHex: string;
  secondaryHex: string;
}

export interface CryptoDropItem {
  id: CryptoItemId;
  name: string;
  category: CryptoDropCategory;
  filterGroup: Exclude<CryptoFilterTab, 'all'>;
  slotLabel: '3D Location' | 'Trail & FX' | 'Aura & Acc' | 'Gambit FX';
  rarity: 'Limited Vault' | 'Mythic Drop' | 'Edition 100';
  dropCode: string;
  priceUsdt: number;
  tagline: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
  noPayToWinNote: string;
  locationTheme?: CryptoLocationThemeSpec;
  trailFx?: CryptoTrailFxSpec;
  auraFx?: CryptoAuraSpec;
}

export interface CryptoLoadout {
  locationId: CryptoItemId | null;
  trailId: CryptoItemId | null;
  auraId: CryptoItemId | null;
  gambitFlairId: CryptoItemId | null;
}

export interface CryptoTrackingHooks {
  onCheckoutOpen?: (item: CryptoDropItem) => void;
  onAddressCopy?: (item: CryptoDropItem, address: string) => void;
  onQrScanIntent?: (item: CryptoDropItem, address: string) => void;
  onPaymentSubmitted?: (
    item: CryptoDropItem,
    payload: { txid?: string; simulated: boolean; verified?: boolean }
  ) => void;
}
