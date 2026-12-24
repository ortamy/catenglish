import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInviteChestFrameState,
  evaluateInviteChestFrame,
  INVITE_CHEST_COIN_COUNT,
  INVITE_CHEST_LOOP_SECONDS,
  INVITE_CHEST_TARGET_FPS,
} from './inviteChestAnimMath.ts';

test('inviteChestAnimMath produces seamless 4.5s loop at 30fps without NaN values', () => {
  assert.equal(INVITE_CHEST_LOOP_SECONDS, 4.5);
  assert.equal(INVITE_CHEST_TARGET_FPS, 30);

  const start = createInviteChestFrameState();
  const end = createInviteChestFrameState();
  evaluateInviteChestFrame(0, false, start);
  evaluateInviteChestFrame(1, false, end);

  assert.ok(Math.abs(start.chestY - end.chestY) < 1e-6);
  assert.ok(Math.abs(start.lidOpenRad - end.lidOpenRad) < 1e-6);
  assert.ok(Math.abs(start.glowIntensity - end.glowIntensity) < 1e-6);
  assert.ok(Math.abs(start.leftArmRotX - end.leftArmRotX) < 1e-6);

  const probe = createInviteChestFrameState();
  for (let i = 0; i <= 200; i++) {
    evaluateInviteChestFrame(i / 200, false, probe);
    assert.ok(Number.isFinite(probe.chestY));
    assert.ok(Number.isFinite(probe.lidOpenRad));
    assert.ok(Number.isFinite(probe.glowIntensity));
    assert.equal(probe.coins.length, INVITE_CHEST_COIN_COUNT);
    for (const coin of probe.coins) {
      assert.ok(Number.isFinite(coin.x) && Number.isFinite(coin.y) && Number.isFinite(coin.z));
    }
  }
});

test('inviteChestAnimMath lifts chest, opens lid with glow, arcs coins out and returns cleanly', () => {
  const closed = createInviteChestFrameState();
  const peak = createInviteChestFrameState();
  const lowered = createInviteChestFrameState();

  evaluateInviteChestFrame(0.0, false, closed);
  evaluateInviteChestFrame(0.48, false, peak);
  evaluateInviteChestFrame(0.96, false, lowered);

  // Chest rises smoothly to top
  assert.ok(peak.chestY > closed.chestY + 0.2);
  // Lid opens at peak and glows softly
  assert.ok(peak.lidOpenRad < -1.0);
  assert.ok(peak.glowIntensity > 0.6);
  // Coins arc upward and outward at peak
  const visiblePeakCoins = peak.coins.filter((c) => c.opacity > 0.2 && c.y > 0.2);
  assert.ok(visiblePeakCoins.length >= 3);

  // Lid closes, glow fades, coins return inside, chest returns to body level
  assert.ok(Math.abs(lowered.chestY - closed.chestY) < 0.01);
  assert.ok(Math.abs(lowered.lidOpenRad) < 0.01);
  assert.ok(lowered.glowIntensity < 0.01);
  assert.ok(lowered.coins.every((c) => c.opacity === 0));
});

test('inviteChestAnimMath returns deterministic static open-chest showcase pose when reducedMotion is enabled', () => {
  const a = createInviteChestFrameState();
  const b = createInviteChestFrameState();
  evaluateInviteChestFrame(0.05, true, a);
  evaluateInviteChestFrame(0.85, true, b);

  assert.deepEqual(a, b);
  assert.ok(a.lidOpenRad < -1.0);
  assert.ok(a.glowIntensity > 0.5);
  assert.ok(a.coins.some((c) => c.opacity > 0.5));
});
