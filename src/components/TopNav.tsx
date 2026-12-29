import React, { useEffect, useRef, useState } from 'react';
import { NumberTicker } from './NumberTicker';
import { m } from 'motion/react';
import {
  BookOpen,
  BookOpenText,
  Cloud,
  Coins,
  Compass,
  Gamepad2,
  Home,
  Layers,
  Menu,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { isGameModeTab } from '../engine/gamesCatalog';
import { QUIET_BACKDROP_PRESET, QUIET_MENU_PRESET } from '../engine/quietMotion';
import { useI18n } from '../context/I18nContext';
import type { UiTranslationKey } from '../i18n';
import type { LinkedAccountSummary } from '../types/multiplayer';
import { CatBrandMark } from './CatBrandMark';
import { GiftIcon3D } from './GiftIcon3D';

const CatProfileIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M5 9.5L4.5 4.2L9.2 6.8C10.1 6.5 11 6.3 12 6.3C13 6.3 13.9 6.5 14.8 6.8L19.5 4.2L19 9.5C19.6 10.6 20 11.9 20 13.3C20 17.5 16.4 20 12 20C7.6 20 4 17.5 4 13.3C4 11.9 4.4 10.6 5 9.5Z"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <circle cx="9.2" cy="12.6" r="1.1" fill="currentColor" />
    <circle cx="14.8" cy="12.6" r="1.1" fill="currentColor" />
    <path
      d="M11 14.8L12 15.8L13 14.8"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M2.5 13H5.2M2.8 15.3L5.4 14.7M21.5 13H18.8M21.2 15.3L18.6 14.7"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

export type AppTab =
  | 'dashboard'
  | 'learn'
  | 'dictionary'
  | 'games'
  | 'alphabet'
  | 'detective'
  | 'lab'
  | 'town'
  | 'talk'
  | 'cinema'
  | 'gambit'
  | 'meowthon'
  | 'multiplayer'
  | 'shop'
  | 'invite'
  | 'progress'
  | 'profile'
  | 'design-system';

interface TopNavProps {
  activeTab: AppTab;
  showVocabDeck?: boolean;
  onOpenVocabDeck?: () => void;
  onSelectTab: (tab: AppTab) => void;
  xp: number;
  coins: number;
  /** Display-only server-verified QA affordance; no actual balance change. */
  ownerQaEnabled?: boolean;
  streakDays: number;
  linkedAccount?: LinkedAccountSummary | null;
  onOpenAccountSync?: (mode?: 'link' | 'login') => void;
  onQuickPractice: () => void;
  onOpenOutfitShop: () => void;
  onOpenSettings: () => void;
  onOpenStreakDetails?: () => void;
  onOpenXpRank?: () => void;
  onOpenLanding?: () => void;
  isLandingActive?: boolean;
  settingsOpen?: boolean;
  hasFirstAction?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
}

type BurgerNavItem = {
  id: 'landing' | 'dashboard' | 'learn' | 'dictionary' | 'games';
  label: string;
  labelKey: UiTranslationKey;
};

const BURGER_NAV_ITEMS: BurgerNavItem[] = [
  { id: 'landing', label: 'Landing', labelKey: 'nav.landing' },
  { id: 'dashboard', label: 'Dashboard', labelKey: 'nav.dashboard' },
  { id: 'learn', label: 'Lessons', labelKey: 'nav.lessons' },
  { id: 'dictionary', label: 'Dictionary', labelKey: 'nav.dictionary' },
  { id: 'games', label: 'Games', labelKey: 'nav.games' },
];

const BURGER_NAV_ICONS: Record<
  BurgerNavItem['id'],
  React.FC<{ className?: string }>
> = {
  landing: Compass,
  dashboard: Home,
  learn: BookOpen,
  dictionary: BookOpenText,
  games: Gamepad2,
};

const MOBILE_NAV_ITEMS: {
  id: 'dashboard' | 'learn' | 'deck' | 'progress' | 'games';
  label: string;
  mobileLabel?: string;
  labelKey: UiTranslationKey;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', labelKey: 'nav.dashboard', icon: Home },
  { id: 'learn', label: 'Lessons', labelKey: 'nav.lessons', icon: BookOpen },
  { id: 'deck', label: 'Vocab Deck', mobileLabel: 'Deck', labelKey: 'nav.deck', icon: Layers },
  { id: 'progress', label: 'Profile', labelKey: 'nav.profileShort', icon: CatProfileIcon },
  { id: 'games', label: 'Games', labelKey: 'nav.games', icon: Gamepad2 },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  showVocabDeck = false,
  onOpenVocabDeck,
  onSelectTab,
  xp,
  coins,
  ownerQaEnabled = false,
  streakDays,
  linkedAccount = null,
  onOpenAccountSync,
  onQuickPractice,
  onOpenOutfitShop,
  onOpenSettings,
  onOpenStreakDetails,
  onOpenXpRank,
  onOpenLanding,
  isLandingActive = false,
  settingsOpen = false,
  hasFirstAction,
  reducedMotion = false,
  staticSceneMode = false,
}) => {
  const { t, locale } = useI18n();
  const showQaCoins = ownerQaEnabled && Boolean(linkedAccount);
  const qaCoinsLabel = locale==='ru'?'Бесконечные тестовые примерки — не реальный баланс':locale==='es'?'Pruebas ilimitadas — no es el saldo real':'Unlimited test fittings — not a real balance';
  const showNumericStats = hasFirstAction ?? (xp > 0 || streakDays > 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [earnMenuHovered, setEarnMenuHovered] = useState(false);
  const burgerBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);

  const isGamesActive = !isLandingActive && !showVocabDeck && (activeTab === 'games' || isGameModeTab(activeTab));

  useEffect(() => {
    setMenuOpen(false);
  }, [activeTab, showVocabDeck, isLandingActive]);

  useEffect(() => {
    if (settingsOpen) {
      setMenuOpen(false);
    }
  }, [settingsOpen]);

  // Always close drawer on browser history / hash / bfcache navigation
  useEffect(() => {
    const closeMenu = () => setMenuOpen(false);
    window.addEventListener('popstate', closeMenu);
    window.addEventListener('hashchange', closeMenu);
    window.addEventListener('pageshow', closeMenu);
    return () => {
      window.removeEventListener('popstate', closeMenu);
      window.removeEventListener('hashchange', closeMenu);
      window.removeEventListener('pageshow', closeMenu);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        burgerBtnRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        menuPanelRef.current?.contains(target) ||
        burgerBtnRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    const handleRouteChange = () => {
      setMenuOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [menuOpen]);

  const handleNavClick = (tab: AppTab) => {
    setMenuOpen(false);
    onSelectTab(tab);
  };

  const closeAndRun = (fn?: () => void) => {
    setMenuOpen(false);
    fn?.();
  };

  return (
    <>
      {/* Clean Unified Sticky Top Header (Brand + Compact Status Indicators + Burger Menu Trigger) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white dark:bg-[var(--surface-card)] border-b border-slate-200 dark:border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto h-full px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="h-9 sm:h-10 inline-flex items-center gap-2 sm:gap-2.5 text-left leading-none whitespace-nowrap shrink-0 box-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
          >
            <CatBrandMark className="w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
            <span className="font-display text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
              Catenglish
            </span>
          </button>

          {/* Compact Status Indicators + Burger Menu Trigger */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="topnav-streak-btn"
              onClick={() => {
                if (onOpenStreakDetails) {
                  closeAndRun(onOpenStreakDetails);
                } else {
                  handleNavClick('progress');
                }
              }}
              aria-label={t('nav.streakTooltip')}
              title={t('nav.streakTooltip')}
              className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              {showNumericStats ? (
                <NumberTicker value={streakDays} suffix="d" durationMs={360} reducedMotion={reducedMotion} />
              ) : (
                <span>{t('nav.dayOneStart')}</span>
              )}
            </button>

            <button
              type="button"
              data-testid="topnav-xp-btn"
              onClick={() => {
                if (onOpenXpRank) {
                  closeAndRun(onOpenXpRank);
                } else {
                  handleNavClick('progress');
                }
              }}
              aria-label={t('nav.xpTooltip')}
              title={t('nav.xpTooltip')}
              className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-900 dark:text-[var(--text-primary)] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              {showNumericStats ? (
                <span>
                  <NumberTicker value={xp} durationMs={480} reducedMotion={reducedMotion} />
                  <span className="hidden min-[390px]:inline"> XP</span>
                </span>
              ) : (
                <span>{t('nav.starterBadge')}</span>
              )}
            </button>

            <button
              type="button"
              data-testid="topnav-coins-btn"
              onClick={() => closeAndRun(onOpenOutfitShop)}
              aria-label={showQaCoins ? qaCoinsLabel : t('nav.coinsTooltip')}
              title={showQaCoins ? qaCoinsLabel : t('nav.coinsTooltip')}
              className="hidden sm:inline-flex h-9 sm:h-10 px-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 text-xs font-bold items-center justify-center gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              {showQaCoins ? <span data-testid="topnav-qa-infinity" className="text-base leading-none">∞</span> : <NumberTicker value={coins} durationMs={480} reducedMotion={reducedMotion} />}
            </button>

            <button
              ref={burgerBtnRef}
              type="button"
              data-testid="topnav-burger-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="catenglish-burger-menu"
              aria-haspopup="dialog"
              aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              title={t('nav.menu')}
              className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl border inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                menuOpen
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Burger Navigation Menu Overlay & Panel (Desktop + Mobile) — unmounts immediately when closed so it never blocks content */}
      {menuOpen && (
        <m.div
          key="topnav-burger-backdrop"
          data-testid="topnav-burger-backdrop"
          initial={QUIET_BACKDROP_PRESET.initial}
          animate={QUIET_BACKDROP_PRESET.animate}
          transition={QUIET_BACKDROP_PRESET.transition}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMenuOpen(false);
              burgerBtnRef.current?.focus();
            }
          }}
          className="fixed inset-0 z-50 bg-slate-900/20"
        >
          <m.div
            ref={menuPanelRef}
            id="catenglish-burger-menu"
            data-testid="topnav-burger-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Catenglish navigation menu"
            initial={QUIET_MENU_PRESET.initial}
            animate={QUIET_MENU_PRESET.animate}
            transition={QUIET_MENU_PRESET.transition}
            className="fixed top-2.5 right-2.5 sm:top-3.5 sm:right-6 z-50 w-[min(21.5rem,calc(100vw-1.25rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] shadow-xl p-3 flex flex-col gap-2"
          >
            {/* Menu Header */}
            <div className="flex items-center justify-between px-1.5 pb-1.5 border-b border-slate-100 dark:border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 min-w-0">
                <CatBrandMark className="w-6 h-6 shrink-0" />
                <span className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                  {t('nav.navigation')}
                </span>
              </div>
              <button
                type="button"
                data-testid="topnav-burger-close-btn"
                onClick={() => {
                  setMenuOpen(false);
                  burgerBtnRef.current?.focus();
                }}
                aria-label={t('nav.closeMenu')}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Upper Block: Quick Access & Monetization/Retention */}
            <div className="flex flex-col gap-1">
              <button
                type="button"
                data-testid="nav-tab-invite"
                onClick={() => handleNavClick('invite')}
                onMouseEnter={() => setEarnMenuHovered(true)}
                onMouseLeave={() => setEarnMenuHovered(false)}
                aria-current={activeTab === 'invite' ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-bold flex items-center justify-between gap-3 text-left border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  activeTab === 'invite'
                    ? 'border-emerald-900 bg-emerald-800 text-white dark:border-emerald-400 dark:bg-emerald-700'
                    : 'border-emerald-800 bg-emerald-700 hover:bg-emerald-800 text-white dark:border-emerald-700 dark:bg-emerald-900 dark:hover:bg-emerald-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <GiftIcon3D
                    size="xs"
                    hovered={earnMenuHovered}
                    reducedMotion={reducedMotion}
                    staticSceneMode={staticSceneMode}
                  />
                  <span className="truncate">{t('nav.earnGifts')}</span>
                </span>
                <span className="text-[11px] font-bold text-emerald-50 tabular-nums shrink-0">
                  {showNumericStats ? t('nav.coinsCount', { coins }) : t('nav.inviteEarnSub')}
                </span>
              </button>

              <button
                type="button"
                data-testid="topnav-daily-lesson-btn"
                onClick={() => closeAndRun(onQuickPractice)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Play className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('nav.dailyLesson')}</span>
                </span>
                <span className="text-[11px] font-medium text-emerald-100 shrink-0">
                  {t('nav.quickStart')}
                </span>
              </button>

              <button
                type="button"
                data-testid="topnav-outfit-shop-btn"
                onClick={() => closeAndRun(onOpenOutfitShop)}
                aria-current={activeTab === 'shop' ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  activeTab === 'shop'
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                    : 'text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ShoppingBag
                    className={`w-4 h-4 shrink-0 ${
                      activeTab === 'shop' ? 'text-emerald-600' : 'text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{t('nav.outfitShop')}</span>
                </span>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                  {t('nav.coinsCount', { coins })}
                </span>
              </button>

              {onOpenAccountSync && (
                <button
                  type="button"
                  data-testid="topnav-auth-btn"
                  onClick={() =>
                    closeAndRun(() => onOpenAccountSync(linkedAccount ? undefined : 'link'))
                  }
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 text-left border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    linkedAccount
                      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {linkedAccount ? linkedAccount.nickname : t('nav.saveSignIn')}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] shrink-0">
                    {linkedAccount ? t('nav.synced') : t('nav.cloudSave')}
                  </span>
                </button>
              )}
            </div>

            {/* 2. Main Navigation: Dashboard, Lessons, Dictionary, Games, Cat Profile */}
            <nav aria-label={t('nav.navigation')} className="border-t border-slate-100 dark:border-[var(--border-subtle)] pt-2 flex flex-col gap-1">
              {BURGER_NAV_ITEMS.filter(
                (item): item is BurgerNavItem & { id: Exclude<BurgerNavItem['id'], 'landing'> } =>
                  item.id !== 'landing'
              ).map((item) => {
                const Icon = BURGER_NAV_ICONS[item.id];
                const isActive =
                  !isLandingActive &&
                  (item.id === 'games'
                    ? isGamesActive
                    : !showVocabDeck && activeTab === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`nav-tab-${item.id}`}
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      isActive
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                        : 'text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-emerald-600' : 'text-slate-500 dark:text-[var(--text-muted)]'
                        }`}
                      />
                      <span className="truncate">{t(item.labelKey)}</span>
                    </span>
                    {isActive && (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {t('nav.active')}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                data-testid="topnav-profile-btn"
                onClick={() => handleNavClick('profile')}
                aria-current={activeTab === 'profile' ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  activeTab === 'profile'
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                    : 'text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <CatProfileIcon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      activeTab === 'profile' ? 'text-emerald-600' : 'text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{t('nav.catProfile')}</span>
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] shrink-0">
                  {t('nav.statsAndBadges')}
                </span>
              </button>
              {showNumericStats && (
                <span className="sr-only">{t('nav.inviteEarn')}</span>
              )}
            </nav>

            {/* 3. Bottom Block: Landing & Settings */}
            <div className="border-t border-slate-100 dark:border-[var(--border-subtle)] pt-2 flex flex-col gap-1">
              {Boolean(onOpenLanding) && (
                <button
                  type="button"
                  data-testid="nav-tab-landing"
                  onClick={() => closeAndRun(onOpenLanding)}
                  aria-current={isLandingActive ? 'page' : undefined}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    isLandingActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Compass
                      className={`w-4 h-4 shrink-0 ${
                        isLandingActive ? 'text-emerald-600' : 'text-slate-500 dark:text-[var(--text-muted)]'
                      }`}
                    />
                    <span className="truncate">{t('nav.landing')}</span>
                  </span>
                  {isLandingActive && (
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      {t('nav.active')}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                data-testid="topnav-settings-btn"
                onClick={() => closeAndRun(onOpenSettings)}
                aria-expanded={settingsOpen}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  settingsOpen
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                    : 'text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Settings
                    className={`w-4 h-4 shrink-0 ${
                      settingsOpen ? 'text-emerald-600' : 'text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{t('nav.settings')}</span>
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] shrink-0">
                  {t('nav.voiceAndMotion')}
                </span>
              </button>
            </div>
          </m.div>
        </m.div>
      )}

      {/* Mobile Bottom Thumb-Zone Navigation Bar (5 primary tabs: Home, Lessons, Deck, Profile, Games) */}
      <div className="md:hidden">
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[var(--surface-card)] border-t border-slate-200 dark:border-[var(--border-hairline)] pb-safe"
        >
          <div className="grid grid-cols-5 h-14">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.id === 'deck'
                  ? !isLandingActive && showVocabDeck
                  : item.id === 'games'
                    ? isGamesActive
                    : !isLandingActive && !showVocabDeck && (item.id === 'progress' ? activeTab === 'profile' || activeTab === 'progress' : activeTab === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`mobile-nav-tab-${item.id}`}
                  onClick={() => {
                    setMenuOpen(false);
                    if (item.id === 'deck') {
                      if (onOpenVocabDeck) {
                        onOpenVocabDeck();
                      } else {
                        handleNavClick('learn');
                      }
                    } else {
                      handleNavClick(item.id === 'progress' ? 'profile' : item.id);
                    }
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center min-h-[44px] px-0.5 transition-colors ${
                    isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-800 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                    {t(item.labelKey)}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
};
