import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertCircle,
  Award,
  Bot,
  CheckCircle2,
  Cloud,
  Cpu,
  Eye,
  EyeOff,
  Gamepad2,
  Glasses,
  HardDrive,
  KeyRound,
  Languages,
  Loader2,
  Moon,
  Play,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  detectSeasonFromDate,
  type SeasonalPreference,
} from '../engine/seasonalThemeEngine';
import type { UiTheme } from '../engine/uiThemeEngine';
import {
  QUIET_BACKDROP_PRESET,
  QUIET_DIALOG_PRESET,
  QUIET_TAB_INDICATOR_TRANSITION,
} from '../engine/quietMotion';
import { neuralTts } from '../audio/neuralTtsService';
import { playCatChirp, playCatMeow } from '../audio/soundEffects';
import { VOICE_PRESET_LIST } from '../audio/ttsVoices';
import {
  CAT_PERSONA_CATALOG,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { DEFAULT_AI_PROVIDER_CONFIG } from '../engine/progressEngine';
import {
  AiConnectionTestResult,
  testAiProviderConnection,
} from '../engine/talkAiService';
import { useI18n } from '../context/I18nContext';
import {
  SUPPORTED_UI_LOCALES,
  type ScaffoldingMode,
  type UiLocale,
} from '../i18n/index';
import {
  AgeTrack,
  AiProviderConfig,
  AiProviderMode,
  CatPersonaId,
  TalkDifficultyPreference,
  UserProgress,
} from '../types/learning';
import { LinkedAccountSummary } from '../types/multiplayer';

type SettingsSectionTab = 'learning' | 'audio-3d' | 'ai' | 'account';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: UserProgress;
  linkedAccount?: LinkedAccountSummary | null;
  onSelectTrack: (track: AgeTrack) => void;
  onSelectUiLocale?: (locale: UiLocale) => void;
  onSelectScaffoldingMode?: (mode: ScaffoldingMode) => void;
  onToggleRussian: () => void;
  onSetDailyGoal: (dailyGoalXp: number) => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onToggleReducedMotion: () => void;
  onToggleStaticSceneMode: () => void;
  seasonalPreference?: SeasonalPreference;
  onSelectSeasonalPreference?: (pref: SeasonalPreference) => void;
  uiTheme?: UiTheme;
  onSelectUiTheme?: (theme: UiTheme) => void;
  onToggleProfessor: () => void;
  onToggleSleuthpawyJoystick?: () => void;
  onSelectPersona?: (persona: CatPersonaId) => void;
  onOpenOutfitShop?: () => void;
  onUpdateAiConfig?: (config: AiProviderConfig) => void;
  onSelectTalkDifficulty?: (pref: TalkDifficultyPreference) => void;
  onOpenAccountSync?: () => void;
  onResetProgress: () => void;
  onOpenProfile: () => void;
  onChangeCatMeowVolume?: (vol: number) => void;
  onChangeUiChirpVolume?: (vol: number) => void;
  onChangeSpeechVolume?: (vol: number) => void;
}

const TRACK_OPTIONS: { id: AgeTrack; label: string; ageNote: string; subtitle: string }[] = [
  {
    id: 'kids',
    label: 'Kids',
    ageNote: 'Ages 5–11',
    subtitle: 'Friendly wording & gentle visual notes.',
  },
  {
    id: 'teens',
    label: 'Teens',
    ageNote: 'Ages 12–17',
    subtitle: 'Everyday contrasts & crisp explanations.',
  },
  {
    id: 'adults',
    label: 'Adults',
    ageNote: 'Ages 18+',
    subtitle: 'Direct structure summaries & daily transfer.',
  },
];

const DAILY_GOAL_PRESETS = [30, 60, 100];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  progress,
  linkedAccount,
  onSelectTrack,
  onSelectUiLocale,
  onSelectScaffoldingMode,
  onToggleRussian,
  onSetDailyGoal,
  onToggleSound,
  onToggleVoice,
  onToggleReducedMotion,
  onToggleStaticSceneMode,
  seasonalPreference = 'auto',
  onSelectSeasonalPreference,
  uiTheme = 'light',
  onSelectUiTheme,
  onToggleProfessor,
  onToggleSleuthpawyJoystick,
  onSelectPersona,
  onOpenOutfitShop,
  onUpdateAiConfig,
  onSelectTalkDifficulty,
  onOpenAccountSync,
  onResetProgress,
  onOpenProfile,
  onChangeCatMeowVolume,
  onChangeUiChirpVolume,
  onChangeSpeechVolume,
}) => {
  const { locale, scaffoldingMode, t } = useI18n();
  const [activeSection, setActiveSection] = useState<SettingsSectionTab>('learning');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [showPaidApiKey, setShowPaidApiKey] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<AiConnectionTestResult | null>(null);

  const settingsTabs: { id: SettingsSectionTab; label: string }[] = [
    { id: 'learning', label: t('settings.tab.learning') },
    { id: 'audio-3d', label: t('settings.tab.audio3d') },
    { id: 'ai', label: t('settings.tab.ai') },
    { id: 'account', label: t('settings.tab.account') },
  ];

  const scaffoldingOptions: {
    id: ScaffoldingMode;
    title: string;
    desc: string;
  }[] = [
    {
      id: 'guided',
      title: t('settings.scaffolding.guided.title'),
      desc: t('settings.scaffolding.guided.desc'),
    },
    {
      id: 'light',
      title: t('settings.scaffolding.light.title'),
      desc: t('settings.scaffolding.light.desc'),
    },
    {
      id: 'english-only',
      title: t('settings.scaffolding.englishOnly.title'),
      desc: t('settings.scaffolding.englishOnly.desc'),
    },
  ];

  const ttsStatus = useSyncExternalStore(
    neuralTts.subscribeStatus,
    neuralTts.getStatus,
    neuralTts.getStatus
  );
  const ttsSettings = useSyncExternalStore(
    neuralTts.subscribeSettings,
    neuralTts.getSettings,
    neuralTts.getSettings
  );

  useEffect(() => {
    if (!isOpen) {
      setConfirmingReset(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activePersona = progress.activeCatPersona ?? 'classic';
  const equippedCount = resolveEffectiveEquippedOutfits(progress).length;
  const aiConfig: AiProviderConfig = progress.aiProviderConfig ?? DEFAULT_AI_PROVIDER_CONFIG;
  const talkLevelPref: TalkDifficultyPreference = progress.talkDifficultyPreference ?? 'auto';

  const handleAiModeChange = (mode: AiProviderMode) => {
    setConnectionResult(null);
    onUpdateAiConfig?.({ ...aiConfig, mode });
  };

  const handleAiFieldChange = (patch: Partial<AiProviderConfig>) => {
    setConnectionResult(null);
    onUpdateAiConfig?.({ ...aiConfig, ...patch });
  };

  const handleRunConnectionTest = async () => {
    setTestingConnection(true);
    try {
      const res = await testAiProviderConnection(aiConfig);
      setConnectionResult(res);
    } finally {
      setTestingConnection(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="settings-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          data-testid="settings-modal"
          {...QUIET_BACKDROP_PRESET}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <m.div
            key="settings-modal-panel"
            {...QUIET_DIALOG_PRESET}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] shadow-2xl overflow-hidden flex flex-col max-h-full"
          >
        {/* Modal Header */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]"
            >
              {t('settings.title')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
              {t('settings.subtitle')}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-modal-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Appearance (Light / Dark) Quick Switch Bar */}
        {onSelectUiTheme && (
          <div
            data-testid="settings-theme-switcher"
            className="px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-[var(--border-subtle)] bg-slate-50/50 dark:bg-[var(--surface-subtle)] flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] leading-tight">
                {t('settings.themeTitle')}
              </p>
              <p className="hidden sm:block text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5 truncate">
                {t('settings.themeDesc')}
              </p>
            </div>
            <div
              role="group"
              aria-label={t('settings.themeTitle')}
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] shrink-0"
            >
              {(
                [
                  { id: 'light', labelKey: 'settings.theme.light', Icon: Sun },
                  { id: 'dark', labelKey: 'settings.theme.dark', Icon: Moon },
                ] as const
              ).map(({ id, labelKey, Icon }) => {
                const active = uiTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`settings-theme-${id}`}
                    aria-pressed={active}
                    onClick={() => onSelectUiTheme(id)}
                    className={`min-h-[38px] sm:min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
                      active
                        ? 'bg-white dark:bg-[var(--surface-elevated)] text-slate-900 dark:text-[var(--text-primary)] border border-slate-200/80 dark:border-[var(--border-strong)] shadow-xs'
                        : 'text-slate-600 dark:text-[var(--text-muted)] border border-transparent hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active
                          ? id === 'dark'
                            ? 'text-emerald-400'
                            : 'text-amber-500'
                          : ''
                      }`}
                    />
                    <span>{t(labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-slate-100 dark:border-[var(--border-subtle)] bg-slate-50/70 dark:bg-[var(--surface-subtle)]">
          <div
            role="tablist"
            aria-label={t('settings.title')}
            className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:grid sm:grid-cols-4 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)]"
          >
            {settingsTabs.map((tab) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-testid={`settings-tab-${tab.id}`}
                  aria-selected={active}
                  onClick={() => setActiveSection(tab.id)}
                  className={`relative shrink-0 sm:shrink min-h-[40px] px-3 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap text-center transition-colors border border-transparent ${
                    active
                      ? 'text-slate-900 dark:text-[var(--text-primary)]'
                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId="settings-active-tab-pill"
                      transition={QUIET_TAB_INDICATOR_TRANSITION}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[var(--surface-elevated)] border border-transparent dark:border-[var(--border-strong)] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
          {activeSection === 'learning' && (
            <div className="space-y-5" data-testid="settings-section-learning">
              {/* Interface Language Selector */}
              <div
                className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] p-3.5 space-y-2.5"
                data-testid="settings-language-selector"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5">
                      <Languages className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      {t('settings.languageTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5 leading-snug">
                      {t('settings.languageSubtitle')}
                    </p>
                  </div>
                </div>
                <div
                  role="group"
                  aria-label={t('settings.languageTitle')}
                  className="grid grid-cols-3 gap-2"
                >
                  {SUPPORTED_UI_LOCALES.map((loc) => {
                    const active = locale === loc.code;
                    return (
                      <button
                        key={loc.code}
                        type="button"
                        data-testid={`settings-locale-${loc.code}`}
                        onClick={() => onSelectUiLocale?.(loc.code)}
                        aria-pressed={active}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-slate-900 dark:text-[var(--text-primary)] shadow-2xs'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold">{loc.nativeName}</span>
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-[var(--text-subtle)]'
                            }`}
                          >
                            {loc.shortCode}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] block mt-0.5">
                          {loc.englishName}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] leading-snug">
                  {t('settings.languageExtensible')}
                </p>
              </div>

              {/* Study Scaffolding Mode Selector */}
              <div
                className="space-y-2"
                data-testid="settings-scaffolding-selector"
              >
                <div>
                  <label className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] block">
                    {t('settings.scaffoldingTitle')}
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                    {t('settings.scaffoldingSubtitle')}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label={t('settings.scaffoldingTitle')}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  {scaffoldingOptions.map((modeOpt) => {
                    const active = scaffoldingMode === modeOpt.id;
                    return (
                      <button
                        key={modeOpt.id}
                        type="button"
                        data-testid={`settings-scaffolding-${modeOpt.id}`}
                        onClick={() => onSelectScaffoldingMode?.(modeOpt.id)}
                        aria-pressed={active}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-slate-900 dark:text-[var(--text-primary)]'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <span className="text-xs font-bold block">
                          {modeOpt.title}
                        </span>
                        <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-snug">
                          {modeOpt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-2.5 py-1.5">
                  {t('settings.scaffolding.ruleNotice')}
                </p>
              </div>

              {/* Age / Learning Track */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {t('settings.trackTitle')}
                  </label>
                  <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                    {t('settings.trackIndependent')}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label={t('settings.trackTitle')}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  {TRACK_OPTIONS.map((opt) => {
                    const active = progress.track === opt.id;
                    const labelKey =
                      opt.id === 'kids'
                        ? 'settings.track.kids.label'
                        : opt.id === 'teens'
                          ? 'settings.track.teens.label'
                          : 'settings.track.adults.label';
                    const ageKey =
                      opt.id === 'kids'
                        ? 'settings.track.kids.age'
                        : opt.id === 'teens'
                          ? 'settings.track.teens.age'
                          : 'settings.track.adults.age';
                    const descKey =
                      opt.id === 'kids'
                        ? 'settings.track.kids.desc'
                        : opt.id === 'teens'
                          ? 'settings.track.teens.desc'
                          : 'settings.track.adults.desc';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`settings-track-${opt.id}`}
                        onClick={() => onSelectTrack(opt.id)}
                        aria-pressed={active}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-slate-900 dark:text-[var(--text-primary)]'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-xs font-bold">{t(labelKey)}</span>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                            {t(ageKey)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-snug">
                          {t(descKey)}
                        </p>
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
                className="w-full rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] hover:bg-slate-100/70 dark:hover:bg-[var(--surface-hover)] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                    <Languages className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('settings.ruHintsTitle')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
                      {t('settings.ruHintsDesc')}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 min-w-[46px] px-2.5 py-1 rounded-lg text-center text-xs font-bold ${
                    progress.showRussian
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)]'
                  }`}
                >
                  {progress.showRussian ? t('common.on') : t('common.off')}
                </span>
              </button>

              {/* Daily XP Target */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] block">
                  {t('settings.dailyGoalTitle')}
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
                        className={`min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                          active
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        {t('settings.dailyGoalPerDay', { goal })}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'audio-3d' && (
            <div className="space-y-5" data-testid="settings-section-audio-3d">
              {/* Audio & Scene Accessibility Toggles */}
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] divide-y divide-slate-100 dark:divide-[var(--border-subtle)] overflow-hidden">
                <button
                  type="button"
                  data-testid="settings-sound-toggle"
                  onClick={onToggleSound}
                  aria-pressed={progress.soundEnabled}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {progress.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" />
                    )}
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                        {t('settings.soundTitle')}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        {t('settings.soundDesc')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      progress.soundEnabled
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {progress.soundEnabled ? t('common.on') : t('common.off')}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="settings-voice-toggle"
                  onClick={onToggleVoice}
                  aria-pressed={progress.voiceEnabled}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                        {t('settings.voiceTitle')}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        {t('settings.voiceDesc')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      progress.voiceEnabled
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {progress.voiceEnabled ? t('common.on') : t('common.off')}
                  </span>
                </button>

                {/* Granular Volume Sliders */}
                <div
                  className="px-4 py-3.5 bg-slate-50/60 dark:bg-[var(--surface-subtle)] space-y-3"
                  data-testid="settings-volume-studio"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('settings.volumeStudioTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                      {t('settings.volumeStudioDesc')}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          id: 'cat-meow',
                          label: t('settings.volumeCatMeows'),
                          value: progress.catMeowVolume ?? 1.0,
                          enabled: progress.soundEnabled,
                          testId: 'settings-slider-cat-meow',
                          previewTestId: 'settings-preview-cat-meow',
                          onChange: onChangeCatMeowVolume,
                          onPreview: (vol: number) => playCatMeow(true, 'happy', vol),
                        },
                        {
                          id: 'ui-chirp',
                          label: t('settings.volumeUiChirps'),
                          value: progress.uiChirpVolume ?? 1.0,
                          enabled: progress.soundEnabled,
                          testId: 'settings-slider-ui-chirp',
                          previewTestId: 'settings-preview-ui-chirp',
                          onChange: onChangeUiChirpVolume,
                          onPreview: (vol: number) => playCatChirp(true, vol),
                        },
                        {
                          id: 'speech',
                          label: t('settings.volumeSpeech'),
                          value: progress.speechVolume ?? 1.0,
                          enabled: progress.voiceEnabled,
                          testId: 'settings-slider-speech',
                          previewTestId: 'settings-preview-speech',
                          onChange: onChangeSpeechVolume,
                          onPreview: (vol: number) => {
                            neuralTts.setSpeechVolume(vol);
                            neuralTts.previewPreset(ttsSettings.voicePreset, true);
                          },
                        },
                      ] as const
                    ).map((slider) => {
                      const pct = Math.round(slider.value * 100);
                      const inputId = `settings-volume-${slider.id}`;
                      const muted = !slider.enabled || pct === 0;
                      return (
                        <div key={slider.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <label
                              htmlFor={inputId}
                              className="font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5 min-w-0"
                            >
                              {muted ? (
                                <VolumeX className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                              )}
                              <span className="truncate">{slider.label}</span>
                            </label>
                            <div className="inline-flex items-center gap-2 shrink-0">
                              <span
                                data-testid={`${slider.testId}-value`}
                                className="text-[11px] font-semibold text-slate-600 dark:text-[var(--text-muted)] tabular-nums w-9 text-right"
                              >
                                {pct}%
                              </span>
                              <button
                                type="button"
                                data-testid={slider.previewTestId}
                                aria-label={`Preview ${slider.label}`}
                                onClick={() => slider.onPreview(slider.value)}
                                className="w-7 h-7 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-600 dark:text-[var(--text-muted)] hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                              >
                                <Play className="w-3 h-3 fill-current" />
                              </button>
                            </div>
                          </div>
                          <input
                            id={inputId}
                            type="range"
                            min="0"
                            max="2"
                            step="0.05"
                            value={slider.value}
                            onChange={(e) => slider.onChange?.(parseFloat(e.target.value))}
                            className={`w-full h-2 accent-emerald-600 cursor-pointer ${
                              slider.enabled ? '' : 'opacity-60'
                            }`}
                            data-testid={slider.testId}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="settings-reduced-motion-toggle"
                  onClick={onToggleReducedMotion}
                  aria-pressed={progress.reducedMotion}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <SlidersHorizontal className="w-4 h-4 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                        {t('settings.reducedMotionTitle')}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        {t('settings.reducedMotionDesc')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      progress.reducedMotion
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {progress.reducedMotion ? t('common.on') : t('common.off')}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="settings-static-scene-toggle"
                  onClick={onToggleStaticSceneMode}
                  aria-pressed={progress.staticSceneMode}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Eye className="w-4 h-4 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                        {t('settings.staticSceneTitle')}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        {t('settings.staticSceneDesc')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      progress.staticSceneMode
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {progress.staticSceneMode ? t('common.on') : t('common.off')}
                  </span>
                </button>

                {onSelectSeasonalPreference && (
                  <div
                    data-testid="settings-season-selector"
                    className="w-full px-4 py-3 space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Snowflake className="w-4 h-4 text-sky-600 shrink-0" />
                      <div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                          {t('season.title')}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                          {t('season.desc')}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {(
                        [
                          {
                            id: 'auto',
                            label: `${t('season.auto')} (${t(`season.${detectSeasonFromDate()}`)})`,
                          },
                          { id: 'winter', label: t('season.winter') },
                          { id: 'spring', label: t('season.spring') },
                          { id: 'summer', label: t('season.summer') },
                          { id: 'autumn', label: t('season.autumn') },
                          { id: 'off', label: t('season.off') },
                        ] as const
                      ).map((opt) => {
                        const active = seasonalPreference === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`settings-season-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onSelectSeasonalPreference(opt.id)}
                            className={`min-h-[44px] sm:min-h-[36px] px-2 rounded-xl border text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                              active
                                ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-900 dark:text-emerald-300'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  data-testid="settings-professor-toggle"
                  onClick={onToggleProfessor}
                  aria-pressed={progress.professorAccessories}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Glasses className="w-4 h-4 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                        {t('settings.professorTitle')}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        {t('settings.professorDesc')}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      progress.professorAccessories
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {progress.professorAccessories ? t('common.on') : t('common.off')}
                  </span>
                </button>

                {onToggleSleuthpawyJoystick && (
                  <button
                    type="button"
                    data-testid="settings-sleuthpawy-joystick-toggle"
                    onClick={onToggleSleuthpawyJoystick}
                    aria-pressed={Boolean(progress.sleuthpawyTouchJoystick)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Gamepad2 className="w-4 h-4 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                      <div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                          {t('settings.sleuthpawyJoystickTitle')}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                          {t('settings.sleuthpawyJoystickDesc')}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        progress.sleuthpawyTouchJoystick
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                      }`}
                    >
                      {progress.sleuthpawyTouchJoystick ? t('common.on') : t('common.off')}
                    </span>
                  </button>
                )}
              </div>

              {/* Neural Voice & Accent (Kokoro) */}
              <div
                className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] p-3.5 sm:p-4 space-y-3"
                data-testid="settings-voice-studio"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {t('settings.voiceStudioTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                      {t('settings.voiceStudioDesc')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {ttsStatus.state === 'loading' ? (
                      <span
                        data-testid="settings-tts-status"
                        className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5 tabular-nums"
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                        {t('settings.voiceDownloading', { progress: ttsStatus.progress })}
                      </span>
                    ) : ttsStatus.state === 'ready' ? (
                      <span
                        data-testid="settings-tts-status"
                        className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {t('settings.voiceReady')}
                        {ttsStatus.device ? ` (${ttsStatus.device.toUpperCase()})` : ''}
                      </span>
                    ) : ttsStatus.state === 'error' ? (
                      <button
                        type="button"
                        data-testid="settings-tts-warmup-btn"
                        onClick={() => neuralTts.warmup(true)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-[11px] font-semibold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1"
                      >
                        <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                        {t('settings.voiceRetry')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="settings-tts-warmup-btn"
                        onClick={() => neuralTts.warmup()}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        {t('settings.voiceLoad')}
                      </button>
                    )}
                  </div>
                </div>

                {ttsStatus.state === 'loading' && (
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[var(--surface-hover)] overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${Math.max(4, ttsStatus.progress)}%` }}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {VOICE_PRESET_LIST.map((preset) => {
                    const selected = ttsSettings.voicePreset === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className={`rounded-xl border p-2.5 transition-colors flex items-center justify-between gap-2 ${
                          selected
                            ? 'border-emerald-500 bg-white dark:bg-[var(--surface-card)] shadow-2xs'
                            : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white/80 dark:bg-[var(--surface-card-alpha)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
                        }`}
                      >
                        <button
                          type="button"
                          data-testid={`settings-voice-preset-${preset.id}`}
                          aria-pressed={selected}
                          onClick={() => {
                            neuralTts.updateSettings({ voicePreset: preset.id });
                            if (progress.voiceEnabled) {
                              neuralTts.previewPreset(preset.id, true);
                            }
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                              {preset.label}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                              {preset.accent}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate mt-0.5">
                            {preset.description}
                          </p>
                        </button>

                        <button
                          type="button"
                          data-testid={`settings-voice-preview-${preset.id}`}
                          aria-label={`Preview ${preset.label} voice`}
                          title={`Preview ${preset.label}`}
                          onClick={() => {
                            neuralTts.updateSettings({ voicePreset: preset.id });
                            neuralTts.previewPreset(preset.id, true);
                          }}
                          className={`min-w-[34px] min-h-[34px] rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                              : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="settings-word-clarity-toggle"
                  aria-pressed={ttsSettings.slowWordClarity}
                  onClick={() =>
                    neuralTts.updateSettings({
                      slowWordClarity: !ttsSettings.slowWordClarity,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] block">
                      {t('settings.slowClarityTitle')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                      {t('settings.slowClarityDesc')}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                      ttsSettings.slowWordClarity
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {ttsSettings.slowWordClarity ? t('common.on') : t('common.off')}
                  </span>
                </button>
              </div>

              {/* Teacher Mascot Switcher */}
              <div className="space-y-2.5" data-testid="settings-mascot-switcher">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{t('settings.mascotTitle')}</p>
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                      {t('settings.mascotDesc')}
                    </p>
                  </div>
                  {onOpenOutfitShop && (
                    <button
                      type="button"
                      data-testid="settings-open-outfit-shop"
                      onClick={() => {
                        onClose();
                        onOpenOutfitShop();
                      }}
                      className="w-full sm:w-auto min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
                      {t('nav.outfitShop')} ({equippedCount})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAT_PERSONA_CATALOG.map((persona) => {
                    const isSelected = activePersona === persona.id;
                    return (
                      <button
                        key={persona.id}
                        type="button"
                        data-testid={`settings-persona-${persona.id}`}
                        onClick={() => onSelectPersona?.(persona.id)}
                        aria-pressed={isSelected}
                        className={`rounded-xl border p-3 text-left transition-colors flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                            : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="flex items-center -space-x-1 shrink-0">
                              <span
                                className="w-4 h-4 rounded-full border border-slate-300 dark:border-[var(--border-strong)]"
                                style={{ backgroundColor: persona.coatColors[0] }}
                              />
                              <span
                                className="w-4 h-4 rounded-full border border-slate-300 dark:border-[var(--border-strong)]"
                                style={{ backgroundColor: persona.coatColors[1] }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                              {persona.name}
                            </span>
                          </div>
                          <span
                            className={`text-[11px] font-bold shrink-0 ${
                              isSelected ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-[var(--text-subtle)]'
                            }`}
                          >
                            {isSelected ? t('common.active') : t('common.select')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] leading-snug">
                          {persona.highlights.join(' · ')}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'ai' && (
            <div className="space-y-4" data-testid="settings-ai-panel">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-2">
                  <Bot className="w-4 h-4 text-emerald-600 shrink-0" />
                  {t('settings.aiTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                  {t('settings.aiDesc')}
                </p>
              </div>

              {/* Conversation Difficulty Setting */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] block">
                  {t('settings.aiLevelLabel')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'auto', label: 'Match Track' },
                      { id: 'kids', label: 'Kids (A1)' },
                      { id: 'easy-a2', label: 'Easy (A2)' },
                      { id: 'natural-b1', label: 'Natural (B1)' },
                      { id: 'fluent-c1', label: 'Fluent (B2–C2)' },
                    ] as const
                  ).map((opt) => {
                    const selected = talkLevelPref === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`settings-talk-level-${opt.id}`}
                        onClick={() => onSelectTalkDifficulty?.(opt.id)}
                        aria-pressed={selected}
                        className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Provider Tier Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] block">
                  {t('settings.aiProviderLabel')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'free',
                        title: 'Free / Default',
                        desc: 'Cloud free tier or built-in studio',
                        icon: Sparkles,
                      },
                      {
                        id: 'paid',
                        title: 'Paid API',
                        desc: 'OpenAI-compatible endpoint + key',
                        icon: KeyRound,
                      },
                      {
                        id: 'local',
                        title: 'Local Model',
                        desc: 'Ollama or local server URL',
                        icon: Cpu,
                      },
                    ] as const
                  ).map((tier) => {
                    const Icon = tier.icon;
                    const active = aiConfig.mode === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        data-testid={`settings-ai-mode-${tier.id}`}
                        onClick={() => handleAiModeChange(tier.id)}
                        aria-pressed={active}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                            : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                          <Icon
                            className={`w-3.5 h-3.5 ${
                              active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-[var(--text-muted)]'
                            }`}
                          />
                          {tier.title}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5 leading-snug">
                          {tier.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {aiConfig.mode === 'paid' && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="settings-ai-paid-endpoint"
                        className="text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                      >
                        API Endpoint URL
                      </label>
                      <input
                        id="settings-ai-paid-endpoint"
                        type="url"
                        data-testid="settings-paid-endpoint"
                        value={aiConfig.paidEndpoint}
                        onChange={(e) =>
                          handleAiFieldChange({ paidEndpoint: e.target.value })
                        }
                        placeholder="https://api.openai.com/v1/chat/completions"
                        className="w-full min-h-[42px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="settings-ai-paid-model"
                        className="text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                      >
                        Model ID
                      </label>
                      <input
                        id="settings-ai-paid-model"
                        type="text"
                        data-testid="settings-paid-model"
                        value={aiConfig.paidModel}
                        onChange={(e) =>
                          handleAiFieldChange({ paidModel: e.target.value })
                        }
                        placeholder="gpt-4o-mini"
                        className="w-full min-h-[42px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="settings-ai-paid-key"
                      className="text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                    >
                      API Key (stored locally on this device only)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="settings-ai-paid-key"
                        type={showPaidApiKey ? 'text' : 'password'}
                        data-testid="settings-paid-key"
                        value={aiConfig.paidApiKey}
                        onChange={(e) =>
                          handleAiFieldChange({ paidApiKey: e.target.value })
                        }
                        placeholder="sk-..."
                        autoComplete="off"
                        className="flex-1 min-w-0 min-h-[42px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPaidApiKey((v) => !v)}
                        aria-label={showPaidApiKey ? 'Hide API key' : 'Show API key'}
                        className="min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] flex items-center justify-center text-slate-600 dark:text-[var(--text-muted)]"
                      >
                        {showPaidApiKey ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {aiConfig.mode === 'local' && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="settings-ai-local-url"
                      className="text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                    >
                      Local Base URL
                    </label>
                    <input
                      id="settings-ai-local-url"
                      type="url"
                      data-testid="settings-local-url"
                      value={aiConfig.localBaseUrl}
                      onChange={(e) =>
                        handleAiFieldChange({ localBaseUrl: e.target.value })
                      }
                      placeholder="http://localhost:11434"
                      className="w-full min-h-[42px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="settings-ai-local-model"
                      className="text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] block mb-1"
                    >
                      Local Model ID
                    </label>
                    <input
                      id="settings-ai-local-model"
                      type="text"
                      data-testid="settings-local-model"
                      value={aiConfig.localModel}
                      onChange={(e) =>
                        handleAiFieldChange({ localModel: e.target.value })
                      }
                      placeholder="llama3.2"
                      className="w-full min-h-[42px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  data-testid="settings-test-ai-btn"
                  onClick={handleRunConnectionTest}
                  disabled={testingConnection}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {testingConnection ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  )}
                  {testingConnection ? t('settings.aiChecking') : t('settings.aiTestConnection')}
                </button>

                {connectionResult && (
                  <div
                    data-testid="settings-ai-status-result"
                    className={`flex items-center gap-1.5 text-xs ${
                      connectionResult.ok ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {connectionResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <span className="font-semibold">{connectionResult.statusLabel}:</span>
                    <span className="text-slate-600 dark:text-[var(--text-muted)]">{connectionResult.detail}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === 'account' && (
            <div className="space-y-4" data-testid="settings-section-account">
              {onOpenAccountSync && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5">
                      <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                      {linkedAccount
                        ? t('settings.accountSynced', { email: linkedAccount.email })
                        : t('settings.accountSaveOptional')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                      {linkedAccount
                        ? t('settings.accountSyncedDesc')
                        : t('settings.accountGuestDesc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-account-sync-btn"
                    onClick={() => {
                      onClose();
                      onOpenAccountSync();
                    }}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center shrink-0"
                  >
                    {linkedAccount ? t('settings.accountManage') : t('settings.accountLinkEmail')}
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] px-4 py-3 flex items-center gap-2.5 text-xs text-slate-600 dark:text-[var(--text-muted)]">
                <HardDrive className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" />
                <span>
                  {t('settings.localSaveDesc')}
                </span>
              </div>

              <div className="rounded-xl border border-rose-200/80 dark:border-rose-800/70 bg-rose-50/30 dark:bg-rose-950/30 p-4">
                {!confirmingReset ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {t('settings.resetBtn')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                        {t('settings.localSaveDesc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="settings-reset-progress-btn"
                      onClick={() => setConfirmingReset(true)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-[var(--surface-card)] hover:bg-rose-50 dark:hover:bg-rose-950/55 text-xs font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t('settings.resetBtn')}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-medium text-slate-800 dark:text-[var(--text-primary)]">
                      {t('settings.resetConfirmPrompt')}
                    </p>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center"
                      >
                        {t('settings.resetCancel')}
                      </button>
                      <button
                        type="button"
                        data-testid="settings-confirm-reset-btn"
                        onClick={() => {
                          onResetProgress();
                          setConfirmingReset(false);
                          onClose();
                        }}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center"
                      >
                        {t('settings.resetConfirmBtn')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3.5 sm:px-5 border-t border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <button
            type="button"
            data-testid="settings-open-profile-btn"
            onClick={onOpenProfile}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Award className="w-3.5 h-3.5 text-emerald-600" />
            {t('settings.profileStatsTitle')}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center transition-colors"
          >
            {t('common.close')}
          </button>
        </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
