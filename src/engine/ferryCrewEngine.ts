/**
 * Pure, zero-DOM, zero-allocation deck-local physics, waypoint navigation,
 * and whimsical animation state machine for the Lighthouse Port ferry crew.
 *
 * All coordinates are expressed in the ferry's local frame (scale = 1 before
 * the ship handle's uniform scale), matching `customShipsBuilder.ts`
 * (`archetype === 'ferry'`, deck top at `y = 0.590`).
 *
 * Crew cats are strictly non-player decorative/world NPCs (`isNpc: true`).
 */

export const FERRY_DECK_TOP_Y = 0.59;
export const FERRY_DECK_MIN_Z = -0.7;
export const FERRY_DECK_MAX_Z = 1.48;
export const FERRY_CREW_RADIUS = 0.145;
export const FERRY_MIN_CREW_SPACING = 0.38;

export type FerryCrewAction = 'fish-over-rail' | 'yawn' | 'read-map' | 'yarn-play';
export type FerryCrewRole = 'captain' | 'mate' | 'deckhand';
export type FerryCrewHatStyle = 'captain' | 'bandana' | 'sailor';

export interface FerryDeckBoxObstacle {
  readonly kind: 'box';
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly topY: number;
}

export interface FerryDeckCylinderObstacle {
  readonly kind: 'cylinder';
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly topY: number;
}

export type FerryDeckObstacle = FerryDeckBoxObstacle | FerryDeckCylinderObstacle;

/**
 * Single-source-of-truth deck obstacle registry matching `customShipsBuilder.ts`
 * (`archetype === 'ferry'`) verbatim. Keeps player cockpit `(0, 0.58, -0.35)`
 * strictly clear of NPC crew movement.
 */
export const FERRY_DECK_OBSTACLES: readonly FerryDeckObstacle[] = [
  {
    kind: 'box',
    id: 'stern-cabin',
    minX: -0.62,
    maxX: 0.62,
    minZ: -1.78,
    maxZ: -0.76,
    topY: 1.24,
  },
  {
    kind: 'box',
    id: 'player-cockpit',
    minX: -0.34,
    maxX: 0.34,
    minZ: -0.62,
    maxZ: 0.04,
    topY: 1.35,
  },
  {
    kind: 'cylinder',
    id: 'helm-pedestal',
    x: 0,
    z: 0.36,
    radius: 0.18,
    topY: 1.18,
  },
  {
    kind: 'cylinder',
    id: 'main-mast',
    x: 0,
    z: 0.65,
    radius: 0.14,
    topY: 3.9,
  },
  {
    kind: 'cylinder',
    id: 'rope-coil',
    x: -0.56,
    z: 0.94,
    radius: 0.2,
    topY: 0.68,
  },
  {
    kind: 'box',
    id: 'starboard-cargo-crate',
    minX: 0.48,
    maxX: 0.78,
    minZ: -0.68,
    maxZ: -0.38,
    topY: 0.89,
  },
];

/** Single-source starboard cargo crate anchor used by both visuals and collision. */
export const FERRY_CARGO_CRATE_ANCHOR = {
  x: 0.63,
  y: FERRY_DECK_TOP_Y,
  z: -0.53,
  width: 0.3,
  height: 0.3,
  depth: 0.3,
} as const;

/** Safe deck-local anchor for deckhand Milo's tethered yarn ball (never leaves deck). */
export const FERRY_YARN_TETHER_ANCHOR = {
  x: 0.44,
  y: FERRY_DECK_TOP_Y + 0.055,
  z: 0.54,
} as const;

/**
 * Returns the inner walkable half-beam of the tapered ferry deck at local Z
 * (conservatively inside the wooden handrail stanchions).
 */
export function getFerryDeckHalfBeamAtZ(z: number): number {
  if (z <= -0.7) return 0.74;
  if (z <= 0.28) return 0.78;
  if (z <= 0.96) {
    const t = (z - 0.28) / (0.96 - 0.28);
    return 0.78 + (0.64 - 0.78) * t;
  }
  if (z <= 1.52) {
    const t = (z - 0.96) / (1.52 - 0.96);
    return 0.64 + (0.38 - 0.64) * t;
  }
  return 0.34;
}

export interface FerryCrewWaypoint {
  readonly x: number;
  readonly z: number;
  readonly faceYaw: number;
  readonly action: FerryCrewAction | null;
  readonly dwellSec: number;
}

export interface FerryCrewMemberSpec {
  readonly id: string;
  readonly name: string;
  readonly role: FerryCrewRole;
  readonly isNpc: true;
  readonly furHex: number;
  readonly accentFurHex: number;
  readonly shirtHex: number;
  readonly scarfHex: number;
  readonly hatStyle: FerryCrewHatStyle;
  readonly scale: number;
  readonly walkSpeed: number;
  readonly phase: number;
  readonly waypoints: readonly FerryCrewWaypoint[];
}

export const FERRY_CREW_SPECS: readonly FerryCrewMemberSpec[] = [
  {
    id: 'captain-barnaby',
    name: 'Captain Barnaby',
    role: 'captain',
    isNpc: true,
    furHex: 0xf59e0b,
    accentFurHex: 0xfef3c7,
    shirtHex: 0x1e3a5f,
    scarfHex: 0xd97706,
    hatStyle: 'captain',
    scale: 0.3,
    walkSpeed: 0.34,
    phase: 0.0,
    waypoints: [
      { x: 0.0, z: 1.32, faceYaw: 0.0, action: 'read-map', dwellSec: 4.8 },
      { x: 0.26, z: 1.04, faceYaw: 0.55, action: 'yawn', dwellSec: 3.4 },
      { x: -0.2, z: 1.18, faceYaw: -0.42, action: 'read-map', dwellSec: 4.2 },
    ],
  },
  {
    id: 'mate-pip',
    name: 'Mate Pip',
    role: 'mate',
    isNpc: true,
    furHex: 0xe2e8f0,
    accentFurHex: 0x64748b,
    shirtHex: 0x0f766e,
    scarfHex: 0xe11d48,
    hatStyle: 'bandana',
    scale: 0.275,
    walkSpeed: 0.38,
    phase: 1.9,
    waypoints: [
      { x: -0.56, z: 0.42, faceYaw: -Math.PI * 0.5, action: 'fish-over-rail', dwellSec: 5.6 },
      { x: -0.56, z: -0.1, faceYaw: -Math.PI * 0.45, action: 'yawn', dwellSec: 3.2 },
      { x: -0.56, z: 0.16, faceYaw: -Math.PI * 0.5, action: 'fish-over-rail', dwellSec: 4.8 },
    ],
  },
  {
    id: 'deckhand-milo',
    name: 'Deckhand Milo',
    role: 'deckhand',
    isNpc: true,
    furHex: 0xfb923c,
    accentFurHex: 0xfff7ed,
    shirtHex: 0x0369a1,
    scarfHex: 0xfacc15,
    hatStyle: 'sailor',
    scale: 0.265,
    walkSpeed: 0.42,
    phase: 3.7,
    waypoints: [
      { x: 0.54, z: 0.32, faceYaw: -0.35, action: 'yarn-play', dwellSec: 5.2 },
      { x: 0.55, z: -0.02, faceYaw: Math.PI * 0.5, action: 'read-map', dwellSec: 3.6 },
      { x: 0.48, z: 0.72, faceYaw: 0.28, action: 'yarn-play', dwellSec: 4.6 },
    ],
  },
];

export type FerryCrewMode = 'walking' | 'acting' | 'idle';

export interface FerryCrewMemberState {
  specIndex: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  mode: FerryCrewMode;
  waypointIndex: number;
  dwellTimer: number;
  actionTime: number;
  walkCycle: number;
  activeAction: FerryCrewAction | null;
}

export interface FerryCrewSimulation {
  members: FerryCrewMemberState[];
  lastElapsed: number | null;
}

export function wrapAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Projects a deck-local `(x, z)` circle of `radius` outside all ferry obstacles
 * and strictly inside the tapered deck rails.
 */
export function resolveFerryDeckCollisions(
  pos: { x: number; z: number },
  radius: number = FERRY_CREW_RADIUS
): void {
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;

    // 1. Keep Z inside stern cabin -> bowsprit deck bounds
    const minZ = FERRY_DECK_MIN_Z + radius;
    const maxZ = FERRY_DECK_MAX_Z - radius;
    if (pos.z < minZ) {
      pos.z = minZ;
      moved = true;
    } else if (pos.z > maxZ) {
      pos.z = maxZ;
      moved = true;
    }

    // 2. Keep X strictly inside tapered gunwale / handrail bounds
    const maxHalfX = Math.max(0.08, getFerryDeckHalfBeamAtZ(pos.z) - radius);
    if (pos.x < -maxHalfX) {
      pos.x = -maxHalfX;
      moved = true;
    } else if (pos.x > maxHalfX) {
      pos.x = maxHalfX;
      moved = true;
    }

    // 3. Project out of single-source deck obstacles
    for (let i = 0; i < FERRY_DECK_OBSTACLES.length; i++) {
      const ob = FERRY_DECK_OBSTACLES[i];
      if (ob.kind === 'cylinder') {
        const dx = pos.x - ob.x;
        const dz = pos.z - ob.z;
        const dist = Math.hypot(dx, dz);
        const minDist = ob.radius + radius;
        if (dist < minDist) {
          if (dist > 1e-5) {
            const push = (minDist - dist) / dist;
            pos.x += dx * push;
            pos.z += dz * push;
          } else {
            pos.x += minDist;
          }
          moved = true;
        }
      } else {
        const closestX = Math.max(ob.minX, Math.min(ob.maxX, pos.x));
        const closestZ = Math.max(ob.minZ, Math.min(ob.maxZ, pos.z));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = (radius - dist) / dist;
            pos.x += dx * push;
            pos.z += dz * push;
          } else {
            // Inside box — push out nearest face
            const dl = Math.abs(pos.x - ob.minX);
            const dr = Math.abs(ob.maxX - pos.x);
            const df = Math.abs(pos.z - ob.minZ);
            const db = Math.abs(ob.maxZ - pos.z);
            const m = Math.min(dl, dr, df, db);
            if (m === dl) pos.x = ob.minX - radius;
            else if (m === dr) pos.x = ob.maxX + radius;
            else if (m === df) pos.z = ob.minZ - radius;
            else pos.z = ob.maxZ + radius;
          }
          moved = true;
        }
      }
    }

    if (!moved) break;
  }
}

export function createFerryCrewSimulation(
  specs: readonly FerryCrewMemberSpec[] = FERRY_CREW_SPECS
): FerryCrewSimulation {
  const members: FerryCrewMemberState[] = specs.map((spec, idx) => {
    const wp = spec.waypoints[0];
    const startPos = { x: wp.x, z: wp.z };
    resolveFerryDeckCollisions(startPos, FERRY_CREW_RADIUS);
    return {
      specIndex: idx,
      x: startPos.x,
      y: FERRY_DECK_TOP_Y,
      z: startPos.z,
      yaw: wp.faceYaw,
      speed: 0,
      mode: wp.action ? 'acting' : 'idle',
      waypointIndex: 0,
      dwellTimer: wp.dwellSec * (0.4 + 0.25 * idx),
      actionTime: spec.phase,
      walkCycle: 0,
      activeAction: wp.action,
    };
  });

  return { members, lastElapsed: null };
}

/**
 * Advances the living ferry crew state machine in place (zero allocations).
 * Honors `reducedMotion` by holding neutral safe resting poses at waypoint 0.
 */
export function stepFerryCrewSimulation(
  sim: FerryCrewSimulation,
  elapsed: number,
  reduced: boolean,
  specs: readonly FerryCrewMemberSpec[] = FERRY_CREW_SPECS
): void {
  if (reduced) {
    for (let i = 0; i < sim.members.length; i++) {
      const m = sim.members[i];
      const spec = specs[m.specIndex];
      const wp = spec.waypoints[0];
      m.x = wp.x;
      m.y = FERRY_DECK_TOP_Y;
      m.z = wp.z;
      m.yaw = wp.faceYaw;
      m.speed = 0;
      m.mode = 'idle';
      m.activeAction = wp.action;
      m.walkCycle = 0;
      m.actionTime = 0;
    }
    sim.lastElapsed = elapsed;
    return;
  }

  let dt = sim.lastElapsed === null ? 0.016 : elapsed - sim.lastElapsed;
  sim.lastElapsed = elapsed;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > 0.1) dt = 0.1;

  for (let i = 0; i < sim.members.length; i++) {
    const m = sim.members[i];
    const spec = specs[m.specIndex];
    const wp = spec.waypoints[m.waypointIndex];

    if (m.mode === 'walking') {
      const dx = wp.x - m.x;
      const dz = wp.z - m.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.045) {
        m.x = wp.x;
        m.z = wp.z;
        m.speed = 0;
        m.mode = wp.action ? 'acting' : 'idle';
        m.dwellTimer = wp.dwellSec;
        m.actionTime = 0;
        m.activeAction = wp.action;
      } else {
        const targetYaw = Math.atan2(dx, dz);
        const turnRate = 1 - Math.exp(-7.5 * dt);
        m.yaw += wrapAngleDiff(targetYaw, m.yaw) * turnRate;

        const targetSpeed = Math.min(spec.walkSpeed, Math.max(0.08, dist * 2.2));
        m.speed += (targetSpeed - m.speed) * (1 - Math.exp(-8 * dt));
        const step = Math.min(dist, m.speed * dt);
        m.x += (dx / dist) * step;
        m.z += (dz / dist) * step;
        m.walkCycle += dt * (4.5 + m.speed * 11.5);
      }
    } else {
      m.speed *= Math.exp(-10 * dt);
      const turnRate = 1 - Math.exp(-5.5 * dt);
      m.yaw += wrapAngleDiff(wp.faceYaw, m.yaw) * turnRate;
      m.dwellTimer -= dt;
      m.actionTime += dt;

      if (m.dwellTimer <= 0) {
        m.waypointIndex = (m.waypointIndex + 1) % spec.waypoints.length;
        const nextWp = spec.waypoints[m.waypointIndex];
        m.mode = 'walking';
        m.activeAction = nextWp.action;
        m.actionTime = 0;
      }
    }

    m.y = FERRY_DECK_TOP_Y;
    resolveFerryDeckCollisions(m, FERRY_CREW_RADIUS);
  }

  // Pairwise inter-crew soft-hard separation so crew cats never clip one another
  for (let i = 0; i < sim.members.length; i++) {
    for (let j = i + 1; j < sim.members.length; j++) {
      const a = sim.members[i];
      const b = sim.members[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < FERRY_MIN_CREW_SPACING) {
        const push = (FERRY_MIN_CREW_SPACING - dist) * 0.5;
        const nx = dist > 1e-5 ? dx / dist : 1;
        const nz = dist > 1e-5 ? dz / dist : 0;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;
        resolveFerryDeckCollisions(a, FERRY_CREW_RADIUS);
        resolveFerryDeckCollisions(b, FERRY_CREW_RADIUS);
      }
    }
  }
}

export interface FerryCrewJointPose {
  bodyOffsetY: number;
  bodyTiltX: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  leftLegX: number;
  rightLegX: number;
  tailRotY: number;
  tailRotX: number;
  eyeScaleY: number;
  earDroopZ: number;
  showRod: boolean;
  rodDipX: number;
  bobberOffsetY: number;
  showMap: boolean;
  showYarn: boolean;
  yarnHopY: number;
  yarnRollX: number;
  yarnShiftX: number;
}

export function createFerryCrewJointPose(): FerryCrewJointPose {
  return {
    bodyOffsetY: 0,
    bodyTiltX: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    leftArmX: 0,
    leftArmZ: 0,
    rightArmX: 0,
    rightArmZ: 0,
    leftLegX: 0,
    rightLegX: 0,
    tailRotY: 0,
    tailRotX: 0,
    eyeScaleY: 1,
    earDroopZ: 0,
    showRod: false,
    rodDipX: 0,
    bobberOffsetY: 0,
    showMap: false,
    showYarn: false,
    yarnHopY: 0,
    yarnRollX: 0,
    yarnShiftX: 0,
  };
}

/**
 * Evaluates a distinct, readable storybook pose for each crew member's current state
 * without allocating per frame.
 */
export function evaluateFerryCrewPose(
  m: FerryCrewMemberState,
  elapsed: number,
  phase: number,
  reduced: boolean,
  out: FerryCrewJointPose
): FerryCrewJointPose {
  out.bodyOffsetY = 0;
  out.bodyTiltX = 0;
  out.headRotX = 0;
  out.headRotY = 0;
  out.headRotZ = 0;
  out.leftArmX = 0;
  out.leftArmZ = -0.08;
  out.rightArmX = 0;
  out.rightArmZ = 0.08;
  out.leftLegX = 0;
  out.rightLegX = 0;
  out.tailRotY = 0;
  out.tailRotX = 0;
  out.eyeScaleY = 1;
  out.earDroopZ = 0;
  out.showRod = false;
  out.rodDipX = 0;
  out.bobberOffsetY = 0;
  out.showMap = false;
  out.showYarn = false;
  out.yarnHopY = 0;
  out.yarnRollX = 0;
  out.yarnShiftX = 0;

  if (m.mode === 'walking' && !reduced) {
    const stride = Math.sin(m.walkCycle);
    out.bodyOffsetY = Math.abs(Math.sin(m.walkCycle)) * 0.07;
    out.bodyTiltX = 0.08;
    out.leftLegX = stride * 0.55;
    out.rightLegX = -stride * 0.55;
    out.leftArmX = -stride * 0.42;
    out.rightArmX = stride * 0.42;
    out.headRotY = Math.sin(m.walkCycle * 0.5) * 0.1;
    out.tailRotY = Math.sin(m.walkCycle * 0.85 + phase) * 0.36;
    return out;
  }

  if (reduced) {
    if (m.activeAction === 'fish-over-rail') out.showRod = true;
    else if (m.activeAction === 'read-map') out.showMap = true;
    else if (m.activeAction === 'yarn-play') out.showYarn = true;
    return out;
  }

  const t = m.actionTime;
  const idleTail = Math.sin(elapsed * 2.1 + phase) * 0.26;

  if (m.activeAction === 'fish-over-rail') {
    const tugPhase = t % 4.6;
    const tug = tugPhase > 3.2 && tugPhase < 3.9 ? Math.sin(((tugPhase - 3.2) / 0.7) * Math.PI) : 0;
    out.showRod = true;
    out.bodyTiltX = 0.12 - tug * 0.18;
    out.bodyOffsetY = tug * 0.06;
    out.headRotX = 0.18 - tug * 0.2;
    out.headRotZ = Math.sin(t * 1.4) * 0.06;
    out.rightArmX = -0.92 - tug * 0.42;
    out.rightArmZ = 0.12;
    out.leftArmX = -0.68 - tug * 0.25;
    out.leftArmZ = -0.14;
    out.rodDipX = 0.08 * Math.sin(elapsed * 2.6 + phase) - tug * 0.36;
    out.bobberOffsetY = Math.sin(elapsed * 4.2 + phase) * 0.035 + tug * 0.14;
    out.tailRotY = Math.sin(elapsed * (3.2 + tug * 8.0) + phase) * 0.38;
    return out;
  }

  if (m.activeAction === 'yawn') {
    const env = Math.sin(Math.min(1, t / 3.2) * Math.PI);
    out.bodyOffsetY = 0.05 * env;
    out.bodyTiltX = -0.16 * env;
    out.headRotX = -0.34 * env;
    out.headRotZ = Math.sin(t * 2.0) * 0.05 * env;
    out.leftArmX = -0.85 * env;
    out.leftArmZ = -0.52 * env;
    out.rightArmX = -0.85 * env;
    out.rightArmZ = 0.52 * env;
    out.eyeScaleY = 1 - 0.78 * env;
    out.earDroopZ = 0.32 * env;
    out.tailRotX = 0.22 * env;
    out.tailRotY = idleTail * 0.5;
    return out;
  }

  if (m.activeAction === 'read-map') {
    out.showMap = true;
    out.bodyTiltX = 0.08;
    out.headRotX = 0.22 + Math.sin(t * 1.8) * 0.06;
    out.headRotY = Math.sin(t * 1.25) * 0.26;
    out.leftArmX = -0.86;
    out.leftArmZ = 0.24;
    out.rightArmX = -0.86;
    out.rightArmZ = -0.24;
    out.tailRotY = idleTail * 0.8;
    return out;
  }

  if (m.activeAction === 'yarn-play') {
    const bat = Math.sin(t * 6.4);
    const hop = Math.abs(Math.sin(t * 3.2));
    out.showYarn = true;
    out.bodyOffsetY = hop * 0.09;
    out.bodyTiltX = 0.14;
    out.headRotX = 0.22;
    out.headRotZ = bat * 0.1;
    out.leftArmX = -0.78 + bat * 0.34;
    out.rightArmX = -0.78 - bat * 0.34;
    out.leftArmZ = 0.14;
    out.rightArmZ = -0.14;
    out.tailRotY = Math.sin(t * 7.2) * 0.44;
    out.yarnHopY = hop * 0.1;
    out.yarnRollX = t * 4.2;
    out.yarnShiftX = Math.sin(t * 2.4) * 0.055;
    return out;
  }

  // Gentle idle sway
  out.headRotY = Math.sin(elapsed * 0.9 + phase) * 0.22;
  out.headRotX = Math.sin(elapsed * 1.3 + phase) * 0.04;
  out.tailRotY = idleTail;
  return out;
}
