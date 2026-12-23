/**
 * Single fixed-timestep simulation accumulator shared by physics and skeletal
 * animation mixers so both advance under one `timeScale` without frame-spike
 * teleports after tab switches.
 */

export const FIXED_PHYSICS_DT = 1 / 60;
export const MAX_FRAME_DT = 0.1;
export const MAX_SUB_STEPS_PER_FRAME = 5;

export type TimeScalePreset = 1 | 0.5 | 0.25;

export interface FixedTimestepState {
  accumulator: number;
  timeScale: TimeScalePreset;
  totalSimTime: number;
  lastStepCount: number;
}

export interface FixedTimestepResult {
  steps: number;
  fixedDt: number;
  scaledStepDt: number;
  alpha: number;
  clampedFrameDt: number;
}

export function createFixedTimestepState(
  timeScale: TimeScalePreset = 1
): FixedTimestepState {
  return {
    accumulator: 0,
    timeScale,
    totalSimTime: 0,
    lastStepCount: 0,
  };
}

export function setFixedTimestepScale(
  state: FixedTimestepState,
  timeScale: TimeScalePreset
): void {
  state.timeScale = timeScale;
}

/**
 * Drops any queued accumulator tail (call on `visibilitychange` / resume).
 */
export function resetFixedTimestepAccumulator(state: FixedTimestepState): void {
  state.accumulator = 0;
  state.lastStepCount = 0;
}

/**
 * Advances simulation in deterministic `1/60s` steps, clamping frame delta to
 * `0.1s`, bounding sub-steps per frame, and returning the interpolation `alpha`
 * between the previous and current physics snapshots.
 */
export function advanceFixedTimestep(
  state: FixedTimestepState,
  rawFrameDt: number,
  onFixedStep: (fixedDt: number, simTime: number) => void,
  options?: {
    fixedDt?: number;
    maxFrameDt?: number;
    maxSubSteps?: number;
  }
): FixedTimestepResult {
  const fixedDt = options?.fixedDt ?? FIXED_PHYSICS_DT;
  const maxFrameDt = options?.maxFrameDt ?? MAX_FRAME_DT;
  const maxSubSteps = options?.maxSubSteps ?? MAX_SUB_STEPS_PER_FRAME;

  const safeRaw = Number.isFinite(rawFrameDt) && rawFrameDt > 0 ? rawFrameDt : 0;
  const clampedFrameDt = Math.min(safeRaw, maxFrameDt);
  const scaledDelta = clampedFrameDt * state.timeScale;

  state.accumulator += scaledDelta;

  let steps = 0;
  while (state.accumulator >= fixedDt && steps < maxSubSteps) {
    state.totalSimTime += fixedDt;
    onFixedStep(fixedDt, state.totalSimTime);
    state.accumulator -= fixedDt;
    steps += 1;
  }

  // Drop excess tail if capped so slow devices do not spiral into catch-up lag.
  if (steps === maxSubSteps && state.accumulator >= fixedDt) {
    state.accumulator = 0;
  }

  state.lastStepCount = steps;
  const alpha = fixedDt > 0 ? Math.max(0, Math.min(1, state.accumulator / fixedDt)) : 0;

  return {
    steps,
    fixedDt,
    scaledStepDt: steps * fixedDt,
    alpha,
    clampedFrameDt,
  };
}
