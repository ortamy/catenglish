import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowLowBatteryIndicator } from '../three/catEnergyState';
import { createInitialProgress, recordTalkMicroTaskInProgress } from './progressEngine';
import {
  buildSceneForTalkAction,
  detectSceneFromConversation,
  evaluateGentleCoachTip,
  generateLocalCatReply,
  TALK_MICRO_TASKS,
  TALK_TOPICS,
} from './talkWithCatEngine';

test('Talk with Cat triggers low-battery calm/tired 3D scene when user mentions feeling tired or calming down', () => {
  const baseScene = buildSceneForTalkAction('happy-smile', 'classic', []).scene;

  const calmResolution = detectSceneFromConversation(
    'I feel really tired today, can we calm down?',
    baseScene,
    'pink-teacher',
    ['star-crown']
  );

  assert.equal(calmResolution.matched, true);
  assert.equal(calmResolution.actionId, 'calm-down');
  assert.equal(calmResolution.scene.action, 'calmDown');
  assert.equal(calmResolution.scene.mood, 'sleepy');
  assert.equal(calmResolution.meowMood, 'sleepy');
  assert.equal(shouldShowLowBatteryIndicator(calmResolution.scene), true);
});

test('Talk with Cat maps spatial verbs and prepositions to matching 3D stage actions', () => {
  const baseScene = buildSceneForTalkAction('happy-smile').scene;

  const tunnel = detectSceneFromConversation('Run through the mint tunnel!', baseScene);
  assert.equal(tunnel.matched, true);
  assert.equal(tunnel.actionId, 'tunnel-run');
  assert.equal(tunnel.scene.sceneId, 'tunnel-path');
  assert.equal(tunnel.scene.action, 'moveThrough');

  const fence = detectSceneFromConversation('Jump over the wooden fence', baseScene);
  assert.equal(fence.actionId, 'fence-jump');
  assert.equal(fence.scene.sceneId, 'fence');
  assert.equal(fence.scene.action, 'jumpOver');

  const sofa = detectSceneFromConversation('Hide under the sofa', baseScene);
  assert.equal(sofa.actionId, 'sofa-under');
  assert.equal(sofa.scene.sceneId, 'sofa');
  assert.equal(sofa.scene.action, 'hideUnder');
});

test('generateLocalCatReply completes micro-tasks smoothly, provides hints, and respects difficulty', () => {
  const baseScene = buildSceneForTalkAction('box-jump', 'pink-teacher', ['wizard-hat']).scene;

  const turn1 = generateLocalCatReply({
    userText: 'The cat jumped into the mint box!',
    difficulty: 'easy-a2',
    topicId: 'scene',
    persona: 'pink-teacher',
    equippedOutfits: ['wizard-hat'],
    currentScene: baseScene,
    completedTaskIds: [],
    activeTaskId: 'describe-stage',
  });

  assert.equal(turn1.completedTask?.id, 'describe-stage');
  assert.equal(turn1.completedTask?.coinReward, 12);
  assert.ok(turn1.reply.length > 10);
  assert.ok(turn1.followUpHints.length >= 2);
});

test('evaluateGentleCoachTip offers supportive natural phrasing without harsh rejections', () => {
  const tip1 = evaluateGentleCoachTip('i tired', 'easy-a2');
  assert.ok(tip1 && tip1.includes('I feel tired today!'));

  const tip2 = evaluateGentleCoachTip('cat jump box', 'kids');
  assert.ok(tip2 && tip2.includes('INTO'));

  const noTip = evaluateGentleCoachTip('I feel happy today because it is sunny.', 'natural-b1');
  assert.equal(noTip, undefined);
});

test('TALK_TOPICS and TALK_MICRO_TASKS provide complete multi-level starter content', () => {
  assert.equal(TALK_TOPICS.length, 4);
  assert.equal(TALK_MICRO_TASKS.length, 6);
  for (const topic of TALK_TOPICS) {
    assert.ok(topic.openingByDifficulty.kids.length > 0);
    assert.ok(topic.openingByDifficulty['easy-a2'].length > 0);
    assert.ok(topic.openingByDifficulty['natural-b1'].length > 0);
    assert.ok(topic.hintsByDifficulty.kids.length >= 3);
  }
});

test('recordTalkMicroTaskInProgress awards coins and XP idempotently', () => {
  const initial = createInitialProgress('teens', '2026-11-30');
  const first = recordTalkMicroTaskInProgress(initial, 'warm-up-day', 10, 10, '2026-11-30');
  assert.equal(first.alreadyCompleted, false);
  assert.equal(first.awardedCoins, 10);
  assert.equal(first.awardedXp, 10);
  assert.equal(first.nextProgress.coins, initial.coins + 10);
  assert.equal(first.nextProgress.xp, 10);
  assert.deepEqual(first.nextProgress.talkCompletedTaskIds, ['warm-up-day']);

  const duplicate = recordTalkMicroTaskInProgress(
    first.nextProgress,
    'warm-up-day',
    10,
    10,
    '2026-11-30'
  );
  assert.equal(duplicate.alreadyCompleted, true);
  assert.equal(duplicate.awardedCoins, 0);
  assert.equal(duplicate.awardedXp, 0);
  assert.equal(duplicate.nextProgress.coins, first.nextProgress.coins);
});

test('Talk with Cat defaults to the two-cat cozy-lounge room and alternates speaking/listening turns', () => {
  const starter = buildSceneForTalkAction(TALK_TOPICS[0].defaultActionId, 'pink-teacher', ['star-crown']);
  assert.equal(starter.scene.sceneId, 'cozy-lounge');
  assert.equal(starter.scene.characterCount, 2);
  assert.equal(starter.scene.action, 'speakTo');

  const followUp = generateLocalCatReply({
    userText: 'Today I drank warm tea and read a short book.',
    difficulty: 'easy-a2',
    topicId: 'routine',
    persona: 'pink-teacher',
    equippedOutfits: ['star-crown'],
    currentScene: starter.scene,
    completedTaskIds: [],
    activeTaskId: 'warm-up-day',
    turnCount: 2,
  });

  assert.equal(followUp.scene.sceneId, 'cozy-lounge');
  assert.equal(followUp.scene.characterCount, 2);
  assert.equal(followUp.sceneChanged, true);
});
