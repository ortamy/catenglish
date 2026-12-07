import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CRYPTO_WALLET_CONFIG } from '../config/cryptoWalletConfig';
import { estimateTrxAmount, isValidTronTxid } from '../engine/cryptoStoreEngine';
import type {
  CryptoCheckoutState,
  CryptoDropItem,
  CryptoTrackingHooks,
} from '../types/cryptoStore';
import { generateQrCodeMatrix } from '../utils/qrCodeMatrix';

interface TronCheckoutModalProps {
  item: CryptoDropItem | null;
  alreadyUnlocked: boolean;
  onClose: () => void;
  onUnlockItem: (item: CryptoDropItem, meta: { txid?: string; simulated: boolean }) => void;
  onEquipAndPreview: (item: CryptoDropItem) => void;
  trackingHooks?: CryptoTrackingHooks;
}

const STEP_ORDER: CryptoCheckoutState[] = [
  'Ready',
  'Awaiting Transfer',
  'Confirming',
  'Unlocked',
];

export const TronCheckoutModal: React.FC<TronCheckoutModalProps> = ({
  item,
  alreadyUnlocked,
  onClose,
  onUnlockItem,
  onEquipAndPreview,
  trackingHooks,
}) => {
  const [checkoutState, setCheckoutState] = useState<CryptoCheckoutState>('Ready');
  const [txidInput, setTxidInput] = useState('');
  const [txidError, setTxidError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrScanLogged, setQrScanLogged] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearPendingTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearPendingTimers();
    setCheckoutState(alreadyUnlocked ? 'Unlocked' : 'Ready');
    setTxidInput('');
    setTxidError(null);
    setCopied(false);
    setQrScanLogged(false);
    return clearPendingTimers;
  }, [item?.id, alreadyUnlocked]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  const qrMatrix = useMemo(
    () => generateQrCodeMatrix(CRYPTO_WALLET_CONFIG.recipientAddress),
    []
  );

  if (!item) return null;

  const address = CRYPTO_WALLET_CONFIG.recipientAddress;
  const trxEstimate = estimateTrxAmount(item.priceUsdt);

  const handleCopyAddress = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
      }
    } catch {
      // Clipboard fallback still shows feedback cleanly
    }
    setCopied(true);
    trackingHooks?.onAddressCopy?.(item, address);
    const tid = window.setTimeout(() => setCopied(false), 2200);
    timersRef.current.push(tid);
  };

  const handleQrTap = () => {
    setQrScanLogged(true);
    trackingHooks?.onQrScanIntent?.(item, address);
  };

  const runConfirmationSequence = (simulated: boolean) => {
    const cleanTxid = txidInput.trim();
    if (!simulated && !isValidTronTxid(cleanTxid)) {
      setTxidError('Enter a valid hex TXID (16–64 hex characters) or leave blank.');
      return;
    }
    setTxidError(null);
    clearPendingTimers();

    trackingHooks?.onPaymentSubmitted?.(item, {
      txid: cleanTxid || undefined,
      simulated,
    });

    if (simulated) {
      setCheckoutState('Confirming');
      const t2 = window.setTimeout(() => {
        setCheckoutState('Unlocked');
        onUnlockItem(item, { txid: cleanTxid || undefined, simulated: true });
      }, 650);
      timersRef.current.push(t2);
      return;
    }

    setCheckoutState('Awaiting Transfer');
    const t1 = window.setTimeout(() => {
      setCheckoutState('Confirming');
    }, 650);
    const t2 = window.setTimeout(() => {
      setCheckoutState('Unlocked');
      onUnlockItem(item, { txid: cleanTxid || undefined, simulated: false });
    }, 1500);
    timersRef.current.push(t1, t2);
  };

  const currentStepIndex = STEP_ORDER.indexOf(checkoutState);
  const quietZone = 2;
  const vbSize = qrMatrix.size + quietZone * 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tron-checkout-title"
      data-testid="tron-checkout-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0d131f] text-slate-100 shadow-2xl">
        {/* Modal Header */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="text-rose-400 uppercase tracking-wider font-mono">
                {CRYPTO_WALLET_CONFIG.network}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-emerald-400 font-mono">{item.dropCode}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">Crypto Only</span>
            </div>
            <h2
              id="tron-checkout-title"
              className="font-display text-lg sm:text-xl font-bold text-white mt-0.5 truncate"
            >
              {item.name}
            </h2>
          </div>

          <button
            type="button"
            data-testid="tron-checkout-close"
            onClick={onClose}
            aria-label="Close TRON checkout modal"
            className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Payment Stepper */}
          <div
            data-testid="tron-checkout-status"
            className="grid grid-cols-4 gap-1.5 text-[11px]"
          >
            {STEP_ORDER.map((step, idx) => {
              const reached = idx <= currentStepIndex;
              const isCurrent = step === checkoutState;
              return (
                <div
                  key={step}
                  className={`rounded-lg px-2 py-1.5 border text-center font-semibold transition-colors ${
                    isCurrent
                      ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                      : reached
                        ? 'border-emerald-800 bg-emerald-950/30 text-emerald-400'
                        : 'border-slate-800 bg-slate-900/60 text-slate-500'
                  }`}
                >
                  <span className="block truncate">{step}</span>
                </div>
              );
            })}
          </div>

          {/* Critical TRON Network Warning Banner */}
          <div
            role="alert"
            data-testid="tron-network-warning"
            className="rounded-xl border border-amber-500/45 bg-amber-950/45 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>{CRYPTO_WALLET_CONFIG.warningBanner}</p>
          </div>

          {/* Price + QR + Wallet Address Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center rounded-xl border border-slate-800 bg-[#090d16] p-4">
            {/* Scannable TRON SVG QR Card */}
            <div className="sm:col-span-5 flex flex-col items-center gap-2">
              <button
                type="button"
                data-testid="tron-qr-card"
                onClick={handleQrTap}
                className="group relative rounded-2xl p-2.5 bg-white border-2 border-rose-500/75 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                title="Scan TRON (TRC-20) wallet address"
              >
                <svg
                  viewBox={`0 0 ${vbSize} ${vbSize}`}
                  className="w-36 h-36 sm:w-40 sm:h-40 block"
                  role="img"
                  aria-label={`TRON TRC-20 QR code for ${address}`}
                  data-testid="tron-qr-svg"
                >
                  <rect width={vbSize} height={vbSize} fill="#ffffff" />
                  {qrMatrix.modules.map((row, r) =>
                    row.map((isDark, c) =>
                      isDark ? (
                        <rect
                          key={`${r}-${c}`}
                          x={c + quietZone}
                          y={r + quietZone}
                          width={1}
                          height={1}
                          fill="#090d16"
                        />
                      ) : null
                    )
                  )}
                </svg>

                <span className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-bold text-slate-900 tracking-wide">
                  <QrCode className="w-3 h-3 text-rose-600" />
                  TRON · TRC-20
                </span>
              </button>

              <p className="text-[11px] text-slate-400 text-center">
                {qrScanLogged
                  ? 'Wallet scan ready · Verify TRC-20'
                  : 'Scan with TronLink, Trust Wallet, or Binance'}
              </p>
            </div>

            {/* Price & Address Box */}
            <div className="sm:col-span-7 space-y-3 min-w-0">
              <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-800">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    Exact Amount Due
                  </p>
                  <p
                    data-testid="tron-price-usdt"
                    className="font-display text-2xl font-bold text-white tabular-nums mt-0.5"
                  >
                    {item.priceUsdt.toFixed(2)}{' '}
                    <span className="text-emerald-400 text-base">USDT</span>
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[11px] text-slate-400">Or TRX equiv.</p>
                  <p className="text-xs font-mono font-bold text-slate-200">
                    ~{trxEstimate} TRX
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Recipient Address ({CRYPTO_WALLET_CONFIG.network})</span>
                  <span className="text-emerald-400 font-semibold">
                    {CRYPTO_WALLET_CONFIG.acceptedAssets.join(' / ')}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 flex items-center justify-between gap-2">
                  <code
                    data-testid="tron-recipient-address"
                    className="font-mono text-xs text-slate-100 break-all select-all"
                  >
                    {address}
                  </code>
                </div>

                <button
                  type="button"
                  data-testid="tron-copy-address-btn"
                  onClick={handleCopyAddress}
                  className={`w-full min-h-[40px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    copied
                      ? 'border-emerald-500 bg-emerald-950/60 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Address
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Transaction Confirmation / Unlocked State */}
          {checkoutState === 'Unlocked' ? (
            <div
              data-testid="tron-unlocked-panel"
              className="rounded-xl border border-emerald-500/45 bg-emerald-950/40 p-4 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">
                    Drop Unlocked: {item.name}
                  </p>
                  <p className="text-xs text-emerald-200/90">
                    Added permanently to your Catenglish Crypto Vault loadout.
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="tron-equip-preview-btn"
                onClick={() => onEquipAndPreview(item)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Equip / Preview
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="tron-txid-input"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Transaction Hash (TXID){' '}
                  <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <input
                  id="tron-txid-input"
                  type="text"
                  data-testid="tron-txid-input"
                  value={txidInput}
                  onChange={(e) => {
                    setTxidInput(e.target.value);
                    if (txidError) setTxidError(null);
                  }}
                  disabled={checkoutState !== 'Ready'}
                  placeholder="Paste TRON TXID hex hash (e.g. 9f2c...)"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-700 bg-slate-900 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 disabled:opacity-60"
                />
                {txidError && (
                  <p className="text-xs text-rose-400 font-medium">{txidError}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  data-testid="tron-sent-payment-btn"
                  disabled={checkoutState !== 'Ready'}
                  onClick={() => runConfirmationSequence(false)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-65 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {checkoutState === 'Awaiting Transfer' || checkoutState === 'Confirming' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {checkoutState}...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      I&apos;ve Sent Payment
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="tron-simulate-demo-btn"
                  disabled={checkoutState !== 'Ready'}
                  onClick={() => runConfirmationSequence(true)}
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-xs font-semibold text-slate-300 whitespace-nowrap transition-colors"
                >
                  Simulate Confirmation (Demo)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
