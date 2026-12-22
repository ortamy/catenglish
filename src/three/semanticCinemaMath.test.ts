import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  evaluateSemanticCinemaFrame,
  getDefaultBeatForCluster,
  getSemanticBeatsForCluster,
  normalizeClusterBeatId,
  resolveBeatOffsetSec,
  resolveSemanticBeatFromCycleTime,
  SEMANTIC_CINEMA_BEATS,
  SEMANTIC_CINEMA_CLUSTER_META,
  type CinemaClusterId,
} from './semanticCinemaMath.ts';

test('SEMANTIC_CINEMA_BEATS defines sight, hearing, and movement clusters with complete matrices', () => {
  for (const clusterId of ['sight', 'hearing', 'movement'] as CinemaClusterId[]) {
    const meta = SEMANTIC_CINEMA_CLUSTER_META[clusterId];
    assert.ok(meta.ariaLabel.length > 0);
    assert.ok(meta.matrixTitle.length > 0);
    assert.equal(meta.colHeaders.length, 4);

    const beats = getSemanticBeatsForCluster(clusterId);
    assert.equal(beats.length, 3);
    for (const beat of beats) {
      assert.equal(beat.clusterId, clusterId);
      assert.ok(beat.durationSec > 0);
      assert.ok(beat.captionMarker.length > 0);
      assert.ok(beat.matrix.col1.length > 0);
      assert.ok(beat.matrix.col2.length > 0);
      assert.ok(beat.matrix.col3.length > 0);
      assert.ok(beat.matrix.col4.length > 0);
    }
  }

  assert.deepEqual(
    SEMANTIC_CINEMA_BEATS.hearing.map((b) => b.id),
    ['hear', 'listen', 'eavesdrop']
  );
  assert.deepEqual(
    SEMANTIC_CINEMA_BEATS.movement.map((b) => b.id),
    ['walk', 'pace', 'sneak']
  );
  assert.equal(getDefaultBeatForCluster('hearing'), 'hear');
  assert.equal(getDefaultBeatForCluster('movement'), 'walk');
  assert.equal(normalizeClusterBeatId('hearing', 'invalid'), 'hear');
  assert.equal(normalizeClusterBeatId('movement', 'sneak'), 'sneak');
});

test('resolveSemanticBeatFromCycleTime wraps accurately for hearing and movement', () => {
  const hearDur = SEMANTIC_CINEMA_BEATS.hearing[0].durationSec;
  const listenDur = SEMANTIC_CINEMA_BEATS.hearing[1].durationSec;
  const hearingTotal = SEMANTIC_CINEMA_BEATS.hearing.reduce((s, b) => s + b.durationSec, 0);

  assert.equal(resolveSemanticBeatFromCycleTime('hearing', 0).beat, 'hear');
  assert.equal(resolveSemanticBeatFromCycleTime('hearing', hearDur + 0.1).beat, 'listen');
  assert.equal(
    resolveSemanticBeatFromCycleTime('hearing', hearDur + listenDur + 0.1).beat,
    'eavesdrop'
  );
  assert.equal(resolveSemanticBeatFromCycleTime('hearing', hearingTotal + 0.25).beat, 'hear');

  const walkDur = SEMANTIC_CINEMA_BEATS.movement[0].durationSec;
  const paceDur = SEMANTIC_CINEMA_BEATS.movement[1].durationSec;
  assert.equal(resolveBeatOffsetSec('movement', 'walk'), 0);
  assert.equal(resolveBeatOffsetSec('movement', 'pace'), walkDur);
  assert.equal(resolveBeatOffsetSec('movement', 'sneak'), walkDur + paceDur);
  assert.equal(resolveSemanticBeatFromCycleTime('movement', walkDur + 0.1).beat, 'pace');
  assert.equal(
    resolveSemanticBeatFromCycleTime('movement', walkDur + paceDur + 0.1).beat,
    'sneak'
  );
});

test('evaluateSemanticCinemaFrame preserves hearing (hear / listen / eavesdrop) invariants', () => {
  const hearFrame = evaluateSemanticCinemaFrame('hearing', 'hear', 1.0, 1.0, false);
  assert.equal(hearFrame.clusterId, 'hearing');
  assert.equal(hearFrame.walkSpeed, 0);
  assert.ok(hearFrame.earSwivelR > 0.25);
  assert.ok(hearFrame.bellPulse > 0);
  assert.equal(hearFrame.reticleOpacity, 0);

  const listenFrame = evaluateSemanticCinemaFrame('hearing', 'listen', 0.75, 4.75, false);
  assert.ok(listenFrame.earSwivelL < -0.2);
  assert.ok(listenFrame.earSwivelR > 0.25);
  assert.ok(listenFrame.auditoryFocus > 0.7);
  assert.ok(listenFrame.pianoGlow > 0.4);
  assert.ok(listenFrame.reticleOpacity > 0.2);

  const eavesdropFrame = evaluateSemanticCinemaFrame('hearing', 'eavesdrop', 1.2, 10.0, false);
  assert.ok(eavesdropFrame.cameraDropY < -0.05);
  assert.ok(eavesdropFrame.curtainPart > 0.7);
  assert.ok(eavesdropFrame.bandpassTightness > 0.85);
  assert.ok(eavesdropFrame.roomDimFactor >= 0.15);
});

test('evaluateSemanticCinemaFrame preserves movement (walk / pace / sneak) invariants', () => {
  const walkFrame = evaluateSemanticCinemaFrame('movement', 'walk', 1.0, 1.0, false);
  assert.equal(walkFrame.clusterId, 'movement');
  assert.ok(walkFrame.walkSpeed > 0);
  assert.equal(walkFrame.headYaw, 0);
  assert.ok(walkFrame.walkScrollZ > 0);

  const paceFrame = evaluateSemanticCinemaFrame('movement', 'pace', 1.0, 5.5, false);
  assert.ok(paceFrame.walkSpeed > 1.2);
  assert.equal(paceFrame.walkScrollZ, 0);
  assert.ok(Math.abs(paceFrame.routeProgressX) > 0.2);

  const sneakFrame = evaluateSemanticCinemaFrame('movement', 'sneak', 1.5, 11.0, false);
  assert.ok(sneakFrame.walkSpeed > 0 && sneakFrame.walkSpeed < 0.6);
  assert.ok(sneakFrame.cameraDropY <= -0.15);
  assert.ok(sneakFrame.strideSwayX < -0.4);
  assert.ok(sneakFrame.roomDimFactor >= 0.15);
});

test('evaluateSemanticCinemaFrame stays finite, bounded, and obeys reducedMotion across all clusters', () => {
  for (const clusterId of ['sight', 'hearing', 'movement'] as CinemaClusterId[]) {
    for (const beat of SEMANTIC_CINEMA_BEATS[clusterId]) {
      for (const reducedMotion of [false, true]) {
        for (let i = 0; i <= 8; i++) {
          const t = (beat.durationSec * i) / 8;
          const f = evaluateSemanticCinemaFrame(clusterId, beat.id, t, t + 1.0, reducedMotion);
          for (const val of [
            f.walkSpeed,
            f.strideBobY,
            f.cameraDropY,
            f.headYaw,
            f.headPitch,
            f.earSwivelL,
            f.earSwivelR,
            f.bellSwing,
            f.pianoGlow,
            f.curtainPart,
            f.routeProgressX,
            f.eyelidOpen,
            f.continuityProgress,
          ]) {
            assert.ok(Number.isFinite(val), `Non-finite in ${clusterId}:${beat.id}`);
          }
          assert.ok(f.eyelidOpen >= 0 && f.eyelidOpen <= 1);
          assert.ok(f.continuityProgress >= 0 && f.continuityProgress <= 1);
          if (reducedMotion) {
            assert.equal(f.walkSpeed, 0);
            assert.equal(f.strideBobY, 0);
            assert.equal(f.whiskerQuiver, 0);
            assert.equal(f.audioTriggerKind, 'none');
          }
        }
      }
    }
  }
});

test('LessonPlayer and SemanticAtlasView wire hearing and movement clusters to 3D Cinema cleanly', () => {
  const lessonPlayerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/LessonPlayer.tsx'),
    'utf8'
  );
  const atlasViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SemanticAtlasView.tsx'),
    'utf8'
  );

  assert.match(lessonPlayerSrc, /getVerbClusterByLessonId/);
  assert.match(lessonPlayerSrc, /cinemaClusterId/);
  assert.match(atlasViewSrc, /hearing/);
  assert.match(atlasViewSrc, /movement/);
  assert.match(atlasViewSrc, /semantic-atlas-open-cinema-btn/);
  assert.match(atlasViewSrc, /cinemaClusterId/);
});
