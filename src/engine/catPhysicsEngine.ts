import type { SlowMoPlaybackRate } from './slowMoPhysicsEngine.ts';

export interface PhysicsVec3 {
  x: number;
  y: number;
  z: number;
}

export interface CylinderCollider {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
  topSurfaceY?: number;
  stepUpTolerance?: number;
  kind?: 'tree' | 'column' | 'fountain' | 'lamp' | 'urn' | 'dome' | 'prop';
}

export interface BoxCollider {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  topSurfaceY?: number;
  stepUpTolerance?: number;
  kind?: 'plinth' | 'pier' | 'wall' | 'furniture' | 'crate' | 'prop';
}

export interface RampCollider {
  id: string;
  label: string;
  highX: number;
  lowX: number;
  highY: number;
  lowY: number;
  centerZ: number;
  halfZ: number;
  /** Optional axis for north/south harbor stairs & slipways (defaults to 'x'). */
  axis?: 'x' | 'z';
  centerX?: number;
  halfX?: number;
  highZ?: number;
  lowZ?: number;
}

export interface PortalVolume {
  id: string;
  label: string;
  targetId: string;
  axis: 'z' | 'x';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface CatActorCollider {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
}

export interface WorldPhysicsBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  margin: number;
}

export interface WorldPhysicsLayout {
  locationId: string;
  bounds: WorldPhysicsBounds;
  cylinders: CylinderCollider[];
  boxes: BoxCollider[];
  ramps: RampCollider[];
  portals: PortalVolume[];
  terrainHeightAt?: (x: number, z: number) => number;
  /** When defined, prevents cats from sinking to deep seabeds so swimming exits reach piers/ramps/beaches cleanly. */
  waterLevel?: number;
}

export interface CatPhysicsBody {
  pos: PhysicsVec3;
  velY: number;
  grounded: boolean;
  standingOnSurfaceId: string | null;
  standingOnLabel: string | null;
  activePortalId: string | null;
  portalEntrySign: number;
  crossedPortalCounts: Record<string, number>;
  accumulator: number;
  jumpBuffered: boolean;
}

export interface CatPhysicsEvents {
  grounded: boolean;
  airborne: boolean;
  standingOnSurfaceId: string | null;
  standingOnLabel: string | null;
  justLanded: boolean;
  passedThroughPortalId: string | null;
  passedThroughPortalLabel: string | null;
  blockedByColliderId: string | null;
  blockedByLabel: string | null;
  blockedByCatId: string | null;
  hitBounds: boolean;
}

export interface StepCatPhysicsInput {
  rawDt: number;
  playbackRate?: SlowMoPlaybackRate;
  moveDir: { x: number; z: number };
  moveSpeed?: number;
  jumpRequested?: boolean;
  otherCats?: CatActorCollider[];
  catRadius?: number;
  catHeight?: number;
  reducedMotion?: boolean;
}

export const CAT_PHYSICS_FIXED_DT = 1 / 60;
export const CAT_PHYSICS_MAX_FRAME_DT = 0.1;
export const CAT_PHYSICS_MAX_SUBSTEPS = 8;
export const CAT_PHYSICS_GRAVITY = 18.0;
export const CAT_PHYSICS_JUMP_VELOCITY = 6.9;
export const DEFAULT_CAT_RADIUS = 0.4;
export const DEFAULT_CAT_HEIGHT = 1.65;

export function createCatPhysicsBody(spawnPos: PhysicsVec3): CatPhysicsBody {
  return {
    pos: { x: spawnPos.x, y: spawnPos.y, z: spawnPos.z },
    velY: 0,
    grounded: true,
    standingOnSurfaceId: null,
    standingOnLabel: null,
    activePortalId: null,
    portalEntrySign: 0,
    crossedPortalCounts: {},
    accumulator: 0,
    jumpBuffered: false,
  };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Resolves circle-vs-AABB penetration using closest-point projection.
 * Rounding the corners naturally preserves tangential slide velocity instead of
 * snagging on box corners.
 */
export function resolveCircleVsBox(
  x: number,
  z: number,
  radius: number,
  box: BoxCollider
): { x: number; z: number; collided: boolean } {
  const closestX = clamp(x, box.minX, box.maxX);
  const closestZ = clamp(z, box.minZ, box.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z, collided: false };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
      collided: true,
    };
  }

  // Circle center is inside the AABB: push out along the shallowest face + radius.
  const dLeft = Math.abs(x - box.minX);
  const dRight = Math.abs(box.maxX - x);
  const dBack = Math.abs(z - box.minZ);
  const dFront = Math.abs(box.maxZ - z);
  const minPen = Math.min(dLeft, dRight, dBack, dFront);

  if (minPen === dLeft) return { x: box.minX - radius, z, collided: true };
  if (minPen === dRight) return { x: box.maxX + radius, z, collided: true };
  if (minPen === dBack) return { x, z: box.minZ - radius, collided: true };
  return { x, z: box.maxZ + radius, collided: true };
}

/**
 * Resolves circle-vs-cylinder penetration radially for smooth curved sliding
 * around tree trunks, columns, fountains, urns, domes, and other cats.
 */
export function resolveCircleVsCylinder(
  x: number,
  z: number,
  radius: number,
  cx: number,
  cz: number,
  cylRadius: number
): { x: number; z: number; collided: boolean } {
  const minDist = radius + cylRadius;
  const dx = x - cx;
  const dz = z - cz;
  const distSq = dx * dx + dz * dz;

  if (distSq >= minDist * minDist) {
    return { x, z, collided: false };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    return {
      x: cx + (dx / dist) * minDist,
      z: cz + (dz / dist) * minDist,
      collided: true,
    };
  }

  // Exact center coincidence fallback: push smoothly toward +Z
  return {
    x: cx,
    z: cz + minDist,
    collided: true,
  };
}

export function resolveSupportSurface(
  pos: PhysicsVec3,
  layout: WorldPhysicsLayout,
  footAllowance = 0.22,
  maxWalkableY = Infinity
): { y: number; surfaceId: string | null; surfaceLabel: string | null } {
  const rawTerrainY = layout.terrainHeightAt ? layout.terrainHeightAt(pos.x, pos.z) : 0;
  const swimFloorY = layout.waterLevel !== undefined ? layout.waterLevel - 0.14 : -Infinity;
  const terrainY = Math.max(rawTerrainY, swimFloorY);
  let bestY = terrainY;
  let surfaceId: string | null = null;
  let surfaceLabel: string | null = null;

  for (const ramp of layout.ramps) {
    if (ramp.axis === 'z' && ramp.highZ !== undefined && ramp.lowZ !== undefined && ramp.centerX !== undefined && ramp.halfX !== undefined) {
      const minZ = Math.min(ramp.highZ, ramp.lowZ);
      const maxZ = Math.max(ramp.highZ, ramp.lowZ);
      if (
        pos.z >= minZ - footAllowance &&
        pos.z <= maxZ + footAllowance &&
        Math.abs(pos.x - ramp.centerX) <= ramp.halfX + footAllowance
      ) {
        const denom = ramp.lowZ - ramp.highZ || 1;
        const t = clamp((pos.z - ramp.highZ) / denom, 0, 1);
        const rampY = ramp.highY + t * (ramp.lowY - ramp.highY);
        if (pos.y >= rampY - 0.42 && rampY >= bestY && rampY <= maxWalkableY) {
          bestY = rampY;
          surfaceId = ramp.id;
          surfaceLabel = ramp.label;
        }
      }
      continue;
    }
    const minX = Math.min(ramp.highX, ramp.lowX);
    const maxX = Math.max(ramp.highX, ramp.lowX);
    if (
      pos.x >= minX - footAllowance &&
      pos.x <= maxX + footAllowance &&
      Math.abs(pos.z - ramp.centerZ) <= ramp.halfZ + footAllowance
    ) {
      const denom = ramp.lowX - ramp.highX || 1;
      const t = clamp((pos.x - ramp.highX) / denom, 0, 1);
      const rampY = ramp.highY + t * (ramp.lowY - ramp.highY);
      if (pos.y >= rampY - 0.42 && rampY >= bestY && rampY <= maxWalkableY) {
        bestY = rampY;
        surfaceId = ramp.id;
        surfaceLabel = ramp.label;
      }
    }
  }

  for (const box of layout.boxes) {
    const topY = box.topSurfaceY;
    if (topY === undefined || (topY <= 0 && box.kind !== 'pier')) continue;
    const withinX = pos.x >= box.minX - footAllowance && pos.x <= box.maxX + footAllowance;
    const withinZ = pos.z >= box.minZ - footAllowance && pos.z <= box.maxZ + footAllowance;
    const stepTolerance = box.stepUpTolerance ?? 0.22;
    if (withinX && withinZ && pos.y >= topY - stepTolerance && topY >= bestY && topY <= maxWalkableY) {
      bestY = topY;
      surfaceId = box.id;
      surfaceLabel = box.label;
    }
  }

  for (const cyl of layout.cylinders) {
    const topY = cyl.topSurfaceY;
    if (topY === undefined || topY <= 0) continue;
    const dx = pos.x - cyl.x;
    const dz = pos.z - cyl.z;
    const reach = cyl.radius + footAllowance;
    const stepTolerance = cyl.stepUpTolerance ?? 0.22;
    if (dx * dx + dz * dz <= reach * reach && pos.y >= topY - stepTolerance && topY >= bestY && topY <= maxWalkableY) {
      bestY = topY;
      surfaceId = cyl.id;
      surfaceLabel = cyl.label;
    }
  }

  return { y: bestY, surfaceId, surfaceLabel };
}

export interface WorldCollisionResult {
  x: number;
  y: number;
  z: number;
  blockedByColliderId: string | null;
  blockedByLabel: string | null;
  blockedByCatId: string | null;
  hitBounds: boolean;
}

export interface AnchoredCylinderEntitySpec {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  baseY?: number;
  terrainHeightAt?: (x: number, z: number) => number;
  /** Optional embed allowance below terrain center for sloped hills (positive lowers bottom anchor). */
  sinkOffset?: number;
  /** Extends collider minY downward on sloped approaches so uphill cats cannot tunnel under bases. */
  minYPad?: number;
  /** Height offset above groundY if the top is walkable. */
  walkableTopHeight?: number;
  stepUpTolerance?: number;
  kind?: CylinderCollider['kind'];
}

export interface AnchoredBoxEntitySpec {
  id: string;
  label: string;
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  height: number;
  baseY?: number;
  terrainHeightAt?: (x: number, z: number) => number;
  sinkOffset?: number;
  minYPad?: number;
  walkableTop?: boolean;
  stepUpTolerance?: number;
  kind?: BoxCollider['kind'];
}

export function resolveAnchoredGroundY(
  x: number,
  z: number,
  terrainHeightAt?: (x: number, z: number) => number,
  supportY?: number
): number {
  const terrainY = terrainHeightAt ? terrainHeightAt(x, z) : 0;
  if (supportY !== undefined && Number.isFinite(supportY)) {
    return Math.max(terrainY, supportY);
  }
  return terrainY;
}

export function createAnchoredCylinderEntity(spec: AnchoredCylinderEntitySpec): {
  position: PhysicsVec3;
  collider: CylinderCollider;
} {
  const groundY =
    resolveAnchoredGroundY(spec.x, spec.z, spec.terrainHeightAt, spec.baseY) -
    (spec.sinkOffset ?? 0);
  const minYPad = spec.minYPad ?? 0;
  return {
    position: { x: spec.x, y: groundY, z: spec.z },
    collider: {
      id: spec.id,
      label: spec.label,
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      minY: groundY - minYPad,
      maxY: groundY + spec.height,
      topSurfaceY:
        spec.walkableTopHeight !== undefined ? groundY + spec.walkableTopHeight : undefined,
      stepUpTolerance: spec.stepUpTolerance,
      kind: spec.kind ?? 'prop',
    },
  };
}

export function createAnchoredBoxEntity(spec: AnchoredBoxEntitySpec): {
  position: PhysicsVec3;
  collider: BoxCollider;
} {
  const groundY =
    resolveAnchoredGroundY(spec.x, spec.z, spec.terrainHeightAt, spec.baseY) -
    (spec.sinkOffset ?? 0);
  const minYPad = spec.minYPad ?? 0;
  return {
    position: { x: spec.x, y: groundY, z: spec.z },
    collider: {
      id: spec.id,
      label: spec.label,
      minX: spec.x - spec.halfX,
      maxX: spec.x + spec.halfX,
      minY: groundY - minYPad,
      maxY: groundY + spec.height,
      minZ: spec.z - spec.halfZ,
      maxZ: spec.z + spec.halfZ,
      topSurfaceY: spec.walkableTop ? groundY + spec.height : undefined,
      stepUpTolerance: spec.walkableTop ? (spec.stepUpTolerance ?? 0.14) : undefined,
      kind: spec.kind ?? 'prop',
    },
  };
}

export function mergeDynamicLayoutColliders(
  baseLayout: WorldPhysicsLayout,
  dynamic: { cylinders?: CylinderCollider[]; boxes?: BoxCollider[] }
): WorldPhysicsLayout {
  const extraCyls = dynamic.cylinders ?? [];
  const extraBoxes = dynamic.boxes ?? [];
  if (extraCyls.length === 0 && extraBoxes.length === 0) {
    return baseLayout;
  }
  return {
    ...baseLayout,
    cylinders: [...baseLayout.cylinders, ...extraCyls],
    boxes: [...baseLayout.boxes, ...extraBoxes],
  };
}

export function resolveCatWorldCollisions(
  pos: PhysicsVec3,
  layout: WorldPhysicsLayout,
  options: {
    catRadius?: number;
    catHeight?: number;
    otherCats?: CatActorCollider[];
  } = {}
): WorldCollisionResult {
  const catRadius = options.catRadius ?? DEFAULT_CAT_RADIUS;
  const catHeight = options.catHeight ?? DEFAULT_CAT_HEIGHT;
  const otherCats = options.otherCats ?? [];

  let x = pos.x;
  let z = pos.z;
  const catMinY = pos.y;
  const catMaxY = pos.y + catHeight;

  let blockedByColliderId: string | null = null;
  let blockedByLabel: string | null = null;
  let blockedByCatId: string | null = null;
  let hitBounds = false;

  // Iterative projection + unstuck convergence passes eliminate corner snags when colliders cluster.
  for (let pass = 0; pass < 6; pass++) {
    let passCollided = false;

    for (const box of layout.boxes) {
      // Allow stepping/landing onto walkable top surface without horizontal ejection.
      if (box.topSurfaceY !== undefined && box.topSurfaceY > 0) {
        const stepAllowance = box.stepUpTolerance ?? 0.14;
        if (catMinY >= box.topSurfaceY - stepAllowance) {
          continue;
        }
      }
      // Vertical capsule clearance check (allows walking under overhead lintels/roofs or jumping over low obstacles).
      if (catMaxY <= box.minY + 0.04 || catMinY >= box.maxY - 0.06) {
        continue;
      }

      // Broad phase avoids allocating closest-point results for distant scenery.
      if (x <= box.minX - catRadius || x >= box.maxX + catRadius ||
          z <= box.minZ - catRadius || z >= box.maxZ + catRadius) continue;
      const res = resolveCircleVsBox(x, z, catRadius, box);
      if (res.collided) {
        passCollided = true;
        x = res.x;
        z = res.z;
        if (!blockedByColliderId) {
          blockedByColliderId = box.id;
          blockedByLabel = box.label;
        }
      }
    }

    for (const cyl of layout.cylinders) {
      if (cyl.topSurfaceY !== undefined && cyl.topSurfaceY > 0) {
        const stepAllowance = cyl.stepUpTolerance ?? 0.14;
        if (catMinY >= cyl.topSurfaceY - stepAllowance) {
          continue;
        }
      }
      if (catMaxY <= cyl.minY + 0.04 || catMinY >= cyl.maxY - 0.06) {
        continue;
      }

      const reach = catRadius + cyl.radius;
      const dx = x - cyl.x;
      const dz = z - cyl.z;
      if (dx * dx + dz * dz >= reach * reach) continue;
      const res = resolveCircleVsCylinder(x, z, catRadius, cyl.x, cyl.z, cyl.radius);
      if (res.collided) {
        passCollided = true;
        x = res.x;
        z = res.z;
        if (!blockedByColliderId) {
          blockedByColliderId = cyl.id;
          blockedByLabel = cyl.label;
        }
      }
    }

    for (const actor of otherCats) {
      const actorMinY = actor.y;
      const actorMaxY = actor.y + actor.height;
      // Allow jumping cleanly over another cat if feet clear its torso.
      if (catMaxY <= actorMinY + 0.06 || catMinY >= actorMaxY - 0.25) {
        continue;
      }
      const reach = catRadius + actor.radius;
      const dx = x - actor.x;
      const dz = z - actor.z;
      if (dx * dx + dz * dz >= reach * reach) continue;
      const res = resolveCircleVsCylinder(x, z, catRadius, actor.x, actor.z, actor.radius);
      if (res.collided) {
        passCollided = true;
        x = res.x;
        z = res.z;
        blockedByCatId = actor.id;
        if (!blockedByColliderId) {
          blockedByColliderId = actor.id;
          blockedByLabel = actor.label;
        }
      }
    }

    const { bounds } = layout;
    const minX = bounds.minX + bounds.margin;
    const maxX = bounds.maxX - bounds.margin;
    const minZ = bounds.minZ + bounds.margin;
    const maxZ = bounds.maxZ - bounds.margin;

    if (x < minX) {
      x = minX;
      hitBounds = true;
      passCollided = true;
    } else if (x > maxX) {
      x = maxX;
      hitBounds = true;
      passCollided = true;
    }

    if (z < minZ) {
      z = minZ;
      hitBounds = true;
      passCollided = true;
    } else if (z > maxZ) {
      z = maxZ;
      hitBounds = true;
      passCollided = true;
    }

    if (!passCollided) {
      break;
    }
  }

  const rawFloorY = layout.terrainHeightAt ? layout.terrainHeightAt(x, z) : 0;
  const floorY = layout.waterLevel !== undefined ? Math.max(rawFloorY, layout.waterLevel - 0.14) : rawFloorY;

  return {
    x,
    y: Math.max(floorY, pos.y),
    z,
    blockedByColliderId,
    blockedByLabel,
    blockedByCatId,
    hitBounds,
  };
}

function updatePortalTraversal(
  body: CatPhysicsBody,
  prevPos: PhysicsVec3,
  layout: WorldPhysicsLayout
): { passedId: string | null; passedLabel: string | null } {
  let passedId: string | null = null;
  let passedLabel: string | null = null;

  for (const portal of layout.portals) {
    const insideNow =
      body.pos.x >= portal.minX &&
      body.pos.x <= portal.maxX &&
      body.pos.z >= portal.minZ &&
      body.pos.z <= portal.maxZ &&
      body.pos.y >= portal.minY &&
      body.pos.y <= portal.maxY;

    const midX = (portal.minX + portal.maxX) * 0.5;
    const midZ = (portal.minZ + portal.maxZ) * 0.5;
    const coordNow = portal.axis === 'z' ? body.pos.z - midZ : body.pos.x - midX;
    const coordPrev = portal.axis === 'z' ? prevPos.z - midZ : prevPos.x - midX;

    if (insideNow) {
      if (body.activePortalId !== portal.id) {
        body.activePortalId = portal.id;
        const entryDelta = coordPrev !== 0 ? coordPrev : coordNow;
        body.portalEntrySign = entryDelta >= 0 ? 1 : -1;
      }
    } else if (body.activePortalId === portal.id) {
      const exitSign = coordNow >= 0 ? 1 : -1;
      if (body.portalEntrySign !== 0 && exitSign !== body.portalEntrySign) {
        body.crossedPortalCounts[portal.id] = (body.crossedPortalCounts[portal.id] ?? 0) + 1;
        passedId = portal.id;
        passedLabel = portal.label;
      }
      body.activePortalId = null;
      body.portalEntrySign = 0;
    }
  }

  return { passedId, passedLabel };
}

/**
 * Advances a cat body using clamped delta-time and a deterministic fixed-timestep
 * accumulator (`1/60s`), supporting Slow-Mo playback speed scaling (`1x | 0.5x | 0.25x`),
 * smooth slide-along-obstacle collision, stepped surface landing, and portal crossings.
 */
export function stepCatPhysics(
  body: CatPhysicsBody,
  layout: WorldPhysicsLayout,
  input: StepCatPhysicsInput
): CatPhysicsEvents {
  const playbackRate = input.playbackRate ?? 1;
  const clampedFrameDt = clamp(input.rawDt, 0, CAT_PHYSICS_MAX_FRAME_DT);
  const scaledDt = input.reducedMotion ? 0 : clampedFrameDt * playbackRate;

  const moveSpeed = input.moveSpeed ?? 4.6;
  const catRadius = input.catRadius ?? DEFAULT_CAT_RADIUS;
  const catHeight = input.catHeight ?? DEFAULT_CAT_HEIGHT;
  const otherCats = input.otherCats ?? [];

  const moveLen = Math.hypot(input.moveDir.x, input.moveDir.z);
  const dirX = moveLen > 0.05 ? input.moveDir.x / moveLen : 0;
  const dirZ = moveLen > 0.05 ? input.moveDir.z / moveLen : 0;

  if (input.jumpRequested && !input.reducedMotion) {
    body.jumpBuffered = true;
  }

  let justLanded = false;
  let passedThroughPortalId: string | null = null;
  let passedThroughPortalLabel: string | null = null;
  let blockedByColliderId: string | null = null;
  let blockedByLabel: string | null = null;
  let blockedByCatId: string | null = null;
  let hitBounds = false;

  const integrateSubstep = (subDt: number) => {
    const prevPos = { ...body.pos };

    if (body.jumpBuffered && body.grounded && !input.reducedMotion) {
      body.velY = CAT_PHYSICS_JUMP_VELOCITY;
      body.grounded = false;
      body.jumpBuffered = false;
    }

    // Horizontal motion candidate
    const candidateX = body.pos.x + dirX * moveSpeed * subDt;
    const candidateZ = body.pos.z + dirZ * moveSpeed * subDt;

    const collision = resolveCatWorldCollisions(
      { x: candidateX, y: body.pos.y, z: candidateZ },
      layout,
      { catRadius, catHeight, otherCats }
    );

    body.pos.x = collision.x;
    body.pos.z = collision.z;
    if (collision.blockedByColliderId) {
      blockedByColliderId = collision.blockedByColliderId;
      blockedByLabel = collision.blockedByLabel;
    }
    if (collision.blockedByCatId) {
      blockedByCatId = collision.blockedByCatId;
    }
    if (collision.hitBounds) {
      hitBounds = true;
    }

    // Vertical gravity & stepped surface / ramp / terrain support
    const support = resolveSupportSurface(body.pos, layout);
    const wasGrounded = body.grounded;
    const dropSnapAllowance =
      wasGrounded && body.standingOnSurfaceId === null && support.surfaceId === null ? 0.24 : 0.02;

    if (!body.grounded || body.pos.y > support.y + dropSnapAllowance) {
      body.velY -= CAT_PHYSICS_GRAVITY * subDt;
      const nextY = body.pos.y + body.velY * subDt;

      // Sweep from the previous foot height when descending, rather than merely
      // testing the next point.  A fast fall can cross a thin surface by more
      // than its step-up tolerance in one fixed step.
      const rawFloorY = layout.terrainHeightAt ? layout.terrainHeightAt(body.pos.x, body.pos.z) : 0;
      const terrainFloorY = layout.waterLevel !== undefined ? Math.max(rawFloorY, layout.waterLevel - 0.14) : rawFloorY;
      const landingSupport = resolveSupportSurface(
        { x: body.pos.x, y: Math.max(terrainFloorY, body.pos.y), z: body.pos.z },
        layout,
        0.22,
        body.pos.y + 0.001
      );

      if (nextY <= landingSupport.y && body.velY <= 0) {
        body.pos.y = landingSupport.y;
        body.velY = 0;
        body.grounded = true;
        body.standingOnSurfaceId = landingSupport.surfaceId;
        body.standingOnLabel = landingSupport.surfaceLabel;
        if (!wasGrounded) {
          justLanded = true;
        }
      } else if (nextY <= terrainFloorY) {
        body.pos.y = terrainFloorY;
        body.velY = 0;
        body.grounded = true;
        body.standingOnSurfaceId = null;
        body.standingOnLabel = null;
        if (!wasGrounded) {
          justLanded = true;
        }
      } else {
        body.pos.y = nextY;
        body.grounded = false;
        body.standingOnSurfaceId = null;
        body.standingOnLabel = null;
      }
    } else {
      body.pos.y = support.y;
      body.velY = 0;
      body.grounded = true;
      body.standingOnSurfaceId = support.surfaceId;
      body.standingOnLabel = support.surfaceLabel;
    }

    const portalRes = updatePortalTraversal(body, prevPos, layout);
    if (portalRes.passedId) {
      passedThroughPortalId = portalRes.passedId;
      passedThroughPortalLabel = portalRes.passedLabel;
    }
  };

  if (scaledDt > 0) {
    body.accumulator += scaledDt;
    let substeps = 0;
    while (
      body.accumulator + 1e-7 >= CAT_PHYSICS_FIXED_DT &&
      substeps < CAT_PHYSICS_MAX_SUBSTEPS
    ) {
      integrateSubstep(CAT_PHYSICS_FIXED_DT);
      body.accumulator = Math.max(0, body.accumulator - CAT_PHYSICS_FIXED_DT);
      substeps += 1;
    }
    if (substeps === CAT_PHYSICS_MAX_SUBSTEPS) {
      body.accumulator = 0;
    }
  } else {
    // Reduced-motion or paused single-frame resolve (still updates collisions cleanly)
    integrateSubstep(0);
  }

  return {
    grounded: body.grounded,
    airborne: !body.grounded,
    standingOnSurfaceId: body.standingOnSurfaceId,
    standingOnLabel: body.standingOnLabel,
    justLanded,
    passedThroughPortalId,
    passedThroughPortalLabel,
    blockedByColliderId,
    blockedByLabel,
    blockedByCatId,
    hitBounds,
  };
}

/**
 * Zero-allocation analytical camera occlusion check along the ray from
 * OrbitControls `target` -> `camera`. Pushes the camera inward in front of
 * solid walls/cliffs/columns or elevated terrain while preserving minimum
 * orbit clearance so the camera never tunnels inside island cliffs or props.
 */
export function resolveCameraOcclusionPoint(
  targetX: number,
  targetY: number,
  targetZ: number,
  camX: number,
  camY: number,
  camZ: number,
  layout: WorldPhysicsLayout,
  terrainHeightAt: ((x: number, z: number) => number) | undefined,
  out: PhysicsVec3
): boolean {
  const dx = camX - targetX;
  const dy = camY - targetY;
  const dz = camZ - targetZ;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq < 1e-5) {
    out.x = camX;
    out.y = camY;
    out.z = camZ;
    return false;
  }

  const totalDist = Math.sqrt(distSq);
  const minSafeT = Math.min(1, 2.2 / totalDist);
  const padT = Math.min(0.18, 0.55 / totalDist);
  let bestT = 1.0;

  // 1. Slab test against tall solid boxes (buildings, cliff walls, arches)
  for (let i = 0; i < layout.boxes.length; i += 1) {
    const b = layout.boxes[i];
    if (b.kind === 'pier' || b.kind === 'furniture' || b.kind === 'crate') continue;
    if (b.maxY - b.minY < 1.35) continue;
    if (b.maxX - b.minX < 0.45 && b.maxZ - b.minZ < 0.45) continue;

    let tMin = 0;
    let tMax = bestT;

    if (Math.abs(dx) < 1e-6) {
      if (targetX < b.minX || targetX > b.maxX) continue;
    } else {
      const inv = 1 / dx;
      let t1 = (b.minX - targetX) * inv;
      let t2 = (b.maxX - targetX) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = t1 > tMin ? t1 : tMin;
      tMax = t2 < tMax ? t2 : tMax;
      if (tMin > tMax) continue;
    }

    if (Math.abs(dy) < 1e-6) {
      if (targetY < b.minY || targetY > b.maxY) continue;
    } else {
      const inv = 1 / dy;
      let t1 = (b.minY - targetY) * inv;
      let t2 = (b.maxY - targetY) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = t1 > tMin ? t1 : tMin;
      tMax = t2 < tMax ? t2 : tMax;
      if (tMin > tMax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (targetZ < b.minZ || targetZ > b.maxZ) continue;
    } else {
      const inv = 1 / dz;
      let t1 = (b.minZ - targetZ) * inv;
      let t2 = (b.maxZ - targetZ) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = t1 > tMin ? t1 : tMin;
      tMax = t2 < tMax ? t2 : tMax;
      if (tMin > tMax) continue;
    }

    if (tMin > 0.04 && tMin < bestT) {
      const pulled = tMin - padT;
      bestT = pulled > minSafeT ? pulled : minSafeT;
    }
  }

  // 2. Ray vs large cylinders (lighthouse, cliff buttresses, observatory domes)
  const xzLenSq = dx * dx + dz * dz;
  if (xzLenSq > 1e-5) {
    for (let i = 0; i < layout.cylinders.length; i += 1) {
      const c = layout.cylinders[i];
      if (c.radius < 0.55 || c.maxY - c.minY < 1.6) continue;
      const ox = targetX - c.x;
      const oz = targetZ - c.z;
      const rSq = c.radius * c.radius;
      const bCoef = ox * dx + oz * dz;
      const cCoef = ox * ox + oz * oz - rSq;
      if (cCoef <= 0) continue; // target already inside radius
      const disc = bCoef * bCoef - xzLenSq * cCoef;
      if (disc <= 0) continue;
      const tHit = (-bCoef - Math.sqrt(disc)) / xzLenSq;
      if (tHit > 0.04 && tHit < bestT) {
        const hitY = targetY + dy * tHit;
        if (hitY >= c.minY && hitY <= c.maxY) {
          const pulled = tHit - padT;
          bestT = pulled > minSafeT ? pulled : minSafeT;
        }
      }
    }
  }

  // 3. Terrain slope clearance at camera endpoint + 5 samples
  let minCamY = -Infinity;
  if (terrainHeightAt) {
    for (let s = 1; s <= 5; s += 1) {
      const st = (s / 5) * bestT;
      const sx = targetX + dx * st;
      const sz = targetZ + dz * st;
      const sy = targetY + dy * st;
      const groundClear = terrainHeightAt(sx, sz) + 0.55;
      if (sy < groundClear && s === 5) {
        minCamY = groundClear;
      } else if (sy < groundClear - 0.15 && st > 0.25 && st < bestT) {
        const pulled = st - padT;
        bestT = pulled > minSafeT ? pulled : minSafeT;
      }
    }
  }

  out.x = targetX + dx * bestT;
  const candidateY = targetY + dy * bestT;
  out.y = candidateY < minCamY ? minCamY : candidateY;
  out.z = targetZ + dz * bestT;
  return bestT < 0.999 || out.y > camY + 0.01;
}

