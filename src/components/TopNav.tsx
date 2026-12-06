import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  ChevronDown,
  Clapperboard,
  Coins,
  Compass,
  Home,
  LayoutGrid,
  MessageCircle,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { CatBrandMark } from './CatBrandMark';

export type AppTab =
  | 'dashboard'
  | 'learn'
  | 'alphabet'
  | 'detective'
  | 'lab'
  | 'town'
  | 'talk'
  | 'cinema'
  | 'gambit'
  | 'multiplayer'
  | 'shop'
  | 'progress'
  | 'profile';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  xp: number;
  coins: number;
  streakDays: number;
  onQuickPractice: () => void;
  onOpenOutfitShop: () => void;
  onOpenSettings: () => void;
  onOpenStreakDetails?: () => void;
  onOpenXpRank?: () => void;
  settingsOpen?: boolean;
}

const DESKTOP_NAV_ITEMS: {
  id: AppTab;
  label: string;
}[] = [
  { id: 'dashboard', label: 'Home' },
  { id: 'learn', label: 'Lessons' },
];

const MOBILE_NAV_ITEMS: {
  id: AppTab;
  label: string;
  mobileLabel?: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'learn', label: 'Lessons', icon: BookOpen },
  { id: 'shop', label: 'Outfit Shop', mobileLabel: 'Outfits', icon: ShoppingBag },
];

const MORE_LAB_ITEMS: {
  id: AppTab;
  label: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'town',
    label: 'Meowland',
    description: 'Explore 3D zones, physics & spatial quests',
    icon: Compass,
  },
  {
    id: 'talk',
    label: 'PurrChat',
    description: 'Live English chat & 3D cat reactions',
    icon: MessageCircle,
  },
  {
    id: 'multiplayer',
    label: 'Meowhub',
    description: 'Shared 3D rooms, chat & co-op modes',
    icon: Users,
  },
  {
    id: 'lab',
    label: 'Tinkerdeny',
    description: 'Verb Lab, Arcade & Physics Puzzles',
    icon: Box,
  },
  {
    id: 'detective',
    label: 'Sleuthpawy',
    description: 'Prefixes, roots & context clues',
    icon: Search,
  },
  {
    id: 'alphabet',
    label: 'Meowbloxy',
    description: '3D letter cubes & first words',
    icon: Sparkles,
  },
  {
    id: 'cinema',
    label: 'Meowscreeny',
    description: '3D mini-series & interactive subtitles',
    icon: Clapperboard,
  },
  {
    id: 'gambit',
    label: 'Meowclawy',
    description: 'High-stakes risk/reward rounds & pact scars',
    icon: Zap,
  },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  xp,
  coins,
  streakDays,
  onQuickPractice,
  onOpenOutfitShop,
  onOpenSettings,
  onOpenStreakDetails,
  onOpenXpRank,
  settingsOpen = false,
}) => {
  const [desktopMoreOpen, setDesktopMoreOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const desktopMenuRef = useRef<HTMLDivElement | null>(null);
  const desktopMoreBtnRef = useRef<HTMLButtonElement | null>(null);
  const desktopItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  const isMoreTabActive = MORE_LAB_ITEMS.some((item) => item.id === activeTab);

  useEffect(() => {
    if (!desktopMoreOpen && !mobileMoreOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        desktopMoreOpen &&
        desktopMenuRef.current &&
        !desktopMenuRef.current.contains(target)
      ) {
        setDesktopMoreOpen(false);
      }
      if (
        mobileMoreOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target)
      ) {
        setMobileMoreOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const hadDesktopOpen = desktopMoreOpen;
        setDesktopMoreOpen(false);
        setMobileMoreOpen(false);
        if (hadDesktopOpen) {
          desktopMoreBtnRef.current?.focus();
        }
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [desktopMoreOpen, mobileMoreOpen]);

  const handleNavClick = (tab: AppTab) => {
    setDesktopMoreOpen(false);
    setMobileMoreOpen(false);
    onSelectTab(tab);
  };

  const handleDesktopTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDesktopMoreOpen(true);
      requestAnimationFrame(() => {
        desktopItemRefs.current[0]?.focus();
      });
    }
  };

  const handleDesktopMenuKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const count = MORE_LAB_ITEMS.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      desktopItemRefs.current[(index + 1) % count]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      desktopItemRefs.current[(index - 1 + count) % count]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      desktopItemRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      desktopItemRefs.current[count - 1]?.focus();
    }
  };

  return (
    <>
      {/* Desktop 3-Zone Top Header */}
      <header className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 lg:px-6 min-h-16 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
          >
            <CatBrandMark className="w-8 h-8 shrink-0" />
            <span className="font-display text-xl font-bold tracking-tight text-slate-900">
              Catenglish
            </span>
          </button>

          {/* Zone 2: Focused Primary Links (Home, Lessons) + More Dropdown */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 lg:gap-6 shrink-0"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-tab-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-full"
                    />
                  )}
                </button>
              );
            })}

            <div ref={desktopMenuRef} className="relative">
              <button
                ref={desktopMoreBtnRef}
                type="button"
                data-testid="nav-more-btn"
                aria-expanded={desktopMoreOpen}
                aria-haspopup="menu"
                onClick={() => setDesktopMoreOpen((open) => !open)}
                onKeyDown={handleDesktopTriggerKeyDown}
                className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded ${
                  isMoreTabActive || desktopMoreOpen
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    desktopMoreOpen ? 'rotate-180' : ''
                  }`}
                />
                {isMoreTabActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-full"
                  />
                )}
              </button>

              {desktopMoreOpen && (
                <div
                  role="menu"
                  aria-label="Worlds, chat, and study labs"
                  data-testid="nav-more-menu"
                  className="absolute left-0 top-full mt-2 w-76 max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl p-1.5 z-50"
                >
                  {MORE_LAB_ITEMS.map((item, idx) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          desktopItemRefs.current[idx] = el;
                        }}
                        type="button"
                        role="menuitem"
                        data-testid={`nav-tab-${item.id}`}
                        onClick={() => handleNavClick(item.id)}
                        onKeyDown={(e) => handleDesktopMenuKeyDown(e, idx)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-600 ${
                          active
                            ? 'bg-emerald-50 text-emerald-950'
                            : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">{item.label}</p>
                          <p className="text-[11px] text-slate-500 leading-snug mt-0.5 truncate">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Uniform h-9 (36px) Stat Pills, Outfit Shop, Settings, Profile & Primary CTA */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 lg:gap-2 shrink-0">
            <button
              type="button"
              data-testid="topnav-streak-btn"
              onClick={() => {
                setDesktopMoreOpen(false);
                if (onOpenStreakDetails) {
                  onOpenStreakDetails();
                } else {
                  handleNavClick('progress');
                }
              }}
              aria-label={`View ${streakDays} day streak and study progress`}
              title="View streak and progress"
              className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{streakDays}d streak</span>
            </button>

            <button
              type="button"
              data-testid="topnav-xp-btn"
              onClick={() => {
                setDesktopMoreOpen(false);
                if (onOpenXpRank) {
                  onOpenXpRank();
                } else {
                  handleNavClick('progress');
                }
              }}
              aria-label={`View ${xp} XP and rank overview`}
              title="View XP and rank overview"
              className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{xp} XP</span>
            </button>

            <button
              type="button"
              data-testid="topnav-coins-btn"
              onClick={() => {
                setDesktopMoreOpen(false);
                onOpenOutfitShop();
              }}
              aria-label={`Coins balance: ${coins}. Open Cat Outfit Shop`}
              title="Coins balance"
              className="h-9 px-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{coins}</span>
            </button>

            <button
              type="button"
              data-testid="topnav-outfit-shop-btn"
              onClick={() => {
                setDesktopMoreOpen(false);
                onOpenOutfitShop();
              }}
              aria-current={activeTab === 'shop' ? 'page' : undefined}
              className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                activeTab === 'shop'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Outfit Shop</span>
            </button>

            <button
              type="button"
              data-testid="topnav-settings-btn"
              onClick={() => {
                setDesktopMoreOpen(false);
                onOpenSettings();
              }}
              aria-label="Settings"
              title="Settings"
              aria-expanded={settingsOpen}
              className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                settingsOpen
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="topnav-profile-btn"
              onClick={() => handleNavClick('profile')}
              aria-label="Learner profile"
              title="Learner profile"
              aria-current={activeTab === 'profile' ? 'page' : undefined}
              className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                activeTab === 'profile'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <User className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-testid="topnav-daily-lesson-btn"
              onClick={() => {
                setDesktopMoreOpen(false);
                onQuickPractice();
              }}
              className="h-9 px-3.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl inline-flex items-center justify-center transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              Daily Lesson
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (single uncrowded row, uniform h-9 controls) */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <CatBrandMark className="w-6 h-6 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-slate-900">
            Catenglish
          </span>
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleNavClick('progress')}
            aria-label={`View progress: ${streakDays} day streak and ${xp} XP`}
            className="h-9 px-2 rounded-lg border border-slate-200 bg-white inline-flex items-center gap-1 text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{streakDays}d</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{xp} XP</span>
          </button>

          <button
            type="button"
            data-testid="mobile-topnav-coins-btn"
            onClick={() => {
              setMobileMoreOpen(false);
              onOpenOutfitShop();
            }}
            aria-label={`Open Cat Outfit Shop (${coins} coins)`}
            className="h-9 px-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0"
          >
            <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{coins}</span>
          </button>

          <button
            type="button"
            data-testid="mobile-topnav-settings-btn"
            onClick={() => {
              setMobileMoreOpen(false);
              onOpenSettings();
            }}
            aria-label="Settings"
            title="Settings"
            className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
              settingsOpen
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            aria-label="Learner profile"
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
              activeTab === 'profile'
                ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (4 clean slots: 3 primary + More popover) */}
      <div ref={mobileMenuRef} className="md:hidden">
        {mobileMoreOpen && (
          <div
            role="menu"
            aria-label="Worlds, chat, and study labs"
            data-testid="mobile-more-menu"
            className="fixed bottom-16 right-3 left-3 z-50 max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl p-2 space-y-1"
          >
            {MORE_LAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  data-testid={`mobile-nav-tab-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left transition-colors ${
                    active
                      ? 'bg-emerald-50 text-emerald-950'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold leading-tight">{item.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.description}</p>
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMobileMoreOpen(false);
                onQuickPractice();
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold text-center"
            >
              Start Daily Lesson
            </button>
          </div>
        )}

        <nav
          aria-label="Mobile bottom navigation"
          className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-4 h-14">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`mobile-nav-tab-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors ${
                    isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                    {item.mobileLabel ?? item.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              data-testid="mobile-nav-tab-more"
              aria-expanded={mobileMoreOpen}
              aria-haspopup="menu"
              onClick={() => setMobileMoreOpen((open) => !open)}
              className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors ${
                isMoreTabActive || mobileMoreOpen
                  ? 'text-emerald-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-[10px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                More
              </span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};
