import React, { useMemo, useState } from 'react';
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
import { useI18n } from '../context/I18nContext';
import type { ArchipelagoIslandId, OpenSeaProgressState } from '../types/learning';

interface OpenSeaEventModalProps {
  event: OpenSeaActiveEvent;
  openSea: OpenSeaProgressState;
  coins: number;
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

export const OpenSeaEventModal: React.FC<OpenSeaEventModalProps> = ({
  event,
  openSea,
  coins,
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

  // Header metadata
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
    <div
      data-testid="open-sea-event-modal"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-lg">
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
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 hover:bg-white/30"
            aria-label={t('common.close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* 1. MERCHANT BARGAINING */}
          {merchant && (
            <>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{merchant.dialogueIntro}</p>
                  <button
                    type="button"
                    onClick={() => onSpeak(merchant.dialogueIntro)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-900 hover:bg-amber-300"
                    aria-label={t('openSea.listenBtn')}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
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
                  {merchant.bargainQuestion.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === merchant.bargainQuestion.correctAnswer;
                        setBargainResult(ok ? 'correct' : 'wrong');
                        setFeedback({ ok, note: merchant.bargainQuestion.coachingNote });
                        onSpeak(merchant.bargainQuestion.audioPhrase);
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-bold text-slate-800 transition hover:border-amber-400 hover:bg-amber-50"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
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
                      {bargainResult === 'correct'
                        ? `${merchant.itemOffered.discountedPrice} (discount! +${merchant.itemOffered.cargoBonusOnSuccess} cargo)`
                        : `${merchant.itemOffered.basePrice}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={
                        coins <
                        (bargainResult === 'correct'
                          ? merchant.itemOffered.discountedPrice
                          : merchant.itemOffered.basePrice)
                      }
                      onClick={() => {
                        onMerchantResolve(merchant.id, bargainResult === 'correct', true);
                        onClose();
                      }}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-white transition hover:bg-amber-600 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <Coins className="h-4 w-4" />
                      <span>{t('openSea.buyBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onMerchantResolve(merchant.id, bargainResult === 'correct', false);
                        onClose();
                      }}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {t('openSea.leaveBtn')}
                    </button>
                  </div>
                </div>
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
                <span className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-[11px] font-extrabold text-rose-700 tabular-nums whitespace-nowrap shrink-0">
                  <Heart className="h-3.5 w-3.5" />
                  {openSea.hull}/{openSea.maxHull}
                </span>
              </div>

              {finished ? (
                <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                  <p className="text-base font-black text-emerald-900">
                    {t('openSea.victoryTitle')}
                  </p>
                  <p className="text-xs font-bold text-emerald-800">
                    +{pirate.coinReward} coins · +{pirate.xpReward} XP · +{pirate.plankReward}{' '}
                    planks · +{pirate.fragmentReward} fragments
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
                  >
                    {t('openSea.continueBtn')}
                  </button>
                </div>
              ) : (
                (() => {
                  const slot = pirate.shieldSlots[slotIndex];
                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2 rounded-2xl bg-slate-50 p-3">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                            {slot.skillTag}
                          </span>
                          <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                            {slot.prompt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSpeak(slot.audioPhrase)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 hover:bg-slate-300"
                          aria-label={t('openSea.listenBtn')}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>

                      {slot.options.map((opt) => {
                        const isWrongDistractor = opt !== slot.correctAnswer;
                        const shimmerCls =
                          debuffActive && isWrongDistractor
                            ? 'border-amber-300 bg-amber-50/70'
                            : 'border-slate-200 bg-white';
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              const ok = opt === slot.correctAnswer;
                              const isLast = slotIndex === pirate.shieldSlots.length - 1;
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
                          </button>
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
                        <button
                          type="button"
                          onClick={onClose}
                          className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-xs font-extrabold text-slate-700 hover:bg-slate-200"
                        >
                          {t('openSea.retreatBtn')}
                        </button>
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
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                <p className="text-sm font-extrabold text-emerald-900">
                  +{derelict.coinReward} coins · +{derelict.xpReward} XP · +{derelict.plankReward}{' '}
                  planks
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white whitespace-nowrap shrink-0"
                >
                  {t('openSea.continueBtn')}
                </button>
              </div>
            ) : (
              (() => {
                const scene = derelict.scenes[slotIndex] ?? derelict.scenes[0];
                return (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                      <p className="text-xs font-black text-slate-600">{scene.title}</p>
                      <p className="mt-1 font-semibold text-slate-800">{scene.narrative}</p>
                      {showRuHint && (
                        <p className="mt-1 text-xs text-slate-600">{scene.translationHintRu}</p>
                      )}
                    </div>
                    <p className="text-sm font-extrabold text-slate-900">{scene.question.prompt}</p>
                    {scene.question.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          const ok = opt === scene.question.correctAnswer;
                          const done = slotIndex >= derelict.scenes.length - 1;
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
                      </button>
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
                {microIsland.quickWords.map((w) => (
                  <div
                    key={w.word}
                    className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-2.5"
                  >
                    <p className="text-xs font-black text-emerald-900">{w.word}</p>
                    <p className="text-[11px] font-medium text-emerald-800/80">{w.gloss}</p>
                  </div>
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
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                  <p className="text-sm font-black text-emerald-800">
                    {t('openSea.repairedMsg')}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-3 inline-flex h-9 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white"
                  >
                    {t('openSea.continueBtn')}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-extrabold text-slate-900">
                    {microIsland.question.prompt}
                  </p>
                  {microIsland.question.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === microIsland.question.correctAnswer;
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
                    </button>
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
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 p-3.5">
                    <div>
                      <p className="text-sm font-extrabold text-sky-950">{cmd.prompt}</p>
                      <p className="mt-1 text-xs font-medium text-sky-800">{cmd.hint}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeak(cmd.audioPhrase)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-200 text-sky-900"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  {cmd.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === cmd.correctAnswer;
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
                    </button>
                  ))}
                </div>
              );
            })()}

          {/* 6. MESSAGE BOTTLE */}
          {bottleQuest && event.kind === 'bottle' && (
            <div className="space-y-3">
              {finished ? (
                <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-center">
                  <p className="text-sm font-bold text-teal-900">{bottleQuest.clueText}</p>
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSailToIsland(bottleQuest.targetIslandId);
                        onClose();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-extrabold text-white"
                    >
                      <Ship className="h-3.5 w-3.5" />
                      <span>{t('openSea.sailBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-700"
                    >
                      {t('openSea.leaveBtn')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm font-extrabold text-slate-900">
                    {bottleQuest.question.prompt}
                  </p>
                  {bottleQuest.question.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === bottleQuest.question.correctAnswer;
                        onBottleResolve(event.pickupId, ok);
                        setFeedback({ ok, note: bottleQuest.question.coachingNote });
                        setFinished(true);
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-bold text-slate-800 hover:border-teal-400 hover:bg-teal-50"
                    >
                      {opt}
                    </button>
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
                <button
                  type="button"
                  onClick={() => {
                    onSpeak(rematchMarker.correctAnswer);
                    onRematchResolve(rematchMarker.id, true);
                    onClose();
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-4 text-xs font-extrabold text-white hover:bg-purple-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{t('openSea.rematchSolveBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSpeak(rematchMarker.correctAnswer);
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-purple-200 bg-white px-3 text-purple-700"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs font-semibold text-slate-600">
                {rematchMarker.correctAnswer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
