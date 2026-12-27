import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  Anchor,
  CheckCircle2,
  Coins,
  Compass,
  Hammer,
  Heart,
  RotateCcw,
  Shield,
  Ship,
  Skull,
  Sparkles,
  Store,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import {
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  SEA_WHIRLPOOLS,
  type SeaLanguageQuestion,
} from '../data/openSeaConfig';
import {
  getBottleQuestById,
  OPEN_SEA_RETREAT_STREAK,
  type OpenSeaActiveEvent,
} from '../engine/openSeaEngine';
import {
  ADVENTURE_BACKDROP_PRESET,
  ADVENTURE_MODAL_PANEL_PRESET,
  ADVENTURE_MOTION,
  ADVENTURE_TAP_PROPS,
  ADVENTURE_WRONG_SHUDDER_TRANSITION,
  getAdventureChipStaggerProps,
  restoreModalTriggerFocus,
} from '../engine/adventureMotion';
import { useI18n } from '../context/I18nContext';
import type { ArchipelagoIslandId, OpenSeaProgressState } from '../types/learning';
import { NumberTicker } from './NumberTicker';

interface OpenSeaEventModalProps {
  event: OpenSeaActiveEvent | null;
  openSea: OpenSeaProgressState;
  coins: number;
  reducedMotion?: boolean;
  onSpeak: (text: string) => void;
  onClose: () => void;
  onMerchantResolve: (merchantId: string, correct: boolean, buyItem: boolean) => void;
  onPirateSlotResolve: (
    pirateId: string,
    slot: SeaLanguageQuestion,
    correct: boolean,
    finalVictory: boolean
  ) => void;
  onDerelictSceneResolve: (
    derelictId: string,
    question: SeaLanguageQuestion,
    correct: boolean,
    allScenesDone: boolean
  ) => void;
  onMicroIslandResolve: (islandId: string, correct: boolean, usePlank: boolean) => void;
  onWhirlpoolResolve: (escapedCleanly: boolean) => void;
  onBottleResolve: (pickupId: string, correct: boolean) => void;
  onRematchResolve: (markerId: string, correct: boolean) => void;
  onSailToIsland: (islandId: ArchipelagoIslandId) => void;
}

function getEventKey(event: OpenSeaActiveEvent): string {
  switch (event.kind) {
    case 'bottle':
      return `bottle:${event.pickupId}:${event.questId}`;
    case 'rematch':
      return `rematch:${event.markerId}`;
    default:
      return `${event.kind}:${event.id}`;
  }
}

interface InnerProps extends Omit<OpenSeaEventModalProps, 'event'> {
  event: OpenSeaActiveEvent;
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
}

const OpenSeaEventPanelContent: React.FC<InnerProps> = ({
  event,
  openSea,
  coins,
  reducedMotion = false,
  closeButtonRef,
  onSpeak,
  onClose,
  onMerchantResolve,
  onPirateSlotResolve,
  onDerelictSceneResolve,
  onMicroIslandResolve,
  onWhirlpoolResolve,
  onBottleResolve,
  onRematchResolve,
  onSailToIsland,
}) => {
  const { t, locale } = useI18n();
  const [showRuHint, setShowRuHint] = useState(locale === 'ru');
  const [slotIndex, setSlotIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [debuffActive, setDebuffActive] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; note: string } | null>(null);
  const [bargainResult, setBargainResult] = useState<'correct' | 'wrong' | null>(null);
  const [finished, setFinished] = useState(false);
  const [usePlankRepair, setUsePlankRepair] = useState(openSea.planks > 0);
  const [whirlpoolStep, setWhirlpoolStep] = useState(0);
  const [shudderActive, setShudderActive] = useState(false);
  const [hullDamagedFlash, setHullDamagedFlash] = useState(false);

  const prevHullRef = useRef<number>(openSea.hull);
  const prevCoinsRef = useRef<number>(coins);
  const [coinFlash, setCoinFlash] = useState(false);

  const triggerShudder = () => {
    if (reducedMotion) return;
    setShudderActive(false);
    window.setTimeout(() => setShudderActive(true), 0);
    window.setTimeout(() => setShudderActive(false), ADVENTURE_MOTION.wrongShudder.durationMs);
  };

  useEffect(() => {
    if (openSea.hull < prevHullRef.current && !reducedMotion) {
      setHullDamagedFlash(true);
      const id = window.setTimeout(
        () => setHullDamagedFlash(false),
        ADVENTURE_MOTION.hullDamageMs
      );
      prevHullRef.current = openSea.hull;
      return () => window.clearTimeout(id);
    }
    prevHullRef.current = openSea.hull;
    return undefined;
  }, [openSea.hull, reducedMotion]);

  useEffect(() => {
    if (coins > prevCoinsRef.current && !reducedMotion) {
      setCoinFlash(true);
      const id = window.setTimeout(() => setCoinFlash(false), ADVENTURE_MOTION.deltaFlashMs);
      prevCoinsRef.current = coins;
      return () => window.clearTimeout(id);
    }
    prevCoinsRef.current = coins;
    return undefined;
  }, [coins, reducedMotion]);

  const merchant = useMemo(
    () => (event.kind === 'merchant' ? SEA_MERCHANTS.find((m) => m.id === event.id) ?? null : null),
    [event]
  );
  const pirate = useMemo(
    () => (event.kind === 'pirate' ? SEA_PIRATES.find((p) => p.id === event.id) ?? null : null),
    [event]
  );
  const derelict = useMemo(
    () => (event.kind === 'derelict' ? SEA_DERELICTS.find((d) => d.id === event.id) ?? null : null),
    [event]
  );
  const microIsland = useMemo(
    () =>
      event.kind === 'micro-island'
        ? SEA_MICRO_ISLANDS.find((m) => m.id === event.id) ?? null
        : null,
    [event]
  );
  const whirlpool = useMemo(
    () =>
      event.kind === 'whirlpool' ? SEA_WHIRLPOOLS.find((w) => w.id === event.id) ?? null : null,
    [event]
  );
  const bottleQuest = useMemo(
    () => (event.kind === 'bottle' ? getBottleQuestById(event.questId) ?? null : null),
    [event]
  );
  const rematchMarker = useMemo(
    () =>
      event.kind === 'rematch'
        ? openSea.rematchMarkers.find((m) => m.id === event.markerId) ?? null
        : null,
    [event, openSea.rematchMarkers]
  );

  let title = '';
  let badge = '';
  let Icon = Ship;
  let accentBg = 'bg-sky-600';

  if (merchant) {
    title = merchant.name;
    badge = `${merchant.vesselTitle} · ${merchant.tierLabel}`;
    Icon = Store;
    accentBg = 'bg-amber-500';
  } else if (pirate) {
    title = pirate.name;
    badge = `${pirate.rank === 'captain' ? t('openSea.captain') : t('openSea.sailor')} · ${pirate.tierLabel}`;
    Icon = Skull;
    accentBg = pirate.rank === 'captain' ? 'bg-purple-700' : 'bg-rose-600';
  } else if (derelict) {
    title = derelict.name;
    badge = t('openSea.derelictBadge');
    Icon = Anchor;
    accentBg = 'bg-slate-700';
  } else if (microIsland) {
    title = microIsland.name;
    badge = microIsland.subtitle;
    Icon = Compass;
    accentBg = 'bg-emerald-600';
  } else if (whirlpool) {
    title = whirlpool.name;
    badge = t('openSea.whirlpoolBadge');
    Icon = Waves;
    accentBg = 'bg-sky-700';
  } else if (bottleQuest) {
    title = bottleQuest.title;
    badge = t('openSea.bottleBadge');
    Icon = Sparkles;
    accentBg = 'bg-teal-600';
  } else if (rematchMarker) {
    title = rematchMarker.wordOrTag;
    badge = `SRS · ${rematchMarker.source}`;
    Icon = RotateCcw;
    accentBg = 'bg-purple-600';
  }

  return (
    <m.div
      key="open-sea-event-panel"
      {...ADVENTURE_MODAL_PANEL_PRESET}
      animate={
        shudderActive && !reducedMotion
          ? {
              opacity: 1,
              y: 0,
              scale: 1,
              x: [...ADVENTURE_MOTION.wrongShudder.keyframesX],
              transition: ADVENTURE_WRONG_SHUDDER_TRANSITION,
            }
          : ADVENTURE_MODAL_PANEL_PRESET.animate
      }
      className={`relative max-h-full w-full max-w-lg overflow-y-auto overflow-x-hidden rounded-3xl border bg-white shadow-2xl ${
        hullDamagedFlash
          ? 'border-rose-400 ring-4 ring-rose-500/35'
          : coinFlash
            ? 'border-amber-400 ring-2 ring-amber-400/35'
            : 'border-slate-200'
      }`}
    >
      {/* Localized Red Vignette on Hull Damage */}
      {hullDamagedFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-3xl bg-[radial-gradient(circle,transparent_52%,rgba(225,29,72,0.28)_100%)]"
        />
      )}

      {/* Header */}
      <div className={`flex items-center justify-between gap-2 px-5 py-4 text-white ${accentBg}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-black">{title}</h3>
            <p className="truncate text-xs font-semibold text-white/90">{badge}</p>
          </div>
        </div>
        <m.button
          ref={closeButtonRef}
          type="button"
          data-testid="open-sea-event-close-btn"
          onClick={onClose}
          {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 hover:bg-white/30"
          aria-label={t('common.close')}
        >
          <X className="h-4 w-4" />
        </m.button>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* 1. MERCHANT BARGAINING */}
        {merchant && (
          <>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-slate-800">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{merchant.dialogueIntro}</p>
                <m.button
                  type="button"
                  onClick={() => onSpeak(merchant.dialogueIntro)}
                  {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-900 hover:bg-amber-300"
                  aria-label={t('openSea.listenBtn')}
                >
                  <Volume2 className="h-4 w-4" />
                </m.button>
              </div>
              {showRuHint && (
                <p className="mt-1.5 text-xs font-medium text-amber-900/80">
                  {merchant.dialogueTranslationRu}
                </p>
              )}
              <button
                type="button"
                onClick={() => setShowRuHint((v) => !v)}
                className="mt-2 text-[11px] font-bold text-amber-800 underline"
              >
                {showRuHint ? t('openSea.hideHint') : t('openSea.showHint')}
              </button>
            </div>

            {bargainResult === null ? (
              <div className="space-y-2.5">
                <p className="text-sm font-extrabold text-slate-900">
                  {merchant.bargainQuestion.prompt}
                </p>
                {merchant.bargainQuestion.options.map((opt, idx) => (
                  <m.button
                    key={opt}
                    type="button"
                    {...getAdventureChipStaggerProps(idx, reducedMotion)}
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      const ok = opt === merchant.bargainQuestion.correctAnswer;
                      if (!ok) triggerShudder();
                      setBargainResult(ok ? 'correct' : 'wrong');
                      setFeedback({ ok, note: merchant.bargainQuestion.coachingNote });
                      onSpeak(merchant.bargainQuestion.audioPhrase);
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-bold text-slate-800 transition hover:border-amber-400 hover:bg-amber-50"
                  >
                    {opt}
                  </m.button>
                ))}
              </div>
            ) : (
              <m.div
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                {feedback && (
                  <div
                    className={`rounded-2xl border p-3 text-xs font-semibold ${
                      feedback.ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-800'
                    }`}
                  >
                    {feedback.note}
                  </div>
                )}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                  <p className="font-extrabold text-slate-900">{merchant.itemOffered.label}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    <NumberTicker
                      value={
                        bargainResult === 'correct'
                          ? merchant.itemOffered.discountedPrice
                          : merchant.itemOffered.basePrice
                      }
                      initialFromCurrent
                      durationMs={260}
                      reducedMotion={reducedMotion}
                    />
                    {bargainResult === 'correct' && (
                      <span>(discount! +{merchant.itemOffered.cargoBonusOnSuccess} cargo)</span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <m.button
                    type="button"
                    disabled={
                      coins <
                      (bargainResult === 'correct'
                        ? merchant.itemOffered.discountedPrice
                        : merchant.itemOffered.basePrice)
                    }
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      onMerchantResolve(merchant.id, bargainResult === 'correct', true);
                      onClose();
                    }}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-white transition hover:bg-amber-600 disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <Coins className="h-4 w-4" />
                    <span>{t('openSea.buyBtn')}</span>
                  </m.button>
                  <m.button
                    type="button"
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      onMerchantResolve(merchant.id, bargainResult === 'correct', false);
                      onClose();
                    }}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    {t('openSea.leaveBtn')}
                  </m.button>
                </div>
              </m.div>
            )}
          </>
        )}

        {/* 2. PIRATE BOARDING COMBAT */}
        {pirate && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {pirate.shieldSlots.map((slot, idx) => (
                  <span
                    key={slot.id}
                    className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-extrabold ${
                      idx < slotIndex || finished
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : idx === slotIndex
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Shield className="h-3 w-3" />
                    {idx + 1}
                  </span>
                ))}
              </div>
              <m.span
                animate={
                  hullDamagedFlash && !reducedMotion
                    ? { x: [...ADVENTURE_MOTION.wrongShudder.keyframesX] }
                    : { x: 0 }
                }
                transition={ADVENTURE_WRONG_SHUDDER_TRANSITION}
                className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                  hullDamagedFlash
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                <NumberTicker
                  value={openSea.hull}
                  initialFromCurrent
                  durationMs={260}
                  reducedMotion={reducedMotion}
                />
                <span>/{openSea.maxHull}</span>
              </m.span>
            </div>

            {finished ? (
              <m.div
                initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center"
              >
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                <p className="text-base font-black text-emerald-900">
                  {t('openSea.victoryTitle')}
                </p>
                <p className="text-xs font-bold text-emerald-800 tabular-nums">
                  <NumberTicker
                    value={pirate.coinReward}
                    prefix="+"
                    suffix=" coins"
                    durationMs={340}
                    flashOnIncrease
                    reducedMotion={reducedMotion}
                  />{' '}
                  ·{' '}
                  <NumberTicker
                    value={pirate.xpReward}
                    prefix="+"
                    suffix=" XP"
                    durationMs={340}
                    flashOnIncrease
                    reducedMotion={reducedMotion}
                  />{' '}
                  · +{pirate.plankReward} planks · +{pirate.fragmentReward} fragments
                </p>
                <m.button
                  type="button"
                  {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                  onClick={onClose}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
                >
                  {t('openSea.continueBtn')}
                </m.button>
              </m.div>
            ) : (
              (() => {
                const slot = pirate.shieldSlots[slotIndex];
                return (
                  <div className="space-y-2.5" key={`pirate-slot-${slotIndex}`}>
                    <div className="flex items-start justify-between gap-2 rounded-2xl bg-slate-50 p-3">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                          {slot.skillTag}
                        </span>
                        <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                          {slot.prompt}
                        </p>
                      </div>
                      <m.button
                        type="button"
                        {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                        onClick={() => onSpeak(slot.audioPhrase)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 hover:bg-slate-300"
                        aria-label={t('openSea.listenBtn')}
                      >
                        <Volume2 className="h-4 w-4" />
                      </m.button>
                    </div>

                    {slot.options.map((opt, idx) => {
                      const isWrongDistractor = opt !== slot.correctAnswer;
                      const shimmerCls =
                        debuffActive && isWrongDistractor
                          ? 'border-amber-300 bg-amber-50/70'
                          : 'border-slate-200 bg-white';
                      return (
                        <m.button
                          key={opt}
                          type="button"
                          {...getAdventureChipStaggerProps(idx, reducedMotion)}
                          {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                          onClick={() => {
                            const ok = opt === slot.correctAnswer;
                            const isLast = slotIndex === pirate.shieldSlots.length - 1;
                            if (!ok) triggerShudder();
                            onPirateSlotResolve(pirate.id, slot, ok, ok && isLast);
                            setFeedback({ ok, note: slot.coachingNote });
                            if (ok) {
                              setStreak((s) => s + 1);
                              setDebuffActive(false);
                              if (isLast) {
                                setFinished(true);
                              } else {
                                setSlotIndex((i) => i + 1);
                              }
                            } else {
                              setStreak(0);
                              setDebuffActive(true);
                            }
                          }}
                          className={`w-full rounded-2xl border px-4 py-3 text-left text-sm font-bold text-slate-800 transition hover:border-rose-400 hover:bg-rose-50 ${shimmerCls}`}
                        >
                          {opt}
                        </m.button>
                      );
                    })}

                    {feedback && (
                      <div
                        className={`rounded-xl border p-2.5 text-xs font-semibold ${
                          feedback.ok
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-rose-200 bg-rose-50 text-rose-800'
                        }`}
                      >
                        {feedback.note}
                        {!feedback.ok && (
                          <span className="mt-1 block font-bold">
                            {t('openSea.srsAddedHint')}
                          </span>
                        )}
                      </div>
                    )}

                    {streak >= OPEN_SEA_RETREAT_STREAK && (
                      <m.button
                        type="button"
                        {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                        onClick={onClose}
                        className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-xs font-extrabold text-slate-700 hover:bg-slate-200 whitespace-nowrap"
                      >
                        {t('openSea.retreatBtn')}
                      </m.button>
                    )}
                  </div>
                );
              })()
            )}
          </>
        )}

        {/* 3. DERELICT SHIP (2 SCENES) */}
        {derelict &&
          (finished ? (
            <m.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center"
            >
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <p className="text-sm font-extrabold text-emerald-900 tabular-nums">
                <NumberTicker
                  value={derelict.coinReward}
                  prefix="+"
                  suffix=" coins"
                  durationMs={340}
                  flashOnIncrease
                  reducedMotion={reducedMotion}
                />{' '}
                ·{' '}
                <NumberTicker
                  value={derelict.xpReward}
                  prefix="+"
                  suffix=" XP"
                  durationMs={340}
                  flashOnIncrease
                  reducedMotion={reducedMotion}
                />{' '}
                · +{derelict.plankReward} planks
              </p>
              <m.button
                type="button"
                {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white whitespace-nowrap shrink-0"
              >
                {t('openSea.continueBtn')}
              </m.button>
            </m.div>
          ) : (
            (() => {
              const scene = derelict.scenes[slotIndex] ?? derelict.scenes[0];
              return (
                <div className="space-y-3" key={`derelict-scene-${slotIndex}`}>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                    <p className="text-xs font-black text-slate-600">{scene.title}</p>
                    <p className="mt-1 font-semibold text-slate-800">{scene.narrative}</p>
                    {showRuHint && (
                      <p className="mt-1 text-xs text-slate-600">{scene.translationHintRu}</p>
                    )}
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">{scene.question.prompt}</p>
                  {scene.question.options.map((opt, idx) => (
                    <m.button
                      key={opt}
                      type="button"
                      {...getAdventureChipStaggerProps(idx, reducedMotion)}
                      {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                      onClick={() => {
                        const ok = opt === scene.question.correctAnswer;
                        const done = slotIndex >= derelict.scenes.length - 1;
                        if (!ok) triggerShudder();
                        onDerelictSceneResolve(derelict.id, scene.question, ok, done);
                        setFeedback({ ok, note: scene.question.coachingNote });
                        if (done) {
                          setFinished(true);
                        } else {
                          setSlotIndex((i) => i + 1);
                        }
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-bold text-slate-800 hover:border-slate-500 hover:bg-slate-50"
                    >
                      {opt}
                    </m.button>
                  ))}
                  {feedback && (
                    <p className="rounded-xl bg-slate-100 p-2.5 text-xs font-semibold text-slate-700">
                      {feedback.note}
                    </p>
                  )}
                </div>
              );
            })()
          ))}

        {/* 4. MICRO-ISLAND */}
        {microIsland && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {microIsland.quickWords.map((w, idx) => (
                <m.div
                  key={w.word}
                  {...getAdventureChipStaggerProps(idx, reducedMotion)}
                  className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-2.5"
                >
                  <p className="text-xs font-black text-emerald-900">{w.word}</p>
                  <p className="text-[11px] font-medium text-emerald-800/80">{w.gloss}</p>
                </m.div>
              ))}
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={usePlankRepair && openSea.planks > 0}
                disabled={openSea.planks <= 0}
                onChange={(e) => setUsePlankRepair(e.target.checked)}
              />
              <Hammer className="h-3.5 w-3.5 text-amber-700" />
              <span>{t('openSea.usePlankRepair')}</span>
            </label>
            {finished ? (
              <m.div
                initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center"
              >
                <p className="text-sm font-black text-emerald-800">
                  {t('openSea.repairedMsg')}
                </p>
                <m.button
                  type="button"
                  {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                  onClick={onClose}
                  className="mt-3 inline-flex h-9 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white whitespace-nowrap shrink-0"
                >
                  {t('openSea.continueBtn')}
                </m.button>
              </m.div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-extrabold text-slate-900">
                  {microIsland.question.prompt}
                </p>
                {microIsland.question.options.map((opt, idx) => (
                  <m.button
                    key={opt}
                    type="button"
                    {...getAdventureChipStaggerProps(idx, reducedMotion)}
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      const ok = opt === microIsland.question.correctAnswer;
                      if (!ok) triggerShudder();
                      onMicroIslandResolve(
                        microIsland.id,
                        ok,
                        usePlankRepair && openSea.planks > 0
                      );
                      setFeedback({ ok, note: microIsland.question.coachingNote });
                      setFinished(true);
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-bold text-slate-800 hover:border-emerald-400 hover:bg-emerald-50"
                  >
                    {opt}
                  </m.button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. WHIRLPOOL ESCAPE */}
        {whirlpool &&
          (() => {
            const cmd = whirlpool.crewCommands[whirlpoolStep] ?? whirlpool.crewCommands[0];
            return (
              <div className="space-y-3" key={`whirlpool-${whirlpoolStep}`}>
                <div className="flex items-start justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 p-3.5">
                  <div>
                    <p className="text-sm font-extrabold text-sky-950">{cmd.prompt}</p>
                    <p className="mt-1 text-xs font-medium text-sky-800">{cmd.hint}</p>
                  </div>
                  <m.button
                    type="button"
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => onSpeak(cmd.audioPhrase)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-200 text-sky-900"
                  >
                    <Volume2 className="h-4 w-4" />
                  </m.button>
                </div>
                {cmd.options.map((opt, idx) => (
                  <m.button
                    key={opt}
                    type="button"
                    {...getAdventureChipStaggerProps(idx, reducedMotion)}
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      const ok = opt === cmd.correctAnswer;
                      if (!ok) triggerShudder();
                      if (whirlpoolStep < whirlpool.crewCommands.length - 1 && ok) {
                        setWhirlpoolStep((s) => s + 1);
                        return;
                      }
                      onWhirlpoolResolve(ok);
                      onClose();
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-bold text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                  >
                    {opt}
                  </m.button>
                ))}
              </div>
            );
          })()}

        {/* 6. MESSAGE BOTTLE */}
        {bottleQuest && event.kind === 'bottle' && (
          <div className="space-y-3">
            {finished ? (
              <m.div
                initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-center"
              >
                <p className="text-sm font-bold text-teal-900">{bottleQuest.clueText}</p>
                <div className="flex justify-center gap-2">
                  <m.button
                    type="button"
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      onSailToIsland(bottleQuest.targetIslandId);
                      onClose();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-extrabold text-white whitespace-nowrap shrink-0"
                  >
                    <Ship className="h-3.5 w-3.5" />
                    <span>{t('openSea.sailBtn')}</span>
                  </m.button>
                  <m.button
                    type="button"
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={onClose}
                    className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-700 whitespace-nowrap shrink-0"
                  >
                    {t('openSea.leaveBtn')}
                  </m.button>
                </div>
              </m.div>
            ) : (
              <>
                <p className="text-sm font-extrabold text-slate-900">
                  {bottleQuest.question.prompt}
                </p>
                {bottleQuest.question.options.map((opt, idx) => (
                  <m.button
                    key={opt}
                    type="button"
                    {...getAdventureChipStaggerProps(idx, reducedMotion)}
                    {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                    onClick={() => {
                      const ok = opt === bottleQuest.question.correctAnswer;
                      if (!ok) triggerShudder();
                      onBottleResolve(event.pickupId, ok);
                      setFeedback({ ok, note: bottleQuest.question.coachingNote });
                      setFinished(true);
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-bold text-slate-800 hover:border-teal-400 hover:bg-teal-50"
                  >
                    {opt}
                  </m.button>
                ))}
              </>
            )}
          </div>
        )}

        {/* 7. SRS REMATCH CHEST */}
        {rematchMarker && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-purple-200 bg-purple-50 p-3.5 text-sm font-semibold text-purple-900">
              {rematchMarker.prompt}
            </div>
            <div className="flex gap-2">
              <m.button
                type="button"
                {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                onClick={() => {
                  onSpeak(rematchMarker.correctAnswer);
                  onRematchResolve(rematchMarker.id, true);
                  onClose();
                }}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-4 text-xs font-extrabold text-white hover:bg-purple-700 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('openSea.rematchSolveBtn')}</span>
              </m.button>
              <m.button
                type="button"
                {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                onClick={() => {
                  onSpeak(rematchMarker.correctAnswer);
                }}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-purple-200 bg-white px-3 text-purple-700"
              >
                <Volume2 className="h-4 w-4" />
              </m.button>
            </div>
            <p className="text-xs font-semibold text-slate-600">{rematchMarker.correctAnswer}</p>
          </div>
        )}
      </div>
    </m.div>
  );
};

export const OpenSeaEventModal: React.FC<OpenSeaEventModalProps> = (props) => {
  const { event, onClose } = props;
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (event && !wasOpenRef.current) {
      wasOpenRef.current = true;
      previousFocusRef.current =
        typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus({ preventScroll: true });
      });
    } else if (!event && wasOpenRef.current) {
      wasOpenRef.current = false;
      restoreModalTriggerFocus(previousFocusRef.current);
      previousFocusRef.current = null;
    }
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  return (
    <AnimatePresence>
      {event && (
        <m.div
          key="open-sea-event-backdrop"
          data-testid="open-sea-event-modal"
          role="dialog"
          aria-modal="true"
          {...ADVENTURE_BACKDROP_PRESET}
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <OpenSeaEventPanelContent
            key={getEventKey(event)}
            {...props}
            event={event}
            closeButtonRef={closeButtonRef}
          />
        </m.div>
      )}
    </AnimatePresence>
  );
};
