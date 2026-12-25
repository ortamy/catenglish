import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  BookOpen,
  Compass,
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
import type { ArchipelagoIslandId, OpenSeaProgressState } from '../types/learning';

export type SeaHudMode = 'docked' | 'explore' | 'autopilot' | 'trade' | 'combat';

interface OpenSeaHUDProps {
  hudMode: SeaHudMode;
  isFullscreen?: boolean;
  boatPos: { x: number; z: number; yaw: number };
  openSea: OpenSeaProgressState;
  litBeaconIds: ArchipelagoIslandId[];
  activeWeatherId: string | null;
  nearEvent: OpenSeaActiveEvent | null;
  soundEnabled?: boolean;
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
  boatPos,
  openSea,
  litBeaconIds,
  activeWeatherId,
  nearEvent,
  soundEnabled = true,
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
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [patrolSec, setPatrolSec] = useState(0);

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
      setWeatherOpen(false);
    }
  }, [hudMode]);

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

  // 2. Docked state: sleek Sail chip tucked cleanly under Top-Left location pill (zero bottom-left NPC collision!)
  if (hudMode === 'docked') {
    return (
      <div
        data-testid="open-sea-hud"
        data-hud-mode="docked"
        className="pointer-events-none absolute inset-0 z-20"
      >
        <div
          className="pointer-events-auto absolute flex items-center gap-1.5"
          style={{
            top: isFullscreen ? 'max(3.75rem, calc(env(safe-area-inset-top) + 3.25rem))' : '3.25rem',
            left: 'max(0.75rem, env(safe-area-inset-left))',
          }}
        >
          <button
            type="button"
            data-testid="open-sea-take-helm-btn"
            onClick={onTakeHelm}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-500 px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 whitespace-nowrap shrink-0"
          >
            <Ship className="h-3.5 w-3.5 shrink-0" />
            <span>{t('openSea.sailBtn')}</span>
          </button>
          {openSea.rematchMarkers.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onOpenEvent({ kind: 'rematch', markerId: openSea.rematchMarkers[0].id })
              }
              title={t('openSea.rematchHint')}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-purple-200 bg-white/95 px-2.5 text-xs font-extrabold text-purple-700 whitespace-nowrap shrink-0 tabular-nums hover:bg-purple-50"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>{openSea.rematchMarkers.length}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. Active sailing (`explore` | `autopilot`): 4 locked corner anchors + contextual bottom slot
  const hullPct = Math.max(0, Math.min(100, Math.round((openSea.hull / openSea.maxHull) * 100)));

  return (
    <div
      data-testid="open-sea-hud"
      data-hud-mode={hudMode}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {/* ANCHOR 1: Top-Left — Compact Boat Status & SRS Counter (never touches Top-Right 40px icons) */}
      <div
        className="pointer-events-auto absolute flex max-w-[calc(100%-172px)] flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-2.5 py-1.5 shadow-sm"
        style={{
          top: 'max(0.75rem, env(safe-area-inset-top))',
          left: 'max(0.75rem, env(safe-area-inset-left))',
        }}
      >
        <span
          className={`inline-flex h-6 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
            hudMode === 'autopilot'
              ? 'bg-sky-100 text-sky-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {hudMode === 'autopilot' ? (
            <Navigation className="h-3 w-3 shrink-0" />
          ) : (
            <Ship className="h-3 w-3 shrink-0" />
          )}
          <span className="hidden sm:inline">
            {hudMode === 'autopilot' ? t('openSea.modeAutopilot') : t('openSea.modeExplore')}
          </span>
        </span>

        <span
          data-testid="open-sea-hull-pill"
          className="inline-flex h-6 items-center gap-1 rounded-lg bg-rose-50 px-2 text-[11px] font-extrabold text-rose-700 whitespace-nowrap shrink-0 tabular-nums"
        >
          <Heart className="h-3 w-3 shrink-0" />
          <span>{openSea.hull}</span>
          <span className="hidden md:inline-block h-1.5 w-8 overflow-hidden rounded-full bg-rose-200">
            <span className="block h-full bg-rose-500" style={{ width: `${hullPct}%` }} />
          </span>
        </span>

        <span className="inline-flex h-6 items-center gap-1 rounded-lg bg-amber-50 px-1.5 text-[11px] font-extrabold text-amber-800 whitespace-nowrap shrink-0 tabular-nums">
          <Hammer className="h-3 w-3 shrink-0" />
          {openSea.planks}
        </span>

        <span className="hidden sm:inline-flex h-6 items-center gap-1 rounded-lg bg-sky-50 px-1.5 text-[11px] font-extrabold text-sky-800 whitespace-nowrap shrink-0 tabular-nums">
          <Package className="h-3 w-3 shrink-0" />
          {openSea.cardFragments}/{openSea.cargoCapacity}
        </span>

        {openSea.rematchMarkers.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onOpenEvent({ kind: 'rematch', markerId: openSea.rematchMarkers[0].id })
            }
            title={t('openSea.rematchHint')}
            className="inline-flex h-6 items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-1.5 text-[11px] font-extrabold text-purple-700 whitespace-nowrap shrink-0 tabular-nums"
          >
            <RotateCcw className="h-3 w-3 shrink-0" />
            {openSea.rematchMarkers.length}
          </button>
        )}

        {activeWeather && (
          <button
            type="button"
            onClick={() => setWeatherOpen((v) => !v)}
            aria-label={t('openSea.weatherHintBtn')}
            className="inline-flex h-6 items-center gap-1 rounded-lg bg-slate-800 px-1.5 text-[10px] font-extrabold text-sky-200 whitespace-nowrap shrink-0"
          >
            <Wind className="h-3 w-3 shrink-0" />
            <span className="hidden md:inline">{activeWeather.kind}</span>
          </button>
        )}
      </div>

      {/* Collapsible Weather Tooltip (anchored cleanly below Top-Left, zero permanent banner clutter) */}
      {activeWeather && weatherOpen && (
        <div
          className="pointer-events-auto absolute max-w-xs rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-[11px] font-semibold text-slate-100 shadow-sm"
          style={{
            top: 'max(3.6rem, calc(env(safe-area-inset-top) + 3rem))',
            left: 'max(0.75rem, env(safe-area-inset-left))',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <span>{activeWeather.bearingHint}</span>
            <button
              type="button"
              onClick={() => setWeatherOpen(false)}
              className="text-slate-400 hover:text-white"
              aria-label={t('common.close')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ANCHOR 2: Top-Center — Ultra-Thin Compass Strip (guaranteed clearance below Top-Left on narrow screens, inline on xl) */}
      {compassTargets.length > 0 && (
        <div
          className="pointer-events-auto absolute left-1/2 flex -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/90 bg-white/95 px-2 py-1 shadow-sm"
          style={{
            top: 'max(3.5rem, calc(env(safe-area-inset-top) + 2.85rem))',
            maxWidth: 'clamp(220px, 86vw, 460px)',
          }}
        >
          <Compass className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          {compassTargets.map((target) => {
            const Icon =
              target.kind === 'lesson'
                ? Flag
                : target.kind === 'merchant'
                  ? Store
                  : target.kind === 'pirate'
                    ? Skull
                    : target.kind === 'rematch'
                      ? RotateCcw
                      : Sparkles;
            const colorCls =
              target.kind === 'lesson'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : target.kind === 'merchant'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : target.kind === 'pirate'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : target.kind === 'rematch'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200';
            return (
              <button
                key={`${target.kind}-${target.id}`}
                type="button"
                onClick={() => {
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
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums transition hover:opacity-85 ${colorCls}`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{bearingArrow(target.bearingRad)}</span>
                <span className="max-w-[78px] truncate">{target.label}</span>
                <span className="opacity-70">{target.distance}m</span>
              </button>
            );
          })}
        </div>
      )}

      {/* CONTEXTUAL SLOT: Dock / Board / Read / Rematch strictly above Bottom-Center Dock */}
      {nearEvent && !chartOpen && (
        <div
          className="pointer-events-auto absolute left-1/2 -translate-x-1/2"
          style={{
            bottom: 'calc(max(0.75rem, env(safe-area-inset-bottom)) + 3.4rem)',
          }}
        >
          <button
            type="button"
            data-testid="open-sea-near-action-btn"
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
          </button>
        </div>
      )}

      {/* Collapsible Fog-of-War Sea Chart (anchored cleanly above Bottom-Center Dock) */}
      {chartOpen && (
        <div
          className="pointer-events-auto absolute left-1/2 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-3 shadow-md"
          style={{
            bottom: 'calc(max(0.75rem, env(safe-area-inset-bottom)) + 3.6rem)',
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
        </div>
      )}

      {/* ANCHOR 3: Bottom-Center — Minimal Roblox-Style Action Dock */}
      <div
        className="pointer-events-auto absolute left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/95 p-1 shadow-sm"
        style={{
          bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          maxWidth: 'calc(100% - 1.5rem)',
        }}
      >
        {hudMode === 'explore' ? (
          <button
            type="button"
            data-testid="open-sea-resume-course-btn"
            onClick={onResumeCourse}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-sky-600 px-3 text-xs font-extrabold text-white transition hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            <Navigation className="h-3.5 w-3.5 shrink-0" />
            <span>{t('openSea.courseBtn')}</span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="open-sea-take-helm-btn"
            onClick={onTakeHelm}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-amber-500 px-3 text-xs font-extrabold text-white transition hover:bg-amber-600 whitespace-nowrap shrink-0"
          >
            <Ship className="h-3.5 w-3.5 shrink-0" />
            <span>{t('openSea.helmBtn')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setChartOpen((v) => !v)}
          className={`inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold transition whitespace-nowrap shrink-0 ${
            chartOpen
              ? 'bg-sky-100 text-sky-800'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <MapIcon className="h-3.5 w-3.5 shrink-0 text-sky-600" />
          <span className="hidden sm:inline">{t('openSea.mapBtn')}</span>
        </button>

        {onOpenVocab && (
          <button
            type="button"
            onClick={onOpenVocab}
            className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-purple-600" />
            <span className="hidden sm:inline">{t('openSea.srsBtn')}</span>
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
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          <Anchor className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className="hidden sm:inline">{t('openSea.portBtn')}</span>
        </button>
      </div>
    </div>
  );
};

export const OpenSeaHUD = React.memo(OpenSeaHUDInner);
