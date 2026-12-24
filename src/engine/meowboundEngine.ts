import { VOCAB_CARD_SUMMARIES, type VocabCardSummary } from '../data/vocabCardIndex.ts';
import type { CefrLevel } from '../types/learning.ts';

/**
 * Pure seeded engine for Meowbound (DOM/CSS 3x3 word-family tactical grid).
 * Zero Three.js, zero curriculum.ts import, zero paid spins.
 * A single weight table feeds BOTH the reel generator AND the player-facing Odds Book.
 */

export const MEOWBOUND_GRID_SIZE = 3;
export const MEOWBOUND_CELL_COUNT = 9;
export const MEOWBOUND_SPINS_PER_WAVE = 6;
export const MEOWBOUND_TOTAL_WAVES = 10;
export const MEOWBOUND_TRIAL_WAVE = 5;
export const MEOWBOUND_BOSS_WAVE = 10;
export const MEOWBOUND_CORRECT_PER_SPIN = 3;
export const MEOWBOUND_BLAST_COST_COINS = 20;
export const MEOWBOUND_PITY_MISS_THRESHOLD = 2;
export const MEOWBOUND_TUTORIAL_SCRIPTED_SPINS = 2;

export type MeowboundWordFamily =
  | 'prepositions'
  | 'motion'
  | 'verbs'
  | 'idioms'
  | 'daily'
  | 'logic';

export type MeowboundSrsBucket = 'overdue' | 'learning' | 'new';
export type MeowboundPromotionBranch = 'literal' | 'idiom' | 'phrasal';
export type MeowboundTileRarity = 'normal' | 'golden' | 'prism';
export type MeowboundWaveKind = 'normal' | 'trial' | 'boss';

export interface MeowboundGateSpec {
  id: string;
  label: string;
  level: CefrLevel | 'B2' | 'C1' | 'C2';
  requiredMasteryModes: number;
  requiresBossWin: boolean;
}

export const MEOWBOUND_CEFR_GATES: readonly MeowboundGateSpec[] = [
  { id: 'plaza-a1', label: 'Plaza', level: 'A1', requiredMasteryModes: 3, requiresBossWin: true },
  { id: 'cafe-a2', label: 'Cafe', level: 'A2', requiredMasteryModes: 3, requiresBossWin: true },
  { id: 'park-b1', label: 'Park', level: 'B1', requiredMasteryModes: 3, requiresBossWin: true },
  { id: 'ruin-b2', label: 'Ruin', level: 'B2', requiredMasteryModes: 3, requiresBossWin: true },
  { id: 'archipelago-c1', label: 'Archipelago', level: 'C1', requiredMasteryModes: 3, requiresBossWin: true },
  { id: 'legend-c2', label: 'Legend', level: 'C2', requiredMasteryModes: 3, requiresBossWin: true },
] as const;

export interface MeowboundMetaShopItem {
  id: string;
  label: string;
  kind: 'cosmetic' | 'garden-slot' | 'daily-nudge';
  currency: 'purrstone' | 'star-shards';
  cost: number;
}

/** Spendable purely with earned Purrstone / Star Shards — never spins, grammar, lessons, or power. */
export const MEOWBOUND_META_SHOP: readonly MeowboundMetaShopItem[] = [
  { id: 'board-mint-moss', label: 'Mint Moss Frame', kind: 'cosmetic', currency: 'purrstone', cost: 15 },
  { id: 'board-starlight', label: 'Starlight Border', kind: 'cosmetic', currency: 'star-shards', cost: 10 },
  { id: 'garden-extra-slot', label: 'Garden Slot +1', kind: 'garden-slot', currency: 'purrstone', cost: 25 },
  { id: 'nudge-daily-plus', label: 'Daily Nudge +1', kind: 'daily-nudge', currency: 'star-shards', cost: 8 },
] as const;

export interface MeowboundWeightRow {
  family: MeowboundWordFamily;
  baseWeight: number;
  label: string;
  accentClass: string;
  chipHex: string;
}

/** Single source of truth for BOTH RNG draws and Odds Book percentages. */
export const MEOWBOUND_FAMILY_WEIGHTS: readonly MeowboundWeightRow[] = [
  { family: 'prepositions', baseWeight: 26, label: 'Space', accentClass: 'border-emerald-300 dark:border-emerald-500/45 bg-emerald-50 dark:bg-[#122621] text-emerald-900 dark:text-emerald-200', chipHex: '#10b981' },
  { family: 'motion', baseWeight: 22, label: 'Motion', accentClass: 'border-sky-300 dark:border-sky-500/45 bg-sky-50 dark:bg-[#122434] text-sky-900 dark:text-sky-200', chipHex: '#0ea5e9' },
  { family: 'verbs', baseWeight: 20, label: 'Verbs', accentClass: 'border-amber-300 dark:border-amber-500/45 bg-amber-50 dark:bg-[#241e13] text-amber-900 dark:text-amber-200', chipHex: '#f59e0b' },
  { family: 'daily', baseWeight: 16, label: 'Daily', accentClass: 'border-teal-300 dark:border-teal-500/45 bg-teal-50 dark:bg-[#122726] text-teal-900 dark:text-teal-200', chipHex: '#14b8a6' },
  { family: 'idioms', baseWeight: 10, label: 'Idioms', accentClass: 'border-violet-300 dark:border-violet-500/45 bg-violet-50 dark:bg-[#211936] text-violet-900 dark:text-violet-200', chipHex: '#8b5cf6' },
  { family: 'logic', baseWeight: 6, label: 'Logic', accentClass: 'border-rose-300 dark:border-rose-500/45 bg-rose-50 dark:bg-[#2a1920] text-rose-900 dark:text-rose-200', chipHex: '#f43f5e' },
] as const;

export const MEOWBOUND_SRS_MULTIPLIERS: Record<MeowboundSrsBucket, number> = {
  overdue: 1.8,
  learning: 1.25,
  new: 0.75,
};

export const WINNING_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export interface MeowboundTile {
  cellIndex: number;
  cardId: string;
  word: string;
  meaning: string;
  level: CefrLevel;
  family: MeowboundWordFamily;
  srsBucket: MeowboundSrsBucket;
  rarity: MeowboundTileRarity;
  locked: boolean;
  masteryLevel: number; // 1..5
  promotionBranch: MeowboundPromotionBranch;
  imprints: {
    spoken: boolean;
    written: boolean;
    dialogue: boolean;
  };
}

export interface MeowboundLineMatch {
  line: readonly [number, number, number];
  family: MeowboundWordFamily;
  tileIndices: number[];
  leadWord: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  spokenBonusEligible: boolean;
}

export interface MeowboundSpinOutcome {
  spinId: string;
  requestId: string;
  spinNumber: number;
  seedUsed: number;
  tiles: MeowboundTile[];
  matchedLine: MeowboundLineMatch | null;
  pityTriggered: boolean;
  tutorialScripted: boolean;
  jackpotCosmetic: boolean;
}

export interface MeowboundOddsEntry {
  family: MeowboundWordFamily;
  label: string;
  effectiveWeight: number;
  probabilityPercent: number;
  lineChancePercent: number;
}

export interface MeowboundRunState {
  userId: string;
  dateIso: string;
  runIndex: number;
  seed: number;
  level: CefrLevel;
  wave: number;
  waveKind: MeowboundWaveKind;
  spinsRemaining: number;
  totalSpinsUsed: number;
  earnedSpinBank: number;
  correctStreakNoHint: number;
  consecutiveMisses: number;
  pityGuaranteedNext: boolean;
  nudgeUsedThisWave: boolean;
  blastUsesThisRun: number;
  purrstoneEarned: number;
  starShardsEarned: number;
  allyPower: number;
  missedWords: string[];
  solvedWords: string[];
  lockedCardIds: string[];
  absorbLevels: Record<string, number>;
  promotionChoices: Record<string, MeowboundPromotionBranch>;
  currentSpin: MeowboundSpinOutcome | null;
  pendingAnswerRequired: boolean;
  eliminatedOptions: string[];
  runStatus: 'active' | 'won' | 'lost';
  spinCache: Record<string, MeowboundSpinOutcome>;
  lastSpinId: string | null;
}

export function hashMeowboundSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Deterministic Mulberry32 PRNG — never touches Math.random(). */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolveWaveKind(wave: number): MeowboundWaveKind {
  if (wave >= MEOWBOUND_BOSS_WAVE) return 'boss';
  if (wave === MEOWBOUND_TRIAL_WAVE) return 'trial';
  return 'normal';
}

export function classifyCardFamily(card: VocabCardSummary): MeowboundWordFamily {
  const tags = card.reviewTags.join(' ').toLowerCase();
  const word = card.word.toLowerCase();
  if (tags.includes('preposition') || tags.includes('in-on-at') || tags.includes('position')) {
    return 'prepositions';
  }
  if (tags.includes('movement') || word.includes('through') || word.includes('past')) {
    return 'motion';
  }
  if (tags.includes('idiom') || tags.includes('phrasal')) {
    return 'idioms';
  }
  if (tags.includes('logic') || tags.includes('contrast') || tags.includes('grammar')) {
    return 'logic';
  }
  if (tags.includes('daily') || tags.includes('cafe') || tags.includes('home')) {
    return 'daily';
  }
  return 'verbs';
}

export function resolveCardRarity(imprints: {
  spoken: boolean;
  written: boolean;
  dialogue: boolean;
}, masteryLevel: number): MeowboundTileRarity {
  if (masteryLevel >= 5 && imprints.spoken && imprints.written && imprints.dialogue) {
    return 'prism';
  }
  if (imprints.spoken && imprints.written && imprints.dialogue) {
    return 'golden';
  }
  return 'normal';
}

export function computeMeowboundOddsBook(
  srsMix: Record<MeowboundSrsBucket, number> = { overdue: 0.35, learning: 0.4, new: 0.25 }
): {
  entries: MeowboundOddsEntry[];
  jackpotNineInRowPercent: number;
} {
  const avgSrsFactor =
    srsMix.overdue * MEOWBOUND_SRS_MULTIPLIERS.overdue +
    srsMix.learning * MEOWBOUND_SRS_MULTIPLIERS.learning +
    srsMix.new * MEOWBOUND_SRS_MULTIPLIERS.new;

  const weighted = MEOWBOUND_FAMILY_WEIGHTS.map((row) => ({
    row,
    eff: Number((row.baseWeight * avgSrsFactor).toFixed(4)),
  }));
  const totalEff = weighted.reduce((acc, item) => acc + item.eff, 0);

  let jackpotProb = 0;
  const entries: MeowboundOddsEntry[] = weighted.map(({ row, eff }) => {
    const p = totalEff > 0 ? eff / totalEff : 0;
    jackpotProb += Math.pow(p, MEOWBOUND_CELL_COUNT);
    // Approximate chance of >= 1 horizontal/vertical/diagonal 3-in-a-row for this family
    const singleLine = Math.pow(p, 3);
    const anyLine = 1 - Math.pow(1 - singleLine, WINNING_LINES.length);
    return {
      family: row.family,
      label: row.label,
      effectiveWeight: eff,
      probabilityPercent: Number((p * 100).toFixed(1)),
      lineChancePercent: Number((anyLine * 100).toFixed(2)),
    };
  });

  return {
    entries,
    jackpotNineInRowPercent: Number((jackpotProb * 100).toFixed(6)),
  };
}

export function buildDeckForLevel(level: CefrLevel): VocabCardSummary[] {
  const allowed: CefrLevel[] =
    level === 'A1' ? ['A1'] : level === 'A2' ? ['A1', 'A2'] : ['A1', 'A2', 'B1'];
  const filtered = VOCAB_CARD_SUMMARIES.filter((c) => allowed.includes(c.level));
  return filtered.length >= 6 ? filtered : VOCAB_CARD_SUMMARIES.slice(0, 12);
}

export function createInitialMeowboundRun(params: {
  userId: string;
  dateIso: string;
  runIndex?: number;
  level?: CefrLevel;
  startingSpinBank?: number;
  lockedCardIds?: string[];
  absorbLevels?: Record<string, number>;
  promotionChoices?: Record<string, MeowboundPromotionBranch>;
}): MeowboundRunState {
  const runIndex = Math.max(0, Math.floor(params.runIndex ?? 0));
  const level = params.level ?? 'A1';
  const seed = hashMeowboundSeed(`${params.userId}:${params.dateIso}:${runIndex}`);
  return {
    userId: params.userId,
    dateIso: params.dateIso,
    runIndex,
    seed,
    level,
    wave: 1,
    waveKind: 'normal',
    spinsRemaining: MEOWBOUND_SPINS_PER_WAVE,
    totalSpinsUsed: 0,
    earnedSpinBank: Math.max(1, Math.floor(params.startingSpinBank ?? 3)),
    correctStreakNoHint: 0,
    consecutiveMisses: 0,
    pityGuaranteedNext: false,
    nudgeUsedThisWave: false,
    blastUsesThisRun: 0,
    purrstoneEarned: 0,
    starShardsEarned: 0,
    allyPower: 0,
    missedWords: [],
    solvedWords: [],
    lockedCardIds: [...(params.lockedCardIds ?? [])],
    absorbLevels: { ...(params.absorbLevels ?? {}) },
    promotionChoices: { ...(params.promotionChoices ?? {}) },
    currentSpin: null,
    pendingAnswerRequired: false,
    eliminatedOptions: [],
    runStatus: 'active',
    spinCache: {},
    lastSpinId: null,
  };
}

/**
 * Constant lesson spin economy: 1 spin = 3 correct answers without hints.
 * Price NEVER rises inside a run and NEVER charges RUB or USDC.
 */
export function recordLessonCorrectNoHint(
  state: MeowboundRunState,
  count: number = 1
): { nextState: MeowboundRunState; spinsEarned: number } {
  const safeCount = Math.max(0, Math.floor(count));
  const total = state.correctStreakNoHint + safeCount;
  const spinsEarned = Math.floor(total / MEOWBOUND_CORRECT_PER_SPIN);
  const remainder = total % MEOWBOUND_CORRECT_PER_SPIN;
  return {
    spinsEarned,
    nextState: {
      ...state,
      correctStreakNoHint: remainder,
      earnedSpinBank: state.earnedSpinBank + spinsEarned,
    },
  };
}

function pickWeightedFamily(
  rng: () => number,
  bucket: MeowboundSrsBucket
): MeowboundWordFamily {
  const mult = MEOWBOUND_SRS_MULTIPLIERS[bucket];
  const weights = MEOWBOUND_FAMILY_WEIGHTS.map((r) => r.baseWeight * mult);
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = rng() * total;
  for (let i = 0; i < MEOWBOUND_FAMILY_WEIGHTS.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return MEOWBOUND_FAMILY_WEIGHTS[i].family;
  }
  return MEOWBOUND_FAMILY_WEIGHTS[0].family;
}

function buildLineChallenge(
  tiles: MeowboundTile[],
  line: readonly [number, number, number],
  deck: VocabCardSummary[],
  rng: () => number,
  waveKind: MeowboundWaveKind
): MeowboundLineMatch {
  const lead = tiles[line[0]];
  const distractors = deck
    .filter((c) => c.id !== lead.cardId)
    .slice(0, 12);

  const optionsSet = new Set<string>([lead.meaning]);
  let guard = 0;
  while (optionsSet.size < 4 && distractors.length > 0 && guard < 30) {
    const idx = Math.floor(rng() * distractors.length);
    optionsSet.add(distractors[idx].meaning);
    guard += 1;
  }
  const options = Array.from(optionsSet);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  const promptPrefix =
    waveKind === 'boss'
      ? `Boss Dialogue: Use "${lead.word}" correctly.`
      : waveKind === 'trial'
        ? `Trial (No Hints): Choose the meaning of "${lead.word}".`
        : `Match the meaning of "${lead.word}".`;

  return {
    line,
    family: lead.family,
    tileIndices: [...line],
    leadWord: lead.word,
    prompt: promptPrefix,
    options,
    correctAnswer: lead.meaning,
    spokenBonusEligible: true,
  };
}

function findMatchedLine(tiles: MeowboundTile[]): readonly [number, number, number] | null {
  for (const line of WINNING_LINES) {
    const f0 = tiles[line[0]].family;
    if (tiles[line[1]].family === f0 && tiles[line[2]].family === f0) {
      return line;
    }
  }
  return null;
}

/**
 * Deterministic, idempotent spin resolver.
 * Calling again with the same `requestId` returns the EXACT cached outcome
 * and does NOT consume another spin.
 */
export function resolveMeowboundSpin(
  state: MeowboundRunState,
  requestId: string
): {
  nextState: MeowboundRunState;
  outcome: MeowboundSpinOutcome;
  replayed: boolean;
  error?: string;
} {
  const cleanReq = requestId.trim().slice(0, 64);
  if (!cleanReq) {
    throw new Error('requestId is required for idempotent spin resolution.');
  }
  if (state.spinCache[cleanReq]) {
    return {
      nextState: state,
      outcome: state.spinCache[cleanReq],
      replayed: true,
    };
  }
  if (state.runStatus !== 'active') {
    return {
      nextState: state,
      outcome: state.currentSpin!,
      replayed: false,
      error: 'Run is already finished.',
    };
  }
  if (state.spinsRemaining <= 0) {
    return {
      nextState: state,
      outcome: state.currentSpin!,
      replayed: false,
      error: 'No spins remaining in this wave.',
    };
  }

  const nextSpinNumber = state.totalSpinsUsed + 1;
  const spinSeed = hashMeowboundSeed(`${state.seed}:${nextSpinNumber}:${cleanReq}`);
  const rng = createSeededRng(spinSeed);
  const deck = buildDeckForLevel(state.level);
  const lockedSet = new Set(state.lockedCardIds);

  const tutorialScripted = nextSpinNumber <= MEOWBOUND_TUTORIAL_SCRIPTED_SPINS;
  const pityTriggered =
    !tutorialScripted &&
    (state.pityGuaranteedNext || state.consecutiveMisses >= MEOWBOUND_PITY_MISS_THRESHOLD);

  const tiles: MeowboundTile[] = [];
  for (let i = 0; i < MEOWBOUND_CELL_COUNT; i++) {
    const card = deck[Math.floor(rng() * deck.length)];
    const bucket: MeowboundSrsBucket =
      i % 3 === 0 ? 'overdue' : i % 3 === 1 ? 'learning' : 'new';
    const family = pickWeightedFamily(rng, bucket);
    const masteryLevel = Math.max(1, Math.min(5, state.absorbLevels[card.id] ?? 1));
    const imprints = {
      spoken: masteryLevel >= 2,
      written: masteryLevel >= 3,
      dialogue: masteryLevel >= 4,
    };
    tiles.push({
      cellIndex: i,
      cardId: card.id,
      word: card.word,
      meaning: card.meaning,
      level: card.level,
      family,
      srsBucket: bucket,
      rarity: resolveCardRarity(imprints, masteryLevel),
      locked: lockedSet.has(card.id),
      masteryLevel,
      promotionBranch: state.promotionChoices[card.id] ?? 'literal',
      imprints,
    });
  }

  // Enforce tutorial success (first 2 spins) and mandatory pity line after 2 misses
  let forcedLine: readonly [number, number, number] | null = null;
  if (tutorialScripted || pityTriggered) {
    forcedLine = [3, 4, 5]; // Center horizontal row — easiest to read on 390px mobile
    const safeFamily: MeowboundWordFamily = 'prepositions';
    for (const idx of forcedLine) {
      tiles[idx] = {
        ...tiles[idx],
        family: safeFamily,
      };
    }
  }

  const matched = forcedLine ?? findMatchedLine(tiles);
  const jackpotCosmetic = tiles.every((t) => t.family === tiles[0].family);
  const spinId = `mb-spin-${spinSeed.toString(16)}-${nextSpinNumber}`;
  const matchedLine = matched
    ? buildLineChallenge(tiles, matched, deck, rng, state.waveKind)
    : null;

  const outcome: MeowboundSpinOutcome = {
    spinId,
    requestId: cleanReq,
    spinNumber: nextSpinNumber,
    seedUsed: spinSeed,
    tiles,
    matchedLine,
    pityTriggered,
    tutorialScripted,
    jackpotCosmetic,
  };

  const nextConsecutiveMisses = matchedLine ? 0 : state.consecutiveMisses + 1;
  const nextPityGuaranteed = nextConsecutiveMisses >= MEOWBOUND_PITY_MISS_THRESHOLD;

  const nextState: MeowboundRunState = {
    ...state,
    spinsRemaining: state.spinsRemaining - 1,
    totalSpinsUsed: nextSpinNumber,
    consecutiveMisses: nextConsecutiveMisses,
    pityGuaranteedNext: nextPityGuaranteed,
    currentSpin: outcome,
    pendingAnswerRequired: Boolean(matchedLine),
    eliminatedOptions: [],
    lastSpinId: spinId,
    spinCache: {
      ...state.spinCache,
      [cleanReq]: outcome,
    },
  };

  return {
    nextState,
    outcome,
    replayed: false,
  };
}

/**
 * Nudge: usable once per wave after the first spin. Shifts the middle column
 * vertically to improve alignment without revealing the quiz answer.
 */
export function applyMeowboundNudge(state: MeowboundRunState): {
  nextState: MeowboundRunState;
  ok: boolean;
  reason?: string;
} {
  if (!state.currentSpin || state.totalSpinsUsed < 1) {
    return { nextState: state, ok: false, reason: 'Spin once before nudging.' };
  }
  if (state.nudgeUsedThisWave) {
    return { nextState: state, ok: false, reason: 'Nudge already used this wave.' };
  }

  const nextTiles = [...state.currentSpin.tiles];
  const temp = nextTiles[1];
  nextTiles[1] = nextTiles[4];
  nextTiles[4] = nextTiles[7];
  nextTiles[7] = temp;
  const reindexed = nextTiles.map((tile, idx) => ({ ...tile, cellIndex: idx }));
  const matched = findMatchedLine(reindexed);
  const deck = buildDeckForLevel(state.level);
  const rng = createSeededRng(hashMeowboundSeed(`${state.currentSpin.seedUsed}:nudge`));

  return {
    ok: true,
    nextState: {
      ...state,
      nudgeUsedThisWave: true,
      currentSpin: {
        ...state.currentSpin,
        tiles: reindexed,
        matchedLine: matched
          ? buildLineChallenge(reindexed, matched, deck, rng, state.waveKind)
          : state.currentSpin.matchedLine,
      },
      pendingAnswerRequired: Boolean(matched || state.currentSpin.matchedLine),
    },
  };
}

/** Blast: removes 2 wrong distractors (paid ONLY with earned lesson coins). */
export function applyMeowboundBlast(state: MeowboundRunState): {
  nextState: MeowboundRunState;
  eliminated: string[];
  costCoins: number;
} {
  const line = state.currentSpin?.matchedLine;
  if (!line) {
    return { nextState: state, eliminated: [], costCoins: 0 };
  }
  const wrong = line.options.filter(
    (opt) => opt !== line.correctAnswer && !state.eliminatedOptions.includes(opt)
  );
  const removed = wrong.slice(0, 2);
  if (removed.length === 0) {
    return { nextState: state, eliminated: [], costCoins: 0 };
  }
  return {
    costCoins: MEOWBOUND_BLAST_COST_COINS,
    eliminated: removed,
    nextState: {
      ...state,
      blastUsesThisRun: state.blastUsesThisRun + 1,
      eliminatedOptions: [...state.eliminatedOptions, ...removed],
    },
  };
}

/** Absorb duplicates into main word mastery (1..5), respecting locked words. */
export function absorbMeowboundWord(
  state: MeowboundRunState,
  cardId: string
): { nextState: MeowboundRunState; absorbed: boolean; masteryLevel: number; reason?: string } {
  if (state.lockedCardIds.includes(cardId)) {
    return {
      nextState: state,
      absorbed: false,
      masteryLevel: state.absorbLevels[cardId] ?? 1,
      reason: 'Word is locked.',
    };
  }
  const prev = Math.max(1, state.absorbLevels[cardId] ?? 1);
  const next = Math.min(5, prev + 1);
  return {
    absorbed: next > prev,
    masteryLevel: next,
    nextState: {
      ...state,
      absorbLevels: {
        ...state.absorbLevels,
        [cardId]: next,
      },
      starShardsEarned: state.starShardsEarned + (next > prev ? 2 : 0),
    },
  };
}

export function toggleMeowboundWordLock(
  state: MeowboundRunState,
  cardId: string
): MeowboundRunState {
  const exists = state.lockedCardIds.includes(cardId);
  return {
    ...state,
    lockedCardIds: exists
      ? state.lockedCardIds.filter((id) => id !== cardId)
      : [...state.lockedCardIds, cardId],
  };
}

export function chooseMeowboundPromotion(
  state: MeowboundRunState,
  cardId: string,
  branch: MeowboundPromotionBranch
): MeowboundRunState {
  return {
    ...state,
    promotionChoices: {
      ...state.promotionChoices,
      [cardId]: branch,
    },
  };
}

/**
 * Resolves the quiz/voice answer for the active matched line.
 * Spoken phrases grant stronger ally boost than plain text choices.
 * Losing a Trial (wave 5) or Boss (wave 10) NEVER wipes learned words or meta currency.
 */
export function submitMeowboundLineAnswer(
  state: MeowboundRunState,
  answer: string,
  mode: 'text' | 'spoken' = 'text'
): {
  nextState: MeowboundRunState;
  correct: boolean;
  purrstoneAwarded: number;
  starShardsAwarded: number;
} {
  const line = state.currentSpin?.matchedLine;
  if (!line) {
    return { nextState: state, correct: false, purrstoneAwarded: 0, starShardsAwarded: 0 };
  }

  const normalizedAns = answer.trim().toLowerCase();
  const normalizedCorrect = line.correctAnswer.trim().toLowerCase();
  const correct = normalizedAns === normalizedCorrect;

  const purrstoneAwarded = correct ? (mode === 'spoken' ? 8 : 5) : 1; // Consolation meta shard on loss/miss
  const starShardsAwarded = correct ? (mode === 'spoken' ? 4 : 2) : 0;

  const nextSolved = correct
    ? Array.from(new Set([...state.solvedWords, line.leadWord]))
    : state.solvedWords;
  const nextMissed = correct
    ? state.missedWords
    : Array.from(new Set([...state.missedWords, line.leadWord]));

  let nextWave = state.wave;
  let nextSpinsRemaining = state.spinsRemaining;
  let nextNudgeUsed = state.nudgeUsedThisWave;
  let runStatus: MeowboundRunState['runStatus'] = state.runStatus;

  if (correct) {
    if (state.wave >= MEOWBOUND_TOTAL_WAVES) {
      runStatus = 'won';
    } else {
      nextWave = state.wave + 1;
      nextSpinsRemaining = MEOWBOUND_SPINS_PER_WAVE;
      nextNudgeUsed = false;
    }
  } else if (state.spinsRemaining <= 0) {
    runStatus = 'lost';
  }

  return {
    correct,
    purrstoneAwarded,
    starShardsAwarded,
    nextState: {
      ...state,
      wave: nextWave,
      waveKind: resolveWaveKind(nextWave),
      spinsRemaining: nextSpinsRemaining,
      nudgeUsedThisWave: nextNudgeUsed,
      allyPower: state.allyPower + (correct ? (mode === 'spoken' ? 2 : 1) : 0),
      purrstoneEarned: state.purrstoneEarned + purrstoneAwarded,
      starShardsEarned: state.starShardsEarned + starShardsAwarded,
      solvedWords: nextSolved,
      missedWords: nextMissed,
      pendingAnswerRequired: false,
      eliminatedOptions: [],
      runStatus,
    },
  };
}
