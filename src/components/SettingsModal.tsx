import React, { useEffect } from 'react';
import {
  Eye,
  Languages,
  SlidersHorizontal,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AgeTrack, UserProgress } from '../types/learning';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: UserProgress;
  onSelectTrack: (track: AgeTrack) => void;
  onToggleRussian: () => void;
  onSetDailyGoal: (dailyGoalXp: number) => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onToggleReducedMotion: () => void;
  onToggleStaticSceneMode: () => void;
  onOpenProfile: () => void;
}

const TRACK_OPTIONS: { id: AgeTrack; label: string; ageNote: string }[] = [
  { id: 'kids', label: 'Kids', ageNote: 'Ages 5–11' },
  { id: 'teens', label: 'Teens', ageNote: 'Ages 12–17' },
  { id: 'adults', label: 'Adults', ageNote: 'Ages 18+' },
];

const DAILY_GOAL_PRESETS = [30, 60, 100];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  progress,
  onSelectTrack,
  onToggleRussian,
  onSetDailyGoal,
  onToggleSound,
  onToggleVoice,
  onToggleReducedMotion,
  onToggleStaticSceneMode,
  onOpenProfile,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      data-testid="settings-modal"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Learning Settings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize your learning track, Russian hints, daily goal, and 3D preferences.
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-modal-close-btn"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Age / Learning Track */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <label className="text-xs font-bold text-slate-900">
                Age / Learning Track
              </label>
              <span className="text-[11px] text-slate-500">
                Tailors explanation tone &amp; vocabulary notes
              </span>
            </div>
            <div
              role="group"
              aria-label="Age or learning track"
              className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200"
            >
              {TRACK_OPTIONS.map((opt) => {
                const active = progress.track === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`settings-track-${opt.id}`}
                    onClick={() => onSelectTrack(opt.id)}
                    aria-pressed={active}
                    className={`py-2 px-3 rounded-lg text-center transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="block text-xs font-bold">{opt.label}</span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">
                      {opt.ageNote}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RU Hints Toggle */}
          <button
            type="button"
            data-testid="settings-ru-hints-toggle"
            onClick={onToggleRussian}
            aria-pressed={progress.showRussian}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <Languages className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">RU Hints</p>
                <p className="text-xs text-slate-500">
                  Show Russian translations in lessons and clickable word popovers
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[46px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
                progress.showRussian
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {progress.showRussian ? 'On' : 'Off'}
            </span>
          </button>

          {/* Daily XP Target */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-900 block">
              Daily XP Goal
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DAILY_GOAL_PRESETS.map((goal) => {
                const active = progress.dailyGoalXp === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    data-testid={`settings-goal-${goal}`}
                    onClick={() => onSetDailyGoal(goal)}
                    aria-pressed={active}
                    className={`h-9 px-3 rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {goal} XP / day
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio & Scene Accessibility Toggles */}
          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={progress.soundEnabled}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                {progress.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span className="text-xs font-semibold text-slate-800">
                  Sound Effects &amp; Cat Meows
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  progress.soundEnabled
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {progress.soundEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={progress.voiceEnabled}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-xs font-semibold text-slate-800">
                  English Voice Pronunciation
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  progress.voiceEnabled
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {progress.voiceEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleReducedMotion}
              aria-pressed={progress.reducedMotion}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-800">
                  Reduced Motion Mode
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  progress.reducedMotion
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {progress.reducedMotion ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleStaticSceneMode}
              aria-pressed={progress.staticSceneMode}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Eye className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-800">
                  Static 2D Scene Mode
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  progress.staticSceneMode
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {progress.staticSceneMode ? 'On' : 'Off'}
              </span>
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="settings-open-profile-btn"
            onClick={onOpenProfile}
            className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <User className="w-3.5 h-3.5" />
            Profile, AI &amp; Badges
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
