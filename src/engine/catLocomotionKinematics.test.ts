import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCatLocomotionRuntime,
  evaluateBounceToyTrigger,
  LOCOMOTION_KINEMATICS_CONSTANTS,
  resolveMeowlandSurfaceKind,
  stepBodyLeanAndEars,
  stepCameraKinematics,
  stepLocomotionVelocity,
  stepThreePhaseJump,
  type BounceToySpec,
} from './catLocomotionKinematics.ts';

test('Locomotion inertia obeys accelTau (0.09s), decelTau (0.07s), sprint pitch, banking clamp, and ear lag', () => {
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.accelTauSec, 0.09);
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.decelTauSec, 0.07);
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.maxSprintPitchRad, 0.14);
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.maxBankRollRad, 0.18);
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.earTrailTauSec, 0.06);

  const rt = createCatLocomotionRuntime();
  // Accelerate over 90ms (1 tau -> ~63% speed)
  for (let i = 0; i < 6; i++) {
    stepLocomotionVelocity(rt, 0, 4.6, 0.015, false);
    stepBodyLeanAndEars(rt, 0.4, 4.6, 0.015, false);
  }
  assert.ok(rt.smoothSpeed > 2.5 && rt.smoothSpeed < 4.5);
  assert.ok(rt.sprintPitchRad > 0.01 && rt.sprintPitchRad <= 0.14);
  assert.ok(Math.abs(rt.bankRollRad) <= 0.18);
  assert.ok(rt.earLagPitchRad < 0, 'ears should lag backward opposite sprint pitch');

  // Sharp turn clamps banking roll within [-0.18, 0.18]
  stepBodyLeanAndEars(rt, Math.PI, 4.6, 0.016, false);
  assert.ok(rt.bankRollRad >= -0.18 && rt.bankRollRad <= 0.18);

  // Release input -> decays faster using decelTau = 0.07s
  const peakSpeed = rt.smoothSpeed;
  for (let i = 0; i < 20; i++) {
    stepLocomotionVelocity(rt, 0, 0, 0.016, false);
  }
  assert.ok(rt.smoothSpeed < peakSpeed * 0.15);
});

test('3-Phase Jump runs 45ms crouch anticipation, airborne stretch, and damped landing spring', () => {
  const rt = createCatLocomotionRuntime();

  // Phase 1: Jump pressed -> enters 45ms crouch without immediate physics launch
  const firedImmediately = stepThreePhaseJump(rt, {
    jumpPressed: true,
    grounded: true,
    justLanded: false,
    impactVelY: 0,
    dt: 0.016,
    reducedMotion: false,
  });
  assert.equal(firedImmediately, false);
  assert.equal(rt.jumpPhase, 'crouch');
  assert.ok(rt.scaleY < 1 && rt.scaleXZ > 1);

  // Complete 45ms anticipation
  stepThreePhaseJump(rt, {
    jumpPressed: false,
    grounded: true,
    justLanded: false,
    impactVelY: 0,
    dt: 0.016,
    reducedMotion: false,
  });
  const firedAtEndOfCrouch = stepThreePhaseJump(rt, {
    jumpPressed: false,
    grounded: true,
    justLanded: false,
    impactVelY: 0,
    dt: 0.016,
    reducedMotion: false,
  });
  assert.equal(firedAtEndOfCrouch, true);
  assert.equal(rt.jumpPhase, 'airborne');

  // Phase 2: Airborne stretch
  stepThreePhaseJump(rt, {
    jumpPressed: false,
    grounded: false,
    justLanded: false,
    impactVelY: 3.0,
    dt: 0.03,
    reducedMotion: false,
  });
  assert.ok(rt.scaleY > 1.05 && rt.scaleXZ < 0.96);

  // Phase 3: Landing squash recovery via spring (omega=24, zeta=0.65)
  stepThreePhaseJump(rt, {
    jumpPressed: false,
    grounded: true,
    justLanded: true,
    impactVelY: -5.2,
    dt: 0.016,
    reducedMotion: false,
  });
  assert.equal(rt.jumpPhase, 'land');
  assert.ok(rt.scaleY < 0.9, 'landing impact compresses Y');

  // Settles back cleanly to (1, 1)
  for (let i = 0; i < 40; i++) {
    stepThreePhaseJump(rt, {
      jumpPressed: false,
      grounded: true,
      justLanded: false,
      impactVelY: 0,
      dt: 0.016,
      reducedMotion: false,
    });
  }
  assert.equal(rt.jumpPhase, 'idle');
  assert.equal(rt.scaleY, 1);
  assert.equal(rt.scaleXZ, 1);
});

test('Camera kinematics lead 0.6m-1.4m, scale FOV 50->56->60, dip -0.12m on heavy landing, and respect reducedMotion', () => {
  const rt = createCatLocomotionRuntime();
  assert.equal(rt.cameraFovDeg, 50);

  // Run at full speed along +Z
  for (let i = 0; i < 40; i++) {
    stepCameraKinematics(rt, {
      velX: 0,
      velZ: 4.6,
      maxSpeed: 4.6,
      justLanded: false,
      impactVelY: 0,
      dt: 0.016,
      reducedMotion: false,
    });
  }
  assert.ok(rt.cameraLeadZ >= 1.2 && rt.cameraLeadZ <= 1.41);
  assert.ok(rt.cameraFovDeg >= 57.5 && rt.cameraFovDeg <= 60.05);

  // Heavy landing triggers -0.12m dip
  stepCameraKinematics(rt, {
    velX: 0,
    velZ: 0,
    maxSpeed: 4.6,
    justLanded: true,
    impactVelY: -5.4,
    dt: 0.02,
    reducedMotion: false,
  });
  assert.ok(rt.landingDipY < -0.05 && rt.landingDipY >= -0.121);

  // reducedMotion clears lead, FOV spike, and landing dip immediately while launching jump immediately
  const rmJump = stepThreePhaseJump(rt, {
    jumpPressed: true,
    grounded: true,
    justLanded: false,
    impactVelY: 0,
    dt: 0.016,
    reducedMotion: true,
  });
  assert.equal(rmJump, true);
  assert.equal(rt.scaleY, 1);
  stepCameraKinematics(rt, {
    velX: 0,
    velZ: 4.6,
    maxSpeed: 4.6,
    justLanded: true,
    impactVelY: -6.0,
    dt: 0.016,
    reducedMotion: true,
  });
  assert.equal(rt.cameraLeadZ, 0);
  assert.equal(rt.cameraFovDeg, 50);
  assert.equal(rt.landingDipY, 0);
});

test('resolveMeowlandSurfaceKind identifies pier, water, sand, Frost Hearth snow, stone, and grass accurately', () => {
  assert.equal(resolveMeowlandSurfaceKind('grand-world', 'lighthouse-port', 'ocean-pier', -19.5, 0.24, 30), 'pier');
  assert.equal(resolveMeowlandSurfaceKind('grand-world', 'lighthouse-port', null, 0, 0.05, 31), 'water');
  assert.equal(resolveMeowlandSurfaceKind('grand-world', 'lighthouse-port', null, 5, 0.5, 25), 'sand');
  assert.equal(resolveMeowlandSurfaceKind('grand-world', 'lighthouse-port', null, 0, 0, 0), 'stone');
  assert.equal(resolveMeowlandSurfaceKind('grand-world', 'frost-hearth', null, 310, 2.4, 360), 'snow');
  assert.equal(resolveMeowlandSurfaceKind('grand-world', 'compass-atoll', null, -25, 3.8, 246), 'grass');
  assert.equal(resolveMeowlandSurfaceKind('park', 'lighthouse-port', null, 0, 0, 0), 'grass');
});

test('Sprint speed exceeds walk speed and evaluateBounceToyTrigger launches once per cooldown', () => {
  assert.ok(LOCOMOTION_KINEMATICS_CONSTANTS.sprintSpeed > LOCOMOTION_KINEMATICS_CONSTANTS.walkSpeed);
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.walkSpeed, 4.6);
  assert.equal(LOCOMOTION_KINEMATICS_CONSTANTS.sprintSpeed, 6.4);

  const toys: BounceToySpec[] = [
    {
      id: 'toy-test-mushroom',
      kind: 'mushroom',
      label: 'Test Bounce Cap',
      x: 5,
      z: -3,
      radius: 1.2,
      launchVelY: 11.4,
    },
  ];
  const cooldownMap = new Map<string, number>();

  // Outside radius -> null
  assert.equal(evaluateBounceToyTrigger(toys, 8, 0, -3, 0, 1000, cooldownMap), null);
  // Too high above ground -> null
  assert.equal(evaluateBounceToyTrigger(toys, 5, 3.0, -3, 0, 1000, cooldownMap), null);

  // Standing on pad -> launches!
  const hit = evaluateBounceToyTrigger(toys, 5.4, 0.1, -3.2, 0, 1000, cooldownMap);
  assert.equal(hit?.id, 'toy-test-mushroom');
  assert.equal(hit?.launchVelY, 11.4);

  // Immediate repeat inside 650ms cooldown -> blocked
  assert.equal(evaluateBounceToyTrigger(toys, 5.2, 0.1, -3.1, 0, 1300, cooldownMap), null);

  // After cooldown -> triggers again cleanly
  const repeat = evaluateBounceToyTrigger(toys, 5.2, 0.1, -3.1, 0, 1700, cooldownMap);
  assert.equal(repeat?.id, 'toy-test-mushroom');
});

