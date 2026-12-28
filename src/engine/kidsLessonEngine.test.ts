import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS_12 } from '../data/lessons12';
import { LESSONS_PROMOTED } from '../data/lessonsPromoted';
import {
  applyKidsExerciseOverride,
  applyKidsExploreOverride,
  filterExercisesForTrack,
  getKidsLessonOverride,
  getKidsVisualSteps,
  getNextStageForKids,
  groupExploreOptionsForKids,
  isKidsLessonMode,
} from './kidsLessonEngine';

const FIRST_SIX_IDS = [
  'build-a-sentence',
  'subject-pronouns',
  'am-is-are',
  'in-on-at',
  'position-and-movement',
  'in-front-behind-between',
];

const JARGON_REGEX =
  /\b(domino|vector|anchor|boundary|occlusion|sightline|packaging|cluster|trajectory)\b/i;

test('isKidsLessonMode matches only kids track', () => {
  assert.equal(isKidsLessonMode('kids'), true);
  assert.equal(isKidsLessonMode('teens'), false);
  assert.equal(isKidsLessonMode('adults'), false);
});

test('all first 6 A1 lessons have jargon-free kid overrides', () => {
  const all = [...LESSONS_12, ...LESSONS_PROMOTED];
  for (const id of FIRST_SIX_IDS) {
    const lesson = all.find((l) => l.id === id);
    assert.ok(lesson, `lesson ${id} exists`);
    const override = getKidsLessonOverride(id);
    assert.ok(override, `kids override exists for ${id}`);
    assert.doesNotMatch(override.subtitle, JARGON_REGEX, `${id} subtitle has no jargon`);

    for (const opt of lesson.exploreOptions) {
      const mapped = applyKidsExploreOverride(id, opt);
      assert.doesNotMatch(mapped.label, JARGON_REGEX, `${id}/${opt.id} label has no jargon`);
      assert.doesNotMatch(
        mapped.explanation,
        JARGON_REGEX,
        `${id}/${opt.id} explanation has no jargon`
      );
      assert.ok(mapped.label.length <= 18, `${id}/${opt.id} label is short`);
    }

    const kidsExercises = filterExercisesForTrack(lesson.exercises, 'kids', lesson.estimatedLevel);
    for (const ex of kidsExercises) {
      const mapped = applyKidsExerciseOverride(id, ex);
      assert.doesNotMatch(mapped.prompt, JARGON_REGEX, `${id}/${ex.id} prompt has no jargon`);
      assert.doesNotMatch(mapped.hint, JARGON_REGEX, `${id}/${ex.id} hint has no jargon`);
      assert.doesNotMatch(
        mapped.explanation,
        JARGON_REGEX,
        `${id}/${ex.id} explanation has no jargon`
      );
    }
  }
});

test('filterExercisesForTrack skips typed-answer and correct-error on A1 for kids only', () => {
  const buildSentence = LESSONS_12.find((l) => l.id === 'build-a-sentence')!;
  const kidsList = filterExercisesForTrack(buildSentence.exercises, 'kids', 'A1');
  assert.ok(kidsList.length > 0 && kidsList.length < buildSentence.exercises.length);
  assert.equal(
    kidsList.some((e) => e.type === 'typed-answer' || e.type === 'correct-error'),
    false
  );

  const adultsList = filterExercisesForTrack(buildSentence.exercises, 'adults', 'A1');
  assert.equal(adultsList.length, buildSentence.exercises.length);

  const b1KidsList = filterExercisesForTrack(buildSentence.exercises, 'kids', 'B1');
  assert.equal(b1KidsList.length, buildSentence.exercises.length);
});

test('groupExploreOptionsForKids splits 12 prepositions into 3 groups of 4', () => {
  const pm = LESSONS_12.find((l) => l.id === 'position-and-movement')!;
  const groups = groupExploreOptionsForKids(pm.exploreOptions, 4);
  assert.equal(groups.length, 3);
  assert.deepEqual(
    groups.map((g) => g.length),
    [4, 4, 4]
  );

  const amIsAre = LESSONS_12.find((l) => l.id === 'am-is-are')!;
  assert.equal(groupExploreOptionsForKids(amIsAre.exploreOptions, 4).length, 1);
});

test('kids visual flow uses 3 steps and skips understand stage', () => {
  const stepsExplore = getKidsVisualSteps('explore');
  assert.deepEqual(
    stepsExplore.map((s) => [s.id, s.active, s.done]),
    [
      ['watch', true, false],
      ['pick', false, false],
      ['build', false, false],
    ]
  );

  const stepsBuild = getKidsVisualSteps('apply');
  assert.deepEqual(
    stepsBuild.map((s) => [s.id, s.active, s.done]),
    [
      ['watch', false, true],
      ['pick', false, true],
      ['build', true, false],
    ]
  );

  const pm = LESSONS_12.find((l) => l.id === 'position-and-movement')!;
  const kidsEx = filterExercisesForTrack(pm.exercises, 'kids', 'A1');
  assert.equal(getNextStageForKids('explore', kidsEx, []), 'choose');
  assert.equal(getNextStageForKids('choose', kidsEx, []), 'build');
  assert.equal(getNextStageForKids('build', kidsEx, []), 'apply');
  assert.equal(getNextStageForKids('apply', kidsEx, []), 'done');
  assert.equal(getNextStageForKids('apply', kidsEx, ['pm-choose-1']), 'review');
});

test('withKidsSceneCaption replaces physics captions cleanly', async () => {
  const { withKidsSceneCaption } = await import('./kidsLessonEngine');
  const raw = { caption: 'The cat eats fish. · Forward force chain' };
  assert.equal(withKidsSceneCaption(raw, 'The cat eats fish.').caption, 'The cat eats fish.');
  assert.equal(withKidsSceneCaption(raw).caption, 'The cat eats fish.');
});
