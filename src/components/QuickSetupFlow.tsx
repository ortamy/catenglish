import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import type { AgeTrack, PreferredCefrChoice } from '../types/learning';

export const ONBOARDING_TRACK_OPTIONS: {
  id: AgeTrack;
  label: string;
  hint: string;
  outcome: string;
}[] = [
  {
    id: 'kids',
    label: 'Kids · 6–11',
    hint: 'Playful 3D cubes & gentle stories',
    outcome: 'Starts with phonics blocks, short A1 scenes & visual cues.',
  },
  {
    id: 'teens',
    label: 'Teens · 12–17',
    hint: 'Open world quests & voice chat',
    outcome: 'Unlocks town quests, everyday slang & fast 3D voice tasks.',
  },
  {
    id: 'adults',
    label: 'Adults · 18+',
    hint: 'Direct grammar physics & fast drills',
    outcome: 'Focuses on live speaking clubs, clean contrast & A1–C2 fluency.',
  },
];

export const ONBOARDING_LEVEL_OPTIONS: {
  id: PreferredCefrChoice;
  label: string;
  hint: string;
}[] = [
  { id: 'A1', label: 'A1 · Beginner', hint: 'Core sentences, prepositions & basics' },
  { id: 'A2', label: 'A2 · Elementary', hint: 'Everyday stories, modals & phrasals' },
  {
    id: 'B1+',
    label: 'B1+ · Intermediate & Up',
    hint: 'Fluency nuance, debates & advanced structure',
  },
];

interface QuickSetupFlowProps {
  isOpen: boolean;
  initialTrack: AgeTrack;
  initialLevel?: PreferredCefrChoice;
  onConfirm: (track: AgeTrack, level: PreferredCefrChoice) => void;
  onSkip: () => void;
  onClose?: () => void;
}

export const QuickSetupFlow: React.FC<QuickSetupFlowProps> = ({
  isOpen,
  initialTrack,
  initialLevel = 'A1',
  onConfirm,
  onSkip,
  onClose,
}) => {
  const { t } = useI18n();
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTrack, setSelectedTrack] = useState<AgeTrack>(initialTrack);
  const [selectedLevel, setSelectedLevel] = useState<PreferredCefrChoice>(initialLevel);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setSelectedTrack(initialTrack);
    setSelectedLevel(initialLevel);
  }, [isOpen, initialTrack, initialLevel]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        (onClose ?? onSkip)();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, onSkip]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        aria-hidden="true"
        data-testid="quick-setup-backdrop"
        onClick={onClose ?? onSkip}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label={t('dashboard.setupTrackQuestion')}
        data-testid="dashboard-onboarding-card"
        className="relative z-10 w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-emerald-200 bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-700">
              {t('dashboard.setupStep', { step })}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {step === 1
                ? t('dashboard.setupTrackQuestion')
                : t('dashboard.setupLevelQuestion')}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {step === 2 && (
              <button
                type="button"
                data-testid="onboarding-back-btn"
                onClick={() => setStep(1)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                {t('common.back')}
              </button>
            )}
            <button
              type="button"
              data-testid="onboarding-dismiss-btn"
              onClick={onSkip}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              {t('dashboard.skipForNow')}
            </button>
            {onClose && (
              <button
                type="button"
                data-testid="onboarding-close-btn"
                onClick={onClose}
                aria-label={t('common.close')}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {step === 1 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ONBOARDING_TRACK_OPTIONS.map((opt) => {
              const active = selectedTrack === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`onboarding-track-${opt.id}`}
                  onClick={() => {
                    setSelectedTrack(opt.id);
                    setStep(2);
                  }}
                  className={`text-left rounded-2xl border p-4 transition-colors min-h-[108px] flex flex-col justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    active
                      ? 'border-emerald-500 bg-emerald-50/70'
                      : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{opt.label}</p>
                    <p className="text-xs font-semibold text-emerald-800 mt-0.5">{opt.hint}</p>
                  </div>
                  <p className="text-xs text-slate-600 leading-snug">{opt.outcome}</p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ONBOARDING_LEVEL_OPTIONS.map((lvl) => {
                const active = selectedLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    data-testid={`onboarding-level-${lvl.id}`}
                    onClick={() => setSelectedLevel(lvl.id)}
                    aria-pressed={active}
                    className={`text-left rounded-2xl border p-4 transition-colors min-h-[84px] flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">{lvl.label}</p>
                    <p className="text-xs text-slate-600 mt-1">{lvl.hint}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-600">
                Tailors your Recommended Lessons and Games Hub order for{' '}
                <strong className="font-semibold text-slate-900">{selectedTrack}</strong> at{' '}
                <strong className="font-semibold text-slate-900">{selectedLevel}</strong>.
              </p>
              <button
                type="button"
                data-testid="onboarding-confirm-btn"
                onClick={() => onConfirm(selectedTrack, selectedLevel)}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                {t('dashboard.applyPath')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
