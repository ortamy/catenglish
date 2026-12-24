import React from 'react';
import { Check, Coins, Gift, Lock, Sparkles } from 'lucide-react';
import type { RoomComfortTierResolution } from '../engine/catCareAndCatalogEngine';
import {
  formatShopUnlockHint,
  type ShopItemAvailabilityResolution,
} from '../engine/shopUnlockEngine';
import type { CatItemSource, ShopUnlockCondition } from '../types/learning';

interface ShopPriceOrLockStatusProps {
  isOwned: boolean;
  source: CatItemSource;
  price: number;
  availability: ShopItemAvailabilityResolution;
  unlockCondition?: ShopUnlockCondition;
  locale: 'en' | 'ru' | 'es';
  testIdPrefix?: string;
  itemId?: string;
  unlockedLabel: string;
  readyLabel: string;
  chestHintLabel: string;
}

export const ShopPriceOrLockStatus: React.FC<ShopPriceOrLockStatusProps> = ({
  isOwned,
  source,
  price,
  availability,
  unlockCondition,
  locale,
  testIdPrefix,
  itemId,
  unlockedLabel,
  readyLabel,
  chestHintLabel,
}) => {
  const suffix = itemId ? `-${itemId}` : '';
  if (isOwned) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0 tabular-nums">
        <Check className="w-3.5 h-3.5 shrink-0" />
        {unlockedLabel}
      </span>
    );
  }

  if (availability.status === 'chest-only' || source === 'chest') {
    return (
      <span
        data-testid={testIdPrefix ? `${testIdPrefix}-chest-hint${suffix}` : undefined}
        className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-800 dark:text-purple-300 whitespace-nowrap shrink-0"
      >
        <Gift className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
        {chestHintLabel}
      </span>
    );
  }

  if (availability.status === 'locked-quest') {
    const hint = formatShopUnlockHint(unlockCondition, availability.unlockEval, locale);
    return (
      <span
        data-testid={testIdPrefix ? `${testIdPrefix}-lock-hint${suffix}` : undefined}
        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0 tabular-nums truncate max-w-[145px]"
        title={hint}
      >
        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="truncate">{hint || unlockedLabel}</span>
      </span>
    );
  }

  if (!availability.canBuyWithCoins) {
    return (
      <span
        data-testid={testIdPrefix ? `${testIdPrefix}-ready-hint` : undefined}
        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0"
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        {readyLabel}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0 tabular-nums">
      <Coins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
      {price} Coins
    </span>
  );
};

interface ShopComfortTierBadgeProps {
  comfortTier: RoomComfortTierResolution;
  locale: 'en' | 'ru' | 'es';
  badgeText: string;
  overflowText: string;
}

export const ShopComfortTierBadge: React.FC<ShopComfortTierBadgeProps> = ({
  comfortTier,
  locale,
  badgeText,
  overflowText,
}) => {
  const tierName =
    locale === 'ru'
      ? comfortTier.tier.ruLabel
      : locale === 'es'
        ? comfortTier.tier.esLabel
        : comfortTier.tier.label;

  return (
    <div
      data-testid="shop-decor-comfort-badge"
      className="flex items-center gap-1.5 flex-wrap"
    >
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/45 bg-emerald-50 dark:bg-[#122a24] text-emerald-800 dark:text-emerald-200 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums">
        <Sparkles className="w-3 h-3 shrink-0" />
        <span>{badgeText}</span>
        <span className="opacity-75">· {tierName}</span>
      </span>
      {comfortTier.isAboveHundred && (
        <span
          data-testid="shop-decor-comfort-overflow"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-[#2b2112] text-amber-800 dark:text-amber-200 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums"
        >
          {overflowText}
        </span>
      )}
    </div>
  );
};
