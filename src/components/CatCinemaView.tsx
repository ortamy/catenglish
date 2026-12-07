import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Captions,
  ChevronDown,
  Clapperboard,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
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
} from '../engine/catCinemaEngine';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { CatStage } from '../three/CatStage';
import { getCinemaThumbnailSet } from '../three/cinemaThumbnailRenderer';
import { StaticSceneFallback } from '../three/StaticSceneFallback';
import { UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface CatCinemaViewProps {
  progress: UserProgress;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onToggleRussian: () => void;
}

type CinemaScreenMode = 'catalog' | 'details' | 'player';

export const CatCinemaView: React.FC<CatCinemaViewProps> = ({
  progress,
  onSpeak,
  onMeow,
  onToggleRussian,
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
  const [reactionType, setReactionType] = useState<'happy' | 'oops' | 'pet'>('happy');
  const [playerControlsOpen, setPlayerControlsOpen] = useState(false);
  const [scriptOpen, setScriptOpen] = useState(false);

  const pausedByLookupRef = useRef(false);
  const wasLookupOpenRef = useRef(false);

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
        onSpeak(line.textEn);
      }
    },
    [localVoiceOn, onMeow, onSpeak]
  );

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

  const handleOpenShowDetails = (show: CinemaShow) => {
    setSelectedShowId(show.id);
    setSelectedEpisodeId(show.episodes[0].id);
    setLineIndex(0);
    setIsPlaying(false);
    setIsTheaterMode(false);
    pausedByLookupRef.current = false;
    setScreenMode('details');
  };

  const handleStartWatching = (episode: CinemaEpisode, startLine = 0) => {
    setSelectedEpisodeId(episode.id);
    setLineIndex(startLine);
    setScreenMode('player');
    setIsPlaying(true);
    pausedByLookupRef.current = false;
    triggerLineCue(episode, startLine, true);
  };

  const handleTogglePlayPause = () => {
    pausedByLookupRef.current = false;
    if (!isPlaying) {
      setIsPlaying(true);
      triggerLineCue(selectedEpisode, playbackState.lineIndex, true);
    } else {
      setIsPlaying(false);
    }
  };

  const handleReplayLine = () => {
    pausedByLookupRef.current = false;
    triggerLineCue(selectedEpisode, playbackState.lineIndex, true);
  };

  const handleStepLine = (targetIdx: number) => {
    pausedByLookupRef.current = false;
    const clamped = Math.min(Math.max(0, targetIdx), selectedEpisode.lines.length - 1);
    setLineIndex(clamped);
    triggerLineCue(selectedEpisode, clamped, isPlaying || localVoiceOn);
  };

  // =========================================================================
  // VIEW 1: CATALOG GRID
  // =========================================================================
  if (screenMode === 'catalog') {
    const hasFilter = levelFilter !== 'all' || genreFilter !== 'all' || searchQuery.trim().length > 0;

    return (
      <div data-testid="cat-cinema-catalog" className="space-y-5">
        {/* Header Banner */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-emerald-700">
                <Clapperboard className="w-5 h-5 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Interactive 3D Language Cinema
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Meowscreeny · Mini-Series &amp; Short Films
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Watch animated 3D cat stories by level. Tap any word inside live subtitles to pause, check its Russian context meaning, and save it to flashcards.
              </p>
            </div>

            <div className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
              {CAT_CINEMA_SHOWS.length} shows ·{' '}
              {CAT_CINEMA_SHOWS.reduce((acc, s) => acc + s.episodes.length, 0)} episodes
            </div>
          </div>

          {/* Search & Filters */}
          <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0 max-w-md">
              <label htmlFor="cinema-search" className="sr-only">
                Search Meowscreeny titles or vocabulary
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                className="w-full min-h-[44px] sm:min-h-[40px] pl-10 pr-10 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear cinema search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter shows by level"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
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
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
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
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-500"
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
                  className="min-h-[40px] text-xs font-semibold text-emerald-700 hover:text-emerald-800 px-2.5 whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Show Cards Grid */}
        {filteredShows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <p className="font-display text-base font-bold text-slate-900">
              No Meowscreeny shows match your filters
            </p>
            <button
              type="button"
              onClick={() => {
                setLevelFilter('all');
                setGenreFilter('all');
                setSearchQuery('');
              }}
              className="min-h-[38px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold"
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
                  className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 overflow-hidden flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <div>
                    {/* 3D Scene Thumbnail */}
                    <div className="relative aspect-[16/10] w-full bg-[#edf3ef] border-b border-slate-100 overflow-hidden">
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
                      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/95 border border-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums">
                        {show.durationLabel}
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <p className="text-xs font-semibold text-emerald-700">
                        {show.genre} · {show.episodes.length} episodes
                      </p>
                      <h2 className="font-display text-lg font-bold text-slate-900 leading-snug group-hover:text-emerald-950">
                        {show.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {show.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 group-hover:text-emerald-800">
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
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Meowscreeny
          </button>
        </div>

        {/* Hero Title Card */}
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-[#edf3ef] border-b lg:border-b-0 lg:border-r border-slate-200 relative aspect-[16/10] lg:aspect-auto lg:min-h-[300px]">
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
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-bold">
                  {selectedShow.level}
                </span>
                <span>{selectedShow.genre}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{selectedShow.durationLabel}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{selectedShow.episodes.length} episodes</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {selectedShow.title}
              </h1>

              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedShow.synopsis}
              </p>

              {/* Key Vocabulary Preview (clickable Lookupper tokens!) */}
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Key Vocabulary Preview (tap any word)
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedShow.featuredWords.map((word) => (
                    <span
                      key={word}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900"
                    >
                      <InteractiveText
                        text={word}
                        sentenceEn={`${word} — featured in ${selectedShow.title}.`}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                data-testid="cinema-watch-btn"
                onClick={() => handleStartWatching(selectedEpisode, 0)}
                className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch {selectedEpisode.title.split('·')[0].trim()}
              </button>

              <span className="text-xs text-slate-500">
                Plays live 3D scenes with clickable interactive subtitles
              </span>
            </div>
          </div>
        </section>

        {/* Episode Selector */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Episodes ({selectedShow.episodes.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {selectedShow.episodes.map((ep) => {
              const isSelected = ep.id === selectedEpisode.id;
              return (
                <div
                  key={ep.id}
                  data-testid={`cinema-episode-card-${ep.id}`}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                      <span className="text-emerald-800">Episode {ep.episodeNumber}</span>
                      <span>
                        {ep.durationLabel} · {ep.lines.length} lines
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {ep.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{ep.summary}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedEpisodeId(ep.id)}
                      className={`min-h-[40px] px-2 text-xs font-semibold ${
                        isSelected ? 'text-emerald-800' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                    <button
                      type="button"
                      data-testid={`cinema-play-ep-${ep.id}`}
                      onClick={() => handleStartWatching(ep, 0)}
                      className="min-h-[42px] sm:min-h-[38px] px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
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
            ? 'px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0'
            : 'bg-white rounded-2xl border border-slate-200 px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2'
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
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
                  isTheaterMode ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                {selectedShow.title} · {selectedShow.level}
              </p>
              <h1
                className={`font-display text-xs sm:text-base font-bold truncate ${
                  isTheaterMode ? 'text-white' : 'text-slate-900'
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
                    : 'border-slate-200 bg-slate-50 text-slate-700'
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
            isTheaterMode ? 'border-slate-800' : 'border-slate-100'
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
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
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
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              } ${!isTheaterMode && progress.showRussian ? '!text-emerald-800 !bg-emerald-50' : ''}`}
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
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle subtitle pacing"
            >
              {playbackSpeed === 1 ? '1x' : '0.85x'}
            </button>

            <button
              type="button"
              data-testid="cinema-theater-toggle"
              aria-pressed={isTheaterMode}
              onClick={() => setIsTheaterMode((prev) => !prev)}
              className={`min-h-[38px] md:min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isTheaterMode
                  ? 'bg-[#6ED3A7] text-slate-950 hover:bg-[#5bc294]'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isTheaterMode ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  Exit Full Screen
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  Full Screen
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Theater Frame: 3D CatStage + Bottom Interactive Subtitles & Controls */}
      <div
        className={
          isTheaterMode
            ? 'flex-1 min-h-0 flex flex-col justify-between'
            : 'bg-slate-950 rounded-2xl border border-slate-200 overflow-hidden shadow-sm'
        }
      >
        {/* 3D Animated Stage */}
        <div
          className={
            isTheaterMode
              ? 'flex-1 min-h-[200px] w-full bg-[#eef4f0]'
              : 'h-[235px] sm:h-[360px] lg:h-[430px] w-full bg-[#eef4f0]'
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
          className="bg-slate-900 text-white px-3.5 sm:px-6 py-3 sm:py-4 space-y-2.5 sm:space-y-3 border-t border-slate-800 shrink-0"
        >
          {/* Speaker + Line Progress Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-[#6ED3A7] uppercase tracking-wide shrink-0">
                {currentLine.speaker}
              </span>
              <span className="hidden sm:inline text-slate-400">·</span>
              <span className="hidden sm:inline text-slate-300 text-[11px] truncate">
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
              track={progress.track}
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

          {/* Scrubber Bar */}
          <div className="flex items-center gap-1 pt-0.5">
            {selectedEpisode.lines.map((line, idx) => {
              const active = idx === playbackState.lineIndex;
              const passed = idx < playbackState.lineIndex;
              return (
                <button
                  key={line.id}
                  type="button"
                  aria-label={`Jump to line ${idx + 1}`}
                  onClick={() => handleStepLine(idx)}
                  className="flex-1 min-h-[24px] flex items-center group"
                >
                  <span
                    className={`h-2 w-full rounded-full transition-colors ${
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

            <button
              type="button"
              data-testid="cinema-replay-line-btn"
              onClick={handleReplayLine}
              className="min-h-[42px] px-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Replay line</span>
              <span className="sm:hidden">Replay</span>
            </button>
          </div>
        </div>
      </div>

      {/* Standard View Transcript Accordion below player */}
      {!isTheaterMode && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <button
            type="button"
            data-testid="cinema-script-accordion-toggle"
            onClick={() => setScriptOpen((v) => !v)}
            aria-expanded={scriptOpen}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          >
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                Episode Script ({selectedEpisode.lines.length} lines)
              </h2>
              <p className="text-xs text-slate-500">
                Tap to jump to any line or inspect dialogue
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                scriptOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {scriptOpen && (
            <div className="space-y-2 pt-3 mt-3 border-t border-slate-100">
              {selectedEpisode.lines.map((line, idx) => {
                const active = idx === playbackState.lineIndex;
                return (
                  <div
                    key={line.id}
                    onClick={() => handleStepLine(idx)}
                    className={`rounded-xl border p-3 cursor-pointer transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/50'
                        : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="text-emerald-800">{line.speaker}</span>
                      <span className="text-slate-400 tabular-nums">Line {idx + 1}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 mt-1 leading-relaxed">
                      <InteractiveText
                        text={line.textEn}
                        sentenceEn={line.textEn}
                        sentenceRu={line.textRu}
                        track={progress.track}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                    </p>
                    {progress.showRussian && (
                      <p className="text-xs text-slate-500 mt-1">{line.textRu}</p>
                    )}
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
