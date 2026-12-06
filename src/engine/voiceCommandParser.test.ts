import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAT_PHYSICS_FIXED_DT,
  createCatPhysicsBody,
  DEFAULT_CAT_RADIUS,
} from './catPhysicsEngine.ts';
import { getLocationPhysicsLayout, getLocationSpec, TOWN_PROPS } from './catTownWorld.ts';
import {
  advanceVoicePlanPhysics,
  buildVoicePlanFromStructuredSteps,
  createVoiceExecutionState,
  getSuggestedVoiceChallenges,
  parseVoiceCommand,
  resolveVoiceChallengeLevel,
} from './voiceCommandParser.ts';
import type { UserProgress } from '../types/learning.ts';

test('parses valid imperatives, full sentences, trees, companion cats, and stop commands', () => {
  const arch = parseVoiceCommand('Can you walk through the Roman arch?', {
    locationId: 'roman-ruins',
    catPos: getLocationSpec('roman-ruins').spawn.position,
  });
  assert.equal(arch.recognized, true);
  assert.equal(arch.steps.length, 1);
  assert.equal(arch.steps[0].motion, 'passPortal');
  assert.equal(arch.steps[0].expectedPortalId, 'arch');

  const treeWalk = parseVoiceCommand('Walk to the tree', {
    locationId: 'plaza',
    catPos: getLocationSpec('plaza').spawn.position,
  });
  assert.equal(treeWalk.recognized, true);
  assert.equal(treeWalk.steps[0].targetId, 'tree');
  assert.equal(treeWalk.steps[0].targetKind, 'tree');

  const companionWalk = parseVoiceCommand('Walk next to the companion cat', {
    locationId: 'cafe',
    catPos: getLocationSpec('cafe').spawn.position,
  });
  assert.equal(companionWalk.recognized, true);
  assert.equal(companionWalk.steps[0].targetId, 'companion');
  assert.equal(companionWalk.steps[0].targetKind, 'companion');

  const stopCmd = parseVoiceCommand('Stop!', {
    locationId: 'plaza',
    catPos: { x: 1, y: 0, z: 2 },
  });
  assert.equal(stopCmd.recognized, true);
  assert.equal(stopCmd.isStopCommand, true);
  assert.equal(stopCmd.steps[0].motion, 'stop');
});

test('rejects contradictory prepositions and missing prepositions with actionable hints', () => {
  const plinthThrough = parseVoiceCommand('Jump through the plinth', {
    locationId: 'roman-ruins',
    catPos: getLocationSpec('roman-ruins').spawn.position,
  });
  assert.equal(plinthThrough.recognized, false);
  assert.equal(plinthThrough.mismatchReason, 'incompatible-preposition');
  assert.match(plinthThrough.correctionHint ?? '', /Jump onto the stone plinth/i);

  const archOnto = parseVoiceCommand('Walk onto the arch', {
    locationId: 'roman-ruins',
    catPos: getLocationSpec('roman-ruins').spawn.position,
  });
  assert.equal(archOnto.recognized, false);
  assert.equal(archOnto.mismatchReason, 'incompatible-preposition');
  assert.match(archOnto.correctionHint ?? '', /Walk through the arch/i);

  const missingPrep = parseVoiceCommand('Walk plinth', {
    locationId: 'roman-ruins',
    catPos: getLocationSpec('roman-ruins').spawn.position,
  });
  assert.equal(missingPrep.recognized, false);
  assert.equal(missingPrep.mismatchReason, 'missing-preposition');
  assert.ok(missingPrep.correctionHint);

  const wrongLocationTarget = parseVoiceCommand('Stand near the telescope', {
    locationId: 'plaza',
    catPos: getLocationSpec('plaza').spawn.position,
  });
  assert.equal(wrongLocationTarget.recognized, false);
  assert.equal(wrongLocationTarget.mismatchReason, 'target-not-in-location');
});

test('parses multi-step spatial sequences in exact execution order', () => {
  const combo = parseVoiceCommand('Walk through the arch, then jump onto the plinth', {
    locationId: 'roman-ruins',
    catPos: getLocationSpec('roman-ruins').spawn.position,
  });
  assert.equal(combo.recognized, true);
  assert.equal(combo.steps.length, 2);
  assert.equal(combo.steps[0].targetId, 'arch');
  assert.equal(combo.steps[0].motion, 'passPortal');
  assert.equal(combo.steps[1].targetId, 'plinth');
  assert.equal(combo.steps[1].motion, 'jumpOnto');

  const beforeOrder = parseVoiceCommand('Before jumping onto the plinth, walk through the arch', {
    locationId: 'roman-ruins',
    catPos: getLocationSpec('roman-ruins').spawn.position,
  });
  assert.equal(beforeOrder.recognized, true);
  assert.equal(beforeOrder.steps.length, 2);
  assert.equal(beforeOrder.steps[0].targetId, 'arch');
  assert.equal(beforeOrder.steps[1].targetId, 'plinth');

  const aiPlan = buildVoicePlanFromStructuredSteps({
    rawInput: 'Go around the fountain then stop near the tree',
    locationId: 'plaza',
    catPos: getLocationSpec('plaza').spawn.position,
    structuredSteps: [
      { verb: 'walk', preposition: 'around', targetId: 'fountain' },
      { verb: 'stop', preposition: 'near', targetId: 'tree' },
    ],
  });
  assert.equal(aiPlan.recognized, true);
  assert.equal(aiPlan.steps.length, 2);
  assert.equal(aiPlan.steps[0].motion, 'orbit');
  assert.equal(aiPlan.steps[1].targetId, 'tree');
});

test('physics controller executes multi-step "Walk through the arch, then jump onto the plinth" with verified portal & surface events', () => {
  const ruinsSpec = getLocationSpec('roman-ruins');
  const ruinsLayout = getLocationPhysicsLayout('roman-ruins');
  const plan = parseVoiceCommand('Walk through the arch, then jump onto the plinth', {
    locationId: 'roman-ruins',
    catPos: ruinsSpec.spawn.position,
  });
  assert.equal(plan.recognized, true);

  const body = createCatPhysicsBody(ruinsSpec.spawn.position);
  const runtime = createVoiceExecutionState();

  const passedPortals = new Set<string>();
  const landedSurfaces = new Set<string>();
  let completed = false;

  for (let i = 0; i < 650; i++) {
    const res = advanceVoicePlanPhysics(body, plan, runtime, ruinsLayout, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      playbackRate: 1,
    });
    if (res.events.passedThroughPortalId) {
      passedPortals.add(res.events.passedThroughPortalId);
    }
    if (res.events.grounded && res.events.standingOnSurfaceId) {
      landedSurfaces.add(res.events.standingOnSurfaceId);
    }
    if (res.completed) {
      completed = true;
      break;
    }
  }

  assert.equal(completed, true, 'Multi-step arch + plinth voice plan should complete physically');
  assert.equal(passedPortals.has('arch'), true, 'Cat must physically cross the Roman Stone Arch portal');
  assert.equal(landedSurfaces.has('plinth'), true, 'Cat must physically land onto the Stepped Stone Plinth top');
  assert.equal(body.grounded, true);
  assert.equal(body.standingOnSurfaceId, 'plinth');
  assert.equal(body.pos.y, 0.78);
});

test('physics controller orbits fountain without clipping and crosses park tunnel portal', () => {
  const plazaSpec = getLocationSpec('plaza');
  const plazaLayout = getLocationPhysicsLayout('plaza');
  const orbitPlan = parseVoiceCommand('Walk around the fountain', {
    locationId: 'plaza',
    catPos: plazaSpec.spawn.position,
  });
  assert.equal(orbitPlan.recognized, true);

  const plazaBody = createCatPhysicsBody(plazaSpec.spawn.position);
  const plazaRuntime = createVoiceExecutionState();
  const fountainCenter = TOWN_PROPS.fountain.center;
  const minAllowedDist = 1.85 + DEFAULT_CAT_RADIUS - 0.02;
  let orbitDone = false;

  for (let i = 0; i < 600; i++) {
    const res = advanceVoicePlanPhysics(plazaBody, orbitPlan, plazaRuntime, plazaLayout, {
      rawDt: CAT_PHYSICS_FIXED_DT,
    });
    const d = Math.hypot(plazaBody.pos.x - fountainCenter.x, plazaBody.pos.z - fountainCenter.z);
    assert.ok(d >= minAllowedDist, `Cat clipped into fountain during orbit (${d} < ${minAllowedDist})`);
    if (res.completed) {
      orbitDone = true;
      break;
    }
  }
  assert.equal(orbitDone, true);

  // Park tunnel check
  const parkSpec = getLocationSpec('park');
  const parkLayout = getLocationPhysicsLayout('park');
  const tunnelPlan = parseVoiceCommand('Run through the tunnel', {
    locationId: 'park',
    catPos: parkSpec.spawn.position,
  });
  const parkBody = createCatPhysicsBody(parkSpec.spawn.position);
  const parkRuntime = createVoiceExecutionState();
  let passedTunnel = false;
  let tunnelDone = false;

  for (let i = 0; i < 450; i++) {
    const res = advanceVoicePlanPhysics(parkBody, tunnelPlan, parkRuntime, parkLayout, {
      rawDt: CAT_PHYSICS_FIXED_DT,
    });
    if (res.events.passedThroughPortalId === 'tunnel') {
      passedTunnel = true;
    }
    if (res.completed) {
      tunnelDone = true;
      break;
    }
  }
  assert.equal(passedTunnel, true);
  assert.equal(tunnelDone, true);
});

test('adapts suggested voice challenges to Settings learner track & difficulty preference', () => {
  const kidsLevel = resolveVoiceChallengeLevel({
    track: 'kids',
    talkDifficultyPreference: 'auto',
  } as UserProgress);
  assert.equal(kidsLevel, 'A1');

  const teensLevel = resolveVoiceChallengeLevel({
    track: 'teens',
    talkDifficultyPreference: 'auto',
  } as UserProgress);
  assert.equal(teensLevel, 'A2');

  const adultsLevel = resolveVoiceChallengeLevel({
    track: 'adults',
    talkDifficultyPreference: 'auto',
  } as UserProgress);
  assert.equal(adultsLevel, 'B1');

  const b1First = getSuggestedVoiceChallenges('roman-ruins', 'B1');
  assert.equal(b1First[0].level, 'B1');
  assert.match(b1First[0].prompt, /arch.*plinth/i);
});

test('Grand Open World supports "visit", scoped prop coordinates, and multi-step spatial physics', () => {
  const grandSpec = getLocationSpec('grand-world');
  const grandLayout = getLocationPhysicsLayout('grand-world');
  assert.equal(grandSpec.hotspots.length, 6);

  const visitPlan = parseVoiceCommand('Visit the companion cat', {
    locationId: 'grand-world',
    catPos: grandSpec.spawn.position,
    companionPositions: grandSpec.hotspots.map((h) => h.npcPos),
  });
  assert.equal(visitPlan.recognized, true);
  assert.equal(visitPlan.steps[0].verb, 'visit');
  assert.equal(visitPlan.steps[0].targetId, 'companion');

  // Verify Grand World uses its own scoped arch/plinth/tunnel/box coordinates
  const grandCombo = parseVoiceCommand('Walk through the arch, then jump onto the plinth', {
    locationId: 'grand-world',
    catPos: { x: 9.8, y: 0, z: -2.0 },
  });
  assert.equal(grandCombo.recognized, true);
  assert.equal(grandCombo.steps.length, 2);
  assert.ok(grandCombo.steps[0].waypoint.x > 8.0, 'Must target Grand World arch at x=9.8');
  assert.ok(grandCombo.steps[1].waypoint.x > 11.0, 'Must target Grand World plinth at x=12.6');

  const body = createCatPhysicsBody({ x: 9.8, y: 0, z: -2.0 });
  const runtime = createVoiceExecutionState();
  const portals = new Set<string>();
  const surfaces = new Set<string>();
  let done = false;

  for (let i = 0; i < 800; i++) {
    const res = advanceVoicePlanPhysics(body, grandCombo, runtime, grandLayout, {
      rawDt: CAT_PHYSICS_FIXED_DT,
    });
    if (res.events.passedThroughPortalId) portals.add(res.events.passedThroughPortalId);
    if (res.events.grounded && res.events.standingOnSurfaceId) {
      surfaces.add(res.events.standingOnSurfaceId);
    }
    if (res.completed) {
      done = true;
      break;
    }
  }

  assert.equal(done, true, 'Grand Open World arch -> plinth sequence should complete physically');
  assert.equal(portals.has('arch'), true);
  assert.equal(surfaces.has('plinth'), true);
  assert.equal(body.pos.y, 0.78);

  const grandChallenges = getSuggestedVoiceChallenges('grand-world', 'A1');
  assert.equal(grandChallenges.length, 3);
  assert.equal(grandChallenges[0].prompt, 'Visit the companion cat');
});

