import React, { useState } from 'react';
import {
  Cloud,
  Coins,
  Eye,
  Glasses,
  HardDrive,
  Languages,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BadgeActionTarget } from '../engine/badgesEngine';
import {
  CAT_PERSONA_CATALOG,
  INITIAL_COINS,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { AgeTrack, CatPersonaId, UserProgress } from '../types/learning';
import { LinkedAccountSummary } from '../types/multiplayer';
import { BadgesGallery } from './BadgesGallery';

interface ProfileViewProps {
  progress: UserProgress;
  linkedAccount?: LinkedAccountSummary | null;
  onSelectTrack: (track: AgeTrack) => void;
  onSetDailyGoal: (xp: number) => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onToggleRussian: () => void;
  onToggleProfessor: () => void;
  onToggleReducedMotion: () => void;
  onToggleStaticSceneMode: () => void;
  onResetProgress: () => void;
  onBadgeAction?: (target: BadgeActionTarget) => void;
  onOpenOutfitShop?: () => void;
  onSelectPersona?: (persona: CatPersonaId) => void;
  onOpenAccountSync?: () => void;
}

const TRACK_DETAILS: { id: AgeTrack; title: string; subtitle: string }[] = [
  {
    id: 'kids',
    title: 'Kids (Ages 5–11)',
    subtitle: 'Friendly wording and gentle visual notes (same CEFR lesson scope).',
  },
  {
    id: 'teens',
    title: 'Teens (Ages 12–17)',
    subtitle: 'Everyday grammar contrasts and crisp scenario explanations.',
  },
  {
    id: 'adults',
    title: 'Adults (Ages 18+)',
    subtitle: 'Direct structure summaries and practical workplace/daily transfer.',
  },
];

const DAILY_GOALS = [30, 60, 100];

export const ProfileView: React.FC<ProfileViewProps> = ({
  progress,
  linkedAccount,
  onSelectTrack,
  onSetDailyGoal,
  onToggleSound,
  onToggleVoice,
  onToggleRussian,
  onToggleProfessor,
  onToggleReducedMotion,
  onToggleStaticSceneMode,
  onResetProgress,
  onBadgeAction,
  onOpenOutfitShop,
  onSelectPersona,
  onOpenAccountSync,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const coins = progress.coins ?? INITIAL_COINS;
  const activePersona = progress.activeCatPersona ?? 'classic';
  const equippedCount = resolveEffectiveEquippedOutfits(progress).length;

  return (
    <div className="space-y-6" data-testid="profile-view">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Learner Profile &amp; Accessibility
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Personalize explanation tone, daily study target, audio, motion, and explore your cat badges gallery.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (5 cols): Audience Track + Daily Goal + Storage/Reset */}
        <div className="lg:col-span-5 space-y-5">
          {/* Audience Track Selection */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Audience Track
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjusts tone and hints — independent from estimated English level (A1–C2).
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {TRACK_DETAILS.map((item) => {
                const active = progress.track === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTrack(item.id)}
                    aria-pressed={active}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                      active
                        ? 'bg-emerald-50 border-emerald-500'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Daily Goal XP */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              Daily XP Goal
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {DAILY_GOALS.map((goal) => {
                const active = progress.dailyGoalXp === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onSetDailyGoal(goal)}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold tabular-nums transition-colors ${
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
          </section>

          {/* Cat Mascot Switcher, Coins & Outfit Shop */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5" data-testid="profile-mascot-switcher">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Teacher Mascot &amp; Outfit Shop
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Switch mascot across all 311 lessons, Kids ABC, 3D Lab, Arcade, and Cat Town.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1 shrink-0">
                <Coins className="w-3.5 h-3.5 text-amber-600" />
                {coins} Coins
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {CAT_PERSONA_CATALOG.map((persona) => {
                const isSelected = activePersona === persona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    data-testid={`profile-persona-${persona.id}`}
                    onClick={() => onSelectPersona?.(persona.id)}
                    aria-pressed={isSelected}
                    className={`rounded-xl border p-3.5 text-left transition-colors flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex items-center -space-x-1 shrink-0">
                          <span
                            className="w-4 h-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: persona.coatColors[0] }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: persona.coatColors[1] }}
                          />
                        </div>
                        <span className="text-sm font-bold text-slate-900">
                          {persona.name}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          isSelected ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {isSelected ? 'Active' : 'Select'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-snug">
                      {persona.highlights.join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>

            {onOpenOutfitShop && (
              <button
                type="button"
                data-testid="profile-open-outfit-shop"
                onClick={onOpenOutfitShop}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4 text-[#6ED3A7]" />
                Open Cat Outfit Shop ({equippedCount} equipped)
              </button>
            )}
          </section>

          {/* Optional Cloud Save & Reset */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            {onOpenAccountSync && (
              <div className="pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                    {linkedAccount ? `Synced: ${linkedAccount.email}` : 'Save Across Devices (Optional)'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {linkedAccount
                      ? 'Progress & shop outfits sync automatically.'
                      : 'Link an email anytime to back up progress & purchases.'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="profile-account-sync-btn"
                  onClick={onOpenAccountSync}
                  className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 shrink-0"
                >
                  {linkedAccount ? 'Manage' : 'Link Email'}
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <HardDrive className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Progress is saved on this device in local browser storage.</span>
            </div>

            <div className="pt-2 border-t border-slate-100">
              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="min-h-[40px] text-xs font-semibold text-rose-700 hover:text-rose-800 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset learning progress
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-700">
                    Clear all XP, review queue, badges, and completed lessons?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmingReset(false);
                      }}
                      className="min-h-[40px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column (7 cols): Language, Audio, Motion & 3D Settings */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          <div className="px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Language, Audio &amp; Scene Preferences
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleRussian}
            aria-pressed={progress.showRussian}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Languages className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Russian Explanations (EN + RU)
                </p>
                <p className="text-xs text-slate-500">
                  Show concise Russian support notes beneath English examples
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[44px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
                progress.showRussian
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {progress.showRussian ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleReducedMotion}
            aria-pressed={progress.reducedMotion}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <SlidersHorizontal className="w-5 h-5 text-slate-700 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Reduced Motion Mode</p>
                <p className="text-xs text-slate-500">
                  Snap cat scenes directly to endpoint states without sliding
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[44px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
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
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Eye className="w-5 h-5 text-slate-700 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Static 2D Scene Mode</p>
                <p className="text-xs text-slate-500">
                  Use lightweight vector illustrations instead of interactive 3D
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[44px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
                progress.staticSceneMode
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {progress.staticSceneMode ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={progress.soundEnabled}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {progress.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-emerald-700 shrink-0" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400 shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900">Sound Effects</p>
                <p className="text-xs text-slate-500">Chimes and cat chirps during lessons</p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[44px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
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
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Volume2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">English Voice</p>
                <p className="text-xs text-slate-500">Plays only when you tap Listen or Hear</p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[44px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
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
            onClick={onToggleProfessor}
            aria-pressed={progress.professorAccessories}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Glasses className="w-5 h-5 text-slate-700 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Professor Whiskers Outfit</p>
                <p className="text-xs text-slate-500">Keep glasses and bow tie on in all scenes</p>
              </div>
            </div>
            <span
              className={`shrink-0 min-w-[44px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
                progress.professorAccessories
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {progress.professorAccessories ? 'On' : 'Off'}
            </span>
          </button>
        </section>
      </div>

      <BadgesGallery progress={progress} onActionTarget={onBadgeAction} />
    </div>
  );
};
