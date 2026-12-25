import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Columns2,
  Flame,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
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
  stopSpeaking,
} from '../audio/soundEffects';
import { useWordLookup } from '../context/WordLookupContext';
import {
  acceptGambitScar,
  cashOutGambitRun,
  computeVaultFillRatio,
  createInitialGambitRun,
  GAMBIT_LEVEL_FILTERS,
  GAMBIT_MAX_ROUNDS,
  GAMBIT_QUESTION_KIND_LABELS,
  GAMBIT_SCAR_CATALOG,
  GAMBIT_SYNERGY_CATALOG,
  type GambitLevelFilter,
  GambitRunState,
  GambitScarId,
  GambitSynergyId,
  getGambitHazardTier,
  inferQuestionKind,
  proceedFromCalmWindow,
  pushLuckFromDecision,
  resolveGambitEscapeAction,
  submitGambitAnswer,
  tickGambitTimer,
  togglePauseGambitRun,
} from '../engine/catGambitEngine';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { QUIET_BOTTOM_SHEET_PRESET, QUIET_PANEL_PRESET } from '../engine/quietMotion';
import { CatGambitStage } from '../three/CatGambitStage';
import type { UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

export interface MeowclawyFullscreenShellProps {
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
  onRecordMistake?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
  onBackToGames: () => void;
  onExitFullscreen: () => void;
}

const SYNERGY_ORDER: GambitSynergyId[] = [
  'spatial-echo',
  'lexicon-chain',
  'precision-trifecta',
  'cool-pressure',
];

export const MeowclawyFullscreenShell: React.FC<MeowclawyFullscreenShellProps> = ({
  progress,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onRecordRunFinish,
  onRecordMistake,
  onBackToGames,
  onExitFullscreen,
}) => {
  const lookupCtx = useWordLookup();
  const isLookupPopoverOpen = Boolean(lookupCtx?.activeLookup);

  const [layoutMode, setLayoutMode] = useState<'immersion' | 'split'>('immersion');
  const [seedCounter, setSeedCounter] = useState(1);
  const [levelFilter, setLevelFilter] = useState<GambitLevelFilter>('ALL');
  const [run, setRun] = useState<GambitRunState>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    let initialSeed = 1;
    if (typeof window !== 'undefined') {
      try {
        initialSeed = Math.max(
          1,
          Number(window.localStorage?.getItem('meowclawy_seed_nonce') ?? 0) + 1
        );
      } catch {
        initialSeed = 1;
      }
    }
    return createInitialGambitRun({ startImmediately: autostart, seed: initialSeed, levelFilter: 'ALL' });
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
  const [runHistory, setRunHistory] = useState<
    Array<{
      turn: number;
      promptKind: string;
      correct: boolean;
      coinsDelta: number;
      synergies: GambitSynergyId[];
    }>
  >([]);

  const recordedEndKeyRef = useRef<string | null>(null);
  const recordedMistakeTurnRef = useRef<string | null>(null);
  const lastWholeSecRef = useRef<number>(Math.ceil(run.turnRemainingSec));
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );
  const activePersona = progress.activeCatPersona ?? 'classic';
  const hasBloodMoon = run.appliedScars.includes('blood-moon');
  const hasSilentScholar = run.appliedScars.includes('silent-scholar');
  const isScarredPitch = hasBloodMoon || hasSilentScholar;
  const hazardTier = getGambitHazardTier(run.hazardMeter);
  const vaultFillRatio = computeVaultFillRatio(run.unbankedCoins, run.round);
  const activeQuestionKind = inferQuestionKind(run.currentChallenge);

  // Sync body state attribute for accessibility/diagnostics and clear cleanly on unmount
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

  // Persist account rewards exactly once when run reaches gameover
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
    run.phase,
    run.endReason,
    run.totalTurnsAnswered,
    run.finalBankedCoins,
    run.finalBankedXp,
    run.bestCombo,
    run.correctCount,
    seedCounter,
    onRecordRunFinish,
    localSoundEnabled,
  ]);

  // Enqueue missed/timed-out Gambit turns into Stumble Deck once per answered turn
  useEffect(() => {
    const fb = run.lastTurnFeedback;
    if (!fb || fb.isCorrect || run.totalTurnsAnswered <= 0 || !onRecordMistake) return;
    const turnKey = `${seedCounter}:${run.totalTurnsAnswered}`;
    if (recordedMistakeTurnRef.current === turnKey) return;
    recordedMistakeTurnRef.current = turnKey;
    const challengeId = fb.challengeId ?? `turn-${run.totalTurnsAnswered}`;
    onRecordMistake({
      id: `game:gambit:${challengeId}`,
      lessonId: 'meowclawy',
      exerciseId: challengeId,
      reviewTag: fb.reviewTag ?? 'grammar',
      prompt: fb.prompt ?? fb.correctAnswer,
      correctAnswer: fb.correctAnswer,
    });
  }, [run.lastTurnFeedback, run.totalTurnsAnswered, seedCounter, onRecordMistake]);

  // Timer tick pauses during lookup popover, Calm Window, Pause, and hidden browser tab
  useEffect(() => {
    if (run.phase !== 'playing' || isLookupPopoverOpen) return;
    let lastTs = performance.now();
    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = performance.now();
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.25, (now - lastTs) / 1000);
      lastTs = now;
      setRun((prev) => tickGambitTimer(prev, dt));
    }, 100);
    return () => window.clearInterval(interval);
  }, [run.phase, isLookupPopoverOpen]);

  // Whole-second urgent audio tick cue with scarred pitch shift
  useEffect(() => {
    if (run.phase !== 'playing') {
      lastWholeSecRef.current = Math.ceil(run.turnRemainingSec);
      return;
    }
    const sec = Math.ceil(run.turnRemainingSec);
    if (sec < lastWholeSecRef.current && sec > 0) {
      const urgent = sec <= 4;
      playGambitTick(localSoundEnabled, urgent, isScarredPitch);
    }
    lastWholeSecRef.current = sec;
  }, [run.turnRemainingSec, run.phase, localSoundEnabled, isScarredPitch]);

  // Sync cleanly when browser exits fullscreen and stop active speech on unmount
  useEffect(() => {
    const onFullscreenChange = () => {
      if (typeof document !== 'undefined' && !document.fullscreenElement) {
        stopSpeaking();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      stopSpeaking();
    };
  }, []);

  const startNewRun = useCallback(() => {
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage?.setItem('meowclawy_seed_nonce', String(nextSeed));
      } catch {
        // Ignore storage errors in private browsing
      }
    }
    setPayoutReceipt(null);
    setRunHistory([]);
    recordedEndKeyRef.current = null;
    recordedMistakeTurnRef.current = null;
    const nextRun = createInitialGambitRun({
      startImmediately: true,
      seed: nextSeed,
      levelFilter,
    });
    setRun(nextRun);
    lastWholeSecRef.current = Math.ceil(nextRun.turnRemainingSec);
    setStageReactionType('happy');
    setStageReactionNonce((n) => n + 1);
    playCatMeow(localSoundEnabled, 'happy');
  }, [seedCounter, localSoundEnabled, levelFilter]);

  const handleSelectLevelFilter = useCallback(
    (nextFilter: GambitLevelFilter) => {
      setLevelFilter(nextFilter);
      setRun((prev) =>
        prev.phase === 'title'
          ? createInitialGambitRun({
              startImmediately: false,
              seed: prev.seed,
              levelFilter: nextFilter,
            })
          : prev
      );
    },
    []
  );

  const handleSelectOption = useCallback(
    (option: string) => {
      setRun((prev) => {
        if (prev.phase !== 'playing') return prev;
        const kindLabel = GAMBIT_QUESTION_KIND_LABELS[inferQuestionKind(prev.currentChallenge)];
        const next = submitGambitAnswer(prev, option);
        const fb = next.lastTurnFeedback;
        if (fb) {
          setRunHistory((h) => [
            {
              turn: next.totalTurnsAnswered,
              promptKind: kindLabel,
              correct: fb.isCorrect,
              coinsDelta: fb.coinsDelta,
              synergies: fb.triggeredSynergies,
            },
            ...h.slice(0, 11),
          ]);
          if (fb.isCorrect) {
            if (fb.triggeredSynergies.length > 0) {
              playGambitSynergy(localSoundEnabled, isScarredPitch);
              setStageReactionType('synergy');
            } else {
              playCorrectSound(localSoundEnabled);
              setStageReactionType('happy');
            }
          } else {
            playWrongSound(localSoundEnabled);
            setStageReactionType('oops');
          }
          setStageReactionNonce((n) => n + 1);
        }
        return next;
      });
    },
    [localSoundEnabled, isScarredPitch]
  );

  const handleProceedFromCalm = useCallback(() => {
    setRun((prev) => proceedFromCalmWindow(prev));
  }, []);

  const handleCashOut = useCallback(() => {
    setRun((prev) => cashOutGambitRun(prev));
  }, []);

  const handlePushLuck = useCallback(() => {
    setRun((prev) => pushLuckFromDecision(prev));
    setStageReactionType('synergy');
    setStageReactionNonce((n) => n + 1);
  }, []);

  const handleAcceptScar = useCallback(
    (scarId: GambitScarId) => {
      setRun((prev) => acceptGambitScar(prev, scarId));
      playGambitScarPact(localSoundEnabled);
      setStageReactionType('scar');
      setStageReactionNonce((n) => n + 1);
    },
    [localSoundEnabled]
  );

  const handleTogglePause = useCallback(() => {
    setRun((prev) => togglePauseGambitRun(prev));
  }, []);

  const handleExit = useCallback(() => {
    stopSpeaking();
    onExitFullscreen();
  }, [onExitFullscreen]);

  // Keyboard shortcuts: Escape cascade, 1-4 answer tokens, P pause, M mute, Enter/Space start
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        const action = resolveGambitEscapeAction({
          lookupOpen: isLookupPopoverOpen,
          phase: run.phase,
          isSplit: layoutMode === 'split',
        });
        if (action === 'noop') return;
        e.preventDefault();
        if (action === 'close-split') {
          setLayoutMode('immersion');
        } else if (action === 'resume-or-pause') {
          handleTogglePause();
        } else {
          handleExit();
        }
        return;
      }

      if (inInput) return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setLocalSoundEnabled((v) => !v);
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleTogglePause();
        return;
      }
      if (run.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewRun();
        return;
      }
      if (run.phase === 'playing' && !isLookupPopoverOpen) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && run.currentChallenge.options[idx]) {
          e.preventDefault();
          handleSelectOption(run.currentChallenge.options[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isLookupPopoverOpen,
    run.phase,
    run.currentChallenge.options,
    layoutMode,
    handleTogglePause,
    handleExit,
    startNewRun,
    handleSelectOption,
  ]);

  const timerRatio =
    run.turnDurationSec > 0
      ? Math.max(0, Math.min(1, run.turnRemainingSec / run.turnDurationSec))
      : 0;
  const displayedPotCoins =
    run.phase === 'gameover' ? run.finalBankedCoins : run.unbankedCoins;
  const displayedPotXp =
    run.phase === 'gameover' ? run.finalBankedXp : run.unbankedXp;

  const isCriticalHazard = hazardTier === 'critical';
  const isElevatedHazard = hazardTier === 'elevated';

  const splitLedgerPanel = (
    <div
      data-testid="meowclawy-split-panel"
      className="h-full overflow-y-auto overscroll-contain bg-[var(--surface-card)] border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] p-4 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-black text-[var(--text-primary)] tracking-tight">
            Run Ledger & Vault
          </h2>
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            Live odds, synergies, and permanent Pact Scars
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-extrabold text-amber-800 dark:text-amber-300">
            <Coins className="w-3.5 h-3.5" />
            {displayedPotCoins}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
            {displayedPotXp} XP
          </span>
        </div>
      </div>

      {/* Vault Fill Meter */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] p-3 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--text-secondary)]">3D Safe Vault Fill</span>
          <span className="tabular-nums text-amber-700 dark:text-amber-300">
            {Math.round(vaultFillRatio * 100)}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-300"
            style={{ width: `${Math.round(vaultFillRatio * 100)}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
          <div className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Combo
            </div>
            <div className="text-xs font-black tabular-nums text-[var(--text-primary)]">
              {run.combo} (best {run.bestCombo})
            </div>
          </div>
          <div className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Accuracy
            </div>
            <div className="text-xs font-black tabular-nums text-[var(--text-primary)]">
              {run.totalTurnsAnswered > 0
                ? `${Math.round((run.correctCount / run.totalTurnsAnswered) * 100)}%`
                : '—'}
            </div>
          </div>
          <div className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Floor
            </div>
            <div className="text-xs font-black tabular-nums text-[var(--text-primary)]">
              {run.hazardFloor}%
            </div>
          </div>
        </div>
      </div>

      {/* Active Pact Scars */}
      <div className="space-y-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Active Pact Scars ({run.appliedScars.length})
        </div>
        {run.appliedScars.length === 0 ? (
          <p className="text-xs font-medium text-[var(--text-muted)] rounded-xl border border-dashed border-[var(--border-hairline)] p-3">
            Clear Round 1 and choose Push Your Luck to unlock irreversible high-risk Pacts.
          </p>
        ) : (
          <div className="space-y-2">
            {run.appliedScars.map((scarId) => {
              const scar = GAMBIT_SCAR_CATALOG[scarId];
              return (
                <div
                  key={scarId}
                  className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/35 p-2.5 space-y-1"
                >
                  <div className="text-xs font-black text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" />
                    {scar.title}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    + {scar.gainLabel}
                  </div>
                  <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    − {scar.scarLabel}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Synergy Catalog */}
      <div className="space-y-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Synergy Matrix
        </div>
        <div className="space-y-1.5">
          {SYNERGY_ORDER.map((synId) => {
            const syn = GAMBIT_SYNERGY_CATALOG[synId];
            const active = run.activeSynergies.includes(synId);
            return (
              <div
                key={synId}
                className={`rounded-xl border p-2.5 transition-colors ${
                  active
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-sunken)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[var(--text-primary)]">
                    {syn.title}
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{syn.rule}</p>
                <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                  {syn.rewardSummary}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Turn History */}
      {runHistory.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
            Recent Moves
          </div>
          <div className="space-y-1">
            {runHistory.map((item) => (
              <div
                key={item.turn}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-sunken)] px-2.5 py-1.5 text-[11px]"
              >
                <span className="font-bold text-[var(--text-primary)] truncate">
                  #{item.turn} · {item.promptKind}
                </span>
                <span
                  className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums font-extrabold ${
                    item.correct
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {item.correct ? `+${item.coinsDelta}` : 'Miss'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      data-testid="meowclawy-fullscreen-shell"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--stage-backdrop)] text-[var(--text-primary)] overflow-hidden"
    >
      {/* Top Shell Bar */}
      <header
        data-testid="active-mode-topbar"
        className="shrink-0 z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[var(--surface-card)] border-b border-[var(--border-hairline)]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:bg-[var(--surface-elevated)] text-xs font-extrabold text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <span className="text-sm font-black tracking-tight truncate hidden sm:inline">
            Meowclawy
          </span>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onBackToGames();
            }}
            className="hidden md:inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            Games
          </button>
        </div>

        {/* Live Telemetry Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-black text-amber-800 dark:text-amber-200">
            <Coins className="w-3.5 h-3.5" />
            {displayedPotCoins}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-black text-emerald-800 dark:text-emerald-200">
            <Zap className="w-3.5 h-3.5" />
            {run.multiplier.toFixed(2)}x
          </span>
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg border text-xs font-black ${
              isCriticalHazard
                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                : isElevatedHazard
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                  : 'bg-[var(--surface-sunken)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {Math.round(run.hazardMeter)}%
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-hairline)] text-xs font-extrabold text-[var(--text-secondary)]">
            R{run.round}/{GAMBIT_MAX_ROUNDS}
          </span>
          {run.appliedScars.length > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-extrabold text-rose-700 dark:text-rose-300">
              <Flame className="w-3.5 h-3.5" />
              {run.appliedScars.length}
            </span>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLocalSoundEnabled((v) => !v)}
            aria-label={localSoundEnabled ? 'Mute' : 'Sound'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
          >
            {localSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            data-testid="meowclawy-split-toggle"
            onClick={() => setLayoutMode((m) => (m === 'split' ? 'immersion' : 'split'))}
            aria-pressed={layoutMode === 'split'}
            className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition-colors ${
              layoutMode === 'split'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            {layoutMode === 'split' ? 'Arena' : 'Split'}
          </button>
          <button
            type="button"
            data-testid="active-mode-exit-btn"
            onClick={handleExit}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-extrabold text-[var(--text-primary)] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </header>

      {/* Main Content Grid — Single Persistent CatGambitStage across Immersion & Split */}
      <div
        className={`flex-1 min-h-0 relative grid ${
          layoutMode === 'split'
            ? 'grid-cols-1 lg:grid-cols-12'
            : 'grid-cols-1'
        }`}
      >
        <div
          className={`relative min-h-0 ${
            layoutMode === 'split' ? 'lg:col-span-8 h-[46vh] lg:h-full' : 'h-full w-full'
          }`}
        >
          <CatGambitStage
            scene={run.currentChallenge.scene}
            catPersona={activePersona}
            equippedOutfits={equippedOutfits}
            professorAccessories={progress.professorAccessories}
            phase={run.phase}
            hazardMeter={run.hazardMeter}
            multiplier={run.multiplier}
            combo={run.combo}
            unbankedCoins={displayedPotCoins}
            round={run.round}
            appliedScars={run.appliedScars}
            reactionNonce={stageReactionNonce}
            reactionType={stageReactionType}
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
            hideControls
            onCatTap={() => {
              onMeow('happy');
              setStageReactionType('happy');
              setStageReactionNonce((n) => n + 1);
            }}
            className="rounded-none border-0"
          />

          {/* Compact Synergy / Feedback Toast */}
          <AnimatePresence>
            {run.lastTurnFeedback && run.phase === 'playing' && (
              <m.div
                key={`fb-${run.totalTurnsAnswered}`}
                {...QUIET_PANEL_PRESET}
                className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5"
              >
                <span
                  className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2.5 py-1 rounded-xl border text-xs font-black shadow-sm ${
                    run.lastTurnFeedback.isCorrect
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-rose-600 border-rose-500 text-white'
                  }`}
                >
                  {run.lastTurnFeedback.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />+{run.lastTurnFeedback.coinsDelta}
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />+{run.lastTurnFeedback.hazardDelta}%
                    </>
                  )}
                </span>
                {run.lastTurnFeedback.triggeredSynergies.map((synId) => (
                  <span
                    key={synId}
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1 rounded-xl bg-amber-500 border border-amber-400 text-slate-950 text-xs font-black shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {GAMBIT_SYNERGY_CATALOG[synId].title}
                  </span>
                ))}
              </m.div>
            )}
          </AnimatePresence>

          {/* Floating In-World Bottom Dock */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-2.5 sm:p-4 flex justify-center">
            <AnimatePresence mode="wait">
              {run.phase === 'title' && (
                <m.div
                  key="phase-title"
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[11px] font-black text-amber-800 dark:text-amber-300">
                        <Zap className="w-3 h-3" />
                        Slotbound Risk-Reward Arena
                      </div>
                      <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)]">
                        Meowclawy
                      </h1>
                      <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                        Build your unbanked pot in fast 10–14s turns, chain domain synergies, then bank at the vault or take a permanent Pact Scar.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="CEFR difficulty filter">
                    {GAMBIT_LEVEL_FILTERS.map((opt) => {
                      const active = levelFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`gambit-level-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => handleSelectLevelFilter(opt.id)}
                          className={`h-8 px-2.5 rounded-lg border text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                              : 'bg-[var(--surface-sunken)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums">
                        <Coins className="w-3.5 h-3.5 text-amber-500" />
                        Best {progress.gambitBestScore ?? 0}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">
                        Runs {progress.gambitRunsCompleted ?? 0}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="gambit-start-btn"
                      onClick={startNewRun}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black shadow-sm transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Play
                    </button>
                  </div>
                </m.div>
              )}

              {run.phase === 'playing' && (
                <m.div
                  key={`phase-play-${run.challengeIndex}-${run.round}`}
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-3 sm:p-4 space-y-2.5"
                >
                  {/* Meta Header + Timer Bar */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-hairline)] text-[11px] font-black text-[var(--text-primary)]">
                        {GAMBIT_QUESTION_KIND_LABELS[activeQuestionKind]}
                      </span>
                      <span className="inline-flex items-center whitespace-nowrap shrink-0 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                        {run.currentChallenge.level}
                      </span>
                      <span className="text-[11px] font-bold text-[var(--text-muted)] tabular-nums">
                        Turn {run.turnInRound + 1}/{run.turnsPerRound}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-black tabular-nums ${
                          timerRatio <= 0.35
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {run.turnRemainingSec.toFixed(1)}s
                      </span>
                      <button
                        type="button"
                        onClick={() => onSpeak(run.currentChallenge.sentenceEn)}
                        aria-label="Speak"
                        className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-sunken)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        aria-label="Pause"
                        className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-sunken)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Pause className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-100 ${
                        timerRatio <= 0.35
                          ? 'bg-rose-500'
                          : isScarredPitch
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.round(timerRatio * 100)}%` }}
                    />
                  </div>

                  {/* Prompt + Tap-to-Pause Interactive Sentence */}
                  <div className="space-y-1">
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                      {run.currentChallenge.prompt}
                    </p>
                    <div className="rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-hairline)] px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <InteractiveText
                        as="p"
                        text={run.currentChallenge.sentenceEn}
                        sentenceEn={run.currentChallenge.sentenceEn}
                        sentenceRu={run.currentChallenge.sentenceRu}
                        highlightTerms={run.currentChallenge.highlightTerms}
                        track={progress.track}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                        className="text-xs font-semibold text-[var(--text-primary)] leading-snug"
                      />
                      {isLookupPopoverOpen && (
                        <span className="inline-flex items-center whitespace-nowrap shrink-0 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-black">
                          Paused
                        </span>
                      )}
                    </div>
                    {!run.hintsDisabled ? (
                      <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                        Hint: {run.currentChallenge.hint}
                      </p>
                    ) : (
                      <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                        Silent Scholar Pact active — hints hidden
                      </p>
                    )}
                  </div>

                  {/* 4 Shuffled Tactile Slotbound Tokens */}
                  <div className="grid grid-cols-2 gap-2">
                    {run.currentChallenge.options.map((opt, idx) => (
                      <button
                        key={`${run.currentChallenge.id}-${opt}-${idx}`}
                        type="button"
                        data-testid={`gambit-option-${idx}`}
                        onClick={() => handleSelectOption(opt)}
                        className="group flex items-center gap-2 text-left px-3 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-400 active:scale-[0.99] transition-all"
                      >
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[10px] font-black text-[var(--text-muted)] group-hover:text-emerald-700 shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] leading-tight truncate">
                          {opt}
                        </span>
                      </button>
                    ))}
                  </div>
                </m.div>
              )}

              {run.phase === 'calm-window' && (
                <m.div
                  key="phase-calm"
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-xl rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-[var(--surface-card)] shadow-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-black text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="w-4 h-4" />
                      Calm Window · Timer Paused
                    </span>
                    <span className="text-[11px] font-bold text-[var(--text-muted)] tabular-nums">
                      Round {run.round} cleared
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] p-3 space-y-1.5">
                    <div className="text-sm font-extrabold text-[var(--text-primary)] leading-relaxed">
                      <InteractiveText
                        text={run.calmSentenceEn}
                        highlightTerms={run.calmHighlightTerms}
                      />
                    </div>
                    {progress.showRussian && (
                      <p className="text-xs text-[var(--text-muted)]">{run.calmSentenceRu}</p>
                    )}
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {run.calmTip}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleCashOut}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 text-xs font-black"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      Bank
                    </button>
                    <button
                      type="button"
                      onClick={handleProceedFromCalm}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                    >
                      Next
                    </button>
                  </div>
                </m.div>
              )}

              {run.phase === 'decision' && (
                <m.div
                  key="phase-decision"
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 space-y-3"
                >
                  <div className="text-center space-y-0.5">
                    <h2 className="text-base font-black text-[var(--text-primary)]">
                      Vault Decision
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Lock your pot safely or escalate into Round {run.round + 1}.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid="gambit-cashout-btn"
                      onClick={handleCashOut}
                      className="rounded-xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100/80 p-3.5 text-left space-y-1 transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-sm font-black text-amber-800 dark:text-amber-200">
                        <Coins className="w-4 h-4" />
                        Cash Out
                      </div>
                      <p className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                        Bank +{run.unbankedCoins} Coins & +{run.unbankedXp} XP
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">Zero risk of losing pot.</p>
                    </button>
                    <button
                      type="button"
                      data-testid="gambit-push-btn"
                      onClick={handlePushLuck}
                      className="rounded-xl border-2 border-emerald-400 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100/80 p-3.5 text-left space-y-1 transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-sm font-black text-emerald-800 dark:text-emerald-200">
                        <Flame className="w-4 h-4" />
                        Push Luck
                      </div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        +0.35x Mult · Round {run.round + 1}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        +8% Hazard · Possible irreversible Pact Scar.
                      </p>
                    </button>
                  </div>
                </m.div>
              )}

              {run.phase === 'scar-offer' && run.offeredScarChoices && (
                <m.div
                  key="phase-scar"
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-rose-300 dark:border-rose-800 bg-[var(--surface-card)] shadow-xl p-4 space-y-3"
                >
                  <div className="text-center space-y-0.5">
                    <h2 className="text-base font-black text-rose-700 dark:text-rose-300">
                      Choose a Permanent Pact Scar
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Lasts for the rest of this run and transforms the 3D arena.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {run.offeredScarChoices.map((scarId) => {
                      const scar = GAMBIT_SCAR_CATALOG[scarId];
                      return (
                        <button
                          key={scarId}
                          type="button"
                          data-testid={`gambit-scar-${scarId}`}
                          onClick={() => handleAcceptScar(scarId)}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:border-rose-400 p-3 text-left space-y-1 transition-colors"
                        >
                          <div className="text-sm font-black text-[var(--text-primary)] flex items-center gap-1.5">
                            <Flame className="w-4 h-4 text-rose-500" />
                            {scar.title}
                          </div>
                          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            + {scar.gainLabel}
                          </div>
                          <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                            − {scar.scarLabel}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {scar.worldEffectLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </m.div>
              )}

              {run.phase === 'paused' && (
                <m.div
                  key="phase-paused"
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 text-center space-y-3"
                >
                  <h2 className="text-base font-black text-[var(--text-primary)]">Paused</h2>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">
                    Unbanked pot safe at {run.unbankedCoins} Coins · {run.unbankedXp} XP
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={handleExit}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-xs font-black"
                    >
                      Exit
                    </button>
                  </div>
                </m.div>
              )}

              {run.phase === 'gameover' && (
                <m.div
                  key="phase-gameover"
                  {...QUIET_BOTTOM_SHEET_PRESET}
                  className="pointer-events-auto w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 sm:p-5 text-center space-y-3"
                >
                  <h2 className="text-lg font-black text-[var(--text-primary)]">
                    {run.endReason === 'grand-victory'
                      ? 'Grand Victory'
                      : run.endReason === 'cashed-out'
                        ? 'Pot Banked'
                        : 'Busted'}
                  </h2>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] py-2">
                      <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        Coins
                      </div>
                      <div className="text-sm font-black tabular-nums text-amber-700 dark:text-amber-300">
                        +{payoutReceipt?.awardedCoins ?? run.finalBankedCoins}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] py-2">
                      <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        XP
                      </div>
                      <div className="text-sm font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                        +{payoutReceipt?.awardedXp ?? run.finalBankedXp}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] py-2">
                      <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        Best
                      </div>
                      <div className="text-sm font-black tabular-nums text-[var(--text-primary)]">
                        {run.bestCombo}x
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="gambit-replay-btn"
                      onClick={startNewRun}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Replay
                    </button>
                    <button
                      type="button"
                      onClick={onOpenOutfitShop}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 text-xs font-black"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Shop
                    </button>
                    <button
                      type="button"
                      onClick={handleExit}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-xs font-black"
                    >
                      Exit
                    </button>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Optional Zero-WebGL Split Ledger Panel */}
        {layoutMode === 'split' && (
          <div className="lg:col-span-4 min-h-0 h-[46vh] lg:h-full">{splitLedgerPanel}</div>
        )}
      </div>
    </div>
  );
};
