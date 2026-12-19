import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  ExternalLink,
  Gift,
  Link2,
  Loader2,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { CAT_OUTFIT_CATALOG } from '../engine/catOutfitShopEngine';
import { ShareCatCardPanel } from './ShareCatCardPanel';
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

interface SocialGrowthCardProps {
  progress: UserProgress;
  playerId: string;
  authToken?: string | null;
  linkedAccount?: LinkedAccountSummary | null;
  compact?: boolean;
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
  onOpenOutfitShop?: () => void;
}

export const SocialGrowthCard: React.FC<SocialGrowthCardProps> = ({
  progress,
  playerId,
  authToken,
  linkedAccount,
  compact = false,
  onClaimSocialCrateSuccess,
  onApplyReferralCode,
  onOpenAccountSync,
  onOpenOutfitShop,
}) => {
  const { t } = useI18n();
  const growth = useMemo(
    () => sanitizeSocialGrowthState(progress.socialGrowth),
    [progress.socialGrowth]
  );

  const referralCode =
    linkedAccount?.referralCode ?? growth.myReferralCode;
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

  const [postUrlInput, setPostUrlInput] = useState('');
  const [followedHandle, setFollowedHandle] = useState(
    growth.followedOfficialHandle
  );
  const [submittingCrate, setSubmittingCrate] = useState(false);
  const [crateFeedback, setCrateFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
    unlockedOutfitId?: CatOutfitId | null;
    rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null;
  } | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [showReferralInput, setShowReferralInput] = useState(
    Boolean(growth.incomingRefCode && !growth.referredByCode)
  );
  const [friendCodeInput, setFriendCodeInput] = useState(
    growth.incomingRefCode ?? ''
  );
  const [referralBusy, setReferralBusy] = useState(false);
  const [referralFeedback, setReferralFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (growth.incomingRefCode && !friendCodeInput) {
      setFriendCodeInput(growth.incomingRefCode);
    }
  }, [growth.incomingRefCode, friendCodeInput]);

  const cooldownRemainingMs = getSocialCrateCooldownRemainingMs(growth);
  const claimsCount = growth.socialClaims.length;
  const maxClaimsReached = claimsCount >= SOCIAL_CRATE_MAX_CLAIMS;

  const thumbnails = useMemo(() => getShopThumbnailSet(), []);
  const unlockedItem = crateFeedback?.unlockedOutfitId
    ? CAT_OUTFIT_CATALOG.find((o) => o.id === crateFeedback.unlockedOutfitId)
    : null;

  const handleCopyGiftLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          setCopiedLink(true);
          setTimeout(() => setCopiedLink(false), 2000);
        })
        .catch(() => {});
    }
  };

  const handleClaimCrate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setCrateFeedback(null);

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
        message: 'This post URL was already claimed. Share a new post for your next crate.',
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
      // Static-only environment fallback (still enforces local URL validation, duplicates & 24h cooldown)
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

  const handleSubmitFriendCode = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setReferralFeedback(null);
    const normalized = normalizeReferralCode(friendCodeInput);
    if (!normalized) {
      setReferralFeedback({
        tone: 'error',
        message: 'Enter a valid invite code (for example, CAT-A2B3C4).',
      });
      return;
    }
    if (normalized === referralCode) {
      setReferralFeedback({
        tone: 'error',
        message: 'You cannot apply your own referral code.',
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

  return (
    <section
      data-testid={compact ? 'dashboard-social-growth-card' : 'shop-social-growth-card'}
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              {t('social.title')}
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">{t('social.subtitle')}</p>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 tabular-nums shrink-0">
          <span>
            {t('social.claimsUsed', {
              used: claimsCount,
              max: SOCIAL_CRATE_MAX_CLAIMS,
            })}
          </span>
          <span className="text-slate-300">·</span>
          <span>
            {growth.referralCount > 0
              ? `${growth.referralCount} ${growth.referralCount === 1 ? 'Friend' : 'Friends'}`
              : 'Invite a friend (+75)'}
          </span>
          {compact && onOpenOutfitShop && (
            <>
              <span className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onOpenOutfitShop}
                className="text-emerald-700 hover:underline font-bold"
              >
                Outfit Shop
              </button>
            </>
          )}
        </div>
      </div>

      <ShareCatCardPanel
        progress={progress}
        shareUrl={shareUrl}
        nickname={linkedAccount?.nickname}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: 2-Step Share & Unlock Crate */}
        <form
          onSubmit={handleClaimCrate}
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4 space-y-3"
        >
          {/* Step 1 */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900">{t('social.step1Label')}</p>
              <div className="inline-flex items-center gap-1.5">
                <a
                  href={postOnXUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="social-post-on-x-btn"
                  className="min-h-[32px] px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Share2 className="w-3 h-3 text-emerald-300" />
                  <span>{t('social.postOnX')}</span>
                </a>
                <a
                  href={postOnThreadsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="social-post-on-threads-btn"
                  className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <span>{t('social.postOnThreads')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                data-testid="social-post-url-input"
                value={postUrlInput}
                onChange={(ev) => {
                  setPostUrlInput(ev.target.value);
                  if (crateFeedback?.tone === 'error') setCrateFeedback(null);
                }}
                placeholder="https://x.com/yourhandle/status/123456789012345"
                disabled={maxClaimsReached || cooldownRemainingMs > 0 || submittingCrate}
                className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                data-testid="social-follow-checkbox"
                checked={followedHandle}
                onChange={(ev) => setFollowedHandle(ev.target.checked)}
                disabled={maxClaimsReached || cooldownRemainingMs > 0}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-semibold text-slate-800">
                {t('social.step2Label')}
              </span>
            </label>

            <div className="inline-flex items-center gap-3 text-[11px] font-semibold">
              <a
                href={OFFICIAL_X_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 hover:underline inline-flex items-center gap-1"
              >
                <span>Open X profile</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-slate-300">·</span>
              <a
                href={OFFICIAL_THREADS_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-600 hover:underline inline-flex items-center gap-1"
              >
                <span>Threads</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <p className="text-[11px] font-semibold text-slate-600">{t('social.step3Label')}</p>

          {/* Unlock CTA */}
          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <button
              type="submit"
              data-testid="social-claim-crate-btn"
              disabled={submittingCrate || maxClaimsReached || cooldownRemainingMs > 0}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
            >
              {submittingCrate ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('social.claimingBtn')}</span>
                </>
              ) : maxClaimsReached ? (
                <span>
                  {t('social.claimsUsed', {
                    used: claimsCount,
                    max: SOCIAL_CRATE_MAX_CLAIMS,
                  })}
                </span>
              ) : cooldownRemainingMs > 0 ? (
                <span>
                  Next Crate in {formatCooldownDuration(cooldownRemainingMs)}
                </span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{t('social.unlockBtn')}</span>
                </>
              )}
            </button>

            <span className="text-[11px] text-slate-500 tabular-nums">
              1 unique post URL / 24h cooldown
            </span>
          </div>

          {crateFeedback && (
            <div
              role="status"
              data-testid="social-crate-feedback"
              className={`rounded-xl border p-3 flex items-center gap-3 text-xs ${
                crateFeedback.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {unlockedItem && thumbnails.outfits[unlockedItem.id] && (
                <img
                  src={thumbnails.outfits[unlockedItem.id]}
                  alt={unlockedItem.name}
                  className="w-11 h-11 rounded-lg border border-emerald-200 bg-white object-contain p-0.5 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="font-bold">{crateFeedback.message}</p>
                {crateFeedback.rarity && (
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    Rarity: {RARITY_LABELS[crateFeedback.rarity].label} · Equipped on your 3D cat
                  </p>
                )}
              </div>
            </div>
          )}
        </form>

        {/* Right Column: Personal Shareable Gift Link & Referral Counter */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Your Gift Invite Link</span>
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                Friends get a random Mystery Outfit drop on arrival +{' '}
                <strong className="tabular-nums">{REFERRAL_NEWCOMER_COINS} Coins</strong> when linking email; you earn{' '}
                <strong className="tabular-nums">+{REFERRAL_INVITER_COINS} Coins</strong> each.
              </p>
            </div>
            <span
              data-testid="my-referral-code"
              className="font-mono text-[11px] font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-1 rounded-lg shrink-0"
            >
              {referralCode}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              aria-label="Personal referral gift link"
              data-testid="my-referral-link-input"
              value={shareUrl}
              onFocus={(ev) => ev.currentTarget.select()}
              className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-700"
            />
            <button
              type="button"
              data-testid="copy-referral-link-btn"
              onClick={handleCopyGiftLink}
              className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>{t('social.copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('social.copyInvite')}</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              data-testid="referral-stats-summary"
              className="text-slate-600 tabular-nums"
            >
              {growth.referralCount > 0 ? (
                <>
                  Invited:{' '}
                  <strong className="text-slate-900">{growth.referralCount}</strong> · Earned:{' '}
                  <strong className="text-emerald-700 inline-flex items-center gap-1 whitespace-nowrap">
                    <Coins className="w-3 h-3 text-amber-600 shrink-0" />
                    +{growth.referralCoinsEarned}
                  </strong>
                </>
              ) : (
                <>
                  Invite friends ·{' '}
                  <strong className="text-emerald-700 inline-flex items-center gap-1 whitespace-nowrap">
                    <Coins className="w-3 h-3 text-amber-600 shrink-0" />
                    +{REFERRAL_INVITER_COINS}
                  </strong>
                </>
              )}
            </span>

            {growth.referredByCode ? (
              <span
                data-testid="referral-activated-label"
                className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0"
              >
                Invited by {growth.referredByCode} ✓
              </span>
            ) : (
              <button
                type="button"
                data-testid="toggle-apply-referral-btn"
                onClick={() => setShowReferralInput((v) => !v)}
                className="text-[11px] font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0"
              >
                {showReferralInput ? 'Hide' : 'Code?'}
              </button>
            )}
          </div>

          {!growth.referredByCode && showReferralInput && (
            <form
              onSubmit={handleSubmitFriendCode}
              className="pt-2 border-t border-slate-100 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  data-testid="apply-referral-code-input"
                  value={friendCodeInput}
                  onChange={(ev) => setFriendCodeInput(ev.target.value.toUpperCase())}
                  placeholder="CAT-XXXXXX"
                  maxLength={24}
                  className="flex-1 min-w-0 min-h-[36px] px-3 rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs text-slate-900 uppercase focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  data-testid="apply-referral-code-btn"
                  disabled={referralBusy}
                  className="min-h-[36px] px-3 rounded-lg border border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold shrink-0"
                >
                  {referralBusy
                    ? 'Applying...'
                    : linkedAccount
                      ? 'Activate (+35)'
                      : 'Link & Claim'}
                </button>
              </div>
              {referralFeedback && (
                <p
                  data-testid="apply-referral-feedback"
                  className={`text-[11px] font-semibold ${
                    referralFeedback.tone === 'success'
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {referralFeedback.message}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
