import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Film,
  Pause,
  Play,
  RotateCcw,
  Table2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  SIGHT_BEAT_MAP,
  SIGHT_BEATS,
  type SightBeatId,
} from '../three/sightCinemaMath';
import { SightCinemaStage } from '../three/SightCinemaStage';

export interface SightCinemaExperienceProps {
  initialBeat?: SightBeatId;
  reducedMotion?: boolean;
  soundEnabled?: boolean;
  onClose?: () => void;
}

const BIRD_STATE_LABELS: Record<string, string> = {
  'hop-awning': 'Awning hop',
  'perch-alert': 'Perch alert',
  'hop-bench': 'Bench hop',
  'flutter-lamp': 'Flutter to lamp',
  preen: 'Preening wings',
};

export const SightCinemaExperience: React.FC<SightCinemaExperienceProps> = ({
  initialBeat = 'see',
  reducedMotion = false,
  soundEnabled = true,
  onClose,
}) => {
  const [activeBeat, setActiveBeat] = useState<SightBeatId>(initialBeat);
  const [autoPlay, setAutoPlay] = useState<boolean>(!reducedMotion);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [matrixOpen, setMatrixOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(!soundEnabled);
  const [resetNonce, setResetNonce] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [beatTimeSec, setBeatTimeSec] = useState<number>(0);
  const [birdState, setBirdState] = useState<string>('hop-awning');

  const spec = SIGHT_BEAT_MAP[activeBeat];

  const handleSelectBeat = useCallback((beat: SightBeatId) => {
    setActiveBeat(beat);
    setAutoPlay(false);
    setResetNonce((n) => n + 1);
  }, []);

  const handleReplay = useCallback(() => {
    setResetNonce((n) => n + 1);
  }, []);

  const handleFrameProgress = useCallback(
    (nextProgress: number, nextTime: number, nextBirdState: string) => {
      setProgress(nextProgress);
      setBeatTimeSec(nextTime);
      setBirdState(nextBirdState);
    },
    []
  );

  // Keyboard shortcuts: 1/2/3 beats, Space play/pause, H toggle HUD, M matrix, Escape close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '1') {
        e.preventDefault();
        handleSelectBeat('see');
      } else if (e.key === '2') {
        e.preventDefault();
        handleSelectBeat('look-at');
      } else if (e.key === '3') {
        e.preventDefault();
        handleSelectBeat('watch');
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((v) => !v);
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setDockOpen((v) => !v);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMatrixOpen((v) => !v);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (matrixOpen) {
          setMatrixOpen(false);
        } else {
          onClose?.();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectBeat, matrixOpen, onClose]);

  const progressPct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const ringCircumference = 2 * Math.PI * 10;
  const ringOffset = ringCircumference * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <div
      data-testid="sight-cinema-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Sight Cinema: See, Look at, Watch"
      className="fixed inset-0 z-[120] bg-[#070b14] text-slate-100 select-none overflow-hidden"
    >
      {/* Full-viewport 3D Screening Room & Nested Curved 2.39:1 Screen */}
      <div className="absolute inset-0">
        <SightCinemaStage
          activeBeat={activeBeat}
          autoPlay={autoPlay}
          onBeatChange={setActiveBeat}
          onFrameProgress={handleFrameProgress}
          reducedMotion={reducedMotion}
          soundEnabled={!muted}
          resetNonce={resetNonce}
        />
      </div>

      {/* Top-Left Understated Beat Caption Pill (zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 z-10 max-w-[min(420px,calc(100vw-88px))]">
        <div
          data-testid="sight-cinema-caption"
          className="rounded-xl border border-slate-700/70 bg-[#0b111d]/92 px-3.5 py-2.5 shadow-lg"
        >
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide uppercase text-emerald-300">
            <Film className="w-3.5 h-3.5 shrink-0" />
            <span>
              Beat {spec.order} / 3 · {spec.verb}
            </span>
          </div>
          <p className="text-sm font-semibold text-white mt-0.5 leading-snug">
            {spec.captionMarker}
          </p>
          <p className="text-[11px] text-slate-300/90 mt-0.5 leading-snug">
            {spec.tagline}
          </p>
        </div>
      </div>

      {/* Top-Right Close Button */}
      {onClose && (
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            data-testid="sight-cinema-close"
            onClick={onClose}
            aria-label="Close Sight Cinema"
            className="min-w-[40px] min-h-[40px] px-3 rounded-xl border border-slate-700/80 bg-[#0b111d]/92 hover:bg-[#162033] text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <X className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      )}

      {/* Subtle Bottom Bezel Continuity Film-Reel Progress Strip + Ring */}
      {!dockOpen && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 z-10 w-[min(460px,calc(100vw-32px))] rounded-full border border-slate-700/70 bg-[#0a0f1a]/92 px-3 py-1.5 flex items-center gap-2.5">
          <svg className="w-6 h-6 shrink-0 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke="rgba(148,163,184,0.28)"
              strokeWidth="2.5"
            />
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="2.5"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              strokeLinecap="round"
            />
          </svg>
          <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-300 tabular-nums whitespace-nowrap shrink-0">
            {beatTimeSec.toFixed(1)}s
          </span>
        </div>
      )}

      {/* Toggleable 3x5 Summary Contrast Matrix Panel */}
      {matrixOpen && (
        <div
          data-testid="sight-cinema-matrix-panel"
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 w-[min(860px,calc(100vw-24px))] max-h-[58vh] overflow-auto rounded-2xl border border-slate-600/80 bg-[#0b111d]/96 shadow-2xl p-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-700/70">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-300 shrink-0" />
              <h3 className="text-sm font-bold text-white">
                Summary Contrast Matrix — see / look at / watch
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setMatrixOpen(false)}
              aria-label="Close contrast matrix"
              className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-700 hover:bg-slate-800 flex items-center justify-center text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-700/80 text-slate-300 uppercase tracking-wider text-[10px]">
                  <th className="py-2 pr-3 font-bold">Beat</th>
                  <th className="py-2 px-3 font-bold">Head &amp; Stride</th>
                  <th className="py-2 px-3 font-bold">Whiskers &amp; Nose</th>
                  <th className="py-2 px-3 font-bold">Eyes</th>
                  <th className="py-2 pl-3 font-bold">Camera / Screen Cue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {SIGHT_BEATS.map((b) => {
                  const isCurrent = b.id === activeBeat;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => handleSelectBeat(b.id)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-emerald-950/60 text-white'
                          : 'text-slate-200 hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-bold whitespace-nowrap">
                        <span className={isCurrent ? 'text-emerald-300' : 'text-amber-200'}>
                          {b.order} · {b.verb}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">{b.matrix.headAndStride}</td>
                      <td className="py-2.5 px-3">{b.matrix.whiskersAndNose}</td>
                      <td className="py-2.5 px-3">{b.matrix.eyes}</td>
                      <td className="py-2.5 pl-3">{b.matrix.cameraCue}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (solid surface, zero backdrop-blur) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(720px,calc(100vw-24px))]">
        <button
          type="button"
          data-testid="sight-cinema-dock-toggle"
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-full border border-slate-700/80 bg-[#0b111d]/92 hover:bg-[#162033] text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full rounded-2xl border border-slate-700/80 bg-[#0b111d]/94 px-3 py-2.5 shadow-2xl space-y-2">
            {/* Continuity Reel Progress Bar + Bird Activity Label */}
            <div className="flex items-center gap-2.5">
              <svg
                className="w-5 h-5 shrink-0 -rotate-90"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="none"
                  stroke="rgba(148,163,184,0.28)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="none"
                  stroke="#6ee7b7"
                  strokeWidth="2.5"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden relative">
                <div
                  className="h-full bg-emerald-400 transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
                {BIRD_STATE_LABELS[birdState] ?? birdState} · {beatTimeSec.toFixed(1)}s
              </span>
            </div>

            {/* Primary Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {SIGHT_BEATS.map((b) => {
                  const active = b.id === activeBeat;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      data-testid={`sight-cinema-beat-${b.id}`}
                      onClick={() => handleSelectBeat(b.id)}
                      aria-pressed={active}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                          : 'bg-[#121b2d] border-slate-700 text-slate-200 hover:bg-[#1a2740]'
                      }`}
                    >
                      {b.order} · {b.verb}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="sight-cinema-autoplay-toggle"
                  onClick={() => setAutoPlay((v) => !v)}
                  className="min-h-[36px] px-2.5 rounded-xl border border-slate-700 bg-[#121b2d] hover:bg-[#1a2740] text-slate-100 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  {autoPlay ? (
                    <>
                      <Pause className="w-3.5 h-3.5 shrink-0" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 shrink-0" />
                      <span>Tour</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-testid="sight-cinema-replay"
                  onClick={handleReplay}
                  aria-label="Replay beat"
                  className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-700 bg-[#121b2d] hover:bg-[#1a2740] text-slate-200 flex items-center justify-center shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="sight-cinema-matrix-toggle"
                  onClick={() => setMatrixOpen((v) => !v)}
                  aria-pressed={matrixOpen}
                  className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    matrixOpen
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-[#121b2d] border-slate-700 text-slate-100 hover:bg-[#1a2740]'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Matrix</span>
                </button>
                <button
                  type="button"
                  data-testid="sight-cinema-mute-toggle"
                  onClick={() => setMuted((v) => !v)}
                  aria-label={muted ? 'Unmute chirp sound' : 'Mute chirp sound'}
                  className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-700 bg-[#121b2d] hover:bg-[#1a2740] text-slate-200 flex items-center justify-center shrink-0"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
