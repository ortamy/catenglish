import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { KIDS_ALPHABET_LETTERS, KIDS_FIRST_WORDS } from '../data/kidsAlphabet';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { SPATIAL_QUIZ_BANK } from '../engine/spatialQuizEngine';
import { PHYSICS_PUZZLES } from '../engine/physicsPuzzlesEngine';
import { inferStageTheme } from './dioramaBackdrops';
import type {
  CatAction,
  CatMood,
  SceneGagEffect,
  SceneId,
  ScenePropItem,
  SceneSpec,
  SceneStageTheme,
} from '../types/learning';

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
  'apple',
  'mouse',
  'dish',
  'star',
  'sun',
  'flower',
  'cake',
  'trophy',
  'bag',
]);

const VALID_SECONDARY_PROPS = new Set(['bowl', 'window', 'brush', 'fish', 'soap', 'door', 'flowers']);
const VALID_STAGE_THEMES = new Set<SceneStageTheme>([
  'studio',
  'kitchen',
  'garden',
  'rainy',
  'library',
  'detective',
  'cafe',
  'market',
  'space',
  'arena',
  'classroom',
]);
const VALID_GAG_EFFECTS = new Set<SceneGagEffect>([
  'bubbles',
  'steam',
  'sparkle',
  'scurry',
  'rain',
  'doubleTake',
  'confetti',
]);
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
  for (const letter of KIDS_ALPHABET_LETTERS) {
    out.push({
      label: `KidsABC (${letter.letter}) scene`,
      scene: letter.actionScene,
      isTopLevelOrContrast: true,
    });
  }
  for (const word of KIDS_FIRST_WORDS) {
    out.push({
      label: `KidsFirstWord (${word.word}) scene`,
      scene: word.rewardScene,
      isTopLevelOrContrast: true,
    });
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
    if (scene.propCount !== undefined) {
      assert.ok(
        scene.propCount === 1 || scene.propCount === 2 || scene.propCount === 3 || scene.propCount === 4,
        `${label}: invalid propCount "${scene.propCount}"`
      );
    }
    if (scene.secondaryPropCount !== undefined) {
      assert.ok(
        scene.secondaryPropCount === 1 || scene.secondaryPropCount === 2 || scene.secondaryPropCount === 3,
        `${label}: invalid secondaryPropCount "${scene.secondaryPropCount}"`
      );
    }
    if (scene.stageTheme !== undefined) {
      assert.ok(
        VALID_STAGE_THEMES.has(scene.stageTheme),
        `${label}: invalid stageTheme "${scene.stageTheme}"`
      );
    }
    if (scene.gagEffect !== undefined) {
      assert.ok(
        VALID_GAG_EFFECTS.has(scene.gagEffect),
        `${label}: invalid gagEffect "${scene.gagEffect}"`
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

test('Kids ABC and plural/themed curriculum scenes strictly match text props, counts, and backdrops', () => {
  const letterA = KIDS_ALPHABET_LETTERS.find((l) => l.letter === 'A');
  assert.ok(letterA);
  assert.equal(letterA.actionScene.propItem, 'apple');
  assert.equal(letterA.actionScene.stageTheme, 'kitchen');

  const sunWord = KIDS_FIRST_WORDS.find((w) => w.word === 'SUN');
  assert.ok(sunWord);
  assert.equal(sunWord.rewardScene.propItem, 'sun');
  assert.equal(sunWord.rewardScene.stageTheme, 'garden');

  const starWord = KIDS_FIRST_WORDS.find((w) => w.word === 'STAR');
  assert.ok(starWord);
  assert.equal(starWord.rewardScene.propItem, 'star');
  assert.equal(starWord.rewardScene.stageTheme, 'space');

  const pluralLesson = CURRICULUM_LESSONS.find((l) => l.id === 'plural-nouns');
  assert.ok(pluralLesson);
  const pnBoxes = pluralLesson.exploreOptions.find((o) => o.id === 'pn-es');
  assert.ok(pnBoxes);
  assert.equal(pnBoxes.scene.sceneId, 'box-place');
  assert.equal(pnBoxes.scene.propCount, 3);
  assert.equal(pnBoxes.scene.secondaryProp, 'door');

  const pnMice = pluralLesson.exploreOptions.find((o) => o.id === 'pn-irregular');
  assert.ok(pnMice);
  assert.equal(pnMice.scene.propItem, 'mouse');
  assert.equal(pnMice.scene.propCount, 4);

  assert.equal(pluralLesson.understand.contrastA?.scene.propItem, 'dish');
  assert.equal(pluralLesson.understand.contrastA?.scene.propCount, 2);
  assert.equal(pluralLesson.understand.contrastA?.scene.secondaryProp, 'soap');
  assert.equal(pluralLesson.understand.contrastA?.scene.stageTheme, 'kitchen');
  assert.equal(pluralLesson.understand.contrastA?.scene.gagEffect, 'bubbles');

  assert.equal(pluralLesson.understand.contrastB?.scene.propItem, 'mouse');
  assert.equal(pluralLesson.understand.contrastB?.scene.propCount, 2);
  assert.equal(pluralLesson.understand.contrastB?.scene.secondaryProp, 'fish');
  assert.equal(pluralLesson.understand.contrastB?.scene.secondaryPropCount, 3);

  const thereIsAre = CURRICULUM_LESSONS.find((l) => l.id === 'there-is-are');
  const tiaEx2 = thereIsAre?.exercises.find((e) => e.id === 'tia-ex-2');
  assert.ok(tiaEx2);
  assert.equal(tiaEx2.scene.propItem, 'dish');
  assert.equal(tiaEx2.scene.propCount, 2);

  const winBeat = CURRICULUM_LESSONS.find((l) => l.id === 'win-beat');
  const wbEx4 = winBeat?.exercises.find((e) => e.id === 'wb-ex-4');
  assert.ok(wbEx4);
  assert.equal(wbEx4.scene.propItem, 'trophy');
  assert.equal(wbEx4.scene.gagEffect, 'confetti');

  const modalPerfects = CURRICULUM_LESSONS.find((l) => l.id === 'b2-modal-perfects-blueprint');
  const b2mpBuild3 = modalPerfects?.exercises.find((e) => e.id === 'b2mp-build-3');
  assert.ok(b2mpBuild3);
  assert.equal(b2mpBuild3.scene.propItem, 'dish');
  assert.equal(b2mpBuild3.scene.propCount, 2);
});

test('inferStageTheme prevents false space and market matches and Kids ABC / Spatial / Physics scenes stay themed', () => {
  const falseSpaceSamples: SceneSpec[] = [
    {
      sceneId: 'table-counter',
      action: 'hideUnder',
      mood: 'curious',
      accessibleText: 'The cat hides in the space under the table.',
      caption: 'Inspect space below ceiling',
    },
    {
      sceneId: 'rug-chair',
      action: 'idle',
      mood: 'idle',
      accessibleText: 'Chair and rug placed inside the living room space.',
      caption: 'Open room space',
    },
    {
      sceneId: 'studio-neutral',
      action: 'idle',
      mood: 'idle',
      accessibleText: 'Wide-angle view of the full orbit viewed as a whole.',
      caption: 'SIMPLE · Full orbit viewed as a whole.',
    },
    {
      sceneId: 'toy-back',
      action: 'searchFor',
      mood: 'curious',
      showToyItem: true,
      accessibleText: 'Cat peering around while searching.',
      caption: 'Scanning space...',
    },
  ];
  for (const s of falseSpaceSamples) {
    assert.notEqual(inferStageTheme(s), 'space', `Unexpected space theme for "${s.caption}"`);
  }

  assert.equal(
    inferStageTheme({
      sceneId: 'studio-neutral',
      action: 'waveHello',
      mood: 'happy',
      accessibleText: 'Cat floating in outer space past a ringed planet.',
      caption: 'Outer space rocket adventure',
    }),
    'space'
  );

  // Generic cardboard box scenes must not auto-infer market awning
  assert.notEqual(
    inferStageTheme({
      sceneId: 'box-place',
      action: 'jumpInto',
      mood: 'happy',
      accessibleText: 'The cat jumps cleanly inside the mint box.',
      caption: 'Inside the mint box',
    }),
    'market'
  );
  assert.equal(
    inferStageTheme({
      sceneId: 'shop-counter',
      action: 'runShop',
      mood: 'happy',
      accessibleText: 'Cashier cat at the market checkout.',
      caption: 'Market checkout',
    }),
    'market'
  );

  for (const letter of KIDS_ALPHABET_LETTERS) {
    const theme = inferStageTheme(letter.actionScene);
    assert.notEqual(theme, 'studio', `KidsABC (${letter.letter}) should use a rich themed mini-location`);
    assert.notEqual(theme, 'market', `KidsABC (${letter.letter}) should not accidentally infer market`);
  }
  for (const word of KIDS_FIRST_WORDS) {
    const theme = inferStageTheme(word.rewardScene);
    assert.notEqual(theme, 'studio', `KidsFirstWord (${word.word}) should use a rich themed mini-location`);
    assert.notEqual(theme, 'market', `KidsFirstWord (${word.word}) should not accidentally infer market`);
  }

  for (const sq of SPATIAL_QUIZ_BANK) {
    const theme = inferStageTheme(sq.scene);
    assert.notEqual(theme, 'space', `SpatialQuiz (${sq.id}) must not trigger space`);
    assert.notEqual(theme, 'market', `SpatialQuiz (${sq.id}) must not trigger market`);
  }
  const sqUnderTable = SPATIAL_QUIZ_BANK.find((q) => q.id === 'sq-under-table');
  assert.ok(sqUnderTable);
  assert.equal(inferStageTheme(sqUnderTable.scene), 'kitchen');

  const sofaPuzzle = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-sofa-clearance');
  assert.ok(sofaPuzzle);
  assert.equal(inferStageTheme(sofaPuzzle.baseScene), 'library');
});

test('Step 2 foundational curriculum count, prop, and action mismatches are resolved', () => {
  const l1 = CURRICULUM_LESSONS.find((l) => l.id === 'build-a-sentence');
  assert.equal(l1?.exploreOptions.find((o) => o.id === 'cat-jumps')?.scene.action, 'pounceSpring');

  const l2 = CURRICULUM_LESSONS.find((l) => l.id === 'subject-pronouns');
  assert.equal(l2?.exploreOptions.find((o) => o.id === 'pron-he-she')?.scene.propItem, 'piano');
  const spApplyError = l2?.exercises.find((e) => e.id === 'sp-apply-error');
  assert.equal(spApplyError?.scene.propItem, 'cake');
  assert.equal(spApplyError?.scene.stageTheme, 'cafe');

  const l3 = CURRICULUM_LESSONS.find((l) => l.id === 'am-is-are');
  const beTransfer = l3?.exercises.find((e) => e.id === 'be-apply-transfer');
  assert.equal(beTransfer?.scene.propItem, 'bag');
  assert.ok(beTransfer?.prompt.toLowerCase().includes('bag'));

  const l6 = CURRICULUM_LESSONS.find((l) => l.id === 'look-for-find');
  const lfErr = l6?.exercises.find((e) => e.id === 'lf-apply-error');
  assert.equal(lfErr?.scene.professorMode, true);
  assert.equal(lfErr?.scene.stageTheme, 'detective');
  assert.equal(lfErr?.scene.gagEffect, 'doubleTake');

  const l45 = CURRICULUM_LESSONS.find((l) => l.id === 'plural-nouns');
  const pnS = l45?.exploreOptions.find((o) => o.id === 'pn-s');
  assert.equal(pnS?.scene.propCount, 2);
  assert.equal(pnS?.scene.action, 'waitBeside');

  const l64 = CURRICULUM_LESSONS.find((l) => l.id === 'past-simple-was-were');
  assert.equal(l64?.understand.contrastB?.scene.propCount, 2);
  assert.equal(l64?.understand.contrastB?.scene.gagEffect, 'doubleTake');
  const ww2 = l64?.exercises.find((e) => e.id === 'ww-ex-2');
  assert.equal(ww2?.scene.propItem, 'ball');
  assert.equal(ww2?.scene.propCount, 2);

  const l116 = CURRICULUM_LESSONS.find((l) => l.id === 'belong-to-depend-on-consist-of');
  const bdcBelong = l116?.exploreOptions.find((o) => o.id === 'bdc-belong');
  assert.equal(bdcBelong?.scene.propItem, 'ball');
  assert.equal(bdcBelong?.scene.showToyItem, false);

  const l165 = CURRICULUM_LESSONS.find((l) => l.id === 'b1-countable-uncountable-traps');
  assert.equal(l165?.exploreOptions.find((o) => o.id === 'cut-piece-slicer')?.scene.propItem, 'bag');
  assert.equal(l165?.exploreOptions.find((o) => o.id === 'cut-piece-slicer')?.scene.propCount, 2);
  assert.equal(l165?.understand.contrastA?.scene.propItem, 'bag');
  assert.equal(l165?.understand.contrastA?.scene.propCount, 2);

  const l170 = CURRICULUM_LESSONS.find((l) => l.id === 'b1-enough-placement');
  assert.equal(l170?.understand.contrastB?.scene.sceneId, 'table-counter');
  assert.equal(l170?.understand.contrastB?.scene.propItem, 'dish');
  assert.equal(l170?.understand.contrastB?.scene.propCount, 2);
  assert.equal(l170?.understand.contrastB?.scene.stageTheme, 'kitchen');
});

test('Step 3 A1–B2 grammar prepositions, mini-locations, counts, and phantom furniture fixes hold', () => {
  const byId = (id: string) => CURRICULUM_LESSONS.find((l) => l.id === id);

  // 1. "under the sofa" scenes must use crouch-under posture, never searchFor/discover
  for (const [lessonId, exId] of [
    ['present-perfect-continuous', 'ppc-duration-beam'],
    ['b1-other-another-the-other', 'oaot-1'],
    ['b2-dangling-participle-repair-clinic', 'dprc-3'],
  ] as const) {
    const lesson = byId(lessonId);
    const target =
      lesson?.exploreOptions.find((o) => o.id === exId)?.scene ??
      lesson?.exercises.find((e) => e.id === exId)?.scene;
    assert.ok(target, `${lessonId}:${exId} must exist`);
    assert.equal(target.sceneId, 'sofa');
    assert.equal(target.action, 'hideUnder');
  }

  for (const { label, scene } of collectAllScenes()) {
    const copy = `${scene.accessibleText} ${scene.caption}`.toLowerCase();
    if (copy.includes('under the sofa')) {
      assert.notEqual(scene.action, 'searchFor', `${label}: "under the sofa" should crouch under, not searchFor`);
      assert.notEqual(scene.action, 'discover', `${label}: "under the sofa" should crouch under, not discover`);
    }
    if (
      scene.sceneId === 'toy-back' ||
      scene.sceneId === 'two-cats-exchange' ||
      scene.sceneId === 'bird-perch'
    ) {
      assert.ok(!copy.includes('behind the cushion'), `${label}: phantom "behind the cushion" on ${scene.sceneId}`);
      assert.ok(!copy.includes('behind a cushion'), `${label}: phantom "behind a cushion" on ${scene.sceneId}`);
      assert.ok(!copy.includes('behind the cupboard'), `${label}: phantom "behind the cupboard" on ${scene.sceneId}`);
      assert.ok(!copy.includes('behind the window'), `${label}: phantom "behind the window" on ${scene.sceneId}`);
    }
  }

  // 2. Fence "behind the fence" uses single-cat sitBehind
  const l196 = byId('b1-reported-commands-advice');
  assert.equal(l196?.understand.contrastB?.scene.sceneId, 'fence');
  assert.equal(l196?.understand.contrastB?.scene.action, 'sitBehind');
  assert.equal(l196?.understand.contrastB?.scene.characterCount ?? 1, 1);

  const l226 = byId('b2-prevent-from-vs-avoid-doing');
  const pfad3 = l226?.exercises.find((e) => e.id === 'pfad-3');
  assert.equal(pfad3?.scene.sceneId, 'fence');
  assert.equal(pfad3?.scene.action, 'sitBehind');
  assert.equal(pfad3?.scene.characterCount ?? 1, 1);

  // 3. Key Step 3 prop, count, and mini-location upgrades
  assert.equal(byId('bored-boring')?.exercises.find((e) => e.id === 'bb-apply-typed')?.scene.stageTheme, 'garden');
  assert.equal(byId('bored-boring')?.exercises.find((e) => e.id === 'bb-apply-typed')?.scene.gagEffect, 'sparkle');
  assert.equal(byId('learn-teach')?.exercises.find((e) => e.id === 'lt-typed-5')?.scene.propItem, 'sun');
  assert.equal(byId('food-drink-countable')?.exercises.find((e) => e.id === 'fdc-ex-3')?.scene.propItem, 'treat');
  assert.equal(byId('adjective-order-basic')?.exercises.find((e) => e.id === 'ao-ex-3')?.scene.propCount, 2);

  const qfFew = byId('much-many-lot-few-little')?.exploreOptions.find((o) => o.id === 'qf-few')?.scene;
  assert.equal(qfFew?.sceneId, 'table-counter');
  assert.equal(qfFew?.propItem, 'treat');
  assert.equal(qfFew?.secondaryProp, 'bowl');

  assert.equal(byId('reflexive-pronouns')?.exploreOptions.find((o) => o.id === 'refl-plural')?.scene.propItem, 'mirror');
  assert.equal(byId('house-vs-home')?.exercises.find((e) => e.id === 'hhm-ex-1')?.scene.propItem, 'window');
  assert.equal(byId('passive-by-agent-vs-with')?.exploreOptions.find((o) => o.id === 'pbw-with-instrument')?.scene.propItem, 'book');
  assert.equal(byId('b1-every-vs-each')?.understand.contrastB?.scene.propItem, 'flower');
  assert.equal(byId('b1-every-vs-each')?.understand.contrastB?.scene.propCount, 3);

  const ca3 = byId('b1-compound-adjectives')?.exercises.find((e) => e.id === 'ca-3')?.scene;
  assert.ok(ca3);
  assert.equal(ca3.propItem, 'star');
  assert.equal(inferStageTheme(ca3), 'cafe');

  assert.equal(byId('b1-look-into-over-out')?.exercises.find((e) => e.id === 'lioo-1')?.scene.stageTheme, 'detective');
  assert.equal(byId('b1-look-into-over-out')?.exercises.find((e) => e.id === 'lioo-1')?.scene.gagEffect, 'doubleTake');
  assert.equal(byId('b1-set-off-up-out')?.exploreOptions.find((o) => o.id === 'souo-off-vs-up')?.scene.propItem, 'camera');
  assert.equal(byId('future-continuous-perfect')?.exercises.find((e) => e.id === 'fcp-3')?.scene.propCount, 3);
  assert.equal(byId('third-conditional')?.exploreOptions.find((o) => o.id === 'tc-ghost-fork')?.scene.propItem, 'mirror');

  const wio2 = byId('wish-if-only')?.exercises.find((e) => e.id === 'wio-2')?.scene;
  assert.equal(wio2?.propItem, 'umbrella');
  assert.equal(wio2?.stageTheme, 'rainy');
  assert.equal(wio2?.gagEffect, 'rain');

  assert.equal(byId('come-across-turn-out')?.exploreOptions.find((o) => o.id === 'cato-come-across')?.scene.propItem, 'camera');
  assert.equal(byId('b2-lie-vs-lay')?.exercises.find((e) => e.id === 'lvl-2')?.scene.propItem, 'key');
  assert.equal(byId('b2-lie-vs-lay')?.exercises.find((e) => e.id === 'lvl-2')?.scene.propCount, 2);
  assert.equal(byId('b2-rob-vs-steal')?.exercises.find((e) => e.id === 'rvs-1')?.scene.propItem, 'window');

  const tbe1 = byId('b2-transitioning-between-examples')?.exercises.find((e) => e.id === 'tbe-1')?.scene;
  assert.equal(tbe1?.showToyItem, false);
  assert.equal(tbe1?.propItem, 'ball');
  assert.equal(tbe1?.propCount, 2);
});

test('Step 3 A1–B2 global invariants: no studio-neutral idle, contextual idle, toy-back conflict, passive prepositions, or phantom furniture', () => {
  const contextualStages = new Set<SceneId>([
    'word-blocks',
    'two-cats-exchange',
    'rug-chair',
    'calendar-clock',
    'doorway',
    'fence',
    'box-place',
    'table-counter',
    'shop-counter',
    'fish-meal',
    'classroom-lecture',
    'bird-perch',
  ]);

  const a1ToB2Lessons = CURRICULUM_LESSONS.filter((l) =>
    ['A1', 'A2', 'B1', 'B2'].includes(l.estimatedLevel)
  );

  for (const lesson of a1ToB2Lessons) {
    const entries: Array<[string, SceneSpec]> = [];
    if (lesson.defaultScene) entries.push(['defaultScene', lesson.defaultScene]);
    for (const opt of lesson.exploreOptions) entries.push([`explore:${opt.id}`, opt.scene]);
    if (lesson.understand.contrastA?.scene) entries.push(['understandA', lesson.understand.contrastA.scene]);
    if (lesson.understand.contrastB?.scene) entries.push(['understandB', lesson.understand.contrastB.scene]);
    for (const ex of lesson.exercises) {
      if (ex.scene) entries.push([`ex:${ex.id}`, ex.scene]);
      for (const ch of ex.sceneChoices ?? []) {
        entries.push([`ex:${ex.id}.choice:${ch.id}`, ch.scene]);
      }
      if (ex.contrastScenes) {
        for (const [k, v] of Object.entries(ex.contrastScenes)) {
          if (v?.scene) entries.push([`ex:${ex.id}.contrast:${k}`, v.scene]);
        }
      }
    }

    for (const [tag, scene] of entries) {
      const label = `${lesson.id}:${tag}`;
      assert.ok(
        !(scene.sceneId === 'studio-neutral' && scene.action === 'idle'),
        `${label}: studio-neutral + idle is forbidden`
      );
      if (contextualStages.has(scene.sceneId)) {
        assert.notEqual(
          scene.action,
          'idle',
          `${label}: contextual stage ${scene.sceneId} must not use bare idle`
        );
      }
      const isIntentionalGhostMirror =
        lesson.id === 'third-conditional' && tag === 'explore:tc-ghost-fork';
      if (scene.showToyItem === true && scene.propItem && scene.propItem !== 'fish' && !isIntentionalGhostMirror) {
        assert.fail(`${label}: showToyItem=true conflicts with propItem=${scene.propItem}`);
      }
      const txt = scene.accessibleText.toLowerCase();
      if (scene.action === 'waitBeside') {
        assert.ok(
          !/\b(under|behind|inside)\b/.test(txt),
          `${label}: waitBeside contradicts spatial preposition in "${scene.accessibleText}"`
        );
      }
      if (scene.sceneId !== 'sofa') {
        assert.ok(!/\bsofa\b/.test(txt), `${label}: phantom sofa on ${scene.sceneId}`);
      }
      if (scene.sceneId !== 'fence') {
        assert.ok(!/\bfence\b/.test(txt), `${label}: phantom fence on ${scene.sceneId}`);
      }
      if (scene.sceneId !== 'stairs') {
        assert.ok(!/\bstairs\b/.test(txt), `${label}: phantom stairs on ${scene.sceneId}`);
      }
    }
  }

  const byId = (id: string) => CURRICULUM_LESSONS.find((l) => l.id === id);

  assert.equal(byId('win-beat')?.defaultScene.propItem, 'trophy');
  assert.equal(byId('win-beat')?.defaultScene.stageTheme, 'arena');
  assert.equal(byId('win-beat')?.exploreOptions.find((o) => o.id === 'wb-win')?.scene.gagEffect, 'sparkle');
  assert.equal(byId('numbers-dates-seasons')?.defaultScene.propItem, 'flower');
  assert.equal(byId('numbers-dates-seasons')?.exploreOptions.find((o) => o.id === 'nds-ordinals')?.scene.propItem, 'trophy');
  assert.equal(byId('action-verbs-around-the-house')?.defaultScene.propItem, 'dish');
  assert.equal(byId('action-verbs-around-the-house')?.defaultScene.propCount, 2);
  assert.equal(byId('everybody-one-ones')?.understand.contrastA?.scene.showToyItem, false);
  assert.equal(byId('everybody-one-ones')?.understand.contrastA?.scene.propItem, 'ball');
  assert.equal(byId('both-either-neither')?.exercises.find((e) => e.id === 'ben-ex-1')?.scene.propItem, 'coat');
  assert.equal(byId('both-either-neither')?.exercises.find((e) => e.id === 'ben-ex-1')?.scene.propCount, 2);
  assert.equal(byId('hard-vs-hardly')?.exercises.find((e) => e.id === 'hh-ex-2')?.scene.propItem, 'umbrella');
  assert.equal(byId('hard-vs-hardly')?.exercises.find((e) => e.id === 'hh-ex-2')?.scene.gagEffect, 'rain');
  assert.equal(byId('phrasal-verbs-picture')?.exercises.find((e) => e.id === 'pv-choose-2')?.scene.action, 'waitBeside');
  assert.equal(byId('b2-modal-perfects-blueprint')?.exercises.find((e) => e.id === 'b2mp-scene-2')?.scene.action, 'inspectClues');
  assert.equal(byId('phrasal-carry-on-give-in')?.exercises.find((e) => e.id === 'pcg-1')?.scene.showToyItem, false);
  assert.equal(byId('phrasal-carry-on-give-in')?.exercises.find((e) => e.id === 'pcg-1')?.scene.propItem, 'key');
  assert.equal(byId('b1-a-number-of-vs-the-number-of')?.exercises.find((e) => e.id === 'anvtn-3')?.scene.propCount, 3);
  assert.equal(byId('b1-indirect-yes-no-whether-if')?.exploreOptions.find((o) => o.id === 'iynwi-if-or-whether')?.scene.propItem, 'cake');
  assert.equal(byId('b1-indirect-yes-no-whether-if')?.exercises.find((e) => e.id === 'iynwi-2')?.scene.action, 'inspectClues');
  assert.equal(byId('come-across-turn-out')?.defaultScene.showToyItem, false);
  assert.equal(byId('come-across-turn-out')?.defaultScene.propItem, 'trophy');
  assert.equal(byId('b2-prevent-from-vs-avoid-doing')?.exploreOptions.find((o) => o.id === 'pfad-prevent')?.scene.action, 'calmDown');
  assert.equal(byId('b2-prevent-from-vs-avoid-doing')?.understand.contrastB?.scene.action, 'calmDown');
  assert.equal(byId('b2-notice-vs-realize-vs-recognize')?.exercises.find((e) => e.id === 'nrr-2')?.scene.action, 'inspectClues');
  assert.equal(byId('b2-notice-vs-realize-vs-recognize')?.exercises.find((e) => e.id === 'nrr-2')?.scene.propCount, 2);
  assert.equal(byId('b2-manage-to-vs-succeed-in')?.exercises.find((e) => e.id === 'mtsi-1')?.scene.showToyItem, false);
  assert.equal(byId('b2-manage-to-vs-succeed-in')?.exercises.find((e) => e.id === 'mtsi-1')?.scene.propItem, 'key');
  assert.equal(byId('b2-structuring-pros-cons')?.exploreOptions.find((o) => o.id === 'spc-two-pans')?.scene.propItem, 'sun');
  assert.equal(byId('b2-causative-passive-vs-active')?.exploreOptions.find((o) => o.id === 'cpva-helper-vs-thing')?.scene.propItem, 'gift');
});




