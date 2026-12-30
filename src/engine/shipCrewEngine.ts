/**
 * Pure, zero-DOM, zero-allocation deck-local navigation, collision, and role
 * animation engine for ALL non-cockpit Meowland ship crews:
 *   - `brig` (merchant & harbor schooners)
 *   - `caravel` (pirate ships & captain flagships)
 *   - `skiff` (coastal harbor fishing boats)
 *   - `derelict` (drifting wreck with castaway lookout cat waving lantern)
 *   - `ferry` (non-cockpit background ferry variant)
 *
 * All coordinates are expressed in the ship's local frame (scale = 1 before
 * the ship handle's uniform scale), matching `customShipsBuilder.ts` verbatim.
 *
 * Every crew member is strictly a non-player world NPC (`isNpc: true`).
 * The player cockpit passenger ferry keeps its dedicated `ferryCrewEngine.ts`.
 */

export type ShipCrewArchetype = 'brig' | 'caravel' | 'skiff' | 'derelict' | 'ferry';

export type ShipCrewRole =
  | 'captain'
  | 'helmsman'
  | 'navigator'
  | 'lookout'
  | 'fisher'
  | 'deckhand'
  | 'castaway';

export type ShipCrewAction =
  | 'steer-helm'
  | 'fish-over-rail'
  | 'read-chart'
  | 'lookout-spyglass'
  | 'swab-deck'
  | 'yawn'
  | 'yarn-play'
  | 'wave-lantern';

export type ShipCrewHatStyle =
  | 'captain'
  | 'tricorne'
  | 'bandana'
  | 'sailor'
  | 'sunhat'
  | 'castaway';

export interface ShipDeckBoxObstacle {
  readonly kind: 'box';
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface ShipDeckCylinderObstacle {
  readonly kind: 'cylinder';
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export type ShipDeckObstacle = ShipDeckBoxObstacle | ShipDeckCylinderObstacle;

export interface ShipCrewZoneSpec {
  readonly id: string;
  readonly deckY: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly halfBeamAtZ: (z: number) => number;
  readonly obstacles: readonly ShipDeckObstacle[];
}

export interface ShipCrewWaypoint {
  readonly x: number;
  readonly z: number;
  readonly faceYaw: number;
  readonly action: ShipCrewAction;
  readonly dwellSec: number;
  readonly walkSpeed: number;
}

export interface ShipCrewMemberSpec {
  readonly id: string;
  readonly name: string;
  readonly isNpc: true;
  readonly archetype: ShipCrewArchetype;
  readonly role: ShipCrewRole;
  readonly zoneId: string;
  readonly deckY: number;
  readonly scale: number;
  readonly furHex: number;
  readonly patchHex: number;
  readonly shirtHex: number;
  readonly accentHex: number;
  readonly hatStyle: ShipCrewHatStyle;
  readonly hatHex: number;
  readonly phase: number;
  readonly radius: number;
  readonly waypoints: readonly ShipCrewWaypoint[];
}

export interface ShipCrewMemberState {
  readonly spec: ShipCrewMemberSpec;
  x: number;
  y: number;
  z: number;
  yaw: number;
  waypointIdx: number;
  phase: 'dwell' | 'walk';
  dwellTimer: number;
  actionTime: number;
  walkCycle: number;
  activeAction: ShipCrewAction;
  bobPhase: number;
  headYaw: number;
  headPitch: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  bodyPitch: number;
  bodyRoll: number;
  tailWag: number;
  earTwist: number;
  eyeOpen: number;
  stepBob: number;
  rodVisible: boolean;
  rodDip: number;
  mapVisible: boolean;
  spyglassVisible: boolean;
  mopVisible: boolean;
  yarnVisible: boolean;
  yarnOffset: number;
  lanternVisible: boolean;
  lanternSwing: number;
}

export const SHIP_CREW_MIN_SPACING = 0.42;

/** Deck geometry constants synced verbatim to `customShipsBuilder.ts`. */
export const SHIP_DECK_HEIGHTS = {
  ferryMain: 0.59,
  brigMain: 1.0,
  brigQuarter: 2.22,
  caravelMain: 1.12,
  caravelCastle: 2.91,
  skiffMain: 0.48,
} as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

/** Tapered inner walkable half-beam helpers matching `createTaperedHullGeo`. */
function brigMainHalfBeam(z: number): number {
  if (z <= -0.8) return 1.1;
  if (z <= 1.2) return 1.12;
  if (z <= 2.4) return lerp(1.12, 0.84, (z - 1.2) / 1.2);
  if (z <= 3.0) return lerp(0.84, 0.46, (z - 2.4) / 0.6);
  return 0.42;
}

function brigQuarterHalfBeam(z: number): number {
  return z >= -3.1 && z <= -1.2 ? 1.02 : 0.92;
}

function caravelMainHalfBeam(z: number): number {
  if (z <= -0.6) return 1.16;
  if (z <= 1.4) return 1.18;
  if (z <= 2.65) return lerp(1.18, 0.88, (z - 1.4) / 1.25);
  if (z <= 3.25) return lerp(0.88, 0.48, (z - 2.65) / 0.6);
  return 0.44;
}

function caravelCastleHalfBeam(z: number): number {
  return z >= -3.35 && z <= -1.25 ? 1.14 : 1.0;
}

function skiffHalfBeam(z: number): number {
  if (z <= -1.05) return 0.5;
  if (z <= 0.35) return 0.54;
  if (z <= 1.25) return lerp(0.54, 0.36, (z - 0.35) / 0.9);
  return 0.3;
}

function ferrySimpleHalfBeam(z: number): number {
  if (z <= 0.28) return 0.72;
  if (z <= 1.1) return lerp(0.72, 0.56, (z - 0.28) / 0.82);
  return 0.42;
}

export const SHIP_DECK_ZONES: Readonly<Record<string, ShipCrewZoneSpec>> = {
  'brig-quarter': {
    id: 'brig-quarter',
    deckY: SHIP_DECK_HEIGHTS.brigQuarter,
    minZ: -3.02,
    maxZ: -1.42,
    halfBeamAtZ: brigQuarterHalfBeam,
    obstacles: [
      { kind: 'cylinder', id: 'helm-wheel', x: 0, z: -1.35, radius: 0.28 },
    ],
  },
  'brig-main': {
    id: 'brig-main',
    deckY: SHIP_DECK_HEIGHTS.brigMain,
    minZ: -0.92,
    maxZ: 2.75,
    halfBeamAtZ: brigMainHalfBeam,
    obstacles: [
      { kind: 'cylinder', id: 'main-mast', x: 0, z: 0.05, radius: 0.22 },
      { kind: 'cylinder', id: 'fore-mast', x: 0, z: 2.15, radius: 0.2 },
      { kind: 'box', id: 'crate-port', minX: -1.0, maxX: -0.24, minZ: 0.57, maxZ: 1.33 },
      { kind: 'box', id: 'crate-stbd', minX: 0.27, maxX: 0.89, minZ: 0.54, maxZ: 1.16 },
      { kind: 'cylinder', id: 'barrel-stbd', x: 0.65, z: -0.45, radius: 0.32 },
    ],
  },
  'caravel-castle': {
    id: 'caravel-castle',
    deckY: SHIP_DECK_HEIGHTS.caravelCastle,
    minZ: -3.22,
    maxZ: -1.42,
    halfBeamAtZ: caravelCastleHalfBeam,
    obstacles: [
      { kind: 'cylinder', id: 'helm-wheel', x: 0, z: -1.55, radius: 0.28 },
    ],
  },
  'caravel-main': {
    id: 'caravel-main',
    deckY: SHIP_DECK_HEIGHTS.caravelMain,
    minZ: -0.9,
    maxZ: 2.96,
    halfBeamAtZ: caravelMainHalfBeam,
    obstacles: [
      { kind: 'cylinder', id: 'main-mast', x: 0, z: 0.05, radius: 0.24 },
      { kind: 'cylinder', id: 'fore-mast', x: 0, z: 2.4, radius: 0.21 },
    ],
  },
  'skiff-main': {
    id: 'skiff-main',
    deckY: SHIP_DECK_HEIGHTS.skiffMain,
    minZ: -1.25,
    maxZ: 0.92,
    halfBeamAtZ: skiffHalfBeam,
    obstacles: [
      { kind: 'cylinder', id: 'skiff-mast', x: 0, z: 0.38, radius: 0.14 },
      { kind: 'cylinder', id: 'skiff-basket', x: 0.32, z: 0.95, radius: 0.28 },
    ],
  },
  'derelict-quarter': {
    id: 'derelict-quarter',
    deckY: SHIP_DECK_HEIGHTS.brigQuarter,
    minZ: -3.02,
    maxZ: -1.55,
    halfBeamAtZ: brigQuarterHalfBeam,
    obstacles: [],
  },
  'ferry-simple': {
    id: 'ferry-simple',
    deckY: SHIP_DECK_HEIGHTS.ferryMain,
    minZ: -0.62,
    maxZ: 1.32,
    halfBeamAtZ: ferrySimpleHalfBeam,
    obstacles: [
      { kind: 'cylinder', id: 'ferry-helm', x: 0, z: 0.36, radius: 0.2 },
      { kind: 'cylinder', id: 'ferry-mast', x: 0, z: 0.65, radius: 0.16 },
    ],
  },
};

export function getShipCrewZone(zoneId: string): ShipCrewZoneSpec {
  return SHIP_DECK_ZONES[zoneId] ?? SHIP_DECK_ZONES['brig-main'];
}

const BRIG_CREW_ROSTER: readonly ShipCrewMemberSpec[] = [
  {
    id: 'brig-helmsman',
    name: 'Skipper Ginger',
    isNpc: true,
    archetype: 'brig',
    role: 'helmsman',
    zoneId: 'brig-quarter',
    deckY: SHIP_DECK_HEIGHTS.brigQuarter,
    scale: 1.12,
    furHex: 0xf59e0b,
    patchHex: 0xd97706,
    shirtHex: 0x0369a1,
    accentHex: 0xfef08a,
    hatStyle: 'captain',
    hatHex: 0x0f172a,
    phase: 0.2,
    radius: 0.17,
    waypoints: [
      { x: 0, z: -1.85, faceYaw: 0, action: 'steer-helm', dwellSec: 6.5, walkSpeed: 0.48 },
      { x: -0.58, z: -2.05, faceYaw: -0.3, action: 'lookout-spyglass', dwellSec: 4.5, walkSpeed: 0.46 },
      { x: 0.54, z: -2.02, faceYaw: 0.25, action: 'read-chart', dwellSec: 4.8, walkSpeed: 0.46 },
    ],
  },
  {
    id: 'brig-navigator',
    name: 'Mate Cream',
    isNpc: true,
    archetype: 'brig',
    role: 'navigator',
    zoneId: 'brig-main',
    deckY: SHIP_DECK_HEIGHTS.brigMain,
    scale: 0.96,
    furHex: 0xf8fafc,
    patchHex: 0x94a3b8,
    shirtHex: 0x0f766e,
    accentHex: 0xfbbf24,
    hatStyle: 'bandana',
    hatHex: 0x0284c7,
    phase: 1.9,
    radius: 0.15,
    waypoints: [
      { x: -0.68, z: 1.88, faceYaw: -0.35, action: 'lookout-spyglass', dwellSec: 5.0, walkSpeed: 0.46 },
      { x: -0.74, z: -0.18, faceYaw: -Math.PI * 0.48, action: 'fish-over-rail', dwellSec: 5.6, walkSpeed: 0.46 },
      { x: -0.52, z: -0.68, faceYaw: 0.4, action: 'yawn', dwellSec: 3.4, walkSpeed: 0.44 },
    ],
  },
  {
    id: 'brig-deckhand',
    name: 'Swabbie Pepper',
    isNpc: true,
    archetype: 'brig',
    role: 'deckhand',
    zoneId: 'brig-main',
    deckY: SHIP_DECK_HEIGHTS.brigMain,
    scale: 0.88,
    furHex: 0x9ca3af,
    patchHex: 0x4b5563,
    shirtHex: 0xf97316,
    accentHex: 0xffffff,
    hatStyle: 'sailor',
    hatHex: 0xf8fafc,
    phase: 3.4,
    radius: 0.145,
    waypoints: [
      { x: 0.72, z: 1.66, faceYaw: 0.45, action: 'swab-deck', dwellSec: 4.8, walkSpeed: 0.5 },
      { x: 0.62, z: 2.34, faceYaw: 0.25, action: 'yarn-play', dwellSec: 4.2, walkSpeed: 0.5 },
      { x: 0.78, z: 0.15, faceYaw: Math.PI * 0.48, action: 'read-chart', dwellSec: 4.4, walkSpeed: 0.46 },
    ],
  },
];

const CARAVEL_CREW_ROSTER: readonly ShipCrewMemberSpec[] = [
  {
    id: 'caravel-captain',
    name: 'Cap’n Obsidian',
    isNpc: true,
    archetype: 'caravel',
    role: 'captain',
    zoneId: 'caravel-castle',
    deckY: SHIP_DECK_HEIGHTS.caravelCastle,
    scale: 1.24,
    furHex: 0x334155,
    patchHex: 0x0f172a,
    shirtHex: 0x4c1d95,
    accentHex: 0xfbbf24,
    hatStyle: 'tricorne',
    hatHex: 0x1e1b4b,
    phase: 0.1,
    radius: 0.18,
    waypoints: [
      { x: 0, z: -2.06, faceYaw: 0, action: 'steer-helm', dwellSec: 6.2, walkSpeed: 0.46 },
      { x: -0.68, z: -2.32, faceYaw: -0.35, action: 'lookout-spyglass', dwellSec: 4.6, walkSpeed: 0.45 },
      { x: 0.66, z: -2.26, faceYaw: 0.4, action: 'yawn', dwellSec: 3.6, walkSpeed: 0.45 },
    ],
  },
  {
    id: 'caravel-lookout',
    name: 'Bosun Ember',
    isNpc: true,
    archetype: 'caravel',
    role: 'lookout',
    zoneId: 'caravel-main',
    deckY: SHIP_DECK_HEIGHTS.caravelMain,
    scale: 1.0,
    furHex: 0xf97316,
    patchHex: 0xc2410c,
    shirtHex: 0x7f1d1d,
    accentHex: 0xfde68a,
    hatStyle: 'bandana',
    hatHex: 0xe11d48,
    phase: 1.5,
    radius: 0.155,
    waypoints: [
      { x: 0.72, z: 1.82, faceYaw: Math.PI * 0.42, action: 'lookout-spyglass', dwellSec: 5.0, walkSpeed: 0.5 },
      { x: 0.66, z: 0.92, faceYaw: Math.PI * 0.5, action: 'fish-over-rail', dwellSec: 5.4, walkSpeed: 0.48 },
      { x: 0.76, z: -0.25, faceYaw: Math.PI * 0.45, action: 'read-chart', dwellSec: 4.4, walkSpeed: 0.48 },
    ],
  },
  {
    id: 'caravel-swab',
    name: 'Rigger Slate',
    isNpc: true,
    archetype: 'caravel',
    role: 'deckhand',
    zoneId: 'caravel-main',
    deckY: SHIP_DECK_HEIGHTS.caravelMain,
    scale: 0.92,
    furHex: 0x64748b,
    patchHex: 0x334155,
    shirtHex: 0x991b1b,
    accentHex: 0xf8fafc,
    hatStyle: 'bandana',
    hatHex: 0x1e293b,
    phase: 2.8,
    radius: 0.15,
    waypoints: [
      { x: -0.74, z: 1.32, faceYaw: -0.65, action: 'swab-deck', dwellSec: 5.2, walkSpeed: 0.5 },
      { x: -0.72, z: -0.18, faceYaw: -Math.PI * 0.48, action: 'yarn-play', dwellSec: 4.4, walkSpeed: 0.48 },
      { x: -0.58, z: 2.02, faceYaw: -0.3, action: 'wave-lantern', dwellSec: 4.2, walkSpeed: 0.48 },
    ],
  },
  {
    id: 'caravel-quarter-mate',
    name: 'Gunner Biscuit',
    isNpc: true,
    archetype: 'caravel',
    role: 'navigator',
    zoneId: 'caravel-castle',
    deckY: SHIP_DECK_HEIGHTS.caravelCastle,
    scale: 0.94,
    furHex: 0xfef3c7,
    patchHex: 0xd97706,
    shirtHex: 0x312e81,
    accentHex: 0xf59e0b,
    hatStyle: 'sailor',
    hatHex: 0x334155,
    phase: 4.1,
    radius: 0.15,
    waypoints: [
      { x: 0.72, z: -2.86, faceYaw: 0.5, action: 'read-chart', dwellSec: 5.2, walkSpeed: 0.42 },
      { x: -0.7, z: -2.86, faceYaw: -0.55, action: 'wave-lantern', dwellSec: 4.6, walkSpeed: 0.42 },
    ],
  },
];

const SKIFF_CREW_ROSTER: readonly ShipCrewMemberSpec[] = [
  {
    id: 'skiff-fisher',
    name: 'Angler Marmalade',
    isNpc: true,
    archetype: 'skiff',
    role: 'fisher',
    zoneId: 'skiff-main',
    deckY: SHIP_DECK_HEIGHTS.skiffMain,
    scale: 0.94,
    furHex: 0xf97316,
    patchHex: 0xfef3c7,
    shirtHex: 0x0f766e,
    accentHex: 0xfbbf24,
    hatStyle: 'sunhat',
    hatHex: 0xfde68a,
    phase: 0.9,
    radius: 0.14,
    waypoints: [
      { x: -0.26, z: -0.76, faceYaw: -Math.PI * 0.45, action: 'fish-over-rail', dwellSec: 6.4, walkSpeed: 0.34 },
      { x: 0.24, z: -0.76, faceYaw: Math.PI * 0.42, action: 'read-chart', dwellSec: 4.2, walkSpeed: 0.34 },
      { x: -0.24, z: -0.52, faceYaw: -0.2, action: 'yawn', dwellSec: 3.2, walkSpeed: 0.32 },
    ],
  },
];

const DERELICT_CREW_ROSTER: readonly ShipCrewMemberSpec[] = [
  {
    id: 'derelict-castaway',
    name: 'Castaway Fog',
    isNpc: true,
    archetype: 'derelict',
    role: 'castaway',
    zoneId: 'derelict-quarter',
    deckY: SHIP_DECK_HEIGHTS.brigQuarter,
    scale: 1.04,
    furHex: 0xcbd5e1,
    patchHex: 0x64748b,
    shirtHex: 0x475569,
    accentHex: 0xfef08a,
    hatStyle: 'castaway',
    hatHex: 0x92400e,
    phase: 0.6,
    radius: 0.16,
    waypoints: [
      { x: -0.35, z: -2.18, faceYaw: 0.2, action: 'wave-lantern', dwellSec: 6.0, walkSpeed: 0.38 },
      { x: 0.45, z: -2.26, faceYaw: -0.35, action: 'lookout-spyglass', dwellSec: 5.0, walkSpeed: 0.38 },
    ],
  },
];

const FERRY_SIMPLE_ROSTER: readonly ShipCrewMemberSpec[] = [
  {
    id: 'ferry-skipper',
    name: 'Skipper Mint',
    isNpc: true,
    archetype: 'ferry',
    role: 'helmsman',
    zoneId: 'ferry-simple',
    deckY: SHIP_DECK_HEIGHTS.ferryMain,
    scale: 1.02,
    furHex: 0xf59e0b,
    patchHex: 0xfef3c7,
    shirtHex: 0x0284c7,
    accentHex: 0xfef08a,
    hatStyle: 'sailor',
    hatHex: 0xf8fafc,
    phase: 0.4,
    radius: 0.15,
    waypoints: [
      { x: -0.44, z: -0.18, faceYaw: -0.15, action: 'read-chart', dwellSec: 5.0, walkSpeed: 0.38 },
      { x: 0.44, z: -0.12, faceYaw: Math.PI * 0.45, action: 'fish-over-rail', dwellSec: 5.4, walkSpeed: 0.38 },
    ],
  },
];

export function getShipCrewRoster(archetype: ShipCrewArchetype): readonly ShipCrewMemberSpec[] {
  switch (archetype) {
    case 'brig':
      return BRIG_CREW_ROSTER;
    case 'caravel':
      return CARAVEL_CREW_ROSTER;
    case 'skiff':
      return SKIFF_CREW_ROSTER;
    case 'derelict':
      return DERELICT_CREW_ROSTER;
    case 'ferry':
      return FERRY_SIMPLE_ROSTER;
  }
}

export function isPointInsideShipDeck(
  zone: ShipCrewZoneSpec,
  x: number,
  z: number,
  radius: number
): boolean {
  if (z < zone.minZ + radius || z > zone.maxZ - radius) return false;
  const maxX = Math.max(0.08, zone.halfBeamAtZ(z) - radius);
  if (Math.abs(x) > maxX) return false;

  for (let i = 0; i < zone.obstacles.length; i++) {
    const obs = zone.obstacles[i];
    if (obs.kind === 'cylinder') {
      const dx = x - obs.x;
      const dz = z - obs.z;
      const minD = obs.radius + radius;
      if (dx * dx + dz * dz < minD * minD) return false;
    } else {
      const cx = clamp(x, obs.minX, obs.maxX);
      const cz = clamp(z, obs.minZ, obs.maxZ);
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz < radius * radius) return false;
    }
  }
  return true;
}

export function clampPointToShipDeck(
  zone: ShipCrewZoneSpec,
  x: number,
  z: number,
  radius: number,
  out: { x: number; z: number }
): void {
  let px = x;
  let pz = clamp(z, zone.minZ + radius, zone.maxZ - radius);

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < zone.obstacles.length; i++) {
      const obs = zone.obstacles[i];
      if (obs.kind === 'cylinder') {
        const dx = px - obs.x;
        const dz = pz - obs.z;
        const dSq = dx * dx + dz * dz;
        const minD = obs.radius + radius;
        if (dSq < minD * minD) {
          if (dSq > 1e-8) {
            const d = Math.sqrt(dSq);
            px = obs.x + (dx / d) * minD;
            pz = obs.z + (dz / d) * minD;
          } else {
            px = obs.x + minD;
          }
        }
      } else {
        const cx = clamp(px, obs.minX, obs.maxX);
        const cz = clamp(pz, obs.minZ, obs.maxZ);
        const dx = px - cx;
        const dz = pz - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < radius * radius) {
          if (dSq > 1e-8) {
            const d = Math.sqrt(dSq);
            px += (dx / d) * (radius - d);
            pz += (dz / d) * (radius - d);
          } else {
            const dl = Math.abs(px - obs.minX);
            const dr = Math.abs(obs.maxX - px);
            px = dl < dr ? obs.minX - radius : obs.maxX + radius;
          }
        }
      }
    }
    pz = clamp(pz, zone.minZ + radius, zone.maxZ - radius);
    const maxX = Math.max(0.08, zone.halfBeamAtZ(pz) - radius);
    px = clamp(px, -maxX, maxX);
  }

  out.x = px;
  out.z = pz;
}

export function createShipCrewStates(archetype: ShipCrewArchetype): ShipCrewMemberState[] {
  const roster = getShipCrewRoster(archetype);
  return roster.map((spec) => {
    const wp = spec.waypoints[0];
    return {
      spec,
      x: wp.x,
      y: spec.deckY,
      z: wp.z,
      yaw: wp.faceYaw,
      waypointIdx: 0,
      phase: 'dwell',
      dwellTimer: wp.dwellSec * (0.4 + ((spec.phase * 0.27) % 0.5)),
      actionTime: spec.phase,
      walkCycle: 0,
      activeAction: wp.action,
      bobPhase: spec.phase,
      headYaw: 0,
      headPitch: 0,
      leftArmX: 0,
      leftArmZ: 0.14,
      rightArmX: 0,
      rightArmZ: -0.14,
      bodyPitch: 0,
      bodyRoll: 0,
      tailWag: 0,
      earTwist: 0,
      eyeOpen: 1,
      stepBob: 0,
      rodVisible: wp.action === 'fish-over-rail',
      rodDip: 0,
      mapVisible: wp.action === 'read-chart',
      spyglassVisible: wp.action === 'lookout-spyglass',
      mopVisible: wp.action === 'swab-deck',
      yarnVisible: wp.action === 'yarn-play',
      yarnOffset: 0,
      lanternVisible: wp.action === 'wave-lantern',
      lanternSwing: 0,
    };
  });
}

const _tmpClamp = { x: 0, z: 0 };

function applyCrewPose(member: ShipCrewMemberState, elapsed: number, reducedMotion: boolean): void {
  const t = member.actionTime;
  const p = member.spec.phase;

  member.headYaw = 0;
  member.headPitch = 0;
  member.leftArmX = 0;
  member.leftArmZ = 0.14;
  member.rightArmX = 0;
  member.rightArmZ = -0.14;
  member.bodyPitch = 0;
  member.bodyRoll = 0;
  member.stepBob = 0;
  member.tailWag = 0;
  member.earTwist = 0;
  member.eyeOpen = 1;
  member.rodVisible = false;
  member.rodDip = 0;
  member.mapVisible = false;
  member.spyglassVisible = false;
  member.mopVisible = false;
  member.yarnVisible = false;
  member.yarnOffset = 0;
  member.lanternVisible = false;
  member.lanternSwing = 0;

  if (reducedMotion) {
    member.rodVisible = member.activeAction === 'fish-over-rail';
    member.mapVisible = member.activeAction === 'read-chart';
    member.spyglassVisible = member.activeAction === 'lookout-spyglass';
    member.mopVisible = member.activeAction === 'swab-deck';
    member.yarnVisible = member.activeAction === 'yarn-play';
    member.lanternVisible = member.activeAction === 'wave-lantern';
    return;
  }

  // Natural blinking
  const blinkPhase = (elapsed * 0.34 + p * 0.71) % 3.6;
  if (blinkPhase > 3.42 && blinkPhase < 3.55) {
    member.eyeOpen = 0.14;
  }

  if (member.phase === 'walk') {
    const wc = member.walkCycle;
    member.stepBob = Math.abs(Math.sin(wc)) * 0.022;
    member.bodyRoll = Math.sin(wc) * 0.055;
    member.leftArmX = Math.sin(wc) * 0.42;
    member.rightArmX = -Math.sin(wc) * 0.42;
    member.headYaw = Math.sin(wc * 0.5) * 0.14;
    member.tailWag = Math.sin(wc * 1.15) * 0.32;
    return;
  }

  switch (member.activeAction) {
    case 'steer-helm':
      member.leftArmX = -0.78 + Math.sin(t * 1.45) * 0.18;
      member.rightArmX = -0.78 - Math.sin(t * 1.45) * 0.18;
      member.leftArmZ = -0.18;
      member.rightArmZ = 0.18;
      member.bodyRoll = Math.sin(t * 1.45) * 0.06;
      member.headYaw = Math.sin(t * 0.75 + p) * 0.38;
      member.headPitch = -0.05 + Math.sin(t * 1.1) * 0.04;
      member.tailWag = Math.sin(t * 2.2) * 0.25;
      break;
    case 'fish-over-rail':
      member.rodVisible = true;
      member.rodDip = Math.sin(t * 2.1 + p) * 0.12 + Math.max(0, Math.sin(t * 0.65)) * 0.16;
      member.rightArmX = -0.85 - member.rodDip * 0.6;
      member.leftArmX = -0.6;
      member.bodyPitch = 0.12 + member.rodDip * 0.18;
      member.headPitch = 0.18;
      member.headYaw = Math.sin(t * 0.8 + p) * 0.18;
      member.tailWag = Math.sin(t * 2.8 + p) * 0.3;
      break;
    case 'read-chart':
      member.mapVisible = true;
      member.leftArmX = -0.95;
      member.rightArmX = -0.95;
      member.leftArmZ = -0.22;
      member.rightArmZ = 0.22;
      member.headPitch = 0.28 + Math.sin(t * 1.35) * 0.06;
      member.headYaw = Math.sin(t * 1.1 + p) * 0.24;
      member.tailWag = Math.sin(t * 1.5) * 0.18;
      break;
    case 'lookout-spyglass':
      member.spyglassVisible = true;
      member.rightArmX = -1.28;
      member.rightArmZ = 0.16;
      member.leftArmX = -0.3;
      member.headYaw = Math.sin(t * 0.7 + p) * 0.52;
      member.headPitch = -0.1 + Math.sin(t * 1.05) * 0.06;
      member.bodyRoll = Math.sin(t * 0.7 + p) * 0.05;
      member.tailWag = Math.sin(t * 2.1) * 0.22;
      break;
    case 'swab-deck': {
      const sw = Math.sin(t * 3.1 + p);
      member.mopVisible = true;
      member.leftArmX = -0.82 + sw * 0.24;
      member.rightArmX = -0.82 - sw * 0.24;
      member.bodyPitch = 0.18;
      member.bodyRoll = sw * 0.08;
      member.headYaw = sw * 0.22;
      member.headPitch = 0.2;
      member.tailWag = -sw * 0.32;
      break;
    }
    case 'yawn': {
      const yw = Math.sin(t * 1.6);
      member.leftArmX = -1.65 + yw * 0.2;
      member.rightArmX = -1.65 + yw * 0.2;
      member.leftArmZ = 0.35;
      member.rightArmZ = -0.35;
      member.headPitch = -0.26 - Math.max(0, yw) * 0.16;
      member.earTwist = 0.22;
      member.eyeOpen = yw > 0.2 ? 0.18 : 0.85;
      member.tailWag = Math.sin(t * 1.2) * 0.14;
      break;
    }
    case 'yarn-play': {
      const bat = Math.sin(t * 4.2 + p);
      member.yarnVisible = true;
      member.yarnOffset = bat * 0.14;
      member.rightArmX = -0.92 + Math.max(0, bat) * -0.45;
      member.leftArmX = -0.8 + Math.max(0, -bat) * -0.4;
      member.bodyPitch = 0.18;
      member.headPitch = 0.24;
      member.headYaw = bat * 0.22;
      member.tailWag = Math.sin(t * 5.0 + p) * 0.42;
      member.stepBob = Math.abs(bat) * 0.025;
      break;
    }
    case 'wave-lantern': {
      const wv = Math.sin(t * 2.9 + p);
      member.lanternVisible = true;
      member.lanternSwing = wv * 0.34;
      member.rightArmX = -1.35 + wv * 0.22;
      member.rightArmZ = -0.28 + wv * 0.14;
      member.leftArmX = -0.25;
      member.headYaw = Math.sin(t * 0.9 + p) * 0.34;
      member.headPitch = -0.06;
      member.tailWag = wv * 0.28;
      break;
    }
  }
}

/**
 * Advances all crew NPCs on a single ship deterministically in zero allocations.
 */
export function stepShipCrew(
  states: ShipCrewMemberState[],
  dt: number,
  elapsed: number,
  reducedMotion: boolean
): void {
  const safeDt = Math.max(0, Math.min(0.1, dt));

  for (let i = 0; i < states.length; i++) {
    const m = states[i];
    const zone = getShipCrewZone(m.spec.zoneId);

    if (reducedMotion || safeDt === 0) {
      const wp = m.spec.waypoints[0];
      m.x = wp.x;
      m.y = m.spec.deckY;
      m.z = wp.z;
      m.yaw = wp.faceYaw;
      m.phase = 'dwell';
      m.activeAction = wp.action;
      applyCrewPose(m, elapsed, true);
      continue;
    }

    m.actionTime += safeDt;

    if (m.phase === 'dwell') {
      m.dwellTimer -= safeDt;
      const targetWp = m.spec.waypoints[m.waypointIdx];
      m.yaw += shortestAngleDiff(m.yaw, targetWp.faceYaw) * Math.min(1, safeDt * 4.5);
      if (m.dwellTimer <= 0 && m.spec.waypoints.length > 1) {
        m.waypointIdx = (m.waypointIdx + 1) % m.spec.waypoints.length;
        m.phase = 'walk';
      }
    } else {
      const targetWp = m.spec.waypoints[m.waypointIdx];
      const dx = targetWp.x - m.x;
      const dz = targetWp.z - m.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.04) {
        m.x = targetWp.x;
        m.z = targetWp.z;
        m.phase = 'dwell';
        m.dwellTimer = targetWp.dwellSec;
        m.activeAction = targetWp.action;
        m.actionTime = 0;
      } else {
        const stepDist = Math.min(dist, targetWp.walkSpeed * safeDt);
        const nx = m.x + (dx / dist) * stepDist;
        const nz = m.z + (dz / dist) * stepDist;
        clampPointToShipDeck(zone, nx, nz, m.spec.radius, _tmpClamp);
        m.x = _tmpClamp.x;
        m.z = _tmpClamp.z;
        const moveYaw = Math.atan2(dx, dz);
        m.yaw += shortestAngleDiff(m.yaw, moveYaw) * Math.min(1, safeDt * 8.0);
        m.walkCycle += safeDt * 8.5;
      }
    }

    // Soft pairwise separation inside the same deck zone so crew never overlap
    for (let j = i + 1; j < states.length; j++) {
      const o = states[j];
      if (o.spec.zoneId !== m.spec.zoneId) continue;
      const dx = o.x - m.x;
      const dz = o.z - m.z;
      const dSq = dx * dx + dz * dz;
      const minD = SHIP_CREW_MIN_SPACING;
      if (dSq < minD * minD && dSq > 1e-8) {
        const d = Math.sqrt(dSq);
        const push = (minD - d) * 0.5;
        const ux = dx / d;
        const uz = dz / d;
        clampPointToShipDeck(zone, m.x - ux * push, m.z - uz * push, m.spec.radius, _tmpClamp);
        m.x = _tmpClamp.x;
        m.z = _tmpClamp.z;
        clampPointToShipDeck(zone, o.x + ux * push, o.z + uz * push, o.spec.radius, _tmpClamp);
        o.x = _tmpClamp.x;
        o.z = _tmpClamp.z;
      }
    }

    m.y = m.spec.deckY;
    applyCrewPose(m, elapsed, false);
  }
}
