import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  Coins,
  Eye,
  RotateCw,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  CAT_OUTFIT_CATALOG,
  CAT_PERSONA_CATALOG,
  CatOutfitSlot,
  previewOutfitWithEquipped,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { CRYPTO_DROP_CATALOG } from '../engine/cryptoStoreEngine';
import { CatStage } from '../three/CatStage';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import type { CryptoItemId, CryptoTrackingHooks } from '../types/cryptoStore';
import { CatOutfitId, CatPersonaId, SceneSpec, UserProgress } from '../types/learning';
import { LinkedAccountSummary } from '../types/multiplayer';
import { CryptoStorefrontView } from './CryptoStorefrontView';

type ShopSlotFilter = 'all' | CatOutfitSlot;
type ShopPreviewPose = 'wave' | 'celebrate';
type ShopCameraAngle = 'front' | 'back';

const SLOT_FILTERS: { id: ShopSlotFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'head', label: 'Head' },
  { id: 'neck', label: 'Neck' },
  { id: 'back', label: 'Back' },
  { id: 'face', label: 'Face' },
];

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
  onSelectPersona: (persona: CatPersonaId) => void;
  onPurchaseOrToggleOutfit: (outfitId: CatOutfitId) => {
    purchased: boolean;
    reason?: string;
  };
  onUnlockCryptoItem?: (
    itemId: CryptoItemId,
    meta: { txid?: string; simulated: boolean }
  ) => { newlyUnlocked: boolean };
  onToggleEquipCryptoItem?: (itemId: CryptoItemId) => void;
  cryptoTrackingHooks?: CryptoTrackingHooks;
  onMeow?: () => void;
  onBack?: () => void;
  onOpenAccountSync?: () => void;
}

export const CatOutfitShopView: React.FC<CatOutfitShopViewProps> = ({
  progress,
  linkedAccount,
  onSelectPersona,
  onPurchaseOrToggleOutfit,
  onUnlockCryptoItem,
  onToggleEquipCryptoItem,
  cryptoTrackingHooks,
  onMeow,
  onBack,
  onOpenAccountSync,
}) => {
  const [shopSection, setShopSection] = useState<'wardrobe' | 'crypto'>('wardrobe');
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);
  const [slotFilter, setSlotFilter] = useState<ShopSlotFilter>('all');
  const [previewPose, setPreviewPose] = useState<ShopPreviewPose>('wave');
  const [cameraAngle, setCameraAngle] = useState<ShopCameraAngle>('front');
  const [previewOutfitId, setPreviewOutfitId] = useState<CatOutfitId | null>(null);
  const [previewReactionNonce, setPreviewReactionNonce] = useState(0);
  const [previewReplayNonce, setPreviewReplayNonce] = useState(0);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);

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
  const displayedOutfits = useMemo(
    () => previewOutfitWithEquipped(effectiveEquipped, previewOutfitId),
    [effectiveEquipped, previewOutfitId]
  );

  const activePersonaName =
    CAT_PERSONA_CATALOG.find((p) => p.id === activePersona)?.name ?? 'Classic Cat';
  const previewItem = previewOutfitId
    ? CAT_OUTFIT_CATALOG.find((o) => o.id === previewOutfitId) ?? null
    : null;

  const handleToggleTryOn = (itemId: CatOutfitId, slot: CatOutfitSlot) => {
    if (previewOutfitId === itemId) {
      setPreviewOutfitId(null);
      return;
    }
    setPreviewOutfitId(itemId);
    setCameraAngle(slot === 'back' ? 'back' : 'front');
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
              Cat Outfit Shop &amp; Personas
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Inspect 3D costumes, try them on your cat before buying, and switch between Classic Cat and Pink Teacher Cat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Segmented Storefront Switch: Free Coin Wardrobe vs TRON Crypto Only Drops */}
          <div
            role="tablist"
            aria-label="Storefront section"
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
              Coin Wardrobe ({CAT_OUTFIT_CATALOG.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={shopSection === 'crypto'}
              data-testid="shop-tab-crypto-vault"
              onClick={() => setShopSection('crypto')}
              className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                shopSection === 'crypto'
                  ? 'bg-slate-950 text-emerald-300 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Wallet className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              Crypto Only ({CRYPTO_DROP_CATALOG.length})
            </button>
          </div>

          <span
            data-testid="shop-coin-balance"
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
          >
            <Coins className="w-4 h-4 text-amber-600 shrink-0" />
            {coins} Coins
          </span>
          {onOpenAccountSync && (
            <button
              type="button"
              data-testid="shop-save-account-btn"
              onClick={onOpenAccountSync}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                linkedAccount
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              {linkedAccount ? 'Purchases Synced' : 'Save Purchases'}
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
          )}
        </div>
      </div>

      {shopSection === 'crypto' ? (
        <CryptoStorefrontView
          progress={progress}
          onUnlockCryptoItem={(itemId, meta) =>
            onUnlockCryptoItem
              ? onUnlockCryptoItem(itemId, meta)
              : { newlyUnlocked: false }
          }
          onToggleEquipCryptoItem={(itemId) => onToggleEquipCryptoItem?.(itemId)}
          onMeow={onMeow}
          trackingHooks={cryptoTrackingHooks}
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
                  : 'h-[132px] sm:h-[156px] lg:h-[360px] w-full bg-[#f4f7f5]'
              }
            >
              <CatStage
                scene={SHOP_PREVIEW_SCENES[previewPose]}
                professorAccessories={displayedOutfits.includes('professor-set')}
                catPersona={activePersona}
                equippedOutfits={displayedOutfits}
                cameraAngle={cameraAngle}
                reactionNonce={previewReactionNonce}
                reactionType="pet"
                replayNonce={previewReplayNonce}
                hideActionLabel={true}
                isFullscreen={isPreviewFullscreen}
                onToggleFullscreen={() => setIsPreviewFullscreen((v) => !v)}
                fullscreenTestId="shop-fullscreen-btn"
                reducedMotion={progress.reducedMotion}
                staticSceneMode={progress.staticSceneMode}
                onCatTap={() => {
                  onMeow?.();
                  setPreviewReactionNonce((n) => n + 1);
                }}
              />
            </div>

            {previewItem && (
              <div className="px-3.5 py-2 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-900 truncate">
                  Try-On Preview: <span className="font-bold">{previewItem.name}</span>
                </p>
                <button
                  type="button"
                  data-testid="shop-clear-preview-btn"
                  onClick={() => setPreviewOutfitId(null)}
                  className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline shrink-0"
                >
                  Clear
                </button>
              </div>
            )}

            <div className="px-3 py-1.5 sm:py-2 lg:px-3.5 lg:py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {activePersonaName}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums truncate">
                  {effectiveEquipped.length}{' '}
                  {effectiveEquipped.length === 1 ? 'item' : 'items'} · Drag 360°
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
                  {cameraAngle === 'front' ? 'Back View' : 'Front View'}
                </button>
                <button
                  type="button"
                  data-testid="shop-preview-pose-toggle"
                  onClick={() => {
                    const nextPose = previewPose === 'wave' ? 'celebrate' : 'wave';
                    setPreviewPose(nextPose);
                    setPreviewReplayNonce((n) => n + 1);
                  }}
                  className="min-h-[34px] lg:min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 whitespace-nowrap"
                >
                  {previewPose === 'wave' ? 'Jump Pose' : 'Wave Pose'}
                </button>
              </div>
            </div>
          </div>

          {/* Teacher Mascot Switcher with 3D Cat Portraits */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Teacher Mascot (Free Switch)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All outfits adapt cleanly to your active cat teacher across every mode.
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
                    <div className="w-24 h-20 rounded-xl border border-slate-300/70 bg-gradient-to-b from-[#e4ede7] via-[#edf3ef] to-[#d9e7de] shrink-0 flex items-center justify-center overflow-hidden">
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
                            <Check className="w-3.5 h-3.5" /> Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug line-clamp-2">
                        {progress.showRussian ? persona.ruTagline : persona.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Catalog: Filters + 3D Item Cards */}
        <section className="lg:col-span-7 space-y-4">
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

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Costumes &amp; Accessories ({CAT_OUTFIT_CATALOG.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  All costumes keep Pink Teacher Cat’s ear bow visible.
                </p>
              </div>

              {/* Slot Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter outfits by slot"
                className="inline-flex flex-wrap sm:flex-nowrap items-center gap-0.5 p-1 bg-slate-100 rounded-xl border border-slate-200 self-start md:self-auto shrink-0"
              >
                {SLOT_FILTERS.map((f) => {
                  const active = slotFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`shop-filter-${f.id}`}
                      onClick={() => setSlotFilter(f.id)}
                      className={`min-h-[40px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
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
                      <div className="relative h-40 rounded-xl border border-slate-300/70 bg-gradient-to-b from-[#e2ebe5] via-[#eef4f0] to-[#d8e7de] flex items-center justify-center overflow-hidden">
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-white/95 border border-slate-200 text-[10px] font-bold uppercase tracking-wide text-slate-600 z-10">
                          {item.slot}
                        </span>

                        <button
                          type="button"
                          data-testid={`shop-preview-btn-${item.id}`}
                          aria-pressed={isPreviewing}
                          onClick={() => handleToggleTryOn(item.id, item.slot)}
                          className={`absolute top-2 right-2 z-10 min-h-[28px] px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                            isPreviewing
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-200 bg-white/95 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          {isPreviewing ? 'Previewing' : 'Try On'}
                        </button>

                        {itemThumb ? (
                          <img
                            src={itemThumb}
                            alt={`${item.name} 3D model`}
                            data-testid={`shop-item-3d-preview-${item.id}`}
                            className="relative z-0 w-full h-full object-contain px-3 pt-5 pb-2.5 drop-shadow-sm"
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
                        <div className="flex items-start justify-between gap-2">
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
                          {progress.showRussian ? item.ruDescription : item.description}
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
                          setCameraAngle(
                            item.slot === 'back' && (!isOwned || !isEquipped) ? 'back' : 'front'
                          );
                          if (res.purchased) {
                            onMeow?.();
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
                        className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                          isEquipped
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : isOwned
                              ? 'border border-emerald-500 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                              : canAfford
                                ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? 'Equipped ✓' : isOwned ? 'Equip' : `Buy (${item.price})`}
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
