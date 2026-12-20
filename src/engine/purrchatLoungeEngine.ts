import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { TalkFocusMode } from '../types/learning.ts';

export type PurrchatLoungeState = 'entry' | 'standing' | 'seated' | 'exit';
export type PurrchatViewMode = 'in-world' | 'classic';

export type PurrchatLoungeEvent =
  | { type: 'ENTRY_SETTLED' }
  | { type: 'SIT' }
  | { type: 'STAND' }
  | { type: 'SWITCH_MODE'; mode: TalkFocusMode }
  | { type: 'SET_VIEW_MODE'; viewMode: PurrchatViewMode }
  | { type: 'EXIT' }
  | { type: 'RESET' };

export interface PurrchatLoungeSnapshot {
  loungeState: PurrchatLoungeState;
  focusMode: TalkFocusMode;
  viewMode: PurrchatViewMode;
  transitionCount: number;
  sceneInstanceId: number;
}

export interface PurrchatCameraPose {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface PurrchatModeVisualSpec {
  id: TalkFocusMode;
  label: string;
  shortLabel: string;
  subtitle: string;
  accentHex: string;
  lampColorHex: number;
  companionMood: 'friendly' | 'curious' | 'happy';
  promptHint: string;
}

export const PURRCHAT_LOUNGE_BOUNDS = {
  minX: -4.1,
  maxX: 4.1,
  minZ: -2.4,
  maxZ: 3.35,
} as const;

export const PURRCHAT_LOUNGE_SPAWN = {
  x: 0,
  z: 2.55,
  yaw: Math.PI, // facing into the cozy room toward the sofas
} as const;

export const PURRCHAT_PLAYER_SOFA = {
  x: -1.16,
  z: 0.25,
  seatY: 0.5,
  yaw: 1.24, // faces right-forward toward companion cat across the rug
} as const;

export const PURRCHAT_COMPANION_SOFA = {
  x: 1.16,
  z: 0.25,
  seatY: 0.5,
  yaw: -1.24, // faces left-forward toward player cat
} as const;

export const PURRCHAT_SOFA_STAND_SPOT = {
  x: -0.78,
  z: 1.32,
  yaw: 0.85,
} as const;

export const PURRCHAT_SOFA_PROXIMITY_RADIUS = 2.35;
export const PURRCHAT_ENTRY_SETTLE_SEC = 0.85;

export const PURRCHAT_MODE_SPECS: Record<TalkFocusMode, PurrchatModeVisualSpec> = {
  friendly: {
    id: 'friendly',
    label: 'Friendly Chat',
    shortLabel: 'Chat',
    subtitle: 'Relaxed two-cat conversation across the sofas',
    accentHex: '#0EA5E9',
    lampColorHex: 0xffe4b5,
    companionMood: 'friendly',
    promptHint: 'Share how your day feels or tap a starter chip.',
  },
  coach: {
    id: 'coach',
    label: 'Writing Coach',
    shortLabel: 'Coach',
    subtitle: 'Polish phrasing and save natural lines to your deck',
    accentHex: '#10B981',
    lampColorHex: 0xcffafe,
    companionMood: 'curious',
    promptHint: 'Write a full sentence to get a gentle phrasing upgrade.',
  },
  quiz: {
    id: 'quiz',
    label: 'Quick Quiz',
    shortLabel: 'Quiz',
    subtitle: 'Play quick nuance checks right across the coffee table',
    accentHex: '#8B5CF6',
    lampColorHex: 0xe9d5ff,
    companionMood: 'happy',
    promptHint: 'Answer mini-checks inside chat to earn bonus XP & coins.',
  },
};

export function createInitialPurrchatSnapshot(
  focusMode: TalkFocusMode = 'friendly',
  viewMode: PurrchatViewMode = 'in-world'
): PurrchatLoungeSnapshot {
  return {
    loungeState: 'entry',
    focusMode,
    viewMode,
    transitionCount: 0,
    sceneInstanceId: 1,
  };
}

/**
 * Pure finite-state machine for Purrchat's in-world lounge loop:
 *   entry -> standing <-> seated -> exit
 * Switching focus mode or Classic/Split UI never resets sceneInstanceId.
 */
export function reducePurrchatLoungeState(
  prev: PurrchatLoungeSnapshot,
  event: PurrchatLoungeEvent
): PurrchatLoungeSnapshot {
  switch (event.type) {
    case 'ENTRY_SETTLED':
      if (prev.loungeState !== 'entry') return prev;
      return {
        ...prev,
        loungeState: 'standing',
        transitionCount: prev.transitionCount + 1,
      };

    case 'SIT':
      if (prev.loungeState === 'exit' || prev.loungeState === 'seated') return prev;
      return {
        ...prev,
        loungeState: 'seated',
        transitionCount: prev.transitionCount + 1,
      };

    case 'STAND':
      if (prev.loungeState !== 'seated') return prev;
      return {
        ...prev,
        loungeState: 'standing',
        transitionCount: prev.transitionCount + 1,
      };

    case 'SWITCH_MODE':
      if (prev.focusMode === event.mode) return prev;
      return {
        ...prev,
        focusMode: event.mode,
        // Switching scenario keeps the user right where they are in the room (zero scene disposal).
        transitionCount: prev.transitionCount + 1,
      };

    case 'SET_VIEW_MODE':
      if (prev.viewMode === event.viewMode) return prev;
      return {
        ...prev,
        viewMode: event.viewMode,
        transitionCount: prev.transitionCount + 1,
      };

    case 'EXIT':
      if (prev.loungeState === 'exit') return prev;
      return {
        ...prev,
        loungeState: 'exit',
        transitionCount: prev.transitionCount + 1,
      };

    case 'RESET':
      return {
        ...prev,
        loungeState: 'entry',
        transitionCount: prev.transitionCount + 1,
        sceneInstanceId: prev.sceneInstanceId + 1,
      };

    default:
      return prev;
  }
}

export function isNearPlayerSofa(x: number, z: number): boolean {
  const dx = x - PURRCHAT_PLAYER_SOFA.x;
  const dz = z - PURRCHAT_PLAYER_SOFA.z;
  return dx * dx + dz * dz <= PURRCHAT_SOFA_PROXIMITY_RADIUS * PURRCHAT_SOFA_PROXIMITY_RADIUS;
}

export function resolvePurrchatEscapeAction(params: {
  loungeState: PurrchatLoungeState;
  blockerOpen: boolean;
}): 'stand' | 'ignore' | 'exit' {
  if (params.blockerOpen) return 'ignore';
  if (params.loungeState === 'seated') return 'stand';
  return 'exit';
}

export function getPurrchatLoungePhysicsLayout(): WorldPhysicsLayout {
  const boxes: BoxCollider[] = [
    // Low walnut coffee table between the two sofas
    createAnchoredBoxEntity({
      id: 'purrchat-coffee-table',
      label: 'Coffee Table',
      x: 0,
      z: 0.25,
      halfX: 0.52,
      halfZ: 0.31,
      height: 0.48,
      minYPad: 0.35,
      kind: 'furniture',
    }).collider,
    // Player sofa solid footprint (cat stands next to it or seats onto top)
    createAnchoredBoxEntity({
      id: 'purrchat-player-sofa',
      label: 'Player Sofa',
      x: PURRCHAT_PLAYER_SOFA.x,
      z: PURRCHAT_PLAYER_SOFA.z,
      halfX: 0.62,
      halfZ: 0.59,
      height: 0.96,
      minYPad: 0.35,
      kind: 'furniture',
    }).collider,
    // Companion sofa solid footprint
    createAnchoredBoxEntity({
      id: 'purrchat-companion-sofa',
      label: 'Companion Sofa',
      x: PURRCHAT_COMPANION_SOFA.x,
      z: PURRCHAT_COMPANION_SOFA.z,
      halfX: 0.62,
      halfZ: 0.59,
      height: 0.96,
      minYPad: 0.35,
      kind: 'furniture',
    }).collider,
    // Left & right oak bookshelves flanking the back wall
    createAnchoredBoxEntity({
      id: 'purrchat-bookshelf-left',
      label: 'Left Bookshelf',
      x: -2.05,
      z: -2.2,
      halfX: 0.69,
      halfZ: 0.24,
      height: 2.05,
      minYPad: 0.35,
      kind: 'wall',
    }).collider,
    createAnchoredBoxEntity({
      id: 'purrchat-bookshelf-right',
      label: 'Right Bookshelf',
      x: 2.05,
      z: -2.2,
      halfX: 0.69,
      halfZ: 0.24,
      height: 2.05,
      minYPad: 0.35,
      kind: 'wall',
    }).collider,
  ];

  const cylinders: CylinderCollider[] = [
    createAnchoredCylinderEntity({
      id: 'purrchat-floor-lamp',
      label: 'Floor Lamp',
      x: -2.85,
      z: -0.95,
      radius: 0.32,
      height: 1.9,
      minYPad: 0.35,
      kind: 'column',
    }).collider,
    createAnchoredCylinderEntity({
      id: 'purrchat-corner-plant',
      label: 'Corner Plant',
      x: 2.85,
      z: -0.95,
      radius: 0.38,
      height: 1.2,
      minYPad: 0.35,
      kind: 'tree',
    }).collider,
  ];

  return {
    locationId: 'purrchat-lounge',
    bounds: { ...PURRCHAT_LOUNGE_BOUNDS, margin: 0.38 },
    boxes,
    cylinders,
    ramps: [],
    portals: [],
  };
}

/**
 * Computes calm, deterministic camera framing for each Purrchat lounge state.
 * In `seated`, both cats are framed slightly above vertical center so the compact
 * bottom dialogue overlay never covers either cat on the sofas.
 */
export function evaluatePurrchatCameraPose(
  loungeState: PurrchatLoungeState,
  playerX: number,
  playerZ: number,
  viewMode: PurrchatViewMode = 'in-world'
): PurrchatCameraPose {
  if (loungeState === 'entry') {
    return {
      posX: 0,
      posY: 2.85,
      posZ: 6.2,
      targetX: 0,
      targetY: 0.9,
      targetZ: -0.25,
    };
  }

  if (loungeState === 'seated') {
    if (viewMode === 'classic') {
      // Split UI places the stage in its own side column, so center both cats naturally.
      return {
        posX: 0,
        posY: 2.02,
        posZ: 4.55,
        targetX: 0,
        targetY: 0.88,
        targetZ: 0.12,
      };
    }
    // In-World mode keeps both cats nicely lifted above the compact bottom dialogue overlay.
    return {
      posX: 0,
      posY: 1.98,
      posZ: 4.75,
      targetX: 0,
      targetY: 0.52,
      targetZ: 0.18,
    };
  }

  // 'standing' (and fallback): soft trailing overview showing sofas + player cat
  const clampedX = Math.max(-1.6, Math.min(1.6, playerX * 0.45));
  const clampedZ = Math.max(4.45, Math.min(6.45, playerZ + 3.85));
  return {
    posX: clampedX,
    posY: 2.68,
    posZ: clampedZ,
    targetX: playerX * 0.25,
    targetY: 0.82,
    targetZ: Math.min(0.45, playerZ * 0.25 - 0.15),
  };
}
