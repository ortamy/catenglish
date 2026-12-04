import crypto from 'node:crypto';
import { isValidCatOutfitId } from './catOutfitShopEngine.ts';
import { clampToLocationBounds, getLocationSpec, type TownLocationId } from './catTownWorld.ts';
import {
  ChatSpamLimiter,
  computeTagSuffix,
  isPlayerWithinGatherRadius,
  MAX_ROOM_CAPACITY,
  MOVE_MIN_INTERVAL_MS,
  MULTIPLAYER_GATHER_SPOTS,
  MULTIPLAYER_QUIZ_POOL,
  PRESET_MULTIPLAYER_ROOMS,
  sanitizeActionState,
  sanitizeChatMessage,
  sanitizeNickname,
  sanitizeRoomId,
  sanitizeRoomTitle,
} from './multiplayerEngine.ts';
import type { CatOutfitId, CatPersonaId } from '../types/learning.ts';
import type {
  ClientToServerEvent,
  MultiplayerActivityState,
  MultiplayerChatMessage,
  MultiplayerCoopMode,
  MultiplayerPlayerState,
  MultiplayerRoomSummary,
  ServerToClientEvent,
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
  maxCapacity: number;
  isCustom: boolean;
  players: Map<string, MultiplayerPlayerState>;
  chatHistory: MultiplayerChatMessage[];
  activity: MultiplayerActivityState;
  quizDeckCursor: number;
  gatherCursor: number;
  lastMoveAtByPlayer: Map<string, number>;
}

const VALID_LOCATIONS: TownLocationId[] = [
  'plaza',
  'cafe',
  'park',
  'post-office',
  'bus-stop',
  'roman-ruins',
  'observatory',
];

function sanitizeLocationId(raw: unknown): TownLocationId {
  if (typeof raw === 'string' && VALID_LOCATIONS.includes(raw as TownLocationId)) {
    return raw as TownLocationId;
  }
  return 'plaza';
}

function sanitizeOutfits(raw: unknown): CatOutfitId[] {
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

export class MultiplayerRoomManager {
  private rooms = new Map<string, InternalRoom>();
  private chatLimiter = new ChatSpamLimiter();
  private reports: RoomModerationReport[] = [];

  constructor() {
    for (const preset of PRESET_MULTIPLAYER_ROOMS) {
      this.rooms.set(preset.roomId, {
        roomId: preset.roomId,
        title: preset.title,
        description: preset.description,
        locationId: preset.locationId,
        maxCapacity: preset.maxCapacity,
        isCustom: false,
        players: new Map(),
        chatHistory: [],
        activity: makeFreeRoamActivity(),
        quizDeckCursor: 0,
        gatherCursor: 0,
        lastMoveAtByPlayer: new Map(),
      });
    }
  }

  getRoomSummaries(): MultiplayerRoomSummary[] {
    const out: MultiplayerRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      // Prune empty custom rooms when listing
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
    };
  }

  private appendChat(room: InternalRoom, msg: MultiplayerChatMessage): void {
    room.chatHistory.push(msg);
    if (room.chatHistory.length > 40) {
      room.chatHistory.splice(0, room.chatHistory.length - 40);
    }
  }

  joinRoom(
    payload: Extract<ClientToServerEvent, { type: 'room:join' }>,
    now = Date.now()
  ):
    | {
        ok: true;
        roomId: string;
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
      const locId = sanitizeLocationId(payload.locationId);
      const locSpec = getLocationSpec(locId);
      room = {
        roomId: cleanRoomId,
        title: sanitizeRoomTitle(payload.roomTitle ?? '', `${locSpec.shortName} Room`),
        description: `Custom shared room in ${locSpec.title}.`,
        locationId: locId,
        maxCapacity: MAX_ROOM_CAPACITY,
        isCustom: true,
        players: new Map(),
        chatHistory: [],
        activity: makeFreeRoamActivity(now),
        quizDeckCursor: 0,
        gatherCursor: 0,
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

    const locSpec = getLocationSpec(room.locationId);
    // Slight deterministic offset around spawn so joining cats don't stack on exact coordinates
    const slotAngle = (room.players.size % 8) * (Math.PI / 4);
    const offsetR = room.players.size === 0 ? 0 : 1.05;
    const initialPos = clampToLocationBounds(
      {
        x: Number((locSpec.spawn.position.x + Math.cos(slotAngle) * offsetR).toFixed(2)),
        y: locSpec.spawn.position.y,
        z: Number((locSpec.spawn.position.z + Math.sin(slotAngle) * offsetR).toFixed(2)),
      },
      room.locationId
    );

    const existingPlayer = room.players.get(rawPlayerId);
    const player: MultiplayerPlayerState = {
      playerId: rawPlayerId,
      nickname: sanitizeNickname(payload.nickname ?? ''),
      tagSuffix: computeTagSuffix(rawPlayerId),
      catPersona: sanitizePersona(payload.catPersona),
      equippedOutfits: sanitizeOutfits(payload.equippedOutfits),
      professorAccessories: Boolean(payload.professorAccessories),
      pos: existingPlayer?.pos ?? initialPos,
      yaw: existingPlayer?.yaw ?? locSpec.spawn.yaw,
      action: 'idle',
      emoteUntilMs: 0,
      score: existingPlayer?.score ?? 0,
      joinedAt: existingPlayer?.joinedAt ?? now,
      isAccountLinked: Boolean(payload.isAccountLinked),
    };

    room.players.set(rawPlayerId, player);

    const joinChatMsg: MultiplayerChatMessage = {
      id: `sys_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      roomId: room.roomId,
      playerId: 'system',
      nickname: 'Plaza Host',
      tagSuffix: 'HOST',
      catPersona: 'pink-teacher',
      text: `${player.nickname} joined ${room.title}!`,
      kind: 'system',
      createdAt: now,
    };
    if (!alreadyInside) {
      this.appendChat(room, joinChatMsg);
    }

    const summary = this.toSummary(room);
    return {
      ok: true,
      roomId: room.roomId,
      welcome: {
        type: 'room:welcome',
        selfPlayerId: rawPlayerId,
        room: summary,
        players: Array.from(room.players.values()),
        chatHistory: [...room.chatHistory],
        activity: room.activity,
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

    const leaveMsg: MultiplayerChatMessage = {
      id: `sys_${now.toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      roomId: room.roomId,
      playerId: 'system',
      nickname: 'Plaza Host',
      tagSuffix: 'HOST',
      catPersona: 'pink-teacher',
      text: `${player.nickname} left the room.`,
      kind: 'system',
      createdAt: now,
    };
    this.appendChat(room, leaveMsg);

    const summary = this.toSummary(room);
    if (room.isCustom && room.players.size === 0) {
      this.rooms.delete(room.roomId);
    }

    return {
      roomId,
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

    const rawPos = payload.pos;
    if (
      !rawPos ||
      !Number.isFinite(rawPos.x) ||
      !Number.isFinite(rawPos.y) ||
      !Number.isFinite(rawPos.z)
    ) {
      return null;
    }

    const clamped = clampToLocationBounds(
      {
        x: Number(rawPos.x.toFixed(3)),
        y: Math.max(0, Math.min(4.5, Number(rawPos.y.toFixed(3)))),
        z: Number(rawPos.z.toFixed(3)),
      },
      room.locationId
    );
    const yaw = Number.isFinite(payload.yaw) ? Number(payload.yaw.toFixed(3)) : player.yaw;
    const action = sanitizeActionState(payload.action);

    player.pos = clamped;
    player.yaw = yaw;
    player.action = action;

    return {
      type: 'player:moved',
      playerId,
      pos: clamped,
      yaw,
      action,
    };
  }

  handleUpdateAppearance(
    roomId: string,
    playerId: string,
    payload: Extract<ClientToServerEvent, { type: 'player:appearance' }>
  ): Extract<ServerToClientEvent, { type: 'player:updated' }> | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;

    player.nickname = sanitizeNickname(payload.nickname);
    player.catPersona = sanitizePersona(payload.catPersona);
    player.equippedOutfits = sanitizeOutfits(payload.equippedOutfits);
    player.professorAccessories = Boolean(payload.professorAccessories);
    player.isAccountLinked = Boolean(payload.isAccountLinked);

    return {
      type: 'player:updated',
      player,
    };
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
    | { ok: true; broadcast: Extract<ServerToClientEvent, { type: 'chat:message' }> }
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
    return {
      ok: true,
      broadcast: { type: 'chat:message', message: msg },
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

    if (mode === 'free-roam') {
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
}
