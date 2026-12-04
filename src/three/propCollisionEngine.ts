import { ScenePropItem, SceneSpec } from '../types/learning';
import { TUNNEL_DIMENSIONS } from './catEnergyState';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface SolidPropBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  kind?: 'wall' | 'furniture' | 'landmark' | 'step' | 'prop';
}

export interface CatCollisionEnvelope {
  x: number;
  y: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
}

export const CAT_COLLISION_BASE_RADIUS = 0.42;
export const CAT_COLLISION_STANDING_HEIGHT = 1.86;
export const CAT_COLLISION_CROUCH_HEIGHT = 1.12;
const Y_EPSILON = 0.025;

export function getCatCollisionEnvelope(
  pos: Vec3Like,
  scale = 1,
  isCrouched = false
): CatCollisionEnvelope {
  const safeScale = Math.max(0.2, scale);
  const radius = CAT_COLLISION_BASE_RADIUS * safeScale;
  const height = (isCrouched ? CAT_COLLISION_CROUCH_HEIGHT : CAT_COLLISION_STANDING_HEIGHT) * safeScale;
  return {
    x: pos.x,
    y: pos.y,
    z: pos.z,
    radius,
    minY: pos.y,
    maxY: pos.y + height,
  };
}

function getBoxDimensions(boxSize: SceneSpec['boxSize']): { sx: number; sy: number; sz: number } {
  if (boxSize === 'tiny') return { sx: 0.56, sy: 0.62, sz: 0.56 };
  if (boxSize === 'adequate') return { sx: 1.22, sy: 1.0, sz: 1.18 };
  return { sx: 1.0, sy: 1.0, sz: 1.0 };
}

function getActivePropItemBox(spec: SceneSpec): SolidPropBox | null {
  const prop: ScenePropItem | undefined = spec.propItem;
  if (!prop || prop === 'hat' || prop === 'fish' || prop === 'window') return null;

  // Floor-standing larger props that should never overlap cats
  if (prop === 'piano') {
    if (spec.sceneId === 'classroom-lecture') {
      return {
        id: 'prop-piano',
        minX: 0.85 - 0.57,
        maxX: 0.85 + 0.57,
        minY: 0,
        maxY: 0.72,
        minZ: 0.42 - 0.34,
        maxZ: 0.42 + 0.34,
        kind: 'prop',
      };
    }
    return {
      id: 'prop-piano',
      minX: 0.78 - 0.57,
      maxX: 0.78 + 0.57,
      minY: 0,
      maxY: 0.72,
      minZ: 0.45 - 0.34,
      maxZ: 0.45 + 0.34,
      kind: 'prop',
    };
  }

  if (prop === 'mirror') {
    if (spec.sceneId === 'two-cats-exchange') {
      return {
        id: 'prop-mirror',
        minX: 0.05 - 0.24,
        maxX: 0.05 + 0.24,
        minY: 0,
        maxY: 0.92,
        minZ: -0.52 - 0.14,
        maxZ: -0.52 + 0.14,
        kind: 'prop',
      };
    }
    if (spec.sceneId === 'studio-neutral') {
      if ((spec.characterCount ?? 1) >= 2) {
        return {
          id: 'prop-mirror',
          minX: 0.05 - 0.24,
          maxX: 0.05 + 0.24,
          minY: 0,
          maxY: 0.92,
          minZ: -0.58 - 0.14,
          maxZ: -0.58 + 0.14,
          kind: 'prop',
        };
      }
      return {
        id: 'prop-mirror',
        minX: 0.78 - 0.22,
        maxX: 0.78 + 0.22,
        minY: 0,
        maxY: 0.92,
        minZ: 0.05 - 0.22,
        maxZ: 0.05 + 0.22,
        kind: 'prop',
      };
    }
  }

  return null;
}

export function getSolidPropBoxes(spec: SceneSpec): SolidPropBox[] {
  const boxes: SolidPropBox[] = [];

  switch (spec.sceneId) {
    case 'box-place':
    case 'tiny-vs-fit-box': {
      const boxCount = spec.propCount ?? 1;
      if (boxCount >= 2) {
        const centers =
          boxCount >= 3
            ? [
                { cx: -0.25, cz: 0.06, sc: 0.54 },
                { cx: 0.64, cz: 0.06, sc: 0.54 },
                { cx: 1.53, cz: 0.06, sc: 0.54 },
              ]
            : [
                { cx: -0.14, cz: 0.05, sc: 0.66 },
                { cx: 0.98, cz: 0.05, sc: 0.66 },
              ];
        centers.forEach(({ cx, cz, sc }, idx) => {
          const hw = (1.52 * sc) / 2;
          const hd = (1.38 * sc) / 2;
          boxes.push({
            id: `plural-box-${idx}`,
            minX: cx - hw,
            maxX: cx + hw,
            minY: 0,
            maxY: 0.78 * sc,
            minZ: cz - hd,
            maxZ: cz + hd,
            kind: 'wall',
          });
        });
        break;
      }

      const { sx, sy, sz } = getBoxDimensions(spec.boxSize);
      const halfW = (1.52 * sx) / 2;
      const halfD = (1.38 * sz) / 2;
      const h = 0.78 * sy;
      const wallT = 0.055;
      if (spec.boxSize === 'tiny') {
        boxes.push({
          id: 'tiny-box-solid',
          minX: -halfW,
          maxX: halfW,
          minY: 0,
          maxY: h,
          minZ: -halfD,
          maxZ: halfD,
          kind: 'wall',
        });
      } else {
        const tX = wallT * sx;
        const tZ = wallT * sz;
        boxes.push(
          {
            id: 'box-front-wall',
            minX: -halfW,
            maxX: halfW,
            minY: 0,
            maxY: h,
            minZ: halfD - tZ,
            maxZ: halfD,
            kind: 'wall',
          },
          {
            id: 'box-back-wall',
            minX: -halfW,
            maxX: halfW,
            minY: 0,
            maxY: h,
            minZ: -halfD,
            maxZ: -halfD + tZ,
            kind: 'wall',
          },
          {
            id: 'box-left-wall',
            minX: -halfW,
            maxX: -halfW + tX,
            minY: 0,
            maxY: h,
            minZ: -halfD + tZ,
            maxZ: halfD - tZ,
            kind: 'wall',
          },
          {
            id: 'box-right-wall',
            minX: halfW - tX,
            maxX: halfW,
            minY: 0,
            maxY: h,
            minZ: -halfD + tZ,
            maxZ: halfD - tZ,
            kind: 'wall',
          }
        );
      }
      break;
    }

    case 'table-counter': {
      // Tabletop deck (y = 0.91..1.05) + 4 support legs (y = 0..0.91)
      boxes.push({
        id: 'table-top',
        minX: -0.995,
        maxX: 0.995,
        minY: 0.91,
        maxY: 1.05,
        minZ: -0.76,
        maxZ: 0.76,
        kind: 'furniture',
      });
      const legOffsets: [number, number][] = [
        [-0.815, -0.58],
        [0.815, -0.58],
        [-0.815, 0.58],
        [0.815, 0.58],
      ];
      legOffsets.forEach(([lx, lz], idx) => {
        boxes.push({
          id: `table-leg-${idx}`,
          minX: lx - 0.068,
          maxX: lx + 0.068,
          minY: 0,
          maxY: 0.91,
          minZ: lz - 0.068,
          maxZ: lz + 0.068,
          kind: 'furniture',
        });
      });
      break;
    }

    case 'shop-counter': {
      // Shop counter body + overhang top (centered at z = 0.35)
      boxes.push(
        {
          id: 'shop-counter-body',
          minX: -1.13,
          maxX: 1.13,
          minY: 0,
          maxY: 0.87,
          minZ: -0.04,
          maxZ: 0.74,
          kind: 'furniture',
        },
        {
          id: 'shop-cash-register',
          minX: 0.41,
          maxX: 0.89,
          minY: 0.87,
          maxY: 1.3,
          minZ: 0.16,
          maxZ: 0.56,
          kind: 'prop',
        }
      );
      break;
    }

    case 'sofa': {
      // Sofa seat deck (underside clearance y < 0.58), backrest, armrests, and 4 legs
      boxes.push(
        {
          id: 'sofa-base',
          minX: -1.2,
          maxX: 1.2,
          minY: 0.58,
          maxY: 0.88,
          minZ: -0.675,
          maxZ: 0.375,
          kind: 'furniture',
        },
        {
          id: 'sofa-back',
          minX: -1.2,
          maxX: 1.2,
          minY: 0.81,
          maxY: 1.43,
          minZ: -0.68,
          maxZ: -0.42,
          kind: 'furniture',
        },
        {
          id: 'sofa-arm-left',
          minX: -1.2,
          maxX: -0.96,
          minY: 0.72,
          maxY: 1.2,
          minZ: -0.675,
          maxZ: 0.375,
          kind: 'furniture',
        },
        {
          id: 'sofa-arm-right',
          minX: 0.96,
          maxX: 1.2,
          minY: 0.72,
          maxY: 1.2,
          minZ: -0.675,
          maxZ: 0.375,
          kind: 'furniture',
        }
      );
      const legCoords: [number, number][] = [
        [-1.02, -0.53],
        [1.02, -0.53],
        [-1.02, 0.23],
        [1.02, 0.23],
      ];
      legCoords.forEach(([lx, lz], idx) => {
        boxes.push({
          id: `sofa-leg-${idx}`,
          minX: lx - 0.055,
          maxX: lx + 0.055,
          minY: 0,
          maxY: 0.58,
          minZ: lz - 0.055,
          maxZ: lz + 0.055,
          kind: 'furniture',
        });
      });
      break;
    }

    case 'doorway': {
      boxes.push(
        {
          id: 'door-jamb-left',
          minX: -0.07,
          maxX: 0.07,
          minY: 0,
          maxY: 2.35,
          minZ: -0.33,
          maxZ: -0.17,
          kind: 'wall',
        },
        {
          id: 'door-jamb-right',
          minX: 1.29,
          maxX: 1.43,
          minY: 0,
          maxY: 2.35,
          minZ: -0.33,
          maxZ: -0.17,
          kind: 'wall',
        },
        {
          id: 'door-leaf-ajar',
          minX: 0.15,
          maxX: 1.32,
          minY: 0,
          maxY: 2.22,
          minZ: -0.29,
          maxZ: 0.23,
          kind: 'wall',
        }
      );
      break;
    }

    case 'calendar-clock': {
      boxes.push({
        id: 'calendar-clock-stand',
        minX: 0.06,
        maxX: 1.44,
        minY: 0,
        maxY: 1.49,
        minZ: -0.51,
        maxZ: 0.21,
        kind: 'landmark',
      });
      break;
    }

    case 'word-blocks': {
      boxes.push(
        {
          id: 'word-blocks-stand',
          minX: 0.08,
          maxX: 1.44,
          minY: 0,
          maxY: 1.41,
          minZ: -0.42,
          maxZ: 0.3,
          kind: 'landmark',
        },
        {
          id: 'word-blocks-magnifier',
          minX: 1.28,
          maxX: 1.74,
          minY: 0,
          maxY: 0.96,
          minZ: -0.04,
          maxZ: 0.42,
          kind: 'prop',
        }
      );
      break;
    }

    case 'tunnel-path': {
      const { wallHeight, archRadius, length } = TUNNEL_DIMENSIONS;
      const halfL = length / 2;
      boxes.push(
        {
          id: 'tunnel-wall-front',
          minX: -halfL - 0.06,
          maxX: halfL + 0.06,
          minY: 0,
          maxY: wallHeight + 0.04,
          minZ: -0.05 + archRadius - 0.08,
          maxZ: -0.05 + archRadius + 0.08,
          kind: 'wall',
        },
        {
          id: 'tunnel-wall-back',
          minX: -halfL - 0.06,
          maxX: halfL + 0.06,
          minY: 0,
          maxY: wallHeight + 0.04,
          minZ: -0.05 - archRadius - 0.08,
          maxZ: -0.05 - archRadius + 0.08,
          kind: 'wall',
        }
      );
      break;
    }

    case 'stairs': {
      for (let i = 0; i < 4; i++) {
        const cx = -0.9 + i * 0.6;
        const stepH = 0.26 * (i + 1);
        boxes.push({
          id: `stair-step-${i}`,
          minX: cx - 0.31,
          maxX: cx + 0.31,
          minY: 0,
          maxY: stepH,
          minZ: -0.6,
          maxZ: 0.6,
          kind: 'step',
        });
      }
      break;
    }

    case 'fence': {
      boxes.push(
        {
          id: 'fence-rails',
          minX: -1.08,
          maxX: 1.08,
          minY: 0,
          maxY: 0.74,
          minZ: -0.04,
          maxZ: 0.04,
          kind: 'wall',
        },
        {
          id: 'fence-post-left',
          minX: -1.02,
          maxX: -0.88,
          minY: 0,
          maxY: 0.92,
          minZ: -0.07,
          maxZ: 0.07,
          kind: 'wall',
        },
        {
          id: 'fence-post-right',
          minX: 0.88,
          maxX: 1.02,
          minY: 0,
          maxY: 0.92,
          minZ: -0.07,
          maxZ: 0.07,
          kind: 'wall',
        }
      );
      break;
    }

    case 'rug-chair': {
      boxes.push({
        id: 'rug-chair-obstacle',
        minX: -0.28,
        maxX: 0.48,
        minY: 0,
        maxY: 1.22,
        minZ: -0.98,
        maxZ: -0.26,
        kind: 'furniture',
      });
      break;
    }

    case 'requester-path': {
      boxes.push({
        id: 'requester-far-crate',
        minX: 0.825,
        maxX: 1.675,
        minY: 0,
        maxY: 0.45,
        minZ: -0.575,
        maxZ: 0.275,
        kind: 'landmark',
      });
      break;
    }

    case 'fish-meal': {
      boxes.push({
        id: 'fish-meal-bowl',
        minX: 0.36,
        maxX: 1.0,
        minY: 0,
        maxY: 0.24,
        minZ: 0.13,
        maxZ: 0.77,
        kind: 'prop',
      });
      break;
    }

    case 'fallen-bowl': {
      boxes.push({
        id: 'fallen-bowl-mesh',
        minX: 0.58,
        maxX: 1.18,
        minY: 0,
        maxY: 0.42,
        minZ: 0.02,
        maxZ: 0.62,
        kind: 'prop',
      });
      break;
    }

    case 'bird-perch': {
      boxes.push({
        id: 'bird-perch-stand',
        minX: 0.8,
        maxX: 1.44,
        minY: 0,
        maxY: 1.65,
        minZ: -0.67,
        maxZ: -0.03,
        kind: 'landmark',
      });
      break;
    }

    case 'classroom-lecture': {
      boxes.push(
        {
          id: 'classroom-podium',
          minX: -1.36,
          maxX: -0.2,
          minY: 0,
          maxY: 0.22,
          minZ: -0.26,
          maxZ: 0.66,
          kind: 'furniture',
        },
        {
          id: 'classroom-easel',
          minX: -0.5,
          maxX: 1.14,
          minY: 0,
          maxY: 2.24,
          minZ: -0.75,
          maxZ: -0.4,
          kind: 'landmark',
        },
        {
          id: 'classroom-book-stack',
          minX: 1.3,
          maxX: 1.8,
          minY: 0,
          maxY: 0.68,
          minZ: -0.42,
          maxZ: 0.18,
          kind: 'prop',
        }
      );
      break;
    }

    case 'cushion-stool': {
      boxes.push(
        {
          id: 'cushion-base',
          minX: -1.2,
          maxX: 0.64,
          minY: 0,
          maxY: 0.28,
          minZ: -0.72,
          maxZ: 0.88,
          kind: 'furniture',
        },
        {
          id: 'stool-top-and-legs',
          minX: 0.47,
          maxX: 1.43,
          minY: 0,
          maxY: 0.74,
          minZ: -0.56,
          maxZ: 0.4,
          kind: 'furniture',
        }
      );
      break;
    }

    case 'passive-stage': {
      boxes.push(
        {
          id: 'passive-receiver-plinth',
          minX: -0.24,
          maxX: 1.14,
          minY: 0,
          maxY: 0.4,
          minZ: -0.64,
          maxZ: 0.74,
          kind: 'landmark',
        },
        {
          id: 'passive-side-crate',
          minX: -1.4,
          maxX: -0.84,
          minY: 0,
          maxY: 0.42,
          minZ: -0.86,
          maxZ: -0.3,
          kind: 'prop',
        }
      );
      break;
    }

    case 'clause-bridge': {
      boxes.push(
        {
          id: 'clause-left-plinth',
          minX: -1.44,
          maxX: -0.52,
          minY: 0,
          maxY: 0.38,
          minZ: -0.36,
          maxZ: 0.52,
          kind: 'landmark',
        },
        {
          id: 'clause-right-plinth',
          minX: 0.52,
          maxX: 1.44,
          minY: 0,
          maxY: 0.52,
          minZ: -0.36,
          maxZ: 0.52,
          kind: 'landmark',
        },
        {
          id: 'clause-bridge-deck',
          minX: -0.59,
          maxX: 0.59,
          minY: 0.22,
          maxY: 0.34,
          minZ: -0.2,
          maxZ: 0.36,
          kind: 'landmark',
        },
        {
          id: 'clause-signboard',
          minX: -1.15,
          maxX: 1.15,
          minY: 0,
          maxY: 2.3,
          minZ: -0.87,
          maxZ: -0.77,
          kind: 'wall',
        }
      );
      break;
    }

    case 'cozy-lounge': {
      // Bookshelves at back wall, low center coffee table, and lower sofa seat frames (y < 0.49)
      // so both cats seated on the cushions at y = 0.50 stay cleanly supported above without clipping!
      boxes.push(
        {
          id: 'lounge-bookshelf-left',
          minX: -2.07,
          maxX: -0.85,
          minY: 0,
          maxY: 2.04,
          minZ: -1.72,
          maxZ: -1.32,
          kind: 'furniture',
        },
        {
          id: 'lounge-bookshelf-right',
          minX: 0.85,
          maxX: 2.07,
          minY: 0,
          maxY: 2.04,
          minZ: -1.72,
          maxZ: -1.32,
          kind: 'furniture',
        },
        {
          id: 'lounge-coffee-table',
          minX: -0.43,
          maxX: 0.43,
          minY: 0,
          maxY: 0.48,
          minZ: -0.01,
          maxZ: 0.85,
          kind: 'furniture',
        },
        {
          id: 'lounge-sofa-left-base',
          minX: -1.66,
          maxX: -0.78,
          minY: 0,
          maxY: 0.48,
          minZ: -0.28,
          maxZ: 0.64,
          kind: 'furniture',
        },
        {
          id: 'lounge-sofa-right-base',
          minX: 0.78,
          maxX: 1.66,
          minY: 0,
          maxY: 0.48,
          minZ: -0.28,
          maxZ: 0.64,
          kind: 'furniture',
        }
      );
      break;
    }

    default:
      break;
  }

  const propBox = getActivePropItemBox(spec);
  if (propBox) {
    boxes.push(propBox);
  }

  return boxes;
}

function getBoxPenetration(
  env: CatCollisionEnvelope,
  box: SolidPropBox
): {
  intersects: boolean;
  pushX: number;
  pushZ: number;
  depth: number;
} {
  // Check vertical interval overlap first (allows standing on top or crouching cleanly underneath)
  const yOverlaps = env.minY < box.maxY - Y_EPSILON && env.maxY > box.minY + Y_EPSILON;
  if (!yOverlaps) {
    return { intersects: false, pushX: 0, pushZ: 0, depth: 0 };
  }

  // When elevated on stairs, use paw-footprint radius for the next single riser (+0.26m)
  const effectiveRadius =
    box.kind === 'step' && env.minY > 0.02 && env.minY >= box.maxY - 0.27
      ? env.radius * 0.52
      : env.radius;

  // Circle (cat floor footprint) vs. AABB in XZ plane
  const closestX = Math.max(box.minX, Math.min(env.x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(env.z, box.maxZ));
  const dx = env.x - closestX;
  const dz = env.z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= effectiveRadius * effectiveRadius - 1e-6) {
    return { intersects: false, pushX: 0, pushZ: 0, depth: 0 };
  }

  // Inside or overlapping box in XZ
  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const pushDist = effectiveRadius - dist + 0.015;
    return {
      intersects: true,
      pushX: (dx / dist) * pushDist,
      pushZ: (dz / dist) * pushDist,
      depth: pushDist,
    };
  }

  // Center is strictly inside AABB: push out along nearest face
  const dLeft = Math.abs(env.x - box.minX);
  const dRight = Math.abs(box.maxX - env.x);
  const dBack = Math.abs(env.z - box.minZ);
  const dFront = Math.abs(box.maxZ - env.z);
  const minEdge = Math.min(dLeft, dRight, dBack, dFront);

  if (minEdge === dLeft) {
    const push = -(dLeft + effectiveRadius + 0.015);
    return { intersects: true, pushX: push, pushZ: 0, depth: Math.abs(push) };
  }
  if (minEdge === dRight) {
    const push = dRight + effectiveRadius + 0.015;
    return { intersects: true, pushX: push, pushZ: 0, depth: Math.abs(push) };
  }
  if (minEdge === dBack) {
    const push = -(dBack + effectiveRadius + 0.015);
    return { intersects: true, pushX: 0, pushZ: push, depth: Math.abs(push) };
  }
  const push = dFront + effectiveRadius + 0.015;
  return { intersects: true, pushX: 0, pushZ: push, depth: Math.abs(push) };
}

export function checkCatPropCollision(
  spec: SceneSpec,
  pos: Vec3Like,
  scale = 1,
  options?: { isCrouched?: boolean }
): {
  colliding: boolean;
  hitIds: string[];
  maxPenetration: number;
} {
  const boxes = getSolidPropBoxes(spec);
  if (boxes.length === 0) {
    return { colliding: false, hitIds: [], maxPenetration: 0 };
  }
  const env = getCatCollisionEnvelope(pos, scale, Boolean(options?.isCrouched));
  const hitIds: string[] = [];
  let maxPenetration = 0;

  for (const box of boxes) {
    const pen = getBoxPenetration(env, box);
    if (pen.intersects) {
      hitIds.push(box.id);
      if (pen.depth > maxPenetration) {
        maxPenetration = pen.depth;
      }
    }
  }

  return {
    colliding: hitIds.length > 0,
    hitIds,
    maxPenetration,
  };
}

export function resolveCatSolidCollision(
  spec: SceneSpec,
  pos: Vec3Like,
  scale = 1,
  options?: { isCrouched?: boolean }
): { x: number; y: number; z: number } {
  const boxes = getSolidPropBoxes(spec);
  if (boxes.length === 0) {
    return { x: pos.x, y: pos.y, z: pos.z };
  }

  const isCrouched = Boolean(options?.isCrouched);
  let x = pos.x;
  let y = pos.y;
  let z = pos.z;

  // Iterative horizontal separation (up to 4 passes for corner/multi-box contacts)
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const box of boxes) {
      const env = getCatCollisionEnvelope({ x, y, z }, scale, isCrouched);
      const pen = getBoxPenetration(env, box);
      if (pen.intersects) {
        x += pen.pushX;
        z += pen.pushZ;
        moved = true;
      }
    }
    if (!moved) break;
  }

  // If residual corner trap remains (rare multi-wall sandwich), step out to safe scene anchor
  const check = checkCatPropCollision(spec, { x, y, z }, scale, { isCrouched });
  if (check.colliding) {
    const safe = getSafeSceneIdleAnchor(spec);
    const safeCheck = checkCatPropCollision(spec, safe, scale, { isCrouched });
    if (!safeCheck.colliding) {
      return safe;
    }
  }

  return { x, y, z };
}

export function getSafeSceneIdleAnchor(spec: SceneSpec): { x: number; y: number; z: number } {
  switch (spec.sceneId) {
    case 'shop-counter':
      return { x: -0.15, y: 0, z: -0.58 };
    case 'table-counter':
      return { x: -1.52, y: 0, z: 0.14 };
    case 'sofa':
      return { x: -1.66, y: 0, z: 0.42 };
    case 'box-place':
    case 'tiny-vs-fit-box':
      return { x: -1.42, y: 0, z: 0.14 };
    case 'doorway':
      return { x: -0.52, y: 0, z: 0.18 };
    case 'calendar-clock':
      return { x: -0.52, y: 0, z: 0.15 };
    case 'word-blocks':
      return { x: -0.68, y: 0, z: 0.18 };
    case 'tunnel-path':
      return { x: -1.54, y: 0, z: 0.08 };
    case 'stairs':
      return { x: -1.68, y: 0, z: 0.06 };
    case 'fence':
      return { x: -0.45, y: 0, z: -0.68 };
    case 'rug-chair':
      return { x: 0, y: 0, z: 0.24 };
    case 'requester-path':
      return { x: -0.92, y: 0, z: 0.14 };
    case 'classroom-lecture':
      return { x: -0.78, y: 0.22, z: 0.22 };
    case 'cushion-stool':
      return { x: -0.28, y: 0.28, z: 0.08 };
    case 'passive-stage':
      return { x: -0.76, y: 0, z: 0.24 };
    case 'clause-bridge':
      return { x: 0, y: 0.34, z: 0.08 };
    case 'fish-meal':
      return { x: -0.35, y: 0, z: 0.15 };
    case 'fallen-bowl':
      return { x: -0.38, y: 0, z: 0.12 };
    case 'bird-perch':
      return { x: -0.55, y: 0, z: 0.18 };
    case 'toy-back':
      return { x: 0, y: 0, z: 0.12 };
    case 'cozy-lounge':
      return { x: -1.11, y: 0.5, z: 0.29 };
    default:
      if (spec.propItem === 'piano' || spec.propItem === 'mirror') {
        return { x: -0.28, y: 0, z: 0.08 };
      }
      return { x: 0, y: 0, z: 0.08 };
  }
}
