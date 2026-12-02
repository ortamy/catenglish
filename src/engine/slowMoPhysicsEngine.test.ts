import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyVelocityDirection,
  computeSlowMoTelemetry,
  cycleSlowMoPlaybackRate,
  formatPlaybackRateLabel,
  getSlowMoBoundaryMeta,
  toggleSlowMoSpeedPreset,
} from './slowMoPhysicsEngine';
import { SceneSpec } from '../types/learning';

const JUMP_INTO_SCENE: SceneSpec = {
  sceneId: 'box-place',
  action: 'jumpInto',
  mood: 'happy',
  accessibleText: 'The cat jumps into the box.',
  caption: 'The cat jumps into the box.',
};

const JUMP_OVER_SCENE: SceneSpec = {
  sceneId: 'fence',
  action: 'jumpOver',
  mood: 'happy',
  accessibleText: 'The cat jumps over the fence.',
  caption: 'The cat jumps over the fence.',
};

const HIDE_UNDER_SCENE: SceneSpec = {
  sceneId: 'sofa',
  action: 'hideUnder',
  mood: 'curious',
  accessibleText: 'The cat hides under the sofa.',
  caption: 'The cat hides under the sofa.',
};

const INVERT_CLAUSES_SCENE: SceneSpec = {
  sceneId: 'clause-bridge',
  action: 'invertClauses',
  mood: 'teaching',
  accessibleText: 'The cat jumps forward across the bridge.',
  caption: 'Fronting shifts focus to the start.',
};

test('playback rate cycling covers 1x -> 0.5x -> 0.25x -> 1x cleanly', () => {
  assert.equal(cycleSlowMoPlaybackRate(1), 0.5);
  assert.equal(cycleSlowMoPlaybackRate(0.5), 0.25);
  assert.equal(cycleSlowMoPlaybackRate(0.25), 1);

  assert.equal(toggleSlowMoSpeedPreset(0.5), 0.25);
  assert.equal(toggleSlowMoSpeedPreset(0.25), 0.5);

  assert.equal(formatPlaybackRateLabel(1), '1x');
  assert.equal(formatPlaybackRateLabel(0.5), '0.5x');
  assert.equal(formatPlaybackRateLabel(0.25), '0.25x');
});

test('boundary metadata accurately describes box, fence, sofa, and clause bridge zones without dry grammar jargon', () => {
  const boxMeta = getSlowMoBoundaryMeta({
    ...JUMP_INTO_SCENE,
    boxSize: 'tiny',
  });
  assert.equal(boxMeta.zoneLabel, '3D Volume & Rim');
  assert.match(boxMeta.keyBoundsLabel, /Compact Volume/i);

  const fenceMeta = getSlowMoBoundaryMeta(JUMP_OVER_SCENE);
  assert.equal(fenceMeta.zoneLabel, 'Vertical Hurdle');
  assert.match(fenceMeta.boundaryTitle, /Fence Crossing Plane/i);

  const sofaMeta = getSlowMoBoundaryMeta(HIDE_UNDER_SCENE);
  assert.match(sofaMeta.keyBoundsLabel, /Under y < 0\.58 m/);

  const bridgeMeta = getSlowMoBoundaryMeta(INVERT_CLAUSES_SCENE);
  assert.equal(bridgeMeta.zoneLabel, 'Linked Zones');
});

test('velocity direction classifier produces clear directional labels and handles stationary poses', () => {
  assert.equal(classifyVelocityDirection(0, 0, 0, 0), 'Anchored (0.0 m/s)');
  assert.equal(
    classifyVelocityDirection(1.4, 1.2, 0.05, 1.84),
    'Ascending (+Y) · Rightward (+X)'
  );
  assert.equal(
    classifyVelocityDirection(0.1, -0.8, 1.3, 1.53),
    'Descending (-Y) · Forward (+Z)'
  );
});

test('computeSlowMoTelemetry tracks Outside -> Rim Threshold -> Inside transitions for jumpInto', () => {
  const start = computeSlowMoTelemetry({
    spec: JUMP_INTO_SCENE,
    progress: 0.08,
    durationSec: 1.05,
    currentPos: { x: -1.35, y: 0.22, z: 0.02 },
    velocityVec: { x: 1.1, y: 1.4, z: 0 },
  });
  assert.equal(start.boundaryState, 'approaching');
  assert.equal(start.boundaryBadge, 'Outside Box');
  assert.equal(start.transitionTrail, 'Outside → Rim Threshold → Inside');

  const apex = computeSlowMoTelemetry({
    spec: JUMP_INTO_SCENE,
    progress: 0.48,
    durationSec: 1.05,
    currentPos: { x: -0.72, y: 1.12, z: 0.02 },
    velocityVec: { x: 1.6, y: 0.1, z: 0 },
  });
  assert.equal(apex.boundaryState, 'threshold');
  assert.equal(apex.boundaryBadge, 'Rim Threshold');
  assert.equal(apex.progressPercent, 48);

  const landed = computeSlowMoTelemetry({
    spec: JUMP_INTO_SCENE,
    progress: 0.95,
    durationSec: 1.05,
    currentPos: { x: -0.02, y: 0.1, z: 0.02 },
    velocityVec: { x: 0.1, y: -0.2, z: 0 },
  });
  assert.equal(landed.boundaryState, 'inside');
  assert.equal(landed.boundaryBadge, 'Inside Box');
});

test('computeSlowMoTelemetry detects fence hurdle crossing, sofa clearance, and clause fronting', () => {
  const clearingFence = computeSlowMoTelemetry({
    spec: JUMP_OVER_SCENE,
    progress: 0.5,
    durationSec: 1.15,
    currentPos: { x: 0, y: 1.48, z: 0.0 },
    velocityVec: { x: 0.6, y: 0.0, z: 2.1 },
  });
  assert.equal(clearingFence.boundaryState, 'threshold');
  assert.equal(clearingFence.phaseLabel, 'Clearing Hurdle Plane');
  assert.equal(clearingFence.boundaryBadge, 'Peak y=1.48m');

  const underSofa = computeSlowMoTelemetry({
    spec: HIDE_UNDER_SCENE,
    progress: 1,
    durationSec: 0.8,
    currentPos: { x: 0, y: 0, z: 0.14 },
    velocityVec: { x: 0, y: 0, z: 0 },
  });
  assert.equal(underSofa.boundaryState, 'under-clearance');
  assert.equal(underSofa.boundaryBadge, 'Under Sofa (<0.58m)');

  const fronting = computeSlowMoTelemetry({
    spec: INVERT_CLAUSES_SCENE,
    progress: 0.95,
    durationSec: 0.95,
    currentPos: { x: -0.96, y: 0.45, z: 0.27 },
    velocityVec: { x: -0.3, y: -0.1, z: 0.1 },
  });
  assert.equal(fronting.boundaryState, 'clause-link');
  assert.equal(fronting.phaseLabel, 'Fronted Focus');
});
