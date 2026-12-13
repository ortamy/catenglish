import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  computeLoaderCameraDistance,
  evaluateTailRingPoint,
  getLoaderStatusPhrase,
  LOADER_LOOP_DURATION_SEC,
  LOADER_STATUS_PHRASES,
  resolveLoaderProgressState,
  stepLoaderSpring,
} from './catLoaderMath';

test('resolveLoaderProgressState advances circular tail arc smoothly across indeterminate loop', () => {
  const startPose = resolveLoaderProgressState(0.05);
  const midPose = resolveLoaderProgressState(LOADER_LOOP_DURATION_SEC * 0.45);
  const completePose = resolveLoaderProgressState(LOADER_LOOP_DURATION_SEC * 0.83);

  assert.equal(startPose.phase, 'unrolling');
  assert.ok(startPose.arcFraction >= 0.04 && startPose.arcFraction < midPose.arcFraction);
  assert.ok(midPose.arcFraction > 0.3 && midPose.arcFraction < 0.96);
  assert.equal(completePose.phase, 'completing');
  assert.equal(completePose.arcFraction, 1);
  assert.ok(completePose.celebrationMix > 0.5);
});

test('resolveLoaderProgressState tracks explicit progress 0..100 and triggers playful head motion & blinks', () => {
  const half = resolveLoaderProgressState(1.2, 50, false);
  const done = resolveLoaderProgressState(1.2, 100, false);
  const blinking = resolveLoaderProgressState(3.03, 50, false);

  assert.ok(Math.abs(half.arcFraction - 0.5) < 0.001);
  assert.equal(half.displayPercent, 50);
  assert.equal(half.phase, 'unrolling');

  assert.equal(done.arcFraction, 1);
  assert.equal(done.displayPercent, 100);
  assert.equal(done.phase, 'completing');
  assert.ok(done.celebrationMix > 0.9);

  assert.ok(blinking.blinkScaleY < 0.4, 'cat eyes blink smoothly around blink beat');

  // Verify head turns and tilts dynamically over time
  const poseA = resolveLoaderProgressState(0.4);
  const poseB = resolveLoaderProgressState(1.9);
  assert.notEqual(poseA.targetHeadYaw.toFixed(3), poseB.targetHeadYaw.toFixed(3));
  assert.notEqual(poseA.targetHeadTilt.toFixed(3), poseB.targetHeadTilt.toFixed(3));
});

test('resolveLoaderProgressState honors reducedMotion with calm stationary pose', () => {
  const p1 = resolveLoaderProgressState(0.5, undefined, true);
  const p2 = resolveLoaderProgressState(2.9, undefined, true);

  assert.deepEqual(p1, p2);
  assert.equal(p1.tipWagRad, 0);
  assert.equal(p1.blinkScaleY, 1);
  assert.ok(p1.arcFraction > 0.5);
});

test('evaluateTailRingPoint traces full circular arc from behind cat around front', () => {
  const behind = evaluateTailRingPoint(0, 1.42);
  const right = evaluateTailRingPoint(0.25, 1.42);
  const front = evaluateTailRingPoint(0.5, 1.42);
  const left = evaluateTailRingPoint(0.75, 1.42);

  assert.ok(behind.z < -1.3 && Math.abs(behind.x) < 0.01);
  assert.ok(right.x > 1.3 && Math.abs(right.z) < 0.01);
  assert.ok(front.z > 1.3 && Math.abs(front.x) < 0.01);
  assert.ok(left.x < -1.3 && Math.abs(left.z) < 0.01);
});

test('computeLoaderCameraDistance frames circular tail ring cleanly on desktop and 375x812 mobile', () => {
  const desktopDist = computeLoaderCameraDistance(1440 / 900);
  const mobileDist = computeLoaderCameraDistance(375 / 812);

  assert.ok(desktopDist >= 5.4 && desktopDist <= 7.0);
  assert.ok(mobileDist > desktopDist * 1.8, 'portrait mobile pulls camera back so ring never clips');
  const mobileVisibleHalfWidth = mobileDist * Math.tan((19 * Math.PI) / 180) * (375 / 812);
  assert.ok(mobileVisibleHalfWidth >= 2.0, 'ring + tip fit comfortably on 375px portrait width');
});

test('stepLoaderSpring converges smoothly toward target without divergence', () => {
  const spring = { value: 0, velocity: 0 };
  for (let i = 0; i < 120; i += 1) {
    stepLoaderSpring(spring, 0.35, 52, 9.5, 1 / 60);
  }
  assert.ok(Math.abs(spring.value - 0.35) < 0.01);
});

test('getLoaderStatusPhrase rotates friendly phrases when no custom label is provided', () => {
  const first = getLoaderStatusPhrase(0);
  const second = getLoaderStatusPhrase(2.1);
  assert.equal(first, LOADER_STATUS_PHRASES[0]);
  assert.equal(second, LOADER_STATUS_PHRASES[1]);
  assert.equal(getLoaderStatusPhrase(4.2, 'Loading interactive 3D lesson...'), 'Loading interactive 3D lesson...');
});

test('CatLoadingStage uses only the 3D Three.js cat + orbiting tail loader without 2D SVG fallbacks', () => {
  const loaderPath = path.resolve(process.cwd(), 'src/components/CatLoadingStage.tsx');
  const indexHtmlPath = path.resolve(process.cwd(), 'index.html');
  const src = fs.readFileSync(loaderPath, 'utf8');
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

  // Strip TypeScript `import type` lines before verifying no runtime `three` or world static import
  const runtimeLines = src
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('import type'))
    .join('\n');
  assert.equal(/from\s+['"]three['"]/.test(runtimeLines), false);
  assert.equal(/catModel|catTownWorld|catTownProps|dioramaProps/.test(src), false);
  assert.match(src, /import\(['"]three['"]\)/);
  assert.match(src, /webglcontextlost/);
  assert.match(src, /Math\.min\(window\.devicePixelRatio \|\| 1, 2\)/);

  // Ensure the legacy flat 2D SVG cat loader and fallback markup are completely removed
  assert.equal(/cat-loader-svg-fallback|<svg\b/i.test(src), false);
  assert.equal(/Unrolling the tail|<svg\b/i.test(indexHtml), false);
  assert.match(src, /cat-loader-3d-canvas-host/);
  assert.match(src, /progressTubeGeo\.setDrawRange/);
  assert.match(src, /tailTubeGeo\.setDrawRange/);
});
