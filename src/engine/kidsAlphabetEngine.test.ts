import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KIDS_ALPHABET_GROUPS,
  KIDS_ALPHABET_LETTERS,
  KIDS_FIRST_WORDS,
} from '../data/kidsAlphabet';
import {
  buildAlphabetExploreBlocks,
  buildAlphabetHuntRound,
  buildAlphabetSpellBlocks,
  buildAutoAssembleSpellIds,
  evaluateHuntCubePick,
  evaluateSpellCubePick,
  getAlphabetGroupForLetter,
  getAlphabetLetterByChar,
  getKidsWordsBySet,
} from './kidsAlphabetEngine';
import {
  buildWordAssemblyPlan,
  evaluateWordAssemblyTimeline,
} from './wordAssemblyEngine';
import {
  createInitialProgress,
  recordKidsAlphabetProgressInProgress,
} from './progressEngine';

test('Kids Alphabet covers all 26 A-Z letters across 5 clean groups with valid scenes', () => {
  assert.equal(KIDS_ALPHABET_LETTERS.length, 26);
  const uniqueLetters = new Set(KIDS_ALPHABET_LETTERS.map((l) => l.letter));
  assert.equal(uniqueLetters.size, 26);

  const groupedTotal = KIDS_ALPHABET_GROUPS.reduce((sum, g) => sum + g.letters.length, 0);
  assert.equal(groupedTotal, 26);

  for (const item of KIDS_ALPHABET_LETTERS) {
    assert.ok(item.lowercase.length === 1);
    assert.ok(item.phonicsSound.length > 0);
    assert.ok(item.word.length > 0);
    assert.ok(item.actionScene.sceneId);
    assert.ok(item.actionScene.action);
  }
});

test('Explore mode builds scattered letter cubes with no back rail and bounces selected cube', () => {
  const { blocks } = buildAlphabetExploreBlocks(0);
  assert.equal(blocks.length, 5);
  assert.deepEqual(
    blocks.map((b) => b.text),
    ['A', 'B', 'C', 'D', 'E']
  );

  const plan = buildWordAssemblyPlan(blocks, 'alphabet-explore', 'explore-0');
  assert.equal(plan.slots.length, 0);
  assert.equal(plan.railWidth, 0);
  assert.equal(plan.blocks.length, 5);

  const midPose = evaluateWordAssemblyTimeline({
    plan,
    collectedIds: ['letter-C'],
    progress: 0.62,
    singleStepMode: true,
  });
  assert.equal(midPose.cubes['letter-C'].state, 'celebrating');
  assert.ok(midPose.cubes['letter-C'].pos.y > plan.blocks[2].scatterPos.y);
  assert.equal(midPose.cubes['letter-A'].state, 'scattered');
});

test('Spell Words builds cubes + distractors cleanly including repeated letters like BALL and BOOK', () => {
  assert.equal(KIDS_FIRST_WORDS.length, 30);
  assert.equal(getKidsWordsBySet('starter').length, 15);
  assert.equal(getKidsWordsBySet('explorer').length, 15);
  const wordIds = new Set(KIDS_FIRST_WORDS.map((w) => w.id));
  assert.equal(wordIds.size, 30);

  const ballWord = KIDS_FIRST_WORDS.find((w) => w.word === 'BALL');
  assert.ok(ballWord);
  const built = buildAlphabetSpellBlocks(ballWord);
  assert.equal(built.slotCount, 4);
  assert.equal(built.blocks.length, 4 + ballWord.extraLetters.length);

  // Pick B, then A, then first L, then reject already-picked L, then pick second L
  const bBlock = built.blocks.find((b) => b.text === 'B')!;
  const aBlock = built.blocks.find((b) => b.text === 'A')!;
  const lBlocks = built.blocks.filter((b) => b.text === 'L');
  assert.equal(lBlocks.length, 2);

  let collected: string[] = [];
  const step1 = evaluateSpellCubePick('BALL', collected, built.blocks, bBlock.id);
  assert.equal(step1.accepted, true);
  collected = step1.nextCollectedIds;

  // Wrong next letter should be rejected cleanly
  const wrongStep = evaluateSpellCubePick('BALL', collected, built.blocks, lBlocks[0].id);
  assert.equal(wrongStep.accepted, false);
  assert.equal(wrongStep.expectedChar, 'A');

  const step2 = evaluateSpellCubePick('BALL', collected, built.blocks, aBlock.id);
  assert.equal(step2.accepted, true);
  collected = step2.nextCollectedIds;

  const step3 = evaluateSpellCubePick('BALL', collected, built.blocks, lBlocks[0].id);
  assert.equal(step3.accepted, true);
  collected = step3.nextCollectedIds;

  // Trying the exact same L cube ID again fails with alreadyPicked
  const dupStep = evaluateSpellCubePick('BALL', collected, built.blocks, lBlocks[0].id);
  assert.equal(dupStep.accepted, false);
  assert.equal(dupStep.alreadyPicked, true);

  const step4 = evaluateSpellCubePick('BALL', collected, built.blocks, lBlocks[1].id);
  assert.equal(step4.accepted, true);
  assert.equal(step4.isComplete, true);
  assert.equal(step4.nextCollectedIds.length, 4);
});

test('Carry and Push delivery styles animate cubes into exact word slots without overlap', () => {
  const catWord = KIDS_FIRST_WORDS.find((w) => w.word === 'CAT')!;
  const { blocks, slotCount } = buildAlphabetSpellBlocks(catWord);
  const autoIds = buildAutoAssembleSpellIds('CAT', blocks, []);
  assert.equal(autoIds.length, 3);

  const pushPlan = buildWordAssemblyPlan(blocks, 'alphabet-spell', 'spell-push', {
    deliveryStyle: 'push',
    slotCount,
  });
  assert.equal(pushPlan.deliveryStyle, 'push');
  assert.equal(pushPlan.slots.length, 3);

  const pushingPose = evaluateWordAssemblyTimeline({
    plan: pushPlan,
    collectedIds: [autoIds[0]],
    progress: 0.55,
    singleStepMode: true,
  });
  assert.equal(pushingPose.cubes[autoIds[0]].state, 'pushing');
  assert.ok(Math.abs(pushingPose.catPitch) > 0.05);

  const finalPose = evaluateWordAssemblyTimeline({
    plan: pushPlan,
    collectedIds: autoIds,
    progress: 1,
    singleStepMode: false,
  });
  assert.equal(finalPose.isComplete, true);
  assert.equal(finalPose.cubes[autoIds[0]].slotIndex, 0);
  assert.equal(finalPose.cubes[autoIds[1]].slotIndex, 1);
  assert.equal(finalPose.cubes[autoIds[2]].slotIndex, 2);
});

test('Sound Hunt round creates 5 distinct letter cubes including target and evaluates hits cleanly', () => {
  const round = buildAlphabetHuntRound('M', 2);
  assert.equal(round.target.letter, 'M');
  assert.equal(round.blocks.length, 5);
  const texts = new Set(round.blocks.map((b) => b.text));
  assert.equal(texts.size, 5);
  assert.ok(texts.has('M'));

  const targetBlock = round.blocks.find((b) => b.text === 'M')!;
  const otherBlock = round.blocks.find((b) => b.text !== 'M')!;

  assert.equal(evaluateHuntCubePick('M', round.blocks, targetBlock.id).accepted, true);
  assert.equal(evaluateHuntCubePick('M', round.blocks, otherBlock.id).accepted, false);
  assert.equal(getAlphabetLetterByChar('z').letter, 'Z');
  assert.equal(getAlphabetGroupForLetter('M').label, 'K – O');
});

test('recordKidsAlphabetProgressInProgress awards XP once per letter and word and preserves state', () => {
  const initial = createInitialProgress('kids');
  const r1 = recordKidsAlphabetProgressInProgress(
    initial,
    { letter: 'A', xpReward: 10 },
    '2026-11-28'
  );
  assert.equal(r1.awardedXp, 10);
  assert.equal(r1.alreadyRecorded, false);
  assert.deepEqual(r1.nextProgress.kidsAlphabetLetters, ['A']);

  const r1Repeat = recordKidsAlphabetProgressInProgress(
    r1.nextProgress,
    { letter: 'A', xpReward: 10 },
    '2026-11-28'
  );
  assert.equal(r1Repeat.awardedXp, 0);
  assert.equal(r1Repeat.alreadyRecorded, true);

  const r2 = recordKidsAlphabetProgressInProgress(
    r1Repeat.nextProgress,
    { wordId: 'kw-cat', xpReward: 15 },
    '2026-11-28'
  );
  assert.equal(r2.awardedXp, 15);
  assert.equal(r2.alreadyRecorded, false);
  assert.deepEqual(r2.nextProgress.kidsAlphabetWords, ['kw-cat']);
  assert.equal(r2.nextProgress.xp, 25);
});
