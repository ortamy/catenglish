import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TUNNEL_DIMENSIONS,
  computeTiredPosture,
  shouldShowLowBatteryIndicator,
  tunnelFitsCat,
} from './catEnergyState';
import type { SceneSpec } from '../types/learning';

test('tunnelFitsCat guarantees generous headroom above head, ears, and hat at running scale', () => {
  const fit = tunnelFitsCat(0.78, 0.08);
  assert.equal(fit.fitsWithoutClipping, true);
  assert.ok(fit.headroom >= 0.18, `Expected headroom >= 0.18m, got ${fit.headroom.toFixed(3)}m`);
  assert.ok(
    TUNNEL_DIMENSIONS.apexHeight > fit.catTopHeight,
    `Tunnel apex (${TUNNEL_DIMENSIONS.apexHeight}) must exceed cat top (${fit.catTopHeight})`
  );
});

test('shouldShowLowBatteryIndicator detects calm-down, energy-drop, and sleepy states without false positives on teaching scenes', () => {
  const calmDownSpec: SceneSpec = {
    sceneId: 'studio-neutral',
    action: 'calmDown',
    mood: 'idle',
    accessibleText: 'Cat taking slow breaths and calming down.',
    caption: 'calm down · energy drops ↓ to flat calm',
  };
  assert.equal(shouldShowLowBatteryIndicator(calmDownSpec), true);

  const calmRestSpec: SceneSpec = {
    sceneId: 'studio-neutral',
    action: 'calmDown',
    mood: 'curious',
    accessibleText: 'Energy drops down into calm rest.',
    caption: 'Energy drops down into calm rest',
  };
  assert.equal(shouldShowLowBatteryIndicator(calmRestSpec), true);

  const teachingCalmSpec: SceneSpec = {
    sceneId: 'classroom-lecture',
    action: 'calmDown',
    mood: 'teaching',
    accessibleText: 'Professor cat explaining how energy drops.',
    caption: 'Grammar check',
  };
  assert.equal(shouldShowLowBatteryIndicator(teachingCalmSpec), false);

  const neutralIdleSpec: SceneSpec = {
    sceneId: 'studio-neutral',
    action: 'idle',
    mood: 'idle',
    accessibleText: 'Cat standing upright on the stage.',
    caption: 'Ready to begin',
  };
  assert.equal(shouldShowLowBatteryIndicator(neutralIdleSpec), false);
});

test('computeTiredPosture smoothly lowers posture, tilts head, droops ears, and half-closes eyes as energy drops', () => {
  const calmDownSpec: SceneSpec = {
    sceneId: 'studio-neutral',
    action: 'calmDown',
    mood: 'sleepy',
    accessibleText: 'Cat winding down after running.',
    caption: 'calm down · energy drops ↓ to flat calm',
  };

  const early = computeTiredPosture(calmDownSpec, 0.1);
  const settled = computeTiredPosture(calmDownSpec, 1.0);

  assert.ok(settled.factor > early.factor);
  assert.ok(settled.bodyDropY < early.bodyDropY);
  assert.ok(settled.headPitchX > early.headPitchX);
  assert.ok(settled.earDroopAngle > early.earDroopAngle);
  assert.ok(settled.eyeScaleY < early.eyeScaleY);
  assert.ok(settled.tailSpeed < early.tailSpeed);
});
