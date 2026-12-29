import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  Layers,
  Search,
  ShieldCheck,
  Cloud,
  Coins,
  Flame,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  UserPlus,
  Zap,
} from 'lucide-react';
import { isMeowlandPassCardEnabled } from '../config/featureFlags';
import { BADGE_DEFINITIONS } from '../data/badges';
import {
  DASHBOARD_LESSON_STUBS,
  DASHBOARD_ROADMAP_STUBS,
  TOTAL_CURRICULUM_LESSONS_COUNT,
} from '../data/curriculumIndex';
import { BadgeActionTarget } from '../engine/badgesEngine';
import {
  INITIAL_COINS,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import {
  computeCefrMatrixSummary,
  computeDailyGoalState,
  getRecommendedNextAction,
  computeNextBadgeMilestone,
  computeWeeklyMomentum,
} from '../engine/dashboardEngine';
import { isKidsRestrictedTrack } from '../engine/dashboardBannerEngine';
import { trackProductEvent } from '../engine/productAnalytics';
import {
  getAvailableProfileTitles,
  resolveActiveProfileTitle,
  sanitizePlayerNickname,
  sanitizeProfileBio,
} from '../engine/profileIdentity';
import { computeLevelFromXp, computeOverallAccuracy, getTodayIso } from '../engine/progressEngine';
import { computeGrammarRadarProfile } from '../engine/radarMetrics';
import { CefrLevel, Lesson, UserProgress, CatPersonaId, CatOutfitId } from '../types/learning';
import type { LinkedAccountSummary } from '../types/multiplayer';
import { useI18n } from '../context/I18nContext';
import { BadgesGallery } from './BadgesGallery';
import { CatMoodDiaryWidget } from './CatMoodDiaryWidget';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import { GrammarRadarChart } from './GrammarRadarChart';
import { ProfileCatAvatar3D } from './ProfileCatAvatar3D';
import OwnerArchitectPreview3D from './OwnerArchitectPreview3D';
import { OwnerCommandCenter } from './OwnerCommandCenter';
import { OfficialSocialLinks } from './OfficialSocialLinks';
import { ShareCatCardPanel } from './ShareCatCardPanel';
import { AppTab } from './TopNav';

interface ProfileViewProps {
  progress: UserProgress;
  ownerVerified?: boolean;
  architectEquipped?: boolean;
  ownerAppearance?: {persona:CatPersonaId;outfits:CatOutfitId[];auraId?:import("../types/cryptoStore").CryptoItemId|null};
  guestNickname: string;
  linkedAccount?: LinkedAccountSummary | null;
  authSyncBusy?: boolean;
  onChangeGuestNickname: (nextName: string) => void;
  onUpdateProfileTitle: (nextTitle: string) => void;
  onUpdateProfileBio: (nextBio: string) => void;
  onOpenAccountSync?: (mode?: 'link' | 'login') => void;
  onSyncNow?: () => Promise<boolean>;
  onSignOut?: () => void;
  onStartLesson: (lesson: Lesson) => void;
  onOpenLessonsAtLevel: (level: CefrLevel | 'all' | 'roadmap') => void;
  onResolveReviewItem: (reviewId: string) => void;
  onSelectTab: (tab: AppTab) => void;
  onBadgeAction?: (target: BadgeActionTarget) => void;
  onOpenOutfitShop?: () => void;
  onCatTap?: () => void;
  onSetDailyGoal?: (xp: number) => void;
  onOpenVocabDeck?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  progress,
  ownerVerified = false,
  architectEquipped = false,
  ownerAppearance,
  guestNickname,
  linkedAccount = null,
  authSyncBusy = false,
  onChangeGuestNickname,
  onUpdateProfileTitle,
  onUpdateProfileBio,
  onOpenAccountSync,
  onSyncNow,
  onSignOut,
  onStartLesson,
  onOpenLessonsAtLevel,
  onResolveReviewItem,
  onSelectTab,
  onBadgeAction,
  onOpenOutfitShop,
  onCatTap,
  onSetDailyGoal,
  onOpenVocabDeck,
}) => {
  const { t, locale } = useI18n();
  const todayIso = getTodayIso();
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [nicknameInput, setNicknameInput] = useState(guestNickname);
  const [bioInput, setBioInput] = useState(progress.profileBio ?? '');
  const [identitySavedNotice, setIdentitySavedNotice] = useState(false);
  const [mobileSectionTab, setMobileSectionTab] = useState<'analytics' | 'mistakes' | 'badges'>('analytics');
  const [diaryOpen, setDiaryOpen] = useState(false);
  const passViewedRef = useRef(false);
  const showResidentPass = isMeowlandPassCardEnabled();
  const isKidsTrack = isKidsRestrictedTrack({
    track: progress.track,
    learnerFor: progress.learnerFor,
  });
  const passPublicUrl =
    !isKidsTrack && typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (!showResidentPass || mobileSectionTab !== 'badges' || passViewedRef.current) return;
    passViewedRef.current = true;
    trackProductEvent('resident_pass_viewed', {
      surface: 'profile',
      variant: 'pass',
    });
  }, [showResidentPass, mobileSectionTab]);

  useEffect(() => {
    setNicknameInput(guestNickname);
  }, [guestNickname]);

  useEffect(() => {
    setBioInput(progress.profileBio ?? '');
  }, [progress.profileBio]);

  const activePersona = ownerVerified?ownerAppearance?.persona??progress.activeCatPersona??'classic':progress.activeCatPersona??'classic';
  const equippedOutfits = useMemo(
    () => ownerVerified&&ownerAppearance?ownerAppearance.outfits:resolveEffectiveEquippedOutfits(progress),
    [progress,ownerVerified,ownerAppearance]
  );
  const coins = progress.coins ?? INITIAL_COINS;
  const levelInfo = useMemo(() => computeLevelFromXp(progress.xp), [progress.xp]);

  const vocabStats = useMemo(
    () => extractVocabularyDeck(progress, VOCAB_CARD_SUMMARY_ENTRIES, todayIso).stats,
    [progress, todayIso]
  );
  const dailyGoal = useMemo(() => computeDailyGoalState(progress, vocabStats, todayIso), [progress, vocabStats, todayIso]);
  const recommended = useMemo(() => getRecommendedNextAction(progress, DASHBOARD_LESSON_STUBS), [progress]);
  const completedCount = Object.keys(progress.lessonRecords).length;
  const accuracy = completedCount > 0 ? `${computeOverallAccuracy(progress)}%` : '—';

  const titleOptions = useMemo(
    () => getAvailableProfileTitles(progress, BADGE_DEFINITIONS),
    [progress]
  );
  const activeTitle = useMemo(
    () => resolveActiveProfileTitle(progress, BADGE_DEFINITIONS),
    [progress]
  );

  const cefrMatrix = useMemo(
    () =>
      computeCefrMatrixSummary(
        progress,
        DASHBOARD_LESSON_STUBS,
        DASHBOARD_ROADMAP_STUBS
      ),
    [progress]
  );
  const weekly = useMemo(
    () => computeWeeklyMomentum(progress, todayIso),
    [progress, todayIso]
  );
  const radarAxes = useMemo(
    () => computeGrammarRadarProfile(progress, DASHBOARD_LESSON_STUBS),
    [progress]
  );
  const nextMilestone = useMemo(
    () => computeNextBadgeMilestone(progress, BADGE_DEFINITIONS),
    [progress]
  );

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = sanitizePlayerNickname(nicknameInput);
    const cleanedBio = sanitizeProfileBio(bioInput);
    setNicknameInput(cleanedName);
    setBioInput(cleanedBio);
    onChangeGuestNickname(cleanedName);
    onUpdateProfileBio(cleanedBio);
    setIdentitySavedNotice(true);
    window.setTimeout(() => setIdentitySavedNotice(false), 1800);
  };

  return (
    <div className="space-y-6" data-testid="profile-view">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
            {t('profile.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
            {t('profile.subtitle')}
          </p>
        </div>
        <OfficialSocialLinks placement="profile-header" />
      </div>

      {ownerVerified && linkedAccount && <OwnerCommandCenter locale={locale} account={linkedAccount} onShop={onOpenOutfitShop} onWorld={()=>onSelectTab('town')} onRooms={()=>onSelectTab('multiplayer')}/>}

      {/* Account & Cloud Sync Card (Guest-first migration or active session controls) */}
      {(onOpenAccountSync || linkedAccount) && (
        <section
          data-testid="profile-account-card"
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
            linkedAccount
              ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
              : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)]'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                {linkedAccount
                  ? t('dashboard.cloudSynced', { email: linkedAccount.email })
                  : t('profile.guestTitle')}
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed tabular-nums">
              {linkedAccount
                ? `${linkedAccount.nickname} · ${new Date(
                    linkedAccount.lastSyncedAt
                  ).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : t('dashboard.saveProgressDesc', {
                    xp: progress.xp,
                    coins,
                  })}
            </p>
            {syncFeedback && (
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">{syncFeedback}</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            {linkedAccount ? (
              <>
                {onSyncNow && (
                  <button
                    type="button"
                    data-testid="profile-sync-now-btn"
                    disabled={authSyncBusy}
                    onClick={async () => {
                      setSyncFeedback(null);
                      const ok = await onSyncNow();
                      setSyncFeedback(
                        ok
                          ? 'Cloud save updated!'
                          : 'Could not reach sync server right now.'
                      );
                    }}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${authSyncBusy ? 'animate-spin' : ''}`}
                    />
                    {authSyncBusy ? t('common.syncing') : t('common.syncNow')}
                  </button>
                )}
                {onSignOut && (
                  <button
                    type="button"
                    data-testid="profile-logout-btn"
                    onClick={() => {
                      setSyncFeedback(null);
                      onSignOut();
                    }}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {t('common.logOut')}
                  </button>
                )}
              </>
            ) : (
              onOpenAccountSync && (
                <>
                  <button
                    type="button"
                    data-testid="profile-create-account-btn"
                    onClick={() => onOpenAccountSync('link')}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                    {t('common.createAccount')}
                  </button>
                  <button
                    type="button"
                    data-testid="profile-login-btn"
                    onClick={() => onOpenAccountSync('login')}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                    {t('common.logIn')}
                  </button>
                </>
              )
            )}
          </div>
        </section>
      )}

      {/* PILLAR 1: Interactive 3D Cat Avatar & Player Identity Card */}
      <section
        data-testid="profile-identity-card"
        className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive 3D Cat Avatar Preview */}
          <div className="lg:col-span-4 space-y-2.5">
            {ownerVerified && architectEquipped ? <div className="h-64 sm:h-72"><OwnerArchitectPreview3D ownerAuraId={ownerAppearance?.auraId} persona={activePersona} reducedMotion={progress.reducedMotion} staticSceneMode={progress.staticSceneMode}/></div> : <ProfileCatAvatar3D
              persona={activePersona}
              ownerAuraId={ownerVerified?ownerAppearance?.auraId:null}
              equippedOutfits={equippedOutfits}
              professorAccessories={progress.professorAccessories}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
              onCatTap={onCatTap}
            />}
            {ownerVerified && <span data-testid="verified-owner-profile-badge" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-900 px-3 text-xs font-bold text-emerald-100"><ShieldCheck size={14}/> ADMIN ∞</span>}

            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                Move cursor to look · Click cat to pet
              </span>
              {onOpenOutfitShop && (
                <button
                  type="button"
                  data-testid="profile-open-outfit-shop"
                  onClick={onOpenOutfitShop}
                  className="min-h-[40px] px-2.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {t('nav.outfitShop')} ({equippedOutfits.length})
                </button>
              )}
            </div>
          </div>

          {/* Editable Identity Controls & Core Stat Strip */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-5">
            <form onSubmit={handleSaveIdentity} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    Level {levelInfo.level} · {activeTitle}
                  </p>
                  <h2
                    data-testid="profile-display-name"
                    className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5"
                  >
                    {guestNickname}
                  </h2>
                </div>

                {identitySavedNotice && (
                  <span
                    data-testid="profile-identity-saved"
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t('profile.syncedAcrossWorlds')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="profile-nickname-input"
                    className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                  >
                    Cat Nickname (Meowland &amp; Meowhub)
                  </label>
                  <input
                    id="profile-nickname-input"
                    data-testid="profile-nickname-input"
                    type="text"
                    maxLength={20}
                    value={nicknameInput}
                    onChange={(e) => setNicknameInput(e.target.value)}
                    placeholder="Choose your cat name"
                    className="w-full min-h-[44px] sm:h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-sm font-medium text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-title-select"
                    className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                  >
                    Title / Badge Flair
                  </label>
                  <select
                    id="profile-title-select"
                    data-testid="profile-title-select"
                    value={activeTitle}
                    onChange={(e) => onUpdateProfileTitle(e.target.value)}
                    className="w-full min-h-[44px] sm:h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-sm font-medium text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                  >
                    {titleOptions.map((opt) => (
                      <option key={opt.id} value={opt.label}>
                        {opt.label} ({opt.source === 'badge' ? 'Badge' : 'Rank'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="profile-bio-input"
                    className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                  >
                    Study Goal / Bio
                  </label>
                  <input
                    id="profile-bio-input"
                    data-testid="profile-bio-input"
                    type="text"
                    maxLength={120}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder="e.g. Practicing B1 speaking & real estate vocabulary"
                    className="w-full min-h-[44px] sm:h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  data-testid="profile-save-identity-btn"
                  className="w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  {t('profile.saveProfile')}
                </button>
              </div>
            </form>

            {/* Quick Summary Strip of Core Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-[var(--border-subtle)]">
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t('profile.totalXp')}</span>
                </div>
                <p
                  data-testid="profile-stat-xp"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5"
                >
                  {progress.xp}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                  <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t('profile.currentStreak')}</span>
                </div>
                <p
                  data-testid="profile-stat-streak"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5"
                >
                  {progress.streakDays}d
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                  <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{t('profile.coins')}</span>
                </div>
                <p
                  data-testid="profile-stat-coins"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5"
                >
                  {coins}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                  <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t('profile.badgesUnlocked')}</span>
                </div>
                <p
                  data-testid="profile-stat-badges"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5"
                >
                  {progress.unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three focused sections on both desktop and mobile. */}
      <div
        role="group"
        aria-label="Profile sections"
        data-testid="profile-mobile-tabs"
        className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)]"
      >
        <button
          type="button"

          aria-pressed={mobileSectionTab === 'analytics'}
          data-testid="profile-mobile-tab-analytics"
          onClick={() => setMobileSectionTab('analytics')}
          className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            mobileSectionTab === 'analytics'
              ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
              : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
          }`}
        >
          {t('profile.tab.analytics')}
        </button>
        <button
          type="button"

          aria-pressed={mobileSectionTab === 'mistakes'}
          data-testid="profile-mobile-tab-mistakes"
          onClick={() => setMobileSectionTab('mistakes')}
          className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            mobileSectionTab === 'mistakes'
              ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
              : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
          }`}
        >
          {t('profile.tab.mistakes')}
          {progress.reviewQueue.length > 0 ? ` (${progress.reviewQueue.length})` : ''}
        </button>
        <button
          type="button"

          aria-pressed={mobileSectionTab === 'badges'}
          data-testid="profile-mobile-tab-badges"
          onClick={() => setMobileSectionTab('badges')}
          className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            mobileSectionTab === 'badges'
              ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
              : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
          }`}
        >
          {t('profile.tab.badges')} ({progress.unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length})
        </button>
      </div>

      {/* Unified learning analytics: home no longer repeats these figures. */}
      {mobileSectionTab === 'analytics' && (
        <section data-testid="profile-progress-overview" className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">{t('dashboard.dailyGoalTitle')}</h2>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              <Zap className="w-4 h-4 shrink-0" /> {dailyGoal.todayXp} / {dailyGoal.dailyGoalXp} XP
            </span>
          </div>
          <div role="progressbar" aria-label={t('dashboard.dailyGoalTitle')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={dailyGoal.percent} className="h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-[var(--surface-muted)]">
            <div className="h-full rounded-full bg-[#6ED3A7]" style={{ width: `${dailyGoal.percent}%` }} />
          </div>
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">{dailyGoal.goalMet ? t('dashboard.dailyGoalMet') : t('dashboard.dailyGoalRemaining', { xp: dailyGoal.remainingXp })}</p>
          {onSetDailyGoal && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium mr-auto text-slate-600 dark:text-[var(--text-muted)]">{t('dashboard.dailyTargetLabel')}</span>
              {[30, 60, 100].map(goal => (
                <button key={goal} type="button" aria-pressed={progress.dailyGoalXp === goal} onClick={() => onSetDailyGoal(goal)} className={`h-9 px-3 rounded-xl border text-xs font-semibold tabular-nums whitespace-nowrap ${progress.dailyGoalXp === goal ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700' : 'border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)]'}`}>{goal} XP</button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)]">
            {[
              { id: 'dashboard-stat-lessons', icon: BookOpen, label: t('dashboard.lessonsCompleted'), value: `${completedCount} / ${TOTAL_CURRICULUM_LESSONS_COUNT}`, run: () => onOpenLessonsAtLevel('all') },
              { id: 'dashboard-stat-streak', icon: Flame, label: t('profile.accuracy'), value: accuracy, run: () => onSelectTab('progress') },
              { id: 'dashboard-stat-vocab', icon: Layers, label: t('dashboard.vocabDeck'), value: vocabStats.unlockedCount, detail: t('profile.vocabDetail', { due: vocabStats.dueCount, mastered: vocabStats.masteredCount }), run: onOpenVocabDeck ?? (() => onSelectTab('learn')) },
              { id: 'dashboard-stat-detective', icon: Search, label: 'Meowsleuth', value: `${progress.solvedDetectiveIds.length} / ${WORD_DETECTIVE_CASES.length}`, run: () => onSelectTab('detective') },
            ].map(({id, icon: Icon, label, value, detail, run}) => (
              <button type="button" key={id} data-testid={id} onClick={run} className="text-left rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-300 px-3 py-2.5 min-w-0">
                <span className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-[var(--text-muted)]"><Icon className="w-3.5 h-3.5 shrink-0 text-emerald-600" />{label}</span>
                <span className="block font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-1">{value}</span>
                {detail && <span className="block text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">{detail}</span>}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap">{t('profile.rank', { level: levelInfo.level })}</span>
            <div className="h-2 flex-1 rounded-full overflow-hidden bg-slate-100 dark:bg-[var(--surface-muted)]"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${levelInfo.progressPercent}%` }} /></div>
            <span className="text-slate-500 dark:text-[var(--text-muted)] tabular-nums">{Math.max(0, levelInfo.nextLevelXp - progress.xp)} XP</span>
          </div>
        </section>
      )}

      {/* PILLAR 2: Learning Progress & Analytics (Moved from Home) */}
      <div
        data-testid="profile-analytics-grid"
        className={`${
          mobileSectionTab === 'badges' ? 'hidden' : 'grid'
        } grid-cols-1 lg:grid-cols-12 gap-5 items-stretch`}
      >
        <div
          className={`${
            mobileSectionTab === 'analytics' ? 'flex' : 'hidden'
          } lg:col-span-6 flex-col gap-5`}
        >
          {/* CEFR Learning Path (A1-C2) */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  CEFR Learning Path (A1–C2)
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenLessonsAtLevel('roadmap')}
                  className="min-h-[40px] px-1 inline-flex items-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
                >
                  Full roadmap
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">
                Select a level to filter interactive lessons and roadmap topics.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {cefrMatrix.map((entry) => (
                <button
                  key={entry.level}
                  type="button"
                  data-testid={`cefr-tile-${entry.level}`}
                  onClick={() => onOpenLessonsAtLevel(entry.level)}
                  className="text-left rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-500 hover:bg-emerald-50/40 p-3.5 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {entry.level}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] text-right leading-tight">
                      {entry.label}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-700 dark:text-[var(--text-secondary)] tabular-nums mb-1.5">
                      <span className="font-semibold">
                        {entry.readyCompleted}/{entry.readyTotal} ready
                      </span>
                      <span className="text-slate-500 dark:text-[var(--text-muted)]">{entry.percent}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#6ED3A7] transition-all duration-300"
                        style={{ width: `${entry.percent}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums leading-snug">
                    {entry.roadmapTotal} roadmap topics
                    {entry.avgAccuracy !== null ? ` · ${entry.avgAccuracy}% avg` : ''}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* 7-Day Study Activity */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-emerald-600 shrink-0" />
                  7-Day Study Activity
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                  Goal: {progress.dailyGoalXp} XP/day ({weekly.goalDaysMet}/7 met)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums leading-relaxed">
                {weekly.totalXp} XP earned · {weekly.totalLessons} lessons · {weekly.activeDays}/7 active days
              </p>
            </div>

            <div className="grid grid-cols-7 gap-2 items-stretch flex-1 min-h-[172px] pt-2">
              {weekly.days.map((day) => {
                const heightPct =
                  day.xp > 0
                    ? Math.max(14, Math.round((day.xp / weekly.maxDayXp) * 100))
                    : 6;
                return (
                  <div
                    key={day.dateIso}
                    className="flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums min-h-[16px]">
                      {day.xp > 0 ? day.xp : ''}
                    </span>
                    <div className="w-full max-w-[38px] flex-1 min-h-[100px] bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-100 dark:border-[var(--border-subtle)] rounded-lg flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-md transition-all duration-300 ${
                          day.metGoal
                            ? 'bg-emerald-500'
                            : day.xp > 0
                              ? 'bg-[#6ED3A7]'
                              : 'bg-slate-200 dark:bg-[var(--surface-hover)]'
                        }`}
                        style={{ height: day.xp > 0 ? `${heightPct}%` : '4px' }}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        day.isToday ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-[var(--text-muted)]'
                      }`}
                    >
                      {day.isToday ? 'Today' : day.dayShort}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column (6 cols): Grammar Proficiency Radar + Mistakes & Milestones */}
        <div className={`${mobileSectionTab === 'mistakes' ? 'lg:col-span-12' : 'lg:col-span-6'} flex flex-col gap-5`}>
          {mobileSectionTab === 'analytics' && <div>
            <GrammarRadarChart
              axes={radarAxes}
              lessons={DASHBOARD_LESSON_STUBS}
              reducedMotion={progress.reducedMotion}
              onPracticeLesson={onStartLesson}
            />
          </div>}

          <section
            className={`${
              mobileSectionTab === 'mistakes' ? 'flex' : 'hidden'
            } bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 flex-1 flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Mistakes &amp; Milestones
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('progress')}
                  className="min-h-[40px] px-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  Full history
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {progress.reviewQueue.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {progress.reviewQueue.length} item
                    {progress.reviewQueue.length === 1 ? '' : 's'} due for review
                  </p>
                  {progress.reviewQueue.slice(0, 2).map((item) => {
                    const targetLesson = DASHBOARD_LESSON_STUBS.find(
                      (l) => l.id === item.lessonId
                    );
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                            {item.prompt}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
                            Target: {item.correctAnswer}
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                          {targetLesson && (
                            <button
                              type="button"
                              onClick={() => onStartLesson(targetLesson)}
                              className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center justify-center"
                            >
                              Practice
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onResolveReviewItem(item.id)}
                            className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center justify-center"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-[var(--text-muted)] bg-slate-50 dark:bg-[var(--surface-subtle)] rounded-xl p-3 border border-slate-200 dark:border-[var(--border-hairline)] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Review queue is clear. Missed exercise items appear here.</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5 min-w-0">
                  {nextMilestone ? (
                    <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" />
                  ) : (
                    <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  <span className="truncate">
                    {nextMilestone
                      ? `Next Badge: ${nextMilestone.badge.title}`
                      : 'All Badges Unlocked'}
                  </span>
                </span>
                <span className="text-slate-500 dark:text-[var(--text-muted)] tabular-nums shrink-0">
                  {progress.unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length}
                </span>
              </div>

              {nextMilestone && (
                <>
                  <div className="h-2 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#6ED3A7] transition-all duration-300"
                      style={{ width: `${nextMilestone.percent}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">
                    {nextMilestone.badge.description} · {nextMilestone.remainingLabel}
                  </p>
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      {mobileSectionTab === 'analytics' && (
        <section className="space-y-2">
          <button type="button" data-testid="dashboard-accordion-diary" aria-expanded={diaryOpen} aria-controls="profile-diary-panel" onClick={() => setDiaryOpen(v => !v)} className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] flex items-center justify-between gap-2 text-left text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)]">
            {t('profile.diary')} <ChevronDown className={`w-4 h-4 ${diaryOpen ? 'rotate-180' : ''}`} />
          </button>
          {diaryOpen && <div id="profile-diary-panel"><CatMoodDiaryWidget progress={progress} lessons={DASHBOARD_LESSON_STUBS} todayIso={todayIso} recommendedLesson={recommended.lesson} onStartLesson={onStartLesson} /></div>}
        </section>
      )}

      {mobileSectionTab === 'badges' && showResidentPass && (
        <ShareCatCardPanel
          variant="pass"
          progress={progress}
          shareUrl={passPublicUrl}
          nickname={guestNickname}
          onCaptionCopied={() => {
            trackProductEvent('resident_pass_shared', {
              surface: 'profile',
              variant: 'pass',
              channel: 'caption',
            });
          }}
          onPngDownloaded={() => {
            trackProductEvent('resident_pass_shared', {
              surface: 'profile',
              variant: 'pass',
              channel: 'png',
            });
          }}
          onNativeShared={(channel) => {
            trackProductEvent('resident_pass_shared', {
              surface: 'profile',
              variant: 'pass',
              channel,
            });
          }}
        />
      )}

      {/* PILLAR 3: Cat Badges Gallery */}
      <div className={mobileSectionTab === 'badges' ? 'block' : 'hidden'}>
        <BadgesGallery progress={progress} onActionTarget={onBadgeAction} />
      </div>
    </div>
  );
};
