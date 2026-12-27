import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
} from './catPhysicsEngine.ts';
import type { ArchipelagoIslandSpec } from './meowlandArchipelagoEngine.ts';
import { COMPASS_ATOLL_SETPIECE, LOST_COMPASS_FOLLOW_TRAIL_OFFSETS } from './lostCompassQuestEngine.ts';
import {
  ARCHIPELAGO_BOUNCE_TOYS,
  getIslandPuzzleSpec,
  getIslandTrapSpecs,
} from './meowlandPuzzlesEngine.ts';

export interface IslandDressingCargoItem {
  id: string;
  kind: 'barrel' | 'crate' | 'sack' | 'rope';
  x: number;
  z: number;
  yaw: number;
  scale: number;
}

export interface IslandDressingWallItem {
  id: string;
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  height: number;
  yaw: number;
}

export interface IslandDressingIsletSpec {
  id: string;
  islandId: ArchipelagoIslandSpec['id'];
  kind: 'arch' | 'wreck' | 'spire';
  label: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface IslandFenceSegmentSpec {
  id: string;
  x: number;
  z: number;
  length: number;
  yaw: number;
}

export interface IslandStatueSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  scale: number;
  yaw: number;
}

export interface IslandBiomeExtraSpec {
  id: string;
  kind: 'hero-landmark' | 'cactus' | 'crystal' | 'urn' | 'lantern-shrine' | 'driftwood-rack';
  label: string;
  x: number;
  z: number;
  scale: number;
  yaw: number;
  solidRadius: number;
}

export interface IslandFloraProfile {
  islandId: ArchipelagoIslandSpec['id'];
  seed: number;
  biomeLabel: string;
  speciesMix: readonly string[];
  grassCount: number;
  fernCount: number;
  flowerCount: number;
  pebbleCount: number;
  driftwoodCount: number;
  groundPatchCount: number;
  vineCurtainCount: number;
  floraPalette: readonly number[];
  patchPalette: readonly number[];
}

export interface IslandDressingLayout {
  islandId: ArchipelagoIslandSpec['id'];
  isCompassAtoll: boolean;
  scaleR: number;
  summitTower: {
    id: string;
    label: string;
    x: number;
    z: number;
    baseRadius: number;
    height: number;
  };
  banners: Array<{ id: string; x: number; z: number; height: number; idx: number }>;
  retainingWalls: IslandDressingWallItem[];
  pierBollards: Array<{ id: string; x: number; z: number }>;
  beachBoat: { id: string; x: number; z: number; yaw: number; halfX: number; halfZ: number; height: number };
  campfire: {
    id: string;
    x: number;
    z: number;
    ringRadius: number;
    benches: Array<{ id: string; x: number; z: number; yaw: number; radius: number }>;
  } | null;
  coveCargo: IslandDressingCargoItem[];
  villageCargo: IslandDressingCargoItem[];
  lanternPosts: Array<{ id: string; x: number; z: number }>;
  signposts: Array<{ id: string; x: number; z: number; yaw: number }>;
  spyglass: { id: string; x: number; z: number };
  fences: IslandFenceSegmentSpec[];
  statues: IslandStatueSpec[];
  heroProps: IslandBiomeExtraSpec[];
  floraProfile: IslandFloraProfile;
  horizonIslets: [IslandDressingIsletSpec, IslandDressingIsletSpec, IslandDressingIsletSpec];
}

function seedFromIslandId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32Layout(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isInsideWaterFeature(
  island: ArchipelagoIslandSpec,
  wx: number,
  wz: number,
  pad = 1.6
): boolean {
  for (const wf of island.waterFeatures) {
    const ex = (wx - wf.x) / Math.max(0.5, wf.radiusX + pad);
    const ez = (wz - wf.z) / Math.max(0.5, wf.radiusZ + pad);
    if (ex * ex + ez * ez <= 1.0) return true;
  }
  return false;
}

/**
 * Single-source clearance guard ensuring neither static meso props nor instanced
 * foliage ever clip into spawns, pier paths, behind-spawn camera sightlines,
 * buildings, water features, NPCs, beacons, Lost Compass trail, puzzles, or traps.
 */
export function isIslandCoordProtected(
  island: ArchipelagoIslandSpec,
  wx: number,
  wz: number,
  extraPad = 0
): boolean {
  const cx = island.center.x;
  const cz = island.center.z;

  // 1. Spawn zone & behind-spawn camera sightline / pier corridor
  if (Math.hypot(wx - island.spawnPos.x, wz - island.spawnPos.z) < 5.6 + extraPad) return true;
  if (Math.abs(wx - cx) < 5.2 + extraPad && wz < island.pierEndZ + 7.5 + extraPad) return true;

  // 2. District spawns (village & hill overlooks)
  for (const d of island.districts) {
    if (Math.hypot(wx - d.spawnPos.x, wz - d.spawnPos.z) < 3.8 + extraPad) return true;
  }

  // 3. Water features
  if (isInsideWaterFeature(island, wx, wz, 1.7 + extraPad)) return true;

  // 4. Buildings
  for (const b of island.buildings) {
    if (
      Math.abs(wx - b.x) < b.halfX + 2.3 + extraPad &&
      Math.abs(wz - b.z) < b.halfZ + 2.3 + extraPad
    ) {
      return true;
    }
  }

  // 5. NPCs
  for (const npc of island.npcs) {
    if (Math.hypot(wx - npc.x, wz - npc.z) < 3.2 + extraPad) return true;
  }

  // 6. Beacon pedestal & approach + summit tower
  if (Math.hypot(wx - island.beaconPos.x, wz - island.beaconPos.z) < 4.5 + extraPad) return true;
  if (Math.hypot(wx - island.beaconPos.x, wz - (island.beaconPos.z - 2.2)) < 2.8 + extraPad) {
    return true;
  }

  // 7. Island Puzzles & Traps
  const puzzle = getIslandPuzzleSpec(island.id);
  if (puzzle) {
    if (Math.hypot(wx - (cx + puzzle.centerDx), wz - (cz + puzzle.centerDz)) < 3.2 + extraPad) {
      return true;
    }
    for (const node of puzzle.nodes) {
      if (Math.hypot(wx - (cx + node.dx), wz - (cz + node.dz)) < 2.6 + extraPad) return true;
    }
    if (
      puzzle.pushStartDx !== undefined &&
      puzzle.pushStartDz !== undefined &&
      Math.hypot(wx - (cx + puzzle.pushStartDx), wz - (cz + puzzle.pushStartDz)) < 2.8 + extraPad
    ) {
      return true;
    }
    if (
      puzzle.pushTargetDx !== undefined &&
      puzzle.pushTargetDz !== undefined &&
      Math.hypot(wx - (cx + puzzle.pushTargetDx), wz - (cz + puzzle.pushTargetDz)) < 2.8 + extraPad
    ) {
      return true;
    }
  }
  for (const trap of getIslandTrapSpecs(island.id)) {
    if (Math.hypot(wx - (cx + trap.dx), wz - (cz + trap.dz)) < trap.radius + 1.8 + extraPad) {
      return true;
    }
    if (
      trap.endDx !== undefined &&
      trap.endDz !== undefined &&
      Math.hypot(wx - (cx + trap.endDx), wz - (cz + trap.endDz)) < trap.radius + 1.8 + extraPad
    ) {
      return true;
    }
  }
  for (const toy of ARCHIPELAGO_BOUNCE_TOYS) {
    if (toy.islandId === island.id && Math.hypot(wx - (cx + toy.dx), wz - (cz + toy.dz)) < toy.radius + 1.6 + extraPad) {
      return true;
    }
  }

  // 8. Lost Compass setpiece corridor on Compass Atoll
  if (island.id === 'compass-atoll') {
    const sp = COMPASS_ATOLL_SETPIECE;
    if (Math.abs(wx - (cx + sp.templeWall.dx)) < 7.8 + extraPad && Math.abs(wz - (cz + sp.templeWall.dz)) < 5.6 + extraPad) {
      return true;
    }
    if (Math.hypot(wx - (cx + sp.pedestal.dx), wz - (cz + sp.pedestal.dz)) < 3.2 + extraPad) return true;
    if (Math.hypot(wx - (cx + sp.pressurePlate.dx), wz - (cz + sp.pressurePlate.dz)) < 2.6 + extraPad) return true;
    if (Math.hypot(wx - (cx + sp.chest.dx), wz - (cz + sp.chest.dz)) < 3.0 + extraPad) return true;
    for (const stone of LOST_COMPASS_FOLLOW_TRAIL_OFFSETS) {
      if (Math.hypot(wx - (cx + stone.dx), wz - (cz + stone.dz)) < 2.6 + extraPad) return true;
    }
  }

  return false;
}

const ISLAND_FLORA_CONFIGS: Record<
  Exclude<ArchipelagoIslandSpec['id'], 'lighthouse-port'>,
  Omit<IslandFloraProfile, 'islandId' | 'seed'>
> = {
  'lantern-cove': {
    biomeLabel: 'Coral Torii & Tropical Bay',
    speciesMix: ['coastal-palm', 'twisted-cypress', 'hibiscus-fern', 'coral-seashell'],
    grassCount: 190,
    fernCount: 84,
    flowerCount: 78,
    pebbleCount: 84,
    driftwoodCount: 34,
    groundPatchCount: 44,
    vineCurtainCount: 6,
    floraPalette: [0xfb7185, 0xfda4af, 0xfde047, 0x38bdf8],
    patchPalette: [0x46b877, 0x62cf8b, 0xebd29b],
  },
  'compass-atoll': {
    biomeLabel: 'Jungle Canyon & Navigator Cliff',
    speciesMix: ['curved-palm', 'twisted-cypress', 'highland-pine', 'hanging-liana'],
    grassCount: 210,
    fernCount: 96,
    flowerCount: 84,
    pebbleCount: 88,
    driftwoodCount: 38,
    groundPatchCount: 52,
    vineCurtainCount: 9,
    floraPalette: [0xf9a8d4, 0xfdba74, 0xfde047, 0x93c5fd],
    patchPalette: [0x4ca65a, 0x6cc269, 0x86a35e],
  },
  'mist-observatory': {
    biomeLabel: 'Cloudcrest Pine Bluff & Orrery',
    speciesMix: ['alpine-pine', 'quartz-cluster', 'mist-fern', 'bluebell-tuft'],
    grassCount: 185,
    fernCount: 76,
    flowerCount: 64,
    pebbleCount: 90,
    driftwoodCount: 28,
    groundPatchCount: 44,
    vineCurtainCount: 5,
    floraPalette: [0x93c5fd, 0xe0f2fe, 0xa7f3d0, 0xc4b5fd],
    patchPalette: [0x58a884, 0x76b89a, 0x9cb1bd],
  },
  'aurora-citadel': {
    biomeLabel: 'Starlight Crystal Highlands',
    speciesMix: ['aurora-crystal', 'boreal-pine', 'luminescent-fern', 'prism-bloom'],
    grassCount: 175,
    fernCount: 72,
    flowerCount: 70,
    pebbleCount: 92,
    driftwoodCount: 24,
    groundPatchCount: 46,
    vineCurtainCount: 4,
    floraPalette: [0xc084fc, 0x818cf8, 0x34d399, 0xf0abfc],
    patchPalette: [0x5e7bc4, 0x66a39a, 0x9080c4],
  },
  'oasis-dunes': {
    biomeLabel: 'Sun-Baked Dunes & Desert Oasis',
    speciesMix: ['saguaro-cactus', 'desert-acacia', 'agave-rosette', 'sandstone-scree'],
    grassCount: 150,
    fernCount: 62,
    flowerCount: 42,
    pebbleCount: 96,
    driftwoodCount: 30,
    groundPatchCount: 42,
    vineCurtainCount: 2,
    floraPalette: [0xfbbf24, 0xf97316, 0xfef08a, 0xfb7185],
    patchPalette: [0xdec287, 0xcba66b, 0x9bb366],
  },
  'coral-lagoon': {
    biomeLabel: 'Emerald Reef & Bamboo Totem',
    speciesMix: ['emerald-palm', 'bamboo-grove', 'reef-fern', 'coral-driftwood'],
    grassCount: 205,
    fernCount: 92,
    flowerCount: 82,
    pebbleCount: 84,
    driftwoodCount: 38,
    groundPatchCount: 48,
    vineCurtainCount: 8,
    floraPalette: [0x2dd4bf, 0xf9a8d4, 0xfde047, 0xfb7185],
    patchPalette: [0x38b57d, 0x5ecc92, 0xe8d3a2],
  },
  'citrus-harbor': {
    biomeLabel: 'Mediterranean Terracotta Groves',
    speciesMix: ['twisted-cypress', 'citrus-tree', 'terracotta-urn', 'sunflower-patch'],
    grassCount: 185,
    fernCount: 80,
    flowerCount: 88,
    pebbleCount: 78,
    driftwoodCount: 30,
    groundPatchCount: 46,
    vineCurtainCount: 7,
    floraPalette: [0xfb923c, 0xfacc15, 0xf43f5e, 0xfef08a],
    patchPalette: [0x70ba5f, 0x92c46e, 0xd8c394],
  },
  'frost-hearth': {
    biomeLabel: 'Nordic Timber & Glacial Runes',
    speciesMix: ['frosted-pine', 'glacial-crystal', 'snow-sprig', 'ice-cairn'],
    grassCount: 165,
    fernCount: 58,
    flowerCount: 36,
    pebbleCount: 94,
    driftwoodCount: 32,
    groundPatchCount: 44,
    vineCurtainCount: 0,
    floraPalette: [0xbae6fd, 0x7dd3fc, 0xf8fafc, 0xfdba74],
    patchPalette: [0xdde9f5, 0xbcd3e8, 0x87a4bf],
  },
};

/**
 * Single-source-of-truth coordinate registry for all 3-tier archipelago island
 * dressing props, summit landmark towers, retaining walls, campfires, cargo,
 * pier bollards, and neighboring horizon mini-islets.
 *
 * Shared between Three.js rendering (`compassAtollWorldDressing.ts`,
 * `archipelagoIslandDressing.ts`), anchored cat colliders
 * (`getIslandDressingColliders`), and open-sea ship collision/routing.
 */
export function buildIslandDressingLayout(island: ArchipelagoIslandSpec): IslandDressingLayout {
  const isCompassAtoll = island.id === 'compass-atoll';
  const cx = island.center.x;
  const cz = island.center.z;
  const scaleR = island.radius / 68;

  // Summit landmark tower placed cleanly behind beacon plinth & pillars
  const wtX = island.beaconPos.x;
  const wtZ = island.beaconPos.z + (isCompassAtoll ? 6.4 : 5.8);
  const wtBaseRadius =
    island.id === 'compass-atoll'
      ? 5.05
      : island.id === 'oasis-dunes'
        ? 4.05
        : island.id === 'frost-hearth'
          ? 4.6
          : island.id === 'mist-observatory'
            ? 4.3
            : island.id === 'citrus-harbor'
              ? 3.1
              : island.id === 'coral-lagoon'
                ? 3.9
                : island.id === 'aurora-citadel'
                  ? 4.4
                  : 4.1;

  // 4 summit banners framing the upper cliff monument
  const bannerCoords: Array<[number, number]> = isCompassAtoll
    ? [
        [cx - 8.5, cz + 22.0],
        [cx + 8.5, cz + 22.0],
        [cx - 11.0, cz + 32.5],
        [cx + 11.0, cz + 32.5],
      ]
    : [
        [island.hillCenter.x - 9.2 * scaleR, island.hillCenter.z - 6.2 * scaleR],
        [island.hillCenter.x + 9.2 * scaleR, island.hillCenter.z - 6.2 * scaleR],
        [island.hillCenter.x - 11.2 * scaleR, island.hillCenter.z + 6.2 * scaleR],
        [island.hillCenter.x + 11.2 * scaleR, island.hillCenter.z + 6.2 * scaleR],
      ];
  const bannerHeight = isCompassAtoll ? 5.2 : 4.9;
  const banners = bannerCoords.map(([x, z], idx) => ({
    id: `${island.id}-banner-${idx}`,
    x,
    z,
    height: bannerHeight,
    idx,
  }));

  // Retaining terrace walls flanking the Tier 1 -> Tier 2 ascent steps
  const wallHalfX = isCompassAtoll ? 3.1 : 2.8 * scaleR;
  const wallOffsets = isCompassAtoll ? [-18.5, -12.0, 12.0, 18.5] : [-18.2 * scaleR, -11.6 * scaleR, 11.6 * scaleR, 18.2 * scaleR];
  const wallZBase = isCompassAtoll ? cz - 25.5 : cz - 25.5 * scaleR;
  const retainingWalls: IslandDressingWallItem[] = wallOffsets.map((wdx, idx) => ({
    id: `${island.id}-retaining-wall-${idx}`,
    x: cx + wdx,
    z: wallZBase + Math.abs(wdx) * 0.08,
    halfX: wallHalfX,
    halfZ: 0.72,
    height: 2.2,
    yaw: idx < 2 ? 0.14 : -0.14,
  }));

  // Pier mooring bollards along each island's actual pier coordinates
  const pierLen = Math.max(2, island.pierEndZ - island.pierStartZ);
  const pierBollards: Array<{ id: string; x: number; z: number }> = [];
  [-1.9, 1.9].forEach((rx, sIdx) => {
    for (let p = 0; p < 4; p++) {
      const bz = isCompassAtoll
        ? island.center.z - 71.0 + p * 2.8
        : island.pierStartZ + 0.7 + (p / 3) * (pierLen - 1.4);
      pierBollards.push({
        id: `${island.id}-bollard-${sIdx}-${p}`,
        x: cx + rx,
        z: bz,
      });
    }
  });

  // Overturned beach rowboat / skiff on the landing beach cove
  const coveZ = isCompassAtoll ? cz - 58.0 : cz - 54.0 * scaleR;
  const boatX = isCompassAtoll ? cx - 11.5 : cx - 10.6 * scaleR;
  const boatZ = isCompassAtoll ? coveZ + 4.2 : coveZ + 4.0 * scaleR;
  const beachBoat = {
    id: `${island.id}-beach-boat`,
    x: boatX,
    z: boatZ,
    yaw: isCompassAtoll ? 0.45 : 0.42,
    halfX: isCompassAtoll ? 2.1 : 2.0,
    halfZ: isCompassAtoll ? 1.1 : 1.05,
    height: 1.25,
  };

  // Campfire clearing + 2 log benches
  const campX = isCompassAtoll ? cx + 15.5 : cx + 14.5 * scaleR;
  const campZ = isCompassAtoll ? cz - 19.5 : cz - 19.2 * scaleR;
  const campfire =
    isCompassAtoll || !isInsideWaterFeature(island, campX, campZ, 2.2)
      ? {
          id: `${island.id}-campfire`,
          x: campX,
          z: campZ,
          ringRadius: 1.25,
          benches: [0.6, 3.7].map((ang, bIdx) => ({
            id: `${island.id}-camp-bench-${bIdx}`,
            x: campX + Math.cos(ang + 1.5) * (isCompassAtoll ? 2.5 : 2.4),
            z: campZ + Math.sin(ang + 1.5) * (isCompassAtoll ? 2.5 : 2.4),
            yaw: ang,
            radius: 0.72,
          })),
        }
      : null;

  // Beach cove harbor cargo clusters
  const coveOffsets: Array<[number, number]> = isCompassAtoll
    ? [
        [4.4, -61.5], [5.3, -61.2], [4.9, -60.3], [-4.8, -60.8],
        [-5.6, -59.9], [11.2, -55.5], [12.0, -54.8], [-10.2, -53.0],
      ]
    : [
        [4.4 * scaleR, -56.5 * scaleR], [5.3 * scaleR, -55.8 * scaleR], [4.9 * scaleR, -54.8 * scaleR], [-4.8 * scaleR, -56.0 * scaleR],
        [-5.7 * scaleR, -55.0 * scaleR], [10.6 * scaleR, -50.5 * scaleR], [11.5 * scaleR, -49.8 * scaleR], [-9.8 * scaleR, -48.5 * scaleR],
      ];
  const coveCargo: IslandDressingCargoItem[] = [];
  coveOffsets.forEach(([dx, dz], idx) => {
    const wx = cx + dx;
    const wz = cz + dz;
    if (!isCompassAtoll && isInsideWaterFeature(island, wx, wz, 1.1)) return;
    coveCargo.push({
      id: `${island.id}-cove-cargo-${idx}`,
      kind: idx % 3 === 0 ? 'barrel' : idx % 3 === 1 ? 'crate' : 'sack',
      x: wx,
      z: wz,
      yaw: idx % 3 === 0 ? idx * 0.6 : idx * 0.45,
      scale: idx % 3 === 0 ? 0.92 + (idx % 2) * 0.16 : idx % 3 === 1 ? 0.9 + (idx % 2) * 0.22 : 1.0,
    });
  });

  // Village supply cargo clusters
  const villageOffsets: Array<[number, number]> = isCompassAtoll
    ? [
        [-12.2, -21.8], [-11.5, -22.6], [-13.0, -19.2], [-12.6, -18.2],
        [10.8, -19.8], [11.6, -18.9], [10.4, -17.6], [19.2, -16.4],
        [18.4, -17.2], [6.4, -22.5], [7.2, -21.8], [-6.8, -22.4],
        [-25.5, -16.5], [-26.4, -15.8], [26.2, -16.8], [25.4, -15.6],
        [-29.2, 9.5], [-28.0, 10.6], [28.4, 8.8], [29.6, 9.9],
      ]
    : [
        [-12.2 * scaleR, -21.5 * scaleR], [-11.4 * scaleR, -22.4 * scaleR], [-13.0 * scaleR, -19.0 * scaleR], [-12.5 * scaleR, -18.0 * scaleR],
        [10.8 * scaleR, -19.6 * scaleR], [11.6 * scaleR, -18.8 * scaleR], [10.4 * scaleR, -17.4 * scaleR], [19.0 * scaleR, -16.2 * scaleR],
        [18.2 * scaleR, -17.0 * scaleR], [6.4 * scaleR, -22.2 * scaleR], [7.2 * scaleR, -21.6 * scaleR], [-6.8 * scaleR, -22.0 * scaleR],
        [-24.8 * scaleR, -16.0 * scaleR], [-25.6 * scaleR, -15.2 * scaleR], [25.2 * scaleR, -16.2 * scaleR], [24.4 * scaleR, -15.2 * scaleR],
        [-28.0 * scaleR, 9.2 * scaleR], [-27.0 * scaleR, 10.2 * scaleR], [27.4 * scaleR, 8.6 * scaleR], [28.6 * scaleR, 9.6 * scaleR],
      ];
  const villageCargo: IslandDressingCargoItem[] = [];
  villageOffsets.forEach(([dx, dz], idx) => {
    const wx = cx + dx;
    const wz = cz + dz;
    if (!isCompassAtoll && isInsideWaterFeature(island, wx, wz, 1.1)) return;
    villageCargo.push({
      id: `${island.id}-vil-cargo-${idx}`,
      kind: idx % 4 === 0 ? 'barrel' : idx % 4 === 1 ? 'crate' : idx % 4 === 2 ? 'sack' : 'rope',
      x: wx,
      z: wz,
      yaw: idx % 4 === 0 ? idx * 0.5 : idx * 0.7,
      scale: idx % 4 === 2 ? 1.06 : 0.95,
    });
  });

  // Lantern posts lining the ascent path from cove -> village -> summit
  const lanternRaw: Array<[number, number]> = isCompassAtoll
    ? [
        [cx - 3.4, coveZ - 4.2], [cx + 3.4, coveZ - 4.2],
        [cx - 4.2, cz - 46.5], [cx + 4.2, cz - 46.5],
        [cx - 4.2, cz - 25.2], [cx + 4.2, cz - 25.2],
        [cx - 4.8, cz - 18.0], [cx + 4.8, cz - 18.0],
        [cx - 5.5, cz - 8.5], [cx + 5.5, cz - 8.5],
        [cx - 5.2, cz + 3.8], [cx + 5.2, cz + 3.8],
        [cx - 4.6, cz + 15.8], [cx + 4.6, cz + 15.8],
        [cx - 5.8, cz + 24.5], [cx + 5.8, cz + 24.5],
      ]
    : [
        [cx - 3.4 * scaleR, coveZ - 4.0 * scaleR], [cx + 3.4 * scaleR, coveZ - 4.0 * scaleR],
        [cx - 4.2 * scaleR, cz - 44.5 * scaleR], [cx + 4.2 * scaleR, cz - 44.5 * scaleR],
        [cx - 4.2 * scaleR, cz - 25.0 * scaleR], [cx + 4.2 * scaleR, cz - 25.0 * scaleR],
        [cx - 4.8 * scaleR, cz - 17.8 * scaleR], [cx + 4.8 * scaleR, cz - 17.8 * scaleR],
        [cx - 5.4 * scaleR, cz - 8.2 * scaleR], [cx + 5.4 * scaleR, cz - 8.2 * scaleR],
        [cx - 5.2 * scaleR, cz + 4.0 * scaleR], [cx + 5.2 * scaleR, cz + 4.0 * scaleR],
        [cx - 4.6 * scaleR, cz + 15.8 * scaleR], [cx + 4.6 * scaleR, cz + 15.8 * scaleR],
        [cx - 5.6 * scaleR, cz + 23.8 * scaleR], [cx + 5.6 * scaleR, cz + 23.8 * scaleR],
      ];
  const lanternPosts = lanternRaw
    .filter(([wx, wz]) => isCompassAtoll || !isInsideWaterFeature(island, wx, wz, 1.2))
    .map(([x, z], idx) => ({ id: `${island.id}-lantern-${idx}`, x, z }));

  // Directional signposts
  const signposts = isCompassAtoll
    ? [
        { id: `${island.id}-sign-0`, x: cx + 3.2, z: coveZ + 3.4, yaw: -0.5 },
        { id: `${island.id}-sign-1`, x: cx - 4.4, z: cz - 22.8, yaw: 0.55 },
        { id: `${island.id}-sign-2`, x: cx + 5.8, z: cz + 4.8, yaw: -0.35 },
      ]
    : [
        { id: `${island.id}-sign-0`, x: cx + 3.2 * scaleR, z: coveZ + 3.2 * scaleR, yaw: -0.5 },
        { id: `${island.id}-sign-1`, x: cx - 4.4 * scaleR, z: cz - 22.5 * scaleR, yaw: 0.55 },
        { id: `${island.id}-sign-2`, x: cx + 5.6 * scaleR, z: cz + 4.8 * scaleR, yaw: -0.35 },
      ];

  // Brass lookout spyglass tripod on upper cliff overlook
  const spyglass = {
    id: `${island.id}-spyglass`,
    x: isCompassAtoll ? cx - 5.2 : cx - 5.2 * scaleR,
    z: isCompassAtoll ? cz + 18.8 : cz + 18.8 * scaleR,
  };

  // 3 Neighboring horizon mini-islets (used by BOTH 3D visuals AND open-sea ship collisions!)
  // Staggered channel offsets guarantee generous open-water clearance between all 24 islets & 8 islands.
  const isletOffsets: Record<
    string,
    {
      arch: [number, number, number, number];
      wreck: [number, number, number, number];
      spire: [number, number, number, number];
    }
  > = {
    'lantern-cove': {
      arch: [-(island.radius + 29), -8, 13.5, 13.5],
      wreck: [island.radius + 14, -36, 10.8, 9.0],
      spire: [island.radius + 14, island.radius + 12, 9.4, 22.0],
    },
    'compass-atoll': {
      arch: [-88, 28, 15.5, 15.0],
      wreck: [92, -36, 12.2, 9.5],
      spire: [84, 66, 10.6, 24.5],
    },
    'mist-observatory': {
      arch: [-(island.radius + 23), 34, 13.5, 13.5],
      wreck: [island.radius + 29, -6, 10.8, 9.0],
      spire: [island.radius + 16, island.radius + 10, 9.4, 22.0],
    },
    'aurora-citadel': {
      arch: [-(island.radius + 29), -8, 13.5, 13.5],
      wreck: [island.radius + 29, -6, 10.8, 9.0],
      spire: [island.radius + 16, island.radius + 10, 9.4, 22.0],
    },
    'oasis-dunes': {
      arch: [-(island.radius + 29), -8, 13.5, 13.5],
      wreck: [island.radius + 29, -6, 10.8, 9.0],
      spire: [45, island.radius + 28, 9.4, 22.0],
    },
    'coral-lagoon': {
      arch: [-(island.radius + 29), -8, 13.5, 13.5],
      wreck: [island.radius + 29, -6, 10.8, 9.0],
      spire: [island.radius + 16, island.radius + 10, 9.4, 22.0],
    },
    'citrus-harbor': {
      arch: [-(island.radius + 29), -8, 13.5, 13.5],
      wreck: [island.radius + 22, -42, 10.8, 9.0],
      spire: [island.radius + 16, island.radius + 10, 9.4, 22.0],
    },
    'frost-hearth': {
      arch: [-(island.radius + 19), 34, 13.5, 13.5],
      wreck: [island.radius + 29, -6, 10.8, 9.0],
      spire: [island.radius + 16, island.radius + 10, 9.4, 22.0],
    },
  };
  const cfg = isletOffsets[island.id] ?? {
    arch: [-(island.radius + 29), -8, 13.5, 13.5],
    wreck: [island.radius + 29, -6, 10.8, 9.0],
    spire: [island.radius + 16, island.radius + 10, 9.4, 22.0],
  };
  const horizonIslets: [IslandDressingIsletSpec, IslandDressingIsletSpec, IslandDressingIsletSpec] = [
    {
      id: `${island.id}-islet-arch`,
      islandId: island.id,
      kind: 'arch',
      label: `${island.name} Sea-Arch Islet`,
      x: cx + cfg.arch[0],
      z: cz + cfg.arch[1],
      radius: cfg.arch[2],
      height: cfg.arch[3],
    },
    {
      id: `${island.id}-islet-wreck`,
      islandId: island.id,
      kind: 'wreck',
      label: isCompassAtoll ? `${island.name} Sunken Wreck Shoal` : `${island.name} Wreck Shoal`,
      x: cx + cfg.wreck[0],
      z: cz + cfg.wreck[1],
      radius: cfg.wreck[2],
      height: cfg.wreck[3],
    },
    {
      id: `${island.id}-islet-spire`,
      islandId: island.id,
      kind: 'spire',
      label: isCompassAtoll ? `${island.name} Ruin Spire Stack` : `${island.name} Spire Stack`,
      x: cx + cfg.spire[0],
      z: cz + cfg.spire[1],
      radius: cfg.spire[2],
      height: cfg.spire[3],
    },
  ];

  const seed = seedFromIslandId(island.id);
  const rand = mulberry32Layout(seed);

  // Biome fences framing cliff overlooks & terraces (kept clear of protected paths)
  const fences: IslandFenceSegmentSpec[] = [];
  const fenceCandidates: Array<[number, number, number, number]> = [
    [-9.2 * scaleR, -31.5 * scaleR, 4.4 * scaleR, 0.16],
    [9.2 * scaleR, -31.5 * scaleR, 4.4 * scaleR, -0.16],
    [-19.5 * scaleR, 14.5 * scaleR, 4.2 * scaleR, -0.35],
    [19.5 * scaleR, 14.5 * scaleR, 4.2 * scaleR, 0.35],
    [-25.5 * scaleR, -28.0 * scaleR, 3.8 * scaleR, 0.45],
    [25.5 * scaleR, -28.0 * scaleR, 3.8 * scaleR, -0.45],
  ];
  fenceCandidates.forEach(([dx, dz, len, yaw], idx) => {
    const wx = cx + dx;
    const wz = cz + dz;
    if (isIslandCoordProtected(island, wx, wz, 0.4)) return;
    fences.push({
      id: `${island.id}-fence-${idx}`,
      x: Number(wx.toFixed(2)),
      z: Number(wz.toFixed(2)),
      length: Number(len.toFixed(2)),
      yaw,
    });
  });

  // Mossy stone guardian statues flanking upper cliff / terrace flanks
  const statues: IslandStatueSpec[] = [];
  const statueCandidates: Array<[number, number, number]> = [
    [-7.6 * scaleR, 12.2 * scaleR, 0.42],
    [7.6 * scaleR, 12.2 * scaleR, -0.42],
    [-20.8 * scaleR, -12.0 * scaleR, 0.8],
  ];
  statueCandidates.forEach(([dx, dz, yaw], idx) => {
    const wx = cx + dx;
    const wz = cz + dz;
    if (isIslandCoordProtected(island, wx, wz, 0.5)) return;
    statues.push({
      id: `${island.id}-statue-${idx}`,
      label: `${island.name} Guardian Statue`,
      x: Number(wx.toFixed(2)),
      z: Number(wz.toFixed(2)),
      scale: 0.92 + (idx % 2) * 0.14,
      yaw,
    });
  });

  // Unique biome hero landmarks & meso props
  const heroProps: IslandBiomeExtraSpec[] = [];
  const heroSpotX = cx - 18.5 * scaleR;
  const heroSpotZ = cz - 11.0 * scaleR;
  if (!isIslandCoordProtected(island, heroSpotX, heroSpotZ, 0.6)) {
    heroProps.push({
      id: `${island.id}-hero-extra-0`,
      kind: 'hero-landmark',
      label: `${island.name} Courtyard Monument`,
      x: Number(heroSpotX.toFixed(2)),
      z: Number(heroSpotZ.toFixed(2)),
      scale: 1.0,
      yaw: 0.25,
      solidRadius: 1.25,
    });
  }

  // Additional biome-exclusive seeded meso silhouettes (cacti, crystals, urns, shrines, driftwood racks)
  const biomeKind: IslandBiomeExtraSpec['kind'] =
    island.climate === 'desert'
      ? 'cactus'
      : island.climate === 'aurora' || island.climate === 'mist' || island.climate === 'northern'
        ? 'crystal'
        : island.id === 'citrus-harbor'
          ? 'urn'
          : island.id === 'lantern-cove'
            ? 'lantern-shrine'
            : 'driftwood-rack';
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + rand() * 0.45;
    const rad = (24 + rand() * 20) * scaleR;
    const wx = cx + Math.cos(ang) * rad;
    const wz = cz + Math.sin(ang) * rad;
    if (isIslandCoordProtected(island, wx, wz, 0.8)) continue;
    heroProps.push({
      id: `${island.id}-biome-meso-${i}`,
      kind: biomeKind,
      label: `${island.name} Biome Accent`,
      x: Number(wx.toFixed(2)),
      z: Number(wz.toFixed(2)),
      scale: Number((0.92 + rand() * 0.35).toFixed(2)),
      yaw: Number((rand() * Math.PI * 2).toFixed(2)),
      solidRadius: biomeKind === 'driftwood-rack' ? 0.85 : 0.65,
    });
  }

  const baseFlora =
    island.id === 'lighthouse-port'
      ? ISLAND_FLORA_CONFIGS['lantern-cove']
      : ISLAND_FLORA_CONFIGS[island.id];

  const floraProfile: IslandFloraProfile = {
    islandId: island.id,
    seed,
    ...baseFlora,
  };

  return {
    islandId: island.id,
    isCompassAtoll,
    scaleR,
    summitTower: {
      id: `${island.id}-summit-tower`,
      label: `${island.name} Summit Tower`,
      x: wtX,
      z: wtZ,
      baseRadius: wtBaseRadius,
      height: 18.0,
    },
    banners,
    retainingWalls,
    pierBollards,
    beachBoat,
    campfire,
    coveCargo,
    villageCargo,
    lanternPosts,
    signposts,
    spyglass,
    fences,
    statues,
    heroProps,
    floraProfile,
    horizonIslets,
  };
}

/**
 * Generates anchored cylinder & box colliders for every solid dressing prop
 * on an offshore island so the cat never clips through towers, walls, bollards,
 * campfires, overturned boats, barrels/crates/sacks, lantern posts, or signposts.
 */
export function getIslandDressingColliders(
  island: ArchipelagoIslandSpec,
  terrainHeightAt: (x: number, z: number) => number
): { cylinders: CylinderCollider[]; boxes: BoxCollider[] } {
  const layout = buildIslandDressingLayout(island);
  const cylinders: CylinderCollider[] = [];
  const boxes: BoxCollider[] = [];

  // 1. Summit landmark tower bastion (large cylinder anchored deep into peak slope)
  cylinders.push(
    createAnchoredCylinderEntity({
      id: layout.summitTower.id,
      label: layout.summitTower.label,
      x: layout.summitTower.x,
      z: layout.summitTower.z,
      radius: layout.summitTower.baseRadius,
      height: layout.summitTower.height,
      terrainHeightAt,
      sinkOffset: 0.55,
      minYPad: 0.85,
      kind: 'dome',
    }).collider
  );

  // 2. Summit banner poles
  for (const bn of layout.banners) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: bn.id,
        label: `${island.name} Banner Pole`,
        x: bn.x,
        z: bn.z,
        radius: 0.22,
        height: bn.height,
        terrainHeightAt,
        sinkOffset: 0.12,
        minYPad: 0.45,
        kind: 'lamp',
      }).collider
    );
  }

  // 3. Retaining terrace walls
  for (const wall of layout.retainingWalls) {
    boxes.push(
      createAnchoredBoxEntity({
        id: wall.id,
        label: `${island.name} Retaining Wall`,
        x: wall.x,
        z: wall.z,
        halfX: wall.halfX,
        halfZ: wall.halfZ,
        height: wall.height,
        terrainHeightAt,
        sinkOffset: 0.85,
        minYPad: 0.75,
        walkableTop: false,
        kind: 'wall',
      }).collider
    );
  }

  // 4. Pier mooring bollards (fixed to pier deck Y=0.28)
  for (const b of layout.pierBollards) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: b.id,
        label: `${island.name} Mooring Bollard`,
        x: b.x,
        z: b.z,
        radius: 0.22,
        height: 1.0,
        baseY: 0.18,
        sinkOffset: 0.08,
        minYPad: 0.4,
        kind: 'prop',
      }).collider
    );
  }

  // 5. Overturned beach boat / skiff
  boxes.push(
    createAnchoredBoxEntity({
      id: layout.beachBoat.id,
      label: `${island.name} Beached Rowboat`,
      x: layout.beachBoat.x,
      z: layout.beachBoat.z,
      halfX: layout.beachBoat.halfX,
      halfZ: layout.beachBoat.halfZ,
      height: layout.beachBoat.height,
      terrainHeightAt,
      sinkOffset: 0.14,
      minYPad: 0.45,
      walkableTop: false,
      kind: 'prop',
    }).collider
  );

  // 6. Campfire stone ring & log benches
  if (layout.campfire) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: layout.campfire.id,
        label: `${island.name} Campfire Pit`,
        x: layout.campfire.x,
        z: layout.campfire.z,
        radius: layout.campfire.ringRadius,
        height: 1.1,
        terrainHeightAt,
        sinkOffset: 0.08,
        minYPad: 0.45,
        kind: 'prop',
      }).collider
    );
    for (const bench of layout.campfire.benches) {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: bench.id,
          label: `${island.name} Log Bench`,
          x: bench.x,
          z: bench.z,
          radius: bench.radius,
          height: 0.56,
          terrainHeightAt,
          sinkOffset: 0.06,
          minYPad: 0.4,
          kind: 'prop',
        }).collider
      );
    }
  }

  // 7. Harbor & village solid cargo (skip flat rope coils so cat can step over coiled rope)
  const addCargoCollider = (item: IslandDressingCargoItem) => {
    if (item.kind === 'rope') return;
    if (item.kind === 'barrel') {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: item.id,
          label: `${island.name} Cargo Barrel`,
          x: item.x,
          z: item.z,
          radius: 0.36 * item.scale,
          height: 0.8 * item.scale,
          terrainHeightAt,
          sinkOffset: 0.06,
          minYPad: 0.4,
          kind: 'prop',
        }).collider
      );
    } else if (item.kind === 'crate') {
      const h = 0.39 * item.scale;
      boxes.push(
        createAnchoredBoxEntity({
          id: item.id,
          label: `${island.name} Cargo Crate`,
          x: item.x,
          z: item.z,
          halfX: h,
          halfZ: h,
          height: 0.72 * item.scale,
          terrainHeightAt,
          sinkOffset: 0.05,
          minYPad: 0.4,
          walkableTop: false,
          kind: 'crate',
        }).collider
      );
    } else {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: item.id,
          label: `${island.name} Supply Sack`,
          x: item.x,
          z: item.z,
          radius: 0.34 * item.scale,
          height: 0.55 * item.scale,
          terrainHeightAt,
          sinkOffset: 0.05,
          minYPad: 0.35,
          kind: 'prop',
        }).collider
      );
    }
  };
  layout.coveCargo.forEach(addCargoCollider);
  layout.villageCargo.forEach(addCargoCollider);

  // 8. Lantern posts, signposts, and lookout spyglass tripod
  for (const lp of layout.lanternPosts) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: lp.id,
        label: `${island.name} Lantern Post`,
        x: lp.x,
        z: lp.z,
        radius: 0.18,
        height: 2.5,
        terrainHeightAt,
        sinkOffset: 0.08,
        minYPad: 0.45,
        kind: 'lamp',
      }).collider
    );
  }
  for (const sp of layout.signposts) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: sp.id,
        label: `${island.name} Signpost`,
        x: sp.x,
        z: sp.z,
        radius: 0.18,
        height: 1.9,
        terrainHeightAt,
        sinkOffset: 0.08,
        minYPad: 0.45,
        kind: 'lamp',
      }).collider
    );
  }
  cylinders.push(
    createAnchoredCylinderEntity({
      id: layout.spyglass.id,
      label: `${island.name} Lookout Spyglass`,
      x: layout.spyglass.x,
      z: layout.spyglass.z,
      radius: 0.28,
      height: 1.45,
      terrainHeightAt,
      sinkOffset: 0.08,
      minYPad: 0.4,
      kind: 'prop',
    }).collider
  );

  // 9. Biome fences, mossy guardian statues, and unique solid meso props
  for (const fn of layout.fences) {
    const absCos = Math.abs(Math.cos(fn.yaw));
    const absSin = Math.abs(Math.sin(fn.yaw));
    const hx = (fn.length * 0.5) * absCos + 0.18 * absSin;
    const hz = (fn.length * 0.5) * absSin + 0.18 * absCos;
    boxes.push(
      createAnchoredBoxEntity({
        id: fn.id,
        label: `${island.name} Terrace Fence`,
        x: fn.x,
        z: fn.z,
        halfX: hx,
        halfZ: hz,
        height: 1.0,
        terrainHeightAt,
        sinkOffset: 0.08,
        minYPad: 0.45,
        walkableTop: false,
        kind: 'wall',
      }).collider
    );
  }

  for (const st of layout.statues) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: st.id,
        label: st.label,
        x: st.x,
        z: st.z,
        radius: 0.62 * st.scale,
        height: 2.0 * st.scale,
        terrainHeightAt,
        sinkOffset: 0.1,
        minYPad: 0.5,
        kind: 'prop',
      }).collider
    );
  }

  for (const hp of layout.heroProps) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: hp.id,
        label: hp.label,
        x: hp.x,
        z: hp.z,
        radius: hp.solidRadius * hp.scale,
        height: 2.2 * hp.scale,
        terrainHeightAt,
        sinkOffset: 0.12,
        minYPad: 0.5,
        kind: 'prop',
      }).collider
    );
  }

  // 10. Island puzzle pedestals (mirror-align mirrors & center plinth; sequence chests)
  const puzzle = getIslandPuzzleSpec(island.id);
  if (puzzle) {
    if (puzzle.kind === 'mirror-align') {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: `${puzzle.id}-center`,
          label: `${puzzle.title} Focus Plinth`,
          x: island.center.x + puzzle.centerDx,
          z: island.center.z + puzzle.centerDz,
          radius: 0.92,
          height: 2.1,
          terrainHeightAt,
          sinkOffset: 0.12,
          minYPad: 0.45,
          kind: 'prop',
        }).collider
      );
      puzzle.nodes.forEach((node) => {
        cylinders.push(
          createAnchoredCylinderEntity({
            id: node.id,
            label: node.label,
            x: island.center.x + node.dx,
            z: island.center.z + node.dz,
            radius: 0.56,
            height: 1.65,
            terrainHeightAt,
            sinkOffset: 0.1,
            minYPad: 0.45,
            kind: 'prop',
          }).collider
        );
      });
    } else if (puzzle.kind === 'sequence-stones') {
      boxes.push(
        createAnchoredBoxEntity({
          id: `${puzzle.id}-chest`,
          label: `${puzzle.title} Reward Chest`,
          x: island.center.x + puzzle.centerDx,
          z: island.center.z + puzzle.centerDz,
          halfX: 0.72,
          halfZ: 0.5,
          height: 0.92,
          terrainHeightAt,
          sinkOffset: 0.08,
          minYPad: 0.4,
          walkableTop: false,
          kind: 'crate',
        }).collider
      );
    }
  }

  return { cylinders, boxes };
}

/**
 * Returns all 24 neighboring horizon mini-islets across the 8 offshore islands
 * so ships in free-sail and autopilot routes never sail through sea-arches,
 * wreck shoals, or spire stacks.
 */
export function getAllHorizonMiniIslets(
  islands: readonly ArchipelagoIslandSpec[]
): IslandDressingIsletSpec[] {
  const out: IslandDressingIsletSpec[] = [];
  for (const isl of islands) {
    if (isl.id === 'lighthouse-port') continue;
    const layout = buildIslandDressingLayout(isl);
    out.push(...layout.horizonIslets);
  }
  return out;
}
