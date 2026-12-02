import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import type { CatAction, CatMood, SceneId, ScenePropItem, SceneSpec } from '../types/learning';

const VALID_SCENE_IDS = new Set<SceneId>([
  'studio-neutral',
  'fish-meal',
  'box-place',
  'table-counter',
  'doorway',
  'calendar-clock',
  'tunnel-path',
  'stairs',
  'fence',
  'sofa',
  'rug-chair',
  'toy-back',
  'two-cats-exchange',
  'requester-path',
  'fallen-bowl',
  'headphones-music',
  'bird-perch',
  'classroom-lecture',
  'tiny-vs-fit-box',
  'word-blocks',
  'shop-counter',
  'cushion-stool',
  'passive-stage',
  'clause-bridge',
  'cozy-lounge',
]);

const VALID_ACTIONS = new Set<CatAction>([
  'idle',
  'eatFish',
  'sleep',
  'sitInside',
  'sitOn',
  'waitBeside',
  'jumpInto',
  'jumpOutOf',
  'moveThrough',
  'jumpOff',
  'climbUp',
  'climbDown',
  'jumpOver',
  'hideUnder',
  'moveAcross',
  'movePast',
  'giveObject',
  'receiveObject',
  'searchFor',
  'discover',
  'listenTo',
  'noticeSound',
  'speakTo',
  'whisperTo',
  'watchBird',
  'noticeBird',
  'lookBored',
  'lecture',
  'squeezeFail',
  'fitComfortably',
  'smileHappy',
  'lookHungry',
  'inspectClues',
  'runShop',
  'runFast',
  'calmDown',
  'recoverRest',
  'compareBig',
  'focusAgent',
  'focusReceiver',
  'linkCauseEffect',
  'invertClauses',
  'correlateRise',
  'stretchBow',
  'pounceSpring',
  'kneadPaws',
  'knockOver',
  'peekOut',
  'sayWords',
  'tellListener',
  'doTask',
  'makeBuild',
  'riseSelf',
  'raiseObject',
  'remindTrigger',
  'waveHello',
  'hoverAbove',
  'sitBehind',
  'sitInFront',
  'sitBetween',
  'brushCat',
]);

const VALID_MOODS = new Set<CatMood>([
  'idle',
  'happy',
  'curious',
  'sleepy',
  'teaching',
  'bored',
  'surprised',
]);

const VALID_PROP_ITEMS = new Set<ScenePropItem>([
  'brush',
  'milk',
  'book',
  'key',
  'ball',
  'gift',
  'cup',
  'umbrella',
  'lamp',
  'letter',
  'hat',
  'mirror',
  'phone',
  'treat',
  'coat',
  'window',
  'fish',
  'camera',
  'ticket',
  'piano',
]);

const VALID_SECONDARY_PROPS = new Set(['bowl', 'window', 'brush']);
const VALID_BOX_SIZES = new Set(['normal', 'tiny', 'adequate']);
const VALID_TIME_KINDS = new Set(['month', 'day', 'clock']);

interface TaggedScene {
  label: string;
  scene: SceneSpec;
  isTopLevelOrContrast: boolean;
}

function collectAllScenes(): TaggedScene[] {
  const out: TaggedScene[] = [];
  for (const lesson of CURRICULUM_LESSONS) {
    out.push({
      label: `L${lesson.order} (${lesson.id}) defaultScene`,
      scene: lesson.defaultScene,
      isTopLevelOrContrast: true,
    });
    for (const opt of lesson.exploreOptions) {
      out.push({
        label: `L${lesson.order} (${lesson.id}) explore:${opt.id}`,
        scene: opt.scene,
        isTopLevelOrContrast: true,
      });
    }
    if (lesson.understand.contrastA) {
      out.push({
        label: `L${lesson.order} (${lesson.id}) understandA`,
        scene: lesson.understand.contrastA.scene,
        isTopLevelOrContrast: true,
      });
    }
    if (lesson.understand.contrastB) {
      out.push({
        label: `L${lesson.order} (${lesson.id}) understandB`,
        scene: lesson.understand.contrastB.scene,
        isTopLevelOrContrast: true,
      });
    }
    for (const ex of lesson.exercises) {
      out.push({
        label: `L${lesson.order} (${lesson.id}) ex:${ex.id}`,
        scene: ex.scene,
        isTopLevelOrContrast: true,
      });
      if (ex.sceneChoices) {
        for (const sc of ex.sceneChoices) {
          out.push({
            label: `L${lesson.order} (${lesson.id}) ex:${ex.id} choice:${sc.id}`,
            scene: sc.scene,
            isTopLevelOrContrast: false,
          });
        }
      }
      if (ex.contrastScenes) {
        for (const [k, cs] of Object.entries(ex.contrastScenes)) {
          out.push({
            label: `L${lesson.order} (${lesson.id}) ex:${ex.id} contrast:${k}`,
            scene: cs.scene,
            isTopLevelOrContrast: false,
          });
        }
      }
    }
  }
  for (const wd of WORD_DETECTIVE_CASES) {
    out.push({
      label: `WD (${wd.id}) scene`,
      scene: wd.scene,
      isTopLevelOrContrast: true,
    });
    if (wd.contrast) {
      out.push({
        label: `WD (${wd.id}) contrastA`,
        scene: wd.contrast.sceneA,
        isTopLevelOrContrast: true,
      });
      out.push({
        label: `WD (${wd.id}) contrastB`,
        scene: wd.contrast.sceneB,
        isTopLevelOrContrast: true,
      });
    }
  }
  return out;
}

test('every SceneSpec across all 311 lessons and Word Detective cases has valid enums and complete scene flags', () => {
  assert.equal(CURRICULUM_LESSONS.length, 311, 'Expected all 311 curriculum lessons');
  const tagged = collectAllScenes();
  assert.ok(tagged.length > 2000, `Expected 2000+ scenes audited, got ${tagged.length}`);

  for (const { label, scene } of tagged) {
    assert.ok(VALID_SCENE_IDS.has(scene.sceneId), `${label}: invalid sceneId "${scene.sceneId}"`);
    assert.ok(VALID_ACTIONS.has(scene.action), `${label}: invalid action "${scene.action}"`);
    assert.ok(VALID_MOODS.has(scene.mood), `${label}: invalid mood "${scene.mood}"`);
    assert.ok(scene.accessibleText.trim().length > 0, `${label}: empty accessibleText`);
    assert.ok(scene.caption.trim().length > 0, `${label}: empty caption`);

    if (scene.propItem !== undefined) {
      assert.ok(VALID_PROP_ITEMS.has(scene.propItem), `${label}: invalid propItem "${scene.propItem}"`);
    }
    if (scene.secondaryProp !== undefined) {
      assert.ok(
        VALID_SECONDARY_PROPS.has(scene.secondaryProp),
        `${label}: invalid secondaryProp "${scene.secondaryProp}"`
      );
    }
    if (scene.boxSize !== undefined) {
      assert.ok(VALID_BOX_SIZES.has(scene.boxSize), `${label}: invalid boxSize "${scene.boxSize}"`);
    }
    if (scene.characterCount !== undefined) {
      assert.ok(
        scene.characterCount === 1 || scene.characterCount === 2 || scene.characterCount === 3,
        `${label}: invalid characterCount "${scene.characterCount}"`
      );
    }

    if (scene.sceneId === 'calendar-clock') {
      assert.ok(scene.timeDisplay, `${label}: calendar-clock missing timeDisplay`);
      assert.ok(
        VALID_TIME_KINDS.has(scene.timeDisplay.kind),
        `${label}: invalid timeDisplay.kind "${scene.timeDisplay.kind}"`
      );
      assert.ok(scene.timeDisplay.label.trim().length > 0, `${label}: empty timeDisplay.label`);
    }
    if (scene.sceneId === 'bird-perch') {
      assert.equal(typeof scene.showBird, 'boolean', `${label}: bird-perch must set boolean showBird`);
    }
    if (scene.sceneId === 'headphones-music') {
      assert.equal(
        typeof scene.showHeadphones,
        'boolean',
        `${label}: headphones-music must set boolean showHeadphones`
      );
    }
    if (scene.sceneId === 'fallen-bowl') {
      assert.equal(scene.showFallenBowl, true, `${label}: fallen-bowl must set showFallenBowl: true`);
    }
    if (scene.sceneId === 'tiny-vs-fit-box') {
      assert.ok(scene.boxSize, `${label}: tiny-vs-fit-box must set boxSize`);
    }
    if (scene.sceneId === 'two-cats-exchange') {
      assert.ok(
        (scene.characterCount ?? 0) >= 2,
        `${label}: two-cats-exchange must set characterCount >= 2`
      );
    }
    if (scene.sceneId === 'toy-back') {
      assert.equal(typeof scene.showToyItem, 'boolean', `${label}: toy-back must set boolean showToyItem`);
    }
  }
});

test('key physical-prop scenes in Lesson 01, Lesson 138, and Word Detective match exact expectations', () => {
  const lesson1 = CURRICULUM_LESSONS.find((l) => l.id === 'build-a-sentence');
  assert.ok(lesson1, 'Lesson 1 build-a-sentence must exist');

  const brushExplore = lesson1.exploreOptions.find((o) => o.id === 'brush-shift');
  assert.ok(brushExplore);
  assert.equal(brushExplore.scene.action, 'brushCat');
  assert.equal(brushExplore.scene.propItem, 'brush');

  const chooseBrush = lesson1.exercises.find((e) => e.id === 'bs-choose-brush');
  assert.ok(chooseBrush);
  assert.equal(chooseBrush.scene.sceneId, 'table-counter');
  assert.equal(chooseBrush.scene.propItem, 'brush');
  assert.equal(chooseBrush.scene.secondaryProp, 'bowl');

  const applyMilk = lesson1.exercises.find((e) => e.id === 'bs-apply-error');
  assert.ok(applyMilk);
  assert.equal(applyMilk.scene.propItem, 'milk');

  const wdBrush = WORD_DETECTIVE_CASES.find((c) => c.id === 'wd-brush');
  assert.ok(wdBrush);
  assert.equal(wdBrush.scene.action, 'brushCat');
  assert.equal(wdBrush.scene.propItem, 'brush');
  assert.equal(wdBrush.contrast?.sceneA.propItem, 'brush');
  assert.equal(wdBrush.contrast?.sceneA.secondaryProp, 'bowl');
  assert.equal(wdBrush.contrast?.sceneB.action, 'brushCat');
  assert.equal(wdBrush.contrast?.sceneB.propItem, 'brush');

  const lesson138 = CURRICULUM_LESSONS.find((l) => l.id === 'past-perfect-sequence');
  assert.ok(lesson138);
  const byTheTime = lesson138.exploreOptions.find((o) => o.id === 'pps-by-the-time');
  assert.ok(byTheTime);
  assert.equal(byTheTime.scene.showBird, false);

  const pps1 = lesson138.exercises.find((e) => e.id === 'pps-1');
  assert.ok(pps1);
  assert.equal(pps1.scene.sceneId, 'toy-back');
  assert.equal(pps1.scene.showToyItem, false);
});

test('prop-to-sentence and New context scenes match exact subject props and preserve them in contrast resolution', async () => {
  const { resolveExerciseContrastPair } = await import('../engine/contrastSceneResolver');

  const inFrontLesson = CURRICULUM_LESSONS.find((l) => l.id === 'in-front-behind-between');
  assert.ok(inFrontLesson, 'Lesson in-front-behind-between must exist');
  const ifbbEx4 = inFrontLesson.exercises.find((e) => e.id === 'ifbb-ex-4');
  assert.ok(ifbbEx4, 'ifbb-ex-4 must exist');
  assert.equal(ifbbEx4.scene.sceneId, 'sofa');
  assert.equal(ifbbEx4.scene.action, 'sitBehind');

  const sofaContrast = resolveExerciseContrastPair(ifbbEx4, 'in front of', 'wrong');
  assert.ok(sofaContrast);
  assert.equal(sofaContrast.correctSide.scene.sceneId, 'sofa');
  assert.equal(sofaContrast.incorrectSide.scene.sceneId, 'sofa');

  const tooEnoughLesson = CURRICULUM_LESSONS.find((l) => l.id === 'too-enough');
  assert.ok(tooEnoughLesson, 'Lesson too-enough must exist');
  const teTransfer = tooEnoughLesson.exercises.find((e) => e.id === 'te-apply-transfer');
  assert.ok(teTransfer, 'te-apply-transfer must exist');
  assert.equal(teTransfer.scene.sceneId, 'table-counter');
  assert.equal(teTransfer.scene.propItem, 'cup');
  assert.equal(teTransfer.scene.mood, 'surprised');

  const teaContrast = resolveExerciseContrastPair(teTransfer, 'hot enough', 'wrong');
  assert.ok(teaContrast);
  assert.equal(teaContrast.correctSide.scene.sceneId, 'table-counter');
  assert.equal(teaContrast.correctSide.scene.propItem, 'cup');
  assert.equal(teaContrast.incorrectSide.scene.sceneId, 'table-counter');
  assert.equal(teaContrast.incorrectSide.scene.propItem, 'cup');

  const teError = tooEnoughLesson.exercises.find((e) => e.id === 'te-apply-error');
  assert.ok(teError);
  assert.equal(teError.scene.sceneId, 'shop-counter');
  assert.equal(teError.scene.propItem, 'coat');

  const riseRaise2 = CURRICULUM_LESSONS.find((l) => l.id === 'rise-raise');
  const rr2Typed5 = riseRaise2?.exercises.find((e) => e.id === 'rr2-typed-5');
  assert.ok(rr2Typed5);
  assert.equal(rr2Typed5.scene.propItem, 'cup');

  const reflexiveLesson = CURRICULUM_LESSONS.find((l) => l.id === 'b1-reflexive-vs-reciprocal');
  const rvr3 = reflexiveLesson?.exercises.find((e) => e.id === 'rvr-3');
  assert.ok(rvr3);
  assert.equal(rvr3.scene.propItem, 'mirror');
});

