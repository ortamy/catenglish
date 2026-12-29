import React, { Suspense, useEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Volume2,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import type { GameModeId } from '../engine/gamesCatalog';
import { trackProductEvent } from '../engine/productAnalytics';
import { QUIET_EASE, QUIET_IN_VIEW_VIEWPORT } from '../engine/quietMotion';
import type { CalibrationTrackLevel } from '../engine/retentionEngine';
import { FIRST_60S_PROMPTS_BY_LEVEL } from '../engine/retentionEngine';
import type { UiLocale } from '../i18n/types';
import type { MysteryDropRecord } from '../types/growth';
import type { CatDecorId, CatOutfitId, Lesson, UserProgress } from '../types/learning';
import type { LegalDocTab } from '../types/platega';
import { CatBrandMark } from './CatBrandMark';
import { OfficialSocialLinks } from './OfficialSocialLinks';
import { FinalCtaCatSketch3D } from '../three/FinalCtaCatSketch3D';
import { GameModePortrait3D } from './GameModePortrait3D';
import { IslandChain3D } from './IslandChain3D';
import { MeowlandCatParade3D } from './MeowlandCatParade3D';
import { Skeleton } from './Skeleton';
import { SiteFooter, type FooterNavDestination } from './SiteFooter';
import type { AppTab } from './TopNav';

const CatStageLazy = React.lazy(() =>
  import('../three/CatStage').then((mod) => ({ default: mod.CatStage }))
);

interface LandingViewProps {
  progress: UserProgress;
  activeMysteryDrop?: MysteryDropRecord | null;
  onDismissMysteryDrop?: () => void;
  onOpenAccountSync?: (prefillReferralCode?: string) => void;
  onOpenHome: (targetTab?: AppTab) => void;
  onOpenQuickSetup?: () => void;
  onSkipToDashboard?: () => void;
  onCompleteWarmup?: (payload: {
    calibratedLevel: CalibrationTrackLevel;
    selectedPromptsCount: number;
    skipped: boolean;
  }) => void;
  onStartLesson?: (lesson: Lesson) => void;
  onOpenPuzzles?: () => void;
  onFooterNavigate?: (destination: FooterNavDestination) => void;
  onOpenTariffs?: () => void;
  onOpenLegalDoc?: (tab: LegalDocTab) => void;
  onSelectUiLocale?: (locale: UiLocale) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious') => void;
  onSpeak: (text: string) => void;
}

// Public support address only; copying it never starts a payment.
const SOL_SUPPORT_ADDRESS = '2xDKi2QdqGfsGEA76B57F1skKkDjpqT5rAxk8AeWhdRV';
const SOL_SUPPORT_SHORT = '2xDKi...hdRV';

const DEMO_PHRASE = 'The cat is in the box';
const DEMO_CAT_IN_BOX_SCENE = FIRST_60S_PROMPTS_BY_LEVEL.A1[0].scene;
const EMPTY_LANDING_OUTFITS: CatOutfitId[] = [];
const EMPTY_LANDING_DECOR: CatDecorId[] = [];

interface LandingGameCard {
  id: AppTab;
  modeId: GameModeId;
  actionTitle: string;
  modeName: string;
  hint: string;
}

const LANDING_THREE_GAMES: readonly LandingGameCard[] = [
  {
    id: 'talk',
    modeId: 'talk',
    actionTitle: 'Talk to a cat',
    modeName: 'Meowchat',
    hint: 'Short everyday replies in a cozy café with gentle corrections.',
  },
  {
    id: 'alphabet',
    modeId: 'alphabet',
    actionTitle: 'Build words from letters',
    modeName: 'Meowbloxy',
    hint: 'Snap letter blocks together to spell and hear real English words.',
  },
  {
    id: 'detective',
    modeId: 'detective',
    actionTitle: 'Solve clues in English',
    modeName: 'Meowsleuth',
    hint: 'Read simple scene notes and spot the right detail to crack the case.',
  },
];

interface IslandStep {
  level: string;
  label: string;
}

const ISLAND_CHAIN: readonly IslandStep[] = [
  { level: 'A1', label: 'Port' },
  { level: 'A2', label: 'Cove' },
  { level: 'B1', label: 'Tropics' },
  { level: 'B2', label: 'North' },
  { level: 'C1', label: 'Volcano' },
  { level: 'C2', label: 'Horizon' },
];

export const LandingView: React.FC<LandingViewProps> = ({
  progress,
  onOpenAccountSync,
  onOpenHome,
  onOpenQuickSetup,
  onSkipToDashboard,
  onFooterNavigate,
  onOpenTariffs,
  onOpenLegalDoc,
  onSelectUiLocale,
  onMeow,
  onSpeak,
}) => {
  const { locale, t } = useI18n();
  const demoSectionRef = useRef<HTMLElement | null>(null);
  const scrollTrackedRef = useRef(false);

  useEffect(()=>{trackProductEvent('landing_viewed');},[]);
  const [hasListened, setHasListened] = useState(false);
  const [phraseInput, setPhraseInput] = useState('');
  const [phraseCompleted, setPhraseCompleted] = useState(false);
  const [phraseHint, setPhraseHint] = useState<string | null>(null);
  const [stageReplayNonce, setStageReplayNonce] = useState(0);
  const [stageReactionNonce, setStageReactionNonce] = useState(0);
  const [hoveredCardId, setHoveredCardId] = useState<AppTab | null>(null);
  const [solCopyStatus, setSolCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const solCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const solCopyAttempt = useRef(0);

  useEffect(() => () => {
    solCopyAttempt.current += 1;
    if (solCopyTimer.current !== null) clearTimeout(solCopyTimer.current);
  }, []);

  const handleCopySol = async () => {
    const attempt = ++solCopyAttempt.current;
    if (solCopyTimer.current !== null) clearTimeout(solCopyTimer.current);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SOL_SUPPORT_ADDRESS);
        copied = true;
      }
    } catch {
      // If permission is denied, try the legacy clipboard method below.
    }
    if (attempt !== solCopyAttempt.current) return;
    if (!copied) {
      const previousFocus = document.activeElement;
      const ta = document.createElement('textarea');
      ta.value = SOL_SUPPORT_ADDRESS;
      ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none';
      ta.setAttribute('readonly', '');
      document.body.appendChild(ta);
      try {
        ta.focus({ preventScroll: true });
        ta.select();
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        ta.remove();
        if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
      }
    }
    setSolCopyStatus(copied ? 'copied' : 'failed');
    solCopyTimer.current = setTimeout(() => {
      setSolCopyStatus('idle');
      solCopyTimer.current = null;
    }, 1800);
  };
  const solCopyError = locale === 'ru' ? 'Не удалось скопировать' : locale === 'es' ? 'No se pudo copiar' : 'Could not copy';
  const solCopyLabel = locale === 'ru' ? 'Скопировать адрес Solana' : locale === 'es' ? 'Copiar dirección Solana' : 'Copy Solana address';


  const isReturning =
    progress.xp > 0 ||
    Object.values(progress.lessonRecords ?? {}).some((record) => record.completedCount > 0) ||
    Boolean(progress.onboardingConfirmed);

  const dashboardCtaLabel = isReturning ? t('landing.continueLearning') : t('nav.dashboard');
  const handleHeroCta = () => {
    if (!progress.onboardingConfirmed && onOpenQuickSetup) {
      trackProductEvent('hero_cta_click', { source: 'hero', returning: false });
      onOpenQuickSetup();
      return;
    }
    if (isReturning || !onFooterNavigate) {
      handleOpenDashboardCta('hero');
      return;
    }
    trackProductEvent('hero_cta_click', { source: 'hero', returning: false });
    onFooterNavigate('warmup');
  };
  const disableMotion = Boolean(progress.reducedMotion || progress.staticSceneMode);

  useEffect(() => {
    const node = demoSectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && !scrollTrackedRef.current) {
          scrollTrackedRef.current = true;
          trackProductEvent('scroll_to_demo', { section: 'demo' });
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const handleOpenDashboardCta = (source: 'hero' | 'demo' | 'five-min' | 'final') => {
    trackProductEvent('hero_cta_click', {
      source,
      returning: isReturning,
    });
    if (!progress.onboardingConfirmed && onOpenQuickSetup) {
      onOpenQuickSetup();
      return;
    }
    if (onSkipToDashboard) {
      onSkipToDashboard();
    } else {
      onOpenHome('dashboard');
    }
  };

  const handleListenDemo = () => {
    setHasListened(true);
    setPhraseHint(null);
    setStageReplayNonce((prev) => prev + 1);
    trackProductEvent('demo_start', { phrase: 'cat-in-box' });
    onSpeak(DEMO_PHRASE);
  };

  const handleCheckPhrase = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = phraseInput
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!normalized) {
      setPhraseHint('Type or repeat: The cat is in the box');
      return;
    }

    if (normalized === 'the cat is in the box' || normalized.includes('in the box')) {
      setPhraseCompleted(true);
      setHasListened(true);
      setPhraseHint(null);
      setStageReactionNonce((prev) => prev + 1);
      onMeow('happy');
      trackProductEvent('demo_phrase_completed', { phrase: 'cat-in-box' });
      return;
    }

    setPhraseHint('Almost — try: The cat is in the box');
  };

  const motionBlock = (delaySec = 0) =>
    disableMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          whileInView: { opacity: 1, y: 0 },
          viewport: QUIET_IN_VIEW_VIEWPORT,
          transition: {
            type: 'tween' as const,
            duration: 0.28,
            delay: delaySec,
            ease: QUIET_EASE,
          },
        };

  return (
    <div
      className="min-h-screen bg-[#f8faf9] dark:bg-[var(--surface-canvas)] text-slate-900 dark:text-[var(--text-primary)] overflow-x-hidden"
      data-testid="landing-view"
    >
      {/* ═══ HERO (100dvh, strictly single focus + live 3D Meowland parade) ═══ */}
      <section className="relative min-h-[100dvh] flex flex-col justify-between bg-[#f8faf9] dark:bg-[var(--surface-canvas)]">
        {/* Brand, official public links and compact support shortcut for the full course. */}
        <header data-testid="landing-header" className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-5 sm:pt-7 grid grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <div data-testid="landing-brand" className="col-span-full sm:col-span-1 sm:col-start-2 sm:row-start-1 justify-self-center inline-flex items-center gap-2.5">
            <CatBrandMark className="w-7 h-7 shrink-0" />
            <span className="font-display font-semibold text-base sm:text-lg tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Catenglish
            </span>
          </div>
          <div className="justify-self-center min-[400px]:justify-self-start sm:col-start-1 sm:row-start-1">
            <OfficialSocialLinks placement="landing-header" />
          </div>
          <div className="justify-self-center min-[400px]:justify-self-end sm:col-start-3 sm:row-start-1">
            <button
              type="button"
              id="crypto-support-sol-btn"
              title={`SOL — ${SOL_SUPPORT_ADDRESS}`}
              aria-label={`${solCopyLabel}: ${SOL_SUPPORT_ADDRESS}`}
              data-copy-status={solCopyStatus}
              onClick={handleCopySol}
              className="inline-flex items-center gap-1.5 sm:gap-2 h-9 px-2.5 sm:px-3.5 rounded-full border border-emerald-300/60 dark:border-emerald-700/50 bg-white/90 dark:bg-[var(--surface-card)] hover:bg-emerald-50/50 dark:hover:bg-[var(--surface-hover)] text-xs font-medium text-slate-800 dark:text-slate-100 tracking-tight transition-colors shadow-[0_0_15px_rgba(16,185,129,0.18)] hover:shadow-[0_0_20px_rgba(16,185,129,0.32)] cursor-pointer select-none whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
            >
              <svg className="w-4 h-4 shrink-0 text-slate-900 dark:text-slate-100" aria-hidden="true" data-testid="landing-sol-symbol" viewBox="0 0 24 24" fill="currentColor">
                <path d="m23.876 18.031l-3.962 4.14a.9.9 0 0 1-.306.21a.9.9 0 0 1-.367.074H.46a.47.47 0 0 1-.252-.073a.45.45 0 0 1-.17-.196a.44.44 0 0 1-.031-.255a.44.44 0 0 1 .117-.23l3.965-4.139a.9.9 0 0 1 .305-.21a.9.9 0 0 1 .366-.075h18.78a.47.47 0 0 1 .252.074a.45.45 0 0 1 .17.196a.44.44 0 0 1 .031.255a.44.44 0 0 1-.117.23m-3.962-8.335a.9.9 0 0 0-.306-.21a.9.9 0 0 0-.367-.075H.46a.47.47 0 0 0-.252.073a.45.45 0 0 0-.17.197a.44.44 0 0 0-.031.254a.44.44 0 0 0 .117.23l3.965 4.14a.9.9 0 0 0 .305.21a.9.9 0 0 0 .366.074h18.78a.47.47 0 0 0 .252-.073a.45.45 0 0 0 .17-.196a.44.44 0 0 0 .031-.255a.44.44 0 0 0-.117-.23zM.46 6.723h18.782a.9.9 0 0 0 .367-.075a.9.9 0 0 0 .306-.21l3.962-4.14a.44.44 0 0 0 .117-.23a.44.44 0 0 0-.032-.254a.45.45 0 0 0-.17-.196a.47.47 0 0 0-.252-.073H4.76a.9.9 0 0 0-.366.074a.9.9 0 0 0-.305.21L.125 5.97a.44.44 0 0 0-.117.23a.44.44 0 0 0 .03.254a.45.45 0 0 0 .17.196a.47.47 0 0 0 .252.074z"/>
              </svg>
              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{SOL_SUPPORT_SHORT}</span>
              {/* Only the fixed-size trailing icon changes. Keep width, label and Solana glyph intact. */}
              {solCopyStatus === 'copied' ? (
                <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : solCopyStatus === 'failed' ? (
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              ) : (
                <svg className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </svg>
              )}
            </button>
            <span role="status" aria-live="polite" className="sr-only">
              {solCopyStatus === 'copied' ? t('social.copied') : solCopyStatus === 'failed' ? solCopyError : ''}
            </span>
          </div>
        </header>

        {/* Single-focus center statement */}
        <div className="relative z-10 w-full max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-12 text-center my-auto">
          <h1 className="font-display font-bold text-slate-900 dark:text-slate-50 tracking-tight text-balance leading-[1.06] text-[clamp(2.35rem,5.2vw,4rem)]">
            {locale==='ru'?'Учи английский в 3D-сценах с котами.':locale==='es'?'Aprende inglés con escenas de gatos en 3D.':'Learn English through 3D cat scenes.'}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-400 tracking-normal">
            {locale==='ru'?'Живой английский за 5 минут в день · Без регистрации':locale==='es'?'Inglés cotidiano en 5 minutos al día · Sin registro':'Master real-world vocabulary in 5 minutes a day · No sign-up required'}
          </p>

          <div className="mt-6 sm:mt-7 flex justify-center">
            <button
              type="button"
              data-testid="landing-hero-cta"
              onClick={handleHeroCta}
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 sm:px-8 rounded-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-base tracking-tight whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>{progress.onboardingConfirmed ? t('landing.continueLearning')+' →' : locale==='ru'?'Начать учиться →':locale==='es'?'Empezar a aprender →':'Start Lesson 1 →'}</span>
            </button>
          </div>
        </div>

        {/* Bottom 3D Meowland cat parade reusing canonical Catenglish 3D rigs */}
        <div className="relative z-0 w-full mt-2">
          <MeowlandCatParade3D
            size="hero"
            plainCats={true}
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
          />
        </div>
      </section>

      {/* ═══ 1. SEE IT. HEAR IT. SAY IT. (Single default A1 3D scene) ═══ */}
      <section
        id="landing-demo-section"
        ref={demoSectionRef}
        data-testid="landing-demo-section"
        className="border-t border-slate-200/80 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)]"
      >
        <m.div
          {...motionBlock(0)}
          className="max-w-4xl mx-auto px-5 sm:px-8 py-20 sm:py-24"
        >
          <div className="text-center max-w-xl mx-auto">
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              See it. Hear it. Say it.
            </h2>
          </div>

          <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-8 sm:gap-12 items-center">
            <div
              data-testid="landing-demo-3d-stage"
              className="w-full h-[250px] sm:h-[280px]"
            >
              <Suspense fallback={<Skeleton variant="scene3d" className="w-full h-full bg-transparent" />}>
                <CatStageLazy
                  scene={DEMO_CAT_IN_BOX_SCENE}
                  professorAccessories={false}
                  catPersona="classic"
                  equippedOutfits={EMPTY_LANDING_OUTFITS}
                  activeToyId={null}
                  equippedDecorIds={EMPTY_LANDING_DECOR}
                  frameless={true}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  preferStatic3DFrame={true}
                  deferUntilViewport={true}
                  hideActionLabel={true}
                  hideTopLabel={true}
                  hideBottomCaption={true}
                  replayNonce={stageReplayNonce}
                  reactionNonce={stageReactionNonce}
                  reactionType="celebrate"
                  onCatTap={() => {
                    setStageReactionNonce((prev) => prev + 1);
                    onMeow('friendly');
                  }}
                  className="w-full h-full"
                />
              </Suspense>
            </div>

            <div className="space-y-5 text-center md:text-left">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    A1 · Everyday phrase
                  </p>
                  <p className="mt-2 font-display font-semibold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-slate-50">
                    {DEMO_PHRASE}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <button
                    type="button"
                    data-testid="landing-demo-listen-btn"
                    onClick={handleListenDemo}
                    className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white font-medium text-sm leading-none whitespace-nowrap shrink-0 box-border transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Listen</span>
                  </button>
                </div>

                <form onSubmit={handleCheckPhrase} className="space-y-2.5">
                  <label htmlFor="landing-demo-input" className="block text-sm text-slate-600 dark:text-slate-400">
                    Repeat the phrase in English
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <input
                      id="landing-demo-input"
                      data-testid="landing-demo-input"
                      type="text"
                      value={phraseInput}
                      onChange={(e) => {
                        setPhraseInput(e.target.value);
                        if (phraseHint) setPhraseHint(null);
                      }}
                      placeholder={DEMO_PHRASE}
                      autoComplete="off"
                      className="flex-1 min-w-0 h-10 px-4 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-[#f8faf9] dark:bg-[var(--surface-canvas)] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm box-border focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="submit"
                      data-testid="landing-demo-check-btn"
                      className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm leading-none whitespace-nowrap shrink-0 box-border transition-colors cursor-pointer"
                    >
                      {phraseCompleted ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Done</span>
                        </>
                      ) : (
                        <span>Check</span>
                      )}
                    </button>
                  </div>
                  {phraseHint && (
                    <p className="text-sm text-amber-700 dark:text-amber-400">{phraseHint}</p>
                  )}
                  {phraseCompleted && (
                    <p className="text-sm text-emerald-700 dark:text-emerald-400">
                      Nice work — you just saw it, heard it, and used it.
                    </p>
                  )}
                </form>

                {hasListened && (
                  <div className="pt-2">
                    <button
                      type="button"
                      data-testid="landing-demo-more-btn"
                      onClick={() => handleOpenDashboardCta('demo')}
                      className="inline-flex items-center gap-1.5 h-9 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 leading-none whitespace-nowrap box-border cursor-pointer"
                    >
                      <span>Try more scenes</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
          </div>
        </m.div>
      </section>

      {/* ═══ 2. GROW FROM ISLAND TO ISLAND (3D Archipelago A1 → C2) ═══ */}
      <section className="border-t border-slate-200/80 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[var(--surface-canvas)]">
        <m.div
          {...motionBlock(0)}
          className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24"
        >
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Grow from island to island
            </h2>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-400 text-balance">
              New places open when your English grows, from the first port to northern and volcanic islands.
            </p>
          </div>

          <div className="mt-10">
            <IslandChain3D
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
            />
          </div>

          <div
            data-testid="landing-island-labels"
            className="mt-6 grid grid-cols-6 gap-1 sm:gap-2 text-center"
          >
            {ISLAND_CHAIN.map((island) => (
              <div
                key={island.level}
                data-testid={`landing-island-step-${island.level}`}
                className="min-w-0 flex flex-col items-center"
              >
                <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {island.level}
                </span>
                <span className="mt-0.5 text-[11px] sm:text-sm font-medium text-slate-800 dark:text-slate-200 leading-tight">
                  {island.label}
                </span>
              </div>
            ))}
          </div>
        </m.div>
      </section>

      {/* ═══ 3. PLAY TALKS. GAMES TEACH. (Strictly 3 verb-led cards with 3D cat portraits) ═══ */}
      <section className="border-t border-slate-200/80 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)]">
        <m.div
          {...motionBlock(0)}
          className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24"
        >
          <div className="max-w-2xl">
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Play talks. Games teach.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {LANDING_THREE_GAMES.map((card, idx) => (
              <m.button
                key={card.id}
                type="button"
                data-testid={`landing-game-card-${card.id}`}
                onClick={() => onOpenHome(card.id)}
                onMouseEnter={() => setHoveredCardId(card.id)}
                onMouseLeave={() => setHoveredCardId((prev) => (prev === card.id ? null : prev))}
                onFocus={() => setHoveredCardId(card.id)}
                onBlur={() => setHoveredCardId((prev) => (prev === card.id ? null : prev))}
                {...motionBlock(idx * 0.05)}
                className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[var(--surface-subtle)] hover:border-emerald-500/70 dark:hover:border-emerald-500/60 p-6 sm:p-7 flex flex-col justify-between transition-colors cursor-pointer min-h-[220px]"
              >
                <div>
                  <GameModePortrait3D
                    modeId={card.modeId}
                    sizeClassName="w-16 h-16 rounded-2xl"
                    iconClassName="w-6 h-6"
                    hovered={hoveredCardId === card.id}
                    reducedMotion={disableMotion}
                    hideHalo={true}
                    plainCat={true}
                    frameOverrideClassName="bg-slate-100 dark:bg-[#1c242e] border border-slate-200 dark:border-[var(--border-hairline)]"
                    testId={`landing-mode-portrait-3d-${card.id}`}
                  />
                  <h3 className="mt-5 font-display font-semibold text-xl tracking-tight text-slate-900 dark:text-slate-50">
                    {card.actionTitle}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.modeName}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.hint}
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </div>
              </m.button>
            ))}
          </div>
        </m.div>
      </section>

      {/* ═══ 4. FIVE MINUTES A DAY IS ENOUGH TO START ═══ */}
      <section className="border-t border-slate-200/80 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[var(--surface-canvas)]">
        <m.div
          {...motionBlock(0)}
          className="max-w-4xl mx-auto px-5 sm:px-8 py-20 sm:py-24"
        >
          <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-slate-50 text-balance max-w-xl">
            Five minutes a day is enough to start
          </h2>

          <ol className="mt-10 divide-y divide-slate-200 dark:divide-[var(--border-hairline)] border-y border-slate-200 dark:border-[var(--border-hairline)]">
            {[
              { step: '01', title: 'One short lesson' },
              { step: '02', title: 'Three words to your Word Deck' },
              { step: '03', title: 'One phrase spoken aloud' },
            ].map((item) => (
              <li key={item.step} className="py-5 sm:py-6 flex items-baseline gap-5 sm:gap-8">
                <span className="font-mono text-sm text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                  {item.step}
                </span>
                <span className="font-display font-medium text-lg sm:text-xl text-slate-900 dark:text-slate-100">
                  {item.title}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              Guest progress stays saved right on this device. Sign in whenever you want to keep it synced across all your devices.
            </p>
            <button
              type="button"
              onClick={() => handleOpenDashboardCta('five-min')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>{dashboardCtaLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </m.div>
      </section>

      {/* ═══ 5. BUILT FOR TWO BEGINNINGS ═══ */}
      <section className="border-t border-slate-200/80 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)]">
        <m.div
          {...motionBlock(0)}
          className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24"
        >
          <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Built for two beginnings
          </h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <div className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[var(--surface-subtle)] p-7 sm:p-8">
              <p className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Kids &amp; parents
              </p>
              <h3 className="mt-3 font-display font-semibold text-2xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
                For kids, a world to return to after school
              </h3>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Clear visual scenes, friendly cats, and bite-sized sessions that turn daily practice into a calm habit without noisy pressure.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[var(--surface-subtle)] p-7 sm:p-8">
              <p className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Adults
              </p>
              <h3 className="mt-3 font-display font-semibold text-2xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
                For adults starting over, phrases before tables
              </h3>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                See the sentence in context, listen to natural speech, and say it out loud before worrying about heavy grammar rules.
              </p>
            </div>
          </div>
        </m.div>
      </section>

      {/* ═══ 6. FINAL CTA + SHARED PRODUCT FOOTER ═══ */}
      <section
        data-testid="landing-final-cta-section"
        className="border-t border-slate-200/80 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[var(--surface-canvas)] pt-20 sm:pt-24 pb-24 sm:pb-28"
      >
        <m.div
          {...motionBlock(0)}
          className="max-w-3xl mx-auto px-5 sm:px-8 text-center"
        >
          <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Your cat is already running
          </h2>
        </m.div>

        <div className="mt-4 sm:mt-6">
          <FinalCtaCatSketch3D
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
          >
            <button
              type="button"
              data-testid="landing-final-cta"
              onClick={() => handleOpenDashboardCta('final')}
              className="inline-flex items-center justify-center gap-2 h-13 px-8 rounded-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-base tracking-tight leading-none whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 cursor-pointer"
            >
              <span>{dashboardCtaLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </FinalCtaCatSketch3D>
        </div>

        <p className="mt-2 text-center font-mono text-xs text-slate-500 dark:text-slate-400">
          A1–C2
        </p>
      </section>

      <SiteFooter
        variant="landing"
        showMascot={true}
        reducedMotion={progress.reducedMotion}
        staticSceneMode={progress.staticSceneMode}
        uiLocale={locale}
        onSelectUiLocale={onSelectUiLocale}
        onOpenAccountSync={onOpenAccountSync ? () => onOpenAccountSync() : undefined}
        onOpenLegalDoc={(tab) => onOpenLegalDoc?.(tab)}
        onOpenTariffs={() => onOpenTariffs?.()}
        onNavigate={(dest) => {
          if (onFooterNavigate) {
            onFooterNavigate(dest);
          } else if (dest === 'warmup') {
            handleOpenDashboardCta('final');
          } else {
            onOpenHome(dest === 'vocab' || dest === 'puzzles' ? 'dashboard' : dest);
          }
        }}
      />
    </div>
  );
};
