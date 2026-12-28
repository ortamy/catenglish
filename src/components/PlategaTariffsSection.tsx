import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Coins,
  CreditCard,
  FileText,
  Info,
  Loader2,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  LEGAL_SUPPORT_CONFIG,
  PLATEGA_MODERATION_CODE,
} from '../config/legalAndModerationConfig';
import {
  PLATEGA_MAX_TRANSACTION_RUB,
  PLATEGA_TARIFFS,
  formatRubAmount,
  normalizePayerEmail,
  resolveLocalizedPlategaStatusMessage,
  validatePlategaPurchaseRequest,
} from '../engine/plategaEngine';
import { useI18n } from '../context/I18nContext';
import { Interactive3DItemPreview } from './Interactive3DItemPreview';
import type { UserProgress } from '../types/learning';
import type { LinkedAccountSummary } from '../types/multiplayer';
import type {
  LegalDocTab,
  PlategaCreatePaymentResponse,
  PlategaGatewayStatus,
  PlategaStatusResponse,
  PlategaTariff,
  PlategaTariffId,
} from '../types/platega';

interface PlategaTariffsSectionProps {
  progress: UserProgress;
  linkedAccount?: LinkedAccountSummary | null;
  playerId?: string;
  tariffs?: PlategaTariff[];
  compactBanner?: boolean;
  onOpenAccountSync?: () => void;
  onOpenLegalDoc?: (tab: LegalDocTab) => void;
}

export const PlategaTariffsSection: React.FC<PlategaTariffsSectionProps> = ({
  progress,
  linkedAccount,
  playerId,
  tariffs = PLATEGA_TARIFFS,
  compactBanner = false,
  onOpenAccountSync,
  onOpenLegalDoc,
}) => {
  const { locale, t } = useI18n();
  const showRu = locale === 'ru' || (locale === 'en' && Boolean(progress.showRussian));
  const effectiveNoticeLocale = showRu ? 'ru' : locale;
  const [selectedTariffId, setSelectedTariffId] = useState<PlategaTariffId>(
    'mini-coin-pouch'
  );
  const [emailInput, setEmailInput] = useState<string>(linkedAccount?.email ?? '');
  const lastAutoFilledEmailRef = useRef<string>(linkedAccount?.email ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stubResult, setStubResult] = useState<PlategaCreatePaymentResponse | null>(null);
  const [gatewayStatus, setGatewayStatus] = useState<PlategaGatewayStatus>('pre_moderation');
  const [moderationCode, setModerationCode] = useState<string | null>(PLATEGA_MODERATION_CODE);
  const [submitTimedOut, setSubmitTimedOut] = useState(false);
  const requestIds = useRef(new Map<string,string>());
  const [orderId, setOrderId] = useState(() => typeof window==='undefined' ? '' : new URLSearchParams(window.location.search).get('order') ?? '');
  const [orderNotice, setOrderNotice] = useState('');
  const [refreshNonce,setRefreshNonce] = useState(0);
  const translated = (en:string,ru:string,es:string) => showRu ? ru : locale==='es' ? es : en;
  useEffect(() => {
    if (!orderId || !linkedAccount?.email || !/^[0-9a-f-]{36}$/i.test(orderId)) return;
    const controller = new AbortController();
    let timer:ReturnType<typeof setTimeout>|undefined, attempts=0;
    const check=async()=>{
      attempts++;
      try{
        const response=await fetch('/api/platega/order/'+encodeURIComponent(orderId),{credentials:'same-origin',signal:controller.signal});
        if(!response.ok) throw new Error('status unavailable');
        const result=await response.json();
        if(controller.signal.aborted)return;
        if(result.state==='confirmed' && result.granted===true){
          requestIds.current.clear();
          setOrderNotice(translated('Payment confirmed. Coins credited to your account.','Оплата подтверждена. Монеты начислены на аккаунт.','Pago confirmado. Monedas acreditadas.'));
          window.dispatchEvent(new Event('catenglish:payment-confirmed'));
          return;
        }
        if(['canceled','chargebacked','partially_refunded','disputed','review_required'].includes(result.state)){
          if(result.state==='canceled') requestIds.current.clear();
          setOrderNotice(translated('Payment status: '+result.state+'. Contact support if needed.','Статус платежа: '+result.state+'. При необходимости обратитесь в поддержку.','Estado: '+result.state+'. Contacta con soporte.'));
          return;
        }
        setOrderNotice(translated('Waiting for payment confirmation.','Ожидаем подтверждения оплаты.','Esperando confirmación del pago.'));
      }catch{
        if(controller.signal.aborted)return;
        setOrderNotice(translated('Status unavailable. Check again; do not pay twice.','Статус временно недоступен. Проверьте снова; не оплачивайте повторно.','Estado no disponible. Comprueba de nuevo; no pagues dos veces.'));
      }
      if(attempts<10&&!controller.signal.aborted)timer=setTimeout(check,6000);
    };
    void check();
    return()=>{controller.abort();if(timer)clearTimeout(timer);};
  },[orderId,linkedAccount?.email,refreshNonce,locale,showRu]);


  useEffect(() => {
    const controller = new AbortController();
    const statusTimeoutId = window.setTimeout(() => controller.abort(), 6000);
    fetch('/api/platega/status', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return null;
        return (await res.json()) as Partial<PlategaStatusResponse>;
      })
      .then((data) => {
        if (!data) return;
        const resolvedStatus: PlategaGatewayStatus =
          data.status === 'live' || data.status === 'awaiting_activation'
            ? data.status
            : data.livePaymentsAvailable
              ? 'live'
              : 'pre_moderation';
        setGatewayStatus(resolvedStatus);
        if (data.moderationCode !== undefined) {
          setModerationCode(data.moderationCode);
        }
      })
      .catch(() => {
        // Keep fail-closed pre_moderation state when status endpoint is unavailable or timed out
      })
      .finally(() => {
        window.clearTimeout(statusTimeoutId);
      });

    return () => {
      window.clearTimeout(statusTimeoutId);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const accountEmail = linkedAccount?.email ?? '';
    if (!accountEmail) return;
    setEmailInput((prev) => {
      if (!prev.trim() || prev === lastAutoFilledEmailRef.current) {
        lastAutoFilledEmailRef.current = accountEmail;
        return accountEmail;
      }
      return prev;
    });
  }, [linkedAccount?.email]);

  const displayedTariffs = tariffs.length > 0 ? tariffs : PLATEGA_TARIFFS;

  const selectedTariff = useMemo(
    () =>
      displayedTariffs.find((t) => t.id === selectedTariffId) ??
      displayedTariffs[0] ??
      PLATEGA_TARIFFS[0],
    [displayedTariffs, selectedTariffId]
  );

  const handleSelectTariff = (tariffId: PlategaTariffId) => {
    setSelectedTariffId(tariffId);
    setStubResult(null);
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    const validation = validatePlategaPurchaseRequest({
      tariffId: selectedTariff.id,
      email: emailInput,
    });

    if (!validation.ok || !validation.tariff || !validation.email) {
      setEmailError(validation.error ?? t('platega.errInvalidEmail'));
      return;
    }

    if(gatewayStatus==='live'&&!linkedAccount?.email){
      onOpenAccountSync?.();
      setEmailError(translated('Sign in before purchasing coins.','Войдите в аккаунт перед покупкой.','Inicia sesión antes de comprar.'));
      return;
    }
    const requestKey=linkedAccount?.email+':'+selectedTariff.id;
    let requestId=requestIds.current.get(requestKey);
    if(!requestId){requestId=crypto.randomUUID();requestIds.current.set(requestKey,requestId);}
    setIsSubmitting(true);
    setSubmitTimedOut(false);
    const submitController = new AbortController();
    let didTimeOut = false;
    const submitTimeoutId = window.setTimeout(() => {
      didTimeOut = true;
      submitController.abort();
    }, 12_000);
    try {
      const originUrl =
        typeof window !== 'undefined' ? window.location.origin : 'https://catenglish.app';
      const response = await fetch('/api/platega/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CatenglishApp' },
        credentials:'same-origin',
        body: JSON.stringify({
          requestId,
          tariffId: validation.tariff.id,
          email: validation.email,
          playerId,
          returnUrl: `${originUrl}/?tab=shop&payment=return`,
        }),
        signal: submitController.signal,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Non-JSON server response');
      }

      const data = (await response.json()) as Partial<PlategaCreatePaymentResponse> & {
        error?: string;
        orderId?: string;
      };
      if(data.orderId) setOrderId(data.orderId);
      if(response.ok && data.status==='ready_for_redirect' && typeof data.paymentUrl==='string'){
        const url=new URL(data.paymentUrl);
        if(url.protocol!=='https:'||url.username||url.password)throw new Error('Invalid checkout link');
        window.location.assign(url.href);
        return;
      }
      if ((!response.ok && response.status !== 503) || !data.transactionPayload) {
        if (data.error) {
          setEmailError(data.error);
          return;
        }
        throw new Error('Fallback to local pre-moderation stub');
      }

      const resolvedGateway: PlategaGatewayStatus =
        data.gatewayStatus === 'awaiting_activation' || data.status === 'gateway_not_activated'
          ? 'awaiting_activation'
          : data.gatewayStatus === 'live'
            ? 'live'
            : 'pre_moderation';
      setGatewayStatus(resolvedGateway);

      setStubResult({
        ok: Boolean(data.ok),
        status: data.status ?? 'moderation_unavailable',
        gatewayStatus: resolvedGateway,
        livePaymentsAvailable: Boolean(data.livePaymentsAvailable),
        granted: false,
        moderationCode: data.moderationCode ?? moderationCode,
        message:
          data.message ??
          'Live payment processing is temporarily unavailable while Platega payment provider moderation is in progress.',
        messageRu:
          data.messageRu ??
          'Оплата временно недоступна: платёжный шлюз Platega проходит модерацию.',
        messageEs:
          data.messageEs ??
          'El pago en vivo no está disponible temporalmente mientras Platega completa su moderación.',
        transactionPayload: data.transactionPayload,
        paymentUrl: data.paymentUrl,
      });
    } catch {
      if (didTimeOut) setSubmitTimedOut(true);
      setEmailError(translated('Payment status uncertain. Check again before paying twice.','Статус платежа неизвестен. Не повторяйте оплату; проверьте статус.','Estado incierto. No repitas el pago.'));
    } finally {
      window.clearTimeout(submitTimeoutId);
      setIsSubmitting(false);
    }
  };

  const gatewayStatusLabel =
    gatewayStatus === 'live'
      ? t('platega.status.live')
      : gatewayStatus === 'awaiting_activation'
        ? t('platega.status.awaitingActivation')
        : t('platega.status.preModeration');

  return (
    <div data-testid="platega-tariffs-section" className="space-y-4">
      {/* Transparent Storefront Summary */}
      <div
        className={`bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${
          compactBanner ? 'p-4' : 'p-4 sm:p-5'
        } flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            <span
              data-testid="platega-gateway-status-pill"
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-md border ${
                gatewayStatus === 'live'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{gatewayStatusLabel}</span>
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{t('platega.badge')}</span>
            {moderationCode && (
              <>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono text-slate-700 dark:text-[var(--text-secondary)]">
                  {t('platega.moderationBadge', { code: moderationCode })}
                </span>
              </>
            )}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
            {t('platega.title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
            {t('platega.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          {onOpenLegalDoc && (
            <>
              <button
                type="button"
                data-testid="tariffs-open-terms-btn"
                onClick={() => onOpenLegalDoc('terms')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)] shrink-0" />
                <span>Terms</span>
              </button>
              <button
                type="button"
                data-testid="tariffs-open-privacy-btn"
                onClick={() => onOpenLegalDoc('privacy')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Privacy</span>
              </button>
              <button
                type="button"
                data-testid="tariffs-open-support-btn"
                onClick={() => onOpenLegalDoc('support')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)] shrink-0" />
                <span>Support</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Split Grid: Left Pack Cards w/ 3D Treasure Chests, Right Pre-Moderation Checkout Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {displayedTariffs.map((tariff) => {
            const isSelected = tariff.id === selectedTariff.id;
            const deliverables = showRu ? tariff.ruDeliverables : tariff.deliverables;

            return (
              <div
                key={tariff.id}
                data-testid={`platega-tariff-card-${tariff.id}`}
                onClick={() => handleSelectTariff(tariff.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    handleSelectTariff(tariff.id);
                  }
                }}
                aria-pressed={isSelected}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3.5 cursor-pointer transition-colors text-left ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/40 dark:bg-[#122420] dark:border-emerald-500/75 ring-1 ring-emerald-500/30'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#161e24] hover:bg-slate-50/70 dark:hover:bg-[#1b252d]'
                }`}
              >
                <div className="space-y-3">
                  {/* Interactive 3D Open Treasure Chest Stage */}
                  <div className="relative h-40 rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-[#f3efe4] via-[#faf6ec] to-[#ece4d0] dark:from-[#1d252b] dark:via-[#161e24] dark:to-[#11171c] overflow-hidden">
                    <Interactive3DItemPreview
                      descriptor={{ kind: 'pack', id: tariff.id }}
                      accentHex="#F59E0B"
                      reducedMotion={progress.reducedMotion}
                      staticSceneMode={progress.staticSceneMode}
                      testId={`shop-pack-3d-preview-${tariff.id}`}
                      ariaLabel={`${tariff.name} 3D treasure chest`}
                    />
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] uppercase tracking-wider">
                        {tariff.badgeText}
                        {tariff.popular ? ' · Popular' : ''}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 leading-snug">
                        {showRu ? tariff.ruName : tariff.name}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        data-testid={`platega-tariff-price-${tariff.id}`}
                        className="text-lg font-extrabold text-slate-900 dark:text-[var(--text-primary)] tabular-nums"
                      >
                        {formatRubAmount(tariff.priceRub)}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                        {tariff.priceRub} RUB
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                    {showRu ? tariff.ruDescription : tariff.description}
                  </p>

                  <ul className="space-y-1.5 pt-1">
                    {deliverables.map((line) => (
                      <li
                        key={line}
                        className="text-xs text-slate-700 dark:text-[var(--text-secondary)] flex items-start gap-2"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    +{tariff.coinsGranted.toLocaleString('en-US')}
                  </span>
                  <span
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                        : 'border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)]'
                    }`}
                  >
                    {isSelected ? t('platega.selected') : t('platega.select')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Contiguous Checkout Module */}
        <form
          onSubmit={handleSubmitPurchase}
          noValidate
          data-testid="platega-checkout-panel"
          className="lg:col-span-5 lg:sticky lg:top-20 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[var(--border-subtle)]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
                {t('platega.checkoutHeading')}
              </p>
              <h3 className="text-base font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
                {showRu ? selectedTariff.ruName : selectedTariff.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                {t('platega.capNote', {
                  coins: selectedTariff.coinsGranted.toLocaleString('en-US'),
                  cap: PLATEGA_MAX_TRANSACTION_RUB.toLocaleString('en-US'),
                })}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xl font-extrabold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                {formatRubAmount(selectedTariff.priceRub)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] font-medium tabular-nums">
                {selectedTariff.priceRub} RUB
              </p>
            </div>
          </div>

          {/* Email Field for Transaction Payload & Receipt */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="platega-receipt-email"
                className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{t('platega.emailLabel')}</span>
              </label>

              {!linkedAccount && onOpenAccountSync && (
                <button
                  type="button"
                  onClick={onOpenAccountSync}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {t('platega.signInPrefill')}
                </button>
              )}
            </div>

            <input
              id="platega-receipt-email"
              data-testid="platega-email-input"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={emailInput}
              onChange={(ev) => {
                setEmailInput(ev.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder="learner@example.com"
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl border bg-slate-50 dark:bg-[var(--surface-subtle)] text-sm text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:bg-white dark:focus:bg-[var(--surface-card)] transition-colors ${
                emailError
                  ? 'border-rose-400 focus:border-rose-500'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] focus:border-emerald-500'
              }`}
            />

            {linkedAccount?.email &&
              normalizePayerEmail(emailInput) === normalizePayerEmail(linkedAccount.email) && (
                <p
                  data-testid="platega-email-prefill-note"
                  className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium"
                >
                  {t('platega.prefilledNote', { email: linkedAccount.email })}
                </p>
              )}

            {emailError && (
              <p
                role="alert"
                data-testid="platega-email-error"
                className="text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-1.5 pt-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{emailError}</span>
              </p>
            )}
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            data-testid="platega-pay-btn"
            disabled={isSubmitting}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] disabled:opacity-60 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 tabular-nums whitespace-nowrap transition-colors"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('platega.submittingBtn')}</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>
                  {t('platega.payBtn', {
                    amount: formatRubAmount(selectedTariff.priceRub),
                  })}
                </span>
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">
            {t('platega.consentPrefix')}{' '}
            <button
              type="button"
              onClick={() => onOpenLegalDoc?.('terms')}
              className="font-semibold text-slate-700 dark:text-[var(--text-secondary)] underline underline-offset-2"
            >
              Terms
            </button>{' '}
            {t('platega.consentAnd')}{' '}
            <button
              type="button"
              onClick={() => onOpenLegalDoc?.('privacy')}
              className="font-semibold text-slate-700 dark:text-[var(--text-secondary)] underline underline-offset-2"
            >
              Privacy
            </button>
            . {t('platega.consentSupport')}{' '}
            <a
              href={`mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}`}
              className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {LEGAL_SUPPORT_CONFIG.supportEmail}
            </a>
            .
          </p>

          {orderNotice && <div role="status" className="rounded-xl border border-slate-300 dark:border-slate-600 p-3 text-sm">
            <p>{orderNotice}</p>
            <button type="button" onClick={()=>setRefreshNonce(n=>n+1)} className="mt-2 text-emerald-700 dark:text-emerald-300 font-semibold">
              {translated('Check status','Проверить статус','Comprobar estado')}
            </button>
          </div>}
          {/* Pre-Moderation / Activation Notice & Sanitized Transaction Payload Preview */}
          {stubResult && (
            <div
              role="status"
              data-testid="platega-moderation-notice"
              className="rounded-xl border border-amber-300 dark:border-amber-600/50 bg-amber-50/90 dark:bg-[#241e13] p-3.5 space-y-2.5 text-xs text-amber-950 dark:text-amber-200"
            >
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-950 dark:text-amber-300">
                    {stubResult.status === 'gateway_not_activated'
                      ? t('platega.noticeTitleActivation')
                      : t('platega.noticeTitleModeration')}
                  </p>
                  {submitTimedOut && (
                    <p
                      data-testid="platega-timeout-notice"
                      className="text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                    >
                      {showRu
                        ? 'Сервер оплаты не ответил вовремя (12 с). Проверьте статус перед повторной оплатой.'
                        : locale === 'es'
                          ? 'El servidor no respondió (12 s). Comprueba el estado antes de volver a pagar.'
                          : 'Payment server timed out (12s). Check the status before paying again.'}
                    </p>
                  )}
                  <p className="leading-relaxed text-amber-900 dark:text-amber-300">
                    {resolveLocalizedPlategaStatusMessage(stubResult, effectiveNoticeLocale)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-white/80 dark:bg-[var(--surface-card-alpha)] border border-amber-200 dark:border-amber-800/70 p-2.5 space-y-1 font-mono text-[11px] text-slate-700 dark:text-[var(--text-secondary)] tabular-nums">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-[var(--text-muted)]">
                    {t('platega.orderIdLabel')}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">
                    {stubResult.transactionPayload.orderId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-[var(--text-muted)]">
                    {t('platega.amountLabel')}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                    {stubResult.transactionPayload.amountRub} {stubResult.transactionPayload.currency}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-[var(--text-muted)]">
                    {t('platega.emailFieldLabel')}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">
                    {stubResult.transactionPayload.customerEmail}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-[var(--text-muted)]">
                    {t('platega.coinsGrantedLabel')}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                    {t('platega.coinsGrantedZero')}
                  </span>
                </div>
                {stubResult.moderationCode && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-[var(--text-muted)]">
                      {t('platega.moderationCodeLabel')}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {stubResult.moderationCode}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
