import type {
  ArchipelagoIslandId,
  ArchipelagoProgressState,
  CatOutfitId,
  CefrLevel,
  PreferredCefrChoice,
  UserProgress,
} from '../types/learning.ts';
import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { Vec3Town } from './catTownWorld.ts';
import {
  awardActivityProgress,
  evaluateUnlockedBadges,
  getTodayIso,
  updateMeowlandProgressInProgress,
} from './progressEngine.ts';
import { enqueueStumbleItemInProgress } from './retentionEngine.ts';

export type { ArchipelagoIslandId, ArchipelagoProgressState };

export type ArchipelagoTierLabel =
  | 'Hub'
  | 'A1–A2'
  | 'A2–B1'
  | 'B1'
  | 'B2'
  | 'B2–C1'
  | 'C1–C2';
export type ArchipelagoVoyagePhase = 'docked' | 'boarding' | 'sailing' | 'arriving';
export type ArchipelagoTreeKind = 'palm' | 'pine' | 'cypress';
export type ArchipelagoClimateId =
  | 'hub'
  | 'coral'
  | 'atoll'
  | 'mist'
  | 'aurora'
  | 'desert'
  | 'tropical'
  | 'subtropical'
  | 'northern';

export interface ArchipelagoLightingMood {
  skyHex: number;
  fogHex: number;
  ambientHex: number;
  sunHex: number;
  accentHex: string;
}

export interface ArchipelagoIslandTreeSpec {
  id: string;
  x: number;
  z: number;
  scale: number;
  kind: ArchipelagoTreeKind;
  frosted?: boolean;
}

export interface ArchipelagoIslandBoulderSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  icy?: boolean;
}

export interface ArchipelagoIslandPillarSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export type ArchipelagoBuildingKind =
  | 'cottage'
  | 'market-stall'
  | 'bazaar-tent'
  | 'stilt-hut'
  | 'villa'
  | 'pergola'
  | 'nordic-cabin'
  | 'hearth-stove'
  | 'garden-arch';

export interface ArchipelagoBuildingSpec {
  id: string;
  label: string;
  kind: ArchipelagoBuildingKind;
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  height: number;
  yaw?: number;
  wallColorHex?: number;
  roofColorHex?: number;
}

export interface ArchipelagoWaterFeatureSpec {
  id: string;
  label: string;
  kind: 'oasis' | 'lagoon' | 'garden-fountain' | 'ice-pond';
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  waterColorHex: number;
}

export interface ArchipelagoIslandDistrictSpec {
  id: string;
  shortName: string;
  name: string;
  subtitle: string;
  spawnPos: Vec3Town;
  yaw: number;
}

export interface ArchipelagoNpcSpec {
  id: string;
  hotspotId: string;
  name: string;
  roleTitle: string;
  variant: 'companionA' | 'companionB';
  outfits: CatOutfitId[];
  x: number;
  z: number;
  yaw: number;
  sentence: string;
}

export interface ArchipelagoIslandSpec {
  id: ArchipelagoIslandId;
  name: string;
  tierLabel: ArchipelagoTierLabel;
  badgeKey: string;
  climate: ArchipelagoClimateId;
  climateLabel: string;
  subtitle: string;
  center: { x: number; z: number };
  radius: number;
  peakY: number;
  hillCenter: { x: number; z: number };
  hillRadius: number;
  spawnPos: Vec3Town;
  boatDockPos: Vec3Town;
  boatDockYaw: number;
  pierStartZ: number;
  pierEndZ: number;
  beaconPos: Vec3Town;
  beaconColorHex: number;
  sandColorHex: number;
  turfColorHex: number;
  stoneColorHex: number;
  roofColorHex: number;
  silhouetteColorHex: number;
  lightingMood: ArchipelagoLightingMood;
  landmarkStyle:
    | 'lighthouse-hub'
    | 'coral-pavilion'
    | 'compass-terrace'
    | 'cloud-observatory'
    | 'aurora-colonnade'
    | 'desert-sun-arch'
    | 'tropical-overlook'
    | 'subtropical-belvedere'
    | 'northern-hearth-cairn';
  districts: ArchipelagoIslandDistrictSpec[];
  buildings: ArchipelagoBuildingSpec[];
  waterFeatures: ArchipelagoWaterFeatureSpec[];
  npcs: ArchipelagoNpcSpec[];
  trees: ArchipelagoIslandTreeSpec[];
  boulders: ArchipelagoIslandBoulderSpec[];
  pillars: ArchipelagoIslandPillarSpec[];
}

export interface ArchipelagoIslandChallenge {
  id: string;
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  cefr: CefrLevel;
  topic: string;
  prompt: string;
  audioPhrase: string;
  options: [string, string, string];
  correctAnswer: string;
  coachingNote: string;
  reviewTag: string;
  lessonId: string;
}

export interface ArchipelagoSailorMilestone {
  requiredBeacons: number;
  outfitId: CatOutfitId;
  label: string;
}

export const ARCHIPELAGO_SAILOR_MILESTONES: ArchipelagoSailorMilestone[] = [
  { requiredBeacons: 1, outfitId: 'sailor-scarf', label: 'Harbor Neckerchief' },
  { requiredBeacons: 2, outfitId: 'sailor-hat', label: 'Harbor Sailor Cap' },
  { requiredBeacons: 4, outfitId: 'sailor-jacket', label: 'Harbor Sailor Jacket' },
  { requiredBeacons: 6, outfitId: 'pilot-goggles', label: 'Navigator Sea Goggles' },
  { requiredBeacons: 8, outfitId: 'emblem-cape', label: 'Grand Voyager Crest Cape' },
];

export const ARCHIPELAGO_OFFSHORE_IDS: Exclude<ArchipelagoIslandId, 'lighthouse-port'>[] = [
  'lantern-cove',
  'compass-atoll',
  'mist-observatory',
  'aurora-citadel',
  'oasis-dunes',
  'coral-lagoon',
  'citrus-harbor',
  'frost-hearth',
];

export const ARCHIPELAGO_TOTAL_BEACONS = ARCHIPELAGO_OFFSHORE_IDS.length;

function buildOffshoreIslandSpec(cfg: {
  id: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  name: string;
  tierLabel: ArchipelagoTierLabel;
  badgeKey: string;
  climate: ArchipelagoClimateId;
  climateLabel: string;
  subtitle: string;
  cx: number;
  cz: number;
  radius: number;
  peakY: number;
  beaconColorHex: number;
  sandColorHex: number;
  turfColorHex: number;
  stoneColorHex: number;
  roofColorHex: number;
  silhouetteColorHex: number;
  lightingMood: ArchipelagoLightingMood;
  landmarkStyle: ArchipelagoIslandSpec['landmarkStyle'];
  villageName: string;
  hillName: string;
  buildingKinds: [
    ArchipelagoBuildingKind,
    ArchipelagoBuildingKind,
    ArchipelagoBuildingKind,
    ArchipelagoBuildingKind,
  ];
  buildingLabels: [string, string, string, string];
  buildingColors?: { wallHex?: number; roofHex?: number };
  waterFeatures: Array<{
    suffix: string;
    label: string;
    kind: ArchipelagoWaterFeatureSpec['kind'];
    dx: number;
    dz: number;
    radiusX: number;
    radiusZ: number;
    waterColorHex: number;
  }>;
  hearthStove?: {
    label: string;
    dx: number;
    dz: number;
  };
  trees: Array<{
    suffix: string;
    dx: number;
    dz: number;
    scale: number;
    kind: ArchipelagoTreeKind;
    frosted?: boolean;
  }>;
  boulders: Array<{
    suffix: string;
    dx: number;
    dz: number;
    radius: number;
    height: number;
    icy?: boolean;
  }>;
  pillarLabel: string;
  npcs: Array<{
    suffix: string;
    name: string;
    roleTitle: string;
    variant: 'companionA' | 'companionB';
    outfits: CatOutfitId[];
    dx: number;
    dz: number;
    yaw: number;
    sentence: string;
  }>;
}): ArchipelagoIslandSpec {
  const { id, cx, cz, radius, peakY } = cfg;
  // Layout scale relative to the original 26m island, so widening an island
  // spreads its village, hills, props and NPCs across the new area.
  const layoutScale = radius / 26;
  const scaled = (value: number) => Number((value * layoutScale).toFixed(2));
  const pierStartZ = Number((cz - radius - 4.5).toFixed(2));
  const pierEndZ = Number((cz - radius + 5.2).toFixed(2));
  const spawnPos: Vec3Town = { x: cx, y: 0.28, z: Number((pierStartZ + 2.0).toFixed(2)) };
  const boatDockPos: Vec3Town = { x: Number((cx - 3.3).toFixed(2)), y: 0.04, z: Number((pierStartZ + 2.2).toFixed(2)) };
  const hillCenter = { x: cx, z: Number((cz + radius * 0.44).toFixed(2)) };
  const hillRadius = scaled(12.6);
  const beaconPos: Vec3Town = { x: cx, y: peakY, z: Number((hillCenter.z + 1.2).toFixed(2)) };

  const buildings: ArchipelagoBuildingSpec[] = [
    {
      id: `${id}-bld-nw`,
      label: cfg.buildingLabels[0],
      kind: cfg.buildingKinds[0],
      x: cx - scaled(12.2),
      z: cz - scaled(7.4),
      halfX: 2.1,
      halfZ: 1.85,
      height: 3.1,
      yaw: 0.14,
      wallColorHex: cfg.buildingColors?.wallHex ?? cfg.stoneColorHex,
      roofColorHex: cfg.buildingColors?.roofHex ?? cfg.roofColorHex,
    },
    {
      id: `${id}-bld-ne`,
      label: cfg.buildingLabels[1],
      kind: cfg.buildingKinds[1],
      x: cx + scaled(12.2),
      z: cz - scaled(7.4),
      halfX: 2.1,
      halfZ: 1.85,
      height: 3.0,
      yaw: -0.14,
      wallColorHex: cfg.buildingColors?.wallHex ?? cfg.stoneColorHex,
      roofColorHex: cfg.buildingColors?.roofHex ?? cfg.roofColorHex,
    },
    {
      id: `${id}-bld-sw`,
      label: cfg.buildingLabels[2],
      kind: cfg.buildingKinds[2],
      x: cx - scaled(13.4),
      z: cz + scaled(4.8),
      halfX: 2.05,
      halfZ: 1.8,
      height: 2.9,
      yaw: 0.25,
      wallColorHex: cfg.buildingColors?.wallHex ?? cfg.stoneColorHex,
      roofColorHex: cfg.buildingColors?.roofHex ?? cfg.roofColorHex,
    },
    {
      id: `${id}-bld-se`,
      label: cfg.buildingLabels[3],
      kind: cfg.buildingKinds[3],
      x: cx + scaled(13.4),
      z: cz + scaled(4.4),
      halfX: 2.05,
      halfZ: 1.8,
      height: 2.9,
      yaw: -0.25,
      wallColorHex: cfg.buildingColors?.wallHex ?? cfg.stoneColorHex,
      roofColorHex: cfg.buildingColors?.roofHex ?? cfg.roofColorHex,
    },
  ];

  if (cfg.hearthStove) {
    buildings.push({
      id: `${id}-hearth-stove`,
      label: cfg.hearthStove.label,
      kind: 'hearth-stove',
      x: cx + scaled(cfg.hearthStove.dx),
      z: cz + scaled(cfg.hearthStove.dz),
      halfX: 1.4,
      halfZ: 1.25,
      height: 2.55,
      yaw: 0.1,
      wallColorHex: cfg.stoneColorHex,
      roofColorHex: cfg.roofColorHex,
    });
  }

  const pillars: ArchipelagoIslandPillarSpec[] = [
    {
      id: `${id}-pil-nw`,
      label: cfg.pillarLabel,
      x: beaconPos.x - 3.2,
      z: beaconPos.z - 3.2,
      radius: 0.36,
      height: 3.4,
    },
    {
      id: `${id}-pil-ne`,
      label: cfg.pillarLabel,
      x: beaconPos.x + 3.2,
      z: beaconPos.z - 3.2,
      radius: 0.36,
      height: 3.4,
    },
    {
      id: `${id}-pil-sw`,
      label: cfg.pillarLabel,
      x: beaconPos.x - 3.2,
      z: beaconPos.z + 2.8,
      radius: 0.36,
      height: 3.4,
    },
    {
      id: `${id}-pil-se`,
      label: cfg.pillarLabel,
      x: beaconPos.x + 3.2,
      z: beaconPos.z + 2.8,
      radius: 0.36,
      height: 3.4,
    },
  ];

  const districts: ArchipelagoIslandDistrictSpec[] = [
    {
      id: `${id}-pier`,
      shortName: 'Harbor Pier',
      name: `${cfg.name} · Harbor Pier`,
      subtitle: 'Timber landing pier where your boat stays moored for returning home',
      spawnPos: { ...spawnPos },
      yaw: 0,
    },
    {
      id: `${id}-village`,
      shortName: cfg.villageName,
      name: `${cfg.name} · ${cfg.villageName}`,
      subtitle: 'Coastal cottages, stalls & friendly islander cats',
      spawnPos: { x: cx, y: 0.85, z: cz },
      yaw: 0,
    },
    {
      id: `${id}-hill`,
      shortName: cfg.hillName,
      name: `${cfg.name} · ${cfg.hillName}`,
      subtitle: 'Scenic summit monument & crystal navigation beacon',
      spawnPos: { x: cx, y: peakY * 0.72, z: Number((hillCenter.z - scaled(5.2)).toFixed(2)) },
      yaw: 0,
    },
  ];

  return {
    id,
    name: cfg.name,
    tierLabel: cfg.tierLabel,
    badgeKey: cfg.badgeKey,
    climate: cfg.climate,
    climateLabel: cfg.climateLabel,
    subtitle: cfg.subtitle,
    center: { x: cx, z: cz },
    radius,
    peakY,
    hillCenter,
    hillRadius,
    spawnPos,
    boatDockPos,
    boatDockYaw: 0,
    pierStartZ,
    pierEndZ,
    beaconPos,
    beaconColorHex: cfg.beaconColorHex,
    sandColorHex: cfg.sandColorHex,
    turfColorHex: cfg.turfColorHex,
    stoneColorHex: cfg.stoneColorHex,
    roofColorHex: cfg.roofColorHex,
    silhouetteColorHex: cfg.silhouetteColorHex,
    lightingMood: cfg.lightingMood,
    landmarkStyle: cfg.landmarkStyle,
    districts,
    buildings,
    waterFeatures: cfg.waterFeatures.map((wf) => ({
      id: `${id}-${wf.suffix}`,
      label: wf.label,
      kind: wf.kind,
      x: cx + scaled(wf.dx),
      z: cz + scaled(wf.dz),
      radiusX: scaled(wf.radiusX),
      radiusZ: scaled(wf.radiusZ),
      waterColorHex: wf.waterColorHex,
    })),
    npcs: cfg.npcs.map((npc) => ({
      id: `${id}-npc-${npc.suffix}`,
      hotspotId: `hs-${id}-${npc.suffix}`,
      name: npc.name,
      roleTitle: npc.roleTitle,
      variant: npc.variant,
      outfits: npc.outfits,
      x: cx + scaled(npc.dx),
      z: cz + scaled(npc.dz),
      yaw: npc.yaw,
      sentence: npc.sentence,
    })),
    trees: cfg.trees.map((tr) => ({
      id: `${id}-tree-${tr.suffix}`,
      x: cx + scaled(tr.dx),
      z: cz + scaled(tr.dz),
      scale: tr.scale,
      kind: tr.kind,
      frosted: tr.frosted,
    })),
    boulders: cfg.boulders.map((rk) => ({
      id: `${id}-rock-${rk.suffix}`,
      x: cx + scaled(rk.dx),
      z: cz + scaled(rk.dz),
      radius: rk.radius,
      height: rk.height,
      icy: rk.icy,
    })),
    pillars,
  };
}

export const MEOWLAND_ARCHIPELAGO_ISLANDS: ArchipelagoIslandSpec[] = [
  {
    id: 'lighthouse-port',
    name: 'Lighthouse Port',
    tierLabel: 'Hub',
    badgeKey: 'Hub',
    climate: 'hub',
    climateLabel: 'Mainland Harbor',
    subtitle: 'Mainland breakwater jetty where every open-sea voyage sets sail',
    center: { x: -19.5, z: 43.8 },
    radius: 6.5,
    peakY: 0.28,
    hillCenter: { x: -19.5, z: 43.8 },
    hillRadius: 4.5,
    spawnPos: { x: -17.2, y: 0.28, z: 44.2 },
    boatDockPos: { x: -13.6, y: 0.04, z: 45.2 },
    boatDockYaw: 0.42,
    pierStartZ: 41.2,
    pierEndZ: 46.2,
    beaconPos: { x: -19.5, y: 0.28, z: 43.8 },
    beaconColorHex: 0xfef08a,
    sandColorHex: 0xfde68a,
    turfColorHex: 0x6ee7b7,
    stoneColorHex: 0xf1f5f9,
    roofColorHex: 0xf43f5e,
    silhouetteColorHex: 0x64748b,
    lightingMood: {
      skyHex: 0xbae6fd,
      fogHex: 0xdbeafe,
      ambientHex: 0xffffff,
      sunHex: 0xfff5e4,
      accentHex: '#0ea5e9',
    },
    landmarkStyle: 'lighthouse-hub',
    districts: [],
    buildings: [],
    waterFeatures: [],
    npcs: [],
    trees: [],
    boulders: [],
    pillars: [],
  },
  // 1. LANTERN COVE (A1-A2) — Open sea SW
  buildOffshoreIslandSpec({
    id: 'lantern-cove',
    name: 'Lantern Cove',
    tierLabel: 'A1–A2',
    badgeKey: 'A1-A2',
    climate: 'coral',
    climateLabel: 'Coral Coast',
    subtitle: 'Sunlit coral quay, harbor village & hilltop pavilion for A1–A2 foundations',
    cx: -145,
    cz: 205,
    radius: 26,
    peakY: 3.4,
    beaconColorHex: 0xfb7185,
    sandColorHex: 0xfde68a,
    turfColorHex: 0x6ee7b7,
    stoneColorHex: 0xfef3c7,
    roofColorHex: 0xfb7185,
    silhouetteColorHex: 0x5c7c99,
    lightingMood: {
      skyHex: 0xbef2ff,
      fogHex: 0xdcfce7,
      ambientHex: 0xfffbeb,
      sunHex: 0xfff4d6,
      accentHex: '#f43f5e',
    },
    landmarkStyle: 'coral-pavilion',
    villageName: 'Lantern Village',
    hillName: 'Coral Overlook',
    buildingKinds: ['cottage', 'market-stall', 'cottage', 'pergola'],
    buildingLabels: [
      'Coral Ferry Kiosk',
      'Shell Market Stall',
      'Harbor Cottage',
      'Seaside Tea Pergola',
    ],
    waterFeatures: [
      {
        suffix: 'cove-pool',
        label: 'Shallow Coral Tidepool',
        kind: 'lagoon',
        dx: -6.8,
        dz: -0.4,
        radiusX: 2.8,
        radiusZ: 2.2,
        waterColorHex: 0x38bdf8,
      },
    ],
    trees: [
      { suffix: 'palm-1', dx: -17.5, dz: -12.0, scale: 1.15, kind: 'palm' },
      { suffix: 'palm-2', dx: 16.5, dz: -11.5, scale: 1.08, kind: 'palm' },
      { suffix: 'palm-3', dx: -18.5, dz: 11.2, scale: 1.05, kind: 'palm' },
      { suffix: 'palm-4', dx: 17.8, dz: 11.8, scale: 1.12, kind: 'palm' },
      { suffix: 'palm-5', dx: -6.4, dz: -4.6, scale: 0.95, kind: 'palm' },
      { suffix: 'palm-6', dx: 7.4, dz: 1.8, scale: 1.02, kind: 'palm' },
      { suffix: 'cypress-7', dx: -9.5, dz: 16.5, scale: 1.05, kind: 'cypress' },
      { suffix: 'cypress-8', dx: 9.8, dz: 16.0, scale: 1.05, kind: 'cypress' },
    ],
    boulders: [
      { suffix: 'rk-1', dx: -20.5, dz: -2.0, radius: 1.1, height: 1.25 },
      { suffix: 'rk-2', dx: 20.0, dz: -1.8, radius: 1.0, height: 1.15 },
      { suffix: 'rk-3', dx: -6.8, dz: 19.2, radius: 1.15, height: 1.35 },
      { suffix: 'rk-4', dx: 7.2, dz: 19.0, radius: 1.05, height: 1.2 },
    ],
    pillarLabel: 'Coral Pavilion Pillar',
    npcs: [
      {
        suffix: 'pier',
        name: 'Pippin the Ticket Cat',
        roleTitle: 'Cove Dockmaster',
        variant: 'companionA',
        outfits: ['sailor-scarf'],
        dx: 3.6,
        dz: -18.5,
        yaw: -0.6,
        sentence: 'Could I have two ferry tickets to the cove, please?',
      },
      {
        suffix: 'village',
        name: 'Mimi of Lantern Village',
        roleTitle: 'Market Baker',
        variant: 'companionB',
        outfits: ['professor-set'],
        dx: 2.8,
        dz: -1.4,
        yaw: -0.9,
        sentence: 'Welcome to Lantern Village! Walk past the tidepool toward the hill.',
      },
      {
        suffix: 'hill',
        name: 'Beacon Keeper Coco',
        roleTitle: 'Pavilion Host',
        variant: 'companionA',
        outfits: ['explorer-hat'],
        dx: -2.8,
        dz: 7.4,
        yaw: 0.4,
        sentence: 'The coral lantern shines brightly above the wooden pier.',
      },
    ],
  }),

  // 2. COMPASS ATOLL (B1) — Open sea South
  buildOffshoreIslandSpec({
    id: 'compass-atoll',
    name: 'Compass Atoll',
    tierLabel: 'B1',
    badgeKey: 'B1',
    climate: 'atoll',
    climateLabel: 'Navigator Atoll',
    subtitle: 'Terracotta harbor village, navigator square & wind-rose terrace for B1 fluency',
    cx: -25,
    cz: 235,
    radius: 27,
    peakY: 3.6,
    beaconColorHex: 0xf59e0b,
    sandColorHex: 0xfed7aa,
    turfColorHex: 0x86efac,
    stoneColorHex: 0xffedd5,
    roofColorHex: 0xea580c,
    silhouetteColorHex: 0x5d728a,
    lightingMood: {
      skyHex: 0xa5f3fc,
      fogHex: 0xe0f2fe,
      ambientHex: 0xfff7ed,
      sunHex: 0xffe8c2,
      accentHex: '#d97706',
    },
    landmarkStyle: 'compass-terrace',
    villageName: 'Mariners Quarter',
    hillName: 'Compass Summit',
    buildingKinds: ['cottage', 'pergola', 'market-stall', 'villa'],
    buildingLabels: [
      'Chartmaker House',
      'Brass Astrolabe Pergola',
      'Voyager Supply Booth',
      'Harbor Pilot Villa',
    ],
    waterFeatures: [
      {
        suffix: 'tidal-ring',
        label: 'Atoll Tide Pool',
        kind: 'garden-fountain',
        dx: 7.2,
        dz: -0.6,
        radiusX: 2.3,
        radiusZ: 2.3,
        waterColorHex: 0x0ea5e9,
      },
    ],
    trees: [
      { suffix: 'palm-1', dx: -17.5, dz: -13.0, scale: 1.1, kind: 'palm' },
      { suffix: 'cyp-2', dx: 17.8, dz: -12.2, scale: 1.15, kind: 'cypress' },
      { suffix: 'palm-3', dx: -18.8, dz: 11.4, scale: 1.05, kind: 'palm' },
      { suffix: 'cyp-4', dx: 18.2, dz: 11.6, scale: 1.12, kind: 'cypress' },
      { suffix: 'palm-5', dx: -7.2, dz: -2.0, scale: 1.0, kind: 'palm' },
      { suffix: 'cyp-6', dx: 6.4, dz: 4.5, scale: 1.06, kind: 'cypress' },
      { suffix: 'palm-7', dx: -9.8, dz: 16.4, scale: 1.0, kind: 'palm' },
      { suffix: 'cyp-8', dx: 10.2, dz: 16.2, scale: 1.08, kind: 'cypress' },
    ],
    boulders: [
      { suffix: 'rk-1', dx: -21.0, dz: -1.5, radius: 1.05, height: 1.2 },
      { suffix: 'rk-2', dx: 20.6, dz: -2.2, radius: 1.0, height: 1.15 },
      { suffix: 'rk-3', dx: -7.2, dz: 19.6, radius: 1.1, height: 1.3 },
      { suffix: 'rk-4', dx: 7.6, dz: 19.4, radius: 1.0, height: 1.15 },
    ],
    pillarLabel: 'Compass Terrace Column',
    npcs: [
      {
        suffix: 'pier',
        name: 'First Mate Jasper',
        roleTitle: 'Atoll Quartermaster',
        variant: 'companionA',
        outfits: ['sailor-hat'],
        dx: 3.6,
        dz: -19.2,
        yaw: -0.5,
        sentence: 'We set off at sunrise before the midday tide rises!',
      },
      {
        suffix: 'village',
        name: 'Cartographer Ivy',
        roleTitle: 'Chartmaker',
        variant: 'companionB',
        outfits: ['professor-set', 'mint-scarf'],
        dx: 2.2,
        dz: -1.2,
        yaw: -0.8,
        sentence: 'Our harbor captain has steered this sea route for six years.',
      },
      {
        suffix: 'hill',
        name: 'Lookout Leo',
        roleTitle: 'Summit Watch',
        variant: 'companionA',
        outfits: ['sailor-jacket'],
        dx: -2.6,
        dz: 8.2,
        yaw: 0.35,
        sentence: 'You ought to watch your step on damp timber planks after high tide.',
      },
    ],
  }),

  // 3. MIST OBSERVATORY (B2) — Open sea SE
  buildOffshoreIslandSpec({
    id: 'mist-observatory',
    name: 'Mist Observatory',
    tierLabel: 'B2',
    badgeKey: 'B2',
    climate: 'mist',
    climateLabel: 'Cloudcrest Bluff',
    subtitle: 'Misty limestone pines, hillside archive village & domed summit observatory for B2',
    cx: 115,
    cz: 220,
    radius: 28,
    peakY: 4.1,
    beaconColorHex: 0x38bdf8,
    sandColorHex: 0xe2e8f0,
    turfColorHex: 0xa7f3d0,
    stoneColorHex: 0xf1f5f9,
    roofColorHex: 0x0284c7,
    silhouetteColorHex: 0x526b87,
    lightingMood: {
      skyHex: 0xc7d2fe,
      fogHex: 0xe0e7ff,
      ambientHex: 0xf8fafc,
      sunHex: 0xeff6ff,
      accentHex: '#0284c7',
    },
    landmarkStyle: 'cloud-observatory',
    villageName: 'Windvane Hamlet',
    hillName: 'Cloudcrest Dome',
    buildingKinds: ['nordic-cabin', 'cottage', 'pergola', 'market-stall'],
    buildingLabels: [
      'Weather Station Cabin',
      'Barometer Study',
      'Limestone Reading Pergola',
      'Lantern Oil Store',
    ],
    waterFeatures: [
      {
        suffix: 'mist-basin',
        label: 'Dew Mirror Basin',
        kind: 'garden-fountain',
        dx: -7.2,
        dz: -0.6,
        radiusX: 2.3,
        radiusZ: 2.3,
        waterColorHex: 0x60a5fa,
      },
    ],
    trees: [
      { suffix: 'pine-1', dx: -18.2, dz: -13.4, scale: 1.2, kind: 'pine' },
      { suffix: 'pine-2', dx: 18.2, dz: -13.0, scale: 1.15, kind: 'pine' },
      { suffix: 'pine-3', dx: -19.5, dz: 11.8, scale: 1.18, kind: 'pine' },
      { suffix: 'pine-4', dx: 19.2, dz: 11.4, scale: 1.12, kind: 'pine' },
      { suffix: 'pine-5', dx: -6.8, dz: -4.2, scale: 1.05, kind: 'pine' },
      { suffix: 'pine-6', dx: 7.5, dz: 2.0, scale: 1.08, kind: 'pine' },
      { suffix: 'pine-7', dx: -10.0, dz: 16.8, scale: 1.1, kind: 'pine' },
      { suffix: 'pine-8', dx: 10.2, dz: 17.0, scale: 1.1, kind: 'pine' },
    ],
    boulders: [
      { suffix: 'rk-1', dx: -21.5, dz: -2.0, radius: 1.2, height: 1.45 },
      { suffix: 'rk-2', dx: 21.5, dz: -1.8, radius: 1.15, height: 1.35 },
      { suffix: 'rk-3', dx: -7.5, dz: 20.5, radius: 1.2, height: 1.4 },
      { suffix: 'rk-4', dx: 7.8, dz: 20.2, radius: 1.1, height: 1.3 },
    ],
    pillarLabel: 'Observatory Limestone Pillar',
    npcs: [
      {
        suffix: 'pier',
        name: 'Bosun Nimbus',
        roleTitle: 'Foghorn Watch',
        variant: 'companionA',
        outfits: ['mint-scarf'],
        dx: 3.6,
        dz: -20.0,
        yaw: -0.55,
        sentence: 'If the sea fog cleared early, we would spot every lighthouse at once.',
      },
      {
        suffix: 'village',
        name: 'Archivist Wren',
        roleTitle: 'Windvane Scholar',
        variant: 'companionB',
        outfits: ['professor-set'],
        dx: 2.4,
        dz: -1.2,
        yaw: -0.75,
        sentence: 'Despite the brisk coastal breeze, our lantern flames stay steady.',
      },
      {
        suffix: 'hill',
        name: 'Astronomer Lyra',
        roleTitle: 'Cloud Dome Director',
        variant: 'companionA',
        outfits: ['wizard-hat'],
        dx: -2.6,
        dz: 8.6,
        yaw: 0.4,
        sentence: 'The lookout must have spotted a distant vessel rising above the mist.',
      },
    ],
  }),

  // 4. AURORA CITADEL (C1-C2) — Far East Open Sea
  buildOffshoreIslandSpec({
    id: 'aurora-citadel',
    name: 'Aurora Citadel',
    tierLabel: 'C1–C2',
    badgeKey: 'C1-C2',
    climate: 'aurora',
    climateLabel: 'Starlight Sanctuary',
    subtitle: 'Marble rhetoric courts, cypress avenues & hilltop starlight colonnade for C1–C2',
    cx: 230,
    cz: 260,
    radius: 36,
    peakY: 4.4,
    beaconColorHex: 0xa855f7,
    sandColorHex: 0xe9d5ff,
    turfColorHex: 0x99f6e4,
    stoneColorHex: 0xf5f3ff,
    roofColorHex: 0x7c3aed,
    silhouetteColorHex: 0x4c547e,
    lightingMood: {
      skyHex: 0xddd6fe,
      fogHex: 0xede9fe,
      ambientHex: 0xfaf5ff,
      sunHex: 0xf3e8ff,
      accentHex: '#7c3aed',
    },
    landmarkStyle: 'aurora-colonnade',
    villageName: 'Marble Cloister',
    hillName: 'Starlight Citadel',
    buildingKinds: ['villa', 'pergola', 'villa', 'garden-arch'],
    buildingLabels: [
      'Debate Hall',
      'Starlight Cloister Pergola',
      'Archive Library',
      'Orator Archway',
    ],
    waterFeatures: [
      {
        suffix: 'mirror-pool',
        label: 'Starlight Reflection Pool',
        kind: 'garden-fountain',
        dx: -7.2,
        dz: -0.5,
        radiusX: 2.5,
        radiusZ: 2.5,
        waterColorHex: 0x818cf8,
      },
    ],
    trees: [
      { suffix: 'cyp-1', dx: -18.5, dz: -13.2, scale: 1.2, kind: 'cypress' },
      { suffix: 'cyp-2', dx: 18.4, dz: -13.2, scale: 1.18, kind: 'cypress' },
      { suffix: 'cyp-3', dx: -19.2, dz: 11.4, scale: 1.15, kind: 'cypress' },
      { suffix: 'cyp-4', dx: 19.0, dz: 11.5, scale: 1.15, kind: 'cypress' },
      { suffix: 'pine-5', dx: -6.8, dz: -4.2, scale: 1.05, kind: 'pine' },
      { suffix: 'cyp-6', dx: 7.4, dz: 1.8, scale: 1.12, kind: 'cypress' },
      { suffix: 'pine-7', dx: -9.8, dz: 16.5, scale: 1.08, kind: 'pine' },
      { suffix: 'cyp-8', dx: 10.2, dz: 16.5, scale: 1.14, kind: 'cypress' },
    ],
    boulders: [
      { suffix: 'rk-1', dx: -21.2, dz: -1.6, radius: 1.1, height: 1.3 },
      { suffix: 'rk-2', dx: 21.0, dz: -1.8, radius: 1.05, height: 1.25 },
      { suffix: 'rk-3', dx: -7.2, dz: 20.4, radius: 1.15, height: 1.35 },
      { suffix: 'rk-4', dx: 7.4, dz: 20.4, radius: 1.1, height: 1.3 },
    ],
    pillarLabel: 'Citadel Marble Column',
    npcs: [
      {
        suffix: 'pier',
        name: 'Harbor Envoy Celeste',
        roleTitle: 'Citadel Welcomer',
        variant: 'companionB',
        outfits: ['star-crown'],
        dx: 3.6,
        dz: -20.0,
        yaw: -0.5,
        sentence: 'Seldom have navigators crossed such luminous waters to reach our pier.',
      },
      {
        suffix: 'village',
        name: 'Professor Aurelius',
        roleTitle: 'Rhetoric Fellow',
        variant: 'companionA',
        outfits: ['professor-set'],
        dx: 2.4,
        dz: -1.0,
        yaw: -0.8,
        sentence: 'Had the architects reinforced the seawall sooner, it would withstand every gale.',
      },
      {
        suffix: 'hill',
        name: 'Orator Astrid',
        roleTitle: 'Citadel Keeper',
        variant: 'companionB',
        outfits: ['fairy-wings'],
        dx: -2.6,
        dz: 8.6,
        yaw: 0.4,
        sentence: 'Clear signals proved instrumental in guiding ships safely back to port.',
      },
    ],
  }),

  // 5. NEW CLIMATE ISLAND: DESERT WITH OASES (A2-B1) — Far SW Open Sea
  buildOffshoreIslandSpec({
    id: 'oasis-dunes',
    name: 'Sun-Dune Oasis',
    tierLabel: 'A2–B1',
    badgeKey: 'A2-B1',
    climate: 'desert',
    climateLabel: 'Desert & Twin Oases',
    subtitle: 'Golden sandstone dunes, twin palm-ringed emerald oases & spice bazaar village',
    cx: -250,
    cz: 290,
    radius: 30,
    peakY: 3.9,
    beaconColorHex: 0xf59e0b,
    sandColorHex: 0xfcd34d,
    turfColorHex: 0xfbbf24,
    stoneColorHex: 0xfef3c7,
    roofColorHex: 0xd97706,
    silhouetteColorHex: 0x87745c,
    lightingMood: {
      skyHex: 0xfef3c7,
      fogHex: 0xfef9c3,
      ambientHex: 0xfffbeb,
      sunHex: 0xffe49e,
      accentHex: '#d97706',
    },
    landmarkStyle: 'desert-sun-arch',
    villageName: 'Caravan Bazaar',
    hillName: 'Sun-Dial Ridge',
    buildingKinds: ['bazaar-tent', 'cottage', 'bazaar-tent', 'villa'],
    buildingLabels: [
      'Saffron Spice Tent',
      'Sandstone Adobe House',
      'Silk Caravan Tent',
      'Oasis Courtyard House',
    ],
    buildingColors: { wallHex: 0xf3d5a5, roofHex: 0xc2410c },
    waterFeatures: [
      {
        suffix: 'oasis-west',
        label: 'West Emerald Oasis',
        kind: 'oasis',
        dx: -7.2,
        dz: -0.6,
        radiusX: 3.4,
        radiusZ: 2.6,
        waterColorHex: 0x10b981,
      },
      {
        suffix: 'oasis-east',
        label: 'East Date-Palm Oasis',
        kind: 'oasis',
        dx: 7.8,
        dz: 0.4,
        radiusX: 3.1,
        radiusZ: 2.4,
        waterColorHex: 0x14b8a6,
      },
    ],
    trees: [
      { suffix: 'palm-w1', dx: -10.8, dz: -1.8, scale: 1.18, kind: 'palm' },
      { suffix: 'palm-w2', dx: -4.2, dz: -3.2, scale: 1.05, kind: 'palm' },
      { suffix: 'palm-w3', dx: -9.5, dz: 2.8, scale: 1.1, kind: 'palm' },
      { suffix: 'palm-e1', dx: 11.2, dz: -1.2, scale: 1.2, kind: 'palm' },
      { suffix: 'palm-e2', dx: 5.0, dz: 3.1, scale: 1.04, kind: 'palm' },
      { suffix: 'palm-e3', dx: 10.6, dz: 3.2, scale: 1.12, kind: 'palm' },
      { suffix: 'palm-n1', dx: -18.5, dz: -14.2, scale: 1.15, kind: 'palm' },
      { suffix: 'palm-n2', dx: 18.0, dz: -13.8, scale: 1.1, kind: 'palm' },
      { suffix: 'palm-s1', dx: -14.5, dz: 14.5, scale: 1.05, kind: 'palm' },
      { suffix: 'palm-s2', dx: 14.8, dz: 14.8, scale: 1.08, kind: 'palm' },
    ],
    boulders: [
      { suffix: 'dune-rk-1', dx: -22.5, dz: -3.0, radius: 1.35, height: 1.45 },
      { suffix: 'dune-rk-2', dx: 22.0, dz: -2.6, radius: 1.25, height: 1.35 },
      { suffix: 'dune-rk-3', dx: -8.8, dz: 21.5, radius: 1.3, height: 1.5 },
      { suffix: 'dune-rk-4', dx: 9.2, dz: 21.5, radius: 1.2, height: 1.4 },
    ],
    pillarLabel: 'Sandstone Sun Pillar',
    npcs: [
      {
        suffix: 'pier',
        name: 'Navigator Tariq',
        roleTitle: 'Desert Pier Guide',
        variant: 'companionA',
        outfits: ['explorer-hat'],
        dx: 3.8,
        dz: -21.8,
        yaw: -0.5,
        sentence: 'Follow the palm shadows from the pier straight toward our twin oases!',
      },
      {
        suffix: 'village',
        name: 'Merchant Layla',
        roleTitle: 'Oasis Spice Keeper',
        variant: 'companionB',
        outfits: ['mint-scarf'],
        dx: 1.8,
        dz: -1.4,
        yaw: -0.7,
        sentence: 'Fresh spring water cools the desert air beneath the date palms.',
      },
      {
        suffix: 'hill',
        name: 'Scribe Omar',
        roleTitle: 'Sun-Arch Astronomer',
        variant: 'companionA',
        outfits: ['professor-set'],
        dx: -2.8,
        dz: 8.8,
        yaw: 0.4,
        sentence: 'At noon the sandstone arch casts an exact shadow across the dune crest.',
      },
    ],
  }),

  // 6. NEW CLIMATE ISLAND: TROPICS WITH PALMS & LAGOON (B1) — Far SSW Open Sea
  buildOffshoreIslandSpec({
    id: 'coral-lagoon',
    name: 'Emerald Lagoon',
    tierLabel: 'B1',
    badgeKey: 'B1',
    climate: 'tropical',
    climateLabel: 'Tropics & Lagoon',
    subtitle: 'White coral sands, vibrant turquoise lagoons, coconut palm groves & stilt village',
    cx: -110,
    cz: 345,
    radius: 30,
    peakY: 3.7,
    beaconColorHex: 0x14b8a6,
    sandColorHex: 0xfef9c3,
    turfColorHex: 0x34d399,
    stoneColorHex: 0xf1f5f9,
    roofColorHex: 0x059669,
    silhouetteColorHex: 0x457d7a,
    lightingMood: {
      skyHex: 0x99f6e4,
      fogHex: 0xccfbf1,
      ambientHex: 0xf0fdfa,
      sunHex: 0xfffbeb,
      accentHex: '#0d9488',
    },
    landmarkStyle: 'tropical-overlook',
    villageName: 'Palm Boardwalk',
    hillName: 'Cascade Overlook',
    buildingKinds: ['stilt-hut', 'stilt-hut', 'market-stall', 'pergola'],
    buildingLabels: [
      'Coconut Stilt Hut',
      'Lagoon Outrigger Boathouse',
      'Tropical Fruit Stand',
      'Bamboo Shade Pavilion',
    ],
    buildingColors: { wallHex: 0xd9a066, roofHex: 0x0f766e },
    waterFeatures: [
      {
        suffix: 'lagoon-main',
        label: 'Turquoise Coral Lagoon',
        kind: 'lagoon',
        dx: -7.4,
        dz: -0.6,
        radiusX: 3.9,
        radiusZ: 2.9,
        waterColorHex: 0x06b6d4,
      },
      {
        suffix: 'lagoon-east',
        label: 'Reef Tide Basin',
        kind: 'lagoon',
        dx: 7.8,
        dz: 0.5,
        radiusX: 3.2,
        radiusZ: 2.5,
        waterColorHex: 0x22d3ee,
      },
    ],
    trees: [
      { suffix: 'palm-1', dx: -11.4, dz: -2.0, scale: 1.24, kind: 'palm' },
      { suffix: 'palm-2', dx: -4.2, dz: -3.8, scale: 1.12, kind: 'palm' },
      { suffix: 'palm-3', dx: -10.2, dz: 3.0, scale: 1.16, kind: 'palm' },
      { suffix: 'palm-4', dx: 11.4, dz: -1.4, scale: 1.22, kind: 'palm' },
      { suffix: 'palm-5', dx: 4.9, dz: 3.4, scale: 1.1, kind: 'palm' },
      { suffix: 'palm-6', dx: 10.6, dz: 3.6, scale: 1.15, kind: 'palm' },
      { suffix: 'palm-7', dx: -19.2, dz: -14.0, scale: 1.22, kind: 'palm' },
      { suffix: 'palm-8', dx: 18.8, dz: -13.5, scale: 1.2, kind: 'palm' },
      { suffix: 'palm-9', dx: -18.5, dz: 13.0, scale: 1.15, kind: 'palm' },
      { suffix: 'palm-10', dx: 18.2, dz: 13.2, scale: 1.18, kind: 'palm' },
      { suffix: 'palm-11', dx: -9.8, dz: 18.0, scale: 1.12, kind: 'palm' },
      { suffix: 'palm-12', dx: 10.0, dz: 17.8, scale: 1.14, kind: 'palm' },
    ],
    boulders: [
      { suffix: 'reef-rk-1', dx: -22.2, dz: -2.4, radius: 1.15, height: 1.25 },
      { suffix: 'reef-rk-2', dx: 22.0, dz: -2.0, radius: 1.1, height: 1.2 },
      { suffix: 'reef-rk-3', dx: -8.2, dz: 21.6, radius: 1.2, height: 1.45 },
      { suffix: 'reef-rk-4', dx: 8.6, dz: 21.4, radius: 1.15, height: 1.35 },
    ],
    pillarLabel: 'Bamboo Reef Column',
    npcs: [
      {
        suffix: 'pier',
        name: 'Diver Kai',
        roleTitle: 'Lagoon Skipper',
        variant: 'companionA',
        outfits: ['sailor-hat'],
        dx: 3.8,
        dz: -21.8,
        yaw: -0.55,
        sentence: 'Crystal-clear water shimmers right beneath the tropical coconut palms!',
      },
      {
        suffix: 'village',
        name: 'Chef Nani',
        roleTitle: 'Stilt Market Host',
        variant: 'companionB',
        outfits: ['explorer-pack'],
        dx: 2.0,
        dz: -1.4,
        yaw: -0.8,
        sentence: 'Help yourself to ripe mangoes beside the turquoise reef lagoon.',
      },
      {
        suffix: 'hill',
        name: 'Watcher Tiki',
        roleTitle: 'Bamboo Canopy Keeper',
        variant: 'companionA',
        outfits: ['fairy-wings'],
        dx: -2.6,
        dz: 8.8,
        yaw: 0.4,
        sentence: 'From the ridge overlook you can trace every coral reef around the bay.',
      },
    ],
  }),

  // 7. NEW CLIMATE ISLAND: SUBTROPICS WITH PORT & GARDENS (B2) — Far SSE Open Sea
  buildOffshoreIslandSpec({
    id: 'citrus-harbor',
    name: 'Citrus Harbor',
    tierLabel: 'B2',
    badgeKey: 'B2',
    climate: 'subtropical',
    climateLabel: 'Subtropics, Port & Gardens',
    subtitle: 'Terraced Mediterranean stone port, pergola villas & fragrant citrus botanical gardens',
    cx: 35,
    cz: 365,
    radius: 31,
    peakY: 4.0,
    beaconColorHex: 0xf97316,
    sandColorHex: 0xfde68a,
    turfColorHex: 0x4ade80,
    stoneColorHex: 0xfef2f2,
    roofColorHex: 0xea580c,
    silhouetteColorHex: 0x566c7a,
    lightingMood: {
      skyHex: 0xbae6fd,
      fogHex: 0xe0f2fe,
      ambientHex: 0xfff7ed,
      sunHex: 0xfff1d6,
      accentHex: '#ea580c',
    },
    landmarkStyle: 'subtropical-belvedere',
    villageName: 'Terrace Port & Gardens',
    hillName: 'Belvedere Gardens',
    buildingKinds: ['villa', 'garden-arch', 'market-stall', 'pergola'],
    buildingLabels: [
      'Port Customhouse Villa',
      'Botanical Pergola Arch',
      'Orange Blossom Kiosk',
      'Terrace Conservatory',
    ],
    buildingColors: { wallHex: 0xfdf2e9, roofHex: 0xc2410c },
    waterFeatures: [
      {
        suffix: 'garden-fountain',
        label: 'Citrus Garden Fountain',
        kind: 'garden-fountain',
        dx: -7.2,
        dz: -0.6,
        radiusX: 2.5,
        radiusZ: 2.5,
        waterColorHex: 0x38bdf8,
      },
      {
        suffix: 'botanical-pond',
        label: 'Lily Terrace Basin',
        kind: 'garden-fountain',
        dx: 7.6,
        dz: 0.4,
        radiusX: 2.3,
        radiusZ: 2.3,
        waterColorHex: 0x2dd4bf,
      },
    ],
    trees: [
      { suffix: 'cyp-1', dx: -18.5, dz: -14.5, scale: 1.24, kind: 'cypress' },
      { suffix: 'palm-2', dx: 18.5, dz: -14.2, scale: 1.15, kind: 'palm' },
      { suffix: 'cyp-3', dx: -11.0, dz: -2.2, scale: 1.14, kind: 'cypress' },
      { suffix: 'cyp-4', dx: -4.4, dz: -3.6, scale: 1.1, kind: 'cypress' },
      { suffix: 'palm-5', dx: 11.2, dz: -1.4, scale: 1.12, kind: 'palm' },
      { suffix: 'cyp-6', dx: 4.8, dz: 3.4, scale: 1.12, kind: 'cypress' },
      { suffix: 'palm-7', dx: -18.8, dz: 13.5, scale: 1.12, kind: 'palm' },
      { suffix: 'cyp-8', dx: 18.6, dz: 13.5, scale: 1.18, kind: 'cypress' },
      { suffix: 'cyp-9', dx: -9.8, dz: 18.2, scale: 1.16, kind: 'cypress' },
      { suffix: 'palm-10', dx: 10.2, dz: 18.2, scale: 1.1, kind: 'palm' },
    ],
    boulders: [
      { suffix: 'rk-1', dx: -22.5, dz: -2.2, radius: 1.1, height: 1.2 },
      { suffix: 'rk-2', dx: 22.4, dz: -2.4, radius: 1.05, height: 1.15 },
      { suffix: 'rk-3', dx: -8.0, dz: 22.0, radius: 1.15, height: 1.3 },
      { suffix: 'rk-4', dx: 8.2, dz: 22.0, radius: 1.1, height: 1.25 },
    ],
    pillarLabel: 'Belvedere Marble Column',
    npcs: [
      {
        suffix: 'pier',
        name: 'Harbormaster Marco',
        roleTitle: 'Port Warden',
        variant: 'companionA',
        outfits: ['sailor-jacket'],
        dx: 3.8,
        dz: -22.2,
        yaw: -0.5,
        sentence: 'Merchant boats unload citrus crates along our sunny stone quay every morning.',
      },
      {
        suffix: 'village',
        name: 'Botanist Elena',
        roleTitle: 'Garden Keeper',
        variant: 'companionB',
        outfits: ['headphones'],
        dx: 2.0,
        dz: -1.4,
        yaw: -0.8,
        sentence: 'Cypresses shelter the fountain courtyard where sweet lemon trees blossom.',
      },
      {
        suffix: 'hill',
        name: 'Bellkeeper Sofia',
        roleTitle: 'Belvedere Guide',
        variant: 'companionA',
        outfits: ['dapper-bowtie'],
        dx: -2.6,
        dz: 9.0,
        yaw: 0.4,
        sentence: 'Had the gardeners planted more jasmine here, the breeze would smell even sweeter.',
      },
    ],
  }),

  // 8. NEW CLIMATE ISLAND: NORTHERN WITH FROST, SNOW & STOVE (B2-C1) — Far SE Open Sea
  buildOffshoreIslandSpec({
    id: 'frost-hearth',
    name: 'Frost Hearth',
    tierLabel: 'B2–C1',
    badgeKey: 'B2-C1',
    climate: 'northern',
    climateLabel: 'Northern Snow & Hearth',
    subtitle: 'Snow-capped fjord pines, frost cabins & crackling stone hearth stove on a wintry peak',
    cx: 180,
    cz: 385,
    radius: 31,
    peakY: 4.6,
    beaconColorHex: 0x67e8f9,
    sandColorHex: 0xcbd5e1,
    turfColorHex: 0xf1f5f9,
    stoneColorHex: 0xe2e8f0,
    roofColorHex: 0x334155,
    silhouetteColorHex: 0x475569,
    lightingMood: {
      skyHex: 0xcbd5e1,
      fogHex: 0xe2e8f0,
      ambientHex: 0xf1f5f9,
      sunHex: 0xe0f2fe,
      accentHex: '#06b6d4',
    },
    landmarkStyle: 'northern-hearth-cairn',
    villageName: 'Hearthstone Village',
    hillName: 'Frost Cairn Summit',
    buildingKinds: ['nordic-cabin', 'nordic-cabin', 'cottage', 'pergola'],
    buildingLabels: [
      'Timber Fjord Lodge',
      'Smokehouse Bakery',
      'Snowdrift Cabin',
      'Firewood Shelter',
    ],
    buildingColors: { wallHex: 0x854d27, roofHex: 0xf8fafc },
    hearthStove: {
      label: 'Glowing Stone Hearth Stove',
      dx: -5.8,
      dz: -0.6,
    },
    waterFeatures: [
      {
        suffix: 'ice-pond',
        label: 'Frozen Cove Skating Pool',
        kind: 'ice-pond',
        dx: 7.6,
        dz: 0.4,
        radiusX: 2.8,
        radiusZ: 2.3,
        waterColorHex: 0xbae6fd,
      },
    ],
    trees: [
      { suffix: 'pine-1', dx: -18.8, dz: -14.5, scale: 1.26, kind: 'pine', frosted: true },
      { suffix: 'pine-2', dx: 18.8, dz: -14.2, scale: 1.22, kind: 'pine', frosted: true },
      { suffix: 'pine-3', dx: -19.8, dz: 12.8, scale: 1.2, kind: 'pine', frosted: true },
      { suffix: 'pine-4', dx: 19.6, dz: 12.8, scale: 1.18, kind: 'pine', frosted: true },
      { suffix: 'pine-5', dx: -9.6, dz: -3.8, scale: 1.1, kind: 'pine', frosted: true },
      { suffix: 'pine-6', dx: 10.6, dz: -1.8, scale: 1.14, kind: 'pine', frosted: true },
      { suffix: 'pine-7', dx: -10.4, dz: 18.0, scale: 1.18, kind: 'pine', frosted: true },
      { suffix: 'pine-8', dx: 10.6, dz: 18.0, scale: 1.16, kind: 'pine', frosted: true },
      { suffix: 'pine-9', dx: -15.5, dz: 0.5, scale: 1.08, kind: 'pine', frosted: true },
      { suffix: 'pine-10', dx: 15.8, dz: 0.2, scale: 1.1, kind: 'pine', frosted: true },
    ],
    boulders: [
      { suffix: 'ice-rk-1', dx: -22.5, dz: -2.5, radius: 1.25, height: 1.45, icy: true },
      { suffix: 'ice-rk-2', dx: 22.4, dz: -2.2, radius: 1.2, height: 1.35, icy: true },
      { suffix: 'ice-rk-3', dx: -8.2, dz: 22.2, radius: 1.3, height: 1.5, icy: true },
      { suffix: 'ice-rk-4', dx: 8.4, dz: 22.0, radius: 1.2, height: 1.4, icy: true },
    ],
    pillarLabel: 'Northern Runic Cairn Pillar',
    npcs: [
      {
        suffix: 'pier',
        name: 'Skipper Bjorn',
        roleTitle: 'Icebreaker Pilot',
        variant: 'companionA',
        outfits: ['sailor-scarf', 'sailor-hat'],
        dx: 3.8,
        dz: -22.2,
        yaw: -0.5,
        sentence: 'Step ashore carefully—frost sparkles along the harbor timbers tonight!',
      },
      {
        suffix: 'village',
        name: 'Hearth Keeper Freya',
        roleTitle: 'Stove Baker',
        variant: 'companionB',
        outfits: ['mint-scarf', 'professor-set'],
        dx: -2.6,
        dz: -1.4,
        yaw: -0.6,
        sentence: 'Warm your paws beside the stone hearth stove while snow drifts outside!',
      },
      {
        suffix: 'hill',
        name: 'Summit Warden Soren',
        roleTitle: 'Northern Cairn Keeper',
        variant: 'companionA',
        outfits: ['wizard-hat', 'superhero-cape'],
        dx: -2.6,
        dz: 9.2,
        yaw: 0.4,
        sentence: 'Rarely does a traveler climb through frost to witness the northern beacon!',
      },
    ],
  }),
];

export const ARCHIPELAGO_ISLAND_CHALLENGES: ArchipelagoIslandChallenge[] = [
  // Lantern Cove (A1-A2)
  {
    id: 'lc-ch-1',
    islandId: 'lantern-cove',
    cefr: 'A1',
    topic: 'Polite Harbor Requests',
    prompt: 'Choose the most natural request at the Lantern Cove kiosk:',
    audioPhrase: 'Could I have two ferry tickets to the cove, please?',
    options: [
      'Could I have two ferry tickets to the cove, please?',
      'Give to me ferry two tickets now.',
      'I am wanting ticket on water boat.',
    ],
    correctAnswer: 'Could I have two ferry tickets to the cove, please?',
    coachingNote: '"Could I have ..., please?" is polite, clear, and natural for any ticket counter.',
    reviewTag: 'polite-requests',
    lessonId: 'lesson-08',
  },
  {
    id: 'lc-ch-2',
    islandId: 'lantern-cove',
    cefr: 'A1',
    topic: 'Place Prepositions',
    prompt: 'Pick the sentence that matches the glowing lantern on the pier:',
    audioPhrase: 'The coral lantern hangs above the wooden boardwalk.',
    options: [
      'The coral lantern hangs above the wooden boardwalk.',
      'The coral lantern hangs inside the ocean floor.',
      'The coral lantern hangs between the single rope.',
    ],
    correctAnswer: 'The coral lantern hangs above the wooden boardwalk.',
    coachingNote: '"Above" describes an object suspended overhead without touching the surface.',
    reviewTag: 'prepositions-spatial',
    lessonId: 'lesson-03',
  },
  {
    id: 'lc-ch-3',
    islandId: 'lantern-cove',
    cefr: 'A2',
    topic: 'Present Continuous vs Simple',
    prompt: 'Select the right description for a boat arriving right now:',
    audioPhrase: 'Look! The blue ferry is pulling into the pier right now.',
    options: [
      'Look! The blue ferry is pulling into the pier right now.',
      'Look! The blue ferry pulls into the pier every yesterday.',
      'Look! The blue ferry was pulling right now always.',
    ],
    correctAnswer: 'Look! The blue ferry is pulling into the pier right now.',
    coachingNote: 'Use Present Continuous ("is pulling") for visible action happening right now.',
    reviewTag: 'present-continuous',
    lessonId: 'lesson-14',
  },

  // Compass Atoll (B1)
  {
    id: 'ca-ch-1',
    islandId: 'compass-atoll',
    cefr: 'B1',
    topic: 'Time Anchors (for vs since)',
    prompt: 'Choose the natural way to state how long the crew has sailed:',
    audioPhrase: 'Our harbor captain has steered this route for six years.',
    options: [
      'Our harbor captain has steered this route for six years.',
      'Our harbor captain has steered this route since six years.',
      'Our harbor captain steers this route during six years ago.',
    ],
    correctAnswer: 'Our harbor captain has steered this route for six years.',
    coachingNote: 'Pair "for" with measured durations ("for six years") and "since" with starting points.',
    reviewTag: 'present-perfect-duration',
    lessonId: 'lesson-42',
  },
  {
    id: 'ca-ch-2',
    islandId: 'compass-atoll',
    cefr: 'B1',
    topic: 'Navigation Phrasal Verbs',
    prompt: 'Pick the idiomatic verb phrase for starting a sea journey:',
    audioPhrase: 'We set off at sunrise before the midday tide rises.',
    options: [
      'We set off at sunrise before the midday tide rises.',
      'We put off at sunrise toward the open sea.',
      'We make off our suitcases on the boat.',
    ],
    correctAnswer: 'We set off at sunrise before the midday tide rises.',
    coachingNote: '"Set off" means begin a trip; "put off" means postpone.',
    reviewTag: 'phrasal-travel',
    lessonId: 'lesson-58',
  },
  {
    id: 'ca-ch-3',
    islandId: 'compass-atoll',
    cefr: 'B1',
    topic: 'Modal Advice & Seamanship',
    prompt: 'Select the best advice before stepping onto a wet pier:',
    audioPhrase: 'You ought to watch your step because the planks are damp.',
    options: [
      'You ought to watch your step because the planks are damp.',
      'You mustn’t to watch your step on damp planks.',
      'You should watching every step carefully.',
    ],
    correctAnswer: 'You ought to watch your step because the planks are damp.',
    coachingNote: '"Ought to + base verb" gives thoughtful advice; modal verbs never take "-ing" after "should".',
    reviewTag: 'modal-advice',
    lessonId: 'lesson-49',
  },

  // Mist Observatory (B2)
  {
    id: 'mo-ch-1',
    islandId: 'mist-observatory',
    cefr: 'B2',
    topic: 'Second Conditional',
    prompt: 'Complete the hypothetical weather reflection cleanly:',
    audioPhrase: 'If the sea fog cleared early, we would spot every distant beacon.',
    options: [
      'If the sea fog cleared early, we would spot every distant beacon.',
      'If the sea fog would clear early, we spotted every distant beacon.',
      'If the sea fog clears early, we would have spotted tomorrow.',
    ],
    correctAnswer: 'If the sea fog cleared early, we would spot every distant beacon.',
    coachingNote: 'Second Conditional pairs past simple in the "if" clause with "would + base verb" in the result.',
    reviewTag: 'conditionals-b2',
    lessonId: 'lesson-104',
  },
  {
    id: 'mo-ch-2',
    islandId: 'mist-observatory',
    cefr: 'B2',
    topic: 'Perception & Deduction',
    prompt: 'Deduce what must have happened when the lighthouse bell rings softly:',
    audioPhrase: 'The lookout must have spotted an incoming ship through the mist.',
    options: [
      'The lookout must have spotted an incoming ship through the mist.',
      'The lookout can’t spotted an incoming ship through the mist.',
      'The lookout must spotting ships earlier today.',
    ],
    correctAnswer: 'The lookout must have spotted an incoming ship through the mist.',
    coachingNote: 'Use "must have + past participle" for strong logical deduction about a past event.',
    reviewTag: 'modals-deduction',
    lessonId: 'lesson-112',
  },
  {
    id: 'mo-ch-3',
    islandId: 'mist-observatory',
    cefr: 'B2',
    topic: 'Concessive Contrast',
    prompt: 'Pick the sentence using "despite" grammatically:',
    audioPhrase: 'Despite the brisk coastal breeze, the observatory lanterns glowed steadily.',
    options: [
      'Despite the brisk coastal breeze, the observatory lanterns glowed steadily.',
      'Despite it blew briskly, the lanterns glowed steadily.',
      'Although the brisk coastal breeze, lanterns stayed bright.',
    ],
    correctAnswer: 'Despite the brisk coastal breeze, the observatory lanterns glowed steadily.',
    coachingNote: '"Despite" takes a noun phrase or "-ing" gerund, whereas "although" takes a full clause.',
    reviewTag: 'contrast-linkers',
    lessonId: 'lesson-121',
  },

  // Aurora Citadel (C1-C2)
  {
    id: 'ac-ch-1',
    islandId: 'aurora-citadel',
    cefr: 'C1',
    topic: 'Negative Inversion',
    prompt: 'Select the C1–C2 inverted emphasis that reads crisply:',
    audioPhrase: 'Seldom have navigators witnessed so vivid a reflection across the bay.',
    options: [
      'Seldom have navigators witnessed so vivid a reflection across the bay.',
      'Seldom navigators have witnessed such vivid reflection across bay.',
      'Seldom did navigators witnessed a reflection so vivid.',
    ],
    correctAnswer: 'Seldom have navigators witnessed so vivid a reflection across the bay.',
    coachingNote: 'Fronting "Seldom" triggers auxiliary-subject inversion: "Seldom have navigators witnessed...".',
    reviewTag: 'inversion-c1',
    lessonId: 'lesson-210',
  },
  {
    id: 'ac-ch-2',
    islandId: 'aurora-citadel',
    cefr: 'C1',
    topic: 'Mixed Conditional Nuance',
    prompt: 'Link a past archival choice to present harbor safety:',
    audioPhrase: 'Had the architects reinforced that pier, it would withstand winter gales effortlessly today.',
    options: [
      'Had the architects reinforced that pier, it would withstand winter gales effortlessly today.',
      'Had reinforced the architects that pier, it withstands gales today.',
      'If the architects reinforced that pier earlier, it would have withstood today.',
    ],
    correctAnswer: 'Had the architects reinforced that pier, it would withstand winter gales effortlessly today.',
    coachingNote: 'Inverted past unreal condition ("Had + subject + V3") + present result ("would withstand ... today").',
    reviewTag: 'mixed-conditionals',
    lessonId: 'lesson-224',
  },
  {
    id: 'ac-ch-3',
    islandId: 'aurora-citadel',
    cefr: 'C2',
    topic: 'Precision Collocation',
    prompt: 'Choose the most idiomatic academic/maritime phrasing:',
    audioPhrase: 'Clear signals proved instrumental in guiding distant vessels back to port.',
    options: [
      'Clear signals proved instrumental in guiding distant vessels back to port.',
      'Clear signals proved instrumentally to guide ships in harbor.',
      'Clear signals were instrumental for guide distant ships back.',
    ],
    correctAnswer: 'Clear signals proved instrumental in guiding distant vessels back to port.',
    coachingNote: '"Proved instrumental in + -ing" is a crisp C2 collocation meaning decisive in achieving an outcome.',
    reviewTag: 'c2-collocations',
    lessonId: 'lesson-248',
  },

  // Sun-Dune Oasis (Desert Climate · A2-B1)
  {
    id: 'od-ch-1',
    islandId: 'oasis-dunes',
    cefr: 'A2',
    topic: 'Desert & Oasis Prepositions',
    prompt: 'Describe where the date palms stand in Sun-Dune Oasis:',
    audioPhrase: 'Tall date palms grow around the cool emerald oasis.',
    options: [
      'Tall date palms grow around the cool emerald oasis.',
      'Tall date palms grow under the bottom of sand sky.',
      'Tall date palms grows between one drop water.',
    ],
    correctAnswer: 'Tall date palms grow around the cool emerald oasis.',
    coachingNote: '"Around" expresses circling a central landmark like an oasis pool.',
    reviewTag: 'prepositions-spatial',
    lessonId: 'lesson-04',
  },
  {
    id: 'od-ch-2',
    islandId: 'oasis-dunes',
    cefr: 'B1',
    topic: 'Comparatives in Climate',
    prompt: 'Compare the shaded oasis air with the open golden dunes:',
    audioPhrase: 'The oasis garden feels far cooler than the sunlit dunes nearby.',
    options: [
      'The oasis garden feels far cooler than the sunlit dunes nearby.',
      'The oasis garden feels more cooler that the dunes nearby.',
      'The oasis garden feel cooler as the sunlit dunes.',
    ],
    correctAnswer: 'The oasis garden feels far cooler than the sunlit dunes nearby.',
    coachingNote: 'Short adjectives add "-er" ("cooler") without "more", followed by "than".',
    reviewTag: 'comparatives-b1',
    lessonId: 'lesson-32',
  },
  {
    id: 'od-ch-3',
    islandId: 'oasis-dunes',
    cefr: 'B1',
    topic: 'Past Experience at the Bazaar',
    prompt: 'Choose the natural sentence about discovering spice tents:',
    audioPhrase: 'Travelers have rested beside these twin springs since ancient times.',
    options: [
      'Travelers have rested beside these twin springs since ancient times.',
      'Travelers have rested beside these twin springs for ancient times.',
      'Travelers rested beside springs since three hours ago.',
    ],
    correctAnswer: 'Travelers have rested beside these twin springs since ancient times.',
    coachingNote: 'Use "since" with a historical starting point ("since ancient times").',
    reviewTag: 'present-perfect-duration',
    lessonId: 'lesson-42',
  },

  // Emerald Lagoon (Tropical Climate · B1)
  {
    id: 'cl-ch-1',
    islandId: 'coral-lagoon',
    cefr: 'B1',
    topic: 'Relative Clauses',
    prompt: 'Connect the stilt huts cleanly to the turquoise lagoon:',
    audioPhrase: 'The stilt huts that line the lagoon overlook calm turquoise water.',
    options: [
      'The stilt huts that line the lagoon overlook calm turquoise water.',
      'The stilt huts which they line the lagoon overlooking water.',
      'The stilt huts what line the lagoon overlook water.',
    ],
    correctAnswer: 'The stilt huts that line the lagoon overlook calm turquoise water.',
    coachingNote: 'Defining relative clauses use "that" or "which" without repeating a pronoun ("they").',
    reviewTag: 'relative-clauses',
    lessonId: 'lesson-55',
  },
  {
    id: 'cl-ch-2',
    islandId: 'coral-lagoon',
    cefr: 'B1',
    topic: 'Descriptive Nature Vocabulary',
    prompt: 'Pick the natural phrase for sunlight on tropical lagoon waves:',
    audioPhrase: 'Gentle ripples shimmer beneath swaying coconut palms along the shore.',
    options: [
      'Gentle ripples shimmer beneath swaying coconut palms along the shore.',
      'Gentle ripples shakes under coconut palms in shore.',
      'Gentle ripples shimmers above ocean depth sky.',
    ],
    correctAnswer: 'Gentle ripples shimmer beneath swaying coconut palms along the shore.',
    coachingNote: 'Plural "ripples" takes base plural verb "shimmer" and "along the shore".',
    reviewTag: 'nature-collocations',
    lessonId: 'lesson-46',
  },
  {
    id: 'cl-ch-3',
    islandId: 'coral-lagoon',
    cefr: 'B1',
    topic: 'First Conditional Travel Plan',
    prompt: 'Express a realistic plan for swimming in Emerald Lagoon:',
    audioPhrase: 'If the tide stays calm, we will paddle across the lagoon before dusk.',
    options: [
      'If the tide stays calm, we will paddle across the lagoon before dusk.',
      'If the tide will stay calm, we paddle across yesterday.',
      'If the tide stayed calm, we will paddle right now.',
    ],
    correctAnswer: 'If the tide stays calm, we will paddle across the lagoon before dusk.',
    coachingNote: 'First Conditional uses present simple ("stays") in the "if" clause and "will + verb" in the result.',
    reviewTag: 'conditionals-b1',
    lessonId: 'lesson-61',
  },

  // Citrus Harbor (Subtropical Climate · B2)
  {
    id: 'ch-ch-1',
    islandId: 'citrus-harbor',
    cefr: 'B2',
    topic: 'Passive Voice in Architecture',
    prompt: 'Describe the subtropical stone quay and terraced gardens cleanly:',
    audioPhrase: 'The terraced port was lined with fragrant lemon groves centuries ago.',
    options: [
      'The terraced port was lined with fragrant lemon groves centuries ago.',
      'The terraced port lined with lemon groves by centuries ago.',
      'The terraced port was lining with lemon groves centuries.',
    ],
    correctAnswer: 'The terraced port was lined with fragrant lemon groves centuries ago.',
    coachingNote: 'Past simple passive ("was lined with...") highlights how a landmark was shaped over time.',
    reviewTag: 'passive-voice-b2',
    lessonId: 'lesson-108',
  },
  {
    id: 'ch-ch-2',
    islandId: 'citrus-harbor',
    cefr: 'B2',
    topic: 'Participle Clauses',
    prompt: 'Join two simultaneous scenes in the Citrus Harbor gardens:',
    audioPhrase: 'Strolling beneath the pergola, visitors catch the scent of sweet orange blossom.',
    options: [
      'Strolling beneath the pergola, visitors catch the scent of sweet orange blossom.',
      'Strolled beneath the pergola, the scent caught visitors easily.',
      'To strolling beneath pergola, visitors catch orange blossom.',
    ],
    correctAnswer: 'Strolling beneath the pergola, visitors catch the scent of sweet orange blossom.',
    coachingNote: 'Present participle ("Strolling...") shares the same subject ("visitors") as the main clause.',
    reviewTag: 'participle-clauses',
    lessonId: 'lesson-116',
  },
  {
    id: 'ch-ch-3',
    islandId: 'citrus-harbor',
    cefr: 'B2',
    topic: 'Sensory Collocations',
    prompt: 'Select the most natural description of the subtropical botanical fountain:',
    audioPhrase: 'Cool fountain spray refreshes the courtyard throughout the warm afternoon.',
    options: [
      'Cool fountain spray refreshes the courtyard throughout the warm afternoon.',
      'Cool fountain spray refreshing courtyard during warm afternoon long.',
      'Cool fountain spray does fresh to courtyard every afternoon.',
    ],
    correctAnswer: 'Cool fountain spray refreshes the courtyard throughout the warm afternoon.',
    coachingNote: '"Throughout + time period" smoothly expresses continuity across the entire afternoon.',
    reviewTag: 'prepositions-time',
    lessonId: 'lesson-124',
  },

  // Frost Hearth (Northern Climate · B2-C1)
  {
    id: 'fh-ch-1',
    islandId: 'frost-hearth',
    cefr: 'B2',
    topic: 'Contrast & Cozy Imagery',
    prompt: 'Describe the contrast between frost outside and the warm stone stove:',
    audioPhrase: 'Even though frost blankets the pines, embers glow warmly inside the stone hearth.',
    options: [
      'Even though frost blankets the pines, embers glow warmly inside the stone hearth.',
      'Even though the frost on pines, embers glow warmly in stove.',
      'Despite frost blanketing pines, but embers glowed warm.',
    ],
    correctAnswer: 'Even though frost blankets the pines, embers glow warmly inside the stone hearth.',
    coachingNote: '"Even though" introduces a full subject-verb clause without needing "but".',
    reviewTag: 'contrast-linkers',
    lessonId: 'lesson-121',
  },
  {
    id: 'fh-ch-2',
    islandId: 'frost-hearth',
    cefr: 'C1',
    topic: 'Inversion & Winter Atmosphere',
    prompt: 'Choose the polished C1 sentence for arriving at Frost Hearth village:',
    audioPhrase: 'Not only does the hearth warm the square, but it also guides travelers home.',
    options: [
      'Not only does the hearth warm the square, but it also guides travelers home.',
      'Not only the hearth warms the square, but also guiding travelers.',
      'Not only did the hearth warms square, it guides travelers too.',
    ],
    correctAnswer: 'Not only does the hearth warm the square, but it also guides travelers home.',
    coachingNote: 'Fronting "Not only" requires auxiliary inversion ("Not only does the hearth warm...").',
    reviewTag: 'inversion-c1',
    lessonId: 'lesson-210',
  },
  {
    id: 'fh-ch-3',
    islandId: 'frost-hearth',
    cefr: 'C1',
    topic: 'Sensory Precision',
    prompt: 'Pick the most vivid description of snow and stove smoke in the north:',
    audioPhrase: 'Ribbons of woodsmoke curl upward from the chimney into the crisp polar twilight.',
    options: [
      'Ribbons of woodsmoke curl upward from the chimney into the crisp polar twilight.',
      'Ribbons of woodsmoke curling up chimney to polar twilight cold.',
      'Woodsmoke curl upwards from chimney into crispness polar sky.',
    ],
    correctAnswer: 'Ribbons of woodsmoke curl upward from the chimney into the crisp polar twilight.',
    coachingNote: '"Crisp" naturally collocates with cold, fresh northern air, and "curl upward" captures rising smoke.',
    reviewTag: 'c1-lexis',
    lessonId: 'lesson-218',
  },
];

export function createDefaultArchipelagoProgress(): ArchipelagoProgressState {
  return {
    currentIslandId: 'lighthouse-port',
    visitedIslandIds: ['lighthouse-port'],
    completedChallengeIds: [],
    litBeaconIslandIds: [],
    totalVoyages: 0,
    isOnIsland: false,
    currentHarborId: 'grand-world',
    voyageStatus: 'skipped',
  };
}

export function getArchipelagoIslandSpec(id: ArchipelagoIslandId): ArchipelagoIslandSpec {
  return (
    MEOWLAND_ARCHIPELAGO_ISLANDS.find((island) => island.id === id) ??
    MEOWLAND_ARCHIPELAGO_ISLANDS[0]
  );
}

export function getArchipelagoIslandChallenges(
  islandId: ArchipelagoIslandId
): ArchipelagoIslandChallenge[] {
  return ARCHIPELAGO_ISLAND_CHALLENGES.filter((c) => c.islandId === islandId);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes walkable terrain height for any enlarged island.
 * - Shoreline rises smoothly from y = 0 at edge to a coastal & village plateau (~0.82m)
 * - Asymmetric scenic hill rises smoothly toward `spec.hillCenter` up to `spec.peakY`
 * - Desert oases and tropical lagoons carve gentle shallow basins down to -0.24m
 */
export function getArchipelagoIslandTerrainHeight(
  islandId: ArchipelagoIslandId,
  x: number,
  z: number
): number {
  if (islandId === 'lighthouse-port') return 0;
  const spec = getArchipelagoIslandSpec(islandId);
  const dx = x - spec.center.x;
  const dz = z - spec.center.z;
  const r = Math.hypot(dx, dz);
  const edge = Math.max(1, spec.radius - 0.35);
  if (r >= edge) return 0;

  // Smooth coastline into walkable coastal & village terrace (~0.82m)
  const u = Math.max(0, Math.min(1, 1 - r / edge));
  const shoreRamp = smoothstep(0.0, 0.22, u);
  let height = 0.82 * shoreRamp;

  // Gently sculpted scenic hill / ridge toward hillCenter
  const dHill = Math.hypot(x - spec.hillCenter.x, z - spec.hillCenter.z);
  if (dHill < spec.hillRadius) {
    const hu = 1 - dHill / spec.hillRadius;
    const hillRise = (spec.peakY - 0.82) * (0.5 - 0.5 * Math.cos(Math.PI * hu));
    height += hillRise * shoreRamp;
  }

  // Climate-specific gentle undulations (soft sand dunes / frost drifts outside flat center village)
  if (spec.climate === 'desert') {
    const duneFade = smoothstep(5.5, 16, r) * (1 - smoothstep(edge - 3.5, edge, r));
    height += Math.sin(dx * 0.24 + dz * 0.16) * 0.22 * duneFade;
  } else if (spec.climate === 'northern') {
    const driftFade = smoothstep(6.0, 16, r) * (1 - smoothstep(edge - 3.0, edge, r));
    height += Math.cos(dx * 0.22 - dz * 0.19) * 0.18 * driftFade;
  }

  // Carve shallow oasis / lagoon water basins cleanly below water level
  for (const wf of spec.waterFeatures) {
    if (wf.kind === 'oasis' || wf.kind === 'lagoon') {
      const ex = (x - wf.x) / Math.max(0.5, wf.radiusX);
      const ez = (z - wf.z) / Math.max(0.5, wf.radiusZ);
      const er = Math.hypot(ex, ez);
      if (er < 1.28) {
        const bowl = 1 - smoothstep(0.55, 1.28, er);
        height = height * (1 - bowl) + -0.22 * bowl;
      }
    }
  }

  return Number(height.toFixed(4));
}

export function clampToArchipelagoIslandBounds(
  pos: Vec3Town,
  islandId: ArchipelagoIslandId
): Vec3Town {
  if (islandId === 'lighthouse-port') return pos;
  const spec = getArchipelagoIslandSpec(islandId);
  const margin = 0.85;
  const minX = spec.center.x - spec.radius + margin;
  const maxX = spec.center.x + spec.radius - margin;
  const minZ = Math.min(spec.pierStartZ, spec.boatDockPos.z) + 0.65;
  const maxZ = spec.center.z + spec.radius - margin;
  const cx = Math.max(minX, Math.min(maxX, pos.x));
  const cz = Math.max(minZ, Math.min(maxZ, pos.z));
  const layout = getArchipelagoIslandPhysicsLayout(islandId);
  const res = resolvePointInsideIslandCircleOrPier(cx, cz, spec);
  const baseTerrainY = getArchipelagoIslandTerrainHeight(islandId, res.x, res.z);
  let supportY = baseTerrainY;
  for (const box of layout.boxes) {
    if (
      box.topSurfaceY !== undefined &&
      res.x >= box.minX &&
      res.x <= box.maxX &&
      res.z >= box.minZ &&
      res.z <= box.maxZ &&
      box.topSurfaceY > supportY
    ) {
      supportY = box.topSurfaceY;
    }
  }
  return { x: res.x, y: supportY, z: res.z };
}

function resolvePointInsideIslandCircleOrPier(
  x: number,
  z: number,
  spec: ArchipelagoIslandSpec
): { x: number; z: number } {
  const onPier =
    Math.abs(x - spec.center.x) <= 1.85 &&
    z >= spec.pierStartZ &&
    z <= spec.pierEndZ + 0.6;
  if (onPier) {
    return { x, z };
  }
  const dx = x - spec.center.x;
  const dz = z - spec.center.z;
  const r = Math.hypot(dx, dz);
  const maxWalkR = spec.radius - 0.95;
  if (r <= maxWalkR || r < 1e-5) return { x, z };
  return {
    x: spec.center.x + (dx / r) * maxWalkR,
    z: spec.center.z + (dz / r) * maxWalkR,
  };
}

export interface ArchipelagoTrialShrineSpec {
  id: 'trial-mist-lantern' | 'trial-frost-sanctum' | 'trial-aurora-vault';
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  label: string;
  accentHex: string;
  dx: number;
  dz: number;
}

/** Single-source registry for Sanctuary Trial shrines mounted on offshore CEFR islands. */
export const ARCHIPELAGO_TRIAL_SHRINE_SPECS: readonly ArchipelagoTrialShrineSpec[] = [
  {
    id: 'trial-mist-lantern',
    islandId: 'mist-observatory',
    label: 'Cloudcrest Mist Shrine',
    accentHex: '#38BDF8',
    dx: 5.2,
    dz: -4.8,
  },
  {
    id: 'trial-frost-sanctum',
    islandId: 'frost-hearth',
    label: 'Frost Hearth Runic Sanctum Shrine',
    accentHex: '#06B6D4',
    dx: 5.2,
    dz: -4.8,
  },
  {
    id: 'trial-aurora-vault',
    islandId: 'aurora-citadel',
    label: 'Aurora Citadel Rhetorical Vault Shrine',
    accentHex: '#A855F7',
    dx: 5.2,
    dz: -4.8,
  },
];

export function getArchipelagoTrialShrineSpec(
  islandId: ArchipelagoIslandId
): ArchipelagoTrialShrineSpec | null {
  return ARCHIPELAGO_TRIAL_SHRINE_SPECS.find((s) => s.islandId === islandId) ?? null;
}

const layoutCache = new Map<ArchipelagoIslandId, WorldPhysicsLayout>();

export function getArchipelagoIslandPhysicsLayout(
  islandId: ArchipelagoIslandId
): WorldPhysicsLayout {
  const cached = layoutCache.get(islandId);
  if (cached) return cached;

  const spec = getArchipelagoIslandSpec(islandId);
  const terrainHeightAt = (x: number, z: number) =>
    getArchipelagoIslandTerrainHeight(islandId, x, z);

  const cylinders: CylinderCollider[] = [];
  const boxes: BoxCollider[] = [];

  // Walkable wooden pier connecting boat berth cleanly to island shore slope
  const pierMidZ = (spec.pierStartZ + spec.pierEndZ) * 0.5;
  const pierHalfZ = (spec.pierEndZ - spec.pierStartZ) * 0.5;
  boxes.push({
    id: `${spec.id}-pier`,
    label: `${spec.name} Timber Pier`,
    minX: spec.center.x - 1.95,
    maxX: spec.center.x + 1.95,
    minY: -0.9,
    maxY: 0.28,
    minZ: spec.pierStartZ,
    maxZ: spec.pierEndZ,
    topSurfaceY: 0.28,
    stepUpTolerance: 0.45,
    kind: 'pier',
  });
  // Left and right timber pier rails (open north & south ends)
  boxes.push(
    {
      id: `${spec.id}-pier-rail-w`,
      label: `${spec.name} Pier Railing`,
      minX: spec.center.x - 2.2,
      maxX: spec.center.x - 1.8,
      minY: 0,
      maxY: 1.2,
      minZ: pierMidZ - pierHalfZ + 0.15,
      maxZ: pierMidZ + pierHalfZ - 0.2,
      kind: 'wall',
    },
    {
      id: `${spec.id}-pier-rail-e`,
      label: `${spec.name} Pier Railing`,
      minX: spec.center.x + 1.8,
      maxX: spec.center.x + 2.2,
      minY: 0,
      maxY: 1.2,
      minZ: pierMidZ - pierHalfZ + 0.15,
      maxZ: pierMidZ + pierHalfZ - 0.2,
      kind: 'wall',
    }
  );

  // Island Village Buildings & Hearth Stove (anchored with minYPad)
  for (const bld of spec.buildings) {
    if (bld.kind === 'pergola' || bld.kind === 'garden-arch') {
      // Corner posts only so the cat can walk underneath pergolas and arches cleanly!
      const pxOffsets = [
        [-bld.halfX + 0.28, -bld.halfZ + 0.28],
        [bld.halfX - 0.28, -bld.halfZ + 0.28],
        [-bld.halfX + 0.28, bld.halfZ - 0.28],
        [bld.halfX - 0.28, bld.halfZ - 0.28],
      ];
      pxOffsets.forEach(([ox, oz], pIdx) => {
        const post = createAnchoredCylinderEntity({
          id: `${bld.id}-post-${pIdx}`,
          label: bld.label,
          x: bld.x + ox,
          z: bld.z + oz,
          radius: 0.24,
          height: bld.height,
          terrainHeightAt,
          sinkOffset: 0.18,
          minYPad: 0.5,
          kind: 'column',
        });
        cylinders.push(post.collider);
      });
    } else {
      const bldEntity = createAnchoredBoxEntity({
        id: bld.id,
        label: bld.label,
        x: bld.x,
        z: bld.z,
        halfX: bld.halfX,
        halfZ: bld.halfZ,
        height: bld.height,
        terrainHeightAt,
        sinkOffset: 0.22,
        minYPad: 0.55,
        walkableTop: false,
        kind: 'wall',
      });
      boxes.push(bldEntity.collider);
    }
  }

  // Garden fountains / ice pond rim curbs (fountains solid; oases & lagoons shallow-walkable around edge)
  for (const wf of spec.waterFeatures) {
    if (wf.kind === 'garden-fountain') {
      const rim = createAnchoredCylinderEntity({
        id: wf.id,
        label: wf.label,
        x: wf.x,
        z: wf.z,
        radius: Math.max(1.1, Math.min(wf.radiusX, wf.radiusZ) * 0.72),
        height: 1.05,
        terrainHeightAt,
        sinkOffset: 0.16,
        minYPad: 0.4,
        kind: 'fountain',
      });
      cylinders.push(rim.collider);
    }
  }

  // Island Beacon Pedestal (anchored cleanly to hilltop slope with minYPad)
  const beaconPlinth = createAnchoredCylinderEntity({
    id: `${spec.id}-beacon-pedestal`,
    label: `${spec.name} Beacon Pedestal`,
    x: spec.beaconPos.x,
    z: spec.beaconPos.z,
    radius: 0.95,
    height: 3.4,
    terrainHeightAt,
    sinkOffset: 0.18,
    minYPad: 0.5,
    kind: 'fountain',
  });
  cylinders.push(beaconPlinth.collider);

  // Landmark Pillars
  for (const pillar of spec.pillars) {
    const entity = createAnchoredCylinderEntity({
      id: pillar.id,
      label: pillar.label,
      x: pillar.x,
      z: pillar.z,
      radius: pillar.radius + 0.06,
      height: pillar.height,
      terrainHeightAt,
      sinkOffset: 0.18,
      minYPad: 0.5,
      kind: 'column',
    });
    cylinders.push(entity.collider);
  }

  // Trees (pine skirt clearance 0.62 * scale on evergreens!)
  for (const tree of spec.trees) {
    const colliderRadius =
      tree.kind === 'pine'
        ? Number((0.62 * tree.scale).toFixed(2))
        : Number((0.36 * tree.scale).toFixed(2));
    const entity = createAnchoredCylinderEntity({
      id: tree.id,
      label: `${spec.name} ${tree.kind === 'pine' ? 'Pine Tree' : tree.kind === 'cypress' ? 'Cypress Tree' : 'Palm Tree'}`,
      x: tree.x,
      z: tree.z,
      radius: colliderRadius,
      height: 3.8 * tree.scale,
      terrainHeightAt,
      sinkOffset: 0.2,
      minYPad: 0.5,
      kind: 'tree',
    });
    cylinders.push(entity.collider);
  }

  // Boulders
  for (const rock of spec.boulders) {
    const entity = createAnchoredCylinderEntity({
      id: rock.id,
      label: `${spec.name} Coastal Boulder`,
      x: rock.x,
      z: rock.z,
      radius: rock.radius,
      height: rock.height + 0.35,
      terrainHeightAt,
      sinkOffset: 0.22,
      minYPad: 0.5,
      kind: 'prop',
    });
    cylinders.push(entity.collider);
  }

  // Optional Sanctuary Trial Shrine (anchored with minYPad on island slope)
  const trialShrine = getArchipelagoTrialShrineSpec(spec.id);
  if (trialShrine) {
    const sx = Number((spec.center.x + trialShrine.dx).toFixed(2));
    const sz = Number((spec.center.z + trialShrine.dz).toFixed(2));
    const shrineEntity = createAnchoredCylinderEntity({
      id: `shrine-${trialShrine.id}`,
      label: trialShrine.label,
      x: sx,
      z: sz,
      radius: 0.85,
      height: 2.4,
      terrainHeightAt,
      sinkOffset: 0.14,
      minYPad: 0.45,
      kind: 'prop',
    });
    cylinders.push(shrineEntity.collider);
  }

  const layout: WorldPhysicsLayout = {
    locationId: spec.id,
    bounds: {
      minX: spec.center.x - spec.radius,
      maxX: spec.center.x + spec.radius,
      minZ: Math.min(spec.pierStartZ, spec.center.z - spec.radius),
      maxZ: spec.center.z + spec.radius,
      margin: 0.75,
    },
    cylinders,
    boxes,
    ramps: [],
    portals: [],
    terrainHeightAt,
  };

  layoutCache.set(islandId, layout);
  return layout;
}

export interface ArchipelagoBoatTrajectory {
  fromId: ArchipelagoIslandId;
  toId: ArchipelagoIslandId;
  startPos: Vec3Town;
  endPos: Vec3Town;
  controlPos: Vec3Town;
  boardingSec: number;
  sailingSec: number;
  arrivingSec: number;
  totalSec: number;
  distanceMeters: number;
  fromSpawnPos: Vec3Town;
  toSpawnPos: Vec3Town;
}

export interface ArchipelagoBoatFramePose {
  phase: ArchipelagoVoyagePhase;
  tNorm: number;
  sailProgress: number;
  distToDest: number;
  boatPos: Vec3Town;
  boatYaw: number;
  catPos: Vec3Town;
  catYaw: number;
  rollRad: number;
  pitchRad: number;
  wakeActive: boolean;
  complete: boolean;
}

export function createArchipelagoBoatTrajectory(
  fromId: ArchipelagoIslandId,
  toId: ArchipelagoIslandId
): ArchipelagoBoatTrajectory {
  const fromSpec = getArchipelagoIslandSpec(fromId);
  const toSpec = getArchipelagoIslandSpec(toId);
  const startPos = { ...fromSpec.boatDockPos };
  const endPos = { ...toSpec.boatDockPos };
  const dist = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);

  // Sweeping nautical sea curve clearing breakwater & neighboring shorelines
  const midX = (startPos.x + endPos.x) * 0.5 + (startPos.x < endPos.x ? -10 : 10);
  const midZ =
    (startPos.z + endPos.z) * 0.5 +
    (fromId === 'lighthouse-port' || toId === 'lighthouse-port' ? 14 : -18);

  const boardingSec = 0.65;
  // Genuine open-sea crossing time (~4.6s for closer islands up to ~7.8s for Frost Hearth)
  const sailingSec = Math.max(4.4, Math.min(8.0, Number((2.9 + dist * 0.0125).toFixed(2))));
  const arrivingSec = 0.65;

  return {
    fromId,
    toId,
    startPos,
    endPos,
    controlPos: { x: midX, y: 0.04, z: midZ },
    boardingSec,
    sailingSec,
    arrivingSec,
    totalSec: Number((boardingSec + sailingSec + arrivingSec).toFixed(2)),
    distanceMeters: Number(dist.toFixed(1)),
    fromSpawnPos: { ...fromSpec.spawnPos },
    toSpawnPos: { ...toSpec.spawnPos },
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function quadBezierDeriv(p0: number, p1: number, p2: number, t: number): number {
  return 2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1);
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function evaluateBoatVoyageFrame(
  trajectory: ArchipelagoBoatTrajectory,
  elapsedSec: number,
  reducedMotion = false
): ArchipelagoBoatFramePose {
  if (reducedMotion || elapsedSec >= trajectory.totalSec) {
    const destSpec = getArchipelagoIslandSpec(trajectory.toId);
    return {
      phase: 'docked',
      tNorm: 1,
      sailProgress: 1,
      distToDest: 0,
      boatPos: { ...trajectory.endPos },
      boatYaw: destSpec.boatDockYaw,
      catPos: { ...trajectory.toSpawnPos },
      catYaw: 0,
      rollRad: 0,
      pitchRad: 0,
      wakeActive: false,
      complete: true,
    };
  }

  const t = Math.max(0, elapsedSec);
  const deckOffsetY = 0.48;

  if (t < trajectory.boardingSec) {
    const p = smoothstep01(t / Math.max(0.01, trajectory.boardingSec));
    const catX = lerp(trajectory.fromSpawnPos.x, trajectory.startPos.x, p);
    const catZ = lerp(trajectory.fromSpawnPos.z, trajectory.startPos.z, p);
    const catY =
      lerp(trajectory.fromSpawnPos.y, trajectory.startPos.y + deckOffsetY, p) +
      Math.sin(p * Math.PI) * 0.48;
    const dx = trajectory.controlPos.x - trajectory.startPos.x;
    const dz = trajectory.controlPos.z - trajectory.startPos.z;
    const yaw = Math.atan2(dx, dz);
    return {
      phase: 'boarding',
      tNorm: t / trajectory.totalSec,
      sailProgress: 0,
      distToDest: trajectory.distanceMeters,
      boatPos: { ...trajectory.startPos },
      boatYaw: yaw,
      catPos: { x: catX, y: catY, z: catZ },
      catYaw: yaw,
      rollRad: Math.sin(p * Math.PI) * 0.04,
      pitchRad: 0,
      wakeActive: false,
      complete: false,
    };
  }

  const sailEnd = trajectory.boardingSec + trajectory.sailingSec;
  if (t < sailEnd) {
    const sRaw = (t - trajectory.boardingSec) / Math.max(0.01, trajectory.sailingSec);
    const s = smoothstep01(sRaw);
    const bx = quadBezier(trajectory.startPos.x, trajectory.controlPos.x, trajectory.endPos.x, s);
    const bz = quadBezier(trajectory.startPos.z, trajectory.controlPos.z, trajectory.endPos.z, s);
    const vx = quadBezierDeriv(trajectory.startPos.x, trajectory.controlPos.x, trajectory.endPos.x, s);
    const vz = quadBezierDeriv(trajectory.startPos.z, trajectory.controlPos.z, trajectory.endPos.z, s);
    const boatYaw = Math.atan2(vx, vz);
    const bob = Math.sin(t * 3.6) * 0.06;
    const rollRad = Math.sin(t * 2.7) * 0.055;
    const pitchRad = Math.cos(t * 3.2) * 0.035;
    const distToDest = Math.hypot(trajectory.endPos.x - bx, trajectory.endPos.z - bz);

    return {
      phase: 'sailing',
      tNorm: t / trajectory.totalSec,
      sailProgress: sRaw,
      distToDest,
      boatPos: { x: bx, y: trajectory.startPos.y + bob, z: bz },
      boatYaw,
      catPos: { x: bx, y: trajectory.startPos.y + deckOffsetY + bob, z: bz },
      catYaw: boatYaw,
      rollRad,
      pitchRad,
      wakeActive: true,
      complete: false,
    };
  }

  const aRaw = (t - sailEnd) / Math.max(0.01, trajectory.arrivingSec);
  const a = smoothstep01(aRaw);
  const destSpec = getArchipelagoIslandSpec(trajectory.toId);
  const catX = lerp(trajectory.endPos.x, trajectory.toSpawnPos.x, a);
  const catZ = lerp(trajectory.endPos.z, trajectory.toSpawnPos.z, a);
  const catY =
    lerp(trajectory.endPos.y + deckOffsetY, trajectory.toSpawnPos.y, a) +
    Math.sin(a * Math.PI) * 0.45;
  const stepYaw = Math.atan2(
    trajectory.toSpawnPos.x - trajectory.endPos.x,
    trajectory.toSpawnPos.z - trajectory.endPos.z
  );

  return {
    phase: 'arriving',
    tNorm: t / trajectory.totalSec,
    sailProgress: 1,
    distToDest: 0,
    boatPos: { ...trajectory.endPos },
    boatYaw: destSpec.boatDockYaw,
    catPos: { x: catX, y: catY, z: catZ },
    catYaw: a < 0.85 ? stepYaw : 0,
    rollRad: Math.sin(a * Math.PI) * 0.035,
    pitchRad: 0,
    wakeActive: false,
    complete: false,
  };
}

const PREFERRED_TO_ISLAND: Record<
  PreferredCefrChoice,
  Exclude<ArchipelagoIslandId, 'lighthouse-port'>[]
> = {
  A1: ['lantern-cove', 'oasis-dunes'],
  A2: ['lantern-cove', 'oasis-dunes', 'coral-lagoon'],
  'B1+': ['compass-atoll', 'coral-lagoon', 'mist-observatory', 'citrus-harbor', 'frost-hearth', 'aurora-citadel'],
};

export function getRecommendedIslandForProgress(
  progress: UserProgress
): Exclude<ArchipelagoIslandId, 'lighthouse-port'> {
  const lit = new Set(progress.meowlandProgress?.archipelago?.litBeaconIslandIds ?? []);
  if (progress.preferredCefrLevel) {
    const bucket = PREFERRED_TO_ISLAND[progress.preferredCefrLevel];
    const unlitInBucket = bucket.find((id) => !lit.has(id));
    if (unlitInBucket) return unlitInBucket;
  }

  const baseline: Exclude<ArchipelagoIslandId, 'lighthouse-port'> =
    progress.xp >= 1500
      ? 'aurora-citadel'
      : progress.xp >= 1100
        ? 'frost-hearth'
        : progress.xp >= 820
          ? 'citrus-harbor'
          : progress.xp >= 600
            ? 'mist-observatory'
            : progress.xp >= 420
              ? 'coral-lagoon'
              : progress.xp >= 260
                ? 'compass-atoll'
                : progress.xp >= 120
                  ? 'oasis-dunes'
                  : 'lantern-cove';

  if (!lit.has(baseline)) return baseline;
  const nextUnlit = ARCHIPELAGO_OFFSHORE_IDS.find((id) => !lit.has(id));
  return nextUnlit ?? baseline;
}

export function resolveBoatDestinationFromText(
  rawText: string,
  currentIslandId: ArchipelagoIslandId = 'lighthouse-port',
  recommendedIslandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'> = 'lantern-cove'
): { action: 'sail' | 'return'; destinationId: ArchipelagoIslandId } | null {
  const cleaned = rawText
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;

  const hasBoatOrSailIntent =
    /\b(sail|sailing|boat|ferry|voyage|ship|row|paddle|embark|board)\b/.test(cleaned);
  const hasReturnIntent =
    /\b(return|go back|head back|come back|sail back|back)\b/.test(cleaned);
  const mentionsMainland =
    /\b(mainland|lighthouse(?:\s*port)?|harbor|harbour|port|dock|quay|jetty|home)\b/.test(
      cleaned
    );

  // Explicit named & climate-aliased offshore islands
  const islandPatterns: Array<{
    id: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
    re: RegExp;
  }> = [
    { id: 'lantern-cove', re: /\blantern(?:\s*cove)?\b/ },
    { id: 'compass-atoll', re: /\bcompass(?:\s*atoll)?\b/ },
    { id: 'mist-observatory', re: /\bmist(?:\s*observatory)?\b/ },
    { id: 'aurora-citadel', re: /\baurora(?:\s*citadel)?\b/ },
    { id: 'oasis-dunes', re: /\b(?:sun[-\s]?dune\s*)?(?:oasis|dunes|desert)(?:\s*island)?\b/ },
    { id: 'coral-lagoon', re: /\b(?:emerald\s*)?(?:lagoon|tropic(?:s|al))(?:\s*island)?\b/ },
    { id: 'citrus-harbor', re: /\b(?:citrus(?:\s*harbou?r)?|subtropic(?:s|al)|gardens)(?:\s*island)?\b/ },
    { id: 'frost-hearth', re: /\b(?:frost(?:\s*hearth)?|hearth|stove|snow|north(?:ern)?)(?:\s*island)?\b/ },
  ];

  // Return to mainland / dock commands (priority when mentioning mainland or sailing back from an island)
  if (
    (hasReturnIntent &&
      (mentionsMainland || hasBoatOrSailIntent || currentIslandId !== 'lighthouse-port')) ||
    (hasBoatOrSailIntent &&
      mentionsMainland &&
      !/\bisland\b/.test(cleaned) &&
      !islandPatterns.some((p) => p.re.test(cleaned)))
  ) {
    if (
      mentionsMainland ||
      hasBoatOrSailIntent ||
      /\b(go back|return|sail back|head back)\b/.test(cleaned)
    ) {
      return { action: 'return', destinationId: 'lighthouse-port' };
    }
  }

  for (const entry of islandPatterns) {
    if (
      entry.re.test(cleaned) &&
      (hasBoatOrSailIntent ||
        /\b(go|head|walk|visit|travel|cross|to)\b/.test(cleaned) ||
        cleaned === entry.id)
    ) {
      return { action: 'sail', destinationId: entry.id };
    }
  }

  // Generic "sail to island" / "take the boat"
  if (hasBoatOrSailIntent && /\b(island|islands|archipelago|across|out)\b/.test(cleaned)) {
    return { action: 'sail', destinationId: recommendedIslandId };
  }

  if (hasBoatOrSailIntent && /\b(to)\b/.test(cleaned) && currentIslandId === 'lighthouse-port') {
    return { action: 'sail', destinationId: recommendedIslandId };
  }

  if (
    hasBoatOrSailIntent &&
    currentIslandId !== 'lighthouse-port' &&
    !islandPatterns.some((e) => e.re.test(cleaned))
  ) {
    return { action: 'return', destinationId: 'lighthouse-port' };
  }

  return null;
}

export function recordArchipelagoVoyageInProgress(
  prev: UserProgress,
  destIslandId: ArchipelagoIslandId,
  harborId = 'grand-world'
): UserProgress {
  return updateMeowlandProgressInProgress(prev, (cur) => {
    const base = cur.archipelago ?? createDefaultArchipelagoProgress();
    const visited = Array.from(new Set([...base.visitedIslandIds, destIslandId]));
    const isOnIsland = destIslandId !== 'lighthouse-port';
    return {
      ...cur,
      archipelago: {
        ...base,
        currentIslandId: destIslandId,
        visitedIslandIds: visited,
        totalVoyages: base.totalVoyages + (base.currentIslandId === destIslandId ? 0 : 1),
        isOnIsland,
        currentHarborId: harborId,
        voyageStatus: isOnIsland ? 'boarded' : 'returned',
      },
    };
  });
}

export function completeIslandChallengeInProgress(
  prev: UserProgress,
  payload: {
    challengeId: string;
    selectedOption: string;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  correct: boolean;
  awardedXp: number;
  awardedCoins: number;
  beaconJustLit: boolean;
  newlyUnlockedOutfits: CatOutfitId[];
} {
  const challenge = ARCHIPELAGO_ISLAND_CHALLENGES.find((c) => c.id === payload.challengeId);
  if (!challenge) {
    return {
      nextProgress: prev,
      correct: false,
      awardedXp: 0,
      awardedCoins: 0,
      beaconJustLit: false,
      newlyUnlockedOutfits: [],
    };
  }

  const todayIso = payload.todayIso ?? getTodayIso();
  const correct = payload.selectedOption.trim() === challenge.correctAnswer;

  if (!correct) {
    const missedNext = enqueueStumbleItemInProgress(prev, {
      id: `archipelago-${challenge.id}`,
      lessonId: challenge.lessonId,
      exerciseId: `archipelago-${challenge.id}`,
      reviewTag: challenge.reviewTag,
      prompt: challenge.prompt,
      correctAnswer: challenge.correctAnswer,
      missed: true,
      sourceKind: 'game',
      todayIso,
    });
    return {
      nextProgress: {
        ...missedNext,
        totalAnswers: (missedNext.totalAnswers ?? 0) + 1,
      },
      correct: false,
      awardedXp: 0,
      awardedCoins: 0,
      beaconJustLit: false,
      newlyUnlockedOutfits: [],
    };
  }

  const baseArch = prev.meowlandProgress?.archipelago ?? createDefaultArchipelagoProgress();
  const alreadyCompleted = baseArch.completedChallengeIds.includes(challenge.id);
  const completedChallengeIds = Array.from(
    new Set([...baseArch.completedChallengeIds, challenge.id])
  );

  const islandChallengeIds = getArchipelagoIslandChallenges(challenge.islandId).map((c) => c.id);
  const islandAllSolved = islandChallengeIds.every((id) => completedChallengeIds.includes(id));
  const beaconWasLit = baseArch.litBeaconIslandIds.includes(challenge.islandId);
  const beaconJustLit = islandAllSolved && !beaconWasLit;
  const litBeaconIslandIds: ArchipelagoIslandId[] = beaconJustLit
    ? [...baseArch.litBeaconIslandIds, challenge.islandId]
    : [...baseArch.litBeaconIslandIds];

  // Award proportional XP + Coins through canonical activity pipeline
  const existingClaims = prev.claimedRewardIds ?? [];
  const allBeaconsLitJustNow =
    beaconJustLit &&
    litBeaconIslandIds.length >= ARCHIPELAGO_TOTAL_BEACONS &&
    !existingClaims.includes('archipelago-master-voyager');
  const xpReward = (alreadyCompleted ? 5 : beaconJustLit ? 32 : 18) + (allBeaconsLitJustNow ? 35 : 0);
  const coinReward =
    (alreadyCompleted ? 3 : beaconJustLit ? 22 : 10) + (allBeaconsLitJustNow ? 40 : 0);

  let next = updateMeowlandProgressInProgress(prev, (cur) => {
    const curArch = cur.archipelago ?? createDefaultArchipelagoProgress();
    return {
      ...cur,
      archipelago: {
        ...curArch,
        completedChallengeIds,
        litBeaconIslandIds,
      },
    };
  });

  // Unlock sailor milestones cleanly as beacons illuminate
  const newlyUnlockedOutfits: CatOutfitId[] = [];
  const nextOwned = [...next.ownedOutfitIds];
  for (const milestone of ARCHIPELAGO_SAILOR_MILESTONES) {
    if (
      litBeaconIslandIds.length >= milestone.requiredBeacons &&
      !nextOwned.includes(milestone.outfitId)
    ) {
      nextOwned.push(milestone.outfitId);
      newlyUnlockedOutfits.push(milestone.outfitId);
    }
  }
  const nextClaims = allBeaconsLitJustNow
    ? Array.from(new Set([...(next.claimedRewardIds ?? []), 'archipelago-master-voyager']))
    : next.claimedRewardIds;
  next = {
    ...next,
    ownedOutfitIds: nextOwned,
    claimedRewardIds: nextClaims,
    totalCorrectAnswers: (next.totalCorrectAnswers ?? 0) + 1,
    totalAnswers: (next.totalAnswers ?? 0) + 1,
  };

  const awarded = awardActivityProgress(next, {
    xpReward,
    coinReward,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });

  return {
    nextProgress: {
      ...awarded.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(awarded.nextProgress),
    },
    correct: true,
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    beaconJustLit,
    newlyUnlockedOutfits,
  };
}
