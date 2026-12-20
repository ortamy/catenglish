import {
  createAnchoredCylinderEntity,
  type CylinderCollider,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { GameModeId } from './gamesCatalog.ts';
import { SPEAKING_CLUB_ROOMS } from './speakingClubCatalog.ts';
import type { CefrLevel, UserProgress } from '../types/learning.ts';

export type GameHubLaunchMode = 'doors' | 'direct';
export type DoorHubSlot = 'left' | 'center' | 'right';

export interface DoorHubDoorPlacement {
  slot: DoorHubSlot;
  archX: number;
  archZ: number;
}

export interface DoorHubDoorSpec<TId extends string = string> {
  id: TId;
  slot: DoorHubSlot;
  title: string;
  subtitle: string;
  progressBadge: string;
  accentColor: string;
  archX: number;
  archZ: number;
  completedCount?: number;
  totalCount?: number;
}

export const DOOR_HUB_BOUNDS = {
  minX: -5.4,
  maxX: 5.4,
  minZ: -4.6,
  maxZ: 4.4,
} as const;

export const DOOR_HUB_SPAWN = {
  x: 0,
  z: 3.05,
} as const;

export const DOOR_HUB_PROXIMITY_RADIUS = 2.15;

export const DOOR_HUB_PLACEMENTS: readonly DoorHubDoorPlacement[] = [
  { slot: 'left', archX: -3.2, archZ: -3.6 },
  { slot: 'center', archX: 0, archZ: -4.2 },
  { slot: 'right', archX: 3.2, archZ: -3.6 },
] as const;

const DOOR_HUB_PIER_COORDS: readonly { id: string; x: number; z: number }[] = [
  { id: 'door-hub-pier-1', x: -4.75, z: -3.6 },
  { id: 'door-hub-pier-2', x: -1.65, z: -3.9 },
  { id: 'door-hub-pier-3', x: 1.65, z: -3.9 },
  { id: 'door-hub-pier-4', x: 4.75, z: -3.6 },
];

const HUB_DOORS_MODES: ReadonlySet<GameModeId> = new Set<GameModeId>([
  'detective',
  'lab',
  'alphabet',
  'talk',
  'multiplayer',
]);

/**
 * Classifies each Games-tab mode as either using a 3-door 3D hub or launching directly
 * (no empty placeholder stubs for single-loop/open-world/catalog modes).
 */
export function getGameHubMode(modeId: GameModeId): GameHubLaunchMode {
  return HUB_DOORS_MODES.has(modeId) ? 'doors' : 'direct';
}

export function getDoorHubPhysicsLayout(): WorldPhysicsLayout {
  const cylinders: CylinderCollider[] = DOOR_HUB_PIER_COORDS.map(
    (p) =>
      createAnchoredCylinderEntity({
        id: p.id,
        label: p.id,
        x: p.x,
        z: p.z,
        radius: 0.42,
        height: 3.1,
        minYPad: 0.35,
        kind: 'column',
      }).collider
  );

  return {
    locationId: 'door-hub',
    bounds: { ...DOOR_HUB_BOUNDS, margin: 0.42 },
    boxes: [],
    cylinders,
    ramps: [],
    portals: [],
  };
}

function resolveLearnerCefr(progress: UserProgress): CefrLevel {
  if (progress.track === 'kids') return 'A1';
  if (progress.track === 'teens') return 'A2';
  return 'B1';
}

/**
 * Builds the canonical 3-door metadata for any mode routed through DoorHub3D.
 * ('detective' uses Sleuthpawy's specialized wing hub inside SleuthpawyFullscreenShell.)
 */
export function buildDoorHubDoorsForMode(
  modeId: GameModeId,
  progress: UserProgress
): DoorHubDoorSpec[] {
  const [left, center, right] = DOOR_HUB_PLACEMENTS;

  if (modeId === 'lab') {
    const solvedPuzzles = progress.solvedPuzzleIds?.length ?? 0;
    const syncedLessons = Object.values(progress.lessonRecords).filter(
      (rec) => rec.completedCount > 0
    ).length;
    return [
      {
        id: 'lab',
        ...left,
        title: 'Verb Lab',
        subtitle: 'Action vectors',
        progressBadge: syncedLessons > 0 ? `${syncedLessons} done` : 'Vectors',
        accentColor: '#F59E0B',
      },
      {
        id: 'arcade',
        ...center,
        title: 'Arcade Mode',
        subtitle: 'Drag 3D props',
        progressBadge: 'Sandbox',
        accentColor: '#0EA5E9',
      },
      {
        id: 'puzzles',
        ...right,
        title: 'Physics Puzzles',
        subtitle: 'Trajectory arcs',
        progressBadge: `${solvedPuzzles}/10`,
        accentColor: '#10B981',
        completedCount: solvedPuzzles,
        totalCount: 10,
      },
    ];
  }

  if (modeId === 'alphabet') {
    const learnedLetters = progress.kidsAlphabetLetters?.length ?? 0;
    const spelledWords = progress.kidsAlphabetWords?.length ?? 0;
    return [
      {
        id: 'explore',
        ...left,
        title: 'A-Z Explore',
        subtitle: 'Letter sounds',
        progressBadge: `${learnedLetters}/26`,
        accentColor: '#F43F5E',
        completedCount: learnedLetters,
        totalCount: 26,
      },
      {
        id: 'spell',
        ...center,
        title: 'Spell Words',
        subtitle: '3D cube words',
        progressBadge: `${spelledWords}/16`,
        accentColor: '#10B981',
        completedCount: spelledWords,
        totalCount: 16,
      },
      {
        id: 'hunt',
        ...right,
        title: 'Sound Hunt',
        subtitle: 'Spot the cube',
        progressBadge: 'Phonics',
        accentColor: '#F59E0B',
      },
    ];
  }

  if (modeId === 'talk') {
    const savedWords = Object.keys(progress.vocabSrs).length;
    const cefr = resolveLearnerCefr(progress);
    return [
      {
        id: 'friendly',
        ...left,
        title: 'Friendly Chat',
        subtitle: 'Cozy lounge',
        progressBadge: cefr,
        accentColor: '#0EA5E9',
      },
      {
        id: 'coach',
        ...center,
        title: 'Writing Coach',
        subtitle: 'Upgrade lines',
        progressBadge: `${savedWords} saved`,
        accentColor: '#10B981',
      },
      {
        id: 'quiz',
        ...right,
        title: 'Quick Quiz',
        subtitle: 'Check nuance',
        progressBadge: `${progress.xp} XP`,
        accentColor: '#8B5CF6',
      },
    ];
  }

  if (modeId === 'multiplayer') {
    const cefr = resolveLearnerCefr(progress);
    return [
      {
        id: 'quick-join',
        ...left,
        title: 'Quick Join',
        subtitle: 'Auto-match room',
        progressBadge: cefr,
        accentColor: '#10B981',
      },
      {
        id: 'clubs',
        ...center,
        title: 'Speaking Clubs',
        subtitle: 'Topic rooms',
        progressBadge: `${SPEAKING_CLUB_ROOMS.length} rooms`,
        accentColor: '#0EA5E9',
      },
      {
        id: 'host',
        ...right,
        title: 'Host Room',
        subtitle: 'Custom code',
        progressBadge: 'Co-op',
        accentColor: '#F59E0B',
      },
    ];
  }

  // Fallback canonical 3-slot structure (e.g. if queried for Sleuthpawy wings)
  return [
    {
      id: 'forge',
      ...left,
      title: 'Brick Forge',
      subtitle: 'Prefix & Suffix',
      progressBadge: 'Core',
      accentColor: '#10B981',
    },
    {
      id: 'contrast',
      ...center,
      title: 'Contrast Studio',
      subtitle: 'A/B + Cinema',
      progressBadge: 'Studio',
      accentColor: '#F59E0B',
    },
    {
      id: 'vault',
      ...right,
      title: 'Master Vault',
      subtitle: 'Context C1-C2',
      progressBadge: 'Vault',
      accentColor: '#7C3AED',
    },
  ];
}

export interface NearestDoorMatch<T extends { archX?: number; archZ?: number }> {
  door: T;
  index: number;
  distance: number;
}

/**
 * Finds the nearest door within interactive threshold radius of the cat.
 * Uses the front threshold point (archZ + 0.85) so approaching from the hall triggers cleanly.
 */
export function resolveNearestDoor<T extends { archX?: number; archZ?: number }>(
  catX: number,
  catZ: number,
  doors: readonly T[],
  radius = DOOR_HUB_PROXIMITY_RADIUS
): NearestDoorMatch<T> | null {
  let best: NearestDoorMatch<T> | null = null;
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    const placement = DOOR_HUB_PLACEMENTS[i] ?? DOOR_HUB_PLACEMENTS[0];
    const ax = d.archX ?? placement.archX;
    const az = (d.archZ ?? placement.archZ) + 0.85;
    const dist = Math.hypot(catX - ax, catZ - az);
    if (dist <= radius && (!best || dist < best.distance)) {
      best = { door: d, index: i, distance: dist };
    }
  }
  return best;
}

const HUB_PREVENT_DEFAULT_KEYS: ReadonlySet<string> = new Set([
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
  ' ',
  'spacebar',
  'w',
  'a',
  's',
  'd',
  'e',
  'enter',
]);

export function shouldPreventHubKeyDefault(
  key: string,
  activeTagName?: string | null,
  isContentEditable = false
): boolean {
  if (isContentEditable) return false;
  const tag = (activeTagName ?? '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return false;
  }
  return HUB_PREVENT_DEFAULT_KEYS.has(key.toLowerCase());
}

export function computeDoorProgressBulbs(
  completedCount?: number,
  totalCount?: number
): [boolean, boolean, boolean] {
  if (!totalCount || totalCount <= 0) {
    return [true, false, false];
  }
  const ratio = Math.max(0, Math.min(1, (completedCount ?? 0) / totalCount));
  if (ratio >= 0.99) return [true, true, true];
  if (ratio >= 0.5) return [true, true, false];
  if (ratio > 0) return [true, false, false];
  return [false, false, false];
}
