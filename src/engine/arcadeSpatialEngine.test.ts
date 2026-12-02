import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeObjectSpatialState,
  ARCADE_CHALLENGES,
  ArcadeCatState,
  ArcadePlacedObject,
  checkArcadeChallenge,
  clampArenaPosition,
  computeCatDistances,
  createStarterArcadeObjects,
  resolveSupportSurfaceY,
} from './arcadeSpatialEngine';

const DEFAULT_CAT: ArcadeCatState = {
  position: { x: 0, y: 0, z: 0 },
  rotationY: 0,
  mood: 'curious',
};

test('clampArenaPosition restricts coordinates inside the 3D studio arena', () => {
  const clamped = clampArenaPosition({ x: 9.5, y: -1.2, z: -7.0 });
  assert.deepEqual(clamped, { x: 3.0, y: 0, z: -2.5 });
});

test('resolveSupportSurfaceY snaps onto surfaces and inside containers', () => {
  const table: ArcadePlacedObject = {
    uid: 't1',
    kind: 'wooden-table',
    label: 'Wooden Table',
    position: { x: 1.5, y: 0, z: 0 },
    rotationY: 0,
  };
  const box: ArcadePlacedObject = {
    uid: 'b1',
    kind: 'mint-box',
    label: 'Mint Box',
    position: { x: -1.5, y: 0, z: 0 },
    rotationY: 0,
  };

  // Dropping fish over table lands on surfaceTopY (0.96)
  const onTableY = resolveSupportSurfaceY(1.45, 0.1, 'f1', 'coral-fish', [table, box]);
  assert.equal(onTableY, 0.96);

  // Tucking fish under table stays on floor (0) when preferUnder = true
  const underTableY = resolveSupportSurfaceY(1.45, 0.1, 'f1', 'coral-fish', [table, box], true);
  assert.equal(underTableY, 0);

  // Dropping yarn ball inside open mint box lands on interiorFloorY (0.06)
  const inBoxY = resolveSupportSurfaceY(-1.5, 0.05, 'y1', 'yarn-ball', [table, box]);
  assert.equal(inBoxY, 0.06);

  // Empty floor returns 0
  const floorY = resolveSupportSurfaceY(0.2, 1.4, 'f1', 'coral-fish', [table, box]);
  assert.equal(floorY, 0);
});

test('analyzeObjectSpatialState detects ON, IN, UNDER, ABOVE, BETWEEN, IN FRONT OF, BEHIND, NEXT TO, NEAR, FAR FROM', () => {
  const starter = createStarterArcadeObjects();
  const fishOnTable = starter.find((o) => o.uid === 'prop-starter-fish')!;
  const onAnalysis = analyzeObjectSpatialState(fishOnTable, starter, DEFAULT_CAT);
  assert.equal(onAnalysis.primaryPreposition, 'on');
  assert.ok(onAnalysis.allLabels.some((l) => l.preposition === 'on' && l.targetLabel === 'Wooden Table'));
  assert.ok(onAnalysis.distanceFromCat > 1.0);
  assert.match(onAnalysis.summarySentence, /on the wooden table/i);

  // IN Mint Box
  const yarnInBox: ArcadePlacedObject = {
    uid: 'yarn-in',
    kind: 'yarn-ball',
    label: 'Yarn Ball',
    position: { x: -1.42, y: 0.06, z: 0.18 },
    rotationY: 0,
  };
  const inAnalysis = analyzeObjectSpatialState(yarnInBox, [...starter, yarnInBox], DEFAULT_CAT);
  assert.equal(inAnalysis.primaryPreposition, 'in');
  assert.ok(inAnalysis.allLabels.some((l) => l.preposition === 'in' && l.targetLabel === 'Mint Box'));

  // UNDER Wooden Table
  const yarnUnderTable: ArcadePlacedObject = {
    uid: 'yarn-under',
    kind: 'yarn-ball',
    label: 'Yarn Ball',
    position: { x: 1.48, y: 0, z: -0.22 },
    rotationY: 0,
  };
  const underAnalysis = analyzeObjectSpatialState(
    yarnUnderTable,
    [...starter, yarnUnderTable],
    DEFAULT_CAT
  );
  assert.equal(underAnalysis.primaryPreposition, 'under');
  assert.ok(
    underAnalysis.allLabels.some((l) => l.preposition === 'under' && l.targetLabel === 'Wooden Table')
  );

  // ABOVE Cat
  const fishAboveCat: ArcadePlacedObject = {
    uid: 'fish-above',
    kind: 'coral-fish',
    label: 'Coral Fish',
    position: { x: 0, y: 1.85, z: 0 },
    rotationY: 0,
  };
  const aboveAnalysis = analyzeObjectSpatialState(fishAboveCat, [fishAboveCat], DEFAULT_CAT);
  assert.equal(aboveAnalysis.primaryPreposition, 'above');
  assert.equal(aboveAnalysis.catRelation.preposition, 'above');

  // IN FRONT OF Cat (+Z when cat faces 0 rad)
  const bowlFront: ArcadePlacedObject = {
    uid: 'bowl-front',
    kind: 'milk-bowl',
    label: 'Milk Bowl',
    position: { x: 0.05, y: 0, z: 1.05 },
    rotationY: 0,
  };
  const frontAnalysis = analyzeObjectSpatialState(bowlFront, [bowlFront], DEFAULT_CAT);
  assert.equal(frontAnalysis.primaryPreposition, 'in front of');

  // BEHIND Cat (-Z)
  const cushionBehind: ArcadePlacedObject = {
    uid: 'cushion-behind',
    kind: 'cozy-cushion',
    label: 'Cozy Cushion',
    position: { x: 0, y: 0, z: -1.1 },
    rotationY: 0,
  };
  const behindAnalysis = analyzeObjectSpatialState(cushionBehind, [cushionBehind], DEFAULT_CAT);
  assert.equal(behindAnalysis.primaryPreposition, 'behind');

  // NEXT TO Cat (sideways close)
  const parcelNextTo: ArcadePlacedObject = {
    uid: 'parcel-next',
    kind: 'gift-parcel',
    label: 'Gift Parcel',
    position: { x: 0.95, y: 0, z: 0.05 },
    rotationY: 0,
  };
  const nextAnalysis = analyzeObjectSpatialState(parcelNextTo, [parcelNextTo], DEFAULT_CAT);
  assert.equal(nextAnalysis.primaryPreposition, 'next to');

  // NEAR Cat (sideways medium distance)
  const parcelNear: ArcadePlacedObject = {
    uid: 'parcel-near',
    kind: 'gift-parcel',
    label: 'Gift Parcel',
    position: { x: 1.75, y: 0, z: 0.05 },
    rotationY: 0,
  };
  const nearAnalysis = analyzeObjectSpatialState(parcelNear, [parcelNear], DEFAULT_CAT);
  assert.equal(nearAnalysis.primaryPreposition, 'near');

  // FAR FROM Cat
  const parcelFar: ArcadePlacedObject = {
    uid: 'parcel-far',
    kind: 'gift-parcel',
    label: 'Gift Parcel',
    position: { x: 2.8, y: 0, z: 2.1 },
    rotationY: 0,
  };
  const farAnalysis = analyzeObjectSpatialState(parcelFar, [parcelFar], DEFAULT_CAT);
  assert.equal(farAnalysis.primaryPreposition, 'far from');

  // BETWEEN Cat and Mint Box
  const betweenBall: ArcadePlacedObject = {
    uid: 'ball-between',
    kind: 'yarn-ball',
    label: 'Yarn Ball',
    position: { x: -0.71, y: 0, z: 0.09 },
    rotationY: 0,
  };
  const betweenAnalysis = analyzeObjectSpatialState(
    betweenBall,
    [...starter, betweenBall],
    DEFAULT_CAT
  );
  assert.equal(betweenAnalysis.primaryPreposition, 'between');
});

test('computeCatDistances accurately computes 3D Euclidean and XZ ground distance', () => {
  const dist = computeCatDistances(
    { x: 3, y: 0, z: 4 },
    'yarn-ball',
    { x: 0, y: 0, z: 0 }
  );
  assert.equal(dist.distanceXZ, 5);
  assert.ok(dist.distance3d >= 5);
});

test('checkArcadeChallenge validates optional free-play preposition prompts', () => {
  const starter = createStarterArcadeObjects();
  const onTableChallenge = ARCADE_CHALLENGES.find((c) => c.id === 'ch-on-table')!;
  const resOn = checkArcadeChallenge(onTableChallenge, starter, DEFAULT_CAT);
  assert.equal(resOn.satisfied, true);
  assert.equal(resOn.matchedObjectLabel, 'Coral Fish');

  const aboveCatChallenge = ARCADE_CHALLENGES.find((c) => c.id === 'ch-above-cat')!;
  const resAbove = checkArcadeChallenge(aboveCatChallenge, starter, DEFAULT_CAT);
  assert.equal(resAbove.satisfied, false);
});
