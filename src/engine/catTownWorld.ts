import type { CatAction, CatOutfitId, MeowlandChestKind } from '../types/learning.ts';
import {
  type BoxCollider,
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type CylinderCollider,
  type PortalVolume,
  type RampCollider,
  resolveAnchoredGroundY,
  resolveCatWorldCollisions,
  resolveSupportSurface,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { BounceToySpec } from './catLocomotionKinematics.ts';
import { MAINLAND_HARBOR_EXITS } from './shoreNavigation.ts';

export type TownLocationId =
  | 'grand-world'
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
  | 'cafe-counter'
  | 'cafe-table'
  | 'bistro-table'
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
  | 'parapet'
  | 'noticeboard'
  | 'bakery'
  | 'market-stall'
  | 'harbor-dock'
  | 'clocktower'
  | 'library'
  | 'lectern'
  | 'beach'
  | 'ocean-pier'
  | 'lighthouse'
  | 'surfboard'
  | 'mountain-trail'
  | 'campfire'
  | 'waterfall'
  | 'overlook';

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
  npcName?: string;
  greetingLine?: string;
  patrolWaypoints?: Vec3Town[];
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
  level: 'A1' | 'A1–A2' | 'A2' | 'A2–B1' | 'B1' | 'B1–B2' | 'B2' | 'A1–B2' | 'A1–C2';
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
        halfExtents: { hx: 1.85, hy: 1.25, hz: 1.85 },
        topSurfaceY: 0,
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

export type GrandWorldDistrictId =
  | 'fountain-plaza'
  | 'cat-cafe'
  | 'sunny-park'
  | 'harbor-market'
  | 'library-clocktower'
  | 'sunny-cove'
  | 'pine-peaks';

export interface GrandWorldDistrictSpec {
  id: GrandWorldDistrictId;
  title: string;
  shortName: string;
  subtitle: string;
  accentHex: string;
  center: Vec3Town;
  spawnPoint: Vec3Town;
  spawnYaw: number;
  landmarks: TownTargetId[];
}

export const GRAND_WORLD_WATER_LEVEL = -0.22;

function terrainSmoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getEmeraldCoveShoreZ(x: number): number {
  return 32.0 + Math.sin((x - 10) * 0.085) * 1.45;
}

/**
 * Deterministic continuous heightfield for Meowland.
 * Core downtown (x in [-29, 29], z in [-21, 20.5]) stays exactly y = 0 so every street,
 * building, crosswalk, arch, and park fixture remains level. South slopes gently into
 * Emerald Cove beach & shallow surf; north & outer flanks rise smoothly into Pine Peaks.
 */
export function getGrandWorldTerrainHeight(x: number, z: number): number {
  if (x >= -29.0 && x <= 29.0 && z >= -21.0 && z <= 20.5) {
    return 0;
  }

  const southBlend = terrainSmoothstep(20.5, 25.0, z);
  const westSeaMask = 1 - terrainSmoothstep(1.2, 4.8, x);
  const coveShoreZ = getEmeraldCoveShoreZ(x);
  const beachSlope =
    z > 20.5
      ? -terrainSmoothstep(20.5, coveShoreZ, z) * 0.24 -
        terrainSmoothstep(coveShoreZ, coveShoreZ + 5.0, z) * 0.42
      : 0;
  const westWaterDrop = z > 20.5 ? -terrainSmoothstep(20.5, 25.0, z) * 0.85 : 0;
  const southHeight = westWaterDrop * westSeaMask + beachSlope * (1 - westSeaMask);

  const northAscent = terrainSmoothstep(-21.0, -40.5, z);
  const westFlank = terrainSmoothstep(-29.0, -46.0, x) * (1 - terrainSmoothstep(8.0, 20.5, z));
  const eastFlank = terrainSmoothstep(29.0, 48.0, x) * (1 - terrainSmoothstep(12.0, 22.5, z));
  const highlandMask = Math.max(northAscent, westFlank * 0.72, eastFlank * 0.68) * (1 - southBlend);

  let mountainH =
    highlandMask * 3.1 +
    northAscent * terrainSmoothstep(2.0, 32.0, x) * 1.35 +
    highlandMask * (Math.sin(x * 0.085) * 0.34 + Math.cos(z * 0.105) * 0.28);

  // Carve gentle alpine stream channel crossing near x = -3.2, z = -23..-46
  const streamDist = Math.abs(x - (-3.2 + Math.sin(z * 0.14) * 1.8));
  const streamCut = (1 - terrainSmoothstep(1.4, 4.4, streamDist)) * terrainSmoothstep(-22.5, -34.0, z) * 0.55;
  mountainH = Math.max(0, mountainH - streamCut);

  // Smooth level plateaus for alpine landmarks
  const campDist = Math.hypot(x - -22.0, z - -38.0);
  const campFlatten = 1 - terrainSmoothstep(3.8, 8.2, campDist);
  mountainH = mountainH * (1 - campFlatten) + 3.2 * campFlatten;

  const summitDist = Math.hypot(x - 24.0, z - -42.0);
  const summitFlatten = 1 - terrainSmoothstep(4.2, 8.8, summitDist);
  mountainH = mountainH * (1 - summitFlatten) + 4.55 * summitFlatten;

  // Scenic soaring alpine ridges encircling outside playable bounds
  const farNorthPeak = terrainSmoothstep(-47.5, -92.0, z);
  const farWestPeak = terrainSmoothstep(-55.5, -102.0, x) * (1 - terrainSmoothstep(6.0, 22.0, z));
  const farEastPeak = terrainSmoothstep(55.5, 104.0, x) * (1 - terrainSmoothstep(14.0, 28.0, z));
  const farRidgeMask = Math.max(farNorthPeak, farWestPeak, farEastPeak) * (1 - southBlend);
  const farRidges =
    farRidgeMask *
    (13.5 +
      Math.abs(Math.sin(x * 0.068 + z * 0.032)) * 10.5 +
      Math.abs(Math.cos(x * 0.041 - z * 0.075)) * 6.5);

  return Number((southHeight + mountainH + farRidges).toFixed(4));
}

export const GRAND_WORLD_DISTRICTS: GrandWorldDistrictSpec[] = [
  {
    id: 'fountain-plaza',
    title: 'Fountain Plaza',
    shortName: 'Plaza',
    subtitle: 'Central fountain, community noticeboard, lantern corner & benches',
    accentHex: '#10B981',
    center: { x: 0, y: 0, z: 0 },
    spawnPoint: { x: 0, y: 0, z: 5.4 },
    spawnYaw: Math.PI,
    landmarks: ['fountain', 'plaza-bench', 'lantern', 'noticeboard'],
  },
  {
    id: 'cat-cafe',
    title: 'Cat Café & Bakery',
    shortName: 'Café & Bakery',
    subtitle: 'Bakery storefront, espresso counter, pastry tables, sofa & terrace',
    accentHex: '#F59E0B',
    center: { x: -15.5, y: 0, z: -2.0 },
    spawnPoint: { x: -10.4, y: 0, z: 3.4 },
    spawnYaw: -Math.PI * 0.75,
    landmarks: ['bakery', 'cafe', 'cafe-counter', 'cafe-table', 'bistro-table', 'sofa', 'umbrella'],
  },
  {
    id: 'sunny-park',
    title: 'Sunny Park & Trail',
    shortName: 'Sunny Park',
    subtitle: 'Mint arch tunnel, hurdle bench, coral ball, box & park pergola',
    accentHex: '#059669',
    center: { x: 14.5, y: 0, z: 7.4 },
    spawnPoint: { x: 8.6, y: 0, z: 7.4 },
    spawnYaw: Math.PI * 0.35,
    landmarks: ['bench', 'tunnel', 'box', 'ball', 'park'],
  },
  {
    id: 'harbor-market',
    title: 'Harbor & Market Row',
    shortName: 'Harbor & Market',
    subtitle: 'Quayside timber boardwalk, market stalls, crosswalk, postbox & cargo ramp',
    accentHex: '#0EA5E9',
    center: { x: -8.5, y: 0, z: 15.6 },
    spawnPoint: { x: -4.2, y: 0, z: 13.6 },
    spawnYaw: Math.PI * 0.9,
    landmarks: ['market-stall', 'harbor-dock', 'crosswalk', 'streetlamp', 'postbox', 'crate', 'ramp'],
  },
  {
    id: 'library-clocktower',
    title: 'Library & Clocktower',
    shortName: 'Library & Clock',
    subtitle: 'Public library, grammar lectern, grand clocktower, Roman arch & plinth',
    accentHex: '#6366F1',
    center: { x: 6.5, y: 0, z: -11.5 },
    spawnPoint: { x: 5.4, y: 0, z: -2.6 },
    spawnYaw: Math.PI * 0.8,
    landmarks: ['library', 'lectern', 'clocktower', 'arch', 'plinth', 'column', 'urn'],
  },
  {
    id: 'sunny-cove',
    title: 'Emerald Cove & Lighthouse',
    shortName: 'Cove & Sea',
    subtitle: 'Sandy beach surf, surfboard rack, ocean pier, sailboats & harbor lighthouse',
    accentHex: '#06B6D4',
    center: { x: 12.0, y: 0, z: 29.5 },
    spawnPoint: { x: 16.5, y: getGrandWorldTerrainHeight(16.5, 24.5), z: 24.5 },
    spawnYaw: Math.PI * 0.85,
    landmarks: ['beach', 'surfboard', 'ocean-pier', 'lighthouse'],
  },
  {
    id: 'pine-peaks',
    title: 'Pine Peaks & Summit',
    shortName: 'Pine Peaks',
    subtitle: 'Highland trail, stone stream bridge, waterfall, campfire & summit lookout',
    accentHex: '#0D9488',
    center: { x: 2.0, y: 2.6, z: -36.5 },
    spawnPoint: { x: -3.2, y: getGrandWorldTerrainHeight(-3.2, -26.5), z: -26.5 },
    spawnYaw: Math.PI,
    landmarks: ['mountain-trail', 'waterfall', 'campfire', 'overlook'],
  },
];

export function getGrandWorldDistrictAt(pos: Vec3Town): GrandWorldDistrictSpec {
  if (pos.z >= 21.0) {
    return GRAND_WORLD_DISTRICTS[5]; // sunny-cove
  }
  if (pos.z <= -22.5 || pos.x <= -30.5 || (pos.x >= 30.5 && pos.z < 18.0)) {
    return GRAND_WORLD_DISTRICTS[6]; // pine-peaks
  }
  if (pos.x <= -6.8 && pos.z < 9.0) {
    return GRAND_WORLD_DISTRICTS[1]; // cat-cafe
  }
  if (pos.x >= 6.4 && pos.z >= 0.4) {
    return GRAND_WORLD_DISTRICTS[2]; // sunny-park
  }
  if (pos.z >= 9.0 && pos.x < 6.4) {
    return GRAND_WORLD_DISTRICTS[3]; // harbor-market
  }
  if (pos.z <= -4.4 || (pos.x >= 6.4 && pos.z < 0.4)) {
    return GRAND_WORLD_DISTRICTS[4]; // library-clocktower
  }
  return GRAND_WORLD_DISTRICTS[0]; // fountain-plaza
}

export const GRAND_WORLD_SPEC: TownLocationSpec = {
  id: 'grand-world',
  title: 'Meowland · Grand Open World',
  shortName: 'Grand Open World',
  level: 'A1–C2',
  filterGroup: 'A1',
  focusLabel:
    'Seven connected biomes & city districts: Plaza, Café & Bakery, Sunny Park, Harbor, Library, Emerald Cove Sea & Beach, and Pine Peaks Mountains',
  grammarTags: ['around', 'through', 'onto', 'behind', 'across', 'into'],
  description:
    'An expansive 112×96m walkable 3D open world connecting downtown plazas, café streets, Sunny Park, Harbor, Library Quarter, Emerald Cove sandy beaches & Lighthouse Ocean Pier, and climbable Pine Peaks mountain trails with pickups, placeables, A1–C2 quests, and multiplayer.',
  atmosphere: 'day',
  accentHex: '#10B981',
  bounds: { minX: -56, maxX: 56, minZ: -48, maxZ: 48 },
  spawn: { position: { x: 0, y: 0, z: 6.2 }, yaw: Math.PI },
  cameraOffset: { x: 6.8, y: 7.0, z: 8.6 },
  cameraTargetOffset: { x: 0, y: 0.9, z: -0.9 },
  suggestedCommands: [
    'Walk around the fountain',
    'Walk to the lighthouse',
    'Walk to the beach',
    'Walk to the campfire',
    'Walk to the overlook',
    'Run through the tunnel, then jump into the box',
    'Walk through the arch, then jump onto the plinth',
    'Climb up the ramp',
    'Visit the companion cat',
  ],
  props: [
    // --- District 1: Fountain Plaza (Center Hub) ---
    {
      id: 'fountain',
      locationId: 'grand-world',
      label: 'Central Fountain',
      center: { x: 0, y: 0, z: -0.4 },
      halfExtents: { hx: 1.85, hy: 1.25, hz: 1.85 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: 0, z: 2.45 },
      behindOffset: { x: 0, y: 0, z: -2.45 },
      solidCollision: true,
    },
    {
      id: 'plaza-bench',
      locationId: 'grand-world',
      label: 'Plaza Bench',
      center: { x: -4.0, y: 0, z: 1.8 },
      halfExtents: { hx: 0.58, hy: 0.85, hz: 1.05 },
      topSurfaceY: 0.54,
      approachOffset: { x: 1.25, y: 0, z: 0 },
      behindOffset: { x: -1.15, y: 0, z: 0 },
      solidCollision: true,
    },
    {
      id: 'lantern',
      locationId: 'grand-world',
      label: 'Plaza Lantern',
      center: { x: 4.0, y: 0, z: 1.6 },
      halfExtents: { hx: 0.42, hy: 2.4, hz: 0.42 },
      topSurfaceY: 0,
      approachOffset: { x: -0.95, y: 0, z: 0.65 },
      solidCollision: true,
    },
    {
      id: 'noticeboard',
      locationId: 'grand-world',
      label: 'City Noticeboard',
      center: { x: 4.6, y: 0, z: -3.6 },
      halfExtents: { hx: 1.05, hy: 2.0, hz: 0.38 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: 0, z: 1.1 },
      behindOffset: { x: 0, y: 0, z: -1.0 },
      solidCollision: true,
    },
    // --- District 2: Cat Café & Bakery (West Wing) ---
    {
      id: 'bakery',
      locationId: 'grand-world',
      label: 'Cat Bakery & Pâtisserie',
      center: { x: -22.2, y: 0, z: -7.2 },
      halfExtents: { hx: 2.75, hy: 3.8, hz: 2.2 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: 0, z: 3.1 },
      behindOffset: { x: 0, y: 0, z: -3.0 },
      solidCollision: true,
    },
    {
      id: 'cafe',
      locationId: 'grand-world',
      label: 'Cozy Café Patio',
      center: { x: -15.5, y: 0, z: -7.2 },
      halfExtents: { hx: 2.1, hy: 2.6, hz: 1.0 },
      topSurfaceY: 0,
      approachOffset: { x: 0.4, y: 0, z: 1.85 },
      behindOffset: { x: 0, y: 0, z: -1.65 },
      solidCollision: true,
    },
    {
      id: 'cafe-counter',
      locationId: 'grand-world',
      label: 'Espresso & Pastry Counter',
      center: { x: -11.4, y: 0, z: -6.4 },
      halfExtents: { hx: 1.35, hy: 1.05, hz: 0.65 },
      topSurfaceY: 0.96,
      approachOffset: { x: 0, y: 0, z: 1.35 },
      behindOffset: { x: 0, y: 0, z: -1.35 },
      solidCollision: true,
    },
    {
      id: 'cafe-table',
      locationId: 'grand-world',
      label: 'Café Table',
      center: { x: -10.8, y: 0, z: -2.0 },
      halfExtents: { hx: 0.9, hy: 0.96, hz: 0.76 },
      topSurfaceY: 0.96,
      approachOffset: { x: 1.5, y: 0, z: 0.5 },
      behindOffset: { x: 0, y: 0, z: -1.15 },
      solidCollision: true,
    },
    {
      id: 'bistro-table',
      locationId: 'grand-world',
      label: 'Terrace Bistro Table',
      center: { x: -15.8, y: 0, z: 3.8 },
      halfExtents: { hx: 0.72, hy: 0.88, hz: 0.72 },
      topSurfaceY: 0.88,
      approachOffset: { x: 1.3, y: 0, z: 0.3 },
      behindOffset: { x: -1.25, y: 0, z: 0 },
      solidCollision: true,
    },
    {
      id: 'sofa',
      locationId: 'grand-world',
      label: 'Mint Sofa',
      center: { x: -16.2, y: 0, z: -0.6 },
      halfExtents: { hx: 1.15, hy: 1.1, hz: 0.65 },
      topSurfaceY: 0.58,
      approachOffset: { x: 0, y: 0, z: 1.25 },
      behindOffset: { x: 0, y: 0, z: -1.25 },
      solidCollision: true,
    },
    {
      id: 'umbrella',
      locationId: 'grand-world',
      label: 'Café Umbrella',
      center: { x: -8.8, y: 0, z: 1.4 },
      halfExtents: { hx: 0.35, hy: 2.4, hz: 0.35 },
      topSurfaceY: 0,
      approachOffset: { x: -0.65, y: 0, z: 0.55 },
      solidCollision: false,
    },
    // --- District 3: Sunny Park & Trail (East / Southeast Meadow) ---
    {
      id: 'bench',
      locationId: 'grand-world',
      label: 'Park Bench',
      center: { x: 9.4, y: 0, z: 5.4 },
      halfExtents: { hx: 1.05, hy: 0.85, hz: 0.55 },
      topSurfaceY: 0.56,
      approachOffset: { x: 0, y: 0, z: 1.35 },
      behindOffset: { x: 0, y: 0, z: -1.3 },
      solidCollision: true,
    },
    {
      id: 'tunnel',
      locationId: 'grand-world',
      label: 'Mint Tunnel',
      center: { x: 14.8, y: 0, z: 3.4 },
      halfExtents: { hx: 1.45, hy: 1.75, hz: 1.15 },
      topSurfaceY: 1.75,
      approachOffset: { x: -2.2, y: 0, z: 0 },
      solidCollision: false,
    },
    {
      id: 'box',
      locationId: 'grand-world',
      label: 'Mint Cardboard Box',
      center: { x: 11.4, y: 0, z: 10.6 },
      halfExtents: { hx: 0.78, hy: 0.78, hz: 0.72 },
      topSurfaceY: 0.14,
      approachOffset: { x: -1.35, y: 0, z: 0.55 },
      behindOffset: { x: 0, y: 0, z: -1.25 },
      solidCollision: true,
    },
    {
      id: 'ball',
      locationId: 'grand-world',
      label: 'Coral Ball',
      center: { x: 8.8, y: 0, z: 10.2 },
      halfExtents: { hx: 0.35, hy: 0.5, hz: 0.35 },
      topSurfaceY: 0.3,
      approachOffset: { x: -0.7, y: 0, z: 0.5 },
      solidCollision: false,
    },
    {
      id: 'park',
      locationId: 'grand-world',
      label: 'Sunny Park Pergola',
      center: { x: 20.4, y: 0, z: 11.6 },
      halfExtents: { hx: 1.8, hy: 2.35, hz: 1.8 },
      topSurfaceY: 0,
      approachOffset: { x: -2.35, y: 0, z: 0 },
      solidCollision: false,
    },
    // --- District 4: Harbor & Market Row (South / Southwest Quayside) ---
    {
      id: 'crosswalk',
      locationId: 'grand-world',
      label: 'Zebra Crosswalk',
      center: { x: 0, y: 0, z: 11.4 },
      halfExtents: { hx: 2.8, hy: 0.1, hz: 1.2 },
      topSurfaceY: 0,
      approachOffset: { x: -2.6, y: 0, z: 0 },
      behindOffset: { x: 2.6, y: 0, z: 0 },
      solidCollision: false,
    },
    {
      id: 'streetlamp',
      locationId: 'grand-world',
      label: 'Boulevard Streetlamp',
      center: { x: -4.8, y: 0, z: 10.6 },
      halfExtents: { hx: 0.36, hy: 3.2, hz: 0.36 },
      topSurfaceY: 0,
      approachOffset: { x: 0.9, y: 0, z: 0.7 },
      solidCollision: true,
    },
    {
      id: 'market-stall',
      locationId: 'grand-world',
      label: 'Fish & Craft Market Stall',
      center: { x: -10.8, y: 0, z: 15.6 },
      halfExtents: { hx: 1.9, hy: 2.5, hz: 1.15 },
      topSurfaceY: 0.92,
      approachOffset: { x: 0, y: 0, z: -1.85 },
      behindOffset: { x: 0, y: 0, z: 1.85 },
      solidCollision: true,
    },
    {
      id: 'harbor-dock',
      locationId: 'grand-world',
      label: 'Harbor Timber Pier',
      center: { x: -19.5, y: 0, z: 18.2 },
      halfExtents: { hx: 4.8, hy: 0.24, hz: 2.8 },
      topSurfaceY: 0.24,
      approachOffset: { x: 0, y: 0.24, z: -1.8 },
      solidCollision: false,
    },
    {
      id: 'postbox',
      locationId: 'grand-world',
      label: 'Harbor Postbox',
      center: { x: -4.8, y: 0, z: 15.2 },
      halfExtents: { hx: 0.45, hy: 1.35, hz: 0.45 },
      topSurfaceY: 0,
      approachOffset: { x: 0.95, y: 0, z: 0.65 },
      solidCollision: true,
    },
    {
      id: 'crate',
      locationId: 'grand-world',
      label: 'Cargo Crate Deck',
      center: { x: -1.6, y: 0, z: 16.4 },
      halfExtents: { hx: 0.85, hy: 0.95, hz: 0.85 },
      topSurfaceY: 0.95,
      approachOffset: { x: 1.35, y: 0, z: 0.75 },
      behindOffset: { x: -1.25, y: 0, z: -0.4 },
      solidCollision: true,
    },
    {
      id: 'ramp',
      locationId: 'grand-world',
      label: 'Harbor Cargo Ramp',
      center: { x: 0.55, y: 0, z: 16.4 },
      halfExtents: { hx: 1.35, hy: 1.05, hz: 0.65 },
      topSurfaceY: 0.95,
      approachOffset: { x: 1.75, y: 0, z: 0 },
      behindOffset: { x: -1.65, y: 0, z: 0 },
      solidCollision: false,
      rampSlope: {
        highX: -0.75,
        lowX: 1.85,
        highY: 0.95,
        lowY: 0,
        halfZ: 0.65,
      },
    },
    // --- District 5: Library & Clocktower Quarter (North / Northeast Terrace) ---
    {
      id: 'arch',
      locationId: 'grand-world',
      label: 'Roman Stone Arch',
      center: { x: 9.8, y: 0, z: -5.2 },
      halfExtents: { hx: 1.65, hy: 2.6, hz: 0.75 },
      topSurfaceY: 2.6,
      approachOffset: { x: 0, y: 0, z: 1.8 },
      behindOffset: { x: 0, y: 0, z: -1.8 },
      solidCollision: false,
    },
    {
      id: 'column',
      locationId: 'grand-world',
      label: 'Marble Columns',
      center: { x: 6.4, y: 0, z: -9.8 },
      halfExtents: { hx: 0.55, hy: 2.8, hz: 0.55 },
      topSurfaceY: 0,
      approachOffset: { x: 1.25, y: 0, z: 0.6 },
      solidCollision: true,
    },
    {
      id: 'plinth',
      locationId: 'grand-world',
      label: 'Stepped Stone Plinth',
      center: { x: 12.6, y: 0, z: -1.8 },
      halfExtents: { hx: 1.15, hy: 0.78, hz: 1.15 },
      topSurfaceY: 0.78,
      approachOffset: { x: -1.85, y: 0, z: 0.1 },
      behindOffset: { x: 1.5, y: 0, z: -0.2 },
      solidCollision: true,
    },
    {
      id: 'urn',
      locationId: 'grand-world',
      label: 'Ancient Terracotta Urn',
      center: { x: 6.8, y: 0, z: -3.2 },
      halfExtents: { hx: 0.52, hy: 1.0, hz: 0.52 },
      topSurfaceY: 0,
      approachOffset: { x: 1.05, y: 0, z: 0.45 },
      solidCollision: true,
    },
    {
      id: 'clocktower',
      locationId: 'grand-world',
      label: 'Grand Mint Clocktower',
      center: { x: -2.4, y: 0, z: -17.2 },
      halfExtents: { hx: 2.1, hy: 6.8, hz: 2.1 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: 0, z: 3.1 },
      behindOffset: { x: 0, y: 0, z: -3.0 },
      solidCollision: true,
    },
    {
      id: 'library',
      locationId: 'grand-world',
      label: 'Meowland Public Library',
      center: { x: 15.8, y: 0, z: -16.8 },
      halfExtents: { hx: 3.4, hy: 4.2, hz: 2.3 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: 0, z: 3.2 },
      behindOffset: { x: 0, y: 0, z: -3.0 },
      solidCollision: true,
    },
    {
      id: 'lectern',
      locationId: 'grand-world',
      label: 'Grammar Reading Lectern',
      center: { x: 12.0, y: 0, z: -12.4 },
      halfExtents: { hx: 0.72, hy: 1.2, hz: 0.62 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: 0, z: 1.25 },
      behindOffset: { x: 0, y: 0, z: -1.1 },
      solidCollision: true,
    },
    // --- District 6: Emerald Cove, Ocean Pier & Harbor Lighthouse (South Coast) ---
    {
      id: 'ocean-pier',
      locationId: 'grand-world',
      label: 'Emerald Ocean Pier',
      center: { x: -19.5, y: 0, z: 31.2 },
      halfExtents: { hx: 2.05, hy: 0.24, hz: 10.6 },
      topSurfaceY: 0.24,
      approachOffset: { x: 0, y: 0.24, z: -8.5 },
      solidCollision: false,
    },
    {
      id: 'lighthouse',
      locationId: 'grand-world',
      label: 'Harbor Striped Lighthouse',
      center: { x: -19.5, y: 0.28, z: 43.8 },
      halfExtents: { hx: 1.65, hy: 8.6, hz: 1.65 },
      topSurfaceY: 0.28,
      approachOffset: { x: 0, y: 0.28, z: -2.4 },
      behindOffset: { x: 1.9, y: 0.28, z: -1.6 },
      solidCollision: true,
    },
    {
      id: 'beach',
      locationId: 'grand-world',
      label: 'Emerald Cove Beach',
      center: { x: 20.5, y: getGrandWorldTerrainHeight(20.5, 27.0), z: 27.0 },
      halfExtents: { hx: 6.5, hy: 0.2, hz: 3.5 },
      topSurfaceY: getGrandWorldTerrainHeight(20.5, 27.0),
      approachOffset: { x: -3.2, y: getGrandWorldTerrainHeight(17.3, 25.0), z: -2.0 },
      solidCollision: false,
    },
    {
      id: 'surfboard',
      locationId: 'grand-world',
      label: 'Coral Surfboard Rack',
      center: { x: 29.0, y: getGrandWorldTerrainHeight(29.0, 25.2), z: 25.2 },
      halfExtents: { hx: 1.55, hy: 1.85, hz: 0.72 },
      topSurfaceY: 0,
      approachOffset: { x: -2.35, y: getGrandWorldTerrainHeight(26.65, 25.2), z: 0.4 },
      solidCollision: true,
    },
    // --- District 7: Pine Peaks, Waterfall & Summit Lookout (North Mountains) ---
    {
      id: 'mountain-trail',
      locationId: 'grand-world',
      label: 'Alpine Stream Bridge',
      center: { x: -3.2, y: getGrandWorldTerrainHeight(-3.2, -31.5), z: -31.5 },
      halfExtents: { hx: 2.5, hy: 0.8, hz: 1.55 },
      topSurfaceY: getGrandWorldTerrainHeight(-3.2, -31.5) + 0.34,
      approachOffset: { x: 0, y: getGrandWorldTerrainHeight(-3.2, -29.2), z: 2.3 },
      behindOffset: { x: 0, y: getGrandWorldTerrainHeight(-3.2, -34.0), z: -2.5 },
      solidCollision: false,
    },
    {
      id: 'campfire',
      locationId: 'grand-world',
      label: 'Pine Camp Firepit',
      center: { x: -22.0, y: 3.2, z: -38.0 },
      halfExtents: { hx: 0.92, hy: 0.75, hz: 0.92 },
      topSurfaceY: 0,
      approachOffset: { x: 1.85, y: 3.2, z: 0.9 },
      behindOffset: { x: -1.85, y: 3.2, z: -0.9 },
      solidCollision: true,
    },
    {
      id: 'waterfall',
      locationId: 'grand-world',
      label: 'Pine Cascade Waterfall',
      center: { x: -14.5, y: getGrandWorldTerrainHeight(-14.5, -42.5), z: -42.5 },
      halfExtents: { hx: 2.35, hy: 4.5, hz: 1.85 },
      topSurfaceY: 0,
      approachOffset: { x: 0, y: getGrandWorldTerrainHeight(-14.5, -39.4), z: 3.1 },
      solidCollision: true,
    },
    {
      id: 'overlook',
      locationId: 'grand-world',
      label: 'Summit Lookout Gazebo',
      center: { x: 24.0, y: 4.55, z: -42.0 },
      halfExtents: { hx: 2.35, hy: 3.2, hz: 2.35 },
      topSurfaceY: 4.78,
      approachOffset: { x: -3.2, y: 4.55, z: 2.2 },
      behindOffset: { x: 0, y: 4.78, z: 0 },
      solidCollision: false,
    },
  ],
  hotspots: [
    {
      id: 'hs-grand-fountain',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'fountain',
      title: 'Central Plaza Stroll',
      verbTag: 'walk',
      prepositionTag: 'around',
      markerPos: { x: 2.35, y: 0, z: 1.5 },
      npcPos: { x: 2.95, y: 0, z: -0.4 },
      npcYaw: Math.PI,
      npcVariant: 'companionA',
      npcOutfits: ['pilot-goggles'],
      npcAction: 'waitBeside',
      npcName: 'Ginger Plaza Cat',
      greetingLine:
        'Ginger Plaza Cat says: "Welcome to Meowland! Walk around the fountain or inspect the City Noticeboard!"',
      patrolWaypoints: [
        { x: 2.95, y: 0, z: -0.4 },
        { x: 0, y: 0, z: -3.4 },
        { x: -2.95, y: 0, z: -0.4 },
        { x: 0, y: 0, z: 2.8 },
      ],
      sentence: 'Walk around the central fountain to explore all five city districts.',
      physicsCue: '"around" loops smoothly outside the solid fountain rim without ever entering the basin.',
      ruPhysicsCue: 'Предлог "around" ведёт кота по кругу вокруг внешнего края фонтана.',
      vectorFormula: '[Plaza] ──(ORBIT AROUND Rim)──▶ [Fountain Circle]',
      tryCommand: 'Walk around the fountain',
      coinReward: 15,
    },
    {
      id: 'hs-grand-noticeboard',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'noticeboard',
      title: 'City Noticeboard Check',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: 4.6, y: 0, z: -2.4 },
      npcPos: { x: 2.95, y: 0, z: -3.2 },
      npcYaw: 0.7,
      npcVariant: 'companionB',
      npcOutfits: ['detective-loupe'],
      npcAction: 'waitBeside',
      npcName: 'Inspector Whiskers',
      greetingLine:
        'Inspector Whiskers says: "Pick up glowing items across every district and equip them in your Quick Bar!"',
      sentence: 'Walk to the city noticeboard to check today’s community quests.',
      physicsCue: '"to" guides your cat neatly in front of the noticeboard display.',
      ruPhysicsCue: 'Предлог "to" подводит кота к городской доске объявлений.',
      vectorFormula: '[Plaza] ──(TO Noticeboard)──▶ [City Bulletin]',
      tryCommand: 'Walk to the noticeboard',
      coinReward: 15,
    },
    {
      id: 'hs-grand-cafe',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'sofa',
      title: 'Cat Café Peek & Sofa',
      verbTag: 'hide',
      prepositionTag: 'behind',
      markerPos: { x: -16.2, y: 0, z: 1.15 },
      npcPos: { x: -16.2, y: 0, z: -1.85 },
      npcYaw: 0.15,
      npcVariant: 'companionB',
      npcOutfits: ['beret'],
      npcAction: 'sitBehind',
      npcName: 'Barista Kitten',
      greetingLine: 'Barista Kitten says: "Hide behind the mint sofa or serve espresso to a friend!"',
      sentence: 'Hide behind the mint sofa on the cozy café terrace.',
      physicsCue: '"behind" tucks the kitten on the far side of the solid sofa backrest.',
      ruPhysicsCue: 'Предлог "behind" прячет котёнка за спинкой мятного дивана.',
      vectorFormula: '[Terrace] ──▶ [Sofa Blocker] ──▶ [Hidden Cat]',
      tryCommand: 'Hide behind the sofa',
      coinReward: 15,
    },
    {
      id: 'hs-grand-cafe-order',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'cafe-counter',
      title: 'Espresso & Pastry Counter',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: -11.4, y: 0, z: -4.75 },
      npcPos: { x: -9.55, y: 0, z: -5.35 },
      npcYaw: -0.55,
      npcVariant: 'companionA',
      npcOutfits: ['chef-hat', 'mint-scarf'],
      npcAction: 'waitBeside',
      npcName: 'Pastry Chef Cat',
      greetingLine:
        'Pastry Chef Cat says: "Welcome to Cat Café & Bakery! Walk to the café counter or visit the Bakery next door!"',
      sentence: 'Walk to the espresso counter to pick up warm croissants.',
      physicsCue: '"to" guides your cat cleanly up to the front ordering ledge without bumping the counter.',
      ruPhysicsCue: 'Предлог "to" подводит кота прямо к стойке с эспрессо и круассанами.',
      vectorFormula: '[Terrace Deck] ──(TO Counter Ledge)──▶ [Order Spot]',
      tryCommand: 'Walk to the cafe counter',
      coinReward: 20,
    },
    {
      id: 'hs-grand-bakery',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'bakery',
      title: 'Cat Bakery Shopfront',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: -22.2, y: 0, z: -4.1 },
      npcPos: { x: -19.8, y: 0, z: -4.5 },
      npcYaw: 0.45,
      npcVariant: 'companionA',
      npcOutfits: ['chef-hat', 'dapper-bowtie'],
      npcAction: 'waitBeside',
      npcName: 'Baker Mochi',
      greetingLine:
        'Baker Mochi says: "Fresh brioche and careful, spotless pastries—suffixes make every recipe clear!"',
      sentence: 'Walk to the Cat Bakery shopfront beneath the striped awning.',
      physicsCue: '"to" stops cleanly before the solid bakery counter ledge.',
      ruPhysicsCue: 'Предлог "to" останавливает кота прямо у витрины пекарни.',
      vectorFormula: '[West Terrace] ──(TO Bakery)──▶ [Shopfront Window]',
      tryCommand: 'Walk to the bakery',
      coinReward: 20,
    },
    {
      id: 'hs-grand-tunnel',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'tunnel',
      title: 'Sunny Park Tunnel Run',
      verbTag: 'run',
      prepositionTag: 'through',
      markerPos: { x: 12.2, y: 0, z: 3.4 },
      npcPos: { x: 14.8, y: 0, z: 3.4 },
      npcYaw: Math.PI / 2,
      npcVariant: 'companionA',
      npcOutfits: ['headphones'],
      npcAction: 'moveThrough',
      npcName: 'Park Runner Cat',
      greetingLine: 'Park Runner Cat says: "Run through the mint tunnel, then toss a yarn ball with me!"',
      sentence: 'Run through the mint tunnel in Sunny Park.',
      physicsCue: '"through" threads between both solid tunnel side walls from entrance to exit.',
      ruPhysicsCue: 'Предлог "through" ведёт движение сквозь открытый проход тоннеля.',
      vectorFormula: '[West Entry] ──(THROUGH Tunnel)──▶ [East Exit]',
      tryCommand: 'Run through the tunnel',
      coinReward: 15,
    },
    {
      id: 'hs-grand-park-bench',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'bench',
      title: 'Park Bench Hurdle',
      verbTag: 'jump',
      prepositionTag: 'over',
      markerPos: { x: 9.4, y: 0, z: 7.05 },
      npcPos: { x: 9.4, y: 0, z: 5.4 },
      npcYaw: 0,
      npcVariant: 'companionB',
      npcOutfits: ['star-crown'],
      npcAction: 'jumpOver',
      npcName: 'Stargazer Kitten',
      greetingLine: 'Stargazer Kitten says: "Watch my smooth jump loop over the bench — now try jumping over it!"',
      sentence: 'Jump cleanly over the wooden park bench in Sunny Park.',
      physicsCue: '"over" arcs above the bench collider without clipping the backrest.',
      ruPhysicsCue: 'Предлог "over" поднимает траекторию прыжка над скамейкой.',
      vectorFormula: '[South Lawn] ──(JUMP OVER y > 1.1)──▶ [North Lawn]',
      tryCommand: 'Jump over the bench',
      coinReward: 15,
    },
    {
      id: 'hs-grand-park-box',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'box',
      title: 'Park Ball & Box Challenge',
      verbTag: 'put',
      prepositionTag: 'in',
      markerPos: { x: 9.8, y: 0, z: 11.4 },
      npcPos: { x: 12.55, y: 0, z: 9.85 },
      npcYaw: -Math.PI * 0.5,
      npcVariant: 'companionA',
      npcOutfits: ['propeller-beanie'],
      npcAction: 'waitBeside',
      npcName: 'Playful Tabby',
      greetingLine: 'Playful Tabby says: "Try saying: Put the ball in the box, or brush my fur with your Quick Bar!"',
      sentence: 'Put the coral ball inside the mint cardboard box.',
      physicsCue: '"in" carries the coral ball over the rim and settles it neatly inside all four walls.',
      ruPhysicsCue: 'Предлог "in" помещает мячик внутрь картонной коробки через бортик.',
      vectorFormula: '[Coral Ball] ──(CLEAR RIM)──▶ [Inside Box]',
      tryCommand: 'Put the ball in the box',
      coinReward: 20,
    },
    {
      id: 'hs-grand-harbor-market',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'market-stall',
      title: 'Harbor Market Stall',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: -10.8, y: 0, z: 13.75 },
      npcPos: { x: -13.6, y: 0, z: 14.8 },
      npcYaw: 0.75,
      npcVariant: 'companionA',
      npcOutfits: ['mint-scarf', 'explorer-pack'],
      npcAction: 'waitBeside',
      npcName: 'Harbor Merchant Cat',
      greetingLine:
        'Harbor Merchant Cat says: "Fresh harbor fish treats here! Feed a hungry cat or stroll onto the wooden pier!"',
      patrolWaypoints: [
        { x: -13.6, y: 0, z: 14.8 },
        { x: -17.5, y: 0.24, z: 17.0 },
        { x: -14.2, y: 0, z: 17.2 },
      ],
      sentence: 'Walk across the harbor boardwalk to the fish and craft market stall.',
      physicsCue: '"across" glides over the paved market square to the striped harbor stall.',
      ruPhysicsCue: 'Предлог "across" ведёт через набережную прямо к рыбному прилавку.',
      vectorFormula: '[Harbor Plaza] ──(TO Stall)──▶ [Market Row]',
      tryCommand: 'Walk to the market stall',
      coinReward: 20,
    },
    {
      id: 'hs-grand-ramp',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'ramp',
      title: 'Harbor Cargo Ramp',
      verbTag: 'climb',
      prepositionTag: 'up',
      markerPos: { x: 2.55, y: 0, z: 16.4 },
      npcPos: { x: 0.55, y: 0.45, z: 16.4 },
      npcYaw: Math.PI / 2,
      npcVariant: 'companionB',
      npcOutfits: ['explorer-pack'],
      npcAction: 'slideDown',
      npcName: 'Courier Cat',
      greetingLine: 'Courier Cat says: "Climb up the harbor cargo ramp onto the crate deck!"',
      sentence: 'Climb up the cargo ramp onto the raised crate deck.',
      physicsCue: '"up" rises smoothly along the inclined ramp collider to y = 0.95.',
      ruPhysicsCue: 'Предлог "up" ведёт кота вверх по наклонной рампе на крышку ящика.',
      vectorFormula: '[Harbor Deck y=0] ──(CLIMB UP Slope)──▶ [Crate y=0.95]',
      tryCommand: 'Climb up the ramp',
      coinReward: 20,
    },
    {
      id: 'hs-grand-arch',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'arch',
      title: 'Roman Arch & Plinth',
      verbTag: 'walk',
      prepositionTag: 'through',
      markerPos: { x: 9.8, y: 0, z: -3.2 },
      npcPos: { x: 7.4, y: 0, z: -2.3 },
      npcYaw: 0.4,
      npcVariant: 'companionA',
      npcOutfits: ['roman-crest', 'superhero-cape'],
      npcAction: 'waitBeside',
      npcName: 'Centurion Cat',
      greetingLine: 'Centurion Cat says: "Walk through the Roman arch, then jump onto the stepped plinth!"',
      patrolWaypoints: [
        { x: 7.4, y: 0, z: -2.2 },
        { x: 9.8, y: 0, z: -2.6 },
        { x: 9.8, y: 0, z: -7.4 },
        { x: 7.4, y: 0, z: -7.0 },
      ],
      sentence: 'Walk through the Roman stone arch and leap onto the plinth.',
      physicsCue: '"through" passes between the stone piers before "onto" lands at y = 0.78.',
      ruPhysicsCue: 'Предлог "through" проходит между колоннами арки, а "onto" поднимает на пьедестал.',
      vectorFormula: '[Terrace] ──(THROUGH Arch)──▶ [Stepped Plinth y=0.78]',
      tryCommand: 'Walk through the arch',
      coinReward: 20,
    },
    {
      id: 'hs-grand-library-lectern',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'lectern',
      title: 'Library & Clocktower Salon',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: 12.0, y: 0, z: -11.1 },
      npcPos: { x: 10.2, y: 0, z: -12.6 },
      npcYaw: 0.55,
      npcVariant: 'companionB',
      npcOutfits: ['monocle-mustache', 'wizard-hat'],
      npcAction: 'waitBeside',
      npcName: 'Librarian Professor Cat',
      greetingLine:
        'Librarian Professor Cat says: "Had we arrived earlier, we would have heard the Clocktower chime! Step up to the lectern."',
      sentence: 'Walk to the library reading lectern beside the grand clocktower.',
      physicsCue: '"to" brings your cat before the marble portico and reading stand.',
      ruPhysicsCue: 'Предлог "to" подводит к читательской трибуне у городской библиотеки.',
      vectorFormula: '[North Terrace] ──(TO Lectern)──▶ [Library Portico]',
      tryCommand: 'Walk to the library',
      coinReward: 25,
    },
    {
      id: 'hs-grand-lighthouse',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'lighthouse',
      title: 'Ocean Pier & Lighthouse',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: -19.5, y: 0.28, z: 41.2 },
      npcPos: { x: -17.9, y: 0.28, z: 42.1 },
      npcYaw: -0.75,
      npcVariant: 'companionA',
      npcOutfits: ['explorer-pack', 'beret'],
      npcAction: 'waitBeside',
      npcName: 'Captain Sailor Cat',
      greetingLine:
        'Captain Sailor Cat says: "Across the timber ocean pier stands our coastal lighthouse—mind the sea breeze and waves!"',
      patrolWaypoints: [
        { x: -18.2, y: 0.28, z: 41.5 },
        { x: -20.8, y: 0.28, z: 41.5 },
        { x: -19.5, y: 0.24, z: 36.2 },
      ],
      sentence: 'Walk across the ocean pier to reach the striped harbor lighthouse.',
      physicsCue: '"across" follows the raised timber boardwalk right out to the lighthouse deck.',
      ruPhysicsCue: 'Предлог "across" ведёт по деревянному пирсу через залив прямо к маяку.',
      vectorFormula: '[Harbor Dock] ──(ACROSS Ocean Pier)──▶ [Lighthouse Island]',
      tryCommand: 'Walk to the lighthouse',
      coinReward: 25,
    },
    {
      id: 'hs-grand-beach',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'beach',
      title: 'Emerald Cove Golden Beach',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: 24.5, y: getGrandWorldTerrainHeight(24.5, 25.8), z: 25.8 },
      npcPos: { x: 26.2, y: getGrandWorldTerrainHeight(26.2, 26.0), z: 26.0 },
      npcYaw: -0.9,
      npcVariant: 'companionB',
      npcOutfits: ['pilot-goggles'],
      npcAction: 'waitBeside',
      npcName: 'Surfer Tabby',
      greetingLine:
        'Surfer Tabby says: "Dip your paws in the shallow Emerald Cove waves or inspect the surfboards!"',
      sentence: 'Walk down the golden sand beach beside the coral surfboard rack.',
      physicsCue: 'Continuous sand terrain slopes gently from Sunny Park down to shallow ocean surf.',
      ruPhysicsCue: 'Песчаный берег плавно спускается от парка к неглубокому прибою.',
      vectorFormula: '[Sunny Park] ──(DOWN Sand Slope)──▶ [Shallow Surf]',
      tryCommand: 'Walk to the beach',
      coinReward: 25,
    },
    {
      id: 'hs-grand-campfire',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'campfire',
      title: 'Pine Peaks Highland Camp',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: -19.8, y: 3.2, z: -37.2 },
      npcPos: { x: -20.3, y: 3.2, z: -39.2 },
      npcYaw: 0.55,
      npcVariant: 'companionA',
      npcOutfits: ['explorer-pack', 'mint-scarf'],
      npcAction: 'waitBeside',
      npcName: 'Ranger Whiskers',
      greetingLine:
        'Ranger Whiskers says: "Cross the Alpine Stream Bridge and warm up near our pine forest campfire!"',
      sentence: 'Climb up the mountain trail to rest near the alpine campfire.',
      physicsCue: 'Continuous terrain elevation lifts your paws smoothly up 3.2m onto the pine plateau.',
      ruPhysicsCue: 'Горная тропа плавно поднимает кота на лесную поляну с костром.',
      vectorFormula: '[North Road] ──(CLIMB Trail y=3.2)──▶ [Pine Campfire]',
      tryCommand: 'Walk to the campfire',
      coinReward: 30,
    },
    {
      id: 'hs-grand-overlook',
      locationId: 'grand-world',
      landmarkId: 'grand-world',
      targetId: 'overlook',
      title: 'Summit Lookout Gazebo',
      verbTag: 'walk',
      prepositionTag: 'to',
      markerPos: { x: 21.4, y: 4.55, z: -39.8 },
      npcPos: { x: 24.0, y: 4.78, z: -42.0 },
      npcYaw: -0.65,
      npcVariant: 'companionB',
      npcOutfits: ['star-crown', 'monocle-mustache'],
      npcAction: 'waitBeside',
      npcName: 'Summit Astronomer Cat',
      greetingLine:
        'Summit Astronomer Cat says: "Were you to look south from here, the entire city, lighthouse, and cove shine below!"',
      sentence: 'Ascend to the summit lookout gazebo overlooking city, mountains, and sea.',
      physicsCue: 'Stepping onto the timber lookout deck places you 4.78m above sea level!',
      ruPhysicsCue: 'Смотровая беседка возвышается на 4.78 м над всем городом, горами и морем.',
      vectorFormula: '[Pine Ridge] ──(ASCEND y=4.78)──▶ [Summit Gazebo]',
      tryCommand: 'Walk to the overlook',
      coinReward: 35,
    },
  ],
};

export const TOWN_HOTSPOTS: TownHotspot[] = TOWN_LOCATIONS.flatMap((loc) => loc.hotspots);
export const ALL_TOWN_HOTSPOTS: TownHotspot[] = [
  ...TOWN_HOTSPOTS,
  ...GRAND_WORLD_SPEC.hotspots,
];
export const ALL_TOWN_HOTSPOT_IDS: ReadonlySet<string> = new Set(
  ALL_TOWN_HOTSPOTS.map((h) => h.id)
);

export function countSolvedTownHotspots(completedIds: readonly string[] = []): number {
  const seen = new Set<string>();
  for (const id of completedIds) {
    if (ALL_TOWN_HOTSPOT_IDS.has(id)) {
      seen.add(id);
    }
  }
  return seen.size;
}

// Backward-compatible aggregate exports for existing callers/tests
export const TOWN_BOUNDS: TownBounds = TOWN_LOCATIONS[0].bounds;
export const TOWN_SPAWN = TOWN_LOCATIONS[0].spawn;
export const TOWN_LANDMARKS = TOWN_LOCATIONS;

export const TOWN_PROPS: Record<TownTargetId, TownPropSpec> = [
  ...TOWN_LOCATIONS.flatMap((loc) => loc.props),
  ...GRAND_WORLD_SPEC.props.filter((gp) => !TOWN_LOCATIONS.some((loc) => loc.props.some((p) => p.id === gp.id))),
].reduce(
  (acc, prop) => {
    if (!acc[prop.id]) {
      acc[prop.id] = prop;
    }
    return acc;
  },
  {} as Record<TownTargetId, TownPropSpec>
);

export const GRAND_WORLD_LAMP_COORDS: readonly [string, string, number, number][] = [
  ['streetlamp', 'Boulevard Streetlamp', -4.8, 10.6],
  ['streetlamp-east', 'East Streetlamp', 4.8, 10.6],
  ['streetlamp-far-west', 'West Avenue Streetlamp', -13.5, 10.6],
  ['streetlamp-far-east', 'East Avenue Streetlamp', 13.5, 10.6],
];

export const GRAND_WORLD_HARBOR_BOLLARDS: readonly number[] = [-24.2, -22.2, -16.8, -10.2];

export const GRAND_WORLD_CAMPFIRE_TENT = {
  id: 'campfire-tent',
  label: 'Highland A-Frame Tent',
  x: -24.9,
  z: -39.8,
  radius: 1.28,
  height: 1.85,
  sinkOffset: 0.08,
} as const;

export const GRAND_WORLD_BEACH_UMBRELLAS: readonly [number, number, number][] = [
  [14.2, 26.0, 0],
  [21.6, 25.4, 1],
  [33.8, 26.8, 0],
];

export interface MeowlandChestSpawnSpec {
  id: string;
  kind: MeowlandChestKind;
  districtId: GrandWorldDistrictId;
  label: string;
  pos: Vec3Town;
  yaw: number;
}

/** Single source of truth for grounded interactive treasure chests on Meowland. */
export const MEOWLAND_CHEST_SPAWNS: readonly MeowlandChestSpawnSpec[] = [
  {
    id: 'chest-plaza-east',
    kind: 'common',
    districtId: 'fountain-plaza',
    label: 'Plaza Courtyard Chest',
    pos: {
      x: 5.2,
      y: resolveAnchoredGroundY(5.2, 0.8, getGrandWorldTerrainHeight),
      z: 0.8,
    },
    yaw: -Math.PI * 0.45,
  },
  {
    id: 'chest-bakery-garden',
    kind: 'common',
    districtId: 'cat-cafe',
    label: 'Bakery Garden Chest',
    pos: {
      x: -25.4,
      y: resolveAnchoredGroundY(-25.4, -2.0, getGrandWorldTerrainHeight),
      z: -2.0,
    },
    yaw: Math.PI * 0.35,
  },
  {
    id: 'chest-park-pergola',
    kind: 'rare',
    districtId: 'sunny-park',
    label: 'Pergola Meadow Chest',
    pos: {
      x: 22.8,
      y: resolveAnchoredGroundY(22.8, 10.6, getGrandWorldTerrainHeight),
      z: 10.6,
    },
    yaw: -Math.PI * 0.72,
  },
  {
    id: 'chest-emerald-cove',
    kind: 'rare',
    districtId: 'sunny-cove',
    label: 'Emerald Cove Driftwood Chest',
    pos: {
      x: 27.2,
      y: resolveAnchoredGroundY(27.2, 21.4, getGrandWorldTerrainHeight),
      z: 21.4,
    },
    yaw: Math.PI * 0.85,
  },
  {
    id: 'chest-pine-camp',
    kind: 'common',
    districtId: 'pine-peaks',
    label: 'Pine Peaks Trail Chest',
    pos: {
      x: -18.2,
      y: resolveAnchoredGroundY(-18.2, -35.8, getGrandWorldTerrainHeight),
      z: -35.8,
    },
    yaw: 0.38,
  },
];

export function getMeowlandChestSpawn(chestId: string): MeowlandChestSpawnSpec | null {
  return MEOWLAND_CHEST_SPAWNS.find((c) => c.id === chestId) ?? null;
}

export interface MainlandTrialShrineCoord {
  id: 'trial-sunbeam-market' | 'trial-reef-shrine' | 'trial-clocktower-crypt';
  label: string;
  accentHex: string;
  pos: Vec3Town;
}

/** Single-source anchored coordinates for mainland Meowland Sanctuary Trial shrines. */
export const MEOWLAND_MAINLAND_TRIAL_SHRINES: readonly MainlandTrialShrineCoord[] = [
  {
    id: 'trial-sunbeam-market',
    label: 'Sunbeam Bazaar Sanctuary Shrine',
    accentHex: '#10B981',
    pos: {
      x: -11.2,
      y: resolveAnchoredGroundY(-11.2, 7.2, getGrandWorldTerrainHeight),
      z: 7.2,
    },
  },
  {
    id: 'trial-reef-shrine',
    label: 'Emerald Reef Sanctuary Shrine',
    accentHex: '#0EA5E9',
    pos: {
      x: 14.5,
      y: resolveAnchoredGroundY(14.5, 21.0, getGrandWorldTerrainHeight),
      z: 21.0,
    },
  },
  {
    id: 'trial-clocktower-crypt',
    label: 'Clocktower Archive Crypt Shrine',
    accentHex: '#6366F1',
    pos: {
      x: 8.5,
      y: resolveAnchoredGroundY(8.5, -16.5, getGrandWorldTerrainHeight),
      z: -16.5,
    },
  },
];

/** Single-source playful verticality pads (mushroom + thermal updraft) on Mainland Meowland. */
export const MAINLAND_BOUNCE_TOYS: readonly BounceToySpec[] = [
  {
    id: 'toy-mainland-mushroom-park',
    kind: 'mushroom',
    label: 'Sunbeam Bounce Mushroom',
    x: -14.2,
    z: -14.8,
    radius: 1.15,
    launchVelY: 11.2,
  },
  {
    id: 'toy-mainland-updraft-cove',
    kind: 'updraft',
    label: 'Emerald Cove Thermal Updraft',
    x: 20.5,
    z: 18.2,
    radius: 1.2,
    launchVelY: 11.6,
  },
];

/** Single source of truth for all 58 Pine Peaks alpine pine trees ([x, z, scale]). */
export const GRAND_WORLD_PINE_TREES: readonly [number, number, number][] = [
  [-42, -26, 1.2], [-37, -33, 1.35], [-31, -39, 1.15], [-28, -44, 1.4], [-15, -28, 1.1],
  [-10, -34, 1.3], [-12, -45, 1.25], [-4, -42, 1.15], [4, -36, 1.3], [9, -43, 1.4],
  [14, -33, 1.2], [18, -46, 1.35], [30, -34, 1.25], [34, -40, 1.45], [39, -31, 1.3],
  [44, -39, 1.5], [49, -29, 1.2], [46, -18, 1.35], [41, -11, 1.15], [36, -24, 1.3],
  [-35, -19, 1.2], [-41, -12, 1.35], [-46, -21, 1.4], [-38, -2, 1.15], [-44, 6, 1.25],
  [-34, 9, 1.1], [35, -3, 1.2], [42, 4, 1.3], [49, 11, 1.25], [-29, -30, 1.2],
  [-48, -36, 1.6], [-52, -45, 1.8], [-39, -46, 1.6], [-21, -46, 1.5], [1, -46, 1.6],
  [27, -48, 1.7], [42, -47, 1.8], [52, -42, 1.9], [52, -21, 1.5], [50, -6, 1.3],
  [-51, -12, 1.6], [-50, 2, 1.4], [-47, -28, 1.5], [-17, -33, 1.15], [8, -28, 1.15],
  [12, -39, 1.25], [32, -27, 1.2], [-25, -27, 1.15], [19, -27, 1.1], [-33, -7, 1.15],
  [-41, -4, 1.25], [38, 11, 1.15], [46, -1, 1.35], [-45, -14, 1.35], [30, -45, 1.5],
  [4, -30, 1.1], [-7, -26, 1.05], [16, -30, 1.2],
];

/** Single source of truth for all 14 Emerald Cove coastal palms ([x, z, scale]). */
export const GRAND_WORLD_PALM_TREES: readonly [number, number, number][] = [
  [8.5, 22.8, 1.05], [12.0, 24.5, 1.15], [17.8, 22.4, 1.1], [24.2, 22.2, 1.2],
  [30.5, 22.5, 1.15], [36.2, 23.8, 1.25], [41.5, 25.4, 1.1], [46.0, 27.2, 1.3],
  [48.5, 21.8, 1.2], [38.5, 29.8, 1.05], [10.2, 27.6, 1.0], [32.4, 29.6, 1.15],
  [43.8, 30.8, 1.2], [5.4, 24.4, 1.05],
];

/** Single source of truth for granite coastal & alpine boulders ([x, z, scale]). */
export const GRAND_WORLD_BOULDERS: readonly [number, number, number][] = [
  [-10.2, -39.5, 0.9], [-18.5, -43.2, 1.1], [-7.5, -33.0, 0.75], [2.4, -34.2, 0.8],
  [15.8, -37.2, 0.95], [29.0, -37.5, 1.1], [37.5, 22.8, 0.85], [44.2, 31.8, 1.2],
  [6.5, 31.4, 0.75], [3.8, 28.0, 0.9], [-31.5, -24.2, 1.0], [33.5, -18.5, 1.1],
  [-34.0, 14.5, 0.95], [49.0, 29.0, 1.4], [-25.5, 39.5, 1.2], [-14.0, 42.5, 1.15],
];

export const LOCATION_TREE_POSITIONS: Partial<
  Record<
    TownLocationId,
    { coords: [number, number][]; cypressCoords?: [number, number][]; scale: number; isCypress?: boolean }
  >
> = {
  'grand-world': {
    coords: [
      [-6.2, 6.2],
      [6.2, 6.2],
      [-6.2, -6.2],
      [4.2, -6.2],
      [-26.5, -13.5],
      [-25.8, 4.2],
      [-12.2, 8.2],
      [25.2, 3.2],
      [25.2, 16.8],
      [14.2, 18.4],
      [-26.2, 12.2],
    ],
    cypressCoords: [
      [23.8, -12.5],
      [5.4, -18.6],
      [-8.8, -18.4],
      [23.2, -20.5],
    ],
    scale: 1.0,
  },
  plaza: {
    coords: [
      [-5.2, -5.2],
      [5.2, -5.2],
      [-5.5, 5.4],
      [5.5, 5.4],
    ],
    scale: 0.95,
  },
  cafe: {
    coords: [
      [-5.6, -5.2],
      [5.4, -5.0],
      [5.6, 5.2],
    ],
    scale: 0.95,
  },
  park: {
    coords: [
      [-5.6, -5.6],
      [5.8, -5.4],
      [-5.8, 5.4],
      [5.8, 5.6],
    ],
    scale: 1.0,
  },
  'post-office': {
    coords: [
      [5.4, -5.2],
      [-5.6, 5.2],
    ],
    scale: 0.95,
  },
  'roman-ruins': {
    coords: [
      [-5.8, -5.2],
      [5.8, -5.2],
      [-5.8, 5.2],
      [5.8, 5.2],
    ],
    scale: 1.05,
    isCypress: true,
  },
};

function buildLocationPhysicsLayout(loc: TownLocationSpec): WorldPhysicsLayout {
  const cylinders: CylinderCollider[] = [];
  const boxes: BoxCollider[] = [];
  const ramps: RampCollider[] = [];
  const portals: PortalVolume[] = [];

  for (const prop of loc.props) {
    if (prop.rampSlope) {
      ramps.push({
        id: prop.id,
        label: prop.label,
        highX: prop.rampSlope.highX,
        lowX: prop.rampSlope.lowX,
        highY: prop.rampSlope.highY,
        lowY: prop.rampSlope.lowY,
        centerZ: prop.center.z,
        halfZ: prop.rampSlope.halfZ,
      });
      continue;
    }

    // Specialized compound architectural / stepped / portal colliders
    if (prop.id === 'arch' && (loc.id === 'roman-ruins' || loc.id === 'grand-world')) {
      const cx = prop.center.x;
      const cz = prop.center.z;
      // Left & Right stone piers (visual BoxGeometry(0.84, ..., 1.1) plinth base)
      boxes.push(
        {
          id: 'arch-pier-left',
          label: 'Roman Arch Left Pier',
          minX: cx - 1.87,
          maxX: cx - 1.03,
          minY: 0,
          maxY: 2.35,
          minZ: cz - 0.55,
          maxZ: cz + 0.55,
          kind: 'pier',
        },
        {
          id: 'arch-pier-right',
          label: 'Roman Arch Right Pier',
          minX: cx + 1.03,
          maxX: cx + 1.87,
          minY: 0,
          maxY: 2.35,
          minZ: cz - 0.55,
          maxZ: cz + 0.55,
          kind: 'pier',
        },
        {
          id: 'arch-lintel',
          label: 'Roman Arch Lintel',
          minX: cx - 1.92,
          maxX: cx + 1.92,
          minY: 2.25,
          maxY: 3.62,
          minZ: cz - 0.55,
          maxZ: cz + 0.55,
          topSurfaceY: 3.62,
          kind: 'pier',
        }
      );
      portals.push({
        id: 'arch',
        label: 'Roman Stone Arch',
        targetId: 'arch',
        axis: 'z',
        minX: cx - 1.0,
        maxX: cx + 1.0,
        minZ: cz - 0.55,
        maxZ: cz + 0.55,
        minY: 0,
        maxY: 2.2,
      });
      continue;
    }

    if (prop.id === 'column' && (loc.id === 'roman-ruins' || loc.id === 'grand-world')) {
      const eastX = loc.id === 'grand-world' ? prop.center.x + 6.8 : -prop.center.x;
      // Visual renders TWO marble columns
      cylinders.push(
        {
          id: 'column-west',
          label: 'West Marble Column',
          x: prop.center.x,
          z: prop.center.z,
          radius: 0.48,
          minY: 0,
          maxY: 2.85,
          kind: 'column',
        },
        {
          id: 'column-east',
          label: 'East Marble Column',
          x: eastX,
          z: prop.center.z,
          radius: 0.48,
          minY: 0,
          maxY: 2.15,
          kind: 'column',
        }
      );
      continue;
    }

    if (prop.id === 'plinth' && (loc.id === 'roman-ruins' || loc.id === 'grand-world')) {
      const cx = prop.center.x;
      const cz = prop.center.z;
      // Stepped Marble Plinth: Step 1 (2.45 x 0.38 x 2.45) + Step 2 (1.95 x 0.40 x 1.95)
      boxes.push(
        {
          id: 'plinth-step-1',
          label: 'Stepped Stone Plinth (Lower Step)',
          minX: cx - 1.225,
          maxX: cx + 1.225,
          minY: 0,
          maxY: 0.38,
          minZ: cz - 1.225,
          maxZ: cz + 1.225,
          topSurfaceY: 0.38,
          stepUpTolerance: 0.14,
          kind: 'plinth',
        },
        {
          id: 'plinth',
          label: 'Stepped Stone Plinth',
          minX: cx - 0.975,
          maxX: cx + 0.975,
          minY: 0.38,
          maxY: 0.78,
          minZ: cz - 0.975,
          maxZ: cz + 0.975,
          topSurfaceY: 0.78,
          stepUpTolerance: 0.14,
          kind: 'plinth',
        }
      );
      continue;
    }

    if (prop.id === 'tunnel' && (loc.id === 'park' || loc.id === 'grand-world')) {
      const cx = prop.center.x;
      const cz = prop.center.z;
      const halfLen = 1.235; // (TUNNEL_DIMENSIONS.length + 0.35) / 2
      const archR = 1.32;
      // Two solid tunnel walls along Z = center.z ± archR, leaving the center open along X
      boxes.push(
        {
          id: 'tunnel-wall-north',
          label: 'Mint Tunnel Wall',
          minX: cx - halfLen,
          maxX: cx + halfLen,
          minY: 0,
          maxY: 1.45,
          minZ: cz - archR - 0.08,
          maxZ: cz - archR + 0.08,
          kind: 'wall',
        },
        {
          id: 'tunnel-wall-south',
          label: 'Mint Tunnel Wall',
          minX: cx - halfLen,
          maxX: cx + halfLen,
          minY: 0,
          maxY: 1.45,
          minZ: cz + archR - 0.08,
          maxZ: cz + archR + 0.08,
          kind: 'wall',
        }
      );
      portals.push({
        id: 'tunnel',
        label: 'Mint Tunnel',
        targetId: 'tunnel',
        axis: 'x',
        minX: cx - halfLen,
        maxX: cx + halfLen,
        minZ: cz - archR + 0.12,
        maxZ: cz + archR - 0.12,
        minY: 0,
        maxY: 1.75,
      });
      continue;
    }

    if (prop.id === 'box' && (loc.id === 'park' || loc.id === 'grand-world')) {
      const cx = prop.center.x;
      const cz = prop.center.z;
      const hw = 0.74;
      const hd = 0.67;
      const wallT = 0.09;
      // Hollow cardboard box: solid outer walls + walkable interior floor (y = 0.14)
      boxes.push(
        {
          id: 'box-floor',
          label: 'Mint Cardboard Box Interior',
          minX: cx - hw + wallT,
          maxX: cx + hw - wallT,
          minY: 0,
          maxY: 0.14,
          minZ: cz - hd + wallT,
          maxZ: cz + hd - wallT,
          topSurfaceY: 0.14,
          stepUpTolerance: 0.1,
          kind: 'crate',
        },
        {
          id: 'box-wall-n',
          label: 'Mint Cardboard Box',
          minX: cx - hw,
          maxX: cx + hw,
          minY: 0,
          maxY: 0.74,
          minZ: cz - hd,
          maxZ: cz - hd + wallT,
          kind: 'crate',
        },
        {
          id: 'box-wall-s',
          label: 'Mint Cardboard Box',
          minX: cx - hw,
          maxX: cx + hw,
          minY: 0,
          maxY: 0.74,
          minZ: cz + hd - wallT,
          maxZ: cz + hd,
          kind: 'crate',
        },
        {
          id: 'box-wall-w',
          label: 'Mint Cardboard Box',
          minX: cx - hw,
          maxX: cx - hw + wallT,
          minY: 0,
          maxY: 0.74,
          minZ: cz - hd + wallT,
          maxZ: cz + hd - wallT,
          kind: 'crate',
        },
        {
          id: 'box-wall-e',
          label: 'Mint Cardboard Box',
          minX: cx + hw - wallT,
          maxX: cx + hw,
          minY: 0,
          maxY: 0.74,
          minZ: cz - hd + wallT,
          maxZ: cz + hd - wallT,
          kind: 'crate',
        }
      );
      continue;
    }

    if (prop.id === 'sofa' && (loc.id === 'cafe' || loc.id === 'grand-world')) {
      const cx = prop.center.x;
      const cz = prop.center.z;
      boxes.push(
        {
          id: 'sofa',
          label: 'Mint Sofa',
          minX: cx - 1.08,
          maxX: cx + 1.08,
          minY: 0,
          maxY: 0.58,
          minZ: cz - 0.48,
          maxZ: cz + 0.48,
          topSurfaceY: 0.58,
          stepUpTolerance: 0.14,
          kind: 'furniture',
        },
        {
          id: 'sofa-back',
          label: 'Mint Sofa Backrest',
          minX: cx - 1.08,
          maxX: cx + 1.08,
          minY: 0.58,
          maxY: 1.08,
          minZ: cz - 0.5,
          maxZ: cz - 0.22,
          kind: 'furniture',
        }
      );
      continue;
    }

    if (prop.id === 'cafe-table' && (loc.id === 'cafe' || loc.id === 'grand-world')) {
      boxes.push({
        id: 'cafe-table',
        label: 'Café Table',
        minX: prop.center.x - prop.halfExtents.hx,
        maxX: prop.center.x + prop.halfExtents.hx,
        minY: 0,
        maxY: prop.topSurfaceY,
        minZ: prop.center.z - prop.halfExtents.hz,
        maxZ: prop.center.z + prop.halfExtents.hz,
        topSurfaceY: prop.topSurfaceY,
        stepUpTolerance: 0.14,
        kind: 'furniture',
      });
      cylinders.push(
        {
          id: 'cafe-stool-west',
          label: 'Café Stool',
          x: prop.center.x - 1.12,
          z: prop.center.z + 0.05,
          radius: 0.26,
          minY: 0,
          maxY: 0.48,
          topSurfaceY: 0.48,
          stepUpTolerance: 0.12,
          kind: 'prop',
        },
        {
          id: 'cafe-stool-east',
          label: 'Café Stool',
          x: prop.center.x + 1.12,
          z: prop.center.z + 0.05,
          radius: 0.26,
          minY: 0,
          maxY: 0.48,
          topSurfaceY: 0.48,
          stepUpTolerance: 0.12,
          kind: 'prop',
        }
      );
      continue;
    }

    if (prop.id === 'bistro-table' && loc.id === 'grand-world') {
      cylinders.push(
        {
          id: 'bistro-table',
          label: prop.label,
          x: prop.center.x,
          z: prop.center.z,
          radius: 0.72,
          minY: 0,
          maxY: prop.topSurfaceY,
          topSurfaceY: prop.topSurfaceY,
          stepUpTolerance: 0.14,
          kind: 'prop',
        },
        {
          id: 'bistro-stool-n',
          label: 'Bistro Chair',
          x: prop.center.x,
          z: prop.center.z - 0.95,
          radius: 0.26,
          minY: 0,
          maxY: 0.48,
          topSurfaceY: 0.48,
          stepUpTolerance: 0.12,
          kind: 'prop',
        },
        {
          id: 'bistro-stool-s',
          label: 'Bistro Chair',
          x: prop.center.x,
          z: prop.center.z + 0.95,
          radius: 0.26,
          minY: 0,
          maxY: 0.48,
          topSurfaceY: 0.48,
          stepUpTolerance: 0.12,
          kind: 'prop',
        }
      );
      continue;
    }

    if (prop.id === 'park' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      [
        [-1.55, -1.55],
        [1.55, -1.55],
        [-1.55, 1.55],
        [1.55, 1.55],
      ].forEach(([ox, oz], idx) => {
        cylinders.push({
          id: `park-pergola-post-${idx}`,
          label: 'Park Pergola Post',
          x: cx + ox,
          z: cz + oz,
          radius: 0.18,
          minY: 0,
          maxY: 2.35,
          kind: 'prop',
        });
      });
      continue;
    }

    if (prop.id === 'umbrella' && (loc.id === 'cafe' || loc.id === 'grand-world')) {
      // Only center pole blocks ground movement; canopy sits at y = 2.38 so cats stand under it
      cylinders.push({
        id: 'umbrella',
        label: 'Café Umbrella Pole',
        x: prop.center.x,
        z: prop.center.z,
        radius: 0.22,
        minY: 0,
        maxY: 2.25,
        kind: 'prop',
      });
      continue;
    }

    if (prop.id === 'bus-stop' && loc.id === 'bus-stop') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      // Back glass wall + shelter bench + sign pole; open front & overhead canopy (y = 2.1)
      boxes.push(
        {
          id: 'bus-stop-wall',
          label: 'Bus Stop Shelter Wall',
          minX: cx - 1.38,
          maxX: cx + 1.38,
          minY: 0,
          maxY: 2.05,
          minZ: cz - 0.86,
          maxZ: cz - 0.68,
          kind: 'wall',
        },
        {
          id: 'bus-stop-bench',
          label: 'Bus Stop Bench',
          minX: cx - 0.94,
          maxX: cx + 0.94,
          minY: 0,
          maxY: 0.51,
          minZ: cz - 0.63,
          maxZ: cz - 0.07,
          topSurfaceY: 0.51,
          stepUpTolerance: 0.14,
          kind: 'furniture',
        }
      );
      cylinders.push({
        id: 'bus-stop-sign',
        label: 'Bus Stop Sign Pole',
        x: cx + 1.8,
        z: cz + 0.35,
        radius: 0.16,
        minY: 0,
        maxY: 2.35,
        kind: 'lamp',
      });
      continue;
    }

    if (prop.id === 'streetlamp' && (loc.id === 'bus-stop' || loc.id === 'grand-world')) {
      const lamps: readonly [string, string, number, number][] =
        loc.id === 'grand-world'
          ? GRAND_WORLD_LAMP_COORDS
          : [
              ['streetlamp', prop.label, prop.center.x, prop.center.z],
              ['streetlamp-east', 'East Streetlamp', 4.2, -1.6],
            ];
      lamps.forEach(([id, label, lx, lz]) => {
        cylinders.push({
          id,
          label,
          x: lx,
          z: lz,
          radius: 0.28,
          minY: 0,
          maxY: 2.9,
          kind: 'lamp',
        });
      });
      continue;
    }

    if (prop.id === 'parapet' && loc.id === 'observatory') {
      const b = loc.bounds;
      boxes.push(
        {
          id: 'parapet-north',
          label: 'North Parapet',
          minX: b.minX - 0.4,
          maxX: b.maxX + 0.4,
          minY: 0,
          maxY: 0.72,
          minZ: b.minZ - 0.5,
          maxZ: b.minZ - 0.1,
          kind: 'wall',
        },
        {
          id: 'parapet-south',
          label: 'South Parapet',
          minX: b.minX - 0.4,
          maxX: b.maxX + 0.4,
          minY: 0,
          maxY: 0.72,
          minZ: b.maxZ + 0.1,
          maxZ: b.maxZ + 0.5,
          kind: 'wall',
        }
      );
      continue;
    }

    if (prop.id === 'harbor-dock' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      const hx = prop.halfExtents.hx;
      const hz = prop.halfExtents.hz;
      // Walkable harbor boardwalk + split seawalls with clean openings for Ocean Pier (-21.8..-17.2),
      // West Harbor Stairs (-25.9..-22.9), East Harbor Stairs (-15.7..-12.7), and Cove Slipway (-1.4..2.2)
      boxes.push(
        {
          id: 'harbor-dock',
          label: prop.label,
          minX: cx - hx,
          maxX: cx + hx,
          minY: 0,
          maxY: prop.topSurfaceY,
          minZ: cz - hz,
          maxZ: cz + hz,
          topSurfaceY: prop.topSurfaceY,
          stepUpTolerance: 0.44,
          kind: 'prop',
        },
        {
          id: 'harbor-quay-rail-west',
          label: 'Harbor Quayside Wall West',
          minX: -56.0,
          maxX: -25.9,
          minY: 0,
          maxY: 1.25,
          minZ: 21.1,
          maxZ: 22.4,
          kind: 'wall',
        },
        {
          id: 'harbor-quay-rail-pier-west',
          label: 'Harbor Quayside Wall Pier West',
          minX: -22.9,
          maxX: -21.7,
          minY: 0,
          maxY: 1.25,
          minZ: 21.1,
          maxZ: 22.4,
          kind: 'wall',
        },
        {
          id: 'harbor-quay-rail-pier-east',
          label: 'Harbor Quayside Wall Pier East',
          minX: -17.3,
          maxX: -15.7,
          minY: 0,
          maxY: 1.25,
          minZ: 21.1,
          maxZ: 22.4,
          kind: 'wall',
        },
        {
          id: 'harbor-quay-rail',
          label: 'Harbor Quayside Edge',
          minX: -12.7,
          maxX: -1.4,
          minY: 0,
          maxY: 1.25,
          minZ: 21.1,
          maxZ: 22.4,
          kind: 'wall',
        }
      );
      for (const exit of MAINLAND_HARBOR_EXITS) {
        if (exit.id === 'lighthouse-stairs-west') continue;
        ramps.push({
          id: exit.id,
          label: exit.label,
          axis: exit.axis,
          highX: exit.centerX + exit.halfX,
          lowX: exit.centerX - exit.halfX,
          centerX: exit.centerX,
          halfX: exit.halfX,
          highZ: exit.highCoord,
          lowZ: exit.lowCoord,
          highY: exit.highY,
          lowY: exit.lowY,
          centerZ: exit.centerZ,
          halfZ: exit.halfZ,
        });
      }
      GRAND_WORLD_HARBOR_BOLLARDS.forEach((bx, idx) => {
        cylinders.push({
          id: `harbor-bollard-${idx}`,
          label: 'Harbor Mooring Bollard',
          x: bx,
          z: 20.6,
          radius: 0.24,
          minY: 0,
          maxY: 0.85,
          kind: 'prop',
        });
      });
      continue;
    }

    if (prop.id === 'ocean-pier' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      const hx = prop.halfExtents.hx;
      const hz = prop.halfExtents.hz;
      boxes.push(
        {
          id: 'ocean-pier',
          label: prop.label,
          minX: cx - hx - 0.15,
          maxX: cx + hx + 0.15,
          minY: -0.9,
          maxY: prop.topSurfaceY,
          minZ: cz - hz,
          maxZ: cz + hz,
          topSurfaceY: prop.topSurfaceY,
          stepUpTolerance: 0.3,
          kind: 'pier',
        },
        {
          id: 'ocean-pier-rail-west',
          label: 'Ocean Pier Timber Railing',
          minX: cx - hx - 0.35,
          maxX: cx - hx + 0.05,
          minY: 0,
          maxY: 1.25,
          minZ: cz - hz,
          maxZ: 41.2,
          kind: 'wall',
        },
        {
          id: 'ocean-pier-rail-east',
          label: 'Ocean Pier Timber Railing',
          minX: cx + hx - 0.05,
          maxX: cx + hx + 0.35,
          minY: 0,
          maxY: 1.25,
          minZ: cz - hz,
          maxZ: 41.2,
          kind: 'wall',
        }
      );
      continue;
    }

    if (prop.id === 'lighthouse' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      // Walkable breakwater island deck + protective perimeter seawalls + solid striped lighthouse tower
      boxes.push(
        {
          id: 'lighthouse-deck',
          label: 'Lighthouse Breakwater Deck',
          minX: cx - 3.6,
          maxX: cx + 3.6,
          minY: -0.9,
          maxY: 0.28,
          minZ: 41.2,
          maxZ: 46.2,
          topSurfaceY: 0.28,
          stepUpTolerance: 0.3,
          kind: 'pier',
        },
        {
          id: 'lighthouse-rail-nw',
          label: 'Lighthouse Island Edge',
          minX: cx - 4.0,
          maxX: cx - 2.15,
          minY: 0,
          maxY: 1.3,
          minZ: 40.85,
          maxZ: 41.25,
          kind: 'wall',
        },
        {
          id: 'lighthouse-rail-ne',
          label: 'Lighthouse Island Edge',
          minX: cx + 2.15,
          maxX: cx + 4.0,
          minY: 0,
          maxY: 1.3,
          minZ: 40.85,
          maxZ: 41.25,
          kind: 'wall',
        },
        {
          id: 'lighthouse-rail-w-north',
          label: 'Lighthouse Island Edge',
          minX: cx - 4.0,
          maxX: cx - 3.55,
          minY: 0,
          maxY: 1.3,
          minZ: 41.2,
          maxZ: 42.55,
          kind: 'wall',
        },
        {
          id: 'lighthouse-rail-w-south',
          label: 'Lighthouse Island Edge',
          minX: cx - 4.0,
          maxX: cx - 3.55,
          minY: 0,
          maxY: 1.3,
          minZ: 44.85,
          maxZ: 46.5,
          kind: 'wall',
        },
        {
          id: 'lighthouse-rail-e',
          label: 'Lighthouse Island Edge',
          minX: cx + 3.55,
          maxX: cx + 4.0,
          minY: 0,
          maxY: 1.3,
          minZ: 41.2,
          maxZ: 46.5,
          kind: 'wall',
        },
        {
          id: 'lighthouse-rail-s',
          label: 'Lighthouse Island Edge',
          minX: cx - 4.0,
          maxX: cx + 4.0,
          minY: 0,
          maxY: 1.3,
          minZ: 46.15,
          maxZ: 46.6,
          kind: 'wall',
        },
        // Deep cove ocean barrier keeping cats safely inside shallow surf on Emerald Cove Beach
        {
          id: 'deep-ocean-barrier',
          label: 'Deep Emerald Cove Surf',
          minX: 1.6,
          maxX: 56.0,
          minY: -1.5,
          maxY: 1.2,
          minZ: 34.4,
          maxZ: 48.0,
          kind: 'wall',
        }
      );
      const lhExit = MAINLAND_HARBOR_EXITS.find((e) => e.id === 'lighthouse-stairs-west');
      if (lhExit) {
        ramps.push({
          id: lhExit.id,
          label: lhExit.label,
          axis: lhExit.axis,
          highX: lhExit.highCoord,
          lowX: lhExit.lowCoord,
          highY: lhExit.highY,
          lowY: lhExit.lowY,
          centerZ: lhExit.centerZ,
          halfZ: lhExit.halfZ,
        });
      }
      cylinders.push({
        id: 'lighthouse',
        label: prop.label,
        x: cx,
        z: cz,
        radius: 1.52,
        minY: 0.28,
        maxY: 8.6,
        kind: 'prop',
      });
      continue;
    }

    if (prop.id === 'mountain-trail' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      const baseH = prop.center.y;
      boxes.push({
        id: 'mountain-trail',
        label: prop.label,
        minX: cx - prop.halfExtents.hx,
        maxX: cx + prop.halfExtents.hx,
        minY: baseH - 0.3,
        maxY: prop.topSurfaceY,
        minZ: cz - prop.halfExtents.hz,
        maxZ: cz + prop.halfExtents.hz,
        topSurfaceY: prop.topSurfaceY,
        stepUpTolerance: 0.4,
        kind: 'pier',
      });
      continue;
    }

    if (prop.id === 'overlook' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      const baseH = prop.center.y;
      boxes.push({
        id: 'overlook',
        label: prop.label,
        minX: cx - prop.halfExtents.hx,
        maxX: cx + prop.halfExtents.hx,
        minY: baseH - 0.1,
        maxY: prop.topSurfaceY,
        minZ: cz - prop.halfExtents.hz,
        maxZ: cz + prop.halfExtents.hz,
        topSurfaceY: prop.topSurfaceY,
        stepUpTolerance: 0.35,
        kind: 'plinth',
      });
      [
        [-1.85, -1.85],
        [1.85, -1.85],
        [-1.85, 1.85],
        [1.85, 1.85],
      ].forEach(([ox, oz], idx) => {
        cylinders.push({
          id: `overlook-post-${idx}`,
          label: 'Summit Gazebo Pillar',
          x: cx + ox,
          z: cz + oz,
          radius: 0.2,
          minY: baseH,
          maxY: baseH + 3.1,
          kind: 'column',
        });
      });
      continue;
    }

    if (prop.id === 'market-stall' && loc.id === 'grand-world') {
      const cx = prop.center.x;
      const cz = prop.center.z;
      boxes.push({
        id: 'market-stall',
        label: prop.label,
        minX: cx - prop.halfExtents.hx,
        maxX: cx + prop.halfExtents.hx,
        minY: 0,
        maxY: 1.05,
        minZ: cz - 0.65,
        maxZ: cz + 0.65,
        topSurfaceY: 0.92,
        stepUpTolerance: 0.14,
        kind: 'furniture',
      });
      continue;
    }

    if (!prop.solidCollision) continue;

    // Cylindrical round props for smooth curved slide-around collision
    if (
      prop.id === 'fountain' ||
      prop.id === 'lantern' ||
      prop.id === 'postbox' ||
      prop.id === 'urn' ||
      prop.id === 'dome' ||
      prop.id === 'telescope' ||
      prop.id === 'star-lantern'
    ) {
      const radius = Math.max(prop.halfExtents.hx, prop.halfExtents.hz);
      cylinders.push({
        id: prop.id,
        label: prop.label,
        x: prop.center.x,
        z: prop.center.z,
        radius,
        minY: 0,
        maxY: prop.halfExtents.hy,
        topSurfaceY: prop.topSurfaceY > 0 ? prop.topSurfaceY : undefined,
        kind:
          prop.id === 'fountain'
            ? 'fountain'
            : prop.id === 'dome'
              ? 'dome'
              : prop.id === 'urn'
                ? 'urn'
                : prop.id === 'lantern' || prop.id === 'star-lantern'
                  ? 'lamp'
                  : 'prop',
      });
      if (prop.id === 'fountain') {
        cylinders.push({
          id: 'fountain-tier',
          label: 'Central Fountain Spire',
          x: prop.center.x,
          z: prop.center.z,
          radius: 0.92,
          minY: 0,
          maxY: 2.2,
          kind: 'fountain',
        });
      }
      continue;
    }

    if (prop.id === 'campfire' && loc.id === 'grand-world') {
      cylinders.push({
        id: prop.id,
        label: prop.label,
        x: prop.center.x,
        z: prop.center.z,
        radius: 0.92,
        minY: prop.center.y,
        maxY: prop.center.y + 0.9,
        kind: 'prop',
      });
      continue;
    }

    // Standard rectangular solid props (benches, buildings, crates, counters, waterfall, surfboard rack)
    const groundY = loc.id === 'grand-world' ? getGrandWorldTerrainHeight(prop.center.x, prop.center.z) : 0;
    boxes.push({
      id: prop.id,
      label: prop.label,
      minX: prop.center.x - prop.halfExtents.hx,
      maxX: prop.center.x + prop.halfExtents.hx,
      minY: groundY,
      maxY: groundY + prop.halfExtents.hy,
      minZ: prop.center.z - prop.halfExtents.hz,
      maxZ: prop.center.z + prop.halfExtents.hz,
      topSurfaceY: prop.topSurfaceY > groundY ? prop.topSurfaceY : undefined,
      stepUpTolerance: prop.topSurfaceY > groundY ? 0.14 : undefined,
      kind:
        prop.id === 'crate'
          ? 'crate'
          : prop.id.includes('bench') || prop.id === 'cafe-counter'
            ? 'furniture'
            : 'prop',
    });
  }

  // Add trunk cylinder colliders for every visible vinyl / cypress tree in the scene
  const treeSpec = LOCATION_TREE_POSITIONS[loc.id];
  if (treeSpec) {
    treeSpec.coords.forEach(([tx, tz], idx) => {
      const entity = createAnchoredCylinderEntity({
        id: `tree-${loc.id}-${idx}`,
        label: treeSpec.isCypress ? 'Cypress Tree' : 'Park Tree',
        x: tx,
        z: tz,
        radius: (treeSpec.isCypress ? 0.3 : 0.24) * treeSpec.scale,
        height: 2.8 * treeSpec.scale,
        terrainHeightAt: loc.id === 'grand-world' ? getGrandWorldTerrainHeight : undefined,
        minYPad: loc.id === 'grand-world' ? 0.35 : 0,
        kind: 'tree',
      });
      cylinders.push(entity.collider);
    });
    treeSpec.cypressCoords?.forEach(([tx, tz], idx) => {
      const entity = createAnchoredCylinderEntity({
        id: `cypress-${loc.id}-${idx}`,
        label: 'Cypress Tree',
        x: tx,
        z: tz,
        radius: 0.3 * treeSpec.scale,
        height: 2.8 * treeSpec.scale,
        terrainHeightAt: loc.id === 'grand-world' ? getGrandWorldTerrainHeight : undefined,
        minYPad: loc.id === 'grand-world' ? 0.35 : 0,
        kind: 'tree',
      });
      cylinders.push(entity.collider);
    });
  }

  // Grand Open World biome nature, beach umbrellas + loungers, and highland tent (anchored & collided 1:1)
  if (loc.id === 'grand-world') {
    GRAND_WORLD_PINE_TREES.forEach(([px, pz, sc], idx) => {
      const entity = createAnchoredCylinderEntity({
        id: `pine-grand-world-${idx}`,
        label: 'Alpine Pine Tree',
        x: px,
        z: pz,
        // Guards trunk + lower pine bough skirt cleanly at cat head height across slopes
        radius: Number((0.62 * sc).toFixed(3)),
        height: 4.1 * sc,
        terrainHeightAt: getGrandWorldTerrainHeight,
        minYPad: 0.65,
        kind: 'tree',
      });
      cylinders.push(entity.collider);
    });

    GRAND_WORLD_PALM_TREES.forEach(([px, pz, sc], idx) => {
      const entity = createAnchoredCylinderEntity({
        id: `palm-grand-world-${idx}`,
        label: 'Coastal Palm Tree',
        x: px,
        z: pz,
        radius: Number((0.24 * sc).toFixed(3)),
        height: 3.6 * sc,
        terrainHeightAt: getGrandWorldTerrainHeight,
        minYPad: 0.4,
        kind: 'tree',
      });
      cylinders.push(entity.collider);
    });

    GRAND_WORLD_BOULDERS.forEach(([bx, bz, sc], idx) => {
      const entity = createAnchoredCylinderEntity({
        id: `boulder-grand-world-${idx}`,
        label: 'Granite Boulder',
        x: bx,
        z: bz,
        radius: Number((0.66 * sc).toFixed(3)),
        height: 0.9 * sc,
        terrainHeightAt: getGrandWorldTerrainHeight,
        minYPad: 0.4,
        kind: 'prop',
      });
      cylinders.push(entity.collider);
    });

    GRAND_WORLD_BEACH_UMBRELLAS.forEach(([ux, uz], idx) => {
      const poleEntity = createAnchoredCylinderEntity({
        id: `beach-umbrella-${idx}`,
        label: 'Beach Umbrella Pole',
        x: ux,
        z: uz,
        radius: 0.22,
        height: 2.3,
        terrainHeightAt: getGrandWorldTerrainHeight,
        minYPad: 0.3,
        kind: 'prop',
      });
      cylinders.push(poleEntity.collider);

      const loungerEntity = createAnchoredBoxEntity({
        id: `beach-lounger-${idx}`,
        label: 'Beach Lounger',
        x: ux + 0.95,
        z: uz + 0.1,
        halfX: 0.56,
        halfZ: 0.92,
        height: 0.26,
        terrainHeightAt: getGrandWorldTerrainHeight,
        minYPad: 0.35,
        walkableTop: true,
        stepUpTolerance: 0.16,
        kind: 'furniture',
      });
      boxes.push(loungerEntity.collider);
    });

    const tentEntity = createAnchoredCylinderEntity({
      id: GRAND_WORLD_CAMPFIRE_TENT.id,
      label: GRAND_WORLD_CAMPFIRE_TENT.label,
      x: GRAND_WORLD_CAMPFIRE_TENT.x,
      z: GRAND_WORLD_CAMPFIRE_TENT.z,
      radius: GRAND_WORLD_CAMPFIRE_TENT.radius,
      height: GRAND_WORLD_CAMPFIRE_TENT.height,
      terrainHeightAt: getGrandWorldTerrainHeight,
      sinkOffset: GRAND_WORLD_CAMPFIRE_TENT.sinkOffset,
      minYPad: 0.45,
      kind: 'prop',
    });
    cylinders.push(tentEntity.collider);

    MEOWLAND_CHEST_SPAWNS.forEach((chest) => {
      const chestEntity = createAnchoredBoxEntity({
        id: chest.id,
        label: chest.label,
        x: chest.pos.x,
        z: chest.pos.z,
        halfX: 0.42,
        halfZ: 0.34,
        height: 0.62,
        terrainHeightAt: getGrandWorldTerrainHeight,
        minYPad: 0.4,
        walkableTop: false,
        kind: 'prop',
      });
      boxes.push(chestEntity.collider);
    });

    MEOWLAND_MAINLAND_TRIAL_SHRINES.forEach((shrine) => {
      const shrineEntity = createAnchoredCylinderEntity({
        id: `shrine-${shrine.id}`,
        label: shrine.label,
        x: shrine.pos.x,
        z: shrine.pos.z,
        radius: 0.85,
        height: 2.4,
        terrainHeightAt: getGrandWorldTerrainHeight,
        sinkOffset: 0.14,
        minYPad: 0.45,
        kind: 'prop',
      });
      cylinders.push(shrineEntity.collider);
    });
  }

  return {
    locationId: loc.id,
    bounds: {
      minX: loc.bounds.minX,
      maxX: loc.bounds.maxX,
      minZ: loc.bounds.minZ,
      maxZ: loc.bounds.maxZ,
      margin: 0.45,
    },
    cylinders,
    boxes,
    ramps,
    portals,
    terrainHeightAt: loc.id === 'grand-world' ? getGrandWorldTerrainHeight : undefined,
    waterLevel: loc.id === 'grand-world' ? GRAND_WORLD_WATER_LEVEL : undefined,
  };
}

const LOCATION_PHYSICS_LAYOUTS: Record<TownLocationId, WorldPhysicsLayout> = [
  GRAND_WORLD_SPEC,
  ...TOWN_LOCATIONS,
].reduce(
  (acc, loc) => {
    acc[loc.id] = buildLocationPhysicsLayout(loc);
    return acc;
  },
  {} as Record<TownLocationId, WorldPhysicsLayout>
);

export function getLocationPhysicsLayout(locationId: TownLocationId): WorldPhysicsLayout {
  return LOCATION_PHYSICS_LAYOUTS[locationId] ?? LOCATION_PHYSICS_LAYOUTS.plaza;
}

export function getLocationSpec(locationId: TownLocationId): TownLocationSpec {
  if (locationId === 'grand-world') return GRAND_WORLD_SPEC;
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
  const cx = Math.max(bounds.minX + margin, Math.min(bounds.maxX - margin, pos.x));
  const cz = Math.max(bounds.minZ + margin, Math.min(bounds.maxZ - margin, pos.z));
  const floorY = locationId === 'grand-world' ? getGrandWorldTerrainHeight(cx, cz) : 0;
  return {
    x: cx,
    y: Math.max(floorY, pos.y),
    z: cz,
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
  const layout = getLocationPhysicsLayout(locationId);
  return resolveSupportSurface(pos, layout).y;
}

export function resolveLocationObstaclePush(
  pos: Vec3Town,
  locationId: TownLocationId,
  catRadius = 0.42
): Vec3Town {
  const layout = getLocationPhysicsLayout(locationId);
  const res = resolveCatWorldCollisions(pos, layout, { catRadius });
  return { x: res.x, y: res.y, z: res.z };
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
