import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clapperboard,
  Film,
  Minimize2,
  Plus,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  MEOWHUB_CINEMA_PORTALS,
  type MeowhubPortalId,
} from '../engine/meowhubCinemaEngine';
import { QUIET_PANEL_PRESET } from '../engine/quietMotion';
import { MeowhubCinemaHubStage } from '../three/MeowhubCinemaHubStage';
import type { CatOutfitId, CatPersonaId } from '../types/learning';

export interface MeowhubCinemaHubProps {
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  onEnterPortal: (portalId: MeowhubPortalId) => void;
  onSpeak?: (text: string) => void;
  onExit: () => void;
}

const PORTAL_ICON: Record<MeowhubPortalId, React.ReactNode> = {
  'quick-join': <Zap className="w-3.5 h-3.5 shrink-0" />,
  clubs: <Users className="w-3.5 h-3.5 shrink-0" />,
  host: <Plus className="w-3.5 h-3.5 shrink-0" />,
};

export const MeowhubCinemaHub: React.FC<MeowhubCinemaHubProps> = ({
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  staticSceneMode = false,
  onEnterPortal,
  onSpeak,
  onExit,
}) => {
  const { t } = useI18n();
  const [nearbyPortalId, setNearbyPortalId] = useState<MeowhubPortalId | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });

  useEffect(() => {
    touchVectorRef.current.x = 0;
    touchVectorRef.current.z = 0;
  }, []);

  const setTouchDir = useCallback((x: number, z: number) => {
    touchVectorRef.current.x = x;
    touchVectorRef.current.z = z;
  }, []);

  const portals = useMemo(
    () =>
      MEOWHUB_CINEMA_PORTALS.map((spec) => ({
        ...spec,
        onEnter: () => onEnterPortal(spec.id),
      })),
    [onEnterPortal]
  );

  const nearbyPortal = nearbyPortalId
    ? portals.find((p) => p.id === nearbyPortalId) ?? null
    : null;
  const fallbackActive = Boolean(staticSceneMode || webglUnavailable);

  return (
    <div
      data-testid="meowhub-cinema-hub"
      className="relative flex-1 min-h-0 flex flex-col bg-[#090D16] text-white overflow-hidden"
    >
      {/* Top Cinema Marquee HUD */}
      <header
        data-testid="meowhub-cinema-hud"
        className="h-12 sm:h-[52px] shrink-0 bg-[#090D16]/95 border-b border-slate-800/90 px-3 sm:px-5 flex items-center justify-between gap-2 z-20"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 shrink-0">
            <Clapperboard className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              Meowhub · Cinema Hall
            </p>
            <p className="hidden sm:block text-[11px] text-slate-400 truncate">
              Walk with WASD / Arrows or tap floor · Press E or click a screen to enter
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="door-hub-exit-btn"
          onClick={onExit}
          aria-label={t('common.exit')}
          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t('common.exit')}</span>
        </button>
      </header>

      {/* Main 3D Cinema Auditorium or Static Screening Wall */}
      <div className="relative flex-1 min-h-0">
        {fallbackActive ? (
          <div
            data-testid="meowhub-cinema-static-fallback"
            className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-8 bg-gradient-to-b from-[#090D16] via-[#121827] to-[#1D0F18] overflow-y-auto"
          >
            <div className="max-w-3xl w-full space-y-5">
              <div className="text-center space-y-1">
                <p className="text-xs font-semibold text-indigo-300 uppercase tracking-widest inline-flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5" />
                  Meowhub Cinema
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Choose a screening room
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {portals.map((portal) => (
                  <button
                    key={portal.id}
                    type="button"
                    data-testid={`meowhub-cinema-fallback-${portal.id}`}
                    onClick={portal.onEnter}
                    className="rounded-2xl border border-slate-700/90 bg-slate-900/90 hover:bg-slate-800/95 p-4 text-left flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <span
                        className="inline-block w-10 h-1.5 rounded-full"
                        style={{ backgroundColor: portal.accentColor }}
                      />
                      <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                        {portal.marqueeTag}
                      </p>
                      <h3 className="font-display text-base font-bold text-white">
                        {portal.title}
                      </h3>
                      <p className="text-xs text-slate-400">{portal.subtitle}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[11px] font-semibold whitespace-nowrap shrink-0 tabular-nums">
                        <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>{portal.progressBadge}</span>
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-lg text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0"
                        style={{ backgroundColor: portal.accentColor }}
                      >
                        {t('common.enter')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <MeowhubCinemaHubStage
            portals={portals}
            catPersona={catPersona}
            equippedOutfits={equippedOutfits}
            professorAccessories={professorAccessories}
            reducedMotion={reducedMotion}
            staticSceneMode={staticSceneMode}
            touchVectorRef={touchVectorRef}
            onNearbyPortalChange={setNearbyPortalId}
            onCatTap={() => onSpeak?.('Welcome to the Meowhub cinema hall!')}
            onWebglUnavailable={() => setWebglUnavailable(true)}
          />
        )}

        {/* Quiet Proximity Enter Prompt */}
        <AnimatePresence>
          {nearbyPortal && !fallbackActive && (
            <motion.div
              {...QUIET_PANEL_PRESET}
              data-testid="door-hub-enter-prompt"
              className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20"
            >
              <button
                type="button"
                onClick={nearbyPortal.onEnter}
                className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-600/80 bg-[#090D16]/95 hover:bg-slate-900 text-white shadow-xl inline-flex items-center gap-2.5 whitespace-nowrap"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: nearbyPortal.accentColor }}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-bold">{nearbyPortal.title}</span>
                <span
                  className="px-2.5 py-1 rounded-lg text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0"
                  style={{ backgroundColor: nearbyPortal.accentColor }}
                >
                  {t('common.enter')}
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Mobile D-Pad */}
        {!fallbackActive && (
          <div
            aria-label="Touch movement pad"
            className="sm:hidden absolute bottom-20 left-3 z-20 grid grid-cols-3 gap-1 w-[104px]"
          >
            <span />
            <button
              type="button"
              aria-label="Walk forward"
              onPointerDown={() => setTouchDir(0, -1)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="w-8 h-8 rounded-lg bg-slate-900/85 border border-slate-700 flex items-center justify-center text-white"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <span />
            <button
              type="button"
              aria-label="Walk left"
              onPointerDown={() => setTouchDir(-1, 0)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="w-8 h-8 rounded-lg bg-slate-900/85 border border-slate-700 flex items-center justify-center text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Walk backward"
              onPointerDown={() => setTouchDir(0, 1)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="w-8 h-8 rounded-lg bg-slate-900/85 border border-slate-700 flex items-center justify-center text-white"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Walk right"
              onPointerDown={() => setTouchDir(1, 0)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="w-8 h-8 rounded-lg bg-slate-900/85 border border-slate-700 flex items-center justify-center text-white"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Quick-Entry Screening Chips */}
      <div
        data-testid="door-hub-quick-strip"
        className="shrink-0 bg-[#090D16]/95 border-t border-slate-800/90 px-2.5 sm:px-4 py-2 flex items-center justify-center gap-2 overflow-x-auto z-20"
      >
        {portals.map((portal) => {
          const active = portal.id === nearbyPortalId;
          return (
            <button
              key={portal.id}
              type="button"
              data-testid={`meowhub-cinema-chip-${portal.id}`}
              onClick={portal.onEnter}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-white/70 bg-slate-800 text-white'
                  : 'border-slate-700/90 bg-slate-900/90 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <span style={{ color: portal.accentColor }}>{PORTAL_ICON[portal.id]}</span>
              <span>{portal.title}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 tabular-nums">
                {portal.progressBadge}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
