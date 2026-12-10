import test from 'node:test';
import assert from 'node:assert/strict';
import { getContextualCoachPrompt, parseCatTownCommand } from './catTownParser';
import { getLocationSpec } from './catTownWorld';

const PLAZA_SPAWN = getLocationSpec('plaza').spawn.position;

test('parses spatial action commands across all 7 standalone Cat Town locations', () => {
  const benchJump = parseCatTownCommand('Jump over the bench', {
    catPos: getLocationSpec('park').spawn.position,
    locationId: 'park',
  });
  assert.equal(benchJump.recognized, true);
  assert.equal(benchJump.verb, 'jump');
  assert.equal(benchJump.preposition, 'over');
  assert.equal(benchJump.targetId, 'bench');
  assert.equal(benchJump.motionKind, 'jumpArc');
  assert.ok(benchJump.arcHeight > 1.0);
  assert.equal(benchJump.completedChallengeId, 'hs-park-bench');

  const tunnelRun = parseCatTownCommand('Run through the tunnel', {
    catPos: getLocationSpec('park').spawn.position,
    locationId: 'park',
  });
  assert.equal(tunnelRun.recognized, true);
  assert.equal(tunnelRun.motionKind, 'tunnelPass');
  assert.equal(tunnelRun.preposition, 'through');
  assert.equal(tunnelRun.targetId, 'tunnel');
  assert.equal(tunnelRun.completedChallengeId, 'hs-park-tunnel');

  const sofaHide = parseCatTownCommand('Hide behind the sofa', {
    catPos: getLocationSpec('cafe').spawn.position,
    locationId: 'cafe',
  });
  assert.equal(sofaHide.recognized, true);
  assert.equal(sofaHide.motionKind, 'hideBehind');
  assert.equal(sofaHide.targetId, 'sofa');
  assert.equal(sofaHide.completedChallengeId, 'hs-cafe-sofa');

  const ballBox = parseCatTownCommand('Put the ball in the box', {
    catPos: getLocationSpec('park').spawn.position,
    locationId: 'park',
  });
  assert.equal(ballBox.recognized, true);
  assert.equal(ballBox.motionKind, 'pickAndPlaceBall');
  assert.equal(ballBox.objectItem, 'ball');
  assert.equal(ballBox.targetId, 'box');
  assert.equal(ballBox.completedChallengeId, 'hs-park-box-ball');

  const rampSlide = parseCatTownCommand('Slide down the ramp', {
    catPos: getLocationSpec('post-office').spawn.position,
    locationId: 'post-office',
  });
  assert.equal(rampSlide.recognized, true);
  assert.equal(rampSlide.motionKind, 'slideDown');
  assert.equal(rampSlide.preposition, 'down');
  assert.equal(rampSlide.completedChallengeId, 'hs-post-ramp');

  const rampClimb = parseCatTownCommand('Climb up the ramp', {
    catPos: getLocationSpec('post-office').spawn.position,
    locationId: 'post-office',
  });
  assert.equal(rampClimb.recognized, true);
  assert.equal(rampClimb.motionKind, 'climbUp');
  assert.equal(rampClimb.completedChallengeId, 'hs-post-climb');

  const busWait = parseCatTownCommand('Wait at the bus stop', {
    catPos: getLocationSpec('bus-stop').spawn.position,
    locationId: 'bus-stop',
  });
  assert.equal(busWait.recognized, true);
  assert.equal(busWait.targetId, 'bus-stop');
  assert.equal(busWait.preposition, 'at');
  assert.equal(busWait.completedChallengeId, 'hs-bus-stop');

  const crosswalk = parseCatTownCommand('Walk across the crosswalk', {
    catPos: getLocationSpec('bus-stop').spawn.position,
    locationId: 'bus-stop',
  });
  assert.equal(crosswalk.recognized, true);
  assert.equal(crosswalk.targetId, 'crosswalk');
  assert.equal(crosswalk.preposition, 'across');
  assert.equal(crosswalk.completedChallengeId, 'hs-bus-crosswalk');

  const ruinsArch = parseCatTownCommand('Walk through the arch', {
    catPos: getLocationSpec('roman-ruins').spawn.position,
    locationId: 'roman-ruins',
  });
  assert.equal(ruinsArch.recognized, true);
  assert.equal(ruinsArch.targetId, 'arch');
  assert.equal(ruinsArch.completedChallengeId, 'hs-ruins-arch');

  const ruinsPlinth = parseCatTownCommand('Jump onto the plinth', {
    catPos: getLocationSpec('roman-ruins').spawn.position,
    locationId: 'roman-ruins',
  });
  assert.equal(ruinsPlinth.recognized, true);
  assert.equal(ruinsPlinth.targetId, 'plinth');
  assert.equal(ruinsPlinth.motionKind, 'jumpOnto');
  assert.equal(ruinsPlinth.completedChallengeId, 'hs-ruins-plinth');

  const obsTel = parseCatTownCommand('Stand near the telescope', {
    catPos: getLocationSpec('observatory').spawn.position,
    locationId: 'observatory',
  });
  assert.equal(obsTel.recognized, true);
  assert.equal(obsTel.targetId, 'telescope');
  assert.equal(obsTel.completedChallengeId, 'hs-obs-telescope');

  const obsDome = parseCatTownCommand('Walk around the dome', {
    catPos: getLocationSpec('observatory').spawn.position,
    locationId: 'observatory',
  });
  assert.equal(obsDome.recognized, true);
  assert.equal(obsDome.targetId, 'dome');
  assert.equal(obsDome.preposition, 'around');
  assert.equal(obsDome.completedChallengeId, 'hs-obs-dome');
});

test('handles accents, gentle preposition coaching, and unknown text gracefully', () => {
  const accented = parseCatTownCommand('Walk to the café', { catPos: PLAZA_SPAWN });
  assert.equal(accented.recognized, true);
  assert.equal(accented.targetId, 'cafe');

  const missingPrep = parseCatTownCommand('walk cafe', { catPos: PLAZA_SPAWN });
  assert.equal(missingPrep.recognized, true);
  assert.equal(missingPrep.targetId, 'cafe');
  assert.match(missingPrep.coachMessage, /add "to"/i);

  const unknown = parseCatTownCommand('xyzzy blorf', {
    catPos: PLAZA_SPAWN,
    locationId: 'plaza',
  });
  assert.equal(unknown.recognized, false);
  assert.ok(unknown.coachCorrection);
  assert.ok(unknown.suggestedChips.length > 0);
});

test('getContextualCoachPrompt picks unfinished challenge for the active standalone location', () => {
  const ruinsPrompt = getContextualCoachPrompt({ x: 0, y: 0, z: 3 }, [], 'roman-ruins');
  assert.equal(ruinsPrompt.landmarkName, 'Roman Cat Ruins');
  assert.equal(ruinsPrompt.targetHotspot.locationId, 'roman-ruins');
  assert.ok(ruinsPrompt.quickChips.length >= 2);
});

test('parses Emerald Cove coastal and Pine Peaks mountain commands in Grand Open World', () => {
  const grandSpawn = getLocationSpec('grand-world').spawn.position;

  const lighthouseCmd = parseCatTownCommand('Walk to the lighthouse', {
    catPos: grandSpawn,
    locationId: 'grand-world',
  });
  assert.equal(lighthouseCmd.recognized, true);
  assert.equal(lighthouseCmd.targetId, 'lighthouse');
  assert.equal(lighthouseCmd.completedChallengeId, 'hs-grand-lighthouse');

  const beachCmd = parseCatTownCommand('Walk along the beach', {
    catPos: grandSpawn,
    locationId: 'grand-world',
  });
  assert.equal(beachCmd.recognized, true);
  assert.equal(beachCmd.preposition, 'along');
  assert.equal(beachCmd.targetId, 'beach');
  assert.equal(beachCmd.completedChallengeId, 'hs-grand-beach');

  const campfireCmd = parseCatTownCommand('Walk to the campfire', {
    catPos: grandSpawn,
    locationId: 'grand-world',
  });
  assert.equal(campfireCmd.recognized, true);
  assert.equal(campfireCmd.targetId, 'campfire');
  assert.equal(campfireCmd.completedChallengeId, 'hs-grand-campfire');
  assert.ok((campfireCmd.waypoints.at(-1)?.y ?? 0) > 2.5);

  const overlookCmd = parseCatTownCommand('Climb up to the overlook', {
    catPos: grandSpawn,
    locationId: 'grand-world',
  });
  assert.equal(overlookCmd.recognized, true);
  assert.equal(overlookCmd.targetId, 'overlook');
  assert.equal(overlookCmd.completedChallengeId, 'hs-grand-overlook');
  assert.ok((overlookCmd.waypoints.at(-1)?.y ?? 0) > 4.0);
});
