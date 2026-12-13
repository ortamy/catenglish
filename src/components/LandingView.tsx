import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Check,
  Clapperboard,
  Compass,
  Layers,
  MessageCircle,
  Search,
  Sparkles,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { playCubePushSlide, playTone } from '../audio/soundEffects';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { HeroCatCommandId, HeroCatCommandState, HeroCatWorldCanvas } from '../three/HeroCatWorldCanvas';
import { ScrollPeekingCatWidget } from '../three/ScrollPeekingCatWidget';
import { UserProgress } from '../types/learning';
import type { MysteryDropRecord } from '../types/growth';
import type { LegalDocTab } from '../types/platega';
import { CatBrandMark } from './CatBrandMark';
import { MysteryDropBanner } from './MysteryDropBanner';
import { SiteFooter } from './SiteFooter';
import { AppTab } from './TopNav';

interface LandingViewProps {
  progress: UserProgress;
  activeMysteryDrop?: MysteryDropRecord | null;
  onDismissMysteryDrop?: () => void;
  onOpenAccountSync?: (prefillReferralCode?: string) => void;
  onOpenHome: (targetTab?: AppTab) => void;
  onOpenTariffs?: () => void;
  onOpenLegalDoc?: (tab: LegalDocTab) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious') => void;
  onSpeak: (text: string) => void;
}

const HERO_PLAYGROUND_COMMANDS: {
  id: Exclude<HeroCatCommandId, 'idle'>;
  label: string;
  caption: string;
  spokenLine: string;
  testId: string;
}[] = [
  {
    id: 'jump',
    label: 'Jump over the box',
    caption: 'The cat springs smoothly over the mint cardboard box.',
    spokenLine: 'The cat jumps over the box.',
    testId: 'hero-cmd-jump',
  },
  {
    id: 'yarn',
    label: 'Roll the yarn',
    caption: 'The cat bats and chases the coral yarn ball across the plaza.',
    spokenLine: 'The cat rolls the yarn ball.',
    testId: 'hero-cmd-yarn',
  },
  {
    id: 'meow',
    label: 'Say Meow!',
    caption: 'Meow! Tap the 3D cat anytime or practice speaking out loud.',
    spokenLine: 'Meow! Ready to play in English?',
    testId: 'hero-cmd-meow',
  },
];

const MEOWLAND_MOVES = [
  {
    id: 'arch',
    label: 'Walk through the arch',
    preposition: 'through',
    sentence: 'The cat walks through the stone garden arch.',
    catPosition: { left: '50%', top: '54%' },
    zoneLabel: 'Courtyard Arch',
  },
  {
    id: 'plinth',
    label: 'Jump onto the plinth',
    preposition: 'onto',
    sentence: 'The cat leaps onto the sunny mint plinth.',
    catPosition: { left: '72%', top: '34%' },
    zoneLabel: 'Mint Plinth',
  },
  {
    id: 'fountain',
    label: 'Sit beside the fountain',
    preposition: 'beside',
    sentence: 'The cat rests beside the bubbling plaza fountain.',
    catPosition: { left: '24%', top: '62%' },
    zoneLabel: 'Plaza Fountain',
  },
] as const;

const HOUSING_EXPRESSIONS = [
  {
    id: 'build-equity',
    phrase: 'build equity',
    level: 'B2',
    meaning: 'Gradually increase the part of a home you truly own as you pay down the mortgage.',
    example: '"Paying a little extra each month helps homeowners build equity faster."',
  },
  {
    id: 'down-payment',
    phrase: 'down payment',
    level: 'B1',
    meaning: 'The upfront cash portion paid when buying a property before taking out a loan.',
    example: '"We saved for three years so our down payment would lower our monthly costs."',
  },
  {
    id: 'security-deposit',
    phrase: 'security deposit',
    level: 'B1',
    meaning: 'Refundable money held by a landlord to cover potential damage during a lease.',
    example: '"Take photos on move-in day so you get your full security deposit back."',
  },
] as const;

const PURRCHAT_PROMPTS = [
  {
    id: 'coffee',
    prompt: 'Order a coffee politely',
    catReply: '"Could I please get an oat latte to go? Thank you!" — Polite, natural, and everyday-ready.',
    tip: 'Softening requests with "Could I please..." works cleanly in cafes from London to Seattle.',
  },
  {
    id: 'in-on',
    prompt: "Explain 'in' vs 'on'",
    catReply: '"In" means enclosed inside a space (in a box). "On" means resting on top of a surface (on the roof)!',
    tip: 'Picture the cat inside the mint box vs perched right on top of its lid.',
  },
  {
    id: 'job-intro',
    prompt: 'Practice a job intro',
    catReply: '"Hi! I build user-focused web products and love turning tricky workflows into clear, fast tools."',
    tip: 'Keep a 2-sentence opener: what you build + one concrete outcome you care about.',
  },
] as const;

const SLEUTH_PREFIXES = [
  { id: 'un', text: 'un-', meaning: 'not / opposite of' },
  { id: 're', text: 're-', meaning: 'again / back' },
  { id: 'mis', text: 'mis-', meaning: 'wrongly / badly' },
] as const;

const SLEUTH_ROOTS = [
  { id: 'happy', text: 'happy' },
  { id: 'build', text: 'build' },
  { id: 'read', text: 'read' },
] as const;

const SLEUTH_COMBINATIONS: Record<string, { word: string; meaning: string; valid: boolean }> = {
  'un-happy': {
    word: 'unhappy',
    meaning: 'not happy — feeling sad or disappointed about something.',
    valid: true,
  },
  'un-build': {
    word: 'unbuild',
    meaning: 'rare / poetic — usually we say "tear down" or "dismantle" instead.',
    valid: false,
  },
  'un-read': {
    word: 'unread',
    meaning: 'not yet read — like an unread message waiting in your inbox.',
    valid: true,
  },
  're-happy': {
    word: 'rehappy',
    meaning: 'not a standard English word — try "re-" with an action verb like build or read!',
    valid: false,
  },
  're-build': {
    word: 'rebuild',
    meaning: 'build something again after it was damaged or taken apart.',
    valid: true,
  },
  're-read': {
    word: 'reread',
    meaning: 'read a story or sentence a second time to catch every detail.',
    valid: true,
  },
  'mis-happy': {
    word: 'mishappy',
    meaning: 'not a standard word — "mis-" pairs best with verbs like read, judge, or place.',
    valid: false,
  },
  'mis-build': {
    word: 'misbuild',
    meaning: 'rare — usually speakers say "build incorrectly" or pair "mis-" with read or match.',
    valid: false,
  },
  'mis-read': {
    word: 'misread',
    meaning: 'read a word, tone, or sign incorrectly by mistake.',
    valid: true,
  },
};

const COMPACT_MODES: {
  id: AppTab;
  name: string;
  level: string;
  summary: string;
  accent: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'lab',
    name: 'Tinkerdeny',
    level: 'A1–B2',
    summary: 'Slow-motion verb lab & physics puzzles.',
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: Box,
  },
  {
    id: 'alphabet',
    name: 'Meowbloxy',
    level: 'Pre-A1–A1',
    summary: 'Interactive 3D letter cubes & first words.',
    accent: 'text-amber-700 bg-amber-50 border-amber-200',
    icon: Sparkles,
  },
  {
    id: 'cinema',
    name: 'Meowscreeny',
    level: 'A2–B2',
    summary: '3D cat mini-series with tappable subtitles.',
    accent: 'text-sky-700 bg-sky-50 border-sky-200',
    icon: Clapperboard,
  },
  {
    id: 'gambit',
    name: 'Meowclawy',
    level: 'B1–C2',
    summary: 'High-stakes streak rounds & pact modifiers.',
    accent: 'text-rose-700 bg-rose-50 border-rose-200',
    icon: Zap,
  },
];

const FLOW_STEPS: {
  step: 0 | 1 | 2;
  number: string;
  title: string;
  detail: string;
  highlight: string;
}[] = [
  {
    step: 0,
    number: '01',
    title: 'Pick Kids, Teens, or Adults track',
    detail:
      'Set your pace in seconds. Every explanation, vocabulary hint, and optional Russian support adapts to your level from Pre-A1 to C2.',
    highlight: 'Tailored difficulty & optional bilingual notes',
  },
  {
    step: 1,
    number: '02',
    title: 'Speak, move & join topic rooms',
    detail:
      'Command your 3D cat across Meowland, chat naturally in PurrChat, or step into live Meowhub speaking clubs with ready-to-use expression boxes.',
    highlight: 'Voice, text, and live spatial feedback',
  },
  {
    step: 2,
    number: '03',
    title: 'Earn XP, badges & 3D cat outfits',
    detail:
      'Turn every conversation and solved puzzle into XP, coins, milestone cat badges, and wearable 3D outfits like the Mint Scarf and Professor Set.',
    highlight: 'Visible progress & custom 3D companions',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  progress,
  activeMysteryDrop,
  onDismissMysteryDrop,
  onOpenAccountSync,
  onOpenHome,
  onOpenTariffs,
  onOpenLegalDoc,
  onMeow,
  onSpeak,
}) => {
  const [heroCommand, setHeroCommand] = useState<HeroCatCommandState>({ id: 'idle', nonce: 0 });
  const [heroCaption, setHeroCaption] = useState(
    'Move your cursor or tap a command below to test live 3D English actions.'
  );
  const [activeMoveId, setActiveMoveId] = useState<(typeof MEOWLAND_MOVES)[number]['id']>('arch');
  const [activeExpressionId, setActiveExpressionId] = useState<
    (typeof HOUSING_EXPRESSIONS)[number]['id']
  >('build-equity');
  const [activePromptId, setActivePromptId] = useState<(typeof PURRCHAT_PROMPTS)[number]['id']>(
    'coffee'
  );
  const [sleuthPrefix, setSleuthPrefix] = useState<(typeof SLEUTH_PREFIXES)[number]['id']>('un');
  const [sleuthRoot, setSleuthRoot] = useState<(typeof SLEUTH_ROOTS)[number]['id']>('happy');
  const [activeFlowStep, setActiveFlowStep] = useState<0 | 1 | 2>(0);

  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const equippedOutfits = resolveEffectiveEquippedOutfits(progress);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const observers: IntersectionObserver[] = [];

    stepRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveFlowStep(idx as 0 | 1 | 2);
            }
          });
        },
        { threshold: 0.55 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, []);

  const handleTriggerHeroCommand = (cmd: (typeof HERO_PLAYGROUND_COMMANDS)[number]) => {
    setHeroCommand((prev) => ({ id: cmd.id, nonce: prev.nonce + 1 }));
    setHeroCaption(cmd.caption);
    if (cmd.id === 'meow') {
      onMeow('happy');
    } else if (cmd.id === 'yarn') {
      playCubePushSlide(progress.soundEnabled);
    } else if (progress.soundEnabled) {
      playTone(440, 0.12, 'triangle', 0.08, 0);
      playTone(620, 0.16, 'triangle', 0.08, 0.07);
    }
    onSpeak(cmd.spokenLine);
  };

  const scrollToSection = (id: string) => {
    if (typeof document === 'undefined') return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeMove = MEOWLAND_MOVES.find((m) => m.id === activeMoveId) ?? MEOWLAND_MOVES[0];
  const activeExpression =
    HOUSING_EXPRESSIONS.find((e) => e.id === activeExpressionId) ?? HOUSING_EXPRESSIONS[0];
  const activePrompt =
    PURRCHAT_PROMPTS.find((p) => p.id === activePromptId) ?? PURRCHAT_PROMPTS[0];
  const sleuthKey = `${sleuthPrefix}-${sleuthRoot}`;
  const sleuthOutcome = SLEUTH_COMBINATIONS[sleuthKey] ?? SLEUTH_COMBINATIONS['un-happy'];

  return (
    <div
      data-testid="landing-view"
      className="min-h-screen bg-[#f8faf9] text-slate-900 overflow-x-clip"
    >
      {/* 1. Top Navigation Bar (3-zone Top Bar Contract, compact single-row on mobile) */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Zone 1: Brand Identity */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
          >
            <CatBrandMark className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              Catenglish
            </span>
          </button>

          {/* Zone 2: Section Navigation (hidden on small screens to prevent wrapping) */}
          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-6 shrink-0"
          >
            <button
              type="button"
              onClick={() => scrollToSection('worlds')}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap transition-colors"
            >
              3D Worlds
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('speaking-clubs')}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap transition-colors"
            >
              Speaking Clubs
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap transition-colors"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tutors')}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap transition-colors"
            >
              For Tutors
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="landing-nav-open-home"
              onClick={() => onOpenHome('dashboard')}
              className="h-9 px-3.5 sm:px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <span>Open Home</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6">
        {activeMysteryDrop && onDismissMysteryDrop && (
          <div className="pt-5">
            <MysteryDropBanner
              drop={activeMysteryDrop}
              incomingRefCode={progress.socialGrowth?.incomingRefCode}
              referredByCode={progress.socialGrowth?.referredByCode}
              showRussian={progress.showRussian}
              onDismiss={onDismissMysteryDrop}
              onOpenOutfitShop={() => onOpenHome('shop')}
              onOpenAccountSync={() =>
                onOpenAccountSync?.(progress.socialGrowth?.incomingRefCode ?? undefined)
              }
            />
          </div>
        )}
        {/* 2. Hero Section + Live 3D Cat World + Interactive Mini-Playground */}
        <section className="pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center">
            {/* Left Copy & Center-Stage Primary CTA */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">
                Interactive 3D English Playground · A1–C2
              </p>

              <h1 className="font-display text-[clamp(2rem,4.3vw,3.35rem)] font-bold leading-[1.06] tracking-[-0.025em] text-slate-900 text-balance">
                Learn English by playing &amp; speaking in a 3D cat world.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Command a 3D cat through real spaces, unlock natural phrases in topic speaking clubs,
                and master grammar by seeing every sentence happen live—right in your browser.
              </p>

              {/* Prominent Primary CTA */}
              <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  data-testid="landing-hero-open-home"
                  onClick={() => onOpenHome('dashboard')}
                  className="w-full sm:w-auto min-h-[52px] px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <span>Start Playing · Open Home</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('worlds')}
                  className="w-full sm:w-auto min-h-[52px] px-5 py-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Explore 8 Modes</span>
                </button>
              </div>

              {/* Interactive Hero Mini-Playground */}
              <div
                data-testid="hero-mini-playground"
                className="rounded-2xl border border-slate-200/90 bg-white p-4 text-left space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Try a live 3D command right now
                  </span>
                  <span className="font-mono text-[11px] font-medium text-emerald-700">
                    Interactive 3D
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {HERO_PLAYGROUND_COMMANDS.map((cmd) => {
                    const isActive = heroCommand.id === cmd.id && heroCommand.nonce > 0;
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        data-testid={cmd.testId}
                        onClick={() => handleTriggerHeroCommand(cmd)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          isActive
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-slate-50 hover:bg-emerald-50/70 hover:border-emerald-300 text-slate-800'
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{cmd.label}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-slate-600 leading-snug" aria-live="polite">
                  {heroCaption}
                </p>
              </div>
            </div>

            {/* Right Interactive 3D Canvas */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-2.5 sm:p-3 shadow-sm">
                <div className="h-[290px] sm:h-[360px] lg:h-[430px] w-full rounded-2xl overflow-hidden">
                  <HeroCatWorldCanvas
                    command={heroCommand}
                    persona={progress.activeCatPersona ?? 'classic'}
                    equippedOutfits={equippedOutfits}
                    reducedMotion={progress.reducedMotion}
                    staticSceneMode={progress.staticSceneMode}
                    onCatTap={() =>
                      handleTriggerHeroCommand(HERO_PLAYGROUND_COMMANDS[2])
                    }
                  />
                </div>
                <div className="px-2 pt-2.5 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Move cursor or tap the cat · Live WebGL stage</span>
                  <span className="font-mono text-[11px] text-slate-600">
                    Mint Box · Coral Yarn · Meowland Plaza
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Pain vs. Solution Contrast */}
        <section className="py-6 sm:py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                Traditional Apps
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Memorizing flashcards in isolation
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Endless static multiple-choice drills that fade the next day.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Isolated grammar charts with no real spatial context or dialogue.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>Awkward silence when you finally need to speak in a real topic room.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-emerald-200 bg-emerald-50/55 p-6 space-y-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">
                Catenglish
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Live 3D cause-and-effect + real conversation
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>See prepositions, verbs, and word roots happen in 3D right in front of you.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Speak freely with PurrChat or join structured Meowhub expression clubs.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>One account tracks XP, badges, SRS vocabulary, and 3D outfits across modes.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 4. Interactive Mode Showcase Bento Grid */}
        <section id="worlds" className="py-10 sm:py-14 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">
              8 Playable Worlds &amp; Study Labs
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Every mode teaches English through action, sound, and real dialogue.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Meowland Interactive Mini-Demo */}
            <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">Meowland</h3>
                      <p className="text-xs text-slate-500">3D Exploration &amp; Spatial English</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-700">A1–B2</span>
                </div>

                {/* Mini Spatial Plaza Preview */}
                <div className="relative h-40 rounded-2xl border border-emerald-100 bg-gradient-to-b from-emerald-50/70 to-slate-50 overflow-hidden p-3">
                  {/* Plaza landmarks */}
                  <div className="absolute left-4 bottom-4 w-16 h-12 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center text-[10px] font-semibold text-sky-800">
                    Fountain
                  </div>
                  <div className="absolute left-1/2 -translate-x-1/2 top-4 w-20 h-12 rounded-t-2xl border-2 border-slate-300 bg-white/80 flex items-center justify-center text-[10px] font-semibold text-slate-700">
                    Arch
                  </div>
                  <div className="absolute right-5 top-6 w-16 h-10 rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-[10px] font-semibold text-emerald-900">
                    Plinth
                  </div>

                  {/* Animated Cat Marker */}
                  <div
                    style={{
                      left: activeMove.catPosition.left,
                      top: activeMove.catPosition.top,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out flex flex-col items-center"
                  >
                    <div className="w-10 h-10 rounded-full bg-slate-900 text-white shadow-md flex items-center justify-center border-2 border-emerald-400">
                      <CatBrandMark className="w-6 h-6" />
                    </div>
                    <span className="mt-1 px-2 py-0.5 rounded bg-white/95 border border-slate-200 text-[10px] font-bold text-slate-800 whitespace-nowrap">
                      {activeMove.preposition} · {activeMove.zoneLabel}
                    </span>
                  </div>
                </div>

                {/* Movement Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {MEOWLAND_MOVES.map((move) => {
                    const active = move.id === activeMoveId;
                    return (
                      <button
                        key={move.id}
                        type="button"
                        data-testid={`landing-meowland-move-${move.id}`}
                        onClick={() => {
                          setActiveMoveId(move.id);
                          onSpeak(move.sentence);
                        }}
                        className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-semibold text-center transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {move.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-slate-600">{activeMove.sentence}</p>
              </div>

              <button
                type="button"
                data-testid="landing-enter-meowland"
                onClick={() => onOpenHome('town')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Explore Meowland</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Meowhub Interactive Expression Box Preview */}
            <div
              id="speaking-clubs"
              className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">Meowhub</h3>
                      <p className="text-xs text-slate-500">
                        Speaking Clubs · Housing &amp; Renting
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-amber-700">
                    Cozy Real Estate Lounge
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      Expression Box · Tap any phrase
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {activeExpression.level} Club
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {HOUSING_EXPRESSIONS.map((expr) => {
                      const active = expr.id === activeExpressionId;
                      return (
                        <button
                          key={expr.id}
                          type="button"
                          data-testid={`landing-expression-${expr.id}`}
                          onClick={() => {
                            setActiveExpressionId(expr.id);
                            onSpeak(expr.phrase);
                          }}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-white hover:border-emerald-300 text-slate-800'
                          }`}
                        >
                          {expr.phrase}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200/90 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-900">
                      {activeExpression.meaning}
                    </p>
                    <p className="text-xs text-slate-600 italic">{activeExpression.example}</p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="landing-enter-meowhub"
                onClick={() => onOpenHome('multiplayer')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Join Speaking Club</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* PurrChat Instant Prompt Preview */}
            <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">PurrChat</h3>
                      <p className="text-xs text-slate-500">Live Voice &amp; Text Cat Tutor</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-700">Instant AI</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {PURRCHAT_PROMPTS.map((item) => {
                    const active = item.id === activePromptId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`landing-purrchat-${item.id}`}
                        onClick={() => {
                          setActivePromptId(item.id);
                          onSpeak(item.catReply);
                        }}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.prompt}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <p className="text-xs font-bold text-emerald-800">Cat Tutor Reply</p>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {activePrompt.catReply}
                  </p>
                  <p className="text-xs text-slate-500">{activePrompt.tip}</p>
                </div>
              </div>

              <button
                type="button"
                data-testid="landing-enter-purrchat"
                onClick={() => onOpenHome('talk')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Open PurrChat</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Sleuthpawy Interactive Prefix + Root Block Combiner */}
            <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
                      <Search className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">Sleuthpawy</h3>
                      <p className="text-xs text-slate-500">Word Assembly &amp; Context Clues</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-sky-700">A2–C1</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      1. Pick Prefix
                    </p>
                    <div className="flex gap-1.5">
                      {SLEUTH_PREFIXES.map((pref) => (
                        <button
                          key={pref.id}
                          type="button"
                          data-testid={`landing-sleuth-prefix-${pref.id}`}
                          onClick={() => setSleuthPrefix(pref.id)}
                          className={`flex-1 min-h-[40px] rounded-xl border font-mono text-xs font-bold transition-colors ${
                            sleuthPrefix === pref.id
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          {pref.text}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      2. Pick Root Word
                    </p>
                    <div className="flex gap-1.5">
                      {SLEUTH_ROOTS.map((root) => (
                        <button
                          key={root.id}
                          type="button"
                          data-testid={`landing-sleuth-root-${root.id}`}
                          onClick={() => setSleuthRoot(root.id)}
                          className={`flex-1 min-h-[40px] rounded-xl border font-mono text-xs font-bold transition-colors ${
                            sleuthRoot === root.id
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          {root.text}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-2xl border p-4 space-y-1 ${
                    sleuthOutcome.valid
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {sleuthPrefix}- + {sleuthRoot} = {sleuthOutcome.word}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      {sleuthOutcome.valid ? 'Natural Match' : 'Edge Case'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{sleuthOutcome.meaning}</p>
                </div>
              </div>

              <button
                type="button"
                data-testid="landing-enter-sleuthpawy"
                onClick={() => onOpenHome('detective')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Try Sleuthpawy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 4-Mode Compact Interactive Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {COMPACT_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-testid={`landing-mode-${mode.id}`}
                  onClick={() => onOpenHome(mode.id)}
                  className="group rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 p-4 text-left flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center ${mode.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {mode.level}
                    </span>
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {mode.name}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-snug">{mode.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Scroll-Linked Cat Companion & 3-Step Value Flow */}
        <section id="how-it-works" className="py-10 sm:py-14 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">
              How Catenglish Works
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              One 3D companion that grows with every lesson and conversation.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sticky on Desktop, inline clean card on <lg */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <ScrollPeekingCatWidget
                activeStep={activeFlowStep}
                persona={progress.activeCatPersona ?? 'classic'}
                reducedMotion={progress.reducedMotion}
                staticSceneMode={progress.staticSceneMode}
                onCatTap={() => onMeow('happy')}
              />
            </div>

            {/* 3 Scroll-Observed Steps */}
            <div className="lg:col-span-7 space-y-4">
              {FLOW_STEPS.map((item, idx) => {
                const isActive = activeFlowStep === item.step;
                return (
                  <button
                    key={item.number}
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    type="button"
                    data-testid={`landing-flow-step-${item.step}`}
                    onClick={() => setActiveFlowStep(item.step)}
                    className={`w-full text-left rounded-3xl border p-6 transition-colors space-y-2.5 ${
                      isActive
                        ? 'border-emerald-400 bg-white shadow-sm'
                        : 'border-slate-200 bg-white/80 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        STEP {item.number}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{item.highlight}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Social Proof, For Tutors & Closing CTA */}
        <section id="tutors" className="py-10 sm:py-14 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                311+
              </p>
              <p className="text-xs font-medium text-slate-600 mt-1">Interactive Topics</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                8
              </p>
              <p className="text-xs font-medium text-slate-600 mt-1">3D Game &amp; Speaking Modes</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                A1–C2
              </p>
              <p className="text-xs font-medium text-slate-600 mt-1">CEFR Guided Path</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-600 tabular-nums">
                0 MB
              </p>
              <p className="text-xs font-medium text-slate-600 mt-1">No Download Required</p>
            </div>
          </div>

          <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex items-center gap-2 text-emerald-300 font-mono text-xs font-semibold uppercase tracking-[0.12em]">
                <Layers className="w-4 h-4" />
                <span>Built for Self-Learners, Classrooms &amp; English Tutors</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Ready to step inside Meowland and speak English today?
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Launch a 3D lesson, open a Meowhub speaking club room with built-in Expression Boxes,
                or customize your cat companion immediately—no installation or signup barrier.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-3 shrink-0">
              <button
                type="button"
                data-testid="landing-closing-open-home"
                onClick={() => onOpenHome('dashboard')}
                className="w-full sm:w-auto min-h-[52px] px-7 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <span>Start Playing · Open Home</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenHome('learn')}
                className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-2xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <BookOpen className="w-4 h-4 text-emerald-300" />
                <span>Browse A1–C2 Lessons</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quick Navigation + Persistent Legal/Support/Moderation Footer */}
      <div className="border-t border-slate-200 bg-white mt-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <CatBrandMark className="w-6 h-6" />
            <span className="font-display font-bold text-slate-900 text-sm">Catenglish</span>
            <span>· Playful 3D English Learning</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onOpenHome('dashboard')}
              className="font-semibold text-slate-700 hover:text-emerald-700"
            >
              Open Home
            </button>
            <button
              type="button"
              onClick={() => onOpenHome('town')}
              className="hover:text-slate-900"
            >
              Meowland
            </button>
            <button
              type="button"
              onClick={() => onOpenHome('multiplayer')}
              className="hover:text-slate-900"
            >
              Meowhub
            </button>
            <button
              type="button"
              onClick={() => onOpenHome('talk')}
              className="hover:text-slate-900"
            >
              PurrChat
            </button>
          </div>
        </div>
        <SiteFooter
          variant="landing"
          onOpenLegalDoc={(tab) => onOpenLegalDoc?.(tab)}
          onOpenTariffs={() => {
            if (onOpenTariffs) {
              onOpenTariffs();
            } else {
              onOpenHome('shop');
            }
          }}
        />
      </div>
    </div>
  );
};
