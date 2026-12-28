import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { trackProductEvent } from '../engine/productAnalytics';
import type { AgeTrack, PreferredCefrChoice } from '../types/learning';

export type LearnerForChoice = 'self' | 'child' | 'students' | 'skipped';
export type MainLearningGoalChoice =
  | 'speak'
  | 'school'
  | 'travel'
  | 'work-or-study'
  | 'skipped';

export const ONBOARDING_TRACK_OPTIONS: {
  id: AgeTrack;
  label: string;
  hint: string;
  outcome: string;
}[] = [
  {
    id: 'kids',
    label: 'Kids · 6–11',
    hint: 'Pictures, words and stories',
    outcome: 'Short visual lessons, three games and stars.',
  },
  {
    id: 'teens',
    label: 'Teens · 12–17',
    hint: 'Quests and visual lessons',
    outcome: 'Level-based lessons and Meowland 3D adventures.',
  },
  {
    id: 'adults',
    label: 'Adults · 18+',
    hint: 'Real-life English and practice',
    outcome: 'Targeted lessons and practice at your level.',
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

export const ONBOARDING_WHO_OPTIONS: {
  id: Exclude<LearnerForChoice, 'skipped'>;
  labelKey: 'quickSetup.who.self' | 'quickSetup.who.child' | 'quickSetup.who.students';
  hintKey:
    | 'quickSetup.who.selfHint'
    | 'quickSetup.who.childHint'
    | 'quickSetup.who.studentsHint';
}[] = [
  {
    id: 'self',
    labelKey: 'quickSetup.who.self',
    hintKey: 'quickSetup.who.selfHint',
  },
  {
    id: 'child',
    labelKey: 'quickSetup.who.child',
    hintKey: 'quickSetup.who.childHint',
  },
  {
    id: 'students',
    labelKey: 'quickSetup.who.students',
    hintKey: 'quickSetup.who.studentsHint',
  },
];

export const ONBOARDING_GOAL_OPTIONS: {
  id: Exclude<MainLearningGoalChoice, 'skipped'>;
  labelKey:
    | 'quickSetup.goal.speak'
    | 'quickSetup.goal.school'
    | 'quickSetup.goal.travel'
    | 'quickSetup.goal.workOrStudy';
  hintKey:
    | 'quickSetup.goal.speakHint'
    | 'quickSetup.goal.schoolHint'
    | 'quickSetup.goal.travelHint'
    | 'quickSetup.goal.workOrStudyHint';
}[] = [
  {
    id: 'speak',
    labelKey: 'quickSetup.goal.speak',
    hintKey: 'quickSetup.goal.speakHint',
  },
  {
    id: 'school',
    labelKey: 'quickSetup.goal.school',
    hintKey: 'quickSetup.goal.schoolHint',
  },
  {
    id: 'travel',
    labelKey: 'quickSetup.goal.travel',
    hintKey: 'quickSetup.goal.travelHint',
  },
  {
    id: 'work-or-study',
    labelKey: 'quickSetup.goal.workOrStudy',
    hintKey: 'quickSetup.goal.workOrStudyHint',
  },
];

type SetupStep = 1 | 2 | 3 | 4;

interface QuickSetupFlowProps {
  isOpen: boolean;
  initialTrack: AgeTrack;
  initialLevel?: PreferredCefrChoice;
  initialLearnerFor?: LearnerForChoice;
  initialMainLearningGoal?: MainLearningGoalChoice;
  onConfirm: (
    track: AgeTrack,
    level: PreferredCefrChoice,
    learnerFor: LearnerForChoice,
    mainLearningGoal: MainLearningGoalChoice
  ) => void;
  onSkip: (
    track: AgeTrack,
    level: PreferredCefrChoice,
    learnerFor: LearnerForChoice,
    mainLearningGoal: MainLearningGoalChoice
  ) => void;
  onClose?: () => void;
}

export const QuickSetupFlow: React.FC<QuickSetupFlowProps> = ({
  isOpen,
  initialTrack,
  initialLevel = 'A1',
  initialLearnerFor,
  initialMainLearningGoal,
  onConfirm,
  onSkip,
  onClose,
}) => {
  const { t, locale } = useI18n();
  const localized=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
  const tracks={kids:[localized('Kids · 6–11','Дети · 6–11','Niños · 6–11'),localized('Scenes, games and stars','Сцены, игры и звёзды','Escenas, juegos y estrellas')],teens:[localized('Teens · 12–17','Подростки · 12–17','Adolescentes · 12–17'),localized('Lessons and Meowland quests','Уроки и Meowland','Lecciones y aventuras Meowland')],adults:[localized('Adults · 18+','Взрослые · 18+','Adultos · 18+'),localized('Real-life English','Английский для жизни','Inglés para la vida')]};
  const [step, setStep] = useState<SetupStep>(1);
  const [selectedTrack, setSelectedTrack] = useState<AgeTrack>(initialTrack);
  const [selectedLevel, setSelectedLevel] = useState<PreferredCefrChoice>(initialLevel);
  const [selectedLearnerFor, setSelectedLearnerFor] = useState<LearnerForChoice>(
    initialLearnerFor ?? 'skipped'
  );
  const [selectedGoal, setSelectedGoal] = useState<MainLearningGoalChoice>(
    initialMainLearningGoal ?? 'skipped'
  );

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setSelectedTrack(initialTrack);
    setSelectedLevel(initialLevel);
    setSelectedLearnerFor(initialLearnerFor ?? 'skipped');
    setSelectedGoal(initialMainLearningGoal ?? 'skipped');
  }, [isOpen, initialTrack, initialLevel, initialLearnerFor, initialMainLearningGoal]);

  useEffect(()=>{if(isOpen)trackProductEvent('audience_setup_started');},[isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (step === 2) {
      trackProductEvent('goal_question_viewed', { questionId: 'learner_for' });
    } else if (step === 3) {
      trackProductEvent('goal_question_viewed', { questionId: 'main_goal' });
    }
  }, [isOpen, step]);

  const handleSkipCurrent = () => {
    // Age/learner audience is required; goals and level can be skipped.
    if (step < 3) {onClose?.();return;}
    if (step === 2) {
      trackProductEvent('goal_question_skipped', { questionId: 'learner_for' });
    } else if (step === 3) {
      trackProductEvent('goal_question_skipped', { questionId: 'main_goal' });
    }
    const finalWho: LearnerForChoice =
      selectedLearnerFor && selectedLearnerFor !== 'skipped'
        ? selectedLearnerFor
        : 'skipped';
    const finalGoal: MainLearningGoalChoice =
      selectedGoal && selectedGoal !== 'skipped' ? selectedGoal : 'skipped';
    onSkip(selectedTrack, selectedLevel, finalWho, finalGoal);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (onClose) {
          onClose();
        } else {
          handleSkipCurrent();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  const headingText =
    step === 1
      ? t('dashboard.setupTrackQuestion')
      : step === 2
        ? t('quickSetup.whoQuestion')
        : step === 3
          ? t('quickSetup.goalQuestion')
          : t('dashboard.setupLevelQuestion');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      <div
        aria-hidden="true"
        data-testid="quick-setup-backdrop"
        onClick={onClose ?? handleSkipCurrent}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label={headingText}
        data-testid="dashboard-onboarding-card"
        className="relative z-10 w-full max-w-2xl max-h-full overflow-y-auto rounded-3xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[var(--surface-card)] p-4 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {t('dashboard.setupStep', { step, total: 4 })}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-1">
              {headingText}
            </h2>
            {step === 2 && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                {t('quickSetup.whoSubtitle')}
              </p>
            )}
            {step === 3 && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                {t('quickSetup.goalSubtitle')}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {step > 1 && (
              <button
                type="button"
                data-testid="onboarding-back-btn"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as SetupStep) : 1))}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                {t('common.back')}
              </button>
            )}
            <button
              type="button"
              data-testid="onboarding-dismiss-btn"
              onClick={handleSkipCurrent}
              disabled={step < 3}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              {t('dashboard.skipForNow')}
            </button>
            {onClose && (
              <button
                type="button"
                data-testid="onboarding-close-btn"
                onClick={onClose}
                aria-label={t('common.close')}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Step 1: Age Group */}
        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ONBOARDING_TRACK_OPTIONS.map((opt) => {
              const active = selectedTrack === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`onboarding-track-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedTrack(opt.id);
                    setStep(2);
                  }}
                  className={`w-full text-left rounded-2xl border p-4 transition-colors min-h-[108px] flex flex-col justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    active
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{tracks[opt.id][0]}</p>
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-0.5">
                      {tracks[opt.id][1]}
                    </p>
                  </div>

                </button>
              );
            })}
          </div>
        )}

        {/* Step 2: Q1 — Who is learning? */}
        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ONBOARDING_WHO_OPTIONS.map((opt) => {
              const active = selectedLearnerFor === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`onboarding-who-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedLearnerFor(opt.id);
                    if(opt.id==='child'){setSelectedTrack('kids');setSelectedLevel('A1');}
                    trackProductEvent('goal_question_answered', {
                      questionId: 'learner_for',
                      value: opt.id,
                    });
                    setStep(3);
                  }}
                  className={`w-full text-left rounded-2xl border p-4 transition-colors min-h-[84px] flex flex-col justify-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    active
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{t(opt.labelKey)}</p>
                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">{t(opt.hintKey)}</p>
                </button>
              );
            })}
          </div>
        )}

        {/* Step 3: Q2 — What's the main goal? */}
        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ONBOARDING_GOAL_OPTIONS.map((opt) => {
              const active = selectedGoal === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`onboarding-goal-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedGoal(opt.id);
                    trackProductEvent('goal_question_answered', {
                      questionId: 'main_goal',
                      value: opt.id,
                    });
                    setStep(4);
                  }}
                  className={`w-full text-left rounded-2xl border p-4 transition-colors min-h-[76px] flex flex-col justify-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    active
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{t(opt.labelKey)}</p>
                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">{t(opt.hintKey)}</p>
                </button>
              );
            })}
          </div>
        )}

        {/* Step 4: Starting Level */}
        {step === 4 && (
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
                    className={`w-full text-left rounded-2xl border p-4 transition-colors min-h-[84px] flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                        : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{lvl.label}</p>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1">{lvl.hint}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)]">
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                Tailors your Recommended Lessons and Games Hub order for{' '}
                <strong className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">{selectedTrack}</strong> at{' '}
                <strong className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">{selectedLevel}</strong>.
              </p>
              <button
                type="button"
                data-testid="onboarding-confirm-btn"
                onClick={() =>
                  onConfirm(
                    selectedTrack,
                    selectedLevel,
                    selectedLearnerFor,
                    selectedGoal
                  )
                }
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
