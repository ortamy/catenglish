import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialWordGardenState,
  waterWordGardenItem,
} from './wordGardenEngine.ts';

test('Word Garden SRS progresses from seed to golden tree upon watering', () => {
  let state = createInitialWordGardenState();
  assert.equal(state.totalWaterings, 0);

  state = waterWordGardenItem(state, 'cat', 'Cat', 'Кот');
  assert.equal(state.items['cat'].srsStage, 1);
  assert.equal(state.totalWaterings, 1);

  // Water up to stage 2
  for (let i = 0; i < 2; i++) {
    state = waterWordGardenItem(state, 'cat', 'Cat', 'Кот');
  }
  assert.equal(state.items['cat'].srsStage, 2);

  // Water up to golden tree (stage 3)
  for (let i = 0; i < 3; i++) {
    state = waterWordGardenItem(state, 'cat', 'Cat', 'Кот');
  }
  assert.equal(state.items['cat'].srsStage, 3);
  assert.equal(state.items['cat'].isGoldenWord, true);
  assert.equal(state.goldenWordsHarvested, 1);
});
