import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  evaluateSightCinemaFrame,
  resolveBeatFromCycleTime,
  SIGHT_BEAT_MAP,
  SIGHT_BEATS,
  SIGHT_TOTAL_CYCLE_SEC,
} from './sightCinemaMath';

test('SIGHT_BEATS defines all 3 beats with complete 3x5 contrast matrix rows', () => {
  assert.equal(SIGHT_BEATS.length, 3);
  assert.deepEqual(
    SIGHT_BEATS.map((b) => b.id),
    ['see', 'look-at', 'watch']
  );
  for (const beat of SIGHT_BEATS) {
    assert.ok(beat.durationSec > 0);
    assert.ok(beat.captionMarker.length > 0);
    assert.ok(beat.matrix.headAndStride.length > 0);
    assert.ok(beat.matrix.whiskersAndNose.length > 0);
    assert.ok(beat.matrix.eyes.length > 0);
    assert.ok(beat.matrix.cameraCue.length > 0);
  }
  assert.ok(SIGHT_TOTAL_CYCLE_SEC > 10);
});

test('resolveBeatFromCycleTime wraps cleanly across all beats', () => {
  assert.equal(resolveBeatFromCycleTime(0).beat, 'see');
  assert.equal(
    resolveBeatFromCycleTime(SIGHT_BEAT_MAP.see.durationSec + 0.1).beat,
    'look-at'
  );
  assert.equal(
    resolveBeatFromCycleTime(
      SIGHT_BEAT_MAP.see.durationSec + SIGHT_BEAT_MAP['look-at'].durationSec + 0.1
    ).beat,
    'watch'
  );
  assert.equal(resolveBeatFromCycleTime(SIGHT_TOTAL_CYCLE_SEC + 0.25).beat, 'see');
});

test('evaluateSightCinemaFrame preserves distinct see / look-at / watch invariants', () => {
  // Beat 1: SEE — steady walk forward, neutral lids, soft bird, brief peripheral glint + ear flick
  const seeFrame = evaluateSightCinemaFrame('see', 1.5, 1.5, false);
  assert.ok(seeFrame.walkSpeed > 0);
  assert.equal(seeFrame.headYaw, 0);
  assert.ok(seeFrame.eyelidOpen > 0.45 && seeFrame.eyelidOpen < 0.7);
  assert.ok(seeFrame.birdSoftness > 0.4);
  assert.ok(seeFrame.peripheralGlint > 0);
  assert.ok(seeFrame.earFlick > 0);
  assert.equal(seeFrame.reticleOpacity, 0);
  assert.equal(seeFrame.roomDimFactor, 0);

  // Beat 2: LOOK AT — walk halts, paws drop 2-3cm, head snaps up-right, lids widen, zoom + lock reticle + chirp
  const lookFrame = evaluateSightCinemaFrame('look-at', 0.43, 4.63, false);
  assert.equal(lookFrame.walkSpeed, 0);
  assert.ok(lookFrame.cameraDropY <= -0.02);
  assert.ok(lookFrame.headYaw > 0.18 && lookFrame.headPitch > 0.1);
  assert.ok(lookFrame.whiskerFan > 0.35);
  assert.ok(lookFrame.pupilScale > 1.1);
  assert.ok(lookFrame.chirpTrigger);

  const lookSettled = evaluateSightCinemaFrame('look-at', 0.75, 4.95, false);
  assert.ok(lookSettled.eyelidOpen > 0.9);
  assert.ok(lookSettled.screenZoom >= 1.06 && lookSettled.screenZoom <= 1.085);
  assert.ok(lookSettled.reticleOpacity > 0.2);
  assert.ok(lookSettled.beamIntensity > 1.2);
  assert.ok(lookSettled.streetBlur > 0.3);

  // Beat 3: WATCH — continuous smooth pursuit across bench -> lamp -> preen + darkened room
  const watchBench = evaluateSightCinemaFrame('watch', 1.0, 9.0, false);
  const watchFlutter = evaluateSightCinemaFrame('watch', 3.4, 11.4, false);
  const watchPreen = evaluateSightCinemaFrame('watch', 6.2, 14.2, false);
  assert.equal(watchBench.birdState, 'hop-bench');
  assert.equal(watchFlutter.birdState, 'flutter-lamp');
  assert.equal(watchPreen.birdState, 'preen');
  assert.ok(watchBench.headYaw !== watchPreen.headYaw);
  assert.equal(watchPreen.eyelidOpen, 1.0);
  assert.ok(watchPreen.roomDimFactor >= 0.1 && watchPreen.roomDimFactor <= 0.18);
  assert.ok(watchPreen.continuityProgress > watchBench.continuityProgress);
  assert.equal(watchBench.walkSpeed, 0);
});

test('evaluateSightCinemaFrame produces finite bounded outputs across all beats & reducedMotion', () => {
  for (const beat of SIGHT_BEATS) {
    for (const reducedMotion of [false, true]) {
      for (let i = 0; i <= 10; i++) {
        const t = (beat.durationSec * i) / 10;
        const f = evaluateSightCinemaFrame(beat.id, t, t + 1.2, reducedMotion);
        for (const val of [
          f.walkSpeed,
          f.strideBobY,
          f.cameraDropY,
          f.headYaw,
          f.headPitch,
          f.whiskerFan,
          f.eyelidOpen,
          f.pupilScale,
          f.birdWorldX,
          f.birdWorldY,
          f.birdWorldZ,
          f.screenZoom,
          f.roomDimFactor,
          f.continuityProgress,
        ]) {
          assert.ok(Number.isFinite(val), `Non-finite value in ${beat.id} @ ${t}`);
        }
        assert.ok(f.eyelidOpen >= 0 && f.eyelidOpen <= 1);
        assert.ok(f.continuityProgress >= 0 && f.continuityProgress <= 1);
        if (reducedMotion) {
          assert.equal(f.strideBobY, 0);
          assert.equal(f.whiskerQuiver, 0);
          assert.equal(f.chirpTrigger, false);
        }
      }
    }
  }
});

test('LessonPlayer lazy-loads SightCinemaExperience for see/look-at/watch lessons', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/LessonPlayer.tsx'),
    'utf8'
  );
  assert.match(src, /import\('\.\/SightCinemaExperience'\)/);
  assert.match(src, /lesson-open-sight-cinema/);
  assert.match(src, /see-watch/);
  assert.match(src, /see-watch-notice-stare/);
});
