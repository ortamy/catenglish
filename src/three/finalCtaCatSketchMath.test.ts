import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeFinalCtaSketchLayout,
  evaluateFinalCtaSketch,
  FINAL_CTA_SKETCH_TIMELINE,
} from './finalCtaCatSketchMath.ts';

test('computeFinalCtaSketchLayout keeps off-screen spawn outside frustum and stopX inside safe view at 1440px and 390px', () => {
  const desktop = computeFinalCtaSketchLayout({
    fovDeg: 30,
    aspect: 1440 / 256,
    cameraZ: 4.2,
    hostWidthPx: 1440,
    hostHeightPx: 256,
    buttonLeftPx: 605,
    buttonTopPx: 102,
    buttonHeightPx: 52,
  });

  assert.equal(desktop.isNarrow, false);
  assert.ok(desktop.offscreenLeftX < -desktop.halfW - 1.2);
  assert.ok(desktop.stopX > -desktop.halfW + 0.9);
  assert.ok(desktop.stopX < 0);

  const mobile = computeFinalCtaSketchLayout({
    fovDeg: 34,
    aspect: 390 / 228,
    cameraZ: 4.4,
    hostWidthPx: 390,
    hostHeightPx: 228,
    buttonLeftPx: 85,
    buttonTopPx: 20,
    buttonHeightPx: 52,
  });

  assert.equal(mobile.isNarrow, true);
  assert.ok(mobile.offscreenLeftX < -mobile.halfW - 1.1);
  assert.ok(mobile.stopX > -mobile.halfW + 0.7);
  assert.ok(mobile.stopX < 0);
});

test('evaluateFinalCtaSketch plays enter -> look -> 3 paw nudges with synchronous button spring -> turnBack -> exit -> pause', () => {
  const layout = computeFinalCtaSketchLayout({
    fovDeg: 30,
    aspect: 1440 / 256,
    cameraZ: 4.2,
    hostWidthPx: 1440,
    hostHeightPx: 256,
    buttonLeftPx: 605,
    buttonTopPx: 102,
    buttonHeightPx: 52,
  });
  const TL = FINAL_CTA_SKETCH_TIMELINE;

  const enterStart = evaluateFinalCtaSketch(0, layout);
  assert.equal(enterStart.phase, 'enter');
  assert.equal(enterStart.visible, true);
  assert.ok(enterStart.x <= layout.offscreenLeftX + 0.01);
  assert.equal(enterStart.buttonNudgePxX, 0);

  const lookMid = evaluateFinalCtaSketch(TL.enterSec + TL.lookSec * 0.85, layout);
  assert.equal(lookMid.phase, 'look');
  assert.ok(Math.abs(lookMid.x - layout.stopX) < 0.01);
  assert.ok(lookMid.headYaw > 0.2, 'cat turns head toward button');

  const nudgeBase = TL.enterSec + TL.lookSec;
  let peakNudgeCount = 0;
  for (let i = 0; i < TL.nudgeCount; i++) {
    const impactTime = nudgeBase + i * TL.nudgeSingleSec + TL.nudgeSingleSec * 0.42;
    const pose = evaluateFinalCtaSketch(impactTime, layout);
    assert.equal(pose.phase, 'nudge');
    assert.ok(pose.rightArmRotX < -1.0, `nudge ${i} lifts paw to button`);
    assert.ok(pose.buttonNudgePxX > 2, `nudge ${i} moves button synchronously`);
    peakNudgeCount += 1;
  }
  assert.equal(peakNudgeCount, 3);

  const turnTime = nudgeBase + TL.nudgeTotalSec + TL.turnBackSec * 0.9;
  const turnPose = evaluateFinalCtaSketch(turnTime, layout);
  assert.equal(turnPose.phase, 'turnBack');
  assert.ok(turnPose.yaw < 0, 'cat spins toward left exit');

  const exitEnd = evaluateFinalCtaSketch(TL.activeSec - 0.01, layout);
  assert.equal(exitEnd.phase, 'exit');
  assert.ok(exitEnd.x < -layout.halfW, 'cat exits past left edge');

  const pausePose = evaluateFinalCtaSketch(TL.activeSec + 1.0, layout);
  assert.equal(pausePose.phase, 'pause');
  assert.equal(pausePose.visible, false);
  assert.equal(pausePose.buttonNudgePxX, 0);
  assert.equal(pausePose.shadowOpacity, 0);
  assert.ok(TL.pauseSec >= 4 && TL.pauseSec <= 6);
});

test('evaluateFinalCtaSketch staticPose returns poised closeup 3D frame with zero button offset', () => {
  const layout = computeFinalCtaSketchLayout({
    fovDeg: 30,
    aspect: 1440 / 256,
    cameraZ: 4.2,
    hostWidthPx: 1440,
    hostHeightPx: 256,
    buttonLeftPx: 605,
    buttonTopPx: 102,
    buttonHeightPx: 52,
  });

  const pose = evaluateFinalCtaSketch(2.5, layout, true);
  assert.equal(pose.phase, 'static');
  assert.equal(pose.visible, true);
  assert.equal(pose.x, layout.stopX);
  assert.equal(pose.buttonNudgePxX, 0);
  assert.equal(pose.buttonNudgePxY, 0);
  assert.equal(pose.buttonNudgeRotDeg, 0);
  assert.ok(pose.rightArmRotX < -0.9);
});
