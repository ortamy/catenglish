import test from 'node:test';
import assert from 'node:assert/strict';
import {
  B1_C2_COMPLEX_ROADMAP_TOPICS,
  CURRICULUM_LESSONS,
  CURRICULUM_ROADMAP,
  UPPER_LEVEL_COMPLEX_GRAMMAR_STRUCTURES,
  UPPER_LEVEL_ROADMAP,
  getComplexGrammarPreviewScene,
} from '../data/curriculum';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { DAILY_GRAMMAR_NUGGETS } from './dashboardEngine';
import {
  DAILY_GOAL_COIN_BONUS,
  calculateExerciseXp,
  calculateLessonCompletionBonus,
  checkSentenceOrder,
  checkTypedAnswer,
  completeLessonInProgress,
  computeLevelFromXp,
  computeMasteryByCategory,
  computeOverallAccuracy,
  createInitialProgress,
  recordCatGambitRunInProgress,
  recordKidsAlphabetProgressInProgress,
  resolveReviewItemInProgress,
  shuffleDeterministically,
  solveDetectiveCaseInProgress,
  solvePhysicsPuzzleInProgress,
  updateStreakForDate,
} from './progressEngine';

test('curriculum contains 311 complete A1-C2 lessons (100% ready across A1-C2, 0 coming soon)', () => {
  assert.equal(CURRICULUM_LESSONS.length, 311);
  assert.equal(CURRICULUM_ROADMAP.length, 311);

  const readyCount = CURRICULUM_ROADMAP.filter((t) => t.status === 'ready').length;
  assert.equal(readyCount, 311);

  const a1ComingSoon = CURRICULUM_ROADMAP.filter(
    (t) => t.estimatedLevel === 'A1' && t.status === 'coming-soon'
  );
  assert.equal(a1ComingSoon.length, 0, 'All A1 topics must now be ready playable lessons');
  assert.equal(
    CURRICULUM_LESSONS.filter((l) => l.estimatedLevel === 'A1').length,
    45,
    'Expected 45 total A1 playable lessons (7 existing + 38 promoted)'
  );

  const a2ComingSoon = CURRICULUM_ROADMAP.filter(
    (t) => t.estimatedLevel === 'A2' && t.status === 'coming-soon'
  );
  assert.equal(a2ComingSoon.length, 0, 'All A2 topics must now be ready playable lessons');
  assert.equal(
    CURRICULUM_LESSONS.filter((l) => l.estimatedLevel === 'A2').length,
    66,
    'Expected 66 total A2 playable lessons (15 existing + 51 promoted)'
  );

  const b1ComingSoon = CURRICULUM_ROADMAP.filter(
    (t) => t.estimatedLevel === 'B1' && t.status === 'coming-soon'
  );
  assert.equal(b1ComingSoon.length, 0, 'All B1 topics must now be ready playable lessons');
  assert.equal(
    CURRICULUM_LESSONS.filter((l) => l.estimatedLevel === 'B1').length,
    75,
    'Expected 75 total B1 playable lessons (9 existing + 66 promoted)'
  );

  const b2ComingSoon = CURRICULUM_ROADMAP.filter(
    (t) => t.estimatedLevel === 'B2' && t.status === 'coming-soon'
  );
  assert.equal(b2ComingSoon.length, 0, 'All B2 topics must now be ready playable lessons');
  assert.equal(
    CURRICULUM_LESSONS.filter((l) => l.estimatedLevel === 'B2').length,
    58,
    'Expected 58 total B2 playable lessons (4 existing + 54 promoted)'
  );

  const c1ComingSoon = CURRICULUM_ROADMAP.filter(
    (t) => t.estimatedLevel === 'C1' && t.status === 'coming-soon'
  );
  assert.equal(c1ComingSoon.length, 0, 'All C1 topics must now be ready playable lessons');
  assert.equal(
    CURRICULUM_LESSONS.filter((l) => l.estimatedLevel === 'C1').length,
    39,
    'Expected 39 total C1 playable lessons (4 existing + 35 promoted)'
  );

  const c2ComingSoon = CURRICULUM_ROADMAP.filter(
    (t) => t.estimatedLevel === 'C2' && t.status === 'coming-soon'
  );
  assert.equal(c2ComingSoon.length, 0, 'All C2 topics must now be ready playable lessons');
  assert.equal(
    CURRICULUM_LESSONS.filter((l) => l.estimatedLevel === 'C2').length,
    28,
    'Expected 28 total C2 playable lessons (3 existing + 25 promoted)'
  );

  for (const promotedId of [
    'in-front-behind-between',
    'there-is-are',
    'win-beat',
    'comparatives-er-more',
    'past-continuous-while',
    'first-conditional',
    'look-phrasals',
    'used-to-habits',
    'superlatives-est-most',
    'present-perfect-ever-never',
    'arrive-in-vs-arrive-at',
    'cook-vs-cooker',
    'b1-reported-indirect-questions',
    'be-used-to-get-used-to',
    'present-perfect-continuous',
    'past-perfect-sequence',
    'second-conditional',
    'phrasal-run-out-of',
    'b1-countable-uncountable-traps',
    'b1-passive-questions-short-answers',
    'b1-past-perfect-negative-question',
    'b2-causative-have-get',
    'future-continuous-perfect',
    'third-conditional',
    'mixed-conditionals',
    'wish-if-only',
    'modals-of-past-deduction',
    'passive-reporting-structures',
    'participle-clauses',
    'b2-dangling-participle-repair-clinic',
    'b2-fronted-prepositional-relatives',
    'c1-pied-piping-relatives',
    'fronting-topicalization',
    'subjunctive-formal',
    'conditional-inversion',
    'c1-reduced-relative-clauses',
    'c2-counterfactual-inversion-lest',
    'c2-correlative-comparatives',
    'c2-ever-wh-concessives',
    'c2-editing-clinic-precision-flow',
    'c2-comparative-ellipsis-tense-backshift',
  ]) {
    const topic = CURRICULUM_ROADMAP.find((t) => t.id === promotedId);
    assert.ok(topic, `Missing promoted topic ${promotedId}`);
    assert.equal(topic.status, 'ready', `${promotedId} should now be ready`);
  }

  // Zero duplicate topic IDs and contiguous 1..N ordering across entire roadmap
  const roadmapIds = new Set(CURRICULUM_ROADMAP.map((t) => t.id));
  assert.equal(roadmapIds.size, CURRICULUM_ROADMAP.length, 'Roadmap IDs must be unique');
  CURRICULUM_ROADMAP.forEach((topic, idx) => {
    assert.equal(topic.order, idx + 1, `Expected sequential order for ${topic.id}`);
  });

  for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const) {
    assert.ok(
      CURRICULUM_LESSONS.some((l) => l.estimatedLevel === level),
      `Missing ready lesson for ${level}`
    );
  }

  // Verify rich B1-C2 roadmap expansion depth (including coming-soon complex grammar topics)
  const b1Count = CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'B1').length;
  const b2Count = CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'B2').length;
  const c1Count = CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'C1').length;
  const c2Count = CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'C2').length;
  assert.ok(b1Count >= 40, `Expected expanded B1 roadmap (>=40), got ${b1Count}`);
  assert.ok(b2Count >= 40, `Expected expanded B2 roadmap (>=40), got ${b2Count}`);
  assert.ok(c1Count >= 30, `Expected expanded C1 roadmap (>=30), got ${c1Count}`);
  assert.ok(c2Count >= 24, `Expected expanded C2 roadmap (>=24), got ${c2Count}`);

  // Verify UPPER_LEVEL_ROADMAP grouped dictionary exported from curriculum.ts
  for (const lvl of ['B1', 'B2', 'C1', 'C2'] as const) {
    assert.ok(UPPER_LEVEL_ROADMAP[lvl].length >= 24);
    assert.ok(UPPER_LEVEL_ROADMAP[lvl].some((t) => t.status === 'ready'));
  }
  for (const lvl of ['C1', 'C2'] as const) {
    assert.equal(
      UPPER_LEVEL_ROADMAP[lvl].filter((t) => t.status === 'coming-soon').length,
      0,
      `Expected 0 coming-soon topics for ${lvl}`
    );
  }

  // Verify dedicated complex-grammar structures (B1 Passive Voice, B2 Modal Perfects, C1 Inversion, C2 Subjunctive) are now playable ready lessons
  assert.equal(UPPER_LEVEL_COMPLEX_GRAMMAR_STRUCTURES.length, 4);
  assert.equal(B1_C2_COMPLEX_ROADMAP_TOPICS.length, 4);
  for (const lvl of ['B1', 'B2', 'C1', 'C2'] as const) {
    const bp = UPPER_LEVEL_COMPLEX_GRAMMAR_STRUCTURES.find((s) => s.estimatedLevel === lvl);
    assert.ok(bp, `Missing complex grammar blueprint for ${lvl}`);
    assert.equal(bp.status, 'ready');
    assert.ok(bp.defaultScene.sceneId.length > 0);
    assert.ok(bp.defaultScene.accessibleText.length > 0);
    assert.ok(bp.exploreOptions.length >= 2);
    assert.ok(bp.understand.contrastA.example.length > 0);
    assert.ok(bp.understand.contrastB.example.length > 0);
    assert.ok(bp.exercises.length >= 1);
    assert.ok(roadmapIds.has(bp.id), `${bp.id} must exist inside CURRICULUM_ROADMAP`);
    assert.ok(getComplexGrammarPreviewScene(bp.id), `${bp.id} must resolve a 3D preview scene`);
    assert.ok(
      CURRICULUM_LESSONS.some((l) => l.id === bp.id),
      `${bp.id} must exist as a playable Lesson in CURRICULUM_LESSONS`
    );

    for (const ex of bp.exercises) {
      if (ex.type === 'sentence-builder' && ex.tokens) {
        const tokenWords = ex.tokens.join(' ').trim().split(/\s+/).sort();
        const targetWords = ex.correctAnswer.trim().split(/\s+/).sort();
        assert.deepEqual(tokenWords, targetWords, `${ex.id} builder tokens mismatch`);
      }
    }
  }

  // Verify former planned C1-C2 complex roadmap topics are now promoted to 'ready'
  const plannedQueueIds = [
    'c1-pied-piping-relatives',
    'c2-counterfactual-inversion-lest',
  ];
  for (const id of plannedQueueIds) {
    const topic = CURRICULUM_ROADMAP.find((t) => t.id === id);
    assert.ok(topic, `Missing promoted roadmap topic ${id}`);
    assert.equal(topic.status, 'ready', `${id} should now be ready`);
  }

  // Verify dedicated ready complex-grammar flagship lessons exist across B1, B2, C1, C2
  const complexIds = [
    'b1-passive-relative-clauses',
    'b2-participles-mixed-clauses',
    'c1-inversion-concessive-syntax',
    'c2-correlatives-subjunctive-clauses',
    'b1-passive-voice-blueprint',
    'b2-modal-perfects-blueprint',
    'c1-inversion-fronting-blueprint',
    'c2-subjunctive-mood-blueprint',
  ];
  for (const id of complexIds) {
    assert.ok(
      CURRICULUM_LESSONS.some((l) => l.id === id),
      `Missing complex-grammar representative lesson ${id}`
    );
  }

  for (const lesson of CURRICULUM_LESSONS) {
    assert.ok(lesson.exploreOptions.length >= 2, `${lesson.id} needs exploreOptions`);
    assert.ok(lesson.understand.contrastA.example.length > 0);
    assert.ok(lesson.understand.contrastB.example.length > 0);
    assert.ok(lesson.exercises.length >= 3, `${lesson.id} needs exercises`);
    for (const ex of lesson.exercises) {
      assert.ok(ex.scene.accessibleText.length > 0, `${ex.id} needs accessibleText`);
      assert.ok(ex.correctAnswer.length > 0, `${ex.id} needs correctAnswer`);
      if (lesson.order >= 43) {
        assert.ok(ex.physicsCue && ex.physicsCue.length > 0, `${ex.id} needs physicsCue`);
        assert.ok(ex.vectorFormula && ex.vectorFormula.length > 0, `${ex.id} needs vectorFormula`);
      }
      if (ex.type === 'sentence-builder' && ex.tokens) {
        const tokenWords = ex.tokens.join(' ').trim().split(/\s+/).sort();
        const targetWords = ex.correctAnswer.trim().split(/\s+/).sort();
        assert.deepEqual(
          tokenWords,
          targetWords,
          `${ex.id} sentence-builder tokens must form exact correctAnswer words`
        );
      }
    }
  }
});

test('calculateExerciseXp rewards accuracy and combo streaks', () => {
  assert.equal(calculateExerciseXp(false, 3, 2), 0);
  assert.equal(calculateExerciseXp(true, 1, 1), 10);
  assert.equal(calculateExerciseXp(true, 3, 2), 21); // 15 base + 6 combo
  assert.equal(calculateExerciseXp(true, 10, 3), 32); // 20 base + 12 max combo
});

test('calculateLessonCompletionBonus computes accuracy and tiered bonus XP', () => {
  assert.deepEqual(calculateLessonCompletionBonus(5, 5), {
    accuracy: 100,
    completionBonus: 20,
  });
  assert.deepEqual(calculateLessonCompletionBonus(3, 5), {
    accuracy: 60,
    completionBonus: 10,
  });
});

test('computeLevelFromXp calculates level thresholds and progress percentages', () => {
  const l1 = computeLevelFromXp(0);
  assert.equal(l1.level, 1);
  assert.equal(l1.title, 'Curious Kitten');

  const l2 = computeLevelFromXp(170);
  assert.equal(l2.level, 2);
  assert.equal(l2.title, 'Word Explorer');
  assert.equal(l2.progressPercent, 50);

  const l6 = computeLevelFromXp(1200);
  assert.equal(l6.level, 6);
  assert.equal(l6.title, 'Professor Whiskers');
});

test('updateStreakForDate handles consecutive days, same day, and gaps', () => {
  assert.equal(updateStreakForDate(0, null, '2026-11-23'), 1);
  assert.equal(updateStreakForDate(2, '2026-11-23', '2026-11-23'), 2);
  assert.equal(updateStreakForDate(2, '2026-11-22', '2026-11-23'), 3);
  assert.equal(updateStreakForDate(5, '2026-11-20', '2026-11-23'), 1);
});

test('checkSentenceOrder and checkTypedAnswer normalize case and punctuation', () => {
  assert.equal(
    checkSentenceOrder(['The cat', 'eats', 'fish.'], 'The cat eats fish.'),
    true
  );
  assert.equal(
    checkSentenceOrder(['fish.', 'The cat', 'eats'], 'The cat eats fish.'),
    false
  );
  assert.equal(
    checkTypedAnswer('  the cat eats fish  ', 'The cat eats fish.'),
    true
  );
  assert.equal(
    checkTypedAnswer('My cat eats fish!', 'The cat eats fish.', ['My cat eats fish.']),
    true
  );
  assert.equal(checkTypedAnswer('   ', 'The cat eats fish.'), false);
});

test('shuffleDeterministically keeps all items and varies order deterministically', () => {
  const input = ['a', 'b', 'c', 'd'];
  const s1 = shuffleDeterministically(input, 'seed-1');
  const s2 = shuffleDeterministically(input, 'seed-1');
  assert.deepEqual(s1, s2);
  assert.deepEqual([...s1].sort(), [...input].sort());
});

test('completeLessonInProgress awards XP once per lesson, tracks mistakes & resolves review queue', () => {
  const initial = createInitialProgress('teens', '2026-11-23');
  const inOnAtLesson = CURRICULUM_LESSONS.find((l) => l.id === 'in-on-at')!;
  const missedEx = inOnAtLesson.exercises[0];

  const firstRun = completeLessonInProgress(initial, {
    lesson: inOnAtLesson,
    earnedXp: 40,
    firstAttemptCorrectCount: 4,
    totalCount: 5,
    missedExercises: [missedEx],
    todayIso: '2026-11-23',
  });

  assert.equal(firstRun.alreadyAwarded, false);
  assert.equal(firstRun.awardedXp, 60); // 40 + 20 bonus
  assert.equal(firstRun.nextProgress.xp, 60);
  assert.equal(firstRun.nextProgress.lessonRecords['in-on-at'].needsReview, true);
  assert.equal(firstRun.nextProgress.reviewQueue.length, 1);
  assert.equal(firstRun.nextProgress.mistakeCountsByTag[missedEx.reviewTag], 1);
  assert.ok(firstRun.nextProgress.unlockedBadgeIds.includes('first-purr'));
  assert.ok(firstRun.nextProgress.unlockedBadgeIds.includes('spatial-whisker'));

  // Replaying same lesson must NOT duplicate completion XP!
  const replayRun = completeLessonInProgress(firstRun.nextProgress, {
    lesson: inOnAtLesson,
    earnedXp: 50,
    firstAttemptCorrectCount: 5,
    totalCount: 5,
    resolvedExerciseIds: [missedEx.id],
    todayIso: '2026-11-23',
  });

  assert.equal(replayRun.alreadyAwarded, true);
  assert.equal(replayRun.awardedXp, 0);
  assert.equal(replayRun.nextProgress.xp, 60); // Unchanged!
  assert.equal(replayRun.nextProgress.reviewQueue.length, 0);
  assert.equal(replayRun.nextProgress.lessonRecords['in-on-at'].needsReview, false);
  assert.equal(replayRun.nextProgress.lessonRecords['in-on-at'].bestAccuracy, 100);
  assert.ok(replayRun.nextProgress.unlockedBadgeIds.includes('sharp-ears'));

  const mastery = computeMasteryByCategory(replayRun.nextProgress, CURRICULUM_LESSONS);
  const prep = mastery.find((m) => m.category === 'prepositions');
  assert.ok(prep && prep.percent > 0);
  assert.equal(computeOverallAccuracy(replayRun.nextProgress), 90); // 9/10 across both runs
});

test('resolveReviewItemInProgress clears review item and flips needsReview when queue empties', () => {
  const initial = createInitialProgress('kids', '2026-11-23');
  const lesson = CURRICULUM_LESSONS[0];
  const ex = lesson.exercises[0];

  const { nextProgress } = completeLessonInProgress(initial, {
    lesson,
    earnedXp: 30,
    firstAttemptCorrectCount: lesson.exercises.length - 1,
    totalCount: lesson.exercises.length,
    missedExercises: [ex],
    todayIso: '2026-11-23',
  });

  assert.equal(nextProgress.reviewQueue.length, 1);
  const reviewId = nextProgress.reviewQueue[0].id;
  const resolved = resolveReviewItemInProgress(nextProgress, reviewId);
  assert.equal(resolved.reviewQueue.length, 0);
  assert.equal(resolved.lessonRecords[lesson.id].needsReview, false);
});

test('solveDetectiveCaseInProgress awards XP once per case and unlocks Word Detective badge', () => {
  const initial = createInitialProgress('adults', '2026-11-23');
  const r1 = solveDetectiveCaseInProgress(initial, 'wd-unhappy', 15, '2026-11-23');
  assert.equal(r1.alreadySolved, false);
  assert.equal(r1.awardedXp, 15);
  assert.equal(r1.nextProgress.xp, 15);
  assert.deepEqual(r1.nextProgress.solvedDetectiveIds, ['wd-unhappy']);

  const repeat = solveDetectiveCaseInProgress(r1.nextProgress, 'wd-unhappy', 15, '2026-11-23');
  assert.equal(repeat.alreadySolved, true);
  assert.equal(repeat.awardedXp, 0);
  assert.equal(repeat.nextProgress.xp, 15);

  const r2 = solveDetectiveCaseInProgress(repeat.nextProgress, 'wd-brush', 15, '2026-11-23');
  const r3 = solveDetectiveCaseInProgress(r2.nextProgress, 'wd-run', 15, '2026-11-23');
  assert.equal(r3.nextProgress.xp, 45);
  assert.ok(r3.nextProgress.unlockedBadgeIds.includes('word-detective'));
});

test('3D spatial & physical pedagogy contains zero bare textbook jargon labels across all datasets', () => {
  const bareJargonRegex =
    /\((Noun|Verb|Adj|adj|adj\.|tool|action|subject|verb|object|noun|preposition|Adjective|adverb|Subject \+ Verb \+ Object)\)/;

  const inspectText = (source: string, text?: string) => {
    if (!text) return;
    assert.equal(
      bareJargonRegex.test(text),
      false,
      `Found bare grammar label in ${source}: ${text}`
    );
  };

  for (const lesson of CURRICULUM_LESSONS) {
    inspectText(`${lesson.id}.title`, lesson.title);
    inspectText(`${lesson.id}.subtitle`, lesson.subtitle);
    inspectText(`${lesson.id}.understand`, lesson.understand.explanation);
    for (const opt of lesson.exploreOptions) {
      inspectText(`${lesson.id}.${opt.id}.label`, opt.label);
      inspectText(`${lesson.id}.${opt.id}.explanation`, opt.explanation);
    }
    for (const ex of lesson.exercises) {
      inspectText(`${lesson.id}.${ex.id}.prompt`, ex.prompt);
      inspectText(`${lesson.id}.${ex.id}.hint`, ex.hint);
      inspectText(`${lesson.id}.${ex.id}.explanation`, ex.explanation);
    }
  }

  for (const card of VOCAB_DECK_CATALOG) {
    inspectText(`vocab.${card.id}.meaning`, card.meaning);
    inspectText(`vocab.${card.id}.memoryNote`, card.memoryNote);
    inspectText(`vocab.${card.id}.contrastPair`, card.contrastPair);
  }

  for (const c of WORD_DETECTIVE_CASES) {
    inspectText(`detective.${c.id}.explanation`, c.explanation);
    inspectText(`detective.${c.id}.cautionNote`, c.cautionNote);
  }

  for (const nugget of DAILY_GRAMMAR_NUGGETS) {
    inspectText(`nugget.${nugget.id}.tip`, nugget.tip);
    inspectText(`nugget.${nugget.id}.exampleCorrect`, nugget.exampleCorrect);
    inspectText(`nugget.${nugget.id}.exampleContrast`, nugget.exampleContrast);
  }
});

test('daily goal coin bonus awards once per day when todayXp hits dailyGoalXp and resets on a new day', () => {
  const initial = {
    ...createInitialProgress('teens', '2026-11-23'),
    dailyGoalXp: 30,
  };
  const startCoins = initial.coins;

  // Step 1: Solve a detective case (15 XP < 30 daily goal) -> normal 10 coins, 0 daily goal bonus
  const r1 = solveDetectiveCaseInProgress(initial, 'wd-unhappy', 15, '2026-11-23');
  assert.equal(r1.awardedCoins, 10);
  assert.equal(r1.dailyGoalCoinsAwarded, 0);
  assert.equal(r1.nextProgress.coins, startCoins + 10);
  assert.equal(r1.nextProgress.lastDailyGoalCoinDateIso, null);

  // Step 2: Solve a physics puzzle (20 XP -> todayXp = 35 >= 30) -> triggers DAILY_GOAL_COIN_BONUS (+25)
  const r2 = solvePhysicsPuzzleInProgress(r1.nextProgress, 'pz-1', 20, '2026-11-23');
  assert.equal(r2.dailyGoalCoinsAwarded, DAILY_GOAL_COIN_BONUS);
  assert.equal(r2.awardedCoins, 12 + DAILY_GOAL_COIN_BONUS);
  assert.equal(r2.nextProgress.lastDailyGoalCoinDateIso, '2026-11-23');
  assert.equal(r2.nextProgress.coins, startCoins + 10 + 12 + DAILY_GOAL_COIN_BONUS);

  // Step 3: Another reward on same day must NOT double-award daily goal bonus
  const r3 = recordKidsAlphabetProgressInProgress(
    r2.nextProgress,
    { letter: 'A', xpReward: 10 },
    '2026-11-23'
  );
  assert.equal(r3.dailyGoalCoinsAwarded, 0);
  assert.equal(r3.awardedCoins, 5);

  // Step 4: New day resets todayXp and allows earning daily goal bonus again
  const lesson = CURRICULUM_LESSONS[0];
  const r4 = completeLessonInProgress(r3.nextProgress, {
    lesson,
    earnedXp: 30,
    firstAttemptCorrectCount: 5,
    totalCount: 5,
    todayIso: '2026-11-24',
  });
  assert.equal(r4.dailyGoalCoinsAwarded, DAILY_GOAL_COIN_BONUS);
  assert.equal(r4.nextProgress.lastDailyGoalCoinDateIso, '2026-11-24');
  assert.ok(r4.awardedCoins > DAILY_GOAL_COIN_BONUS);
});

test('Cat Gambit persistence awards banked coins and XP on cashout and preserves account balance on bust', () => {
  const initial = createInitialProgress('teens', '2026-12-02');
  const cashout = recordCatGambitRunInProgress(initial, {
    bankedCoins: 85,
    bankedXp: 70,
    scoreValue: 920,
    won: true,
    todayIso: '2026-12-02',
  });
  assert.equal(cashout.awardedCoins, 85 + DAILY_GOAL_COIN_BONUS);
  assert.equal(cashout.awardedXp, 70);
  assert.equal(cashout.nextProgress.gambitBestScore, 920);
  assert.equal(cashout.nextProgress.gambitRunsWon, 1);
  assert.equal(cashout.nextProgress.gambitRunsCompleted, 1);

  const bust = recordCatGambitRunInProgress(cashout.nextProgress, {
    bankedCoins: 0,
    bankedXp: 0,
    scoreValue: 45,
    won: false,
    todayIso: '2026-12-02',
  });
  assert.equal(bust.awardedCoins, 0);
  assert.equal(bust.awardedXp, 0);
  assert.equal(bust.nextProgress.coins, cashout.nextProgress.coins);
  assert.equal(bust.nextProgress.xp, cashout.nextProgress.xp);
  assert.equal(bust.nextProgress.gambitBestScore, 920);
  assert.equal(bust.nextProgress.gambitRunsCompleted, 2);
  assert.equal(bust.nextProgress.gambitRunsWon, 1);
});
