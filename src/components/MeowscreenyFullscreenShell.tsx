import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  Armchair,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns2,
  Disc3,
  Film,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playCorrectSound, playWrongSound, stopSpeaking } from '../audio/soundEffects';
import type { SpeakOptions } from '../audio/ttsVoices';
import { useWordLookup } from '../context/WordLookupContext';
import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows';
import {
  CINEMA_LEVEL_OPTIONS,
  filterCinemaShows,
  getCinemaPlaybackState,
  getEffectiveLineDurationMs,
  getEpisodeComprehensionCheck,
  type CinemaEpisode,
  type CinemaLevelFilter,
  type CinemaShow,
} from '../engine/catCinemaEngine';
import { shuffleDeterministically } from '../engine/progressEngine';
import {
  formatOccupancyLabel,
  getFirstOpenSeat,
  getHallById,
  getHallForShowId,
  getOccupancyRatio,
  getPaletteForShow,
  MEOWSCREENY_HALLS,
  MEOWSCREENY_SEATS,
  resolveMeowscreenyEscapeAction,
  type MeowscreenyHallSpec,
  type MeowscreenyLayoutMode,
} from '../engine/meowscreenyHallEngine';
import {
  QUIET_BOTTOM_SHEET_PRESET,
  QUIET_DIALOG_PRESET,
  QUIET_PANEL_PRESET,
} from '../engine/quietMotion';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import { findDeckWordsInText } from '../engine/vocabMatcher';
import { getLessonBridgeMetaForCinemaShow } from '../engine/worldBridgeEngine';
import {
  MeowscreenyTheaterStage,
  type MeowscreenyProximityState,
} from '../three/MeowscreenyTheaterStage';
import type { CatOutfitId, CatPersonaId, UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

export interface MeowscreenyFullscreenShellProps {
  progress: UserProgress;
  initialTarget?: { showId?: string; episodeId?: string; nonce: number } | null;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onToggleRussian: () => void;
  onCompleteEpisode?: (
    episodeId: string,
    showTitle: string
  ) => {
    awardedXp: number;
    awardedCoins: number;
    alreadyCompleted: boolean;
    dailyGoalCoinsAwarded?: number;
  };
  onOpenLessonById?: (lessonId: string) => void;
  onOpenVocabDeck?: () => void;
  onRecordMistake?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
  onBackToOverview: () => void;
  onBackToGames: () => void;
  onExitFullscreen: () => void;
}

export const MeowscreenyFullscreenShell: React.FC<MeowscreenyFullscreenShellProps> = ({
  progress,
  initialTarget,
  catPersona,
  equippedOutfits,
  onSpeak,
  onMeow,
  onToggleRussian,
  onCompleteEpisode,
  onOpenLessonById,
  onOpenVocabDeck,
  onRecordMistake,
  onBackToOverview,
  onBackToGames,
  onExitFullscreen,
}) => {
  const wordLookup = useWordLookup();
  const initialHall = getHallForShowId(initialTarget?.showId);
  const initialShow =
    CAT_CINEMA_SHOWS.find((s) => s.id === (initialTarget?.showId ?? initialHall.defaultShowId)) ??
    CAT_CINEMA_SHOWS[0];
  const initialEpisode =
    initialShow.episodes.find((e) => e.id === initialTarget?.episodeId) ??
    initialShow.episodes[0];

  const [layoutMode, setLayoutMode] = useState<MeowscreenyLayoutMode>('immersion');
  const [activeHallId, setActiveHallId] = useState<string>(initialHall.id);
  const [selectedShowId, setSelectedShowId] = useState<string>(initialShow.id);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(initialEpisode.id);
  const [lineIndex, setLineIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [localVoiceOn, setLocalVoiceOn] = useState<boolean>(progress.voiceEnabled);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.85 | 1>(1);

  const [seatedSeatId, setSeatedSeatId] = useState<string | null>(null);
  const [proximity, setProximity] = useState<MeowscreenyProximityState>({
    nearSeat: null,
    nearProjector: false,
  });

  const [hallsDrawerOpen, setHallsDrawerOpen] = useState<boolean>(false);
  const [reelPickerOpen, setReelPickerOpen] = useState<boolean>(false);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [reelLevelFilter, setReelLevelFilter] = useState<CinemaLevelFilter>('all');
  const [episodeReward, setEpisodeReward] = useState<{
    episodeId: string;
    awardedXp: number;
    awardedCoins: number;
    alreadyCompleted: boolean;
  } | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<'correct' | 'wrong' | null>(null);

  const pausedByLookupRef = useRef(false);
  const wasLookupOpenRef = useRef(false);
  const awardedEpisodeRef = useRef<string | null>(null);

  const baseHall = useMemo(() => getHallById(activeHallId), [activeHallId]);
  const selectedShow: CinemaShow = useMemo(
    () => CAT_CINEMA_SHOWS.find((s) => s.id === selectedShowId) ?? CAT_CINEMA_SHOWS[0],
    [selectedShowId]
  );
  const selectedEpisode: CinemaEpisode = useMemo(
    () =>
      selectedShow.episodes.find((ep) => ep.id === selectedEpisodeId) ??
      selectedShow.episodes[0],
    [selectedShow, selectedEpisodeId]
  );

  // Sync hall palette smoothly with whichever film reel is currently loaded on the projector
  const effectiveHall: MeowscreenyHallSpec = useMemo(
    () => ({
      ...baseHall,
      palette: getPaletteForShow(selectedShow.id),
    }),
    [baseHall, selectedShow.id]
  );

  const playbackState = useMemo(
    () => getCinemaPlaybackState(selectedEpisode, lineIndex),
    [selectedEpisode, lineIndex]
  );
  const currentLine = playbackState.currentLine;

  const filteredShows = useMemo(
    () => filterCinemaShows(CAT_CINEMA_SHOWS, { level: reelLevelFilter }),
    [reelLevelFilter]
  );

  const completedEpisodeIds = progress.completedCinemaEpisodeIds ?? [];
  const deckCards = useMemo(() => extractVocabularyDeck(progress).cards, [progress]);
  const lineDeckMatches = useMemo(
    () => findDeckWordsInText(currentLine.textEn, deckCards, 4),
    [currentLine.textEn, deckCards]
  );
  const lineHighlightTerms = useMemo(
    () => lineDeckMatches.map((m) => m.matchedTerm),
    [lineDeckMatches]
  );
  const lessonBridge = useMemo(
    () => getLessonBridgeMetaForCinemaShow(selectedShow.id),
    [selectedShow.id]
  );
  const comprehensionCheck = useMemo(
    () => getEpisodeComprehensionCheck(selectedShow, selectedEpisode),
    [selectedEpisode, selectedShow]
  );
  const shuffledCheckOptions = useMemo(
    () => shuffleDeterministically(comprehensionCheck.options, selectedEpisode.id),
    [comprehensionCheck.options, selectedEpisode.id]
  );

  const activeSeat = useMemo(
    () =>
      seatedSeatId ? MEOWSCREENY_SEATS.find((s) => s.id === seatedSeatId) ?? null : null,
    [seatedSeatId]
  );

  // Sync incoming target if user jumped from a lesson/quest
  useEffect(() => {
    if (!initialTarget?.showId) return;
    const targetHall = getHallForShowId(initialTarget.showId);
    const targetShow =
      CAT_CINEMA_SHOWS.find((s) => s.id === initialTarget.showId) ?? CAT_CINEMA_SHOWS[0];
    const targetEp =
      targetShow.episodes.find((ep) => ep.id === initialTarget.episodeId) ??
      targetShow.episodes[0];
    setActiveHallId(targetHall.id);
    setSelectedShowId(targetShow.id);
    setSelectedEpisodeId(targetEp.id);
    setLineIndex(0);
    setEpisodeReward(null);
    setQuizAnswer(null);
    setQuizResult(null);
    setIsPlaying(true);
  }, [initialTarget?.nonce, initialTarget?.showId, initialTarget?.episodeId]);

  // Speak current line softly when advancing or playing with voice enabled
  const speakLineCue = useCallback(
    (line: typeof currentLine) => {
      if (line.meowMood) {
        onMeow(line.meowMood);
      }
      if (localVoiceOn) {
        onSpeak(line.textEn, {
          speakerName: line.characterName ?? line.speaker,
          speakerId: line.speaker,
          rate: playbackSpeed === 0.85 ? 0.9 : 1,
        });
      }
    },
    [localVoiceOn, onMeow, onSpeak, playbackSpeed]
  );

  useEffect(() => {
    if (!localVoiceOn) {
      stopSpeaking();
    }
  }, [localVoiceOn]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Auto-pause when user taps a word in subtitles for dictionary lookup, resume when popover closes
  useEffect(() => {
    const isLookupOpen = Boolean(wordLookup?.activeLookup);
    if (isLookupOpen && !wasLookupOpenRef.current) {
      wasLookupOpenRef.current = true;
      if (isPlaying) {
        pausedByLookupRef.current = true;
        setIsPlaying(false);
      }
    } else if (!isLookupOpen && wasLookupOpenRef.current) {
      wasLookupOpenRef.current = false;
      if (pausedByLookupRef.current) {
        pausedByLookupRef.current = false;
        setIsPlaying(true);
      }
    }
  }, [wordLookup?.activeLookup, isPlaying]);

  // Auto-advance synchronized subtitles while playing (respects visibility & word lookup)
  useEffect(() => {
    if (!isPlaying || wordLookup?.activeLookup) return;
    if (playbackState.isLastLine) {
      if (onCompleteEpisode && awardedEpisodeRef.current !== selectedEpisode.id) {
        awardedEpisodeRef.current = selectedEpisode.id;
        const reward = onCompleteEpisode(selectedEpisode.id, selectedShow.title);
        setEpisodeReward({
          episodeId: selectedEpisode.id,
          awardedXp: reward.awardedXp,
          awardedCoins: reward.awardedCoins,
          alreadyCompleted: reward.alreadyCompleted,
        });
      }
      return;
    }

    const durationMs = getEffectiveLineDurationMs(currentLine, playbackSpeed);
    const timer = window.setTimeout(() => {
      if (document.hidden) return;
      setLineIndex((idx) => {
        const nextIdx = Math.min(selectedEpisode.lines.length - 1, idx + 1);
        const nextLine = selectedEpisode.lines[nextIdx];
        if (nextLine) {
          speakLineCue(nextLine);
        }
        return nextIdx;
      });
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [
    currentLine,
    isPlaying,
    onCompleteEpisode,
    playbackSpeed,
    playbackState.isLastLine,
    selectedEpisode,
    selectedShow.title,
    speakLineCue,
    wordLookup?.activeLookup,
  ]);

  const handleLoadReel = useCallback(
    (showId: string, episodeId?: string) => {
      const nextShow = CAT_CINEMA_SHOWS.find((s) => s.id === showId) ?? CAT_CINEMA_SHOWS[0];
      const nextEp =
        (episodeId ? nextShow.episodes.find((ep) => ep.id === episodeId) : undefined) ??
        nextShow.episodes[0];
      setSelectedShowId(nextShow.id);
      setSelectedEpisodeId(nextEp.id);
      setLineIndex(0);
      setEpisodeReward(null);
      setQuizAnswer(null);
      setQuizResult(null);
      awardedEpisodeRef.current = null;
      setIsPlaying(true);
      setReelPickerOpen(false);
      stopSpeaking();
    },
    []
  );

  const handleAnswerComprehension = useCallback(
    (option: string) => {
      setQuizAnswer(option);
      const isCorrect = option === comprehensionCheck.correctAnswer;
      setQuizResult(isCorrect ? 'correct' : 'wrong');
      if (isCorrect) {
        playCorrectSound(progress.soundEnabled);
        onMeow('happy');
      } else {
        playWrongSound(progress.soundEnabled);
        onRecordMistake?.({
          id: `game:cinema:${selectedEpisode.id}`,
          lessonId: lessonBridge?.id ?? 'in-on-at',
          exerciseId: `cinema-${selectedEpisode.id}`,
          reviewTag: comprehensionCheck.reviewTag ?? `cinema-${selectedShow.level.toLowerCase()}`,
          prompt: `${selectedShow.title} (${selectedEpisode.title}): ${comprehensionCheck.prompt}`,
          correctAnswer: comprehensionCheck.correctAnswer,
        });
      }
    },
    [
      comprehensionCheck,
      lessonBridge?.id,
      onMeow,
      onRecordMistake,
      progress.soundEnabled,
      selectedEpisode.id,
      selectedEpisode.title,
      selectedShow.level,
      selectedShow.title,
    ]
  );

  const handleSwitchHall = useCallback(
    (hallId: string) => {
      const nextHall = getHallById(hallId);
      setActiveHallId(nextHall.id);
      setSeatedSeatId(null);
      setHallsDrawerOpen(false);
      handleLoadReel(nextHall.defaultShowId);
    },
    [handleLoadReel]
  );

  const handleToggleSit = useCallback(() => {
    if (seatedSeatId) {
      setSeatedSeatId(null);
      return;
    }
    const targetSeat = proximity.nearSeat ?? getFirstOpenSeat(effectiveHall.occupiedSeatIds);
    setSeatedSeatId(targetSeat.id);
  }, [effectiveHall.occupiedSeatIds, proximity.nearSeat, seatedSeatId]);

  const handleSelectSeat = useCallback(
    (seatId: string) => {
      if (effectiveHall.occupiedSeatIds.includes(seatId)) return;
      setSeatedSeatId(seatId);
    },
    [effectiveHall.occupiedSeatIds]
  );

  // Capture Escape priority: close overlays or Stand up BEFORE exiting the cinema hall!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        const tag = (document.activeElement?.tagName ?? '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        setDockOpen((v) => !v);
        return;
      }

      if (e.key !== 'Escape') return;
      const action = resolveMeowscreenyEscapeAction({
        lookupOpen: Boolean(wordLookup?.activeLookup),
        reelPickerOpen,
        hallsDrawerOpen,
        isSeated: Boolean(seatedSeatId),
      });

      if (action === 'close-reel-picker') {
        e.preventDefault();
        e.stopPropagation();
        setReelPickerOpen(false);
      } else if (action === 'close-halls-drawer') {
        e.preventDefault();
        e.stopPropagation();
        setHallsDrawerOpen(false);
      } else if (action === 'stand-up') {
        e.preventDefault();
        e.stopPropagation();
        setSeatedSeatId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [hallsDrawerOpen, reelPickerOpen, seatedSeatId, wordLookup?.activeLookup]);

  const isSplit = layoutMode === 'split';
  const occupiedCount = effectiveHall.occupiedSeatIds.length;
  const occLabel = formatOccupancyLabel(occupiedCount, effectiveHall.capacity);
  const controlsBlocked = reelPickerOpen || hallsDrawerOpen || Boolean(wordLookup?.activeLookup);

  return (
    <div
      data-testid="meowscreeny-fullscreen-shell"
      data-cinema-hall={effectiveHall.id}
      data-cinema-layout={layoutMode}
      data-cinema-seated={activeSeat ? activeSeat.id : 'standing'}
      className="h-full w-full flex flex-col relative overflow-hidden bg-[#0c1322]"
    >
      {/* Unified Single-Line Shell Top Bar */}
      <header
        data-testid="active-mode-topbar"
        className="relative z-30 bg-slate-950/95 border-b border-slate-800 px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0 text-slate-100"
      >
        {/* Left: Back / Breadcrumb */}
        <div className="flex items-center gap-1 min-w-0 shrink-0">
          <button
            type="button"
            data-testid="active-mode-back-overview"
            onClick={onBackToOverview}
            className="min-h-[36px] px-2 py-1 rounded-xl text-xs font-bold text-slate-100 hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Meowscreeny</span>
          </button>
          <span className="hidden md:inline text-slate-700 select-none shrink-0" aria-hidden="true">
            /
          </span>
          <button
            type="button"
            data-testid="active-mode-back-games"
            onClick={onBackToGames}
            className="hidden md:inline-flex min-h-[36px] px-2 py-1 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 items-center whitespace-nowrap shrink-0 transition-colors"
          >
            All Games
          </button>
        </div>

        {/* Center: Active Hall & Occupancy Selector */}
        <button
          type="button"
          data-testid="meowscreeny-halls-toggle"
          onClick={() => {
            setReelPickerOpen(false);
            setHallsDrawerOpen((v) => !v);
          }}
          aria-expanded={hallsDrawerOpen}
          className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 min-w-0 max-w-[min(420px,54vw)] transition-colors ${
            hallsDrawerOpen
              ? 'bg-amber-500 border-amber-400 text-slate-950'
              : 'bg-slate-900 border-slate-700 text-slate-100 hover:border-amber-400/70'
          }`}
        >
          <Film className="w-3.5 h-3.5 shrink-0 text-amber-400" />
          <span className="font-bold truncate">{effectiveHall.name}</span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0 ${
              hallsDrawerOpen
                ? 'bg-slate-950/15 text-slate-950'
                : 'bg-slate-800 text-emerald-300'
            }`}
          >
            <Users className="w-2.5 h-2.5 shrink-0" />
            <span>{occLabel}</span>
          </span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" />
        </button>

        {/* Right: Split Toggle + Exit */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="meowscreeny-split-toggle"
            onClick={() => setLayoutMode((m) => (m === 'immersion' ? 'split' : 'immersion'))}
            aria-pressed={isSplit}
            title={isSplit ? 'Switch to fullscreen 3D hall' : 'Switch to Catalog / Split view'}
            className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isSplit
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            {isSplit ? (
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Columns2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">{isSplit ? 'Hall' : 'Split'}</span>
          </button>

          <button
            type="button"
            data-testid="active-mode-exit-btn"
            onClick={onExitFullscreen}
            aria-label="Exit"
            className="min-h-[36px] px-2.5 sm:px-3 py-1 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Main Content Container: Single Persistent WebGL Theater Shared Across Immersion & Split */}
      <div
        className={
          isSplit
            ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[#0f172a]'
            : 'flex-1 min-h-0 relative overflow-hidden'
        }
      >
        <div
          className={
            isSplit
              ? 'max-w-7xl w-full mx-auto px-3 sm:px-5 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start'
              : 'w-full h-full relative'
          }
        >
          {/* Single MeowscreenyTheaterStage Instance — NEVER remounted across hall/reel/layout switches */}
          <div
            className={
              isSplit
                ? 'lg:col-span-7 lg:sticky lg:top-4 h-[340px] sm:h-[460px] lg:h-[calc(100dvh-110px)] rounded-2xl overflow-hidden border border-slate-800 min-w-0'
                : 'absolute inset-0 w-full h-full'
            }
          >
            <MeowscreenyTheaterStage
              hall={effectiveHall}
              show={selectedShow}
              episode={selectedEpisode}
              currentLine={currentLine}
              lineIndex={lineIndex}
              isPlaying={isPlaying}
              seatedSeatId={seatedSeatId}
              catPersona={catPersona}
              equippedOutfits={equippedOutfits}
              professorAccessories={progress.professorAccessories}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
              controlsBlocked={controlsBlocked}
              onProximityChange={setProximity}
              onSelectSeat={handleSelectSeat}
              onOpenProjector={() => {
                setHallsDrawerOpen(false);
                setReelPickerOpen(true);
              }}
              onToggleSit={handleToggleSit}
            />
          </div>

          {/* Hall Selection Drawer (occupancy, level/theme, instant switch without WebGL leak) */}
          <AnimatePresence>
            {hallsDrawerOpen && (
              <m.aside
                key="halls-drawer"
                data-testid="meowscreeny-halls-drawer"
                aria-label="Choose cinema hall"
                {...QUIET_PANEL_PRESET}
                className="fixed sm:absolute top-14 sm:top-3 left-1/2 -translate-x-1/2 z-40 w-[min(640px,calc(100vw-20px))] max-h-[65dvh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-950/96 shadow-2xl p-3.5 sm:p-4 space-y-3 text-slate-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm sm:text-base font-bold">
                      Cinema Halls
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Pick a screening room by seat occupancy, level, or show theme.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHallsDrawerOpen(false)}
                    aria-label="Close cinema halls"
                    className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MEOWSCREENY_HALLS.map((h) => {
                    const active = h.id === activeHallId;
                    const ratio = getOccupancyRatio(h.occupiedSeatIds.length, h.capacity);
                    const seatsLeft = h.capacity - h.occupiedSeatIds.length;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        data-testid={`meowscreeny-hall-btn-${h.id}`}
                        onClick={() => handleSwitchHall(h.id)}
                        className={`rounded-xl border p-3 text-left transition-colors space-y-2 ${
                          active
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {h.name}
                          </span>
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                            {h.level}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 truncate">{h.subtitle}</p>
                        <div className="space-y-1">
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.round(ratio * 100)}%`,
                                backgroundColor: h.palette.accentHex,
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums">
                            <span className="text-slate-400">
                              {formatOccupancyLabel(h.occupiedSeatIds.length, h.capacity)} seats
                            </span>
                            <span className="text-emerald-300">{seatsLeft} open</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </m.aside>
            )}
          </AnimatePresence>

          {/* Projector Film Reel Selector Modal */}
          <AnimatePresence>
            {reelPickerOpen && (
              <m.section
                key="projector-modal"
                data-testid="meowscreeny-projector-modal"
                aria-label="Projector film reel selector"
                {...QUIET_DIALOG_PRESET}
                className="fixed sm:absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[min(680px,calc(100vw-20px))] max-h-[72dvh] overflow-y-auto overscroll-contain rounded-2xl border border-amber-500/40 bg-slate-950/96 shadow-2xl p-4 space-y-3 text-slate-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Disc3 className="w-5 h-5 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <h2 className="font-display text-sm sm:text-base font-bold truncate">
                        Projector Reel Selector
                      </h2>
                      <p className="text-[11px] text-slate-400 truncate">
                        Swap the spinning film reel to update the screen broadcast live.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="meowscreeny-projector-close"
                    onClick={() => setReelPickerOpen(false)}
                    aria-label="Close reel selector"
                    className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-800 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {CINEMA_LEVEL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReelLevelFilter(opt.id)}
                      className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        reelLevelFilter === opt.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredShows.map((show) => {
                    const active = show.id === selectedShow.id;
                    const pal = getPaletteForShow(show.id);
                    return (
                      <div
                        key={show.id}
                        className={`rounded-xl border p-3 space-y-2 ${
                          active
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-900/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: pal.reelHex }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{show.title}</span>
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {show.level} · {show.genre} · {show.durationLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            data-testid={`meowscreeny-reel-show-${show.id}`}
                            onClick={() => handleLoadReel(show.id)}
                            className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-emerald-600 text-white'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            {active ? 'Playing' : 'Load'}
                          </button>
                        </div>

                        <div className="flex items-center gap-1 flex-wrap">
                          {show.episodes.map((ep) => {
                            const epActive = active && ep.id === selectedEpisode.id;
                            const done = completedEpisodeIds.includes(ep.id);
                            return (
                              <button
                                key={ep.id}
                                type="button"
                                data-testid={`meowscreeny-reel-ep-${ep.id}`}
                                onClick={() => handleLoadReel(show.id, ep.id)}
                                className={`min-h-[26px] px-2 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                                  epActive
                                    ? 'bg-white text-slate-950 border-white'
                                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-400/70'
                                }`}
                              >
                                <span>Ep {ep.episodeNumber}</span>
                                {done && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </m.section>
            )}
          </AnimatePresence>

          {/* SPLIT MODE: Compact Zero-WebGL Catalog / Synopsis / Script Inspector */}
          {isSplit && (
            <div
              data-testid="meowscreeny-split-catalog"
              className="lg:col-span-5 min-w-0 space-y-3 text-slate-100"
            >
              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      {selectedShow.level} · {selectedShow.genre}
                    </p>
                    <h1 className="font-display text-lg font-bold text-white">
                      {selectedShow.title}
                    </h1>
                    <p className="text-xs text-slate-400">
                      Ep {selectedEpisode.episodeNumber}: {selectedEpisode.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReelPickerOpen(true)}
                    className="min-h-[34px] px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Disc3 className="w-3.5 h-3.5" />
                    <span>Swap</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{selectedShow.synopsis}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {lessonBridge && onOpenLessonById && (
                    <button
                      type="button"
                      onClick={() => onOpenLessonById(lessonBridge.id)}
                      className="min-h-[32px] px-2.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Lesson</span>
                    </button>
                  )}
                  {onOpenVocabDeck && (
                    <button
                      type="button"
                      onClick={onOpenVocabDeck}
                      className="min-h-[32px] px-2.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5 text-amber-400" />
                      <span>Deck</span>
                    </button>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 space-y-2 max-h-[55dvh] overflow-y-auto overscroll-contain">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-200">
                    Synchronized Script ({selectedEpisode.lines.length})
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Line {lineIndex + 1}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {selectedEpisode.lines.map((ln, idx) => {
                    const active = idx === lineIndex;
                    return (
                      <button
                        key={ln.id}
                        type="button"
                        onClick={() => {
                          setLineIndex(idx);
                          speakLineCue(ln);
                        }}
                        className={`w-full text-left rounded-xl px-2.5 py-2 border transition-colors ${
                          active
                            ? 'bg-amber-500/15 border-amber-400/70 text-white'
                            : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <p className="text-[10px] font-bold text-amber-300">
                          {ln.characterName ?? ln.speaker}
                        </p>
                        <p className="text-xs leading-snug mt-0.5">{ln.textEn}</p>
                        {progress.showRussian && (
                          <p className="text-[11px] text-slate-400 mt-0.5">{ln.textRu}</p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {playbackState.isLastLine && (
                  <div
                    data-testid="meowscreeny-comprehension-check-split"
                    className="mt-2 rounded-xl border border-amber-500/40 bg-amber-950/35 p-3 space-y-2"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Episode Quick Check
                    </p>
                    <p className="text-xs font-semibold text-white leading-snug">
                      {comprehensionCheck.prompt}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {shuffledCheckOptions.map((option) => {
                        const selected = quizAnswer === option;
                        const isRight = option === comprehensionCheck.correctAnswer;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => handleAnswerComprehension(option)}
                            className={`text-left px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                              quizResult === null
                                ? 'border-slate-700 bg-slate-950/70 text-slate-200 hover:border-amber-400/70'
                                : selected && isRight
                                  ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                  : selected && !isRight
                                    ? 'border-rose-500 bg-rose-950/60 text-rose-200'
                                    : isRight
                                      ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-300'
                                      : 'border-slate-800 bg-slate-950/40 text-slate-400'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {quizResult && (
                      <p
                        className={`text-[11px] leading-snug ${
                          quizResult === 'correct' ? 'text-emerald-300' : 'text-amber-200'
                        }`}
                      >
                        {comprehensionCheck.explanation}
                      </p>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* IMMERSION MODE: Subtle Proximity Prompt + Collapsible Cinema Control Dock */}
          {!isSplit && (
            <>
              {/* Subtle top-left controls hint */}
              <div className="pointer-events-none absolute top-3 left-3 z-20 hidden sm:flex items-center gap-1.5">
                <div className="rounded-xl border border-slate-700/80 bg-slate-950/88 px-3 py-1.5 text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                  {activeSeat
                    ? `Seated ${activeSeat.label} · Esc to stand`
                    : 'WASD / Tap floor · Click seat or projector'}
                </div>
              </div>

              {/* Proximity Action Prompt */}
              <AnimatePresence>
                {!controlsBlocked &&
                  !activeSeat &&
                  (proximity.nearProjector || proximity.nearSeat) && (
                    <m.div
                      key="proximity-prompt"
                      data-testid="meowscreeny-proximity-prompt"
                      {...QUIET_PANEL_PRESET}
                      className="absolute top-14 sm:top-3 left-1/2 -translate-x-1/2 z-20"
                    >
                      {proximity.nearProjector ? (
                        <button
                          type="button"
                          onClick={() => setReelPickerOpen(true)}
                          className="min-h-[36px] px-3.5 rounded-full border border-amber-400 bg-slate-950/92 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg whitespace-nowrap"
                        >
                          <Disc3 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Press E · Change Film Reel</span>
                        </button>
                      ) : proximity.nearSeat ? (
                        <button
                          type="button"
                          onClick={() => handleSelectSeat(proximity.nearSeat!.id)}
                          className="min-h-[36px] px-3.5 rounded-full border border-emerald-400 bg-slate-950/92 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg whitespace-nowrap"
                        >
                          <Armchair className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Press E · Sit {proximity.nearSeat.label}</span>
                        </button>
                      ) : null}
                    </m.div>
                  )}
              </AnimatePresence>

              {/* Bottom Dock Wrapper */}
              <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-3.5 z-20 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  data-testid="meowscreeny-dock-toggle"
                  onClick={() => setDockOpen((v) => !v)}
                  className="pointer-events-auto min-h-[28px] px-3 rounded-full border border-slate-700 bg-slate-950/90 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:border-amber-400/70 transition-colors"
                >
                  {dockOpen ? (
                    <>
                      <ChevronDown className="w-3 h-3" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3 h-3" />
                      <span>Show</span>
                    </>
                  )}
                </button>

                <AnimatePresence>
                  {dockOpen && (
                    <m.section
                      key="cinema-bottom-dock"
                      data-testid="meowscreeny-dock"
                      {...QUIET_BOTTOM_SHEET_PRESET}
                      className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-700/90 bg-slate-950/92 shadow-2xl px-3.5 py-2.5 text-slate-100 space-y-2"
                    >
                      {/* Live Interactive Subtitle Bar (tap any word to pause & look up) */}
                      <div className="rounded-xl bg-slate-900/95 border border-slate-800 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[10px] font-bold">
                            <span className="text-amber-400 uppercase tracking-wide">
                              {currentLine.characterName ?? currentLine.speaker}
                            </span>
                            <span className="text-slate-500 tabular-nums">
                              {selectedShow.title} · Ep {selectedEpisode.episodeNumber} ·{' '}
                              {lineIndex + 1}/{selectedEpisode.lines.length}
                            </span>
                            {lineDeckMatches.length > 0 && (
                              <span className="text-emerald-300">
                                · {lineDeckMatches.length} deck
                              </span>
                            )}
                          </div>
                          <div
                            data-testid="meowscreeny-subtitle-en"
                            className="text-xs sm:text-sm font-semibold text-white leading-snug mt-0.5"
                          >
                            <InteractiveText
                              text={currentLine.textEn}
                              highlightTerms={lineHighlightTerms}
                            />
                          </div>
                          {progress.showRussian && (
                            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                              {currentLine.textRu}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Episode Reward Banner */}
                      {episodeReward && episodeReward.episodeId === selectedEpisode.id && (
                        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-200 flex items-center justify-between gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>
                              Episode complete!{' '}
                              {episodeReward.awardedXp > 0
                                ? `+${episodeReward.awardedXp} XP`
                                : 'Rewatched'}
                              {episodeReward.awardedCoins > 0
                                ? ` · +${episodeReward.awardedCoins} Coins`
                                : ''}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setLineIndex(0);
                              setEpisodeReward(null);
                              setQuizAnswer(null);
                              setQuizResult(null);
                              setIsPlaying(true);
                            }}
                            className="text-[11px] font-bold text-white underline whitespace-nowrap shrink-0"
                          >
                            Replay
                          </button>
                        </div>
                      )}

                      {/* Compact Episode Quick Check at End of Episode */}
                      {playbackState.isLastLine && (
                        <div
                          data-testid="meowscreeny-comprehension-check"
                          className="rounded-xl border border-amber-500/40 bg-slate-900/95 px-3 py-2 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              Episode Check
                            </span>
                            {quizResult && (
                              <span
                                className={`text-[11px] font-bold ${
                                  quizResult === 'correct' ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                {quizResult === 'correct' ? 'Spot on!' : 'Saved to review'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-100 leading-snug">
                            {comprehensionCheck.prompt}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {shuffledCheckOptions.map((option) => {
                              const selected = quizAnswer === option;
                              const isRight = option === comprehensionCheck.correctAnswer;
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  data-testid={`meowscreeny-check-option-${option.slice(0, 12).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                                  onClick={() => handleAnswerComprehension(option)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold text-left transition-colors ${
                                    quizResult === null
                                      ? 'border-slate-700 bg-slate-950 text-slate-200 hover:border-amber-400'
                                      : selected && isRight
                                        ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200'
                                        : selected && !isRight
                                          ? 'border-rose-500 bg-rose-950/70 text-rose-200'
                                          : isRight
                                            ? 'border-emerald-500/60 bg-emerald-950/35 text-emerald-300'
                                            : 'border-slate-800 bg-slate-950/50 text-slate-400'
                                  }`}
                                >
                                  {option}
                                </button>
                              );
                            })}
                          </div>
                          {quizResult && (
                            <p className="text-[11px] text-slate-300 leading-snug">
                              {comprehensionCheck.explanation}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Transport & Theater Controls Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            data-testid="meowscreeny-prev-line"
                            disabled={!playbackState.hasPrev}
                            onClick={() => {
                              const prev = Math.max(0, lineIndex - 1);
                              setLineIndex(prev);
                              speakLineCue(selectedEpisode.lines[prev]);
                            }}
                            aria-label="Previous line"
                            className="min-w-[34px] min-h-[34px] rounded-xl border border-slate-700 bg-slate-900 disabled:opacity-40 flex items-center justify-center hover:bg-slate-800"
                          >
                            <SkipBack className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            data-testid="meowscreeny-play-toggle"
                            onClick={() => setIsPlaying((p) => !p)}
                            className="min-h-[34px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            {isPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                            )}
                            <span>{isPlaying ? 'Pause' : 'Play'}</span>
                          </button>

                          <button
                            type="button"
                            data-testid="meowscreeny-next-line"
                            disabled={!playbackState.hasNext}
                            onClick={() => {
                              const next = Math.min(
                                selectedEpisode.lines.length - 1,
                                lineIndex + 1
                              );
                              setLineIndex(next);
                              speakLineCue(selectedEpisode.lines[next]);
                            }}
                            aria-label="Next line"
                            className="min-w-[34px] min-h-[34px] rounded-xl border border-slate-700 bg-slate-900 disabled:opacity-40 flex items-center justify-center hover:bg-slate-800"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setLineIndex(0);
                              setEpisodeReward(null);
                              setIsPlaying(true);
                            }}
                            aria-label="Restart episode"
                            className="min-w-[34px] min-h-[34px] rounded-xl border border-slate-700 bg-slate-900 flex items-center justify-center hover:bg-slate-800"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setLocalVoiceOn((v) => !v)}
                            aria-label={localVoiceOn ? 'Mute voice' : 'Unmute voice'}
                            className={`min-w-[34px] min-h-[34px] rounded-xl border flex items-center justify-center ${
                              localVoiceOn
                                ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                                : 'border-slate-700 bg-slate-900 text-slate-400'
                            }`}
                          >
                            {localVoiceOn ? (
                              <Volume2 className="w-3.5 h-3.5" />
                            ) : (
                              <VolumeX className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPlaybackSpeed((s) => (s === 1 ? 0.85 : 1))
                            }
                            className="min-h-[34px] px-2 rounded-xl border border-slate-700 bg-slate-900 text-[11px] font-bold tabular-nums text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                          >
                            {playbackSpeed}x
                          </button>

                          <button
                            type="button"
                            onClick={onToggleRussian}
                            className={`min-h-[34px] px-2 rounded-xl border text-[11px] font-bold whitespace-nowrap ${
                              progress.showRussian
                                ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                                : 'border-slate-700 bg-slate-900 text-slate-400'
                            }`}
                          >
                            RU
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid="meowscreeny-sit-toggle"
                            onClick={handleToggleSit}
                            className={`min-h-[34px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                              activeSeat
                                ? 'bg-emerald-600 border-emerald-500 text-white'
                                : 'bg-slate-900 border-slate-700 text-emerald-300 hover:border-emerald-400'
                            }`}
                          >
                            <Armchair className="w-3.5 h-3.5 shrink-0" />
                            <span>{activeSeat ? 'Stand' : 'Sit'}</span>
                          </button>

                          <button
                            type="button"
                            data-testid="meowscreeny-reel-toggle"
                            onClick={() => {
                              setHallsDrawerOpen(false);
                              setReelPickerOpen(true);
                            }}
                            className="min-h-[34px] px-3 rounded-xl border border-amber-500/50 bg-slate-900 hover:bg-amber-500/15 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Disc3 className="w-3.5 h-3.5 shrink-0" />
                            <span>Reel</span>
                          </button>
                        </div>
                      </div>
                    </m.section>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
