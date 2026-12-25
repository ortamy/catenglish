import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { GRAND_WORLD_DISTRICTS, GrandWorldDistrictId } from './catTownWorld';
import { GRAND_WORLD_QUESTS } from './grandWorldQuests';
import type { HydratedVocabCard } from './vocabDeckEngine';
import type {
  CefrLevel,
  Lesson,
  LessonCategory,
  VocabMemoryAnchor,
} from '../types/learning';

export type WorldBridgeKind = 'town' | 'cinema' | 'detective';

export interface WorldBridgeTarget {
  kind: WorldBridgeKind;
  id: string;
  label: string;
  title: string;
  subtitle: string;
  levelLabel: string;
  districtId?: GrandWorldDistrictId;
  questId?: string;
  showId?: string;
  episodeId?: string;
  caseId?: string;
}

const DISTRICT_BY_CATEGORY: Record<LessonCategory, GrandWorldDistrictId> = {
  prepositions: 'fountain-plaza',
  'pronouns-verbs': 'fountain-plaza',
  'verbs-perspective': 'cat-cafe',
  perception: 'sunny-cove',
  'phrasal-verbs': 'harbor-market',
  grammar: 'library-clocktower',
  'sentence-structure': 'library-clocktower',
  vocabulary: 'pine-peaks',
  fluency: 'sunny-park',
};

const CINEMA_LEVEL_PREFERENCE: Record<CefrLevel, string[]> = {
  A1: ['bird-outside-window', 'missing-fish-mystery'],
  A2: ['missing-fish-mystery', 'whiskers-corner-bookshop'],
  B1: ['two-sofas-one-purr', 'whiskers-corner-bookshop'],
  B2: ['professor-tiny-box-lab', 'pedestal-of-passive-fame'],
  C1: ['the-lighthouse-symposium', 'pedestal-of-passive-fame'],
  C2: ['the-lighthouse-symposium', 'pedestal-of-passive-fame'],
};

const DETECTIVE_BY_LEVEL: Record<CefrLevel, string[]> = {
  A1: ['wd-unhappy', 'wd-brush'],
  A2: ['wd-unhappy', 'wd-reread', 'wd-brush'],
  B1: ['wd-run', 'wd-misjudge', 'wd-friendship'],
  B2: ['wd-curiosity', 'wd-unpredictable'],
  C1: ['wd-ostensibly', 'wd-unpredictable'],
  C2: ['wd-mitigate', 'wd-ostensibly'],
};

function matchesShowTopic(lesson: Lesson, showText: string): number {
  const hay = showText.toLowerCase();
  let score = 0;
  for (const tag of lesson.reviewTags) {
    const clean = tag.replace(/-/g, ' ').toLowerCase();
    if (hay.includes(clean)) score += 3;
  }
  const titleWords = lesson.title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
  for (const w of titleWords) {
    if (hay.includes(w)) score += 2;
  }
  return score;
}

export function getWorldBridgesForLesson(lesson: Lesson): WorldBridgeTarget[] {
  const bridges: WorldBridgeTarget[] = [];

  // 1. Meowland Quest / District bridge (exact quest lessonId first, then category/level fit)
  const exactQuest = GRAND_WORLD_QUESTS.find((q) => q.lessonId === lesson.id);
  const levelQuest =
    exactQuest ?? GRAND_WORLD_QUESTS.find((q) => q.level === lesson.estimatedLevel);

  if (exactQuest) {
    const firstStep = exactQuest.steps[0];
    const district =
      GRAND_WORLD_DISTRICTS.find((d) => d.id === firstStep?.districtId) ??
      GRAND_WORLD_DISTRICTS[0];
    bridges.push({
      kind: 'town',
      id: `bridge-town-${exactQuest.id}`,
      label: 'Meowland Quest',
      title: exactQuest.title,
      subtitle: `${district.title} · +${exactQuest.xpReward} XP quest`,
      levelLabel: exactQuest.level,
      districtId: district.id,
      questId: exactQuest.id,
    });
  } else {
    const fallbackDistrictId =
      DISTRICT_BY_CATEGORY[lesson.category] ??
      levelQuest?.steps[0]?.districtId ??
      'fountain-plaza';
    const district =
      GRAND_WORLD_DISTRICTS.find((d) => d.id === fallbackDistrictId) ??
      GRAND_WORLD_DISTRICTS[0];
    bridges.push({
      kind: 'town',
      id: `bridge-town-${district.id}-${lesson.id}`,
      label: 'Meowland District',
      title: `Practice in ${district.title}`,
      subtitle: levelQuest
        ? `${levelQuest.level} quest: ${levelQuest.title}`
        : district.subtitle,
      levelLabel: lesson.estimatedLevel,
      districtId: district.id,
      questId: levelQuest?.id,
    });
  }

  // 2. Meowscreeny Show / Episode bridge
  const preferredShowIds = CINEMA_LEVEL_PREFERENCE[lesson.estimatedLevel] ?? ['missing-fish-mystery'];
  const scoredShows = [...CAT_CINEMA_SHOWS].sort((a, b) => {
    const aText = `${a.title} ${a.synopsis} ${a.featuredWords.join(' ')}`;
    const bText = `${b.title} ${b.synopsis} ${b.featuredWords.join(' ')}`;
    const aPref = preferredShowIds.includes(a.id) ? 4 : 0;
    const bPref = preferredShowIds.includes(b.id) ? 4 : 0;
    return bPref + matchesShowTopic(lesson, bText) - (aPref + matchesShowTopic(lesson, aText));
  });
  const topShow = scoredShows[0] ?? CAT_CINEMA_SHOWS[0];
  const topEpisode = topShow.episodes[0];
  bridges.push({
    kind: 'cinema',
    id: `bridge-cinema-${topShow.id}`,
    label: 'Meowscreeny Episode',
    title: topShow.title,
    subtitle: `${topEpisode?.title ?? 'Episode 1'} · +25 XP`,
    levelLabel: topShow.level,
    showId: topShow.id,
    episodeId: topEpisode?.id,
  });

  // 3. Sleuthpawy Detective Case bridge
  const preferredCaseIds = DETECTIVE_BY_LEVEL[lesson.estimatedLevel] ?? ['wd-unhappy'];
  const exactTagCase = WORD_DETECTIVE_CASES.find((c) =>
    lesson.reviewTags.some((tag) => tag.toLowerCase().includes(c.word.toLowerCase()))
  );
  const matchedCase =
    exactTagCase ??
    WORD_DETECTIVE_CASES.find((c) => preferredCaseIds.includes(c.id)) ??
    WORD_DETECTIVE_CASES[0];

  bridges.push({
    kind: 'detective',
    id: `bridge-detective-${matchedCase.id}`,
    label: 'Meowsleuth Case',
    title: `Inspect "${matchedCase.word}"`,
    subtitle: matchedCase.clueStrategyLabel,
    levelLabel: matchedCase.level,
    caseId: matchedCase.id,
  });

  return bridges;
}

export function getLessonBridgeForCinemaShow(
  showId: string,
  lessons: Lesson[]
): Lesson | null {
  const show = CAT_CINEMA_SHOWS.find((s) => s.id === showId);
  if (!show || lessons.length === 0) return null;

  const targetLevel: CefrLevel = show.level === 'Kids' ? 'A1' : show.level;
  const preferredLessonIds: Record<string, string> = {
    'bird-outside-window': 'see-watch',
    'missing-fish-mystery': 'in-on-at',
    'whiskers-corner-bookshop': 'bored-boring',
    'two-sofas-one-purr': 'bring-take',
    'professor-tiny-box-lab': 'b2-modal-perfects-blueprint',
    'pedestal-of-passive-fame': 'b1-passive-voice-blueprint',
    'the-lighthouse-symposium': 'c1-register-hedging',
  };

  const exactId = preferredLessonIds[showId];
  if (exactId) {
    const found = lessons.find((l) => l.id === exactId);
    if (found) return found;
  }

  return (
    lessons.find((l) => l.estimatedLevel === targetLevel) ?? lessons[0]
  );
}

export function getLessonBridgeForDetectiveCase(
  caseItem: { id: string; level: CefrLevel; word: string },
  lessons: Lesson[]
): Lesson | null {
  if (lessons.length === 0) return null;
  const exactMap: Record<string, string> = {
    'wd-unhappy': 'word-parts-noun-suffixes',
    'wd-reread': 'word-parts-noun-suffixes',
    'wd-brush': 'build-a-sentence',
    'wd-run': 'do-make',
    'wd-misjudge': 'word-parts-noun-suffixes',
    'wd-curiosity': 'word-parts-noun-suffixes',
    'wd-friendship': 'word-parts-noun-suffixes',
    'wd-unpredictable': 'word-parts-noun-suffixes',
    'wd-ostensibly': 'c1-register-hedging',
    'wd-mitigate': 'c2-precision-mastery',
  };
  const targetId = exactMap[caseItem.id];
  if (targetId) {
    const found = lessons.find((l) => l.id === targetId);
    if (found) return found;
  }
  return lessons.find((l) => l.estimatedLevel === caseItem.level) ?? lessons[0];
}

export function getBridgeTargetFromMemoryAnchor(
  anchor: VocabMemoryAnchor | undefined
): WorldBridgeTarget | null {
  if (!anchor) return null;
  if (anchor.originMode === 'cinema' && anchor.showId) {
    const show = CAT_CINEMA_SHOWS.find((s) => s.id === anchor.showId);
    return {
      kind: 'cinema',
      id: `anchor-cinema-${anchor.showId}`,
      label: 'Rewatch Scene',
      title: show?.title ?? anchor.originLabel,
      subtitle: anchor.originDetail ?? 'Meowscreeny Episode',
      levelLabel: show?.level ?? 'A2',
      showId: anchor.showId,
      episodeId: anchor.episodeId,
    };
  }
  if (anchor.originMode === 'town' && anchor.districtId) {
    const district = GRAND_WORLD_DISTRICTS.find((d) => d.id === anchor.districtId);
    return {
      kind: 'town',
      id: `anchor-town-${anchor.districtId}`,
      label: 'Visit in Meowland',
      title: district?.title ?? anchor.originLabel,
      subtitle: anchor.originDetail ?? 'Grand Open World',
      levelLabel: 'A1–C2',
      districtId: anchor.districtId as GrandWorldDistrictId,
    };
  }
  if (anchor.originMode === 'detective' && anchor.caseId) {
    return {
      kind: 'detective',
      id: `anchor-detective-${anchor.caseId}`,
      label: 'Reopen Case',
      title: anchor.originLabel,
      subtitle: anchor.originDetail ?? 'Meowsleuth',
      levelLabel: 'A2–C2',
      caseId: anchor.caseId,
    };
  }
  return null;
}

export interface LessonBridgeMeta {
  id: string;
  title: string;
  estimatedLevel: CefrLevel;
}

const BRIDGE_LESSON_META_BY_ID: Record<string, LessonBridgeMeta> = {
  'build-a-sentence': { id: 'build-a-sentence', title: 'Build a Sentence', estimatedLevel: 'A1' },
  'in-on-at': { id: 'in-on-at', title: 'In / On / At', estimatedLevel: 'A1' },
  'see-watch': { id: 'see-watch', title: 'See vs. Watch', estimatedLevel: 'A1' },
  'do-make': { id: 'do-make', title: 'Do vs. Make', estimatedLevel: 'A2' },
  'bring-take': { id: 'bring-take', title: 'Bring vs. Take', estimatedLevel: 'A2' },
  'bored-boring': { id: 'bored-boring', title: 'Bored vs. Boring', estimatedLevel: 'B1' },
  'word-parts-noun-suffixes': {
    id: 'word-parts-noun-suffixes',
    title: 'Word Parts & Noun Suffixes',
    estimatedLevel: 'B1',
  },
  'b1-passive-voice-blueprint': {
    id: 'b1-passive-voice-blueprint',
    title: 'Passive Voice: Agent vs. Receiver Spotlight',
    estimatedLevel: 'B1',
  },
  'b2-modal-perfects-blueprint': {
    id: 'b2-modal-perfects-blueprint',
    title: 'Modal Perfects: Past Possibility & Regret',
    estimatedLevel: 'B2',
  },
  'c1-register-hedging': {
    id: 'c1-register-hedging',
    title: 'Register & Diplomatic Hedging',
    estimatedLevel: 'C1',
  },
  'c2-precision-mastery': {
    id: 'c2-precision-mastery',
    title: 'Lexical Precision & Nuance Mastery',
    estimatedLevel: 'C2',
  },
};

const CINEMA_PREFERRED_LESSON_IDS: Record<string, string> = {
  'bird-outside-window': 'see-watch',
  'missing-fish-mystery': 'in-on-at',
  'whiskers-corner-bookshop': 'bored-boring',
  'two-sofas-one-purr': 'bring-take',
  'professor-tiny-box-lab': 'b2-modal-perfects-blueprint',
  'pedestal-of-passive-fame': 'b1-passive-voice-blueprint',
  'the-lighthouse-symposium': 'c1-register-hedging',
};

const DETECTIVE_EXACT_LESSON_IDS: Record<string, string> = {
  'wd-unhappy': 'word-parts-noun-suffixes',
  'wd-reread': 'word-parts-noun-suffixes',
  'wd-brush': 'build-a-sentence',
  'wd-run': 'do-make',
  'wd-misjudge': 'word-parts-noun-suffixes',
  'wd-curiosity': 'word-parts-noun-suffixes',
  'wd-friendship': 'word-parts-noun-suffixes',
  'wd-unpredictable': 'word-parts-noun-suffixes',
  'wd-ostensibly': 'c1-register-hedging',
  'wd-mitigate': 'c2-precision-mastery',
};

export function getLessonBridgeMetaForCinemaShow(
  showId: string
): LessonBridgeMeta | null {
  const show = CAT_CINEMA_SHOWS.find((s) => s.id === showId);
  if (!show) return null;
  const exactId = CINEMA_PREFERRED_LESSON_IDS[showId];
  if (exactId && BRIDGE_LESSON_META_BY_ID[exactId]) {
    return BRIDGE_LESSON_META_BY_ID[exactId];
  }
  const targetLevel: CefrLevel = show.level === 'Kids' ? 'A1' : show.level;
  return (
    Object.values(BRIDGE_LESSON_META_BY_ID).find((m) => m.estimatedLevel === targetLevel) ??
    BRIDGE_LESSON_META_BY_ID['in-on-at']
  );
}

export function getLessonBridgeMetaForDetectiveCase(caseItem: {
  id: string;
  level: CefrLevel;
}): LessonBridgeMeta | null {
  const exactId = DETECTIVE_EXACT_LESSON_IDS[caseItem.id];
  if (exactId && BRIDGE_LESSON_META_BY_ID[exactId]) {
    return BRIDGE_LESSON_META_BY_ID[exactId];
  }
  return (
    Object.values(BRIDGE_LESSON_META_BY_ID).find((m) => m.estimatedLevel === caseItem.level) ??
    BRIDGE_LESSON_META_BY_ID['word-parts-noun-suffixes']
  );
}

export { findDeckWordsInText } from './vocabMatcher';
export type { DeckTextMatch } from './vocabMatcher';
