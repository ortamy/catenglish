import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Award,
  Backpack,
  BookOpen,
  Cat,
  ChevronDown,
  Coins,
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  Gauge,
  LogOut,
  MapPin,
  MessageSquare,
  Settings,
  ShieldCheck,
  Ship,
  ShoppingBag,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import {
  getMeowlandCompactCopy,
  resolveHudMenuToggle,
  type MeowlandCompactMenuId,
  type MeowlandSocialSafeguardPolicy,
} from '../engine/meowlandHudEngine';
import type { MeowlandToolSheet } from './MeowlandWorldDrawers';
import type { UiLocale } from '../i18n/types';
import { getQualityProfile, type MeowlandQualityTier } from '../engine/meowlandQualityEngine';

export interface MeowlandCompactHudProps {
  locale: UiLocale;
  isGrandWorld: boolean;
  zoneLabel: string;
  solvedInActive: number;
  totalInActive: number;
  litBeaconsCount: number;
  totalBeacons: number;
  coins: number;
  completedQuestsCount: number;
  totalQuestsCount: number;
  remotePlayersCount: number;
  activeToolSheet: MeowlandToolSheet | null;
  hudMinimalMode: boolean;
  dpadOpen: boolean;
  qualityTier: MeowlandQualityTier;
  isOnIsland: boolean;
  isVoyaging: boolean;
  isCompassAtoll: boolean;
  showContextualTransport: boolean;
  recommendedIslandLabel: string;
  archipelagoModalOpen: boolean;
  socialPolicy: MeowlandSocialSafeguardPolicy;
  sailAriaLabel: string;
  returnAriaLabel: string;
  voyageAriaLabel: string;
  onToggleToolSheet: (sheet: MeowlandToolSheet) => void;
  onOpenArchipelagoModal: () => void;
  onSailToRecommended: () => void;
  onReturnByBoat: () => void;
  onToggleMinimalMode: () => void;
  onCycleQualityTier: () => void;
  onToggleDpad: () => void;
  onToggleCompassJournal: () => void;
  onMeow: () => void;
  onTalkNpc: () => void;
  onOpenOutfitShop: () => void;
  onOpenGames?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenVocabDeck?: () => void;
  onExit: () => void;
}

const POPOVER_CARD_CLASS =
  'mt-1.5 min-w-[216px] max-w-[min(92vw,288px)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--stage-control-bg)] shadow-xl p-1.5 space-y-0.5 z-40';

const MENU_ROW_CLASS =
  'w-full min-h-[44px] px-3 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-600';

export const MeowlandCompactHud: React.FC<MeowlandCompactHudProps> = ({
  locale,
  isGrandWorld,
  zoneLabel,
  solvedInActive,
  totalInActive,
  litBeaconsCount,
  totalBeacons,
  coins,
  completedQuestsCount,
  totalQuestsCount,
  remotePlayersCount,
  activeToolSheet,
  hudMinimalMode,
  dpadOpen,
  qualityTier,
  isOnIsland,
  isVoyaging,
  isCompassAtoll,
  showContextualTransport,
  recommendedIslandLabel,
  archipelagoModalOpen,
  socialPolicy,
  sailAriaLabel,
  returnAriaLabel,
  voyageAriaLabel,
  onToggleToolSheet,
  onOpenArchipelagoModal,
  onSailToRecommended,
  onReturnByBoat,
  onToggleMinimalMode,
  onCycleQualityTier,
  onToggleDpad,
  onToggleCompassJournal,
  onMeow,
  onTalkNpc,
  onOpenOutfitShop,
  onOpenGames,
  onOpenProfile,
  onOpenSettings,
  onOpenVocabDeck,
  onExit,
}) => {
  const copy = getMeowlandCompactCopy(locale);
  const [openMenu, setOpenMenu] = useState<MeowlandCompactMenuId | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpenMenu(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const toggleMenu = (id: MeowlandCompactMenuId) => {
    setOpenMenu((prev) => resolveHudMenuToggle(prev, id));
  };

  const runAndClose = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  const activeExplore =
    openMenu === 'explore' || activeToolSheet === 'districts' || archipelagoModalOpen;
  const activeLearn =
    openMenu === 'learn' ||
    activeToolSheet === 'quests' ||
    activeToolSheet === 'hotspots' ||
    activeToolSheet === 'coach';
  const activeSocial = openMenu === 'social' || activeToolSheet === 'friends';

  return (
    <>
      {/* Top-Left Compact Brand + Primary Navigation Hubs (replaces the 10 left-edge circles) */}
      <div
        ref={containerRef}
        data-testid="town-compact-hud"
        className="pointer-events-none absolute top-[max(0.625rem,env(safe-area-inset-top))] left-[max(0.625rem,env(safe-area-inset-left))] z-30 flex flex-col items-start gap-1.5 max-w-[calc(100%-132px)] sm:max-w-[calc(100%-220px)]"
      >
        <div className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-center gap-1.5">
          {/* 1. Catenglish Brand Logo Menu */}
          <div className="relative">
            <button
              type="button"
              data-testid="town-logo-menu-toggle"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'brand'}
              aria-label={`Catenglish ${copy.menu}`}
              onClick={() => toggleMenu('brand')}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-2xl border shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                openMenu === 'brand'
                  ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                  : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-emerald-50'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${
                  openMenu === 'brand' ? 'bg-white/15' : 'bg-emerald-600 text-white'
                }`}
              >
                <Cat className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-extrabold tracking-tight">Catenglish</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 opacity-70 ${
                  openMenu === 'brand' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'brand' && (
              <div
                role="menu"
                aria-label={`Catenglish ${copy.menu}`}
                data-testid="town-logo-menu"
                className={`absolute left-0 top-full ${POPOVER_CARD_CLASS}`}
              >
                {/* Compact status summary row */}
                <div className="px-2.5 py-2 mb-1 rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] space-y-1.5">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--text-primary)] truncate">
                    {zoneLabel}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span
                      data-testid="town-coin-balance"
                      className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0"
                    >
                      <Coins className="w-3 h-3 text-amber-600 shrink-0" />
                      {coins}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                      <Award className="w-3 h-3 shrink-0" />
                      {solvedInActive}/{totalInActive}
                    </span>
                    {isGrandWorld && (
                      <span
                        data-testid="town-archipelago-beacons-badge"
                        className="inline-flex items-center gap-1 text-sky-800 dark:text-sky-300 tabular-nums whitespace-nowrap shrink-0"
                      >
                        <Anchor className="w-3 h-3 text-sky-700 dark:text-sky-400 shrink-0" />
                        {litBeaconsCount}/{totalBeacons}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-bag-toggle"
                  onClick={() => runAndClose(() => onToggleToolSheet('bag'))}
                  className={`${MENU_ROW_CLASS} ${
                    activeToolSheet === 'bag'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Backpack className="w-4 h-4 shrink-0" />
                    {copy.bag}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onOpenOutfitShop)}
                  className={`${MENU_ROW_CLASS} text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <ShoppingBag className="w-4 h-4 shrink-0 text-amber-600" />
                    {copy.shop}
                  </span>
                </button>

                {onOpenGames && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onOpenGames)}
                    className={`${MENU_ROW_CLASS} text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Gamepad2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      {copy.games}
                    </span>
                  </button>
                )}

                {onOpenProfile && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onOpenProfile)}
                    className={`${MENU_ROW_CLASS} text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <User className="w-4 h-4 shrink-0 text-sky-600" />
                      {copy.profile}
                    </span>
                  </button>
                )}

                <div className="my-1 h-px bg-slate-200 dark:bg-[var(--border-hairline)] mx-2" />

                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-fullscreen-dpad-toggle"
                  onClick={() => runAndClose(onToggleDpad)}
                  className={`${MENU_ROW_CLASS} ${
                    dpadOpen
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                    {copy.dpad}
                  </span>
                  <span className="text-[10px] font-bold opacity-75">{dpadOpen ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-hud-minimal-toggle"
                  onClick={() => runAndClose(onToggleMinimalMode)}
                  className={`${MENU_ROW_CLASS} text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    {hudMinimalMode ? <Eye className="w-4 h-4 shrink-0" /> : <EyeOff className="w-4 h-4 shrink-0" />}
                    {hudMinimalMode ? copy.standard : copy.minimal}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  data-testid="meowland-quality-toggle"
                  onClick={onCycleQualityTier}
                  className={`${MENU_ROW_CLASS} text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Gauge className="w-4 h-4 shrink-0" />
                    {getQualityProfile(qualityTier).label}
                  </span>
                </button>

                {onOpenSettings && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onOpenSettings)}
                    className={`${MENU_ROW_CLASS} text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Settings className="w-4 h-4 shrink-0" />
                      {copy.settings}
                    </span>
                  </button>
                )}

                <div className="my-1 h-px bg-slate-200 dark:bg-[var(--border-hairline)] mx-2" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onExit)}
                  className={`${MENU_ROW_CLASS} text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <LogOut className="w-4 h-4 shrink-0" />
                    {copy.exit}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Explore Hub (Map / Islands / Trinkets / Compass) */}
          <div className="relative">
            <button
              type="button"
              data-testid="town-hub-explore"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'explore'}
              onClick={() => toggleMenu('explore')}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-2xl border shadow-sm text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                activeExplore
                  ? 'bg-sky-700 border-sky-700 text-white'
                  : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-sky-50'
              }`}
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>{copy.explore}</span>
            </button>

            {openMenu === 'explore' && (
              <div
                role="menu"
                aria-label={copy.explore}
                className={`absolute left-0 top-full ${POPOVER_CARD_CLASS}`}
              >
                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-minimap-toggle"
                  onClick={() => runAndClose(() => onToggleToolSheet('districts'))}
                  className={`${MENU_ROW_CLASS} ${
                    activeToolSheet === 'districts'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Compass className="w-4 h-4 shrink-0" />
                    {copy.map}
                  </span>
                </button>

                {isGrandWorld && (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="town-voyage-toggle"
                    onClick={() => runAndClose(onOpenArchipelagoModal)}
                    aria-label={voyageAriaLabel}
                    className={`${MENU_ROW_CLASS} ${
                      archipelagoModalOpen
                        ? 'bg-sky-700 text-white'
                        : 'text-sky-900 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Anchor className="w-4 h-4 shrink-0" />
                      {copy.islands}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold tabular-nums opacity-80 whitespace-nowrap shrink-0">
                      {litBeaconsCount}/{totalBeacons}
                    </span>
                  </button>
                )}

                {isGrandWorld && isCompassAtoll && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onToggleCompassJournal)}
                    className={`${MENU_ROW_CLASS} text-amber-900 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                      {copy.compass}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3. Learn Hub (Quests / Tasks / Coach / Deck) */}
          <div className="relative">
            <button
              type="button"
              data-testid="town-hub-learn"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'learn'}
              onClick={() => toggleMenu('learn')}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-2xl border shadow-sm text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                activeLearn
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-emerald-50'
              }`}
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>{copy.learn}</span>
              {!hudMinimalMode && (
                <span
                  className={`ml-0.5 text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                    activeLearn
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {completedQuestsCount}
                </span>
              )}
            </button>

            {openMenu === 'learn' && (
              <div
                role="menu"
                aria-label={copy.learn}
                className={`absolute left-0 top-full ${POPOVER_CARD_CLASS}`}
              >
                {isGrandWorld && (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="town-quests-toggle"
                    onClick={() => runAndClose(() => onToggleToolSheet('quests'))}
                    className={`${MENU_ROW_CLASS} ${
                      activeToolSheet === 'quests'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Award className="w-4 h-4 shrink-0" />
                      {copy.quests}
                    </span>
                    <span className="text-[10px] font-bold tabular-nums opacity-80 whitespace-nowrap shrink-0">
                      {completedQuestsCount}/{totalQuestsCount}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-fullscreen-hotspots-toggle"
                  onClick={() => runAndClose(() => onToggleToolSheet('hotspots'))}
                  className={`${MENU_ROW_CLASS} ${
                    activeToolSheet === 'hotspots'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <MapPin className="w-4 h-4 shrink-0 text-amber-500" />
                    {copy.tasks}
                  </span>
                  <span className="text-[10px] font-bold tabular-nums opacity-80 whitespace-nowrap shrink-0">
                    {solvedInActive}/{totalInActive}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-coach-drawer-toggle"
                  onClick={() => runAndClose(() => onToggleToolSheet('coach'))}
                  className={`${MENU_ROW_CLASS} ${
                    activeToolSheet === 'coach'
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    {copy.coach}
                  </span>
                </button>

                {onOpenVocabDeck && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onOpenVocabDeck)}
                    className={`${MENU_ROW_CLASS} text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <BookOpen className="w-4 h-4 shrink-0 text-emerald-600" />
                      {copy.deck}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 4. Social Hub (NPCs / Friends with Kid Safeguards / Meow) */}
          <div className="relative">
            <button
              type="button"
              data-testid="town-hub-social"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'social'}
              onClick={() => toggleMenu('social')}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-2xl border shadow-sm text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                activeSocial
                  ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                  : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>{copy.social}</span>
              {socialPolicy.isKidsSafe && (
                <ShieldCheck
                  className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                  aria-hidden="true"
                />
              )}
              {!socialPolicy.isKidsSafe && remotePlayersCount > 0 && (
                <span className="ml-0.5 text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full bg-emerald-600 text-white whitespace-nowrap shrink-0">
                  {remotePlayersCount}
                </span>
              )}
            </button>

            {openMenu === 'social' && (
              <div
                role="menu"
                aria-label={copy.social}
                className={`absolute left-0 top-full ${POPOVER_CARD_CLASS}`}
              >
                {socialPolicy.isKidsSafe && (
                  <div
                    data-testid="town-social-kids-safe-notice"
                    className="mx-1 my-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-2 text-[11px] text-emerald-950 dark:text-emerald-200 space-y-0.5"
                  >
                    <p className="font-extrabold inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {socialPolicy.badgeLabel}
                    </p>
                    <p className="leading-snug opacity-90">{socialPolicy.noticeText}</p>
                  </div>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onTalkNpc)}
                  className={`${MENU_ROW_CLASS} text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Cat className="w-4 h-4 shrink-0 text-emerald-600" />
                    {copy.npcs}
                  </span>
                </button>

                {isGrandWorld && (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="town-friends-toggle"
                    onClick={() => runAndClose(() => onToggleToolSheet('friends'))}
                    className={`${MENU_ROW_CLASS} ${
                      activeToolSheet === 'friends'
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                        : 'text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Users className="w-4 h-4 shrink-0" />
                      {copy.friends}
                    </span>
                    {remotePlayersCount > 0 && (
                      <span className="text-[10px] font-bold tabular-nums opacity-80 whitespace-nowrap shrink-0">
                        {remotePlayersCount}
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  data-testid="town-meow-btn"
                  onClick={() => runAndClose(onMeow)}
                  className={`${MENU_ROW_CLASS} text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                    {copy.meow}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tiny zone + coin readout when in full HUD (hidden in minimal mode or when a menu popover is open) */}
        {!hudMinimalMode && openMenu === null && (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-white/90 dark:bg-[var(--stage-control-bg)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-2.5 py-1 shadow-sm text-[11px] font-bold text-slate-800 dark:text-[var(--text-primary)] max-w-full">
            <span className="truncate">{zoneLabel}</span>
            <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0 pl-1.5 border-l border-slate-200 dark:border-[var(--border-hairline)]">
              <Coins className="w-3 h-3 text-amber-600 shrink-0" />
              {coins}
            </span>
          </div>
        )}
      </div>

      {/* Contextual Ship & Anchor Transport (ONLY visible near a pier / dock / aboard!) */}
      {isGrandWorld && showContextualTransport && (
        <div
          data-testid="town-contextual-transport"
          aria-label={copy.pierHint}
          className="pointer-events-auto absolute bottom-[calc(var(--hud-dock-h,96px)+62px)] left-1/2 -translate-x-1/2 sm:bottom-[calc(var(--hud-dock-h,96px)+12px)] sm:left-[max(0.625rem,env(safe-area-inset-left))] sm:translate-x-0 z-20 flex items-center gap-1.5 rounded-2xl border border-sky-200 dark:border-sky-800/70 bg-white/95 dark:bg-[var(--stage-control-bg)] p-1.5 shadow-lg"
        >
          {isOnIsland ? (
            <button
              type="button"
              data-testid="town-return-by-boat-btn-fs"
              disabled={isVoyaging}
              onClick={onReturnByBoat}
              aria-label={returnAriaLabel}
              className="min-h-[44px] px-3 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
            >
              <Ship className="w-4 h-4 shrink-0" />
              <span>{copy.returnPort}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="town-sail-to-island-btn-fs"
              disabled={isVoyaging}
              onClick={onSailToRecommended}
              aria-label={sailAriaLabel}
              title={recommendedIslandLabel}
              className="min-h-[44px] px-3 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
            >
              <Ship className="w-4 h-4 shrink-0" />
              <span>{copy.sail}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="town-contextual-chart-btn"
            onClick={onOpenArchipelagoModal}
            aria-label={voyageAriaLabel}
            className="min-h-[44px] px-3 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 text-sky-900 dark:text-sky-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
          >
            <Anchor className="w-4 h-4 shrink-0" />
            <span>{copy.chart}</span>
          </button>
        </div>
      )}
    </>
  );
};
