import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cat,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  MapPin,
  Maximize2,
  MessageSquare,
  Minimize2,
  Send,
  ShoppingBag,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import {
  buildStructuredGeminiCommand,
  getContextualCoachPrompt,
  ParsedCatTownCommand,
  parseCatTownCommand,
  TownPreposition,
  TownVerb,
} from '../engine/catTownParser';
import {
  filterLocationsByLevel,
  getLocationSpec,
  TOWN_HOTSPOTS,
  TOWN_LEVEL_FILTERS,
  TOWN_LOCATIONS,
  TownCefrFilter,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import { CatTownStage, CatTownStageSample } from '../three/CatTownStage';
import { getCatTownThumbnailSet } from '../three/catTownThumbnailRenderer';
import { UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface ChatMessageItem {
  id: string;
  role: 'user' | 'coach';
  text: string;
  formula?: string;
  source?: 'local' | 'gemini';
  rewardCoins?: number;
}

interface CatTownViewProps {
  progress: UserProgress;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenOutfitShop: () => void;
  onCompleteTownChallenge: (
    challengeId: string,
    coinReward: number
  ) => { awardedCoins: number; awardedXp: number; alreadyCompleted: boolean };
  onVisitLandmark: (landmarkId: string) => void;
}

const LEVEL_BADGE_STYLES: Record<string, string> = {
  A1: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  'A1–A2': 'bg-teal-100 text-teal-900 border-teal-300',
  A2: 'bg-sky-100 text-sky-900 border-sky-300',
  'A2–B1': 'bg-amber-100 text-amber-900 border-amber-300',
  B1: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  'B1–B2': 'bg-violet-100 text-violet-900 border-violet-300',
  B2: 'bg-slate-900 text-amber-300 border-slate-700',
};

export const CatTownView: React.FC<CatTownViewProps> = ({
  progress,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onCompleteTownChallenge,
  onVisitLandmark,
}) => {
  const [selectedLocationId, setSelectedLocationId] = useState<TownLocationId | null>(null);
  const [levelFilter, setLevelFilter] = useState<TownCefrFilter>('all');
  const [thumbnails, setThumbnails] = useState<Partial<Record<TownLocationId, string>>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeLocationSpec = useMemo(
    () => (selectedLocationId ? getLocationSpec(selectedLocationId) : null),
    [selectedLocationId]
  );

  const [catPos, setCatPos] = useState<Vec3Town>({ ...TOWN_LOCATIONS[0].spawn.position });
  const [activeHotspot, setActiveHotspot] = useState<TownHotspot | null>(null);
  const [commandRequest, setCommandRequest] = useState<{
    command: ParsedCatTownCommand;
    nonce: number;
  } | null>(null);
  const [jumpNonce, setJumpNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);

  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [lastExecutedCommand, setLastExecutedCommand] =
    useState<ParsedCatTownCommand | null>(null);
  const [fullscreenCoachNote, setFullscreenCoachNote] = useState<string | null>(null);

  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const msgSeqRef = useRef(1);
  const nextMsgId = () => {
    msgSeqRef.current += 1;
    return `town-msg-${msgSeqRef.current}`;
  };

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const completedIds = progress.townCompletedChallengeIds ?? [];
  const visitedIds = progress.townVisitedLandmarks ?? [];
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );

  // Render 3D diorama thumbnails once for the Location Hub cards
  useEffect(() => {
    const generated = getCatTownThumbnailSet(TOWN_LOCATIONS);
    if (Object.keys(generated).length > 0) {
      setThumbnails(generated);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cat-town/status')
      .then((res) => (res.ok ? res.json() : { geminiEnabled: false }))
      .then((data: { geminiEnabled?: boolean }) => {
        if (!cancelled) {
          setGeminiEnabled(Boolean(data?.geminiEnabled));
        }
      })
      .catch(() => {
        if (!cancelled) setGeminiEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Escape exits full-screen immersive mode when no dictionary popover is open
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const popoverOpen = Boolean(document.querySelector('[data-testid="word-lookup-popover"]'));
        if (!popoverOpen) {
          setIsFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const enterLocation = useCallback(
    (locId: TownLocationId) => {
      const spec = getLocationSpec(locId);
      setSelectedLocationId(locId);
      setIsFullscreen(false);
      setCatPos({ ...spec.spawn.position });
      setLastExecutedCommand(null);
      setFullscreenCoachNote(null);
      setCommandRequest(null);
      setResetNonce((n) => n + 1);
      touchVectorRef.current = { x: 0, z: 0 };

      const firstUnfinished =
        spec.hotspots.find((h) => !completedIds.includes(h.id)) ?? spec.hotspots[0] ?? null;
      setActiveHotspot(firstUnfinished);
      setMessages([
        {
          id: nextMsgId(),
          role: 'coach',
          text: `Welcome to ${spec.title} (${spec.level})! Walk with WASD/Arrows or type "${spec.suggestedCommands[0]}".`,
        },
      ]);
      onVisitLandmark(locId);
      onMeow('curious');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [completedIds, onMeow, onVisitLandmark]
  );

  const exitToHub = useCallback(() => {
    touchVectorRef.current = { x: 0, z: 0 };
    setIsFullscreen(false);
    setSelectedLocationId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const coachPromptState = useMemo(
    () =>
      getContextualCoachPrompt(
        catPos,
        completedIds,
        selectedLocationId ?? undefined
      ),
    [catPos, completedIds, selectedLocationId]
  );

  const handleSampleState = useCallback(
    (sample: CatTownStageSample) => {
      setCatPos(sample.pos);
      if (sample.nearbyHotspotId && activeLocationSpec) {
        const hs = activeLocationSpec.hotspots.find((h) => h.id === sample.nearbyHotspotId);
        if (hs && hs.id !== activeHotspot?.id) {
          setActiveHotspot(hs);
        }
      }
    },
    [activeHotspot?.id, activeLocationSpec]
  );

  const handleSelectHotspot = useCallback(
    (hotspot: TownHotspot) => {
      setActiveHotspot(hotspot);
      onSpeak(hotspot.sentence);
    },
    [onSpeak]
  );

  const handlePropClick = useCallback(
    (targetId: TownTargetId) => {
      if (!activeLocationSpec) return;
      const hs = activeLocationSpec.hotspots.find((h) => h.targetId === targetId);
      if (hs) {
        setActiveHotspot(hs);
      }
    },
    [activeLocationSpec]
  );

  const dispatchParsedCommand = useCallback(
    (parsed: ParsedCatTownCommand) => {
      setLastExecutedCommand(parsed);

      if (parsed.matchedHotspotId) {
        const matchedHs = TOWN_HOTSPOTS.find((h) => h.id === parsed.matchedHotspotId);
        if (matchedHs) setActiveHotspot(matchedHs);
      }

      if (parsed.recognized) {
        setCommandRequest((prev) => ({
          command: parsed,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        onMeow(parsed.verb === 'sleep' ? 'sleepy' : 'happy');
        onSpeak(parsed.normalizedSentence);
      }

      const coachNote = parsed.coachCorrection
        ? `${parsed.coachMessage} Tip: ${parsed.coachCorrection}`
        : parsed.coachMessage;
      setFullscreenCoachNote(coachNote);

      setMessages((prev) => [
        ...prev.slice(-10),
        {
          id: nextMsgId(),
          role: 'coach',
          text: coachNote,
          formula: parsed.vectorFormula,
          source: parsed.source,
        },
      ]);
    },
    [onMeow, onSpeak]
  );

  const handleRunCommand = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || !activeLocationSpec) return;

    setChatInput('');
    setMessages((prev) => [
      ...prev.slice(-10),
      { id: nextMsgId(), role: 'user', text: trimmed },
    ]);

    const localParsed = parseCatTownCommand(trimmed, {
      catPos,
      locationId: activeLocationSpec.id,
      activeChallengeHotspotId: activeHotspot?.id ?? null,
    });

    if (!geminiEnabled || (localParsed.recognized && !localParsed.coachCorrection)) {
      dispatchParsedCommand(localParsed);
      return;
    }

    setIsInterpreting(true);
    try {
      const resp = await fetch('/api/cat-town/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: trimmed,
          nearbyLandmark: activeLocationSpec.title,
          availableTargets: activeLocationSpec.props.map((p) => p.id),
        }),
      });
      if (!resp.ok) {
        dispatchParsedCommand(localParsed);
        return;
      }
      const data = (await resp.json()) as {
        verb: TownVerb;
        preposition: TownPreposition;
        targetId: TownTargetId;
        objectItem?: 'ball';
        coachMessage?: string;
      };
      const geminiPlan = buildStructuredGeminiCommand({
        rawInput: trimmed,
        verb: data.verb,
        preposition: data.preposition,
        targetId: data.targetId,
        objectItem: data.objectItem,
        coachMessage: data.coachMessage,
        catPos,
        activeChallengeHotspotId: activeHotspot?.id ?? null,
      });
      dispatchParsedCommand(geminiPlan);
    } catch {
      dispatchParsedCommand(localParsed);
    } finally {
      setIsInterpreting(false);
    }
  };

  const handleCommandComplete = useCallback(
    (cmd: ParsedCatTownCommand) => {
      if (!cmd.completedChallengeId) return;
      const hs = TOWN_HOTSPOTS.find((h) => h.id === cmd.completedChallengeId);
      const reward = hs?.coinReward ?? 15;
      const res = onCompleteTownChallenge(cmd.completedChallengeId, reward);
      if (!res.alreadyCompleted && res.awardedCoins > 0) {
        onMeow('happy');
        const winMsg = `Challenge complete! Earned +${res.awardedCoins} Coins and +${res.awardedXp} XP.`;
        setFullscreenCoachNote(winMsg);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: winMsg,
            rewardCoins: res.awardedCoins,
          },
        ]);
      }
    },
    [onCompleteTownChallenge, onMeow]
  );

  const setTouchMove = (x: number, z: number) => {
    touchVectorRef.current.x = x;
    touchVectorRef.current.z = z;
  };

  const filteredLocations = useMemo(
    () => filterLocationsByLevel(levelFilter),
    [levelFilter]
  );

  const coins = progress.coins ?? 60;
  const personaLabel =
    progress.activeCatPersona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat';

  // =========================================================================
  // STEP 1: CAT TOWN LOCATION HUB
  // =========================================================================
  if (!activeLocationSpec) {
    const visitedCount = TOWN_LOCATIONS.filter((l) => visitedIds.includes(l.id)).length;

    return (
      <div className="space-y-6" data-testid="cat-town-view">
        {/* Hub Top Header */}
        <header className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <Compass className="w-6 h-6 text-emerald-600 shrink-0" />
              Cat Town · 3D Neighborhood Worlds
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 tabular-nums">
              {completedIds.length}/{TOWN_HOTSPOTS.length} challenges solved ·{' '}
              {visitedCount}/{TOWN_LOCATIONS.length} locations explored · {personaLabel}
              {equippedOutfits.length > 0 ? ` · ${equippedOutfits.length} equipped` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="town-coin-balance"
              className="min-h-[38px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins}
            </span>

            <button
              type="button"
              data-testid="town-meow-btn"
              onClick={() => onMeow('friendly')}
              className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700" />
              Meow
            </button>

            <button
              type="button"
              data-testid="town-open-shop"
              onClick={onOpenOutfitShop}
              className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#6ED3A7]" />
              Outfit Shop
            </button>
          </div>
        </header>

        {/* CEFR Difficulty Level Filter Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-3"
          role="region"
          aria-label="Filter Cat Town locations by CEFR difficulty"
        >
          <div className="flex flex-wrap items-center gap-2">
            {TOWN_LEVEL_FILTERS.map((f) => {
              const active = levelFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`town-filter-${f.id}`}
                  onClick={() => setLevelFilter(f.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-slate-500 tabular-nums">
            Showing {filteredLocations.length} of {TOWN_LOCATIONS.length} standalone 3D worlds
          </p>
        </div>

        {/* Location Card Grid */}
        <div
          data-testid="town-location-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredLocations.map((loc) => {
            const solvedInLoc = loc.hotspots.filter((h) => completedIds.includes(h.id)).length;
            const totalInLoc = loc.hotspots.length;
            const allDone = solvedInLoc === totalInLoc && totalInLoc > 0;
            const thumb = thumbnails[loc.id];
            const isDarkScene = loc.atmosphere !== 'day';

            return (
              <button
                key={loc.id}
                type="button"
                data-testid={`town-location-card-${loc.id}`}
                onClick={() => enterLocation(loc.id)}
                className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-md overflow-hidden flex flex-col transition-all"
              >
                {/* 3D Preview Thumbnail */}
                <div
                  className={`relative w-full aspect-[5/3] overflow-hidden border-b border-slate-100 ${
                    isDarkScene ? 'bg-slate-900' : 'bg-[#eef5f1]'
                  }`}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`${loc.title} 3D diorama preview`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                      <MapPin
                        className={`w-7 h-7 mb-1.5 ${
                          isDarkScene ? 'text-amber-300' : 'text-emerald-600'
                        }`}
                      />
                      <span
                        className={`text-xs font-semibold ${
                          isDarkScene ? 'text-slate-200' : 'text-slate-700'
                        }`}
                      >
                        {loc.shortName} 3D World
                      </span>
                    </div>
                  )}

                  {/* Level Badge */}
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-wide shadow-xs ${
                      LEVEL_BADGE_STYLES[loc.level] ??
                      'bg-white text-slate-800 border-slate-200'
                    }`}
                  >
                    {loc.level}
                  </span>

                  {/* Challenge Progress Badge */}
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums shadow-xs inline-flex items-center gap-1 ${
                      allDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/95 text-slate-800 border border-slate-200'
                    }`}
                  >
                    {allDone && <CheckCircle2 className="w-3 h-3" />}
                    {solvedInLoc}/{totalInLoc} solved
                  </span>
                </div>

                {/* Location Metadata */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                      {loc.title}
                    </h2>
                    <p className="text-xs font-semibold text-emerald-700">
                      {loc.focusLabel}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {loc.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {loc.grammarTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <span className="text-xs font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                      Enter World
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: STANDALONE 3D LOCATION GAMEPLAY (+ FULL-SCREEN IMMERSIVE MODE)
  // =========================================================================
  const solvedInActive = activeLocationSpec.hotspots.filter((h) =>
    completedIds.includes(h.id)
  ).length;
  const totalInActive = activeLocationSpec.hotspots.length;

  const touchDpadPad = (
    <div
      className="grid grid-cols-3 gap-1 w-[112px] shrink-0 select-none"
      aria-label="On-screen movement controls"
    >
      <div />
      <button
        type="button"
        aria-label="Move forward"
        onPointerDown={() => setTouchMove(0, -1)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowUp className="w-3.5 h-3.5" />
      </button>
      <div />
      <button
        type="button"
        aria-label="Move left"
        onPointerDown={() => setTouchMove(-1, 0)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Move backward"
        onPointerDown={() => setTouchMove(0, 1)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowDown className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Move right"
        onPointerDown={() => setTouchMove(1, 0)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  // Unified Standalone Location Split View + Full-Screen Immersive Mode (single CatTownStage mount)
  return (
    <div
      data-testid={isFullscreen ? 'cat-town-fullscreen' : 'cat-town-view'}
      className={isFullscreen ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col' : 'space-y-4'}
    >
      {/* Standalone Location Top Bar (normal mode) */}
      {!isFullscreen && (
        <header className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="town-back-to-locations"
              onClick={exitToHub}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Locations
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {activeLocationSpec.title}
                </h1>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                    LEVEL_BADGE_STYLES[activeLocationSpec.level] ??
                    'bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  {activeLocationSpec.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {solvedInActive}/{totalInActive} challenges solved here · {activeLocationSpec.focusLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="town-coin-balance"
              className="min-h-[36px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins}
            </span>

            <button
              type="button"
              data-testid="town-meow-btn"
              onClick={() => onMeow('friendly')}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700" />
              Meow
            </button>

            <button
              type="button"
              data-testid="town-open-shop"
              onClick={onOpenOutfitShop}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
              Outfit Shop
            </button>

            <button
              type="button"
              data-testid="town-fullscreen-btn"
              onClick={() => setIsFullscreen(true)}
              className="min-h-[36px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#6ED3A7]" />
              Full Screen
            </button>
          </div>
        </header>
      )}

      {/* Main Split View / Fullscreen Stage */}
      <div
        className={
          isFullscreen
            ? 'flex-1 flex flex-col min-h-0'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start'
        }
      >
        <div
          className={
            isFullscreen ? 'flex-1 flex flex-col min-h-0' : 'lg:col-span-8 space-y-3'
          }
        >
          <div
            className={
              isFullscreen ? 'flex-1 min-h-0' : 'h-[340px] sm:h-[440px] lg:h-[540px]'
            }
          >
            <CatTownStage
              key={activeLocationSpec.id}
              locationId={activeLocationSpec.id}
              catPersona={progress.activeCatPersona ?? 'classic'}
              equippedOutfits={equippedOutfits}
              professorAccessories={progress.professorAccessories}
              reducedMotion={progress.reducedMotion}
              activeHotspotId={activeHotspot?.id ?? null}
              commandRequest={commandRequest}
              jumpNonce={jumpNonce}
              resetNonce={resetNonce}
              touchVectorRef={touchVectorRef}
              isFullscreen={isFullscreen}
              onSelectHotspot={handleSelectHotspot}
              onPropClick={handlePropClick}
              onSampleState={handleSampleState}
              onCommandComplete={handleCommandComplete}
              onCatTap={() => onMeow('happy')}
              className={isFullscreen ? 'flex-1 h-full' : ''}
            />
          </div>

          {/* Touch Controls + Trajectory Formula Strip (normal mode) */}
          {!isFullscreen && (
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {touchDpadPad}
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-slate-900 truncate">
                      {lastExecutedCommand
                        ? lastExecutedCommand.normalizedSentence
                        : coachPromptState.prompt}
                    </span>
                  </div>
                  {lastExecutedCommand && (
                    <code className="inline-block font-mono text-[11px] bg-slate-50 border border-slate-200 rounded-md px-2 py-0.5 text-emerald-800">
                      {lastExecutedCommand.vectorFormula}
                    </code>
                  )}
                </div>
              </div>

              <button
                type="button"
                data-testid="town-jump-btn"
                onClick={() => setJumpNonce((n) => n + 1)}
                className="min-h-[38px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Hop / Jump
              </button>
            </div>
          )}
        </div>

        {/* Unobstructed Compact Floating HUD (fullscreen mode only) */}
        {isFullscreen && (
          <div className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-3 sm:p-4">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="town-back-to-locations"
                  onClick={exitToHub}
                  className="min-h-[36px] px-3 rounded-xl bg-white/95 border border-slate-200 hover:bg-white text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Locations
                </button>

                <div className="rounded-xl bg-white/95 border border-slate-200 px-3 py-1.5 shadow-sm flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900">{activeLocationSpec.title}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${
                      LEVEL_BADGE_STYLES[activeLocationSpec.level] ?? 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {activeLocationSpec.level}
                  </span>
                  <span className="text-slate-500 font-semibold tabular-nums">
                    {solvedInActive}/{totalInActive} solved
                  </span>
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  data-testid="town-meow-btn"
                  onClick={() => onMeow('friendly')}
                  className="min-h-[36px] px-3 rounded-xl bg-white/95 border border-slate-200 hover:bg-white text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <Cat className="w-3.5 h-3.5 text-emerald-700" />
                  Meow
                </button>

                <button
                  type="button"
                  data-testid="town-exit-fullscreen-btn"
                  onClick={() => setIsFullscreen(false)}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-[#6ED3A7]" />
                  Exit Full Screen
                </button>
              </div>
            </div>

            {/* Bottom Floating HUD: Touch D-Pad (bottom-left) + Compact Hotspot/Command Dock (bottom-right) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div className="pointer-events-auto flex items-center gap-2 bg-white/95 border border-slate-200 rounded-2xl p-2 shadow-sm self-start">
                {touchDpadPad}
                <button
                  type="button"
                  data-testid="town-jump-btn"
                  onClick={() => setJumpNonce((n) => n + 1)}
                  className="h-14 px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap"
                >
                  Jump
                </button>
              </div>

              <div className="pointer-events-auto w-full sm:max-w-md bg-white/95 border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {activeLocationSpec.hotspots.map((hs) => {
                      const active = activeHotspot?.id === hs.id;
                      const done = completedIds.includes(hs.id);
                      return (
                        <button
                          key={hs.id}
                          type="button"
                          onClick={() => handleSelectHotspot(hs)}
                          className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                            active
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {done && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {hs.verbTag} {hs.prepositionTag}
                        </button>
                      );
                    })}
                  </div>
                  {activeHotspot && (
                    <button
                      type="button"
                      data-testid="town-try-hotspot-btn"
                      onClick={() => handleRunCommand(activeHotspot.tryCommand)}
                      className="min-h-[28px] px-2.5 rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-[11px] font-bold whitespace-nowrap"
                    >
                      Try It
                    </button>
                  )}
                </div>

                {activeHotspot && (
                  <div className="text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                    <InteractiveText
                      text={activeHotspot.sentence}
                      showRussian={progress.showRussian}
                      onSpeak={onSpeak}
                      onMeow={() => onMeow('curious')}
                    />
                  </div>
                )}

                {fullscreenCoachNote && (
                  <p className="text-[11px] font-medium text-emerald-800 truncate">
                    {fullscreenCoachNote}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRunCommand(chatInput);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    data-testid="town-chat-input"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Try "${activeLocationSpec.suggestedCommands[0]}"`}
                    aria-label="Enter an English cat command"
                    className="flex-1 min-w-0 min-h-[34px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    data-testid="town-chat-submit"
                    disabled={isInterpreting || !chatInput.trim()}
                    aria-label="Send command"
                    className="min-w-[34px] min-h-[34px] px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Right Side Panel: Location Hotspots + Inspector + Action Chat (normal mode) */}
        {!isFullscreen && (
          <div className="lg:col-span-4 space-y-4 min-w-0">
          {/* Location Hotspot Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeLocationSpec.hotspots.map((hs) => {
              const active = activeHotspot?.id === hs.id;
              const solved = completedIds.includes(hs.id);
              return (
                <button
                  key={hs.id}
                  type="button"
                  data-testid={`town-hotspot-pill-${hs.id}`}
                  onClick={() => handleSelectHotspot(hs)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {solved ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                  {hs.title}
                </button>
              );
            })}
          </div>

          {/* Active Hotspot Inspector Card */}
          {activeHotspot && (
            <section
              data-testid="town-hotspot-card"
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Physics Hotspot · {activeHotspot.verbTag} {activeHotspot.prepositionTag}
                  </p>
                  <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
                    {activeHotspot.title}
                  </h2>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSpeak(activeHotspot.sentence)}
                    aria-label="Speak hotspot sentence"
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <span
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums ${
                      completedIds.includes(activeHotspot.id)
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {completedIds.includes(activeHotspot.id)
                      ? 'Solved ✓'
                      : `+${activeHotspot.coinReward} Coins`}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-900">
                <InteractiveText
                  text={activeHotspot.sentence}
                  showRussian={progress.showRussian}
                  onSpeak={onSpeak}
                  onMeow={() => onMeow('curious')}
                />
                <p className="text-[11px] font-normal text-slate-500 mt-1">
                  Tap any underlined word for dictionary &amp; context card.
                </p>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {progress.showRussian ? activeHotspot.ruPhysicsCue : activeHotspot.physicsCue}
              </p>

              <div className="flex flex-col gap-2 pt-1">
                <code className="text-[11px] font-mono text-emerald-800 bg-emerald-50/60 border border-emerald-200 rounded-md px-2.5 py-1.5 break-words">
                  {activeHotspot.vectorFormula}
                </code>
                <button
                  type="button"
                  data-testid="town-try-hotspot-btn"
                  onClick={() => handleRunCommand(activeHotspot.tryCommand)}
                  className="w-full min-h-[38px] px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Try It Yourself
                </button>
              </div>
            </section>
          )}

          {/* Collapsible Chat Command Console + Built-in AI Coach */}
          <section
            data-testid="town-chat-console"
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-slate-900 truncate">
                    Action Chat &amp; AI Coach
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    {geminiEnabled ? 'Gemini AI + Physics Engine' : 'Deterministic Physics Coach'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="town-chat-toggle"
                onClick={() => setChatCollapsed((c) => !c)}
                aria-expanded={!chatCollapsed}
                aria-label={chatCollapsed ? 'Expand chat console' : 'Collapse chat console'}
                className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0"
              >
                {chatCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>

            {!chatCollapsed && (
              <div className="p-3.5 space-y-3">
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 text-xs text-emerald-950">
                  <p className="font-semibold">{coachPromptState.prompt}</p>
                </div>

                <div
                  data-testid="town-chat-messages"
                  className="max-h-[165px] overflow-y-auto space-y-2 pr-1"
                >
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-slate-900 text-white ml-6'
                          : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'
                      }`}
                    >
                      <InteractiveText
                        text={m.text}
                        showRussian={progress.showRussian}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                      {m.formula && (
                        <code className="block mt-1 font-mono text-[10px] text-emerald-800">
                          {m.formula}
                        </code>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Quick Action Phrases
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {coachPromptState.quickChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        data-testid={`town-chip-${chip.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        onClick={() => handleRunCommand(chip)}
                        className="min-h-[30px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 text-xs font-medium text-slate-700 transition-colors"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRunCommand(chatInput);
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    data-testid="town-chat-input"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`e.g. "${activeLocationSpec.suggestedCommands[0]}"`}
                    aria-label="Enter an English cat command"
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    data-testid="town-chat-submit"
                    disabled={isInterpreting || !chatInput.trim()}
                    aria-label="Send command"
                    className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </section>
          </div>
        )}
      </div>
    </div>
  );
};
