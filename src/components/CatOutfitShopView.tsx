import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Coins,
  Crown,
  Filter,
  Gift,
  Heart,
  Home,
  Lock,
  Package,
  RotateCcw,
  Search,
  Smile,
  Sparkles,
  Sun,
  Tag,
  ToyBrick,
  X,
} from 'lucide-react';
import { OWNER_ARCHITECT_ID } from '../engine/ownerArchitect';
import OwnerArchitectPreview3D from './OwnerArchitectPreview3D';
import type { ShopPreviewDescriptor } from '../three/shopInteractive3D';
import type { CatOutfitItem } from '../engine/catOutfitShopEngine';
import { isKidsRestrictedTrack } from '../engine/dashboardBannerEngine';
import { PromoBannerStack, PromoCountdownBar, useDailyPromoBanner } from './PromoBanner';
import {
  CAT_DECOR_CATALOG,
  CAT_EMOTE_CATALOG,
  CAT_STATE_CATALOG,
  CAT_TOY_CATALOG,
  CAT_WISH_CATALOG,
  CatNeedKind,
  computeCareStatus,
  LOST_TOY_STORY_REWARD_COINS,
  LOST_TOY_STORY_REWARD_XP,
  LostToyMicroStory,
  pickNextLostToyStory,
  resolveEquippedDecorIds,
  resolveOwnedDecorIds,
  resolveOwnedEmoteIds,
  resolveOwnedStateIds,
  resolveOwnedToyIds,
  resolveOwnedWishIds,
  STARTER_STATE_ID,
} from '../engine/catCareAndCatalogEngine';
import {
  CAT_OUTFIT_CATALOG,
  CAT_OUTFIT_SETS,
  CatOutfitSetId,
  CatOutfitSlot,
  getOutfitSetQuote,
  RARITY_META,
  RARITY_ORDER,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import type { OpenChestOutcome } from '../engine/progressEngine';
import {
  CRYPTO_DROP_CATALOG,
  estimateTrxAmount,
  isCryptoItemEquipped,
  isValidCryptoItemId,
  resolveEffectiveCryptoLoadout,
} from '../engine/cryptoStoreEngine';
import { PLATEGA_TARIFFS } from '../engine/plategaEngine';
import type {
  CryptoDropItem,
  CryptoItemId,
  CryptoLoadout,
  CryptoTrackingHooks,
} from '../types/cryptoStore';
import {
  CatDecorId,
  CatEmoteId,
  CatItemRarity,
  CatOutfitId,
  CatPersonaId,
  CatStateId,
  CatToyId,
  CatWishId,
  PendingMilestoneChest,
  UserProgress,
} from '../types/learning';
import { LinkedAccountSummary } from '../types/multiplayer';
import type { LegalDocTab } from '../types/platega';
import { useI18n } from '../context/I18nContext';
import { Interactive3DItemPreview } from './Interactive3DItemPreview';
import { PlategaTariffsSection } from './PlategaTariffsSection';
import { ShopPersonaSwitcher } from './ShopPersonaSwitcher';
import { TronCheckoutModal } from './TronCheckoutModal';
import {
  filterShopCryptoItems,
  filterShopDecor,
  filterShopEmotes,
  filterShopOutfits,
  filterShopPacks,
  filterShopSets,
  filterShopStates,
  filterShopToys,
  filterShopWishes,
  resolveCryptoRarityTier,
  ShopAvailabilityFilter,
  ShopCatalogCategory,
  ShopFilterCriteria,
  ShopRarityFilter,
  ShopSlotFilter,
  ShopSourceFilter,
  SLOT_LABELS,
} from '../engine/shopFilterEngine';
import { resolveShopAvailabilityStatus } from '../engine/shopUnlockEngine';
import { ShopComfortTierBadge, ShopPriceOrLockStatus } from './ShopUnlockStatusFooter';

const SLOT_FILTERS: {
  id: ShopSlotFilter;
  labelKey:
    | 'shop.filter.all'
    | 'shop.filter.head'
    | 'shop.filter.neck'
    | 'shop.filter.top'
    | 'shop.filter.paws'
    | 'shop.filter.back'
    | 'shop.filter.face';
}[] = [
  { id: 'all', labelKey: 'shop.filter.all' },
  { id: 'head', labelKey: 'shop.filter.head' },
  { id: 'neck', labelKey: 'shop.filter.neck' },
  { id: 'top', labelKey: 'shop.filter.top' },
  { id: 'paws', labelKey: 'shop.filter.paws' },
  { id: 'back', labelKey: 'shop.filter.back' },
  { id: 'face', labelKey: 'shop.filter.face' },
];

const ARCHITECT_SHOP_ITEM:CatOutfitItem={id:OWNER_ARCHITECT_ID,name:'Catenglish Architect',ruName:'Catenglish Architect',esName:'Catenglish Architect',slot:'top',rarity:'legendary',source:'starter',price:0,description:'Exclusive animated admin regalia',ruDescription:'Эксклюзивный анимированный костюм администратора',esDescription:'Traje animado exclusivo del administrador',accentHex:'#6ED3A7',keepsPinkBowVisible:false};
interface CatOutfitShopViewProps {
  progress: UserProgress;
  accountProgress?: UserProgress;
  ownerAccess?: {busy:boolean;equippedArchitect:boolean;onEquip:(descriptor:ShopPreviewDescriptor)=>void};
  linkedAccount?: LinkedAccountSummary | null;
  authToken?: string | null;
  playerId?: string;
  requestedSection?: {
    section: 'wardrobe' | 'rub' | 'crypto';
    nonce: number;
  } | null;
  previewCryptoLoadout?: CryptoLoadout | null;
  onChangePreviewCryptoLoadout?: React.Dispatch<React.SetStateAction<CryptoLoadout | null>>;
  onSelectPersona: (persona: CatPersonaId) => void;
  onPurchaseOrToggleOutfit: (outfitId: CatOutfitId) => {
    purchased: boolean;
    reason?: string;
  };
  onPurchaseOrToggleOutfitSet?: (setId: CatOutfitSetId) => {
    purchased: boolean;
    purchasedCount: number;
    coinsSpent: number;
    reason?: string;
  };
  onPurchaseOrToggleToy?: (toyId: CatToyId) => {
    purchased: boolean;
    equipped: boolean;
    reason?: string;
  };
  onPurchaseEmote?: (emoteId: CatEmoteId) => {
    purchased: boolean;
    reason?: string;
  };
  onPurchaseOrToggleDecor?: (decorId: CatDecorId) => {
    purchased: boolean;
    equipped: boolean;
    reason?: string;
  };
  onPurchaseOrToggleWish?: (wishId: CatWishId) => {
    purchased: boolean;
    activated: boolean;
    reason?: string;
  };
  onPurchaseOrToggleState?: (stateId: CatStateId) => {
    purchased: boolean;
    activated: boolean;
    reason?: string;
  };
  onPerformCatCareNeed?: (needKind: CatNeedKind) => {
    performed: boolean;
    cooldownRemainingMs: number;
    awardedXp: number;
    comfortScore: number;
  };
  onSolveLostToyStory?: (
    storyId: string,
    selectedOptionIndex: number
  ) => {
    correct: boolean;
    rewardClaimed: boolean;
    dailyCapReached: boolean;
    awardedXp: number;
    awardedCoins: number;
    nextStory: LostToyMicroStory;
  };
  onUnlockCryptoItem?: (
    itemId: CryptoItemId,
    meta: { txid?: string; simulated: boolean; verified?: boolean }
  ) => { newlyUnlocked: boolean };
  onToggleEquipCryptoItem?: (itemId: CryptoItemId) => void;
  onOpenPendingChest?: (pendingChestId: string) => OpenChestOutcome | void;
  onEquipOutfitImmediate?: (outfitId: CatOutfitId) => void;
  onClaimSocialCrateSuccess?: (payload: {
    postUrl: string;
    followedOfficialHandle: boolean;
    mysteryOutfitId?: CatOutfitId | null;
    rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null;
    bonusCoins?: number;
  }) => {
    claimed: boolean;
    error?: string;
    coinsAwarded: number;
  };
  onApplyReferralCode?: (
    code: string
  ) => Promise<{ ok: boolean; message: string }>;
  cryptoTrackingHooks?: CryptoTrackingHooks;
  onMeow?: () => void;
  onSpeak?: (text: string) => void;
  onBack?: () => void;
  onOpenAccountSync?: (prefillReferralCode?: string) => void;
  onOpenLegalDoc?: (tab: LegalDocTab) => void;
  onOpenInviteEarn?: () => void;
}

export const CatOutfitShopView: React.FC<CatOutfitShopViewProps> = ({
  progress,
  accountProgress=progress,
  ownerAccess,
  linkedAccount,
  playerId = 'guest',
  requestedSection,
  previewCryptoLoadout,
  onChangePreviewCryptoLoadout,
  onSelectPersona,
  onPurchaseOrToggleOutfit,
  onPurchaseOrToggleOutfitSet,
  onPurchaseOrToggleToy,
  onPurchaseEmote,
  onPurchaseOrToggleDecor,
  onPurchaseOrToggleWish,
  onPurchaseOrToggleState,
  onPerformCatCareNeed,
  onSolveLostToyStory,
  onUnlockCryptoItem,
  onToggleEquipCryptoItem,
  onOpenPendingChest,
  onEquipOutfitImmediate,
  cryptoTrackingHooks,
  onMeow,
  onSpeak,
  onBack,
  onOpenAccountSync,
  onOpenLegalDoc,
  onOpenInviteEarn,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const useRussianDescriptions =
    (locale === 'ru' || Boolean(progress.showRussian)) && !scaffolding.englishImmersionOnly;
  const useSpanishDescriptions = locale === 'es' && !scaffolding.englishImmersionOnly;

  const [feedback, setFeedback] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);
  const invitePlaqueBanner = useDailyPromoBanner('shop-invite-plaque');
  const freeVsPaidBanner = useDailyPromoBanner('shop-free-vs-paid');
  const isKidsTrackRestricted = isKidsRestrictedTrack({
    track: progress.track,
    learnerFor: progress.learnerFor,
  });

  // Search & Filter states (mirroring Lessons page pattern)
  const [catalogCategory, setCatalogCategory] = useState<ShopCatalogCategory>(
    requestedSection?.section === 'rub'
      ? 'packs'
      : requestedSection?.section === 'crypto'
        ? 'crypto'
        : 'all'
  );
  const [sourceFilter, setSourceFilter] = useState<ShopSourceFilter>('all');
  const [slotFilter, setSlotFilter] = useState<ShopSlotFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<ShopRarityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<ShopAvailabilityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Modals for Crypto TRON checkout, Milestone Chest Reward & Lost-Toy Detective mini-story
  const [cryptoCheckoutItem, setCryptoCheckoutItem] = useState<CryptoDropItem | null>(null);
  const [shopChestPopup, setShopChestPopup] = useState<{
    chest: PendingMilestoneChest;
    outcome: OpenChestOutcome;
  } | null>(null);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [storyFeedback, setStoryFeedback] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);

  useEffect(() => {
    if (!requestedSection?.section) return;
    if (requestedSection.section === 'rub') {
      setCatalogCategory('packs');
      setSourceFilter('all');
      setSlotFilter('all');
    } else if (requestedSection.section === 'crypto') {
      setCatalogCategory('crypto');
      setSourceFilter('all');
      setSlotFilter('all');
    } else {
      setCatalogCategory('all');
      setSourceFilter('all');
    }
  }, [requestedSection?.nonce, requestedSection?.section]);

  useEffect(() => {
    if (!filtersOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(event.target as Node)
      ) {
        setFiltersOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFiltersOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [filtersOpen]);

  const coins = progress.coins ?? 60;
  const activePersona = progress.activeCatPersona ?? 'classic';
  const ownedOutfitSet = useMemo(() => {
    const s = new Set<CatOutfitId>(progress.ownedOutfitIds ?? []);
    if(ownerAccess)s.add(OWNER_ARCHITECT_ID);
    if (progress.professorAccessories) {
      s.add('professor-set');
    }
    return s;
  }, [progress.ownedOutfitIds, progress.professorAccessories, ownerAccess]);

  const effectiveEquipped = resolveEffectiveEquippedOutfits(progress);
  const equippedOutfitSet = useMemo(() => new Set<CatOutfitId>(ownerAccess?.equippedArchitect?[OWNER_ARCHITECT_ID]:effectiveEquipped), [effectiveEquipped,ownerAccess?.equippedArchitect]);

  const ownedToyIds = useMemo(() => resolveOwnedToyIds(progress), [progress.ownedToyIds]);
  const ownedEmoteIds = useMemo(() => resolveOwnedEmoteIds(progress), [progress.ownedEmoteIds]);
  const ownedDecorIds = useMemo(() => resolveOwnedDecorIds(progress), [progress.ownedDecorIds]);
  const equippedDecorIds = useMemo(
    () => resolveEquippedDecorIds(progress),
    [progress.ownedDecorIds, progress.equippedDecorIds]
  );
  const ownedWishIds = useMemo(() => resolveOwnedWishIds(progress), [progress.ownedWishIds]);
  const activeWishId =
    progress.activeWishId && ownedWishIds.includes(progress.activeWishId)
      ? progress.activeWishId
      : null;
  const ownedStateIds = useMemo(() => resolveOwnedStateIds(progress), [progress.ownedStateIds]);
  const activeStateId =
    progress.activeStateId && ownedStateIds.includes(progress.activeStateId)
      ? progress.activeStateId
      : STARTER_STATE_ID;

  const careStatus = useMemo(() => computeCareStatus(accountProgress), [accountProgress]);
  const activeStory = useMemo(
    () => pickNextLostToyStory(careStatus.care),
    [careStatus.care]
  );

  const ownedCryptoSet = useMemo(
    () =>
      new Set<CryptoItemId>(
        (progress.ownedCryptoItemIds ?? []).filter((id): id is CryptoItemId =>
          isValidCryptoItemId(id)
        )
      ),
    [progress.ownedCryptoItemIds]
  );

  const effectiveCryptoLoadout = useMemo(
    () => resolveEffectiveCryptoLoadout(progress),
    [progress]
  );

  const wiredCryptoHooks: CryptoTrackingHooks = useMemo(
    () => ({
      onCheckoutOpen: (item) => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('catenglish:crypto_checkout_open', {
              detail: { itemId: item.id, priceUsdt: item.priceUsdt },
            })
          );
        }
        cryptoTrackingHooks?.onCheckoutOpen?.(item);
      },
      onAddressCopy: (item, address) => {
        cryptoTrackingHooks?.onAddressCopy?.(item, address);
      },
      onQrScanIntent: (item, address) => {
        cryptoTrackingHooks?.onQrScanIntent?.(item, address);
      },
      onPaymentSubmitted: (item, payload) => {
        cryptoTrackingHooks?.onPaymentSubmitted?.(item, payload);
      },
    }),
    [cryptoTrackingHooks]
  );

  const setNameById = useMemo(() => {
    const map = new Map<CatOutfitSetId, string>();
    for (const s of CAT_OUTFIT_SETS) {
      map.set(s.id, s.name);
    }
    return map;
  }, []);

  const pendingMilestoneChests = useMemo(
    () => progress.meowlandProgress?.pendingMilestoneChests ?? [],
    [progress.meowlandProgress?.pendingMilestoneChests]
  );

  const filterCriteria = useMemo<ShopFilterCriteria>(
    () => ({
      catalogCategory,
      sourceFilter,
      slotFilter,
      rarityFilter,
      statusFilter,
      searchQuery,
    }),
    [catalogCategory, sourceFilter, slotFilter, rarityFilter, statusFilter, searchQuery]
  );

  const filteredOutfits = useMemo(
    () =>
      filterShopOutfits({
        catalog: ownerAccess?[ARCHITECT_SHOP_ITEM,...CAT_OUTFIT_CATALOG]:CAT_OUTFIT_CATALOG,
        criteria: filterCriteria,
        ownedOutfitSet,
        progress,
      }),
    [filterCriteria, ownedOutfitSet, progress,ownerAccess]
  );

  const setQuotes = useMemo(
    () =>
      CAT_OUTFIT_SETS.map((s) => getOutfitSetQuote(progress, s.id)).filter(
        (q): q is NonNullable<typeof q> => Boolean(q)
      ),
    [progress]
  );

  const filteredSetQuotes = useMemo(
    () =>
      filterShopSets({
        quotes: setQuotes,
        criteria: filterCriteria,
        progress,
      }),
    [setQuotes, filterCriteria, progress]
  );

  const filteredToys = useMemo(
    () =>
      filterShopToys({
        catalog: CAT_TOY_CATALOG,
        criteria: filterCriteria,
        ownedToyIds,
        progress,
      }),
    [filterCriteria, ownedToyIds, progress]
  );

  const filteredEmotes = useMemo(
    () =>
      filterShopEmotes({
        catalog: CAT_EMOTE_CATALOG,
        criteria: filterCriteria,
        ownedEmoteIds,
        progress,
      }),
    [filterCriteria, ownedEmoteIds, progress]
  );

  const filteredWishes = useMemo(
    () =>
      filterShopWishes({
        catalog: CAT_WISH_CATALOG,
        criteria: filterCriteria,
        ownedWishIds,
        progress,
      }),
    [filterCriteria, ownedWishIds, progress]
  );

  const filteredStates = useMemo(
    () =>
      filterShopStates({
        catalog: CAT_STATE_CATALOG,
        criteria: filterCriteria,
        ownedStateIds,
        progress,
      }),
    [filterCriteria, ownedStateIds, progress]
  );

  const filteredDecor = useMemo(
    () =>
      filterShopDecor({
        catalog: CAT_DECOR_CATALOG,
        criteria: filterCriteria,
        ownedDecorIds,
        progress,
      }),
    [filterCriteria, ownedDecorIds, progress]
  );

  const filteredCryptoItems = useMemo(
    () =>
      filterShopCryptoItems({
        catalog: CRYPTO_DROP_CATALOG,
        criteria: filterCriteria,
        ownedCryptoSet,
      }),
    [filterCriteria, ownedCryptoSet]
  );

  const filteredPacks = useMemo(
    () =>
      filterShopPacks({
        tariffs: PLATEGA_TARIFFS,
        criteria: filterCriteria,
      }),
    [filterCriteria]
  );

  const totalCatalogCount =
    CAT_OUTFIT_CATALOG.length +
    CAT_TOY_CATALOG.length +
    CAT_EMOTE_CATALOG.length +
    CAT_WISH_CATALOG.length +
    CAT_STATE_CATALOG.length +
    CAT_DECOR_CATALOG.length +
    CRYPTO_DROP_CATALOG.length +
    PLATEGA_TARIFFS.length;

  const activeFilterCount =
    (catalogCategory !== 'all' ? 1 : 0) +
    (sourceFilter !== 'all' ? 1 : 0) +
    (slotFilter !== 'all' ? 1 : 0) +
    (rarityFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);

  const totalMatchingItems =
    filteredOutfits.length +
    filteredToys.length +
    filteredEmotes.length +
    filteredWishes.length +
    filteredStates.length +
    filteredDecor.length +
    filteredCryptoItems.length +
    filteredPacks.length +
    filteredSetQuotes.length;

  const clearAllFilters = () => {
    setSearchQuery('');
    setCatalogCategory('all');
    setSourceFilter('all');
    setSlotFilter('all');
    setRarityFilter('all');
    setStatusFilter('all');
  };

  const renderLocalizedName = (spec: {
    name: string;
    ruName?: string;
    esName?: string;
  }) => {
    if (locale === 'es' && spec.esName) return spec.esName;
    if (useRussianDescriptions && spec.ruName) return spec.ruName;
    return spec.name;
  };

  const renderLocalizedDesc = (spec: {
    description: string;
    ruDescription: string;
    esDescription?: string;
  }) => {
    if (useRussianDescriptions) return spec.ruDescription;
    if (useSpanishDescriptions && spec.esDescription) return spec.esDescription;
    return spec.description;
  };

  const renderRarityBadge = (rarity: CatItemRarity, testId?: string) => {
    const meta = RARITY_META[rarity];
    return (
      <span
        data-testid={testId}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
      >
        {rarity === 'legendary' ? (
          <Crown className="w-2.5 h-2.5 shrink-0" />
        ) : (
          <Sparkles className="w-2.5 h-2.5 shrink-0" />
        )}
        {t(meta.labelKey)}
      </span>
    );
  };

  return (
    <div data-testid="cat-outfit-shop-view" className="w-full space-y-5">
      {ownerAccess&&<div data-testid="owner-unified-access" role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 p-3 text-xs font-semibold">
        <Crown size={16} className="shrink-0"/> ADMIN ∞ · {ownerAccess.busy?(locale==='ru'?'Сохранение…':locale==='es'?'Guardando…':'Saving…'):(locale==='ru'?'Все предметы доступны. Экипировка без списаний.':locale==='es'?'Todos los objetos disponibles. Equipa sin cargos.':'All items available. Equip without charges.')}
      </div>}
      {/* Decluttered Full-Width Page Header (Buttons inline with title/subtitle on sm+, stacked below on <sm) */}
      <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('shop.title')}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
            {t('shop.subtitle')}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] sm:pt-0 sm:border-t-0 flex items-center justify-end gap-2 shrink-0 flex-nowrap">
          {onOpenAccountSync && (
            <button
              type="button"
              data-testid="shop-save-account-btn"
              onClick={() => onOpenAccountSync()}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                linkedAccount
                  ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)]'
              }`}
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{linkedAccount ? t('shop.purchasesSynced') : t('shop.savePurchases')}</span>
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{t('common.back')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Top Promo & Info Banners (close button, 30s bar, next-day cooldown) */}
      <PromoBannerStack testId="shop-top-banners">
        {onOpenInviteEarn && !isKidsTrackRestricted && invitePlaqueBanner.visible && (
          <div
            data-testid="shop-invite-link-plaque"
            className="relative overflow-hidden rounded-2xl border border-amber-200/80 dark:border-amber-600/45 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/70 dark:bg-none dark:bg-[#161e24] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 pr-10 sm:pr-0 min-w-0">
              <Gift className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('shop.inviteLinkTitle')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
                  {t('shop.inviteLinkDesc')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                data-testid="shop-open-invite-btn"
                onClick={onOpenInviteEarn}
                className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <span>{t('shop.inviteLinkCta')}</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-300" />
              </button>
              <button
                type="button"
                data-testid="shop-dismiss-invite-plaque-btn"
                onClick={invitePlaqueBanner.dismiss}
                aria-label={t('common.close')}
                title={t('common.close')}
                className="absolute top-2.5 right-2.5 sm:static h-10 w-10 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <PromoCountdownBar
              bannerId="shop-invite-plaque"
              onComplete={invitePlaqueBanner.dismiss}
              reducedMotion={progress.reducedMotion}
              fillClassName="bg-amber-500 dark:bg-amber-400"
            />
          </div>
        )}

        {freeVsPaidBanner.visible && (
          <section
            data-testid="shop-free-vs-paid-card"
            aria-label={t('shop.freeVsPaid.title')}
            className="relative overflow-hidden rounded-2xl border border-emerald-200/90 dark:border-white/10 bg-white dark:bg-[#161e24] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 min-w-0 flex-1 pr-2">
                <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('shop.freeVsPaid.title')}
                </h2>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.freeVsPaid.subtitle')}
                </p>
              </div>
              <button
                type="button"
                data-testid="shop-dismiss-free-vs-paid-btn"
                onClick={freeVsPaidBanner.dismiss}
                aria-label={t('common.close')}
                title={t('common.close')}
                className="h-9 w-9 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-600/45 bg-emerald-50/50 dark:bg-[#122420] p-3.5 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  {t('shop.freeVsPaid.freeHeading')}
                </p>
                <ul className="space-y-1 text-xs text-slate-800 dark:text-[var(--text-primary)]">
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{t('shop.freeVsPaid.free1')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{t('shop.freeVsPaid.free2')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{t('shop.freeVsPaid.free3')}</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3.5 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[var(--text-secondary)]">
                  {t('shop.freeVsPaid.paidHeading')}
                </p>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-[var(--text-secondary)]">
                  <li className="flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{t('shop.freeVsPaid.paid1')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{t('shop.freeVsPaid.paid2')}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{t('shop.freeVsPaid.paid3')}</span>
                  </li>
                </ul>
              </div>
            </div>

            <PromoCountdownBar
              bannerId="shop-free-vs-paid"
              onComplete={freeVsPaidBanner.dismiss}
              reducedMotion={progress.reducedMotion}
            />
          </section>
        )}
      </PromoBannerStack>

      {/* Companion Persona Switcher (Classic Cat / Pink Teacher Cat) */}
      <ShopPersonaSwitcher
        activePersona={activePersona}
        onSelectPersona={persona=>ownerAccess?ownerAccess.onEquip({kind:'persona',id:persona}):onSelectPersona(persona)}
        onPersonaChanged={(nextPersona) => {
          if(ownerAccess)return;
          onMeow?.();
          setFeedback({
            message:
              nextPersona === 'pink-teacher'
                ? t('shop.persona.pinkTeacherName')
                : t('shop.persona.classicName'),
            tone: 'success',
          });
        }}
      />

      {/* Full-Width Catalog Flow */}
      <section className="w-full space-y-5">
          {feedback && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold ${
                feedback.tone === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-300'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* Search & Filter Toolbar (Mirrors Lessons UX Pattern) */}
          <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-4 space-y-3">
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <label htmlFor="shop-search-input" className="sr-only">
                  {t('shop.searchPlaceholder')}
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="shop-search-input"
                  data-testid="shop-search-input"
                  type="text"
                  inputMode="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('shop.searchPlaceholder')}
                  className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] focus:bg-white dark:focus:bg-[var(--surface-card)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    data-testid="shop-search-clear-btn"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label={t('common.clear')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-200/60"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filter Popover Button */}
              <div ref={filterPopoverRef} className="sm:relative shrink-0">
                <button
                  type="button"
                  data-testid="shop-filter-toggle-btn"
                  aria-expanded={filtersOpen}
                  aria-controls="shop-filters-popover"
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  className={`w-full sm:w-auto min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                    filtersOpen || activeFilterCount > 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <Filter className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('shop.filter.button')}</span>
                  {activeFilterCount > 0 && (
                    <span
                      data-testid="shop-filter-badge"
                      className="min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-700 text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center"
                    >
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {filtersOpen && (
                  <div
                    id="shop-filters-popover"
                    data-testid="shop-filters-panel"
                    role="region"
                    aria-label={t('shop.filter.title')}
                    className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-auto sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[480px] max-h-[72dvh] overflow-y-auto z-50 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl sm:shadow-xl p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-[var(--border-subtle)]">
                      <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                          {t('shop.filter.title')}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {activeFilterCount > 0 && (
                          <button
                            type="button"
                            data-testid="shop-popover-clear-btn"
                            onClick={clearAllFilters}
                            className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>{t('shop.filter.clear')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setFiltersOpen(false)}
                          aria-label="Close filters"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Currency / Source Filter */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('shop.filter.sourceLabel')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'all', label: t('shop.source.all') },
                            { id: 'coins', label: t('shop.source.coins') },
                            { id: 'crypto', label: t('shop.source.crypto') },
                          ] as { id: ShopSourceFilter; label: string }[]
                        ).map((src) => (
                          <button
                            key={src.id}
                            type="button"
                            data-testid={`shop-source-filter-${src.id}`}
                            aria-pressed={sourceFilter === src.id}
                            onClick={() => {
                              setSourceFilter(src.id);
                              if (src.id === 'crypto') {
                                setCatalogCategory('crypto');
                                setSlotFilter('all');
                              } else if (src.id === 'coins' && catalogCategory === 'crypto') {
                                setCatalogCategory('all');
                              }
                            }}
                            className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                              sourceFilter === src.id
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:border-slate-300'
                            }`}
                          >
                            {src.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Catalog Type */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('shop.filter.catalogType')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'all', label: t('shop.category.all', { count: totalCatalogCount }) },
                            { id: 'outfits', label: t('shop.category.outfits', { count: CAT_OUTFIT_CATALOG.length }) },
                            { id: 'sets', label: t('shop.category.sets', { count: CAT_OUTFIT_SETS.length }) },
                            { id: 'packs', label: t('shop.category.packs', { count: PLATEGA_TARIFFS.length }) },
                            { id: 'toys', label: t('shop.category.toys', { count: CAT_TOY_CATALOG.length }) },
                            { id: 'emotes', label: t('shop.category.emotes', { count: CAT_EMOTE_CATALOG.length }) },
                            { id: 'wishes', label: t('shop.category.wishes', { count: CAT_WISH_CATALOG.length }) },
                            { id: 'states', label: t('shop.category.states', { count: CAT_STATE_CATALOG.length }) },
                            { id: 'decor', label: t('shop.category.decor', { count: CAT_DECOR_CATALOG.length }) },
                            { id: 'crypto', label: t('shop.category.crypto', { count: CRYPTO_DROP_CATALOG.length }) },
                          ] as { id: ShopCatalogCategory; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`shop-category-filter-${opt.id}`}
                            aria-pressed={catalogCategory === opt.id}
                            onClick={() => {
                              setCatalogCategory(opt.id);
                              if (opt.id !== 'all') {
                                setSourceFilter('all');
                              }
                              if (opt.id !== 'all' && opt.id !== 'outfits') {
                                setSlotFilter('all');
                              }
                            }}
                            className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                              catalogCategory === opt.id
                                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:border-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Garment Type */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('shop.filter.garmentSlot')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {SLOT_FILTERS.map((f) => {
                          const active = slotFilter === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              data-testid={`shop-filter-${f.id}`}
                              aria-pressed={active}
                              onClick={() => {
                                setSlotFilter(f.id);
                                if (f.id !== 'all') {
                                  setSourceFilter('all');
                                  if (catalogCategory !== 'all' && catalogCategory !== 'outfits') {
                                    setCatalogCategory('outfits');
                                  }
                                }
                              }}
                              className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                                active
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:border-slate-300'
                              }`}
                            >
                              {t(f.labelKey)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Rarity Tier (Works across all catalogs) */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('shop.filter.rarityLabel')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(['all', ...RARITY_ORDER] as ShopRarityFilter[]).map((r) => {
                          const active = rarityFilter === r;
                          const label =
                            r === 'all' ? t('rarity.all') : t(RARITY_META[r].labelKey);
                          return (
                            <button
                              key={r}
                              type="button"
                              data-testid={`shop-rarity-filter-${r}`}
                              aria-pressed={active}
                              onClick={() => {
                                setRarityFilter(r);
                              }}
                              className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                                active
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : r === 'all'
                                    ? 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:border-slate-300'
                                    : RARITY_META[r].badgeClass
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Availability Status */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('shop.filter.statusLabel')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'all', label: t('shop.status.all') },
                            { id: 'unlocked', label: t('shop.status.unlocked') },
                            { id: 'locked-quest', label: t('shop.status.lockedQuest') },
                            { id: 'affordable', label: t('shop.status.affordable') },
                            { id: 'owned', label: t('shop.status.owned') },
                            { id: 'unowned', label: t('shop.status.unowned') },
                          ] as { id: ShopAvailabilityFilter; label: string }[]
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            data-testid={`shop-status-filter-${st.id}`}
                            aria-pressed={statusFilter === st.id}
                            onClick={() => setStatusFilter(st.id)}
                            className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                              statusFilter === st.id
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:border-slate-300'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] flex justify-end">
                      <button
                        type="button"
                        onClick={() => setFiltersOpen(false)}
                        className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Unified Category Tabs (Sets, Packs & Crypto inside category tabs) */}
            <div
              role="tablist"
              aria-label={t('shop.filter.catalogType')}
              className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-x-auto no-scrollbar"
            >
              {(
                [
                  { id: 'all', label: t('shop.category.all', { count: totalCatalogCount }) },
                  { id: 'outfits', label: t('shop.category.outfits', { count: CAT_OUTFIT_CATALOG.length }) },
                  { id: 'sets', label: t('shop.category.sets', { count: CAT_OUTFIT_SETS.length }) },
                  { id: 'packs', label: t('shop.category.packs', { count: PLATEGA_TARIFFS.length }) },
                  { id: 'toys', label: t('shop.category.toys', { count: CAT_TOY_CATALOG.length }) },
                  { id: 'emotes', label: t('shop.category.emotes', { count: CAT_EMOTE_CATALOG.length }) },
                  { id: 'wishes', label: t('shop.category.wishes', { count: CAT_WISH_CATALOG.length }) },
                  { id: 'states', label: t('shop.category.states', { count: CAT_STATE_CATALOG.length }) },
                  { id: 'decor', label: t('shop.category.decor', { count: CAT_DECOR_CATALOG.length }) },
                  { id: 'crypto', label: t('shop.category.crypto', { count: CRYPTO_DROP_CATALOG.length }) },
                ] as { id: ShopCatalogCategory; label: string }[]
              ).map((tab) => {
                const active = catalogCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`shop-cat-tab-${tab.id}`}
                    onClick={() => {
                      setCatalogCategory(tab.id);
                      if (tab.id !== 'all') {
                        setSourceFilter('all');
                      }
                      if (tab.id !== 'all' && tab.id !== 'outfits') {
                        setSlotFilter('all');
                      }
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                        : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pending Milestone Treasure Chests (Earned from Curriculum Blocks & Streaks) */}
          {pendingMilestoneChests.length > 0 && onOpenPendingChest && (
            <div
              data-testid="shop-pending-chests-section"
              className="rounded-2xl border border-amber-300/90 dark:border-amber-600/45 bg-gradient-to-r from-amber-50/80 via-white to-purple-50/70 dark:bg-none dark:bg-[#161e24] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-amber-600 shrink-0" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-[var(--text-primary)]">
                      {t('shop.pendingChestsTitle', { count: pendingMilestoneChests.length })}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
                    {t('shop.pendingChestsDesc')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {pendingMilestoneChests.map((chest) => {
                  const chestMeta = RARITY_META[chest.kind];
                  const chestLabel = chest.sourceLabel;
                  return (
                    <div
                      key={chest.id}
                      data-testid={`shop-pending-chest-${chest.id}`}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${chestMeta.cardFrameClass}`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${chestMeta.badgeClass}`}
                        >
                          <Sparkles className="w-3 h-3 shrink-0" />
                          {t(chestMeta.labelKey)}
                        </span>
                        <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate mt-1">
                          {chestLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid={`shop-open-chest-btn-${chest.id}`}
                        onClick={() => {
                          const res = onOpenPendingChest(chest.id);
                          if (res && res.opened && res.roll) {
                            onMeow?.();
                            setShopChestPopup({ chest, outcome: res });
                            setFeedback({
                              message: t('chest.worldBanner', {
                                coins: res.awardedCoins,
                                item: res.roll.item.name,
                              }),
                              tone: 'success',
                            });
                          }
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {t('shop.openBtn')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sets Grid (shown only when Sets category is selected; duplicate top strip removed) */}
          {catalogCategory === 'sets' && filteredSetQuotes.length > 0 && (
            <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-4">
              <div className="min-w-0">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.curatedSets', { count: filteredSetQuotes.length })}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">{t('shop.curatedSetsDesc')}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {filteredSetQuotes.map((quote) => {
                  const {
                    set,
                    items,
                    isFullyOwned,
                    isFullyEquipped,
                    missingIds,
                    purchasableMissingIds,
                    blockedMissingIds,
                    missingBundlePrice,
                    missingRetailPrice,
                    savings,
                  } = quote;
                  const canAffordSet = coins >= missingBundlePrice;
                  const canBuyRemainingShop =
                    purchasableMissingIds.length > 0 && missingBundlePrice > 0 && canAffordSet;

                  return (
                    <div
                      key={set.id}
                      data-testid={`shop-outfit-set-${set.id}`}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        isFullyEquipped
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#161e24]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-3.5">
                        <div className="sm:w-36 h-36 sm:h-auto rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e4ede7] via-[#eef4f0] to-[#d9e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] shrink-0 overflow-hidden relative">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'set', id: set.id }}
                            persona={activePersona}
                            accentHex={set.accentHex}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-set-3d-preview-${set.id}`}
                            ariaLabel={`${set.name} 3D set`}
                          />
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                                {locale === 'es'
                                  ? set.esName ?? set.name
                                  : useRussianDescriptions
                                    ? set.ruName ?? set.name
                                    : set.name}
                              </h3>
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                                <Tag className="w-3.5 h-3.5 shrink-0" />
                                {items.length} · -{set.discountPercent}%
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5 leading-relaxed">
                              {locale === 'es'
                                ? set.esSubtitle ?? set.subtitle
                                : useRussianDescriptions
                                  ? set.ruSubtitle
                                  : set.subtitle}
                            </p>

                            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                              {items.map((piece) => {
                                const pieceOwned = ownedOutfitSet.has(piece.id);
                                const pieceEquipped = equippedOutfitSet.has(piece.id);
                                const pieceLabel =
                                  locale === 'es'
                                    ? piece.esName ?? piece.name
                                    : useRussianDescriptions
                                      ? piece.ruName ?? piece.name
                                      : piece.name;
                                return (
                                  <span
                                    key={piece.id}
                                    data-testid={`shop-set-piece-chip-${set.id}-${piece.id}`}
                                    className={`inline-flex items-center gap-1 font-medium ${
                                      pieceEquipped
                                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                        : pieceOwned
                                          ? 'text-slate-800 dark:text-[var(--text-primary)]'
                                          : 'text-slate-500 dark:text-[var(--text-muted)]'
                                    }`}
                                  >
                                    <span>{pieceOwned ? '✓' : '·'}</span>
                                    <span>{pieceLabel}</span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2 min-w-0 flex-wrap tabular-nums">
                              {isFullyOwned ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  {t('shop.unlocked')} ({items.length})
                                </span>
                              ) : purchasableMissingIds.length === 0 ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0">
                                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  {t('shop.unlockViaPlay')} ({missingIds.length})
                                </span>
                              ) : (
                                <>
                                  <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0">
                                    <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    {missingBundlePrice} Coins
                                  </span>
                                  {savings > 0 && (
                                    <span className="text-xs text-slate-400 dark:text-[var(--text-subtle)] line-through whitespace-nowrap shrink-0">
                                      {missingRetailPrice}
                                    </span>
                                  )}
                                  <span className="text-xs text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap shrink-0">
                                    {blockedMissingIds.length > 0
                                      ? `(${t('shop.setShopOnlyHint', { count: purchasableMissingIds.length })})`
                                      : `(${missingIds.length} left)`}
                                  </span>
                                </>
                              )}
                            </div>

                            {onPurchaseOrToggleOutfitSet && (
                              <button
                                type="button"
                                data-testid={`shop-set-action-btn-${set.id}`}
                                disabled={ownerAccess?.busy||(!isFullyOwned && !canBuyRemainingShop)}
                                onClick={() => {
                                  if(ownerAccess){ownerAccess.onEquip({kind:'set',id:set.id});return;}
                                  const res = onPurchaseOrToggleOutfitSet(set.id);
                                  if (res.purchased) {
                                    onMeow?.();
                                    setFeedback({
                                      message: `Unlocked & equipped ${set.name} (${res.purchasedCount} pieces for ${res.coinsSpent} Coins)!`,
                                      tone: 'success',
                                    });
                                  } else if (res.reason && res.reason !== 'Already owned.') {
                                    setFeedback({
                                      message: res.reason,
                                      tone: 'warning',
                                    });
                                  } else {
                                    setFeedback({
                                      message: isFullyEquipped
                                        ? `Removed ${set.name}.`
                                        : `Equipped full ${set.name}!`,
                                      tone: 'success',
                                    });
                                  }
                                }}
                                className={`min-h-[40px] sm:min-h-[36px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                                  isFullyEquipped
                                    ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                                    : isFullyOwned
                                      ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                      : canBuyRemainingShop
                                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                                }`}
                              >
                                {isFullyEquipped
                                  ? t('shop.setEquipped')
                                  : isFullyOwned
                                    ? t('shop.equipSet')
                                    : purchasableMissingIds.length === 0
                                      ? t('shop.lockedBtn')
                                      : t('shop.buySet')}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty Search / Filter State */}
          {totalMatchingItems === 0 && (
            <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                {t('shop.emptyResults')}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('shop.resetFilters')}</span>
              </button>
            </div>
          )}

          {/* Modular Wardrobe Pieces Full-Width Grid */}
          {filteredOutfits.length > 0 && (
            <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="min-w-0">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
                    {t('shop.modularPieces', { count: filteredOutfits.length })}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                    {t('shop.modularPiecesDesc')}
                  </p>
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                  {(['all', ...RARITY_ORDER] as ShopRarityFilter[]).map((r) => {
                    const active = rarityFilter === r;
                    const label =
                      r === 'all' ? t('rarity.all') : t(RARITY_META[r].labelKey);
                    return (
                      <button
                        key={r}
                        type="button"
                        data-testid={`shop-wardrobe-rarity-${r}`}
                        aria-pressed={active}
                        onClick={() => setRarityFilter(r)}
                        className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : r === 'all'
                              ? 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-100'
                              : RARITY_META[r].badgeClass
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredOutfits.map((item) => {
                  const isOwned = ownedOutfitSet.has(item.id);
                  const isEquipped = equippedOutfitSet.has(item.id);
                  const availability = resolveShopAvailabilityStatus({
                    progress,
                    isOwned,
                    source: item.source,
                    price: item.price,
                    unlockCondition: item.unlockCondition,
                  });
                  const canClaimFree =
                    !isOwned &&
                    availability.status === 'unlocked' &&
                    !availability.canBuyWithCoins;
                  const canBuy = availability.canAfford;
                  const canTrigger = isOwned || canBuy || canClaimFree;
                  const parentSetName = item.setId ? setNameById.get(item.setId) : null;
                  const rarityMeta = RARITY_META[item.rarity];
                  const cardLocale = locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en';

                  return (
                    <div
                      key={item.id}
                      data-testid={`shop-outfit-${item.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        isEquipped
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : rarityMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-44 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          {item.id===OWNER_ARCHITECT_ID&&ownerAccess?<OwnerArchitectPreview3D persona={activePersona} reducedMotion={progress.reducedMotion} staticSceneMode={progress.staticSceneMode}/>:<Interactive3DItemPreview
                            descriptor={{ kind: 'outfit', id: item.id }}
                            accentHex={item.accentHex}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-item-3d-preview-${item.id}`}
                            fallbackTestId={`shop-item-3d-preview-fallback-${item.id}`}
                            ariaLabel={`${item.name} 3D model`}
                          />}
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            <span
                              data-testid={`shop-outfit-rarity-${item.id}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${rarityMeta.badgeClass}`}
                            >
                              {item.rarity === 'legendary' ? (
                                <Crown className="w-2.5 h-2.5 shrink-0" />
                              ) : (
                                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                              )}
                              {t(rarityMeta.labelKey)}
                            </span>
                            <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] truncate">
                              {SLOT_LABELS[item.slot]}
                              {parentSetName ? ` · ${parentSetName}` : ''}
                            </p>
                          </div>

                          <div className="flex items-start justify-between gap-2 mt-0.5">
                            <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                              {locale === 'es'
                                ? item.esName ?? item.name
                                : useRussianDescriptions
                                  ? item.ruName ?? item.name
                                  : item.name}
                            </p>
                            <span
                              className="w-3 h-3 rounded-full shrink-0 mt-1 border border-slate-300 dark:border-[var(--border-strong)]"
                              style={{ backgroundColor: item.accentHex }}
                            />
                          </div>
                          {activePersona === 'pink-teacher' && item.keepsPinkBowVisible && (
                            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                              Keeps Pink Cat’s ear bow visible
                            </p>
                          )}
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {locale === 'es'
                              ? item.esDescription ?? item.description
                              : useRussianDescriptions
                                ? item.ruDescription
                                : item.description}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <ShopPriceOrLockStatus
                          isOwned={isOwned}
                          source={item.source}
                          price={item.price}
                          availability={availability}
                          unlockCondition={item.unlockCondition}
                          locale={cardLocale}
                          testIdPrefix="shop-outfit"
                          itemId={item.id}
                          unlockedLabel={t('shop.unlocked')}
                          readyLabel={t('shop.readyToClaim')}
                          chestHintLabel={t('shop.unlockChestHint')}
                        />

                        <button
                          type="button"
                          data-testid={`shop-outfit-btn-${item.id}`}
                          disabled={ownerAccess?.busy||!canTrigger}
                          onClick={() => {
                            if(ownerAccess){ownerAccess.onEquip({kind:'outfit',id:item.id});return;}
                            const res = onPurchaseOrToggleOutfit(item.id);
                            if (res.purchased) {
                              onMeow?.();
                              setFeedback({
                                message: `Unlocked and equipped ${item.name}!`,
                                tone: 'success',
                              });
                            } else if (res.reason && res.reason !== 'Already owned.') {
                              setFeedback({ message: res.reason, tone: 'warning' });
                            } else {
                              setFeedback({
                                message: isEquipped
                                  ? `Removed ${item.name}.`
                                  : `Equipped ${item.name}!`,
                                tone: 'success',
                              });
                            }
                          }}
                          className={`min-h-[40px] sm:min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                            isEquipped
                              ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                              : isOwned
                                ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                : canBuy || canClaimFree
                                  ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                  : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                          }`}
                        >
                          {isEquipped
                            ? t('shop.equipped')
                            : isOwned
                              ? t('shop.equip')
                              : canClaimFree
                                ? t('shop.claim')
                                : availability.status === 'locked-quest'
                                  ? t('shop.lockedBtn')
                                  : availability.status === 'chest-only'
                                    ? t('shop.chestBtn')
                                    : t('shop.buy')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interactive Cat Toys (Synced with Meowland) */}
          {filteredToys.length > 0 && (
            <div
              data-testid="shop-toys-section"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5"
            >
              <div className="flex items-center gap-1.5">
                <ToyBrick className="w-4 h-4 text-emerald-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.category.toys', { count: filteredToys.length })}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredToys.map((toy) => {
                  const isOwned = ownedToyIds.includes(toy.id);
                  const isActive = isOwned && progress.activeToyId === toy.id;
                  const availability = resolveShopAvailabilityStatus({
                    progress,
                    isOwned,
                    source: toy.source,
                    price: toy.price,
                    unlockCondition: toy.unlockCondition,
                  });
                  const canClaimFree =
                    !isOwned &&
                    availability.status === 'unlocked' &&
                    !availability.canBuyWithCoins;
                  const canAfford = availability.canAfford;
                  const canTrigger = isOwned || canAfford || canClaimFree;
                  const toyMeta = RARITY_META[toy.rarity];
                  const cardLocale = locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en';
                  return (
                    <div
                      key={toy.id}
                      data-testid={`shop-toy-${toy.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : toyMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'toy', id: toy.id }}
                            accentHex={toy.accentHex}
                            fallbackEmoji={toy.emoji}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-toy-3d-preview-${toy.id}`}
                            ariaLabel={`${toy.name} 3D model`}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            {renderRarityBadge(toy.rarity, `shop-toy-rarity-${toy.id}`)}
                            {toy.meowlandItemId && (
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                                {t('shop.toy.syncedMeowland')}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                            {renderLocalizedName(toy)}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {renderLocalizedDesc(toy)}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <ShopPriceOrLockStatus
                          isOwned={isOwned}
                          source={toy.source}
                          price={toy.price}
                          availability={availability}
                          unlockCondition={toy.unlockCondition}
                          locale={cardLocale}
                          testIdPrefix="shop-toy"
                          itemId={toy.id}
                          unlockedLabel={t('shop.unlocked')}
                          readyLabel={t('shop.readyToClaim')}
                          chestHintLabel={t('shop.unlockChestHint')}
                        />

                        {onPurchaseOrToggleToy && (
                          <button
                            type="button"
                            data-testid={`shop-toy-btn-${toy.id}`}
                            disabled={ownerAccess?.busy||!canTrigger}
                            onClick={() => {
                              if(ownerAccess){ownerAccess.onEquip({kind:'toy',id:toy.id});return;}
                              const res = onPurchaseOrToggleToy(toy.id);
                              if (res.purchased || res.equipped) {
                                onMeow?.();
                                setFeedback({
                                  message: res.purchased
                                    ? `Unlocked & brought out ${toy.name}!`
                                    : `Placed ${toy.name} beside your cat!`,
                                  tone: 'success',
                                });
                              } else if (res.reason) {
                                setFeedback({ message: res.reason, tone: 'warning' });
                              } else {
                                setFeedback({
                                  message: `Put ${toy.name} away.`,
                                  tone: 'success',
                                });
                              }
                            }}
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                              isActive
                                ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                                : isOwned
                                  ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                  : canAfford || canClaimFree
                                    ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                    : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                            }`}
                          >
                            {isActive
                              ? t('shop.toy.putAway')
                              : isOwned
                                ? t('shop.toy.placeActive')
                                : canClaimFree
                                  ? t('shop.claim')
                                  : availability.status === 'locked-quest'
                                    ? t('shop.lockedBtn')
                                    : availability.status === 'chest-only'
                                      ? t('shop.chestBtn')
                                      : t('shop.buy')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Expressive Cat Emotes */}
          {filteredEmotes.length > 0 && (
            <div
              data-testid="shop-emotes-section"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5"
            >
              <div className="flex items-center gap-1.5">
                <Smile className="w-4 h-4 text-emerald-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.category.emotes', { count: filteredEmotes.length })}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredEmotes.map((emote) => {
                  const isOwned = ownedEmoteIds.includes(emote.id);
                  const availability = resolveShopAvailabilityStatus({
                    progress,
                    isOwned,
                    source: emote.source,
                    price: emote.price,
                    unlockCondition: emote.unlockCondition,
                  });
                  const canClaimFree =
                    !isOwned &&
                    availability.status === 'unlocked' &&
                    !availability.canBuyWithCoins;
                  const canAfford = availability.canAfford;
                  const canTrigger = isOwned || canAfford || canClaimFree;
                  const emoteMeta = RARITY_META[emote.rarity];
                  const cardLocale = locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en';
                  return (
                    <div
                      key={emote.id}
                      data-testid={`shop-emote-${emote.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                        isOwned ? 'border-emerald-300 dark:border-emerald-500/60 bg-emerald-50/20 dark:bg-[#122420]' : emoteMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'emote', id: emote.id }}
                            persona={activePersona}
                            accentHex={emote.accentHex}
                            fallbackEmoji={emote.emoji}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-emote-3d-preview-${emote.id}`}
                            ariaLabel={`${emote.name} 3D emote`}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            {renderRarityBadge(emote.rarity, `shop-emote-rarity-${emote.id}`)}
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                            {renderLocalizedName(emote)}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {renderLocalizedDesc(emote)}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <ShopPriceOrLockStatus
                          isOwned={Boolean(emote.starter || isOwned)}
                          source={emote.source}
                          price={emote.price}
                          availability={availability}
                          unlockCondition={emote.unlockCondition}
                          locale={cardLocale}
                          testIdPrefix="shop-emote"
                          itemId={emote.id}
                          unlockedLabel={t('shop.unlocked')}
                          readyLabel={t('shop.readyToClaim')}
                          chestHintLabel={t('shop.unlockChestHint')}
                        />

                        <button
                          type="button"
                          data-testid={`shop-emote-btn-${emote.id}`}
                          disabled={ownerAccess?.busy||!canTrigger}
                          onClick={() => {
                            if (isOwned) {
                              onMeow?.();
                              onSpeak?.(emote.englishCue);
                              setFeedback({
                                message: `${emote.name}: "${emote.englishCue}"`,
                                tone: 'success',
                              });
                              return;
                            }
                            const res = onPurchaseEmote?.(emote.id);
                            if (res?.purchased) {
                              onMeow?.();
                              setFeedback({
                                message: `Unlocked ${emote.name} emote!`,
                                tone: 'success',
                              });
                            } else if (res?.reason) {
                              setFeedback({ message: res.reason, tone: 'warning' });
                            }
                          }}
                          className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                            isOwned
                              ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                              : canAfford || canClaimFree
                                ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                          }`}
                        >
                          {isOwned
                            ? t('shop.emote.play')
                            : canClaimFree
                              ? t('shop.claim')
                              : availability.status === 'locked-quest'
                                ? t('shop.lockedBtn')
                                : availability.status === 'chest-only'
                                  ? t('shop.chestBtn')
                                  : t('shop.buy')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Purchasable Wishes (Feast, Water, Nap & Lost-Toy Detective Stories) */}
          {filteredWishes.length > 0 && (
            <div
              data-testid="shop-wishes-section"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5"
            >
              <div className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-emerald-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.category.wishes', { count: filteredWishes.length })}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredWishes.map((wish) => {
                  const isOwned = ownedWishIds.includes(wish.id);
                  const isActive = isOwned && activeWishId === wish.id;
                  const availability = resolveShopAvailabilityStatus({
                    progress,
                    isOwned,
                    source: wish.source,
                    price: wish.price,
                    unlockCondition: wish.unlockCondition,
                  });
                  const canClaimFree =
                    !isOwned &&
                    availability.status === 'unlocked' &&
                    !availability.canBuyWithCoins;
                  const canAfford = availability.canAfford;
                  const canTrigger = isOwned || canAfford || canClaimFree;
                  const wishMeta = RARITY_META[wish.rarity];
                  const cardLocale = locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en';
                  return (
                    <div
                      key={wish.id}
                      data-testid={`shop-wish-${wish.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : wishMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'wish', id: wish.id }}
                            accentHex={wish.accentHex}
                            fallbackEmoji={wish.emoji}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-wish-3d-preview-${wish.id}`}
                            ariaLabel={`${wish.name} 3D wish`}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            {renderRarityBadge(wish.rarity, `shop-wish-rarity-${wish.id}`)}
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                            {renderLocalizedName(wish)}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {renderLocalizedDesc(wish)}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <ShopPriceOrLockStatus
                          isOwned={isOwned}
                          source={wish.source}
                          price={wish.price}
                          availability={availability}
                          unlockCondition={wish.unlockCondition}
                          locale={cardLocale}
                          testIdPrefix="shop-wish"
                          itemId={wish.id}
                          unlockedLabel={t('shop.unlocked')}
                          readyLabel={t('shop.readyToClaim')}
                          chestHintLabel={t('shop.unlockChestHint')}
                        />

                        {onPurchaseOrToggleWish && (
                          <button
                            type="button"
                            data-testid={`shop-wish-btn-${wish.id}`}
                            disabled={ownerAccess?.busy||!canTrigger}
                            onClick={() => {
                              if(ownerAccess){ownerAccess.onEquip({kind:'wish',id:wish.id});return;}
                              const res = onPurchaseOrToggleWish(wish.id);
                              if (res.purchased || res.activated) {
                                onMeow?.();
                                if (wish.needKind && onPerformCatCareNeed) {
                                  onPerformCatCareNeed(wish.needKind);
                                }
                                if (wish.opensLostToyStory) {
                                  setStoryFeedback(null);
                                  setStoryModalOpen(true);
                                }
                                setFeedback({
                                  message: res.purchased
                                    ? `Unlocked ${wish.name}!`
                                    : `${wish.name}: "${wish.englishCue}"`,
                                  tone: 'success',
                                });
                              } else if (res.reason) {
                                setFeedback({ message: res.reason, tone: 'warning' });
                              } else {
                                setFeedback({
                                  message: `Paused ${wish.name}.`,
                                  tone: 'success',
                                });
                              }
                            }}
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                              isActive
                                ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                                : isOwned
                                  ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                  : canAfford || canClaimFree
                                    ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                    : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                            }`}
                          >
                            {wish.opensLostToyStory && isOwned
                              ? t('shop.wish.openStory')
                              : isActive
                                ? t('shop.wish.active')
                                : isOwned
                                  ? t('shop.wish.grant')
                                  : canClaimFree
                                    ? t('shop.claim')
                                    : availability.status === 'locked-quest'
                                      ? t('shop.lockedBtn')
                                      : availability.status === 'chest-only'
                                        ? t('shop.chestBtn')
                                        : t('shop.buy')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Purchasable Cat Moods / States */}
          {filteredStates.length > 0 && (
            <div
              data-testid="shop-states-section"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5"
            >
              <div className="flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-emerald-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.category.states', { count: filteredStates.length })}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredStates.map((st) => {
                  const isOwned = ownedStateIds.includes(st.id);
                  const isActive = isOwned && activeStateId === st.id;
                  const availability = resolveShopAvailabilityStatus({
                    progress,
                    isOwned,
                    source: st.source,
                    price: st.price,
                    unlockCondition: st.unlockCondition,
                  });
                  const canClaimFree =
                    !isOwned &&
                    availability.status === 'unlocked' &&
                    !availability.canBuyWithCoins;
                  const canAfford = availability.canAfford;
                  const canTrigger = isOwned || canAfford || canClaimFree;
                  const stateMeta = RARITY_META[st.rarity];
                  const cardLocale = locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en';
                  return (
                    <div
                      key={st.id}
                      data-testid={`shop-state-${st.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : stateMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'state', id: st.id }}
                            persona={activePersona}
                            accentHex={st.accentHex}
                            fallbackEmoji={st.emoji}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-state-3d-preview-${st.id}`}
                            ariaLabel={`${st.name} 3D state`}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            {renderRarityBadge(st.rarity, `shop-state-rarity-${st.id}`)}
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                            {renderLocalizedName(st)}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {renderLocalizedDesc(st)}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <ShopPriceOrLockStatus
                          isOwned={Boolean(st.starter || isOwned)}
                          source={st.source}
                          price={st.price}
                          availability={availability}
                          unlockCondition={st.unlockCondition}
                          locale={cardLocale}
                          testIdPrefix="shop-state"
                          itemId={st.id}
                          unlockedLabel={t('shop.unlocked')}
                          readyLabel={t('shop.readyToClaim')}
                          chestHintLabel={t('shop.unlockChestHint')}
                        />

                        {onPurchaseOrToggleState && (
                          <button
                            type="button"
                            data-testid={`shop-state-btn-${st.id}`}
                            disabled={ownerAccess?.busy||!canTrigger}
                            onClick={() => {
                              if(ownerAccess){ownerAccess.onEquip({kind:'state',id:st.id});return;}
                              const res = onPurchaseOrToggleState(st.id);
                              if (res.purchased || res.activated) {
                                onMeow?.();
                                setFeedback({
                                  message: res.purchased
                                    ? `Unlocked & set ${st.name}!`
                                    : `Activated ${st.name}: "${st.englishCue}"`,
                                  tone: 'success',
                                });
                              } else if (res.reason) {
                                setFeedback({ message: res.reason, tone: 'warning' });
                              }
                            }}
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                              isActive
                                ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                                : isOwned
                                  ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                  : canAfford || canClaimFree
                                    ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                    : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                            }`}
                          >
                            {isActive
                              ? t('shop.state.active')
                              : isOwned
                                ? t('shop.state.activate')
                                : canClaimFree
                                  ? t('shop.claim')
                                  : availability.status === 'locked-quest'
                                    ? t('shop.lockedBtn')
                                    : availability.status === 'chest-only'
                                      ? t('shop.chestBtn')
                                      : t('shop.buy')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cozy Home & Studio Room Decor */}
          {filteredDecor.length > 0 && (
            <div
              data-testid="shop-decor-section"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Home className="w-4 h-4 text-emerald-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                    {t('shop.category.decor', { count: filteredDecor.length })}
                  </h2>
                </div>
                <ShopComfortTierBadge
                  comfortTier={careStatus.comfortTier}
                  locale={locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en'}
                  badgeText={t('shop.decor.comfortTierBadge', {
                    score: careStatus.comfortTier.score,
                    level: careStatus.comfortTier.tier.tierLevel,
                  })}
                  overflowText={t('shop.decor.comfortOverflow', {
                    extra: careStatus.comfortTier.overflowPoints,
                  })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredDecor.map((decor) => {
                  const isOwned = ownedDecorIds.includes(decor.id);
                  const isEquipped = isOwned && equippedDecorIds.includes(decor.id);
                  const availability = resolveShopAvailabilityStatus({
                    progress,
                    isOwned,
                    source: decor.source,
                    price: decor.price,
                    unlockCondition: decor.unlockCondition,
                  });
                  const canClaimFree =
                    !isOwned &&
                    availability.status === 'unlocked' &&
                    !availability.canBuyWithCoins;
                  const canAfford = availability.canAfford;
                  const canTrigger = isOwned || canAfford || canClaimFree;
                  const decorMeta = RARITY_META[decor.rarity];
                  const cardLocale = locale === 'ru' || useRussianDescriptions ? 'ru' : locale === 'es' ? 'es' : 'en';
                  return (
                    <div
                      key={decor.id}
                      data-testid={`shop-decor-${decor.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        isEquipped
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : decorMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'decor', id: decor.id }}
                            accentHex={decor.accentHex}
                            fallbackEmoji={decor.emoji}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-decor-3d-preview-${decor.id}`}
                            ariaLabel={`${decor.name} 3D decor`}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            {renderRarityBadge(decor.rarity, `shop-decor-rarity-${decor.id}`)}
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                            {renderLocalizedName(decor)}
                          </p>
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            {t('shop.decor.comfortPlus', { bonus: decor.comfortBonus })}
                            {decor.meowlandPlaceableId ? ` · ${t('shop.toy.syncedMeowland')}` : ''}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {renderLocalizedDesc(decor)}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <ShopPriceOrLockStatus
                          isOwned={isOwned}
                          source={decor.source}
                          price={decor.price}
                          availability={availability}
                          unlockCondition={decor.unlockCondition}
                          locale={cardLocale}
                          testIdPrefix="shop-decor"
                          itemId={decor.id}
                          unlockedLabel={t('shop.unlocked')}
                          readyLabel={t('shop.readyToClaim')}
                          chestHintLabel={t('shop.unlockChestHint')}
                        />

                        {onPurchaseOrToggleDecor && (
                          <button
                            type="button"
                            data-testid={`shop-decor-btn-${decor.id}`}
                            disabled={ownerAccess?.busy||!canTrigger}
                            onClick={() => {
                              if(ownerAccess){ownerAccess.onEquip({kind:'decor',id:decor.id});return;}
                              const res = onPurchaseOrToggleDecor(decor.id);
                              if (res.purchased || res.equipped) {
                                onMeow?.();
                                setFeedback({
                                  message: res.purchased
                                    ? `Unlocked & placed ${decor.name} (+${decor.comfortBonus}% room comfort)!`
                                    : `Placed ${decor.name} in your cat studio!`,
                                  tone: 'success',
                                });
                              } else if (res.reason) {
                                setFeedback({ message: res.reason, tone: 'warning' });
                              } else {
                                setFeedback({
                                  message: `Stored ${decor.name} away.`,
                                  tone: 'success',
                                });
                              }
                            }}
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                              isEquipped
                                ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                                : isOwned
                                  ? 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                  : canAfford || canClaimFree
                                    ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                    : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)] cursor-not-allowed'
                            }`}
                          >
                            {isEquipped
                              ? t('shop.decor.removeStudio')
                              : isOwned
                                ? t('shop.decor.placeStudio')
                                : canClaimFree
                                  ? t('shop.claim')
                                  : availability.status === 'locked-quest'
                                    ? t('shop.lockedBtn')
                                    : availability.status === 'chest-only'
                                      ? t('shop.chestBtn')
                                      : t('shop.buy')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collector 3D Drops (Crypto USDT / TRX mixed into main catalog) */}
          {filteredCryptoItems.length > 0 && (
            <div
              data-testid="shop-crypto-section"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                    {t('shop.crypto.sectionTitle', { count: filteredCryptoItems.length })}
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                  {t('shop.crypto.sectionNote')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredCryptoItems.map((item) => {
                  const isOwned = ownedCryptoSet.has(item.id);
                  const isEquipped = isCryptoItemEquipped(effectiveCryptoLoadout, item.id);
                  const trxEst = estimateTrxAmount(item.priceUsdt);
                  const cryptoRarity = resolveCryptoRarityTier(item.rarity);
                  const cryptoMeta = RARITY_META[cryptoRarity];

                  return (
                    <article
                      key={item.id}
                      data-testid={`crypto-drop-card-${item.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        isEquipped
                          ? 'border-emerald-500 bg-emerald-50/30 dark:bg-[#122420] dark:border-emerald-500/75'
                          : cryptoMeta.cardFrameClass
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e4ede7] via-[#eef4f0] to-[#d9e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                          <Interactive3DItemPreview
                            descriptor={{ kind: 'crypto', id: item.id }}
                            accentHex={item.accentHex}
                            reducedMotion={progress.reducedMotion}
                            staticSceneMode={progress.staticSceneMode}
                            testId={`shop-crypto-3d-preview-${item.id}`}
                            ariaLabel={`${item.name} 3D model`}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                            {renderRarityBadge(cryptoRarity, `shop-crypto-rarity-${item.id}`)}
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                              <Coins className="w-3 h-3 shrink-0" />
                              USDT / TRX
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] truncate">
                            {item.dropCode} · {item.slotLabel}
                          </p>
                          <div className="flex items-start justify-between gap-2 mt-0.5">
                            <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                              {item.name}
                            </p>
                            <span
                              className="w-3 h-3 rounded-full shrink-0 mt-1 border border-slate-300 dark:border-[var(--border-strong)]"
                              style={{ backgroundColor: item.accentHex }}
                            />
                          </div>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                            {item.tagline}
                          </p>
                          {ownerAccess&&<p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1" data-testid={`owner-crypto-support-${item.id}`}>{item.category==='accessories-auras'?(locale==='ru'?'Видно на коте':locale==='es'?'Visible en el gato':'Visible on cat'):(locale==='ru'?'Слот сохранён · визуал только в превью':locale==='es'?'Selección guardada · solo vista previa':'Saved slot · preview visuals only')}</p>}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        <div className="tabular-nums min-w-0">
                          {isOwned ? (
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              {t('shop.unlocked')}
                            </span>
                          ) : (
                            <>
                              <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                                <Coins className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>
                                  {item.priceUsdt.toFixed(2)}{' '}
                                  <span className="text-emerald-700 dark:text-emerald-400">USDT</span>
                                </span>
                              </p>
                              <p className="text-[10px] font-mono text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                                ~{trxEst} TRX
                              </p>
                            </>
                          )}
                        </div>

                        {isOwned ? (
                          <button
                            type="button"
                            data-testid={`crypto-equip-btn-${item.id}`}
                            disabled={ownerAccess?.busy}
                            onClick={() => {
                              if(ownerAccess){ownerAccess.onEquip({kind:'crypto',id:item.id});return;}
                              onToggleEquipCryptoItem?.(item.id);
                              onMeow?.();
                              setFeedback({
                                message: isEquipped
                                  ? `Unequipped ${item.name}.`
                                  : `Equipped ${item.name}!`,
                                tone: 'success',
                              });
                            }}
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                              isEquipped
                                ? 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                                : 'border border-emerald-500 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                            }`}
                          >
                            {ownerAccess&&item.category!=='accessories-auras'?(isEquipped?(locale==='ru'?'Выбрано':locale==='es'?'Elegido':'Selected'):(locale==='ru'?'Выбрать':locale==='es'?'Elegir':'Select')):(isEquipped?t('shop.equipped'):t('shop.equip'))}
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`crypto-unlock-btn-${item.id}`}
                            onClick={() => {
                              wiredCryptoHooks.onCheckoutOpen?.(item);
                              setCryptoCheckoutItem(item);
                            }}
                            className="min-h-[38px] px-3 rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>{t('shop.crypto.unlockBtn')}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* Coin Packs (Converted from RUB Tariffs with Tiered 3D Treasure Chests & Platega Checkout) */}
          {filteredPacks.length > 0 && (
            <div data-testid="shop-packs-section" className="space-y-3">
              <div className="flex items-center gap-1.5 px-1">
                <Package className="w-4 h-4 text-amber-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('shop.category.packs', { count: filteredPacks.length })}
                </h2>
              </div>
              <PlategaTariffsSection
                progress={progress}
                linkedAccount={linkedAccount}
                playerId={playerId}
                tariffs={filteredPacks}
                compactBanner
                onOpenAccountSync={() => onOpenAccountSync?.()}
                onOpenLegalDoc={onOpenLegalDoc}
              />
            </div>
          )}

      </section>

      {/* TRON USDT/TRX Checkout Modal for Mixed Crypto Drops */}
      <TronCheckoutModal
        item={cryptoCheckoutItem}
        alreadyUnlocked={cryptoCheckoutItem ? ownedCryptoSet.has(cryptoCheckoutItem.id) : false}
        onClose={() => setCryptoCheckoutItem(null)}
        trackingHooks={wiredCryptoHooks}
        onPreviewDemo={(demoItem) => {
          onChangePreviewCryptoLoadout?.((prev) => ({
            locationId: prev?.locationId ?? effectiveCryptoLoadout.locationId,
            trailId: prev?.trailId ?? effectiveCryptoLoadout.trailId,
            auraId: prev?.auraId ?? effectiveCryptoLoadout.auraId,
            gambitFlairId: prev?.gambitFlairId ?? effectiveCryptoLoadout.gambitFlairId,
            ...(demoItem.category === 'location-bundles' ? { locationId: demoItem.id } : {}),
            ...(demoItem.category === 'trails-fx' ? { trailId: demoItem.id } : {}),
            ...(demoItem.category === 'accessories-auras' ? { auraId: demoItem.id } : {}),
            ...(demoItem.category === 'gambit-flair' ? { gambitFlairId: demoItem.id } : {}),
          }));
          onMeow?.();
          setFeedback({
            message: `Demo previewing ${demoItem.name} in 3D scenes for this session.`,
            tone: 'success',
          });
        }}
        onUnlockItem={(unlockedItem, meta) => {
          if (!meta.verified || !onUnlockCryptoItem) return;
          const res = onUnlockCryptoItem(unlockedItem.id, meta);
          if (res.newlyUnlocked) {
            setFeedback({
              message: `Verified on TRON! Unlocked ${unlockedItem.name}.`,
              tone: 'success',
            });
          }
        }}
        onEquipAndPreview={(unlockedItem) => {
          if (!isCryptoItemEquipped(effectiveCryptoLoadout, unlockedItem.id)) {
            onToggleEquipCryptoItem?.(unlockedItem.id);
          }
          onMeow?.();
          setCryptoCheckoutItem(null);
        }}
      />

      {/* Lost-Toy Mini Story Modal (triggered when granting Lost Toy Wish) */}
      {storyModalOpen && onSolveLostToyStory && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-lost-toy-story-title"
          onClick={() => setStoryModalOpen(false)}
        >
          <div
            data-testid="shop-lost-toy-story-modal"
            className="w-full max-w-md max-h-full overflow-y-auto bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl p-4 sm:p-5 space-y-4"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p
                  id="shop-lost-toy-story-title"
                  className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]"
                >
                  {t('shop.care.lostToyTitle')}
                </p>
                <p className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    +{LOST_TOY_STORY_REWARD_XP} XP · +{LOST_TOY_STORY_REWARD_COINS}
                  </span>
                  <span className="whitespace-nowrap shrink-0 text-slate-500 dark:text-[var(--text-muted)]">
                    ({careStatus.care.storiesSolvedToday}/{careStatus.care.storiesSolvedToday + careStatus.storiesRemainingToday})
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStoryModalOpen(false)}
                aria-label="Close story"
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-amber-50/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-3.5 space-y-2">
              <p className="text-xs sm:text-sm text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
                “{activeStory.storyText}”
              </p>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {activeStory.question}
              </p>
            </div>

            <div className="space-y-2">
              {activeStory.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  data-testid={`shop-story-opt-${idx}`}
                  onClick={() => {
                    const res = onSolveLostToyStory(activeStory.id, idx);
                    if (res.correct) {
                      onMeow?.();
                      setStoryFeedback({
                        message: res.rewardClaimed
                          ? `Mystery solved! +${res.awardedXp} XP & +${res.awardedCoins} Coins!`
                          : t('shop.care.dailyLimitNote'),
                        tone: 'success',
                      });
                    } else {
                      setStoryFeedback({
                        message: 'Look closely at the clues in the cat’s sentence and try again!',
                        tone: 'warning',
                      });
                    }
                  }}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-300 text-left text-xs sm:text-sm font-semibold text-slate-800 dark:text-[var(--text-primary)] transition-colors"
                >
                  {opt}
                </button>
              ))}
            </div>

            {storyFeedback && (
              <p
                role="status"
                className={`text-xs font-semibold rounded-lg px-3 py-2 ${
                  storyFeedback.tone === 'warning'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                }`}
              >
                {storyFeedback.message}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Milestone Chest Reward Modal */}
      {shopChestPopup && shopChestPopup.outcome.roll && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-chest-reward-title"
          onClick={() => setShopChestPopup(null)}
        >
          {(() => {
            const roll = shopChestPopup.outcome.roll!;
            const itemMeta = RARITY_META[roll.item.rarity];
            const chestMeta = RARITY_META[roll.chestKind];
            const chestTitle = shopChestPopup.chest.sourceLabel;
            return (
              <div
                data-testid="shop-chest-reward-modal"
                className="w-full max-w-sm max-h-full overflow-y-auto bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-amber-300 dark:border-amber-700/80 shadow-2xl p-4 sm:p-5 space-y-4"
                onClick={(ev) => ev.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${chestMeta.badgeClass}`}
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      {t(chestMeta.labelKey)}
                    </span>
                    <h3
                      id="shop-chest-reward-title"
                      className="text-base font-bold text-slate-900 dark:text-[var(--text-primary)] mt-1"
                    >
                      {t('chest.rewardTitle')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
                      {chestTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close reward"
                    onClick={() => setShopChestPopup(null)}
                    className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className={`rounded-xl border p-3.5 space-y-2.5 ${itemMeta.cardFrameClass}`}>
                  <div className="relative h-36 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                    <Interactive3DItemPreview
                      descriptor={{ kind: 'outfit', id: roll.item.id }}
                      accentHex={roll.item.accentHex}
                      reducedMotion={progress.reducedMotion}
                      staticSceneMode={progress.staticSceneMode}
                      testId="shop-chest-reward-3d-preview"
                      ariaLabel={`${roll.item.name} 3D model`}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${itemMeta.badgeClass}`}
                    >
                      {roll.item.rarity === 'legendary' ? (
                        <Crown className="w-2.5 h-2.5 shrink-0" />
                      ) : (
                        <Sparkles className="w-2.5 h-2.5 shrink-0" />
                      )}
                      {t(itemMeta.labelKey)}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {t('chest.newItemTag')}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {roll.item.name}
                  </p>
                  {roll.duplicateConverted && (
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {t('chest.duplicateBonus', { coins: roll.duplicateBonusCoins })}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0 tabular-nums">
                    <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    {t('chest.coinsEarned', { coins: shopChestPopup.outcome.awardedCoins })}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {onEquipOutfitImmediate && (
                      <button
                        type="button"
                        data-testid="shop-chest-equip-btn"
                        onClick={() => {
                          onEquipOutfitImmediate(roll.item.id);
                          setShopChestPopup(null);
                          setFeedback({
                            message: `Equipped ${roll.item.name}!`,
                            tone: 'success',
                          });
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {t('chest.equipBtn')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
