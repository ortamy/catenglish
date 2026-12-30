import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertTriangle,
  Anchor,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  Flag,
  Hammer,
  Heart,
  Map as MapIcon,
  Navigation,
  Package,
  RotateCcw,
  Ship,
  Skull,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  OPEN_SEA_BOUNDS,
  OPEN_SEA_FOG_CELL_SIZE,
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  SEA_WEATHER_ZONES,
  SEA_WHIRLPOOLS,
} from '../data/openSeaConfig';
import { MEOWLAND_ARCHIPELAGO_ISLANDS } from '../engine/meowlandArchipelagoEngine';
import {
  computeSeaCompassTargets,
  evaluateMerchantPosition,
  evaluatePiratePosition,
  type OpenSeaActiveEvent,
} from '../engine/openSeaEngine';
import { useI18n } from '../context/I18nContext';
import {
  ADVENTURE_HUD_BADGE_PRESET,
  ADVENTURE_MOTION,
  ADVENTURE_TAP_PROPS,
  ADVENTURE_WRONG_SHUDDER_TRANSITION,
  getAdventureChipStaggerProps,
} from '../engine/adventureMotion';
import type { ArchipelagoIslandId, OpenSeaProgressState } from '../types/learning';
import { NumberTicker } from './NumberTicker';

export type SeaHudMode = 'docked' | 'explore' | 'autopilot' | 'trade' | 'combat';

interface OpenSeaHUDProps {
  hudMode: SeaHudMode;
  isFullscreen?: boolean;
  minimalMode?: boolean;
  onToggleMinimalMode?: () => void;
  onDockHeightChange?: (heightPx: number) => void;
  boatPos: { x: number; z: number; yaw: number };
  openSea: OpenSeaProgressState;
  litBeaconIds: ArchipelagoIslandId[];
  activeWeatherId: string | null;
  nearEvent: OpenSeaActiveEvent | null;
  boundaryWarningFactor?: number;
  soundEnabled?: boolean;
  reducedMotion?: boolean;
  showDockedSailChip?: boolean;
  onToggleSound?: () => void;
  onOpenVocab?: () => void;
  onTakeHelm: () => void;
  onResumeCourse: () => void;
  onDockAtPort: () => void;
  onOpenEvent: (evt: OpenSeaActiveEvent) => void;
  onSelectLessonIsland: (islandId: ArchipelagoIslandId) => void;
}

const CHART_SPAN_X = OPEN_SEA_BOUNDS.maxX - OPEN_SEA_BOUNDS.minX;
const CHART_SPAN_Z = OPEN_SEA_BOUNDS.maxZ - OPEN_SEA_BOUNDS.minZ;

function toPctX(x: number): number {
  return Math.max(2, Math.min(98, ((x - OPEN_SEA_BOUNDS.minX) / CHART_SPAN_X) * 100));
}

function toPctZ(z: number): number {
  return Math.max(2, Math.min(98, ((z - OPEN_SEA_BOUNDS.minZ) / CHART_SPAN_Z) * 100));
}

function bearingArrow(bearingRad: number): string {
  const deg = (bearingRad * 180) / Math.PI;
  if (deg >= -25 && deg <= 25) return '↑';
  if (deg > 25 && deg <= 70) return '↗';
  if (deg > 70 && deg <= 115) return '→';
  if (deg > 115 && deg <= 155) return '↘';
  if (deg < -25 && deg >= -70) return '↖';
  if (deg < -70 && deg >= -115) return '←';
  if (deg < -115 && deg >= -155) return '↙';
  return '↓';
}

const OpenSeaHUDInner: React.FC<OpenSeaHUDProps> = ({
  hudMode,
  isFullscreen = false,
  minimalMode = false,
  onToggleMinimalMode,
  onDockHeightChange,
  boatPos,
  openSea,
  litBeaconIds,
  activeWeatherId,
  nearEvent,
  boundaryWarningFactor = 0,
  soundEnabled = true,
  reducedMotion = false,
  showDockedSailChip = true,
  onToggleSound,
  onOpenVocab,
  onTakeHelm,
  onResumeCourse,
  onDockAtPort,
  onOpenEvent,
  onSelectLessonIsland,
}) => {
  const { t } = useI18n();
  const [chartOpen, setChartOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [compassOpen, setCompassOpen] = useState(false);
  const [patrolSec, setPatrolSec] = useState(0);
  const [hullDamagedFlash, setHullDamagedFlash] = useState(false);

  const hudRootRef = useRef<HTMLDivElement | null>(null);
  const bottomDockRef = useRef<HTMLDivElement | null>(null);
  const statusPopoverRef = useRef<HTMLDivElement | null>(null);
  const compassRef = useRef<HTMLDivElement | null>(null);
  const prevHullRef = useRef<number>(openSea.hull);

  useEffect(() => {
    if (openSea.hull < prevHullRef.current && !reducedMotion) {
      setHullDamagedFlash(true);
      const timer = window.setTimeout(
        () => setHullDamagedFlash(false),
        ADVENTURE_MOTION.hullDamageMs
      );
      prevHullRef.current = openSea.hull;
      return () => window.clearTimeout(timer);
    }
    prevHullRef.current = openSea.hull;
    return undefined;
  }, [openSea.hull, reducedMotion]);

  // Isolated 1Hz leaf timer — never forces parent CatTownView re-renders!
  useEffect(() => {
    if (hudMode !== 'explore' && hudMode !== 'autopilot') return;
    const id = window.setInterval(() => {
      setPatrolSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [hudMode]);

  // Reset floating sub-drawers automatically when entering trade/combat/docked
  useEffect(() => {
    if (hudMode === 'combat' || hudMode === 'trade' || hudMode === 'docked') {
      setChartOpen(false);
      setStatusOpen(false);
      setCompassOpen(false);
    }
  }, [hudMode]);

  // Measure active sailing dock offset dynamically for --hud-dock-h
  useEffect(() => {
    if (!onDockHeightChange) return;
    if (hudMode !== 'explore' && hudMode !== 'autopilot') return;
    const report = () => {
      const dockEl = bottomDockRef.current;
      const rootEl = hudRootRef.current;
      if (!dockEl) {
        onDockHeightChange(0);
        return;
      }
      if (rootEl) {
        const rootRect = rootEl.getBoundingClientRect();
        const dockRect = dockEl.getBoundingClientRect();
        const offset = Math.max(0, Math.round(rootRect.bottom - dockRect.top));
        onDockHeightChange(offset);
      } else {
        onDockHeightChange(Math.round(dockEl.getBoundingClientRect().height + 12));
      }
    };
    report();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', report);
      return () => window.removeEventListener('resize', report);
    }
    const ro = new ResizeObserver(report);
    if (bottomDockRef.current) ro.observe(bottomDockRef.current);
    if (hudRootRef.current) ro.observe(hudRootRef.current);
    window.addEventListener('resize', report);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', report);
    };
  }, [hudMode, minimalMode, onDockHeightChange]);

  // Dismiss compass (+N) & status popovers on Escape or click outside
  useEffect(() => {
    if (!statusOpen && !compassOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStatusOpen(false);
        setCompassOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (statusOpen && statusPopoverRef.current && target && !statusPopoverRef.current.contains(target)) {
        setStatusOpen(false);
      }
      if (compassOpen && compassRef.current && target && !compassRef.current.contains(target)) {
        setCompassOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [statusOpen, compassOpen]);

  // Keyboard shortcut [E] triggers contextual dock/trade/board button in explore/autopilot
  useEffect(() => {
    if (!nearEvent || (hudMode !== 'explore' && hudMode !== 'autopilot')) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        onOpenEvent(nearEvent);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hudMode, nearEvent, onOpenEvent]);

  const compassTargets = useMemo(
    () =>
      hudMode === 'explore' || hudMode === 'autopilot'
        ? computeSeaCompassTargets(boatPos, boatPos.yaw, openSea, litBeaconIds, patrolSec)
        : [],
    [hudMode, boatPos, openSea, litBeaconIds, patrolSec]
  );

  const activeWeather = useMemo(
    () => (activeWeatherId ? SEA_WEATHER_ZONES.find((w) => w.id === activeWeatherId) ?? null : null),
    [activeWeatherId]
  );

  const exploredSet = useMemo(() => new Set(openSea.exploredCells), [openSea.exploredCells]);

  const fogCells = useMemo(() => {
    if (!chartOpen) return [];
    const cells: Array<{ key: string; left: number; top: number; w: number; h: number }> = [];
    const minCx = Math.floor(OPEN_SEA_BOUNDS.minX / OPEN_SEA_FOG_CELL_SIZE);
    const maxCx = Math.floor(OPEN_SEA_BOUNDS.maxX / OPEN_SEA_FOG_CELL_SIZE);
    const minCz = Math.floor(OPEN_SEA_BOUNDS.minZ / OPEN_SEA_FOG_CELL_SIZE);
    const maxCz = Math.floor(OPEN_SEA_BOUNDS.maxZ / OPEN_SEA_FOG_CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx += 1) {
      for (let cz = minCz; cz <= maxCz; cz += 1) {
        const key = `${cx}:${cz}`;
        if (exploredSet.has(key)) continue;
        cells.push({
          key,
          left: toPctX(cx * OPEN_SEA_FOG_CELL_SIZE),
          top: toPctZ(cz * OPEN_SEA_FOG_CELL_SIZE),
          w: (OPEN_SEA_FOG_CELL_SIZE / CHART_SPAN_X) * 100 + 0.5,
          h: (OPEN_SEA_FOG_CELL_SIZE / CHART_SPAN_Z) * 100 + 0.5,
        });
      }
    }
    return cells;
  }, [chartOpen, exploredSet]);

  // 1. Hide HUD completely during combat/trade so the event modal owns 100% focus & zero click leaks
  if (hudMode === 'combat' || hudMode === 'trade') {
    return null;
  }

  // 2. Docked state: sleek Sail chip tucked cleanly under Top-Left location pill (suppressed in fullscreen compact HUD mode)
  if (hudMode === 'docked') {
    if (!showDockedSailChip && openSea.rematchMarkers.length === 0) {
      return null;
    }
    return (
      <div
        data-testid="open-sea-hud"
        data-hud-mode="docked"
        className="pointer-events-none absolute inset-0 z-20"
      >
        <div
          className="pointer-events-auto absolute flex items-center gap-1.5"
          style={{
            top: isFullscreen ? 'max(7.2rem, calc(env(safe-area-inset-top) + 6.4rem))' : '3.25rem',
            left: 'max(0.75rem, env(safe-area-inset-left))',
          }}
        >
          {showDockedSailChip && (
            <m.button
              type="button"
              data-testid="open-sea-take-helm-btn"
              {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
              onClick={onTakeHelm}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-500 px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 whitespace-nowrap shrink-0"
            >
              <Ship className="h-3.5 w-3.5 shrink-0" />
              <span>{t('openSea.sailBtn')}</span>
            </m.button>
          )}
          {openSea.rematchMarkers.length > 0 && (
            <m.button
              type="button"
              {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
              onClick={() =>
                onOpenEvent({ kind: 'rematch', markerId: openSea.rematchMarkers[0].id })
              }
              title={t('openSea.rematchHint')}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-purple-200 bg-white/95 px-2.5 text-xs font-extrabold text-purple-700 whitespace-nowrap shrink-0 tabular-nums hover:bg-purple-50"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <NumberTicker
                value={openSea.rematchMarkers.length}
                initialFromCurrent
                durationMs={260}
                reducedMotion={reducedMotion}
              />
            </m.button>
          )}
        </div>
      </div>
    );
  }

  // 3. Active sailing (`explore` | `autopilot`): Variant 3 compact HUD, zero horizontal scroll
  const hullPct = Math.max(0, Math.min(100, Math.round((openSea.hull / openSea.maxHull) * 100)));
  const primaryCompassTargets = compassTargets.slice(0, minimalMode ? 1 : 2);
  const hasRematches = openSea.rematchMarkers.length > 0;
  const openCompassTarget = (target: (typeof compassTargets)[number]) => {
    setCompassOpen(false);
    if (target.kind === 'lesson') {
      onSelectLessonIsland(target.id as ArchipelagoIslandId);
    } else if (target.kind === 'rematch') {
      onOpenEvent({ kind: 'rematch', markerId: target.id });
    } else if (target.kind === 'merchant') {
      onOpenEvent({ kind: 'merchant', id: target.id });
    } else if (target.kind === 'pirate') {
      onOpenEvent({ kind: 'pirate', id: target.id });
    } else {
      const isDerelict = SEA_DERELICTS.some((d) => d.id === target.id);
      onOpenEvent({
        kind: isDerelict ? 'derelict' : 'micro-island',
        id: target.id,
      });
    }
  };
  const getTargetMeta = (kind: (typeof compassTargets)[number]['kind']) => {
    const Icon =
      kind === 'lesson'
        ? Flag
        : kind === 'merchant'
          ? Store
          : kind === 'pirate'
            ? Skull
            : kind === 'rematch'
              ? RotateCcw
              : Sparkles;
    const colorCls =
      kind === 'lesson'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : kind === 'merchant'
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : kind === 'pirate'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : kind === 'rematch'
              ? 'bg-purple-50 text-purple-700 border-purple-200'
              : 'bg-sky-50 text-sky-700 border-sky-200';
    return { Icon, colorCls };
  };

  return (
    <div
      ref={hudRootRef}
      data-testid="open-sea-hud"
      data-hud-mode={hudMode}
      data-hud-minimal={minimalMode ? 'true' : 'false'}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {/* Localized Red Vignette Overlay on Hull Damage */}
      <AnimatePresence>
        {hullDamagedFlash && (
          <m.div
            key="open-sea-hull-damage-vignette"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'tween', duration: 0.14 }}
            className="pointer-events-none absolute inset-0 z-10 ring-4 ring-inset ring-rose-500/45 bg-[radial-gradient(circle,transparent_58%,rgba(225,29,72,0.28)_100%)]"
          />
        )}
      </AnimatePresence>

      {/* ANCHOR 1: Top-Left — Strictly ≤ 4 chips, flex-nowrap, zero wrap/scroll */}
      <div
        ref={statusPopoverRef}
        className="pointer-events-auto absolute"
        style={{
          top: 'max(0.75rem, env(safe-area-inset-top))',
          left: 'max(0.75rem, env(safe-area-inset-left))',
          maxWidth: 'calc(100% - 6.75rem)',
        }}
      >
        <div className="flex flex-nowrap items-center gap-1 rounded-xl border border-slate-200 bg-white/95 px-2 py-1 shadow-sm">
          {/* Chip 1: Mode */}
          <span
            className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
              hudMode === 'autopilot'
                ? 'bg-sky-100 text-sky-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {hudMode === 'autopilot' ? (
              <Navigation className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Ship className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className={minimalMode ? 'hidden' : 'hidden sm:inline'}>
              {hudMode === 'autopilot' ? t('openSea.modeAutopilot') : t('openSea.modeExplore')}
            </span>
          </span>

          {/* Chip 2: Hull */}
          <m.span
            data-testid="open-sea-hull-pill"
            data-hull-damage={hullDamagedFlash ? 'true' : 'false'}
            animate={
              hullDamagedFlash && !reducedMotion
                ? {
                    x: [...ADVENTURE_MOTION.wrongShudder.keyframesX],
                    transition: ADVENTURE_WRONG_SHUDDER_TRANSITION,
                  }
                : { x: 0 }
            }
            className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
              hullDamagedFlash
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            <Heart className="h-3.5 w-3.5 shrink-0" />
            <NumberTicker
              value={openSea.hull}
              initialFromCurrent
              flashOnIncrease
              durationMs={300}
              reducedMotion={reducedMotion}
            />
            {!minimalMode && (
              <span className="hidden xl:inline-block h-1.5 w-8 overflow-hidden rounded-full bg-rose-200">
                <span className="block h-full bg-rose-500 transition-all duration-200" style={{ width: `${hullPct}%` }} />
              </span>
            )}
          </m.span>

          {/* Chip 3: SRS Rematch alert when active, else Planks (hidden <480px) */}
          {hasRematches ? (
            <m.button
              type="button"
              {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
              onClick={() =>
                onOpenEvent({ kind: 'rematch', markerId: openSea.rematchMarkers[0].id })
              }
              title={t('openSea.rematchHint')}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2 text-[11px] font-extrabold text-purple-700 whitespace-nowrap shrink-0 tabular-nums hover:bg-purple-100"
            >
              <RotateCcw className="h-3 w-3 shrink-0" />
              <NumberTicker
                value={openSea.rematchMarkers.length}
                initialFromCurrent
                durationMs={260}
                reducedMotion={reducedMotion}
              />
            </m.button>
          ) : (
            <span className="hidden min-[480px]:inline-flex h-7 items-center gap-1 rounded-lg bg-amber-50 px-2 text-[11px] font-extrabold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
              <Hammer className="h-3 w-3 shrink-0" />
              <NumberTicker
                value={openSea.planks}
                initialFromCurrent
                flashOnIncrease
                durationMs={280}
                reducedMotion={reducedMotion}
              />
            </span>
          )}

          {/* Chip 4: Cargo, Weather & HUD Details Popover Trigger */}
          <m.button
            type="button"
            data-testid="open-sea-status-popover-btn"
            aria-expanded={statusOpen}
            aria-label={t('openSea.weatherHintBtn')}
            {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
            onClick={() => {
              setCompassOpen(false);
              setStatusOpen((v) => !v);
            }}
            className={`relative inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
              statusOpen
                ? 'bg-slate-900 text-white'
                : activeWeather
                  ? 'bg-slate-800 text-sky-200 hover:bg-slate-700'
                  : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
            }`}
          >
            {activeWeather ? (
              <Wind className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Package className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className={minimalMode ? 'hidden' : 'hidden xl:inline tabular-nums'}>
              <NumberTicker
                value={openSea.cardFragments}
                initialFromCurrent
                flashOnIncrease
                durationMs={280}
                reducedMotion={reducedMotion}
              />
              /{openSea.cargoCapacity}
            </span>
            {activeWeather && (
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-sky-400 ring-1 ring-white" />
            )}
          </m.button>
        </div>

        {/* Details Popover: Cargo, Planks, Weather Hint & Minimal HUD Toggle */}
        <AnimatePresence>
          {statusOpen && (
            <m.div
              key="open-sea-status-popover"
              role="dialog"
              aria-label="Ship status details"
              {...ADVENTURE_HUD_BADGE_PRESET}
              className="mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] text-slate-800 shadow-lg space-y-2"
            >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-900">Ship</span>
              <button
                type="button"
                onClick={() => setStatusOpen(false)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                aria-label={t('common.close')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-amber-800 whitespace-nowrap">
                <Hammer className="h-3 w-3 shrink-0" />
                {openSea.planks}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-sky-800 whitespace-nowrap">
                <Package className="h-3 w-3 shrink-0" />
                {openSea.cardFragments}/{openSea.cargoCapacity}
              </span>
            </div>
            {activeWeather && (
              <div className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 space-y-0.5">
                <p className="flex items-center gap-1 font-extrabold text-sky-300">
                  <Wind className="h-3 w-3 shrink-0" />
                  <span>{activeWeather.kind}</span>
                </p>
                <p className="text-[11px] font-medium leading-snug text-slate-200">
                  {activeWeather.bearingHint}
                </p>
              </div>
            )}
            {onToggleMinimalMode && (
              <button
                type="button"
                data-testid="open-sea-minimal-toggle"
                onClick={onToggleMinimalMode}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                {minimalMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{minimalMode ? 'Standard' : 'Minimal'}</span>
              </button>
            )}
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* ANCHOR 2: Top-Center — Max 2 targets + "+N" popover, ZERO overflow-x-auto */}
      {compassTargets.length > 0 && (
        <div
          ref={compassRef}
          className="pointer-events-auto absolute left-1/2 -translate-x-1/2 top-[max(3.85rem,calc(env(safe-area-inset-top)+3.25rem))] lg:top-[max(0.75rem,env(safe-area-inset-top))]"
        >
          <div className="mx-auto flex w-fit flex-nowrap items-center gap-1 rounded-xl border border-slate-200 bg-white/95 px-2 py-1 shadow-sm">
            <Compass className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            {primaryCompassTargets.map((target, idx) => {
              const { Icon, colorCls } = getTargetMeta(target.kind);
              const responsiveCls = idx === 1 ? 'hidden md:inline-flex' : 'inline-flex';
              return (
                <button
                  key={`${target.kind}-${target.id}`}
                  type="button"
                  onClick={() => openCompassTarget(target)}
                  className={`${responsiveCls} h-6 items-center gap-1 rounded-lg border px-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums transition hover:opacity-85 ${colorCls}`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span>{bearingArrow(target.bearingRad)}</span>
                  <span className="max-w-[78px] truncate">{target.label}</span>
                  <span className="opacity-70">{target.distance}m</span>
                </button>
              );
            })}
            {compassTargets.length > 1 && (
              <button
                type="button"
                data-testid="open-sea-compass-more-btn"
                aria-expanded={compassOpen}
                onClick={() => {
                  setStatusOpen(false);
                  setCompassOpen((v) => !v);
                }}
                className={`${
                  compassTargets.length <= 2 && !minimalMode ? 'inline-flex md:hidden' : 'inline-flex'
                } h-6 items-center rounded-lg border px-1.5 text-[11px] font-extrabold whitespace-nowrap shrink-0 tabular-nums transition ${
                  compassOpen
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className={minimalMode ? 'inline' : 'md:hidden'}>
                  +{Math.max(1, compassTargets.length - 1)}
                </span>
                {!minimalMode && compassTargets.length > 2 && (
                  <span className="hidden md:inline">+{compassTargets.length - 2}</span>
                )}
              </button>
            )}
          </div>

          {/* Full Compass Targets Popover (Escape & click-outside dismiss) */}
          <AnimatePresence>
            {compassOpen && (
              <m.div
                key="open-sea-compass-popover"
                data-testid="open-sea-compass-popover"
                role="dialog"
                aria-label="Compass targets"
                {...ADVENTURE_HUD_BADGE_PRESET}
                className="mx-auto mt-1.5 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-lg space-y-1"
              >
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold text-slate-900">Targets</span>
                  <button
                    type="button"
                    onClick={() => setCompassOpen(false)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                    aria-label={t('common.close')}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {compassTargets.map((target, idx) => {
                  const { Icon, colorCls } = getTargetMeta(target.kind);
                  return (
                    <m.button
                      key={`pop-${target.kind}-${target.id}`}
                      type="button"
                      {...getAdventureChipStaggerProps(idx, reducedMotion)}
                      {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                      onClick={() => openCompassTarget(target)}
                      className={`flex h-8 w-full items-center justify-between gap-2 rounded-lg border px-2 text-[11px] font-bold transition hover:opacity-85 ${colorCls}`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{bearingArrow(target.bearingRad)}</span>
                        <span className="truncate">{target.label}</span>
                      </span>
                      <span className="shrink-0 tabular-nums opacity-75">{target.distance}m</span>
                    </m.button>
                  );
                })}
              </m.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Non-blocking Outer Mountain Cliff Perimeter Warning */}
      <AnimatePresence>
        {hudMode === 'explore' && boundaryWarningFactor > 0.25 && (
          <m.div
            key="open-sea-boundary-warning"
            data-testid="open-sea-boundary-warning"
            {...ADVENTURE_HUD_BADGE_PRESET}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2"
            style={{ top: 'max(3.35rem, calc(env(safe-area-inset-top) + 2.6rem))' }}
          >
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-950/90 px-3 text-[11px] font-extrabold text-amber-200 shadow-sm whitespace-nowrap shrink-0">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{t('openSea.boundaryWarn')}</span>
            </span>
          </m.div>
        )}
      </AnimatePresence>

      {/* CONTEXTUAL SLOT: Dock / Board / Read / Rematch strictly above --hud-dock-h */}
      <AnimatePresence>
        {nearEvent && !chartOpen && (
          <m.div
            key={`near-action-${nearEvent.kind}`}
            {...ADVENTURE_HUD_BADGE_PRESET}
            className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-[calc(var(--hud-dock-h,60px)+12px)]"
          >
            <m.button
              type="button"
              data-testid="open-sea-near-action-btn"
              {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
              onClick={() => onOpenEvent(nearEvent)}
              className="inline-flex h-10 items-center gap-2 rounded-2xl border border-amber-300 bg-amber-500 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 whitespace-nowrap shrink-0"
            >
              {nearEvent.kind === 'merchant' && <Store className="h-4 w-4 shrink-0" />}
              {nearEvent.kind === 'rematch' && <RotateCcw className="h-4 w-4 shrink-0" />}
              {(nearEvent.kind === 'derelict' ||
                nearEvent.kind === 'micro-island' ||
                nearEvent.kind === 'bottle') && <Sparkles className="h-4 w-4 shrink-0" />}
              <span>
                {nearEvent.kind === 'merchant'
                  ? t('openSea.dockMerchant')
                  : nearEvent.kind === 'derelict'
                    ? t('openSea.boardDerelict')
                    : nearEvent.kind === 'micro-island'
                      ? t('openSea.visitOutpost')
                      : nearEvent.kind === 'bottle'
                        ? t('openSea.readBottle')
                        : t('openSea.startRematch')}
              </span>
              <kbd className="hidden sm:inline-block rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-black">
                E
              </kbd>
            </m.button>
          </m.div>
        )}
      </AnimatePresence>

      {/* Collapsible Fog-of-War Sea Chart (anchored cleanly above --hud-dock-h) */}
      <AnimatePresence>
        {chartOpen && (
          <m.div
            key="open-sea-chart-drawer"
            {...ADVENTURE_HUD_BADGE_PRESET}
            className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-[calc(var(--hud-dock-h,60px)+12px)] rounded-2xl border border-slate-200 bg-white p-3 shadow-md"
            style={{
              width: 'clamp(250px, 84vw, 340px)',
            }}
          >
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <MapIcon className="h-3.5 w-3.5 text-sky-600" />
              {t('openSea.chartTitle')}
            </span>
            <button
              type="button"
              onClick={() => setChartOpen(false)}
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label={t('common.close')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="relative h-44 w-full overflow-hidden rounded-xl border border-sky-200 bg-sky-100">
            {fogCells.map((cell) => (
              <div
                key={cell.key}
                className="pointer-events-none absolute bg-slate-800/45"
                style={{
                  left: `${cell.left}%`,
                  top: `${cell.top}%`,
                  width: `${cell.w}%`,
                  height: `${cell.h}%`,
                }}
              />
            ))}
            {SEA_WHIRLPOOLS.map((wp) => (
              <div
                key={wp.id}
                title={wp.name}
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-900 bg-sky-400/80"
                style={{ left: `${toPctX(wp.pos.x)}%`, top: `${toPctZ(wp.pos.z)}%` }}
              />
            ))}
            {MEOWLAND_ARCHIPELAGO_ISLANDS.map((isl) => {
              const isLit = litBeaconIds.includes(isl.id);
              return (
                <button
                  key={isl.id}
                  type="button"
                  title={isl.name}
                  onClick={() => {
                    if (isl.id !== 'lighthouse-port') onSelectLessonIsland(isl.id);
                  }}
                  className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ${
                    isLit ? 'bg-emerald-500' : 'bg-indigo-500'
                  }`}
                  style={{ left: `${toPctX(isl.center.x)}%`, top: `${toPctZ(isl.center.z)}%` }}
                />
              );
            })}
            {SEA_MICRO_ISLANDS.map((m) => (
              <div
                key={m.id}
                title={m.name}
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-white bg-teal-500"
                style={{ left: `${toPctX(m.pos.x)}%`, top: `${toPctZ(m.pos.z)}%` }}
              />
            ))}
            {SEA_MERCHANTS.map((m) => {
              const p = evaluateMerchantPosition(m, patrolSec);
              return (
                <div
                  key={m.id}
                  title={m.name}
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-amber-500"
                  style={{ left: `${toPctX(p.x)}%`, top: `${toPctZ(p.z)}%` }}
                />
              );
            })}
            {SEA_PIRATES.filter((p) => !openSea.clearedEncounterIds.includes(p.id)).map((p) => {
              const pos = evaluatePiratePosition(p, patrolSec);
              return (
                <div
                  key={p.id}
                  title={p.name}
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-rose-600"
                  style={{ left: `${toPctX(pos.x)}%`, top: `${toPctZ(pos.z)}%` }}
                />
              );
            })}
            {openSea.rematchMarkers.map((rm) => (
              <button
                key={rm.id}
                type="button"
                title={rm.wordOrTag}
                onClick={() => onOpenEvent({ kind: 'rematch', markerId: rm.id })}
                className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-yellow-200 bg-purple-600"
                style={{ left: `${toPctX(rm.x)}%`, top: `${toPctZ(rm.z)}%` }}
              />
            ))}
            <div
              className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900"
              style={{ left: `${toPctX(boatPos.x)}%`, top: `${toPctZ(boatPos.z)}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-2 text-[10px] font-bold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              {t('openSea.legendLesson')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {t('openSea.legendMerchant')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-600" />
              {t('openSea.legendPirate')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-purple-600" />
              {t('openSea.legendRematch')}
            </span>
          </div>
        </m.div>
        )}
      </AnimatePresence>

      {/* ANCHOR 3: Bottom-Center — Variant 3 Compact Sailing Dock (≤ 5 single-word buttons, zero scroll) */}
      <div
        ref={bottomDockRef}
        className="pointer-events-auto absolute left-1/2 flex -translate-x-1/2 flex-nowrap items-center gap-1 rounded-2xl border border-slate-200 bg-white/95 p-1 shadow-sm"
        style={{
          bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          maxWidth: 'calc(100% - 1.5rem)',
        }}
      >
        {hudMode === 'explore' ? (
          <m.button
            type="button"
            data-testid="open-sea-resume-course-btn"
            {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
            onClick={onResumeCourse}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-sky-600 px-3 text-xs font-extrabold text-white transition hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            <Navigation className="h-3.5 w-3.5 shrink-0" />
            <span className={minimalMode ? 'hidden sm:inline' : 'inline'}>
              {t('openSea.courseBtn')}
            </span>
          </m.button>
        ) : (
          <m.button
            type="button"
            data-testid="open-sea-take-helm-btn"
            {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
            onClick={onTakeHelm}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-amber-500 px-3 text-xs font-extrabold text-white transition hover:bg-amber-600 whitespace-nowrap shrink-0"
          >
            <Ship className="h-3.5 w-3.5 shrink-0" />
            <span className={minimalMode ? 'hidden sm:inline' : 'inline'}>
              {t('openSea.helmBtn')}
            </span>
          </m.button>
        )}

        <button
          type="button"
          onClick={() => setChartOpen((v) => !v)}
          aria-label={t('openSea.mapBtn')}
          className={`inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold transition whitespace-nowrap shrink-0 ${
            chartOpen
              ? 'bg-sky-100 text-sky-800'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <MapIcon className="h-3.5 w-3.5 shrink-0 text-sky-600" />
          <span className={minimalMode ? 'hidden' : 'hidden sm:inline'}>{t('openSea.mapBtn')}</span>
        </button>

        {onOpenVocab && (
          <button
            type="button"
            onClick={onOpenVocab}
            aria-label={t('openSea.srsBtn')}
            className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-purple-600" />
            <span className={minimalMode ? 'hidden' : 'hidden sm:inline'}>{t('openSea.srsBtn')}</span>
          </button>
        )}

        {onToggleSound && (
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t('openSea.audioBtn')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onDockAtPort}
          aria-label={t('openSea.portBtn')}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          <Anchor className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className={minimalMode ? 'hidden' : 'hidden sm:inline'}>{t('openSea.portBtn')}</span>
        </button>
      </div>
    </div>
  );
};

export const OpenSeaHUD = React.memo(OpenSeaHUDInner);
