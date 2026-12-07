import assert from 'node:assert/strict';
import test from 'node:test';
import { BADGE_DEFINITIONS } from '../data/curriculum';
import {
  getAvailableProfileTitles,
  resolveActiveProfileTitle,
  sanitizePlayerNickname,
  sanitizeProfileBio,
} from './profileIdentity';
import { createInitialProgress } from './progressEngine';

test('getAvailableProfileTitles includes unlocked XP ranks and unlocked badges only', () => {
  const progress = createInitialProgress('teens');
  progress.xp = 250; // Level 3: Sentence Builder
  progress.unlockedBadgeIds = ['first-purr', 'sharp-ears'];

  const options = getAvailableProfileTitles(progress, BADGE_DEFINITIONS);
  const labels = options.map((o) => o.label);

  assert.ok(labels.includes('Curious Kitten'));
  assert.ok(labels.includes('Word Explorer'));
  assert.ok(labels.includes('Sentence Builder'));
  assert.ok(!labels.includes('Professor Whiskers'));
  assert.ok(labels.includes('First Purr'));
  assert.ok(labels.includes('Sharp Ears'));
  assert.ok(!labels.includes('Polyglot Cat'));
});

test('resolveActiveProfileTitle falls back to current XP rank when selected title is locked or missing', () => {
  const progress = createInitialProgress('teens');
  progress.xp = 120; // Level 2: Word Explorer
  progress.profileTitle = 'First Purr'; // not unlocked yet

  assert.equal(resolveActiveProfileTitle(progress, BADGE_DEFINITIONS), 'Word Explorer');

  progress.unlockedBadgeIds = ['first-purr'];
  assert.equal(resolveActiveProfileTitle(progress, BADGE_DEFINITIONS), 'First Purr');
});

test('sanitizeProfileBio and sanitizePlayerNickname trim and cap user inputs cleanly', () => {
  assert.equal(
    sanitizeProfileBio('  Practicing   B1   speaking\nand   prepositions  '),
    'Practicing B1 speaking and prepositions'
  );
  assert.equal(sanitizeProfileBio('a'.repeat(180)).length, 120);
  assert.equal(sanitizePlayerNickname('   Captain Whiskers   '), 'Captain Whiskers');
  assert.ok(sanitizePlayerNickname('   ').length > 0);
});
