import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Captions,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Film,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useWordLookup } from '../context/WordLookupContext';
import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows';
import {
  CINEMA_LEVEL_OPTIONS,
  CinemaEpisode,
  CinemaLevelFilter,
  CinemaShow,
  filterCinemaShows,
  getAvailableCinemaGenres,
  getCinemaPlaybackState,
  getEffectiveLineDurationMs,
  getEpisodeScenes,
} from '../engine/catCinemaEngine';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import { findDeckWordsInText } from '../engine/vocabMatcher';
import { getLessonBridgeMetaForCinemaShow } from '../engine/worldBridgeEngine';
import { CatStage, StageReactionType } from '../three/CatStage';
import { getCinemaThumbnailSet } from '../three/cinemaThumbnailRenderer';
import { StaticSceneFallback } from '../three/StaticSceneFallback';
import { UserProgress } from '../types/learning';
import { stopSpeaking } from '../audio/soundEffects';
import type { SpeakOptions } from '../audio/ttsVoices';
import { InteractiveText } from './InteractiveText';

interface CatCinemaViewProps {
  progress: UserProgress;
  initialTarget?: { showId?: string; episodeId?: string; nonce: number } | null;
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
}

type CinemaScreenMode = 'catalog' | 'details' | 'player';

export const CatCinemaView: React.FC<CatCinemaViewProps> = ({
  progress,
  initialTarget,
  onSpeak,
  onMeow,
  onToggleRussian,
  onCompleteEpisode,
  onOpenLessonById,
  onOpenVocabDeck,
}) => {
  const wordLookup = useWordLookup();
  const [screenMode, setScreenMode] = useState<CinemaScreenMode>('catalog');
  const [levelFilter, setLevelFilter] = useState<CinemaLevelFilter>('all');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedShowId, setSelectedShowId] = useState<string>(CAT_CINEMA_SHOWS[0].id);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    CAT_CINEMA_SHOWS[0].episodes[0].id
  );
  const [lineIndex, setLineIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [localVoiceOn, setLocalVoiceOn] = useState(progress.voiceEnabled);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.85 | 1>(1);
  const [replayNonce, setReplayNonce] = useState(0);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');
  const [playerControlsOpen, setPlayerControlsOpen] = useState(false);
  const [scriptOpen, setScriptOpen] = useState(false);
  const [cliffhangerDismissed, setCliffhangerDismissed] = useState(false);
  const [episodeReward, setEpisodeReward] = useState<{
    episodeId: string;
    awardedXp: number;
    awardedCoins: number;
    alreadyCompleted: boolean;
    dailyGoalCoinsAwarded?: number;
  } | null>(null);

  const pausedByLookupRef = useRef(false);
  const wasLookupOpenRef = useRef(false);
  const awardedEpisodeRef = useRef<string | null>(null);

  const thumbnails = useMemo(() => getCinemaThumbnailSet(CAT_CINEMA_SHOWS), []);
  const genres = useMemo(() => getAvailableCinemaGenres(CAT_CINEMA_SHOWS), []);

  const filteredShows = useMemo(
    () =>
      filterCinemaShows(CAT_CINEMA_SHOWS, {
        level: levelFilter,
        genre: genreFilter,
        query: searchQuery,
      }),
    [levelFilter, genreFilter, searchQuery]
  );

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

  const nextEpisode: CinemaEpisode | null = useMemo(() => {
    const idx = selectedShow.episodes.findIndex((ep) => ep.id === selectedEpisode.id);
    if (idx >= 0 && idx < selectedShow.episodes.length - 1) {
      return selectedShow.episodes[idx + 1];
    }
    return null;
  }, [selectedShow, selectedEpisode]);

  const playbackState = useMemo(
    () => getCinemaPlaybackState(selectedEpisode, lineIndex),
    [selectedEpisode, lineIndex]
  );
  const currentLine = playbackState.currentLine;

  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );
  const activePersona = progress.activeCatPersona ?? 'classic';
  const completedEpisodeIds = progress.completedCinemaEpisodeIds ?? [];

  const deckCards = useMemo(
    () => extractVocabularyDeck(progress).cards,
    [progress]
  );

  const showDeckMatches = useMemo(() => {
    const corpus = [
      ...selectedShow.featuredWords,
      selectedShow.synopsis,
      ...selectedEpisode.lines.map((l) => l.textEn),
    ].join(' ');
    return findDeckWordsInText(corpus, deckCards, 5);
  }, [deckCards, selectedEpisode, selectedShow]);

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

  const triggerLineCue = useCallback(
    (episode: CinemaEpisode, idx: number, speakLine: boolean) => {
      const state = getCinemaPlaybackState(episode, idx);
      const line = state.currentLine;
      setReplayNonce((n) => n + 1);
      if (line.reaction) {
        setReactionType(line.reaction);
        setReactionNonce((n) => n + 1);
      }
      if (line.meowMood) {
        onMeow(line.meowMood);
      }
      if (speakLine && localVoiceOn) {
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

  // Pause immediately when user taps a subtitle word for lookup, resume smoothly when popover closes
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
      if (pausedByLookupRef.current && screenMode === 'player') {
        pausedByLookupRef.current = false;
        setIsPlaying(true);
      }
    }
  }, [wordLookup?.activeLookup, isPlaying, screenMode]);

  // Auto-advance episode lines when playing
  useEffect(() => {
    if (screenMode !== 'player' || !isPlaying) return;
    const ms = getEffectiveLineDurationMs(currentLine, playbackSpeed);
    const timer = window.setTimeout(() => {
      if (playbackState.hasNext) {
        const nextIdx = playbackState.nextIndex;
        setLineIndex(nextIdx);
        triggerLineCue(selectedEpisode, nextIdx, true);
      } else {
        setIsPlaying(false);
      }
    }, ms);

    return () => window.clearTimeout(timer);
  }, [
    screenMode,
    isPlaying,
    currentLine,
    playbackSpeed,
    playbackState.hasNext,
    playbackState.nextIndex,
    selectedEpisode,
    triggerLineCue,
  ]);

  // Escape exits Theater mode (after WordLookupPopover has closed)
  useEffect(() => {
    if (!isTheaterMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !wordLookup?.activeLookup) {
        setIsTheaterMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTheaterMode, wordLookup?.activeLookup]);

  // Jump cleanly to requested show/episode when launched via Curriculum or Memory Anchor bridge
  useEffect(() => {
    if (!initialTarget) return;
    const matchedShow =
      (initialTarget.showId &&
        CAT_CINEMA_SHOWS.find((s) => s.id === initialTarget.showId)) ||
      (initialTarget.episodeId &&
        CAT_CINEMA_SHOWS.find((s) =>
          s.episodes.some((ep) => ep.id === initialTarget.episodeId)
        )) ||
      null;
    if (!matchedShow) return;

    stopSpeaking();
    const matchedEp =
      (initialTarget.episodeId &&
        matchedShow.episodes.find((ep) => ep.id === initialTarget.episodeId)) ||
      matchedShow.episodes[0];
    setSelectedShowId(matchedShow.id);
    setSelectedEpisodeId(matchedEp.id);
    setLineIndex(0);
    setIsPlaying(false);
    setIsTheaterMode(false);
    setCliffhangerDismissed(false);
    setEpisodeReward(null);
    awardedEpisodeRef.current = null;
    pausedByLookupRef.current = false;
    setScreenMode(initialTarget.episodeId ? 'player' : 'details');
  }, [initialTarget]);

  // Award episode completion XP + Coins once when reaching the final beat
  useEffect(() => {
    if (screenMode !== 'player' || !playbackState.isLastLine || !onCompleteEpisode) {
      return;
    }
    if (awardedEpisodeRef.current === selectedEpisode.id) return;
    awardedEpisodeRef.current = selectedEpisode.id;
    const res = onCompleteEpisode(selectedEpisode.id, selectedShow.title);
    setEpisodeReward({ episodeId: selectedEpisode.id, ...res });
  }, [
    onCompleteEpisode,
    playbackState.isLastLine,
    screenMode,
    selectedEpisode.id,
    selectedShow.title,
  ]);

  const handleOpenShowDetails = (show: CinemaShow) => {
    stopSpeaking();
    setSelectedShowId(show.id);
    setSelectedEpisodeId(show.episodes[0].id);
    setLineIndex(0);
    setIsPlaying(false);
    setIsTheaterMode(false);
    setCliffhangerDismissed(false);
    setEpisodeReward(null);
    awardedEpisodeRef.current = null;
    pausedByLookupRef.current = false;
    setScreenMode('details');
  };

  const handleStartWatching = (episode: CinemaEpisode, startLine = 0) => {
    stopSpeaking();
    setSelectedEpisodeId(episode.id);
    setLineIndex(startLine);
    setScreenMode('player');
    setIsPlaying(true);
    setCliffhangerDismissed(false);
    setEpisodeReward(null);
    awardedEpisodeRef.current = null;
    pausedByLookupRef.current = false;
    triggerLineCue(episode, startLine, true);
  };

  const handleTogglePlayPause = () => {
    pausedByLookupRef.current = false;
    if (!isPlaying) {
      setCliffhangerDismissed(false);
      setIsPlaying(true);
      triggerLineCue(selectedEpisode, playbackState.lineIndex, true);
    } else {
      stopSpeaking();
      setIsPlaying(false);
    }
  };

  const handleReplayLine = () => {
    pausedByLookupRef.current = false;
    triggerLineCue(selectedEpisode, playbackState.lineIndex, true);
  };

  const handleReplayScene = () => {
    pausedByLookupRef.current = false;
    setCliffhangerDismissed(false);
    const sceneStart = playbackState.currentSceneStartIndex;
    setLineIndex(sceneStart);
    setIsPlaying(true);
    triggerLineCue(selectedEpisode, sceneStart, true);
  };

  const handleStepLine = (targetIdx: number) => {
    pausedByLookupRef.current = false;
    setCliffhangerDismissed(false);
    const clamped = Math.min(Math.max(0, targetIdx), selectedEpisode.lines.length - 1);
    setLineIndex(clamped);
    triggerLineCue(selectedEpisode, clamped, isPlaying || localVoiceOn);
  };

  const showCliffhangerCard =
    playbackState.isLastLine &&
    !isPlaying &&
    !cliffhangerDismissed &&
    !wordLookup?.activeLookup;

  // =========================================================================
  // VIEW 1: CATALOG GRID
  // =========================================================================
  if (screenMode === 'catalog') {
    const hasFilter = levelFilter !== 'all' || genreFilter !== 'all' || searchQuery.trim().length > 0;

    return (
      <div data-testid="cat-cinema-catalog" className="space-y-5">
        {/* Header Banner */}
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Clapperboard className="w-5 h-5 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Interactive 3D Language Cinema
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
                Meowscreeny · Mini-Series &amp; Short Films
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-2xl">
                Watch animated 3D cat stories by level. Tap any word inside live subtitles to pause, check its Russian context meaning, and save it to flashcards.
              </p>
            </div>

            <div className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums shrink-0">
              {CAT_CINEMA_SHOWS.length} shows ·{' '}
              {CAT_CINEMA_SHOWS.reduce((acc, s) => acc + s.episodes.length, 0)} episodes
            </div>
          </div>

          {/* Search & Filters */}
          <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0 max-w-md">
              <label htmlFor="cinema-search" className="sr-only">
                Search Meowscreeny titles or vocabulary
              </label>
              <Search
                className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="cinema-search"
                data-testid="cinema-search-input"
                type="text"
                inputMode="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shows, genres, or featured words..."
                className="w-full min-h-[44px] sm:min-h-[40px] pl-10 pr-10 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] focus:bg-white dark:focus:bg-[var(--surface-card)] text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear cinema search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter shows by level"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl"
              >
                {CINEMA_LEVEL_OPTIONS.map((opt) => {
                  const active = levelFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`cinema-level-${opt.id}`}
                      onClick={() => setLevelFilter(opt.id)}
                      className={`min-h-[40px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                          : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="Filter shows by genre"
                data-testid="cinema-genre-select"
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] focus:outline-none focus:border-emerald-500"
              >
                <option value="all">All Genres</option>
                {genres.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              {hasFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setLevelFilter('all');
                    setGenreFilter('all');
                    setSearchQuery('');
                  }}
                  className="min-h-[40px] text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 px-2.5 whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Show Cards Grid */}
        {filteredShows.length === 0 ? (
          <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-10 text-center space-y-3">
            <p className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
              No Meowscreeny shows match your filters
            </p>
            <button
              type="button"
              onClick={() => {
                setLevelFilter('all');
                setGenreFilter('all');
                setSearchQuery('');
              }}
              className="min-h-[38px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold"
            >
              Show all films
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredShows.map((show) => {
              const thumbUrl = thumbnails[show.id];
              return (
                <button
                  key={show.id}
                  type="button"
                  data-testid={`cinema-card-${show.id}`}
                  onClick={() => handleOpenShowDetails(show)}
                  className="group text-left bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 overflow-hidden flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <div>
                    {/* 3D Scene Thumbnail */}
                    <div className="relative aspect-[16/10] w-full bg-[#edf3ef] dark:bg-[var(--stage-backdrop)] border-b border-slate-100 dark:border-[var(--border-subtle)] overflow-hidden">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={`${show.title} 3D preview`}
                          data-testid={`cinema-thumb-img-${show.id}`}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full">
                          <StaticSceneFallback scene={show.thumbnailScene} hideCaption={true} />
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/90 text-white text-[11px] font-bold tracking-wide">
                        {show.level}
                      </span>
                      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] text-[11px] font-semibold tabular-nums">
                        {show.durationLabel}
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {show.genre} · {show.episodes.length} episodes
                        {show.episodes.some((ep) => completedEpisodeIds.includes(ep.id))
                          ? ` · ${show.episodes.filter((ep) => completedEpisodeIds.includes(ep.id)).length}/${show.episodes.length} watched`
                          : ''}
                      </p>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug group-hover:text-emerald-950 dark:group-hover:text-emerald-200">
                        {show.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                        {show.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] group-hover:text-emerald-800 dark:group-hover:text-emerald-300">
                    <span>Open Synopsis &amp; Episodes</span>
                    <Film className="w-4 h-4 shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: TITLE DETAILS / SYNOPSIS & EPISODE SELECTOR
  // =========================================================================
  if (screenMode === 'details') {
    const thumbUrl = thumbnails[selectedShow.id];

    return (
      <div data-testid="cat-cinema-details" className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="cinema-back-catalog-btn"
            onClick={() => setScreenMode('catalog')}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Meowscreeny
          </button>
        </div>

        {/* Hero Title Card */}
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-[#edf3ef] dark:bg-[var(--stage-backdrop)] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[var(--border-hairline)] relative aspect-[16/10] lg:aspect-auto lg:min-h-[300px]">
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt={`${selectedShow.title} 3D scene`}
                className="w-full h-full object-cover"
              />
            ) : (
              <StaticSceneFallback scene={selectedShow.thumbnailScene} hideCaption={true} />
            )}
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)]">
                <span className="px-2 py-0.5 rounded-md bg-slate-900 dark:bg-emerald-600 text-white font-bold">
                  {selectedShow.level}
                </span>
                <span>{selectedShow.genre}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{selectedShow.durationLabel}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{selectedShow.episodes.length} episodes</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {selectedShow.title}
              </h1>

              <p className="text-sm text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                {selectedShow.synopsis}
              </p>

              {/* Key Vocabulary Preview (clickable Lookupper tokens!) */}
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
                  Key Vocabulary Preview (tap any word)
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedShow.featuredWords.map((word) => (
                    <span
                      key={word}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]"
                    >
                      <InteractiveText
                        text={word}
                        sentenceEn={`${word} — featured in ${selectedShow.title}.`}
                        sourceContext={{
                          originMode: 'cinema',
                          originLabel: selectedShow.title,
                          originDetail: 'Featured Word',
                          visualTag: `${selectedShow.title} · ${selectedShow.level}`,
                          showId: selectedShow.id,
                          episodeId: selectedEpisode.id,
                          sceneOverride: selectedShow.thumbnailScene,
                        }}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                    </span>
                  ))}
                </div>
              </div>

              {showDeckMatches.length > 0 && (
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  <span>
                    <strong className="text-emerald-800 dark:text-emerald-300">In your Vocab Deck:</strong>{' '}
                    {showDeckMatches.map((m) => m.card.entry.word).join(' · ')}
                  </span>
                  {onOpenVocabDeck && (
                    <button
                      type="button"
                      onClick={onOpenVocabDeck}
                      className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Review Deck
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="cinema-watch-btn"
                onClick={() => handleStartWatching(selectedEpisode, 0)}
                className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch {selectedEpisode.title.split('·')[0].trim()}
              </button>

              {lessonBridge && onOpenLessonById && (
                <button
                  type="button"
                  data-testid="cinema-matching-lesson-btn"
                  onClick={() => onOpenLessonById(lessonBridge.id)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>
                    Lesson: {lessonBridge.title} ({lessonBridge.estimatedLevel})
                  </span>
                </button>
              )}

              <span className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
                Plays live 3D scenes with clickable interactive subtitles
              </span>
            </div>
          </div>
        </section>

        {/* Episode Selector */}
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
            Episodes ({selectedShow.episodes.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {selectedShow.episodes.map((ep) => {
              const isSelected = ep.id === selectedEpisode.id;
              const epScenes = getEpisodeScenes(ep);
              return (
                <div
                  key={ep.id}
                  data-testid={`cinema-episode-card-${ep.id}`}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                      <span className="text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
                        {completedEpisodeIds.includes(ep.id) && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        Episode {ep.episodeNumber}
                        {completedEpisodeIds.includes(ep.id) ? ' · Watched' : ''}
                      </span>
                      <span className="tabular-nums">
                        {ep.durationLabel} · {epScenes.length} scenes · {ep.lines.length} lines
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {ep.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">{ep.summary}</p>
                    {ep.cliffhangerTeaser && (
                      <p className="text-[11px] text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/45 border border-emerald-200/80 dark:border-emerald-800/70 rounded-lg px-2.5 py-1.5 leading-snug">
                        <span className="font-bold">Hook:</span> {ep.cliffhangerTeaser}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setSelectedEpisodeId(ep.id)}
                      className={`min-h-[40px] px-2 text-xs font-semibold ${
                        isSelected ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                    <button
                      type="button"
                      data-testid={`cinema-play-ep-${ep.id}`}
                      onClick={() => handleStartWatching(ep, 0)}
                      className="min-h-[42px] sm:min-h-[38px] px-4 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Watch
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: 3D EPISODE PLAYER + INTERACTIVE SUBTITLES + THEATER MODE
  // =========================================================================
  return (
    <div
      data-testid="cat-cinema-player"
      data-theater-mode={isTheaterMode ? 'true' : 'false'}
      className={
        isTheaterMode
          ? 'fixed inset-0 z-50 bg-slate-950 text-white flex flex-col overflow-hidden'
          : 'space-y-4'
      }
    >
      {/* Top Player Control Header */}
      <div
        className={
          isTheaterMode
            ? 'px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-900 dark:bg-emerald-600 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0'
            : 'bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2'
        }
      >
        <div className="flex items-center justify-between gap-2 w-full md:w-auto min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              data-testid="cinema-player-back-btn"
              onClick={() => {
                setIsPlaying(false);
                if (isTheaterMode) {
                  setIsTheaterMode(false);
                } else {
                  setScreenMode('details');
                }
              }}
              className={`min-h-[40px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isTheaterMode
                  ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isTheaterMode ? 'Exit Theater' : 'Title Info'}
              </span>
              <span className="sm:hidden">{isTheaterMode ? 'Exit' : 'Back'}</span>
            </button>

            <div className="min-w-0">
              <p
                className={`text-[11px] font-semibold truncate ${
                  isTheaterMode ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {selectedShow.title} · {selectedShow.level}
              </p>
              <h1
                className={`font-display text-xs sm:text-base font-bold truncate ${
                  isTheaterMode ? 'text-white' : 'text-slate-900 dark:text-[var(--text-primary)]'
                }`}
              >
                {selectedEpisode.title}
              </h1>
            </div>
          </div>

          {/* Mobile compact settings toggle + Full Screen trigger */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="cinema-mobile-menu-toggle"
              onClick={() => setPlayerControlsOpen((v) => !v)}
              aria-expanded={playerControlsOpen}
              aria-label="Episode and subtitle settings"
              className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors ${
                playerControlsOpen
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                  : isTheaterMode
                    ? 'border-slate-700 bg-slate-800 text-slate-200'
                    : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-700 dark:text-[var(--text-secondary)]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Settings Strip (collapsible drawer on <md, inline on md+) + Full Screen CTA */}
        <div
          className={`${
            playerControlsOpen ? 'flex' : 'hidden md:flex'
          } w-full md:w-auto flex-wrap items-center justify-between md:justify-end gap-1.5 pt-2 md:pt-0 border-t md:border-t-0 ${
            isTheaterMode ? 'border-slate-800' : 'border-slate-100 dark:border-[var(--border-subtle)]'
          }`}
        >
          {/* Episode quick switcher */}
          <div className="inline-flex flex-wrap items-center gap-1 mr-1">
            {selectedShow.episodes.map((ep) => {
              const active = ep.id === selectedEpisode.id;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => handleStartWatching(ep, 0)}
                  className={`min-h-[38px] md:min-h-[32px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#6ED3A7] text-slate-950'
                      : isTheaterMode
                        ? 'bg-slate-800 text-slate-300 hover:text-white'
                        : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  Ep {ep.episodeNumber}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="cinema-ru-toggle"
              aria-pressed={progress.showRussian}
              onClick={onToggleRussian}
              className={`min-h-[38px] md:min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                progress.showRussian
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                  : isTheaterMode
                    ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                    : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              } ${!isTheaterMode && progress.showRussian ? '!text-emerald-800 !bg-emerald-50 dark:!text-emerald-200 dark:!bg-[#122621]' : ''}`}
              title="Toggle Russian subtitles"
            >
              <Captions className="w-3.5 h-3.5" />
              RU
            </button>

            <button
              type="button"
              data-testid="cinema-voice-toggle"
              aria-pressed={localVoiceOn}
              onClick={() => setLocalVoiceOn((v) => !v)}
              aria-label={localVoiceOn ? 'Mute line voiceover' : 'Enable line voiceover'}
              className={`min-w-[38px] min-h-[38px] md:min-w-[34px] md:min-h-[34px] px-2 rounded-lg border inline-flex items-center justify-center ${
                isTheaterMode
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              {localVoiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setPlaybackSpeed((s) => (s === 1 ? 0.85 : 1))}
              className={`min-h-[38px] md:min-h-[34px] px-2.5 rounded-lg border text-xs font-bold tabular-nums whitespace-nowrap ${
                isTheaterMode
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
              title="Toggle subtitle pacing"
            >
              {playbackSpeed === 1 ? '1x' : '0.85x'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Theater Frame: 3D CatStage + Bottom Interactive Subtitles & Controls */}
      <div
        className={
          isTheaterMode
            ? 'flex-1 min-h-0 flex flex-col justify-between'
            : 'bg-slate-950 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-hidden shadow-sm'
        }
      >
        {/* 3D Animated Stage */}
        <div
          className={
            isTheaterMode
              ? 'flex-1 min-h-[200px] w-full bg-[#eef4f0] dark:bg-[var(--stage-backdrop)]'
              : 'h-[235px] sm:h-[360px] lg:h-[430px] w-full bg-[#eef4f0] dark:bg-[var(--stage-backdrop)]'
          }
        >
          <CatStage
            scene={currentLine.scene}
            professorAccessories={
              progress.professorAccessories || Boolean(currentLine.scene.professorMode)
            }
            catPersona={activePersona}
            equippedOutfits={equippedOutfits}
            cameraAngle={currentLine.cameraAngle ?? 'front'}
            reactionNonce={reactionNonce}
            reactionType={reactionType}
            replayNonce={replayNonce}
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
            hideActionLabel={true}
            isFullscreen={isTheaterMode}
            onToggleFullscreen={() => setIsTheaterMode((prev) => !prev)}
            fullscreenTestId="cinema-theater-toggle"
            onReplay={handleReplayLine}
            onCatTap={() => {
              onMeow('friendly');
              setReactionType('pet');
              setReactionNonce((n) => n + 1);
            }}
          />
        </div>

        {/* Bottom Synchronized Clickable Subtitles & Transport Bar */}
        <div
          data-testid="cinema-subtitle-bar"
          className="bg-slate-900 dark:bg-emerald-600 text-white px-3.5 sm:px-6 py-3 sm:py-4 space-y-2.5 sm:space-y-3 border-t border-slate-800 shrink-0"
        >
          {/* Speaker + Active Scene + Line Progress Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
              <span className="font-bold text-[#6ED3A7] uppercase tracking-wide shrink-0">
                {currentLine.characterName ?? currentLine.speaker}
              </span>
              <span className="text-slate-500 dark:text-[var(--text-muted)] shrink-0" aria-hidden="true">·</span>
              <span
                data-testid="cinema-scene-badge"
                className="text-slate-200 font-semibold truncate max-w-[200px] sm:max-w-xs"
              >
                {playbackState.sceneTitle} ({playbackState.sceneNumber}/{playbackState.sceneCount})
              </span>
              <span className="hidden lg:inline text-slate-500 dark:text-[var(--text-muted)]" aria-hidden="true">·</span>
              <span className="hidden lg:inline text-slate-400 dark:text-[var(--text-subtle)] text-[11px] truncate">
                Tap any word to pause &amp; translate
              </span>
            </div>
            <span
              data-testid="cinema-line-counter"
              className="text-slate-300 font-semibold tabular-nums shrink-0"
            >
              Line {playbackState.lineIndex + 1} / {playbackState.totalLines}
            </span>
          </div>

          {/* Clickable English Subtitle */}
          <p
            data-testid="cinema-subtitle-text"
            className="text-sm sm:text-xl font-semibold leading-relaxed text-white"
          >
            <InteractiveText
              text={currentLine.textEn}
              sentenceEn={currentLine.textEn}
              sentenceRu={currentLine.textRu}
              highlightTerms={lineHighlightTerms}
              track={progress.track}
              sourceContext={{
                originMode: 'cinema',
                originLabel: selectedShow.title,
                originDetail: `${selectedEpisode.title.split('·')[0].trim()} · ${playbackState.sceneTitle}`,
                visualTag: `${currentLine.characterName ?? currentLine.speaker} · ${currentLine.scene.caption}`,
                showId: selectedShow.id,
                episodeId: selectedEpisode.id,
                ruContext: currentLine.textRu,
                sceneOverride: currentLine.scene,
              }}
              onSpeak={onSpeak}
              onMeow={() => onMeow('curious')}
            />
          </p>

          {progress.showRussian && (
            <p
              data-testid="cinema-subtitle-ru"
              className="text-xs sm:text-sm text-emerald-200/90 leading-snug"
            >
              {currentLine.textRu}
            </p>
          )}

          {lineDeckMatches.length > 0 && (
            <p
              data-testid="cinema-deck-spotlight"
              className="text-[11px] font-medium text-[#6ED3A7] leading-snug"
            >
              Deck spotlight: {lineDeckMatches.map((m) => m.card.entry.word).join(' · ')}
            </p>
          )}

          {/* Scene-Segmented Scrubber Bar */}
          <div className="flex items-center gap-0.5 pt-0.5">
            {selectedEpisode.lines.map((line, idx) => {
              const active = idx === playbackState.lineIndex;
              const passed = idx < playbackState.lineIndex;
              const prevSceneNum = idx > 0 ? selectedEpisode.lines[idx - 1].sceneNumber : line.sceneNumber;
              const startsNewScene = idx > 0 && line.sceneNumber !== prevSceneNum;
              return (
                <button
                  key={line.id}
                  type="button"
                  aria-label={`Jump to ${line.sceneTitle ?? `Scene ${line.sceneNumber ?? 1}`}, line ${idx + 1}`}
                  title={`${line.sceneTitle ?? `Scene ${line.sceneNumber ?? 1}`} · Line ${idx + 1}`}
                  onClick={() => handleStepLine(idx)}
                  className={`flex-1 min-h-[24px] flex items-center group ${
                    startsNewScene ? 'ml-1 sm:ml-1.5' : ''
                  }`}
                >
                  <span
                    className={`h-2 w-full rounded-sm transition-colors ${
                      active
                        ? 'bg-[#6ED3A7]'
                        : passed
                          ? 'bg-emerald-700'
                          : 'bg-slate-700 group-hover:bg-slate-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="cinema-prev-line-btn"
                disabled={!playbackState.hasPrev}
                onClick={() => handleStepLine(playbackState.prevIndex)}
                aria-label="Previous line"
                className="min-w-[42px] min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <SkipBack className="w-4 h-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <button
                type="button"
                data-testid="cinema-play-pause-btn"
                onClick={handleTogglePlayPause}
                className="min-h-[42px] px-4 sm:px-5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="cinema-next-line-btn"
                disabled={!playbackState.hasNext}
                onClick={() => handleStepLine(playbackState.nextIndex)}
                aria-label="Next line"
                className="min-w-[42px] min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <span className="hidden sm:inline">Next</span>
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="cinema-replay-scene-btn"
                onClick={handleReplayScene}
                className="min-h-[42px] px-2.5 sm:px-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                title="Replay current scene from its opening line"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#6ED3A7]" />
                <span className="hidden sm:inline">Replay scene</span>
                <span className="sm:hidden">Scene</span>
              </button>

              <button
                type="button"
                data-testid="cinema-replay-line-btn"
                onClick={handleReplayLine}
                className="min-h-[42px] px-2.5 sm:px-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Replay line</span>
                <span className="sm:hidden">Line</span>
              </button>
            </div>
          </div>

          {/* End-of-Episode Cliffhanger & Next Episode Card */}
          {showCliffhangerCard && (
            <div
              data-testid="cinema-cliffhanger-card"
              className="rounded-xl border border-emerald-500/40 bg-slate-800/95 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6ED3A7]">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    {nextEpisode ? 'Episode Finale · Up Next' : 'Season Finale Complete'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCliffhangerDismissed(true)}
                    aria-label="Dismiss episode ending card"
                    className="sm:hidden min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-100 leading-snug">
                  {selectedEpisode.cliffhangerTeaser ?? selectedEpisode.summary}
                </p>
                {episodeReward && episodeReward.episodeId === selectedEpisode.id && (
                  <p
                    data-testid="cinema-episode-reward"
                    className="text-[11px] font-bold text-amber-300 tabular-nums"
                  >
                    {episodeReward.alreadyCompleted
                      ? 'Episode reviewed · Already completed'
                      : `Episode complete: +${episodeReward.awardedXp} XP · +${episodeReward.awardedCoins} Coins`}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {nextEpisode ? (
                  <button
                    type="button"
                    data-testid="cinema-next-episode-btn"
                    onClick={() => handleStartWatching(nextEpisode, 0)}
                    className="w-full sm:w-auto min-h-[40px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Watch Ep {nextEpisode.episodeNumber}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="cinema-next-episode-btn"
                    onClick={() => handleStartWatching(selectedShow.episodes[0], 0)}
                    className="w-full sm:w-auto min-h-[40px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rewatch Ep 1</span>
                  </button>
                )}

                {lessonBridge && onOpenLessonById && (
                  <button
                    type="button"
                    data-testid="cinema-cliffhanger-lesson-btn"
                    onClick={() => {
                      setIsTheaterMode(false);
                      onOpenLessonById(lessonBridge.id);
                    }}
                    className="w-full sm:w-auto min-h-[40px] px-3 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-[#6ED3A7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Practice {lessonBridge.estimatedLevel} Lesson</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsTheaterMode(false);
                    setScreenMode('details');
                  }}
                  className="w-full sm:w-auto min-h-[40px] px-3 rounded-xl border border-slate-600 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap"
                >
                  All Episodes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Standard View Scene-Grouped Transcript Accordion below player */}
      {!isTheaterMode && (
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5">
          <button
            type="button"
            data-testid="cinema-script-accordion-toggle"
            onClick={() => setScriptOpen((v) => !v)}
            aria-expanded={scriptOpen}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          >
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Episode Script ({playbackState.sceneCount} scenes · {selectedEpisode.lines.length} lines)
              </h2>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
                Tap any line to jump scenes or inspect clickable dialogue
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] shrink-0 transition-transform ${
                scriptOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {scriptOpen && (
            <div className="space-y-4 pt-3 mt-3 border-t border-slate-100 dark:border-[var(--border-subtle)]">
              {playbackState.scenes.map((sceneBeat) => {
                const sceneLines = selectedEpisode.lines.slice(
                  sceneBeat.startLineIndex,
                  sceneBeat.endLineIndex + 1
                );
                return (
                  <div key={`${sceneBeat.sceneNumber}-${sceneBeat.sceneTitle}`} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        {sceneBeat.sceneTitle}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleStartWatching(selectedEpisode, sceneBeat.startLineIndex)}
                        className="min-h-[32px] px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Play scene
                      </button>
                    </div>

                    <div className="space-y-2">
                      {sceneLines.map((line, offset) => {
                        const idx = sceneBeat.startLineIndex + offset;
                        const active = idx === playbackState.lineIndex;
                        return (
                          <div
                            key={line.id}
                            onClick={() => handleStepLine(idx)}
                            className={`rounded-xl border p-3 cursor-pointer transition-colors ${
                              active
                                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/35'
                                : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/50 dark:bg-[var(--surface-subtle)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                              <span className="text-emerald-800 dark:text-emerald-300">
                                {line.characterName ?? line.speaker}
                              </span>
                              <span className="text-slate-400 dark:text-[var(--text-subtle)] tabular-nums">Line {idx + 1}</span>
                            </div>
                            <p className="text-sm font-medium text-slate-900 dark:text-[var(--text-primary)] mt-1 leading-relaxed">
                              <InteractiveText
                                text={line.textEn}
                                sentenceEn={line.textEn}
                                sentenceRu={line.textRu}
                                highlightTerms={lineDeckMatches.map((m) => m.matchedTerm)}
                                track={progress.track}
                                sourceContext={{
                                  originMode: 'cinema',
                                  originLabel: selectedShow.title,
                                  originDetail: `${selectedEpisode.title.split('·')[0].trim()} · ${line.sceneTitle ?? ''}`,
                                  visualTag: `${line.characterName ?? line.speaker} · ${line.scene.caption}`,
                                  showId: selectedShow.id,
                                  episodeId: selectedEpisode.id,
                                  ruContext: line.textRu,
                                  sceneOverride: line.scene,
                                }}
                                onSpeak={onSpeak}
                                onMeow={() => onMeow('curious')}
                              />
                            </p>
                            {progress.showRussian && (
                              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1">{line.textRu}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
