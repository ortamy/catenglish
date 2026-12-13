import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { shuffleDeterministically } from './progressEngine';
import type { HydratedVocabCard } from './vocabDeckEngine';
import type { CefrLevel, SceneSpec, WordDetectiveCase } from '../types/learning';

export type VocabPracticeMode =
  | 'flashcards'
  | 'context-check'
  | 'clue-decode'
  | 'active-usage';

export interface VocabContextCheckPrompt {
  cardId: string;
  targetWord: string;
  sentenceDisplay: string;
  questionPrompt: string;
  ruPrompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  ruExplanation: string;
  scene: SceneSpec;
  speakText: string;
}

export interface VocabClueBlock {
  text: string;
  kind: 'prefix' | 'root' | 'suffix' | 'particle' | 'clue';
  meaning: string;
}

export interface VocabClueDecodePrompt {
  cardId: string;
  targetWord: string;
  strategyLabel: string;
  blocks: VocabClueBlock[];
  clueFormula: string;
  physicsHint: string;
  questionPrompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  scene: SceneSpec;
  speakText: string;
}

export interface VocabActiveUsagePrompt {
  cardId: string;
  targetWord: string;
  level: CefrLevel;
  contextLabel: string;
  sentenceWithBlank: string;
  fullSentence: string;
  ruTranslation: string;
  acceptedAnswers: string[];
  correctChoice: string;
  choiceOptions: string[];
  hintText: string;
  scene: SceneSpec;
  speakText: string;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanTargetTermForGap(rawWord: string): string {
  if (rawWord.toLowerCase().includes(' vs. ')) {
    const parts = rawWord.split(/\s+vs\.\s+/i).map((p) => p.trim()).filter(Boolean);
    return parts[0] || rawWord;
  }
  return rawWord.trim();
}

function maskTargetInSentence(sentence: string, rawWord: string): { masked: string; matchedTerm: string } {
  const candidates = rawWord.toLowerCase().includes(' vs. ')
    ? rawWord.split(/\s+vs\.\s+/i).map((p) => p.trim()).filter(Boolean)
    : [rawWord.trim()];

  for (const term of candidates) {
    if (!term || term.length < 2) continue;
    const regex = new RegExp(`\\b(${escapeRegExp(term)}(?:s|ed|ing|d)?)\\b`, 'i');
    const match = sentence.match(regex);
    if (match?.[1]) {
      return {
        masked: sentence.replace(regex, '_____'),
        matchedTerm: match[1],
      };
    }
  }

  return {
    masked: `_____ — ${sentence}`,
    matchedTerm: cleanTargetTermForGap(rawWord),
  };
}

function summarizeShortMeaning(meaning: string): string {
  const firstClause = meaning.split(';')[0].trim();
  if (firstClause.length <= 92) return firstClause;
  return `${firstClause.slice(0, 89).trim()}…`;
}

export function buildContextCheckPrompt(
  card: HydratedVocabCard,
  peerCards: HydratedVocabCard[] = []
): VocabContextCheckPrompt {
  const pool =
    peerCards.length >= 4
      ? peerCards.map((c) => c.entry)
      : [...peerCards.map((c) => c.entry), ...VOCAB_CARD_SUMMARY_ENTRIES];

  const correctMeaning = summarizeShortMeaning(card.entry.meaning);
  const distractors: string[] = [];
  const seen = new Set<string>([correctMeaning.toLowerCase()]);

  // Prefer peers around the same CEFR level for realistic nuance distractors
  const sortedPeers = [...pool]
    .filter((entry) => entry.id !== card.entry.id)
    .sort((a, b) => {
      const aMatch = a.level === card.entry.level ? 0 : 1;
      const bMatch = b.level === card.entry.level ? 0 : 1;
      return aMatch - bMatch;
    });

  for (const peer of sortedPeers) {
    const candidate = summarizeShortMeaning(peer.meaning);
    const key = candidate.toLowerCase();
    if (!seen.has(key) && candidate.length > 6) {
      seen.add(key);
      distractors.push(candidate);
      if (distractors.length >= 3) break;
    }
  }

  const fallbackDistractors = [
    'move rapidly in a random circle without a clear target',
    'ignore an urgent signal beside the doorway',
    'fold a paper box flat and store it away',
  ];
  for (const fb of fallbackDistractors) {
    if (distractors.length >= 3) break;
    if (!seen.has(fb.toLowerCase())) {
      seen.add(fb.toLowerCase());
      distractors.push(fb);
    }
  }

  const options = shuffleDeterministically(
    [correctMeaning, ...distractors.slice(0, 3)],
    `ctx-${card.entry.id}-${card.entry.word}`
  );

  const sentenceSource =
    card.memoryAnchor?.capturedSentence || card.entry.example;

  return {
    cardId: card.entry.id,
    targetWord: card.entry.word,
    sentenceDisplay: sentenceSource,
    questionPrompt: `In this scene, what does "${card.entry.word}" mean?`,
    ruPrompt: card.memoryAnchor?.ruContext || card.entry.ruMeaning,
    options,
    correctAnswer: correctMeaning,
    explanation:
      card.entry.contrastPair
        ? `${card.entry.meaning} (${card.entry.contrastPair})`
        : card.entry.meaning,
    ruExplanation: card.entry.ruMeaning,
    scene: card.entry.scene,
    speakText: `${card.entry.word}. ${sentenceSource}`,
  };
}

const PREFIX_DEFS: { prefix: string; meaning: string }[] = [
  { prefix: 'un', meaning: 'flip polarity / reverse' },
  { prefix: 're', meaning: 'loop back / do again' },
  { prefix: 'mis', meaning: 'aim off-target / error' },
  { prefix: 'dis', meaning: 'split apart / negate' },
  { prefix: 'pre', meaning: 'before in sequence' },
  { prefix: 'over', meaning: 'excess / rise above' },
  { prefix: 'under', meaning: 'beneath / below threshold' },
];

const SUFFIX_DEFS: { suffix: string; meaning: string }[] = [
  { suffix: 'able', meaning: 'capable of receiving action' },
  { suffix: 'ible', meaning: 'capable of being locked' },
  { suffix: 'ity', meaning: 'concentrated quality container' },
  { suffix: 'ness', meaning: 'inner state or quality' },
  { suffix: 'ment', meaning: 'result / concrete product' },
  { suffix: 'ship', meaning: 'relational bridge / bond' },
  { suffix: 'tion', meaning: 'packaged process / outcome' },
  { suffix: 'less', meaning: 'zero / without' },
  { suffix: 'ful', meaning: 'filled with energy' },
  { suffix: 'ly', meaning: 'manner / trajectory modifier' },
  { suffix: 'ed', meaning: 'receiver state / completed' },
  { suffix: 'ing', meaning: 'active ongoing emitter' },
];

export function deriveClueBlocksForCard(card: HydratedVocabCard): {
  blocks: VocabClueBlock[];
  matchedCase?: WordDetectiveCase;
} {
  const matchedCase = WORD_DETECTIVE_CASES.find(
    (c) =>
      c.id === card.entry.sourceDetectiveId ||
      c.word.toLowerCase() === card.entry.word.toLowerCase()
  );
  if (matchedCase) {
    return {
      blocks: matchedCase.wordBlocks.map((b) => ({
        text: b.text,
        kind: b.kind,
        meaning: b.meaning,
      })),
      matchedCase,
    };
  }

  if (card.memoryAnchor?.wordBlocks && card.memoryAnchor.wordBlocks.length > 0) {
    return {
      blocks: card.memoryAnchor.wordBlocks.map((raw, idx) => ({
        text: raw,
        kind: idx === 0 ? 'root' : 'clue',
        meaning: idx === 0 ? card.entry.partOfSpeech : 'captured clue fragment',
      })),
    };
  }

  const clean = card.entry.word.trim();
  const words = clean.split(/\s+/).filter(Boolean);

  // Phrasal or contrast multi-word cards: split into anchor + vector particle
  if (words.length >= 2) {
    if (clean.toLowerCase().includes(' vs. ')) {
      const [left, right] = clean.split(/\s+vs\.\s+/i);
      return {
        blocks: [
          { text: left.trim(), kind: 'root', meaning: 'Side A anchor' },
          { text: 'vs.', kind: 'clue', meaning: 'contrast axis' },
          { text: right.trim(), kind: 'particle', meaning: 'Side B opposite vector' },
        ],
      };
    }

    return {
      blocks: words.slice(0, 4).map((w, idx) => ({
        text: w,
        kind: idx === 0 ? 'root' : 'particle',
        meaning:
          idx === 0
            ? 'core action / anchor'
            : 'spatial direction or collocation lock',
      })),
    };
  }

  // Single word: inspect affixes cleanly
  const lower = clean.toLowerCase();
  const blocks: VocabClueBlock[] = [];
  let stem = clean;
  let stemLower = lower;

  const matchedPrefix = PREFIX_DEFS.find(
    (p) => stemLower.startsWith(p.prefix) && stemLower.length - p.prefix.length >= 3
  );
  if (matchedPrefix) {
    blocks.push({
      text: `${stem.slice(0, matchedPrefix.prefix.length)}-`,
      kind: 'prefix',
      meaning: matchedPrefix.meaning,
    });
    stem = stem.slice(matchedPrefix.prefix.length);
    stemLower = stem.toLowerCase();
  }

  const matchedSuffix = SUFFIX_DEFS.find(
    (s) => stemLower.endsWith(s.suffix) && stemLower.length - s.suffix.length >= 3
  );
  let suffixBlock: VocabClueBlock | null = null;
  if (matchedSuffix) {
    suffixBlock = {
      text: `-${stem.slice(stem.length - matchedSuffix.suffix.length)}`,
      kind: 'suffix',
      meaning: matchedSuffix.meaning,
    };
    stem = stem.slice(0, stem.length - matchedSuffix.suffix.length);
  }

  blocks.push({
    text: stem || clean,
    kind: 'root',
    meaning: card.entry.partOfSpeech,
  });

  if (suffixBlock) {
    blocks.push(suffixBlock);
  }

  return { blocks };
}

export function buildClueDecodePrompt(
  card: HydratedVocabCard,
  peerCards: HydratedVocabCard[] = []
): VocabClueDecodePrompt {
  const { blocks, matchedCase } = deriveClueBlocksForCard(card);

  if (matchedCase) {
    const options = shuffleDeterministically(
      matchedCase.options,
      `clue-${card.entry.id}-${matchedCase.id}`
    );
    return {
      cardId: card.entry.id,
      targetWord: card.entry.word,
      strategyLabel: matchedCase.clueStrategyLabel,
      blocks,
      clueFormula:
        matchedCase.vectorFormula ||
        blocks.map((b) => `[${b.text}]`).join(' + '),
      physicsHint:
        matchedCase.physicsCue || card.entry.physicsCue || card.entry.memoryNote,
      questionPrompt: `Decode "${card.entry.word}" from its word blocks & scene clues:`,
      options,
      correctAnswer: matchedCase.correctMeaning,
      explanation: matchedCase.explanation,
      scene: {
        sceneId: 'word-blocks',
        action: 'inspectClues',
        mood: 'curious',
        wordBlocksLabels: blocks.map((b) => b.text).slice(0, 3),
        accessibleText: `Cat detective inspects blocks for ${card.entry.word}.`,
        caption: `${card.entry.word} · Sleuthpawy Clue Decode`,
      },
      speakText: `${card.entry.word}. ${matchedCase.sentence}`,
    };
  }

  const correctNuance = card.entry.ruMeaning;
  const pool =
    peerCards.length >= 4
      ? peerCards.map((c) => c.entry)
      : [...peerCards.map((c) => c.entry), ...VOCAB_CARD_SUMMARY_ENTRIES];

  const distractors: string[] = [];
  const seen = new Set<string>([correctNuance.toLowerCase()]);

  for (const peer of pool) {
    if (peer.id === card.entry.id) continue;
    const candidate = peer.ruMeaning.trim();
    if (candidate && !seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      distractors.push(candidate);
      if (distractors.length >= 3) break;
    }
  }

  const fallbackRu = [
    'быстро отступить назад без остановки',
    'незаметно спрятать предмет под стул',
    'громко объявить об окончании игры',
  ];
  for (const fb of fallbackRu) {
    if (distractors.length >= 3) break;
    if (!seen.has(fb)) {
      seen.add(fb);
      distractors.push(fb);
    }
  }

  const options = shuffleDeterministically(
    [correctNuance, ...distractors.slice(0, 3)],
    `clue-ru-${card.entry.id}`
  );

  return {
    cardId: card.entry.id,
    targetWord: card.entry.word,
    strategyLabel:
      blocks.length > 1
        ? `Word-Block Breakdown (${blocks.length} clues)`
        : `Spatial Cue · ${card.entry.partOfSpeech}`,
    blocks,
    clueFormula:
      card.entry.vectorFormula ||
      blocks.map((b) => `[${b.text}]`).join(' + '),
    physicsHint: card.entry.physicsCue || card.entry.memoryNote,
    questionPrompt: `Read the blocks & cue — which Russian meaning matches "${card.entry.word}"?`,
    options,
    correctAnswer: correctNuance,
    explanation: card.entry.meaning,
    scene: {
      sceneId: 'word-blocks',
      action: 'discover',
      mood: 'curious',
      wordBlocksLabels: blocks.map((b) => b.text).slice(0, 3),
      accessibleText: `Cat assembling clue blocks for ${card.entry.word}.`,
      caption: `${blocks.map((b) => b.text).join(' + ')}`,
    },
    speakText: `${card.entry.word}. ${card.entry.example}`,
  };
}

export function buildActiveUsagePrompt(
  card: HydratedVocabCard,
  peerCards: HydratedVocabCard[] = []
): VocabActiveUsagePrompt {
  const fullSentence =
    card.memoryAnchor?.capturedSentence || card.entry.example;
  const { masked, matchedTerm } = maskTargetInSentence(
    fullSentence,
    card.entry.word
  );

  const pool =
    peerCards.length >= 4
      ? peerCards.map((c) => c.entry)
      : [...peerCards.map((c) => c.entry), ...VOCAB_CARD_SUMMARY_ENTRIES];

  const correctChoice = matchedTerm;
  const distractors: string[] = [];
  const seen = new Set<string>([correctChoice.toLowerCase()]);

  // If contrast pair exists, check if second side makes a sharp smart distractor!
  if (card.entry.word.toLowerCase().includes(' vs. ')) {
    const parts = card.entry.word
      .split(/\s+vs\.\s+/i)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const p of parts) {
      if (!seen.has(p.toLowerCase())) {
        seen.add(p.toLowerCase());
        distractors.push(p);
      }
    }
  }

  for (const peer of pool) {
    if (peer.id === card.entry.id) continue;
    const candidate = cleanTargetTermForGap(peer.word);
    if (candidate && !seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      distractors.push(candidate);
      if (distractors.length >= 3) break;
    }
  }

  const fallbacks = ['look over', 'quietly', 'beside', 'hesitate'];
  for (const fb of fallbacks) {
    if (distractors.length >= 3) break;
    if (!seen.has(fb)) {
      seen.add(fb);
      distractors.push(fb);
    }
  }

  const choiceOptions = shuffleDeterministically(
    [correctChoice, ...distractors.slice(0, 3)],
    `active-${card.entry.id}-${fullSentence}`
  );

  const acceptedAnswers = Array.from(
    new Set([matchedTerm, cleanTargetTermForGap(card.entry.word), card.entry.word])
  );

  return {
    cardId: card.entry.id,
    targetWord: card.entry.word,
    level: card.entry.level,
    contextLabel: card.memoryAnchor?.originLabel || card.entry.sourceLessonTitle,
    sentenceWithBlank: masked,
    fullSentence,
    ruTranslation: card.memoryAnchor?.ruContext || card.entry.ruMeaning,
    acceptedAnswers,
    correctChoice,
    choiceOptions,
    hintText: card.entry.memoryNote,
    scene: card.entry.scene,
    speakText: fullSentence,
  };
}
