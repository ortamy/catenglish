import {
  CURRICULUM_LESSON_SUMMARIES,
  type CurriculumLessonSummary,
} from '../data/curriculumIndex.ts';
import { loadCurriculumLessons } from '../data/lazyDatasets.ts';
import type { CatPersonaId, CefrLevel, Lesson, LessonCategory } from '../types/learning.ts';

export type MeowthonPhase =
  | 'lobby'
  | 'loading'
  | 'turn-blind'
  | 'reveal'
  | 'leaderboard'
  | 'summary'
  | 'error';

export type MeowthonTimerSec = 10 | 15 | 20;
export type MeowthonBlockLength = 5 | 8 | 12;

export const MEOWTHON_TIMER_OPTIONS: MeowthonTimerSec[] = [10, 15, 20];
export const MEOWTHON_BLOCK_LENGTH_OPTIONS: MeowthonBlockLength[] = [5, 8, 12];
export const MEOWTHON_LEVEL_PRESETS: Array<'ALL' | CefrLevel> = [
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
  'ALL',
];

export const MEOWTHON_PLAYER_PRESETS: Array<{
  name: string;
  persona: CatPersonaId;
  accentHex: string;
}> = [
  { name: 'Mochi', persona: 'classic', accentHex: '#10b981' },
  { name: 'Ginger', persona: 'pink-teacher', accentHex: '#f59e0b' },
  { name: 'Luna', persona: 'classic', accentHex: '#6366f1' },
  { name: 'Patches', persona: 'pink-teacher', accentHex: '#ec4899' },
];

export interface MeowthonPlayer {
  id: string;
  name: string;
  persona: CatPersonaId;
  accentHex: string;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  totalAnswered: number;
  totalTimeSec: number;
}

export interface MeowthonQuestion {
  id: string;
  lessonId: string;
  lessonTitle: string;
  level: CefrLevel;
  prompt: string;
  spokenSentence: string;
  displaySentence?: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  ruExplanation?: string;
}

export interface MeowthonSubmission {
  playerId: string;
  selectedOption: string | null;
  remainingSec: number;
  durationSec: number;
  timedOut: boolean;
}

export interface MeowthonRevealEntry {
  playerId: string;
  playerName: string;
  accentHex: string;
  selectedOption: string | null;
  timedOut: boolean;
  isCorrect: boolean;
  pointsGained: number;
  speedBonus: number;
  streakBonus: number;
  newTotalScore: number;
  newStreak: number;
}

export interface MeowthonRoomAdapter {
  readonly kind: 'local-pass-and-play' | 'room-code-ws';
  readonly roomCode: string;
  submitAnswer: (playerId: string, option: string | null, remainingSec: number, timedOut?: boolean) => void;
  getShareLabel: () => string;
}

export interface MeowthonPublicPlayerStatus {
  id: string;
  name: string;
  persona: CatPersonaId;
  accentHex: string;
  score: number;
  streak: number;
  answered: boolean;
}

/**
 * Strictly sanitized projection safe to display during `turn-blind`.
 * Never exposes `correctAnswer` or another player's `selectedOption`.
 */
export interface MeowthonPublicTurnView {
  phase: MeowthonPhase;
  activePlayerId: string | null;
  questionIndex: number;
  totalQuestions: number;
  prompt: string;
  displaySentence?: string;
  options: string[];
  players: MeowthonPublicPlayerStatus[];
}

export interface MeowthonSummaryPlayerRow {
  rank: number;
  id: string;
  name: string;
  persona: CatPersonaId;
  accentHex: string;
  score: number;
  accuracyPct: number;
  avgSpeedSec: number;
  bestStreak: number;
  correctCount: number;
  totalAnswered: number;
}

export interface MeowthonRewardBreakdown {
  baseCoins: number;
  coopBonusCoins: number;
  totalCoins: number;
  totalXp: number;
  winnerBonusCoins: number;
}

export interface MeowthonRunState {
  phase: MeowthonPhase;
  roomCode: string;
  transportMode: 'local' | 'room-code';
  seed: number;
  levelPreset: 'ALL' | CefrLevel;
  selectedLessonIds: string[];
  lessonQueueIndex: number;
  timerSec: MeowthonTimerSec;
  blockLength: MeowthonBlockLength;
  players: MeowthonPlayer[];
  questions: MeowthonQuestion[];
  questionIndex: number;
  activePlayerIndex: number;
  turnRemainingSec: number;
  submissions: Record<string, MeowthonSubmission>;
  lastReveal: MeowthonRevealEntry[];
  errorMessage: string | null;
  summaryRows: MeowthonSummaryPlayerRow[];
  reward: MeowthonRewardBreakdown | null;
  lastReactionNonce: number;
  lastReactionMap: Record<string, 'nod' | 'hop' | 'oops' | 'idle'>;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffleMeowthonOptions(
  options: string[],
  seed: number,
  salt = 0
): string[] {
  const arr = [...options];
  let state = hashSeed(`${seed}:${salt}:${arr.join('|')}`);
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function generateMeowthonRoomCode(seed = 1): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let state = hashSeed(`meowthon-room:${seed}`);
  let code = '';
  for (let i = 0; i < 6; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    code += alphabet[state % alphabet.length];
  }
  return code;
}

export function filterMeowthonLessonSummaries(options: {
  level?: 'ALL' | CefrLevel;
  category?: 'ALL' | LessonCategory;
  query?: string;
  limit?: number;
}): CurriculumLessonSummary[] {
  const level = options.level ?? 'ALL';
  const category = options.category ?? 'ALL';
  const q = (options.query ?? '').trim().toLowerCase();
  const matches = CURRICULUM_LESSON_SUMMARIES.filter((s) => {
    if (level !== 'ALL' && s.estimatedLevel !== level) return false;
    if (category !== 'ALL' && s.category !== category) return false;
    if (q) {
      const hay = `${s.title} ${s.subtitle} ${s.firstObjective} ${s.reviewTags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return typeof options.limit === 'number' ? matches.slice(0, options.limit) : matches;
}

export function getDefaultLessonIdsForPreset(level: 'ALL' | CefrLevel, maxCount = 3): string[] {
  const list = filterMeowthonLessonSummaries({ level });
  const chosen = list.slice(0, maxCount).map((s) => s.id);
  if (chosen.length > 0) return chosen;
  return CURRICULUM_LESSON_SUMMARIES.slice(0, Math.min(maxCount, CURRICULUM_LESSON_SUMMARIES.length)).map(
    (s) => s.id
  );
}

export function createMeowthonPlayers(
  count: number,
  primaryPersona: CatPersonaId = 'classic',
  primaryName = 'You'
): MeowthonPlayer[] {
  const clamped = Math.max(2, Math.min(4, Math.round(count)));
  const pool = [...MEOWTHON_PLAYER_PRESETS];
  const players: MeowthonPlayer[] = [];
  for (let i = 0; i < clamped; i++) {
    const preset = pool[i % pool.length];
    const persona =
      i === 0
        ? primaryPersona
        : preset.persona === primaryPersona
          ? pool[(i + 1) % pool.length].persona
          : preset.persona;
    players.push({
      id: `p-${i + 1}`,
      name: i === 0 ? primaryName : preset.name,
      persona,
      accentHex: preset.accentHex,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      totalAnswered: 0,
      totalTimeSec: 0,
    });
  }
  return players;
}

export function createLocalPassAndPlayAdapter(
  roomCode: string,
  onSubmit: (playerId: string, option: string | null, remainingSec: number, timedOut?: boolean) => void
): MeowthonRoomAdapter {
  return {
    kind: 'local-pass-and-play',
    roomCode,
    submitAnswer: (playerId, option, remainingSec, timedOut = false) => {
      onSubmit(playerId, option, remainingSec, timedOut);
    },
    getShareLabel: () => `Room ${roomCode} (Local Pass & Play)`,
  };
}

export function createInitialMeowthonState(options: {
  seed?: number;
  playerCount?: number;
  primaryPersona?: CatPersonaId;
  primaryName?: string;
  levelPreset?: 'ALL' | CefrLevel;
  timerSec?: MeowthonTimerSec;
  blockLength?: MeowthonBlockLength;
} = {}): MeowthonRunState {
  const seed = options.seed ?? 1;
  const levelPreset = options.levelPreset ?? 'A1';
  return {
    phase: 'lobby',
    roomCode: generateMeowthonRoomCode(seed),
    transportMode: 'local',
    seed,
    levelPreset,
    selectedLessonIds: getDefaultLessonIdsForPreset(levelPreset, 3),
    lessonQueueIndex: 0,
    timerSec: options.timerSec ?? 15,
    blockLength: options.blockLength ?? 5,
    players: createMeowthonPlayers(
      options.playerCount ?? 2,
      options.primaryPersona ?? 'classic',
      options.primaryName ?? 'You'
    ),
    questions: [],
    questionIndex: 0,
    activePlayerIndex: 0,
    turnRemainingSec: options.timerSec ?? 15,
    submissions: {},
    lastReveal: [],
    errorMessage: null,
    summaryRows: [],
    reward: null,
    lastReactionNonce: 0,
    lastReactionMap: {},
  };
}

/**
 * Extracts multiple-choice questions from one or more Lessons with seeded option shuffling.
 * Safely skips non-MCQ exercise types (drag/scene-only) and ensures `correctAnswer` is present.
 */
export function extractMeowthonQuestionsFromLessons(
  lessons: Lesson[],
  options: {
    blockLength: number;
    seed: number;
  }
): MeowthonQuestion[] {
  const rawQuestions: MeowthonQuestion[] = [];
  for (const lesson of lessons) {
    for (const ex of lesson.exercises) {
      const candidateOptions = Array.isArray(ex.options)
        ? Array.from(new Set(ex.options.map((o) => o.trim()).filter(Boolean)))
        : [];
      const correct = ex.correctAnswer.trim();
      if (!correct || candidateOptions.length < 2) continue;
      if (!candidateOptions.includes(correct)) {
        candidateOptions[0] = correct;
      }
      const trimmed = candidateOptions.slice(0, 4);
      if (!trimmed.includes(correct)) {
        trimmed[trimmed.length - 1] = correct;
      }
      rawQuestions.push({
        id: `${lesson.id}:${ex.id}`,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        level: lesson.estimatedLevel,
        prompt: ex.prompt,
        spokenSentence: ex.spokenSentence || ex.correctAnswer,
        displaySentence: ex.gapTemplate || ex.erroneousSentence || undefined,
        options: trimmed,
        correctAnswer: correct,
        explanation: ex.explanation,
        ruExplanation: ex.ruExplanation,
      });
    }
  }

  // Fallback: synthesize clean distractors from other lesson prompts if a selected lesson has very few MCQs
  const limit = Math.max(1, Math.min(options.blockLength, rawQuestions.length));
  return rawQuestions.slice(0, limit).map((q, idx) => ({
    ...q,
    options: shuffleMeowthonOptions(q.options, options.seed, idx * 13 + 3),
  }));
}

export async function loadMeowthonQuestionsForLessonIds(
  lessonIds: string[],
  options: { blockLength: number; seed: number; targetLessonId?: string }
): Promise<{ questions: MeowthonQuestion[]; resolvedLessons: CurriculumLessonSummary[] }> {
  const allLessons = await loadCurriculumLessons();
  const byId = new Map(allLessons.map((l) => [l.id, l]));
  const idsToUse = options.targetLessonId ? [options.targetLessonId] : lessonIds;
  const matchedLessons = idsToUse
    .map((id) => byId.get(id))
    .filter((l): l is Lesson => Boolean(l));

  // If the specific lesson had zero MCQ items, widen to the rest of the selected queue
  let questions = extractMeowthonQuestionsFromLessons(matchedLessons, {
    blockLength: options.blockLength,
    seed: options.seed,
  });
  if (questions.length === 0 && options.targetLessonId) {
    const fallbackLessons = lessonIds
      .map((id) => byId.get(id))
      .filter((l): l is Lesson => Boolean(l));
    questions = extractMeowthonQuestionsFromLessons(fallbackLessons, {
      blockLength: options.blockLength,
      seed: options.seed,
    });
  }
  const summaryById = new Map(CURRICULUM_LESSON_SUMMARIES.map((s) => [s.id, s]));
  const resolvedLessons = idsToUse
    .map((id) => summaryById.get(id))
    .filter((s): s is CurriculumLessonSummary => Boolean(s));
  return { questions, resolvedLessons };
}

export function startMeowthonBlock(
  state: MeowthonRunState,
  questions: MeowthonQuestion[],
  lessonQueueIndex = state.lessonQueueIndex
): MeowthonRunState {
  if (questions.length === 0) {
    return {
      ...state,
      phase: 'error',
      errorMessage: 'No multiple-choice questions found in the selected lessons.',
    };
  }
  const resetPlayers = state.players.map((p) => ({
    ...p,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    totalAnswered: 0,
    totalTimeSec: 0,
  }));
  return {
    ...state,
    phase: 'turn-blind',
    lessonQueueIndex,
    players: resetPlayers,
    questions,
    questionIndex: 0,
    activePlayerIndex: 0,
    turnRemainingSec: state.timerSec,
    submissions: {},
    lastReveal: [],
    errorMessage: null,
    summaryRows: [],
    reward: null,
    lastReactionMap: {},
  };
}

/**
 * Returns a blind public projection of the current state.
 * During `turn-blind`, `correctAnswer` and every player's `selectedOption` are omitted.
 */
export function getPublicMeowthonView(state: MeowthonRunState): MeowthonPublicTurnView {
  const q = state.questions[state.questionIndex];
  const activePlayer =
    state.phase === 'turn-blind' ? state.players[state.activePlayerIndex] ?? null : null;
  return {
    phase: state.phase,
    activePlayerId: activePlayer?.id ?? null,
    questionIndex: state.questionIndex,
    totalQuestions: state.questions.length,
    prompt: q?.prompt ?? '',
    displaySentence: q?.displaySentence,
    options: q ? [...q.options] : [],
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      persona: p.persona,
      accentHex: p.accentHex,
      score: p.score,
      streak: p.streak,
      answered: Boolean(state.submissions[p.id]),
    })),
  };
}

export function computeMeowthonTurnScore(params: {
  isCorrect: boolean;
  remainingSec: number;
  durationSec: number;
  prevStreak: number;
}): { totalPoints: number; speedBonus: number; streakBonus: number; nextStreak: number } {
  if (!params.isCorrect) {
    return { totalPoints: 0, speedBonus: 0, streakBonus: 0, nextStreak: 0 };
  }
  const ratio =
    params.durationSec > 0
      ? Math.max(0, Math.min(1, params.remainingSec / params.durationSec))
      : 0;
  const speedBonus = Math.round(ratio * 50);
  const nextStreak = params.prevStreak + 1;
  const streakBonus = Math.min(60, Math.max(0, (nextStreak - 1) * 15));
  const totalPoints = 100 + speedBonus + streakBonus;
  return { totalPoints, speedBonus, streakBonus, nextStreak };
}

export function computeMeowthonReward(
  players: MeowthonPlayer[],
  totalQuestions: number
): MeowthonRewardBreakdown {
  const primary = players[0];
  const baseCoins = Math.max(
    10,
    Math.round((primary?.correctCount ?? 0) * 6 + Math.min(12, totalQuestions * 2))
  );
  const extraPlayers = Math.max(0, players.length - 1);
  const coopBonusCoins = extraPlayers * 8;
  const topScore = Math.max(...players.map((p) => p.score), 0);
  const winnerBonusCoins = primary && primary.score >= topScore && topScore > 0 ? 10 : 0;
  const totalCoins = baseCoins + coopBonusCoins + winnerBonusCoins;
  const totalXp = Math.max(
    15,
    Math.round((primary?.correctCount ?? 0) * 10 + extraPlayers * 8 + totalQuestions * 3)
  );
  return {
    baseCoins,
    coopBonusCoins,
    totalCoins,
    totalXp,
    winnerBonusCoins,
  };
}

export function buildMeowthonLeaderboardRows(
  players: MeowthonPlayer[]
): MeowthonSummaryPlayerRow[] {
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.totalTimeSec - b.totalTimeSec;
  });
  return sorted.map((p, idx) => ({
    rank: idx + 1,
    id: p.id,
    name: p.name,
    persona: p.persona,
    accentHex: p.accentHex,
    score: p.score,
    accuracyPct:
      p.totalAnswered > 0 ? Math.round((p.correctCount / p.totalAnswered) * 100) : 0,
    avgSpeedSec:
      p.totalAnswered > 0 ? Number((p.totalTimeSec / p.totalAnswered).toFixed(1)) : 0,
    bestStreak: p.bestStreak,
    correctCount: p.correctCount,
    totalAnswered: p.totalAnswered,
  }));
}

export function submitMeowthonTurnAnswer(
  state: MeowthonRunState,
  selectedOption: string | null,
  options: { timedOut?: boolean } = {}
): MeowthonRunState {
  if (state.phase !== 'turn-blind') return state;
  const player = state.players[state.activePlayerIndex];
  const question = state.questions[state.questionIndex];
  if (!player || !question) return state;

  const timedOut = Boolean(options.timedOut);
  const sub: MeowthonSubmission = {
    playerId: player.id,
    selectedOption: timedOut ? null : selectedOption,
    remainingSec: timedOut ? 0 : Math.max(0, state.turnRemainingSec),
    durationSec: state.timerSec,
    timedOut,
  };
  const nextSubs = { ...state.submissions, [player.id]: sub };

  const allSubmitted = state.players.every((p) => Boolean(nextSubs[p.id]));
  if (!allSubmitted) {
    // Advance pass-and-play turn to next player WITHOUT revealing answer or prior picks
    const nextIdx = (state.activePlayerIndex + 1) % state.players.length;
    return {
      ...state,
      submissions: nextSubs,
      activePlayerIndex: nextIdx,
      turnRemainingSec: state.timerSec,
      lastReactionNonce: state.lastReactionNonce + 1,
      lastReactionMap: { [player.id]: 'nod' },
    };
  }

  // Everyone answered -> simultaneous Reveal + score update!
  const revealEntries: MeowthonRevealEntry[] = [];
  const reactionMap: Record<string, 'nod' | 'hop' | 'oops' | 'idle'> = {};
  const nextPlayers = state.players.map((p) => {
    const ps = nextSubs[p.id];
    const isCorrect = Boolean(ps && !ps.timedOut && ps.selectedOption === question.correctAnswer);
    const scored = computeMeowthonTurnScore({
      isCorrect,
      remainingSec: ps?.remainingSec ?? 0,
      durationSec: ps?.durationSec ?? state.timerSec,
      prevStreak: p.streak,
    });
    const timeSpent = Math.max(0.2, (ps?.durationSec ?? state.timerSec) - (ps?.remainingSec ?? 0));
    const nextScore = p.score + scored.totalPoints;
    const nextBestStreak = Math.max(p.bestStreak, scored.nextStreak);
    revealEntries.push({
      playerId: p.id,
      playerName: p.name,
      accentHex: p.accentHex,
      selectedOption: ps?.selectedOption ?? null,
      timedOut: Boolean(ps?.timedOut),
      isCorrect,
      pointsGained: scored.totalPoints,
      speedBonus: scored.speedBonus,
      streakBonus: scored.streakBonus,
      newTotalScore: nextScore,
      newStreak: scored.nextStreak,
    });
    reactionMap[p.id] = isCorrect ? 'hop' : 'oops';
    return {
      ...p,
      score: nextScore,
      streak: scored.nextStreak,
      bestStreak: nextBestStreak,
      correctCount: p.correctCount + (isCorrect ? 1 : 0),
      totalAnswered: p.totalAnswered + 1,
      totalTimeSec: Number((p.totalTimeSec + timeSpent).toFixed(2)),
    };
  });

  return {
    ...state,
    phase: 'reveal',
    players: nextPlayers,
    submissions: nextSubs,
    lastReveal: revealEntries,
    lastReactionNonce: state.lastReactionNonce + 1,
    lastReactionMap: reactionMap,
  };
}

export function tickMeowthonTimer(state: MeowthonRunState, dtSec: number): MeowthonRunState {
  if (state.phase !== 'turn-blind') return state;
  const safeDt = Math.max(0, dtSec);
  const nextRem = Math.max(0, Number((state.turnRemainingSec - safeDt).toFixed(2)));
  if (nextRem <= 0) {
    return submitMeowthonTurnAnswer({ ...state, turnRemainingSec: 0 }, null, { timedOut: true });
  }
  return { ...state, turnRemainingSec: nextRem };
}

export function proceedFromReveal(state: MeowthonRunState): MeowthonRunState {
  if (state.phase !== 'reveal') return state;
  return {
    ...state,
    phase: 'leaderboard',
    summaryRows: buildMeowthonLeaderboardRows(state.players),
  };
}

export function proceedFromLeaderboard(state: MeowthonRunState): MeowthonRunState {
  if (state.phase !== 'leaderboard') return state;
  const nextQIdx = state.questionIndex + 1;
  if (nextQIdx >= state.questions.length) {
    const summaryRows = buildMeowthonLeaderboardRows(state.players);
    const reward = computeMeowthonReward(state.players, state.questions.length);
    return {
      ...state,
      phase: 'summary',
      summaryRows,
      reward,
    };
  }
  return {
    ...state,
    phase: 'turn-blind',
    questionIndex: nextQIdx,
    activePlayerIndex: 0,
    turnRemainingSec: state.timerSec,
    submissions: {},
    lastReveal: [],
    lastReactionMap: {},
  };
}

export function getNextLessonIdInQueue(state: MeowthonRunState): {
  nextLessonId: string | null;
  nextQueueIndex: number;
} {
  if (state.selectedLessonIds.length === 0) {
    return { nextLessonId: null, nextQueueIndex: 0 };
  }
  const nextQueueIndex = (state.lessonQueueIndex + 1) % state.selectedLessonIds.length;
  return {
    nextLessonId: state.selectedLessonIds[nextQueueIndex] ?? null,
    nextQueueIndex,
  };
}
