import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { CRYPTO_WALLET_CONFIG } from '../config/cryptoWalletConfig';
import {
  applyEquipCryptoItem,
  CRYPTO_DROP_CATALOG,
  CRYPTO_FILTER_TABS,
  estimateTrxAmount,
  filterCryptoCatalog,
  getCryptoDropById,
  isCryptoItemEquipped,
  isValidCryptoItemId,
  resolveEffectiveCryptoLoadout,
} from '../engine/cryptoStoreEngine';
import type {
  CryptoDropItem,
  CryptoFilterTab,
  CryptoItemId,
  CryptoLoadout,
  CryptoTrackingHooks,
} from '../types/cryptoStore';
import type { UserProgress } from '../types/learning';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { CryptoPreviewStage } from './CryptoPreviewStage';
import { TronCheckoutModal } from './TronCheckoutModal';

interface CryptoStorefrontViewProps {
  progress: UserProgress;
  previewCryptoLoadout?: CryptoLoadout | null;
  onChangePreviewCryptoLoadout?: React.Dispatch<React.SetStateAction<CryptoLoadout | null>>;
  onUnlockCryptoItem: (
    itemId: CryptoItemId,
    meta: { txid?: string; simulated: boolean; verified?: boolean }
  ) => { newlyUnlocked: boolean };
  onToggleEquipCryptoItem: (itemId: CryptoItemId) => void;
  onMeow?: () => void;
  trackingHooks?: CryptoTrackingHooks;
}

const DEFAULT_FUNNEL_DISPATCH = (
  eventName: string,
  detail: Record<string, unknown>
) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(`catenglish:crypto_${eventName}`, { detail })
    );
  }
};

export const CryptoStorefrontView: React.FC<CryptoStorefrontViewProps> = ({
  progress,
  previewCryptoLoadout,
  onChangePreviewCryptoLoadout,
  onUnlockCryptoItem,
  onToggleEquipCryptoItem,
  onMeow,
  trackingHooks,
}) => {
  const [filterTab, setFilterTab] = useState<CryptoFilterTab>('all');
  const [previewItemId, setPreviewItemId] = useState<CryptoItemId>(
    CRYPTO_DROP_CATALOG[0].id
  );
  const [checkoutItem, setCheckoutItem] = useState<CryptoDropItem | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [localPreviewLoadout, setLocalPreviewLoadout] = useState<CryptoLoadout | null>(null);

  const activePreviewLoadout =
    previewCryptoLoadout !== undefined ? previewCryptoLoadout : localPreviewLoadout;
  const setActivePreviewLoadout = onChangePreviewCryptoLoadout ?? setLocalPreviewLoadout;

  const ownedSet = useMemo(
    () =>
      new Set<CryptoItemId>(
        (progress.ownedCryptoItemIds ?? []).filter((id): id is CryptoItemId =>
          isValidCryptoItemId(id)
        )
      ),
    [progress.ownedCryptoItemIds]
  );

  const effectiveLoadout = useMemo(
    () => resolveEffectiveCryptoLoadout(progress),
    [progress]
  );

  const displayLoadout = useMemo<CryptoLoadout>(
    () => ({
      locationId: activePreviewLoadout?.locationId ?? effectiveLoadout.locationId,
      trailId: activePreviewLoadout?.trailId ?? effectiveLoadout.trailId,
      auraId: activePreviewLoadout?.auraId ?? effectiveLoadout.auraId,
      gambitFlairId: activePreviewLoadout?.gambitFlairId ?? effectiveLoadout.gambitFlairId,
    }),
    [activePreviewLoadout, effectiveLoadout]
  );

  const hasDemoPreview = Boolean(
    activePreviewLoadout &&
      (activePreviewLoadout.locationId ||
        activePreviewLoadout.trailId ||
        activePreviewLoadout.auraId ||
        activePreviewLoadout.gambitFlairId)
  );

  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );

  const filteredItems = useMemo(
    () => filterCryptoCatalog(filterTab),
    [filterTab]
  );

  const previewItem = useMemo(
    () => getCryptoDropById(previewItemId) ?? CRYPTO_DROP_CATALOG[0],
    [previewItemId]
  );

  const wiredHooks: CryptoTrackingHooks = useMemo(
    () => ({
      onCheckoutOpen: (item) => {
        DEFAULT_FUNNEL_DISPATCH('checkout_open', {
          itemId: item.id,
          priceUsdt: item.priceUsdt,
        });
        trackingHooks?.onCheckoutOpen?.(item);
      },
      onAddressCopy: (item, address) => {
        DEFAULT_FUNNEL_DISPATCH('address_copy', {
          itemId: item.id,
          address,
        });
        trackingHooks?.onAddressCopy?.(item, address);
      },
      onQrScanIntent: (item, address) => {
        DEFAULT_FUNNEL_DISPATCH('qr_scan_intent', {
          itemId: item.id,
          address,
        });
        trackingHooks?.onQrScanIntent?.(item, address);
      },
      onPaymentSubmitted: (item, payload) => {
        DEFAULT_FUNNEL_DISPATCH('payment_submitted', {
          itemId: item.id,
          ...payload,
        });
        trackingHooks?.onPaymentSubmitted?.(item, payload);
      },
    }),
    [trackingHooks]
  );

  const handleOpenCheckout = (item: CryptoDropItem) => {
    setPreviewItemId(item.id);
    wiredHooks.onCheckoutOpen?.(item);
    setCheckoutItem(item);
  };

  return (
    <div
      data-testid="crypto-storefront-view"
      className="space-y-5"
    >
      {/* Clean Light Section Intro Matching Coin Wardrobe */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="font-mono font-bold text-emerald-700 tracking-wider">
              CRYPTO ONLY
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-700">{CRYPTO_WALLET_CONFIG.network}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-500 tabular-nums">
              {ownedSet.size}/{CRYPTO_DROP_CATALOG.length} unlocked
            </span>
          </div>

          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            Collector 3D Scenes, Trails &amp; Auras
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Every English lesson stays 100% free. These collector 3D accents, pawprint trails, and Gambit FX drops unlock exclusively with{' '}
            <span className="font-semibold text-slate-900">USDT (TRC-20)</span> or{' '}
            <span className="font-semibold text-slate-900">TRX</span> — zero pay-to-win bonuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-emerald-600" />
              Verified Vault Network
            </p>
            <p className="font-mono font-bold text-slate-900 mt-0.5">
              {CRYPTO_WALLET_CONFIG.network}
            </p>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {hasDemoPreview && (
        <div
          data-testid="crypto-demo-preview-banner"
          className="rounded-xl border border-sky-200 bg-sky-50 text-sky-900 px-4 py-2.5 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <Eye className="w-4 h-4 text-sky-600 shrink-0" />
            Session Demo Preview active — not unlocked or saved to your account.
          </span>
          <button
            type="button"
            onClick={() => setActivePreviewLoadout(null)}
            className="min-h-[30px] px-2.5 rounded-lg border border-sky-200 bg-white hover:bg-sky-100 text-xs font-bold text-sky-900 transition-colors"
          >
            Clear Preview
          </button>
        </div>
      )}

      {/* 2-Column Interactive Light 3D Previewer + Drop Catalog */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <CryptoPreviewStage
            catPersona={progress.activeCatPersona ?? 'classic'}
            equippedOutfits={equippedOutfits}
            equippedLoadout={displayLoadout}
            previewItem={previewItem}
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
            onCatTap={onMeow}
          />
        </div>

        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          {/* Filter Bar Matching Coin Wardrobe */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium min-w-0">
              <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Select any drop to preview live in 3D before unlocking</span>
            </div>

            <div
              role="tablist"
              aria-label="Filter Crypto Only drops"
              className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-xl border border-slate-200 max-w-full overflow-x-auto no-scrollbar self-start md:self-auto shrink-0"
            >
              {CRYPTO_FILTER_TABS.map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`crypto-filter-${tab.id}`}
                    onClick={() => setFilterTab(tab.id)}
                    className={`min-h-[40px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drop Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredItems.map((item) => {
              const isOwned = ownedSet.has(item.id);
              const isEquipped = isCryptoItemEquipped(effectiveLoadout, item.id);
              const isPreviewing = previewItem.id === item.id;
              const trxEst = estimateTrxAmount(item.priceUsdt);

              return (
                <article
                  key={item.id}
                  data-testid={`crypto-drop-card-${item.id}`}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    isEquipped
                      ? 'border-emerald-500 bg-emerald-50/30'
                      : isPreviewing
                        ? 'border-sky-400 bg-sky-50/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Light Studio Showcase Tile Matching Coin Wardrobe */}
                    <div className="relative h-36 rounded-xl border border-slate-200 bg-gradient-to-b from-[#e4ede7] via-[#eef4f0] to-[#d9e7de] px-3.5 py-3 flex flex-col justify-between overflow-hidden">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-600 truncate">
                          {item.dropCode} · {item.slotLabel}
                        </span>
                        <span className="font-bold text-emerald-700 tracking-wider shrink-0">
                          CRYPTO ONLY
                        </span>
                      </div>

                      <div className="flex items-center gap-3 my-auto">
                        <div className="w-11 h-11 rounded-xl border border-slate-200 bg-white shadow-xs flex items-center justify-center shrink-0">
                          {item.category === 'trails-fx' ? (
                            <Flame className="w-5 h-5" style={{ color: item.accentHex }} />
                          ) : (
                            <Sparkles className="w-5 h-5" style={{ color: item.accentHex }} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-slate-500">
                            {item.rarity}
                          </p>
                          <p className="font-display text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                            {item.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 truncate">
                          {item.noPayToWinNote}
                        </span>

                        <button
                          type="button"
                          data-testid={`crypto-preview-btn-${item.id}`}
                          aria-pressed={isPreviewing}
                          onClick={() => {
                            setPreviewItemId(item.id);
                            onMeow?.();
                          }}
                          className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                            isPreviewing
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-200 bg-white/95 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          {isPreviewing ? 'Previewing' : 'Preview in Scene'}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-800 leading-snug">
                          {item.tagline}
                        </p>
                        <span
                          className="w-3 h-3 rounded-full shrink-0 mt-0.5 border border-slate-300"
                          style={{ backgroundColor: item.accentHex }}
                        />
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Footer Price + Action Matching Coin Wardrobe */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      {isOwned ? (
                        <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          Unlocked in Vault
                        </span>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-slate-900">
                            {item.priceUsdt.toFixed(2)}{' '}
                            <span className="text-emerald-700 text-xs">USDT</span>
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            ~{trxEst} TRX · TRC-20
                          </p>
                        </>
                      )}
                    </div>

                    {isOwned ? (
                      <button
                        type="button"
                        data-testid={`crypto-equip-btn-${item.id}`}
                        onClick={() => {
                          onToggleEquipCryptoItem(item.id);
                          setPreviewItemId(item.id);
                          onMeow?.();
                          setStatusMessage(
                            isEquipped
                              ? `Unequipped ${item.name}.`
                              : `Equipped ${item.name} in your active 3D loadout.`
                          );
                        }}
                        className={`min-h-[40px] sm:min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors ${
                          isEquipped
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'border border-emerald-500 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                        }`}
                      >
                        {isEquipped ? 'Equipped ✓' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`crypto-unlock-btn-${item.id}`}
                        onClick={() => handleOpenCheckout(item)}
                        className="min-h-[40px] sm:min-h-[38px] px-4 rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Unlock via TRON
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <TronCheckoutModal
        item={checkoutItem}
        alreadyUnlocked={checkoutItem ? ownedSet.has(checkoutItem.id) : false}
        onClose={() => setCheckoutItem(null)}
        trackingHooks={wiredHooks}
        onPreviewDemo={(demoItem) => {
          setPreviewItemId(demoItem.id);
          setActivePreviewLoadout((prev) =>
            applyEquipCryptoItem(prev ?? effectiveLoadout, demoItem, 'equip')
          );
          onMeow?.();
          setStatusMessage(
            `Preview Only (Demo): trying ${demoItem.name} in 3D for this session (not unlocked).`
          );
        }}
        onUnlockItem={(unlockedItem, meta) => {
          if (!meta.verified) return;
          const res = onUnlockCryptoItem(unlockedItem.id, meta);
          if (res.newlyUnlocked) {
            setStatusMessage(
              `Verified on TRON! Unlocked and equipped ${unlockedItem.name}.`
            );
          } else {
            setStatusMessage(`${unlockedItem.name} is ready in your Crypto Vault.`);
          }
        }}
        onEquipAndPreview={(unlockedItem) => {
          setPreviewItemId(unlockedItem.id);
          if (!isCryptoItemEquipped(effectiveLoadout, unlockedItem.id)) {
            onToggleEquipCryptoItem(unlockedItem.id);
          }
          onMeow?.();
          setCheckoutItem(null);
        }}
      />
    </div>
  );
};
