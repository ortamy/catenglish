import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  DoorOpen,
  Minimize2,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import type { GameModeId } from '../engine/gamesCatalog';
import { DoorHub3DStage, type DoorHubStageDoorInput } from '../three/DoorHub3DStage';
import type { CatOutfitId, CatPersonaId } from '../types/learning';

export interface DoorHubDoorConfig extends DoorHubStageDoorInput {}

export interface DoorHub3DProps {
  modeId: GameModeId;
  modeTitle: string;
  doors: readonly DoorHubDoorConfig[];
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  touchJoystickEnabled?: boolean;
  onSpeak?: (text: string) => void;
  onExit: () => void;
}

export const DoorHub3D: React.FC<DoorHub3DProps> = ({
  modeId,
  modeTitle,
  doors,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  staticSceneMode = false,
  touchJoystickEnabled = false,
  onSpeak,
  onExit,
}) => {
  const { t } = useI18n();
  const [nearbyDoorIdx, setNearbyDoorIdx] = useState(-1);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });

  useEffect(() => {
    touchVectorRef.current.x = 0;
    touchVectorRef.current.z = 0;
  }, [modeId]);

  const setTouchDir = useCallback((x: number, z: number) => {
    touchVectorRef.current.x = x;
    touchVectorRef.current.z = z;
  }, []);

  const nearbyDoor = nearbyDoorIdx >= 0 ? doors[nearbyDoorIdx] ?? null : null;

  return (
    <div
      data-testid={`door-hub-shell-${modeId}`}
      className="relative flex-1 min-h-0 flex flex-col bg-slate-950 overflow-hidden"
    >
      {/* Top Fullscreen Hub HUD */}
      <header
        data-testid="door-hub-hud"
        className="h-12 sm:h-[52px] shrink-0 bg-slate-950/95 border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2 text-white z-20"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 shrink-0">
            <DoorOpen className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              {modeTitle} Hub
            </p>
            <p className="hidden sm:block text-[11px] text-slate-400 truncate">
              Walk with WASD / Arrows or tap floor · Press E / click a door to enter
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="door-hub-exit-btn"
          onClick={onExit}
          aria-label={t('common.exit')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t('common.exit')}</span>
        </button>
      </header>

      {/* Main 3D Hub Arena or Static Accessible Portal Wall */}
      <div className="relative flex-1 min-h-0">
        {staticSceneMode || webglUnavailable ? (
          <div
            data-testid="door-hub-static-fallback"
            className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-8 bg-slate-950 text-white overflow-y-auto"
          >
            <div className="max-w-3xl w-full space-y-5">
              <div className="text-center space-y-1">
                <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  {modeTitle}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  Choose a doorway
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {doors.map((door) => (
                  <button
                    key={door.id}
                    type="button"
                    data-testid={`door-hub-fallback-door-${door.id}`}
                    onClick={door.onEnter}
                    className="rounded-2xl border border-slate-700 bg-slate-900/90 hover:bg-slate-800 p-4 text-left flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <span
                        className="inline-block w-8 h-1.5 rounded-full"
                        style={{ backgroundColor: door.accentColor }}
                      />
                      <h3 className="font-display text-base font-bold text-white">
                        {door.title}
                      </h3>
                      <p className="text-xs text-slate-400">{door.subtitle}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[11px] font-semibold whitespace-nowrap shrink-0 tabular-nums">
                        <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>{door.progressBadge}</span>
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold whitespace-nowrap shrink-0">
                        {t('common.enter')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <DoorHub3DStage
            modeId={modeId}
            doors={doors}
            catPersona={catPersona}
            equippedOutfits={equippedOutfits}
            professorAccessories={professorAccessories}
            reducedMotion={reducedMotion}
            touchVectorRef={touchVectorRef}
            onNearbyDoorChange={setNearbyDoorIdx}
            onCatTap={() => onSpeak?.(`${modeTitle} hub ready!`)}
            onWebglUnavailable={() => setWebglUnavailable(true)}
          />
        )}

        {/* Proximity Door Activation Prompt */}
        {nearbyDoor && !staticSceneMode && !webglUnavailable && (
          <div
            data-testid="door-hub-enter-prompt"
            className="absolute bottom-20 sm:bottom-20 left-1/2 -translate-x-1/2 z-20"
          >
            <button
              type="button"
              onClick={nearbyDoor.onEnter}
              className="min-h-[44px] px-4 py-2 rounded-2xl border border-emerald-400/70 bg-slate-950/95 hover:bg-slate-900 text-white shadow-xl inline-flex items-center gap-2.5 whitespace-nowrap"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: nearbyDoor.accentColor }}
                aria-hidden="true"
              />
              <span className="text-xs sm:text-sm font-bold">{nearbyDoor.title}</span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0">
                {t('common.enter')}
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300">
                E
              </kbd>
            </button>
          </div>
        )}

        {/* Compact Touch D-Pad on mobile viewports (or when touch joystick enabled) */}
        {!staticSceneMode && !webglUnavailable && (
          <div
            data-testid="door-hub-touch-pad"
            className={`${touchJoystickEnabled ? 'grid' : 'grid md:hidden'} grid-cols-3 gap-1 w-[124px] absolute bottom-20 left-3 z-20 select-none`}
            aria-label="Move cat in hub"
          >
            <span />
            <button
              type="button"
              aria-label="Move forward"
              onPointerDown={() => setTouchDir(0, -1)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-700 bg-slate-950/85 active:bg-slate-800 text-white flex items-center justify-center"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <span />
            <button
              type="button"
              aria-label="Move left"
              onPointerDown={() => setTouchDir(-1, 0)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-700 bg-slate-950/85 active:bg-slate-800 text-white flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Move backward"
              onPointerDown={() => setTouchDir(0, 1)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-700 bg-slate-950/85 active:bg-slate-800 text-white flex items-center justify-center"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Move right"
              onPointerDown={() => setTouchDir(1, 0)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-700 bg-slate-950/85 active:bg-slate-800 text-white flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Bottom Quick-Jump Portal Strip */}
        {!staticSceneMode && !webglUnavailable && (
          <div
            data-testid="door-hub-quick-strip"
            className="absolute bottom-3 left-3 right-3 flex flex-wrap justify-center gap-1.5 sm:gap-2 z-20"
          >
            {doors.map((door, idx) => {
              const isNear = idx === nearbyDoorIdx;
              return (
                <button
                  key={door.id}
                  type="button"
                  data-testid={`door-hub-chip-${door.id}`}
                  onClick={door.onEnter}
                  className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    isNear
                      ? 'border-emerald-400 bg-slate-900 text-white shadow-lg'
                      : 'border-slate-700 bg-slate-950/92 hover:bg-slate-900 text-slate-100'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: door.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{door.title}</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-800/90 text-slate-300 text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0">
                    <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    <span>{door.progressBadge}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
