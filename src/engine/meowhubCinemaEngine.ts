import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import {
  selectQuickJoinRoom,
  SPEAKING_CLUB_ROOMS,
  type SpeakingClubRoomSpec,
} from './speakingClubCatalog.ts';
import type { CatOutfitId, CatPersonaId, CefrLevel } from '../types/learning.ts';
import type {
  MultiplayerPlayerState,
  MultiplayerRoomSummary,
  SpeakingClubLevelFilter,
  SpeakingClubThemeId,
} from '../types/multiplayer.ts';

export type MeowhubPortalId = 'quick-join' | 'clubs' | 'host';

export interface MeowhubCinemaPortalSpec {
  id: MeowhubPortalId;
  title: string;
  marqueeTag: string;
  subtitle: string;
  roomPreviewLabel: string;
  progressBadge: string;
  accentColor: string;
  glowColorHex: number;
  archX: number;
  archZ: number;
  screenWidth: number;
  screenHeight: number;
  yaw: number;
  isGrandCenter?: boolean;
}

export const MEOWHUB_CINEMA_BOUNDS = {
  minX: -5.4,
  maxX: 5.4,
  minZ: -3.2,
  maxZ: 4.3,
} as const;

export const MEOWHUB_CINEMA_SPAWN = {
  x: 0,
  z: 3.2,
  yaw: Math.PI, // facing the glowing grand cinema screens
} as const;

export const MEOWHUB_PORTAL_PROXIMITY_RADIUS = 2.05;

export const MEOWHUB_CINEMA_PORTALS: readonly MeowhubCinemaPortalSpec[] = [
  {
    id: 'quick-join',
    title: 'Quick Join',
    marqueeTag: 'NOW SHOWING',
    subtitle: 'Jump straight into the liveliest matching club',
    roomPreviewLabel: 'Auto-Match · Best Room',
    progressBadge: 'Live',
    accentColor: '#10B981',
    glowColorHex: 0x10b981,
    archX: -3.25,
    archZ: -2.35,
    screenWidth: 2.35,
    screenHeight: 1.55,
    yaw: 0.28,
  },
  {
    id: 'clubs',
    title: 'Speaking Clubs',
    marqueeTag: '14 ROOMS · DIRECT ENTRY',
    subtitle: 'Step straight inside one of 14 themed 3D clubs',
    roomPreviewLabel: 'Cozy Lounge · Observatory · +12',
    progressBadge: `${SPEAKING_CLUB_ROOMS.length} rooms`,
    accentColor: '#818CF8',
    glowColorHex: 0x6366f1,
    archX: 0,
    archZ: -2.85,
    screenWidth: 3.15,
    screenHeight: 1.95,
    yaw: 0,
    isGrandCenter: true,
  },
  {
    id: 'host',
    title: 'Host Room',
    marqueeTag: 'PRIVATE SCREEN',
    subtitle: 'Open a private 3D room & share your code',
    roomPreviewLabel: 'Custom Code · Any Theme',
    progressBadge: 'Create',
    accentColor: '#F59E0B',
    glowColorHex: 0xf59e0b,
    archX: 3.25,
    archZ: -2.35,
    screenWidth: 2.35,
    screenHeight: 1.55,
    yaw: -0.28,
  },
] as const;

export const MEOWHUB_SEAT_BANKS = [
  // Left stepped cinema seating rows flanking the central velvet carpet runner
  { id: 'seats-left-front', x: -3.85, z: 0.55, halfX: 1.15, halfZ: 0.42, height: 0.85 },
  { id: 'seats-left-back', x: -3.85, z: 2.15, halfX: 1.15, halfZ: 0.42, height: 0.95 },
  // Right stepped cinema seating rows
  { id: 'seats-right-front', x: 3.85, z: 0.55, halfX: 1.15, halfZ: 0.42, height: 0.85 },
  { id: 'seats-right-back', x: 3.85, z: 2.15, halfX: 1.15, halfZ: 0.42, height: 0.95 },
] as const;

export const MEOWHUB_STANCHION_COORDS = [
  { id: 'stanchion-l1', x: -1.55, z: 0.55 },
  { id: 'stanchion-l2', x: -1.55, z: 2.15 },
  { id: 'stanchion-r1', x: 1.55, z: 0.55 },
  { id: 'stanchion-r2', x: 1.55, z: 2.15 },
] as const;

export function getMeowhubCinemaPhysicsLayout(): WorldPhysicsLayout {
  const boxes: BoxCollider[] = MEOWHUB_SEAT_BANKS.map((bank) =>
    createAnchoredBoxEntity({
      id: bank.id,
      label: bank.id,
      x: bank.x,
      z: bank.z,
      halfX: bank.halfX,
      halfZ: bank.halfZ,
      height: bank.height,
      minYPad: 0.35,
      kind: 'furniture',
    }).collider
  );

  const cylinders: CylinderCollider[] = MEOWHUB_STANCHION_COORDS.map((st) =>
    createAnchoredCylinderEntity({
      id: st.id,
      label: 'Velvet Stanchion',
      x: st.x,
      z: st.z,
      radius: 0.24,
      height: 0.95,
      minYPad: 0.35,
      kind: 'column',
    }).collider
  );

  return {
    locationId: 'meowhub-cinema-hub',
    bounds: { ...MEOWHUB_CINEMA_BOUNDS, margin: 0.4 },
    boxes,
    cylinders,
    ramps: [],
    portals: [],
  };
}

export function resolveNearestCinemaPortal(
  x: number,
  z: number,
  portals: readonly MeowhubCinemaPortalSpec[] = MEOWHUB_CINEMA_PORTALS
): { index: number; portal: MeowhubCinemaPortalSpec; distance: number } | null {
  let bestIdx = -1;
  let bestDist = Infinity;

  for (let i = 0; i < portals.length; i++) {
    const p = portals[i];
    const d = Math.hypot(x - p.archX, z - (p.archZ + 0.85));
    if (d <= MEOWHUB_PORTAL_PROXIMITY_RADIUS && d < bestDist) {
      bestIdx = i;
      bestDist = d;
    }
  }

  if (bestIdx < 0) return null;
  return {
    index: bestIdx,
    portal: portals[bestIdx],
    distance: bestDist,
  };
}

/**
 * Always picks a real room from the 14 speaking club rooms so entering Speaking Clubs
 * drops the learner straight into a live 3D room scene instead of a flat card catalog.
 */
export function pickDirectClubRoom(
  rooms: readonly MultiplayerRoomSummary[],
  preferredLevel: CefrLevel,
  levelFilter: SpeakingClubLevelFilter = 'all'
): MultiplayerRoomSummary {
  const picked = selectQuickJoinRoom([...rooms], preferredLevel, levelFilter);
  if (picked) return picked;

  const fallbackSpec: SpeakingClubRoomSpec =
    SPEAKING_CLUB_ROOMS.find((r) => r.level === preferredLevel) ?? SPEAKING_CLUB_ROOMS[0];
  return {
    roomId: fallbackSpec.roomId,
    title: fallbackSpec.title,
    description: fallbackSpec.subtitle,
    locationId: fallbackSpec.locationId,
    maxCapacity: 12,
    playerCount: 0,
    activeMode: 'speaking-club',
    themeId: fallbackSpec.themeId,
    topicTitle: fallbackSpec.topicTitle,
    level: fallbackSpec.level,
    keywords: fallbackSpec.keywords,
  };
}

export function buildOptimisticRoomSummary(target: {
  roomId: string;
  locationId?: SpeakingClubRoomSpec['locationId'];
  themeId?: SpeakingClubThemeId;
  roomTitle?: string;
}, existingRooms: readonly MultiplayerRoomSummary[]): MultiplayerRoomSummary {
  const existing = existingRooms.find((r) => r.roomId === target.roomId);
  if (existing) return existing;

  const spec =
    SPEAKING_CLUB_ROOMS.find(
      (r) => (target.themeId && r.themeId === target.themeId) || r.roomId === target.roomId
    ) ?? SPEAKING_CLUB_ROOMS[0];

  return {
    roomId: target.roomId,
    title: target.roomTitle?.trim() || spec.title,
    description: spec.subtitle,
    locationId: target.locationId ?? spec.locationId,
    maxCapacity: 12,
    playerCount: 1,
    activeMode: 'speaking-club',
    themeId: target.themeId ?? spec.themeId,
    topicTitle: spec.topicTitle,
    level: spec.level,
    keywords: spec.keywords,
  };
}

export function buildOptimisticSelfPlayer(params: {
  playerId: string;
  nickname: string;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories: boolean;
  isAccountLinked: boolean;
  room: MultiplayerRoomSummary;
}): MultiplayerPlayerState {
  const spec =
    SPEAKING_CLUB_ROOMS.find((r) => r.themeId === params.room.themeId) ??
    SPEAKING_CLUB_ROOMS[0];
  return {
    playerId: params.playerId,
    nickname: params.nickname,
    tagSuffix: params.playerId.slice(-4).toUpperCase(),
    catPersona: params.catPersona,
    equippedOutfits: params.equippedOutfits,
    professorAccessories: params.professorAccessories,
    isAccountLinked: params.isAccountLinked,
    pos: { ...spec.spawn.position },
    yaw: spec.spawn.yaw,
    action: 'idle',
    emoteUntilMs: 0,
    score: 0,
    joinedAt: Date.now(),
  };
}

export const MATCHMAKING_WAIT_TIMEOUT_MS = 8000;
export const LOCAL_AI_BOT_PLAYER_ID = 'bot-milo-companion';

export function buildLocalAiCompanionBot(
  room: MultiplayerRoomSummary,
  nowMs: number = Date.now()
): MultiplayerPlayerState {
  const spec =
    SPEAKING_CLUB_ROOMS.find((r) => r.themeId === room.themeId) ??
    SPEAKING_CLUB_ROOMS[0];
  return {
    playerId: LOCAL_AI_BOT_PLAYER_ID,
    nickname: 'Milo AI',
    tagSuffix: 'BOT',
    catPersona: spec.coHosts[0]?.catPersona ?? 'pink-teacher',
    equippedOutfits: ['dapper-bowtie'],
    professorAccessories: true,
    isAccountLinked: false,
    pos: {
      x: spec.spawn.position.x + 1.45,
      y: spec.spawn.position.y,
      z: spec.spawn.position.z - 0.55,
    },
    yaw: spec.spawn.yaw - 0.45,
    action: 'wave',
    emoteUntilMs: nowMs + 3200,
    score: 0,
    joinedAt: nowMs,
  };
}

export function resolveMeowhubEscapeAction(params: {
  blockerOpen: boolean;
  roomsDrawerOpen: boolean;
  chatDrawerOpen: boolean;
  catalogViewOpen: boolean;
  inRoom: boolean;
}): 'ignore' | 'close-drawer' | 'close-catalog' | 'back-to-hub' | 'exit' {
  if (params.blockerOpen) return 'ignore';
  if (params.roomsDrawerOpen || params.chatDrawerOpen) return 'close-drawer';
  if (params.catalogViewOpen) return 'close-catalog';
  if (params.inRoom) return 'back-to-hub';
  return 'exit';
}

export function evaluateCinemaHubCameraPose(
  playerX: number,
  playerZ: number
): {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
} {
  const clampedX = Math.max(-1.85, Math.min(1.85, playerX * 0.42));
  const clampedZ = Math.max(4.65, Math.min(6.95, playerZ + 3.45));
  return {
    posX: clampedX,
    posY: 3.15,
    posZ: clampedZ,
    targetX: playerX * 0.28,
    targetY: 1.25,
    targetZ: Math.min(-0.65, playerZ * 0.28 - 1.55),
  };
}
