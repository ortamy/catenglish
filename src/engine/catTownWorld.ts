import type { CatAction, CatOutfitId } from '../types/learning.ts';

export type TownLocationId =
  | 'plaza'
  | 'cafe'
  | 'park'
  | 'post-office'
  | 'bus-stop'
  | 'roman-ruins'
  | 'observatory';

export type TownLandmarkId = TownLocationId;

export type TownCefrFilter = 'all' | 'A1' | 'A2' | 'B1' | 'B2';

export type TownAtmosphere = 'day' | 'night' | 'twilight';

export type TownTargetId =
  | 'fountain'
  | 'plaza-bench'
  | 'lantern'
  | 'cafe'
  | 'cafe-table'
  | 'sofa'
  | 'umbrella'
  | 'park'
  | 'bench'
  | 'tunnel'
  | 'box'
  | 'ball'
  | 'post'
  | 'postbox'
  | 'ramp'
  | 'crate'
  | 'bus-stop'
  | 'crosswalk'
  | 'streetlamp'
  | 'arch'
  | 'column'
  | 'plinth'
  | 'urn'
  | 'telescope'
  | 'dome'
  | 'star-lantern'
  | 'parapet';

export interface Vec3Town {
  x: number;
  y: number;
  z: number;
}

export interface TownBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface TownPropSpec {
  id: TownTargetId;
  locationId: TownLocationId;
  label: string;
  center: Vec3Town;
  halfExtents: { hx: number; hy: number; hz: number };
  topSurfaceY: number;
  approachOffset: Vec3Town;
  behindOffset?: Vec3Town;
  solidCollision: boolean;
  /** Optional inclined ramp metadata (sloping along X from highX -> lowX). */
  rampSlope?: {
    highX: number;
    lowX: number;
    highY: number;
    lowY: number;
    halfZ: number;
  };
}

export interface TownHotspot {
  id: string;
  locationId: TownLocationId;
  landmarkId: TownLocationId;
  targetId: TownTargetId;
  title: string;
  verbTag: string;
  prepositionTag: string;
  markerPos: Vec3Town;
  npcPos: Vec3Town;
  npcYaw: number;
  npcVariant: 'companionA' | 'companionB';
  npcOutfits?: CatOutfitId[];
  npcAction: CatAction | 'slideDown' | 'putBallInBox' | 'crossWalk';
  sentence: string;
  physicsCue: string;
  ruPhysicsCue: string;
  vectorFormula: string;
  tryCommand: string;
  coinReward: number;
}

export interface TownLocationSpec {
  id: TownLocationId;
  title: string;
  shortName: string;
  level: 'A1' | 'A1–A2' | 'A2' | 'A2–B1' | 'B1' | 'B1–B2' | 'B2';
  filterGroup: Exclude<TownCefrFilter, 'all'>;
  focusLabel: string;
  grammarTags: string[];
  description: string;
  atmosphere: TownAtmosphere;
  accentHex: string;
  bounds: TownBounds;
  spawn: { position: Vec3Town; yaw: number };
  cameraOffset: Vec3Town;
  cameraTargetOffset: Vec3Town;
  suggestedCommands: string[];
  props: TownPropSpec[];
  hotspots: TownHotspot[];
}

export const TOWN_LEVEL_FILTERS: { id: TownCefrFilter; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'A1', label: 'Kids / A1' },
  { id: 'A2', label: 'A2' },
  { id: 'B1', label: 'B1' },
  { id: 'B2', label: 'B2' },
];

export const TOWN_LOCATIONS: TownLocationSpec[] = [
  {
    id: 'plaza',
    title: 'Central Plaza & Fountain',
    shortName: 'Central Plaza',
    level: 'A1',
    filterGroup: 'A1',
    focusLabel: 'Place prepositions: next to, around, beside, at',
    grammarTags: ['next to', 'around', 'beside', 'at'],
    description:
      'Sunny cobblestone square anchored by a bubbling two-tier fountain, park benches, and flower planters.',
    atmosphere: 'day',
    accentHex: '#10B981',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -7.8, maxZ: 7.8 },
    spawn: { position: { x: 0, y: 0, z: 3.4 }, yaw: Math.PI },
    cameraOffset: { x: 4.8, y: 5.0, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.75, z: -0.9 },
    suggestedCommands: [
      'Sit next to the fountain',
      'Walk around the fountain',
      'Wave at the fountain',
      'Sit on the plaza bench',
    ],
    props: [
      {
        id: 'fountain',
        locationId: 'plaza',
        label: 'Central Fountain',
        center: { x: 0, y: 0, z: -0.6 },
        halfExtents: { hx: 1.85, hy: 1.6, hz: 1.85 },
        topSurfaceY: 0.72,
        approachOffset: { x: 0, y: 0, z: 2.35 },
        behindOffset: { x: 0, y: 0, z: -2.45 },
        solidCollision: true,
      },
      {
        id: 'plaza-bench',
        locationId: 'plaza',
        label: 'Plaza Bench',
        center: { x: -3.6, y: 0, z: 0.6 },
        halfExtents: { hx: 0.58, hy: 0.85, hz: 1.05 },
        topSurfaceY: 0.54,
        approachOffset: { x: 1.25, y: 0, z: 0 },
        behindOffset: { x: -1.15, y: 0, z: 0 },
        solidCollision: true,
      },
      {
        id: 'lantern',
        locationId: 'plaza',
        label: 'Plaza Lantern',
        center: { x: 3.5, y: 0, z: -1.6 },
        halfExtents: { hx: 0.42, hy: 2.4, hz: 0.42 },
        topSurfaceY: 0,
        approachOffset: { x: -0.95, y: 0, z: 0.65 },
        solidCollision: true,
      },
    ],
    hotspots: [
      {
        id: 'hs-fountain-sit',
        locationId: 'plaza',
        landmarkId: 'plaza',
        targetId: 'fountain',
        title: 'Central Plaza Meeting',
        verbTag: 'sit',
        prepositionTag: 'next to',
        markerPos: { x: 1.85, y: 0, z: 1.35 },
        npcPos: { x: 2.15, y: 0, z: 1.05 },
        npcYaw: -Math.PI * 0.75,
        npcVariant: 'companionA',
        npcAction: 'waitBeside',
        sentence: 'The ginger cat sits next to the central fountain.',
        physicsCue: '"next to" places the cat cleanly beside the stone rim with zero overlap.',
        ruPhysicsCue: 'Предлог "next to" ставит кота вплотную сбоку от края фонтана.',
        vectorFormula: '[Cat] ← (0.35m gap) → [Fountain Rim]',
        tryCommand: 'Sit next to the fountain',
        coinReward: 15,
      },
      {
        id: 'hs-plaza-around',
        locationId: 'plaza',
        landmarkId: 'plaza',
        targetId: 'fountain',
        title: 'Fountain Rim Stroll',
        verbTag: 'walk',
        prepositionTag: 'around',
        markerPos: { x: -2.2, y: 0, z: -0.6 },
        npcPos: { x: -3.55, y: 0, z: 0.6 },
        npcYaw: Math.PI * 0.5,
        npcVariant: 'companionB',
        npcAction: 'waitBeside',
        sentence: 'Walk around the central fountain to admire every side.',
        physicsCue: '"around" curves your path cleanly outside the solid fountain perimeter.',
        ruPhysicsCue: 'Предлог "around" ведёт траекторию по кругу вокруг внешнего края фонтана.',
        vectorFormula: '[Plaza] ──(ORBIT AROUND Rim)──▶ [Fountain Circle]',
        tryCommand: 'Walk around the fountain',
        coinReward: 15,
      },
    ],
  },
  {
    id: 'cafe',
    title: 'Cozy Cat Café',
    shortName: 'Cat Café',
    level: 'A1–A2',
    filterGroup: 'A1',
    focusLabel: 'Furniture & patio placement: on, onto, behind, under',
    grammarTags: ['on', 'onto', 'behind', 'under'],
    description:
      'Warm wooden terrace with a striped espresso kiosk, steaming ceramic mugs, mint sofa, and garden parasol.',
    atmosphere: 'day',
    accentHex: '#F59E0B',
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0.4, y: 0, z: 3.4 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 4.8, z: 6.2 },
    cameraTargetOffset: { x: -0.2, y: 0.75, z: -0.8 },
    suggestedCommands: [
      'Hide behind the sofa',
      'Jump onto the table',
      'Stand under the umbrella',
      'Walk to the café',
    ],
    props: [
      {
        id: 'cafe',
        locationId: 'cafe',
        label: 'Cozy Café Patio',
        center: { x: -1.6, y: 0, z: -2.6 },
        halfExtents: { hx: 1.8, hy: 2.5, hz: 0.9 },
        topSurfaceY: 0,
        approachOffset: { x: 0.4, y: 0, z: 1.75 },
        behindOffset: { x: 0, y: 0, z: -1.5 },
        solidCollision: true,
      },
      {
        id: 'cafe-table',
        locationId: 'cafe',
        label: 'Café Table',
        center: { x: 1.25, y: 0, z: -0.35 },
        halfExtents: { hx: 0.9, hy: 0.96, hz: 0.76 },
        topSurfaceY: 0.96,
        approachOffset: { x: 1.35, y: 0, z: 0.5 },
        behindOffset: { x: 0, y: 0, z: -1.15 },
        solidCollision: true,
      },
      {
        id: 'sofa',
        locationId: 'cafe',
        label: 'Mint Sofa',
        center: { x: -2.15, y: 0, z: 1.25 },
        halfExtents: { hx: 1.15, hy: 1.1, hz: 0.65 },
        topSurfaceY: 0.58,
        approachOffset: { x: 0, y: 0, z: 1.25 },
        behindOffset: { x: 0, y: 0, z: -1.25 },
        solidCollision: true,
      },
      {
        id: 'umbrella',
        locationId: 'cafe',
        label: 'Café Umbrella',
        center: { x: 2.8, y: 0, z: 1.75 },
        halfExtents: { hx: 0.35, hy: 2.4, hz: 0.35 },
        topSurfaceY: 0,
        approachOffset: { x: -0.65, y: 0, z: 0.55 },
        solidCollision: false,
      },
    ],
    hotspots: [
      {
        id: 'hs-cafe-sofa',
        locationId: 'cafe',
        landmarkId: 'cafe',
        targetId: 'sofa',
        title: 'Sofa Occlusion Peek',
        verbTag: 'hide',
        prepositionTag: 'behind',
        markerPos: { x: -2.15, y: 0, z: 2.55 },
        npcPos: { x: -2.15, y: 0, z: 0.1 },
        npcYaw: 0.12,
        npcVariant: 'companionB',
        npcAction: 'sitBehind',
        sentence: 'The kitten hides behind the cozy mint sofa.',
        physicsCue: '"behind" puts the solid sofa backrest between the viewer and the kitten.',
        ruPhysicsCue: 'Предлог "behind" помещает спинку дивана между зрителем и котёнком.',
        vectorFormula: '[Viewer] ──▶ [Sofa Blocker] ──▶ [Hidden Cat]',
        tryCommand: 'Hide behind the sofa',
        coinReward: 15,
      },
      {
        id: 'hs-cafe-table',
        locationId: 'cafe',
        landmarkId: 'cafe',
        targetId: 'cafe-table',
        title: 'Café Tea Table',
        verbTag: 'jump',
        prepositionTag: 'onto',
        markerPos: { x: 2.45, y: 0, z: -0.35 },
        npcPos: { x: 0.92, y: 0.96, z: -0.35 },
        npcYaw: 0.45,
        npcVariant: 'companionA',
        npcAction: 'sitOn',
        sentence: 'A warm mug rests on the café table beside the cat.',
        physicsCue: '"on" / "onto" means direct top-surface contact at table height (y = 0.96).',
        ruPhysicsCue: 'Предлоги "on / onto" означают прямой контакт с верхней поверхностью стола.',
        vectorFormula: '[Jump Arc] ──▶ [Table Top Contact y = 0.96]',
        tryCommand: 'Jump onto the table',
        coinReward: 15,
      },
    ],
  },
  {
    id: 'park',
    title: 'Sunny Park & Playground',
    shortName: 'Sunny Park',
    level: 'A2',
    filterGroup: 'A2',
    focusLabel: 'Movement vectors: over, through, in, into',
    grammarTags: ['over', 'through', 'in', 'into'],
    description:
      'Lush green park with a wooden hurdle bench, mint arch tunnel, cardboard box, and playable coral ball.',
    atmosphere: 'day',
    accentHex: '#34D399',
    bounds: { minX: -8.2, maxX: 8.2, minZ: -8.2, maxZ: 8.2 },
    spawn: { position: { x: -0.4, y: 0, z: 3.6 }, yaw: Math.PI },
    cameraOffset: { x: 5.2, y: 5.2, z: 6.6 },
    cameraTargetOffset: { x: 0, y: 0.8, z: -0.8 },
    suggestedCommands: [
      'Jump over the bench',
      'Run through the tunnel',
      'Put the ball in the box',
      'Jump into the box',
    ],
    props: [
      {
        id: 'park',
        locationId: 'park',
        label: 'Sunny Park Lawn',
        center: { x: 0, y: 0, z: 0 },
        halfExtents: { hx: 2.6, hy: 2.0, hz: 2.6 },
        topSurfaceY: 0,
        approachOffset: { x: 0, y: 0, z: 2.2 },
        solidCollision: false,
      },
      {
        id: 'bench',
        locationId: 'park',
        label: 'Park Bench',
        center: { x: -1.4, y: 0, z: 1.5 },
        halfExtents: { hx: 1.05, hy: 0.85, hz: 0.55 },
        topSurfaceY: 0.56,
        approachOffset: { x: 0, y: 0, z: 1.25 },
        behindOffset: { x: 0, y: 0, z: -1.15 },
        solidCollision: true,
      },
      {
        id: 'tunnel',
        locationId: 'park',
        label: 'Mint Tunnel',
        center: { x: 2.1, y: 0, z: -1.1 },
        halfExtents: { hx: 1.45, hy: 1.75, hz: 1.15 },
        topSurfaceY: 1.75,
        approachOffset: { x: -2.2, y: 0, z: 0 },
        solidCollision: false,
      },
      {
        id: 'box',
        locationId: 'park',
        label: 'Mint Cardboard Box',
        center: { x: -2.0, y: 0, z: -2.3 },
        halfExtents: { hx: 0.78, hy: 0.78, hz: 0.72 },
        topSurfaceY: 0.14,
        approachOffset: { x: -1.35, y: 0, z: 0.55 },
        behindOffset: { x: 0, y: 0, z: -1.25 },
        solidCollision: true,
      },
      {
        id: 'ball',
        locationId: 'park',
        label: 'Coral Ball',
        center: { x: -3.55, y: 0, z: -1.3 },
        halfExtents: { hx: 0.35, hy: 0.5, hz: 0.35 },
        topSurfaceY: 0.3,
        approachOffset: { x: -0.7, y: 0, z: 0.5 },
        solidCollision: false,
      },
    ],
    hotspots: [
      {
        id: 'hs-park-bench',
        locationId: 'park',
        landmarkId: 'park',
        targetId: 'bench',
        title: 'Park Bench Hurdle',
        verbTag: 'jump',
        prepositionTag: 'over',
        markerPos: { x: -1.4, y: 0, z: 2.85 },
        npcPos: { x: -1.4, y: 0, z: 1.5 },
        npcYaw: 0,
        npcVariant: 'companionA',
        npcAction: 'jumpOver',
        sentence: 'The cat jumps over the wooden park bench cleanly.',
        physicsCue: '"over" lifts the parabolic arc higher than the bench backrest before landing.',
        ruPhysicsCue: 'Предлог "over" поднимает траекторию прыжка над скамейкой с приземлением за ней.',
        vectorFormula: '[South Side] ──(ARC OVER y > 1.2)──▶ [North Side]',
        tryCommand: 'Jump over the bench',
        coinReward: 15,
      },
      {
        id: 'hs-park-tunnel',
        locationId: 'park',
        landmarkId: 'park',
        targetId: 'tunnel',
        title: 'Mint Tunnel Sprint',
        verbTag: 'run',
        prepositionTag: 'through',
        markerPos: { x: 0.15, y: 0, z: -1.1 },
        npcPos: { x: 2.1, y: 0, z: -1.1 },
        npcYaw: Math.PI / 2,
        npcVariant: 'companionB',
        npcAction: 'moveThrough',
        sentence: 'The cat runs through the bright mint tunnel.',
        physicsCue: '"through" traces an enclosed passage from entrance to exit inside the arch.',
        ruPhysicsCue: 'Предлог "through" ведёт движение насквозь — от входа к выходу внутри арки.',
        vectorFormula: '[Tunnel Entry] ──(THROUGH)──▶ [Tunnel Exit]',
        tryCommand: 'Run through the tunnel',
        coinReward: 15,
      },
      {
        id: 'hs-park-box-ball',
        locationId: 'park',
        landmarkId: 'park',
        targetId: 'box',
        title: 'Ball-in-Box Delivery',
        verbTag: 'put',
        prepositionTag: 'in',
        markerPos: { x: -3.2, y: 0, z: -2.2 },
        npcPos: { x: -2.0, y: 0.14, z: -2.3 },
        npcYaw: -0.3,
        npcVariant: 'companionA',
        npcAction: 'putBallInBox',
        sentence: 'Put the coral ball inside the mint cardboard box.',
        physicsCue: '"in" / "inside" drops the ball past the box rim into the enclosed interior.',
        ruPhysicsCue: 'Предлоги "in / inside" помещают мяч внутрь замкнутых стенок коробки.',
        vectorFormula: '[Pick Ball] ──▶ [Clear Box Rim] ──▶ [Drop IN Box]',
        tryCommand: 'Put the ball in the box',
        coinReward: 20,
      },
    ],
  },
  {
    id: 'post-office',
    title: 'Cat Post Office',
    shortName: 'Post Office',
    level: 'A2–B1',
    filterGroup: 'A2',
    focusLabel: 'Slopes & direction: climb up, slide down, on top of',
    grammarTags: ['climb up', 'slide down', 'on top of', 'next to'],
    description:
      'Neighborhood mail courtyard with a red pillar postbox, parcel crates, and a climbable delivery ramp.',
    atmosphere: 'day',
    accentHex: '#F4726C',
    bounds: { minX: -7.8, maxX: 7.8, minZ: -7.8, maxZ: 7.8 },
    spawn: { position: { x: 1.8, y: 0, z: 3.2 }, yaw: -Math.PI * 0.8 },
    cameraOffset: { x: 5.0, y: 4.9, z: 6.2 },
    cameraTargetOffset: { x: -0.2, y: 0.75, z: -0.5 },
    suggestedCommands: [
      'Slide down the ramp',
      'Climb up the ramp',
      'Jump onto the crate',
      'Sit next to the postbox',
    ],
    props: [
      {
        id: 'post',
        locationId: 'post-office',
        label: 'Cat Post Office',
        center: { x: -1.8, y: 0, z: -2.7 },
        halfExtents: { hx: 2.0, hy: 2.4, hz: 1.0 },
        topSurfaceY: 0,
        approachOffset: { x: 0.6, y: 0, z: 1.8 },
        solidCollision: true,
      },
      {
        id: 'crate',
        locationId: 'post-office',
        label: 'Delivery Crate Deck',
        center: { x: -1.8, y: 0, z: 0.6 },
        halfExtents: { hx: 0.85, hy: 0.95, hz: 0.85 },
        topSurfaceY: 0.95,
        approachOffset: { x: 1.35, y: 0, z: 0.75 },
        behindOffset: { x: -1.25, y: 0, z: -0.4 },
        solidCollision: true,
      },
      {
        id: 'ramp',
        locationId: 'post-office',
        label: 'Delivery Ramp',
        center: { x: 0.35, y: 0, z: 0.6 },
        halfExtents: { hx: 1.35, hy: 1.05, hz: 0.65 },
        topSurfaceY: 0.95,
        approachOffset: { x: 1.75, y: 0, z: 0 },
        behindOffset: { x: -1.65, y: 0, z: 0 },
        solidCollision: false,
        rampSlope: {
          highX: -0.95,
          lowX: 1.65,
          highY: 0.95,
          lowY: 0,
          halfZ: 0.65,
        },
      },
      {
        id: 'postbox',
        locationId: 'post-office',
        label: 'Red Postbox',
        center: { x: -2.85, y: 0, z: -0.8 },
        halfExtents: { hx: 0.45, hy: 1.35, hz: 0.45 },
        topSurfaceY: 0,
        approachOffset: { x: 0.95, y: 0, z: 0.65 },
        solidCollision: true,
      },
    ],
    hotspots: [
      {
        id: 'hs-post-ramp',
        locationId: 'post-office',
        landmarkId: 'post-office',
        targetId: 'ramp',
        title: 'Post Corner Ramp Slide',
        verbTag: 'slide',
        prepositionTag: 'down',
        markerPos: { x: 2.15, y: 0, z: 0.6 },
        npcPos: { x: 0.35, y: 0.45, z: 0.6 },
        npcYaw: Math.PI / 2,
        npcVariant: 'companionB',
        npcAction: 'slideDown',
        sentence: 'The kitten slides down the ramp from the delivery crate.',
        physicsCue: '"down" follows a negative slope vector from crate top (y = 0.95) to floor.',
        ruPhysicsCue: 'Предлог "down" направляет скольжение по наклонной плоскости сверху вниз.',
        vectorFormula: '[Crate Top y=0.95] ──(SLIDE DOWN)──▶ [Ground y=0]',
        tryCommand: 'Slide down the ramp',
        coinReward: 15,
      },
      {
        id: 'hs-post-climb',
        locationId: 'post-office',
        landmarkId: 'post-office',
        targetId: 'ramp',
        title: 'Parcel Deck Ascent',
        verbTag: 'climb',
        prepositionTag: 'up',
        markerPos: { x: 1.85, y: 0, z: 1.65 },
        npcPos: { x: -1.8, y: 0.95, z: 0.6 },
        npcYaw: Math.PI * 0.4,
        npcVariant: 'companionA',
        npcAction: 'sitOn',
        sentence: 'Climb up the delivery ramp onto the top crate.',
        physicsCue: '"up" climbs steadily along the positive ramp angle to reach crate elevation.',
        ruPhysicsCue: 'Предлог "up" ведёт движение вверх по наклону на верхнюю платформу.',
        vectorFormula: '[Ground y=0] ──(CLIMB UP Slope)──▶ [Crate Top y=0.95]',
        tryCommand: 'Climb up the ramp',
        coinReward: 15,
      },
    ],
  },
  {
    id: 'bus-stop',
    title: 'Night Bus Stop & Crosswalk',
    shortName: 'Night Bus Stop',
    level: 'B1',
    filterGroup: 'B1',
    focusLabel: 'Urban waiting & crossing: at, under, across, in front of',
    grammarTags: ['at', 'under', 'across', 'in front of'],
    description:
      'Atmospheric evening avenue lit by warm streetlamps, a glass bus shelter, timetable post, and painted zebra crosswalk.',
    atmosphere: 'night',
    accentHex: '#38BDF8',
    bounds: { minX: -8.2, maxX: 8.2, minZ: -8.2, maxZ: 8.2 },
    spawn: { position: { x: -2.4, y: 0, z: 3.4 }, yaw: Math.PI * 0.85 },
    cameraOffset: { x: 5.2, y: 5.1, z: 6.5 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.6 },
    suggestedCommands: [
      'Wait at the bus stop',
      'Stand under the bus stop',
      'Walk across the crosswalk',
      'Sit beside the streetlamp',
    ],
    props: [
      {
        id: 'bus-stop',
        locationId: 'bus-stop',
        label: 'Bus Stop Shelter',
        center: { x: 0, y: 0, z: -2.2 },
        halfExtents: { hx: 1.55, hy: 2.35, hz: 1.05 },
        topSurfaceY: 0.45,
        approachOffset: { x: -0.9, y: 0, z: 1.25 },
        behindOffset: { x: 0, y: 0, z: -1.55 },
        solidCollision: false,
      },
      {
        id: 'crosswalk',
        locationId: 'bus-stop',
        label: 'Zebra Crosswalk',
        center: { x: 0.4, y: 0, z: 2.1 },
        halfExtents: { hx: 2.8, hy: 0.1, hz: 1.2 },
        topSurfaceY: 0,
        approachOffset: { x: -2.6, y: 0, z: 0 },
        behindOffset: { x: 2.6, y: 0, z: 0 },
        solidCollision: false,
      },
      {
        id: 'streetlamp',
        locationId: 'bus-stop',
        label: 'Glowing Streetlamp',
        center: { x: -3.2, y: 0, z: -1.4 },
        halfExtents: { hx: 0.36, hy: 3.2, hz: 0.36 },
        topSurfaceY: 0,
        approachOffset: { x: 0.9, y: 0, z: 0.7 },
        solidCollision: true,
      },
    ],
    hotspots: [
      {
        id: 'hs-bus-stop',
        locationId: 'bus-stop',
        landmarkId: 'bus-stop',
        targetId: 'bus-stop',
        title: 'Bus Stop Shelter',
        verbTag: 'wait',
        prepositionTag: 'at',
        markerPos: { x: -0.9, y: 0, z: -0.9 },
        npcPos: { x: 0.45, y: 0, z: -1.9 },
        npcYaw: 0.15,
        npcVariant: 'companionA',
        npcOutfits: ['headphones', 'explorer-pack'],
        npcAction: 'waitBeside',
        sentence: 'Wait calmly at the bus stop under the lit glass canopy.',
        physicsCue: '"at" marks the meeting anchor; "under" shelters you beneath the roof plane.',
        ruPhysicsCue: '"at" задаёт точку ожидания на остановке, а "under" — укрытие под козырьком.',
        vectorFormula: '[Sidewalk] ──▶ [Bus Stop Anchor] (y < Canopy)',
        tryCommand: 'Wait at the bus stop',
        coinReward: 15,
      },
      {
        id: 'hs-bus-crosswalk',
        locationId: 'bus-stop',
        landmarkId: 'bus-stop',
        targetId: 'crosswalk',
        title: 'Night Crosswalk Crossing',
        verbTag: 'walk',
        prepositionTag: 'across',
        markerPos: { x: -2.2, y: 0, z: 2.1 },
        npcPos: { x: 2.8, y: 0, z: 2.1 },
        npcYaw: -Math.PI / 2,
        npcVariant: 'companionB',
        npcAction: 'waitBeside',
        sentence: 'Walk across the painted crosswalk to the far curb.',
        physicsCue: '"across" moves from one lateral boundary straight over the street stripes.',
        ruPhysicsCue: 'Предлог "across" обозначает переход поперёк дороги от одного края к другому.',
        vectorFormula: '[West Curb x=-2.4] ──(ACROSS Stripes)──▶ [East Curb x=+2.8]',
        tryCommand: 'Walk across the crosswalk',
        coinReward: 20,
      },
    ],
  },
  {
    id: 'roman-ruins',
    title: 'Roman Cat Ruins',
    shortName: 'Roman Ruins',
    level: 'B1–B2',
    filterGroup: 'B1',
    focusLabel: 'Architectural traversal: between, through, onto, across',
    grammarTags: ['between', 'through', 'onto', 'across'],
    description:
      'Sun-drenched Mediterranean marble courtyard with fluted columns, a stone archway, amphora urns, and a stepped plinth.',
    atmosphere: 'day',
    accentHex: '#D97706',
    bounds: { minX: -8.2, maxX: 8.2, minZ: -8.2, maxZ: 8.2 },
    spawn: { position: { x: 0, y: 0, z: 3.6 }, yaw: Math.PI },
    cameraOffset: { x: 5.2, y: 5.2, z: 6.6 },
    cameraTargetOffset: { x: 0, y: 0.9, z: -0.9 },
    suggestedCommands: [
      'Walk through the arch',
      'Jump onto the plinth',
      'Stand between the columns',
      'Sit next to the urn',
    ],
    props: [
      {
        id: 'arch',
        locationId: 'roman-ruins',
        label: 'Roman Stone Arch',
        center: { x: 0, y: 0, z: -1.8 },
        halfExtents: { hx: 1.65, hy: 2.6, hz: 0.75 },
        topSurfaceY: 2.6,
        approachOffset: { x: 0, y: 0, z: 1.8 },
        behindOffset: { x: 0, y: 0, z: -1.8 },
        solidCollision: false,
      },
      {
        id: 'column',
        locationId: 'roman-ruins',
        label: 'Marble Columns',
        center: { x: -2.6, y: 0, z: -1.2 },
        halfExtents: { hx: 0.55, hy: 2.8, hz: 0.55 },
        topSurfaceY: 0,
        approachOffset: { x: 1.25, y: 0, z: 0.4 },
        solidCollision: true,
      },
      {
        id: 'plinth',
        locationId: 'roman-ruins',
        label: 'Stepped Stone Plinth',
        center: { x: 2.65, y: 0, z: 0.75 },
        halfExtents: { hx: 1.15, hy: 0.78, hz: 1.15 },
        topSurfaceY: 0.78,
        approachOffset: { x: -1.55, y: 0, z: 0.2 },
        behindOffset: { x: 1.5, y: 0, z: -0.2 },
        solidCollision: true,
      },
      {
        id: 'urn',
        locationId: 'roman-ruins',
        label: 'Ancient Terracotta Urn',
        center: { x: -2.8, y: 0, z: 1.55 },
        halfExtents: { hx: 0.52, hy: 1.0, hz: 0.52 },
        topSurfaceY: 0,
        approachOffset: { x: 1.05, y: 0, z: 0.45 },
        solidCollision: true,
      },
    ],
    hotspots: [
      {
        id: 'hs-ruins-arch',
        locationId: 'roman-ruins',
        landmarkId: 'roman-ruins',
        targetId: 'arch',
        title: 'Triumphal Arch Passage',
        verbTag: 'walk',
        prepositionTag: 'through',
        markerPos: { x: 0, y: 0, z: 0.1 },
        npcPos: { x: -1.3, y: 0, z: -1.1 },
        npcYaw: 0.55,
        npcVariant: 'companionA',
        npcOutfits: ['roman-crest', 'superhero-cape'],
        npcAction: 'waitBeside',
        sentence: 'Walk through the ancient stone arch between the marble columns.',
        physicsCue: '"through" threads the open archway span while "between" centers you inside the pillars.',
        ruPhysicsCue: '"through" проводит путь сквозь арку, а "between" — ровно между колоннами.',
        vectorFormula: '[Courtyard] ──(THROUGH Archway)──▶ [North Terrace]',
        tryCommand: 'Walk through the arch',
        coinReward: 20,
      },
      {
        id: 'hs-ruins-plinth',
        locationId: 'roman-ruins',
        landmarkId: 'roman-ruins',
        targetId: 'plinth',
        title: 'Marble Plinth Ascent',
        verbTag: 'jump',
        prepositionTag: 'onto',
        markerPos: { x: 1.1, y: 0, z: 0.75 },
        npcPos: { x: 2.65, y: 0.78, z: 0.75 },
        npcYaw: -Math.PI * 0.4,
        npcVariant: 'companionB',
        npcAction: 'sitOn',
        sentence: 'Jump onto the stepped stone plinth to survey the ruins.',
        physicsCue: '"onto" launches an upward arc that settles squarely on the stone elevation (y = 0.78).',
        ruPhysicsCue: 'Предлог "onto" поднимает кота дугой и ставит на верхнюю ступень пьедестала.',
        vectorFormula: '[Courtyard y=0] ──(ARC ONTO)──▶ [Stone Plinth y=0.78]',
        tryCommand: 'Jump onto the plinth',
        coinReward: 20,
      },
    ],
  },
  {
    id: 'observatory',
    title: 'Starlight Rooftop Observatory',
    shortName: 'Observatory',
    level: 'B2',
    filterGroup: 'B2',
    focusLabel: 'Perspective & nuance: near, around, above, beside',
    grammarTags: ['near', 'around', 'above', 'beside'],
    description:
      'Twilight rooftop terrace under a starlit indigo sky with a brass telescope, observatory dome, and glowing star lanterns.',
    atmosphere: 'twilight',
    accentHex: '#818CF8',
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0.2, y: 0, z: 3.3 }, yaw: Math.PI },
    cameraOffset: { x: 5.0, y: 5.0, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.9, z: -0.8 },
    suggestedCommands: [
      'Stand near the telescope',
      'Walk around the dome',
      'Sit beside the lantern',
      'Jump near the parapet',
    ],
    props: [
      {
        id: 'dome',
        locationId: 'observatory',
        label: 'Observatory Dome',
        center: { x: -1.5, y: 0, z: -1.8 },
        halfExtents: { hx: 1.75, hy: 2.5, hz: 1.75 },
        topSurfaceY: 0,
        approachOffset: { x: 2.2, y: 0, z: 1.2 },
        behindOffset: { x: 0, y: 0, z: -2.4 },
        solidCollision: true,
      },
      {
        id: 'telescope',
        locationId: 'observatory',
        label: 'Brass Telescope',
        center: { x: 2.15, y: 0, z: -0.9 },
        halfExtents: { hx: 0.72, hy: 1.85, hz: 0.72 },
        topSurfaceY: 0,
        approachOffset: { x: -1.1, y: 0, z: 0.8 },
        solidCollision: true,
      },
      {
        id: 'star-lantern',
        locationId: 'observatory',
        label: 'Starlight Lantern',
        center: { x: -2.9, y: 0, z: 1.6 },
        halfExtents: { hx: 0.45, hy: 1.4, hz: 0.45 },
        topSurfaceY: 0,
        approachOffset: { x: 0.95, y: 0, z: 0.4 },
        solidCollision: true,
      },
      {
        id: 'parapet',
        locationId: 'observatory',
        label: 'Rooftop Parapet',
        center: { x: 0, y: 0, z: -6.8 },
        halfExtents: { hx: 6.5, hy: 0.75, hz: 0.4 },
        topSurfaceY: 0.7,
        approachOffset: { x: 0, y: 0, z: 1.2 },
        solidCollision: true,
      },
    ],
    hotspots: [
      {
        id: 'hs-obs-telescope',
        locationId: 'observatory',
        landmarkId: 'observatory',
        targetId: 'telescope',
        title: 'Brass Telescope Deck',
        verbTag: 'stand',
        prepositionTag: 'near',
        markerPos: { x: 1.05, y: 0, z: -0.1 },
        npcPos: { x: 2.85, y: 0, z: -0.1 },
        npcYaw: -Math.PI * 0.65,
        npcVariant: 'companionA',
        npcOutfits: ['star-crown', 'monocle-mustache'],
        npcAction: 'waitBeside',
        sentence: 'Stand near the brass telescope gazing above the city skyline.',
        physicsCue: '"near" positions your cat within close viewing proximity without bumping the tripod.',
        ruPhysicsCue: 'Предлог "near" ставит кота на удобной дистанции рядом с латунным телескопом.',
        vectorFormula: '[Terrace] ──(NEAR Tripod)──▶ [Skyward Aim]',
        tryCommand: 'Stand near the telescope',
        coinReward: 25,
      },
      {
        id: 'hs-obs-dome',
        locationId: 'observatory',
        landmarkId: 'observatory',
        targetId: 'dome',
        title: 'Starlight Dome Lookout',
        verbTag: 'walk',
        prepositionTag: 'around',
        markerPos: { x: 0.75, y: 0, z: -0.75 },
        npcPos: { x: -2.0, y: 0, z: 1.55 },
        npcYaw: 0.4,
        npcVariant: 'companionB',
        npcOutfits: ['wizard-hat'],
        npcAction: 'waitBeside',
        sentence: 'Walk around the observatory dome past the glowing lanterns.',
        physicsCue: '"around" traces a smooth orbital loop around the curved observatory base.',
        ruPhysicsCue: 'Предлог "around" обходит круглый купол обсерватории по дуге.',
        vectorFormula: '[Rooftop] ──(ORBIT AROUND Dome)──▶ [Lantern Deck]',
        tryCommand: 'Walk around the dome',
        coinReward: 25,
      },
    ],
  },
];

export const TOWN_HOTSPOTS: TownHotspot[] = TOWN_LOCATIONS.flatMap((loc) => loc.hotspots);

// Backward-compatible aggregate exports for existing callers/tests
export const TOWN_BOUNDS: TownBounds = TOWN_LOCATIONS[0].bounds;
export const TOWN_SPAWN = TOWN_LOCATIONS[0].spawn;
export const TOWN_LANDMARKS = TOWN_LOCATIONS;

export const TOWN_PROPS: Record<TownTargetId, TownPropSpec> = TOWN_LOCATIONS.reduce(
  (acc, loc) => {
    for (const prop of loc.props) {
      acc[prop.id] = prop;
    }
    return acc;
  },
  {} as Record<TownTargetId, TownPropSpec>
);

export function getLocationSpec(locationId: TownLocationId): TownLocationSpec {
  return TOWN_LOCATIONS.find((l) => l.id === locationId) ?? TOWN_LOCATIONS[0];
}

export function filterLocationsByLevel(filter: TownCefrFilter): TownLocationSpec[] {
  if (filter === 'all') return TOWN_LOCATIONS;
  return TOWN_LOCATIONS.filter((loc) => loc.filterGroup === filter);
}

export function clampToLocationBounds(
  pos: Vec3Town,
  locationId: TownLocationId = 'plaza',
  margin = 0.45
): Vec3Town {
  const { bounds } = getLocationSpec(locationId);
  return {
    x: Math.max(bounds.minX + margin, Math.min(bounds.maxX - margin, pos.x)),
    y: Math.max(0, pos.y),
    z: Math.max(bounds.minZ + margin, Math.min(bounds.maxZ - margin, pos.z)),
  };
}

export function clampToTownBounds(pos: Vec3Town, margin = 0.45): Vec3Town {
  return clampToLocationBounds(pos, 'plaza', margin);
}

/**
 * Returns the floor/platform/ramp height directly under (x, z) if the cat is high enough
 * to step onto or is riding an inclined ramp or elevated plinth/table/crate.
 */
export function getLocationSurfaceHeight(
  pos: Vec3Town,
  locationId: TownLocationId
): number {
  const loc = getLocationSpec(locationId);
  let surfaceY = 0;

  for (const prop of loc.props) {
    if (prop.rampSlope) {
      const { highX, lowX, highY, lowY, halfZ } = prop.rampSlope;
      const minX = Math.min(highX, lowX);
      const maxX = Math.max(highX, lowX);
      if (
        pos.x >= minX - 0.15 &&
        pos.x <= maxX + 0.15 &&
        Math.abs(pos.z - prop.center.z) <= halfZ + 0.15
      ) {
        const t = Math.max(0, Math.min(1, (pos.x - highX) / (lowX - highX)));
        const rampY = highY + t * (lowY - highY);
        if (pos.y >= rampY - 0.35) {
          surfaceY = Math.max(surfaceY, rampY);
        }
      }
      continue;
    }

    if (prop.topSurfaceY <= 0) continue;
    const withinX = Math.abs(pos.x - prop.center.x) <= prop.halfExtents.hx + 0.12;
    const withinZ = Math.abs(pos.z - prop.center.z) <= prop.halfExtents.hz + 0.12;
    if (withinX && withinZ && pos.y >= prop.topSurfaceY - 0.24) {
      surfaceY = Math.max(surfaceY, prop.topSurfaceY);
    }
  }

  return surfaceY;
}

export function resolveLocationObstaclePush(
  pos: Vec3Town,
  locationId: TownLocationId,
  catRadius = 0.42
): Vec3Town {
  const loc = getLocationSpec(locationId);
  let x = pos.x;
  let z = pos.z;

  for (const prop of loc.props) {
    if (!prop.solidCollision) continue;
    // Allow landing/walking cleanly above solid prop top surface
    const clearanceY = prop.topSurfaceY > 0 ? prop.topSurfaceY - 0.12 : prop.halfExtents.hy;
    if (pos.y >= clearanceY) continue;

    const minX = prop.center.x - prop.halfExtents.hx - catRadius;
    const maxX = prop.center.x + prop.halfExtents.hx + catRadius;
    const minZ = prop.center.z - prop.halfExtents.hz - catRadius;
    const maxZ = prop.center.z + prop.halfExtents.hz + catRadius;

    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      const dxLeft = x - minX;
      const dxRight = maxX - x;
      const dzBack = z - minZ;
      const dzFront = maxZ - z;
      const smallest = Math.min(dxLeft, dxRight, dzBack, dzFront);
      if (smallest === dxLeft) x = minX;
      else if (smallest === dxRight) x = maxX;
      else if (smallest === dzBack) z = minZ;
      else z = maxZ;
    }
  }

  return clampToLocationBounds({ x, y: pos.y, z }, locationId);
}

export function resolveTownObstaclePush(
  pos: Vec3Town,
  catRadius = 0.42
): Vec3Town {
  return resolveLocationObstaclePush(pos, 'plaza', catRadius);
}

export function findNearestLocationHotspot(
  pos: Vec3Town,
  locationId: TownLocationId,
  maxRadius = 2.4
): { hotspot: TownHotspot; distance: number } | null {
  const loc = getLocationSpec(locationId);
  let best: TownHotspot | null = null;
  let bestDist = maxRadius;
  for (const hs of loc.hotspots) {
    const d = Math.hypot(pos.x - hs.markerPos.x, pos.z - hs.markerPos.z);
    if (d <= bestDist) {
      bestDist = d;
      best = hs;
    }
  }
  return best ? { hotspot: best, distance: bestDist } : null;
}

export function findNearestHotspot(
  pos: Vec3Town,
  maxRadius = 2.4
): { hotspot: TownHotspot; distance: number } | null {
  let best: TownHotspot | null = null;
  let bestDist = maxRadius;
  for (const hs of TOWN_HOTSPOTS) {
    const d = Math.hypot(pos.x - hs.markerPos.x, pos.z - hs.markerPos.z);
    if (d <= bestDist) {
      bestDist = d;
      best = hs;
    }
  }
  return best ? { hotspot: best, distance: bestDist } : null;
}

export function findNearestLandmark(pos: Vec3Town): {
  landmark: TownLocationSpec;
  distance: number;
} {
  // Legacy helper: maps legacy zone anchor points or defaults to Central Plaza
  if (pos.x < -4.5 && pos.z < -1.5) {
    return { landmark: getLocationSpec('cafe'), distance: 0 };
  }
  if (pos.x > 4.5 && pos.z < -1.5) {
    return { landmark: getLocationSpec('park'), distance: 0 };
  }
  if (pos.x < -4.5 && pos.z > 2.0) {
    return { landmark: getLocationSpec('post-office'), distance: 0 };
  }
  if (pos.x > 4.5 && pos.z > 2.0) {
    return { landmark: getLocationSpec('bus-stop'), distance: 0 };
  }
  return { landmark: getLocationSpec('plaza'), distance: 0 };
}
