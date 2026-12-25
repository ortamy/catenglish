import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { CinemaDramaticBeat, CinemaLevel } from './catCinemaEngine.ts';

export type MeowscreenyLayoutMode = 'immersion' | 'split';

export interface MeowscreenySeatSpec {
  id: string;
  row: number;
  col: number;
  label: string;
  x: number;
  z: number;
  /** Riser floor surface Y directly under this seat. */
  floorY: number;
  /** Top of velvet seat cushion Y where a seated cat rests. */
  seatTopY: number;
  /** Standing approach point along the aisle/row corridor. */
  approachX: number;
  approachZ: number;
}

export interface MeowscreenyViewerSpec {
  seatId: string;
  name: string;
  variant: 'primary' | 'companionA' | 'companionB';
  phaseOffset: number;
}

export interface MeowscreenyHallPalette {
  accentHex: string;
  screenTop: string;
  screenBottom: string;
  reelHex: string;
  glowHex: number;
}

export interface MeowscreenyHallSpec {
  id: string;
  name: string;
  subtitle: string;
  defaultShowId: string;
  level: CinemaLevel;
  genre: string;
  capacity: number;
  occupiedSeatIds: string[];
  viewers: MeowscreenyViewerSpec[];
  palette: MeowscreenyHallPalette;
}

export const MEOWSCREENY_HALL_BOUNDS = {
  minX: -6.2,
  maxX: 6.2,
  minZ: -4.1,
  maxZ: 6.3,
} as const;

export const MEOWSCREENY_SPAWN = {
  x: 0,
  z: 2.3,
  yaw: Math.PI, // Facing the wide curved cinema screen (-Z)
} as const;

export const MEOWSCREENY_SCREEN_SPEC = {
  x: 0,
  y: 2.55,
  z: -5.35,
  width: 8.6,
  height: 3.6, // ~2.39:1 cinema aspect ratio
} as const;

export const MEOWSCREENY_PROJECTOR_POS = {
  x: 0,
  y: 0,
  z: 5.55,
  lensY: 1.92,
  lensZ: 5.05,
  radius: 0.72,
  height: 2.15,
} as const;

export const MEOWSCREENY_SEAT_PROXIMITY_RADIUS = 1.65;
export const MEOWSCREENY_PROJECTOR_PROXIMITY_RADIUS = 2.15;

export const MEOWSCREENY_ROW_RISERS = [
  { row: 1, z: -1.45, floorY: 0.0, depth: 1.75 },
  { row: 2, z: 0.95, floorY: 0.24, depth: 1.75 },
  { row: 3, z: 3.35, floorY: 0.48, depth: 1.75 },
] as const;

const SEAT_X_COLUMNS = [-4.25, -2.45, 2.45, 4.25] as const;
const SEAT_COL_LABELS = ['A', 'B', 'C', 'D'] as const;

/**
 * Single-source registry for all 12 cinema seats across 3 stepped rows.
 * Wide center aisle (x in [-1.8, +1.8]) and clean row walkways ensure zero clipping.
 */
export const MEOWSCREENY_SEATS: readonly MeowscreenySeatSpec[] = MEOWSCREENY_ROW_RISERS.flatMap(
  (riser) =>
    SEAT_X_COLUMNS.map((x, idx) => {
      const col = idx + 1;
      const isLeft = x < 0;
      const isOuter = Math.abs(x) > 3.5;
      return {
        id: `seat-r${riser.row}-${SEAT_COL_LABELS[idx].toLowerCase()}`,
        row: riser.row,
        col,
        label: `R${riser.row}${SEAT_COL_LABELS[idx]}`,
        x,
        z: riser.z,
        floorY: riser.floorY,
        seatTopY: riser.floorY + 0.44,
        approachX: isOuter ? x : isLeft ? x + 0.9 : x - 0.9,
        approachZ: riser.z - 0.95,
      };
    })
);

const VIEWER_ROSTER: readonly {
  name: string;
  variant: 'primary' | 'companionA' | 'companionB';
}[] = [
  { name: 'Mochi', variant: 'companionA' },
  { name: 'Biscuit', variant: 'companionB' },
  { name: 'Clover', variant: 'primary' },
  { name: 'Oliver', variant: 'companionA' },
  { name: 'Pixel', variant: 'companionB' },
  { name: 'Nora', variant: 'primary' },
  { name: 'Mango', variant: 'companionA' },
  { name: 'Shadow', variant: 'companionB' },
  { name: 'Luna', variant: 'primary' },
  { name: 'Toast', variant: 'companionA' },
  { name: 'Maple', variant: 'companionB' },
];

function buildHallViewers(occupiedIds: string[], seedOffset: number): MeowscreenyViewerSpec[] {
  return occupiedIds.map((seatId, idx) => {
    const profile = VIEWER_ROSTER[(idx + seedOffset) % VIEWER_ROSTER.length];
    return {
      seatId,
      name: profile.name,
      variant: profile.variant,
      phaseOffset: ((idx * 1.37 + seedOffset * 0.61) % (Math.PI * 2)),
    };
  });
}

export const MEOWSCREENY_HALL_PALETTES: Record<string, MeowscreenyHallPalette> = {
  'missing-fish-mystery': {
    accentHex: '#F59E0B',
    screenTop: '#1E293B',
    screenBottom: '#0F172A',
    reelHex: '#F59E0B',
    glowHex: 0xf59e0b,
  },
  'whiskers-corner-bookshop': {
    accentHex: '#10B981',
    screenTop: '#134E4A',
    screenBottom: '#0F172A',
    reelHex: '#34D399',
    glowHex: 0x34d399,
  },
  'two-sofas-one-purr': {
    accentHex: '#F43F5E',
    screenTop: '#4C1D3D',
    screenBottom: '#18181B',
    reelHex: '#FB7185',
    glowHex: 0xfb7185,
  },
  'tiny-box-lab': {
    accentHex: '#38BDF8',
    screenTop: '#0C4A6E',
    screenBottom: '#0F172A',
    reelHex: '#38BDF8',
    glowHex: 0x38bdf8,
  },
  'bird-outside-window': {
    accentHex: '#A78BFA',
    screenTop: '#2E1065',
    screenBottom: '#0F172A',
    reelHex: '#A78BFA',
    glowHex: 0xa78bfa,
  },
  'passive-fame': {
    accentHex: '#FBBF24',
    screenTop: '#3B2F1E',
    screenBottom: '#111827',
    reelHex: '#FBBF24',
    glowHex: 0xfbbf24,
  },
  'the-lighthouse-symposium': {
    accentHex: '#38BDF8',
    screenTop: '#0F172A',
    screenBottom: '#082F49',
    reelHex: '#38BDF8',
    glowHex: 0x38bdf8,
  },
};

export const DEFAULT_HALL_PALETTE: MeowscreenyHallPalette = {
  accentHex: '#F59E0B',
  screenTop: '#1E293B',
  screenBottom: '#0F172A',
  reelHex: '#F59E0B',
  glowHex: 0xf59e0b,
};

export function getPaletteForShow(showId: string): MeowscreenyHallPalette {
  return MEOWSCREENY_HALL_PALETTES[showId] ?? DEFAULT_HALL_PALETTE;
}

const HALL_1_OCCUPIED = [
  'seat-r1-a',
  'seat-r1-c',
  'seat-r1-d',
  'seat-r2-a',
  'seat-r2-c',
  'seat-r2-d',
  'seat-r3-a',
  'seat-r3-b',
  'seat-r3-d',
];
const HALL_2_OCCUPIED = [
  'seat-r1-a',
  'seat-r1-d',
  'seat-r2-b',
  'seat-r2-c',
  'seat-r3-a',
  'seat-r3-c',
  'seat-r3-d',
];
const HALL_3_OCCUPIED = [
  'seat-r1-a',
  'seat-r1-b',
  'seat-r1-d',
  'seat-r2-a',
  'seat-r2-c',
  'seat-r3-b',
  'seat-r3-c',
  'seat-r3-d',
];
const HALL_4_OCCUPIED = [
  'seat-r1-b',
  'seat-r1-c',
  'seat-r2-a',
  'seat-r2-d',
  'seat-r3-b',
  'seat-r3-c',
];
const HALL_5_OCCUPIED = [
  'seat-r1-a',
  'seat-r1-c',
  'seat-r2-d',
  'seat-r3-a',
  'seat-r3-b',
];
const HALL_6_OCCUPIED = [
  'seat-r1-a',
  'seat-r1-b',
  'seat-r1-c',
  'seat-r1-d',
  'seat-r2-a',
  'seat-r2-b',
  'seat-r2-d',
  'seat-r3-a',
  'seat-r3-c',
  'seat-r3-d',
];

export const MEOWSCREENY_HALLS: readonly MeowscreenyHallSpec[] = [
  {
    id: 'hall-mystery',
    name: 'Mystery Hall',
    subtitle: 'Missing Fish Mystery',
    defaultShowId: 'missing-fish-mystery',
    level: 'B1',
    genre: 'Mystery',
    capacity: MEOWSCREENY_SEATS.length,
    occupiedSeatIds: HALL_1_OCCUPIED,
    viewers: buildHallViewers(HALL_1_OCCUPIED, 0),
    palette: getPaletteForShow('missing-fish-mystery'),
  },
  {
    id: 'hall-bookshop',
    name: 'Bookshop Room',
    subtitle: "Whiskers' Corner Bookshop",
    defaultShowId: 'whiskers-corner-bookshop',
    level: 'B1',
    genre: 'Mystery',
    capacity: MEOWSCREENY_SEATS.length,
    occupiedSeatIds: HALL_2_OCCUPIED,
    viewers: buildHallViewers(HALL_2_OCCUPIED, 2),
    palette: getPaletteForShow('whiskers-corner-bookshop'),
  },
  {
    id: 'hall-lounge',
    name: 'Velvet Lounge',
    subtitle: 'Two Sofas, One Purr',
    defaultShowId: 'two-sofas-one-purr',
    level: 'A2',
    genre: 'Cozy Lounge',
    capacity: MEOWSCREENY_SEATS.length,
    occupiedSeatIds: HALL_3_OCCUPIED,
    viewers: buildHallViewers(HALL_3_OCCUPIED, 4),
    palette: getPaletteForShow('two-sofas-one-purr'),
  },
  {
    id: 'hall-lab',
    name: 'Matinee Hall',
    subtitle: 'Tiny Box Lab',
    defaultShowId: 'tiny-box-lab',
    level: 'Kids',
    genre: 'Comedy',
    capacity: MEOWSCREENY_SEATS.length,
    occupiedSeatIds: HALL_4_OCCUPIED,
    viewers: buildHallViewers(HALL_4_OCCUPIED, 6),
    palette: getPaletteForShow('tiny-box-lab'),
  },
  {
    id: 'hall-window',
    name: 'Window View',
    subtitle: 'Bird Outside the Window',
    defaultShowId: 'bird-outside-window',
    level: 'A2',
    genre: 'Comedy',
    capacity: MEOWSCREENY_SEATS.length,
    occupiedSeatIds: HALL_5_OCCUPIED,
    viewers: buildHallViewers(HALL_5_OCCUPIED, 8),
    palette: getPaletteForShow('bird-outside-window'),
  },
  {
    id: 'hall-stage',
    name: 'Grand Spotlight',
    subtitle: 'Passive Fame',
    defaultShowId: 'passive-fame',
    level: 'B2',
    genre: 'Drama',
    capacity: MEOWSCREENY_SEATS.length,
    occupiedSeatIds: HALL_6_OCCUPIED,
    viewers: buildHallViewers(HALL_6_OCCUPIED, 10),
    palette: getPaletteForShow('passive-fame'),
  },
] as const;

export function getHallById(hallId: string): MeowscreenyHallSpec {
  return MEOWSCREENY_HALLS.find((h) => h.id === hallId) ?? MEOWSCREENY_HALLS[0];
}

export function getHallForShowId(showId?: string | null): MeowscreenyHallSpec {
  if (!showId) return MEOWSCREENY_HALLS[0];
  if (showId === 'the-lighthouse-symposium') {
    return getHallById('hall-stage');
  }
  return (
    MEOWSCREENY_HALLS.find((h) => h.defaultShowId === showId) ?? MEOWSCREENY_HALLS[0]
  );
}

/**
 * Returns the sloped/stepped floor height for walking smoothly across the theater risers.
 */
export function getMeowscreenyFloorY(x: number, z: number): number {
  // Center velvet aisle slopes smoothly from row 1 to projector booth
  if (Math.abs(x) <= 1.65) {
    if (z <= -0.55) return 0;
    if (z >= 4.25) return 0.48;
    const t = (z - -0.55) / (4.25 - -0.55);
    return t * 0.48;
  }
  if (z >= 2.25) return 0.48;
  if (z >= -0.15) return 0.24;
  return 0;
}

export function getMeowscreenyHallPhysicsLayout(): WorldPhysicsLayout {
  const seatBoxes: BoxCollider[] = MEOWSCREENY_SEATS.map(
    (seat) =>
      createAnchoredBoxEntity({
        id: seat.id,
        label: `Seat ${seat.label}`,
        x: seat.x,
        z: seat.z,
        halfX: 0.48,
        halfZ: 0.36,
        height: 1.05,
        baseY: seat.floorY,
        minYPad: 0.35,
        kind: 'furniture',
      }).collider
  );

  const projectorCylinder: CylinderCollider = createAnchoredCylinderEntity({
    id: 'cinema-projector',
    label: 'Film Projector',
    x: MEOWSCREENY_PROJECTOR_POS.x,
    z: MEOWSCREENY_PROJECTOR_POS.z,
    radius: MEOWSCREENY_PROJECTOR_POS.radius,
    height: MEOWSCREENY_PROJECTOR_POS.height,
    baseY: getMeowscreenyFloorY(MEOWSCREENY_PROJECTOR_POS.x, MEOWSCREENY_PROJECTOR_POS.z),
    minYPad: 0.4,
    kind: 'prop',
  }).collider;

  return {
    locationId: 'meowscreeny-hall',
    bounds: { ...MEOWSCREENY_HALL_BOUNDS, margin: 0.42 },
    boxes: seatBoxes,
    cylinders: [projectorCylinder],
    ramps: [],
    portals: [],
  };
}

export function resolveNearestOpenSeat(
  catX: number,
  catZ: number,
  occupiedSeatIds: readonly string[],
  radius = MEOWSCREENY_SEAT_PROXIMITY_RADIUS
): { seat: MeowscreenySeatSpec; distance: number } | null {
  const occupied = new Set(occupiedSeatIds);
  let best: { seat: MeowscreenySeatSpec; distance: number } | null = null;
  for (const seat of MEOWSCREENY_SEATS) {
    if (occupied.has(seat.id)) continue;
    const d = Math.hypot(catX - seat.x, catZ - seat.z);
    if (d <= radius && (!best || d < best.distance)) {
      best = { seat, distance: d };
    }
  }
  return best;
}

export function isNearProjector(
  catX: number,
  catZ: number,
  radius = MEOWSCREENY_PROJECTOR_PROXIMITY_RADIUS
): boolean {
  return (
    Math.hypot(catX - MEOWSCREENY_PROJECTOR_POS.x, catZ - MEOWSCREENY_PROJECTOR_POS.z) <=
    radius
  );
}

export function getFirstOpenSeat(
  occupiedSeatIds: readonly string[]
): MeowscreenySeatSpec {
  const occupied = new Set(occupiedSeatIds);
  return (
    MEOWSCREENY_SEATS.find((s) => !occupied.has(s.id)) ??
    MEOWSCREENY_SEATS[1] ??
    MEOWSCREENY_SEATS[0]
  );
}

export interface AudienceReactionProfile {
  leanForward: number;
  earPerk: number;
  bounceAmp: number;
  swaySpeed: number;
}

export function resolveAudienceReaction(
  beat?: CinemaDramaticBeat,
  reaction?: string
): AudienceReactionProfile {
  if (reaction === 'gasp' || beat === 'twist') {
    return { leanForward: 0.16, earPerk: 0.24, bounceAmp: 0.06, swaySpeed: 3.1 };
  }
  if (reaction === 'celebrate' || reaction === 'happy' || beat === 'payoff') {
    return { leanForward: 0.08, earPerk: 0.12, bounceAmp: 0.075, swaySpeed: 2.8 };
  }
  if (beat === 'tension' || beat === 'cliffhanger') {
    return { leanForward: 0.2, earPerk: 0.2, bounceAmp: 0.015, swaySpeed: 1.1 };
  }
  if (beat === 'clue' || reaction === 'investigate') {
    return { leanForward: 0.14, earPerk: 0.18, bounceAmp: 0.025, swaySpeed: 1.6 };
  }
  return { leanForward: 0.04, earPerk: 0.06, bounceAmp: 0.025, swaySpeed: 1.4 };
}

export type MeowscreenyEscapeAction =
  | 'noop'
  | 'close-reel-picker'
  | 'close-halls-drawer'
  | 'stand-up'
  | 'exit-hall';

/**
 * Deterministic Escape key priority:
 * Lookup popover is handled higher up; inside the hall we close overlays first,
 * then stand up from a seat before exiting the cinema hall.
 */
export function resolveMeowscreenyEscapeAction(state: {
  lookupOpen: boolean;
  reelPickerOpen: boolean;
  hallsDrawerOpen: boolean;
  isSeated: boolean;
}): MeowscreenyEscapeAction {
  if (state.lookupOpen) return 'noop';
  if (state.reelPickerOpen) return 'close-reel-picker';
  if (state.hallsDrawerOpen) return 'close-halls-drawer';
  if (state.isSeated) return 'stand-up';
  return 'exit-hall';
}

export function formatOccupancyLabel(occupiedCount: number, capacity: number): string {
  return `${Math.max(0, Math.min(capacity, occupiedCount))}/${Math.max(1, capacity)}`;
}

export function getOccupancyRatio(occupiedCount: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.max(0, Math.min(1, occupiedCount / capacity));
}
