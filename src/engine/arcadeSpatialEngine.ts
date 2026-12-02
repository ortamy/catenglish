import { CatMood } from '../types/learning';

export type ArcadePropKind =
  | 'mint-box'
  | 'wooden-table'
  | 'coral-fish'
  | 'yarn-ball'
  | 'cozy-cushion'
  | 'gift-parcel'
  | 'tunnel-arch'
  | 'milk-bowl';

export type ArcadePropCategory = 'container' | 'surface' | 'toy' | 'arch';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ArcadePropMeta {
  kind: ArcadePropKind;
  label: string;
  articleLabel: string;
  ruLabel: string;
  category: ArcadePropCategory;
  shortHint: string;
  accentColor: string;
  halfExtents: { hx: number; hy: number; hz: number };
  /** Y level where smaller props rest when placed inside this container */
  interiorFloorY?: number;
  /** Y level where props rest when stacked on top of this surface */
  surfaceTopY?: number;
  /** Vertical clearance below top structure for 'under' preposition */
  underClearanceY?: number;
  /** Inner half-width for fitting under legs/arches */
  underInnerHalfX?: number;
  underInnerHalfZ?: number;
}

export interface ArcadePlacedObject {
  uid: string;
  kind: ArcadePropKind;
  label: string;
  position: Vec3;
  rotationY: number;
}

export interface ArcadeCatState {
  position: Vec3;
  rotationY: number;
  mood: CatMood;
}

export type SpatialPreposition =
  | 'in'
  | 'on'
  | 'under'
  | 'above'
  | 'between'
  | 'in front of'
  | 'behind'
  | 'next to'
  | 'near'
  | 'far from';

export interface PrepositionRelation {
  preposition: SpatialPreposition;
  targetKind: 'cat' | 'prop';
  targetUid?: string;
  targetLabel: string;
  badgeText: string;
  sentence: string;
}

export interface ArcadeSpatialAnalysis {
  objectUid: string;
  objectLabel: string;
  coordinates: Vec3;
  distanceFromCat: number;
  horizontalDistanceFromCat: number;
  primaryPreposition: SpatialPreposition;
  catRelation: PrepositionRelation;
  propRelations: PrepositionRelation[];
  allLabels: PrepositionRelation[];
  summarySentence: string;
}

export interface ArcadeChallenge {
  id: string;
  prompt: string;
  targetPreposition: SpatialPreposition;
  subjectKind?: ArcadePropKind;
  anchorKind?: ArcadePropKind | 'cat';
  hint: string;
}

export const ARENA_BOUNDS = {
  minX: -3.0,
  maxX: 3.0,
  minY: 0,
  maxY: 2.4,
  minZ: -2.5,
  maxZ: 2.5,
};

export const CAT_BOUNDING = {
  centerHeight: 0.72,
  topY: 1.58,
  halfRadius: 0.52,
};

export const ARCADE_PROP_CATALOG: Record<ArcadePropKind, ArcadePropMeta> = {
  'mint-box': {
    kind: 'mint-box',
    label: 'Mint Box',
    articleLabel: 'the mint box',
    ruLabel: 'мятная коробка',
    category: 'container',
    shortHint: 'Drop small toys inside or sit beside it',
    accentColor: '#73D5A8',
    halfExtents: { hx: 0.68, hy: 0.36, hz: 0.62 },
    interiorFloorY: 0.06,
  },
  'wooden-table': {
    kind: 'wooden-table',
    label: 'Wooden Table',
    articleLabel: 'the wooden table',
    ruLabel: 'деревянный стол',
    category: 'surface',
    shortHint: 'Place objects on top or hide under it',
    accentColor: '#DEC29E',
    halfExtents: { hx: 0.88, hy: 0.48, hz: 0.68 },
    surfaceTopY: 0.96,
    underClearanceY: 0.82,
    underInnerHalfX: 0.68,
    underInnerHalfZ: 0.48,
  },
  'coral-fish': {
    kind: 'coral-fish',
    label: 'Coral Fish',
    articleLabel: 'the coral fish',
    ruLabel: 'игрушечная рыбка',
    category: 'toy',
    shortHint: 'Great for in, on, under, or above tests',
    accentColor: '#F4726C',
    halfExtents: { hx: 0.32, hy: 0.16, hz: 0.18 },
  },
  'yarn-ball': {
    kind: 'yarn-ball',
    label: 'Yarn Ball',
    articleLabel: 'the yarn ball',
    ruLabel: 'клубок пряжи',
    category: 'toy',
    shortHint: 'Roll next to, between, or inside props',
    accentColor: '#38BDF8',
    halfExtents: { hx: 0.24, hy: 0.24, hz: 0.24 },
  },
  'cozy-cushion': {
    kind: 'cozy-cushion',
    label: 'Cozy Cushion',
    articleLabel: 'the cozy cushion',
    ruLabel: 'мягкая подушка',
    category: 'surface',
    shortHint: 'Soft surface for resting toys or the cat',
    accentColor: '#5BC294',
    halfExtents: { hx: 0.68, hy: 0.12, hz: 0.58 },
    surfaceTopY: 0.24,
  },
  'gift-parcel': {
    kind: 'gift-parcel',
    label: 'Gift Parcel',
    articleLabel: 'the gift parcel',
    ruLabel: 'подарочная коробка',
    category: 'surface',
    shortHint: 'Flat-top crate for stacking & comparing',
    accentColor: '#F59E0B',
    halfExtents: { hx: 0.4, hy: 0.28, hz: 0.4 },
    surfaceTopY: 0.56,
  },
  'tunnel-arch': {
    kind: 'tunnel-arch',
    label: 'Tunnel Arch',
    articleLabel: 'the tunnel arch',
    ruLabel: 'туннель-арка',
    category: 'arch',
    shortHint: 'Tuck items inside/under or float above',
    accentColor: '#80DCAF',
    halfExtents: { hx: 0.86, hy: 0.44, hz: 0.58 },
    surfaceTopY: 0.88,
    underClearanceY: 0.72,
    underInnerHalfX: 0.78,
    underInnerHalfZ: 0.46,
  },
  'milk-bowl': {
    kind: 'milk-bowl',
    label: 'Milk Bowl',
    articleLabel: 'the milk bowl',
    ruLabel: 'миска с молоком',
    category: 'container',
    shortHint: 'Place near the cat or inspect inside',
    accentColor: '#E2E8F0',
    halfExtents: { hx: 0.34, hy: 0.13, hz: 0.34 },
    interiorFloorY: 0.12,
  },
};

export const ARCADE_PROP_LIST: ArcadePropMeta[] = Object.values(ARCADE_PROP_CATALOG);

export const ARCADE_CHALLENGES: ArcadeChallenge[] = [
  {
    id: 'ch-on-table',
    prompt: 'Place a toy ON the Wooden Table',
    targetPreposition: 'on',
    anchorKind: 'wooden-table',
    hint: 'Drag a toy directly over the Wooden Table surface so it lands on top.',
  },
  {
    id: 'ch-in-box',
    prompt: 'Drop an object IN the Mint Box',
    targetPreposition: 'in',
    anchorKind: 'mint-box',
    hint: 'Drag the Coral Fish or Yarn Ball inside the open walls of the Mint Box.',
  },
  {
    id: 'ch-under-table',
    prompt: 'Hide an object UNDER the Wooden Table',
    targetPreposition: 'under',
    anchorKind: 'wooden-table',
    hint: 'Keep elevation at Y = 0.00 and slide a small toy beneath the Wooden Table.',
  },
  {
    id: 'ch-above-cat',
    prompt: 'Lift an object ABOVE the Cat',
    targetPreposition: 'above',
    anchorKind: 'cat',
    hint: 'Use the Elevation (Y) slider or Shift+Drag to float a toy over the Cat.',
  },
  {
    id: 'ch-in-front-cat',
    prompt: 'Set an object IN FRONT OF the Cat',
    targetPreposition: 'in front of',
    anchorKind: 'cat',
    hint: 'Drag an object forward toward the Cat’s nose (+Z direction).',
  },
  {
    id: 'ch-behind-cat',
    prompt: 'Move an object BEHIND the Cat',
    targetPreposition: 'behind',
    anchorKind: 'cat',
    hint: 'Drag an object behind the Cat’s tail (-Z direction).',
  },
];

export function roundCoord(val: number): number {
  const r = Math.round(val * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}

export function clampArenaPosition(pos: Vec3): Vec3 {
  return {
    x: roundCoord(Math.max(ARENA_BOUNDS.minX, Math.min(ARENA_BOUNDS.maxX, pos.x))),
    y: roundCoord(Math.max(ARENA_BOUNDS.minY, Math.min(ARENA_BOUNDS.maxY, pos.y))),
    z: roundCoord(Math.max(ARENA_BOUNDS.minZ, Math.min(ARENA_BOUNDS.maxZ, pos.z))),
  };
}

/**
 * Determines the natural resting Y coordinate when dragging/dropping an object
 * at (x, z) over the studio floor or existing props.
 */
export function resolveSupportSurfaceY(
  x: number,
  z: number,
  movingUid: string,
  movingKind: ArcadePropKind,
  placedObjects: ArcadePlacedObject[],
  preferUnder = false
): number {
  const movingMeta = ARCADE_PROP_CATALOG[movingKind];
  const isSmallItem =
    movingMeta.halfExtents.hx <= 0.45 && movingMeta.halfExtents.hz <= 0.45;

  let bestY = 0;

  for (const other of placedObjects) {
    if (other.uid === movingUid) continue;
    const otherMeta = ARCADE_PROP_CATALOG[other.kind];
    const dx = Math.abs(x - other.position.x);
    const dz = Math.abs(z - other.position.z);

    // Inside open container (mint-box or milk-bowl)
    if (
      otherMeta.category === 'container' &&
      otherMeta.interiorFloorY !== undefined &&
      isSmallItem &&
      dx <= otherMeta.halfExtents.hx * 0.72 &&
      dz <= otherMeta.halfExtents.hz * 0.72
    ) {
      const candidateY = other.position.y + otherMeta.interiorFloorY;
      if (candidateY > bestY) {
        bestY = candidateY;
      }
      continue;
    }

    // Stacking onto a surface (wooden-table, cozy-cushion, gift-parcel, tunnel-arch top)
    if (otherMeta.surfaceTopY !== undefined) {
      const canTuckUnder =
        preferUnder &&
        otherMeta.underClearanceY !== undefined &&
        movingMeta.halfExtents.hy * 2 <= otherMeta.underClearanceY;

      if (canTuckUnder) continue;

      // Avoid putting huge furniture on top of a tiny cushion or parcel
      if (
        movingMeta.halfExtents.hx > otherMeta.halfExtents.hx + 0.15 &&
        otherMeta.kind !== 'wooden-table'
      ) {
        continue;
      }

      if (
        dx <= otherMeta.halfExtents.hx * 0.88 &&
        dz <= otherMeta.halfExtents.hz * 0.88
      ) {
        const candidateY = other.position.y + otherMeta.surfaceTopY;
        if (candidateY > bestY) {
          bestY = candidateY;
        }
      }
    }
  }

  return roundCoord(bestY);
}

/**
 * Computes Euclidean distance between an object's center and the Cat's body center,
 * plus horizontal floor distance.
 */
export function computeCatDistances(
  objPos: Vec3,
  objKind: ArcadePropKind,
  catPos: Vec3
): { distance3d: number; distanceXZ: number } {
  const meta = ARCADE_PROP_CATALOG[objKind];
  const objCenterY = objPos.y + meta.halfExtents.hy;
  const catCenterY = catPos.y + CAT_BOUNDING.centerHeight;

  const dx = objPos.x - catPos.x;
  const dy = objCenterY - catCenterY;
  const dz = objPos.z - catPos.z;

  return {
    distance3d: roundCoord(Math.hypot(dx, dy, dz)),
    distanceXZ: roundCoord(Math.hypot(dx, dz)),
  };
}

function classifyCatRelativeRelation(
  obj: ArcadePlacedObject,
  cat: ArcadeCatState,
  distanceXZ: number
): PrepositionRelation {
  const meta = ARCADE_PROP_CATALOG[obj.kind];
  const objTopY = obj.position.y + meta.halfExtents.hy * 2;
  const dx = obj.position.x - cat.position.x;
  const dz = obj.position.z - cat.position.z;

  // Cat's forward direction in Three.js world space given rotationY
  const forwardX = Math.sin(cat.rotationY);
  const forwardZ = Math.cos(cat.rotationY);
  const rightX = Math.cos(cat.rotationY);
  const rightZ = -Math.sin(cat.rotationY);

  const forwardDot = dx * forwardX + dz * forwardZ;
  const sideDot = dx * rightX + dz * rightZ;

  // 1. Floating directly above the cat
  if (
    obj.position.y >= cat.position.y + CAT_BOUNDING.topY * 0.82 &&
    distanceXZ <= 0.95
  ) {
    return {
      preposition: 'above',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'ABOVE Cat',
      sentence: `${capitalize(meta.articleLabel)} is above the cat.`,
    };
  }

  // 2. If the object is a container/surface and the cat sits IN/ON/UNDER it!
  if (
    meta.category === 'container' &&
    Math.abs(dx) <= meta.halfExtents.hx * 0.72 &&
    Math.abs(dz) <= meta.halfExtents.hz * 0.72 &&
    cat.position.y >= obj.position.y
  ) {
    return {
      preposition: 'in',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'Cat IN ' + meta.label,
      sentence: `The cat is in ${meta.articleLabel}.`,
    };
  }

  if (
    meta.underClearanceY !== undefined &&
    Math.abs(dx) <= (meta.underInnerHalfX ?? meta.halfExtents.hx * 0.8) &&
    Math.abs(dz) <= (meta.underInnerHalfZ ?? meta.halfExtents.hz * 0.8) &&
    cat.position.y < obj.position.y + meta.underClearanceY * 0.65
  ) {
    return {
      preposition: 'under',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'Cat UNDER ' + meta.label,
      sentence: `The cat is under ${meta.articleLabel}.`,
    };
  }

  if (
    meta.surfaceTopY !== undefined &&
    Math.abs(dx) <= meta.halfExtents.hx * 0.85 &&
    Math.abs(dz) <= meta.halfExtents.hz * 0.85 &&
    cat.position.y >= obj.position.y + meta.surfaceTopY - 0.15
  ) {
    return {
      preposition: 'on',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'Cat ON ' + meta.label,
      sentence: `The cat is on ${meta.articleLabel}.`,
    };
  }

  // 3. Hovering well above floor level even slightly offset
  if (obj.position.y >= 1.25 && objTopY > cat.position.y + 1.45 && distanceXZ <= 1.5) {
    return {
      preposition: 'above',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'ABOVE Cat',
      sentence: `${capitalize(meta.articleLabel)} is above the cat.`,
    };
  }

  // 4. Directional & proximity relations around the cat
  if (distanceXZ >= 2.25) {
    return {
      preposition: 'far from',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'FAR FROM Cat',
      sentence: `${capitalize(meta.articleLabel)} is far from the cat.`,
    };
  }

  const absForward = Math.abs(forwardDot);
  const absSide = Math.abs(sideDot);

  if (forwardDot > 0.35 && absForward >= absSide * 0.85) {
    return {
      preposition: 'in front of',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'IN FRONT OF Cat',
      sentence: `${capitalize(meta.articleLabel)} is in front of the cat.`,
    };
  }

  if (forwardDot < -0.35 && absForward >= absSide * 0.85) {
    return {
      preposition: 'behind',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'BEHIND Cat',
      sentence: `${capitalize(meta.articleLabel)} is behind the cat.`,
    };
  }

  if (distanceXZ <= 1.35) {
    return {
      preposition: 'next to',
      targetKind: 'cat',
      targetLabel: 'Cat',
      badgeText: 'NEXT TO Cat',
      sentence: `${capitalize(meta.articleLabel)} is next to the cat.`,
    };
  }

  return {
    preposition: 'near',
    targetKind: 'cat',
    targetLabel: 'Cat',
    badgeText: 'NEAR Cat',
    sentence: `${capitalize(meta.articleLabel)} is near the cat.`,
  };
}

function classifyPropToPropRelations(
  obj: ArcadePlacedObject,
  allObjects: ArcadePlacedObject[],
  catPos: Vec3
): PrepositionRelation[] {
  const relations: PrepositionRelation[] = [];
  const meta = ARCADE_PROP_CATALOG[obj.kind];
  const objTopY = obj.position.y + meta.halfExtents.hy * 2;

  for (const other of allObjects) {
    if (other.uid === obj.uid) continue;
    const otherMeta = ARCADE_PROP_CATALOG[other.kind];
    const dx = obj.position.x - other.position.x;
    const dz = obj.position.z - other.position.z;
    const absDx = Math.abs(dx);
    const absDz = Math.abs(dz);
    const distXZ = Math.hypot(dx, dz);

    // 1. IN container (mint-box or milk-bowl)
    if (
      otherMeta.category === 'container' &&
      absDx <= otherMeta.halfExtents.hx * 0.76 &&
      absDz <= otherMeta.halfExtents.hz * 0.76 &&
      obj.position.y >= other.position.y &&
      obj.position.y <= other.position.y + otherMeta.halfExtents.hy * 1.4
    ) {
      relations.push({
        preposition: 'in',
        targetKind: 'prop',
        targetUid: other.uid,
        targetLabel: otherMeta.label,
        badgeText: `IN ${otherMeta.label}`,
        sentence: `${capitalize(meta.articleLabel)} is in ${otherMeta.articleLabel}.`,
      });
      continue;
    }

    // 2. UNDER table / tunnel-arch
    if (
      otherMeta.underClearanceY !== undefined &&
      absDx <= (otherMeta.underInnerHalfX ?? otherMeta.halfExtents.hx * 0.82) &&
      absDz <= (otherMeta.underInnerHalfZ ?? otherMeta.halfExtents.hz * 0.82) &&
      obj.position.y >= other.position.y - 0.05 &&
      objTopY <= other.position.y + otherMeta.underClearanceY + 0.06
    ) {
      relations.push({
        preposition: 'under',
        targetKind: 'prop',
        targetUid: other.uid,
        targetLabel: otherMeta.label,
        badgeText: `UNDER ${otherMeta.label}`,
        sentence: `${capitalize(meta.articleLabel)} is under ${otherMeta.articleLabel}.`,
      });
      continue;
    }

    // 3. ON surface (wooden-table, cozy-cushion, gift-parcel, tunnel-arch top)
    if (
      otherMeta.surfaceTopY !== undefined &&
      absDx <= otherMeta.halfExtents.hx * 0.92 &&
      absDz <= otherMeta.halfExtents.hz * 0.92
    ) {
      const surfaceY = other.position.y + otherMeta.surfaceTopY;
      if (Math.abs(obj.position.y - surfaceY) <= 0.14) {
        relations.push({
          preposition: 'on',
          targetKind: 'prop',
          targetUid: other.uid,
          targetLabel: otherMeta.label,
          badgeText: `ON ${otherMeta.label}`,
          sentence: `${capitalize(meta.articleLabel)} is on ${otherMeta.articleLabel}.`,
        });
        continue;
      }
      // Floating clearly above surface without touching
      if (obj.position.y > surfaceY + 0.18) {
        relations.push({
          preposition: 'above',
          targetKind: 'prop',
          targetUid: other.uid,
          targetLabel: otherMeta.label,
          badgeText: `ABOVE ${otherMeta.label}`,
          sentence: `${capitalize(meta.articleLabel)} is above ${otherMeta.articleLabel}.`,
        });
        continue;
      }
    }

    // 4. ABOVE another prop (even non-surface prop)
    const otherTopY = other.position.y + otherMeta.halfExtents.hy * 2;
    if (
      absDx <= Math.max(0.55, otherMeta.halfExtents.hx) &&
      absDz <= Math.max(0.55, otherMeta.halfExtents.hz) &&
      obj.position.y > otherTopY + 0.2
    ) {
      relations.push({
        preposition: 'above',
        targetKind: 'prop',
        targetUid: other.uid,
        targetLabel: otherMeta.label,
        badgeText: `ABOVE ${otherMeta.label}`,
        sentence: `${capitalize(meta.articleLabel)} is above ${otherMeta.label}.`,
      });
      continue;
    }

    // 5. NEXT TO close neighboring prop
    const touchThreshold =
      Math.max(meta.halfExtents.hx, meta.halfExtents.hz) +
      Math.max(otherMeta.halfExtents.hx, otherMeta.halfExtents.hz) +
      0.65;
    if (distXZ <= touchThreshold && Math.abs(obj.position.y - other.position.y) <= 0.4) {
      relations.push({
        preposition: 'next to',
        targetKind: 'prop',
        targetUid: other.uid,
        targetLabel: otherMeta.label,
        badgeText: `NEXT TO ${otherMeta.label}`,
        sentence: `${capitalize(meta.articleLabel)} is next to ${otherMeta.articleLabel}.`,
      });
    }
  }

  // 6. Check BETWEEN (object lies on the line segment between Cat and another prop, or between two props)
  for (const other of allObjects) {
    if (other.uid === obj.uid) continue;
    const otherMeta = ARCADE_PROP_CATALOG[other.kind];
    if (isPointBetweenXZ(obj.position, catPos, other.position)) {
      relations.push({
        preposition: 'between',
        targetKind: 'prop',
        targetUid: other.uid,
        targetLabel: `${otherMeta.label} & Cat`,
        badgeText: `BETWEEN Cat & ${otherMeta.label}`,
        sentence: `${capitalize(meta.articleLabel)} is between the cat and ${otherMeta.articleLabel}.`,
      });
      break;
    }
  }

  if (!relations.some((r) => r.preposition === 'between')) {
    const others = allObjects.filter((o) => o.uid !== obj.uid);
    outer: for (let i = 0; i < others.length; i++) {
      for (let j = i + 1; j < others.length; j++) {
        if (isPointBetweenXZ(obj.position, others[i].position, others[j].position)) {
          const mA = ARCADE_PROP_CATALOG[others[i].kind];
          const mB = ARCADE_PROP_CATALOG[others[j].kind];
          relations.push({
            preposition: 'between',
            targetKind: 'prop',
            targetUid: others[i].uid,
            targetLabel: `${mA.label} & ${mB.label}`,
            badgeText: `BETWEEN ${mA.label} & ${mB.label}`,
            sentence: `${capitalize(meta.articleLabel)} is between ${mA.articleLabel} and ${mB.articleLabel}.`,
          });
          break outer;
        }
      }
    }
  }

  // Sort prop relations by topological specificity: in > under > on > above > between > next to
  const priority: Record<SpatialPreposition, number> = {
    in: 1,
    under: 2,
    on: 3,
    above: 4,
    between: 5,
    'next to': 6,
    'in front of': 7,
    behind: 8,
    near: 9,
    'far from': 10,
  };
  relations.sort((a, b) => priority[a.preposition] - priority[b.preposition]);
  return relations;
}

function isPointBetweenXZ(p: Vec3, a: Vec3, b: Vec3): boolean {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const abLen = Math.hypot(abx, abz);
  if (abLen < 1.2) return false;

  const apx = p.x - a.x;
  const apz = p.z - a.z;
  const t = (apx * abx + apz * abz) / (abLen * abLen);
  if (t < 0.22 || t > 0.78) return false;

  const projX = a.x + t * abx;
  const projZ = a.z + t * abz;
  const perpDist = Math.hypot(p.x - projX, p.z - projZ);
  return perpDist <= 0.45 && Math.abs(p.y - Math.min(a.y, b.y)) <= 0.55;
}

function capitalize(str: string): string {
  return str.length === 0 ? str : str[0].toUpperCase() + str.slice(1);
}

/**
 * Full real-time spatial analysis for the selected Arcade Mode object,
 * driving coordinates, distance from cat, and prepositional labels in the Floating HUD.
 */
export function analyzeObjectSpatialState(
  selectedObject: ArcadePlacedObject,
  allObjects: ArcadePlacedObject[],
  cat: ArcadeCatState
): ArcadeSpatialAnalysis {
  const meta = ARCADE_PROP_CATALOG[selectedObject.kind];
  const coordinates: Vec3 = {
    x: roundCoord(selectedObject.position.x),
    y: roundCoord(selectedObject.position.y),
    z: roundCoord(selectedObject.position.z),
  };

  const { distance3d, distanceXZ } = computeCatDistances(
    coordinates,
    selectedObject.kind,
    cat.position
  );

  const catRelation = classifyCatRelativeRelation(selectedObject, cat, distanceXZ);
  const propRelations = classifyPropToPropRelations(
    selectedObject,
    allObjects,
    cat.position
  );

  // Pick the sharpest primary preposition: topological prop relation (in/on/under/above/between) wins over generic floor direction if present
  const topProp = propRelations[0];
  const primaryPreposition: SpatialPreposition =
    topProp &&
    (topProp.preposition === 'in' ||
      topProp.preposition === 'on' ||
      topProp.preposition === 'under' ||
      topProp.preposition === 'above' ||
      topProp.preposition === 'between')
      ? topProp.preposition
      : catRelation.preposition;

  const allLabels: PrepositionRelation[] = [];
  if (topProp && primaryPreposition === topProp.preposition) {
    allLabels.push(topProp, catRelation);
    for (let i = 1; i < propRelations.length && allLabels.length < 4; i++) {
      allLabels.push(propRelations[i]);
    }
  } else {
    allLabels.push(catRelation);
    for (let i = 0; i < propRelations.length && allLabels.length < 4; i++) {
      allLabels.push(propRelations[i]);
    }
  }

  const leadSentence =
    topProp && primaryPreposition === topProp.preposition
      ? topProp.sentence
      : catRelation.sentence;

  const summarySentence = `${leadSentence.replace(/\.$/, '')}, ${distance3d.toFixed(2)} u from the cat.`;

  return {
    objectUid: selectedObject.uid,
    objectLabel: meta.label,
    coordinates,
    distanceFromCat: distance3d,
    horizontalDistanceFromCat: distanceXZ,
    primaryPreposition,
    catRelation,
    propRelations,
    allLabels,
    summarySentence,
  };
}

export function checkArcadeChallenge(
  challenge: ArcadeChallenge,
  objects: ArcadePlacedObject[],
  cat: ArcadeCatState
): { satisfied: boolean; matchedObjectLabel?: string } {
  for (const obj of objects) {
    if (challenge.subjectKind && obj.kind !== challenge.subjectKind) continue;
    const analysis = analyzeObjectSpatialState(obj, objects, cat);
    const match = analysis.allLabels.find((rel) => {
      if (rel.preposition !== challenge.targetPreposition) return false;
      if (challenge.anchorKind === 'cat') {
        return rel.targetKind === 'cat';
      }
      if (challenge.anchorKind) {
        const anchorObj = objects.find((o) => o.uid === rel.targetUid);
        return anchorObj?.kind === challenge.anchorKind;
      }
      return true;
    });
    if (match) {
      return { satisfied: true, matchedObjectLabel: analysis.objectLabel };
    }
  }
  return { satisfied: false };
}

export function createStarterArcadeObjects(): ArcadePlacedObject[] {
  return [
    {
      uid: 'prop-starter-box',
      kind: 'mint-box',
      label: ARCADE_PROP_CATALOG['mint-box'].label,
      position: { x: -1.42, y: 0, z: 0.18 },
      rotationY: 0.14,
    },
    {
      uid: 'prop-starter-table',
      kind: 'wooden-table',
      label: ARCADE_PROP_CATALOG['wooden-table'].label,
      position: { x: 1.48, y: 0, z: -0.22 },
      rotationY: -0.12,
    },
    {
      uid: 'prop-starter-fish',
      kind: 'coral-fish',
      label: ARCADE_PROP_CATALOG['coral-fish'].label,
      position: { x: 1.48, y: 0.96, z: -0.2 },
      rotationY: 0.35,
    },
  ];
}
