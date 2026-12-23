import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Coins,
  Gem,
  Lock,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Store,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  absorbMeowboundWord,
  applyMeowboundBlast,
  applyMeowboundNudge,
  chooseMeowboundPromotion,
  computeMeowboundOddsBook,
  createInitialMeowboundRun,
  MEOWBOUND_BLAST_COST_COINS,
  MEOWBOUND_CEFR_GATES,
  MEOWBOUND_FAMILY_WEIGHTS,
  MEOWBOUND_META_SHOP,
  MEOWBOUND_TOTAL_WAVES,
  resolveMeowboundSpin,
  submitMeowboundLineAnswer,
  toggleMeowboundWordLock,
  type MeowboundMetaShopItem,
  type MeowboundPromotionBranch,
  type MeowboundRunState,
} from '../engine/meowboundEngine';
import {
  loadMeowboundMeta,
  saveMeowboundMeta,
  type MeowboundMetaState,
} from '../engine/meowboundPersistence';
import {
  getClaimableSeasonTiers,
  MEOWBOUND_SEASON_MILESTONES,
  resolveCurrentSeasonWindow,
} from '../engine/meowboundSeasonEngine';
import {
  evaluateGardenPlotStage,
  plantWordInGarden,
  recordGardenWordUsage,
} from '../engine/wordGardenEngine';
import { trackProductEvent } from '../engine/productAnalytics';
import { QUIET_PANEL_PRESET, QUIET_STAGGER_STEP, QUIET_VIEW_PRESET } from '../engine/quietMotion';
import type { UserProgress } from '../types/learning';

interface MeowboundViewProps {
  progress: UserProgress;
  onBack: () => void;
}

const FAMILY_META = new Map(MEOWBOUND_FAMILY_WEIGHTS.map((r) => [r.family, r] as const));

export const MeowboundView: React.FC<MeowboundViewProps> = ({ progress, onBack }) => {
  const { t } = useI18n();
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const userId = 'guest-local-preview';
  const sessionStartMsRef = useRef<number>(Date.now());

  const [meta, setMeta] = useState<MeowboundMetaState>(() => loadMeowboundMeta());
  const [activeTab, setActiveTab] = useState<'board' | 'garden' | 'meta' | 'odds'>('board');
  const [run, setRun] = useState<MeowboundRunState>(() => {
    const saved = loadMeowboundMeta();
    return createInitialMeowboundRun({
      userId,
      dateIso: todayIso,
      runIndex: saved.totalRunsFinished,
      level: progress.preferredCefrLevel === 'A2' ? 'A2' : 'A1',
      startingSpinBank: 6,
      lockedCardIds: saved.lockedCardIds,
      absorbLevels: saved.absorbLevels,
      promotionChoices: saved.promotionChoices,
    });
  });
  const [spinCounter, setSpinCounter] = useState(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [answerMode, setAnswerMode] = useState<'text' | 'spoken'>('text');

  const oddsBook = useMemo(() => computeMeowboundOddsBook(), []);
  const seasonWindow = useMemo(() => resolveCurrentSeasonWindow(), []);
  const claimableTiers = useMemo(
    () => getClaimableSeasonTiers(meta.seasonXp, meta.claimedSeasonTiers),
    [meta.claimedSeasonTiers, meta.seasonXp]
  );

  const activeLine = run.currentSpin?.matchedLine ?? null;
  const matchedSet = useMemo(() => new Set(activeLine?.tileIndices ?? []), [activeLine]);

  // Persist non-monetary meta progress locally (guest runs show signup nudge after Golden Word)
  useEffect(() => {
    saveMeowboundMeta(meta);
  }, [meta]);

  // Track real session_length on exit
  useEffect(() => {
    const started = sessionStartMsRef.current;
    return () => {
      const durationSec = Math.max(1, Math.round((Date.now() - started) / 1000));
      trackProductEvent('session_length', { mode: 'meowbound', durationSec });
    };
  }, []);

  const boardFrameClass = meta.ownedCosmeticIds.includes('board-starlight')
    ? 'border-indigo-400 dark:border-indigo-500 ring-1 ring-indigo-300/50'
    : meta.ownedCosmeticIds.includes('board-mint-moss')
      ? 'border-emerald-400 dark:border-emerald-600'
      : 'border-[var(--border-hairline)]';

  const handleSpin = () => {
    const nextIdx = spinCounter + 1;
    setSpinCounter(nextIdx);
    const requestId = `req-${run.seed}-${nextIdx}`;
    const res = resolveMeowboundSpin(run, requestId);
    if (res.error) {
      setStatusNote(res.error);
      return;
    }
    setRun(res.nextState);
    setStatusNote(
      res.outcome.pityTriggered
        ? t('meowbound.pityTriggered')
        : res.outcome.tutorialScripted
          ? t('meowbound.tutorialSpin')
          : null
    );
    trackProductEvent('spin_used', {
      spinNumber: res.outcome.spinNumber,
      pity: res.outcome.pityTriggered,
      wave: res.nextState.wave,
    });
    if (res.outcome.matchedLine) {
      trackProductEvent('line_match', {
        family: res.outcome.matchedLine.family,
        wave: res.nextState.wave,
      });
    }
    // Best-effort idempotent server spin audit (never blocks or breaks offline play)
    if (typeof fetch === 'function') {
      void fetch('/api/meowbound/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          dateIso: todayIso,
          runIndex: run.runIndex,
          level: run.level,
          requestId,
        }),
      }).catch(() => {
        // Offline / local fallback already resolved deterministically above
      });
    }
  };

  const handleNudge = () => {
    const res = applyMeowboundNudge(run);
    setRun(res.nextState);
    if (res.ok) {
      setStatusNote(t('meowbound.nudgeDone'));
      trackProductEvent('nudge_used', { wave: res.nextState.wave });
    } else if (res.reason) {
      setStatusNote(res.reason);
    }
  };

  const handleBlast = () => {
    const res = applyMeowboundBlast(run);
    setRun(res.nextState);
    if (res.eliminated.length > 0) {
      setStatusNote(
        t('meowbound.blastDone', { count: res.eliminated.length, coins: res.costCoins })
      );
      trackProductEvent('blast_used', { removed: res.eliminated.length, costCoins: res.costCoins });
    }
  };

  const handleAnswer = (option: string) => {
    const res = submitMeowboundLineAnswer(run, option, answerMode);
    setRun(res.nextState);
    setMeta((prev) => {
      const cardId =
        run.currentSpin?.tiles[activeLine?.line[0] ?? 0]?.cardId ?? activeLine?.leadWord ?? '';
      const nextGarden = activeLine
        ? plantWordInGarden(prev.garden, { cardId, word: activeLine.leadWord })
        : prev.garden;
      const bossClearedGate =
        res.correct && run.waveKind === 'boss'
          ? run.level === 'A1'
            ? 'plaza-a1'
            : run.level === 'A2'
              ? 'cafe-a2'
              : 'park-b1'
          : null;
      return {
        ...prev,
        purrstoneBalance: prev.purrstoneBalance + res.purrstoneAwarded,
        starShardsBalance: prev.starShardsBalance + res.starShardsAwarded,
        seasonXp: prev.seasonXp + (res.correct ? 12 : 4),
        totalRunsFinished:
          res.nextState.runStatus !== 'active'
            ? prev.totalRunsFinished + 1
            : prev.totalRunsFinished,
        clearedGateIds: bossClearedGate
          ? Array.from(new Set([...prev.clearedGateIds, bossClearedGate]))
          : prev.clearedGateIds,
        garden: nextGarden,
      };
    });
    setStatusNote(
      res.correct
        ? t('meowbound.correctWave', { purrstone: res.purrstoneAwarded })
        : t('meowbound.missKeptProgress')
    );
    if (res.correct) {
      trackProductEvent('lesson_task_correct', { mode: answerMode, wave: run.wave });
    }
    if (run.waveKind === 'boss') {
      trackProductEvent('boss_result', { passed: res.correct, wave: run.wave });
    }
  };

  const handleAbsorb = (cardId: string) => {
    const res = absorbMeowboundWord(run, cardId);
    setRun(res.nextState);
    if (res.absorbed) {
      setMeta((prev) => ({
        ...prev,
        starShardsBalance: prev.starShardsBalance + 2,
        absorbLevels: { ...prev.absorbLevels, [cardId]: res.masteryLevel },
      }));
      trackProductEvent('absorb_done', { mastery: res.masteryLevel });
    } else if (res.reason) {
      setStatusNote(res.reason);
    }
  };

  const handleLock = (cardId: string) => {
    const nextRun = toggleMeowboundWordLock(run, cardId);
    setRun(nextRun);
    setMeta((prev) => ({ ...prev, lockedCardIds: nextRun.lockedCardIds }));
  };

  const handlePromotion = (cardId: string, branch: MeowboundPromotionBranch) => {
    const nextRun = chooseMeowboundPromotion(run, cardId, branch);
    setRun(nextRun);
    setMeta((prev) => ({ ...prev, promotionChoices: nextRun.promotionChoices }));
    trackProductEvent('promotion_chosen', { branch });
  };

  const handleRestart = () => {
    setRun(
      createInitialMeowboundRun({
        userId,
        dateIso: todayIso,
        runIndex: meta.totalRunsFinished,
        level: run.level,
        startingSpinBank: 6,
        lockedCardIds: meta.lockedCardIds,
        absorbLevels: meta.absorbLevels,
        promotionChoices: meta.promotionChoices,
      })
    );
    setStatusNote(null);
  };

  const handleGardenPractice = (cardId: string, mode: 'spoken' | 'written' | 'dialogue') => {
    const res = recordGardenWordUsage(meta.garden, { cardId, mode, usedHint: false });
    setMeta((prev) => ({
      ...prev,
      garden: res.nextState,
      goldenWordsUnlocked: prev.goldenWordsUnlocked + (res.unlockedGolden ? 1 : 0),
      seasonXp: prev.seasonXp + (res.unlockedGolden ? 20 : 6),
    }));
    setStatusNote(
      res.unlockedGolden
        ? t('garden.goldenUnlocked', { xp: res.xpAwarded })
        : t('garden.practiceXp', { xp: res.xpAwarded })
    );
  };

  const handleBuyMetaItem = (item: MeowboundMetaShopItem) => {
    const balance =
      item.currency === 'purrstone' ? meta.purrstoneBalance : meta.starShardsBalance;
    if (balance < item.cost) {
      setStatusNote(t('meowbound.notEnoughMeta'));
      return;
    }
    if (item.kind === 'cosmetic' && meta.ownedCosmeticIds.includes(item.id)) return;
    setMeta((prev) => ({
      ...prev,
      purrstoneBalance:
        item.currency === 'purrstone' ? prev.purrstoneBalance - item.cost : prev.purrstoneBalance,
      starShardsBalance:
        item.currency === 'star-shards'
          ? prev.starShardsBalance - item.cost
          : prev.starShardsBalance,
      ownedCosmeticIds:
        item.kind === 'cosmetic'
          ? Array.from(new Set([...prev.ownedCosmeticIds, item.id]))
          : prev.ownedCosmeticIds,
      extraGardenSlots:
        item.kind === 'garden-slot' ? prev.extraGardenSlots + 1 : prev.extraGardenSlots,
      bonusDailyNudgeDateIso:
        item.kind === 'daily-nudge' ? todayIso : prev.bonusDailyNudgeDateIso,
    }));
    setStatusNote(t('meowbound.metaPurchased', { item: item.label }));
    trackProductEvent('purchase', { itemId: item.id, currency: item.currency, cost: item.cost });
  };

  const handleClaimSeasonTier = (tier: number) => {
    const spec = MEOWBOUND_SEASON_MILESTONES.find((m) => m.tier === tier);
    if (!spec || meta.claimedSeasonTiers.includes(tier) || meta.seasonXp < spec.requiredXp) return;
    setMeta((prev) => ({
      ...prev,
      claimedSeasonTiers: [...prev.claimedSeasonTiers, tier],
      purrstoneBalance:
        spec.rewardKind === 'purrstone'
          ? prev.purrstoneBalance + spec.amount
          : prev.purrstoneBalance,
      starShardsBalance:
        spec.rewardKind === 'star-shards'
          ? prev.starShardsBalance + spec.amount
          : prev.starShardsBalance,
      ownedCosmeticIds:
        spec.rewardKind === 'cosmetic-frame' || spec.rewardKind === 'cosmetic-title'
          ? Array.from(new Set([...prev.ownedCosmeticIds, `season-t${tier}`]))
          : prev.ownedCosmeticIds,
    }));
    setStatusNote(spec.rewardLabel);
  };

  return (
    <motion.div
      data-testid="meowbound-view"
      {...QUIET_VIEW_PRESET}
      className="max-w-3xl mx-auto space-y-4"
    >
      {/* Header */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="meowbound-back-btn"
            onClick={onBack}
            className="min-h-[38px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('common.back')}</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
              {t('meowbound.title')}
            </h1>
            <p className="text-[11px] text-[var(--text-muted)]">{t('meowbound.guestNotice')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 whitespace-nowrap shrink-0">
            <Gem className="w-3.5 h-3.5" />
            <span>{meta.purrstoneBalance}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 whitespace-nowrap shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{meta.starShardsBalance}</span>
          </span>
        </div>
      </div>

      {/* First Golden Word signup prompt (never promises cloud persistence without signing in) */}
      {meta.goldenWordsUnlocked >= 1 && !meta.signupPromptDismissed && (
        <div
          data-testid="meowbound-golden-signup-nudge"
          className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-950 dark:text-amber-200"
        >
          <span>{t('meowbound.goldenSignupNudge')}</span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setMeta((prev) => ({ ...prev, signupPromptDismissed: true }))}
            className="p-1 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* CEFR Gates Strip (never unlockable for coins) */}
      <div
        data-testid="meowbound-cefr-gates"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
      >
        {MEOWBOUND_CEFR_GATES.map((gate) => {
          const cleared = meta.clearedGateIds.includes(gate.id);
          return (
            <span
              key={gate.id}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                cleared
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-200'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-muted)]'
              }`}
            >
              {cleared ? <Award className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              <span>
                {gate.label} {gate.level}
              </span>
            </span>
          );
        })}
      </div>

      {/* Tabs with layoutId indicator (zero 3D canvas inside) */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-hairline)]">
        {(
          [
            { id: 'board', label: t('meowbound.tabBoard'), icon: Sparkles },
            { id: 'garden', label: t('meowbound.tabGarden'), icon: Sprout },
            { id: 'meta', label: t('meowbound.tabMeta'), icon: Store },
            { id: 'odds', label: t('meowbound.tabOdds'), icon: BookOpen },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`meowbound-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 min-h-[38px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="meowbound-active-tab-pill"
                  transition={{ type: 'tween', duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] shadow-xs"
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'board' && (
          <motion.section
            key="board"
            {...QUIET_PANEL_PRESET}
            className={`rounded-2xl border bg-[var(--surface-card)] p-4 space-y-4 ${boardFrameClass}`}
          >
            {/* Wave & Pity Status */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <div className="flex items-center gap-2 tabular-nums">
                <span className="px-2.5 py-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)]">
                  Wave {run.wave}/{MEOWBOUND_TOTAL_WAVES}
                  {run.waveKind === 'trial'
                    ? ' · Trial'
                    : run.waveKind === 'boss'
                      ? ' · Boss'
                      : ''}
                </span>
                <span className="text-[var(--text-muted)]">Spins: {run.spinsRemaining}</span>
              </div>
              <span
                data-testid="meowbound-pity-status"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                  run.pityGuaranteedNext
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-200'
                    : 'bg-[var(--surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                }`}
              >
                {run.pityGuaranteedNext
                  ? t('meowbound.pityReady')
                  : t('meowbound.pityCounter', { count: run.consecutiveMisses })}
              </span>
            </div>

            {statusNote && (
              <div className="px-3 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-950 dark:text-emerald-200">
                {statusNote}
              </div>
            )}

            {/* 3x3 DOM/CSS Grid */}
            <div data-testid="meowbound-grid" className="grid grid-cols-3 gap-2 sm:gap-3">
              {(run.currentSpin?.tiles ?? Array.from({ length: 9 })).map((_slot, idx) => {
                const tTile = run.currentSpin?.tiles[idx];
                const metaRow = tTile ? FAMILY_META.get(tTile.family) : null;
                const isMatch = matchedSet.has(idx);
                return (
                  <motion.div
                    key={tTile ? `${run.currentSpin?.spinId}-${idx}` : `empty-${idx}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      type: 'tween',
                      duration: 0.18,
                      delay: progress.reducedMotion ? 0 : idx * QUIET_STAGGER_STEP,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`min-h-[96px] sm:min-h-[112px] rounded-xl border p-2.5 flex flex-col justify-between transition-colors ${
                      isMatch
                        ? 'border-emerald-500 ring-2 ring-emerald-400/50 bg-emerald-50/60 dark:bg-emerald-950/40'
                        : tTile?.rarity === 'prism'
                          ? 'border-violet-400 bg-violet-50/50 dark:bg-violet-950/30'
                          : tTile?.rarity === 'golden'
                            ? 'border-amber-400 bg-amber-50/50 dark:bg-amber-950/30'
                            : metaRow
                              ? 'border-[var(--border-hairline)] bg-[var(--surface-muted)]'
                              : 'border-dashed border-[var(--border-hairline)] bg-[var(--surface-muted)]/60'
                    }`}
                  >
                    {tTile ? (
                      <>
                        <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                          <span className="truncate text-[var(--text-muted)]">{metaRow?.label}</span>
                          <span className="tabular-nums text-[var(--text-primary)]">
                            Lv.{tTile.masteryLevel}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-tight line-clamp-2">
                          {tTile.word}
                        </p>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleLock(tTile.cardId)}
                            aria-label={tTile.locked ? 'Unlock word' : 'Lock word'}
                            className="p-1 rounded-md hover:bg-[var(--surface-card)] text-[var(--text-muted)]"
                          >
                            {tTile.locked ? (
                              <Lock className="w-3 h-3" />
                            ) : (
                              <Unlock className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAbsorb(tTile.cardId)}
                            className="px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[10px] font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
                          >
                            {t('meowbound.absorb')}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-xs font-semibold text-[var(--text-muted)]">
                        —
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {activeLine && (
              <div
                data-testid="meowbound-line-prompt"
                className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    {activeLine.prompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAnswerMode((m) => (m === 'text' ? 'spoken' : 'text'))}
                    className="min-h-[30px] px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Mic className="w-3 h-3 text-emerald-600" />
                    <span>{answerMode === 'spoken' ? 'Voice' : 'Text'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeLine.options
                    .filter((opt) => !run.eliminatedOptions.includes(opt))
                    .map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswer(opt)}
                        className="text-left min-h-[42px] px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-emerald-500 text-xs font-medium text-[var(--text-primary)] transition-colors"
                      >
                        {opt}
                      </button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(['literal', 'idiom', 'phrasal'] as const).map((branch) => {
                    const leadId = run.currentSpin?.tiles[activeLine.line[0]]?.cardId ?? '';
                    const active = run.promotionChoices[leadId] === branch;
                    return (
                      <button
                        key={branch}
                        type="button"
                        onClick={() => handlePromotion(leadId, branch)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold capitalize whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-muted)]'
                        }`}
                      >
                        {branch}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {run.runStatus === 'active' ? (
                <>
                  <button
                    type="button"
                    data-testid="meowbound-spin-btn"
                    onClick={handleSpin}
                    disabled={run.spinsRemaining <= 0}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t('meowbound.spin')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="meowbound-nudge-btn"
                    onClick={handleNudge}
                    disabled={!run.currentSpin || run.nudgeUsedThisWave}
                    className="min-h-[42px] px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] disabled:opacity-45 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
                  >
                    {t('meowbound.nudge')}
                  </button>
                  <button
                    type="button"
                    data-testid="meowbound-blast-btn"
                    onClick={handleBlast}
                    disabled={!activeLine}
                    className="min-h-[42px] px-3.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 disabled:opacity-45 text-xs font-semibold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <Coins className="w-3 h-3" />
                    <span>{MEOWBOUND_BLAST_COST_COINS}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  data-testid="meowbound-retry-btn"
                  onClick={handleRestart}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
                >
                  {t('meowbound.retry')}
                </button>
              )}
              <span className="ml-auto text-[11px] text-[var(--text-muted)]">
                {t('meowbound.noPaidSpins')}
              </span>
            </div>

            {run.missedWords.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                <strong className="text-[var(--text-primary)]">{t('meowbound.reviewWords')}: </strong>
                {run.missedWords.join(', ')}
              </div>
            )}
          </motion.section>
        )}

        {activeTab === 'garden' && (
          <motion.section
            key="garden"
            {...QUIET_PANEL_PRESET}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3"
          >
            <p className="text-xs text-[var(--text-muted)]">{t('garden.ruleNote')}</p>
            {meta.garden.plots.length === 0 ? (
              <p className="text-sm font-medium text-[var(--text-muted)] py-6 text-center">
                {t('garden.empty')}
              </p>
            ) : (
              <div className="space-y-2.5">
                {meta.garden.plots.map((plot) => {
                  const stage = evaluateGardenPlotStage(plot);
                  return (
                    <div
                      key={plot.cardId}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--text-primary)]">{plot.word}</p>
                        <p className="text-[11px] text-[var(--text-muted)] capitalize">
                          {stage} · {plot.totalUsages} uses
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['spoken', 'written', 'dialogue'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => handleGardenPractice(plot.cardId, mode)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold capitalize whitespace-nowrap shrink-0 ${
                              plot.modesWithoutHint[mode]
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)]'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}

        {activeTab === 'meta' && (
          <motion.section
            key="meta"
            {...QUIET_PANEL_PRESET}
            data-testid="meowbound-meta-panel"
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-4"
          >
            <div className="space-y-2">
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {t('meowbound.metaShopTitle')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MEOWBOUND_META_SHOP.map((item) => {
                  const owned =
                    item.kind === 'cosmetic' && meta.ownedCosmeticIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {item.label}
                      </span>
                      <button
                        type="button"
                        disabled={owned}
                        onClick={() => handleBuyMetaItem(item)}
                        className="min-h-[32px] px-2.5 rounded-lg bg-slate-900 dark:bg-emerald-600 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums"
                      >
                        {item.currency === 'purrstone' ? (
                          <Gem className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>{owned ? t('meowbound.owned') : item.cost}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text-primary)]">
                  Season {seasonWindow.seasonNumber} (14d)
                </span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {meta.seasonXp} XP · {seasonWindow.daysRemaining}d left
                </span>
              </div>
              <div className="space-y-1.5">
                {MEOWBOUND_SEASON_MILESTONES.map((m) => {
                  const claimed = meta.claimedSeasonTiers.includes(m.tier);
                  const canClaim = claimableTiers.includes(m.tier);
                  return (
                    <div
                      key={m.tier}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs tabular-nums"
                    >
                      <span className="font-semibold text-[var(--text-primary)]">
                        T{m.tier} · {m.rewardLabel} ({m.requiredXp} XP)
                      </span>
                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => handleClaimSeasonTier(m.tier)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 disabled:opacity-45 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
                      >
                        {claimed ? t('meowbound.claimed') : t('meowbound.claim')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'odds' && (
          <motion.section
            key="odds"
            {...QUIET_PANEL_PRESET}
            data-testid="meowbound-odds-book"
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('meowbound.oddsSource')}</span>
            </div>
            <div className="space-y-2">
              {oddsBook.entries.map((row) => (
                <div
                  key={row.family}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-xs tabular-nums"
                >
                  <span className="font-bold text-[var(--text-primary)]">{row.label}</span>
                  <span className="text-[var(--text-muted)]">
                    Tile {row.probabilityPercent}% · Line {row.lineChancePercent}%
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              9-in-a-row cosmetic jackpot: {oddsBook.jackpotNineInRowPercent}% (never gates lessons)
            </p>
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
