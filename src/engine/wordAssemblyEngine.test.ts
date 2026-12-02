import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWordAssemblyPlan,
  computeCubeWidth,
  evaluateWordAssemblyStep,
  evaluateWordAssemblyTimeline,
  WordAssemblyBlockInput,
} from './wordAssemblyEngine';

const SAMPLE_MORPHEMES: WordAssemblyBlockInput[] = [
  { id: 'b0', text: 'un-', kind: 'prefix', meaning: 'not / 180° flip' },
  { id: 'b1', text: 'predict', kind: 'root', meaning: 'look ahead' },
  { id: 'b2', text: '-able', kind: 'suffix', meaning: 'capable property' },
];

const SAMPLE_SENTENCE: WordAssemblyBlockInput[] = [
  { id: 'w0', text: 'The cat', kind: 'word' },
  { id: 'w1', text: 'jumps', kind: 'word' },
  { id: 'w2', text: 'into', kind: 'word' },
  { id: 'w3', text: 'the box.', kind: 'word' },
];

test('buildWordAssemblyPlan scatters cubes at distinct positions and heights away from the assembly rail', () => {
  const plan = buildWordAssemblyPlan(SAMPLE_MORPHEMES, 'morpheme', 'unpredictable');
  assert.equal(plan.blocks.length, 3);
  assert.equal(plan.slots.length, 3);

  const heights = new Set(plan.blocks.map((b) => b.pedestalHeight));
  assert.equal(heights.size, 3, 'Expected 3 distinct pedestal heights for scattered morpheme cubes');

  // Verify pairwise separation in XZ and separation from back rail
  for (let i = 0; i < plan.blocks.length; i++) {
    const a = plan.blocks[i];
    assert.ok(
      a.scatterPos.z > plan.railCenterZ + 0.45,
      `Scattered cube ${a.text} should stay well in front of the assembly rail`
    );
    for (let j = i + 1; j < plan.blocks.length; j++) {
      const b = plan.blocks[j];
      const dist = Math.hypot(a.scatterPos.x - b.scatterPos.x, a.scatterPos.z - b.scatterPos.z);
      assert.ok(dist >= 0.7, `Cubes ${a.text} and ${b.text} overlapped (dist=${dist})`);
    }
  }

  // Verify assembly slots are ordered strictly left-to-right on the rail
  for (let i = 1; i < plan.slots.length; i++) {
    assert.ok(plan.slots[i].pos.x > plan.slots[i - 1].pos.x);
    assert.equal(plan.slots[i].pos.z, plan.railCenterZ);
  }
});

test('buildWordAssemblyPlan scales cube width and slot spacing cleanly for multi-word sentences', () => {
  const plan = buildWordAssemblyPlan(SAMPLE_SENTENCE, 'sentence', 'lesson-01');
  assert.equal(plan.blocks.length, 4);
  assert.equal(plan.slots.length, 4);

  const shortW = computeCubeWidth('in');
  const longW = computeCubeWidth('unpredictable');
  assert.ok(longW > shortW);

  const stride = plan.slots[1].pos.x - plan.slots[0].pos.x;
  const widestCube = Math.max(...plan.blocks.map((b) => b.cubeSize.w));
  assert.ok(stride > widestCube, 'Slot stride must leave clean gap between widest word cubes');
});

test('evaluateWordAssemblyStep animates cat pickup from scattered field and snaps cube into slot', () => {
  const plan = buildWordAssemblyPlan(SAMPLE_MORPHEMES, 'morpheme', 'unpredictable');
  const collected = ['b0', 'b1'];

  // Step 1 (index 1 -> b1 into slot 1): start approaching b1
  const approach = evaluateWordAssemblyStep({
    plan,
    collectedIds: collected,
    stepIndex: 1,
    stepProgress: 0.25,
  });
  assert.equal(approach.cubes['b0'].state, 'assembled');
  assert.deepEqual(approach.cubes['b0'].pos, plan.slots[0].pos);
  assert.equal(approach.cubes['b1'].state, 'scattered');
  assert.equal(approach.cubes['b2'].state, 'scattered');
  assert.ok(approach.catPos.y > 0.05, 'Cat should lift/stride while moving toward cube');

  // Pickup moment
  const pickup = evaluateWordAssemblyStep({
    plan,
    collectedIds: collected,
    stepIndex: 1,
    stepProgress: 0.5,
  });
  assert.equal(pickup.cubes['b1'].state, 'carrying');
  assert.equal(pickup.activeBlockId, 'b1');

  // Delivering arc
  const deliver = evaluateWordAssemblyStep({
    plan,
    collectedIds: collected,
    stepIndex: 1,
    stepProgress: 0.72,
  });
  assert.equal(deliver.cubes['b1'].state, 'snapping');
  assert.ok(deliver.cubes['b1'].pos.y > plan.slots[1].pos.y);

  // Settled into slot 1
  const settled = evaluateWordAssemblyStep({
    plan,
    collectedIds: collected,
    stepIndex: 1,
    stepProgress: 1.0,
  });
  assert.equal(settled.cubes['b1'].state, 'assembled');
  assert.equal(settled.cubes['b1'].slotIndex, 1);
  assert.deepEqual(settled.cubes['b1'].pos, plan.slots[1].pos);
  assert.equal(settled.cubes['b2'].state, 'scattered');
});

test('evaluateWordAssemblyTimeline plays full multi-block sequence and marks completion at end', () => {
  const plan = buildWordAssemblyPlan(SAMPLE_MORPHEMES, 'morpheme', 'unpredictable');
  const allCollected = ['b0', 'b1', 'b2'];

  const start = evaluateWordAssemblyTimeline({
    plan,
    collectedIds: allCollected,
    progress: 0.05,
    singleStepMode: false,
  });
  assert.equal(start.activeBlockId, 'b0');
  assert.equal(start.isComplete, false);

  const middle = evaluateWordAssemblyTimeline({
    plan,
    collectedIds: allCollected,
    progress: 0.5,
    singleStepMode: false,
  });
  assert.equal(middle.cubes['b0'].state, 'assembled');
  assert.equal(middle.activeBlockId, 'b1');

  const end = evaluateWordAssemblyTimeline({
    plan,
    collectedIds: allCollected,
    progress: 1,
    singleStepMode: false,
  });
  assert.equal(end.isComplete, true);
  assert.equal(end.phaseLabel, 'Word Assembled');
  assert.equal(end.cubes['b0'].state, 'assembled');
  assert.equal(end.cubes['b1'].state, 'assembled');
  assert.equal(end.cubes['b2'].state, 'assembled');
  assert.deepEqual(end.cubes['b2'].pos, plan.slots[2].pos);
});
