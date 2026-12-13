import test from 'node:test';
import assert from 'node:assert/strict';
import { MEOWLAND_ITEMS } from '../engine/meowlandInventoryEngine.ts';
import type { SocialInteractionEvent } from '../types/multiplayer.ts';
import {
  applySocialPoseToRig,
  createSocialAnimRecord,
  evaluateSocialPose,
  getSocialAnimDurationMs,
} from './catInteractionAnims.ts';

function makeEvent(itemId: SocialInteractionEvent['itemId']): SocialInteractionEvent {
  return {
    id: `soc_test_${itemId ?? 'greet'}`,
    actorId: 'player-a',
    actorName: 'Mochi',
    targetId: 'npc:hs-grand-fountain:0',
    targetName: 'Ginger Buddy',
    itemId,
    actionLabel: 'Test Action',
    verb: 'test',
    fxKind: 'hearts',
    pos: { x: 2, y: 0, z: 0 },
    createdAt: 1000,
  };
}

test('Every Meowland item plus high-paw greeting drives distinct bidirectional actor & target poses', () => {
  const allItems: (SocialInteractionEvent['itemId'])[] = [
    ...MEOWLAND_ITEMS.map((i) => i.id),
    null,
  ];
  const actorSignatures = new Set<string>();
  const targetSignatures = new Set<string>();

  for (const itemId of allItems) {
    const startMs = 5000;
    const midMs = startMs + getSocialAnimDurationMs(itemId) * 0.5;
    const actorAnim = createSocialAnimRecord(makeEvent(itemId), 'actor', { x: 2, z: 0 }, startMs);
    const targetAnim = createSocialAnimRecord(makeEvent(itemId), 'target', { x: 0, z: 0 }, startMs);

    const actorPose = evaluateSocialPose(actorAnim, { x: 0, z: 0 }, midMs, false);
    const targetPose = evaluateSocialPose(targetAnim, { x: 2, z: 0 }, midMs, false);

    assert.equal(actorPose.active, true, `Actor pose should be active for ${itemId}`);
    assert.equal(targetPose.active, true, `Target pose should be active for ${itemId}`);
    assert.ok(actorPose.partnerYaw !== null && targetPose.partnerYaw !== null, 'Both participants should face each other');
    assert.ok(Math.abs(Math.abs(actorPose.partnerYaw! - targetPose.partnerYaw!) - Math.PI) < 0.05);

    actorSignatures.add(
      `${actorPose.rightArmRotX.toFixed(2)}:${actorPose.leftArmRotX.toFixed(2)}:${actorPose.headRotZ.toFixed(2)}:${actorPose.bodyTiltX.toFixed(2)}`
    );
    targetSignatures.add(
      `${targetPose.headRotX.toFixed(2)}:${targetPose.headRotZ.toFixed(2)}:${targetPose.bodyOffsetY.toFixed(2)}:${targetPose.eyeScaleY.toFixed(2)}`
    );
  }

  assert.equal(actorSignatures.size, allItems.length, 'Every item should give a distinct actor animation signature');
  assert.equal(targetSignatures.size, allItems.length, 'Every item should trigger a distinct receiver reaction');
});

test('Specific item interactions produce iconic reactions (soft-brush squint, fish-treat nibble, yarn hop)', () => {
  const start = 1000;

  // Soft Brush -> receiver relaxes with blissful half-closed eyes (eyeScaleY < 0.5)
  const brushTarget = createSocialAnimRecord(makeEvent('soft-brush'), 'target', { x: 0, z: 0 }, start);
  const brushMid = evaluateSocialPose(brushTarget, { x: 1, z: 0 }, start + 1100, false);
  assert.ok(brushMid.eyeScaleY < 0.5, `Expected soft-brush receiver eye squint, got ${brushMid.eyeScaleY}`);

  // Fish Treat -> receiver bows head down to nibble (headRotX > 0.2)
  const treatTarget = createSocialAnimRecord(makeEvent('fish-treat'), 'target', { x: 0, z: 0 }, start);
  const treatNibbling = evaluateSocialPose(treatTarget, { x: 1, z: 0 }, start + 450, false);
  assert.ok(treatNibbling.headRotX > 0.15, `Expected fish-treat eating bow, got ${treatNibbling.headRotX}`);

  // Yarn Ball -> receiver hops in the catch phase (t ~ 0.58)
  const yarnTarget = createSocialAnimRecord(makeEvent('yarn-ball'), 'target', { x: 0, z: 0 }, start);
  const yarnCatch = evaluateSocialPose(
    yarnTarget,
    { x: 1, z: 0 },
    start + getSocialAnimDurationMs('yarn-ball') * 0.58,
    false
  );
  assert.ok(yarnCatch.bodyOffsetY > 0.1, `Expected playful catch hop on yarn-ball, got ${yarnCatch.bodyOffsetY}`);

  // Expired or reducedMotion -> neutral pose
  const reduced = evaluateSocialPose(yarnTarget, { x: 1, z: 0 }, start + 800, true);
  assert.equal(reduced.active, false);
  assert.equal(reduced.eyeScaleY, 1);

  const expired = evaluateSocialPose(
    yarnTarget,
    { x: 1, z: 0 },
    start + getSocialAnimDurationMs('yarn-ball') + 10,
    false
  );
  assert.equal(expired.active, false);

  // applySocialPoseToRig writes all joint targets cleanly
  const mockRig = {
    bodyPivot: { position: { y: 0 }, rotation: { x: 0 } },
    headGroup: { rotation: { x: 0, z: 0 } },
    leftArm: { rotation: { x: 0, z: 0 } },
    rightArm: { rotation: { x: 0, z: 0 } },
    leftEye: { scale: { y: 1 } },
    rightEye: { scale: { y: 1 } },
    leftEar: { rotation: { z: 0 } },
    rightEar: { rotation: { z: 0 } },
    tailPivot: { rotation: { y: 0 } },
  };
  applySocialPoseToRig(mockRig, brushMid);
  assert.equal(mockRig.leftEye.scale.y, brushMid.eyeScaleY);
  assert.equal(mockRig.rightEye.scale.y, brushMid.eyeScaleY);
});
