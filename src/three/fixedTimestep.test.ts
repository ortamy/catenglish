import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceFixedTimestep,
  createFixedTimestepState,
  FIXED_PHYSICS_DT,
  MAX_FRAME_DT,
  MAX_SUB_STEPS_PER_FRAME,
  resetFixedTimestepAccumulator,
  setFixedTimestepScale,
} from './fixedTimestep.ts';

test('fixedTimestep clamps frame delta at 0.1s, caps substeps, and returns interpolation alpha', () => {
  const state = createFixedTimestepState(1);
  let stepsRun = 0;
  const spike = advanceFixedTimestep(state, 5.0, () => {
    stepsRun += 1;
  });
  assert.equal(spike.clampedFrameDt, MAX_FRAME_DT);
  assert.equal(spike.steps, MAX_SUB_STEPS_PER_FRAME);
  assert.equal(stepsRun, MAX_SUB_STEPS_PER_FRAME);
  assert.ok(spike.alpha >= 0 && spike.alpha <= 1);
  assert.equal(spike.fixedDt, FIXED_PHYSICS_DT);
});

test('fixedTimestep applies single timeScale and resets accumulator tail cleanly', () => {
  const state = createFixedTimestepState(0.5);
  let halfSteps = 0;
  advanceFixedTimestep(state, 0.1, () => {
    halfSteps += 1;
  });
  // 0.1s * 0.5 = 0.05s -> 3 steps of 1/60s (0.05s)
  assert.equal(halfSteps, 3);

  setFixedTimestepScale(state, 0.25);
  let quarterSteps = 0;
  advanceFixedTimestep(state, 0.1, () => {
    quarterSteps += 1;
  });
  assert.ok(quarterSteps <= 2);

  state.accumulator = 0.015;
  resetFixedTimestepAccumulator(state);
  assert.equal(state.accumulator, 0);
  assert.equal(state.lastStepCount, 0);
});
