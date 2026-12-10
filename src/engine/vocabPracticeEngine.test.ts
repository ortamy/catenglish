import test from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';
import { createInitialProgress } from './progressEngine';
import {
  extractVocabularyDeck,
  seedStarterVocabDeckInProgress,
  toggleSaveLookupWordInProgress,
} from './vocabDeckEngine';
import {
  buildActiveUsagePrompt,
  buildClueDecodePrompt,
  buildContextCheckPrompt,
  deriveClueBlocksForCard,
} from './vocabPracticeEngine';
import { lookupWord } from './wordLookupEngine';

test('buildContextCheckPrompt prefers captured memoryAnchor sentence and returns 4 options containing correct meaning', () => {
  const today = '2026-11-24';
  let progress = createInitialProgress('teens', today);
  const entry = lookupWord('figure out');
  assert.ok(entry);

  progress = toggleSaveLookupWordInProgress(
    progress,
    entry,
    'Milo figured out the secret note behind the café counter.',
    today,
    VOCAB_DECK_CATALOG,
    {
      originMode: 'cinema',
      originLabel: 'The Missing Fish Mystery · Ep. 1',
      ruContext: 'Майло разгадал секретную записку.',
    }
  ).nextProgress;

  const { cards } = extractVocabularyDeck(progress, VOCAB_DECK_CATALOG, today);
  const figureCard = cards.find((c) => c.entry.id === 'vc-figure-out');
  assert.ok(figureCard);

  const prompt = buildContextCheckPrompt(figureCard, cards);
  assert.equal(prompt.cardId, 'vc-figure-out');
  assert.equal(
    prompt.sentenceDisplay,
    'Milo figured out the secret note behind the café counter.'
  );
  assert.equal(prompt.options.length, 4);
  assert.ok(prompt.options.includes(prompt.correctAnswer));
  assert.equal(new Set(prompt.options).size, 4);
});

test('deriveClueBlocksForCard and buildClueDecodePrompt support detective cases, contrast pairs, phrasals, and affixes', () => {
  const today = '2026-11-24';
  let progress = seedStarterVocabDeckInProgress(
    createInitialProgress('adults', today),
    ['vc-ostensibly', 'vc-bored-vs-boring', 'vc-figure-out', 'vc-unpredictable'],
    today
  );
  progress.solvedDetectiveIds = ['wd-ostensibly'];

  const { cards } = extractVocabularyDeck(progress, VOCAB_DECK_CATALOG, today);

  const detectiveCard = cards.find((c) => c.entry.id === 'vc-ostensibly');
  assert.ok(detectiveCard);
  const detectivePrompt = buildClueDecodePrompt(detectiveCard, cards);
  assert.ok(detectivePrompt.blocks.length >= 2);
  assert.ok(detectivePrompt.options.includes(detectivePrompt.correctAnswer));

  const contrastCard = cards.find((c) => c.entry.id === 'vc-bored-vs-boring');
  assert.ok(contrastCard);
  const contrastBlocks = deriveClueBlocksForCard(contrastCard);
  assert.ok(contrastBlocks.blocks.some((b) => b.text === 'vs.'));

  const phrasalCard = cards.find((c) => c.entry.id === 'vc-figure-out');
  assert.ok(phrasalCard);
  const phrasalBlocks = deriveClueBlocksForCard(phrasalCard);
  assert.equal(phrasalBlocks.blocks.length, 2);
  assert.equal(phrasalBlocks.blocks[0].kind, 'root');
  assert.equal(phrasalBlocks.blocks[1].kind, 'particle');

  const affixCard = cards.find((c) => c.entry.id === 'vc-unpredictable');
  assert.ok(affixCard);
  const affixPrompt = buildClueDecodePrompt(affixCard, cards);
  assert.ok(affixPrompt.blocks.length >= 2);
  assert.ok(affixPrompt.options.includes(affixPrompt.correctAnswer));
});

test('buildActiveUsagePrompt masks target word or inflection and includes accepted answers & smart distractors', () => {
  const today = '2026-11-24';
  const progress = seedStarterVocabDeckInProgress(
    createInitialProgress('teens', today),
    ['vc-beside', 'vc-bored-vs-boring'],
    today
  );
  const { cards } = extractVocabularyDeck(progress, VOCAB_DECK_CATALOG, today);

  const besideCard = cards.find((c) => c.entry.id === 'vc-beside');
  assert.ok(besideCard);
  const besidePrompt = buildActiveUsagePrompt(besideCard, cards);
  assert.ok(besidePrompt.sentenceWithBlank.includes('_____'));
  assert.ok(besidePrompt.choiceOptions.includes(besidePrompt.correctChoice));
  assert.ok(besidePrompt.acceptedAnswers.length >= 1);

  const contrastCard = cards.find((c) => c.entry.id === 'vc-bored-vs-boring');
  assert.ok(contrastCard);
  const contrastPrompt = buildActiveUsagePrompt(contrastCard, cards);
  assert.ok(contrastPrompt.sentenceWithBlank.includes('_____'));
  assert.ok(contrastPrompt.choiceOptions.includes(contrastPrompt.correctChoice));
  assert.equal(contrastPrompt.choiceOptions.length, 4);
});
