import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { PHYSICS_PUZZLES } from '../engine/physicsPuzzlesEngine';
import { computeSlowMoTelemetry } from '../engine/slowMoPhysicsEngine';
import { SceneSpec } from '../types/learning';
import {
  checkCatPropCollision,
  getSafeSceneIdleAnchor,
  resolveCatSolidCollision,
} from './propCollisionEngine';
import { getActionMotion, resolveCompanionPoses } from './sceneMotion';

test('shop-counter keeps the cat cleanly behind the counter mesh without clipping', () => {
  const shopSpec: SceneSpec = {
    sceneId: 'shop-counter',
    action: 'runShop',
    mood: 'happy',
    propItem: 'coat',
    accessibleText: 'The cat runs a busy shop behind the counter.',
    caption: 'Cat behind the shop counter.',
  };

  const motion = getActionMotion(shopSpec);
  const pos = new THREE.Vector3();
  for (const p of [0, 0.25, 0.5, 0.75, 1.0]) {
    const pose = motion.catAtProgress(p, pos);
    const check = checkCatPropCollision(shopSpec, pos, pose.scale);
    assert.equal(
      check.colliding,
      false,
      `shop-counter p=${p} collided with ${check.hitIds.join(', ')}`
    );
    assert.ok(pos.z <= -0.45, `shop-counter cat should stand behind counter (z=${pos.z})`);
  }
});

test('table-counter keeps brushCat, doTask, and waitBeside beside the table while allowing supported sitOn and crouched hideUnder', () => {
  for (const action of ['brushCat', 'doTask', 'waitBeside'] as const) {
    const spec: SceneSpec = {
      sceneId: 'table-counter',
      action,
      mood: 'curious',
      propItem: action === 'brushCat' ? 'brush' : 'book',
      accessibleText: 'Cat by the table.',
      caption: 'Cat stands beside the table.',
    };
    const motion = getActionMotion(spec);
    const pos = new THREE.Vector3();
    for (const p of [0, 0.5, 1]) {
      const pose = motion.catAtProgress(p, pos);
      const check = checkCatPropCollision(spec, pos, pose.scale);
      assert.equal(check.colliding, false, `${action} at p=${p} hit ${check.hitIds.join(', ')}`);
    }
  }

  const sitSpec: SceneSpec = {
    sceneId: 'table-counter',
    action: 'sitOn',
    mood: 'happy',
    accessibleText: 'Cat on the table.',
    caption: 'Cat sits on the table.',
  };
  const sitPos = new THREE.Vector3();
  const sitPose = getActionMotion(sitSpec).catAtProgress(1, sitPos);
  assert.ok(sitPos.y >= 1.03);
  assert.equal(checkCatPropCollision(sitSpec, sitPos, sitPose.scale).colliding, false);

  const hideSpec: SceneSpec = {
    sceneId: 'table-counter',
    action: 'hideUnder',
    mood: 'curious',
    accessibleText: 'Cat under the table.',
    caption: 'Cat hides under the table.',
  };
  const hidePos = new THREE.Vector3();
  const hidePose = getActionMotion(hideSpec).catAtProgress(1, hidePos);
  assert.equal(
    checkCatPropCollision(hideSpec, hidePos, hidePose.scale, { isCrouched: true }).colliding,
    false
  );
});

test('box-place and tiny-vs-fit-box preserve valid interior space while resolving rim/wall collisions', () => {
  const insideSpec: SceneSpec = {
    sceneId: 'box-place',
    action: 'sitInside',
    mood: 'happy',
    accessibleText: 'Cat inside the box.',
    caption: 'Cat inside.',
  };
  const insidePos = new THREE.Vector3();
  const insidePose = getActionMotion(insideSpec).catAtProgress(1, insidePos);
  assert.equal(checkCatPropCollision(insideSpec, insidePos, insidePose.scale).colliding, false);

  const squeezeSpec: SceneSpec = {
    sceneId: 'tiny-vs-fit-box',
    action: 'squeezeFail',
    mood: 'curious',
    boxSize: 'tiny',
    accessibleText: 'Tiny box.',
    caption: 'Blocked outside tiny box.',
  };
  const sqPos = new THREE.Vector3();
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const sqPose = getActionMotion(squeezeSpec).catAtProgress(p, sqPos);
    assert.equal(
      checkCatPropCollision(squeezeSpec, sqPos, sqPose.scale).colliding,
      false,
      `squeezeFail p=${p} clipped tiny box`
    );
  }

  const jumpSpec: SceneSpec = {
    sceneId: 'box-place',
    action: 'jumpInto',
    mood: 'happy',
    accessibleText: 'Jump into box.',
    caption: 'Jump into box.',
  };
  const jPos = new THREE.Vector3();
  for (const arcPeakY of [0.5, 0.88, 1.12, 1.55]) {
    const jMotion = getActionMotion(jumpSpec, { arcPeakY });
    for (const p of [0, 0.25, 0.45, 0.65, 0.85, 1]) {
      const jPose = jMotion.catAtProgress(p, jPos);
      assert.equal(
        checkCatPropCollision(jumpSpec, jPos, jPose.scale).colliding,
        false,
        `jumpInto arcPeakY=${arcPeakY} p=${p} clipped`
      );
    }
  }

  // Slow-mo Rim Threshold check for puzzle-slowmo-rim-timing
  const rimMotion = getActionMotion(jumpSpec);
  const rimPos = new THREE.Vector3();
  rimMotion.catAtProgress(0.5, rimPos);
  const tel = computeSlowMoTelemetry({
    spec: jumpSpec,
    progress: 0.5,
    durationSec: rimMotion.duration,
    currentPos: { x: rimPos.x, y: rimPos.y, z: rimPos.z },
    velocityVec: { x: 1, y: 0, z: 0 },
  });
  assert.equal(tel.boundaryBadge, 'Rim Threshold');
});

test('tunnel-path, fence, stairs, doorway, passive-stage, and resolveCatSolidCollision never embed inside solid walls', () => {
  const pushInsideCounter = resolveCatSolidCollision(
    {
      sceneId: 'shop-counter',
      action: 'runShop',
      mood: 'idle',
      accessibleText: 'Counter.',
      caption: 'Counter.',
    },
    { x: 0, y: 0, z: 0.35 },
    0.98
  );
  assert.equal(
    checkCatPropCollision(
      {
        sceneId: 'shop-counter',
        action: 'runShop',
        mood: 'idle',
        accessibleText: 'Counter.',
        caption: 'Counter.',
      },
      pushInsideCounter,
      0.98
    ).colliding,
    false
  );

  // Verify safe anchors across all scenes
  for (const sceneId of [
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
    'requester-path',
    'fallen-bowl',
    'bird-perch',
    'classroom-lecture',
    'tiny-vs-fit-box',
    'word-blocks',
    'shop-counter',
    'cushion-stool',
    'passive-stage',
    'clause-bridge',
    'cozy-lounge',
  ] as const) {
    const spec: SceneSpec = {
      sceneId,
      action: 'idle',
      mood: 'idle',
      accessibleText: 'Check anchor.',
      caption: 'Check anchor.',
    };
    const anchor = getSafeSceneIdleAnchor(spec);
    const check = checkCatPropCollision(spec, anchor, 0.96);
    assert.equal(check.colliding, false, `${sceneId} idle anchor collided with ${check.hitIds.join(', ')}`);
  }
});

test('all 311 curriculum lessons, Word Detective cases, and Physics Puzzles have zero solid-prop clipping across animation progress and companions', () => {
  const allSpecs: { label: string; spec: SceneSpec }[] = [];

  for (const lesson of CURRICULUM_LESSONS) {
    allSpecs.push({ label: `${lesson.id} default`, spec: lesson.defaultScene });
    for (const opt of lesson.exploreOptions) {
      allSpecs.push({ label: `${lesson.id} explore:${opt.id}`, spec: opt.scene });
    }
    if (lesson.understand.contrastA) {
      allSpecs.push({
        label: `${lesson.id} understandA`,
        spec: lesson.understand.contrastA.scene,
      });
    }
    if (lesson.understand.contrastB) {
      allSpecs.push({
        label: `${lesson.id} understandB`,
        spec: lesson.understand.contrastB.scene,
      });
    }
    for (const ex of lesson.exercises) {
      allSpecs.push({ label: `${lesson.id} ex:${ex.id}`, spec: ex.scene });
      if (ex.sceneChoices) {
        for (const sc of ex.sceneChoices) {
          allSpecs.push({ label: `${lesson.id} ex:${ex.id} choice:${sc.id}`, spec: sc.scene });
        }
      }
      if (ex.contrastScenes) {
        for (const [k, cs] of Object.entries(ex.contrastScenes)) {
          allSpecs.push({
            label: `${lesson.id} ex:${ex.id} contrast:${k}`,
            spec: cs.scene,
          });
        }
      }
    }
  }

  for (const wd of WORD_DETECTIVE_CASES) {
    allSpecs.push({ label: `wd:${wd.id}`, spec: wd.scene });
    if (wd.contrast) {
      allSpecs.push({ label: `wd:${wd.id} A`, spec: wd.contrast.sceneA });
      allSpecs.push({ label: `wd:${wd.id} B`, spec: wd.contrast.sceneB });
    }
  }

  for (const pz of PHYSICS_PUZZLES) {
    allSpecs.push({ label: `puzzle:${pz.id} base`, spec: pz.baseScene });
    for (const vo of pz.vectorOptions ?? []) {
      allSpecs.push({ label: `puzzle:${pz.id} vec:${vo.id}`, spec: vo.scene });
    }
    for (const bo of pz.boundaryOptions ?? []) {
      allSpecs.push({ label: `puzzle:${pz.id} bound:${bo.id}`, spec: bo.scene });
    }
  }

  const tmp = new THREE.Vector3();
  const sampleProgresses = [0, 0.25, 0.5, 0.75, 1.0];

  for (const { label, spec } of allSpecs) {
    const motion = getActionMotion(spec);
    const isCrouched = spec.action === 'hideUnder';
    for (const p of sampleProgresses) {
      const pose = motion.catAtProgress(p, tmp);
      const check = checkCatPropCollision(spec, tmp, pose.scale, { isCrouched });
      assert.equal(
        check.colliding,
        false,
        `${label} (scene=${spec.sceneId}, action=${spec.action}, p=${p}) clipped ${check.hitIds.join(', ')}`
      );
    }

    const companions = resolveCompanionPoses(spec, null);
    if (companions.companionA.visible) {
      const checkA = checkCatPropCollision(
        spec,
        { x: companions.companionA.x, y: companions.companionA.y, z: companions.companionA.z },
        companions.companionA.scale
      );
      assert.equal(
        checkA.colliding,
        false,
        `${label} companionA clipped ${checkA.hitIds.join(', ')}`
      );
    }
    if (companions.companionB.visible) {
      const checkB = checkCatPropCollision(
        spec,
        { x: companions.companionB.x, y: companions.companionB.y, z: companions.companionB.z },
        companions.companionB.scale
      );
      assert.equal(
        checkB.colliding,
        false,
        `${label} companionB clipped ${checkB.hitIds.join(', ')}`
      );
    }
  }
});

test('cozy-lounge seats both cats cleanly on the two sofas with zero prop clipping', () => {
  const pos = new THREE.Vector3();
  for (const action of ['speakTo', 'listenTo', 'smileHappy', 'calmDown', 'sleep'] as const) {
    const spec: SceneSpec = {
      sceneId: 'cozy-lounge',
      action,
      mood: action === 'calmDown' || action === 'sleep' ? 'sleepy' : 'happy',
      characterCount: 2,
      accessibleText: 'Two cats conversing on cozy lounge sofas.',
      caption: 'Cozy lounge.',
    };
    const motion = getActionMotion(spec);
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const pose = motion.catAtProgress(p, pos);
      assert.ok(pos.y >= 0.49, `primary cat should sit on left sofa cushion (y=${pos.y})`);
      const check = checkCatPropCollision(spec, pos, pose.scale);
      assert.equal(check.colliding, false, `cozy-lounge ${action} p=${p} clipped ${check.hitIds.join(', ')}`);
    }

    const companions = resolveCompanionPoses(spec, null);
    assert.equal(companions.companionA.visible, true);
    assert.ok(companions.companionA.y >= 0.49, 'companion cat should sit on right sofa cushion');
    const compCheck = checkCatPropCollision(
      spec,
      { x: companions.companionA.x, y: companions.companionA.y, z: companions.companionA.z },
      companions.companionA.scale
    );
    assert.equal(compCheck.colliding, false, `cozy-lounge companionA ${action} clipped ${compCheck.hitIds.join(', ')}`);
  }
});
