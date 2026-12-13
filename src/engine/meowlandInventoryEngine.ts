import {
  type BoxCollider,
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type CylinderCollider,
  resolveCatWorldCollisions,
  resolveSupportSurface,
} from './catPhysicsEngine.ts';
import {
  getGrandWorldDistrictAt,
  getGrandWorldTerrainHeight,
  getLocationPhysicsLayout,
  getLocationSpec,
  type GrandWorldDistrictId,
  type TownLocationId,
  type Vec3Town,
} from './catTownWorld.ts';

export type MeowlandItemId =
  | 'soft-brush'
  | 'fish-treat'
  | 'yarn-ball'
  | 'snapshot-camera'
  | 'espresso-cup'
  | 'magnifier'
  | 'ribbon-gift';

export type MeowlandPlaceableId =
  | 'picnic-blanket'
  | 'cozy-cushion'
  | 'mini-boombox'
  | 'paper-lantern'
  | 'message-sign';

export type MeowlandFxKind = 'hearts' | 'sparkles' | 'notes' | 'camera';

export interface MeowlandItemSpec {
  id: MeowlandItemId;
  name: string;
  shortLabel: string;
  icon: string;
  price: number;
  cefr: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  verb: string;
  interactionLabel: string;
  phrase: string;
  lessonId: string;
  coinReward: number;
  xpReward: number;
  fxKind: MeowlandFxKind;
  accentHex: string;
}

export interface MeowlandPlaceableSpec {
  id: MeowlandPlaceableId;
  name: string;
  shortLabel: string;
  icon: string;
  price: number;
  radius: number;
  supportsCustomText?: boolean;
  cefr: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  phrase: string;
  lessonId: string;
  accentHex: string;
}

export interface MeowlandWorldPickupNode {
  id: string;
  itemId: MeowlandItemId;
  districtId: GrandWorldDistrictId;
  pos: Vec3Town;
  label: string;
}

export interface InteractableCatTarget {
  id: string;
  name: string;
  kind: 'npc' | 'friend';
  pos: Vec3Town;
  hotspotId?: string;
}

export interface ResolvedCatInteraction {
  target: InteractableCatTarget;
  itemId: MeowlandItemId | null;
  actionLabel: string;
  buttonText: string;
  verb: string;
  cefr: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  sentence: string;
  lessonId: string;
  coinReward: number;
  xpReward: number;
  fxKind: MeowlandFxKind;
}

export interface PlacedPropInput {
  id: string;
  propType: MeowlandPlaceableId;
  pos: Vec3Town;
  yaw: number;
  customText?: string;
}

export interface MeowlandLocalInventoryState {
  ownedItemCounts: Record<MeowlandItemId, number>;
  ownedPlaceables: MeowlandPlaceableId[];
  equippedItemId: MeowlandItemId | null;
  selectedPlaceableId: MeowlandPlaceableId;
  pickupCooldownUntil: Record<string, number>;
  completedInteractionCount: number;
}

export const MEOWLAND_ITEMS: MeowlandItemSpec[] = [
  {
    id: 'soft-brush',
    name: 'Soft Grooming Brush',
    shortLabel: 'Brush',
    icon: '🪮',
    price: 15,
    cefr: 'A1',
    verb: 'brush',
    interactionLabel: 'Brush Cat',
    phrase: 'Brush your friend gently beside the plaza fountain.',
    lessonId: 'build-a-sentence',
    coinReward: 8,
    xpReward: 12,
    fxKind: 'hearts',
    accentHex: '#10B981',
  },
  {
    id: 'fish-treat',
    name: 'Crispy Salmon Treat',
    shortLabel: 'Treat',
    icon: '🐟',
    price: 15,
    cefr: 'A1',
    verb: 'feed',
    interactionLabel: 'Feed Treat',
    phrase: 'Share a warm salmon treat next to the harbor stall.',
    lessonId: 'in-on-at',
    coinReward: 10,
    xpReward: 14,
    fxKind: 'hearts',
    accentHex: '#F97316',
  },
  {
    id: 'yarn-ball',
    name: 'Mint Yarn Ball',
    shortLabel: 'Yarn',
    icon: '🧶',
    price: 20,
    cefr: 'A2',
    verb: 'toss',
    interactionLabel: 'Toss Yarn',
    phrase: 'Toss the yarn ball back and forth across the sunny lawn.',
    lessonId: 'do-make',
    coinReward: 10,
    xpReward: 15,
    fxKind: 'sparkles',
    accentHex: '#EC4899',
  },
  {
    id: 'espresso-cup',
    name: 'Oat Cortado Cup',
    shortLabel: 'Coffee',
    icon: '☕',
    price: 20,
    cefr: 'A2',
    verb: 'serve',
    interactionLabel: 'Serve Coffee',
    phrase: 'Tell your friend the fresh cortado is warm and ready.',
    lessonId: 'say-tell',
    coinReward: 12,
    xpReward: 16,
    fxKind: 'sparkles',
    accentHex: '#D97706',
  },
  {
    id: 'snapshot-camera',
    name: 'Retro Pocket Camera',
    shortLabel: 'Camera',
    icon: '📷',
    price: 30,
    cefr: 'B1',
    verb: 'snap',
    interactionLabel: 'Take Photo',
    phrase: 'Hang out together and pick out a sunny angle for a snapshot.',
    lessonId: 'phrasal-verbs-picture',
    coinReward: 14,
    xpReward: 18,
    fxKind: 'camera',
    accentHex: '#3B82F6',
  },
  {
    id: 'magnifier',
    name: 'Brass Detective Loupe',
    shortLabel: 'Loupe',
    icon: '🔍',
    price: 25,
    cefr: 'B2',
    verb: 'inspect',
    interactionLabel: 'Inspect Clue',
    phrase: 'Carefully inspect the library clue for meaningful suffixes.',
    lessonId: 'word-parts-noun-suffixes',
    coinReward: 15,
    xpReward: 20,
    fxKind: 'sparkles',
    accentHex: '#8B5CF6',
  },
  {
    id: 'ribbon-gift',
    name: 'Mint Ribbon Parcel',
    shortLabel: 'Gift',
    icon: '🎁',
    price: 35,
    cefr: 'C1',
    verb: 'present',
    interactionLabel: 'Present Gift',
    phrase: 'Seldom have city friends received such a thoughtful ribbon gift.',
    lessonId: 'negative-inversion',
    coinReward: 18,
    xpReward: 25,
    fxKind: 'hearts',
    accentHex: '#059669',
  },
];

export const MEOWLAND_PLACEABLES: MeowlandPlaceableSpec[] = [
  {
    id: 'picnic-blanket',
    name: 'Picnic Blanket',
    shortLabel: 'Blanket',
    icon: '🧺',
    price: 20,
    radius: 0.95,
    cefr: 'A1',
    phrase: 'Set down the picnic blanket on the grass beside friends.',
    lessonId: 'in-front-behind-between',
    accentHex: '#10B981',
  },
  {
    id: 'cozy-cushion',
    name: 'Velvet Cushion',
    shortLabel: 'Cushion',
    icon: '🛋️',
    price: 25,
    radius: 0.58,
    cefr: 'A2',
    phrase: 'Place a cozy velvet cushion where cats can rest comfortably.',
    lessonId: 'learn-teach',
    accentHex: '#F59E0B',
  },
  {
    id: 'mini-boombox',
    name: 'Mini Boombox',
    shortLabel: 'Boombox',
    icon: '📻',
    price: 40,
    radius: 0.5,
    cefr: 'B1',
    phrase: 'Turn up the cheerful plaza music while everybody gathers round.',
    lessonId: 'phrasal-verbs-picture',
    accentHex: '#6366F1',
  },
  {
    id: 'paper-lantern',
    name: 'Paper Lantern',
    shortLabel: 'Lantern',
    icon: '🏮',
    price: 30,
    radius: 0.45,
    cefr: 'B2',
    phrase: 'The lantern must have lit up the harbor quay right at dusk.',
    lessonId: 'b2-modal-perfects-blueprint',
    accentHex: '#EF4444',
  },
  {
    id: 'message-sign',
    name: 'Chalkboard Sign',
    shortLabel: 'Sign',
    icon: '🪧',
    price: 25,
    radius: 0.48,
    supportsCustomText: true,
    cefr: 'C2',
    phrase: 'It is vital that every welcome sign be clear and inviting.',
    lessonId: 'c2-subjunctive-mood-blueprint',
    accentHex: '#0EA5E9',
  },
];

export const MEOWLAND_WORLD_PICKUPS: MeowlandWorldPickupNode[] = [
  {
    id: 'pickup-plaza-brush',
    itemId: 'soft-brush',
    districtId: 'fountain-plaza',
    pos: { x: -2.4, y: 0, z: 3.6 },
    label: 'Soft Brush Pickup',
  },
  {
    id: 'pickup-cafe-espresso',
    itemId: 'espresso-cup',
    districtId: 'cat-cafe',
    pos: { x: -12.6, y: 0, z: 1.6 },
    label: 'Espresso Cup Pickup',
  },
  {
    id: 'pickup-park-yarn',
    itemId: 'yarn-ball',
    districtId: 'sunny-park',
    pos: { x: 16.5, y: 0, z: 7.4 },
    label: 'Yarn Ball Pickup',
  },
  {
    id: 'pickup-harbor-fish',
    itemId: 'fish-treat',
    districtId: 'harbor-market',
    pos: { x: -16.8, y: 0.24, z: 15.8 },
    label: 'Salmon Treat Pickup',
  },
  {
    id: 'pickup-library-loupe',
    itemId: 'magnifier',
    districtId: 'library-clocktower',
    pos: { x: 4.5, y: 0, z: -13.6 },
    label: 'Detective Loupe Pickup',
  },
  {
    id: 'pickup-cove-camera',
    itemId: 'snapshot-camera',
    districtId: 'sunny-cove',
    pos: { x: 25.0, y: getGrandWorldTerrainHeight(25.0, 26.2), z: 26.2 },
    label: 'Beach Snapshot Camera Pickup',
  },
  {
    id: 'pickup-pier-fish',
    itemId: 'fish-treat',
    districtId: 'sunny-cove',
    pos: { x: -19.5, y: 0.24, z: 33.8 },
    label: 'Ocean Pier Salmon Pickup',
  },
  {
    id: 'pickup-peaks-gift',
    itemId: 'ribbon-gift',
    districtId: 'pine-peaks',
    pos: { x: 20.6, y: getGrandWorldTerrainHeight(20.6, -38.4), z: -38.4 },
    label: 'Summit Ribbon Parcel Pickup',
  },
];

export const PICKUP_RESPAWN_MS = 25_000;
export const INVENTORY_STORAGE_KEY = 'catenglish_meowland_inventory_v1';

export function getItemSpec(itemId: MeowlandItemId): MeowlandItemSpec {
  return MEOWLAND_ITEMS.find((i) => i.id === itemId) ?? MEOWLAND_ITEMS[0];
}

export function getPlaceableSpec(propId: MeowlandPlaceableId): MeowlandPlaceableSpec {
  return MEOWLAND_PLACEABLES.find((p) => p.id === propId) ?? MEOWLAND_PLACEABLES[0];
}

export function createInitialInventoryState(): MeowlandLocalInventoryState {
  return {
    ownedItemCounts: {
      'soft-brush': 1,
      'fish-treat': 1,
      'yarn-ball': 0,
      'snapshot-camera': 0,
      'espresso-cup': 0,
      magnifier: 0,
      'ribbon-gift': 0,
    },
    ownedPlaceables: ['picnic-blanket', 'message-sign'],
    equippedItemId: 'soft-brush',
    selectedPlaceableId: 'picnic-blanket',
    pickupCooldownUntil: {},
    completedInteractionCount: 0,
  };
}

export function loadInventoryState(): MeowlandLocalInventoryState {
  if (typeof window === 'undefined') return createInitialInventoryState();
  try {
    const raw = window.localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (!raw) return createInitialInventoryState();
    const parsed = JSON.parse(raw) as Partial<MeowlandLocalInventoryState>;
    const base = createInitialInventoryState();
    return {
      ownedItemCounts: { ...base.ownedItemCounts, ...(parsed.ownedItemCounts ?? {}) },
      ownedPlaceables:
        Array.isArray(parsed.ownedPlaceables) && parsed.ownedPlaceables.length > 0
          ? (parsed.ownedPlaceables.filter((id) =>
              MEOWLAND_PLACEABLES.some((p) => p.id === id)
            ) as MeowlandPlaceableId[])
          : base.ownedPlaceables,
      equippedItemId:
        parsed.equippedItemId && MEOWLAND_ITEMS.some((i) => i.id === parsed.equippedItemId)
          ? parsed.equippedItemId
          : parsed.equippedItemId === null
            ? null
            : base.equippedItemId,
      selectedPlaceableId:
        parsed.selectedPlaceableId &&
        MEOWLAND_PLACEABLES.some((p) => p.id === parsed.selectedPlaceableId)
          ? parsed.selectedPlaceableId
          : base.selectedPlaceableId,
      pickupCooldownUntil: parsed.pickupCooldownUntil ?? {},
      completedInteractionCount:
        typeof parsed.completedInteractionCount === 'number'
          ? parsed.completedInteractionCount
          : 0,
    };
  } catch {
    return createInitialInventoryState();
  }
}

export function saveInventoryState(state: MeowlandLocalInventoryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function collectWorldPickup(
  state: MeowlandLocalInventoryState,
  pickupId: string,
  nowMs: number = Date.now()
): { state: MeowlandLocalInventoryState; item: MeowlandItemSpec | null; districtId?: GrandWorldDistrictId } {
  const node = MEOWLAND_WORLD_PICKUPS.find((p) => p.id === pickupId);
  if (!node) return { state, item: null };
  const readyAt = state.pickupCooldownUntil[pickupId] ?? 0;
  if (nowMs < readyAt) return { state, item: null };

  const spec = getItemSpec(node.itemId);
  const nextCounts = {
    ...state.ownedItemCounts,
    [node.itemId]: Math.min(9, (state.ownedItemCounts[node.itemId] ?? 0) + 1),
  };
  const nextState: MeowlandLocalInventoryState = {
    ...state,
    ownedItemCounts: nextCounts,
    equippedItemId: state.equippedItemId ?? node.itemId,
    pickupCooldownUntil: {
      ...state.pickupCooldownUntil,
      [pickupId]: nowMs + PICKUP_RESPAWN_MS,
    },
  };
  return { state: nextState, item: spec, districtId: node.districtId };
}

export function findNearestAvailablePickup(
  pos: Vec3Town,
  state: MeowlandLocalInventoryState,
  nowMs: number = Date.now(),
  maxRadius = 1.65
): MeowlandWorldPickupNode | null {
  let best: MeowlandWorldPickupNode | null = null;
  let bestDist = maxRadius;
  for (const node of MEOWLAND_WORLD_PICKUPS) {
    const readyAt = state.pickupCooldownUntil[node.id] ?? 0;
    if (nowMs < readyAt) continue;
    const d = Math.hypot(pos.x - node.pos.x, pos.z - node.pos.z);
    if (d <= bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

export function findNearestInteractableCat(
  playerPos: Vec3Town,
  npcTargets: InteractableCatTarget[],
  friendTargets: InteractableCatTarget[] = [],
  maxRadius = 2.65
): { target: InteractableCatTarget; distance: number } | null {
  let best: InteractableCatTarget | null = null;
  let bestDist = maxRadius;
  const combined = [...friendTargets, ...npcTargets];
  for (const cat of combined) {
    const d = Math.hypot(playerPos.x - cat.pos.x, playerPos.z - cat.pos.z);
    if (d <= bestDist) {
      bestDist = d;
      best = cat;
    }
  }
  return best ? { target: best, distance: bestDist } : null;
}

export function resolveCatInteractionPrompt(
  equippedItemId: MeowlandItemId | null,
  target: InteractableCatTarget
): ResolvedCatInteraction {
  if (equippedItemId) {
    const item = getItemSpec(equippedItemId);
    return {
      target,
      itemId: item.id,
      actionLabel: item.interactionLabel,
      buttonText: `${item.icon} ${item.interactionLabel} [E]`,
      verb: item.verb,
      cefr: item.cefr,
      sentence: item.phrase,
      lessonId: item.lessonId,
      coinReward: item.coinReward,
      xpReward: item.xpReward,
      fxKind: item.fxKind,
    };
  }

  return {
    target,
    itemId: null,
    actionLabel: 'High-Paw Greeting',
    buttonText: `🐾 High-Paw ${target.name} [E]`,
    verb: 'greet',
    cefr: 'A1',
    sentence: `Walk up beside ${target.name} and greet them with a cheerful high-paw.`,
    lessonId: 'position-and-movement',
    coinReward: 6,
    xpReward: 10,
    fxKind: 'hearts',
  };
}

export function validatePropPlacement(params: {
  playerPos: Vec3Town;
  playerYaw: number;
  propType: MeowlandPlaceableId;
  locationId: TownLocationId;
  existingProps: PlacedPropInput[];
  customText?: string;
}):
  | { ok: true; pos: Vec3Town; yaw: number; sanitizedText?: string }
  | { ok: false; reason: string } {
  const { playerPos, playerYaw, propType, locationId, existingProps, customText } = params;
  const spec = getPlaceableSpec(propType);
  const loc = getLocationSpec(locationId);
  const layout = getLocationPhysicsLayout(locationId);

  const forwardX = Math.sin(playerYaw);
  const forwardZ = Math.cos(playerYaw);
  const candX = Number((playerPos.x + forwardX * 1.35).toFixed(2));
  const candZ = Number((playerPos.z + forwardZ * 1.35).toFixed(2));
  const terrainY = locationId === 'grand-world' ? getGrandWorldTerrainHeight(candX, candZ) : 0;
  const candidate: Vec3Town = {
    x: candX,
    y: Number(Math.max(terrainY, playerPos.y > 0.1 ? Math.min(playerPos.y, terrainY + 0.3) : terrainY).toFixed(2)),
    z: candZ,
  };

  const margin = Math.max(0.85, spec.radius + 0.35);
  if (
    candidate.x < loc.bounds.minX + margin ||
    candidate.x > loc.bounds.maxX - margin ||
    candidate.z < loc.bounds.minZ + margin ||
    candidate.z > loc.bounds.maxZ - margin
  ) {
    return { ok: false, reason: 'Step a little closer to the center before placing this prop.' };
  }

  const onOceanPierOrLighthouse =
    locationId === 'grand-world' &&
    Math.abs(candidate.x - -19.5) <= 1.8 &&
    candidate.z >= 18.0 &&
    candidate.z <= 45.6;

  if (
    locationId === 'grand-world' &&
    !onOceanPierOrLighthouse &&
    ((candidate.z >= 19.8 && candidate.x < 6.0) || terrainY < -0.2)
  ) {
    return { ok: false, reason: 'Too close to the deep harbor water edge—step onto dry sand, boardwalk, or plaza.' };
  }

  const supportAtSpot = resolveSupportSurface(
    {
      x: candidate.x,
      y: Math.max(terrainY, playerPos.y + 0.15),
      z: candidate.z,
    },
    layout
  );

  const surfaceY = onOceanPierOrLighthouse
    ? candidate.z >= 41.2
      ? 0.28
      : 0.24
    : Math.max(terrainY, supportAtSpot.y);

  const pushCheck = resolveCatWorldCollisions(
    { x: candidate.x, y: surfaceY, z: candidate.z },
    layout,
    { catRadius: spec.radius }
  );
  const pushedDist = Math.hypot(pushCheck.x - candidate.x, pushCheck.z - candidate.z);
  if (pushedDist > 0.25) {
    return { ok: false, reason: 'That spot touches a landmark or wall—find an open patch nearby.' };
  }

  for (const existing of existingProps) {
    const minSep = spec.radius + getPlaceableSpec(existing.propType).radius + 0.15;
    if (Math.hypot(existing.pos.x - candidate.x, existing.pos.z - candidate.z) < minSep) {
      return { ok: false, reason: 'Another prop is already placed right here.' };
    }
  }

  const finalY = locationId === 'grand-world'
    ? Math.max(surfaceY, getGrandWorldTerrainHeight(pushCheck.x, pushCheck.z))
    : surfaceY;

  const sanitizedText = spec.supportsCustomText
    ? (customText ?? 'Welcome to Meowland!')
        .replace(/[<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 42) || 'Welcome to Meowland!'
    : undefined;

  return {
    ok: true,
    pos: {
      x: Number(pushCheck.x.toFixed(2)),
      y: Number(finalY.toFixed(2)),
      z: Number(pushCheck.z.toFixed(2)),
    },
    yaw: Number(playerYaw.toFixed(3)),
    sanitizedText,
  };
}

/**
 * Generates anchored runtime colliders for player-placed world props so solid
 * lanterns, boomboxes, cushions, and wooden signs obey collision and step-up rules.
 */
export function buildPlacedPropColliders(
  placedProps: ReadonlyArray<{ id: string; propType: MeowlandPlaceableId; pos: Vec3Town; yaw: number }>
): { cylinders: CylinderCollider[]; boxes: BoxCollider[] } {
  const cylinders: CylinderCollider[] = [];
  const boxes: BoxCollider[] = [];

  for (const prop of placedProps) {
    if (prop.propType === 'picnic-blanket') {
      // Flat textile mat stays safely walkable without horizontal blocking
      continue;
    }

    if (prop.propType === 'paper-lantern') {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: `placed-${prop.id}`,
          label: 'Paper Lantern Stand',
          x: prop.pos.x,
          z: prop.pos.z,
          radius: 0.26,
          height: 1.5,
          baseY: prop.pos.y,
          minYPad: 0.2,
          kind: 'lamp',
        }).collider
      );
      continue;
    }

    if (prop.propType === 'cozy-cushion') {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: `placed-${prop.id}`,
          label: 'Cozy Cat Cushion',
          x: prop.pos.x,
          z: prop.pos.z,
          radius: 0.44,
          height: 0.24,
          baseY: prop.pos.y,
          minYPad: 0.2,
          walkableTopHeight: 0.24,
          stepUpTolerance: 0.2,
          kind: 'prop',
        }).collider
      );
      continue;
    }

    if (prop.propType === 'mini-boombox') {
      boxes.push(
        createAnchoredBoxEntity({
          id: `placed-${prop.id}`,
          label: 'Mini Boombox',
          x: prop.pos.x,
          z: prop.pos.z,
          halfX: 0.28,
          halfZ: 0.22,
          height: 0.34,
          baseY: prop.pos.y,
          minYPad: 0.2,
          kind: 'prop',
        }).collider
      );
      continue;
    }

    // message-sign: compute rotated AABB footprint around Y yaw
    const cos = Math.abs(Math.cos(prop.yaw));
    const sin = Math.abs(Math.sin(prop.yaw));
    const halfX = 0.44 * cos + 0.14 * sin;
    const halfZ = 0.44 * sin + 0.14 * cos;
    boxes.push(
      createAnchoredBoxEntity({
        id: `placed-${prop.id}`,
        label: 'Custom Wood Sign',
        x: prop.pos.x,
        z: prop.pos.z,
        halfX: Number(halfX.toFixed(3)),
        halfZ: Number(halfZ.toFixed(3)),
        height: 0.84,
        baseY: prop.pos.y,
        minYPad: 0.2,
        kind: 'prop',
      }).collider
    );
  }

  return { cylinders, boxes };
}

export function getDistrictPickupHint(pos: Vec3Town): {
  districtId: GrandWorldDistrictId;
  nearestPickup: MeowlandWorldPickupNode | null;
} {
  const district = getGrandWorldDistrictAt(pos);
  const nearestPickup =
    MEOWLAND_WORLD_PICKUPS.find((p) => p.districtId === district.id) ?? null;
  return { districtId: district.id, nearestPickup };
}
