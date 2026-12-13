import React from 'react';
import { Gift, Sparkles, UserPlus, X } from 'lucide-react';
import { CAT_OUTFIT_CATALOG } from '../engine/catOutfitShopEngine';
import { RARITY_LABELS } from '../engine/socialGrowthEngine';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import type { MysteryDropRecord } from '../types/growth';

interface MysteryDropBannerProps {
  drop: MysteryDropRecord;
  incomingRefCode?: string | null;
  referredByCode?: string | null;
  showRussian?: boolean;
  isLinkedAccount?: boolean;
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
  onDismiss,
  onOpenOutfitShop,
  onOpenAccountSync,
}) => {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === drop.outfitId);
  const thumbnails = React.useMemo(() => getShopThumbnailSet(), []);
  const thumb = item ? thumbnails.outfits[item.id] : undefined;
  const rarityMeta = RARITY_LABELS[drop.rarity];
  const needsReferralActivation = Boolean(incomingRefCode && !referredByCode);

  if (!item) return null;

  return (
    <div
      role="status"
      data-testid="mystery-drop-banner"
      className="rounded-2xl border border-emerald-300 bg-white p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-16 h-16 rounded-xl border border-slate-200 bg-[#eef4f0] shrink-0 flex items-center justify-center overflow-hidden">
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
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {drop.source === 'referral-gift'
                ? showRussian
                  ? 'Сюрприз по приглашению!'
                  : 'Lucky Mystery Gift Drop!'
                : showRussian
                  ? 'Тайный сундук открыт!'
                  : 'Mystery Crate Unlocked!'}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600">
              {showRussian ? rarityMeta.ruLabel : rarityMeta.label}
            </span>
          </p>
          <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
            {item.name}
          </p>
          <p className="text-xs text-slate-600 tabular-nums">
            {showRussian
              ? `Надето на вашего 3D-котика · +${drop.bonusCoins} монет`
              : `Added & equipped on your 3D cat · +${drop.bonusCoins} Coins`}
            {incomingRefCode ? ` · Invite: ${incomingRefCode}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {needsReferralActivation && onOpenAccountSync && (
          <button
            type="button"
            data-testid="mystery-drop-link-account-btn"
            onClick={onOpenAccountSync}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
            <span>
              {isLinkedAccount
                ? 'Activate +35 Coins'
                : 'Save & Claim +35 Coins'}
            </span>
          </button>
        )}
        {onOpenOutfitShop && (
          <button
            type="button"
            data-testid="mystery-drop-shop-btn"
            onClick={onOpenOutfitShop}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800"
          >
            {showRussian ? 'В гардероб' : 'Open Wardrobe'}
          </button>
        )}
        <button
          type="button"
          data-testid="mystery-drop-dismiss-btn"
          onClick={onDismiss}
          aria-label="Dismiss mystery drop notification"
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
