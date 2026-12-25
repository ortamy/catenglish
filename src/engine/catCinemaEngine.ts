import { StageCameraAngle, StageReactionType } from '../three/CatStage';
import { CatOutfitId, CatPersonaId, SceneSpec } from '../types/learning';

export type CinemaLevel = 'Kids' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type CinemaSpeaker = 'Cat' | 'Ginger' | 'Professor';

export type CinemaDramaticBeat =
  | 'setup'
  | 'clue'
  | 'tension'
  | 'twist'
  | 'cliffhanger'
  | 'payoff';

export interface CinemaLine {
  id: string;
  speaker: CinemaSpeaker;
  characterName?: string;
  sceneNumber?: number;
  sceneTitle?: string;
  dramaticBeat?: CinemaDramaticBeat;
  textEn: string;
  textRu: string;
  durationMs: number;
  scene: SceneSpec;
  cameraAngle?: StageCameraAngle;
  reaction?: StageReactionType;
  meowMood?: 'friendly' | 'happy' | 'curious' | 'sleepy';
}

export interface CinemaComprehensionCheck {
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  reviewTag?: string;
}

export interface CinemaEpisode {
  id: string;
  episodeNumber: number;
  title: string;
  durationLabel: string;
  summary: string;
  cliffhangerTeaser?: string;
  comprehensionCheck?: CinemaComprehensionCheck;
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
  { id: 'C1', label: 'C1' },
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
      ...show.episodes.flatMap((ep) => [
        ep.title,
        ep.summary,
        ep.cliffhangerTeaser ?? '',
        ...ep.lines.map((l) => l.sceneTitle ?? ''),
      ]),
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

export interface CinemaSceneBeat {
  sceneNumber: number;
  sceneTitle: string;
  startLineIndex: number;
  endLineIndex: number;
  lineCount: number;
}

export function getEpisodeScenes(episode: CinemaEpisode): CinemaSceneBeat[] {
  if (episode.lines.length === 0) return [];
  const beats: CinemaSceneBeat[] = [];

  episode.lines.forEach((line, idx) => {
    const num = line.sceneNumber ?? 1;
    const title = line.sceneTitle?.trim() || `Scene ${num}`;
    const last = beats[beats.length - 1];
    if (!last || last.sceneNumber !== num || last.sceneTitle !== title) {
      beats.push({
        sceneNumber: num,
        sceneTitle: title,
        startLineIndex: idx,
        endLineIndex: idx,
        lineCount: 1,
      });
    } else {
      last.endLineIndex = idx;
      last.lineCount += 1;
    }
  });

  return beats;
}

export interface CinemaPlaybackState {
  lineIndex: number;
  totalLines: number;
  currentLine: CinemaLine;
  hasPrev: boolean;
  hasNext: boolean;
  isLastLine: boolean;
  prevIndex: number;
  nextIndex: number;
  progressPercent: number;
  scenes: CinemaSceneBeat[];
  sceneIndex: number;
  sceneNumber: number;
  sceneCount: number;
  sceneTitle: string;
  currentSceneStartIndex: number;
}

export function getCinemaPlaybackState(
  episode: CinemaEpisode,
  rawLineIndex: number
): CinemaPlaybackState {
  const totalLines = Math.max(1, episode.lines.length);
  const lineIndex = Math.min(Math.max(0, rawLineIndex), totalLines - 1);
  const currentLine = episode.lines[lineIndex];
  const progressPercent = Math.round(((lineIndex + 1) / totalLines) * 100);
  const scenes = getEpisodeScenes(episode);
  const sceneIdx = Math.max(
    0,
    scenes.findIndex((s) => lineIndex >= s.startLineIndex && lineIndex <= s.endLineIndex)
  );
  const activeScene = scenes[sceneIdx] ?? {
    sceneNumber: 1,
    sceneTitle: 'Scene 1',
    startLineIndex: 0,
    endLineIndex: totalLines - 1,
    lineCount: totalLines,
  };

  return {
    lineIndex,
    totalLines,
    currentLine,
    hasPrev: lineIndex > 0,
    hasNext: lineIndex < totalLines - 1,
    isLastLine: lineIndex === totalLines - 1,
    prevIndex: Math.max(0, lineIndex - 1),
    nextIndex: Math.min(totalLines - 1, lineIndex + 1),
    progressPercent,
    scenes,
    sceneIndex: sceneIdx,
    sceneNumber: activeScene.sceneNumber,
    sceneCount: Math.max(1, scenes.length),
    sceneTitle: activeScene.sceneTitle,
    currentSceneStartIndex: activeScene.startLineIndex,
  };
}

export function getEffectiveLineDurationMs(line: CinemaLine, speedMultiplier = 1): number {
  const safeSpeed = Math.max(0.5, Math.min(2, speedMultiplier));
  return Math.max(1800, Math.round(line.durationMs / safeSpeed));
}

export function estimateEpisodeInteractiveMinutes(lines: CinemaLine[]): number {
  const totalMs = lines.reduce((acc, l) => acc + l.durationMs, 0);
  // Accounts for subtitle reading + interactive word-lookup pacing (~3x raw line duration, rounded to nearest min)
  return Math.max(2, Math.round((totalMs * 3.2) / 60000));
}

export function formatEpisodeDurationLabel(lines: CinemaLine[]): string {
  return `${estimateEpisodeInteractiveMinutes(lines)} min`;
}

export function formatShowDurationLabel(episodes: CinemaEpisode[]): string {
  const totalMin = episodes.reduce(
    (sum, ep) => sum + estimateEpisodeInteractiveMinutes(ep.lines),
    0
  );
  return `${Math.max(4, totalMin)} min`;
}

const FALLBACK_DISTRACTOR_WORDS = [
  'meanwhile',
  'hesitate',
  'staircase',
  'backpack',
  'umbrella',
  'envelope',
];

export function getEpisodeComprehensionCheck(
  show: CinemaShow,
  episode: CinemaEpisode
): CinemaComprehensionCheck {
  if (episode.comprehensionCheck) {
    return episode.comprehensionCheck;
  }

  const lineCorpus = episode.lines.map((l) => l.textEn.toLowerCase()).join(' ');
  const matchedFeatured =
    show.featuredWords.find((w) => lineCorpus.includes(w.toLowerCase())) ??
    show.featuredWords[0] ??
    'story';

  const distractors = FALLBACK_DISTRACTOR_WORDS.filter(
    (w) =>
      w.toLowerCase() !== matchedFeatured.toLowerCase() &&
      !show.featuredWords.some((fw) => fw.toLowerCase() === w.toLowerCase())
  ).slice(0, 2);

  return {
    prompt: `Which featured keyword appeared in "${episode.title}"?`,
    options: [matchedFeatured, ...distractors].sort(),
    correctAnswer: matchedFeatured,
    explanation: `"${matchedFeatured}" is a key expression spotlighted in ${show.title}.`,
    reviewTag: `cinema-${show.level.toLowerCase()}`,
  };
}


