import React, { useEffect } from 'react';
import { Check, Compass, Volume2, X, Coins, Sparkles } from 'lucide-react';
import {
  LOST_COMPASS_FOLLOW_TRAIL_OFFSETS,
  LOST_COMPASS_REWARD_COINS,
  LOST_COMPASS_REWARD_XP,
  LOST_COMPASS_STEPS,
  type LostCompassQuestState,
  type LostCompassStepId,
} from '../engine/lostCompassQuestEngine';
import type { IslandPuzzleSpec } from '../engine/meowlandPuzzlesEngine';
import { neuralTts } from '../audio/neuralTtsService';

interface LostCompassQuestModalProps {
  open: boolean;
  questState: LostCompassQuestState;
  showCompassJournal?: boolean;
  activePuzzle?: IslandPuzzleSpec | null;
  puzzleSolved?: boolean;
  onSpeak?: (text: string) => void;
  onClose: () => void;
}

const PHASE_COPY: Record<
  LostCompassQuestState['phase'],
  { badge: string; verb: string; hint: string; audio: string }
> = {
  IDLE: {
    badge: 'Ready',
    verb: 'START',
    hint: 'Walk north to the brass compass stump on the cliff terrace.',
    audio: 'Walk north to the brass compass stump.',
  },
  FOLLOW_ACTIVE: {
    badge: 'Step 1/3',
    verb: 'FOLLOW',
    hint: 'Follow the glowing stepping stones across the rope bridge.',
    audio: 'Follow the stones.',
  },
  PUSH_ACTIVE: {
    badge: 'Step 2/3',
    verb: 'PUSH',
    hint: 'Step onto the glowing amber plate beside the temple arch.',
    audio: 'Push the glowing stone plate beside the temple arch.',
  },
  OPEN_ACTIVE: {
    badge: 'Step 3/3',
    verb: 'OPEN',
    hint: 'Pass through the open gate and walk to the brass chest.',
    audio: 'Open the brass chest inside the courtyard.',
  },
  REWARD_REVEAL: {
    badge: 'Revealed',
    verb: 'REWARD',
    hint: 'Golden Fish rising from the sanctuary chest!',
    audio: 'Golden fish discovered!',
  },
  COMPLETED: {
    badge: 'Done',
    verb: 'COMPLETE',
    hint: 'The Lost Compass sanctuary trial is complete.',
    audio: 'The Lost Compass trial is complete.',
  },
};

function resolveActiveStepId(state: LostCompassQuestState): LostCompassStepId | null {
  if (state.phase === 'IDLE' || state.phase === 'FOLLOW_ACTIVE') return 'follow';
  if (state.phase === 'PUSH_ACTIVE') return 'push';
  if (state.phase === 'OPEN_ACTIVE') return 'open';
  return null;
}

export const LostCompassQuestModal: React.FC<LostCompassQuestModalProps> = ({
  open,
  questState,
  showCompassJournal = true,
  activePuzzle = null,
  puzzleSolved = false,
  onSpeak,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  if (!showCompassJournal && !activePuzzle) return null;

  const copy = PHASE_COPY[questState.phase] ?? PHASE_COPY.IDLE;
  const activeStepId = resolveActiveStepId(questState);
  const totalStones = LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length;
  const allComplete =
    questState.phase === 'REWARD_REVEAL' ||
    questState.phase === 'COMPLETED' ||
    questState.completedSteps.length === LOST_COMPASS_STEPS.length;

  const speakText = (text: string) => {
    if (onSpeak) {
      onSpeak(text);
      return;
    }
    void neuralTts.speak(text, true);
  };

  const handleListen = () => {
    if (!showCompassJournal && activePuzzle) {
      speakText(`${activePuzzle.title}. ${activePuzzle.hintText}`);
      return;
    }
    speakText(copy.audio);
  };

  return (
    <div
      role="region"
      aria-label={showCompassJournal ? 'Lost Compass Journal' : 'Island Puzzle Clue'}
      data-testid="lost-compass-modal"
      className="pointer-events-none fixed top-14 sm:top-16 right-2.5 sm:right-4 z-30 flex justify-end max-w-[calc(100vw-1.25rem)]"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <div className="pointer-events-auto w-72 sm:w-80 rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-white/95 dark:bg-[var(--stage-control-bg)] shadow-xl overflow-hidden">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2 border-b border-amber-100 dark:border-[var(--border-hairline)] bg-amber-50/80 dark:bg-amber-950/30 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-xs">
              <Compass className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xs font-extrabold text-slate-900 dark:text-[var(--text-primary)]">
                {showCompassJournal ? 'Compass Journal' : activePuzzle?.title ?? 'Island Clue'}
              </h2>
              <p className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                {showCompassJournal
                  ? `${copy.badge} · ${questState.completedSteps.length}/3`
                  : puzzleSolved
                    ? 'Puzzle · Solved'
                    : `Puzzle · ${activePuzzle?.verbCue ?? 'SOLVE'}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <kbd className="hidden sm:inline-flex h-6 items-center rounded-md border border-amber-200 dark:border-amber-800/70 bg-white dark:bg-[var(--surface-card)] px-1.5 text-[10px] font-bold text-amber-900 dark:text-amber-300">
              H
            </kbd>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-[var(--text-muted)] hover:bg-amber-100 dark:hover:bg-[var(--surface-hover)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showCompassJournal ? (
          <>
            {/* Live Verb Progress Strip */}
            <div className="flex items-center gap-1 px-3 pt-2.5">
              {LOST_COMPASS_STEPS.map((s) => {
                const done = questState.completedSteps.includes(s.id);
                const active = s.id === activeStepId;
                return (
                  <div
                    key={s.id}
                    className={`inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-lg border text-[10px] font-extrabold whitespace-nowrap shrink-0 ${
                      done
                        ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300'
                        : active
                          ? 'border-amber-400 bg-amber-100 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200'
                          : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {done && <Check className="h-3 w-3 shrink-0" />}
                    <span>{s.verb}</span>
                  </div>
                );
              })}
            </div>

            {/* Compact Non-Blocking Hint Body */}
            <div className="space-y-2 p-3">
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white whitespace-nowrap shrink-0 tabular-nums">
                    {questState.phase === 'FOLLOW_ACTIVE'
                      ? `FOLLOW · ${questState.litStoneCount}/${totalStones}`
                      : copy.verb}
                  </span>
                  <button
                    type="button"
                    onClick={handleListen}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-2 text-[10px] font-bold text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="h-3 w-3 shrink-0" />
                    <span>Listen</span>
                  </button>
                </div>
                <p className="text-xs font-semibold leading-snug text-slate-800 dark:text-[var(--text-primary)]">
                  {copy.hint}
                </p>
              </div>

              {activePuzzle && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] px-2.5 py-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-slate-900 dark:text-[var(--text-primary)] truncate">
                      {activePuzzle.title}
                    </span>
                    {puzzleSolved ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0">
                        <Check className="h-3 w-3 shrink-0" />
                        <span>Solved</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0">
                        {activePuzzle.verbCue}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium leading-snug text-slate-600 dark:text-[var(--text-muted)]">
                    {activePuzzle.hintText}
                  </p>
                </div>
              )}

              {allComplete && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/35 px-2.5 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <span className="text-[11px] font-extrabold text-slate-900 dark:text-[var(--text-primary)] truncate">
                      Golden Fish
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[var(--surface-card)] px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 tabular-nums whitespace-nowrap shrink-0">
                    <Coins className="h-3 w-3 shrink-0" />
                    +{LOST_COMPASS_REWARD_COINS} · +{LOST_COMPASS_REWARD_XP} XP
                  </span>
                </div>
              )}
            </div>
          </>
        ) : activePuzzle ? (
          <div className="space-y-2 p-3">
            <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                {puzzleSolved ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white whitespace-nowrap shrink-0">
                    <Check className="h-3 w-3 shrink-0" />
                    <span>Solved</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white whitespace-nowrap shrink-0">
                    {activePuzzle.verbCue}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleListen}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-2 text-[10px] font-bold text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] whitespace-nowrap shrink-0"
                >
                  <Volume2 className="h-3 w-3 shrink-0" />
                  <span>Listen</span>
                </button>
              </div>
              <p className="text-xs font-semibold leading-snug text-slate-800 dark:text-[var(--text-primary)]">
                {activePuzzle.hintText}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] truncate">
                {activePuzzle.plaqueTitle}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[var(--surface-card)] px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 tabular-nums whitespace-nowrap shrink-0">
                <Coins className="h-3 w-3 shrink-0" />
                +{activePuzzle.rewardCoins} · +{activePuzzle.rewardXp} XP
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
