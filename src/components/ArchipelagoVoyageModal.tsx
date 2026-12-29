import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertCircle,
  Anchor,
  CheckCircle2,
  Coins,
  Compass,
  Gem,
  Navigation,
  Ship,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { speakEnglishPhrase } from '../audio/soundEffects';
import { useI18n } from '../context/I18nContext';
import {
  QUIET_BACKDROP_PRESET,
  QUIET_BOTTOM_SHEET_PRESET,
} from '../engine/quietMotion';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  ARCHIPELAGO_SAILOR_MILESTONES,
  getArchipelagoIslandChallenges,
  getArchipelagoIslandSpec,
  getRecommendedIslandForProgress,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
  type ArchipelagoIslandChallenge,
  type ArchipelagoIslandId,
} from '../engine/meowlandArchipelagoEngine';
import { getTrialsForIsland, type MeowlandTrialId } from '../engine/meowlandTrialsEngine';
import type { CatOutfitId, UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface ArchipelagoVoyageModalProps {
  isOpen: boolean;
  progress: UserProgress;
  activeIslandId: ArchipelagoIslandId;
  initialFocusIslandId?: ArchipelagoIslandId | null;
  isVoyaging: boolean;
  onClose: () => void;
  onSailToIsland: (islandId: ArchipelagoIslandId) => void;
  onSubmitChallenge: (
    challengeId: string,
    selectedOption: string
  ) => {
    correct: boolean;
    awardedXp: number;
    awardedCoins: number;
    beaconJustLit: boolean;
    newlyUnlockedOutfits: CatOutfitId[];
  };
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenTrial?: (trialId: MeowlandTrialId) => void;
}

const TIER_BADGE_CLASSES: Record<string, string> = {
  Hub: 'bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-300 border-sky-200 dark:border-sky-800/70',
  'A1–A2': 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
  B1: 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
  B2: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-300 border-indigo-200',
  'C1–C2': 'bg-violet-50 dark:bg-violet-950/40 text-violet-900 dark:text-violet-300 border-violet-200 dark:border-violet-800/70',
};

export const ArchipelagoVoyageModal: React.FC<ArchipelagoVoyageModalProps> = ({
  isOpen,
  progress,
  activeIslandId,
  initialFocusIslandId,
  isVoyaging,
  onClose,
  onSailToIsland,
  onSubmitChallenge,
  onSpeak,
  onMeow,
  onOpenTrial,
}) => {
  const { t } = useI18n();
  const recommendedIslandId = useMemo(
    () => getRecommendedIslandForProgress(progress),
    [progress]
  );

  const [focusedIslandId, setFocusedIslandId] = useState<
    Exclude<ArchipelagoIslandId, 'lighthouse-port'>
  >(() => {
    if (initialFocusIslandId && initialFocusIslandId !== 'lighthouse-port') {
      return initialFocusIslandId;
    }
    if (activeIslandId !== 'lighthouse-port') {
      return activeIslandId;
    }
    return recommendedIslandId;
  });

  const [challengeIndex, setChallengeIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [slowMode, setSlowMode] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<{
    correct: boolean;
    awardedXp: number;
    awardedCoins: number;
    beaconJustLit: boolean;
    newlyUnlockedOutfits: CatOutfitId[];
  } | null>(null);

  const archState = progress.meowlandProgress?.archipelago;
  const completedChallengeIds = archState?.completedChallengeIds ?? [];
  const litBeaconIslandIds = archState?.litBeaconIslandIds ?? [];
  const totalBeaconsLit = litBeaconIslandIds.length;

  useEffect(() => {
    if (!isOpen) return;
    if (initialFocusIslandId && initialFocusIslandId !== 'lighthouse-port') {
      setFocusedIslandId(initialFocusIslandId);
    } else if (activeIslandId !== 'lighthouse-port') {
      setFocusedIslandId(activeIslandId);
    } else {
      setFocusedIslandId(recommendedIslandId);
    }
    setChallengeIndex(0);
    setSelectedOption(null);
    setLastOutcome(null);
    setAudioUnavailable(false);
  }, [isOpen, initialFocusIslandId, activeIslandId, recommendedIslandId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const focusedSpec = useMemo(
    () => getArchipelagoIslandSpec(focusedIslandId),
    [focusedIslandId]
  );
  const activeZoneSpec = useMemo(
    () => getArchipelagoIslandSpec(activeIslandId),
    [activeIslandId]
  );
  const challenges: ArchipelagoIslandChallenge[] = useMemo(
    () => getArchipelagoIslandChallenges(focusedIslandId),
    [focusedIslandId]
  );
  const currentChallenge = challenges[challengeIndex] ?? challenges[0];

  const triggerSpeakPhrase = async (phrase: string, slowOverride?: boolean) => {
    const ok = await speakEnglishPhrase(phrase, progress.voiceEnabled, {
      slow: slowOverride ?? slowMode,
      onUnavailable: () => setAudioUnavailable(true),
    });
    if (ok) {
      setAudioUnavailable(false);
    }
  };

  const handleSelectIslandCard = (islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>) => {
    setFocusedIslandId(islandId);
    const list = getArchipelagoIslandChallenges(islandId);
    const firstUnsolvedIdx = list.findIndex((c) => !completedChallengeIds.includes(c.id));
    setChallengeIndex(firstUnsolvedIdx >= 0 ? firstUnsolvedIdx : 0);
    setSelectedOption(null);
    setLastOutcome(null);
  };

  const handleAnswer = (opt: string) => {
    if (!currentChallenge || selectedOption !== null) return;
    setSelectedOption(opt);
    const res = onSubmitChallenge(currentChallenge.id, opt);
    setLastOutcome(res);
    if (res.correct) {
      void triggerSpeakPhrase(currentChallenge.audioPhrase);
    }
  };

  const handleNextChallenge = () => {
    setChallengeIndex((idx) => (idx + 1) % challenges.length);
    setSelectedOption(null);
    setLastOutcome(null);
  };

  const unlockedNamesMap: Record<string, string> = {
    'sailor-scarf': 'Harbor Neckerchief',
    'sailor-hat': 'Harbor Sailor Cap',
    'sailor-jacket': 'Harbor Sailor Jacket',
    'pilot-goggles': 'Navigator Sea Goggles',
    'emblem-cape': 'Grand Voyager Crest Cape',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="archipelago-voyage-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="archipelago-voyage-title"
          data-testid="archipelago-voyage-modal"
          {...QUIET_BACKDROP_PRESET}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <m.div
            key="archipelago-voyage-panel"
            {...QUIET_BOTTOM_SHEET_PRESET}
            className="w-full max-w-4xl bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl overflow-hidden flex flex-col max-h-full"
          >
        {/* Header */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8fbf9] dark:bg-[var(--stage-backdrop)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-900/45 border border-sky-200 dark:border-sky-800/70 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Anchor className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="archipelago-voyage-title"
                className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] truncate"
              >
                {t('archipelago.title')}
              </h2>
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] truncate">
                {activeIslandId === 'lighthouse-port'
                  ? t('archipelago.mainlandDeparture')
                  : t('archipelago.currentIsland', { zone: activeZoneSpec.name })} ·{' '}
                {t('archipelago.beaconsLit', { lit: totalBeaconsLit })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeIslandId !== 'lighthouse-port' && (
              <button
                type="button"
                data-testid="archipelago-return-port-btn"
                disabled={isVoyaging}
                aria-label={t('archipelago.sailBackMainland')}
                onClick={() => {
                  onSailToIsland('lighthouse-port');
                  onClose();
                }}
                className="min-h-[44px] px-2.5 sm:px-3.5 rounded-xl border border-sky-600 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
              >
                <Ship className="w-4 h-4 shrink-0" />
                <span className="hidden min-[440px]:inline">{t('archipelago.returnByBoat')}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="archipelago-modal-close-btn"
              onClick={onClose}
              aria-label="Close Archipelago Voyage"
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="min-w-0 p-4 sm:p-6 overflow-y-auto overflow-x-hidden space-y-4">
          {/* Free Exploration + Sailor Gear Milestones Banner */}
          <div className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3.5 flex flex-col gap-3">
            <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed max-w-xl">
              {totalBeaconsLit === ARCHIPELAGO_OFFSHORE_IDS.length
                ? t('archipelago.allBeaconsLit')
                : t('archipelago.freeExploreNote')}
            </p>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)] mr-1">
                {t('archipelago.sailorTrackTitle')}:
              </span>
              {ARCHIPELAGO_SAILOR_MILESTONES.map((m) => {
                const unlocked = (progress.ownedOutfitIds ?? []).includes(m.outfitId);
                return (
                  <span
                    key={m.outfitId}
                    className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold tabular-nums inline-flex items-center gap-1 ${
                      unlocked
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {unlocked && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                    {m.requiredBeacons}★ · {m.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Island Navigation Cards */}
            <div className="min-w-0 lg:col-span-5 space-y-2">
              {MEOWLAND_ARCHIPELAGO_ISLANDS.filter(
                (isle): isle is typeof isle & { id: Exclude<ArchipelagoIslandId, 'lighthouse-port'> } =>
                  isle.id !== 'lighthouse-port'
              ).map((isle) => {
                const isSelected = focusedIslandId === isle.id;
                const isDocked = activeIslandId === isle.id;
                const isRecommended = recommendedIslandId === isle.id;
                const isLit = litBeaconIslandIds.includes(isle.id);
                const isleChallenges = getArchipelagoIslandChallenges(isle.id);
                const solvedInIsle = isleChallenges.filter((c) =>
                  completedChallengeIds.includes(c.id)
                ).length;

                return (
                  <div
                    key={isle.id}
                    className={`rounded-2xl border p-3 transition-colors space-y-2.5 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`archipelago-select-${isle.id}`}
                      onClick={() => handleSelectIslandCard(isle.id)}
                      className="w-full text-left space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-bold shrink-0 ${
                              TIER_BADGE_CLASSES[isle.tierLabel] ?? 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] border-slate-200 dark:border-[var(--border-hairline)]'
                            }`}
                          >
                            {isle.tierLabel}
                          </span>
                          <span className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                            {isle.name}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold tabular-nums shrink-0 inline-flex items-center gap-1 ${
                            isLit ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-[var(--text-muted)]'
                          }`}
                        >
                          {isLit && <Sparkles className="w-3 h-3 text-amber-500" />}
                          {solvedInIsle}/{isleChallenges.length}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[var(--surface-muted)] text-[10px] font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                          {isle.climateLabel}
                        </span>
                        <span className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] leading-snug">
                          {isle.subtitle}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        {isRecommended && (
                          <span
                            data-testid={`archipelago-recommended-${isle.id}`}
                            className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/45 border border-amber-300 dark:border-amber-700/70 text-[10px] font-bold text-amber-900 dark:text-amber-300"
                          >
                            {t('archipelago.recommendedBadge')}
                          </span>
                        )}
                        {isDocked && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 border border-emerald-300 dark:border-emerald-700/80 text-[10px] font-bold text-emerald-900 dark:text-emerald-300">
                            {t('archipelago.dockedHere')}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {onOpenTrial &&
                          getTrialsForIsland(isle.id).map((trial) => {
                            const best =
                              progress.meowlandProgress?.trialBestStars?.[trial.id] ?? 0;
                            const done =
                              (progress.meowlandProgress?.completedTrialIds ?? []).includes(
                                trial.id
                              );
                            return (
                              <button
                                key={trial.id}
                                type="button"
                                data-testid={`archipelago-trial-${trial.id}`}
                                onClick={() => {
                                  onClose();
                                  onOpenTrial(trial.id);
                                }}
                                className={`h-9 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                                  done
                                    ? 'bg-amber-50 dark:bg-amber-950/45 border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-300'
                                    : 'bg-indigo-50 dark:bg-indigo-950/45 border-indigo-200 dark:border-indigo-800/70 text-indigo-900 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                                }`}
                              >
                                {done ? (
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                ) : (
                                  <Gem className="w-3.5 h-3.5" />
                                )}
                                <span>{best > 0 ? `${best}/3` : t('meowland.trial.enterBtn')}</span>
                              </button>
                            );
                          })}

                        <button
                          type="button"
                          data-testid={`archipelago-sail-${isle.id}`}
                          disabled={isVoyaging || isDocked}
                          onClick={() => {
                            onSailToIsland(isle.id);
                            onClose();
                          }}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            isDocked
                              ? 'bg-emerald-600 text-white opacity-90 cursor-default'
                              : 'bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 text-white'
                          }`}
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#6ED3A7]" />
                          <span>
                            {isDocked
                              ? t('archipelago.dockedHere')
                              : t('archipelago.sailToIsland')}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Island Strictly-English Challenge Console */}
            <div className="min-w-0 lg:col-span-7 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-[var(--border-subtle)] pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    {t('archipelago.challengeTitle')} · {focusedSpec.tierLabel} · {focusedSpec.climateLabel}
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {focusedSpec.name}
                  </h3>
                  {focusedSpec.districts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      {focusedSpec.districts.map((dist) => (
                        <span
                          key={dist.id}
                          className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[var(--surface-muted)] text-[10px] font-medium text-slate-600 dark:text-[var(--text-muted)]"
                        >
                          {dist.name.split('·')[1]?.trim() ?? dist.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {challenges.map((ch, idx) => {
                    const done = completedChallengeIds.includes(ch.id);
                    const active = idx === challengeIndex;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setChallengeIndex(idx);
                          setSelectedOption(null);
                          setLastOutcome(null);
                        }}
                        className={`min-w-[34px] min-h-[34px] px-2 rounded-lg border text-xs font-bold tabular-nums inline-flex items-center justify-center gap-1 ${
                          active
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : done
                              ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {idx + 1}
                        {done && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {currentChallenge && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)]">
                      {currentChallenge.topic} · {currentChallenge.cefr}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="archipelago-audio-play-btn"
                        onClick={() => void triggerSpeakPhrase(currentChallenge.audioPhrase)}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/70 text-xs font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>Listen</span>
                      </button>
                      <button
                        type="button"
                        data-testid="archipelago-audio-speed-btn"
                        onClick={() => {
                          const nextSlow = !slowMode;
                          setSlowMode(nextSlow);
                          void triggerSpeakPhrase(currentChallenge.audioPhrase, nextSlow);
                        }}
                        className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold ${
                          slowMode
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        {slowMode ? t('audio.slowSpeed') : t('audio.normalSpeed')}
                      </button>
                    </div>
                  </div>

                  {audioUnavailable && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('audio.unavailableNotice')}</span>
                    </p>
                  )}

                  {/* Strictly English Target Prompt */}
                  <div className="rounded-2xl bg-[#f8fbf9] dark:bg-[var(--stage-backdrop)] border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-1.5">
                    <div className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                      <InteractiveText
                        text={currentChallenge.prompt}
                        showRussian={progress.showRussian}
                        sourceContext={{
                          originMode: 'town',
                          originLabel: `Meowland Archipelago · ${focusedSpec.name}`,
                          originDetail: currentChallenge.topic,
                          lessonId: currentChallenge.lessonId,
                        }}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                    </div>
                    <p className="text-xs italic text-slate-600 dark:text-[var(--text-muted)]">
                      Audio cue: &ldquo;{currentChallenge.audioPhrase}&rdquo;
                    </p>
                  </div>

                  {/* Strictly English Answer Options */}
                  <div className="space-y-2">
                    {currentChallenge.options.map((opt, idx) => {
                      const picked = selectedOption === opt;
                      const isCorrect = opt === currentChallenge.correctAnswer;
                      const revealed = selectedOption !== null;
                      return (
                        <button
                          key={opt}
                          type="button"
                          data-testid={`archipelago-option-${idx}`}
                          disabled={revealed}
                          onClick={() => handleAnswer(opt)}
                          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-2 ${
                            revealed && isCorrect
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : revealed && picked && !isCorrect
                                ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 text-rose-900 dark:text-rose-300'
                                : revealed
                                  ? 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]'
                                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-900 dark:text-[var(--text-primary)]'
                          }`}
                        >
                          <span>{opt}</span>
                          {revealed && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback & Next */}
                  {lastOutcome && (
                    <div
                      data-testid="archipelago-challenge-feedback"
                      className={`rounded-2xl border p-3 space-y-2 text-xs ${
                        lastOutcome.correct
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                        <span>
                          {lastOutcome.correct
                            ? `+${lastOutcome.awardedXp} XP · +${lastOutcome.awardedCoins} Coins`
                            : t('archipelago.stumbleCaptured')}
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300">
                          <Coins className="w-3.5 h-3.5" />
                          {progress.coins ?? 60}
                        </span>
                      </div>

                      <p className="leading-snug">{currentChallenge.coachingNote}</p>

                      {lastOutcome.beaconJustLit && (
                        <p className="font-bold text-emerald-800 dark:text-emerald-300 bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-2.5 py-1.5">
                          {t('archipelago.beaconLitNotice', {
                            xp: lastOutcome.awardedXp,
                            coins: lastOutcome.awardedCoins,
                          })}
                        </p>
                      )}

                      {lastOutcome.newlyUnlockedOutfits.length > 0 && (
                        <p className="font-bold text-amber-900 dark:text-amber-300 bg-white dark:bg-[var(--surface-card)] border border-amber-300 dark:border-amber-700/70 rounded-xl px-2.5 py-1.5">
                          {t('archipelago.sailorUnlockNotice', {
                            items: lastOutcome.newlyUnlockedOutfits
                              .map((id) => unlockedNamesMap[id] ?? id)
                              .join(', '),
                          })}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {activeIslandId !== focusedIslandId && (
                          <button
                            type="button"
                            disabled={isVoyaging}
                            onClick={() => {
                              onSailToIsland(focusedIslandId);
                              onClose();
                            }}
                            className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
                          >
                            <Compass className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                            <span>{t('archipelago.sailToIsland')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="archipelago-next-challenge-btn"
                          onClick={handleNextChallenge}
                          className="min-h-[38px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold ml-auto"
                        >
                          {challengeIndex < challenges.length - 1 ? 'Next Challenge →' : 'Review First →'}
                        </button>
                      </div>
                    </div>
                  )}

                  {!lastOutcome && (
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                      {t('archipelago.beaconReadyPrompt')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
