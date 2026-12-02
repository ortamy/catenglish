import {
  KIDS_ALPHABET_GROUPS,
  KIDS_ALPHABET_LETTERS,
  KIDS_FIRST_WORDS,
  KidsAlphabetLetter,
  KidsAlphabetWord,
} from '../data/kidsAlphabet';
import { WordAssemblyBlockInput } from './wordAssemblyEngine';

function hashKey(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getAlphabetLetterByChar(char: string): KidsAlphabetLetter {
  const upper = char.trim().toUpperCase();
  return (
    KIDS_ALPHABET_LETTERS.find((item) => item.letter === upper) ?? KIDS_ALPHABET_LETTERS[0]
  );
}

export function getAlphabetGroupForLetter(letterChar: string): {
  id: number;
  label: string;
  letters: string[];
} {
  const item = getAlphabetLetterByChar(letterChar);
  return KIDS_ALPHABET_GROUPS[item.groupIndex] ?? KIDS_ALPHABET_GROUPS[0];
}

export function buildAlphabetExploreBlocks(
  groupIndex: number
): { blocks: WordAssemblyBlockInput[]; groupLabel: string; letters: KidsAlphabetLetter[] } {
  const group = KIDS_ALPHABET_GROUPS[groupIndex] ?? KIDS_ALPHABET_GROUPS[0];
  const letters = group.letters.map((ch) => getAlphabetLetterByChar(ch));
  const blocks: WordAssemblyBlockInput[] = letters.map((item) => ({
    id: `letter-${item.letter}`,
    text: item.letter,
    kind: 'letter',
    subText: item.lowercase,
    meaning: `${item.letter} is for ${item.word}`,
    colorIndex: item.colorIndex,
  }));

  return {
    blocks,
    groupLabel: group.label,
    letters,
  };
}

export function buildAlphabetSpellBlocks(wordItem: KidsAlphabetWord): {
  blocks: WordAssemblyBlockInput[];
  slotCount: number;
  targetLetters: string[];
} {
  const targetLetters = wordItem.word.toUpperCase().split('');
  const rawInputs: WordAssemblyBlockInput[] = targetLetters.map((char, idx) => {
    const meta = getAlphabetLetterByChar(char);
    return {
      id: `${wordItem.id}-req-${idx}-${char}`,
      text: char,
      kind: 'letter',
      subText: meta.lowercase,
      meaning: `${char} (${meta.phonicsSound})`,
      colorIndex: meta.colorIndex,
    };
  });

  wordItem.extraLetters.forEach((char, idx) => {
    const upper = char.toUpperCase();
    const meta = getAlphabetLetterByChar(upper);
    rawInputs.push({
      id: `${wordItem.id}-decoy-${idx}-${upper}`,
      text: upper,
      kind: 'letter',
      subText: meta.lowercase,
      meaning: `Extra cube ${upper}`,
      colorIndex: meta.colorIndex,
    });
  });

  // Deterministic shuffle so scattered cubes & letter tiles do not sit in trivial left-to-right reading order
  const shuffled = [...rawInputs];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = hashKey(`${wordItem.id}:tile:${i}`) % (i + 1);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  return {
    blocks: shuffled,
    slotCount: targetLetters.length,
    targetLetters,
  };
}

export interface SpellCubePickResult {
  accepted: boolean;
  alreadyPicked: boolean;
  matchedChar: string;
  expectedChar: string;
  isComplete: boolean;
  nextCollectedIds: string[];
  feedback: string;
}

export function evaluateSpellCubePick(
  targetWord: string,
  collectedBlockIds: string[],
  blocks: WordAssemblyBlockInput[],
  pickedBlockId: string
): SpellCubePickResult {
  const letters = targetWord.toUpperCase().split('');
  const nextSlotIndex = collectedBlockIds.length;
  const expectedChar = letters[nextSlotIndex] ?? '';
  const block = blocks.find((b) => b.id === pickedBlockId);

  if (!block) {
    return {
      accepted: false,
      alreadyPicked: false,
      matchedChar: '',
      expectedChar,
      isComplete: nextSlotIndex >= letters.length,
      nextCollectedIds: collectedBlockIds,
      feedback: 'Pick a letter cube to fill the next slot!',
    };
  }

  if (collectedBlockIds.includes(pickedBlockId)) {
    return {
      accepted: false,
      alreadyPicked: true,
      matchedChar: block.text,
      expectedChar,
      isComplete: nextSlotIndex >= letters.length,
      nextCollectedIds: collectedBlockIds,
      feedback: `${block.text} is already in a word slot!`,
    };
  }

  if (!expectedChar) {
    return {
      accepted: false,
      alreadyPicked: false,
      matchedChar: block.text,
      expectedChar: '',
      isComplete: true,
      nextCollectedIds: collectedBlockIds,
      feedback: `${targetWord} is already complete!`,
    };
  }

  if (block.text.toUpperCase() === expectedChar) {
    const nextCollectedIds = [...collectedBlockIds, pickedBlockId];
    const isComplete = nextCollectedIds.length >= letters.length;
    return {
      accepted: true,
      alreadyPicked: false,
      matchedChar: block.text,
      expectedChar,
      isComplete,
      nextCollectedIds,
      feedback: isComplete
        ? `Yay! You spelled ${targetWord}!`
        : `Great! "${block.text}" snapped into slot ${nextSlotIndex + 1}!`,
    };
  }

  return {
    accepted: false,
    alreadyPicked: false,
    matchedChar: block.text,
    expectedChar,
    isComplete: false,
    nextCollectedIds: collectedBlockIds,
    feedback: `Almost! Look for the "${expectedChar}" cube next!`,
  };
}

export function buildAutoAssembleSpellIds(
  targetWord: string,
  blocks: WordAssemblyBlockInput[],
  currentCollectedIds: string[]
): string[] {
  const letters = targetWord.toUpperCase().split('');
  const result = [...currentCollectedIds];
  const used = new Set(result);

  for (let i = result.length; i < letters.length; i++) {
    const needed = letters[i];
    const match = blocks.find((b) => b.text.toUpperCase() === needed && !used.has(b.id));
    if (match) {
      used.add(match.id);
      result.push(match.id);
    }
  }
  return result;
}

export function buildAlphabetHuntRound(
  targetLetterChar: string,
  roundSeed: number
): {
  target: KidsAlphabetLetter;
  blocks: WordAssemblyBlockInput[];
  seedKey: string;
} {
  const target = getAlphabetLetterByChar(targetLetterChar);
  const pool = KIDS_ALPHABET_LETTERS.filter((item) => item.letter !== target.letter);
  const distractors: KidsAlphabetLetter[] = [];
  const used = new Set<string>([target.letter]);

  for (let offset = 0; offset < pool.length && distractors.length < 4; offset++) {
    const idx = hashKey(`hunt:${target.letter}:${roundSeed}:${offset}`) % pool.length;
    const candidate = pool[idx];
    if (!used.has(candidate.letter)) {
      used.add(candidate.letter);
      distractors.push(candidate);
    }
  }

  // Fallback linear scan in case hash collisions skipped items
  for (const candidate of pool) {
    if (distractors.length >= 4) break;
    if (!used.has(candidate.letter)) {
      used.add(candidate.letter);
      distractors.push(candidate);
    }
  }

  const combined = [target, ...distractors];
  for (let i = combined.length - 1; i > 0; i--) {
    const j = hashKey(`hunt-order:${target.letter}:${roundSeed}:${i}`) % (i + 1);
    const tmp = combined[i];
    combined[i] = combined[j];
    combined[j] = tmp;
  }

  const blocks: WordAssemblyBlockInput[] = combined.map((item) => ({
    id: `hunt-${item.letter}`,
    text: item.letter,
    kind: 'letter',
    subText: item.lowercase,
    meaning: `${item.letter} is for ${item.word}`,
    colorIndex: item.colorIndex,
  }));

  return {
    target,
    blocks,
    seedKey: `hunt-${target.letter}-${roundSeed}`,
  };
}

export function evaluateHuntCubePick(
  targetLetterChar: string,
  blocks: WordAssemblyBlockInput[],
  pickedBlockId: string
): {
  accepted: boolean;
  pickedLetter: string;
  feedback: string;
} {
  const target = getAlphabetLetterByChar(targetLetterChar);
  const block = blocks.find((b) => b.id === pickedBlockId);
  if (!block) {
    return {
      accepted: false,
      pickedLetter: '',
      feedback: `Tap the "${target.letter}" cube!`,
    };
  }
  const accepted = block.text.toUpperCase() === target.letter;
  return {
    accepted,
    pickedLetter: block.text,
    feedback: accepted
      ? `Yes! ${target.letter} says ${target.phonicsSound} like ${target.word}!`
      : `That cube is ${block.text}. Try finding ${target.letter} (${target.phonicsSound})!`,
  };
}

export function getNextHuntTargetLetter(
  currentLetter: string,
  learnedLetters: string[],
  roundNumber: number
): KidsAlphabetLetter {
  const unlearned = KIDS_ALPHABET_LETTERS.filter(
    (item) => item.letter !== currentLetter && !learnedLetters.includes(item.letter)
  );
  if (unlearned.length > 0) {
    const idx = hashKey(`next-hunt:${roundNumber}:${currentLetter}`) % unlearned.length;
    return unlearned[idx];
  }
  const allOthers = KIDS_ALPHABET_LETTERS.filter((item) => item.letter !== currentLetter);
  const idx = hashKey(`next-hunt-all:${roundNumber}:${currentLetter}`) % allOthers.length;
  return allOthers[idx] ?? KIDS_ALPHABET_LETTERS[0];
}

export function getKidsWordsBySet(setFilter: 'all' | 'starter' | 'explorer'): KidsAlphabetWord[] {
  if (setFilter === 'all') return KIDS_FIRST_WORDS;
  return KIDS_FIRST_WORDS.filter((w) => w.set === setFilter);
}
