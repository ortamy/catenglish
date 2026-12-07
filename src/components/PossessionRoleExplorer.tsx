import React from 'react';
import { Gauge, Play, Users, Volume2 } from 'lucide-react';
import { ExploreOption } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface PossessionRoleExplorerProps {
  options: ExploreOption[];
  selectedIdx: number;
  onSelectIdx: (idx: number) => void;
  onReplay: () => void;
  onSpeak: (text: string) => void;
  showRussian: boolean;
  slowMoEnabled?: boolean;
  onToggleSlowMo?: () => void;
}

export const PossessionRoleExplorer: React.FC<PossessionRoleExplorerProps> = ({
  options,
  selectedIdx,
  onSelectIdx,
  onReplay,
  onSpeak,
  showRussian,
  slowMoEnabled = false,
  onToggleSlowMo,
}) => {
  const current = options[selectedIdx] ?? options[0];
  if (!current) return null;

  const cue = current.roleCue;
  const isHasForm = cue?.verbForm.toLowerCase().startsWith('has');

  return (
    <div data-testid="possession-role-explorer" className="space-y-3.5">
      {/* Interactive Role Selector */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Scene character roles">
        {options.map((opt, idx) => {
          const active = idx === selectedIdx;
          const optIsHas = opt.roleCue?.verbForm.toLowerCase().startsWith('has');
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`role-tab-${opt.roleCue?.pronounKey ?? opt.id}`}
              onClick={() => onSelectIdx(idx)}
              aria-pressed={active}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors flex items-center gap-2 ${
                active
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span>{opt.roleCue?.shortLabel ?? opt.label}</span>
              {opt.roleCue && (
                <span
                  className={`text-[11px] font-semibold ${
                    active
                      ? optIsHas
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                      : optIsHas
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {opt.roleCue.verbForm}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Scene Role & Physical Cue Card */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        {cue && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <div className="flex items-center gap-2 text-xs">
              <Users className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="font-bold text-slate-900">{cue.roleBadge}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 font-medium">{cue.personRole}</span>
            </div>
            <span
              className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md border ${
                isHasForm
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              {cue.verbForm}
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <p className="text-base sm:text-lg font-bold text-slate-900">
              <InteractiveText as="span" text={current.exampleSentence} />
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              <InteractiveText as="span" text={current.explanation} />
            </p>
            {showRussian && (
              <p className="text-xs text-slate-500 leading-relaxed">{current.ruExplanation}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSpeak(current.exampleSentence)}
              aria-label={`Listen: ${current.exampleSentence}`}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay 3D role demonstration"
              title="Replay scene"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>
        </div>

        {/* Physical 3D Cue + Slow-Mo / Replay Bar */}
        <div className="rounded-lg bg-white border border-slate-200/90 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-slate-800 leading-snug">
              3D Stage Cue:{' '}
              <span className="font-normal text-slate-700">
                {cue?.cueSummary ?? current.physicsCue}
              </span>
            </p>
            {showRussian && (cue?.ruCueSummary || current.ruPhysicsCue) && (
              <p className="text-[11px] text-slate-500 leading-snug">
                3D-подсказка: {cue?.ruCueSummary ?? current.ruPhysicsCue}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleSlowMo && (
              <button
                type="button"
                data-testid="explore-slowmo-toggle"
                aria-pressed={slowMoEnabled}
                onClick={onToggleSlowMo}
                className={`min-h-[40px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                  slowMoEnabled
                    ? 'bg-amber-50 border-amber-400 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                {slowMoEnabled ? 'Slow-Mo On' : 'Slow-Mo'}
              </button>
            )}
            <button
              type="button"
              data-testid="explore-replay-btn"
              onClick={onReplay}
              className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 transition-colors"
            >
              <Play className="w-3 h-3 fill-current" />
              Replay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
