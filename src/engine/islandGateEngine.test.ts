import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ISLAND_GATES,
  isIslandUnlocked,
} from './islandGateEngine.ts';

test('CEFR island mastery gates lock and unlock islands based on completed lessons', () => {
  assert.equal(ISLAND_GATES.length, 6);
  assert.equal(isIslandUnlocked('lantern-port', 0), true);
  assert.equal(isIslandUnlocked('compass-cove', 2), false);
  assert.equal(isIslandUnlocked('compass-cove', 3), true);
  assert.equal(isIslandUnlocked('mist-tropics', 8), false);
  assert.equal(isIslandUnlocked('mist-tropics', 9), true);
});
