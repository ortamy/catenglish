import { KIDS_ADVENTURES, type KidsAdventure, type KidsWord } from '../data/kidsAdventures.ts';

/** Local to a mounted child experience. Sibling/account progress is never guessed. */
export interface KidsRecallState {
  needsReview: boolean;
  lastSeen: number;
}
export type KidsRecallMemory = Readonly<Record<string, KidsRecallState>>;

export function recordKidsRecall(
  memory: KidsRecallMemory,
  word: KidsWord,
  firstTry: boolean,
): KidsRecallMemory {
  const key = word.word.toLowerCase();
  // One independent question, not the immediate retry, decides whether to revisit.
  const lastSeen = Math.max(0, ...Object.values(memory).map(value => value.lastSeen)) + 1;
  return { ...memory, [key]: { needsReview: !firstTry, lastSeen } };
}

/** Show only words from completed missions. A missed word gets priority; remaining
 * slots favour less recently recalled words and different mission contexts. */
export function buildKidsPractice(
  completedIds: readonly string[],
  memory: KidsRecallMemory,
): KidsAdventure | null {
  const completed = new Set(completedIds);
  const candidates = KIDS_ADVENTURES
    .filter(adventure => completed.has(adventure.id))
    .flatMap(adventure => adventure.words.map(word => ({ adventureId: adventure.id, word })));
  const distinct = new Map<string, (typeof candidates)[number]>();
  // Review mission duplicates are intentionally canonicalized by English label.
  for (const candidate of candidates) if (!distinct.has(candidate.word.word)) distinct.set(candidate.word.word, candidate);
  const remaining = [...distinct.values()];
  if (remaining.length < 3) return null;
  const selected: KidsWord[] = [];
  const usedContexts = new Set<string>();
  while (selected.length < 3) {
    remaining.sort((a, b) => {
      const priorA = memory[a.word.word.toLowerCase()];
      const priorB = memory[b.word.word.toLowerCase()];
      return Number(Boolean(priorB?.needsReview)) - Number(Boolean(priorA?.needsReview))
        || Number(usedContexts.has(a.adventureId)) - Number(usedContexts.has(b.adventureId))
        || (priorA?.lastSeen ?? 0) - (priorB?.lastSeen ?? 0);
    });
    const entry = remaining.shift()!;
    selected.push(entry.word);
    usedContexts.add(entry.adventureId);
  }
  return {
    id: 'adaptive-practice',
    title: ['Remember & play', 'Вспомним слова', 'Recuerda y juega'],
    words: [selected[0], selected[1], selected[2]],
  };
}

export function kidsPracticeSummary(completedIds: readonly string[], memory: KidsRecallMemory) {
  const completed = new Set(completedIds);
  const words = new Set(KIDS_ADVENTURES.filter(mission => completed.has(mission.id))
    .flatMap(mission => mission.words.map(word => word.word)));
  return {
    wordsPracticed: words.size,
    wordsToRevisit: [...words].filter(word => memory[word.toLowerCase()]?.needsReview).length,
  };
}
