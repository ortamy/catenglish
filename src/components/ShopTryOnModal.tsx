import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Coins, RotateCw, Sparkles, Volume2, X } from 'lucide-react';
import type {
  CatDecorSpec,
  CatEmoteSpec,
  CatStateSpec,
  CatToySpec,
  CatWishSpec,
  LostToyMicroStory,
} from '../engine/catCareAndCatalogEngine';
import {
  MAX_LOST_TOY_STORIES_PER_DAY,
  type CatNeedKind,
} from '../engine/catCareAndCatalogEngine';
import {
  CAT_PERSONA_CATALOG,
  type CatOutfitItem,
  type CatOutfitSetQuote,
} from '../engine/catOutfitShopEngine';
import { CatStage, type StageReactionType } from '../three/CatStage';
import type {
  CatDecorId,
  CatEmoteId,
  CatOutfitId,
  CatPersonaId,
  CatStateId,
  CatToyId,
  CatWishId,
  SceneSpec,
} from '../types/learning';
import { useI18n } from '../context/I18nContext';
import { Interactive3DItemPreview } from './Interactive3DItemPreview';

export type TryOnInspectedTarget =
  | { kind: 'outfit'; item: CatOutfitItem }
  | { kind: 'set'; quote: CatOutfitSetQuote }
  | { kind: 'toy'; toy: CatToySpec }
  | { kind: 'emote'; emote: CatEmoteSpec }
  | { kind: 'wish'; wish: CatWishSpec }
  | { kind: 'state'; catState: CatStateSpec }
  | { kind: 'decor'; decor: CatDecorSpec };

interface ShopTryOnModalProps {
  open: boolean;
  onClose: () => void;
  inspectedTarget: TryOnInspectedTarget | null;
  onClearInspected: () => void;
  coins: number;
  activePersona: CatPersonaId;
  onSelectPersona: (persona: CatPersonaId) => void;
  displayedOutfits: CatOutfitId[];
  activeToyId: CatToyId | null;
  equippedDecorIds: CatDecorId[];
  ownedOutfitSet: Set<CatOutfitId>;
  equippedOutfitSet: Set<CatOutfitId>;
  ownedToyIds: CatToyId[];
  ownedEmoteIds: CatEmoteId[];
  ownedDecorIds: CatDecorId[];
  ownedWishIds: CatWishId[];
  activeWishId: CatWishId | null;
  ownedStateIds: CatStateId[];
  activeStateId: CatStateId | null;
  reducedMotion: boolean;
  staticSceneMode: boolean;
  activeStory: LostToyMicroStory;
  storiesSolvedToday: number;
  storiesRemainingToday: number;
  comfortScore: number;
  onPurchaseOrToggleOutfit: (outfitId: CatOutfitId) => { purchased: boolean; reason?: string };
  onPurchaseOrToggleOutfitSet?: (setId: CatOutfitSetQuote['set']['id']) => {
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
  onPurchaseEmote?: (emoteId: CatEmoteId) => { purchased: boolean; reason?: string };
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
  onMeow?: () => void;
  onSpeak?: (text: string) => void;
  useRussianDescriptions?: boolean;
  localizedDesc: (spec: { description: string; ruDescription: string; esDescription?: string }) => string;
  onNotify: (message: string, tone: 'success' | 'warning') => void;
}

const MODAL_STAGE_SCENES: Record<'wave' | 'celebrate', SceneSpec> = {
  wave: {
    sceneId: 'studio-neutral',
    action: 'waveHello',
    mood: 'happy',
    accessibleText: 'Interactive 360 degree 3D try-on preview of your cat mascot.',
    caption: 'Drag anywhere to rotate 360° or tap your cat!',
  },
  celebrate: {
    sceneId: 'studio-neutral',
    action: 'pounceSpring',
    mood: 'happy',
    accessibleText: 'Celebration jump preview of your cat mascot.',
    caption: 'Celebration jump preview!',
  },
};

export const ShopTryOnModal: React.FC<ShopTryOnModalProps> = ({
  open,
  onClose,
  inspectedTarget,
  onClearInspected,
  coins,
  activePersona,
  onSelectPersona,
  displayedOutfits,
  activeToyId,
  equippedDecorIds,
  ownedOutfitSet,
  equippedOutfitSet,
  ownedToyIds,
  ownedEmoteIds,
  ownedDecorIds,
  ownedWishIds,
  activeWishId,
  ownedStateIds,
  activeStateId,
  reducedMotion,
  staticSceneMode,
  activeStory,
  storiesSolvedToday,
  storiesRemainingToday,
  comfortScore,
  onPurchaseOrToggleOutfit,
  onPurchaseOrToggleOutfitSet,
  onPurchaseOrToggleToy,
  onPurchaseEmote,
  onPurchaseOrToggleDecor,
  onPurchaseOrToggleWish,
  onPurchaseOrToggleState,
  onPerformCatCareNeed,
  onSolveLostToyStory,
  onMeow,
  onSpeak,
  useRussianDescriptions = false,
  localizedDesc,
  onNotify,
}) => {
  const { t } = useI18n();
  const useRussian = useRussianDescriptions;

  const [cameraAngle, setCameraAngle] = useState<'front' | 'back'>('front');
  const [previewPose, setPreviewPose] = useState<'wave' | 'celebrate'>('wave');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('tryon');
  const [replayNonce, setReplayNonce] = useState(0);
  const [modalFeedback, setModalFeedback] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);
  const [storyMessage, setStoryMessage] = useState<{
    text: string;
    tone: 'success' | 'warning';
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setIsFullscreen(false);
      setModalFeedback(null);
      setStoryMessage(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, isFullscreen, onClose]);

  useEffect(() => {
    if (!open || !inspectedTarget) return;
    setModalFeedback(null);
    setStoryMessage(null);
    if (inspectedTarget.kind === 'outfit') {
      setCameraAngle(inspectedTarget.item.slot === 'back' ? 'back' : 'front');
      setReactionType('tryon');
    } else if (inspectedTarget.kind === 'set') {
      setCameraAngle('front');
      setReactionType('tryon');
    } else if (inspectedTarget.kind === 'toy') {
      setCameraAngle('front');
      setReactionType(inspectedTarget.toy.stageReaction);
    } else if (inspectedTarget.kind === 'emote') {
      setCameraAngle('front');
      setReactionType(inspectedTarget.emote.stageReaction);
    } else if (inspectedTarget.kind === 'wish') {
      setCameraAngle('front');
      setReactionType(inspectedTarget.wish.stageReaction);
    } else if (inspectedTarget.kind === 'state') {
      setCameraAngle('front');
      setReactionType(inspectedTarget.catState.stageReaction);
    } else if (inspectedTarget.kind === 'decor') {
      setCameraAngle('front');
      setReactionType('happy');
    }
    setReactionNonce((n) => n + 1);
  }, [open, inspectedTarget]);

  if (!open) return null;

  const triggerReaction = (nextReaction: StageReactionType) => {
    setReactionType(nextReaction);
    setReactionNonce((n) => n + 1);
  };

  // Resolve stage props including previewed toy or decor
  const stageToyId =
    inspectedTarget?.kind === 'toy' ? inspectedTarget.toy.id : activeToyId;
  const stageDecorIds: CatDecorId[] =
    inspectedTarget?.kind === 'decor'
      ? Array.from(new Set([...equippedDecorIds, inspectedTarget.decor.id]))
      : equippedDecorIds;

  const activePersonaMeta =
    CAT_PERSONA_CATALOG.find((p) => p.id === activePersona) ?? CAT_PERSONA_CATALOG[0];

  const showLostToyDrawer =
    inspectedTarget?.kind === 'wish' &&
    Boolean(inspectedTarget.wish.opensLostToyStory) &&
    ownedWishIds.includes(inspectedTarget.wish.id);

  const renderTargetActionArea = () => {
    if (!inspectedTarget) {
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
          <p className="text-xs font-bold text-slate-900">
            {t('shop.tryonModal.currentLookTitle')}
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('shop.tryonModal.currentLookDesc', {
              count: displayedOutfits.length,
              comfort: comfortScore,
            })}
          </p>
        </div>
      );
    }

    if (inspectedTarget.kind === 'outfit') {
      const item = inspectedTarget.item;
      const isOwned = ownedOutfitSet.has(item.id);
      const isEquipped = equippedOutfitSet.has(item.id);
      const canAfford = coins >= item.price;
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {t('shop.tryOnPreview')}
              </p>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">{item.name}</h3>
            </div>
            <button
              type="button"
              data-testid="shop-clear-preview-btn"
              onClick={onClearInspected}
              className="text-xs font-semibold text-emerald-800 hover:underline shrink-0"
            >
              {t('common.clear')}
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{localizedDesc(item)}</p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
            {isOwned ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                <Check className="w-3.5 h-3.5 shrink-0" />
                {t('shop.status.owned')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {item.price} Coins
              </span>
            )}
            <button
              type="button"
              data-testid="shop-tryon-modal-action-btn"
              disabled={!isOwned && !canAfford}
              onClick={() => {
                const res = onPurchaseOrToggleOutfit(item.id);
                if (res.purchased) {
                  onMeow?.();
                  triggerReaction('tryon');
                  const msg = `Unlocked and equipped ${item.name}!`;
                  setModalFeedback({ message: msg, tone: 'success' });
                  onNotify(msg, 'success');
                } else if (res.reason && res.reason !== 'Already owned.') {
                  setModalFeedback({ message: res.reason, tone: 'warning' });
                } else {
                  triggerReaction('tryon');
                  const msg = isEquipped ? `Removed ${item.name}.` : `Equipped ${item.name}!`;
                  setModalFeedback({ message: msg, tone: 'success' });
                  onNotify(msg, 'success');
                }
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                isEquipped
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : isOwned
                    ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                    : canAfford
                      ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isEquipped ? t('shop.equipped') : isOwned ? t('shop.equip') : t('shop.buy')}
            </button>
          </div>
        </div>
      );
    }

    if (inspectedTarget.kind === 'set') {
      const q = inspectedTarget.quote;
      const canAfford = coins >= q.missingBundlePrice;
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {t('shop.tryOnPreview')} · {q.items.length} pcs
              </p>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">{q.set.name}</h3>
            </div>
            <button
              type="button"
              data-testid="shop-clear-preview-btn"
              onClick={onClearInspected}
              className="text-xs font-semibold text-emerald-800 hover:underline shrink-0"
            >
              {t('common.clear')}
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {useRussian ? q.set.ruSubtitle : q.set.subtitle}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
            {q.isFullyOwned ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                <Check className="w-3.5 h-3.5 shrink-0" />
                {t('shop.status.owned')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {q.missingBundlePrice} Coins
              </span>
            )}
            {onPurchaseOrToggleOutfitSet && (
              <button
                type="button"
                data-testid="shop-tryon-modal-action-btn"
                disabled={!q.isFullyOwned && !canAfford}
                onClick={() => {
                  const res = onPurchaseOrToggleOutfitSet(q.set.id);
                  if (res.purchased) {
                    onMeow?.();
                    triggerReaction('tryon');
                    const msg = `Unlocked & equipped ${q.set.name}!`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  } else if (res.reason && res.reason !== 'Already owned.') {
                    setModalFeedback({ message: res.reason, tone: 'warning' });
                  } else {
                    triggerReaction('tryon');
                    const msg = q.isFullyEquipped ? `Removed ${q.set.name}.` : `Equipped ${q.set.name}!`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  }
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                  q.isFullyEquipped
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : q.isFullyOwned
                      ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                      : canAfford
                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {q.isFullyEquipped
                  ? t('shop.setEquipped')
                  : q.isFullyOwned
                    ? t('shop.equipSet')
                    : t('shop.buySet')}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (inspectedTarget.kind === 'toy') {
      const toy = inspectedTarget.toy;
      const isOwned = ownedToyIds.includes(toy.id);
      const isActive = isOwned && activeToyId === toy.id;
      const canAfford = coins >= toy.price;
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{toy.name}</h3>
            <button
              type="button"
              data-testid="shop-clear-preview-btn"
              onClick={onClearInspected}
              className="text-xs font-semibold text-emerald-800 hover:underline shrink-0"
            >
              {t('common.clear')}
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{localizedDesc(toy)}</p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
            {isOwned ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                <Check className="w-3.5 h-3.5 shrink-0" />
                {t('shop.status.owned')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {toy.price} Coins
              </span>
            )}
            {onPurchaseOrToggleToy && (
              <button
                type="button"
                data-testid="shop-tryon-modal-action-btn"
                disabled={!isOwned && !canAfford}
                onClick={() => {
                  const res = onPurchaseOrToggleToy(toy.id);
                  if (res.purchased || res.equipped) {
                    onMeow?.();
                    triggerReaction(toy.stageReaction);
                    const msg = res.purchased ? `Unlocked & brought out ${toy.name}!` : `Placed ${toy.name}!`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  } else if (res.reason) {
                    setModalFeedback({ message: res.reason, tone: 'warning' });
                  } else {
                    const msg = `Put ${toy.name} away.`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  }
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : isOwned
                      ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                      : canAfford
                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isActive ? t('shop.toy.putAway') : isOwned ? t('shop.toy.placeActive') : t('shop.buy')}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (inspectedTarget.kind === 'emote') {
      const emote = inspectedTarget.emote;
      const isOwned = ownedEmoteIds.includes(emote.id);
      const canAfford = coins >= emote.price;
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{emote.name}</h3>
            <button
              type="button"
              data-testid="shop-clear-preview-btn"
              onClick={onClearInspected}
              className="text-xs font-semibold text-emerald-800 hover:underline shrink-0"
            >
              {t('common.clear')}
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{localizedDesc(emote)}</p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
            {emote.starter || isOwned ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                <Check className="w-3.5 h-3.5 shrink-0" />
                {t('shop.status.owned')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {emote.price} Coins
              </span>
            )}
            <button
              type="button"
              data-testid="shop-tryon-modal-action-btn"
              disabled={!isOwned && !canAfford}
              onClick={() => {
                if (isOwned) {
                  triggerReaction(emote.stageReaction);
                  onMeow?.();
                  setModalFeedback({ message: `${emote.name}: "${emote.englishCue}"`, tone: 'success' });
                  return;
                }
                const res = onPurchaseEmote?.(emote.id);
                if (res?.purchased) {
                  triggerReaction(emote.stageReaction);
                  onMeow?.();
                  const msg = `Unlocked ${emote.name}!`;
                  setModalFeedback({ message: msg, tone: 'success' });
                  onNotify(msg, 'success');
                } else if (res?.reason) {
                  setModalFeedback({ message: res.reason, tone: 'warning' });
                }
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                isOwned
                  ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                  : canAfford
                    ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isOwned ? t('shop.emote.play') : t('shop.buy')}
            </button>
          </div>
        </div>
      );
    }

    if (inspectedTarget.kind === 'decor') {
      const decor = inspectedTarget.decor;
      const isOwned = ownedDecorIds.includes(decor.id);
      const isEquipped = isOwned && equippedDecorIds.includes(decor.id);
      const canAfford = coins >= decor.price;
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{decor.name}</h3>
            <button
              type="button"
              data-testid="shop-clear-preview-btn"
              onClick={onClearInspected}
              className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              {t('common.clear')}
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{localizedDesc(decor)}</p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
            {isOwned ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                <Check className="w-3.5 h-3.5 shrink-0" />
                {t('shop.status.owned')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {decor.price} Coins
              </span>
            )}
            {onPurchaseOrToggleDecor && (
              <button
                type="button"
                data-testid="shop-tryon-modal-action-btn"
                disabled={!isOwned && !canAfford}
                onClick={() => {
                  const res = onPurchaseOrToggleDecor(decor.id);
                  if (res.purchased || res.equipped) {
                    onMeow?.();
                    triggerReaction('happy');
                    const msg = res.purchased
                      ? `Unlocked & placed ${decor.name}!`
                      : `Placed ${decor.name} in room!`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  } else if (res.reason) {
                    setModalFeedback({ message: res.reason, tone: 'warning' });
                  } else {
                    const msg = `Stored ${decor.name} away.`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  }
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                  isEquipped
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : isOwned
                      ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                      : canAfford
                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isEquipped
                  ? t('shop.decor.removeStudio')
                  : isOwned
                    ? t('shop.decor.placeStudio')
                    : t('shop.buy')}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (inspectedTarget.kind === 'wish') {
      const wish = inspectedTarget.wish;
      const isOwned = ownedWishIds.includes(wish.id);
      const isActive = isOwned && activeWishId === wish.id;
      const canAfford = coins >= wish.price;
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{wish.name}</h3>
            <button
              type="button"
              data-testid="shop-clear-preview-btn"
              onClick={onClearInspected}
              className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              {t('common.clear')}
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{localizedDesc(wish)}</p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
            {isOwned ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                <Check className="w-3.5 h-3.5 shrink-0" />
                {t('shop.status.owned')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                {wish.price} Coins
              </span>
            )}
            {onPurchaseOrToggleWish && (
              <button
                type="button"
                data-testid="shop-tryon-modal-action-btn"
                disabled={!isOwned && !canAfford}
                onClick={() => {
                  const res = onPurchaseOrToggleWish(wish.id);
                  if (res.purchased || res.activated) {
                    onMeow?.();
                    triggerReaction(wish.stageReaction);
                    if (wish.needKind && onPerformCatCareNeed) {
                      onPerformCatCareNeed(wish.needKind);
                    }
                    const msg = res.purchased ? `Unlocked ${wish.name}!` : `${wish.name}: "${wish.englishCue}"`;
                    setModalFeedback({ message: msg, tone: 'success' });
                    onNotify(msg, 'success');
                  } else if (res.reason) {
                    setModalFeedback({ message: res.reason, tone: 'warning' });
                  } else {
                    const msg = `Paused ${wish.name}.`;
                    setModalFeedback({ message: msg, tone: 'success' });
                  }
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : isOwned
                      ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                      : canAfford
                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isActive
                  ? t('shop.wish.active')
                  : isOwned
                    ? t('shop.wish.grant')
                    : t('shop.buy')}
              </button>
            )}
          </div>
        </div>
      );
    }

    const st = inspectedTarget.catState;
    const isOwned = ownedStateIds.includes(st.id);
    const isActive = isOwned && activeStateId === st.id;
    const canAfford = coins >= st.price;
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">{st.name}</h3>
          <button
            type="button"
            data-testid="shop-clear-preview-btn"
            onClick={onClearInspected}
            className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
          >
            {t('common.clear')}
          </button>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{localizedDesc(st)}</p>
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-100">
          {st.starter || isOwned ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
              <Check className="w-3.5 h-3.5 shrink-0" />
              {t('shop.status.owned')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              {st.price} Coins
            </span>
          )}
          {onPurchaseOrToggleState && (
            <button
              type="button"
              data-testid="shop-tryon-modal-action-btn"
              disabled={!isOwned && !canAfford}
              onClick={() => {
                const res = onPurchaseOrToggleState(st.id);
                if (res.purchased || res.activated) {
                  onMeow?.();
                  triggerReaction(st.stageReaction);
                  const msg = res.purchased ? `Unlocked ${st.name}!` : `Activated ${st.name}!`;
                  setModalFeedback({ message: msg, tone: 'success' });
                  onNotify(msg, 'success');
                } else if (res.reason) {
                  setModalFeedback({ message: res.reason, tone: 'warning' });
                }
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : isOwned
                    ? 'border border-emerald-500 text-emerald-800 bg-white hover:bg-emerald-50'
                    : canAfford
                      ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isActive
                ? t('shop.state.active')
                : isOwned
                  ? t('shop.state.activate')
                  : t('shop.buy')}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="shop-tryon-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t('shop.tryonModal.title')}
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col">
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 sticky top-0 z-20 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              {t('shop.tryonModal.title')}
            </h2>
          </div>
          <button
            type="button"
            data-testid="shop-tryon-modal-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Interactive 360 Stage */}
          <div className="lg:col-span-7 space-y-3">
            <div
              data-testid="shop-live-3d-preview"
              className={
                isFullscreen
                  ? 'fixed inset-0 z-50 bg-[#f4f7f5] flex flex-col overflow-hidden'
                  : 'rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs'
              }
            >
              <div
                className={
                  isFullscreen
                    ? 'flex-1 min-h-0 w-full bg-[#f4f7f5]'
                    : 'h-[250px] sm:h-[320px] lg:h-[380px] w-full bg-[#f4f7f5]'
                }
              >
                <CatStage
                  scene={MODAL_STAGE_SCENES[previewPose]}
                  professorAccessories={displayedOutfits.includes('professor-set')}
                  catPersona={activePersona}
                  equippedOutfits={displayedOutfits}
                  activeToyId={stageToyId}
                  equippedDecorIds={stageDecorIds}
                  cameraAngle={cameraAngle}
                  reactionNonce={reactionNonce}
                  reactionType={reactionType}
                  replayNonce={replayNonce}
                  hideActionLabel={true}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={() => setIsFullscreen((v) => !v)}
                  fullscreenTestId="shop-fullscreen-btn"
                  reducedMotion={reducedMotion}
                  staticSceneMode={staticSceneMode}
                  onCatTap={() => {
                    onMeow?.();
                    triggerReaction('pet');
                  }}
                />
              </div>

              <div className="px-3.5 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {activePersonaMeta.name}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums truncate">
                    {displayedOutfits.length} · 360° · {t('shop.care.comfort', { score: comfortScore })}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="shop-camera-angle-toggle"
                    onClick={() => setCameraAngle((p) => (p === 'front' ? 'back' : 'front'))}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5 shrink-0" />
                    {cameraAngle === 'front' ? t('shop.backView') : t('shop.frontView')}
                  </button>
                  <button
                    type="button"
                    data-testid="shop-preview-pose-toggle"
                    onClick={() => {
                      const nextPose = previewPose === 'wave' ? 'celebrate' : 'wave';
                      setPreviewPose(nextPose);
                      triggerReaction(nextPose === 'celebrate' ? 'celebrate' : 'tryon');
                      setReplayNonce((n) => n + 1);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 whitespace-nowrap shrink-0"
                  >
                    {previewPose === 'wave' ? t('shop.jumpPose') : t('shop.wavePose')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Boy / Girl Variant Switcher + Purchase/Equip Controls */}
          <div className="lg:col-span-5 space-y-4">
            {/* Boy / Girl Variant Switcher */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t('shop.tryonModal.variantTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t('shop.teacherMascotDesc')}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {CAT_PERSONA_CATALOG.map((persona) => {
                  const isSelected = activePersona === persona.id;
                  const genderLabel =
                    persona.id === 'classic'
                      ? t('shop.persona.boyLabel')
                      : t('shop.persona.girlLabel');
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      data-testid={`shop-persona-${persona.id}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        onSelectPersona(persona.id);
                        onMeow?.();
                        triggerReaction('happy');
                        setModalFeedback({
                          message: `${genderLabel} · ${persona.name}`,
                          tone: 'success',
                        });
                      }}
                      className={`rounded-xl border p-2.5 text-left transition-colors flex flex-col gap-2 ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="h-20 w-full rounded-lg border border-slate-200 bg-gradient-to-b from-[#e4ede7] via-[#edf3ef] to-[#d9e7de] overflow-hidden">
                        <Interactive3DItemPreview
                          descriptor={{ kind: 'persona', id: persona.id }}
                          accentHex={persona.coatColors[1]}
                          reducedMotion={reducedMotion}
                          staticSceneMode={staticSceneMode}
                          testId={`shop-persona-3d-preview-${persona.id}`}
                          ariaLabel={`${persona.name} 3D model`}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 min-w-0">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-emerald-700">{genderLabel}</p>
                          <p className="text-xs font-bold text-slate-900 truncate">{persona.name}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {modalFeedback && (
              <p
                role="status"
                className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                  modalFeedback.tone === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {modalFeedback.message}
              </p>
            )}

            {/* Focused Item Action Card */}
            {renderTargetActionArea()}

            {/* Lost-Toy Mystery Wish Interactive Story (strictly English story content) */}
            {showLostToyDrawer && (
              <div
                data-testid="shop-lost-toy-card"
                className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      {t('shop.care.lostToyTitle')} ({storiesSolvedToday}/{MAX_LOST_TOY_STORIES_PER_DAY})
                    </p>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">{activeStory.title}</h4>
                  </div>
                  {onSpeak && (
                    <button
                      type="button"
                      onClick={() => onSpeak(activeStory.storyText)}
                      aria-label="Listen to story in English"
                      className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center shrink-0"
                    >
                      <Volume2 className="w-4 h-4 text-emerald-700" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-700 leading-relaxed bg-white rounded-lg border border-slate-200/80 p-2.5">
                  {activeStory.storyText}
                </p>
                <p className="text-xs font-bold text-slate-900">{activeStory.question}</p>

                <div className="space-y-1.5">
                  {activeStory.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      data-testid={`shop-lost-toy-opt-${idx}`}
                      onClick={() => {
                        if (!onSolveLostToyStory) return;
                        const res = onSolveLostToyStory(activeStory.id, idx);
                        if (res.correct) {
                          triggerReaction('celebrate');
                          setStoryMessage({
                            text: res.rewardClaimed
                              ? `${activeStory.resolutionText} (+${res.awardedXp} XP & +${res.awardedCoins} Coins)`
                              : activeStory.resolutionText,
                            tone: 'success',
                          });
                        } else {
                          triggerReaction('oops');
                          setStoryMessage({
                            text: 'Not quite — check the English clue words above and try again!',
                            tone: 'warning',
                          });
                        }
                      }}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 text-left text-xs font-semibold text-slate-800 transition-colors"
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {storyMessage && (
                  <p
                    role="status"
                    className={`text-xs font-semibold rounded-lg px-2.5 py-2 border ${
                      storyMessage.tone === 'warning'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {storyMessage.text}
                  </p>
                )}

                {storiesRemainingToday === 0 && (
                  <p className="text-[11px] text-slate-500">{t('shop.care.dailyLimitNote')}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
