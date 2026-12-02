import { CatOutfitId, CatPersonaId, SceneSpec } from '../types/learning';

export type CinemaLevel = 'Kids' | 'A2' | 'B1' | 'B2';

export type CinemaSpeaker = 'Cat' | 'Ginger' | 'Professor';

export interface CinemaLine {
  id: string;
  speaker: CinemaSpeaker;
  textEn: string;
  textRu: string;
  durationMs: number;
  scene: SceneSpec;
  cameraAngle?: 'front' | 'back';
  reaction?: 'happy' | 'oops' | 'pet';
  meowMood?: 'friendly' | 'happy' | 'curious' | 'sleepy';
}

export interface CinemaEpisode {
  id: string;
  episodeNumber: number;
  title: string;
  durationLabel: string;
  summary: string;
  lines: CinemaLine[];
}

export interface CinemaShow {
  id: string;
  title: string;
  tagline: string;
  synopsis: string;
  level: CinemaLevel;
  genre: string;
  durationLabel: string;
  featuredWords: string[];
  thumbnailScene: SceneSpec;
  thumbnailPersona?: CatPersonaId;
  thumbnailOutfits?: CatOutfitId[];
  episodes: CinemaEpisode[];
}

export type CinemaLevelFilter = 'all' | CinemaLevel;

export const CINEMA_LEVEL_OPTIONS: { id: CinemaLevelFilter; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'Kids', label: 'Kids' },
  { id: 'A2', label: 'A2' },
  { id: 'B1', label: 'B1' },
  { id: 'B2', label: 'B2' },
];

export function filterCinemaShows(
  shows: CinemaShow[],
  options: {
    level?: CinemaLevelFilter;
    genre?: string;
    query?: string;
  }
): CinemaShow[] {
  const level = options.level ?? 'all';
  const genre = (options.genre ?? 'all').toLowerCase();
  const q = (options.query ?? '').trim().toLowerCase();

  return shows.filter((show) => {
    if (level !== 'all' && show.level !== level) {
      return false;
    }
    if (genre !== 'all' && show.genre.toLowerCase() !== genre) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      show.title,
      show.tagline,
      show.synopsis,
      show.genre,
      show.level,
      ...show.featuredWords,
      ...show.episodes.flatMap((ep) => [ep.title, ep.summary]),
    ]
      .join(' ')
      .toLowerCase();
    return q.split(/\s+/).every((term) => haystack.includes(term));
  });
}

export function getAvailableCinemaGenres(shows: CinemaShow[]): string[] {
  const seen = new Set<string>();
  for (const s of shows) {
    seen.add(s.genre);
  }
  return Array.from(seen).sort();
}

export interface CinemaPlaybackState {
  lineIndex: number;
  totalLines: number;
  currentLine: CinemaLine;
  hasPrev: boolean;
  hasNext: boolean;
  prevIndex: number;
  nextIndex: number;
  progressPercent: number;
}

export function getCinemaPlaybackState(
  episode: CinemaEpisode,
  rawLineIndex: number
): CinemaPlaybackState {
  const totalLines = Math.max(1, episode.lines.length);
  const lineIndex = Math.min(Math.max(0, rawLineIndex), totalLines - 1);
  const currentLine = episode.lines[lineIndex];
  const progressPercent = Math.round(((lineIndex + 1) / totalLines) * 100);

  return {
    lineIndex,
    totalLines,
    currentLine,
    hasPrev: lineIndex > 0,
    hasNext: lineIndex < totalLines - 1,
    prevIndex: Math.max(0, lineIndex - 1),
    nextIndex: Math.min(totalLines - 1, lineIndex + 1),
    progressPercent,
  };
}

export function getEffectiveLineDurationMs(line: CinemaLine, speedMultiplier = 1): number {
  const safeSpeed = Math.max(0.5, Math.min(2, speedMultiplier));
  return Math.max(1800, Math.round(line.durationMs / safeSpeed));
}
