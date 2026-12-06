import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgress, DEFAULT_AI_PROVIDER_CONFIG } from './progressEngine';
import {
  analyzeWritingTurn,
  buildQuickCheckForTurn,
  detectTargetWordMatches,
  evaluateQuickCheckAnswer,
  extractActiveTargetWords,
  requestTalkStudioTurn,
  resolveCozyLoungeTurnScene,
  resolveTalkDifficultyFromSettings,
} from './talkAiService';
import { buildSceneForTalkAction } from './talkWithCatEngine';
import {
  extractVocabularyDeck,
  isPhraseSavedInVocabDeck,
  savePhraseToVocabDeckInProgress,
} from './vocabDeckEngine';

test('resolveTalkDifficultyFromSettings reads Settings preference or falls back to track', () => {
  const kidsProg = createInitialProgress('kids');
  assert.equal(resolveTalkDifficultyFromSettings(kidsProg), 'kids');

  const adultsProg = createInitialProgress('adults');
  assert.equal(resolveTalkDifficultyFromSettings(adultsProg), 'natural-b1');

  const overridden = { ...kidsProg, talkDifficultyPreference: 'natural-b1' as const };
  assert.equal(resolveTalkDifficultyFromSettings(overridden), 'natural-b1');
});

test('analyzeWritingTurn fixes common slips and always provides natural phrasing + saveable phrase', () => {
  const fixed = analyzeWritingTurn('i tired yesterday and me like listen music', 'easy-a2');
  assert.equal(fixed.grammarStatus, 'improved');
  assert.ok(fixed.correctedText.startsWith('I'));
  assert.ok(fixed.naturalPhrasing.length > 10);
  assert.ok(fixed.tip.length > 5);
  assert.ok(fixed.saveablePhrase.length >= 3);

  const clean = analyzeWritingTurn('I enjoyed a warm cup of tea earlier today.', 'natural-b1');
  assert.equal(clean.grammarStatus, 'clean');
  assert.ok(clean.naturalPhrasing.length > 10);
});

test('extractActiveTargetWords pulls words from completed lessons and detectTargetWordMatches scores bonus XP', () => {
  const prog = createInitialProgress('teens');
  prog.lessonRecords['in-on-at'] = {
    lessonId: 'in-on-at',
    completedCount: 1,
    bestAccuracy: 100,
    firstAttemptAccuracy: 100,
    xpAwarded: true,
    lastCompletedAt: '2026-12-01',
    tracksCompleted: ['teens'],
    needsReview: false,
  };

  const targets = extractActiveTargetWords(prog, [], 2);
  assert.equal(targets.length, 2);
  assert.equal(targets[0].word, 'beside');

  const matched = detectTargetWordMatches('The kitten is resting beside the sofa!', targets);
  assert.equal(matched.length, 1);
  assert.equal(matched[0].word, 'beside');
  assert.equal(matched[0].xpBonus, 8);
});

test('buildQuickCheckForTurn and evaluateQuickCheckAnswer handle MCQ, fill-blank, and mini-write', () => {
  const targets = extractActiveTargetWords(createInitialProgress('teens'), [], 2);

  const mcq = buildQuickCheckForTurn({
    difficulty: 'easy-a2',
    focusMode: 'quiz',
    turnIndex: 0,
    userText: 'I feel happy.',
    activeTargets: targets,
  });
  assert.ok(mcq && mcq.kind === 'mcq' && mcq.options && mcq.correctAnswer);
  assert.equal(evaluateQuickCheckAnswer(mcq, mcq.correctAnswer).passed, true);

  const fillBlank = buildQuickCheckForTurn({
    difficulty: 'easy-a2',
    focusMode: 'quiz',
    turnIndex: 1,
    userText: 'I like listening to music.',
    activeTargets: targets,
  });
  assert.ok(fillBlank && fillBlank.kind === 'fill-blank');
  assert.equal(evaluateQuickCheckAnswer(fillBlank, 'to').passed, true);
  assert.equal(evaluateQuickCheckAnswer(fillBlank, 'at').passed, false);

  const miniWrite = buildQuickCheckForTurn({
    difficulty: 'easy-a2',
    focusMode: 'quiz',
    turnIndex: 3,
    userText: 'Give me a writing prompt.',
    activeTargets: targets,
  });
  assert.ok(miniWrite && miniWrite.kind === 'mini-write');
  assert.equal(evaluateQuickCheckAnswer(miniWrite, 'too short').passed, false);
  assert.equal(
    evaluateQuickCheckAnswer(miniWrite, 'Usually I calm down with warm tea in the evening.').passed,
    true
  );
});

test('resolveCozyLoungeTurnScene keeps the 3D scene locked to cozy-lounge with 2 cats', () => {
  const starter = buildSceneForTalkAction('lounge-chat', 'pink-teacher', ['star-crown']).scene;
  const calmTurn = resolveCozyLoungeTurnScene({
    userText: 'I feel very tired and need to calm down.',
    currentScene: starter,
    persona: 'pink-teacher',
    equippedOutfits: ['star-crown'],
  });
  assert.equal(calmTurn.scene.sceneId, 'cozy-lounge');
  assert.equal(calmTurn.scene.characterCount, 2);
  assert.equal(calmTurn.scene.action, 'calmDown');

  const chatTurn = resolveCozyLoungeTurnScene({
    userText: 'I love drinking tea and reading!',
    currentScene: starter,
    persona: 'pink-teacher',
    equippedOutfits: ['star-crown'],
  });
  assert.equal(chatTurn.scene.sceneId, 'cozy-lounge');
  assert.equal(chatTurn.scene.characterCount, 2);
});

test('requestTalkStudioTurn falls back cleanly to Built-in Cat Studio when Paid API key is empty or Local fails', async () => {
  const baseScene = buildSceneForTalkAction('lounge-chat', 'classic', []).scene;
  const targets = extractActiveTargetWords(createInitialProgress('teens'), [], 2);

  const paidFallback = await requestTalkStudioTurn({
    userText: 'I feel tired today because I worked hard.',
    difficulty: 'easy-a2',
    focusMode: 'coach',
    persona: 'classic',
    equippedOutfits: [],
    currentScene: baseScene,
    activeTargets: targets,
    history: [],
    turnIndex: 1,
    aiConfig: {
      ...DEFAULT_AI_PROVIDER_CONFIG,
      mode: 'paid',
      paidApiKey: '',
    },
    serverGeminiEnabled: false,
  });

  assert.equal(paidFallback.usedFallback, true);
  assert.equal(paidFallback.scene.sceneId, 'cozy-lounge');
  assert.ok(paidFallback.reply.length > 5);
  assert.ok(paidFallback.writingUpgrade.naturalPhrasing.length > 5);
});

test('savePhraseToVocabDeckInProgress persists coached phrases into customVocabCards & vocabSrs', () => {
  const initial = createInitialProgress('teens', '2026-12-05');
  assert.equal(isPhraseSavedInVocabDeck(initial, 'take it easy'), false);

  const saved = savePhraseToVocabDeckInProgress(
    initial,
    {
      phrase: 'take it easy',
      meaning: 'rest calmly without rushing',
      example: 'I want to take it easy on the sofa tonight.',
      level: 'A2',
    },
    '2026-12-05'
  );

  assert.equal(saved.saved, true);
  assert.equal(isPhraseSavedInVocabDeck(saved.nextProgress, 'take it easy'), true);

  const deck = extractVocabularyDeck(saved.nextProgress, [], '2026-12-05');
  assert.equal(deck.cards.length, 1);
  assert.equal(deck.cards[0].entry.word, 'take it easy');
  assert.equal(deck.cards[0].isUnlocked, true);
});
