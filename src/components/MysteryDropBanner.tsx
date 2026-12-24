import React from 'react';
import { Gift, Sparkles, UserPlus, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { CAT_OUTFIT_CATALOG } from '../engine/catOutfitShopEngine';
import { RARITY_LABELS } from '../engine/socialGrowthEngine';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import type { MysteryDropRecord } from '../types/growth';
import { PromoCountdownBar } from './PromoBanner';

interface MysteryDropBannerProps {
  drop: MysteryDropRecord;
  incomingRefCode?: string | null;
  referredByCode?: string | null;
  showRussian?: boolean;
  isLinkedAccount?: boolean;
  reducedMotion?: boolean;
  onDismiss: () => void;
  onOpenOutfitShop?: () => void;
  onOpenAccountSync?: () => void;
}

export const MysteryDropBanner: React.FC<MysteryDropBannerProps> = ({
  drop,
  incomingRefCode,
  referredByCode,
  showRussian = false,
  isLinkedAccount = false,
  reducedMotion = false,
  onDismiss,
  onOpenOutfitShop,
  onOpenAccountSync,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === drop.outfitId);
  const thumbnails = React.useMemo(() => getShopThumbnailSet(), []);
  const thumb = item ? thumbnails.outfits[item.id] : undefined;
  const rarityMeta = RARITY_LABELS[drop.rarity];
  const needsReferralActivation = Boolean(incomingRefCode && !referredByCode);
  const useRussianRarity =
    (locale === 'ru' || showRussian) && !scaffolding.englishImmersionOnly;

  if (!item) return null;

  return (
    <div
      role="status"
      data-testid="mystery-drop-banner"
      className="relative overflow-hidden rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[var(--surface-card)] p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#eef4f0] dark:bg-[var(--stage-backdrop)] shrink-0 flex items-center justify-center overflow-hidden">
          {thumb ? (
            <img
              src={thumb}
              alt={`${item.name} 3D outfit`}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <Gift className="w-6 h-6 text-emerald-600" />
          )}
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {drop.source === 'referral-gift'
                ? t('mystery.referralTitle')
                : t('mystery.crateTitle')}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600 dark:text-[var(--text-muted)]">
              {useRussianRarity ? rarityMeta.ruLabel : rarityMeta.label}
            </span>
          </p>
          <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
            {item.name}
          </p>
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
            {t('mystery.equippedCoins', { coins: drop.bonusCoins })}
            {incomingRefCode ? ` · ${incomingRefCode}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {needsReferralActivation && onOpenAccountSync && (
          <button
            type="button"
            data-testid="mystery-drop-link-account-btn"
            onClick={onOpenAccountSync}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>
              {isLinkedAccount
                ? t('mystery.activateCoins')
                : t('mystery.saveClaimCoins')}
            </span>
          </button>
        )}
        {onOpenOutfitShop && (
          <button
            type="button"
            data-testid="mystery-drop-shop-btn"
            onClick={onOpenOutfitShop}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            {t('mystery.openWardrobe')}
          </button>
        )}
        <button
          type="button"
          data-testid="mystery-drop-dismiss-btn"
          onClick={onDismiss}
          aria-label={t('common.close')}
          className="w-9 h-9 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)] inline-flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <PromoCountdownBar
        bannerId={`mystery-drop-${drop.id}`}
        onComplete={onDismiss}
        reducedMotion={reducedMotion}
      />
    </div>
  );
};
