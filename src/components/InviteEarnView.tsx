import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Coins,
  Copy,
  ExternalLink,
  Gift,
  Handshake,
  Link2,
  Loader2,
  Mail,
  Package,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { LEGAL_SUPPORT_CONFIG } from '../config/legalAndModerationConfig';
import { useI18n } from '../context/I18nContext';
import { CAT_OUTFIT_CATALOG } from '../engine/catOutfitShopEngine';
import { trackProductEvent } from '../engine/productAnalytics';
import {
  OFFICIAL_SOCIAL_HANDLE,
  OFFICIAL_THREADS_PROFILE_URL,
  OFFICIAL_X_PROFILE_URL,
  RARITY_LABELS,
  REFERRAL_INVITER_COINS,
  REFERRAL_NEWCOMER_COINS,
  SOCIAL_CRATE_BONUS_COINS,
  SOCIAL_CRATE_MAX_CLAIMS,
  buildPostOnThreadsIntentUrl,
  buildPostOnXIntentUrl,
  buildReferralShareUrl,
  formatCooldownDuration,
  getSocialCrateCooldownRemainingMs,
  normalizeReferralCode,
  sanitizeSocialGrowthState,
  validateAndNormalizeSocialPostUrl,
} from '../engine/socialGrowthEngine';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import type { ClaimSocialCrateServerResponse } from '../types/growth';
import type { CatOutfitId, UserProgress } from '../types/learning';
import type { LinkedAccountSummary } from '../types/multiplayer';
import { ShareCatCardPanel } from './ShareCatCardPanel';

type InviteSubTab = 'referrals' | 'partners';

interface InviteEarnViewProps {
  progress: UserProgress;
  playerId: string;
  authToken?: string | null;
  linkedAccount?: LinkedAccountSummary | null;
  onClaimSocialCrateSuccess: (payload: {
    postUrl: string;
    followedOfficialHandle: boolean;
    mysteryOutfitId?: CatOutfitId | null;
    rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null;
    bonusCoins?: number;
  }) => {
    claimed: boolean;
    error?: string;
    coinsAwarded: number;
  };
  onApplyReferralCode?: (
    code: string
  ) => Promise<{ ok: boolean; message: string }>;
  onOpenAccountSync?: (prefillReferralCode?: string) => void;
  onBack?: () => void;
}

const CatMouseHeaderAccent: React.FC = () => (
  <svg
    viewBox="0 0 96 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="w-20 h-9 sm:w-24 sm:h-11 shrink-0 select-none pointer-events-none"
  >
    {/* Subtle playful cat silhouette peeking beside a tiny amber gift mouse */}
    <path
      d="M14 38V24L12 12L22 18C25.5 16.5 31.5 16.5 35 18L45 12L43 24V38"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-emerald-700/80"
    />
    <circle cx="23.5" cy="24.5" r="1.8" fill="currentColor" className="text-slate-900 dark:text-[var(--text-primary)]" />
    <circle cx="33.5" cy="24.5" r="1.8" fill="currentColor" className="text-slate-900 dark:text-[var(--text-primary)]" />
    <path
      d="M26.5 28L28.5 30L30.5 28"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-amber-600"
    />
    <path
      d="M57 34C57 28 63 24 70 24C75.5 24 80 27.5 80 32V34H57Z"
      fill="#FCD34D"
      fillOpacity="0.65"
      stroke="#B45309"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="66" cy="23" r="4" fill="#FDE68A" stroke="#B45309" strokeWidth="1.6" />
    <circle cx="72" cy="29" r="1.2" fill="#78350F" />
    <path
      d="M80 33C84 33 86 29 89 31"
      stroke="#B45309"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const InviteEarnView: React.FC<InviteEarnViewProps> = ({
  progress,
  playerId,
  authToken,
  linkedAccount,
  onClaimSocialCrateSuccess,
  onApplyReferralCode,
  onOpenAccountSync,
  onBack,
}) => {
  const { t } = useI18n();
  const [activeSubTab, setActiveSubTab] = useState<InviteSubTab>('referrals');
  const referralsTabRef = useRef<HTMLButtonElement | null>(null);
  const partnersTabRef = useRef<HTMLButtonElement | null>(null);

  const growth = useMemo(
    () => sanitizeSocialGrowthState(progress.socialGrowth),
    [progress.socialGrowth]
  );

  const referralCode = linkedAccount?.referralCode ?? growth.myReferralCode;
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://catenglish.app';
  const shareUrl = useMemo(
    () => buildReferralShareUrl(origin, referralCode),
    [origin, referralCode]
  );
  const postOnXUrl = useMemo(() => buildPostOnXIntentUrl(shareUrl), [shareUrl]);
  const postOnThreadsUrl = useMemo(
    () => buildPostOnThreadsIntentUrl(shareUrl),
    [shareUrl]
  );

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [showFriendCodeBox, setShowFriendCodeBox] = useState(
    Boolean(growth.incomingRefCode && !growth.referredByCode)
  );
  const [friendCodeInput, setFriendCodeInput] = useState(growth.incomingRefCode ?? '');
  const [referralBusy, setReferralBusy] = useState(false);
  const [referralFeedback, setReferralFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const [postUrlInput, setPostUrlInput] = useState('');
  const [followedHandle, setFollowedHandle] = useState(growth.followedOfficialHandle);
  const [submittingCrate, setSubmittingCrate] = useState(false);
  const [crateFeedback, setCrateFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
    unlockedOutfitId?: CatOutfitId | null;
    rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null;
  } | null>(null);

  useEffect(() => {
    trackProductEvent('invite_tab_viewed', { subTab: activeSubTab });
  }, [activeSubTab]);

  useEffect(() => {
    if (growth.incomingRefCode && !friendCodeInput) {
      setFriendCodeInput(growth.incomingRefCode);
    }
  }, [growth.incomingRefCode, friendCodeInput]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (typeof window !== 'undefined') {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null);
      }, 2200);
    }
  };

  const handleSubTabKeyDown = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      ev.preventDefault();
      const next: InviteSubTab =
        activeSubTab === 'referrals' ? 'partners' : 'referrals';
      setActiveSubTab(next);
      if (next === 'referrals') {
        referralsTabRef.current?.focus();
      } else {
        partnersTabRef.current?.focus();
      }
    }
  };

  const handleCopyInviteLink = () => {
    const finish = () => {
      setCopiedLink(true);
      trackProductEvent('invite_link_copied', { subTab: activeSubTab });
      showToast(t('invite.copiedToast'));
      if (typeof window !== 'undefined') {
        window.setTimeout(() => setCopiedLink(false), 2000);
      }
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).then(finish).catch(finish);
    } else {
      finish();
    }
  };

  const handleCopyReferralCode = () => {
    const finish = () => {
      setCopiedCode(true);
      trackProductEvent('invite_link_copied', { subTab: activeSubTab, kind: 'code' });
      showToast(t('invite.copiedToast'));
      if (typeof window !== 'undefined') {
        window.setTimeout(() => setCopiedCode(false), 2000);
      }
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(referralCode).then(finish).catch(finish);
    } else {
      finish();
    }
  };

  const handleSubmitFriendCode = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setReferralFeedback(null);
    trackProductEvent('invite_code_entered', {
      hasCode: friendCodeInput.trim().length > 0,
    });

    const normalized = normalizeReferralCode(friendCodeInput);
    if (!normalized) {
      setReferralFeedback({
        tone: 'error',
        message: t('invite.friendCodeInvalid'),
      });
      return;
    }
    if (normalized === referralCode) {
      setReferralFeedback({
        tone: 'error',
        message: t('invite.friendCodeSelf'),
      });
      return;
    }
    if (!linkedAccount && onOpenAccountSync) {
      onOpenAccountSync(normalized);
      return;
    }
    if (!onApplyReferralCode) return;

    setReferralBusy(true);
    try {
      const outcome = await onApplyReferralCode(normalized);
      setReferralFeedback({
        tone: outcome.ok ? 'success' : 'error',
        message: outcome.message,
      });
    } finally {
      setReferralBusy(false);
    }
  };

  const handleClaimCrate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setCrateFeedback(null);
    trackProductEvent('crate_unlock_attempted', {
      followed: followedHandle,
      hasUrl: postUrlInput.trim().length > 0,
    });

    if (!followedHandle) {
      setCrateFeedback({
        tone: 'error',
        message: `Check Step 2 after following ${OFFICIAL_SOCIAL_HANDLE}.`,
      });
      return;
    }

    const urlValidation = validateAndNormalizeSocialPostUrl(postUrlInput);
    if (!urlValidation.ok || !urlValidation.normalizedUrl) {
      setCrateFeedback({
        tone: 'error',
        message: urlValidation.error ?? 'Enter a valid X or Threads post URL.',
      });
      return;
    }

    if (
      growth.socialClaims.some(
        (c) => c.normalizedUrl === urlValidation.normalizedUrl
      )
    ) {
      setCrateFeedback({
        tone: 'error',
        message:
          'This post URL was already claimed. Share a new post for your next crate.',
      });
      return;
    }

    setSubmittingCrate(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CatenglishApp',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/growth/claim-social-crate', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          postUrl: postUrlInput,
          followedOfficialHandle: followedHandle,
          playerId,
          ownedOutfitIds: progress.ownedOutfitIds ?? [],
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Static preview fallback');
      }

      const data = (await res.json()) as ClaimSocialCrateServerResponse;
      if (!res.ok || !data.ok) {
        setCrateFeedback({
          tone: 'error',
          message:
            data.error ?? 'Could not unlock crate right now. Please try again.',
        });
        return;
      }

      const applied = onClaimSocialCrateSuccess({
        postUrl: data.normalizedUrl ?? urlValidation.normalizedUrl,
        followedOfficialHandle: true,
        mysteryOutfitId: data.mysteryOutfitId ?? null,
        rarity: data.rarity ?? null,
        bonusCoins: SOCIAL_CRATE_BONUS_COINS,
      });

      if (!applied.claimed) {
        setCrateFeedback({
          tone: 'error',
          message: applied.error ?? 'Could not apply crate reward.',
        });
        return;
      }

      const rolledOutfit = data.mysteryOutfitId
        ? CAT_OUTFIT_CATALOG.find((o) => o.id === data.mysteryOutfitId)
        : null;
      setPostUrlInput('');
      setCrateFeedback({
        tone: 'success',
        unlockedOutfitId: data.mysteryOutfitId ?? null,
        rarity: data.rarity ?? null,
        message: rolledOutfit
          ? `Unlocked ${rolledOutfit.name} + ${applied.coinsAwarded} Coins!`
          : `Unlocked +${applied.coinsAwarded} Bonus Coins!`,
      });
    } catch {
      const applied = onClaimSocialCrateSuccess({
        postUrl: urlValidation.normalizedUrl,
        followedOfficialHandle: true,
      });
      if (!applied.claimed) {
        setCrateFeedback({
          tone: 'error',
          message: applied.error ?? 'Could not claim Mystery Crate.',
        });
        return;
      }
      setPostUrlInput('');
      setCrateFeedback({
        tone: 'success',
        message: `Mystery Crate unlocked (+${applied.coinsAwarded} Coins)!`,
      });
    } finally {
      setSubmittingCrate(false);
    }
  };

  const cooldownRemainingMs = getSocialCrateCooldownRemainingMs(growth);
  const claimsCount = growth.socialClaims.length;
  const maxClaimsReached = claimsCount >= SOCIAL_CRATE_MAX_CLAIMS;
  const hasAnyReferralActivity =
    growth.referralCount > 0 ||
    growth.referralCoinsEarned > 0 ||
    claimsCount > 0;

  const thumbnails = useMemo(() => getShopThumbnailSet(), []);
  const unlockedItem = crateFeedback?.unlockedOutfitId
    ? CAT_OUTFIT_CATALOG.find((o) => o.id === crateFeedback.unlockedOutfitId)
    : null;

  const partnerMailto = `mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}?subject=${encodeURIComponent(
    'Catenglish Partner Inquiry'
  )}`;

  return (
    <div
      data-testid="invite-earn-view"
      className="max-w-5xl mx-auto space-y-5 sm:space-y-6"
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          data-testid="invite-copied-toast"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold shadow-lg inline-flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <section className="rounded-3xl border border-amber-200/80 dark:border-amber-800/70 bg-gradient-to-br from-amber-50/70 via-white to-emerald-50/70 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            {onBack && (
              <button
                type="button"
                data-testid="invite-back-btn"
                onClick={onBack}
                className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('nav.dashboard')}</span>
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-emerald-400 text-slate-950 dark:text-[var(--text-primary)] flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
                {t('invite.title')}
              </h1>
            </div>
            <p className="text-sm text-slate-700 dark:text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {t('invite.subtitle')}
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)]">
              {t('invite.coinsDisclaimer')}
            </p>
          </div>

          <div className="hidden sm:flex items-center justify-end shrink-0">
            <CatMouseHeaderAccent />
          </div>
        </div>

        {/* Segmented Sub-tabs */}
        <div
          role="tablist"
          aria-label={t('invite.title')}
          onKeyDown={handleSubTabKeyDown}
          className="grid grid-cols-2 w-full sm:w-fit p-1 rounded-2xl bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200/80 dark:border-[var(--border-hairline)] gap-1"
        >
          <button
            ref={referralsTabRef}
            id="invite-tab-referrals"
            role="tab"
            type="button"
            data-testid="invite-subtab-referrals"
            aria-selected={activeSubTab === 'referrals'}
            aria-controls="invite-panel-referrals"
            onClick={() => setActiveSubTab('referrals')}
            className={`min-h-[44px] sm:min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
              activeSubTab === 'referrals'
                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>{t('invite.tabReferrals')}</span>
          </button>

          <button
            ref={partnersTabRef}
            id="invite-tab-partners"
            role="tab"
            type="button"
            data-testid="invite-subtab-partners"
            aria-selected={activeSubTab === 'partners'}
            aria-controls="invite-panel-partners"
            onClick={() => setActiveSubTab('partners')}
            className={`min-h-[44px] sm:min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
              activeSubTab === 'partners'
                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            <Handshake className="w-4 h-4 shrink-0" />
            <span>{t('invite.tabPartners')}</span>
          </button>
        </div>
      </section>

      {/* Referrals Sub-tab */}
      {activeSubTab === 'referrals' ? (
        <div
          id="invite-panel-referrals"
          role="tabpanel"
          aria-labelledby="invite-tab-referrals"
          className="space-y-5"
        >
          {/* Current Coin Balance (in-system only) */}
          <section
            data-testid="earn-current-balance"
            className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-amber-200/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)]">
                  {t('earn.balanceLabel')}
                </p>
                <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums leading-tight">
                  {progress.coins}
                </p>
              </div>
            </div>
            <p className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)] max-w-sm">
              {t('earn.balanceHint')}
            </p>
          </section>

          {/* Stats row or friendly zero-activity empty state */}
          {hasAnyReferralActivity ? (
            <section
              data-testid="invite-stats-row"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 flex items-center gap-3">
                <Users className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">
                    {t('invite.statsInvited')}
                  </p>
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                    {growth.referralCount}
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 flex items-center gap-3">
                <Coins className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">
                    {t('invite.statsEarned')}
                  </p>
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                    +{growth.referralCoinsEarned}
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 flex items-center gap-3">
                <Package className="w-5 h-5 text-slate-700 dark:text-[var(--text-secondary)] shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">
                    {t('invite.statsCrates')}
                  </p>
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                    {claimsCount} / {SOCIAL_CRATE_MAX_CLAIMS}
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section
              data-testid="invite-empty-state"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.emptyStateTitle')}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.emptyStateDesc')}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 shrink-0 tabular-nums">
                <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                  <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  +{REFERRAL_INVITER_COINS}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                  +{REFERRAL_NEWCOMER_COINS}
                </span>
              </div>
            </section>
          )}

          {/* Side-by-side Invite Link + Share Your Cat */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left Card: Your Gift Invite Link */}
            <section
              data-testid="invite-gift-link-card"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('invite.giftLinkTitle')}
                    </h2>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-700 dark:text-[var(--text-secondary)] bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-lg px-2 py-0.5 tabular-nums">
                    {referralCode}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                  {t('invite.giftLinkDesc')}
                </p>
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] px-3 py-2.5">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                    {t('invite.personalCodeLabel')}: {referralCode}
                  </p>
                  <p
                    data-testid="invite-share-url-text"
                    className="text-xs font-mono text-slate-800 dark:text-[var(--text-primary)] break-all mt-0.5"
                  >
                    {shareUrl}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  data-testid="copy-referral-link-btn"
                  onClick={handleCopyInviteLink}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-200 to-emerald-300 hover:from-amber-400 hover:to-emerald-400 text-slate-950 dark:text-[var(--text-primary)] text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-900 dark:text-emerald-300 shrink-0" />
                      <span>{t('invite.copiedToast')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>{t('invite.copyLinkBtn')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-testid="copy-referral-code-btn"
                  onClick={handleCopyReferralCode}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-900 dark:text-[var(--text-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span>{t('invite.copiedToast')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                      <span>{t('earn.copyCodeBtn')}</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Right Card: Share Your Cat */}
            <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('shareCard.title')}
                </h2>
              </div>
              <ShareCatCardPanel
                progress={progress}
                shareUrl={shareUrl}
                nickname={linkedAccount?.nickname}
                onCaptionCopied={() => {
                  trackProductEvent('cat_card_copied', { subTab: activeSubTab });
                  showToast(t('invite.copiedToast'));
                }}
                onPngDownloaded={() => {
                  trackProductEvent('cat_card_downloaded', { subTab: activeSubTab });
                }}
              />
            </section>
          </div>

          {/* Invite Status List & How to Earn */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section
              data-testid="earn-invite-status-list"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('earn.statusTitle')}
                </h2>
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-[var(--border-subtle)] text-sm">
                <li className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-[var(--text-secondary)] font-medium">{t('earn.statusInvited')}</span>
                  <span className="font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">{growth.referralCount}</span>
                </li>
                <li className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-[var(--text-secondary)] font-medium">{t('earn.statusFirstLesson')}</span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] text-right tabular-nums">
                    {(growth.referralMilestonesCompleted ?? 0) > 0
                      ? t('earn.statusCompletedCount', {
                          count: growth.referralMilestonesCompleted ?? 0,
                        })
                      : growth.referralMilestoneUnlocked
                        ? t('earn.statusCompletedCount', { count: 1 })
                        : t('earn.statusPendingConfirm')}
                  </span>
                </li>
                <li className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-700 dark:text-[var(--text-secondary)] font-medium">{t('earn.statusCoinsEarned')}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                    <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    +{growth.referralCoinsEarned}
                  </span>
                </li>
              </ul>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">
                {t('earn.statusPlaceholderNote')}
              </p>
            </section>

            <section
              data-testid="earn-how-to-list"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-600 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('earn.howTitle')}
                </h2>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-700 dark:text-[var(--text-secondary)]">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <span>{t('earn.howStep1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <span>{t('earn.howStep2')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    3
                  </span>
                  <span>{t('earn.howStep3')}</span>
                </li>
              </ol>
            </section>
          </div>

          {/* Expandable "Have a friend's code?" block */}
          <section
            data-testid="invite-friend-code-section"
            className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5"
          >
            {growth.referredByCode ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {t('invite.friendCodeSaved', { code: growth.referredByCode })}
                  </span>
                </span>
                {growth.referralMilestoneUnlocked && (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {t('social.milestoneUnlocked')}
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  data-testid="toggle-friend-code-btn"
                  aria-expanded={showFriendCodeBox}
                  onClick={() => setShowFriendCodeBox((v) => !v)}
                  className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
                >
                  <span>{t('invite.friendCodeToggle')}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] transition-transform ${
                      showFriendCodeBox ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showFriendCodeBox && (
                  <form
                    onSubmit={handleSubmitFriendCode}
                    className="space-y-3 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]"
                  >
                    {!linkedAccount && (
                      <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                        {t('invite.friendCodeSignInNote')}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        data-testid="friend-referral-code-input"
                        value={friendCodeInput}
                        onChange={(ev) => setFriendCodeInput(ev.target.value)}
                        placeholder={t('invite.friendCodePlaceholder')}
                        aria-label={t('invite.friendCodeToggle')}
                        className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] px-3 text-sm font-mono uppercase text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      />
                      <button
                        type="submit"
                        data-testid="apply-friend-code-btn"
                        disabled={referralBusy}
                        className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                      >
                        {referralBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>{t('invite.friendCodeSubmit')}</span>
                      </button>
                    </div>
                    {referralFeedback && (
                      <p
                        role="status"
                        className={`text-xs font-semibold ${
                          referralFeedback.tone === 'success'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {referralFeedback.message}
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}
          </section>

          {/* Vertical 3-Step Social Quest */}
          <section
            data-testid="invite-social-quest-section"
            className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {t('invite.questTitle')}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                  {t('invite.questSubtitle')}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] tabular-nums shrink-0">
                {t('social.claimsUsed', {
                  used: claimsCount,
                  max: SOCIAL_CRATE_MAX_CLAIMS,
                })}
              </span>
            </div>

            <ol className="space-y-4">
              {/* Step 1: Post on X or Threads */}
              <li className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('invite.questStep1Title')}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                      {t('invite.questStep1Desc')}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 sm:pl-9">
                  <a
                    href={postOnXUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="invite-post-x-btn"
                    className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs sm:text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    <span>{t('social.postOnX')}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)]" />
                  </a>
                  <a
                    href={postOnThreadsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="invite-post-threads-btn"
                    className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs sm:text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    <span>{t('social.postOnThreads')}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)]" />
                  </a>
                </div>
              </li>

              {/* Step 2: Follow @Catenglish */}
              <li className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('invite.questStep2Title')}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                      {t('invite.questStep2Desc')}
                    </p>
                  </div>
                </div>
                <div className="space-y-2.5 sm:pl-9">
                  <div className="flex flex-wrap gap-3 text-xs font-semibold">
                    <a
                      href={OFFICIAL_X_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      X ({OFFICIAL_SOCIAL_HANDLE})
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={OFFICIAL_THREADS_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      Threads ({OFFICIAL_SOCIAL_HANDLE})
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <label className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] cursor-pointer text-xs sm:text-sm font-medium text-slate-800 dark:text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      data-testid="invite-follow-checkbox"
                      checked={followedHandle}
                      onChange={(ev) => setFollowedHandle(ev.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 dark:border-[var(--border-strong)] text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{t('invite.questStep2Check')}</span>
                  </label>
                </div>
              </li>

              {/* Step 3: Paste URL & Unlock Mystery Crate */}
              <li className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    3
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('invite.questStep3Title')}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                      {t('invite.questStep3Desc')}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleClaimCrate} className="space-y-3 sm:pl-9">
                  <input
                    type="url"
                    data-testid="invite-post-url-input"
                    value={postUrlInput}
                    onChange={(ev) => setPostUrlInput(ev.target.value)}
                    placeholder={t('invite.questUrlPlaceholder')}
                    aria-label={t('invite.questStep3Title')}
                    disabled={maxClaimsReached || cooldownRemainingMs > 0}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] px-3 text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />

                  <button
                    type="submit"
                    data-testid="invite-unlock-crate-btn"
                    disabled={submittingCrate || maxClaimsReached || cooldownRemainingMs > 0}
                    className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    {submittingCrate ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t('social.claimingBtn')}</span>
                      </>
                    ) : (
                      <>
                        <Gift className="w-4 h-4" />
                        <span>{t('social.unlockBtn')}</span>
                      </>
                    )}
                  </button>

                  {maxClaimsReached && (
                    <p className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)]">
                      {t('invite.questMaxReached', { max: SOCIAL_CRATE_MAX_CLAIMS })}
                    </p>
                  )}
                  {!maxClaimsReached && cooldownRemainingMs > 0 && (
                    <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                      {t('invite.questCooldown', {
                        duration: formatCooldownDuration(cooldownRemainingMs),
                      })}
                    </p>
                  )}

                  {crateFeedback && (
                    <div
                      role="status"
                      data-testid="invite-crate-feedback"
                      className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-3 ${
                        crateFeedback.tone === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {unlockedItem && thumbnails.outfits[unlockedItem.id] && (
                        <img
                          src={thumbnails.outfits[unlockedItem.id]}
                          alt={unlockedItem.name}
                          className="w-10 h-10 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 object-contain p-0.5 shrink-0"
                        />
                      )}
                      <div>
                        <p>{crateFeedback.message}</p>
                        {crateFeedback.rarity && (
                          <p className="text-[11px] opacity-80">
                            {RARITY_LABELS[crateFeedback.rarity].label}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </form>
              </li>
            </ol>
          </section>
        </div>
      ) : (
        /* Partners Sub-tab */
        <div
          id="invite-panel-partners"
          role="tabpanel"
          aria-labelledby="invite-tab-partners"
          className="space-y-5"
        >
          {/* Who it fits */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {t('invite.partnersTitle')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                {t('invite.partnersSubtitle')}
              </p>
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
              {t('invite.partnersWhoTitle')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersWhoCreators')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersWhoCreatorsDesc')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersWhoTeachers')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersWhoTeachersDesc')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersWhoSchools')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersWhoSchoolsDesc')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersWhoCommunities')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersWhoCommunitiesDesc')}
                </p>
              </div>
            </div>
          </section>

          {/* What a partner gets today + single CTA */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('invite.partnersTodayTitle')}
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-[var(--text-secondary)]">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{t('invite.partnersTodayLink')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{t('invite.partnersTodayPitch')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{t('invite.partnersTodaySupport')}</span>
              </li>
            </ul>

            <p
              data-testid="partner-payout-notice"
              className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/40 px-4 py-3 text-xs sm:text-sm font-medium text-amber-950 dark:text-amber-300"
            >
              {t('invite.partnersPayoutNotice')}
            </p>

            <a
              href={partnerMailto}
              data-testid="partner-become-cta"
              onClick={() =>
                trackProductEvent('partner_cta_clicked', { subTab: activeSubTab })
              }
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Mail className="w-4 h-4 text-emerald-300" />
              <span>{t('invite.partnersCta')}</span>
            </a>
          </section>

          {/* How it will work */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('invite.partnersHowTitle')}
            </h2>
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <li className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1.5">
                <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center tabular-nums">
                  1
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersHowStep1Title')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersHowStep1Desc')}
                </p>
              </li>
              <li className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1.5">
                <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center tabular-nums">
                  2
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersHowStep2Title')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersHowStep2Desc')}
                </p>
              </li>
              <li className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 space-y-1.5">
                <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center tabular-nums">
                  3
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('invite.partnersHowStep3Title')}
                </p>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {t('invite.partnersHowStep3Desc')}
                </p>
              </li>
            </ol>
          </section>
        </div>
      )}
    </div>
  );
};
