import {OWNER_ARCHITECT_ID} from '../engine/ownerArchitect';
import {RoomModerationPanel,VerifiedAdminBadge} from './RoomModerationPanel';
import {useModerationJournal} from '../engine/useModerationJournal';
import {applyModerationState,maySendRoomEvent,isJailed,isRoomMuted,visibleRoomOutfits} from '../engine/roomModerationClient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Columns2,
  Dices,
  DoorOpen,
  Flag,
  Gamepad2,
  Hand,
  Lightbulb,
  LogOut,
  MapPin,
  Maximize2,
  MessageSquare,
  Minimize2,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShoppingBag,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CAT_OUTFIT_CATALOG, resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { getLocationSpec, TOWN_LOCATIONS, TownLocationId, Vec3Town } from '../engine/catTownWorld';
import {
  appendDedupedChatMessage,
  computeReconnectDelayMs,
  computeTagSuffix,
  dedupeChatHistory,
  formatPlayerDisplayName,
  generateRandomGuestNickname,
  generateRoomCode,
  MAX_CHAT_LENGTH,
  MAX_NICKNAME_LENGTH,
  PRESET_MULTIPLAYER_ROOMS,
  sanitizeNickname,
  sanitizeRoomId,
  shouldReuseActiveSocket,
} from '../engine/multiplayerEngine';
import {
  computeLiveTimerRemaining,
  createInitialTopicState,
  filterSpeakingRoomsByLevel,
  getActiveTopicQuestion,
  getSpeakingClubRoomByTheme,
  selectQuickJoinRoom,
  SPEAKING_CLUB_LEVEL_FILTERS,
  SPEAKING_CLUB_ROOMS,
  SPEAKING_ROUND_COIN_REWARD,
  SPEAKING_ROUND_XP_REWARD,
} from '../engine/speakingClubCatalog';
import {
  buildLocalAiCompanionBot,
  buildOptimisticRoomSummary,
  buildOptimisticSelfPlayer,
  LOCAL_AI_BOT_PLAYER_ID,
  MATCHMAKING_WAIT_TIMEOUT_MS,
  pickDirectClubRoom,
  resolveMeowhubEscapeAction,
} from '../engine/meowhubCinemaEngine';
import { QUIET_PANEL_PRESET } from '../engine/quietMotion';
import { CatMultiplayerStage } from '../three/CatMultiplayerStage';
import { getCatTownThumbnailSet } from '../three/catTownThumbnailRenderer';
import { CefrLevel, UserProgress } from '../types/learning';
import {
  ClientToServerEvent,
  LinkedAccountSummary,
  MultiplayerActionState,
  MultiplayerActivityState,
  MultiplayerChatMessage,
  MultiplayerCoopMode,
  MultiplayerPlayerState,
  MultiplayerRoomSummary,
  ServerToClientEvent,
  SpeakingClubLevelFilter,
  SpeakingClubThemeId,
  SpeakingClubTopicState,
} from '../types/multiplayer';
import { useI18n } from '../context/I18nContext';
import {
  getLocalizedCoHostCopy,
  getLocalizedKeywordGloss,
  getLocalizedLevelFilterLabel,
  getLocalizedRoomMetadata,
} from '../i18n/meowhubCatalogI18n';
import { InteractiveText } from './InteractiveText';
import { MeowhubRoomPreview3D } from './MeowhubRoomPreview3D';

interface CatCinemaSeatingProps {
  capacity: number;
  occupied: number;
  roomTitle: string;
  accentHex: string;
}

const CatCinemaSeating: React.FC<CatCinemaSeatingProps> = ({
  capacity,
  occupied,
  roomTitle,
  accentHex,
}) => {
  const { t } = useI18n();
  const safeCapacity = Math.max(1, capacity);
  const clampedOccupied = Math.max(0, Math.min(safeCapacity, occupied));

  return (
    <div
      className="rounded-xl bg-slate-50/90 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-3 py-2.5 space-y-2"
      aria-label={`${roomTitle}: ${t('meowhub.cinemaSeatedCount', { occupied: clampedOccupied, capacity: safeCapacity })}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-600 dark:text-[var(--text-muted)]">
          {t('meowhub.cinemaSeatingLabel')}
        </span>
        <span className="text-[11px] font-bold text-slate-800 dark:text-[var(--text-primary)] tabular-nums">
          {t('meowhub.cinemaSeatedCount', {
            occupied: clampedOccupied,
            capacity: safeCapacity,
          })}
        </span>
      </div>

      {/* Subtle cinema screen arc */}
      <div className="flex justify-center">
        <div
          className="h-1 w-28 rounded-full opacity-60"
          style={{ backgroundColor: accentHex }}
          aria-hidden="true"
        />
      </div>

      {/* 12-seat cinema row (wraps into 2 tidy rows of 6 on narrow mobile) */}
      <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 items-center justify-items-center pt-0.5">
        {Array.from({ length: safeCapacity }).map((_, idx) => {
          const isOccupied = idx < clampedOccupied;
          const isPinkGuest = idx % 3 === 1;
          return (
            <div
              key={idx}
              className="w-7 h-7 flex items-center justify-center"
              title={isOccupied ? `Seat ${idx + 1}: Cat seated` : `Seat ${idx + 1}: Empty`}
            >
              {isOccupied ? (
                <svg
                  viewBox="0 0 28 28"
                  className="w-7 h-7"
                  role="img"
                  aria-hidden="true"
                >
                  {/* Cinema chair back + armrests */}
                  <rect
                    x="3"
                    y="10"
                    width="22"
                    height="14"
                    rx="4"
                    fill="#10B981"
                    fillOpacity="0.16"
                    stroke={accentHex}
                    strokeWidth="1.4"
                  />
                  {/* Cat sitting facing the screen */}
                  <path
                    d="M7 11 L9 5 L12.5 9 H15.5 L19 5 L21 11 Z"
                    fill={isPinkGuest ? '#FDE8EF' : '#FFFFFF'}
                    stroke="#1E293B"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="14"
                    cy="14.5"
                    r="5.5"
                    fill={isPinkGuest ? '#FDE8EF' : '#FFFFFF'}
                    stroke="#1E293B"
                    strokeWidth="1.3"
                  />
                  {/* Accent ear mark */}
                  <polygon
                    points="18,10 19.3,6 20.5,10"
                    fill={isPinkGuest ? '#EC4899' : '#253248'}
                  />
                  {/* Eyes + tiny nose */}
                  <circle cx="12" cy="14" r="0.9" fill="#0F172A" />
                  <circle cx="16" cy="14" r="0.9" fill="#0F172A" />
                  <circle cx="14" cy="15.8" r="0.7" fill="#F4726C" />
                  {/* Armrest foreground bars */}
                  <rect x="3" y="18" width="4" height="5.5" rx="1.5" fill={accentHex} />
                  <rect x="21" y="18" width="4" height="5.5" rx="1.5" fill={accentHex} />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 28 28"
                  className="w-7 h-7"
                  role="img"
                  aria-hidden="true"
                >
                  {/* Vacant cinema chair silhouette */}
                  <rect
                    x="6"
                    y="8"
                    width="16"
                    height="12"
                    rx="3.5"
                    fill="#F1F5F9"
                    stroke="#CBD5E1"
                    strokeWidth="1.3"
                  />
                  <rect
                    x="5"
                    y="18"
                    width="18"
                    height="5"
                    rx="2"
                    fill="#E2E8F0"
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                  />
                  <rect x="3.5" y="14.5" width="3" height="7" rx="1.2" fill="#CBD5E1" />
                  <rect x="21.5" y="14.5" width="3" height="7" rx="1.2" fill="#CBD5E1" />
                </svg>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface MultiplayerViewProps {
  progress: UserProgress;
  guestPlayerId: string;
  guestNickname: string;
  linkedAccount: LinkedAccountSummary | null;
  architectEquipped?:boolean;
  launchIntent?: { mode: 'quick-join' | 'clubs' | 'host'; nonce: number } | null;
  immersiveShell?: boolean;
  onBackToHub?: () => void;
  onExitFullscreen?: () => void;
  onChangeGuestNickname: (nextName: string) => void;
  onOpenAccountSync: () => void;
  onOpenOutfitShop: () => void;
  onAwardMultiplayerReward: (xp: number, coins: number) => void;
  onSpeak: (text: string) => void;
  onMeow: () => void;
}

export const MultiplayerView: React.FC<MultiplayerViewProps> = ({
  progress,
  guestPlayerId,
  guestNickname,
  linkedAccount,
  architectEquipped=false,
  launchIntent,
  immersiveShell = false,
  onBackToHub,
  onExitFullscreen,
  onChangeGuestNickname,
  onOpenAccountSync,
  onOpenOutfitShop,
  onAwardMultiplayerReward,
  onSpeak,
  onMeow,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const [nicknameInput, setNicknameInput] = useState(guestNickname);
  const [rooms, setRooms] = useState<MultiplayerRoomSummary[]>(() =>
    PRESET_MULTIPLAYER_ROOMS.map((r) => ({
      ...r,
      playerCount: 0,
      activeMode: 'speaking-club',
    }))
  );
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [levelFilter, setLevelFilter] = useState<SpeakingClubLevelFilter>('all');
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [thumbnails, setThumbnails] = useState<Partial<Record<TownLocationId, string>>>({});

  // Custom room creation
  const [customRoomCode, setCustomRoomCode] = useState(() => generateRoomCode());
  const [customThemeId, setCustomThemeId] = useState<SpeakingClubThemeId>(
    SPEAKING_CLUB_ROOMS[0].themeId
  );

  // Active room session
  const [activeRoom, setActiveRoom] = useState<MultiplayerRoomSummary | null>(null);
  const [topicState, setTopicState] = useState<SpeakingClubTopicState | null>(null);
  const [timerTickMs, setTimerTickMs] = useState<number>(() => Date.now());
  const [showVocabHints, setShowVocabHints] = useState(true);
  const [showCoachHints, setShowCoachHints] = useState(true);
  const [speakingRoundToast, setSpeakingRoundToast] = useState<string | null>(null);
  const [selfPlayerId, setSelfPlayerId] = useState<string>(guestPlayerId);
  const [players, setPlayers] = useState<MultiplayerPlayerState[]>([]);
  const playersRef=useRef(players); playersRef.current=players;
  const selfPresenceRef=useRef(selfPlayerId); selfPresenceRef.current=selfPlayerId;
  const moderation=useModerationJournal();
  const {receive:receiveModeration,reset:resetModeration}=moderation;
  const [chatHistory, setChatHistory] = useState<MultiplayerChatMessage[]>([]);
  const [activity, setActivity] = useState<MultiplayerActivityState | null>(null);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'reconnecting'
  >('idle');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [matchmakingTimedOut, setMatchmakingTimedOut] = useState(false);
  const [localBotActive, setLocalBotActive] = useState(false);

  // Chat & moderation
  const [chatInput, setChatInput] = useState('');
  const [rateLimitNotice, setRateLimitNotice] = useState<string | null>(null);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [mutedPlayerIds, setMutedPlayerIds] = useState<string[]>([]);
  const [chatBubblesByPlayer, setChatBubblesByPlayer] = useState<
    Record<string, { text: string; expiresAt: number }>
  >({});
  const [sideTab, setSideTab] = useState<'chat' | 'players'>('chat');
  const [mobileRoomTab, setMobileRoomTab] = useState<'stage' | 'chat' | 'players'>('stage');
  const [roomActionsOpen, setRoomActionsOpen] = useState(false);
  const [mobileTopicToolsOpen, setMobileTopicToolsOpen] = useState(false);
  const [mobileCoopOpen, setMobileCoopOpen] = useState(false);
  const [editingNicknameInRoom, setEditingNicknameInRoom] = useState(false);

  // Immersive in-world room HUD & collapsible drawers
  const [roomViewMode, setRoomViewMode] = useState<'in-world' | 'split'>('in-world');
  const [roomsDrawerOpen, setRoomsDrawerOpen] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);

  // Emotes & touch D-pad
  const [localEmoteRequest, setLocalEmoteRequest] = useState<{
    emote: MultiplayerActionState;
    nonce: number;
  } | null>(null);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });

  // Co-op rewards tracking (avoid double rewarding same round)
  const [rewardedQuizRounds, setRewardedQuizRounds] = useState<string[]>([]);
  const [rewardedGatherRounds, setRewardedGatherRounds] = useState<string[]>([]);
  const rewardedSpeakingRoundsRef = useRef<Set<number>>(new Set());
  const [selectedQuizOption, setSelectedQuizOption] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const wsRoomIdRef = useRef<string | null>(null);
  const wsPlayerIdRef = useRef<string | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const intentionalLeaveRef = useRef(false);
  const activeWelcomeRoomIdRef = useRef<string | null>(null);
  const pendingRoomTargetRef = useRef<{
    roomId: string;
    locationId?: TownLocationId;
    themeId?: SpeakingClubThemeId;
    roomTitle?: string;
  } | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const customRoomInputRef = useRef<HTMLInputElement | null>(null);
  const handledLaunchNonceRef = useRef<number>(-1);
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;
  const nicknameInputRef = useRef(nicknameInput);
  nicknameInputRef.current = nicknameInput;
  const guestPlayerIdRef = useRef(guestPlayerId);
  guestPlayerIdRef.current = guestPlayerId;
  const activeRoomId = activeRoom?.roomId ?? null;
  const activeRoomIdRef = useRef<string | null>(activeRoomId);
  activeRoomIdRef.current = activeRoomId;
  const connectionStateRef = useRef(connectionState);
  connectionStateRef.current = connectionState;
  const linkedAccountRef = useRef(linkedAccount);
  linkedAccountRef.current = linkedAccount;
  const onChangeGuestNicknameRef = useRef(onChangeGuestNickname);
  onChangeGuestNicknameRef.current = onChangeGuestNickname;

  const equippedOutfits = useMemo(
    () => architectEquipped?[OWNER_ARCHITECT_ID]:resolveEffectiveEquippedOutfits(progress),
    [progress,architectEquipped]
  );
  const equippedOutfitsRef = useRef(equippedOutfits);
  equippedOutfitsRef.current = equippedOutfits;
  const confirmedOutfits=connectionState==='connected'?visibleRoomOutfits(players.find(p=>p.playerId===selfPlayerId)):resolveEffectiveEquippedOutfits(progress);
  const catPersona = progress.activeCatPersona ?? 'classic';
  const catPersonaRef = useRef(catPersona);
  catPersonaRef.current = catPersona;
  const professorAccessories = Boolean(progress.professorAccessories);
  const professorAccessoriesRef = useRef(professorAccessories);
  professorAccessoriesRef.current = professorAccessories;
  const preferredCefrLevel: CefrLevel =
    progress.track === 'kids' ? 'A1' : progress.track === 'teens' ? 'A2' : 'B1';

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/multiplayer/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms?: MultiplayerRoomSummary[] };
        if (Array.isArray(data.rooms)) {
          setRooms(data.rooms);
        }
      }
    } catch {
      // Keep preset rooms fallback cleanly
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (!activeRoom && rooms.some((r) => !r.themeId)) {
      setThumbnails(getCatTownThumbnailSet(TOWN_LOCATIONS));
    }
  }, [activeRoom, rooms]);

  useEffect(() => {
    if (!activeRoom) {
      fetchRooms();
      const timer = window.setInterval(fetchRooms, 6000);
      return () => window.clearInterval(timer);
    }
  }, [activeRoom, fetchRooms]);

  // 1-second live tick for active 3:00 speaking timer
  useEffect(() => {
    if (!activeRoom || !topicState?.timerRunning) return;
    setTimerTickMs(Date.now());
    const id = window.setInterval(() => {
      setTimerTickMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeRoom, topicState?.timerRunning]);

  // Keep local nickname synced if changed externally
  useEffect(() => {
    setNicknameInput(guestNickname);
  }, [guestNickname]);

  // Auto-scroll chat feed
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatHistory.length]);

  // Clean up expired floating chat bubbles
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setChatBubblesByPlayer((prev) => {
        let changed = false;
        const next: Record<string, { text: string; expiresAt: number }> = {};
        for (const [pid, b] of Object.entries(prev)) {
          if (b.expiresAt > now) {
            next[pid] = b;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const sendWs = useCallback((event: ClientToServerEvent) => {
    const ws = wsRef.current;
    const self=playersRef.current.find(p=>p.playerId===selfPresenceRef.current);
    if (ws && ws.readyState === WebSocket.OPEN && maySendRoomEvent(self,event)) {
      ws.send(JSON.stringify(event));
    }
  }, []);

  // Sync live appearance changes (persona, outfits, nickname) while inside room
  useEffect(() => {
    if (!activeRoomId || connectionState !== 'connected') return;
    sendWs({
      type: 'player:appearance',
      nickname: sanitizeNickname(guestNickname),
      catPersona,
      equippedOutfits,
      professorAccessories,
      isAccountLinked: Boolean(linkedAccount),
    });
  }, [
    activeRoomId,
    connectionState,
    guestNickname,
    catPersona,
    equippedOutfits,
    professorAccessories,
    linkedAccount,
    sendWs,
  ]);

  const handleServerEvent = useCallback(
    (event: ServerToClientEvent) => {
      receiveModeration(event);
      switch (event.type) {
        case 'moderation:state': setPlayers(prev=>applyModerationState(prev,event)); break;
        case 'moderation:notice':
        case 'moderation:applied':
        case 'moderation:error': break;
        case 'room:welcome': {
          const isSameRoom = activeWelcomeRoomIdRef.current === event.room.roomId;
          activeWelcomeRoomIdRef.current = event.room.roomId;
          reconnectAttemptRef.current = 0;
          setRoomError(null);
          setConnectionState('connected');
          selfPresenceRef.current=event.selfPlayerId;
          setSelfPlayerId(event.selfPlayerId);
          setActiveRoom(event.room);
          setPlayers(event.players);
          if (event.players.length >= 2) {
            setMatchmakingTimedOut(false);
            setLocalBotActive(false);
          }
          setChatHistory(dedupeChatHistory(event.chatHistory));
          setActivity(event.activity);
          const resolvedTheme =
            event.topic?.themeId ?? event.room.themeId ?? SPEAKING_CLUB_ROOMS[0].themeId;
          setTopicState(event.topic ?? createInitialTopicState(resolvedTheme));
          setTimerTickMs(Date.now());
          if (!isSameRoom) {
            rewardedSpeakingRoundsRef.current.clear();
            setSpeakingRoundToast(null);
            setSelectedQuizOption(null);
            setMatchmakingTimedOut(false);
            setLocalBotActive(false);
          }
          break;
        }
        case 'player:joined': {
          setActiveRoom(event.room);
          setMatchmakingTimedOut(false);
          setLocalBotActive(false);
          setPlayers((prev) => {
            const withoutBot = prev.filter((p) => p.playerId !== LOCAL_AI_BOT_PLAYER_ID);
            const exists = withoutBot.some((p) => p.playerId === event.player.playerId);
            if (exists) {
              return withoutBot.map((p) =>
                p.playerId === event.player.playerId ? event.player : p
              );
            }
            return [...withoutBot, event.player];
          });
          break;
        }
        case 'player:left': {
          setActiveRoom(event.room);
          setPlayers((prev) => prev.filter((p) => p.playerId !== event.playerId));
          break;
        }
        case 'player:moved': {
          setPlayers((prev) =>
            prev.map((p) =>
              p.playerId === event.playerId
                ? { ...p, pos: event.pos, yaw: event.yaw, action: event.action }
                : p
            )
          );
          break;
        }
        case 'player:updated': {
          setPlayers((prev) =>
            prev.map((p) => (p.playerId === event.player.playerId ? event.player : p))
          );
          break;
        }
        case 'player:emoted': {
          setPlayers((prev) =>
            prev.map((p) =>
              p.playerId === event.playerId
                ? { ...p, action: event.emote, emoteUntilMs: event.emoteUntilMs }
                : p
            )
          );
          break;
        }
        case 'chat:message': {
          setChatHistory((prev) => appendDedupedChatMessage(prev, event.message));
          if (event.message.kind === 'chat' || event.message.kind === 'ai-cohost') {
            const bubbleDuration = event.message.kind === 'ai-cohost' ? 6000 : 4200;
            setChatBubblesByPlayer((prev) => ({
              ...prev,
              [event.message.playerId]: {
                text: event.message.text,
                expiresAt: Date.now() + bubbleDuration,
              },
            }));
          }
          break;
        }
        case 'chat:rate_limited': {
          setRateLimitNotice(event.reason);
          window.setTimeout(() => setRateLimitNotice(null), 2600);
          break;
        }
        case 'chat:reported': {
          setReportNotice(t('meowhub.reportNotice'));
          window.setTimeout(() => setReportNotice(null), 3200);
          break;
        }
        case 'activity:state': {
          setActivity(event.activity);
          setPlayers(event.players);
          setActiveRoom((prev) =>
            prev ? { ...prev, activeMode: event.activity.mode } : prev
          );
          if (event.activity.mode === 'quiz-relay' && event.activity.quiz) {
            if (!event.activity.quiz.answeredPlayerIds.includes(selfPresenceRef.current)) {
              setSelectedQuizOption(null);
            }
          }
          break;
        }
        case 'topic:state': {
          setTopicState(event.topic);
          setTimerTickMs(Date.now());
          if (
            event.newlyCompletedRound &&
            event.topic.roundCompletedCount > 0 &&
            !rewardedSpeakingRoundsRef.current.has(event.topic.roundCompletedCount) &&
            (!event.rewardedPlayerIds || event.rewardedPlayerIds.includes(selfPresenceRef.current))
          ) {
            rewardedSpeakingRoundsRef.current.add(event.topic.roundCompletedCount);
            onAwardMultiplayerReward(SPEAKING_ROUND_XP_REWARD, SPEAKING_ROUND_COIN_REWARD);
            setSpeakingRoundToast(
              t('meowhub.roundRewardToast', {
                xp: SPEAKING_ROUND_XP_REWARD,
                coins: SPEAKING_ROUND_COIN_REWARD,
              })
            );
            window.setTimeout(() => setSpeakingRoundToast(null), 4600);
          }
          break;
        }
        case 'room:error': {
          setRoomError(event.message);
          setConnectionState('idle');
          break;
        }
      }
    },
    [guestPlayerId, onAwardMultiplayerReward, t, receiveModeration]
  );

  const detachSocket = useCallback((socket: WebSocket | null) => {
    if (!socket) return;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    ) {
      socket.close();
    }
  }, []);

  const connectAndJoin = useCallback(
    (
      target: {
        roomId: string;
        locationId?: TownLocationId;
        themeId?: SpeakingClubThemeId;
        roomTitle?: string;
      },
      options?: { forceReconnect?: boolean }
    ) => {
      const playerId = guestPlayerIdRef.current;
      const cleanName = sanitizeNickname(nicknameInputRef.current);
      const currentWs = wsRef.current;

      // Idempotency guard: never tear down or re-join if this exact (playerId, roomId) socket is already live
      if (
        shouldReuseActiveSocket({
          activeRoomId: wsRoomIdRef.current,
          activePlayerId: wsPlayerIdRef.current,
          nextRoomId: target.roomId,
          nextPlayerId: playerId,
          readyState: currentWs ? currentWs.readyState : null,
          forceReconnect: options?.forceReconnect,
        })
      ) {
        intentionalLeaveRef.current = false;
        pendingRoomTargetRef.current = target;
        return;
      }

      onChangeGuestNicknameRef.current(cleanName);
      setNicknameInput(cleanName);
      setRoomError(null);
      resetModeration();
      intentionalLeaveRef.current = false;
      pendingRoomTargetRef.current = target;

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      // Detach handlers BEFORE closing so a replaced socket can never trigger a self-reconnect loop
      if (wsRef.current) {
        const stale = wsRef.current;
        wsRef.current = null;
        wsRoomIdRef.current = null;
        wsPlayerIdRef.current = null;
        detachSocket(stale);
      }

      // Immediately enter the live 3D room scene optimistically so users never flash a flat catalog
      const optimisticRoom = buildOptimisticRoomSummary(target, roomsRef.current);
      const switchedRoom = activeRoomIdRef.current !== optimisticRoom.roomId;
      setActiveRoom(optimisticRoom);
      setTopicState((prev) =>
        prev?.themeId === optimisticRoom.themeId
          ? prev
          : createInitialTopicState(optimisticRoom.themeId ?? SPEAKING_CLUB_ROOMS[0].themeId)
      );
      if (switchedRoom) {
        activeWelcomeRoomIdRef.current = null;
        setChatHistory([]);
      }
      setPlayers((prev) => {
        return [
          buildOptimisticSelfPlayer({
            playerId,
            nickname: cleanName,
            catPersona: catPersonaRef.current,
            equippedOutfits: equippedOutfitsRef.current,
            professorAccessories: professorAccessoriesRef.current,
            isAccountLinked: Boolean(linkedAccountRef.current),
            room: optimisticRoom,
          }),
        ];
      });
      setSelfPlayerId(playerId);

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/multiplayer`;
      setConnectionState('connecting');

      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch {
        setConnectionState('idle');
        return;
      }
      wsRef.current = ws;
      wsRoomIdRef.current = target.roomId;
      wsPlayerIdRef.current = playerId;

      ws.onopen = () => {
        if (wsRef.current !== ws || intentionalLeaveRef.current) return;
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomId: target.roomId,
            locationId: target.locationId,
            themeId: target.themeId,
            roomTitle: target.roomTitle,
            playerId: guestPlayerIdRef.current,
            nickname: sanitizeNickname(nicknameInputRef.current),
            catPersona: catPersonaRef.current,
            equippedOutfits: equippedOutfitsRef.current,
            professorAccessories: professorAccessoriesRef.current,
            isAccountLinked: Boolean(linkedAccountRef.current),
          } satisfies ClientToServerEvent)
        );
      };

      ws.onmessage = (evt) => {
        if (wsRef.current !== ws) return;
        try {
          const parsed = JSON.parse(String(evt.data)) as ServerToClientEvent;
          handleServerEvent(parsed);
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = (event) => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        wsRoomIdRef.current = null;
        wsPlayerIdRef.current = null;
        setPlayers([]);
        setLocalBotActive(false); setMatchmakingTimedOut(false);
        if(event.code===4003||event.code===4004){
          intentionalLeaveRef.current=true;pendingRoomTargetRef.current=null;activeWelcomeRoomIdRef.current=null;
          if(reconnectTimerRef.current!==null)window.clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current=null;setActiveRoom(null);setConnectionState('idle');setRoomError(event.code===4004?'Multiplayer account restricted. Learning access is unchanged.':'Removed from room. Automatic reconnect stopped.');return;
        }
        if (!intentionalLeaveRef.current && pendingRoomTargetRef.current) {
          setConnectionState('reconnecting');
          if (reconnectTimerRef.current !== null) {
            window.clearTimeout(reconnectTimerRef.current);
          }
          const delayMs = computeReconnectDelayMs(reconnectAttemptRef.current);
          reconnectAttemptRef.current += 1;
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            if (!intentionalLeaveRef.current && pendingRoomTargetRef.current) {
              connectAndJoin(pendingRoomTargetRef.current, { forceReconnect: true });
            }
          }, delayMs);
        } else {
          setConnectionState('idle');
        }
      };
    },
    [detachSocket, handleServerEvent, resetModeration]
  );

  // Execute Meowhub Cinema Hall launch intent once per screening doorway transition
  useEffect(() => {
    if (!launchIntent || launchIntent.nonce === handledLaunchNonceRef.current) return;
    handledLaunchNonceRef.current = launchIntent.nonce;
    setRoomViewMode('in-world');
    setHudCollapsed(false);

    if (launchIntent.mode === 'quick-join') {
      const target = pickDirectClubRoom(rooms, preferredCefrLevel, levelFilter);
      setRoomsDrawerOpen(false);
      setChatDrawerOpen(false);
      connectAndJoin({
        roomId: target.roomId,
        locationId: target.locationId,
        themeId: target.themeId,
        roomTitle: target.title,
      });
      return;
    }

    if (launchIntent.mode === 'clubs') {
      // Directly enter one of the 14 real 3D club rooms — never dump back to a flat catalog!
      const target = pickDirectClubRoom(rooms, preferredCefrLevel, levelFilter);
      setRoomsDrawerOpen(false);
      setChatDrawerOpen(false);
      connectAndJoin({
        roomId: target.roomId,
        locationId: target.locationId,
        themeId: target.themeId,
        roomTitle: target.title,
      });
      return;
    }

    if (launchIntent.mode === 'host') {
      const spec = getSpeakingClubRoomByTheme(customThemeId);
      setRoomsDrawerOpen(true);
      setChatDrawerOpen(false);
      connectAndJoin({
        roomId: sanitizeRoomId(customRoomCode) ?? generateRoomCode(),
        locationId: spec.locationId,
        themeId: spec.themeId,
        roomTitle: `${spec.title} (Custom)`,
      });
      window.setTimeout(() => {
        customRoomInputRef.current?.focus();
      }, 120);
    }
  }, [
    launchIntent,
    rooms,
    preferredCefrLevel,
    levelFilter,
    customRoomCode,
    customThemeId,
    connectAndJoin,
    progress.reducedMotion,
  ]);

  // If immersiveShell mounts with no active room yet (e.g. direct entry), auto-open a matching 3D room once
  useEffect(() => {
    if (!immersiveShell || activeRoom || launchIntent || intentionalLeaveRef.current) return;
    const target = pickDirectClubRoom(roomsRef.current, preferredCefrLevel, levelFilter);
    connectAndJoin({
      roomId: target.roomId,
      locationId: target.locationId,
      themeId: target.themeId,
      roomTitle: target.title,
    });
  }, [immersiveShell, activeRoom, launchIntent, preferredCefrLevel, levelFilter, connectAndJoin]);

  // Deterministic Escape handling inside active immersive Meowhub rooms
  useEffect(() => {
    if (!immersiveShell || !activeRoom) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const blockerOpen = Boolean(
        document.querySelector('[data-testid="word-lookup-popover"], [role="dialog"]')
      );
      const action = resolveMeowhubEscapeAction({
        blockerOpen,
        roomsDrawerOpen,
        chatDrawerOpen,
        catalogViewOpen: roomViewMode === 'split',
        inRoom: true,
      });
      if (action === 'ignore') return;
      e.preventDefault();
      e.stopPropagation();
      if (action === 'close-drawer') {
        setRoomsDrawerOpen(false);
        setChatDrawerOpen(false);
      } else if (action === 'close-catalog') {
        setRoomViewMode('in-world');
      } else if (action === 'back-to-hub') {
        onBackToHub?.();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    immersiveShell,
    activeRoom,
    roomsDrawerOpen,
    chatDrawerOpen,
    roomViewMode,
    onBackToHub,
  ]);

  const handleLeaveRoom = useCallback(() => {
    intentionalLeaveRef.current = true;
    pendingRoomTargetRef.current = null;
    activeWelcomeRoomIdRef.current = null;
    reconnectAttemptRef.current = 0;
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      sendWs({ type: 'room:leave' });
      const stale = wsRef.current;
      wsRef.current = null;
      wsRoomIdRef.current = null;
      wsPlayerIdRef.current = null;
      detachSocket(stale);
    }
    resetModeration();
    setActiveRoom(null);
    setTopicState(null);
    setSpeakingRoundToast(null);
    setPlayers([]);
    setChatHistory([]);
    setActivity(null);
    setMatchmakingTimedOut(false);
    setLocalBotActive(false);
    setConnectionState('idle');
    fetchRooms();
  }, [detachSocket, sendWs, fetchRooms, resetModeration]);

  const realPlayerCount = useMemo(
    () => players.filter((p) => p.playerId !== LOCAL_AI_BOT_PLAYER_ID).length,
    [players]
  );

  // Trigger a gentle AI practice bot prompt if connection stalls or room stays solo past wait timeout
  useEffect(() => {
    if (!activeRoom || localBotActive || realPlayerCount >= 2) {
      if (realPlayerCount >= 2) {
        setMatchmakingTimedOut(false);
      }
      return;
    }
    const waiting =
      connectionState === 'connecting' ||
      connectionState === 'reconnecting' ||
      (connectionState === 'connected' && realPlayerCount <= 1);
    if (!waiting) return;
    const timerId = window.setTimeout(() => {
      setMatchmakingTimedOut(true);
    }, MATCHMAKING_WAIT_TIMEOUT_MS);
    return () => window.clearTimeout(timerId);
  }, [activeRoom, connectionState, localBotActive, realPlayerCount]);

  const handleToggleLocalBot = useCallback(() => {
    if (!activeRoom) return;
    if (localBotActive) {
      setLocalBotActive(false);
      setPlayers((prev) => prev.filter((p) => p.playerId !== LOCAL_AI_BOT_PLAYER_ID));
      return;
    }
    const bot = buildLocalAiCompanionBot(activeRoom);
    const now = Date.now();
    const greeting = t('meowhub.botJoinedNotice');
    setLocalBotActive(true);
    setMatchmakingTimedOut(false);
    setPlayers((prev) => [
      ...prev.filter((p) => p.playerId !== LOCAL_AI_BOT_PLAYER_ID),
      bot,
    ]);
    setChatHistory((prev) =>
      appendDedupedChatMessage(prev, {
        id: `bot-greet-${now}`,
        roomId: activeRoom.roomId,
        playerId: LOCAL_AI_BOT_PLAYER_ID,
        nickname: bot.nickname,
        tagSuffix: bot.tagSuffix,
        catPersona: bot.catPersona,
        text: greeting,
        kind: 'ai-cohost',
        createdAt: now,
      })
    );
    setChatBubblesByPlayer((prev) => ({
      ...prev,
      [LOCAL_AI_BOT_PLAYER_ID]: { text: greeting, expiresAt: now + 6500 },
    }));
    onMeow();
  }, [activeRoom, localBotActive, onMeow, t]);

  useEffect(() => {
    intentionalLeaveRef.current = false;
    if (pendingRoomTargetRef.current && !wsRef.current) {
      connectAndJoin(pendingRoomTargetRef.current);
    }
    return () => {
      intentionalLeaveRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        const stale = wsRef.current;
        wsRef.current = null;
        wsRoomIdRef.current = null;
        wsPlayerIdRef.current = null;
        detachSocket(stale);
      }
    };
  }, [connectAndJoin, detachSocket]);

  // Award XP & Coins cleanly when server records correct quiz answer or gather arrival
  useEffect(() => {
    if (!activity) return;
    if (
      activity.mode === 'quiz-relay' &&
      activity.quiz &&
      activity.quiz.correctPlayerIds.includes(selfPlayerId) &&
      !rewardedQuizRounds.includes(activity.roundId)
    ) {
      setRewardedQuizRounds((prev) => [...prev, activity.roundId]);
      onAwardMultiplayerReward(15, 8);
    }
    if (
      activity.mode === 'spatial-gather' &&
      activity.gather &&
      activity.gather.arrivedPlayerIds.includes(selfPlayerId) &&
      !rewardedGatherRounds.includes(activity.roundId)
    ) {
      setRewardedGatherRounds((prev) => [...prev, activity.roundId]);
      onAwardMultiplayerReward(20, 10);
    }
  }, [
    activity,
    selfPlayerId,
    rewardedQuizRounds,
    rewardedGatherRounds,
    onAwardMultiplayerReward,
  ]);

  const handleEmitMove = useCallback(
    (pos: Vec3Town, yaw: number, action: MultiplayerActionState) => {
      sendWs({ type: 'player:move', pos, yaw, action });
    },
    [sendWs]
  );

  const handleTriggerEmote = useCallback(
    (emote: MultiplayerActionState) => {
      const self=playersRef.current.find(p=>p.playerId===selfPresenceRef.current);
      if(isJailed(self)||isRoomMuted(self))return;
      setLocalEmoteRequest((prev) => ({ emote, nonce: (prev?.nonce ?? 0) + 1 }));
      sendWs({ type: 'player:emote', emote });
      if (emote === 'meow') {
        onMeow();
      }
    },
    [sendWs, onMeow]
  );

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean||isRoomMuted(playersRef.current.find(p=>p.playerId===selfPresenceRef.current))) return;
    sendWs({ type: 'chat:send', text: clean });
    setChatInput('');
  };

  const toggleMutePlayer = (targetId: string) => {
    setMutedPlayerIds((prev) =>
      prev.includes(targetId) ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );
  };

  const handleReachGatherSpot = useCallback(
    (pos: Vec3Town) => {
      if (!activity?.gather || activity.mode !== 'spatial-gather') return;
      sendWs({
        type: 'mode:reach_target',
        roundId: activity.roundId,
        pos,
      });
    },
    [activity, sendWs]
  );

  const outfitNames = useMemo(
    () =>
      equippedOutfits
        .map((id) => CAT_OUTFIT_CATALOG.find((o) => o.id === id)?.name)
        .filter(Boolean) as string[],
    [equippedOutfits]
  );

  // =========================================================================
  // VIEW 1: INSTANT GUEST LOGIN + SHARED ROOMS LOBBY
  // =========================================================================
  if (!activeRoom) {
    if (immersiveShell) {
      return (
        <div
          data-testid="meowhub-room-entering"
          className="relative flex-1 min-h-0 flex items-center justify-center bg-[#090D16] text-slate-200 text-sm font-semibold"
        >
          {roomError ? <div className="p-5 space-y-3"><p role="status">{roomError}</p><button className="px-3 py-2 rounded-lg bg-white text-slate-900" onClick={onBackToHub}>Back</button></div> : 'Entering 3D club room...'}
          <RoomModerationPanel players={players} selfId={selfPlayerId} connected={false} journal={moderation} send={sendWs}/>
        </div>
      );
    }
    const guestTag = computeTagSuffix(guestPlayerId);
    const totalSeated = rooms.reduce((sum, r) => sum + r.playerCount, 0);
    const totalCapacity = rooms.reduce((sum, r) => sum + r.maxCapacity, 0);
    const filteredRooms = filterSpeakingRoomsByLevel(rooms, levelFilter);
    const quickJoinTarget = selectQuickJoinRoom(rooms, preferredCefrLevel, levelFilter);

    const personaLabel =
      catPersona === 'pink-teacher'
        ? t('meowhub.personaPink')
        : t('meowhub.personaClassic');

    return (
      <div className="relative space-y-6" data-testid="multiplayer-lobby">
        <RoomModerationPanel players={players} selfId={selfPlayerId} connected={false} journal={moderation} send={sendWs}/>
        {/* Clean Full-Width Hero Header */}
        <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-start justify-between gap-4 lg:gap-8">
          <div className="flex-1 min-w-0 max-w-3xl space-y-2">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {t('meowhub.heroEyebrow')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
              {t('meowhub.heroTitle')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] leading-relaxed max-w-2xl">
              {t('meowhub.heroBody', {
                count: SPEAKING_CLUB_ROOMS.length,
                persona: personaLabel,
              })}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <button
              type="button"
              data-testid="meowhub-quick-join-btn"
              disabled={!quickJoinTarget || connectionState === 'connecting'}
              onClick={() => {
                if (!quickJoinTarget) return;
                connectAndJoin({
                  roomId: quickJoinTarget.roomId,
                  locationId: quickJoinTarget.locationId,
                  themeId: quickJoinTarget.themeId,
                  roomTitle: quickJoinTarget.title,
                });
              }}
              className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors shadow-sm"
            >
              <Zap className="w-4 h-4" />
              {t('meowhub.quickJoin')}
            </button>

            <button
              type="button"
              data-testid="multiplayer-link-account-btn"
              onClick={onOpenAccountSync}
              className={`w-full sm:w-auto min-h-[44px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                linkedAccount
                  ? 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-800 dark:text-[var(--text-primary)]'
              }`}
            >
              <Cloud className="w-4 h-4 text-emerald-600" />
              {linkedAccount
                ? t('meowhub.syncedEmail', { email: linkedAccount.email })
                : t('meowhub.linkEmailOptional')}
            </button>
          </div>
        </div>

        {/* Instant Guest Nickname Card */}
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-6 space-y-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('meowhub.step1Title')}
            </h2>
            <span className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
              {t('meowhub.step1Sub')}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <input
              type="text"
              data-testid="multiplayer-nickname-input"
              aria-label={t('meowhub.step1Title')}
              maxLength={MAX_NICKNAME_LENGTH}
              value={nicknameInput}
              onChange={(e) => {
                setNicknameInput(e.target.value);
                if (e.target.value.trim().length >= 2) {
                  onChangeGuestNickname(e.target.value.trim());
                }
              }}
              placeholder={t('meowhub.nicknamePlaceholder')}
              className="flex-1 min-w-[200px] min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
            />

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                data-testid="multiplayer-session-badge"
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-xs font-medium text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {t('meowhub.sessionLabel')}
                <span className="font-mono font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                  #{guestTag}
                </span>
              </span>

              <span
                data-testid="multiplayer-active-cat-badge"
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  catPersona === 'pink-teacher'
                    ? 'border-pink-200 dark:border-pink-500/40 bg-pink-50/70 dark:bg-[#2a1925] text-pink-900 dark:text-pink-200'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1a232b] text-slate-800 dark:text-[var(--text-primary)]'
                }`}
              >
                {personaLabel}
                {outfitNames.length > 0 && (
                  <span className="text-slate-500 dark:text-[var(--text-muted)] font-normal">
                    · {outfitNames.length}{' '}
                    {outfitNames.length === 1
                      ? t('meowhub.itemSingular')
                      : t('meowhub.itemPlural')}
                  </span>
                )}
              </span>

              <button
                type="button"
                data-testid="multiplayer-random-name-btn"
                onClick={() => {
                  const rand = generateRandomGuestNickname();
                  setNicknameInput(rand);
                  onChangeGuestNickname(rand);
                }}
                className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
              >
                <Dices className="w-4 h-4 text-emerald-600" />
                {t('meowhub.randomName')}
              </button>
            </div>
          </div>

          {roomError && (
            <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 rounded-xl px-3 py-2">
              {roomError}
            </p>
          )}
        </section>

        {/* Public Speaking Club Breakout Rooms Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {t('meowhub.step2Title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                {t('meowhub.seatsSummary', {
                  seated: totalSeated,
                  capacity: totalCapacity,
                  rooms: rooms.length,
                })}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-1"
                role="group"
                aria-label={t('meowhub.filterAria')}
              >
                {SPEAKING_CLUB_LEVEL_FILTERS.map((flt) => {
                  const active = levelFilter === flt.id;
                  return (
                    <button
                      key={flt.id}
                      type="button"
                      data-testid={`meowhub-level-filter-${flt.id}`}
                      onClick={() => setLevelFilter(flt.id)}
                      className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors ${
                        active
                          ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {getLocalizedLevelFilterLabel(flt.id, locale)}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={fetchRooms}
                disabled={loadingRooms}
                className="w-full sm:w-auto min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                {t('meowhub.refresh')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredRooms.map((room) => {
              const clubSpec = room.themeId ? getSpeakingClubRoomByTheme(room.themeId) : null;
              const loc = getLocationSpec(room.locationId);
              const isFull = room.playerCount >= room.maxCapacity;
              const thumb = thumbnails[room.locationId];
              const previewThemeId = room.themeId ?? clubSpec?.themeId ?? null;
              const localizedMeta = previewThemeId
                ? getLocalizedRoomMetadata(previewThemeId, locale)
                : null;
              const displayTitle = localizedMeta?.title ?? room.title;
              const displayDescription = localizedMeta?.description ?? room.description;
              const displayEnvLabel = localizedMeta?.envLabel ?? clubSpec?.envLabel ?? loc.shortName;
              const isDarkScene = (clubSpec?.atmosphere ?? loc.atmosphere) !== 'day';
              const accentHex = clubSpec?.accentHex ?? loc.accentHex;
              const roomLevel = room.level ?? clubSpec?.level ?? loc.level;
              const topicTitle =
                localizedMeta?.topicTitle ?? room.topicTitle ?? clubSpec?.topicTitle ?? loc.shortName;
              const keywords = room.keywords ?? clubSpec?.keywords ?? [];
              const seatsLeft = Math.max(0, room.maxCapacity - room.playerCount);

              return (
                <div
                  key={room.roomId}
                  data-testid={`multiplayer-room-card-${room.roomId}`}
                  onMouseEnter={() => setHoveredRoomId(room.roomId)}
                  onMouseLeave={() =>
                    setHoveredRoomId((prev) => (prev === room.roomId ? null : prev))
                  }
                  onFocus={() => setHoveredRoomId(room.roomId)}
                  onBlur={() =>
                    setHoveredRoomId((prev) => (prev === room.roomId ? null : prev))
                  }
                  className="group bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-300 hover:shadow-md overflow-hidden flex flex-col transition-all"
                >
                  {/* Live Animated 3D Room Preview */}
                  <div
                    className={`relative w-full aspect-[16/9] overflow-hidden border-b border-slate-100 dark:border-[var(--border-subtle)] ${
                      isDarkScene ? 'bg-slate-900' : 'bg-[#eef5f1] dark:bg-[var(--stage-backdrop)]'
                    }`}
                  >
                    {previewThemeId ? (
                      <MeowhubRoomPreview3D
                        themeId={previewThemeId}
                        title={displayTitle}
                        subtitle={`${topicTitle} · ${roomLevel}`}
                        isDarkScene={isDarkScene}
                        hovered={hoveredRoomId === room.roomId}
                        reducedMotion={progress.reducedMotion}
                      />
                    ) : thumb ? (
                      <img
                        src={thumb}
                        alt={`${displayTitle} 3D breakout room preview`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div
                        className={`w-full h-full flex flex-col items-center justify-center p-5 text-center ${
                          isDarkScene
                            ? 'bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-slate-100'
                            : 'bg-gradient-to-b from-[#e8f5ef] via-[#f4faf7] to-[#e4f0ea] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] text-slate-800 dark:text-[var(--text-primary)]'
                        }`}
                      >
                        <MapPin
                          className={`w-7 h-7 mb-1.5 ${
                            isDarkScene ? 'text-amber-300' : 'text-emerald-600'
                          }`}
                        />
                        <span className="font-display text-sm font-bold">{displayTitle}</span>
                        <span className="text-[11px] opacity-75 mt-0.5">
                          {topicTitle} · {roomLevel}
                        </span>
                      </div>
                    )}

                    {/* Top Level Tag */}
                    <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[11px] font-bold tracking-wide">
                        {roomLevel}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] text-slate-900 dark:text-[var(--text-primary)] text-[11px] font-bold shadow-sm">
                        {topicTitle}
                      </span>
                    </div>

                    {/* Bottom Scrim & Clean Overlay Metadata */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-4 pt-8 pb-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-white truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/40"
                          style={{ backgroundColor: accentHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{displayEnvLabel}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-white/95 whitespace-nowrap shrink-0">
                        {t('meowhub.speakingClubBadge')}
                      </span>
                    </div>
                  </div>

                  {/* Card Body + Co-Hosts + Keywords + Cinema Seating */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3.5">
                    <div className="space-y-2">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] group-hover:text-emerald-800 dark:group-hover:text-emerald-300 transition-colors">
                          {displayTitle}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[var(--text-muted)] leading-relaxed mt-0.5">
                          {displayDescription}
                        </p>
                      </div>

                      {clubSpec && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {clubSpec.coHosts.map((host) => {
                            const hostCopy = getLocalizedCoHostCopy(host.id, locale);
                            return (
                              <span
                                key={host.id}
                                className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 text-[11px] font-semibold text-amber-900 dark:text-amber-300"
                                title={hostCopy?.stanceLabel ?? host.stanceLabel}
                              >
                                {host.name} · {hostCopy?.roleLabel ?? host.roleLabel}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {keywords.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {keywords.map((kw) => {
                            const gloss = !scaffolding.englishImmersionOnly
                              ? getLocalizedKeywordGloss(kw, locale)
                              : null;
                            return (
                              <span
                                key={kw}
                                title={gloss ?? undefined}
                                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)]"
                              >
                                <InteractiveText
                                  text={kw}
                                  track={progress.track}
                                  sourceContext={{
                                    originMode: 'multiplayer',
                                    originLabel: 'Meowhub Plaza',
                                    originDetail: room.title,
                                    visualTag: 'Multiplayer Plaza',
                                  }}
                                  onSpeak={onSpeak}
                                  onMeow={onMeow}
                                />
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <CatCinemaSeating
                      capacity={room.maxCapacity}
                      occupied={room.playerCount}
                      roomTitle={displayTitle}
                      accentHex={accentHex}
                    />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                      <span className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                        {isFull
                          ? t('meowhub.lobbyFull')
                          : room.playerCount === 0
                            ? t('meowhub.allSeatsOpen', { capacity: room.maxCapacity })
                            : seatsLeft === 1
                              ? t('meowhub.seatOpenOne')
                              : t('meowhub.seatsOpenMany', { count: seatsLeft })}
                      </span>
                      <button
                        type="button"
                        data-testid={`join-room-btn-${room.roomId}`}
                        disabled={isFull || connectionState === 'connecting'}
                        onClick={() =>
                          connectAndJoin({
                            roomId: room.roomId,
                            locationId: room.locationId,
                            themeId: room.themeId,
                            roomTitle: room.title,
                          })
                        }
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center whitespace-nowrap transition-colors"
                      >
                        {isFull ? t('meowhub.roomFull') : t('meowhub.joinRoom')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Create or Join Custom Speaking Room Code */}
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-600" />
            {t('meowhub.customRoomTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              ref={customRoomInputRef}
              type="text"
              data-testid="custom-room-code-input"
              aria-label={t('meowhub.customRoomTitle')}
              value={customRoomCode}
              onChange={(e) => setCustomRoomCode(e.target.value)}
              placeholder={t('meowhub.customCodePlaceholder')}
              className="sm:col-span-5 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-sm font-mono text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
            />
            <select
              aria-label={t('meowhub.customRoomTitle')}
              value={customThemeId}
              onChange={(e) => setCustomThemeId(e.target.value as SpeakingClubThemeId)}
              className="sm:col-span-4 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] bg-white dark:bg-[var(--surface-card)] focus:outline-none focus:border-emerald-500"
            >
              {SPEAKING_CLUB_ROOMS.map((spec) => {
                const localizedOpt = getLocalizedRoomMetadata(spec.themeId, locale);
                return (
                  <option key={spec.themeId} value={spec.themeId}>
                    {localizedOpt.title} · {localizedOpt.topicTitle} ({spec.level})
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              data-testid="join-custom-room-btn"
              onClick={() => {
                const cleanCode = sanitizeRoomId(customRoomCode) ?? generateRoomCode();
                const spec = getSpeakingClubRoomByTheme(customThemeId);
                connectAndJoin({
                  roomId: cleanCode,
                  locationId: spec.locationId,
                  themeId: spec.themeId,
                  roomTitle: `${spec.title} (${cleanCode})`,
                });
              }}
              className="sm:col-span-3 min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              {t('meowhub.launchRoom')}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE BREAKOUT SPEAKING CLUB ROOM (TOPIC BOARD + 3D STAGE + CHAT)
  // =========================================================================
  const mutedSet = new Set(mutedPlayerIds);
  const visibleChat = chatHistory.filter(
    (m) => m.kind === 'system' || m.kind === 'ai-cohost' || !mutedSet.has(m.playerId)
  );
  const quiz = activity?.mode === 'quiz-relay' ? activity.quiz : undefined;
  const gather = activity?.mode === 'spatial-gather' ? activity.gather : undefined;
  const selfAnsweredQuiz = Boolean(quiz?.answeredPlayerIds.includes(selfPlayerId));
  const selfArrivedGather = Boolean(gather?.arrivedPlayerIds.includes(selfPlayerId));

  const activeThemeId: SpeakingClubThemeId =
    topicState?.themeId ?? activeRoom.themeId ?? SPEAKING_CLUB_ROOMS[0].themeId;
  const clubSpec = getSpeakingClubRoomByTheme(activeThemeId);
  const localizedActiveRoom = getLocalizedRoomMetadata(activeThemeId, locale);
  const activeRoomDisplayTitle = activeRoom.isCustom
    ? `${localizedActiveRoom.title} (${activeRoom.roomId})`
    : localizedActiveRoom.title;
  const resolvedTopic = topicState ?? createInitialTopicState(activeThemeId);
  const activeQ = getActiveTopicQuestion(resolvedTopic);
  const liveTimerSec = computeLiveTimerRemaining(resolvedTopic, timerTickMs);
  const timerMins = String(Math.floor(liveTimerSec / 60)).padStart(2, '0');
  const timerSecs = String(liveTimerSec % 60).padStart(2, '0');

  const setTouchVector = (x: number, z: number) => {
    touchVectorRef.current = { x, z };
  };

  const switchToMobileChat = () => {
    setMobileRoomTab('chat');
    setSideTab('chat');
    window.setTimeout(() => {
      chatInputRef.current?.focus();
    }, 60);
  };

  const filteredDrawerRooms = filterSpeakingRoomsByLevel(rooms, levelFilter);
  const overlayBlocksEscape =
    immersiveShell && (roomsDrawerOpen || chatDrawerOpen || roomViewMode === 'split');

  // Immersive full-viewport 3D room with collapsible overlay drawer (no flat catalog jump!)
  if (immersiveShell && roomViewMode === 'in-world') {
    return (
      <div
        data-testid="multiplayer-active-room"
        data-meowhub-overlay-open={overlayBlocksEscape ? 'true' : undefined}
        className="relative flex-1 min-h-0 flex flex-col bg-[#090D16] overflow-hidden"
      >
        {/* Single full-viewport live 3D room stage (re-mounted cleanly per themeId for full dispose()) */}
        <div className="relative flex-1 min-h-0">
          <CatMultiplayerStage
            key={`${activeRoom.locationId}:${activeThemeId}`}
            locationId={activeRoom.locationId}
            themeId={activeThemeId}
            selfPlayerId={selfPlayerId}
            selfPersona={catPersona}
            selfOutfits={confirmedOutfits}
            selfProfessorAccessories={professorAccessories}
            players={players}
            mutedPlayerIds={mutedPlayerIds}
            chatBubblesByPlayer={chatBubblesByPlayer}
            gatherSpot={gather?.spot ?? null}
            gatherArrived={selfArrivedGather}
            localEmoteRequest={localEmoteRequest}
            reducedMotion={progress.reducedMotion}
            staticSceneMode={progress.staticSceneMode}
            touchVectorRef={touchVectorRef}
            onEmitMove={handleEmitMove}
            onReachGatherSpot={handleReachGatherSpot}
            onCatTap={onMeow}
            onCoHostTap={(_host) => {
              onMeow();
              sendWs({ type: 'topic:nudge_ai' });
            }}
            className="rounded-none border-0"
          />

          <RoomModerationPanel players={players} selfId={selfPlayerId} connected={connectionState==='connected'} journal={moderation} send={sendWs}/>
          {/* Matchmaking Wait Timeout / AI Companion Bot Prompt */}
          {(matchmakingTimedOut || localBotActive) && (
            <div
              data-testid="meowhub-bot-backfill-banner"
              className="absolute top-[74px] sm:top-[68px] left-2.5 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#090D16]/86 backdrop-blur-md border border-indigo-400/50 text-xs text-slate-100 shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-[260px]">
                {localBotActive ? 'Milo AI' : t('meowhub.botWaitPrompt')}
              </span>
              <button
                type="button"
                data-testid="meowhub-add-ai-bot-btn"
                onClick={handleToggleLocalBot}
                className="min-h-[28px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
              >
                {localBotActive ? t('meowhub.removeBot') : t('meowhub.addBot')}
              </button>
            </div>
          )}

          {/* Compact Collapsible Top Overlay Bar */}
          {hudCollapsed ? (
            <div
              data-testid="meowhub-room-hud"
              className="absolute top-2.5 left-2.5 right-14 z-30 flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl bg-[#090D16]/80 backdrop-blur-md border border-slate-700/80 text-white shadow-lg"
            >
              <span className="text-xs font-bold truncate">{activeRoomDisplayTitle}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="meowhub-drawer-toggle-btn"
                  onClick={() => {
                    setHudCollapsed(false);
                    setRoomsDrawerOpen(true);
                    setChatDrawerOpen(false);
                  }}
                  className="min-h-[28px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold whitespace-nowrap shrink-0"
                >
                  Rooms
                </button>
                <button
                  type="button"
                  data-testid="meowhub-overlay-collapse-btn"
                  onClick={() => setHudCollapsed(false)}
                  className="min-h-[28px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  <span>Show</span>
                </button>
              </div>
            </div>
          ) : (
            <header
              data-testid="meowhub-room-hud"
              className="absolute top-2.5 left-2.5 right-2.5 z-30 flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-3.5 py-2 rounded-2xl bg-[#090D16]/84 backdrop-blur-md border border-slate-700/80 text-white shadow-xl"
            >
              <div className="flex items-center gap-2 min-w-0">
                {onBackToHub && (
                  <button
                    type="button"
                    data-testid="meowhub-back-to-hub-btn"
                    onClick={() => {
                      handleLeaveRoom();
                      onBackToHub();
                    }}
                    className="min-h-[32px] px-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    <span>Hub</span>
                  </button>
                )}
                <div className="min-w-0 flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-bold truncate max-w-[140px] sm:max-w-[240px]">
                    {activeRoomDisplayTitle}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/25 border border-indigo-400/50 text-[10px] font-bold text-indigo-200 whitespace-nowrap shrink-0">
                    {clubSpec.level}
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-200 whitespace-nowrap shrink-0 tabular-nums">
                    <Users className="w-3 h-3 shrink-0" />
                    <span>
                      {players.length}/{activeRoom.maxCapacity}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="meowhub-drawer-toggle-btn"
                  aria-expanded={roomsDrawerOpen}
                  onClick={() => {
                    setRoomsDrawerOpen((v) => !v);
                    setChatDrawerOpen(false);
                  }}
                  className={`min-h-[32px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    roomsDrawerOpen
                      ? 'border-indigo-400 bg-indigo-600 text-white'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Rooms</span>
                </button>

                <button
                  type="button"
                  data-testid="meowhub-chat-drawer-toggle-btn"
                  aria-expanded={chatDrawerOpen}
                  onClick={() => {
                    setChatDrawerOpen((v) => !v);
                    setRoomsDrawerOpen(false);
                  }}
                  className={`min-h-[32px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    chatDrawerOpen
                      ? 'border-emerald-400 bg-emerald-600 text-white'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Chat</span>
                </button>

                <button
                  type="button"
                  data-testid="meowhub-view-mode-toggle"
                  onClick={() => {
                    setRoomsDrawerOpen(false);
                    setChatDrawerOpen(false);
                    setRoomViewMode('split');
                  }}
                  title="Switch to Split / Detailed Room UI"
                  className="min-h-[32px] px-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Columns2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>Split</span>
                </button>

                <button
                  type="button"
                  data-testid="meowhub-overlay-collapse-btn"
                  onClick={() => {
                    setRoomsDrawerOpen(false);
                    setChatDrawerOpen(false);
                    setHudCollapsed(true);
                  }}
                  title="Collapse overlay bar"
                  className="min-h-[32px] px-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Hide</span>
                </button>

                <button
                  type="button"
                  data-testid="leave-room-btn"
                  onClick={() => {
                    handleLeaveRoom();
                    if (onExitFullscreen) {
                      onExitFullscreen();
                    } else {
                      onBackToHub?.();
                    }
                  }}
                  className="min-h-[32px] px-2.5 rounded-xl border border-rose-500/50 bg-rose-950/75 hover:bg-rose-900/90 text-rose-100 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Exit</span>
                </button>
              </div>
            </header>
          )}

          {/* Compact Topic Strip at bottom left when drawers are closed */}
          {!roomsDrawerOpen && !chatDrawerOpen && !hudCollapsed && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-20 flex flex-col gap-1.5">
              <div className="pointer-events-auto rounded-2xl bg-[#090D16]/78 backdrop-blur-md border border-slate-700/75 px-3 py-2 text-white shadow-lg flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 truncate">
                    {localizedActiveRoom.topicTitle} · {timerMins}:{timerSecs}
                  </p>
                  <p className="text-xs text-slate-100 truncate">
                    {activeQ.question.prompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setChatDrawerOpen(true);
                    setRoomsDrawerOpen(false);
                  }}
                  className="min-h-[30px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
                >
                  Reply
                </button>
              </div>
            </div>
          )}

          {/* Collapsible In-Scene Rooms / Filters / Nickname / Host Drawer */}
          <AnimatePresence>
            {roomsDrawerOpen && (
              <m.aside
                {...QUIET_PANEL_PRESET}
                data-testid="meowhub-rooms-drawer"
                className="absolute top-16 left-2.5 sm:left-3 bottom-3 w-[min(360px,calc(100%-20px))] z-40 rounded-2xl bg-[#0D1320]/94 backdrop-blur-md border border-slate-700/90 text-white shadow-2xl flex flex-col overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">14 Speaking Club Rooms</p>
                    <p className="text-[10px] text-slate-400">Switch straight into any 3D room</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close rooms drawer"
                    onClick={() => setRoomsDrawerOpen(false)}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
                  {/* Guest Nickname Editor */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Guest Nickname
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        data-testid="multiplayer-nickname-input"
                        maxLength={MAX_NICKNAME_LENGTH}
                        value={nicknameInput}
                        onChange={(e) => setNicknameInput(e.target.value)}
                        onBlur={() => {
                          const clean = sanitizeNickname(nicknameInput);
                          onChangeGuestNickname(clean);
                          setNicknameInput(clean);
                        }}
                        className="flex-1 min-w-0 min-h-[34px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-400"
                      />
                      <button
                        type="button"
                        data-testid="multiplayer-random-name-btn"
                        aria-label="Randomize nickname"
                        onClick={() => {
                          const next = generateRandomGuestNickname();
                          setNicknameInput(next);
                          onChangeGuestNickname(next);
                        }}
                        className="w-[34px] h-[34px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 shrink-0"
                      >
                        <Dices className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Level Filters */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Level Filter
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {SPEAKING_CLUB_LEVEL_FILTERS.map((flt) => {
                        const active = levelFilter === flt.id;
                        return (
                          <button
                            key={flt.id}
                            type="button"
                            data-testid={`meowhub-level-filter-${flt.id}`}
                            aria-pressed={active}
                            onClick={() => setLevelFilter(flt.id)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-colors ${
                              active
                                ? 'bg-indigo-500 text-white'
                                : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {getLocalizedLevelFilterLabel(flt.id, locale)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Instant 14-Room 3D Switcher */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Rooms ({filteredDrawerRooms.length})
                    </p>
                    <div className="space-y-1.5">
                      {filteredDrawerRooms.map((room) => {
                        const isCurrent = room.roomId === activeRoom.roomId;
                        const locMeta = getLocalizedRoomMetadata(
                          room.themeId ?? SPEAKING_CLUB_ROOMS[0].themeId,
                          locale
                        );
                        return (
                          <button
                            key={room.roomId}
                            type="button"
                            data-testid={`meowhub-drawer-room-${room.roomId}`}
                            onClick={() => {
                              connectAndJoin({
                                roomId: room.roomId,
                                locationId: room.locationId,
                                themeId: room.themeId,
                                roomTitle: room.title,
                              });
                              setRoomsDrawerOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-xl border text-left transition-colors ${
                              isCurrent
                                ? 'border-emerald-400/80 bg-emerald-950/50 text-white'
                                : 'border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-100'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold truncate">{locMeta.title}</span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-indigo-300 whitespace-nowrap shrink-0">
                                {room.level}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">
                              {locMeta.topicTitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Host Private Room */}
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Host Private Room
                    </p>
                    <input
                      ref={customRoomInputRef}
                      type="text"
                      data-testid="custom-room-code-input"
                      value={customRoomCode}
                      onChange={(e) => setCustomRoomCode(e.target.value.toUpperCase())}
                      placeholder="ROOM-CODE"
                      className="w-full min-h-[34px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                    />
                    <select
                      aria-label={t('meowhub.customRoomTitle')}
                      value={customThemeId}
                      onChange={(e) => setCustomThemeId(e.target.value as SpeakingClubThemeId)}
                      className="w-full min-h-[34px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      {SPEAKING_CLUB_ROOMS.map((spec) => (
                        <option key={spec.themeId} value={spec.themeId}>
                          {getLocalizedRoomMetadata(spec.themeId, locale).title} ({spec.level})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="join-custom-room-btn"
                      onClick={() => {
                        const cleanCode = sanitizeRoomId(customRoomCode) ?? generateRoomCode();
                        const spec = getSpeakingClubRoomByTheme(customThemeId);
                        connectAndJoin({
                          roomId: cleanCode,
                          locationId: spec.locationId,
                          themeId: spec.themeId,
                          roomTitle: `${spec.title} (${cleanCode})`,
                        });
                        setRoomsDrawerOpen(false);
                      }}
                      className="w-full min-h-[34px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </m.aside>
            )}
          </AnimatePresence>

          {/* Collapsible In-Scene Compact Chat Drawer */}
          <AnimatePresence>
            {chatDrawerOpen && (
              <m.aside
                {...QUIET_PANEL_PRESET}
                data-testid="meowhub-chat-drawer"
                className="absolute top-16 right-2.5 sm:right-3 bottom-3 w-[min(350px,calc(100%-20px))] z-40 rounded-2xl bg-[#0D1320]/94 backdrop-blur-md border border-slate-700/90 text-white shadow-2xl flex flex-col overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{localizedActiveRoom.topicTitle}</p>
                    <p className="text-[10px] text-slate-400 truncate">{activeQ.question.prompt}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close chat drawer"
                    onClick={() => setChatDrawerOpen(false)}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div
                  data-testid="multiplayer-chat-feed"
                  className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 text-xs"
                >
                  {visibleChat.length === 0 ? (
                    <p className="text-slate-400 text-[11px]">
                      Say hi to the cats in {activeRoomDisplayTitle}!
                    </p>
                  ) : (
                    visibleChat.map((m) => (
                      <div key={m.id} className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2">
                        <p className="text-[10px] font-bold text-indigo-300 mb-0.5">{m.nickname}</p>
                        <p className="text-slate-100 leading-snug">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleSendChat}
                  className="p-2.5 border-t border-slate-800 flex items-center gap-1.5"
                >
                  <input
                    ref={chatInputRef}
                    type="text"
                    data-testid="multiplayer-chat-input"
                    maxLength={MAX_CHAT_LENGTH}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Reply in English..."
                    className="flex-1 min-w-0 min-h-[36px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    data-testid="multiplayer-chat-send-btn"
                    className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>Send</span>
                  </button>
                </form>
              </m.aside>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-3 sm:space-y-4"
      data-testid="multiplayer-active-room"
      data-meowhub-overlay-open={immersiveShell ? 'true' : undefined}
    >
      {/* Compact Room Top Strip */}
      <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="font-display text-sm sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] truncate max-w-[180px] sm:max-w-none">
                {activeRoomDisplayTitle}
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-slate-900 dark:bg-emerald-600 text-white text-[10px] sm:text-[11px] font-bold shrink-0">
                {clubSpec.level}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-[10px] sm:text-[11px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {players.length}/{activeRoom.maxCapacity}
                <span className="hidden sm:inline"> {t('meowhub.learnersAndHosts')}</span>
              </span>
              <span className="hidden sm:inline text-[11px] font-mono text-slate-500 dark:text-[var(--text-muted)]">
                #{activeRoom.roomId}
              </span>
            </div>
            <p className="hidden lg:block text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
              {t('meowhub.controlsTip')}
            </p>
          </div>

          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            <button
              type="button"
              data-testid="meowhub-mobile-room-menu"
              onClick={() => setRoomActionsOpen((v) => !v)}
              aria-expanded={roomActionsOpen}
              aria-label="Room actions"
              className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center ${
                roomActionsOpen
                  ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                  : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-testid="leave-room-btn"
              onClick={handleLeaveRoom}
              className="min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 text-xs font-bold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              {t('meowhub.leave')}
            </button>
          </div>
        </div>

        <div
          className={`${
            roomActionsOpen ? 'flex' : 'hidden lg:flex'
          } flex-wrap items-center gap-2 pt-1 lg:pt-0 border-t lg:border-t-0 border-slate-100`}
        >
          {!editingNicknameInRoom ? (
            <button
              type="button"
              onClick={() => setEditingNicknameInRoom(true)}
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap shrink-0"
            >
              {t('meowhub.changeName')}
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = sanitizeNickname(nicknameInput);
                onChangeGuestNickname(clean);
                setNicknameInput(clean);
                setEditingNicknameInRoom(false);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                maxLength={MAX_NICKNAME_LENGTH}
                value={nicknameInput}
                onChange={(e) => setNicknameInput(e.target.value)}
                className="w-32 min-h-[38px] lg:min-h-[34px] px-2.5 rounded-lg border border-emerald-400 text-sm lg:text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="min-h-[38px] lg:min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                {t('common.save')}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onOpenOutfitShop}
            className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            {t('meowhub.outfits')}
          </button>

          {!linkedAccount && (
            <button
              type="button"
              data-testid="room-save-account-btn"
              onClick={onOpenAccountSync}
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-xs font-bold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Cloud className="w-3.5 h-3.5 shrink-0" />
              {t('meowhub.saveAccount')}
            </button>
          )}

          {immersiveShell && (
            <button
              type="button"
              data-testid="meowhub-view-mode-toggle"
              onClick={() => setRoomViewMode('in-world')}
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-xs font-bold text-indigo-800 dark:text-indigo-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span>Room</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              handleLeaveRoom();
              if (immersiveShell) onBackToHub?.();
            }}
            className="hidden lg:inline-flex min-h-[36px] px-3 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 text-xs font-bold text-rose-700 dark:text-rose-300 items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {t('meowhub.leave')}
          </button>
        </div>
      </div>

      {/* Round Complete Reward Toast */}
      {speakingRoundToast && (
        <div
          data-testid="meowhub-round-reward-toast"
          className="rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold text-emerald-900 dark:text-emerald-300"
        >
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4 text-emerald-600" />
            {speakingRoundToast}
          </span>
          <button
            type="button"
            onClick={() => setSpeakingRoundToast(null)}
            className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-950 font-semibold"
          >
            {t('meowhub.dismiss')}
          </button>
        </div>
      )}

      {/* Main Split Grid: Left Topic Board + 3D World (7 cols) + Right Chat/Roster (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-start">
        <div className="lg:col-span-7 space-y-3 min-w-0">
          {/* Interactive Topic Board (1-2 line compact prompt banner on <lg + collapsible tools) */}
          <div
            data-testid="meowhub-topic-board"
            className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3 sm:p-4 space-y-2.5 sm:space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 text-[11px] font-bold">
                  {localizedActiveRoom.topicTitle}
                </span>
                <span className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
                  Q{activeQ.displayNumber}/{activeQ.totalQuestions}
                </span>
                <span
                  className="hidden sm:inline text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums"
                  title={t('meowhub.roundProgress', {
                    progress: activeQ.roundProgress,
                    target: activeQ.roundTarget,
                    xp: SPEAKING_ROUND_XP_REWARD,
                  })}
                >
                  {t('meowhub.roundProgress', {
                    progress: activeQ.roundProgress,
                    target: activeQ.roundTarget,
                    xp: SPEAKING_ROUND_XP_REWARD,
                  })}
                </span>
              </div>

              {/* Synced 3:00 Timer + Mobile Tools Toggle */}
              <div className="flex items-center gap-1.5">
                <span
                  data-testid="meowhub-timer-display"
                  className={`min-h-[34px] lg:min-h-[30px] px-2.5 rounded-lg border text-xs font-mono font-bold inline-flex items-center gap-1.5 tabular-nums ${
                    resolvedTopic.timerRunning
                      ? 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-700 dark:text-[var(--text-secondary)]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  {timerMins}:{timerSecs}
                </span>

                <div className="hidden lg:flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="meowhub-timer-toggle-btn"
                    onClick={() =>
                      sendWs({
                        type: 'topic:timer_toggle',
                        action: resolvedTopic.timerRunning ? 'pause' : 'start',
                      })
                    }
                    className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    {resolvedTopic.timerRunning ? (
                      <>
                        <Pause className="w-3 h-3 shrink-0" />
                        {t('meowhub.pause')}
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 text-emerald-600 shrink-0" />
                        {t('meowhub.timer3m')}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={t('meowhub.reset')}
                    onClick={() => sendWs({ type: 'topic:timer_toggle', action: 'reset' })}
                    className="min-h-[30px] px-2 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="meowhub-mobile-topic-tools-toggle"
                  onClick={() => setMobileTopicToolsOpen((v) => !v)}
                  aria-expanded={mobileTopicToolsOpen}
                  className="lg:hidden min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1"
                >
                  <span>
                    {mobileTopicToolsOpen
                      ? t('meowhub.hideTools')
                      : t('meowhub.hintsAndTimer')}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      mobileTopicToolsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Active 1–2 Line Conversation Prompt Banner (Target English stays strictly in English) */}
            <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-3 py-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p
                  className={`text-xs sm:text-[15px] font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug ${
                    mobileTopicToolsOpen ? '' : 'line-clamp-2 lg:line-clamp-none'
                  }`}
                >
                  <InteractiveText
                    text={activeQ.question.prompt}
                    track={progress.track}
                    sourceContext={{
                      originMode: 'multiplayer',
                      originLabel: 'Meowhub Plaza',
                      originDetail: 'Conversation Prompt',
                      visualTag: 'Multiplayer Plaza',
                    }}
                    onSpeak={onSpeak}
                    onMeow={onMeow}
                  />
                </p>
                <button
                  type="button"
                  aria-label={t('common.listen')}
                  onClick={() => onSpeak(activeQ.question.prompt)}
                  className="shrink-0 min-w-[38px] min-h-[38px] lg:min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center gap-1 text-[11px] font-semibold"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden sm:inline">{t('common.listen')}</span>
                </button>
              </div>

              {/* Collapsible Starter, Shuffle/Next, Timer Controls, Co-Hosts & Vocab Hints on <lg */}
              <div className={`${mobileTopicToolsOpen ? 'block' : 'hidden lg:block'} space-y-2 pt-1`}>
                <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      sendWs({
                        type: 'topic:timer_toggle',
                        action: resolvedTopic.timerRunning ? 'pause' : 'start',
                      })
                    }
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
                  >
                    {resolvedTopic.timerRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        {t('meowhub.pauseTimer')}
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-emerald-600" />
                        {t('meowhub.startTimer')}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={t('meowhub.reset')}
                    onClick={() => sendWs({ type: 'topic:timer_toggle', action: 'reset' })}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('meowhub.reset')}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    data-testid="meowhub-use-starter-btn"
                    onClick={() => {
                      setChatInput(activeQ.question.starter.replace(/\.\.\.$/, ' '));
                      switchToMobileChat();
                    }}
                    className="text-left min-h-[38px] lg:min-h-[28px] px-2.5 py-1 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-300 text-slate-700 dark:text-[var(--text-secondary)] font-medium transition-colors"
                  >
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 mr-1">
                      {t('meowhub.starterLabel')}
                    </span>
                    {activeQ.question.starter}
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="meowhub-topic-shuffle-btn"
                      onClick={() => sendWs({ type: 'topic:shuffle' })}
                      className="min-h-[38px] lg:min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 shrink-0" />
                      {t('meowhub.shuffle')}
                    </button>
                    <button
                      type="button"
                      data-testid="meowhub-topic-next-btn"
                      onClick={() => sendWs({ type: 'topic:next' })}
                      className="min-h-[38px] lg:min-h-[32px] px-3 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      {t('meowhub.nextPrompt')}
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                  <strong className="text-slate-700 dark:text-[var(--text-secondary)]">{t('meowhub.focusLabel')}</strong>{' '}
                  {activeQ.question.focusTip}
                </p>
              </div>
            </div>

            {/* AI Co-Hosts Strip + Collapsible Vocab Hints */}
            <div
              className={`${
                mobileTopicToolsOpen ? 'block' : 'hidden lg:block'
              } space-y-2.5 pt-0.5`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {clubSpec.coHosts.map((host) => {
                    const hostCopy = getLocalizedCoHostCopy(host.id, locale);
                    return (
                      <span
                        key={host.id}
                        title={hostCopy?.stanceLabel ?? host.stanceLabel}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-950 dark:text-amber-300"
                      >
                        {host.name} · {hostCopy?.roleLabel ?? host.roleLabel}
                      </span>
                    );
                  })}
                  <button
                    type="button"
                    data-testid="meowhub-ask-cohost-btn"
                    onClick={() => sendWs({ type: 'topic:nudge_ai' })}
                    className="min-h-[38px] lg:min-h-[30px] px-3 lg:px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    {t('meowhub.askCoHost')}
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="meowhub-vocab-toggle-btn"
                  onClick={() => setShowVocabHints((v) => !v)}
                  className="min-h-[38px] lg:min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  {t('meowhub.vocabHints')}
                  {showVocabHints ? (
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              </div>

              {showVocabHints && (
                <div
                  data-testid="meowhub-vocab-hints"
                  className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)]"
                >
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] mr-1">
                    {t('meowhub.tapAnyWord')}
                  </span>
                  {clubSpec.keywords.map((kw) => {
                    const gloss = !scaffolding.englishImmersionOnly
                      ? getLocalizedKeywordGloss(kw, locale)
                      : null;
                    return (
                      <span
                        key={kw}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1"
                      >
                        <InteractiveText
                          text={kw}
                          track={progress.track}
                          onSpeak={onSpeak}
                          onMeow={onMeow}
                        />
                        {gloss && (
                          <span className="text-[10px] font-normal text-slate-500 dark:text-[var(--text-muted)]">
                            ({gloss})
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Mobile 3-Tab Room Switcher (<lg): 3D Room / Club Chat / Cats Here */}
          <div
            className="lg:hidden grid grid-cols-3 gap-1.5 bg-white dark:bg-[var(--surface-card)] p-1.5 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)]"
            role="tablist"
            aria-label="Meowhub room panels"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileRoomTab === 'stage'}
              data-testid="meowhub-mobile-tab-stage"
              onClick={() => setMobileRoomTab('stage')}
              className={`min-h-[42px] px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                mobileRoomTab === 'stage'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {t('meowhub.tabRoom')}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mobileRoomTab === 'chat'}
              data-testid="meowhub-mobile-tab-chat"
              onClick={() => {
                setMobileRoomTab('chat');
                setSideTab('chat');
              }}
              className={`min-h-[42px] px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                mobileRoomTab === 'chat'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>{t('meowhub.tabChat', { count: visibleChat.length })}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mobileRoomTab === 'players'}
              data-testid="meowhub-mobile-tab-players"
              onClick={() => {
                setMobileRoomTab('players');
                setSideTab('players');
              }}
              className={`min-h-[42px] px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                mobileRoomTab === 'players'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t('meowhub.tabCats', {
                  count: players.length + clubSpec.coHosts.length,
                })}
              </span>
            </button>
          </div>

          {/* 3D Room + Emotes + Collapsible Co-op Games (visible on stage tab on <lg, always on lg+) */}
          <div
            className={`${
              mobileRoomTab === 'stage' ? 'flex' : 'hidden lg:flex'
            } flex-col gap-3`}
          >
            {/* 3D Shared World Viewport (first in visual stack on <lg, second below games on lg+) */}
            <div className="order-1 lg:order-2 relative h-[290px] sm:h-[380px] lg:h-[450px]">
              <CatMultiplayerStage
                locationId={activeRoom.locationId}
                themeId={activeThemeId}
                selfPlayerId={selfPlayerId}
                selfPersona={catPersona}
                selfOutfits={confirmedOutfits}
                selfProfessorAccessories={professorAccessories}
                players={players}
                mutedPlayerIds={mutedPlayerIds}
                chatBubblesByPlayer={chatBubblesByPlayer}
                gatherSpot={gather?.spot ?? null}
                gatherArrived={selfArrivedGather}
                localEmoteRequest={localEmoteRequest}
                reducedMotion={progress.reducedMotion}
                touchVectorRef={touchVectorRef}
                onEmitMove={handleEmitMove}
                onReachGatherSpot={handleReachGatherSpot}
                onCatTap={onMeow}
                onCoHostTap={(_host) => {
                  onMeow();
                  sendWs({ type: 'topic:nudge_ai' });
                }}
              />

              <RoomModerationPanel players={players} selfId={selfPlayerId} connected={connectionState==='connected'} journal={moderation} send={sendWs}/>
              {connectionState === 'reconnecting' && (
                <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/45 border border-amber-300 dark:border-amber-700/70 text-xs font-bold text-amber-900 dark:text-amber-300">
                  {t('meowhub.reconnecting')}
                </div>
              )}

              {(matchmakingTimedOut || localBotActive) && (
                <div
                  data-testid="meowhub-bot-backfill-banner-split"
                  className={`absolute ${connectionState === 'reconnecting' ? 'top-12' : 'top-3'} left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-indigo-200 dark:border-indigo-700/70 shadow-md text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)]`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300 shrink-0" />
                  <span className="truncate max-w-[190px] sm:max-w-[260px]">
                    {localBotActive ? 'Milo AI' : t('meowhub.botWaitPrompt')}
                  </span>
                  <button
                    type="button"
                    data-testid="meowhub-add-ai-bot-btn"
                    onClick={handleToggleLocalBot}
                    className="min-h-[28px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
                  >
                    {localBotActive ? t('meowhub.removeBot') : t('meowhub.addBot')}
                  </button>
                </div>
              )}

              {/* Quick Reply / Switch to Chat Floating CTA on 3D Stage (<lg) */}
              {!showTouchPad && (
                <button
                  type="button"
                  data-testid="meowhub-quick-reply-btn"
                  onClick={switchToMobileChat}
                  className="lg:hidden absolute bottom-3 left-3 z-10 min-h-[40px] px-3.5 rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] border border-emerald-300 dark:border-emerald-700/80 shadow-md text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center gap-2"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                  {t('meowhub.replyInChat')}
                </button>
              )}

              {/* Touch D-Pad for Mobile/Pointer convenience (40px targets) */}
              {showTouchPad && (
                <div className="absolute bottom-3 left-3 z-10 grid grid-cols-3 gap-1.5 bg-white/95 dark:bg-[var(--stage-control-bg)] p-2 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-md touch-none">
                  <div />
                  <button
                    type="button"
                    aria-label="Walk forward"
                    onPointerDown={() => setTouchVector(0, -1)}
                    onPointerUp={() => setTouchVector(0, 0)}
                    onPointerLeave={() => setTouchVector(0, 0)}
                    onPointerCancel={() => setTouchVector(0, 0)}
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] active:bg-emerald-200 flex items-center justify-center"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    aria-label="Walk left"
                    onPointerDown={() => setTouchVector(-1, 0)}
                    onPointerUp={() => setTouchVector(0, 0)}
                    onPointerLeave={() => setTouchVector(0, 0)}
                    onPointerCancel={() => setTouchVector(0, 0)}
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] active:bg-emerald-200 flex items-center justify-center"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Walk backward"
                    onPointerDown={() => setTouchVector(0, 1)}
                    onPointerUp={() => setTouchVector(0, 0)}
                    onPointerLeave={() => setTouchVector(0, 0)}
                    onPointerCancel={() => setTouchVector(0, 0)}
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] active:bg-emerald-200 flex items-center justify-center"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Walk right"
                    onPointerDown={() => setTouchVector(1, 0)}
                    onPointerUp={() => setTouchVector(0, 0)}
                    onPointerLeave={() => setTouchVector(0, 0)}
                    onPointerCancel={() => setTouchVector(0, 0)}
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] active:bg-emerald-200 flex items-center justify-center"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Emote & Action Bar */}
            <div className="order-2 lg:order-3 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTriggerEmote('jump')}
                  className="min-h-[40px] lg:min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] hover:bg-slate-200 dark:hover:bg-[#2b3340] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  {t('meowhub.emoteJump')}
                </button>
                <button
                  type="button"
                  onClick={() => handleTriggerEmote('wave')}
                  className="min-h-[40px] lg:min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] hover:bg-slate-200 dark:hover:bg-[#2b3340] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
                >
                  <Hand className="w-3.5 h-3.5 text-emerald-600" />
                  {t('meowhub.emoteWave')}
                </button>
                <button
                  type="button"
                  onClick={() => handleTriggerEmote('sit')}
                  className="min-h-[40px] lg:min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] hover:bg-slate-200 dark:hover:bg-[#2b3340] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                >
                  {t('meowhub.emoteSit')}
                </button>
                <button
                  type="button"
                  onClick={() => handleTriggerEmote('dance')}
                  className="min-h-[40px] lg:min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] hover:bg-slate-200 dark:hover:bg-[#2b3340] text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Music className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  {t('meowhub.emoteDance')}
                </button>
                <button
                  type="button"
                  data-testid="multiplayer-meow-btn"
                  onClick={() => handleTriggerEmote('meow')}
                  className="min-h-[40px] lg:min-h-[34px] px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  {t('meowhub.emoteMeow')}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="meowhub-mobile-games-toggle"
                  onClick={() => setMobileCoopOpen((v) => !v)}
                  className={`lg:hidden min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    mobileCoopOpen || quiz || gather
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)]'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  {t('meowhub.games')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTouchPad((s) => !s)}
                  className={`min-h-[40px] lg:min-h-[34px] px-3 rounded-xl border text-xs font-semibold ${
                    showTouchPad
                      ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  {showTouchPad ? t('meowhub.hideDPad') : t('meowhub.showDPad')}
                </button>
              </div>
            </div>

            {/* Co-op Activity Switcher + Mini-Games (collapsible on <lg unless active, always visible on lg+) */}
            <div
              className={`order-3 lg:order-1 ${
                mobileCoopOpen || quiz || gather ? 'block' : 'hidden lg:block'
              } bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-3`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-[var(--text-primary)]">
                  <Gamepad2 className="w-4 h-4 text-emerald-600" />
                  {t('meowhub.playTogether')}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'speaking-club', label: t('meowhub.modeSpeakingClub') },
                      { id: 'free-roam', label: t('meowhub.modeFreeRoam') },
                      { id: 'quiz-relay', label: t('meowhub.modeQuizRelay') },
                      { id: 'spatial-gather', label: t('meowhub.modeGatherRace') },
                    ] as { id: MultiplayerCoopMode; label: string }[]
                  ).map((m) => {
                    const isCurrent = (activity?.mode ?? 'speaking-club') === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`coop-mode-btn-${m.id}`}
                        onClick={() => sendWs({ type: 'mode:start', mode: m.id })}
                        className={`min-h-[38px] lg:min-h-[32px] px-3 rounded-lg text-xs font-bold transition-colors ${
                          isCurrent
                            ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-[var(--surface-muted)] hover:bg-slate-200 dark:hover:bg-[#2b3340] text-slate-700 dark:text-[var(--text-secondary)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {quiz && activity && (
                <div
                  data-testid="multiplayer-quiz-panel"
                  className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/40 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      {t('meowhub.modeQuizRelay')} · {quiz.question.level}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
                      {t('meowhub.quizAnswered', {
                        done: quiz.answeredPlayerIds.length,
                        total: Math.max(1, players.length),
                      })}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    <InteractiveText
                      text={quiz.question.prompt}
                      track={progress.track}
                      sourceContext={{
                        originMode: 'multiplayer',
                        originLabel: 'Meowhub Plaza',
                        originDetail: `Grammar Relay · ${quiz.question.level}`,
                        visualTag: 'Multiplayer Plaza',
                      }}
                      onSpeak={onSpeak}
                      onMeow={onMeow}
                    />
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {quiz.question.options.map((opt) => {
                      const picked = selectedQuizOption === opt;
                      const isCorrect = opt === quiz.question.correctAnswer;
                      const showOutcome = selfAnsweredQuiz;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={selfAnsweredQuiz}
                          onClick={() => {
                            setSelectedQuizOption(opt);
                            sendWs({
                              type: 'mode:answer',
                              roundId: activity.roundId,
                              option: opt,
                            });
                          }}
                          className={`min-h-[42px] lg:min-h-[36px] px-2.5 rounded-lg border text-xs font-bold transition-colors ${
                            showOutcome && isCorrect
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : showOutcome && picked && !isCorrect
                                ? 'bg-rose-100 dark:bg-rose-900/45 border-rose-300 text-rose-800 dark:text-rose-300'
                                : picked
                                  ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {selfAnsweredQuiz && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-700 dark:text-[var(--text-secondary)]">
                      <span>{quiz.question.explanation}</span>
                      <button
                        type="button"
                        onClick={() => sendWs({ type: 'mode:start', mode: 'quiz-relay' })}
                        className="min-h-[38px] lg:min-h-[30px] px-3 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white font-bold text-[11px]"
                      >
                        {t('meowhub.nextQuestion')}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {gather && activity && (
                <div
                  data-testid="multiplayer-gather-panel"
                  className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      {gather.spot.prompt}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
                      {t('meowhub.gatherInstruction')}{' '}
                      <strong>
                        {gather.arrivedPlayerIds.length}/{Math.max(1, players.length)}
                      </strong>
                      {selfArrivedGather && (
                        <span className="ml-2 text-emerald-700 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t('meowhub.youArrived')}
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendWs({ type: 'mode:start', mode: 'spatial-gather' })}
                    className="min-h-[38px] lg:min-h-[32px] px-3 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-bold"
                  >
                    {t('meowhub.newSpot')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Speaking Club Chat & Roster */}
        <div
          className={`${
            mobileRoomTab === 'chat' || mobileRoomTab === 'players' ? 'flex' : 'hidden lg:flex'
          } lg:col-span-5 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-hidden flex-col h-[calc(100dvh-235px)] min-h-[340px] max-h-[540px] lg:h-[760px] lg:max-h-none`}
        >
          {/* Desktop Tabs (mobile uses unified 3-tab bar above) */}
          <div className="hidden lg:grid grid-cols-2 border-b border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/80 dark:bg-[var(--surface-subtle)]">
            <button
              type="button"
              data-testid="multiplayer-tab-chat"
              onClick={() => setSideTab('chat')}
              className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                sideTab === 'chat'
                  ? 'border-emerald-500 bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)]'
                  : 'border-transparent text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-800 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              {t('meowhub.clubChat')}
            </button>
            <button
              type="button"
              data-testid="multiplayer-tab-players"
              onClick={() => setSideTab('players')}
              className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                sideTab === 'players'
                  ? 'border-emerald-500 bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)]'
                  : 'border-transparent text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-800 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="w-4 h-4" />
              {t('meowhub.catsHere', {
                count: players.length + clubSpec.coHosts.length,
              })}
            </button>
          </div>

          {sideTab === 'chat' ? (
            <>
              {/* Subtle Coach Hints Toggle Bar */}
              <div className="px-3.5 py-2 border-b border-slate-100 dark:border-[var(--border-subtle)] bg-slate-50/50 dark:bg-[var(--surface-subtle)] flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 dark:text-[var(--text-muted)] truncate">
                  {t('meowhub.tapEnglishWord')}
                </span>
                <button
                  type="button"
                  data-testid="meowhub-coach-hints-toggle"
                  onClick={() => setShowCoachHints((v) => !v)}
                  className={`min-h-[30px] px-2.5 py-0.5 rounded-md font-bold border transition-colors shrink-0 ${
                    showCoachHints
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 dark:text-[var(--text-muted)]'
                  }`}
                >
                  {t('meowhub.coachHintsToggle', {
                    state: showCoachHints ? t('common.on') : t('common.off'),
                  })}
                </button>
              </div>

              <div
                ref={chatScrollRef}
                data-testid="multiplayer-chat-feed"
                className="flex-1 overflow-y-auto p-3.5 space-y-2.5"
              >
                {visibleChat.length === 0 && (
                  <p className="text-xs text-slate-400 dark:text-[var(--text-subtle)] text-center py-6">
                    {t('meowhub.emptyChat')}
                  </p>
                )}

                {visibleChat.map((msg) => {
                  const isSelf = msg.playerId === selfPlayerId;
                  const isAi = msg.kind === 'ai-cohost' || Boolean(msg.isAiCoHost);

                  if (msg.kind === 'system' || msg.kind === 'emote') {
                    return (
                      <div
                        key={msg.id}
                        className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] bg-slate-50 dark:bg-[var(--surface-subtle)] rounded-lg px-2.5 py-1.5 text-center"
                      >
                        {msg.kind === 'emote' ? (
                          <span>
                            <strong>{msg.nickname}</strong> {msg.text}
                          </span>
                        ) : (
                          msg.text
                        )}
                      </div>
                    );
                  }

                  if (isAi) {
                    const localizedHost = getLocalizedCoHostCopy(msg.playerId, locale);
                    return (
                      <div
                        key={msg.id}
                        data-testid="meowhub-ai-cohost-msg"
                        className="rounded-xl p-3 border border-amber-200 dark:border-amber-600/45 bg-amber-50/75 dark:bg-[#241e13] mr-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-amber-950 dark:text-amber-200">
                              {msg.nickname}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-[#332712] text-[10px] font-bold text-amber-950 dark:text-amber-200">
                              {localizedHost?.roleLabel ??
                                msg.hostRoleLabel ??
                                t('meowhub.aiCoHostBadge')}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Read ${msg.nickname}'s reply aloud`}
                            onClick={() => onSpeak(msg.text)}
                            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-900 dark:text-[var(--text-primary)] leading-relaxed break-words">
                          <InteractiveText
                            text={msg.text}
                            track={progress.track}
                            sourceContext={{
                              originMode: 'multiplayer',
                              originLabel: 'Meowhub Plaza',
                              originDetail: msg.nickname,
                              visualTag: 'Multiplayer Plaza',
                            }}
                            onSpeak={onSpeak}
                            onMeow={onMeow}
                          />
                        </p>
                        {showCoachHints && msg.coachHint && (
                          <div className="rounded-lg bg-white/85 dark:bg-[var(--surface-card-alpha)] border border-amber-200/80 dark:border-amber-800/70 px-2.5 py-1.5 text-[11px] text-amber-950 dark:text-amber-300">
                            <strong className="font-bold mr-1">
                              {t('meowhub.coachHintLabel')}
                            </strong>
                            {msg.coachHint}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`group rounded-xl p-2.5 border ${
                        isSelf
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 ml-4'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] mr-4'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-bold text-slate-800 dark:text-[var(--text-primary)]">
                          {msg.nickname}
                          {isSelf && (
                            <span className="text-emerald-700 dark:text-emerald-400 ml-1">
                              {t('meowhub.youTag')}
                            </span>
                          )}
                        </span>
                        {!isSelf && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Mute ${msg.nickname}`}
                              title={t('meowhub.mute')}
                              onClick={() => toggleMutePlayer(msg.playerId)}
                              className="p-1.5 rounded text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]"
                            >
                              <VolumeX className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Report message from ${msg.nickname}`}
                              title="Report message"
                              onClick={() =>
                                sendWs({
                                  type: 'chat:report',
                                  messageId: msg.id,
                                  targetPlayerId: msg.playerId,
                                  reason: 'User reported chat message',
                                })
                              }
                              className="p-1.5 rounded text-slate-400 dark:text-[var(--text-subtle)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/55"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-800 dark:text-[var(--text-primary)] leading-relaxed break-words">
                        <InteractiveText
                          text={msg.text}
                          track={progress.track}
                          sourceContext={{
                            originMode: 'multiplayer',
                            originLabel: 'Meowhub Plaza',
                            originDetail: msg.nickname,
                            visualTag: 'Multiplayer Plaza',
                          }}
                          onSpeak={onSpeak}
                          onMeow={onMeow}
                        />
                      </p>
                    </div>
                  );
                })}
              </div>

              {(rateLimitNotice || reportNotice) && (
                <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/40 border-t border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                  {rateLimitNotice ?? reportNotice}
                </div>
              )}

              <div className="sticky bottom-0 z-10 border-t border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)]">
                <div className="lg:hidden px-3 pt-2 flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setChatInput(activeQ.question.starter.replace(/\.\.\.$/, ' '));
                      chatInputRef.current?.focus();
                    }}
                    className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap shrink-0"
                  >
                    {t('meowhub.useStarter')}
                  </button>
                  <button
                    type="button"
                    onClick={() => sendWs({ type: 'topic:nudge_ai' })}
                    className="min-h-[30px] px-2.5 rounded-lg bg-amber-500 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3 h-3" />
                    {t('meowhub.askCoHost')}
                  </button>
                </div>
                <form
                  onSubmit={handleSendChat}
                  className="p-2.5 sm:p-3 flex items-center gap-2"
                >
                  <input
                    ref={chatInputRef}
                    type="text"
                    data-testid="multiplayer-chat-input"
                    aria-label={t('meowhub.chatPlaceholder')}
                    maxLength={MAX_CHAT_LENGTH}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={t('meowhub.chatPlaceholder')}
                    className="flex-1 min-w-0 min-h-[44px] lg:min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    data-testid="multiplayer-chat-send-btn"
                    aria-label={t('meowhub.send')}
                    className="min-h-[44px] lg:min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('meowhub.send')}</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div
              data-testid="multiplayer-players-list"
              className="flex-1 overflow-y-auto p-3.5 space-y-2.5"
            >
              {/* 2 Active AI Co-Hosts */}
              {clubSpec.coHosts.map((host) => {
                const hostCopy = getLocalizedCoHostCopy(host.id, locale);
                return (
                  <div
                    key={host.id}
                    className="rounded-xl border border-amber-200 dark:border-amber-600/45 bg-amber-50/60 dark:bg-[#241e13] p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{host.name}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 dark:bg-[#332712] text-amber-950 dark:text-amber-200">
                          {t('meowhub.aiCoHostBadge')}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-[#161e24] border border-amber-200 dark:border-amber-600/45 text-amber-900 dark:text-amber-200">
                          {hostCopy?.roleLabel ?? host.roleLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
                        {hostCopy?.stanceLabel ?? host.stanceLabel}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* Connected Learners */}
              {players.map((p) => {
                const isSelf = p.playerId === selfPlayerId;
                const isMuted = mutedSet.has(p.playerId);
                const pName = formatPlayerDisplayName(p, players);
                const pOutfits = p.equippedOutfits
                  .map((id) => CAT_OUTFIT_CATALOG.find((o) => o.id === id)?.name)
                  .filter(Boolean);

                return (
                  <div
                    key={p.playerId}
                    className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{pName}</span><VerifiedAdminBadge player={p}/>
                        {isSelf && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                            {t('meowhub.youBadge')}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            p.catPersona === 'pink-teacher'
                              ? 'bg-pink-100 dark:bg-[#2a1925] text-pink-800 dark:text-pink-200'
                              : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)]'
                          }`}
                        >
                          {p.catPersona === 'pink-teacher'
                            ? t('meowhub.personaPinkShort')
                            : t('meowhub.personaClassic')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                        {pOutfits.length > 0
                          ? pOutfits.join(' · ')
                          : t('meowhub.defaultLook')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1 tabular-nums">
                        <Trophy className="w-3.5 h-3.5" />
                        {p.score}
                      </span>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => toggleMutePlayer(p.playerId)}
                          className={`min-h-[28px] px-2 rounded-lg text-[11px] font-semibold border ${
                            isMuted
                              ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-500'
                              : 'bg-white dark:bg-[var(--surface-card)] text-slate-600 dark:text-[var(--text-muted)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                          }`}
                        >
                          {isMuted ? t('meowhub.unmute') : t('meowhub.mute')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
