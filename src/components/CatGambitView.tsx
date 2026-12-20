import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Coins,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  playCatMeow,
  playCorrectSound,
  playGambitBust,
  playGambitCashOut,
  playGambitScarPact,
  playGambitSynergy,
  playGambitTick,
  playWrongSound,
} from '../audio/soundEffects';
import { useWordLookup } from '../context/WordLookupContext';
import {
  acceptGambitScar,
  cashOutGambitRun,
  createInitialGambitRun,
  GAMBIT_MAX_ROUNDS,
  GAMBIT_SCAR_CATALOG,
  GAMBIT_SYNERGY_CATALOG,
  GambitRunState,
  GambitScarId,
  GambitSynergyId,
  proceedFromCalmWindow,
  pushLuckFromDecision,
  submitGambitAnswer,
  tickGambitTimer,
  togglePauseGambitRun,
} from '../engine/catGambitEngine';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { CatGambitStage } from '../three/CatGambitStage';
import { UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface CatGambitViewProps {
  progress: UserProgress;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenOutfitShop: () => void;
  onRecordRunFinish: (payload: {
    bankedCoins: number;
    bankedXp: number;
    scoreValue: number;
    won: boolean;
  }) => {
    awardedCoins: number;
    awardedXp: number;
    dailyGoalCoinsAwarded: number;
  };
}

const SYNERGY_ORDER: GambitSynergyId[] = [
  'spatial-echo',
  'lexicon-chain',
  'precision-trifecta',
  'cool-pressure',
];

export const CatGambitView: React.FC<CatGambitViewProps> = ({
  progress,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onRecordRunFinish,
}) => {
  const lookupCtx = useWordLookup();
  const isLookupPopoverOpen = Boolean(lookupCtx?.activeLookup);

  const [seedCounter, setSeedCounter] = useState(1);
  const [run, setRun] = useState<GambitRunState>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    return createInitialGambitRun({ startImmediately: autostart, seed: 1 });
  });
  const [localSoundEnabled, setLocalSoundEnabled] = useState(progress.soundEnabled);
  const [stageReactionNonce, setStageReactionNonce] = useState(0);
  const [stageReactionType, setStageReactionType] = useState<
    'happy' | 'oops' | 'synergy' | 'scar'
  >('happy');
  const [payoutReceipt, setPayoutReceipt] = useState<{
    awardedCoins: number;
    awardedXp: number;
    dailyGoalCoinsAwarded: number;
  } | null>(null);
  const [synergiesExpanded, setSynergiesExpanded] = useState(false);

  const recordedEndKeyRef = useRef<string | null>(null);
  const lastWholeSecRef = useRef<number>(Math.ceil(run.turnRemainingSec));
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );
  const activePersona = progress.activeCatPersona ?? 'classic';
  const hasBloodMoon = run.appliedScars.includes('blood-moon');
  const hasSilentScholar = run.appliedScars.includes('silent-scholar');
  const isScarredPitch = hasBloodMoon || hasSilentScholar;

  // Expose semantic state on document.body for harness/accessibility inspection
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const mappedState =
      run.phase === 'title'
        ? 'title'
        : run.phase === 'paused'
          ? 'paused'
          : run.phase === 'gameover'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = mappedState;
    return () => {
      delete document.body.dataset.state;
    };
  }, [run.phase]);

  // Persist account rewards exactly once whenever a run finishes
  useEffect(() => {
    if (run.phase !== 'gameover' || !run.endReason) {
      recordedEndKeyRef.current = null;
      return;
    }
    const endKey = `${seedCounter}:${run.endReason}:${run.totalTurnsAnswered}:${run.finalBankedCoins}`;
    if (recordedEndKeyRef.current === endKey) return;
    recordedEndKeyRef.current = endKey;

    const won = run.endReason === 'cashed-out' || run.endReason === 'grand-victory';
    const scoreValue = won
      ? run.finalBankedCoins * 10 + run.finalBankedXp + run.bestCombo * 25
      : run.correctCount * 15 + run.bestCombo * 10;

    const receipt = onRecordRunFinish({
      bankedCoins: run.finalBankedCoins,
      bankedXp: run.finalBankedXp,
      scoreValue,
      won,
    });
    setPayoutReceipt(receipt);

    if (won) {
      playGambitCashOut(localSoundEnabled);
      setStageReactionType('happy');
      setStageReactionNonce((n) => n + 1);
    } else {
      playGambitBust(localSoundEnabled);
      setStageReactionType('oops');
      setStageReactionNonce((n) => n + 1);
    }
  }, [
    localSoundEnabled,
    onRecordRunFinish,
    run.bestCombo,
    run.correctCount,
    run.endReason,
    run.finalBankedCoins,
    run.finalBankedXp,
    run.phase,
    run.totalTurnsAnswered,
    seedCounter,
  ]);

  // 10-15s Micro-Turn Countdown (pauses automatically during Calm Windows, Decision, Pause, or active Word Lookup popover)
  useEffect(() => {
    if (run.phase !== 'playing' || isLookupPopoverOpen) return;
    const intervalId = window.setInterval(() => {
      setRun((prev) => tickGambitTimer(prev, 0.1));
    }, 100);
    return () => window.clearInterval(intervalId);
  }, [run.phase, isLookupPopoverOpen]);

  // Play crisp tick audio on whole-second transitions during active turn
  useEffect(() => {
    if (run.phase !== 'playing' || isLookupPopoverOpen) return;
    const wholeSec = Math.ceil(run.turnRemainingSec);
    if (wholeSec !== lastWholeSecRef.current) {
      lastWholeSecRef.current = wholeSec;
      if (wholeSec > 0 && wholeSec <= 4) {
        playGambitTick(localSoundEnabled, true, isScarredPitch);
      } else if (wholeSec > 4 && wholeSec < Math.floor(run.turnDurationSec)) {
        playGambitTick(localSoundEnabled, false, isScarredPitch);
      }
    }
  }, [
    isLookupPopoverOpen,
    isScarredPitch,
    localSoundEnabled,
    run.phase,
    run.turnDurationSec,
    run.turnRemainingSec,
  ]);

  const handleStartNewRun = useCallback(() => {
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    setPayoutReceipt(null);
    recordedEndKeyRef.current = null;
    const fresh = createInitialGambitRun({ startImmediately: true, seed: nextSeed });
    lastWholeSecRef.current = Math.ceil(fresh.turnDurationSec);
    setRun(fresh);
    playCatMeow(localSoundEnabled, 'curious');
    setStageReactionType('happy');
    setStageReactionNonce((n) => n + 1);
  }, [localSoundEnabled, seedCounter]);

  const handleSelectOption = useCallback(
    (option: string) => {
      setRun((prev) => {
        if (prev.phase !== 'playing') return prev;
        const next = submitGambitAnswer(prev, option);
        const fb = next.lastTurnFeedback;
        if (fb) {
          if (fb.busted) {
            setStageReactionType('oops');
            setStageReactionNonce((n) => n + 1);
          } else if (fb.isCorrect) {
            if (fb.triggeredSynergies.length > 0) {
              playGambitSynergy(localSoundEnabled, isScarredPitch);
              setStageReactionType('synergy');
            } else {
              playCorrectSound(localSoundEnabled);
              setStageReactionType('happy');
            }
            setStageReactionNonce((n) => n + 1);
          } else {
            playWrongSound(localSoundEnabled);
            setStageReactionType('oops');
            setStageReactionNonce((n) => n + 1);
          }
        }
        lastWholeSecRef.current = Math.ceil(next.turnRemainingSec);
        return next;
      });
    },
    [isScarredPitch, localSoundEnabled]
  );

  const handleProceedDecision = useCallback(() => {
    setRun((prev) => proceedFromCalmWindow(prev));
  }, []);

  const handleCashOut = useCallback(() => {
    setRun((prev) => cashOutGambitRun(prev));
  }, []);

  const handlePushLuck = useCallback(() => {
    setRun((prev) => pushLuckFromDecision(prev));
  }, []);

  const handleAcceptScar = useCallback(
    (scarId: GambitScarId) => {
      playGambitScarPact(localSoundEnabled);
      setStageReactionType('scar');
      setStageReactionNonce((n) => n + 1);
      setRun((prev) => {
        const next = acceptGambitScar(prev, scarId);
        lastWholeSecRef.current = Math.ceil(next.turnRemainingSec);
        return next;
      });
    },
    [localSoundEnabled]
  );

  const handleTogglePause = useCallback(() => {
    setRun((prev) => togglePauseGambitRun(prev));
  }, []);

  // Keyboard shortcuts: Enter/Space to start, 1-4 to pick options, P/Escape to pause, M to mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (
        isLookupPopoverOpen ||
        document.querySelector('[data-testid="word-lookup-popover"]')
      ) {
        return;
      }

      if (run.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStartNewRun();
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setLocalSoundEnabled((v) => !v);
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (run.phase !== 'title' && run.phase !== 'gameover') {
          e.preventDefault();
          handleTogglePause();
          return;
        }
      }

      if (run.phase === 'playing') {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && run.currentChallenge.options[idx]) {
          e.preventDefault();
          handleSelectOption(run.currentChallenge.options[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSelectOption,
    handleStartNewRun,
    handleTogglePause,
    isLookupPopoverOpen,
    run.currentChallenge.options,
    run.phase,
  ]);

  const timerPercent =
    run.turnDurationSec > 0
      ? Math.max(0, Math.min(100, (run.turnRemainingSec / run.turnDurationSec) * 100))
      : 0;
  const isUrgent = run.phase === 'playing' && run.turnRemainingSec <= 4.5;
  const isCalm = run.phase === 'calm-window';

  const activeSceneSpec = useMemo(() => {
    if (run.phase === 'title') {
      return {
        sceneId: 'studio-neutral' as const,
        action: 'waveHello' as const,
        mood: 'happy' as const,
        accessibleText: 'Your cat stands ready in the Meowclawy arena.',
        caption: 'Ready for Meowclawy!',
      };
    }
    return run.currentChallenge.scene;
  }, [run.currentChallenge.scene, run.phase]);

  return (
    <div data-testid="cat-gambit-view" className="space-y-4 sm:space-y-5">
      {/* Compact Header Strip */}
      <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tracking-tight">
              Meowclawy
            </h1>
            <span className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
              {run.phase === 'title'
                ? `Best Score ${progress.gambitBestScore ?? 0}`
                : `Round ${run.round}/${GAMBIT_MAX_ROUNDS} · Turn ${Math.min(
                    run.turnInRound + 1,
                    run.turnsPerRound
                  )}/${run.turnsPerRound}`}
            </span>
          </div>
          <p
            className={`${
              run.phase === 'playing' ? 'hidden sm:block' : ''
            } text-xs text-slate-500 mt-0.5`}
          >
            Fast 14s rounds, tactic synergies, Calm Window lookups, and irreversible Pact Scars.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="gambit-sound-toggle"
            onClick={() => setLocalSoundEnabled((v) => !v)}
            aria-label={localSoundEnabled ? 'Mute Gambit sound effects' : 'Enable Gambit sound effects'}
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center transition-colors"
            title="Toggle Sound (M)"
          >
            {localSoundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)]" />
            )}
          </button>

          {run.phase !== 'title' && run.phase !== 'gameover' && (
            <button
              type="button"
              data-testid="gambit-pause-btn"
              onClick={handleTogglePause}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {run.phase === 'paused' ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage + Gameplay Surface (Mobile: Stage+Telemetry -> Gameplay -> Synergies; Desktop: 2 columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Block A: Scoped 3D Cat Arena + Live Run Telemetry */}
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 space-y-2.5 sm:space-y-3">
          <div
            className={`relative transition-[height] duration-200 ${
              run.phase === 'playing'
                ? 'h-[124px] sm:h-[195px] lg:h-[360px]'
                : 'h-[180px] sm:h-[250px] lg:h-[360px]'
            }`}
          >
            <CatGambitStage
              scene={activeSceneSpec}
              catPersona={activePersona}
              equippedOutfits={equippedOutfits}
              professorAccessories={progress.professorAccessories}
              phase={run.phase}
              hazardMeter={run.hazardMeter}
              multiplier={run.multiplier}
              combo={run.combo}
              appliedScars={run.appliedScars}
              reactionNonce={stageReactionNonce}
              reactionType={stageReactionType}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
              onCatTap={() => onMeow('friendly')}
            />
          </div>

          {/* Crisp Numeric Run Telemetry (compact single strip on <lg during playing) */}
          <div
            className={`bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${
              run.phase === 'playing' ? 'p-2.5 lg:p-3 space-y-2 lg:space-y-2.5' : 'p-3 space-y-2.5'
            }`}
          >
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
              <div
                className={`rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 ${
                  run.phase === 'playing' ? 'px-1.5 py-1 lg:px-2 lg:py-2' : 'px-2 py-2'
                }`}
              >
                <p className="text-[10px] sm:text-[11px] font-medium text-amber-800 dark:text-amber-300 truncate">
                  {run.phase === 'gameover'
                    ? run.endReason === 'busted'
                      ? 'Pot Lost'
                      : 'Banked Coins'
                    : 'Unbanked Pot'}
                </p>
                <p
                  data-testid="gambit-unbanked-coins"
                  className={`${
                    run.phase === 'playing' ? 'text-sm lg:text-base' : 'text-base'
                  } font-bold text-amber-950 tabular-nums mt-0.5 inline-flex items-center justify-center gap-1`}
                >
                  <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    {run.phase === 'gameover'
                      ? payoutReceipt?.awardedCoins ?? run.finalBankedCoins
                      : run.unbankedCoins}
                  </span>
                </p>
              </div>
              <div
                className={`rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 ${
                  run.phase === 'playing' ? 'px-1.5 py-1 lg:px-2 lg:py-2' : 'px-2 py-2'
                }`}
              >
                <p className="text-[10px] sm:text-[11px] font-medium text-emerald-800 dark:text-emerald-300 truncate">
                  Multiplier
                </p>
                <p
                  data-testid="gambit-multiplier"
                  className={`${
                    run.phase === 'playing' ? 'text-sm lg:text-base' : 'text-base'
                  } font-bold text-emerald-950 tabular-nums mt-0.5`}
                >
                  {run.multiplier.toFixed(2)}x
                </p>
              </div>
              <div
                className={`rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] ${
                  run.phase === 'playing' ? 'px-1.5 py-1 lg:px-2 lg:py-2' : 'px-2 py-2'
                }`}
              >
                <p className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-[var(--text-muted)] truncate">
                  Combo · XP
                </p>
                <p
                  data-testid="gambit-combo-xp"
                  className={`${
                    run.phase === 'playing' ? 'text-sm lg:text-base' : 'text-base'
                  } font-bold text-slate-900 tabular-nums mt-0.5 truncate`}
                >
                  {run.phase === 'gameover'
                    ? `${run.bestCombo}x · +${payoutReceipt?.awardedXp ?? run.finalBankedXp}`
                    : `${run.combo}x · +${run.unbankedXp}`}
                </p>
              </div>
            </div>

            {/* Hazard Meter Bar */}
            <div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold mb-1 tabular-nums">
                <span className="text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1">
                  <AlertTriangle
                    className={`w-3.5 h-3.5 ${
                      run.hazardMeter >= 65
                        ? 'text-rose-600'
                        : run.hazardMeter >= 35
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  />
                  <span>Hazard Risk</span>
                </span>
                <span
                  data-testid="gambit-hazard-value"
                  className={
                    run.hazardMeter >= 65
                      ? 'text-rose-700 dark:text-rose-300'
                      : run.hazardMeter >= 35
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                  }
                >
                  {run.hazardMeter}% / 100%
                  {run.hazardFloor > 0 ? ` (Floor ${run.hazardFloor}%)` : ''}
                </span>
              </div>
              <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-100 dark:bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    run.hazardMeter >= 65
                      ? 'bg-rose-500'
                      : run.hazardMeter >= 35
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, run.hazardMeter)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Block B: Primary Interactive Surface (immediately under 3D arena on mobile) */}
        <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 min-w-0">
          {run.phase === 'title' && (
            <section
              data-testid="gambit-title-screen"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-7 space-y-5"
            >
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Risk-Reward Language Arena
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[var(--text-primary)] tracking-tight text-balance">
                  Push your streak, trigger synergies, or bank before the hazard busts.
                </h2>
                <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                  Beat fast 14-second English turns across Scene Context, Grammar Vectors, and
                  Lexicon Roots. Pause cleanly inside Calm Windows to look up words, then decide
                  whether to bank your Coins safely or risk deeper rounds with permanent Pact Scars.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3">
                  <p className="font-bold text-slate-900 dark:text-[var(--text-primary)]">14s Active Pressure</p>
                  <p className="text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-snug">
                    Fast answers build combo multipliers & coins; misses spike Hazard Risk.
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 p-3">
                  <p className="font-bold text-emerald-950 dark:text-emerald-300">Calm Windows</p>
                  <p className="text-emerald-800 dark:text-emerald-300 mt-1 leading-snug">
                    Timer freezes between rounds so you can tap words & study grammar tips.
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 p-3">
                  <p className="font-bold text-rose-950">Scars & Synergies</p>
                  <p className="text-rose-800 dark:text-rose-300 mt-1 leading-snug">
                    Chain domains for surges and take irreversible Pacts that reshape the run.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                <div className="text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
                  <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                    {progress.gambitRunsWon ?? 0}
                  </span>{' '}
                  cashed-out runs · Best Score{' '}
                  <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                    {progress.gambitBestScore ?? 0}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenOutfitShop}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-600" />
                    <span>Cat Outfits</span>
                  </button>
                  <button
                    type="button"
                    data-start="true"
                    data-testid="gambit-start-btn"
                    onClick={handleStartNewRun}
                    className="min-h-[44px] px-6 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span>Start Meowclawy</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {run.phase === 'playing' && (
            <section
              data-testid="gambit-playing-panel"
              className={`bg-white dark:bg-[var(--surface-card)] rounded-2xl border p-3.5 sm:p-6 space-y-2.5 sm:space-y-4 transition-colors ${
                isUrgent ? 'border-rose-300' : 'border-slate-200 dark:border-[var(--border-hairline)]'
              }`}
            >
              {/* Pressure Timer Bar */}
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold mb-1">
                  <span className="text-slate-700 dark:text-[var(--text-secondary)] truncate">
                    {run.currentChallenge.domainLabel} · {run.currentChallenge.level}
                  </span>
                  <span
                    data-testid="gambit-turn-timer"
                    className={`tabular-nums font-bold shrink-0 ${
                      isLookupPopoverOpen
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : isUrgent
                          ? 'text-rose-600'
                          : 'text-slate-900 dark:text-[var(--text-primary)]'
                    }`}
                  >
                    {isLookupPopoverOpen
                      ? `Paused (Word Lookup · ${run.turnRemainingSec.toFixed(1)}s)`
                      : `${run.turnRemainingSec.toFixed(1)}s left`}
                  </span>
                </div>
                <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-100 dark:bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      isLookupPopoverOpen
                        ? 'bg-emerald-500'
                        : isUrgent
                          ? 'bg-rose-500'
                          : 'bg-amber-500'
                    }`}
                    style={{ width: `${timerPercent}%` }}
                  />
                </div>
              </div>

              {/* Last Turn Feedback Toast */}
              {run.lastTurnFeedback && (
                <div
                  data-testid="gambit-turn-feedback"
                  className={`rounded-xl px-3 py-2 border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    run.lastTurnFeedback.isCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-950'
                  }`}
                >
                  <div className="font-semibold">
                    {run.lastTurnFeedback.isCorrect ? (
                      <span>
                        +{run.lastTurnFeedback.coinsDelta} Coins · +{run.lastTurnFeedback.xpDelta}{' '}
                        XP
                        {run.lastTurnFeedback.speedBonusTriggered ? ' · Fast Strike!' : ''}
                      </span>
                    ) : (
                      <span>
                        {run.lastTurnFeedback.timedOut ? 'Time expired!' : 'Miss!'} Answer was "
                        {run.lastTurnFeedback.correctAnswer}" (+{run.lastTurnFeedback.hazardDelta}%
                        Hazard)
                      </span>
                    )}
                  </div>
                  {run.lastTurnFeedback.triggeredSynergies.length > 0 && (
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {run.lastTurnFeedback.triggeredSynergies
                          .map((id) => GAMBIT_SYNERGY_CATALOG[id].title)
                          .join(' + ')}
                      </span>
                    </span>
                  )}
                </div>
              )}

              {/* Challenge Question & Click-to-Lookup Sentence */}
              <div className="space-y-2 sm:space-y-3">
                <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                  {run.currentChallenge.prompt}
                </h2>

                <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2 sm:px-3.5 sm:py-3 flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="hidden sm:block text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] mb-1">
                      Scene Sentence (click any word to pause & look up)
                    </p>
                    <InteractiveText
                      as="p"
                      text={run.currentChallenge.sentenceEn}
                      sentenceEn={run.currentChallenge.sentenceEn}
                      sentenceRu={run.currentChallenge.sentenceRu}
                      highlightTerms={run.currentChallenge.highlightTerms}
                      track={progress.track}
                      onSpeak={onSpeak}
                      onMeow={() => onMeow('curious')}
                      className="text-sm sm:text-base font-medium text-slate-900 dark:text-[var(--text-primary)] leading-snug sm:leading-relaxed"
                    />
                    {progress.showRussian && (
                      <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1">
                        {run.currentChallenge.sentenceRu}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeak(run.currentChallenge.sentenceEn)}
                    aria-label="Hear sentence aloud"
                    className="min-h-[40px] min-w-[40px] sm:min-h-[38px] sm:min-w-[38px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Hint Clue OR Sealed Notice if Silent Scholar Scar is active */}
                {run.hintsDisabled ? (
                  <p
                    data-testid="gambit-hints-sealed"
                    className="text-xs font-medium text-rose-700 dark:text-rose-300"
                  >
                    Silent Scholar Scar active: Pre-answer hints are permanently sealed.
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-snug">
                    <span className="font-semibold text-slate-700 dark:text-[var(--text-secondary)]">Clue:</span>{' '}
                    {run.currentChallenge.hint}
                  </p>
                )}
              </div>

              {/* 4 Answer Choices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 pt-0.5">
                {run.currentChallenge.options.map((opt, idx) => (
                  <button
                    key={`${run.currentChallenge.id}-${opt}`}
                    type="button"
                    data-testid={`gambit-option-${idx}`}
                    onClick={() => handleSelectOption(opt)}
                    className="min-h-[44px] sm:min-h-[48px] px-3 py-2 sm:px-3.5 sm:py-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-slate-900 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-left flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                      {opt}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* CALM WINDOW: Timer completely stops so user inspects words & catches breath */}
          {isCalm && (
            <section
              data-testid="gambit-calm-window"
              className="bg-emerald-50 dark:bg-emerald-950/45 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Calm Window · Timer Stopped
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-emerald-950 dark:text-emerald-300 mt-0.5">
                    Round {run.round} Cleared — Catch Your Breath
                  </h2>
                </div>
                {run.calmBonusClaimedThisRound && (
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-3 py-1.5 tabular-nums">
                    Silent Scholar +15 XP
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)]">
                    Tap any underlined word below to inspect definitions with zero timer pressure
                  </p>
                  <button
                    type="button"
                    onClick={() => onSpeak(run.calmSentenceEn)}
                    aria-label="Speak Calm Window sentence"
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <InteractiveText
                  as="p"
                  text={run.calmSentenceEn}
                  sentenceEn={run.calmSentenceEn}
                  sentenceRu={run.calmSentenceRu}
                  highlightTerms={run.calmHighlightTerms}
                  track={progress.track}
                  onSpeak={onSpeak}
                  onMeow={() => onMeow('happy')}
                  className="text-base sm:text-lg font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-relaxed"
                />
                {progress.showRussian && (
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">{run.calmSentenceRu}</p>
                )}
                <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-300 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] leading-relaxed">
                  <span className="font-bold">Grammar & Lexicon Takeaway:</span> {run.calmTip}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-emerald-900 dark:text-emerald-300 tabular-nums">
                  Current Pot at Stake:{' '}
                  <span className="font-bold">
                    {run.unbankedCoins} Coins · {run.unbankedXp} XP
                  </span>
                </p>
                <button
                  type="button"
                  data-testid="gambit-proceed-decision-btn"
                  onClick={handleProceedDecision}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Decide Stakes</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {/* HONEST RISK DECISION: Bank & Cash Out vs Push Your Luck */}
          {run.phase === 'decision' && (
            <section
              data-testid="gambit-decision-panel"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-6 space-y-5"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Honest Risk Point · End of Round {run.round}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 text-balance">
                  Lock your pot now, or push into Round {run.round + 1} for bigger multipliers?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                  If you bust later at 100% Hazard, you lose this run's unbanked pot — your prior
                  account Coins and XP stay completely safe.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  data-testid="gambit-bank-btn"
                  onClick={handleCashOut}
                  className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 p-4 text-left flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Safe Lock-In</span>
                    </div>
                    <p className="font-display text-lg font-bold text-emerald-950 dark:text-emerald-300">
                      Bank & Cash Out
                    </p>
                    <p className="text-xs text-emerald-900 dark:text-emerald-300 leading-relaxed">
                      Secure +{run.unbankedCoins} Coins and +{run.unbankedXp} XP into your account
                      right now and finish the run safely.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1">
                    <span>Claim Safe Payout</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="gambit-push-btn"
                  onClick={handlePushLuck}
                  className="rounded-2xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 p-4 text-left flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      <Flame className="w-4 h-4" />
                      <span>Escalate Stakes</span>
                    </div>
                    <p className="font-display text-lg font-bold text-amber-950 dark:text-amber-300">
                      Push Your Luck
                    </p>
                    <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
                      Advance to Round {run.round + 1} with +0.35x Multiplier boost and accept an
                      irreversible Pact Scar. Current pot stays at risk!
                    </p>
                  </div>
                  <span className="text-xs font-bold text-amber-950 dark:text-amber-300 inline-flex items-center gap-1">
                    <span>Risk Pot & Continue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* IRREVERSIBLE TRADE-OFF WITH A SCAR */}
          {run.phase === 'scar-offer' && run.offeredScarChoices && (
            <section
              data-testid="gambit-scar-offer-panel"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-rose-200 dark:border-rose-800/70 p-5 sm:p-6 space-y-4"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Irreversible Build Shift · Trade-Off with a Scar
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 text-balance">
                  Choose 1 Pact Scar to unlock Round {run.round + 1}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                  Every pact grants major payout power but permanently alters the rules, audio, and
                  3D arena for the rest of this run.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {run.offeredScarChoices.map((scarId) => {
                  const scar = GAMBIT_SCAR_CATALOG[scarId];
                  return (
                    <button
                      key={scarId}
                      type="button"
                      data-testid={`gambit-scar-choice-${scarId}`}
                      onClick={() => handleAcceptScar(scarId)}
                      className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-rose-500 bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-rose-50 dark:hover:bg-rose-950/55 p-4 text-left flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-2">
                        <p className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                          {scar.title}
                        </p>
                        <div className="space-y-1 text-xs">
                          <p className="text-emerald-800 dark:text-emerald-300 font-semibold">
                            Gift: {scar.gainLabel}
                          </p>
                          <p className="text-rose-800 dark:text-rose-300 font-semibold">
                            Scar: {scar.scarLabel}
                          </p>
                          <p className="text-slate-600 dark:text-[var(--text-muted)]">
                            Arena: {scar.worldEffectLabel}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1">
                        <span>Seal Pact Forever</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* PAUSED OVERLAY CARD */}
          {run.phase === 'paused' && (
            <section
              data-testid="gambit-paused-panel"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-6 space-y-4 text-center"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
                Run Paused
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Take a moment — your streak & pot are waiting.
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  data-testid="gambit-resume-btn"
                  onClick={handleTogglePause}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>Resume Run</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartNewRun}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Run</span>
                </button>
              </div>
            </section>
          )}

          {/* GAME OVER / CASHOUT SUMMARY */}
          {run.phase === 'gameover' && (
            <section
              data-testid="gambit-gameover-panel"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-7 space-y-5"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    run.endReason === 'busted'
                      ? 'bg-rose-100 dark:bg-rose-900/45 text-rose-700 dark:text-rose-300'
                      : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {run.endReason === 'busted' ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p
                    className={`text-xs font-bold uppercase tracking-wider ${
                      run.endReason === 'busted' ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {run.endReason === 'grand-victory'
                      ? 'Grand Gambit Victory!'
                      : run.endReason === 'cashed-out'
                        ? 'Banked & Secured'
                        : 'Hazard Bust (100%)'}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
                    {run.endReason === 'busted'
                      ? 'Unbanked pot lost — prior account balance safe!'
                      : `Banked +${payoutReceipt?.awardedCoins ?? run.finalBankedCoins} Coins & +${
                          payoutReceipt?.awardedXp ?? run.finalBankedXp
                        } XP!`}
                  </h2>
                  {payoutReceipt && payoutReceipt.dailyGoalCoinsAwarded > 0 && (
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mt-1">
                      Includes +{payoutReceipt.dailyGoalCoinsAwarded} Daily Goal Coin Bonus!
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">Turns Won</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                    {run.correctCount}/{run.totalTurnsAnswered}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">Best Combo</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                    {run.bestCombo}x
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">Synergies</p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                    {run.synergyTriggerCount}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">Pact Scars</p>
                  <p className="text-lg font-bold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5">
                    {run.appliedScars.length}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={onOpenOutfitShop}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-4 h-4 text-amber-600" />
                  <span>Spend Coins in Shop</span>
                </button>
                <button
                  type="button"
                  data-testid="gambit-play-again-btn"
                  onClick={handleStartNewRun}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Another Run</span>
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Block C: Active Synergies & Scars Reference (Collapsible on <lg, visible on lg+) */}
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-2 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-2.5">
          <button
            type="button"
            data-testid="gambit-synergies-toggle"
            onClick={() => setSynergiesExpanded((v) => !v)}
            aria-expanded={synergiesExpanded}
            className="w-full lg:pointer-events-none min-h-[40px] lg:min-h-0 flex items-center justify-between gap-2 text-left"
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
                Tactic Synergies ({run.activeSynergies.length}/4 triggered)
              </span>
              {run.appliedScars.length > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  {run.appliedScars.length} Scar{run.appliedScars.length === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] shrink-0 lg:hidden transition-transform ${
                synergiesExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div className={`${synergiesExpanded ? 'block' : 'hidden lg:block'} space-y-2.5`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {SYNERGY_ORDER.map((synId) => {
                const def = GAMBIT_SYNERGY_CATALOG[synId];
                const hit = run.activeSynergies.includes(synId);
                return (
                  <div
                    key={synId}
                    className={`rounded-xl px-2.5 py-2 border text-left transition-colors ${
                      hit
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold">{def.title}</span>
                      {hit && <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </div>
                    <p className="text-[11px] leading-snug mt-0.5 opacity-90">
                      {def.rewardSummary}
                    </p>
                  </div>
                );
              })}
            </div>

            {run.appliedScars.length > 0 && (
              <div className="pt-1.5 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 mb-1.5">
                  Permanent Pact Scars ({run.appliedScars.length})
                </p>
                <div className="space-y-1.5">
                  {run.appliedScars.map((scarId) => {
                    const scar = GAMBIT_SCAR_CATALOG[scarId];
                    return (
                      <div
                        key={scarId}
                        data-testid={`active-scar-${scarId}`}
                        className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 px-2.5 py-2 text-xs text-rose-950"
                      >
                        <p className="font-bold">{scar.title}</p>
                        <p className="text-[11px] text-rose-800 dark:text-rose-300 mt-0.5">
                          {scar.gainLabel} · Scar: {scar.scarLabel}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
