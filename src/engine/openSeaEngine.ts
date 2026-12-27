import {
  OPEN_SEA_BOUNDS,
  OPEN_SEA_CHUNK_SIZE,
  OPEN_SEA_FOG_CELL_SIZE,
  OPEN_SEA_WORLD_SEED,
  SEA_BASIN_BOUNDARY,
  SEA_BOTTLE_QUESTS,
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  SEA_WEATHER_ZONES,
  SEA_WHIRLPOOLS,
  type SeaBottleQuestConfig,
  type SeaLanguageQuestion,
  type SeaMerchantConfig,
  type SeaPirateConfig,
  type SeaWeatherZoneConfig,
} from '../data/openSeaConfig.ts';
import type {
  ArchipelagoIslandId,
  OpenSeaProgressState,
  OpenSeaRematchMarker,
  UserProgress,
} from '../types/learning.ts';
import {
  MEOWLAND_ARCHIPELAGO_ISLANDS,
  getArchipelagoShoreRadiusAtAngle,
} from './meowlandArchipelagoEngine.ts';
import { getAllHorizonMiniIslets } from './archipelagoDressingLayout.ts';
import {
  awardActivityProgress,
  getTodayIso,
  updateMeowlandProgressInProgress,
} from './progressEngine.ts';
import { enqueueStumbleItemInProgress } from './retentionEngine.ts';

export const OPEN_SEA_DEFAULT_HULL = 100;
export const OPEN_SEA_DEFAULT_MAX_HULL = 100;
export const OPEN_SEA_DEFAULT_PLANKS = 2;
export const OPEN_SEA_DEFAULT_CARGO = 6;
export const OPEN_SEA_RETREAT_STREAK = 2;
export const OPEN_SEA_BOAT_DEFAULT_POS = { x: -12, z: 62, yaw: Math.PI };

export interface OpenSeaPickupSpec {
  id: string;
  kind: 'flotsam' | 'bottle' | 'mine';
  x: number;
  z: number;
  chunkKey: string;
  coinReward: number;
  plankReward: number;
  fragmentReward: number;
  hullDamage: number;
  bottleQuestId?: string;
}

export interface FreeSailBoatBody {
  x: number;
  z: number;
  yaw: number;
  speed: number;
}

export interface FreeSailInput {
  throttle: number; // -1..1
  steer: number; // -1 (left)..1 (right)
}

export interface SeaBoundaryState {
  normDist: number;
  distanceToWall: number;
  inSoftWarning: boolean;
  warningFactor: number;
  inwardNormalX: number;
  inwardNormalZ: number;
  rayRadius: number;
}

export interface OuterMountainRingNode {
  layer: 'coastal-boulder' | 'sea-stack' | 'cliff-wall' | 'alpine-peak';
  x: number;
  z: number;
  yaw: number;
  radius: number;
  height: number;
  tintMix: number;
  hasSnowCap: boolean;
}

export interface FreeSailStepResult {
  body: FreeSailBoatBody;
  hitWhirlpoolId: string | null;
  hitMineId: string | null;
  nearbyAggroPirateId: string | null;
  nearMerchantId: string | null;
  nearDerelictId: string | null;
  nearMicroIslandId: string | null;
  nearPickupId: string | null;
  nearRematchId: string | null;
  activeWeather: SeaWeatherZoneConfig | null;
  exploredCellKey: string;
  boundaryWarningFactor: number;
  clampedBySeaBoundary: boolean;
}

export interface SeaCompassTarget {
  kind: 'lesson' | 'merchant' | 'pirate' | 'event' | 'rematch';
  id: string;
  label: string;
  distance: number;
  bearingRad: number; // relative to boat forward (0 = straight ahead, + = right)
  x: number;
  z: number;
}

export type OpenSeaActiveEvent =
  | { kind: 'merchant'; id: string }
  | { kind: 'pirate'; id: string }
  | { kind: 'derelict'; id: string }
  | { kind: 'micro-island'; id: string }
  | { kind: 'whirlpool'; id: string }
  | { kind: 'bottle'; pickupId: string; questId: string }
  | { kind: 'rematch'; markerId: string };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getSeaChunkKey(x: number, z: number): string {
  const cx = Math.floor(x / OPEN_SEA_CHUNK_SIZE);
  const cz = Math.floor(z / OPEN_SEA_CHUNK_SIZE);
  return `${cx}:${cz}`;
}

export function getSeaFogCellKey(x: number, z: number): string {
  const cx = Math.floor(x / OPEN_SEA_FOG_CELL_SIZE);
  const cz = Math.floor(z / OPEN_SEA_FOG_CELL_SIZE);
  return `${cx}:${cz}`;
}

export function createDefaultOpenSeaState(): OpenSeaProgressState {
  return {
    hull: OPEN_SEA_DEFAULT_HULL,
    maxHull: OPEN_SEA_DEFAULT_MAX_HULL,
    planks: OPEN_SEA_DEFAULT_PLANKS,
    cargoCapacity: OPEN_SEA_DEFAULT_CARGO,
    cardFragments: 0,
    exploredCells: [
      getSeaFogCellKey(OPEN_SEA_BOAT_DEFAULT_POS.x, OPEN_SEA_BOAT_DEFAULT_POS.z),
      getSeaFogCellKey(-19.5, 43.8),
      getSeaFogCellKey(0, 96),
      getSeaFogCellKey(-48, 96),
    ],
    collectedPickupIds: [],
    clearedEncounterIds: [],
    rematchMarkers: [],
    lastBoatPos: { ...OPEN_SEA_BOAT_DEFAULT_POS },
  };
}

export function ensureOpenSeaState(progress: UserProgress): OpenSeaProgressState {
  const existing = progress.meowlandProgress?.openSea;
  if (!existing) return createDefaultOpenSeaState();
  const maxHull = Math.max(60, Math.round(existing.maxHull ?? OPEN_SEA_DEFAULT_MAX_HULL));
  const rawHull =
    typeof existing.hull === 'number' && Number.isFinite(existing.hull) && existing.hull > 0
      ? existing.hull
      : OPEN_SEA_DEFAULT_HULL;
  const hull = Math.max(1, Math.min(maxHull, Math.round(rawHull)));
  return {
    hull,
    maxHull,
    planks: Math.max(0, Math.round(existing.planks ?? OPEN_SEA_DEFAULT_PLANKS)),
    cargoCapacity: Math.max(4, Math.round(existing.cargoCapacity ?? OPEN_SEA_DEFAULT_CARGO)),
    cardFragments: Math.max(0, Math.round(existing.cardFragments ?? 0)),
    exploredCells: Array.isArray(existing.exploredCells) ? [...existing.exploredCells] : [],
    collectedPickupIds: Array.isArray(existing.collectedPickupIds)
      ? [...existing.collectedPickupIds]
      : [],
    clearedEncounterIds: Array.isArray(existing.clearedEncounterIds)
      ? [...existing.clearedEncounterIds]
      : [],
    rematchMarkers: Array.isArray(existing.rematchMarkers)
      ? existing.rematchMarkers.map((m) => ({ ...m }))
      : [],
    lastBoatPos: existing.lastBoatPos ? { ...existing.lastBoatPos } : { ...OPEN_SEA_BOAT_DEFAULT_POS },
  };
}

const HORIZON_MINI_ISLETS_CACHE = getAllHorizonMiniIslets(MEOWLAND_ARCHIPELAGO_ISLANDS);

export function getSeaBasinBoundaryPointAtAngle(
  thetaRad: number,
  radialPadMeters = 0
): { x: number; z: number; rayRadius: number; outwardX: number; outwardZ: number } {
  const ux = Math.cos(thetaRad);
  const uz = Math.sin(thetaRad);
  const p = SEA_BASIN_BOUNDARY.exponent;
  const rx = SEA_BASIN_BOUNDARY.rx;
  const rz = SEA_BASIN_BOUNDARY.rz;
  const denom = Math.pow(
    Math.pow(Math.abs(ux) / rx, p) + Math.pow(Math.abs(uz) / rz, p),
    1 / p
  );
  const rayRadius = denom > 1e-6 ? 1 / denom : Math.min(rx, rz);
  const bx = SEA_BASIN_BOUNDARY.centerX + ux * rayRadius;
  const bz = SEA_BASIN_BOUNDARY.centerZ + uz * rayRadius;
  const gx = (ux === 0 ? 0 : Math.sign(ux)) * Math.pow((Math.abs(ux) * rayRadius) / rx, p - 1) / rx;
  const gz = (uz === 0 ? 0 : Math.sign(uz)) * Math.pow((Math.abs(uz) * rayRadius) / rz, p - 1) / rz;
  const gLen = Math.hypot(gx, gz) || 1;
  const outwardX = gx / gLen;
  const outwardZ = gz / gLen;
  return {
    x: bx + outwardX * radialPadMeters,
    z: bz + outwardZ * radialPadMeters,
    rayRadius,
    outwardX,
    outwardZ,
  };
}

export function evaluateSeaBoundaryState(x: number, z: number): SeaBoundaryState {
  const dx = x - SEA_BASIN_BOUNDARY.centerX;
  const dz = z - SEA_BASIN_BOUNDARY.centerZ;
  const rx = SEA_BASIN_BOUNDARY.rx;
  const rz = SEA_BASIN_BOUNDARY.rz;
  const p = SEA_BASIN_BOUNDARY.exponent;
  const ax = Math.abs(dx) / rx;
  const az = Math.abs(dz) / rz;
  const normDist = Math.pow(Math.pow(ax, p) + Math.pow(az, p), 1 / p);

  if (normDist <= 1e-6) {
    return {
      normDist: 0,
      distanceToWall: Math.min(rx, rz),
      inSoftWarning: false,
      warningFactor: 0,
      inwardNormalX: 0,
      inwardNormalZ: 1,
      rayRadius: Math.min(rx, rz),
    };
  }

  const rayRadius = Math.hypot(dx, dz) / normDist;
  const distanceToWall = (1 - normDist) * rayRadius;
  const gx = (dx === 0 ? 0 : Math.sign(dx)) * Math.pow(ax, p - 1) / rx;
  const gz = (dz === 0 ? 0 : Math.sign(dz)) * Math.pow(az, p - 1) / rz;
  const gLen = Math.hypot(gx, gz) || 1;
  const inwardNormalX = -gx / gLen;
  const inwardNormalZ = -gz / gLen;

  const clearDist = distanceToWall - SEA_BASIN_BOUNDARY.hullClearance;
  const softWidth = SEA_BASIN_BOUNDARY.softWarningWidth;
  const inSoftWarning = clearDist <= softWidth;
  const warningFactor =
    clearDist >= softWidth
      ? 0
      : clearDist <= 0
        ? 1
        : Number((1 - clearDist / softWidth).toFixed(4));

  return {
    normDist,
    distanceToWall,
    inSoftWarning,
    warningFactor,
    inwardNormalX,
    inwardNormalZ,
    rayRadius,
  };
}

export function clampToOpenSeaBasin(
  x: number,
  z: number,
  inset = SEA_BASIN_BOUNDARY.hullClearance
): { x: number; z: number; clamped: boolean; boundary: SeaBoundaryState } {
  const boundary = evaluateSeaBoundaryState(x, z);
  let cx = x;
  let cz = z;
  let clamped = false;

  if (boundary.distanceToWall < inset) {
    const dx = x - SEA_BASIN_BOUNDARY.centerX;
    const dz = z - SEA_BASIN_BOUNDARY.centerZ;
    const targetNorm = Math.max(0.05, 1 - inset / Math.max(inset + 1, boundary.rayRadius));
    const scale = targetNorm / Math.max(1e-5, boundary.normDist);
    cx = SEA_BASIN_BOUNDARY.centerX + dx * scale;
    cz = SEA_BASIN_BOUNDARY.centerZ + dz * scale;
    clamped = true;
  }

  const minX = OPEN_SEA_BOUNDS.minX + 6;
  const maxX = OPEN_SEA_BOUNDS.maxX - 6;
  const minZ = OPEN_SEA_BOUNDS.minZ + 2;
  const maxZ = OPEN_SEA_BOUNDS.maxZ - 4;
  if (cx < minX) {
    cx = minX;
    clamped = true;
  } else if (cx > maxX) {
    cx = maxX;
    clamped = true;
  }
  if (cz < minZ) {
    cz = minZ;
    clamped = true;
  } else if (cz > maxZ) {
    cz = maxZ;
    clamped = true;
  }

  return { x: cx, z: cz, clamped, boundary };
}

const cachedOuterMountainRingBySeed = new Map<number, OuterMountainRingNode[]>();

export function generateOuterMountainRingSpecs(
  seed = OPEN_SEA_WORLD_SEED + 777
): OuterMountainRingNode[] {
  const cached = cachedOuterMountainRingBySeed.get(seed);
  if (cached) return cached;

  const rng = mulberry32(seed);
  const nodes: OuterMountainRingNode[] = [];

  const isMainlandHarborPortal = (wx: number, wz: number) =>
    Math.abs(wx) < 66 && wz < 58 && wz > -54;

  // Layer 1: Inner coastal boulders & reef rocks just past hard boat clamp (168 nodes)
  const boulderCount = 168;
  for (let i = 0; i < boulderCount; i += 1) {
    const theta = (i / boulderCount) * Math.PI * 2 + (rng() - 0.5) * 0.022;
    const pad = 11 + rng() * 14;
    const pt = getSeaBasinBoundaryPointAtAngle(theta, pad);
    if (isMainlandHarborPortal(pt.x, pt.z)) continue;
    nodes.push({
      layer: 'coastal-boulder',
      x: Number(pt.x.toFixed(2)),
      z: Number(pt.z.toFixed(2)),
      yaw: Number((rng() * Math.PI * 2).toFixed(3)),
      radius: Number((4.5 + rng() * 5.2).toFixed(2)),
      height: Number((3.4 + rng() * 5.8).toFixed(2)),
      tintMix: Number(rng().toFixed(3)),
      hasSnowCap: false,
    });
  }

  // Layer 2: Dramatic jagged coastal sea stacks & monolith spires (76 nodes)
  const stackCount = 76;
  for (let i = 0; i < stackCount; i += 1) {
    const theta = (i / stackCount) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    const pad = 15 + rng() * 18;
    const pt = getSeaBasinBoundaryPointAtAngle(theta, pad);
    if (isMainlandHarborPortal(pt.x, pt.z)) continue;
    nodes.push({
      layer: 'sea-stack',
      x: Number(pt.x.toFixed(2)),
      z: Number(pt.z.toFixed(2)),
      yaw: Number((rng() * Math.PI * 2).toFixed(3)),
      radius: Number((4.2 + rng() * 4.4).toFixed(2)),
      height: Number((14 + rng() * 20).toFixed(2)),
      tintMix: Number(rng().toFixed(3)),
      hasSnowCap: false,
    });
  }

  // Layer 3: Continuous mid-ring cliff wall buttresses (144 overlapping broad ridges)
  const wallCount = 144;
  for (let i = 0; i < wallCount; i += 1) {
    const theta = (i / wallCount) * Math.PI * 2 + (rng() - 0.5) * 0.015;
    const pad = 26 + rng() * 26;
    const pt = getSeaBasinBoundaryPointAtAngle(theta, pad);
    if (Math.abs(pt.x) < 62 && pt.z < 52 && pt.z > -46) continue;
    const shiftBehindMainland = Math.abs(pt.x) < 68 && pt.z < 52 ? -96 : 0;
    nodes.push({
      layer: 'cliff-wall',
      x: Number(pt.x.toFixed(2)),
      z: Number((pt.z + shiftBehindMainland).toFixed(2)),
      yaw: Number((theta + (rng() - 0.5) * 0.6).toFixed(3)),
      radius: Number((17 + rng() * 11).toFixed(2)),
      height: Number((22 + rng() * 28).toFixed(2)),
      tintMix: Number(rng().toFixed(3)),
      hasSnowCap: false,
    });
  }

  // Layer 4: Outer alpine mountain peaks & distant snow-capped horizon ridge (96 peaks)
  const peakCount = 96;
  for (let i = 0; i < peakCount; i += 1) {
    const theta = (i / peakCount) * Math.PI * 2 + (rng() - 0.5) * 0.03;
    const pad = 62 + rng() * 50;
    const pt = getSeaBasinBoundaryPointAtAngle(theta, pad);
    const shiftBehindMainland = Math.abs(pt.x) < 92 && pt.z < 46 ? -74 : 0;
    const height = Number((48 + rng() * 56).toFixed(2));
    nodes.push({
      layer: 'alpine-peak',
      x: Number(pt.x.toFixed(2)),
      z: Number((pt.z + shiftBehindMainland).toFixed(2)),
      yaw: Number((rng() * Math.PI * 2).toFixed(3)),
      radius: Number((28 + rng() * 18).toFixed(2)),
      height,
      tintMix: Number(rng().toFixed(3)),
      hasSnowCap: height >= 64,
    });
  }

  cachedOuterMountainRingBySeed.set(seed, nodes);
  return nodes;
}

function isClearOfAllIslands(x: number, z: number, extraPad: number): boolean {
  if (evaluateSeaBoundaryState(x, z).distanceToWall < 18 + extraPad) return false;
  // Keep clear of the mainland breakwater and seawall
  if (x > -58 - extraPad && x < 58 + extraPad && z < 44 + extraPad) return false;
  // Stay clear of Lighthouse Port hub approach
  if (Math.hypot(x - -19.5, z - 43.8) < 22 + extraPad) return false;
  for (const isl of MEOWLAND_ARCHIPELAGO_ISLANDS) {
    if (isl.id === 'lighthouse-port') continue;
    const dx = x - isl.center.x;
    const dz = z - isl.center.z;
    const shoreR = getArchipelagoShoreRadiusAtAngle(isl, dx, dz);
    if (Math.hypot(dx, dz) < Math.max(isl.radius, shoreR) + 10 + extraPad) return false;
    // Keep dock entrances unobstructed
    const dockDist = Math.hypot(x - isl.boatDockPos.x, z - isl.boatDockPos.z);
    if (dockDist < 12 + extraPad) return false;
  }
  for (const islet of HORIZON_MINI_ISLETS_CACHE) {
    if (Math.hypot(x - islet.x, z - islet.z) < islet.radius + 7 + extraPad) return false;
  }
  for (const micro of SEA_MICRO_ISLANDS) {
    if (Math.hypot(x - micro.pos.x, z - micro.pos.z) < micro.radius + 10 + extraPad) return false;
  }
  for (const der of SEA_DERELICTS) {
    if (Math.hypot(x - der.pos.x, z - der.pos.z) < 14 + extraPad) return false;
  }
  for (const wp of SEA_WHIRLPOOLS) {
    if (Math.hypot(x - wp.pos.x, z - wp.pos.z) < wp.outerRadius + 6 + extraPad) return false;
  }
  return true;
}

const FIXED_BOTTLE_ANCHORS: ReadonlyArray<{ x: number; z: number; questId: string }> = [
  { x: -78, z: 120, questId: 'bottle-lantern-clue' },
  { x: -8, z: 146, questId: 'bottle-compass-clue' },
  { x: 84, z: 170, questId: 'bottle-mist-clue' },
  { x: 274, z: 240, questId: 'bottle-aurora-clue' },
];

const cachedPickupsBySeed = new Map<number, OpenSeaPickupSpec[]>();

export function generateOpenSeaPickups(seed = OPEN_SEA_WORLD_SEED): OpenSeaPickupSpec[] {
  const cached = cachedPickupsBySeed.get(seed);
  if (cached) return cached;

  const rng = mulberry32(seed);
  const pickups: OpenSeaPickupSpec[] = [];

  // Deterministic message bottles tied to lesson island clues
  for (let i = 0; i < FIXED_BOTTLE_ANCHORS.length; i += 1) {
    const anchor = FIXED_BOTTLE_ANCHORS[i];
    pickups.push({
      id: `pickup-bottle-${i + 1}`,
      kind: 'bottle',
      x: anchor.x,
      z: anchor.z,
      chunkKey: getSeaChunkKey(anchor.x, anchor.z),
      coinReward: 16,
      plankReward: 0,
      fragmentReward: 1,
      hullDamage: 0,
      bottleQuestId: anchor.questId,
    });
  }

  // Always place 2 starter flotsam crates right near the harbor channel so players spot action immediately
  const starterFlotsam = [
    { id: 'pickup-flotsam-starter-1', x: -34, z: 84 },
    { id: 'pickup-flotsam-starter-2', x: 14, z: 86 },
  ];
  for (const s of starterFlotsam) {
    pickups.push({
      id: s.id,
      kind: 'flotsam',
      x: s.x,
      z: s.z,
      chunkKey: getSeaChunkKey(s.x, s.z),
      coinReward: 12,
      plankReward: 1,
      fragmentReward: 1,
      hullDamage: 0,
    });
  }

  // Seeded flotsam wreckage rafts (14 total)
  let attempts = 0;
  let flotsamCount = 0;
  while (flotsamCount < 14 && attempts < 400) {
    attempts += 1;
    const x =
      OPEN_SEA_BOUNDS.minX + 35 + rng() * (OPEN_SEA_BOUNDS.maxX - OPEN_SEA_BOUNDS.minX - 70);
    const z = OPEN_SEA_BOUNDS.minZ + 45 + rng() * (OPEN_SEA_BOUNDS.maxZ - OPEN_SEA_BOUNDS.minZ - 75);
    if (!isClearOfAllIslands(x, z, 2)) continue;
    if (pickups.some((p) => Math.hypot(p.x - x, p.z - z) < 28)) continue;
    flotsamCount += 1;
    pickups.push({
      id: `pickup-flotsam-${flotsamCount}`,
      kind: 'flotsam',
      x: Math.round(x * 10) / 10,
      z: Math.round(z * 10) / 10,
      chunkKey: getSeaChunkKey(x, z),
      coinReward: 10 + Math.floor(rng() * 11),
      plankReward: rng() > 0.4 ? 1 : 0,
      fragmentReward: rng() > 0.55 ? 1 : 0,
      hullDamage: 0,
    });
  }

  // Seeded sea mines / shallow hazards (8 total, kept clear of starter hub corridor)
  attempts = 0;
  let mineCount = 0;
  while (mineCount < 8 && attempts < 400) {
    attempts += 1;
    const x =
      OPEN_SEA_BOUNDS.minX + 55 + rng() * (OPEN_SEA_BOUNDS.maxX - OPEN_SEA_BOUNDS.minX - 110);
    const z = OPEN_SEA_BOUNDS.minZ + 90 + rng() * (OPEN_SEA_BOUNDS.maxZ - OPEN_SEA_BOUNDS.minZ - 120);
    if (!isClearOfAllIslands(x, z, 5)) continue;
    if (Math.hypot(x - OPEN_SEA_BOAT_DEFAULT_POS.x, z - OPEN_SEA_BOAT_DEFAULT_POS.z) < 62) {
      continue;
    }
    if (pickups.some((p) => Math.hypot(p.x - x, p.z - z) < 24)) continue;
    mineCount += 1;
    pickups.push({
      id: `pickup-mine-${mineCount}`,
      kind: 'mine',
      x: Math.round(x * 10) / 10,
      z: Math.round(z * 10) / 10,
      chunkKey: getSeaChunkKey(x, z),
      coinReward: 0,
      plankReward: 0,
      fragmentReward: 0,
      hullDamage: 14,
    });
  }

  cachedPickupsBySeed.set(seed, pickups);
  return pickups;
}

export function getBottleQuestById(questId: string): SeaBottleQuestConfig | undefined {
  return SEA_BOTTLE_QUESTS.find((q) => q.id === questId);
}

export function evaluateMerchantPosition(
  merchant: SeaMerchantConfig,
  elapsedSec: number
): { x: number; z: number; yaw: number } {
  const pts = merchant.route;
  if (pts.length === 0) return { x: 0, z: 100, yaw: 0 };
  if (pts.length === 1) return { x: pts[0].x, z: pts[0].z, yaw: 0 };

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    segLens.push(len);
    totalLen += len;
  }
  const travel = ((elapsedSec * merchant.speed) % totalLen + totalLen) % totalLen;
  let acc = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const len = segLens[i];
    if (travel <= acc + len || i === pts.length - 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const t = len > 0.001 ? (travel - acc) / len : 0;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      return { x, z, yaw };
    }
    acc += len;
  }
  return { x: pts[0].x, z: pts[0].z, yaw: 0 };
}

export function evaluatePiratePosition(
  pirate: SeaPirateConfig,
  elapsedSec: number
): { x: number; z: number; yaw: number } {
  const angularSpeed = pirate.patrolRadius > 0.1 ? pirate.speed / pirate.patrolRadius : 0.2;
  const angle = elapsedSec * angularSpeed;
  const x = pirate.center.x + Math.cos(angle) * pirate.patrolRadius;
  const z = pirate.center.z + Math.sin(angle) * pirate.patrolRadius;
  const vx = -Math.sin(angle);
  const vz = Math.cos(angle);
  const yaw = Math.atan2(vx, vz);
  return { x, z, yaw };
}

export function getActiveWeatherZone(x: number, z: number): SeaWeatherZoneConfig | null {
  for (const zone of SEA_WEATHER_ZONES) {
    if (Math.hypot(x - zone.pos.x, z - zone.pos.z) <= zone.radius) {
      return zone;
    }
  }
  return null;
}

function normalizeAngleRad(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function stepFreeSailBoat(
  body: FreeSailBoatBody,
  input: FreeSailInput,
  dtSec: number,
  options: {
    elapsedSec: number;
    openSea: OpenSeaProgressState;
    pickups?: OpenSeaPickupSpec[];
    reducedMotion?: boolean;
  }
): FreeSailStepResult {
  const dt = Math.min(0.08, Math.max(0.001, dtSec));
  const turnRate = 1.65;
  const accel = 18;
  const maxSpeed = 20;
  const maxReverse = -7.5;
  const drag = 1.85;

  let yaw = normalizeAngleRad(body.yaw + input.steer * turnRate * dt);
  let speed = body.speed + input.throttle * accel * dt;
  if (Math.abs(input.throttle) < 0.05) {
    speed *= Math.max(0, 1 - drag * dt);
  }
  speed = Math.max(maxReverse, Math.min(maxSpeed, speed));

  let x = body.x + Math.sin(yaw) * speed * dt;
  let z = body.z + Math.cos(yaw) * speed * dt;

  // Whirlpool pull & swirl
  let hitWhirlpoolId: string | null = null;
  for (const wp of SEA_WHIRLPOOLS) {
    const dx = wp.pos.x - x;
    const dz = wp.pos.z - z;
    const dist = Math.hypot(dx, dz);
    if (dist < wp.outerRadius && dist > 0.001) {
      const pullFactor = 1 - dist / wp.outerRadius;
      const nx = dx / dist;
      const nz = dz / dist;
      const tx = -nz;
      const tz = nx;
      const swirlScale = options.reducedMotion ? 0.35 : 1;
      x += (nx * wp.pullStrength * pullFactor + tx * wp.swirlStrength * pullFactor * swirlScale) * dt;
      z += (nz * wp.pullStrength * pullFactor + tz * wp.swirlStrength * pullFactor * swirlScale) * dt;
      if (dist <= wp.innerRadius + 3.2) {
        hitWhirlpoolId = wp.id;
      }
    }
  }

  // Organic shoreline, mini-islet & mainland breakwater collision with tangential sliding deflection
  let velX = Math.sin(yaw) * speed;
  let velZ = Math.cos(yaw) * speed;
  const applyCircleShoreDeflection = (cx: number, cz: number, minDist: number, scrapeFactor: number) => {
    const dx = x - cx;
    const dz = z - cz;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0;
      const nz = dist > 0.001 ? dz / dist : -1;
      x = cx + nx * minDist;
      z = cz + nz * minDist;
      const inward = velX * nx + velZ * nz;
      if (inward < 0) {
        velX -= inward * nx;
        velZ -= inward * nz;
        const projSpeed = velX * Math.sin(yaw) + velZ * Math.cos(yaw);
        speed = projSpeed * scrapeFactor;
      } else {
        speed *= scrapeFactor;
      }
    }
  };

  for (let pass = 0; pass < 2; pass++) {
    // 1. All 8 offshore islands using exact scalloped organic shoreline radius + boat hull pad (4.2m)
    for (const isl of MEOWLAND_ARCHIPELAGO_ISLANDS) {
      if (isl.id === 'lighthouse-port') continue;
      const dx = x - isl.center.x;
      const dz = z - isl.center.z;
      const shoreR = getArchipelagoShoreRadiusAtAngle(isl, dx, dz);
      applyCircleShoreDeflection(isl.center.x, isl.center.z, shoreR + 4.2, 0.72);
    }

    // 2. All 24 neighboring horizon mini-islets (sea-arches, wreck shoals, ruin spire stacks)
    for (let i = 0; i < HORIZON_MINI_ISLETS_CACHE.length; i++) {
      const islet = HORIZON_MINI_ISLETS_CACHE[i];
      applyCircleShoreDeflection(islet.x, islet.z, islet.radius + 3.2, 0.68);
    }

    // 3. Open-sea micro-islands
    for (const micro of SEA_MICRO_ISLANDS) {
      applyCircleShoreDeflection(micro.pos.x, micro.pos.z, micro.radius + 3.2, 0.72);
    }

    // 4. Mainland breakwater & harbor seawall guard (x ∈ [-58, 58], z < 44.0)
    if (x > -58 && x < 58 && z < 44.0) {
      z = 44.0;
      if (velZ < 0) {
        velZ = 0;
        speed = Math.max(-2, Math.min(20, velX * Math.sin(yaw) * 0.7));
      }
    }
  }

  // Soft sea boundary warning pushback + Hard outer cliff ring deflection
  const preClampBoundary = evaluateSeaBoundaryState(x, z);
  const boundaryWarningFactor = preClampBoundary.warningFactor;
  if (preClampBoundary.inSoftWarning && boundaryWarningFactor > 0.02) {
    const pushStrength = 5.4 * boundaryWarningFactor * boundaryWarningFactor;
    x += preClampBoundary.inwardNormalX * pushStrength * dt;
    z += preClampBoundary.inwardNormalZ * pushStrength * dt;
    const outwardVel = -(velX * preClampBoundary.inwardNormalX + velZ * preClampBoundary.inwardNormalZ);
    if (outwardVel > 0) {
      speed *= Math.max(0.45, 1 - 1.8 * boundaryWarningFactor * dt);
    }
  }

  const basinClamp = clampToOpenSeaBasin(x, z, SEA_BASIN_BOUNDARY.hullClearance);
  x = basinClamp.x;
  z = basinClamp.z;
  const clampedBySeaBoundary = basinClamp.clamped;
  if (clampedBySeaBoundary) {
    const bNorm = basinClamp.boundary;
    const intoWall = -(velX * bNorm.inwardNormalX + velZ * bNorm.inwardNormalZ);
    if (intoWall > 0) {
      velX += bNorm.inwardNormalX * intoWall;
      velZ += bNorm.inwardNormalZ * intoWall;
      const projSpeed = velX * Math.sin(yaw) + velZ * Math.cos(yaw);
      speed = projSpeed * 0.68;
    }
  }

  const clearedSet = new Set(options.openSea.clearedEncounterIds);
  const collectedSet = new Set(options.openSea.collectedPickupIds);

  // Proximity checks
  let nearbyAggroPirateId: string | null = null;
  for (const pirate of SEA_PIRATES) {
    if (clearedSet.has(pirate.id)) continue;
    const pos = evaluatePiratePosition(pirate, options.elapsedSec);
    if (Math.hypot(x - pos.x, z - pos.z) <= pirate.aggroRadius) {
      nearbyAggroPirateId = pirate.id;
      break;
    }
  }

  let nearMerchantId: string | null = null;
  for (const merchant of SEA_MERCHANTS) {
    const pos = evaluateMerchantPosition(merchant, options.elapsedSec);
    if (Math.hypot(x - pos.x, z - pos.z) <= merchant.dockRadius) {
      nearMerchantId = merchant.id;
      break;
    }
  }

  let nearDerelictId: string | null = null;
  for (const der of SEA_DERELICTS) {
    if (clearedSet.has(der.id)) continue;
    if (Math.hypot(x - der.pos.x, z - der.pos.z) <= der.dockRadius) {
      nearDerelictId = der.id;
      break;
    }
  }

  let nearMicroIslandId: string | null = null;
  for (const micro of SEA_MICRO_ISLANDS) {
    if (Math.hypot(x - micro.pos.x, z - micro.pos.z) <= micro.dockRadius) {
      nearMicroIslandId = micro.id;
      break;
    }
  }

  let nearPickupId: string | null = null;
  let hitMineId: string | null = null;
  const pickups = options.pickups ?? generateOpenSeaPickups();
  for (const p of pickups) {
    if (collectedSet.has(p.id)) continue;
    const dist = Math.hypot(x - p.x, z - p.z);
    if (p.kind === 'mine' && dist <= 6.2) {
      hitMineId = p.id;
      break;
    }
    if ((p.kind === 'flotsam' || p.kind === 'bottle') && dist <= 7.8) {
      nearPickupId = p.id;
      break;
    }
  }

  let nearRematchId: string | null = null;
  for (const rm of options.openSea.rematchMarkers) {
    if (Math.hypot(x - rm.x, z - rm.z) <= 10.5) {
      nearRematchId = rm.id;
      break;
    }
  }

  return {
    body: { x, z, yaw, speed },
    hitWhirlpoolId,
    hitMineId,
    nearbyAggroPirateId,
    nearMerchantId,
    nearDerelictId,
    nearMicroIslandId,
    nearPickupId,
    nearRematchId,
    activeWeather: getActiveWeatherZone(x, z),
    exploredCellKey: getSeaFogCellKey(x, z),
    boundaryWarningFactor,
    clampedBySeaBoundary,
  };
}

export function computeSeaCompassTargets(
  boatPos: { x: number; z: number },
  boatYaw: number,
  openSea: OpenSeaProgressState,
  litBeaconIds: readonly ArchipelagoIslandId[],
  elapsedSec: number
): SeaCompassTarget[] {
  const litSet = new Set(litBeaconIds);
  const clearedSet = new Set(openSea.clearedEncounterIds);
  const targets: SeaCompassTarget[] = [];

  const relBearing = (tx: number, tz: number) => {
    const abs = Math.atan2(tx - boatPos.x, tz - boatPos.z);
    return normalizeAngleRad(abs - boatYaw);
  };

  // Nearest unlit lesson island (or nearest island if all lit)
  const lessonPool = MEOWLAND_ARCHIPELAGO_ISLANDS.filter(
    (isl) => isl.id !== 'lighthouse-port' && !litSet.has(isl.id)
  );
  const islands =
    lessonPool.length > 0
      ? lessonPool
      : MEOWLAND_ARCHIPELAGO_ISLANDS.filter((isl) => isl.id !== 'lighthouse-port');
  if (islands.length > 0) {
    islands.sort(
      (a, b) =>
        Math.hypot(a.boatDockPos.x - boatPos.x, a.boatDockPos.z - boatPos.z) -
        Math.hypot(b.boatDockPos.x - boatPos.x, b.boatDockPos.z - boatPos.z)
    );
    const best = islands[0];
    targets.push({
      kind: 'lesson',
      id: best.id,
      label: best.name,
      distance: Math.round(Math.hypot(best.boatDockPos.x - boatPos.x, best.boatDockPos.z - boatPos.z)),
      bearingRad: relBearing(best.boatDockPos.x, best.boatDockPos.z),
      x: best.boatDockPos.x,
      z: best.boatDockPos.z,
    });
  }

  // Nearest merchant ship
  const merchants = SEA_MERCHANTS.map((m) => ({
    m,
    pos: evaluateMerchantPosition(m, elapsedSec),
  })).sort(
    (a, b) =>
      Math.hypot(a.pos.x - boatPos.x, a.pos.z - boatPos.z) -
      Math.hypot(b.pos.x - boatPos.x, b.pos.z - boatPos.z)
  );
  if (merchants[0]) {
    const best = merchants[0];
    targets.push({
      kind: 'merchant',
      id: best.m.id,
      label: best.m.name,
      distance: Math.round(Math.hypot(best.pos.x - boatPos.x, best.pos.z - boatPos.z)),
      bearingRad: relBearing(best.pos.x, best.pos.z),
      x: best.pos.x,
      z: best.pos.z,
    });
  }

  // Nearest active pirate
  const pirates = SEA_PIRATES.filter((p) => !clearedSet.has(p.id))
    .map((p) => ({ p, pos: evaluatePiratePosition(p, elapsedSec) }))
    .sort(
      (a, b) =>
        Math.hypot(a.pos.x - boatPos.x, a.pos.z - boatPos.z) -
        Math.hypot(b.pos.x - boatPos.x, b.pos.z - boatPos.z)
    );
  if (pirates[0]) {
    const best = pirates[0];
    targets.push({
      kind: 'pirate',
      id: best.p.id,
      label: best.p.name,
      distance: Math.round(Math.hypot(best.pos.x - boatPos.x, best.pos.z - boatPos.z)),
      bearingRad: relBearing(best.pos.x, best.pos.z),
      x: best.pos.x,
      z: best.pos.z,
    });
  }

  // Nearest event (derelict or micro-island)
  const events: Array<{ id: string; label: string; x: number; z: number }> = [
    ...SEA_DERELICTS.filter((d) => !clearedSet.has(d.id)).map((d) => ({
      id: d.id,
      label: d.name,
      x: d.pos.x,
      z: d.pos.z,
    })),
    ...SEA_MICRO_ISLANDS.map((m) => ({
      id: m.id,
      label: m.name,
      x: m.pos.x,
      z: m.pos.z,
    })),
  ].sort(
    (a, b) =>
      Math.hypot(a.x - boatPos.x, a.z - boatPos.z) - Math.hypot(b.x - boatPos.x, b.z - boatPos.z)
  );
  if (events[0]) {
    const best = events[0];
    targets.push({
      kind: 'event',
      id: best.id,
      label: best.label,
      distance: Math.round(Math.hypot(best.x - boatPos.x, best.z - boatPos.z)),
      bearingRad: relBearing(best.x, best.z),
      x: best.x,
      z: best.z,
    });
  }

  // Nearest SRS rematch marker
  if (openSea.rematchMarkers.length > 0) {
    const sorted = [...openSea.rematchMarkers].sort(
      (a, b) =>
        Math.hypot(a.x - boatPos.x, a.z - boatPos.z) - Math.hypot(b.x - boatPos.x, b.z - boatPos.z)
    );
    const best = sorted[0];
    targets.push({
      kind: 'rematch',
      id: best.id,
      label: best.wordOrTag,
      distance: Math.round(Math.hypot(best.x - boatPos.x, best.z - boatPos.z)),
      bearingRad: relBearing(best.x, best.z),
      x: best.x,
      z: best.z,
    });
  }

  return targets;
}

function addRematchAndEnqueueSrs(
  prev: UserProgress,
  question: SeaLanguageQuestion,
  coords: { x: number; z: number },
  source: OpenSeaRematchMarker['source'],
  todayIso: string
): UserProgress {
  const enqueued = enqueueStumbleItemInProgress(prev, {
    id: `opensea:${question.id}`,
    lessonId: question.lessonId,
    exerciseId: question.id,
    reviewTag: question.reviewTag,
    prompt: question.prompt,
    correctAnswer: question.correctAnswer,
    missed: true,
    sourceKind: 'game',
    todayIso,
  });

  const markerId = `rematch-${question.id}`;
  const marker: OpenSeaRematchMarker = {
    id: markerId,
    wordOrTag: question.wordKey,
    prompt: question.prompt,
    correctAnswer: question.correctAnswer,
    lessonId: question.lessonId,
    x: Math.round(coords.x * 10) / 10,
    z: Math.round(coords.z * 10) / 10,
    source,
    createdAtIso: todayIso,
  };

  return updateMeowlandProgressInProgress(enqueued, (cur) => {
    const sea = cur.openSea ?? createDefaultOpenSeaState();
    const filtered = sea.rematchMarkers.filter((m) => m.id !== markerId);
    return {
      ...cur,
      openSea: {
        ...sea,
        rematchMarkers: [...filtered, marker].slice(-12),
      },
    };
  });
}

export function markSeaCellExploredInProgress(
  prev: UserProgress,
  cellKey: string,
  boatPos?: { x: number; z: number; yaw: number }
): UserProgress {
  return updateMeowlandProgressInProgress(prev, (cur) => {
    const sea = cur.openSea ?? createDefaultOpenSeaState();
    const hasCell = sea.exploredCells.includes(cellKey);
    if (hasCell && !boatPos) return cur;
    return {
      ...cur,
      openSea: {
        ...sea,
        exploredCells: hasCell ? sea.exploredCells : [...sea.exploredCells, cellKey],
        lastBoatPos: boatPos ? { ...boatPos } : sea.lastBoatPos,
      },
    };
  });
}

export function collectSeaPickupInProgress(
  prev: UserProgress,
  pickup: OpenSeaPickupSpec,
  options?: { bottleCorrect?: boolean; todayIso?: string }
): { nextProgress: UserProgress; awardedCoins: number; awardedXp: number; hullDamage: number } {
  const todayIso = options?.todayIso ?? getTodayIso();
  const sea = ensureOpenSeaState(prev);
  if (sea.collectedPickupIds.includes(pickup.id)) {
    return { nextProgress: prev, awardedCoins: 0, awardedXp: 0, hullDamage: 0 };
  }

  let next = updateMeowlandProgressInProgress(prev, (cur) => {
    const curSea = cur.openSea ?? createDefaultOpenSeaState();
    return {
      ...cur,
      openSea: {
        ...curSea,
        collectedPickupIds: [...curSea.collectedPickupIds, pickup.id],
        planks: curSea.planks + pickup.plankReward,
        cardFragments: curSea.cardFragments + pickup.fragmentReward,
        hull: Math.max(0, curSea.hull - pickup.hullDamage),
      },
    };
  });

  if (pickup.kind === 'mine') {
    return { nextProgress: next, awardedCoins: 0, awardedXp: 0, hullDamage: pickup.hullDamage };
  }

  if (pickup.kind === 'bottle' && pickup.bottleQuestId) {
    const quest = getBottleQuestById(pickup.bottleQuestId);
    if (quest && options?.bottleCorrect === false) {
      next = addRematchAndEnqueueSrs(next, quest.question, pickup, 'bottle', todayIso);
      return { nextProgress: next, awardedCoins: 0, awardedXp: 6, hullDamage: 0 };
    }
    const reward = awardActivityProgress(next, {
      xpReward: quest?.xpReward ?? 26,
      coinReward: quest?.coinReward ?? pickup.coinReward,
      category: 'fluency',
      incrementTownActivity: true,
      todayIso,
    });
    return {
      nextProgress: reward.nextProgress,
      awardedCoins: reward.awardedCoins,
      awardedXp: reward.awardedXp,
      hullDamage: 0,
    };
  }

  const reward = awardActivityProgress(next, {
    xpReward: 12,
    coinReward: pickup.coinReward,
    category: 'fluency',
    todayIso,
  });
  return {
    nextProgress: reward.nextProgress,
    awardedCoins: reward.awardedCoins,
    awardedXp: reward.awardedXp,
    hullDamage: 0,
  };
}

export function resolveMerchantBargainInProgress(
  prev: UserProgress,
  merchant: SeaMerchantConfig,
  correct: boolean,
  buyItem: boolean,
  merchantCoords: { x: number; z: number },
  todayIso = getTodayIso()
): { nextProgress: UserProgress; paidCoins: number; discounted: boolean; bonusCargo: number } {
  let working = prev;
  const price = correct ? merchant.itemOffered.discountedPrice : merchant.itemOffered.basePrice;
  let paidCoins = 0;
  let bonusCargo = 0;

  if (!correct) {
    working = addRematchAndEnqueueSrs(working, merchant.bargainQuestion, merchantCoords, 'merchant', todayIso);
  }

  if (buyItem && (working.coins ?? 0) >= price) {
    paidCoins = price;
    bonusCargo = correct ? merchant.itemOffered.cargoBonusOnSuccess : 0;
    working = {
      ...working,
      coins: Math.max(0, (working.coins ?? 0) - price),
    };
    working = updateMeowlandProgressInProgress(working, (cur) => {
      const sea = cur.openSea ?? createDefaultOpenSeaState();
      return {
        ...cur,
        openSea: {
          ...sea,
          planks: sea.planks + merchant.itemOffered.planksBonus,
          cardFragments: sea.cardFragments + merchant.itemOffered.cardFragmentBonus,
          cargoCapacity: sea.cargoCapacity + bonusCargo,
        },
      };
    });
  }

  if (correct) {
    const reward = awardActivityProgress(working, {
      xpReward: 24,
      coinReward: 0,
      category: 'fluency',
      incrementTownActivity: true,
      todayIso,
    });
    working = reward.nextProgress;
  }

  return { nextProgress: working, paidCoins, discounted: correct, bonusCargo };
}

export function resolvePirateCombatHitInProgress(
  prev: UserProgress,
  pirate: SeaPirateConfig,
  slot: SeaLanguageQuestion,
  correct: boolean,
  pirateCoords: { x: number; z: number },
  finalVictory: boolean,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  hullDamage: number;
  awardedCoins: number;
  awardedXp: number;
  clearedRematchIds: string[];
} {
  let working = prev;
  let hullDamage = 0;
  let awardedCoins = 0;
  let awardedXp = 0;
  const clearedRematchIds: string[] = [];

  if (!correct) {
    hullDamage = pirate.hullDamageOnMiss;
    working = updateMeowlandProgressInProgress(working, (cur) => {
      const sea = cur.openSea ?? createDefaultOpenSeaState();
      return {
        ...cur,
        openSea: {
          ...sea,
          hull: Math.max(0, sea.hull - hullDamage),
        },
      };
    });
    working = addRematchAndEnqueueSrs(working, slot, pirateCoords, 'pirate', todayIso);
    return { nextProgress: working, hullDamage, awardedCoins: 0, awardedXp: 0, clearedRematchIds };
  }

  // Correct hit clears any rematch marker matching this slot
  working = updateMeowlandProgressInProgress(working, (cur) => {
    const sea = cur.openSea ?? createDefaultOpenSeaState();
    const targetId = `rematch-${slot.id}`;
    const remaining = sea.rematchMarkers.filter((m) => {
      if (m.id === targetId || m.wordOrTag === slot.wordKey) {
        clearedRematchIds.push(m.id);
        return false;
      }
      return true;
    });
    if (remaining.length === sea.rematchMarkers.length) return cur;
    return { ...cur, openSea: { ...sea, rematchMarkers: remaining } };
  });

  if (finalVictory) {
    working = updateMeowlandProgressInProgress(working, (cur) => {
      const sea = cur.openSea ?? createDefaultOpenSeaState();
      const cleared = sea.clearedEncounterIds.includes(pirate.id)
        ? sea.clearedEncounterIds
        : [...sea.clearedEncounterIds, pirate.id];
      return {
        ...cur,
        openSea: {
          ...sea,
          clearedEncounterIds: cleared,
          planks: sea.planks + pirate.plankReward,
          cardFragments: sea.cardFragments + pirate.fragmentReward,
        },
      };
    });
    const reward = awardActivityProgress(working, {
      xpReward: pirate.xpReward,
      coinReward: pirate.coinReward,
      category: 'fluency',
      incrementTownActivity: true,
      todayIso,
    });
    working = reward.nextProgress;
    awardedCoins = reward.awardedCoins;
    awardedXp = reward.awardedXp;
  } else {
    const hitReward = awardActivityProgress(working, {
      xpReward: 10,
      coinReward: 0,
      category: 'fluency',
      todayIso,
    });
    working = hitReward.nextProgress;
    awardedXp = hitReward.awardedXp;
  }

  return { nextProgress: working, hullDamage, awardedCoins, awardedXp, clearedRematchIds };
}

export function resolveDerelictSceneInProgress(
  prev: UserProgress,
  derelictId: string,
  question: SeaLanguageQuestion,
  correct: boolean,
  coords: { x: number; z: number },
  allScenesDone: boolean,
  todayIso = getTodayIso()
): { nextProgress: UserProgress; awardedCoins: number; awardedXp: number } {
  const config = SEA_DERELICTS.find((d) => d.id === derelictId);
  if (!config) return { nextProgress: prev, awardedCoins: 0, awardedXp: 0 };

  let working = prev;
  if (!correct) {
    working = addRematchAndEnqueueSrs(working, question, coords, 'bottle', todayIso);
  }
  if (!allScenesDone) {
    return { nextProgress: working, awardedCoins: 0, awardedXp: correct ? 14 : 4 };
  }

  working = updateMeowlandProgressInProgress(working, (cur) => {
    const sea = cur.openSea ?? createDefaultOpenSeaState();
    const cleared = sea.clearedEncounterIds.includes(derelictId)
      ? sea.clearedEncounterIds
      : [...sea.clearedEncounterIds, derelictId];
    return {
      ...cur,
      openSea: {
        ...sea,
        clearedEncounterIds: cleared,
        planks: sea.planks + config.plankReward,
        cardFragments: sea.cardFragments + config.fragmentReward,
      },
    };
  });

  const reward = awardActivityProgress(working, {
    xpReward: config.xpReward,
    coinReward: config.coinReward,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });
  return {
    nextProgress: reward.nextProgress,
    awardedCoins: reward.awardedCoins,
    awardedXp: reward.awardedXp,
  };
}

export function resolveMicroIslandRepairInProgress(
  prev: UserProgress,
  islandId: string,
  correct: boolean,
  usePlank: boolean,
  todayIso = getTodayIso()
): { nextProgress: UserProgress; repairedHull: number; awardedCoins: number; awardedXp: number } {
  const cfg = SEA_MICRO_ISLANDS.find((m) => m.id === islandId);
  if (!cfg) return { nextProgress: prev, repairedHull: 0, awardedCoins: 0, awardedXp: 0 };

  let repairedHull = 0;
  let working = updateMeowlandProgressInProgress(prev, (cur) => {
    const sea = cur.openSea ?? createDefaultOpenSeaState();
    const spendPlank = usePlank && sea.planks > 0;
    const baseRepair = spendPlank ? cfg.repairAmount + 25 : cfg.repairAmount;
    const nextHull = Math.min(sea.maxHull, sea.hull + baseRepair);
    repairedHull = Math.max(0, nextHull - sea.hull);
    return {
      ...cur,
      openSea: {
        ...sea,
        hull: nextHull,
        planks: spendPlank ? sea.planks - 1 : sea.planks,
      },
    };
  });

  if (!correct) {
    working = addRematchAndEnqueueSrs(working, cfg.question, cfg.pos, 'bottle', todayIso);
    return { nextProgress: working, repairedHull, awardedCoins: 0, awardedXp: 5 };
  }

  const reward = awardActivityProgress(working, {
    xpReward: cfg.xpReward,
    coinReward: cfg.coinReward,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });
  return {
    nextProgress: reward.nextProgress,
    repairedHull,
    awardedCoins: reward.awardedCoins,
    awardedXp: reward.awardedXp,
  };
}

export function resolveWhirlpoolEscapeInProgress(
  prev: UserProgress,
  escapedCleanly: boolean,
  todayIso = getTodayIso()
): { nextProgress: UserProgress; hullDamage: number; awardedXp: number } {
  let hullDamage = 0;
  let working = prev;
  if (!escapedCleanly) {
    hullDamage = 15;
    working = updateMeowlandProgressInProgress(working, (cur) => {
      const sea = cur.openSea ?? createDefaultOpenSeaState();
      return {
        ...cur,
        openSea: { ...sea, hull: Math.max(0, sea.hull - hullDamage) },
      };
    });
  }
  const reward = awardActivityProgress(working, {
    xpReward: escapedCleanly ? 22 : 8,
    coinReward: escapedCleanly ? 10 : 0,
    category: 'fluency',
    todayIso,
  });
  return { nextProgress: reward.nextProgress, hullDamage, awardedXp: reward.awardedXp };
}

export function resolveRematchMarkerInProgress(
  prev: UserProgress,
  markerId: string,
  correct: boolean,
  todayIso = getTodayIso()
): { nextProgress: UserProgress; awardedCoins: number; awardedXp: number } {
  if (!correct) {
    return { nextProgress: prev, awardedCoins: 0, awardedXp: 4 };
  }
  const working = updateMeowlandProgressInProgress(prev, (cur) => {
    const sea = cur.openSea ?? createDefaultOpenSeaState();
    return {
      ...cur,
      openSea: {
        ...sea,
        rematchMarkers: sea.rematchMarkers.filter((m) => m.id !== markerId),
      },
    };
  });
  const reward = awardActivityProgress(working, {
    xpReward: 28,
    coinReward: 16,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });
  return {
    nextProgress: reward.nextProgress,
    awardedCoins: reward.awardedCoins,
    awardedXp: reward.awardedXp,
  };
}

/**
 * Evaluates which offshore archipelago island (if any) should be mounted in
 * full 3D detail while in free-sail mode, using hysteresis (`unmountPad > mountPad`)
 * so cruising parallel to an island coast never thrashes LOD mount/dispose.
 */
export function evaluateNearestIslandForLod(
  x: number,
  z: number,
  currentMountedId: ArchipelagoIslandId,
  mountPad = 78,
  unmountPad = 104
): ArchipelagoIslandId {
  let nearestId: ArchipelagoIslandId = 'lighthouse-port';
  let nearestDist = Infinity;
  let currentIslandDist = Infinity;

  for (let i = 0; i < MEOWLAND_ARCHIPELAGO_ISLANDS.length; i += 1) {
    const isl = MEOWLAND_ARCHIPELAGO_ISLANDS[i];
    if (isl.id === 'lighthouse-port') continue;
    const dist = Math.hypot(x - isl.center.x, z - isl.center.z);
    if (isl.id === currentMountedId) {
      currentIslandDist = dist;
    }
    if (dist <= isl.radius + mountPad && dist < nearestDist) {
      nearestDist = dist;
      nearestId = isl.id;
    }
  }

  if (currentMountedId !== 'lighthouse-port') {
    const curSpec = MEOWLAND_ARCHIPELAGO_ISLANDS.find((isl) => isl.id === currentMountedId);
    if (curSpec && currentIslandDist <= curSpec.radius + unmountPad) {
      // Switch only if another island is genuinely closer inside mount radius
      if (nearestId !== 'lighthouse-port' && nearestId !== currentMountedId && nearestDist + 14 < currentIslandDist) {
        return nearestId;
      }
      return currentMountedId;
    }
  }

  return nearestId;
}

