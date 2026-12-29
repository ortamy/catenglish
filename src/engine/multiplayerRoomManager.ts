import {OWNER_ARCHITECT_ID} from './ownerArchitect.ts';
import crypto from 'node:crypto';
import { isValidCatOutfitId } from './catOutfitShopEngine.ts';
import { clampToLocationBounds, getLocationSpec, type TownLocationId } from './catTownWorld.ts';
import {
  ChatSpamLimiter,
  computeTagSuffix,
  isPlayerWithinGatherRadius,
  MAX_ROOM_CAPACITY,
  MOVE_MIN_INTERVAL_MS,
  MULTIPLAYER_CLUE_TAG_SPOTS,
  MULTIPLAYER_GATHER_SPOTS,
  MULTIPLAYER_QUIZ_POOL,
  PRESET_MULTIPLAYER_ROOMS,
  sanitizeActionState,
  sanitizeChatMessage,
  sanitizeNickname,
  sanitizeRoomId,
  sanitizeRoomTitle,
  shouldEmitPresenceSystemMessage,
  type PresenceSystemRecord,
} from './multiplayerEngine.ts';
import {
  getScavengerTrinketById,
  MEOWLAND_SCAVENGER_TRINKETS,
} from './meowlandScavengerEngine.ts';
import {
  advanceTopicQuestion,
  buildAiCoHostChatMessage,
  buildDeterministicCoHostTurn,
  clampToBreakoutBounds,
  computeLiveTimerRemaining,
  createInitialTopicState,
  getActiveTopicQuestion,
  getSpeakingClubRoomById,
  getSpeakingClubRoomByTheme,
  shuffleTopicQuestion,
  SPEAKING_CLUB_ROOMS,
  SPEAKING_TIMER_DURATION_SEC,
} from './speakingClubCatalog.ts';
import type { CatOutfitId, CatPersonaId, CefrLevel } from '../types/learning.ts';
import {
  MEOWLAND_ITEMS,
  MEOWLAND_PLACEABLES,
  type MeowlandFxKind,
  type MeowlandItemId,
  type MeowlandPlaceableId,
} from './meowlandInventoryEngine.ts';
import {
  createInitialCityQuestState,
  evaluateCityQuestProgress,
  type CityQuestEvalInput,
  type GrandWorldQuestProgressState,
} from './grandWorldQuests.ts';
import type {
  AiCoHostPersona,
  ClientToServerEvent,
  MultiplayerActivityState,
  MultiplayerChatMessage,
  MultiplayerCoopMode,
  MultiplayerPlayerState,
  MultiplayerRoomSummary,
  PlacedWorldProp,
  ServerToClientEvent,
  SocialInteractionEvent,
  SpeakingClubQuestion,
  SpeakingClubThemeId,
  SpeakingClubTopicState,
} from '../types/multiplayer.ts';

export interface RoomModerationReport {
  id: string;
  roomId: string;
  reporterId: string;
  targetPlayerId: string;
  messageId: string;
  reason: string;
  createdAt: number;
}

interface InternalRoom {
  roomId: string;
  title: string;
  description: string;
  locationId: TownLocationId;
  themeId?: SpeakingClubThemeId;
  topicTitle?: string;
  level?: CefrLevel;
  keywords?: string[];
  topic?: SpeakingClubTopicState;
  maxCapacity: number;
  isCustom: boolean;
  players: Map<string, MultiplayerPlayerState>;
  placedProps: Map<string, PlacedWorldProp>;
  chatHistory: MultiplayerChatMessage[];
  activity: MultiplayerActivityState;
  coopQuests?: GrandWorldQuestProgressState;
  pendingCoopBroadcasts?: ServerToClientEvent[];
  quizDeckCursor: number;
  gatherCursor: number;
  scavengerCursor: number;
  clueTagCursor: number;
  lastMoveAtByPlayer: Map<string, number>;
}

const VALID_LOCATIONS: TownLocationId[] = [
  'grand-world',
  'plaza',
  'cafe',
  'park',
  'post-office',
  'bus-stop',
  'roman-ruins',
  'observatory',
];

const VALID_THEMES = new Set<SpeakingClubThemeId>(
  SPEAKING_CLUB_ROOMS.map((r) => r.themeId)
);

function sanitizeLocationId(raw: unknown): TownLocationId {
  if (typeof raw === 'string' && VALID_LOCATIONS.includes(raw as TownLocationId)) {
    return raw as TownLocationId;
  }
  return 'plaza';
}

function sanitizeThemeId(raw: unknown): SpeakingClubThemeId | undefined {
  if (typeof raw === 'string' && VALID_THEMES.has(raw as SpeakingClubThemeId)) {
    return raw as SpeakingClubThemeId;
  }
  return undefined;
}

function sanitizeOutfits(raw: unknown, verifiedArchitect = false): CatOutfitId[] {
  if(verifiedArchitect)return [OWNER_ARCHITECT_ID];
  if (!Array.isArray(raw)) return [];
  const valid = new Set<CatOutfitId>();
  for (const item of raw) {
    if (typeof item === 'string' && isValidCatOutfitId(item)) {
      valid.add(item);
      if (valid.size >= 4) break;
    }
  }
  return Array.from(valid);
}

function sanitizePersona(raw: unknown): CatPersonaId {
  return raw === 'pink-teacher' ? 'pink-teacher' : 'classic';
}

const VALID_ITEM_IDS = new Set<string>(MEOWLAND_ITEMS.map((i) => i.id));
const VALID_PLACEABLE_IDS = new Set<string>(MEOWLAND_PLACEABLES.map((p) => p.id));

function sanitizeEquippedItemId(raw: unknown): MeowlandItemId | null | undefined {
  if (raw === null) return null;
  if (typeof raw === 'string' && VALID_ITEM_IDS.has(raw)) {
    return raw as MeowlandItemId;
  }
  return undefined;
}

function sanitizePlaceableId(raw: unknown): MeowlandPlaceableId | null {
  if (typeof raw === 'string' && VALID_PLACEABLE_IDS.has(raw)) {
    return raw as MeowlandPlaceableId;
  }
  return null;
}

function sanitizeFxKind(raw: unknown): MeowlandFxKind {
  if (raw === 'sparkles' || raw === 'notes' || raw === 'camera') return raw;
  return 'hearts';
}

function makeFreeRoamActivity(now = Date.now()): MultiplayerActivityState {
  return {
    mode: 'free-roam',
    roundId: `roam_${now.toString(36)}`,
    startedAt: now,
    endsAt: 0,
    roundIndex: 0,
    totalRounds: 0,
  };
}

function makeSpeakingClubActivity(now = Date.now()): MultiplayerActivityState {
  return {
    mode: 'speaking-club',
    roundId: `club_${now.toString(36)}`,
    startedAt: now,
    endsAt: 0,
    roundIndex: 1,
    totalRounds: 3,
  };
}

export class MultiplayerRoomManager {
  private rooms = new Map<string, InternalRoom>();
  private chatLimiter = new ChatSpamLimiter();
  private reports: RoomModerationReport[] = [];
  private lastPresenceSystemByKey = new Map<string, PresenceSystemRecord>();

  constructor() {
    for (const preset of PRESET_MULTIPLAYER_ROOMS) {
      const themeSpec = preset.themeId ? getSpeakingClubRoomByTheme(preset.themeId) : null;
      this.rooms.set(preset.roomId, {
        roomId: preset.roomId,
        title: preset.title,
        description: preset.description,
        locationId: preset.locationId,
        themeId: preset.themeId,
        topicTitle: preset.topicTitle,
        level: preset.level,
        keywords: preset.keywords ? [...preset.keywords] : undefined,
        topic: themeSpec ? createInitialTopicState(themeSpec.themeId) : undefined,
        maxCapacity: preset.maxCapacity,
        isCustom: false,
        players: new Map(),
        placedProps: new Map(),
        chatHistory: [],
        activity: themeSpec ? makeSpeakingClubActivity() : makeFreeRoamActivity(),
        quizDeckCursor: 0,
        gatherCursor: 0,
        scavengerCursor: 0,
        clueTagCursor: 0,
        lastMoveAtByPlayer: new Map(),
      });
    }
  }

  getRoomSummaries(): MultiplayerRoomSummary[] {
    const out: MultiplayerRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (room.isCustom && room.players.size === 0) continue;
      out.push(this.toSummary(room));
    }
    return out;
  }

  getReports(): RoomModerationReport[] {
    return [...this.reports];
  }

  private toSummary(room: InternalRoom): MultiplayerRoomSummary {
    return {
      roomId: room.roomId,
      title: room.title,
      description: room.description,
      locationId: room.locationId,
      playerCount: room.players.size,
      maxCapacity: room.maxCapacity,
      activeMode: room.activity.mode,
      isCustom: room.isCustom,
      themeId: room.themeId,
      topicTitle: room.topicTitle,
      level: room.level,
      keywords: room.keywords,
    };
  }

  private appendChat(room: InternalRoom, msg: MultiplayerChatMessage): void {
    room.chatHistory.push(msg);
    if (room.chatHistory.length > 50) {
      room.chatHistory.splice(0, room.chatHistory.length - 50);
    }
  }

  private evaluateCoopQuestsOnRoom(
    room: InternalRoom,
    actor: MultiplayerPlayerState | undefined,
    input: CityQuestEvalInput,
    now: number
  ): void {
    if (room.locationId !== 'grand-world') return;
    if (!room.coopQuests) {
      room.coopQuests = createInitialCityQuestState();
    }
    const prev = room.coopQuests;
    const res = evaluateCityQuestProgress(prev, input);
    if (
      res.newlyCompletedSteps.length === 0 &&
      res.newlyCompletedQuests.length === 0 &&
      res.next.visitedDistrictIds.length === prev.visitedDistrictIds.length
    ) {
      return;
    }

    room.coopQuests = res.next;
    const out = room.pendingCoopBroadcasts ?? [];

    if (res.newlyCompletedQuests.length > 0) {
      for (const member of room.players.values()) {
        member.score += 25 * res.newlyCompletedQuests.length;
      }
      const firstQuest = res.newlyCompletedQuests[0];
      const msg: MultiplayerChatMessage = {
        id: `coop_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        roomId: room.roomId,
        playerId: 'system',
        nickname: 'City Quest Co-Op',
        tagSuffix: 'COOP',
        catPersona: 'pink-teacher',
        text: `${actor?.nickname ?? 'Friends'} completed co-op quest "${firstQuest.title}" (+${firstQuest.coinReward} Coins)!`,
        kind: 'system',
        createdAt: now,
      };
      this.appendChat(room, msg);
      out.push({ type: 'chat:message', message: msg });
    }

    out.push({
      type: 'coop:quest_state',
      coopQuests: {
        visitedDistrictIds: [...res.next.visitedDistrictIds],
        completedStepIds: [...res.next.completedStepIds],
        completedQuestIds: [...res.next.completedQuestIds],
      },
      actorId: actor?.playerId,
      actorNickname: actor?.nickname,
      newlyCompletedSteps: res.newlyCompletedSteps.map((s) => s.id),
      newlyCompletedQuests: res.newlyCompletedQuests.map((q) => ({
        id: q.id,
        title: q.title,
        coinReward: q.coinReward,
        xpReward: q.xpReward,
      })),
    });

    room.pendingCoopBroadcasts = out;
  }

  consumeCoopQuestBroadcasts(roomId: string): ServerToClientEvent[] {
    const room = this.rooms.get(roomId);
    if (!room || !room.pendingCoopBroadcasts || room.pendingCoopBroadcasts.length === 0) {
      return [];
    }
    const events = room.pendingCoopBroadcasts;
    room.pendingCoopBroadcasts = [];
    return events;
  }

  joinRoom(
    payload: Extract<ClientToServerEvent, { type: 'room:join' }>,
    now = Date.now(),
    verifiedAdmin = false,
    verifiedArchitect = false
  ):
    | {
        ok: true;
        roomId: string;
        didJoin: boolean;
        didEmitSystemMessage: boolean;
        welcome: Extract<ServerToClientEvent, { type: 'room:welcome' }>;
        broadcastJoin: Extract<ServerToClientEvent, { type: 'player:joined' }>;
        systemMessage: Extract<ServerToClientEvent, { type: 'chat:message' }>;
      }
    | {
        ok: false;
        error: Extract<ServerToClientEvent, { type: 'room:error' }>;
      } {
    const cleanRoomId = sanitizeRoomId(payload.roomId);
    if (!cleanRoomId) {
      return {
        ok: false,
        error: {
          type: 'room:error',
          code: 'INVALID_ROOM',
          message: 'Room code must be 2–24 letters or numbers.',
        },
      };
    }

    let room = this.rooms.get(cleanRoomId);
    if (!room) {
      const requestedTheme = sanitizeThemeId(payload.themeId);
      const matchedSpec =
        (requestedTheme ? getSpeakingClubRoomByTheme(requestedTheme) : null) ??
        getSpeakingClubRoomById(cleanRoomId);

      const locId = matchedSpec ? matchedSpec.locationId : sanitizeLocationId(payload.locationId);
      const locSpec = getLocationSpec(locId);
      const effectiveTheme = matchedSpec?.themeId ?? 'cozy-cat-cafe';
      const clubSpec = getSpeakingClubRoomByTheme(effectiveTheme);

      room = {
        roomId: cleanRoomId,
        title: sanitizeRoomTitle(
          payload.roomTitle ?? '',
          matchedSpec ? matchedSpec.title : `${locSpec.shortName} Club`
        ),
        description: matchedSpec
          ? matchedSpec.subtitle
          : `Custom Speaking Club room in ${clubSpec.title}.`,
        locationId: locId,
        themeId: requestedTheme ?? matchedSpec?.themeId,
        topicTitle: (requestedTheme ?? matchedSpec?.themeId) ? clubSpec.topicTitle : undefined,
        level: (requestedTheme ?? matchedSpec?.themeId) ? clubSpec.level : undefined,
        keywords: (requestedTheme ?? matchedSpec?.themeId) ? [...clubSpec.keywords] : undefined,
        topic:
          requestedTheme || matchedSpec
            ? createInitialTopicState(requestedTheme ?? matchedSpec!.themeId, now)
            : undefined,
        maxCapacity: MAX_ROOM_CAPACITY,
        isCustom: true,
        players: new Map(),
        placedProps: new Map(),
        chatHistory: [],
        activity:
          requestedTheme || matchedSpec
            ? makeSpeakingClubActivity(now)
            : makeFreeRoamActivity(now),
        coopQuests: locId === 'grand-world' ? createInitialCityQuestState() : undefined,
        quizDeckCursor: 0,
        gatherCursor: 0,
        scavengerCursor: 0,
        clueTagCursor: 0,
        lastMoveAtByPlayer: new Map(),
      };
      this.rooms.set(cleanRoomId, room);
    }

    const rawPlayerId =
      typeof payload.playerId === 'string' && payload.playerId.trim().length >= 4
        ? payload.playerId.trim().slice(0, 48)
        : `plyr_${crypto.randomBytes(8).toString('hex')}`;

    const alreadyInside = room.players.has(rawPlayerId);
    if (!alreadyInside && room.players.size >= room.maxCapacity) {
      return {
        ok: false,
        error: {
          type: 'room:error',
          code: 'ROOM_FULL',
          message: `This room is full (${room.maxCapacity}/${room.maxCapacity} cats). Try another room!`,
        },
      };
    }

    const clubSpec = room.themeId ? getSpeakingClubRoomByTheme(room.themeId) : null;
    const locSpec = getLocationSpec(room.locationId);
    const spawnBase = clubSpec ? clubSpec.spawn : locSpec.spawn;

    const slotAngle = (room.players.size % 8) * (Math.PI / 4);
    const offsetR = room.players.size === 0 ? 0 : 1.05;
    const rawSpawn = {
      x: Number((spawnBase.position.x + Math.cos(slotAngle) * offsetR).toFixed(2)),
      y: spawnBase.position.y,
      z: Number((spawnBase.position.z + Math.sin(slotAngle) * offsetR).toFixed(2)),
    };
    const initialPos = room.themeId
      ? clampToBreakoutBounds(rawSpawn, room.themeId)
      : clampToLocationBounds(rawSpawn, room.locationId);

    const existingPlayer = room.players.get(rawPlayerId);
    const player: MultiplayerPlayerState = {
      playerId: rawPlayerId,
      nickname: sanitizeNickname(payload.nickname ?? ''),
      tagSuffix: computeTagSuffix(rawPlayerId),
      catPersona: sanitizePersona(payload.catPersona),
      equippedOutfits: sanitizeOutfits(payload.equippedOutfits,verifiedAdmin&&verifiedArchitect),
      professorAccessories: Boolean(payload.professorAccessories),
      equippedItemId:
        sanitizeEquippedItemId(payload.equippedItemId) ??
        existingPlayer?.equippedItemId ??
        null,
      pos: existingPlayer?.pos ?? initialPos,
      yaw: existingPlayer?.yaw ?? spawnBase.yaw,
      action: 'idle',
      emoteUntilMs: 0,
      score: existingPlayer?.score ?? 0,
      joinedAt: existingPlayer?.joinedAt ?? now,
      isAccountLinked: Boolean(payload.isAccountLinked),
      isVerifiedAdmin: verifiedAdmin === true,
    };

    room.players.set(rawPlayerId, player);

    // Seed an opening AI Co-Host spark when the room has no discussion messages yet
    if (clubSpec && room.topic && room.chatHistory.length === 0) {
      const openingHost = clubSpec.coHosts[0];
      const activeQ = getActiveTopicQuestion(room.topic);
      const qIdx = clubSpec.questions.findIndex((q) => q.id === activeQ.question.id);
      const openingText =
        openingHost.openingByQuestionIndex[Math.max(0, qIdx)] ?? activeQ.question.starter;
      this.appendChat(
        room,
        buildAiCoHostChatMessage({
          roomId: room.roomId,
          host: openingHost,
          reply: `Welcome to ${clubSpec.title}! ${openingText} What do you think?`,
          createdAt: now - 10,
          suffix: 'seed',
        })
      );
    }

    const presenceKey = `${room.roomId}:${rawPlayerId}`;
    const shouldEmitJoinMsg =
      !alreadyInside &&
      shouldEmitPresenceSystemMessage(
        this.lastPresenceSystemByKey.get(presenceKey),
        'join',
        now
      );

    const joinChatMsg: MultiplayerChatMessage = {
      id: `sys_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      roomId: room.roomId,
      playerId: 'system',
      nickname: 'Meowhub Host',
      tagSuffix: 'HOST',
      catPersona: 'pink-teacher',
      text: `${player.nickname} joined ${room.title}!`,
      kind: 'system',
      createdAt: now,
    };
    if (shouldEmitJoinMsg) {
      this.lastPresenceSystemByKey.set(presenceKey, { kind: 'join', at: now });
      this.appendChat(room, joinChatMsg);
    }

    const liveTopic = room.topic
      ? {
          ...room.topic,
          timerSecondsRemaining: computeLiveTimerRemaining(room.topic, now),
        }
      : undefined;

    const summary = this.toSummary(room);
    return {
      ok: true,
      roomId: room.roomId,
      didJoin: !alreadyInside,
      didEmitSystemMessage: shouldEmitJoinMsg,
      welcome: {
        type: 'room:welcome',
        selfPlayerId: rawPlayerId,
        room: summary,
        players: Array.from(room.players.values()),
        chatHistory: [...room.chatHistory],
        activity: room.activity,
        topic: liveTopic,
        placedProps: Array.from(room.placedProps.values()),
        coopQuests: room.coopQuests
          ? {
              visitedDistrictIds: [...room.coopQuests.visitedDistrictIds],
              completedStepIds: [...room.coopQuests.completedStepIds],
              completedQuestIds: [...room.coopQuests.completedQuestIds],
            }
          : undefined,
      },
      broadcastJoin: {
        type: 'player:joined',
        player,
        room: summary,
      },
      systemMessage: {
        type: 'chat:message',
        message: joinChatMsg,
      },
    };
  }

  leaveRoom(
    roomId: string,
    playerId: string,
    now = Date.now()
  ): {
    roomId: string;
    didEmitSystemMessage: boolean;
    broadcastLeft: Extract<ServerToClientEvent, { type: 'player:left' }>;
    systemMessage: Extract<ServerToClientEvent, { type: 'chat:message' }>;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    room.players.delete(playerId);
    room.lastMoveAtByPlayer.delete(playerId);
    this.chatLimiter.clearPlayer(playerId);

    const presenceKey = `${room.roomId}:${playerId}`;
    const shouldEmitLeaveMsg = shouldEmitPresenceSystemMessage(
      this.lastPresenceSystemByKey.get(presenceKey),
      'leave',
      now
    );

    const leaveMsg: MultiplayerChatMessage = {
      id: `sys_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      roomId: room.roomId,
      playerId: 'system',
      nickname: 'Meowhub Host',
      tagSuffix: 'HOST',
      catPersona: 'pink-teacher',
      text: `${player.nickname} left the room.`,
      kind: 'system',
      createdAt: now,
    };
    if (shouldEmitLeaveMsg) {
      this.lastPresenceSystemByKey.set(presenceKey, { kind: 'leave', at: now });
      this.appendChat(room, leaveMsg);
    }

    const summary = this.toSummary(room);
    if (room.isCustom && room.players.size === 0) {
      this.rooms.delete(room.roomId);
    }

    return {
      roomId,
      didEmitSystemMessage: shouldEmitLeaveMsg,
      broadcastLeft: {
        type: 'player:left',
        playerId,
        room: summary,
      },
      systemMessage: {
        type: 'chat:message',
        message: leaveMsg,
      },
    };
  }

  handleMove(
    roomId: string,
    playerId: string,
    payload: Extract<ClientToServerEvent, { type: 'player:move' }>,
    now = Date.now()
  ): Extract<ServerToClientEvent, { type: 'player:moved' }> | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    const lastMove = room.lastMoveAtByPlayer.get(playerId) ?? 0;
    if (now - lastMove < MOVE_MIN_INTERVAL_MS) {
      return null;
    }
    room.lastMoveAtByPlayer.set(playerId, now);
    if ((player.jailUntilMs ?? 0) > now) {
      return { type: 'player:moved', playerId, pos: player.pos, yaw: player.yaw, action: 'idle' };
    }

    const rawPos = payload.pos;
    if (
      !rawPos ||
      !Number.isFinite(rawPos.x) ||
      !Number.isFinite(rawPos.y) ||
      !Number.isFinite(rawPos.z)
    ) {
      return null;
    }

    const minY = room.locationId === 'grand-world' ? -0.5 : 0;
    const maxY = room.locationId === 'grand-world' ? 6.5 : 4.5;
    const rounded = {
      x: Number(rawPos.x.toFixed(3)),
      y: Math.max(minY, Math.min(maxY, Number(rawPos.y.toFixed(3)))),
      z: Number(rawPos.z.toFixed(3)),
    };
    const clamped = room.themeId
      ? clampToBreakoutBounds(rounded, room.themeId)
      : clampToLocationBounds(rounded, room.locationId);
    const yaw = Number.isFinite(payload.yaw) ? Number(payload.yaw.toFixed(3)) : player.yaw;
    const action = sanitizeActionState(payload.action);

    player.pos = clamped;
    player.yaw = yaw;
    player.action = action;

    if (room.locationId === 'grand-world') {
      this.evaluateCoopQuestsOnRoom(room, player, { pos: clamped }, now);
    }

    return {
      type: 'player:moved',
      playerId,
      pos: clamped,
      yaw,
      action,
    };
  }

  setVerifiedAdmin(roomId: string, playerId: string, isVerifiedAdmin: boolean): Extract<ServerToClientEvent, { type: 'player:updated' }> | null {
    const player = this.rooms.get(roomId)?.players.get(playerId);
    if (!player || player.isVerifiedAdmin === isVerifiedAdmin) return null;
    player.isVerifiedAdmin = isVerifiedAdmin;
    if(!isVerifiedAdmin)player.equippedOutfits=player.equippedOutfits.filter(id=>id!==OWNER_ARCHITECT_ID);
    return { type: 'player:updated', player };
  }

  setModerationEffect(roomId: string, playerId: string, effect: 'jail' | 'mute', untilMs: number | null): Extract<ServerToClientEvent, { type: 'moderation:state' }> | null {
    const player = this.rooms.get(roomId)?.players.get(playerId);
    if (!player) return null;
    if (effect === 'jail') {
      player.jailUntilMs = untilMs ?? undefined;
      if (untilMs !== null) player.action = 'idle';
    } else player.muteUntilMs = untilMs ?? undefined;
    return { type: 'moderation:state', playerId, effect, untilMs, ...(effect === 'jail' && untilMs !== null ? {anchor: {...player.pos}} : {}) };
  }

  handleUpdateAppearance(
    roomId: string,
    playerId: string,
    payload: Extract<ClientToServerEvent, { type: 'player:appearance' }>,
    verifiedArchitect = false
  ): Extract<ServerToClientEvent, { type: 'player:updated' }> | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    player.nickname = sanitizeNickname(payload.nickname);
    player.catPersona = sanitizePersona(payload.catPersona);
    player.equippedOutfits = sanitizeOutfits(payload.equippedOutfits,player.isVerifiedAdmin===true&&verifiedArchitect);
    player.professorAccessories = Boolean(payload.professorAccessories);
    if (payload.equippedItemId !== undefined) {
      player.equippedItemId = sanitizeEquippedItemId(payload.equippedItemId) ?? null;
    }
    player.isAccountLinked = Boolean(payload.isAccountLinked);

    return {
      type: 'player:updated',
      player,
    };
  }

  handlePlaceProp(
    roomId: string,
    playerId: string,
    payload: Extract<ClientToServerEvent, { type: 'prop:place' }>,
    now = Date.now()
  ): Extract<ServerToClientEvent, { type: 'prop:placed' }> | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;
    const propType = sanitizePlaceableId(payload.propType);
    if (!propType) return null;
    if (
      !payload.pos ||
      !Number.isFinite(payload.pos.x) ||
      !Number.isFinite(payload.pos.y) ||
      !Number.isFinite(payload.pos.z)
    ) {
      return null;
    }

    const minPropY = room.locationId === 'grand-world' ? -0.5 : 0;
    const maxPropY = room.locationId === 'grand-world' ? 6.5 : 2.5;
    const clamped = clampToLocationBounds(
      {
        x: Number(payload.pos.x.toFixed(2)),
        y: Math.max(minPropY, Math.min(maxPropY, Number(payload.pos.y.toFixed(2)))),
        z: Number(payload.pos.z.toFixed(2)),
      },
      room.locationId
    );
    const yaw = Number.isFinite(payload.yaw) ? Number(payload.yaw.toFixed(3)) : 0;
    const customText =
      propType === 'message-sign' && typeof payload.customText === 'string'
        ? payload.customText
            .replace(/[<>]/g, '')
            .replace(/[\u0000-\u001F\u007F]/g, ' ')
            .trim()
            .slice(0, 42) || 'Welcome to Meowland!'
        : undefined;

    if (room.placedProps.size >= 16) {
      const oldestKey = room.placedProps.keys().next().value;
      if (oldestKey) room.placedProps.delete(oldestKey);
    }

    const prop: PlacedWorldProp = {
      id: `prop_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      ownerId: player.playerId,
      ownerNickname: player.nickname,
      propType,
      pos: clamped,
      yaw,
      customText,
      placedAt: now,
    };
    room.placedProps.set(prop.id, prop);

    if (room.locationId === 'grand-world') {
      this.evaluateCoopQuestsOnRoom(room, player, { placedPropType: prop.propType }, now);
    }

    return {
      type: 'prop:placed',
      prop,
    };
  }

  handleRemoveProp(
    roomId: string,
    playerId: string,
    propId: string
  ): Extract<ServerToClientEvent, { type: 'prop:removed' }> | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const existing = room.placedProps.get(propId);
    if (!existing || existing.ownerId !== playerId) return null;
    room.placedProps.delete(propId);
    return {
      type: 'prop:removed',
      propId,
    };
  }

  handleSocialInteract(
    roomId: string,
    playerId: string,
    payload: Extract<ClientToServerEvent, { type: 'social:interact' }>,
    now = Date.now()
  ): {
    interactionEvent: Extract<ServerToClientEvent, { type: 'social:interacted' }>;
    chatEvent: Extract<ServerToClientEvent, { type: 'chat:message' }>;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    const targetName = sanitizeNickname(payload.targetName || 'Friend Cat');
    const actionLabel = String(payload.actionLabel || 'High-Paw')
      .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
      .trim()
      .slice(0, 32);
    const verb = String(payload.verb || 'greet')
      .replace(/[^a-zA-Z-]/g, '')
      .slice(0, 18) || 'greet';

    const pos =
      payload.pos &&
      Number.isFinite(payload.pos.x) &&
      Number.isFinite(payload.pos.y) &&
      Number.isFinite(payload.pos.z)
        ? clampToLocationBounds(payload.pos, room.locationId)
        : player.pos;

    const interaction: SocialInteractionEvent = {
      id: `soc_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      actorId: player.playerId,
      actorName: player.nickname,
      targetId: String(payload.targetId || '').slice(0, 48),
      targetName,
      itemId: sanitizeEquippedItemId(payload.itemId) ?? null,
      actionLabel,
      verb,
      fxKind: sanitizeFxKind(payload.fxKind),
      pos,
      createdAt: now,
    };

    const msg: MultiplayerChatMessage = {
      id: `socmsg_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      roomId: room.roomId,
      playerId: player.playerId,
      nickname: player.nickname,
      tagSuffix: player.tagSuffix,
      catPersona: player.catPersona,
      text: `${actionLabel} -> ${targetName}!`,
      kind: 'emote',
      createdAt: now,
    };
    this.appendChat(room, msg);

    const targetPlayer = room.players.get(interaction.targetId);
    if (targetPlayer && targetPlayer.playerId !== player.playerId) {
      player.score += 10;
      targetPlayer.score += 10;
    }

    if (room.locationId === 'grand-world') {
      this.evaluateCoopQuestsOnRoom(room, player, { interactionVerb: interaction.verb }, now);
    }

    return {
      interactionEvent: { type: 'social:interacted', interaction },
      chatEvent: { type: 'chat:message', message: msg },
    };
  }

  handleCoopQuestAction(
    roomId: string,
    playerId: string,
    rawAction: CityQuestEvalInput | undefined,
    now = Date.now()
  ): ServerToClientEvent[] {
    const room = this.rooms.get(roomId);
    if (!room || room.locationId !== 'grand-world' || !rawAction) return [];
    const player = room.players.get(playerId);
    if (!player) return [];

    const cleanId = (v: unknown) =>
      typeof v === 'string' ? v.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || null : null;

    const sanitized: CityQuestEvalInput = {
      completedHotspotId: cleanId(rawAction.completedHotspotId),
      standingOnSurfaceId: cleanId(rawAction.standingOnSurfaceId),
      passedPortalId: cleanId(rawAction.passedPortalId),
      commandTargetId: cleanId(rawAction.commandTargetId) as CityQuestEvalInput['commandTargetId'],
      completedCheckId: cleanId(rawAction.completedCheckId),
      interactionVerb: cleanId(rawAction.interactionVerb),
      placedPropType: sanitizePlaceableId(rawAction.placedPropType),
    };

    if (
      rawAction.pos &&
      Number.isFinite(rawAction.pos.x) &&
      Number.isFinite(rawAction.pos.y) &&
      Number.isFinite(rawAction.pos.z)
    ) {
      sanitized.pos = clampToLocationBounds(rawAction.pos, room.locationId);
    }

    this.evaluateCoopQuestsOnRoom(room, player, sanitized, now);
    return this.consumeCoopQuestBroadcasts(roomId);
  }

  handleEmote(
    roomId: string,
    playerId: string,
    payload: Extract<ClientToServerEvent, { type: 'player:emote' }>,
    now = Date.now()
  ): {
    emoteEvent: Extract<ServerToClientEvent, { type: 'player:emoted' }>;
    chatEvent?: Extract<ServerToClientEvent, { type: 'chat:message' }>;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    const emote = sanitizeActionState(payload.emote);
    const emoteUntilMs = now + 2200;
    player.action = emote;
    player.emoteUntilMs = emoteUntilMs;

    let chatEvent: Extract<ServerToClientEvent, { type: 'chat:message' }> | undefined;
    if (emote === 'meow' || emote === 'wave' || emote === 'dance') {
      const label =
        emote === 'meow' ? 'meowed happily!' : emote === 'wave' ? 'waved a paw!' : 'started dancing!';
      const msg: MultiplayerChatMessage = {
        id: `emo_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        roomId: room.roomId,
        playerId: player.playerId,
        nickname: player.nickname,
        tagSuffix: player.tagSuffix,
        catPersona: player.catPersona,
        text: label,
        kind: 'emote',
        createdAt: now,
      };
      this.appendChat(room, msg);
      chatEvent = { type: 'chat:message', message: msg };
    }

    return {
      emoteEvent: {
        type: 'player:emoted',
        playerId,
        emote,
        emoteUntilMs,
      },
      chatEvent,
    };
  }

  handleChat(
    roomId: string,
    playerId: string,
    textRaw: string,
    now = Date.now()
  ):
    | {
        ok: true;
        broadcast: Extract<ServerToClientEvent, { type: 'chat:message' }>;
        speakerNickname: string;
        shouldTriggerAi: boolean;
      }
    | { ok: false; error: Extract<ServerToClientEvent, { type: 'chat:rate_limited' }> }
    | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    const clean = sanitizeChatMessage(textRaw);
    if (!clean) return null;

    const rateCheck = this.chatLimiter.check(playerId, now);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: {
          type: 'chat:rate_limited',
          retryAfterMs: rateCheck.retryAfterMs,
          reason: rateCheck.reason,
        },
      };
    }

    const msg: MultiplayerChatMessage = {
      id: `msg_${now.toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      roomId: room.roomId,
      playerId: player.playerId,
      nickname: player.nickname,
      tagSuffix: player.tagSuffix,
      catPersona: player.catPersona,
      text: clean,
      kind: 'chat',
      createdAt: now,
    };
    this.appendChat(room, msg);

    const shouldTriggerAi = Boolean(
      room.topic && now - room.topic.lastAiTurnAt >= 1200
    );

    return {
      ok: true,
      broadcast: { type: 'chat:message', message: msg },
      speakerNickname: player.nickname,
      shouldTriggerAi,
    };
  }

  handleReport(
    roomId: string,
    reporterId: string,
    payload: Extract<ClientToServerEvent, { type: 'chat:report' }>,
    now = Date.now()
  ): Extract<ServerToClientEvent, { type: 'chat:reported' }> | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.players.has(reporterId)) return null;

    const targetId = String(payload.targetPlayerId ?? '').slice(0, 48);
    const messageId = String(payload.messageId ?? '').slice(0, 48);
    const reason = sanitizeChatMessage(payload.reason ?? 'Inappropriate chat') || 'Reported';

    this.reports.push({
      id: `rep_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      roomId,
      reporterId,
      targetPlayerId: targetId,
      messageId,
      reason,
      createdAt: now,
    });
    if (this.reports.length > 200) {
      this.reports.splice(0, this.reports.length - 200);
    }

    return {
      type: 'chat:reported',
      messageId,
      targetPlayerId: targetId,
      ok: true,
    };
  }

  startMode(
    roomId: string,
    mode: MultiplayerCoopMode,
    now = Date.now()
  ): Extract<ServerToClientEvent, { type: 'activity:state' }> | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    if (mode === 'speaking-club') {
      room.activity = makeSpeakingClubActivity(now);
    } else if (mode === 'free-roam') {
      room.activity = makeFreeRoamActivity(now);
    } else if (mode === 'quiz-relay') {
      const q = MULTIPLAYER_QUIZ_POOL[room.quizDeckCursor % MULTIPLAYER_QUIZ_POOL.length];
      room.quizDeckCursor += 1;
      room.activity = {
        mode: 'quiz-relay',
        roundId: `quiz_${now.toString(36)}_${room.quizDeckCursor}`,
        startedAt: now,
        endsAt: now + 22_000,
        roundIndex: room.activity.mode === 'quiz-relay' ? (room.activity.roundIndex % 3) + 1 : 1,
        totalRounds: 3,
        quiz: {
          question: q,
          answeredPlayerIds: [],
          correctPlayerIds: [],
          revealed: false,
        },
      };
    } else if (mode === 'scavenger-hunt') {
      const trinket =
        MEOWLAND_SCAVENGER_TRINKETS[room.scavengerCursor % MEOWLAND_SCAVENGER_TRINKETS.length];
      room.scavengerCursor += 1;
      room.activity = {
        mode: 'scavenger-hunt',
        roundId: `scav_${now.toString(36)}_${room.scavengerCursor}`,
        startedAt: now,
        endsAt: now + 90_000,
        roundIndex:
          room.activity.mode === 'scavenger-hunt' ? (room.activity.roundIndex % 3) + 1 : 1,
        totalRounds: 3,
        scavenger: {
          trinketId: trinket.id,
          name: trinket.name,
          icon: trinket.icon,
          cefr: trinket.cefr,
          clue: trinket.clue,
          districtId: trinket.districtId,
          targetPos: { ...trinket.pos },
          collectedByPlayerIds: [],
          completed: false,
        },
      };
    } else if (mode === 'clue-tag') {
      const spot =
        MULTIPLAYER_CLUE_TAG_SPOTS[room.clueTagCursor % MULTIPLAYER_CLUE_TAG_SPOTS.length];
      room.clueTagCursor += 1;
      room.activity = {
        mode: 'clue-tag',
        roundId: `tag_${now.toString(36)}_${room.clueTagCursor}`,
        startedAt: now,
        endsAt: now + 75_000,
        roundIndex: room.activity.mode === 'clue-tag' ? (room.activity.roundIndex % 3) + 1 : 1,
        totalRounds: 3,
        clueTag: {
          spotId: spot.id,
          title: spot.title,
          clue: spot.clue,
          districtId: spot.districtId,
          targetPos: { ...spot.targetPos },
          radius: spot.radius,
          taggedPlayerIds: [],
          completed: false,
        },
      };
    } else {
      const spots = MULTIPLAYER_GATHER_SPOTS[room.locationId] ?? MULTIPLAYER_GATHER_SPOTS.plaza;
      const spot = spots[room.gatherCursor % spots.length];
      room.gatherCursor += 1;
      room.activity = {
        mode: 'spatial-gather',
        roundId: `gather_${now.toString(36)}_${room.gatherCursor}`,
        startedAt: now,
        endsAt: now + 25_000,
        roundIndex: 1,
        totalRounds: 1,
        gather: {
          spot,
          arrivedPlayerIds: [],
          completed: false,
        },
      };
    }

    return {
      type: 'activity:state',
      activity: room.activity,
      players: Array.from(room.players.values()),
    };
  }

  submitQuizAnswer(
    roomId: string,
    playerId: string,
    roundId: string,
    option: string
  ): {
    event: Extract<ServerToClientEvent, { type: 'activity:state' }>;
    isCorrect: boolean;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;
    const quiz = room.activity.quiz;
    if (room.activity.mode !== 'quiz-relay' || !quiz || room.activity.roundId !== roundId) {
      return null;
    }
    if (quiz.answeredPlayerIds.includes(playerId)) {
      return null;
    }

    quiz.answeredPlayerIds.push(playerId);
    const isCorrect = option === quiz.question.correctAnswer;
    if (isCorrect) {
      quiz.correctPlayerIds.push(playerId);
      player.score += 10;
    }
    if (quiz.answeredPlayerIds.length >= room.players.size) {
      quiz.revealed = true;
    }

    return {
      isCorrect,
      event: {
        type: 'activity:state',
        activity: room.activity,
        players: Array.from(room.players.values()),
      },
    };
  }

  collectScavengerTarget(
    roomId: string,
    playerId: string,
    roundId: string,
    trinketId: string
  ): {
    event: Extract<ServerToClientEvent, { type: 'activity:state' }>;
    newlyCollected: boolean;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;
    const scav = room.activity.scavenger;
    if (
      room.activity.mode !== 'scavenger-hunt' ||
      !scav ||
      room.activity.roundId !== roundId ||
      scav.trinketId !== trinketId
    ) {
      return null;
    }
    const spec = getScavengerTrinketById(trinketId);
    if (!spec) return null;
    if (scav.collectedByPlayerIds.includes(playerId)) {
      return null;
    }
    if (!isPlayerWithinGatherRadius(player.pos, spec.pos, 2.5)) {
      return null;
    }

    scav.collectedByPlayerIds.push(playerId);
    player.score += 20;
    if (scav.collectedByPlayerIds.length >= room.players.size) {
      scav.completed = true;
    }

    return {
      newlyCollected: true,
      event: {
        type: 'activity:state',
        activity: room.activity,
        players: Array.from(room.players.values()),
      },
    };
  }

  checkGatherTarget(
    roomId: string,
    playerId: string,
    roundId: string
  ): {
    event: Extract<ServerToClientEvent, { type: 'activity:state' }>;
    newlyArrived: boolean;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    if (room.activity.mode === 'clue-tag' && room.activity.clueTag && room.activity.roundId === roundId) {
      const clueTag = room.activity.clueTag;
      if (clueTag.taggedPlayerIds.includes(playerId)) return null;
      if (!isPlayerWithinGatherRadius(player.pos, clueTag.targetPos, clueTag.radius)) {
        return null;
      }
      clueTag.taggedPlayerIds.push(playerId);
      player.score += 20;
      if (clueTag.taggedPlayerIds.length >= room.players.size) {
        clueTag.completed = true;
      }
      return {
        newlyArrived: true,
        event: {
          type: 'activity:state',
          activity: room.activity,
          players: Array.from(room.players.values()),
        },
      };
    }

    const gather = room.activity.gather;
    if (
      room.activity.mode !== 'spatial-gather' ||
      !gather ||
      room.activity.roundId !== roundId
    ) {
      return null;
    }

    if (gather.arrivedPlayerIds.includes(playerId)) {
      return null;
    }

    if (!isPlayerWithinGatherRadius(player.pos, gather.spot.targetPos, gather.spot.radius)) {
      return null;
    }

    gather.arrivedPlayerIds.push(playerId);
    player.score += 15;
    if (gather.arrivedPlayerIds.length >= room.players.size) {
      gather.completed = true;
    }

    return {
      newlyArrived: true,
      event: {
        type: 'activity:state',
        activity: room.activity,
        players: Array.from(room.players.values()),
      },
    };
  }

  advanceTopic(
    roomId: string,
    now = Date.now()
  ): {
    topicEvent: Extract<ServerToClientEvent, { type: 'topic:state' }>;
    systemEvent?: Extract<ServerToClientEvent, { type: 'chat:message' }>;
    newlyCompletedRound: boolean;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.topic) return null;

    const { nextTopic, newlyCompletedRound } = advanceTopicQuestion(room.topic, true, now);
    room.topic = nextTopic;

    const rewardedPlayerIds: string[] = [];
    let systemEvent: Extract<ServerToClientEvent, { type: 'chat:message' }> | undefined;

    if (newlyCompletedRound) {
      for (const p of room.players.values()) {
        p.score += 15;
        rewardedPlayerIds.push(p.playerId);
      }
      const celebration: MultiplayerChatMessage = {
        id: `sys_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        roomId: room.roomId,
        playerId: 'system',
        nickname: 'Speaking Club',
        tagSuffix: 'CLUB',
        catPersona: 'pink-teacher',
        text: `3-question speaking round complete! Everyone earned +25 XP & +15 Coins.`,
        kind: 'system',
        createdAt: now,
      };
      this.appendChat(room, celebration);
      systemEvent = { type: 'chat:message', message: celebration };
    }

    return {
      newlyCompletedRound,
      topicEvent: {
        type: 'topic:state',
        topic: nextTopic,
        newlyCompletedRound,
        rewardedPlayerIds: newlyCompletedRound ? rewardedPlayerIds : undefined,
      },
      systemEvent,
    };
  }

  shuffleTopic(
    roomId: string,
    now = Date.now()
  ): Extract<ServerToClientEvent, { type: 'topic:state' }> | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.topic) return null;

    const nextTopic = shuffleTopicQuestion(room.topic, now, now);
    room.topic = nextTopic;
    return {
      type: 'topic:state',
      topic: nextTopic,
    };
  }

  toggleTopicTimer(
    roomId: string,
    action: 'start' | 'pause' | 'reset',
    now = Date.now()
  ): Extract<ServerToClientEvent, { type: 'topic:state' }> | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.topic) return null;

    const remaining = computeLiveTimerRemaining(room.topic, now);
    if (action === 'reset') {
      room.topic = {
        ...room.topic,
        timerRunning: false,
        timerSecondsRemaining: SPEAKING_TIMER_DURATION_SEC,
        timerUpdatedAt: now,
      };
    } else if (action === 'pause') {
      room.topic = {
        ...room.topic,
        timerRunning: false,
        timerSecondsRemaining: remaining,
        timerUpdatedAt: now,
      };
    } else {
      room.topic = {
        ...room.topic,
        timerRunning: true,
        timerSecondsRemaining: remaining <= 0 ? SPEAKING_TIMER_DURATION_SEC : remaining,
        timerUpdatedAt: now,
      };
    }

    return {
      type: 'topic:state',
      topic: room.topic,
    };
  }

  getRoomAiContext(roomId: string): {
    themeId: SpeakingClubThemeId;
    roomTitle: string;
    topicTitle: string;
    level: CefrLevel;
    question: SpeakingClubQuestion;
    questionIndex: number;
    turnCount: number;
    coHosts: [AiCoHostPersona, AiCoHostPersona];
    recentChat: { speaker: string; text: string; isAi: boolean }[];
    quietParticipants: string[];
  } | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.topic) return null;
    const spec = getSpeakingClubRoomByTheme(room.topic.themeId);
    const activeQ = getActiveTopicQuestion(room.topic);

    const recentSpeakerIds = new Set(
      room.chatHistory
        .filter((m) => m.kind === 'chat')
        .slice(-6)
        .map((m) => m.playerId)
    );
    const quietParticipants = Array.from(room.players.values())
      .filter((p) => !recentSpeakerIds.has(p.playerId))
      .map((p) => p.nickname);

    const recentChat = room.chatHistory
      .filter((m) => m.kind === 'chat' || m.kind === 'ai-cohost')
      .slice(-6)
      .map((m) => ({
        speaker: m.nickname,
        text: m.text,
        isAi: m.kind === 'ai-cohost',
      }));

    return {
      themeId: room.topic.themeId,
      roomTitle: spec.title,
      topicTitle: spec.topicTitle,
      level: spec.level,
      question: activeQ.question,
      questionIndex: room.topic.questionIndex,
      turnCount: room.topic.turnCount,
      coHosts: spec.coHosts,
      recentChat,
      quietParticipants,
    };
  }

  recordAiCoHostMessage(
    roomId: string,
    host: AiCoHostPersona,
    reply: string,
    coachHint?: string,
    now = Date.now()
  ): {
    chatEvent: Extract<ServerToClientEvent, { type: 'chat:message' }>;
    topicEvent: Extract<ServerToClientEvent, { type: 'topic:state' }>;
  } | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.topic) return null;

    const cleanReply = reply.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 320);
    if (!cleanReply) return null;

    const msg = buildAiCoHostChatMessage({
      roomId: room.roomId,
      host,
      reply: cleanReply,
      coachHint: coachHint ? coachHint.trim().slice(0, 200) : undefined,
      createdAt: now,
      suffix: crypto.randomBytes(3).toString('hex'),
    });
    this.appendChat(room, msg);

    room.topic = {
      ...room.topic,
      lastAiTurnAt: now,
      turnCount: room.topic.turnCount + 1,
    };

    return {
      chatEvent: { type: 'chat:message', message: msg },
      topicEvent: {
        type: 'topic:state',
        topic: {
          ...room.topic,
          timerSecondsRemaining: computeLiveTimerRemaining(room.topic, now),
        },
      },
    };
  }

  triggerDeterministicAiTurn(
    roomId: string,
    opts: { mode: 'reply' | 'nudge'; userText?: string; speakerName?: string },
    now = Date.now()
  ): {
    chatEvent: Extract<ServerToClientEvent, { type: 'chat:message' }>;
    topicEvent: Extract<ServerToClientEvent, { type: 'topic:state' }>;
  } | null {
    const ctx = this.getRoomAiContext(roomId);
    if (!ctx) return null;

    const turn = buildDeterministicCoHostTurn({
      themeId: ctx.themeId,
      questionIndex: ctx.questionIndex,
      turnIndex: ctx.turnCount,
      userText: opts.userText,
      speakerName: opts.speakerName,
      quietParticipants: ctx.quietParticipants,
      mode: opts.mode,
    });
    return this.recordAiCoHostMessage(roomId, turn.host, turn.reply, turn.coachHint, now);
  }
}
