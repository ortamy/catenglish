import type { CatOutfitId, CatPersonaId, CefrLevel, UserProgress } from './learning.ts';
import type { TownLocationId, Vec3Town } from '../engine/catTownWorld.ts';

export type MultiplayerActionState =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'wave'
  | 'sit'
  | 'dance'
  | 'meow';

export type MultiplayerCoopMode =
  | 'speaking-club'
  | 'free-roam'
  | 'quiz-relay'
  | 'spatial-gather';

export type SpeakingClubThemeId =
  | 'cozy-real-estate-lounge'
  | 'starlight-observatory'
  | 'cozy-cat-cafe'
  | 'sunset-departure-gate'
  | 'midnight-jazz-rooftop'
  | 'emerald-botanical-deck'
  | 'lantern-night-market'
  | 'startup-loft';

export type SpeakingClubLevelFilter = 'all' | 'A1' | 'A2' | 'B1' | 'B2';

export interface SpeakingClubQuestion {
  id: string;
  prompt: string;
  starter: string;
  focusTip: string;
}

export interface AiCoHostPersona {
  id: string;
  name: string;
  roleLabel: string;
  stanceLabel: string;
  voiceStyle: string;
  catPersona: CatPersonaId;
  variant: 'companionA' | 'companionB';
  equippedOutfits: CatOutfitId[];
  anchorPos: Vec3Town;
  anchorYaw: number;
  openingByQuestionIndex: string[];
}

export interface SpeakingClubTopicState {
  themeId: SpeakingClubThemeId;
  questionIndex: number;
  questionOrder: number[];
  discussedIndices: number[];
  roundCompletedCount: number;
  timerRunning: boolean;
  timerSecondsRemaining: number;
  timerUpdatedAt: number;
  lastAiTurnAt: number;
  turnCount: number;
}

export interface MultiplayerPlayerState {
  playerId: string;
  nickname: string;
  tagSuffix: string;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories: boolean;
  pos: Vec3Town;
  yaw: number;
  action: MultiplayerActionState;
  emoteUntilMs: number;
  score: number;
  joinedAt: number;
  isAccountLinked?: boolean;
}

export interface MultiplayerChatMessage {
  id: string;
  roomId: string;
  playerId: string;
  nickname: string;
  tagSuffix: string;
  catPersona: CatPersonaId;
  text: string;
  kind: 'chat' | 'system' | 'emote' | 'ai-cohost';
  createdAt: number;
  coachHint?: string;
  hostRoleLabel?: string;
  isAiCoHost?: boolean;
}

export interface MultiplayerQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  level: CefrLevel;
}

export interface MultiplayerGatherSpot {
  id: string;
  locationId: TownLocationId;
  title: string;
  prompt: string;
  targetPos: Vec3Town;
  radius: number;
}

export interface MultiplayerActivityState {
  mode: MultiplayerCoopMode;
  roundId: string;
  startedAt: number;
  endsAt: number;
  roundIndex: number;
  totalRounds: number;
  quiz?: {
    question: MultiplayerQuizQuestion;
    answeredPlayerIds: string[];
    correctPlayerIds: string[];
    revealed: boolean;
  };
  gather?: {
    spot: MultiplayerGatherSpot;
    arrivedPlayerIds: string[];
    completed: boolean;
  };
}

export interface MultiplayerRoomSummary {
  roomId: string;
  title: string;
  description: string;
  locationId: TownLocationId;
  playerCount: number;
  maxCapacity: number;
  activeMode: MultiplayerCoopMode;
  isCustom?: boolean;
  themeId?: SpeakingClubThemeId;
  topicTitle?: string;
  level?: CefrLevel;
  keywords?: string[];
}

export interface LinkedAccountSummary {
  email: string;
  playerId: string;
  nickname: string;
  linkedAt: string;
  lastSyncedAt: string;
}

export interface AccountSyncPayload {
  account: LinkedAccountSummary;
  token: string;
  progress?: UserProgress;
}

export type ServerToClientEvent =
  | {
      type: 'room:welcome';
      selfPlayerId: string;
      room: MultiplayerRoomSummary;
      players: MultiplayerPlayerState[];
      chatHistory: MultiplayerChatMessage[];
      activity: MultiplayerActivityState;
      topic?: SpeakingClubTopicState;
    }
  | {
      type: 'player:joined';
      player: MultiplayerPlayerState;
      room: MultiplayerRoomSummary;
    }
  | {
      type: 'player:left';
      playerId: string;
      room: MultiplayerRoomSummary;
    }
  | {
      type: 'player:moved';
      playerId: string;
      pos: Vec3Town;
      yaw: number;
      action: MultiplayerActionState;
    }
  | {
      type: 'player:updated';
      player: MultiplayerPlayerState;
    }
  | {
      type: 'player:emoted';
      playerId: string;
      emote: MultiplayerActionState;
      emoteUntilMs: number;
    }
  | {
      type: 'chat:message';
      message: MultiplayerChatMessage;
    }
  | {
      type: 'chat:rate_limited';
      retryAfterMs: number;
      reason: string;
    }
  | {
      type: 'chat:reported';
      messageId: string;
      targetPlayerId: string;
      ok: true;
    }
  | {
      type: 'activity:state';
      activity: MultiplayerActivityState;
      players: MultiplayerPlayerState[];
    }
  | {
      type: 'topic:state';
      topic: SpeakingClubTopicState;
      newlyCompletedRound?: boolean;
      rewardedPlayerIds?: string[];
    }
  | {
      type: 'room:error';
      code: 'ROOM_FULL' | 'INVALID_ROOM' | 'INVALID_PAYLOAD' | 'RATE_LIMITED';
      message: string;
    };

export type ClientToServerEvent =
  | {
      type: 'room:join';
      roomId: string;
      locationId?: TownLocationId;
      themeId?: SpeakingClubThemeId;
      roomTitle?: string;
      playerId: string;
      nickname: string;
      catPersona: CatPersonaId;
      equippedOutfits: CatOutfitId[];
      professorAccessories: boolean;
      isAccountLinked?: boolean;
    }
  | {
      type: 'room:leave';
    }
  | {
      type: 'player:move';
      pos: Vec3Town;
      yaw: number;
      action: MultiplayerActionState;
    }
  | {
      type: 'player:appearance';
      nickname: string;
      catPersona: CatPersonaId;
      equippedOutfits: CatOutfitId[];
      professorAccessories: boolean;
      isAccountLinked?: boolean;
    }
  | {
      type: 'player:emote';
      emote: MultiplayerActionState;
    }
  | {
      type: 'chat:send';
      text: string;
    }
  | {
      type: 'chat:report';
      messageId: string;
      targetPlayerId: string;
      reason?: string;
    }
  | {
      type: 'mode:start';
      mode: MultiplayerCoopMode;
    }
  | {
      type: 'mode:answer';
      roundId: string;
      option: string;
    }
  | {
      type: 'mode:reach_target';
      roundId: string;
      pos: Vec3Town;
    }
  | {
      type: 'topic:next';
    }
  | {
      type: 'topic:shuffle';
    }
  | {
      type: 'topic:timer_toggle';
      action: 'start' | 'pause' | 'reset';
    }
  | {
      type: 'topic:nudge_ai';
    };
