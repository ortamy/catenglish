import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_MODES } from './gamesCatalog';
import {
  filterGameModesForKids,
  getKidsGameCopy,
  isKidsHubMode,
  KIDS_CORE_GAME_IDS,
} from './kidsHubEngine';

test('isKidsHubMode matches only kids track', () => {
  assert.equal(isKidsHubMode('kids'), true);
  assert.equal(isKidsHubMode('teens'), false);
  assert.equal(isKidsHubMode('adults'), false);
});

test('filterGameModesForKids returns Meowbloxy, Meowland, and Meowchat in order when collapsed', () => {
  const collapsed = filterGameModesForKids(GAME_MODES, false);
  assert.deepEqual(
    collapsed.map((m) => m.id),
    [...KIDS_CORE_GAME_IDS]
  );
  assert.equal(collapsed.length, 3);

  const expanded = filterGameModesForKids(GAME_MODES, true);
  assert.equal(expanded.length, GAME_MODES.length);
});

test('getKidsGameCopy provides localized short copy for all 3 core kids games', () => {
  for (const id of KIDS_CORE_GAME_IDS) {
    const en = getKidsGameCopy(id, 'en');
    const ru = getKidsGameCopy(id, 'ru');
    const es = getKidsGameCopy(id, 'es');
    assert.ok(en && en.title.length > 0 && en.tagline.length > 0);
    assert.ok(ru && ru.tagline.length > 0);
    assert.ok(es && es.tagline.length > 0);
  }
  assert.equal(getKidsGameCopy('gambit', 'en'), null);
});
