import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Cloud,
  Dices,
  Flag,
  Gamepad2,
  Hand,
  LogOut,
  MapPin,
  MessageSquare,
  Music,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CAT_OUTFIT_CATALOG, resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { getLocationSpec, TOWN_LOCATIONS, TownLocationId, Vec3Town } from '../engine/catTownWorld';
import {
  computeTagSuffix,
  formatPlayerDisplayName,
  generateRandomGuestNickname,
  generateRoomCode,
  MAX_NICKNAME_LENGTH,
  PRESET_MULTIPLAYER_ROOMS,
  sanitizeNickname,
  sanitizeRoomId,
} from '../engine/multiplayerEngine';
import { CatMultiplayerStage } from '../three/CatMultiplayerStage';
import { getCatTownThumbnailSet } from '../three/catTownThumbnailRenderer';
import { UserProgress } from '../types/learning';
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
} from '../types/multiplayer';
import { InteractiveText } from './InteractiveText';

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
  const safeCapacity = Math.max(1, capacity);
  const clampedOccupied = Math.max(0, Math.min(safeCapacity, occupied));

  return (
    <div
      className="rounded-xl bg-slate-50/90 border border-slate-200/80 px-3 py-2.5 space-y-2"
      aria-label={`${roomTitle}: ${clampedOccupied} of ${safeCapacity} cat seats occupied`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-600">
          Lobby Cinema Seating
        </span>
        <span className="text-[11px] font-bold text-slate-800 tabular-nums">
          {clampedOccupied}/{safeCapacity} seated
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
  onChangeGuestNickname,
  onOpenAccountSync,
  onOpenOutfitShop,
  onAwardMultiplayerReward,
  onSpeak,
  onMeow,
}) => {
  const [nicknameInput, setNicknameInput] = useState(guestNickname);
  const [rooms, setRooms] = useState<MultiplayerRoomSummary[]>(() =>
    PRESET_MULTIPLAYER_ROOMS.map((r) => ({
      ...r,
      playerCount: 0,
      activeMode: 'free-roam',
    }))
  );
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [thumbnails, setThumbnails] = useState<Partial<Record<TownLocationId, string>>>({});

  // Custom room creation
  const [customRoomCode, setCustomRoomCode] = useState(() => generateRoomCode());
  const [customLocation, setCustomLocation] = useState<TownLocationId>('plaza');

  // Active room session
  const [activeRoom, setActiveRoom] = useState<MultiplayerRoomSummary | null>(null);
  const [selfPlayerId, setSelfPlayerId] = useState<string>(guestPlayerId);
  const [players, setPlayers] = useState<MultiplayerPlayerState[]>([]);
  const [chatHistory, setChatHistory] = useState<MultiplayerChatMessage[]>([]);
  const [activity, setActivity] = useState<MultiplayerActivityState | null>(null);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'reconnecting'
  >('idle');
  const [roomError, setRoomError] = useState<string | null>(null);

  // Chat & moderation
  const [chatInput, setChatInput] = useState('');
  const [rateLimitNotice, setRateLimitNotice] = useState<string | null>(null);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [mutedPlayerIds, setMutedPlayerIds] = useState<string[]>([]);
  const [chatBubblesByPlayer, setChatBubblesByPlayer] = useState<
    Record<string, { text: string; expiresAt: number }>
  >({});
  const [sideTab, setSideTab] = useState<'chat' | 'players'>('chat');
  const [editingNicknameInRoom, setEditingNicknameInRoom] = useState(false);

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
  const [selectedQuizOption, setSelectedQuizOption] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const intentionalLeaveRef = useRef(false);
  const pendingRoomTargetRef = useRef<{
    roomId: string;
    locationId?: TownLocationId;
    roomTitle?: string;
  } | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );
  const catPersona = progress.activeCatPersona ?? 'classic';
  const professorAccessories = Boolean(progress.professorAccessories);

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
    if (!activeRoom) {
      setThumbnails(getCatTownThumbnailSet(TOWN_LOCATIONS));
      fetchRooms();
      const timer = window.setInterval(fetchRooms, 6000);
      return () => window.clearInterval(timer);
    }
  }, [activeRoom, fetchRooms]);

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
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  }, []);

  // Sync live appearance changes (persona, outfits, nickname) while inside room
  useEffect(() => {
    if (!activeRoom || connectionState !== 'connected') return;
    sendWs({
      type: 'player:appearance',
      nickname: sanitizeNickname(guestNickname),
      catPersona,
      equippedOutfits,
      professorAccessories,
      isAccountLinked: Boolean(linkedAccount),
    });
  }, [
    activeRoom,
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
      switch (event.type) {
        case 'room:welcome': {
          setRoomError(null);
          setConnectionState('connected');
          setSelfPlayerId(event.selfPlayerId);
          setActiveRoom(event.room);
          setPlayers(event.players);
          setChatHistory(event.chatHistory);
          setActivity(event.activity);
          setSelectedQuizOption(null);
          break;
        }
        case 'player:joined': {
          setActiveRoom(event.room);
          setPlayers((prev) => {
            const exists = prev.some((p) => p.playerId === event.player.playerId);
            if (exists) {
              return prev.map((p) =>
                p.playerId === event.player.playerId ? event.player : p
              );
            }
            return [...prev, event.player];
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
          setChatHistory((prev) => {
            if (prev.some((m) => m.id === event.message.id)) return prev;
            return [...prev, event.message].slice(-60);
          });
          if (event.message.kind === 'chat') {
            setChatBubblesByPlayer((prev) => ({
              ...prev,
              [event.message.playerId]: {
                text: event.message.text,
                expiresAt: Date.now() + 4200,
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
          setReportNotice('Message reported. You can also mute this player anytime.');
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
            if (!event.activity.quiz.answeredPlayerIds.includes(guestPlayerId)) {
              setSelectedQuizOption(null);
            }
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
    [guestPlayerId]
  );

  const connectAndJoin = useCallback(
    (target: { roomId: string; locationId?: TownLocationId; roomTitle?: string }) => {
      const cleanName = sanitizeNickname(nicknameInput);
      onChangeGuestNickname(cleanName);
      setNicknameInput(cleanName);
      setRoomError(null);
      intentionalLeaveRef.current = false;
      pendingRoomTargetRef.current = target;

      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/multiplayer`;
      setConnectionState('connecting');

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomId: target.roomId,
            locationId: target.locationId,
            roomTitle: target.roomTitle,
            playerId: guestPlayerId,
            nickname: cleanName,
            catPersona,
            equippedOutfits,
            professorAccessories,
            isAccountLinked: Boolean(linkedAccount),
          } satisfies ClientToServerEvent)
        );
      };

      ws.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data)) as ServerToClientEvent;
          handleServerEvent(parsed);
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (!intentionalLeaveRef.current && pendingRoomTargetRef.current) {
          setConnectionState('reconnecting');
          window.setTimeout(() => {
            if (!intentionalLeaveRef.current && pendingRoomTargetRef.current) {
              connectAndJoin(pendingRoomTargetRef.current);
            }
          }, 1600);
        } else {
          setConnectionState('idle');
        }
      };
    },
    [
      nicknameInput,
      onChangeGuestNickname,
      guestPlayerId,
      catPersona,
      equippedOutfits,
      professorAccessories,
      linkedAccount,
      handleServerEvent,
    ]
  );

  const handleLeaveRoom = useCallback(() => {
    intentionalLeaveRef.current = true;
    pendingRoomTargetRef.current = null;
    if (wsRef.current) {
      sendWs({ type: 'room:leave' });
      wsRef.current.close();
      wsRef.current = null;
    }
    setActiveRoom(null);
    setPlayers([]);
    setChatHistory([]);
    setActivity(null);
    setConnectionState('idle');
    fetchRooms();
  }, [sendWs, fetchRooms]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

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
    if (!clean) return;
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
    const guestTag = computeTagSuffix(guestPlayerId);
    const totalSeated = rooms.reduce((sum, r) => sum + r.playerCount, 0);
    const totalCapacity = rooms.reduce((sum, r) => sum + r.maxCapacity, 0);

    return (
      <div className="space-y-6" data-testid="multiplayer-lobby">
        {/* Clean Full-Width Hero Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-8">
          <div className="flex-1 max-w-3xl space-y-2">
            <p className="text-xs font-semibold text-emerald-700">
              Shared 3D Cat Rooms · Instant Guest Play
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Catenglish Multiplayer Plaza
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Jump straight into a shared 3D room with just a nickname — walk around together, show off your{' '}
              <strong className="text-slate-800">
                {catPersona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat'}
              </strong>{' '}
              and equipped style, chat, and play co-op English challenges.
            </p>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              data-testid="multiplayer-link-account-btn"
              onClick={onOpenAccountSync}
              className={`min-h-[42px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                linkedAccount
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
              }`}
            >
              <Cloud className="w-4 h-4 text-emerald-600" />
              {linkedAccount ? `Synced: ${linkedAccount.email}` : 'Link Email (Optional)'}
            </button>
          </div>
        </div>

        {/* Instant Guest Nickname Card */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              1. Pick Your Guest Nickname
            </h2>
            <span className="text-xs text-slate-500">
              No email needed · Duplicate names auto-tag cleanly
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <input
              type="text"
              data-testid="multiplayer-nickname-input"
              aria-label="Guest nickname"
              maxLength={MAX_NICKNAME_LENGTH}
              value={nicknameInput}
              onChange={(e) => {
                setNicknameInput(e.target.value);
                if (e.target.value.trim().length >= 2) {
                  onChangeGuestNickname(e.target.value.trim());
                }
              }}
              placeholder="Enter nickname (2–18 chars)..."
              className="flex-1 min-w-[200px] min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
            />

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                data-testid="multiplayer-session-badge"
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                Session
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  #{guestTag}
                </span>
              </span>

              <span
                data-testid="multiplayer-active-cat-badge"
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  catPersona === 'pink-teacher'
                    ? 'border-pink-200 bg-pink-50/70 text-pink-900'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {catPersona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat'}
                {outfitNames.length > 0 && (
                  <span className="text-slate-500 font-normal">
                    · {outfitNames.length} {outfitNames.length === 1 ? 'item' : 'items'}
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
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
              >
                <Dices className="w-4 h-4 text-emerald-600" />
                Random Guest Name
              </button>
            </div>
          </div>

          {roomError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {roomError}
            </p>
          )}
        </section>

        {/* Public Shared Rooms Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                2. Join a Shared Room
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {totalSeated}/{totalCapacity} cinema seats filled across {rooms.length} live rooms
              </p>
            </div>

            <button
              type="button"
              onClick={fetchRooms}
              disabled={loadingRooms}
              className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rooms.map((room) => {
              const loc = getLocationSpec(room.locationId);
              const isFull = room.playerCount >= room.maxCapacity;
              const thumb = thumbnails[room.locationId];
              const isDarkScene = loc.atmosphere !== 'day';
              const modeLabel =
                room.activeMode === 'quiz-relay'
                  ? 'Grammar Relay'
                  : room.activeMode === 'spatial-gather'
                    ? 'Gather Race'
                    : 'Free Roam';
              const seatsLeft = Math.max(0, room.maxCapacity - room.playerCount);

              return (
                <div
                  key={room.roomId}
                  data-testid={`multiplayer-room-card-${room.roomId}`}
                  className="group bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-md overflow-hidden flex flex-col transition-all"
                >
                  {/* 3D Room Diorama Preview */}
                  <div
                    className={`relative w-full aspect-[16/9] overflow-hidden border-b border-slate-100 ${
                      isDarkScene ? 'bg-slate-900' : 'bg-[#eef5f1]'
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`${room.title} 3D room diorama preview`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div
                        className={`w-full h-full flex flex-col items-center justify-center p-5 text-center ${
                          isDarkScene
                            ? 'bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-slate-100'
                            : 'bg-gradient-to-b from-[#e8f5ef] via-[#f4faf7] to-[#e4f0ea] text-slate-800'
                        }`}
                      >
                        <MapPin
                          className={`w-7 h-7 mb-1.5 ${
                            isDarkScene ? 'text-amber-300' : 'text-emerald-600'
                          }`}
                        />
                        <span className="font-display text-sm font-bold">
                          {loc.title}
                        </span>
                        <span className="text-[11px] opacity-75 mt-0.5">
                          3D {loc.shortName} · {loc.level}
                        </span>
                      </div>
                    )}

                    {/* Bottom Scrim & Clean Overlay Metadata */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent px-4 pt-8 pb-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-white whitespace-nowrap">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/40"
                          style={{ backgroundColor: loc.accentHex }}
                          aria-hidden="true"
                        />
                        {loc.shortName} · {loc.level}
                      </span>
                      <span className="text-[11px] font-semibold text-white/95 whitespace-nowrap">
                        {modeLabel}
                      </span>
                    </div>
                  </div>

                  {/* Card Body + Cinema Seating + Footer Action */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                        {room.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {room.description}
                      </p>
                    </div>

                    <CatCinemaSeating
                      capacity={room.maxCapacity}
                      occupied={room.playerCount}
                      roomTitle={room.title}
                      accentHex={loc.accentHex}
                    />

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <span className="text-xs text-slate-500 tabular-nums">
                        {isFull
                          ? 'Lobby full'
                          : room.playerCount === 0
                            ? `All ${room.maxCapacity} seats open`
                            : `${seatsLeft} ${seatsLeft === 1 ? 'seat' : 'seats'} open`}
                      </span>
                      <button
                        type="button"
                        data-testid={`join-room-btn-${room.roomId}`}
                        disabled={isFull || connectionState === 'connecting'}
                        onClick={() =>
                          connectAndJoin({
                            roomId: room.roomId,
                            locationId: room.locationId,
                            roomTitle: room.title,
                          })
                        }
                        className="min-h-[40px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center whitespace-nowrap transition-colors"
                      >
                        {isFull ? 'Room Full' : 'Join Room'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Create or Join Custom Room Code */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-600" />
            Create or Join by Room Code
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              data-testid="custom-room-code-input"
              aria-label="Room code"
              value={customRoomCode}
              onChange={(e) => setCustomRoomCode(e.target.value)}
              placeholder="e.g. cat-team7"
              className="sm:col-span-5 min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-emerald-500"
            />
            <select
              aria-label="Room world setting"
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value as TownLocationId)}
              className="sm:col-span-4 min-h-[42px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-emerald-500"
            >
              {TOWN_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.title} ({loc.level})
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="join-custom-room-btn"
              onClick={() => {
                const cleanCode = sanitizeRoomId(customRoomCode) ?? generateRoomCode();
                connectAndJoin({
                  roomId: cleanCode,
                  locationId: customLocation,
                  roomTitle: `${getLocationSpec(customLocation).shortName} (${cleanCode})`,
                });
              }}
              className="sm:col-span-3 min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
            >
              Launch Room
            </button>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE SHARED 3D ROOM (STAGE + CO-OP MODES + CHAT & ROSTER)
  // =========================================================================
  const mutedSet = new Set(mutedPlayerIds);
  const visibleChat = chatHistory.filter(
    (m) => m.kind === 'system' || !mutedSet.has(m.playerId)
  );
  const quiz = activity?.mode === 'quiz-relay' ? activity.quiz : undefined;
  const gather = activity?.mode === 'spatial-gather' ? activity.gather : undefined;
  const selfAnsweredQuiz = Boolean(quiz?.answeredPlayerIds.includes(selfPlayerId));
  const selfArrivedGather = Boolean(gather?.arrivedPlayerIds.includes(selfPlayerId));

  const setTouchVector = (x: number, z: number) => {
    touchVectorRef.current = { x, z };
  };

  return (
    <div className="space-y-4" data-testid="multiplayer-active-room">
      {/* Room Top Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {activeRoom.title}
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 tabular-nums">
                {players.length}/{activeRoom.maxCapacity} online
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                #{activeRoom.roomId}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Move: WASD / Arrows / Click ground · Space to jump · Playing as{' '}
              <strong className="text-slate-800">{guestNickname}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!editingNicknameInRoom ? (
            <button
              type="button"
              onClick={() => setEditingNicknameInRoom(true)}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              Change Name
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
                className="w-32 min-h-[34px] px-2.5 rounded-lg border border-emerald-400 text-xs font-semibold text-slate-900"
              />
              <button
                type="submit"
                className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
              >
                Save
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onOpenOutfitShop}
            className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
            Outfits
          </button>

          {!linkedAccount && (
            <button
              type="button"
              data-testid="room-save-account-btn"
              onClick={onOpenAccountSync}
              className="min-h-[36px] px-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-900 inline-flex items-center gap-1.5"
            >
              <Cloud className="w-3.5 h-3.5" />
              Save Account
            </button>
          )}

          <button
            type="button"
            data-testid="leave-room-btn"
            onClick={handleLeaveRoom}
            className="min-h-[36px] px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Leave
          </button>
        </div>
      </div>

      {/* Main Split Grid: Left 3D World & Co-op Mode (7 cols) + Right Chat/Roster (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-3">
          {/* Co-op Activity Switcher + Live Challenge Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Gamepad2 className="w-4 h-4 text-emerald-600" />
                Play Together:
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'free-roam', label: 'Free Roam' },
                    { id: 'quiz-relay', label: 'Grammar Relay' },
                    { id: 'spatial-gather', label: 'Gather Race' },
                  ] as { id: MultiplayerCoopMode; label: string }[]
                ).map((m) => {
                  const isCurrent = (activity?.mode ?? 'free-roam') === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`coop-mode-btn-${m.id}`}
                      onClick={() => sendWs({ type: 'mode:start', mode: m.id })}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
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
                className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Grammar Relay · {quiz.question.level}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                    Answered: {quiz.answeredPlayerIds.length}/{Math.max(1, players.length)}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  <InteractiveText
                    text={quiz.question.prompt}
                    track={progress.track}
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
                        className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-bold transition-colors ${
                          showOutcome && isCorrect
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : showOutcome && picked && !isCorrect
                              ? 'bg-rose-100 border-rose-300 text-rose-800'
                              : picked
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {selfAnsweredQuiz && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-700">
                    <span>{quiz.question.explanation}</span>
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'mode:start', mode: 'quiz-relay' })}
                      className="min-h-[30px] px-3 rounded-lg bg-slate-900 text-white font-bold text-[11px]"
                    >
                      Next Question
                    </button>
                  </div>
                )}
              </div>
            )}

            {gather && activity && (
              <div
                data-testid="multiplayer-gather-panel"
                className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {gather.spot.prompt}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Walk or click inside the glowing green ring! Arrived:{' '}
                    <strong>
                      {gather.arrivedPlayerIds.length}/{Math.max(1, players.length)}
                    </strong>
                    {selfArrivedGather && (
                      <span className="ml-2 text-emerald-700 font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        You arrived! (+10 Coins)
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'mode:start', mode: 'spatial-gather' })}
                  className="min-h-[32px] px-3 rounded-lg bg-slate-900 text-white text-[11px] font-bold"
                >
                  New Spot
                </button>
              </div>
            )}
          </div>

          {/* 3D Shared World Viewport */}
          <div className="relative h-[330px] sm:h-[420px] lg:h-[490px]">
            <CatMultiplayerStage
              locationId={activeRoom.locationId}
              selfPlayerId={selfPlayerId}
              selfPersona={catPersona}
              selfOutfits={equippedOutfits}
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
            />

            {connectionState === 'reconnecting' && (
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-xs font-bold text-amber-900">
                Reconnecting to room...
              </div>
            )}

            {/* Touch D-Pad for Mobile/Pointer convenience */}
            {showTouchPad && (
              <div className="absolute bottom-3 left-3 grid grid-cols-3 gap-1 bg-white/90 p-1.5 rounded-2xl border border-slate-200 shadow-md">
                <div />
                <button
                  type="button"
                  aria-label="Walk forward"
                  onPointerDown={() => setTouchVector(0, -1)}
                  onPointerUp={() => setTouchVector(0, 0)}
                  onPointerLeave={() => setTouchVector(0, 0)}
                  className="w-9 h-9 rounded-lg bg-slate-100 active:bg-emerald-200 flex items-center justify-center"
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
                  className="w-9 h-9 rounded-lg bg-slate-100 active:bg-emerald-200 flex items-center justify-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Walk backward"
                  onPointerDown={() => setTouchVector(0, 1)}
                  onPointerUp={() => setTouchVector(0, 0)}
                  onPointerLeave={() => setTouchVector(0, 0)}
                  className="w-9 h-9 rounded-lg bg-slate-100 active:bg-emerald-200 flex items-center justify-center"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Walk right"
                  onPointerDown={() => setTouchVector(1, 0)}
                  onPointerUp={() => setTouchVector(0, 0)}
                  onPointerLeave={() => setTouchVector(0, 0)}
                  className="w-9 h-9 rounded-lg bg-slate-100 active:bg-emerald-200 flex items-center justify-center"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Emote & Action Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleTriggerEmote('jump')}
                className="min-h-[34px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Jump
              </button>
              <button
                type="button"
                onClick={() => handleTriggerEmote('wave')}
                className="min-h-[34px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
              >
                <Hand className="w-3.5 h-3.5 text-emerald-600" />
                Wave
              </button>
              <button
                type="button"
                onClick={() => handleTriggerEmote('sit')}
                className="min-h-[34px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
              >
                Sit
              </button>
              <button
                type="button"
                onClick={() => handleTriggerEmote('dance')}
                className="min-h-[34px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
              >
                <Music className="w-3.5 h-3.5 text-emerald-600" />
                Dance
              </button>
              <button
                type="button"
                data-testid="multiplayer-meow-btn"
                onClick={() => handleTriggerEmote('meow')}
                className="min-h-[34px] px-3 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold text-emerald-900 inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                Meow!
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTouchPad((s) => !s)}
              className="min-h-[34px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              {showTouchPad ? 'Hide D-Pad' : 'D-Pad'}
            </button>
          </div>
        </div>

        {/* Right Column: Room Chat & Online Players Roster */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[500px] lg:h-[640px]">
          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/80">
            <button
              type="button"
              data-testid="multiplayer-tab-chat"
              onClick={() => setSideTab('chat')}
              className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                sideTab === 'chat'
                  ? 'border-emerald-500 bg-white text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Room Chat
            </button>
            <button
              type="button"
              data-testid="multiplayer-tab-players"
              onClick={() => setSideTab('players')}
              className={`min-h-[44px] text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                sideTab === 'players'
                  ? 'border-emerald-500 bg-white text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              Cats Here ({players.length})
            </button>
          </div>

          {sideTab === 'chat' ? (
            <>
              <div
                ref={chatScrollRef}
                data-testid="multiplayer-chat-feed"
                className="flex-1 overflow-y-auto p-3.5 space-y-2.5"
              >
                {visibleChat.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Say hi! Click any English word in chat to inspect its meaning.
                  </p>
                )}

                {visibleChat.map((msg) => {
                  const isSelf = msg.playerId === selfPlayerId;
                  if (msg.kind === 'system' || msg.kind === 'emote') {
                    return (
                      <div
                        key={msg.id}
                        className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5 text-center"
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

                  return (
                    <div
                      key={msg.id}
                      className={`group rounded-xl p-2.5 border ${
                        isSelf
                          ? 'bg-emerald-50/70 border-emerald-200 ml-4'
                          : 'bg-white border-slate-200 mr-4'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-bold text-slate-800">
                          {msg.nickname}
                          {isSelf && <span className="text-emerald-700 ml-1">(You)</span>}
                        </span>
                        {!isSelf && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Mute ${msg.nickname}`}
                              title="Mute player"
                              onClick={() => toggleMutePlayer(msg.playerId)}
                              className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                            >
                              <VolumeX className="w-3 h-3" />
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
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Flag className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-800 leading-relaxed break-words">
                        <InteractiveText
                          text={msg.text}
                          track={progress.track}
                          onSpeak={onSpeak}
                          onMeow={onMeow}
                        />
                      </p>
                    </div>
                  );
                })}
              </div>

              {(rateLimitNotice || reportNotice) && (
                <div className="px-3.5 py-2 bg-amber-50 border-t border-amber-200 text-[11px] font-semibold text-amber-900">
                  {rateLimitNotice ?? reportNotice}
                </div>
              )}

              <form
                onSubmit={handleSendChat}
                className="p-3 border-t border-slate-200 flex items-center gap-2 bg-slate-50"
              >
                <input
                  type="text"
                  data-testid="multiplayer-chat-input"
                  aria-label="Send room chat message"
                  maxLength={160}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Say hello in English..."
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  data-testid="multiplayer-chat-send-btn"
                  aria-label="Send chat"
                  className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div
              data-testid="multiplayer-players-list"
              className="flex-1 overflow-y-auto p-3.5 space-y-2.5"
            >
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
                    className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">{pName}</span>
                        {isSelf && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            You
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            p.catPersona === 'pink-teacher'
                              ? 'bg-pink-100 text-pink-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {p.catPersona === 'pink-teacher' ? 'Pink Teacher' : 'Classic Cat'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {pOutfits.length > 0 ? pOutfits.join(' · ') : 'Default look'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-amber-700 inline-flex items-center gap-1 tabular-nums">
                        <Trophy className="w-3.5 h-3.5" />
                        {p.score}
                      </span>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => toggleMutePlayer(p.playerId)}
                          className={`min-h-[28px] px-2 rounded-lg text-[11px] font-semibold border ${
                            isMuted
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {isMuted ? 'Unmute' : 'Mute'}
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
