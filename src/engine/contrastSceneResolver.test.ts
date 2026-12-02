import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { resolveExerciseContrastPair } from './contrastSceneResolver';
import { ExerciseItem } from '../types/learning';

function findExercise(lessonId: string, exerciseId: string): ExerciseItem {
  const lesson = CURRICULUM_LESSONS.find((l) => l.id === lessonId);
  assert.ok(lesson, `Missing lesson ${lessonId}`);
  const ex = lesson.exercises.find((e) => e.id === exerciseId);
  assert.ok(ex, `Missing exercise ${exerciseId} in ${lessonId}`);
  return ex;
}

test('resolves distinct 3D contrast scenes for Position & Movement tunnel vs over/under wrong choice', () => {
  const ex = findExercise('position-and-movement', 'pm-choose-1');
  const pair = resolveExerciseContrastPair(ex, 'The cat jumps over the tunnel.', 'wrong');
  assert.ok(pair);
  assert.equal(pair.correctSide.scene.sceneId, 'tunnel-path');
  assert.equal(pair.correctSide.scene.action, 'moveThrough');
  assert.equal(pair.incorrectSide.scene.sceneId, 'fence');
  assert.equal(pair.incorrectSide.scene.action, 'jumpOver');
  assert.equal(pair.incorrectSide.badge, 'Your Incorrect Choice');
});

test('resolves distinct 3D contrast scenes for In / On / At place & time exercises', () => {
  const placeEx = findExercise('in-on-at', 'ioa-choose-1');
  const placePair = resolveExerciseContrastPair(placeEx, 'The cat is in the door.', 'wrong');
  assert.ok(placePair);
  assert.equal(placePair.correctSide.scene.sceneId, 'doorway');
  assert.equal(placePair.correctSide.scene.action, 'waitBeside');
  assert.equal(placePair.incorrectSide.scene.sceneId, 'box-place');
  assert.equal(placePair.incorrectSide.scene.action, 'sitInside');

  const timeErrEx = findExercise('in-on-at', 'ioa-apply-error');
  const timePair = resolveExerciseContrastPair(timeErrEx, 'My dentist appointment is at Monday.', 'wrong');
  assert.ok(timePair);
  assert.equal(timePair.correctSide.scene.timeDisplay?.kind, 'day');
  assert.equal(timePair.incorrectSide.scene.timeDisplay?.kind, 'clock');
});

test('resolves contrasting 3D scenes when user answers correctly (proactive contrast preview)', () => {
  const ex = findExercise('in-on-at', 'ioa-apply-gap');
  const pair = resolveExerciseContrastPair(ex, 'in / on', 'correct');
  assert.ok(pair);
  assert.equal(pair.correctSide.label, 'in / on');
  assert.notEqual(pair.incorrectSide.label, pair.correctSide.label);
  assert.equal(pair.incorrectSide.badge, 'Contrasting Choice');
  assert.notDeepEqual(pair.correctSide.scene, pair.incorrectSide.scene);
});

test('resolves exact scene choices for choose-scene, drag-position, and switch-compare exercises', () => {
  const dragEx = findExercise('position-and-movement', 'pm-apply-drag');
  const dragPair = resolveExerciseContrastPair(dragEx, 'climb-down', 'wrong');
  assert.ok(dragPair);
  assert.equal(dragPair.correctSide.scene.action, 'climbUp');
  assert.equal(dragPair.incorrectSide.scene.action, 'climbDown');

  const switchEx = findExercise('borrow-lend', 'bl-apply-switch');
  const switchPair = resolveExerciseContrastPair(switchEx, 'lent', 'wrong');
  assert.ok(switchPair);
  assert.equal(switchPair.correctSide.scene.action, 'receiveObject');
  assert.equal(switchPair.incorrectSide.scene.action, 'giveObject');

  const sceneEx = findExercise('bring-take', 'bt-choose-2');
  const scenePair = resolveExerciseContrastPair(sceneEx, 'scene-bring', 'wrong');
  assert.ok(scenePair);
  assert.equal(scenePair.correctSide.scene.action, 'giveObject');
  assert.equal(scenePair.incorrectSide.scene.action, 'receiveObject');
});

test('resolves [a] static brush vs [to ->] brush and phrasal verb gaze vectors cleanly', () => {
  const brushEx = findExercise('build-a-sentence', 'bs-choose-brush');
  const brushPair = resolveExerciseContrastPair(brushEx, 'to', 'wrong');
  assert.ok(brushPair);
  assert.equal(brushPair.correctSide.scene.sceneId, 'table-counter');
  assert.equal(brushPair.incorrectSide.scene.sceneId, 'two-cats-exchange');

  const lookEx = findExercise('phrasal-verbs-picture', 'pv-choose-look');
  const lookPair = resolveExerciseContrastPair(
    lookEx,
    'The cat looks into the bird on the perch.',
    'wrong'
  );
  assert.ok(lookPair);
  assert.equal(lookPair.correctSide.scene.sceneId, 'bird-perch');
  assert.equal(lookPair.correctSide.scene.action, 'noticeBird');
  assert.equal(lookPair.incorrectSide.scene.sceneId, 'box-place');
  assert.equal(lookPair.incorrectSide.scene.action, 'inspectClues');
});

test('every exercise across all 28 lessons resolves a non-null contrast pair with zero bare textbook jargon', () => {
  const bareJargonRegex =
    /\((Noun|Verb|Adj|adj|adj\.|tool|action|subject|verb|object|noun|preposition|Adjective|adverb|Subject \+ Verb \+ Object)\)/;

  for (const lesson of CURRICULUM_LESSONS) {
    for (const ex of lesson.exercises) {
      const wrongCandidate =
        ex.options?.find((o) => o !== ex.correctAnswer) ??
        ex.sceneChoices?.find((c) => c.id !== ex.correctAnswer)?.id ??
        ex.positionTargets?.find((t) => t.id !== ex.correctAnswer)?.id ??
        ex.compareOptions?.find((o) => o.id !== ex.correctAnswer)?.id ??
        ex.erroneousSentence ??
        '';

      const pair = resolveExerciseContrastPair(ex, wrongCandidate, wrongCandidate ? 'wrong' : 'correct');
      assert.ok(pair, `Expected contrast pair for ${lesson.id}/${ex.id}`);
      assert.ok(pair.correctSide.scene.sceneId.length > 0);
      assert.ok(pair.incorrectSide.scene.sceneId.length > 0);
      assert.equal(
        bareJargonRegex.test(pair.correctSide.explanation + ' ' + pair.incorrectSide.explanation),
        false,
        `Found bare jargon in contrast explanation for ${lesson.id}/${ex.id}`
      );
    }
  }
});
