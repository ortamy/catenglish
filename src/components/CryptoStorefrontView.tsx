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
  CryptoTrackingHooks,
} from '../types/cryptoStore';
import type { UserProgress } from '../types/learning';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { CryptoPreviewStage } from './CryptoPreviewStage';
import { TronCheckoutModal } from './TronCheckoutModal';

interface CryptoStorefrontViewProps {
  progress: UserProgress;
  onUnlockCryptoItem: (
    itemId: CryptoItemId,
    meta: { txid?: string; simulated: boolean }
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
      {/* Vault Hero Header */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b101b] text-slate-100 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="font-mono text-rose-400 tracking-wider">
              CRYPTO ONLY
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-emerald-400">{CRYPTO_WALLET_CONFIG.network}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-400">
              {ownedSet.size}/{CRYPTO_DROP_CATALOG.length} unlocked
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            TRON Vault · Location Drops, Trails &amp; Auras
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Every English lesson stays 100% free. These collector 3D environments, kinetic pawprint trails, and Gambit FX drops unlock exclusively with{' '}
            <span className="font-semibold text-white">USDT (TRC-20)</span> or{' '}
            <span className="font-semibold text-white">TRX</span> — zero pay-to-win bonuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-xs">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-rose-400" />
              Verified Vault Network
            </p>
            <p className="font-mono font-bold text-white mt-0.5">
              {CRYPTO_WALLET_CONFIG.network}
            </p>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-950/75 text-emerald-100 px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* 2-Column Interactive Previewer + Vault Drop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <CryptoPreviewStage
            catPersona={progress.activeCatPersona ?? 'classic'}
            equippedOutfits={equippedOutfits}
            equippedLoadout={effectiveLoadout}
            previewItem={previewItem}
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
            onCatTap={onMeow}
          />
        </div>

        <section className="lg:col-span-7 space-y-4">
          {/* Filter Bar */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d131f] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Select any drop to preview live in 3D before unlocking</span>
            </div>

            <div
              role="tablist"
              aria-label="Filter Crypto Only drops"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 shrink-0"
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
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drop Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const isOwned = ownedSet.has(item.id);
              const isEquipped = isCryptoItemEquipped(effectiveLoadout, item.id);
              const isPreviewing = previewItem.id === item.id;
              const trxEst = estimateTrxAmount(item.priceUsdt);

              return (
                <article
                  key={item.id}
                  data-testid={`crypto-drop-card-${item.id}`}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-colors ${
                    isEquipped
                      ? 'border-emerald-400 bg-[#101c24]'
                      : isPreviewing
                        ? 'border-cyan-400/75 bg-[#0f1727]'
                        : 'border-slate-800 bg-[#0d131f] hover:border-slate-700'
                  }`}
                >
                  {/* Stylized Vault Visual Stage Card Header */}
                  <div>
                    <div
                      className="relative h-36 px-4 py-3 flex flex-col justify-between overflow-hidden border-b border-slate-800/80"
                      style={{
                        background: `radial-gradient(circle at 78% 28%, ${item.accentHex}38, transparent 58%), radial-gradient(circle at 22% 80%, ${item.secondaryHex}28, #070b14 75%)`,
                      }}
                    >
                      {/* Clean Metadata Line */}
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="font-bold text-slate-200">
                          {item.dropCode} · {item.slotLabel}
                        </span>
                        <span className="font-bold text-rose-400 tracking-wider">
                          CRYPTO ONLY
                        </span>
                      </div>

                      {/* Stylized Center Geometric Graphic */}
                      <div className="flex items-center justify-between gap-3 my-auto">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-11 h-11 rounded-xl border border-white/20 flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${item.accentHex}22`,
                              boxShadow: `0 0 22px ${item.accentHex}33`,
                            }}
                          >
                            {item.category === 'trails-fx' ? (
                              <Flame className="w-5 h-5" style={{ color: item.accentHex }} />
                            ) : (
                              <Sparkles className="w-5 h-5" style={{ color: item.accentHex }} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-300">
                              {item.rarity}
                            </p>
                            <p className="font-display text-base font-bold text-white leading-tight truncate">
                              {item.name}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400 truncate">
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
                          className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                            isPreviewing
                              ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                              : 'border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          {isPreviewing ? 'Previewing' : 'Preview in Scene'}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-200 leading-snug">
                        {item.tagline}
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Footer Price + Action */}
                  <div className="px-4 py-3 border-t border-slate-800/90 flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      {isOwned ? (
                        <span className="text-xs font-bold text-emerald-400 inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          Unlocked in Vault
                        </span>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-white">
                            {item.priceUsdt.toFixed(2)}{' '}
                            <span className="text-emerald-400 text-xs">USDT</span>
                          </p>
                          <p className="text-[10px] font-mono text-slate-400">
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
                        className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors ${
                          isEquipped
                            ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                            : 'border border-emerald-500/60 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60'
                        }`}
                      >
                        {isEquipped ? 'Equipped ✓' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`crypto-unlock-btn-${item.id}`}
                        onClick={() => handleOpenCheckout(item)}
                        className="min-h-[38px] px-4 rounded-xl bg-white hover:bg-emerald-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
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
        onUnlockItem={(unlockedItem, meta) => {
          onUnlockCryptoItem(unlockedItem.id, meta);
          setStatusMessage(`Unlocked and equipped ${unlockedItem.name} via TRON (TRC-20)!`);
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
