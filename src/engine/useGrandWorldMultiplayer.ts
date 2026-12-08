import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import type {
  ClientToServerEvent,
  MultiplayerActionState,
  MultiplayerActivityState,
  MultiplayerChatMessage,
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  ServerToClientEvent,
} from '../types/multiplayer';
import type { Vec3Town } from './catTownWorld';
import {
  generateRandomGuestNickname,
  MULTIPLAYER_GATHER_SPOTS,
  sanitizeNickname,
  sanitizeRoomId,
} from './multiplayerEngine';

export interface GrandWorldBubble {
  text: string;
  kind: 'chat' | 'emote' | 'system';
  expiresAt: number;
}

export interface UseGrandWorldMultiplayerOptions {
  enabled: boolean;
  nickname: string;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories: boolean;
  onAwardMultiplayerReward?: (xp: number, coins: number) => void;
}

function generateGrandRoomCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = 'gw-';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function getOrCreateLocalPlayerId(): string {
  if (typeof window === 'undefined') return 'plyr_gw_local';
  try {
    const key = 'catenglish_gw_player_id';
    const existing = window.sessionStorage.getItem(key);
    if (existing && existing.length >= 6) return existing;
    const generated = `plyr_gw_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return `plyr_gw_${Math.random().toString(36).slice(2, 10)}`;
  }
}

const BUDDY_WAYPOINTS: Vec3Town[] = [
  { x: 2.2, y: 0, z: 2.5 }, // Fountain Plaza
  { x: -10.8, y: 0, z: -4.2 }, // Cat Cafe Counter
  { x: -12.6, y: 0, z: 1.8 }, // Cafe Terrace
  { x: 0.4, y: 0, z: 2.8 }, // Plaza Bridge
  { x: 10.6, y: 0, z: 3.4 }, // Sunny Park Tunnel
  { x: 9.8, y: 0, z: -4.4 }, // Roman Arch Promenade
];

const BUDDY_LINES = [
  'Meet me at the Cat Café Espresso Counter!',
  'Let’s race through the Sunny Park Mint Tunnel!',
  'Can you jump onto the Roman stone plinth?',
  'Check out the fountain plaza from all four sides!',
  'Try saying: "Walk through the arch, then jump onto the plinth"!',
];

export function useGrandWorldMultiplayer({
  enabled,
  nickname,
  catPersona,
  equippedOutfits,
  professorAccessories,
  onAwardMultiplayerReward,
}: UseGrandWorldMultiplayerOptions) {
  const [roomCodeInput, setRoomCodeInput] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('room');
      const sanitized = param ? sanitizeRoomId(param) : null;
      if (sanitized) return sanitized;
    }
    return generateGrandRoomCode();
  });

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'reconnecting' | 'offline-buddy'
  >('idle');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [selfPlayerId, setSelfPlayerId] = useState<string>(() => getOrCreateLocalPlayerId());
  const [serverPlayers, setServerPlayers] = useState<MultiplayerPlayerState[]>([]);
  const [chatMessages, setChatMessages] = useState<MultiplayerChatMessage[]>([]);
  const [activity, setActivity] = useState<MultiplayerActivityState | null>(null);
  const [chatBubblesByPlayer, setChatBubblesByPlayer] = useState<
    Record<string, GrandWorldBubble>
  >({});

  // Optional / graceful fallback AI buddy friend when solo or offline
  const [demoBuddyActive, setDemoBuddyActive] = useState(false);
  const [demoBuddyPlayer, setDemoBuddyPlayer] = useState<MultiplayerPlayerState | null>(null);
  const [localGatherSpotIndex, setLocalGatherSpotIndex] = useState<number | null>(null);
  const [localGatherArrived, setLocalGatherArrived] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const intentionalLeaveRef = useRef(false);
  const targetRoomRef = useRef<string | null>(null);
  const lastMoveSentMsRef = useRef(0);
  const rewardedGatherRoundsRef = useRef<Set<string>>(new Set());
  const buddyIdxRef = useRef(0);
  const buddyPosRef = useRef<Vec3Town>({ ...BUDDY_WAYPOINTS[0] });
  const fallbackNicknameRef = useRef<string>(generateRandomGuestNickname());

  const cleanNickname = useMemo(
    () => sanitizeNickname(nickname || fallbackNicknameRef.current),
    [nickname]
  );

  const sendWs = useCallback((event: ClientToServerEvent) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
      return true;
    }
    return false;
  }, []);

  const pushBubble = useCallback(
    (playerId: string, text: string, kind: GrandWorldBubble['kind'], durationMs = 4200) => {
      setChatBubblesByPlayer((prev) => ({
        ...prev,
        [playerId]: {
          text,
          kind,
          expiresAt: Date.now() + durationMs,
        },
      }));
    },
    []
  );

  const handleServerEvent = useCallback(
    (event: ServerToClientEvent) => {
      switch (event.type) {
        case 'room:welcome': {
          setRoomError(null);
          setConnectionState('connected');
          setSelfPlayerId(event.selfPlayerId);
          setActiveRoomId(event.room.roomId);
          setServerPlayers(event.players);
          setChatMessages(event.chatHistory);
          setActivity(event.activity);
          break;
        }
        case 'player:joined': {
          setServerPlayers((prev) => {
            const exists = prev.some((p) => p.playerId === event.player.playerId);
            return exists
              ? prev.map((p) => (p.playerId === event.player.playerId ? event.player : p))
              : [...prev, event.player];
          });
          break;
        }
        case 'player:left': {
          setServerPlayers((prev) => prev.filter((p) => p.playerId !== event.playerId));
          break;
        }
        case 'player:moved': {
          setServerPlayers((prev) =>
            prev.map((p) =>
              p.playerId === event.playerId
                ? { ...p, pos: event.pos, yaw: event.yaw, action: event.action }
                : p
            )
          );
          break;
        }
        case 'player:updated': {
          setServerPlayers((prev) =>
            prev.map((p) => (p.playerId === event.player.playerId ? event.player : p))
          );
          break;
        }
        case 'player:emoted': {
          setServerPlayers((prev) =>
            prev.map((p) =>
              p.playerId === event.playerId
                ? { ...p, action: event.emote, emoteUntilMs: event.emoteUntilMs }
                : p
            )
          );
          pushBubble(event.playerId, `*${event.emote}*`, 'emote', 2400);
          break;
        }
        case 'chat:message': {
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === event.message.id)) return prev;
            return [...prev, event.message].slice(-50);
          });
          if (event.message.kind === 'chat') {
            pushBubble(event.message.playerId, event.message.text, 'chat', 4400);
          }
          break;
        }
        case 'activity:state': {
          setActivity(event.activity);
          setServerPlayers(event.players);
          if (
            event.activity.mode === 'spatial-gather' &&
            event.activity.gather?.completed &&
            !rewardedGatherRoundsRef.current.has(event.activity.roundId) &&
            event.activity.gather.arrivedPlayerIds.includes(selfPlayerId)
          ) {
            rewardedGatherRoundsRef.current.add(event.activity.roundId);
            onAwardMultiplayerReward?.(25, 15);
          }
          break;
        }
        case 'room:error': {
          setRoomError(event.message);
          setConnectionState('idle');
          break;
        }
        default:
          break;
      }
    },
    [onAwardMultiplayerReward, pushBubble, selfPlayerId]
  );

  const connectToRoom = useCallback(
    (rawCode: string) => {
      const code = sanitizeRoomId(rawCode) ?? generateGrandRoomCode();
      setRoomCodeInput(code);
      setRoomError(null);
      intentionalLeaveRef.current = false;
      targetRoomRef.current = code;

      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      if (typeof window === 'undefined' || typeof WebSocket === 'undefined') {
        setConnectionState('offline-buddy');
        setActiveRoomId(code);
        setDemoBuddyActive(true);
        return;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/multiplayer`;
      setConnectionState('connecting');

      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch {
        setConnectionState('offline-buddy');
        setActiveRoomId(code);
        setDemoBuddyActive(true);
        return;
      }
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomId: code,
            locationId: 'grand-world',
            roomTitle: 'Grand Open World · Friends',
            playerId: selfPlayerId,
            nickname: cleanNickname,
            catPersona,
            equippedOutfits,
            professorAccessories,
          } satisfies ClientToServerEvent)
        );
      };

      ws.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data)) as ServerToClientEvent;
          handleServerEvent(parsed);
        } catch {
          // Ignore malformed WS frame
        }
      };

      ws.onerror = () => {
        // Fallback smoothly if server WebSocket isn't reachable
        if (!intentionalLeaveRef.current) {
          setConnectionState('offline-buddy');
          setActiveRoomId(code);
          setDemoBuddyActive(true);
        }
      };

      ws.onclose = () => {
        if (!intentionalLeaveRef.current && targetRoomRef.current) {
          setConnectionState('reconnecting');
          window.setTimeout(() => {
            if (!intentionalLeaveRef.current && targetRoomRef.current) {
              connectToRoom(targetRoomRef.current);
            }
          }, 2200);
        } else {
          setConnectionState('idle');
        }
      };
    },
    [
      catPersona,
      cleanNickname,
      equippedOutfits,
      handleServerEvent,
      professorAccessories,
      selfPlayerId,
    ]
  );

  const createFriendRoom = useCallback(() => {
    const code = generateGrandRoomCode();
    connectToRoom(code);
    return code;
  }, [connectToRoom]);

  const joinFriendRoom = useCallback(
    (code?: string) => {
      connectToRoom(code ?? roomCodeInput);
    },
    [connectToRoom, roomCodeInput]
  );

  const leaveFriendRoom = useCallback(() => {
    intentionalLeaveRef.current = true;
    targetRoomRef.current = null;
    if (wsRef.current) {
      sendWs({ type: 'room:leave' });
      wsRef.current.close();
      wsRef.current = null;
    }
    setActiveRoomId(null);
    setConnectionState('idle');
    setServerPlayers([]);
    setActivity(null);
    setLocalGatherSpotIndex(null);
    setLocalGatherArrived(false);
  }, [sendWs]);

  // Close socket automatically when leaving Grand Open World
  useEffect(() => {
    if (!enabled && (wsRef.current || activeRoomId)) {
      leaveFriendRoom();
    }
  }, [activeRoomId, enabled, leaveFriendRoom]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  // Expire floating chat bubbles
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setChatBubblesByPlayer((prev) => {
        let changed = false;
        const next: Record<string, GrandWorldBubble> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v.expiresAt > now) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync local persona/outfit changes to WebSocket
  useEffect(() => {
    if (connectionState !== 'connected') return;
    sendWs({
      type: 'player:appearance',
      nickname: cleanNickname,
      catPersona,
      equippedOutfits,
      professorAccessories,
    });
  }, [catPersona, cleanNickname, connectionState, equippedOutfits, professorAccessories, sendWs]);

  // Simulated Friend Buddy movement loop when toggled on (or offline fallback)
  useEffect(() => {
    if (!enabled || !demoBuddyActive) {
      setDemoBuddyPlayer(null);
      return;
    }

    const buddyId = 'gw_demo_buddy';
    setDemoBuddyPlayer({
      playerId: buddyId,
      nickname: 'MochiFriend',
      tagSuffix: 'CATS',
      catPersona: 'pink-teacher',
      equippedOutfits: ['mint-scarf'],
      professorAccessories: false,
      pos: { ...buddyPosRef.current },
      yaw: 0,
      action: 'walk',
      emoteUntilMs: 0,
      score: 120,
      joinedAt: Date.now(),
    });
    pushBubble(buddyId, 'Meow! Let’s explore the four city districts together!', 'chat', 4200);

    let lineCounter = 0;
    const timer = window.setInterval(() => {
      const spots = MULTIPLAYER_GATHER_SPOTS['grand-world'];
      const target =
        localGatherSpotIndex !== null && spots[localGatherSpotIndex]
          ? spots[localGatherSpotIndex].targetPos
          : BUDDY_WAYPOINTS[buddyIdxRef.current % BUDDY_WAYPOINTS.length];

      const cur = buddyPosRef.current;
      const dx = target.x - cur.x;
      const dz = target.z - cur.z;
      const dist = Math.hypot(dx, dz);

      let nextAction: MultiplayerActionState = 'walk';
      let yaw = Math.atan2(dx, dz);

      if (dist < 0.65) {
        if (localGatherSpotIndex === null) {
          buddyIdxRef.current = (buddyIdxRef.current + 1) % BUDDY_WAYPOINTS.length;
        }
        nextAction = 'wave';
        yaw = 0;
        if (lineCounter % 22 === 0) {
          const line = BUDDY_LINES[(lineCounter / 22) % BUDDY_LINES.length | 0];
          pushBubble(buddyId, line, 'chat', 4200);
        }
      } else {
        const step = Math.min(dist, 0.55);
        cur.x = Number((cur.x + (dx / dist) * step).toFixed(2));
        cur.z = Number((cur.z + (dz / dist) * step).toFixed(2));
      }
      lineCounter += 1;

      setDemoBuddyPlayer((prev) =>
        prev
          ? {
              ...prev,
              pos: { x: cur.x, y: 0, z: cur.z },
              yaw,
              action: nextAction,
            }
          : prev
      );
    }, 220);

    return () => window.clearInterval(timer);
  }, [demoBuddyActive, enabled, localGatherSpotIndex, pushBubble]);

  const remotePlayers = useMemo(() => {
    const others = serverPlayers.filter((p) => p.playerId !== selfPlayerId);
    if (demoBuddyActive && demoBuddyPlayer) {
      return [...others, demoBuddyPlayer];
    }
    return others;
  }, [demoBuddyActive, demoBuddyPlayer, selfPlayerId, serverPlayers]);

  const sendMove = useCallback(
    (pos: Vec3Town, yaw: number, action: MultiplayerActionState) => {
      if (connectionState !== 'connected') return;
      const now = performance.now();
      if (now - lastMoveSentMsRef.current < 58 && action !== 'idle') return;
      lastMoveSentMsRef.current = now;
      sendWs({ type: 'player:move', pos, yaw, action });
    },
    [connectionState, sendWs]
  );

  const sendChat = useCallback(
    (rawText: string) => {
      const clean = rawText.trim();
      if (!clean) return;
      if (connectionState === 'connected') {
        sendWs({ type: 'chat:send', text: clean });
      } else {
        const selfMsg: MultiplayerChatMessage = {
          id: `gw_chat_${Date.now()}`,
          roomId: activeRoomId ?? 'local',
          playerId: selfPlayerId,
          nickname: cleanNickname,
          tagSuffix: 'YOU',
          catPersona,
          text: clean,
          kind: 'chat',
          createdAt: Date.now(),
        };
        setChatMessages((prev) => [...prev.slice(-40), selfMsg]);
        pushBubble(selfPlayerId, clean, 'chat', 4000);
        if (demoBuddyActive) {
          window.setTimeout(() => {
            const reply = 'Purr-fect! Let’s check out the next landmark together!';
            setChatMessages((prev) => [
              ...prev.slice(-40),
              {
                id: `gw_buddy_${Date.now()}`,
                roomId: activeRoomId ?? 'local',
                playerId: 'gw_demo_buddy',
                nickname: 'MochiFriend',
                tagSuffix: 'CATS',
                catPersona: 'pink-teacher',
                text: reply,
                kind: 'chat',
                createdAt: Date.now(),
              },
            ]);
            pushBubble('gw_demo_buddy', reply, 'chat', 4000);
          }, 420);
        }
      }
    },
    [
      activeRoomId,
      catPersona,
      cleanNickname,
      connectionState,
      demoBuddyActive,
      pushBubble,
      selfPlayerId,
      sendWs,
    ]
  );

  const sendEmote = useCallback(
    (emote: MultiplayerActionState) => {
      if (connectionState === 'connected') {
        sendWs({ type: 'player:emote', emote });
      } else {
        pushBubble(selfPlayerId, `*${emote}*`, 'emote', 2500);
        if (demoBuddyActive) {
          setDemoBuddyPlayer((prev) =>
            prev ? { ...prev, action: emote, emoteUntilMs: Date.now() + 2000 } : prev
          );
          pushBubble('gw_demo_buddy', `*${emote} back!*`, 'emote', 2500);
        }
      }
    },
    [connectionState, demoBuddyActive, pushBubble, selfPlayerId, sendWs]
  );

  const startGatherChallenge = useCallback(() => {
    if (connectionState === 'connected') {
      sendWs({ type: 'mode:start', mode: 'spatial-gather' });
    } else {
      const spots = MULTIPLAYER_GATHER_SPOTS['grand-world'];
      setLocalGatherSpotIndex((prev) => (prev === null ? 0 : (prev + 1) % spots.length));
      setLocalGatherArrived(false);
    }
  }, [connectionState, sendWs]);

  const reportGatherReached = useCallback(
    (pos: Vec3Town) => {
      if (connectionState === 'connected' && activity?.mode === 'spatial-gather') {
        sendWs({
          type: 'mode:reach_target',
          roundId: activity.roundId,
          pos,
        });
      } else if (localGatherSpotIndex !== null && !localGatherArrived) {
        setLocalGatherArrived(true);
        onAwardMultiplayerReward?.(20, 15);
        if (demoBuddyActive) {
          pushBubble('gw_demo_buddy', 'We reached the district meetup spot! +15 Coins!', 'chat', 4200);
        }
      }
    },
    [
      activity?.mode,
      activity?.roundId,
      connectionState,
      demoBuddyActive,
      localGatherArrived,
      localGatherSpotIndex,
      onAwardMultiplayerReward,
      pushBubble,
      sendWs,
    ]
  );

  const activeGatherSpot: MultiplayerGatherSpot | null = useMemo(() => {
    if (connectionState === 'connected' && activity?.mode === 'spatial-gather' && activity.gather) {
      return activity.gather.spot;
    }
    if (localGatherSpotIndex !== null) {
      return MULTIPLAYER_GATHER_SPOTS['grand-world'][localGatherSpotIndex] ?? null;
    }
    return null;
  }, [activity, connectionState, localGatherSpotIndex]);

  const gatherArrived = useMemo(() => {
    if (connectionState === 'connected' && activity?.mode === 'spatial-gather' && activity.gather) {
      return activity.gather.arrivedPlayerIds.includes(selfPlayerId);
    }
    return localGatherArrived;
  }, [activity, connectionState, localGatherArrived, selfPlayerId]);

  return {
    roomCodeInput,
    setRoomCodeInput,
    activeRoomId,
    connectionState,
    roomError,
    selfPlayerId,
    remotePlayers,
    chatMessages,
    chatBubblesByPlayer,
    activeGatherSpot,
    gatherArrived,
    demoBuddyActive,
    setDemoBuddyActive,
    createFriendRoom,
    joinFriendRoom,
    leaveFriendRoom,
    sendMove,
    sendChat,
    sendEmote,
    startGatherChallenge,
    reportGatherReached,
  };
}
