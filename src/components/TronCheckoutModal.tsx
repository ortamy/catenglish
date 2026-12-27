import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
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
import { useI18n } from '../context/I18nContext';
import { CRYPTO_WALLET_CONFIG } from '../config/cryptoWalletConfig';
import { estimateTrxAmount, isValidTronTxid } from '../engine/cryptoStoreEngine';
import { QUIET_BACKDROP_PRESET, QUIET_DIALOG_PRESET } from '../engine/quietMotion';
import type {
  CryptoCheckoutState,
  CryptoDropItem,
  CryptoTrackingHooks,
  CryptoVerificationStatus,
} from '../types/cryptoStore';
import { generateQrCodeMatrix } from '../utils/qrCodeMatrix';

interface TronCheckoutModalProps {
  item: CryptoDropItem | null;
  alreadyUnlocked: boolean;
  onClose: () => void;
  onUnlockItem: (
    item: CryptoDropItem,
    meta: { txid: string; simulated: boolean; verified: boolean }
  ) => void;
  onPreviewDemo?: (item: CryptoDropItem) => void;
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
  onPreviewDemo,
  onEquipAndPreview,
  trackingHooks,
}) => {
  const { t } = useI18n();
  const [checkoutAvailable, setCheckoutAvailable] = useState(false);
  const [checkoutState, setCheckoutState] = useState<CryptoCheckoutState>('Ready');
  const [verificationStatus, setVerificationStatus] = useState<CryptoVerificationStatus>('idle');
  const [txidInput, setTxidInput] = useState('');
  const [txidError, setTxidError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrScanLogged, setQrScanLogged] = useState(false);
  const [slowNetworkNotice, setSlowNetworkNotice] = useState(false);

  const timersRef = useRef<number[]>([]);
  const verifyAbortRef = useRef<AbortController | null>(null);
  const verifyTimedOutRef = useRef(false);

  const clearPendingTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    verifyAbortRef.current?.abort();
    verifyAbortRef.current = null;
  };

  useEffect(() => {
    clearPendingTimers();
    setCheckoutState(alreadyUnlocked ? 'Unlocked' : 'Ready');
    setVerificationStatus(alreadyUnlocked ? 'confirmed' : 'idle');
    setTxidInput('');
    setTxidError(null);
    setCopied(false);
    setQrScanLogged(false);
    setSlowNetworkNotice(false);
    verifyTimedOutRef.current = false;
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

  useEffect(() => {
    setCheckoutAvailable(false);
    if (!item || alreadyUnlocked) return;
    const controller = new AbortController();
    void fetch('/api/crypto/status', { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const status = await response.json();
        if (!controller.signal.aborted) setCheckoutAvailable(status.checkoutAvailable === true);
      })
      .catch(() => { /* Fail closed if the checkout status cannot be verified. */ });
    return () => controller.abort();
  }, [item?.id, alreadyUnlocked]);

  const qrMatrix = useMemo(
    () => generateQrCodeMatrix(CRYPTO_WALLET_CONFIG.recipientAddress),
    []
  );

  const address = CRYPTO_WALLET_CONFIG.recipientAddress;
  const trxEstimate = item ? estimateTrxAmount(item.priceUsdt) : 0;

  const handleCopyAddress = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
      }
    } catch {
      // Clipboard fallback still shows feedback cleanly
    }
    if (!item) return;
    setCopied(true);
    trackingHooks?.onAddressCopy?.(item, address);
    const tid = window.setTimeout(() => setCopied(false), 2200);
    timersRef.current.push(tid);
  };

  const handleQrTap = () => {
    if (!item) return;
    setQrScanLogged(true);
    trackingHooks?.onQrScanIntent?.(item, address);
  };

  const handleVerifyOnChainPayment = async () => {
    if (!item || !checkoutAvailable) return;
    const cleanTxid = txidInput.trim();
    if (!isValidTronTxid(cleanTxid)) {
      setVerificationStatus('invalid_txid');
      setTxidError(
        'Enter the 64-character hexadecimal TRON transaction hash (TXID) to verify on-chain.'
      );
      return;
    }

    setTxidError(null);
    setSlowNetworkNotice(false);
    setVerificationStatus('submitting');
    clearPendingTimers();
    verifyTimedOutRef.current = false;
    setCheckoutState('Confirming');

    const controller = new AbortController();
    verifyAbortRef.current = controller;

    const slowTimerId = window.setTimeout(() => {
      if (!controller.signal.aborted) {
        setSlowNetworkNotice(true);
      }
    }, 4000);
    const timeoutId = window.setTimeout(() => {
      if (!controller.signal.aborted) {
        verifyTimedOutRef.current = true;
        controller.abort();
      }
    }, 15_000);
    timersRef.current.push(slowTimerId, timeoutId);

    trackingHooks?.onPaymentSubmitted?.(item, {
      txid: cleanTxid,
      simulated: false,
    });

    try {
      const response = await fetch('/api/crypto/verify-tron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CatenglishApp' },
        credentials: 'same-origin',
        body: JSON.stringify({
          itemId: item.id,
          txid: cleanTxid,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        verified?: boolean;
        verificationStatus?: CryptoVerificationStatus;
        error?: string;
      };

      if (controller.signal.aborted) return;

      if (!response.ok || !payload.verified) {
        setCheckoutState('Ready');
        const nextStatus: CryptoVerificationStatus =
          payload.verificationStatus === 'invalid_txid'
            ? 'invalid_txid'
            : response.status >= 500 || payload.verificationStatus === 'network_unavailable'
              ? 'network_unavailable'
              : 'unconfirmed_on_chain';
        setVerificationStatus(nextStatus);
        setTxidError(
          payload.error ??
            'Could not confirm payment on TRON yet. Check your TXID and try again.'
        );
        return;
      }

      trackingHooks?.onPaymentSubmitted?.(item, {
        txid: cleanTxid,
        simulated: false,
        verified: true,
      });
      setVerificationStatus('confirmed');
      setCheckoutState('Unlocked');
      onUnlockItem(item, { txid: cleanTxid, simulated: false, verified: true });
    } catch (err) {
      if (verifyTimedOutRef.current) {
        setCheckoutState('Ready');
        setVerificationStatus('network_unavailable');
        setTxidError(
          'TRON verification timed out after 15 seconds. Please check your connection and try again.'
        );
        return;
      }
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        return;
      }
      setCheckoutState('Ready');
      setVerificationStatus('network_unavailable');
      setTxidError(
        'Unable to verify transaction on TRON right now. Please check your connection and try again.'
      );
    } finally {
      window.clearTimeout(slowTimerId);
      window.clearTimeout(timeoutId);
      setSlowNetworkNotice(false);
      if (verifyAbortRef.current === controller) {
        verifyAbortRef.current = null;
      }
    }
  };

  const handleDemoPreview = () => {
    if (!item) return;
    setTxidError(null);
    trackingHooks?.onPaymentSubmitted?.(item, {
      simulated: true,
      verified: false,
    });
    onPreviewDemo?.(item);
    onClose();
  };

  const currentStepIndex = STEP_ORDER.indexOf(checkoutState);
  const quietZone = 2;
  const vbSize = qrMatrix.size + quietZone * 2;

  return (
    <AnimatePresence>
      {item && (
        <m.div
          key="tron-checkout-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tron-checkout-title"
          data-testid="tron-checkout-modal"
          {...QUIET_BACKDROP_PRESET}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <m.div
            key="tron-checkout-panel"
            {...QUIET_DIALOG_PRESET}
            className="w-full max-w-xl max-h-full overflow-y-auto overflow-x-hidden rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-2xl"
          >
        {/* Light Studio Modal Header */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-[var(--border-hairline)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="text-emerald-700 dark:text-emerald-400 uppercase tracking-wider font-mono">
                {CRYPTO_WALLET_CONFIG.network}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-700 dark:text-[var(--text-secondary)] font-mono">{item.dropCode}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-[var(--text-muted)]">Crypto Only</span>
            </div>
            <h2
              id="tron-checkout-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 truncate"
            >
              {item.name}
            </h2>
          </div>

          <button
            type="button"
            data-testid="tron-checkout-close"
            onClick={onClose}
            aria-label="Close TRON checkout modal"
            className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!checkoutAvailable ? (
          <div className="p-5 space-y-3" data-testid="tron-checkout-unavailable" role="status">
            {alreadyUnlocked ? (
              <button type="button" onClick={() => onEquipAndPreview(item)} className="w-full min-h-11 rounded-xl bg-emerald-600 text-white font-semibold">{t('crypto.equipPreview')}</button>
            ) : (
              <>
                <p className="font-semibold">{t('crypto.unavailable')}</p>
                <p className="text-sm text-slate-600 dark:text-[var(--text-muted)]">{t('crypto.unavailableBody')}</p>
                <button type="button" onClick={handleDemoPreview} className="w-full min-h-11 rounded-xl border border-emerald-500 text-emerald-700 dark:text-emerald-300 font-semibold">{t('crypto.previewOnly')}</button>
              </>
            )}
          </div>
        ) : (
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
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                      : reached
                        ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-400'
                        : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-500 dark:text-[var(--text-muted)]'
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
            className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-300 leading-relaxed"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>{CRYPTO_WALLET_CONFIG.warningBanner}</p>
          </div>

          {/* Price + QR + Wallet Address Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f4f7f5] dark:bg-[var(--stage-backdrop)] p-4">
            {/* Scannable TRON SVG QR Card */}
            <div className="sm:col-span-5 flex flex-col items-center gap-2">
              <button
                type="button"
                data-testid="tron-qr-card"
                onClick={handleQrTap}
                className="group relative rounded-2xl p-2.5 bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-500 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-colors"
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
                          fill="#0f172a"
                        />
                      ) : null
                    )
                  )}
                </svg>

                <span className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-bold text-slate-800 dark:text-[var(--text-primary)] tracking-wide">
                  <QrCode className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                  TRON · TRC-20
                </span>
              </button>

              <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] text-center">
                {qrScanLogged
                  ? 'Wallet scan ready · Verify TRC-20'
                  : 'Scan with TronLink, Trust Wallet, or Binance'}
              </p>
            </div>

            {/* Price & Address Box */}
            <div className="sm:col-span-7 space-y-3 min-w-0">
              <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-[var(--border-hairline)]">
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                    Exact Amount Due
                  </p>
                  <p
                    data-testid="tron-price-usdt"
                    className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5"
                  >
                    {item.priceUsdt.toFixed(2)}{' '}
                    <span className="text-emerald-700 dark:text-emerald-400 text-base">USDT</span>
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">Or TRX equiv.</p>
                  <p className="text-xs font-mono font-bold text-slate-800 dark:text-[var(--text-primary)]">
                    ~{trxEstimate} TRX
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
                  <span>Recipient Address ({CRYPTO_WALLET_CONFIG.network})</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {CRYPTO_WALLET_CONFIG.acceptedAssets.join(' / ')}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-3 py-2.5 flex items-center justify-between gap-2">
                  <code
                    data-testid="tron-recipient-address"
                    className="font-mono text-xs text-slate-900 dark:text-[var(--text-primary)] break-all select-all"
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
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)]'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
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
              className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 p-4 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    Drop Unlocked: {item.name}
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Added permanently to your Catenglish Crypto Vault loadout.
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="tron-equip-preview-btn"
                onClick={() => onEquipAndPreview(item)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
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
                  className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]"
                >
                  Transaction Hash (TXID){' '}
                  <span className="text-emerald-700 dark:text-emerald-400 font-normal">(Required: 64-char hex hash)</span>
                </label>
                <input
                  id="tron-txid-input"
                  type="text"
                  data-testid="tron-txid-input"
                  value={txidInput}
                  onChange={(e) => {
                    setTxidInput(e.target.value);
                    if (txidError) setTxidError(null);
                    if (verificationStatus !== 'idle') setVerificationStatus('idle');
                  }}
                  disabled={checkoutState !== 'Ready'}
                  placeholder="Paste 64-character TRON TXID hex hash (e.g. 9f2c...)"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-xs font-mono text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
                />
                {slowNetworkNotice && checkoutState === 'Confirming' && (
                  <p
                    role="status"
                    data-testid="tron-slow-network-notice"
                    className="text-xs text-amber-800 dark:text-amber-300 font-medium flex items-center gap-1.5"
                  >
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Still checking TRON network... Please keep this modal open.</span>
                  </p>
                )}
                {txidError && (
                  <p data-testid="tron-txid-error" className="text-xs text-rose-600 dark:text-rose-300 font-medium flex items-center gap-1.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-rose-100 dark:bg-[#331a21] text-rose-800 dark:text-rose-200 text-[10px] font-bold uppercase whitespace-nowrap shrink-0">
                      {verificationStatus === 'network_unavailable'
                        ? 'Network'
                        : verificationStatus === 'unconfirmed_on_chain'
                          ? 'Unconfirmed'
                          : 'Invalid TXID'}
                    </span>
                    <span>{txidError}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  data-testid="tron-sent-payment-btn"
                  disabled={checkoutState !== 'Ready'}
                  onClick={() => void handleVerifyOnChainPayment()}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] disabled:opacity-65 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {checkoutState === 'Awaiting Transfer' || checkoutState === 'Confirming' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying on TRON...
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
                  onClick={handleDemoPreview}
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] disabled:opacity-50 text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap transition-colors"
                >
                  Preview Only (Demo)
                </button>
              </div>
            </div>
          )}
        </div>
        )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
