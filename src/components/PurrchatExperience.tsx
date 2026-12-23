import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Columns2,
  DoorOpen,
  Maximize2,
  MessageCircle,
  Minimize2,
  PersonStanding,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { stopSpeaking } from '../audio/soundEffects';
import type { SpeakOptions } from '../audio/ttsVoices';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import {
  createInitialPurrchatSnapshot,
  PURRCHAT_MODE_SPECS,
  reducePurrchatLoungeState,
  resolvePurrchatEscapeAction,
  type PurrchatLoungeSnapshot,
  type PurrchatViewMode,
} from '../engine/purrchatLoungeEngine';
import type { CefrLevel, SceneSpec, TalkFocusMode, UserProgress } from '../types/learning';
import { PurrchatLoungeStage } from '../three/PurrchatLoungeStage';
import { TalkWithCatView } from './TalkWithCatView';

export interface PurrchatExperienceProps {
  progress: UserProgress;
  currentScene: SceneSpec;
  initialFocusMode?: TalkFocusMode;
  focusModeNonce?: number;
  reactionNonce?: number;
  reactionType?: 'happy' | 'oops' | 'pet';
  onSyncScene: (scene: SceneSpec, react?: 'happy' | 'oops' | 'pet') => void;
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onToggleVoice: () => void;
  onAwardTalkBonus: (
    xpReward: number,
    coinReward?: number
  ) => { awardedXp: number; awardedCoins: number };
  onSaveTalkPhrase: (payload: {
    phrase: string;
    meaning: string;
    example: string;
    level?: CefrLevel;
    tip?: string;
    scene?: SceneSpec;
  }) => void;
  onBackToHub: () => void;
  onExitFullscreen: () => void;
}

const MODE_ORDER: readonly TalkFocusMode[] = ['friendly', 'coach', 'quiz'];

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export const PurrchatExperience: React.FC<PurrchatExperienceProps> = ({
  progress,
  currentScene,
  initialFocusMode = 'friendly',
  focusModeNonce = 0,
  reactionNonce = 0,
  reactionType = 'happy',
  onSyncScene,
  onSpeak,
  onMeow,
  onToggleVoice,
  onAwardTalkBonus,
  onSaveTalkPhrase,
  onBackToHub,
  onExitFullscreen,
}) => {
  const persona = progress.activeCatPersona ?? 'classic';
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );

  const [snapshot, setSnapshot] = useState<PurrchatLoungeSnapshot>(() =>
    createInitialPurrchatSnapshot(initialFocusMode, 'in-world')
  );
  const [nearSofa, setNearSofa] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [turnTelemetry, setTurnTelemetry] = useState({
    isReplying: false,
    isDrafting: false,
  });
  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const prevNonceRef = useRef(focusModeNonce);

  // Sync mode when arriving from a different Door Hub portal
  useEffect(() => {
    if (focusModeNonce !== prevNonceRef.current) {
      prevNonceRef.current = focusModeNonce;
      setSnapshot((prev) =>
        reducePurrchatLoungeState(prev, { type: 'SWITCH_MODE', mode: initialFocusMode })
      );
    }
  }, [focusModeNonce, initialFocusMode]);

  const handleEntrySettled = useCallback(() => {
    setSnapshot((prev) => reducePurrchatLoungeState(prev, { type: 'ENTRY_SETTLED' }));
  }, []);

  const handleSit = useCallback(() => {
    setSnapshot((prev) => reducePurrchatLoungeState(prev, { type: 'SIT' }));
    onMeow('friendly');
  }, [onMeow]);

  const handleStand = useCallback(() => {
    setSnapshot((prev) => reducePurrchatLoungeState(prev, { type: 'STAND' }));
  }, []);

  const handleSwitchMode = useCallback((mode: TalkFocusMode) => {
    setSnapshot((prev) => reducePurrchatLoungeState(prev, { type: 'SWITCH_MODE', mode }));
  }, []);

  const handleToggleViewMode = useCallback(() => {
    setSnapshot((prev) => {
      const next: PurrchatViewMode = prev.viewMode === 'in-world' ? 'classic' : 'in-world';
      return reducePurrchatLoungeState(prev, { type: 'SET_VIEW_MODE', viewMode: next });
    });
  }, []);

  const handleBackToHub = useCallback(() => {
    stopSpeaking();
    setSnapshot((prev) => reducePurrchatLoungeState(prev, { type: 'EXIT' }));
    onBackToHub();
  }, [onBackToHub]);

  const handleExit = useCallback(() => {
    stopSpeaking();
    setSnapshot((prev) => reducePurrchatLoungeState(prev, { type: 'EXIT' }));
    onExitFullscreen();
  }, [onExitFullscreen]);

  const setTouchDir = useCallback((x: number, z: number) => {
    touchVectorRef.current.x = x;
    touchVectorRef.current.z = z;
  }, []);

  // Keyboard shortcuts: E near sofa -> Sit; Escape while seated -> Stand
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (isEditableElement(e.target)) return;
        if (snapshot.loungeState === 'standing' && nearSofa) {
          e.preventDefault();
          handleSit();
        }
        return;
      }

      if (e.key === 'Escape' && snapshot.loungeState === 'seated') {
        const blockerOpen = Boolean(
          document.querySelector(
            '[data-testid="word-lookup-popover"], [role="dialog"], [data-theater-mode="true"]'
          )
        );
        const action = resolvePurrchatEscapeAction({
          loungeState: snapshot.loungeState,
          blockerOpen,
        });
        if (action === 'stand') {
          e.preventDefault();
          e.stopPropagation();
          handleStand();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleSit, handleStand, nearSofa, snapshot.loungeState]);

  const isSeated = snapshot.loungeState === 'seated';
  const isClassic = snapshot.viewMode === 'classic';
  const activeModeSpec = PURRCHAT_MODE_SPECS[snapshot.focusMode];
  const stageFallback = Boolean(progress.staticSceneMode || webglUnavailable);
  const showChatPanel = isSeated || isClassic || stageFallback;

  const handleTurnTelemetryChange = useCallback(
    (telemetry: { isReplying: boolean; isDrafting: boolean }) => {
      setTurnTelemetry(telemetry);
    },
    []
  );

  return (
    <div
      data-testid="purrchat-experience"
      data-purrchat-state={snapshot.loungeState}
      data-purrchat-view={snapshot.viewMode}
      data-purrchat-seated={isSeated ? 'true' : undefined}
      data-purrchat-scene-instance={snapshot.sceneInstanceId}
      className="relative flex-1 min-h-0 flex flex-col bg-[#e8ddd0] dark:bg-slate-950 overflow-hidden"
    >
      {/* Compact Top Lounge HUD */}
      <header
        data-testid="purrchat-hud"
        className="h-12 sm:h-[52px] shrink-0 bg-white/92 dark:bg-slate-950/92 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-2.5 sm:px-4 flex items-center justify-between gap-2 z-30"
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            data-testid="purrchat-hub-btn"
            onClick={handleBackToHub}
            className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <DoorOpen className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Hub</span>
          </button>

          <div className="min-w-0 flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">
                Meowchat
              </p>
              <p className="hidden md:block text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                {activeModeSpec.label}
              </p>
            </div>
          </div>
        </div>

        {/* Center Mode Switcher (desktop / sm+) */}
        <div
          role="group"
          aria-label="Meowchat mode"
          className="hidden sm:inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0"
        >
          {MODE_ORDER.map((modeId) => {
            const spec = PURRCHAT_MODE_SPECS[modeId];
            const active = snapshot.focusMode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                data-testid={`talk-focus-${modeId}`}
                aria-pressed={active}
                onClick={() => handleSwitchMode(modeId)}
                className={`min-h-[30px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: spec.accentHex }}
                  aria-hidden="true"
                />
                <span>{spec.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Right Quick Controls (1-word single-line buttons per Rule 12) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isSeated ? (
            <button
              type="button"
              data-testid="purrchat-stand-btn"
              onClick={handleStand}
              className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <PersonStanding className="w-3.5 h-3.5 shrink-0" />
              <span>Stand</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="purrchat-sit-btn"
              onClick={handleSit}
              className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                nearSofa
                  ? 'border-emerald-500 bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100'
              }`}
            >
              <Armchair className="w-3.5 h-3.5 shrink-0" />
              <span>Sit</span>
            </button>
          )}

          <button
            type="button"
            data-testid="purrchat-view-mode-toggle"
            onClick={handleToggleViewMode}
            title={isClassic ? 'Switch back to In-World view' : 'Switch to Classic / Split UI'}
            className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            {isClassic ? (
              <>
                <Maximize2 className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <span>Room</span>
              </>
            ) : (
              <>
                <Columns2 className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <span>Split</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="purrchat-voice-toggle"
            onClick={onToggleVoice}
            aria-label={progress.voiceEnabled ? 'Mute cat voice' : 'Unmute cat voice'}
            className="min-w-[34px] min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 transition-colors"
          >
            {progress.voiceEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            data-testid="purrchat-exit-btn"
            onClick={handleExit}
            className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Mobile mode pill bar (<sm) */}
      <div className="sm:hidden shrink-0 px-2.5 py-1.5 bg-white/90 dark:bg-slate-950/90 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-1 z-20">
        {MODE_ORDER.map((modeId) => {
          const spec = PURRCHAT_MODE_SPECS[modeId];
          const active = snapshot.focusMode === modeId;
          return (
            <button
              key={modeId}
              type="button"
              aria-pressed={active}
              onClick={() => handleSwitchMode(modeId)}
              className={`flex-1 min-h-[30px] px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: spec.accentHex }}
                aria-hidden="true"
              />
              <span>{spec.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Shell: single persistent 3D lounge & single persistent TalkWithCatView */}
      <div
        className={
          isClassic
            ? 'relative flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 p-3 sm:p-4 overflow-y-auto lg:overflow-hidden'
            : 'relative flex-1 min-h-0 overflow-hidden'
        }
      >
        {/* Single Persistent 3D Cozy Lounge Stage (NEVER unmounts on mode switch or Split toggle) */}
        <div
          className={
            isClassic
              ? 'relative lg:col-span-6 h-[32dvh] min-h-[220px] lg:h-full rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-[#e8ddd0] dark:bg-slate-900'
              : 'absolute inset-0'
          }
        >
          {stageFallback ? (
            <div
              data-testid="purrchat-static-fallback"
              className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#f3ebe0] to-[#e4d5c3] dark:from-slate-900 dark:to-slate-950 text-slate-800 dark:text-slate-100"
            >
              <Armchair className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mb-2" />
              <p className="font-display text-base font-bold">Meowchat · Cozy Lounge</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xs mt-1">
                {activeModeSpec.subtitle}
              </p>
            </div>
          ) : (
            <PurrchatLoungeStage
              loungeState={snapshot.loungeState}
              focusMode={snapshot.focusMode}
              viewMode={snapshot.viewMode}
              catPersona={persona}
              equippedOutfits={equippedOutfits}
              professorAccessories={progress.professorAccessories}
              isReplying={turnTelemetry.isReplying}
              isDrafting={turnTelemetry.isDrafting}
              reactionNonce={reactionNonce}
              reactionType={reactionType}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
              touchVectorRef={touchVectorRef}
              onEntrySettled={handleEntrySettled}
              onNearSofaChange={setNearSofa}
              onRequestSit={handleSit}
              onCatTap={() => onMeow('happy')}
              onWebglUnavailable={() => setWebglUnavailable(true)}
            />
          )}

          {/* Subtle Standing Prompt inside the 3D viewport when not seated */}
          {!isSeated && !isClassic && !stageFallback && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-slate-200/90 dark:border-slate-700/90 bg-white/92 dark:bg-slate-950/88 backdrop-blur-md px-3 py-2 shadow-lg">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {nearSofa
                    ? 'Press E or click the sofa'
                    : 'Walk with WASD / tap floor'}
                </span>
                <button
                  type="button"
                  onClick={handleSit}
                  className="min-h-[32px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Armchair className="w-3.5 h-3.5 shrink-0" />
                  <span>Sit</span>
                </button>
              </div>
            </div>
          )}

          {/* Compact Mobile D-Pad while standing in the lounge */}
          {!isSeated && !stageFallback && (
            <div
              aria-label="Touch movement pad"
              className="sm:hidden absolute bottom-20 left-3 z-20 grid grid-cols-3 gap-1 w-[104px]"
            >
              <span />
              <button
                type="button"
                aria-label="Move forward"
                onPointerDown={() => setTouchDir(0, -1)}
                onPointerUp={() => setTouchDir(0, 0)}
                onPointerLeave={() => setTouchDir(0, 0)}
                onPointerCancel={() => setTouchDir(0, 0)}
                className="w-8 h-8 rounded-lg bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <span />
              <button
                type="button"
                aria-label="Move left"
                onPointerDown={() => setTouchDir(-1, 0)}
                onPointerUp={() => setTouchDir(0, 0)}
                onPointerLeave={() => setTouchDir(0, 0)}
                onPointerCancel={() => setTouchDir(0, 0)}
                className="w-8 h-8 rounded-lg bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Move backward"
                onPointerDown={() => setTouchDir(0, 1)}
                onPointerUp={() => setTouchDir(0, 0)}
                onPointerLeave={() => setTouchDir(0, 0)}
                onPointerCancel={() => setTouchDir(0, 0)}
                className="w-8 h-8 rounded-lg bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Move right"
                onPointerDown={() => setTouchDir(1, 0)}
                onPointerUp={() => setTouchDir(0, 0)}
                onPointerLeave={() => setTouchDir(0, 0)}
                onPointerCancel={() => setTouchDir(0, 0)}
                className="w-8 h-8 rounded-lg bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Single Persistent Conversation Panel (compact translucent dock in In-World; right column in Split UI) */}
        <div
          data-testid={isClassic ? 'purrchat-classic-panel' : 'purrchat-inworld-overlay'}
          className={
            isClassic
              ? 'relative lg:col-span-6 min-w-0 flex flex-col min-h-0 lg:overflow-y-auto'
              : showChatPanel
                ? 'absolute inset-x-2 sm:inset-x-4 bottom-2 sm:bottom-3 mx-auto max-w-3xl z-20'
                : 'hidden'
          }
        >
          <TalkWithCatView
            progress={progress}
            currentScene={currentScene}
            controlledFocusMode={snapshot.focusMode}
            onFocusModeChange={handleSwitchMode}
            layoutVariant={isClassic ? 'classic' : 'overlay'}
            hideHeaderChrome
            onSyncScene={onSyncScene}
            onSpeak={onSpeak}
            onMeow={onMeow}
            onTurnTelemetryChange={handleTurnTelemetryChange}
            onAwardTalkBonus={onAwardTalkBonus}
            onSaveTalkPhrase={onSaveTalkPhrase}
          />
        </div>
      </div>
    </div>
  );
};
