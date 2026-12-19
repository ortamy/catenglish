import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Coins,
  CreditCard,
  Eye,
  Gift,
  Layers,
  RotateCw,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  CAT_OUTFIT_CATALOG,
  CAT_OUTFIT_SETS,
  CAT_PERSONA_CATALOG,
  CatOutfitSetId,
  CatOutfitSlot,
  getOutfitSetQuote,
  previewOutfitSetWithEquipped,
  previewOutfitWithEquipped,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { CRYPTO_DROP_CATALOG } from '../engine/cryptoStoreEngine';
import { PLATEGA_TARIFFS } from '../engine/plategaEngine';
import { CatStage, type StageReactionType } from '../three/CatStage';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import type { CryptoItemId, CryptoLoadout, CryptoTrackingHooks } from '../types/cryptoStore';
import { CatOutfitId, CatPersonaId, SceneSpec, UserProgress } from '../types/learning';
import { LinkedAccountSummary } from '../types/multiplayer';
import type { LegalDocTab } from '../types/platega';
import { useI18n } from '../context/I18nContext';
import { CryptoStorefrontView } from './CryptoStorefrontView';
import { PlategaTariffsSection } from './PlategaTariffsSection';

type ShopSlotFilter = 'all' | CatOutfitSlot;
type ShopPreviewPose = 'wave' | 'celebrate';
type ShopCameraAngle = 'front' | 'back';

const SLOT_FILTERS: { id: ShopSlotFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'head', label: 'Head' },
  { id: 'neck', label: 'Neck' },
  { id: 'top', label: 'Tops' },
  { id: 'paws', label: 'Paws' },
  { id: 'back', label: 'Back' },
  { id: 'face', label: 'Face' },
];

const SLOT_LABELS: Record<CatOutfitSlot, string> = {
  head: 'Headwear',
  neck: 'Neckwear',
  top: 'Coat / Blazer',
  paws: 'Paw Cuffs',
  back: 'Backwear',
  face: 'Eyewear',
};

const SHOP_PREVIEW_SCENES: Record<ShopPreviewPose, SceneSpec> = {
  wave: {
    sceneId: 'studio-neutral',
    action: 'waveHello',
    mood: 'happy',
    accessibleText: 'Live 3D preview of your cat mascot wearing your selected outfits.',
    caption: 'Drag to inspect 360° or tap the cat!',
  },
  celebrate: {
    sceneId: 'studio-neutral',
    action: 'pounceSpring',
    mood: 'happy',
    accessibleText: 'Live 3D celebration preview of your cat mascot wearing your selected outfits.',
    caption: 'Celebration jump preview!',
  },
};

interface CatOutfitShopViewProps {
  progress: UserProgress;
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
  onUnlockCryptoItem?: (
    itemId: CryptoItemId,
    meta: { txid?: string; simulated: boolean; verified?: boolean }
  ) => { newlyUnlocked: boolean };
  onToggleEquipCryptoItem?: (itemId: CryptoItemId) => void;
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
  onBack?: () => void;
  onOpenAccountSync?: (prefillReferralCode?: string) => void;
  onOpenLegalDoc?: (tab: LegalDocTab) => void;
  onOpenInviteEarn?: () => void;
}

export const CatOutfitShopView: React.FC<CatOutfitShopViewProps> = ({
  progress,
  linkedAccount,
  authToken,
  playerId = 'guest',
  requestedSection,
  previewCryptoLoadout,
  onChangePreviewCryptoLoadout,
  onSelectPersona,
  onPurchaseOrToggleOutfit,
  onPurchaseOrToggleOutfitSet,
  onUnlockCryptoItem,
  onToggleEquipCryptoItem,
  onClaimSocialCrateSuccess,
  onApplyReferralCode,
  cryptoTrackingHooks,
  onMeow,
  onBack,
  onOpenAccountSync,
  onOpenLegalDoc,
  onOpenInviteEarn,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const useRussianDescriptions =
    (locale === 'ru' || Boolean(progress.showRussian)) && !scaffolding.englishImmersionOnly;
  const [shopSection, setShopSection] = useState<'wardrobe' | 'rub' | 'crypto'>(
    requestedSection?.section ?? 'wardrobe'
  );
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);
  const [slotFilter, setSlotFilter] = useState<ShopSlotFilter>('all');
  const [previewPose, setPreviewPose] = useState<ShopPreviewPose>('wave');
  const [cameraAngle, setCameraAngle] = useState<ShopCameraAngle>('front');
  const [previewOutfitId, setPreviewOutfitId] = useState<CatOutfitId | null>(null);
  const [previewSetId, setPreviewSetId] = useState<CatOutfitSetId | null>(null);
  const [previewReactionNonce, setPreviewReactionNonce] = useState(0);
  const [previewReactionType, setPreviewReactionType] = useState<StageReactionType>('pet');
  const [previewReplayNonce, setPreviewReplayNonce] = useState(0);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);

  useEffect(() => {
    if (requestedSection?.section) {
      setShopSection(requestedSection.section);
    }
  }, [requestedSection?.nonce, requestedSection?.section]);

  useEffect(() => {
    if (!isPreviewFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPreviewFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isPreviewFullscreen]);

  const thumbnails = useMemo(() => getShopThumbnailSet(), []);

  const filteredOutfits = useMemo(() => {
    if (slotFilter === 'all') return CAT_OUTFIT_CATALOG;
    return CAT_OUTFIT_CATALOG.filter((item) => item.slot === slotFilter);
  }, [slotFilter]);

  const coins = progress.coins ?? 60;
  const activePersona = progress.activeCatPersona ?? 'classic';
  const ownedSet = new Set<CatOutfitId>(progress.ownedOutfitIds ?? []);
  if (progress.professorAccessories) {
    ownedSet.add('professor-set');
  }
  const effectiveEquipped = resolveEffectiveEquippedOutfits(progress);
  const equippedSet = new Set<CatOutfitId>(effectiveEquipped);

  const displayedOutfits = useMemo(() => {
    if (previewSetId) {
      return previewOutfitSetWithEquipped(effectiveEquipped, previewSetId);
    }
    return previewOutfitWithEquipped(effectiveEquipped, previewOutfitId);
  }, [effectiveEquipped, previewOutfitId, previewSetId]);

  const activePersonaName =
    CAT_PERSONA_CATALOG.find((p) => p.id === activePersona)?.name ?? 'Classic Cat';
  const previewItem = previewOutfitId
    ? CAT_OUTFIT_CATALOG.find((o) => o.id === previewOutfitId) ?? null
    : null;
  const previewSetSpec = previewSetId
    ? CAT_OUTFIT_SETS.find((s) => s.id === previewSetId) ?? null
    : null;

  const setNameById = useMemo(() => {
    const map = new Map<CatOutfitSetId, string>();
    for (const s of CAT_OUTFIT_SETS) {
      map.set(s.id, s.name);
    }
    return map;
  }, []);

  const setQuotes = useMemo(
    () =>
      CAT_OUTFIT_SETS.map((s) => getOutfitSetQuote(progress, s.id)).filter(
        (q): q is NonNullable<typeof q> => Boolean(q)
      ),
    [progress]
  );

  const handleToggleTryOn = (itemId: CatOutfitId, slot: CatOutfitSlot) => {
    setPreviewSetId(null);
    if (previewOutfitId === itemId) {
      setPreviewOutfitId(null);
      return;
    }
    setPreviewOutfitId(itemId);
    setCameraAngle(slot === 'back' ? 'back' : 'front');
    setPreviewReactionType('tryon');
    setPreviewReactionNonce((n) => n + 1);
  };

  const handleToggleTryOnSet = (setId: CatOutfitSetId) => {
    setPreviewOutfitId(null);
    if (previewSetId === setId) {
      setPreviewSetId(null);
      return;
    }
    setPreviewSetId(setId);
    setCameraAngle('front');
    setPreviewReactionType('tryon');
    setPreviewReactionNonce((n) => n + 1);
  };

  return (
    <div
      data-testid="cat-outfit-shop-view"
      className="space-y-5"
    >
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              {t('shop.title')}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('shop.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Segmented Storefront Switch: Free Coin Wardrobe vs TRON Crypto Only Drops */}
          <div
            role="tablist"
            aria-label={t('shop.title')}
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 max-w-full overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={shopSection === 'wardrobe'}
              data-testid="shop-tab-wardrobe"
              onClick={() => setShopSection('wardrobe')}
              className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                shopSection === 'wardrobe'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('shop.tab.wardrobe', { count: CAT_OUTFIT_CATALOG.length })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={shopSection === 'rub'}
              data-testid="shop-tab-rub-tariffs"
              onClick={() => setShopSection('rub')}
              className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                shopSection === 'rub'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              {t('shop.tab.rub', { count: PLATEGA_TARIFFS.length })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={shopSection === 'crypto'}
              data-testid="shop-tab-crypto-vault"
              onClick={() => setShopSection('crypto')}
              className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                shopSection === 'crypto'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              {t('shop.tab.crypto', { count: CRYPTO_DROP_CATALOG.length })}
            </button>
          </div>

          <span
            data-testid="shop-coin-balance"
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
          >
            <Coins className="w-4 h-4 text-amber-600 shrink-0" />
            {t('nav.coinsCount', { coins })}
          </span>
          {onOpenAccountSync && (
            <button
              type="button"
              data-testid="shop-save-account-btn"
              onClick={() => onOpenAccountSync()}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                linkedAccount
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              {linkedAccount ? t('shop.purchasesSynced') : t('shop.savePurchases')}
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('common.back')}
            </button>
          )}
        </div>
      </div>

      {/* Clear Free Forever Core vs. Optional Cosmetic Support Contrast */}
      <section
        data-testid="shop-free-vs-paid-card"
        aria-label={t('shop.freeVsPaid.title')}
        className="rounded-2xl border border-emerald-200/90 bg-white p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
            {t('shop.freeVsPaid.title')}
          </h2>
          <p className="text-xs text-slate-600">{t('shop.freeVsPaid.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              {t('shop.freeVsPaid.freeHeading')}
            </p>
            <ul className="space-y-1 text-xs text-slate-800">
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{t('shop.freeVsPaid.free1')}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{t('shop.freeVsPaid.free2')}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{t('shop.freeVsPaid.free3')}</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {t('shop.freeVsPaid.paidHeading')}
            </p>
            <ul className="space-y-1 text-xs text-slate-700">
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
      </section>

      {shopSection === 'crypto' ? (
        <CryptoStorefrontView
          progress={progress}
          previewCryptoLoadout={previewCryptoLoadout}
          onChangePreviewCryptoLoadout={onChangePreviewCryptoLoadout}
          onUnlockCryptoItem={(itemId, meta) =>
            onUnlockCryptoItem
              ? onUnlockCryptoItem(itemId, meta)
              : { newlyUnlocked: false }
          }
          onToggleEquipCryptoItem={(itemId) => onToggleEquipCryptoItem?.(itemId)}
          onMeow={onMeow}
          trackingHooks={cryptoTrackingHooks}
        />
      ) : shopSection === 'rub' ? (
        <PlategaTariffsSection
          progress={progress}
          linkedAccount={linkedAccount}
          playerId={playerId}
          onOpenAccountSync={() => onOpenAccountSync?.()}
          onOpenLegalDoc={onOpenLegalDoc}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sticky Showcase: Live Interactive 3D Cat + Persona Switcher */}
        <div className="contents lg:block lg:col-span-5 lg:sticky lg:top-20 lg:space-y-4">
          <div
            data-testid="shop-live-3d-preview"
            className={
              isPreviewFullscreen
                ? 'fixed inset-0 z-50 bg-[#f4f7f5] flex flex-col overflow-hidden'
                : 'sticky top-14 z-20 lg:static rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm lg:shadow-xs'
            }
          >
            <div
              className={
                isPreviewFullscreen
                  ? 'flex-1 min-h-0 w-full bg-[#f4f7f5]'
                  : 'h-[144px] sm:h-[172px] lg:h-[360px] w-full bg-[#f4f7f5]'
              }
            >
              <CatStage
                scene={SHOP_PREVIEW_SCENES[previewPose]}
                professorAccessories={displayedOutfits.includes('professor-set')}
                catPersona={activePersona}
                equippedOutfits={displayedOutfits}
                cameraAngle={cameraAngle}
                reactionNonce={previewReactionNonce}
                reactionType={previewReactionType}
                replayNonce={previewReplayNonce}
                hideActionLabel={true}
                isFullscreen={isPreviewFullscreen}
                onToggleFullscreen={() => setIsPreviewFullscreen((v) => !v)}
                fullscreenTestId="shop-fullscreen-btn"
                reducedMotion={progress.reducedMotion}
                staticSceneMode={progress.staticSceneMode}
                onCatTap={() => {
                  onMeow?.();
                  setPreviewReactionType('pet');
                  setPreviewReactionNonce((n) => n + 1);
                }}
              />
            </div>

            {(previewItem || previewSetSpec) && (
              <div className="px-3.5 py-2 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-900 truncate">
                  {t('shop.tryOnPreview')}{' '}
                  <span className="font-bold">
                    {previewSetSpec ? `${previewSetSpec.name} (${previewSetSpec.itemIds.length})` : previewItem?.name}
                  </span>
                </p>
                <button
                  type="button"
                  data-testid="shop-clear-preview-btn"
                  onClick={() => {
                    setPreviewOutfitId(null);
                    setPreviewSetId(null);
                  }}
                  className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline shrink-0"
                >
                  {t('common.clear')}
                </button>
              </div>
            )}

            <div className="px-3 py-1.5 sm:py-2 lg:px-3.5 lg:py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {activePersonaName}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums truncate">
                  {effectiveEquipped.length} · 360°
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="shop-camera-angle-toggle"
                  onClick={() =>
                    setCameraAngle((prev) => (prev === 'front' ? 'back' : 'front'))
                  }
                  className="min-h-[34px] lg:min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <RotateCw className="w-3 h-3" />
                  {cameraAngle === 'front' ? t('shop.backView') : t('shop.frontView')}
                </button>
                <button
                  type="button"
                  data-testid="shop-preview-pose-toggle"
                  onClick={() => {
                    const nextPose = previewPose === 'wave' ? 'celebrate' : 'wave';
                    setPreviewPose(nextPose);
                    setPreviewReactionType(nextPose === 'celebrate' ? 'celebrate' : 'tryon');
                    setPreviewReactionNonce((n) => n + 1);
                    setPreviewReplayNonce((n) => n + 1);
                  }}
                  className="min-h-[34px] lg:min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 whitespace-nowrap"
                >
                  {previewPose === 'wave' ? t('shop.jumpPose') : t('shop.wavePose')}
                </button>
              </div>
            </div>
          </div>

          {/* Teacher Mascot Switcher with 3D Cat Portraits */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('shop.teacherMascot')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('shop.teacherMascotDesc')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {CAT_PERSONA_CATALOG.map((persona) => {
                const isSelected = activePersona === persona.id;
                const personaThumb = thumbnails.personas[persona.id];
                return (
                  <button
                    key={persona.id}
                    type="button"
                    data-testid={`shop-persona-${persona.id}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onSelectPersona(persona.id);
                      onMeow?.();
                      setPreviewReactionNonce((n) => n + 1);
                      setFeedback({
                        message: `Switched to ${persona.name}!`,
                        tone: 'success',
                      });
                    }}
                    className={`rounded-xl border p-3 text-left transition-colors flex items-center gap-3 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-24 h-20 rounded-xl border border-slate-200 bg-gradient-to-b from-[#e4ede7] via-[#edf3ef] to-[#d9e7de] shrink-0 flex items-center justify-center overflow-hidden">
                      {personaThumb ? (
                        <img
                          src={personaThumb}
                          alt={`${persona.name} 3D model`}
                          data-testid={`shop-persona-3d-preview-${persona.id}`}
                          className="w-full h-full object-contain p-1 drop-shadow-xs"
                        />
                      ) : (
                        <div className="flex items-center -space-x-1.5">
                          <span
                            className="w-5 h-5 rounded-full border border-slate-300"
                            style={{ backgroundColor: persona.coatColors[0] }}
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-slate-300"
                            style={{ backgroundColor: persona.coatColors[1] }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{persona.name}</p>
                        {isSelected && (
                          <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-0.5 shrink-0">
                            <Check className="w-3.5 h-3.5" /> {t('common.active')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug line-clamp-2">
                        {useRussianDescriptions ? persona.ruTagline : persona.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Catalog: Curated Outfit Sets + Modular Piece Catalog */}
        <section className="lg:col-span-7 space-y-5">
          {feedback && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold ${
                feedback.tone === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {onOpenInviteEarn && (
            <div
              data-testid="shop-invite-link-plaque"
              className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Gift className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900">
                    {t('shop.inviteLinkTitle')}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t('shop.inviteLinkDesc')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="shop-open-invite-btn"
                onClick={onOpenInviteEarn}
                className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <span>{t('shop.inviteLinkCta')}</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-300" />
              </button>
            </div>
          )}

          {/* Curated Outfit Sets / Bundles */}
          <div
            data-testid="shop-outfit-sets-section"
            className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    {t('shop.curatedSets', { count: CAT_OUTFIT_SETS.length })}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('shop.curatedSetsDesc')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {setQuotes.map((quote) => {
                const { set, items, isFullyOwned, isFullyEquipped, missingIds, missingBundlePrice, missingRetailPrice, savings } = quote;
                const isPreviewingSet = previewSetId === set.id;
                const canAffordSet = coins >= missingBundlePrice;
                const setThumb = thumbnails.sets?.[set.id];

                return (
                  <div
                    key={set.id}
                    data-testid={`shop-outfit-set-${set.id}`}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isFullyEquipped
                        ? 'border-emerald-500 bg-emerald-50/30'
                        : isPreviewingSet
                          ? 'border-sky-400 bg-sky-50/30'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-3.5">
                      {/* Full-Cat Set 3D Render Preview */}
                      <div className="sm:w-32 h-32 sm:h-auto rounded-xl border border-slate-200 bg-gradient-to-b from-[#e4ede7] via-[#eef4f0] to-[#d9e7de] shrink-0 flex items-center justify-center overflow-hidden relative">
                        {setThumb ? (
                          <img
                            src={setThumb}
                            alt={`${set.name} 3D set`}
                            data-testid={`shop-set-3d-preview-${set.id}`}
                            className="w-full h-full object-contain p-2 drop-shadow-sm"
                          />
                        ) : (
                          <span
                            className="w-10 h-10 rounded-xl border-2 border-white shadow-xs"
                            style={{ backgroundColor: set.accentHex }}
                          />
                        )}
                      </div>

                      {/* Set Details & Interactive Piece Checklist */}
                      <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900">
                              {set.name}
                            </h3>
                            <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                              {items.length} pieces · Save {set.discountPercent}%
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {useRussianDescriptions ? set.ruSubtitle : set.subtitle}
                          </p>

                          {/* Clean interactive piece links (unboxed inline checklist) */}
                          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                            {items.map((piece) => {
                              const pieceOwned = ownedSet.has(piece.id);
                              const pieceEquipped = equippedSet.has(piece.id);
                              return (
                                <button
                                  key={piece.id}
                                  type="button"
                                  data-testid={`shop-set-piece-chip-${set.id}-${piece.id}`}
                                  onClick={() => {
                                    setSlotFilter(piece.slot);
                                    handleToggleTryOn(piece.id, piece.slot);
                                  }}
                                  className={`inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline ${
                                    pieceEquipped
                                      ? 'text-emerald-700 font-semibold'
                                      : pieceOwned
                                        ? 'text-slate-800'
                                        : 'text-slate-500 hover:text-slate-900'
                                  }`}
                                >
                                  <span>{pieceOwned ? '✓' : '·'}</span>
                                  <span>{piece.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Pricing + Full-Width Mobile CTAs */}
                        <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-baseline gap-2 tabular-nums">
                            {isFullyOwned ? (
                              <span className="text-xs font-bold text-emerald-700">
                                All {items.length} pieces unlocked
                              </span>
                            ) : (
                              <>
                                <span className="text-sm font-bold text-amber-800">
                                  {missingBundlePrice} Coins
                                </span>
                                {savings > 0 && (
                                  <span className="text-xs text-slate-400 line-through">
                                    {missingRetailPrice}
                                  </span>
                                )}
                                <span className="text-xs text-slate-500">
                                  ({missingIds.length} remaining)
                                </span>
                              </>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <button
                              type="button"
                              data-testid={`shop-set-preview-btn-${set.id}`}
                              aria-pressed={isPreviewingSet}
                              onClick={() => handleToggleTryOnSet(set.id)}
                              className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                isPreviewingSet
                                  ? 'border-sky-500 bg-sky-600 text-white'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {isPreviewingSet ? t('shop.previewingSet') : t('shop.tryFullSet')}
                            </button>

                            {onPurchaseOrToggleOutfitSet && (
                              <button
                                type="button"
                                data-testid={`shop-set-action-btn-${set.id}`}
                                disabled={!isFullyOwned && !canAffordSet}
                                onClick={() => {
                                  const res = onPurchaseOrToggleOutfitSet(set.id);
                                  setPreviewOutfitId(null);
                                  setPreviewSetId(null);
                                  setCameraAngle('front');
                                  if (res.purchased) {
                                    onMeow?.();
                                    setPreviewReactionType('tryon');
                                    setPreviewReactionNonce((n) => n + 1);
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
                                    if (!isFullyEquipped) {
                                      setPreviewReactionType('tryon');
                                      setPreviewReactionNonce((n) => n + 1);
                                    }
                                    setFeedback({
                                      message: isFullyEquipped
                                        ? `Removed ${set.name}.`
                                        : `Equipped full ${set.name}!`,
                                      tone: 'success',
                                    });
                                  }
                                }}
                                className={`min-h-[40px] sm:min-h-[36px] px-3.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                                  isFullyEquipped
                                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                                    : isFullyOwned
                                      ? 'border border-emerald-500 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                                      : canAffordSet
                                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                {isFullyEquipped
                                  ? t('shop.setEquipped')
                                  : isFullyOwned
                                    ? t('shop.equipSet')
                                    : t('shop.buySet', { price: missingBundlePrice })}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Modular Individual Wardrobe Grid */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t('shop.modularPieces', { count: filteredOutfits.length })}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('shop.modularPiecesDesc')}
                </p>
              </div>

              {/* Scrollable Slot Filter Tabs */}
              <div
                role="tablist"
                aria-label={t('shop.modularPieces', { count: filteredOutfits.length })}
                className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-xl border border-slate-200 max-w-full overflow-x-auto no-scrollbar self-start md:self-auto shrink-0"
              >
                {SLOT_FILTERS.map((f) => {
                  const active = slotFilter === f.id;
                  const slotFilterKey =
                    f.id === 'all'
                      ? 'shop.filter.all'
                      : f.id === 'head'
                        ? 'shop.filter.head'
                        : f.id === 'neck'
                          ? 'shop.filter.neck'
                          : f.id === 'top'
                            ? 'shop.filter.top'
                            : f.id === 'paws'
                              ? 'shop.filter.paws'
                              : f.id === 'back'
                                ? 'shop.filter.back'
                                : 'shop.filter.face';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`shop-filter-${f.id}`}
                      onClick={() => setSlotFilter(f.id)}
                      className={`min-h-[40px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t(slotFilterKey)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredOutfits.map((item) => {
                const isOwned = ownedSet.has(item.id);
                const isEquipped = equippedSet.has(item.id);
                const isPreviewing = previewOutfitId === item.id;
                const canAfford = coins >= item.price;
                const itemThumb = thumbnails.outfits[item.id];
                const parentSetName = item.setId ? setNameById.get(item.setId) : null;

                return (
                  <div
                    key={item.id}
                    data-testid={`shop-outfit-${item.id}`}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isEquipped
                        ? 'border-emerald-500 bg-emerald-50/30'
                        : isPreviewing
                          ? 'border-sky-400 bg-sky-50/30'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Visible 3D Item Showcase Container */}
                      <div className="relative h-40 rounded-xl border border-slate-200 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] flex items-center justify-center overflow-hidden">
                        <button
                          type="button"
                          data-testid={`shop-preview-btn-${item.id}`}
                          aria-pressed={isPreviewing}
                          onClick={() => handleToggleTryOn(item.id, item.slot)}
                          className={`absolute top-2 right-2 z-10 min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                            isPreviewing
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-200 bg-white/95 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          {isPreviewing ? t('shop.previewing') : t('shop.tryOn')}
                        </button>

                        {itemThumb ? (
                          <img
                            src={itemThumb}
                            alt={`${item.name} 3D model`}
                            data-testid={`shop-item-3d-preview-${item.id}`}
                            className="relative z-0 w-full h-full object-contain px-3 pt-4 pb-2.5 drop-shadow-sm"
                          />
                        ) : (
                          <div
                            data-testid={`shop-item-3d-preview-fallback-${item.id}`}
                            className="flex flex-col items-center justify-center gap-1.5"
                          >
                            <span
                              className="w-10 h-10 rounded-xl border-2 border-white shadow-sm"
                              style={{ backgroundColor: item.accentHex }}
                            />
                            <span className="text-[11px] font-semibold text-slate-500">
                              3D Model
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {SLOT_LABELS[item.slot]}
                          {parentSetName ? ` · ${parentSetName}` : ''}
                        </p>
                        <div className="flex items-start justify-between gap-2 mt-0.5">
                          <p className="text-sm font-bold text-slate-900 leading-snug">
                            {item.name}
                          </p>
                          <span
                            className="w-3 h-3 rounded-full shrink-0 mt-1 border border-slate-300"
                            style={{ backgroundColor: item.accentHex }}
                          />
                        </div>
                        {activePersona === 'pink-teacher' && item.keepsPinkBowVisible && (
                          <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
                            Keeps Pink Cat’s ear bow visible
                          </p>
                        )}
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {useRussianDescriptions ? item.ruDescription : item.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-800 tabular-nums">
                        {isOwned ? 'Unlocked' : `${item.price} Coins`}
                      </span>

                      <button
                        type="button"
                        data-testid={`shop-outfit-btn-${item.id}`}
                        disabled={!isOwned && !canAfford}
                        onClick={() => {
                          const res = onPurchaseOrToggleOutfit(item.id);
                          setPreviewOutfitId(null);
                          setPreviewSetId(null);
                          setCameraAngle(
                            item.slot === 'back' && (!isOwned || !isEquipped) ? 'back' : 'front'
                          );
                          if (res.purchased) {
                            onMeow?.();
                            setPreviewReactionType('tryon');
                            setPreviewReactionNonce((n) => n + 1);
                            setFeedback({
                              message: `Unlocked and equipped ${item.name}!`,
                              tone: 'success',
                            });
                          } else if (res.reason && res.reason !== 'Already owned.') {
                            setFeedback({
                              message: res.reason,
                              tone: 'warning',
                            });
                          } else {
                            if (!isEquipped) {
                              setPreviewReactionType('tryon');
                              setPreviewReactionNonce((n) => n + 1);
                            }
                            setFeedback({
                              message: isEquipped
                                ? `Removed ${item.name}.`
                                : `Equipped ${item.name}!`,
                              tone: 'success',
                            });
                          }
                        }}
                        className={`min-h-[40px] sm:min-h-[38px] px-3.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          isEquipped
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : isOwned
                              ? 'border border-emerald-500 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                              : canAfford
                                ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? t('shop.equipped') : isOwned ? t('shop.equip') : `${item.price}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        </div>
      )}
    </div>
  );
};
