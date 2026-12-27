import React, { useEffect, useMemo, useRef } from 'react';
import { Award, Clapperboard, Coins, Flame, Gift, Layers, MapPin, RotateCcw, Search, Trophy, X } from 'lucide-react';
import { m } from 'motion/react';
import { useI18n } from '../context/I18nContext';
import { getWorldBridgesForLesson, WorldBridgeTarget } from '../engine/worldBridgeEngine';
import { AgeTrack, BadgeDefinition, Lesson } from '../types/learning';
import { CatBadgeEmblem } from './CatBadgeEmblem';

export interface LessonCompletionSummary {
  lesson: Lesson;
  track: AgeTrack;
  exerciseXp: number;
  bonusXp: number;
  totalXpGained: number;
  coinsEarned?: number;
  dailyGoalCoinsAwarded?: number;
  alreadyAwarded: boolean;
  accuracy: number;
  correctCount: number;
  totalCount: number;
  streakDays: number;
  totalAccountXp: number;
  newlyUnlockedBadges: BadgeDefinition[];
}

interface LessonCompleteOverlayProps {
  summary: LessonCompletionSummary;
  onContinue: () => void;
  onReplay: () => void;
  onViewProgress: () => void;
  onOpenVocabDeck?: () => void;
  onOpenWorldBridge?: (target: WorldBridgeTarget) => void;
  onOpenInviteEarn?: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vr: number;
  shape: 'rect' | 'circle';
  opacity: number;
}

const CONFETTI_COLORS = [
  '#6ED3A7',
  '#10B981',
  '#253248',
  '#F59E0B',
  '#38BDF8',
  '#FB7185',
];

export const LessonCompleteOverlay: React.FC<LessonCompleteOverlayProps> = ({
  summary,
  onContinue,
  onReplay,
  onViewProgress,
  onOpenVocabDeck,
  onOpenWorldBridge,
  onOpenInviteEarn,
}) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);
  const worldBridges = useMemo(
    () => getWorldBridgesForLesson(summary.lesson),
    [summary.lesson]
  );

  useEffect(() => {
    continueBtnRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onContinue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onContinue]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    updateSize();

    const width = window.innerWidth;
    const height = window.innerHeight;
    const centerX = width / 2;
    const originY = Math.min(height * 0.28, 220);

    const pieces: ConfettiPiece[] = Array.from({ length: 96 }, (_, idx) => {
      const spreadX = (Math.random() - 0.5) * Math.min(width * 0.65, 520);
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
      const speed = 220 + Math.random() * 480;
      return {
        x: centerX + spreadX,
        y: originY + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        w: 8 + Math.random() * 7,
        h: 5 + Math.random() * 8,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 10,
        shape: idx % 5 === 0 ? 'circle' : 'rect',
        opacity: 1,
      };
    });

    const drawPieces = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of pieces) {
        if (p.opacity <= 0.02) continue;
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
    };

    if (prefersReducedMotion) {
      pieces.forEach((p, idx) => {
        p.x = (width * ((idx + 1) % 12)) / 12 + (Math.random() - 0.5) * 40;
        p.y = 80 + ((idx * 37) % Math.max(200, height - 160));
        p.opacity = 0.75;
      });
      drawPieces();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      for (const p of pieces) {
        p.vy += 620 * dt;
        p.vx *= Math.pow(0.985, dt * 60);
        p.x += p.vx * dt + Math.sin(elapsed * 5 + p.rotation) * 18 * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;
        if (elapsed > 2.2) {
          p.opacity = Math.max(0, p.opacity - dt * 0.9);
        }
      }

      drawPieces();

      if (elapsed < 3.6 && pieces.some((p) => p.opacity > 0.02 && p.y < window.innerHeight + 60)) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('resize', updateSize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateSize);
    };
  }, [summary.lesson.id]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-complete-title"
      data-testid="lesson-complete-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="confetti-canvas"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />

      <m.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 w-full max-w-md max-h-full overflow-y-auto overflow-x-hidden bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl p-4 sm:p-6 text-center space-y-4 sm:space-y-5"
      >
        <button
          type="button"
          onClick={onContinue}
          aria-label="Close lesson complete overlay"
          className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 rounded-2xl bg-[#E5F7EE] dark:bg-[#122621] border border-[#6ED3A7]/60 dark:border-emerald-500/45 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
          <Trophy className="w-8 h-8" />
        </div>

        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Lesson Complete · {summary.lesson.levelLabel ?? summary.lesson.estimatedLevel} · {summary.track} track
          </p>
          <h2
            id="lesson-complete-title"
            className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-1 text-balance"
          >
            {summary.lesson.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1">
            {summary.correctCount} of {summary.totalCount} right on first try · {summary.streakDays}d streak
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 dark:bg-emerald-600 text-white px-5 py-4">
          <p className="text-xs font-medium text-emerald-300">
            {summary.alreadyAwarded ? 'Practice Review' : 'XP Gained'}
          </p>
          <p
            data-testid="overlay-xp-gained"
            className="font-display text-4xl font-extrabold tracking-tight text-[#6ED3A7] tabular-nums mt-0.5"
          >
            +{summary.totalXpGained} XP
          </p>
          <p className="text-xs text-slate-300 mt-1 tabular-nums">
            {summary.alreadyAwarded
              ? 'Completion XP is awarded once per lesson'
              : `+${summary.exerciseXp} practice · +${summary.bonusXp} completion bonus`}
          </p>
          {(summary.coinsEarned ?? 0) > 0 && (
            <div
              data-testid="overlay-coins-gained"
              className="mt-3 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-amber-300 tabular-nums"
            >
              <span className="inline-flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                +{summary.coinsEarned} Coins earned
              </span>
              {(summary.dailyGoalCoinsAwarded ?? 0) > 0 && (
                <span className="rounded-md bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[11px] text-amber-200">
                  Includes +{summary.dailyGoalCoinsAwarded} Daily Goal Bonus!
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] p-3">
            <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">1st-Try Accuracy</p>
            <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
              {summary.accuracy}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] p-3">
            <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center justify-center gap-1">
              <Flame className="w-3.5 h-3.5 text-emerald-600" />
              Total XP
            </p>
            <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
              {summary.totalAccountXp} XP
            </p>
          </div>
        </div>

        {summary.newlyUnlockedBadges.length > 0 && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 p-3.5 text-left space-y-2">
            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
              New Badges Unlocked
            </p>
            <div className="space-y-1.5">
              {summary.newlyUnlockedBadges.map((badge) => (
                <div key={badge.id} className="flex items-center gap-2.5">
                  <CatBadgeEmblem badgeId={badge.id} unlocked={true} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                      {badge.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] truncate">
                      {badge.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            ref={continueBtnRef}
            type="button"
            onClick={onContinue}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-semibold text-sm transition-colors"
          >
            Back to Lessons
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Practice Again
            </button>
            <button
              type="button"
              onClick={onViewProgress}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              View Progress
            </button>
          </div>

          {onOpenVocabDeck && (
            <button
              type="button"
              onClick={onOpenVocabDeck}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-[#6ED3A7]" />
              Review Extracted Words in 3D Deck
            </button>
          )}

          {onOpenWorldBridge && worldBridges.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-1.5 text-left">
              <p className="text-[11px] font-bold text-slate-500 dark:text-[var(--text-muted)] uppercase tracking-wider text-center">
                Apply {summary.lesson.estimatedLevel} in Playable Worlds
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {worldBridges.slice(0, 2).map((bridge) => (
                  <button
                    key={bridge.id}
                    type="button"
                    data-testid={`complete-bridge-${bridge.kind}`}
                    onClick={() => onOpenWorldBridge(bridge)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60 text-emerald-950 dark:text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors truncate"
                  >
                    {bridge.kind === 'town' ? (
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    ) : bridge.kind === 'cinema' ? (
                      <Clapperboard className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Search className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">{bridge.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {onOpenInviteEarn && (
            <button
              type="button"
              data-testid="complete-open-invite-btn"
              onClick={onOpenInviteEarn}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/55 inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{t('invite.postWinLink')}</span>
            </button>
          )}
        </div>
      </m.div>
    </div>
  );
};
