import {useModerationJournal} from './useModerationJournal';
import {applyModerationState,maySendRoomEvent,isJailed,isRoomMuted} from './roomModerationClient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import type {
  ClientToServerEvent,
  MultiplayerActionState,
  MultiplayerActivityState,
  MultiplayerChatMessage,
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  PlacedWorldProp,
  ServerToClientEvent,
  SocialInteractionEvent,
} from '../types/multiplayer';
import {
  getGrandWorldTerrainHeight,
  type Vec3Town,
} from './catTownWorld';
import type {
  MeowlandFxKind,
  MeowlandItemId,
  MeowlandPlaceableId,
} from './meowlandInventoryEngine';
import {
  generateRandomGuestNickname,
  MULTIPLAYER_CLUE_TAG_SPOTS,
  MULTIPLAYER_GATHER_SPOTS,
  MULTIPLAYER_QUIZ_POOL,
  sanitizeNickname,
  sanitizeRoomId,
} from './multiplayerEngine';
import { MEOWLAND_SCAVENGER_TRINKETS } from './meowlandScavengerEngine';
import type {
  CityQuestEvalInput,
  GrandWorldQuestProgressState,
} from './grandWorldQuests';

export interface GrandWorldBubble {
  text: string;
  kind: 'chat' | 'emote' | 'system';
  expiresAt: number;
}

export interface CoopQuestBroadcastPayload {
  coopQuests: GrandWorldQuestProgressState;
  actorNickname?: string;
  newlyCompletedQuests: {
    id: string;
    title: string;
    coinReward: number;
    xpReward: number;
  }[];
  newlyCompletedSteps: string[];
}

export interface UseGrandWorldMultiplayerOptions {
  enabled: boolean;
  nickname: string;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories: boolean;
  equippedItemId?: MeowlandItemId | null;
  onAwardMultiplayerReward?: (xp: number, coins: number) => void;
  onCoopQuestUpdate?: (payload: CoopQuestBroadcastPayload) => void;
  onIncomingSocialInteract?: (interaction: SocialInteractionEvent) => void;
  onBuddyReachWaypoint?: (pos: Vec3Town) => void;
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
  { x: -10.8, y: 0, z: 13.8 }, // Harbor Market Stall
  { x: 10.6, y: 0, z: 3.4 }, // Sunny Park Tunnel
  { x: 9.8, y: 0, z: -4.4 }, // Library & Clocktower Arch
  { x: 18.2, y: getGrandWorldTerrainHeight(18.2, 26.8), z: 26.8 }, // Emerald Cove Beach
  { x: -19.5, y: 0.28, z: 41.2 }, // Ocean Pier Lighthouse
  { x: -20.2, y: getGrandWorldTerrainHeight(-20.2, -37.2), z: -37.2 }, // Pine Peaks Campfire
  { x: 21.8, y: getGrandWorldTerrainHeight(21.8, -39.8), z: -39.8 }, // Summit Overlook
];

const BUDDY_LINES = [
  'Meet me at the Cat Café & Bakery counter!',
  'Let’s race through the Sunny Park Mint Tunnel!',
  'Walk across Ocean Pier to visit Captain Sailor Cat at the Lighthouse!',
  'Climb north to the Pine Peaks Campfire or Summit Overlook!',
  'Equip a Brush or Treat and press [E] near any cat!',
];

const LOCAL_PROPS_STORAGE_KEY = 'catenglish_meowland_placed_props_v1';

function loadLocalPlacedProps(): PlacedWorldProp[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PROPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function useGrandWorldMultiplayer({
  enabled,
  nickname,
  catPersona,
  equippedOutfits,
  professorAccessories,
  equippedItemId = null,
  onAwardMultiplayerReward,
  onCoopQuestUpdate,
  onIncomingSocialInteract,
  onBuddyReachWaypoint,
}: UseGrandWorldMultiplayerOptions) {
  const [inviteRoomFromUrl] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('room');
    return param ? sanitizeRoomId(param) : null;
  });
  const [roomCodeInput, setRoomCodeInput] = useState<string>(
    () => inviteRoomFromUrl ?? generateGrandRoomCode()
  );

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'reconnecting' | 'offline-buddy'
  >('idle');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [selfPlayerId, setSelfPlayerId] = useState<string>(() => getOrCreateLocalPlayerId());
  const [serverPlayers, setServerPlayers] = useState<MultiplayerPlayerState[]>([]);
  const serverPlayersRef=useRef(serverPlayers);serverPlayersRef.current=serverPlayers;
  const moderation=useModerationJournal();
  const {receive:receiveModeration,reset:resetModeration}=moderation;
  const [placedProps, setPlacedProps] = useState<PlacedWorldProp[]>(() => loadLocalPlacedProps());
  const [coopQuests, setCoopQuests] = useState<GrandWorldQuestProgressState | null>(null);
  const [recentSocialFx, setRecentSocialFx] = useState<SocialInteractionEvent[]>([]);
  const [chatMessages, setChatMessages] = useState<MultiplayerChatMessage[]>([]);
  const [activity, setActivity] = useState<MultiplayerActivityState | null>(null);
  const [chatBubblesByPlayer, setChatBubblesByPlayer] = useState<
    Record<string, GrandWorldBubble>
  >({});

  // Optional / graceful fallback AI buddy friend when solo or offline
  const [demoBuddyActive, setDemoBuddyActive] = useState(false);
  const [demoBuddyPlayer, setDemoBuddyPlayer] = useState<MultiplayerPlayerState | null>(null);
  const [localActivity, setLocalActivity] = useState<MultiplayerActivityState | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionalLeaveRef = useRef(false);
  const targetRoomRef = useRef<string | null>(null);
  const lastMoveSentMsRef = useRef(0);
  const rewardedActivityRoundsRef = useRef<Set<string>>(new Set());
  const rewardedCoopQuestsRef = useRef<Set<string>>(new Set());
  const autoJoinedInviteRef = useRef(false);
  const buddyIdxRef = useRef(0);
  const localQuizCursorRef = useRef(0);
  const localGatherCursorRef = useRef(0);
  const localTagCursorRef = useRef(0);
  const localScavCursorRef = useRef(0);
  const buddyPosRef = useRef<Vec3Town>({ ...BUDDY_WAYPOINTS[0] });
  const fallbackNicknameRef = useRef<string>(generateRandomGuestNickname());

  const selfPlayerIdRef = useRef(selfPlayerId);
  selfPlayerIdRef.current = selfPlayerId;
  const equippedItemIdRef = useRef(equippedItemId);
  equippedItemIdRef.current = equippedItemId;
  const onAwardMultiplayerRewardRef = useRef(onAwardMultiplayerReward);
  onAwardMultiplayerRewardRef.current = onAwardMultiplayerReward;
  const onCoopQuestUpdateRef = useRef(onCoopQuestUpdate);
  onCoopQuestUpdateRef.current = onCoopQuestUpdate;
  const onIncomingSocialInteractRef = useRef(onIncomingSocialInteract);
  onIncomingSocialInteractRef.current = onIncomingSocialInteract;
  const onBuddyReachWaypointRef = useRef(onBuddyReachWaypoint);
  onBuddyReachWaypointRef.current = onBuddyReachWaypoint;

  const cleanNickname = useMemo(
    () => sanitizeNickname(nickname || fallbackNicknameRef.current),
    [nickname]
  );

  const sendWs = useCallback((event: ClientToServerEvent) => {
    const ws = wsRef.current;
    const self=serverPlayersRef.current.find(p=>p.playerId===selfPlayerIdRef.current);
    if (ws && ws.readyState === WebSocket.OPEN && maySendRoomEvent(self,event)) {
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
      receiveModeration(event);
      switch (event.type) {
        case 'moderation:state': setServerPlayers(prev=>applyModerationState(prev,event)); break;
        case 'moderation:notice':
        case 'moderation:applied':
        case 'moderation:error': break;
        case 'room:welcome': {
          setRoomError(null);
          setConnectionState('connected');
          selfPlayerIdRef.current=event.selfPlayerId;
          setSelfPlayerId(event.selfPlayerId);
          setActiveRoomId(event.room.roomId);
          setServerPlayers(event.players);
          setChatMessages(event.chatHistory);
          setActivity(event.activity);
          if (Array.isArray(event.placedProps)) {
            setPlacedProps(event.placedProps);
          }
          if (event.coopQuests) {
            setCoopQuests(event.coopQuests);
          }
          break;
        }
        case 'coop:quest_state': {
          setCoopQuests(event.coopQuests);
          const freshQuests = event.newlyCompletedQuests.filter((q) => {
            if (rewardedCoopQuestsRef.current.has(q.id)) return false;
            rewardedCoopQuestsRef.current.add(q.id);
            return true;
          });
          onCoopQuestUpdateRef.current?.({
            coopQuests: event.coopQuests,
            actorNickname: event.actorNickname,
            newlyCompletedQuests: freshQuests,
            newlyCompletedSteps: event.newlyCompletedSteps,
          });
          break;
        }
        case 'prop:placed': {
          setPlacedProps((prev) => {
            if (prev.some((p) => p.id === event.prop.id)) return prev;
            return [...prev.slice(-15), event.prop];
          });
          break;
        }
        case 'prop:removed': {
          setPlacedProps((prev) => prev.filter((p) => p.id !== event.propId));
          break;
        }
        case 'social:interacted': {
          setRecentSocialFx((prev) => [...prev.slice(-8), event.interaction]);
          pushBubble(
            event.interaction.actorId,
            `${event.interaction.actionLabel}!`,
            'emote',
            2600
          );
          if (
            event.interaction.targetId === selfPlayerIdRef.current &&
            event.interaction.actorId !== selfPlayerIdRef.current
          ) {
            pushBubble(
              selfPlayerIdRef.current,
              `Purr~ ${event.interaction.actionLabel}!`,
              'emote',
              3000
            );
            onAwardMultiplayerRewardRef.current?.(10, 5);
            onIncomingSocialInteractRef.current?.(event.interaction);
          }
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
            !rewardedActivityRoundsRef.current.has(event.activity.roundId) &&
            ((event.activity.mode === 'spatial-gather' &&
              event.activity.gather?.arrivedPlayerIds.includes(selfPlayerIdRef.current)) ||
              (event.activity.mode === 'clue-tag' &&
                event.activity.clueTag?.taggedPlayerIds.includes(selfPlayerIdRef.current)) ||
              (event.activity.mode === 'scavenger-hunt' &&
                event.activity.scavenger?.collectedByPlayerIds.includes(selfPlayerIdRef.current)) ||
              (event.activity.mode === 'quiz-relay' &&
                event.activity.quiz?.correctPlayerIds.includes(selfPlayerIdRef.current)))
          ) {
            rewardedActivityRoundsRef.current.add(event.activity.roundId);
            const isBigger =
              event.activity.mode === 'clue-tag' || event.activity.mode === 'scavenger-hunt';
            onAwardMultiplayerRewardRef.current?.(isBigger ? 25 : 20, isBigger ? 20 : 15);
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
    [onAwardMultiplayerReward, pushBubble, selfPlayerId, receiveModeration]
  );

  const connectToRoom = useCallback(
    (rawCode: string) => {
      const code = sanitizeRoomId(rawCode) ?? generateGrandRoomCode();
      setRoomCodeInput(code);
      setRoomError(null);
      resetModeration();
      setServerPlayers([]);setDemoBuddyActive(false);
      intentionalLeaveRef.current = false;
      targetRoomRef.current = code;

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      if (wsRef.current) {
        const old=wsRef.current;wsRef.current=null;
        old.onmessage=null;old.onclose=null;old.onerror=null;old.onopen=null;old.close();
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
        if(wsRef.current!==ws||intentionalLeaveRef.current)return;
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
            equippedItemId: equippedItemIdRef.current,
          } satisfies ClientToServerEvent)
        );
      };

      ws.onmessage = (evt) => {
        if(wsRef.current!==ws)return;
        try {
          const parsed = JSON.parse(String(evt.data)) as ServerToClientEvent;
          handleServerEvent(parsed);
        } catch {
          // Ignore malformed WS frame
        }
      };

      ws.onerror = () => {
        if(wsRef.current!==ws)return;
        // Fallback smoothly if server WebSocket isn't reachable
        if (!intentionalLeaveRef.current) {
          setConnectionState('offline-buddy');
          setActiveRoomId(code);
          setDemoBuddyActive(true);
        }
      };

      ws.onclose = (event) => {
        if(wsRef.current!==ws)return;
        wsRef.current=null;setServerPlayers([]);setDemoBuddyActive(false);
        if(event.code===4003||event.code===4004){
          intentionalLeaveRef.current=true;targetRoomRef.current=null;
          if(reconnectTimerRef.current!==null)window.clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current=null;setActiveRoomId(null);setActivity(null);setCoopQuests(null);setLocalActivity(null);setPlacedProps(loadLocalPlacedProps());setConnectionState('idle');setRoomError(event.code===4004?'Multiplayer account restricted. Learning access is unchanged.':'Removed from room. Automatic reconnect stopped.');return;
        }
        if (!intentionalLeaveRef.current && targetRoomRef.current) {
          setConnectionState('reconnecting');
          if (reconnectTimerRef.current !== null) {
            window.clearTimeout(reconnectTimerRef.current);
          }
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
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
      selfPlayerId,resetModeration,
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
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      sendWs({ type: 'room:leave' });
      wsRef.current.close();
      wsRef.current = null;
    }
    resetModeration();
    setActiveRoomId(null);
    setConnectionState('idle');
    setServerPlayers([]);
    setPlacedProps(loadLocalPlacedProps());
    setCoopQuests(null);
    setActivity(null);
    setLocalActivity(null);
  }, [sendWs,resetModeration]);

  // Auto-join invite ?room=... link once when Grand Open World is entered
  useEffect(() => {
    if (enabled && inviteRoomFromUrl && !autoJoinedInviteRef.current && !activeRoomId) {
      autoJoinedInviteRef.current = true;
      connectToRoom(inviteRoomFromUrl);
    }
  }, [activeRoomId, connectToRoom, enabled, inviteRoomFromUrl]);

  // Close socket automatically when leaving Grand Open World
  useEffect(() => {
    if (!enabled && (wsRef.current || activeRoomId)) {
      leaveFriendRoom();
    }
  }, [activeRoomId, enabled, leaveFriendRoom]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  // Persist solo local placed props when not connected to a live room
  useEffect(() => {
    if ((activeRoomId&&connectionState!=='offline-buddy')||connectionState === 'connected' || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LOCAL_PROPS_STORAGE_KEY, JSON.stringify(placedProps.slice(-12)));
    } catch {
      // ignore storage errors
    }
  }, [activeRoomId,connectionState, placedProps]);

  // Expire floating chat bubbles & 3D social interaction bursts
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
      setRecentSocialFx((prev) => {
        const filtered = prev.filter((fx) => now - fx.createdAt < 2400);
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 800);
    return () => window.clearInterval(timer);
  }, []);

  // Sync local persona/outfit/held-item changes to WebSocket
  useEffect(() => {
    if (connectionState !== 'connected') return;
    sendWs({
      type: 'player:appearance',
      nickname: cleanNickname,
      catPersona,
      equippedOutfits,
      professorAccessories,
      equippedItemId,
    });
  }, [
    catPersona,
    cleanNickname,
    connectionState,
    equippedItemId,
    equippedOutfits,
    professorAccessories,
    sendWs,
  ]);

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
    pushBubble(buddyId, 'Meow! Let’s explore all seven biomes together!', 'chat', 4200);

    const activeLocalTarget: Vec3Town | null =
      localActivity?.mode === 'clue-tag' && localActivity.clueTag
        ? localActivity.clueTag.targetPos
        : localActivity?.mode === 'spatial-gather' && localActivity.gather
          ? localActivity.gather.spot.targetPos
          : null;

    if (localActivity?.mode === 'clue-tag' && localActivity.clueTag) {
      // Place MochiFriend at the hiding landmark right away so Clue Tag is immediately playable
      buddyPosRef.current = { ...localActivity.clueTag.targetPos };
      setDemoBuddyPlayer((prev) =>
        prev
          ? {
              ...prev,
              pos: { ...localActivity.clueTag!.targetPos },
              action: 'wave',
            }
          : prev
      );
      pushBubble(buddyId, 'Find me using the English spatial clue!', 'chat', 4200);
    }

    let lineCounter = 0;
    const timer = window.setInterval(() => {
      const target =
        activeLocalTarget ??
        BUDDY_WAYPOINTS[buddyIdxRef.current % BUDDY_WAYPOINTS.length];

      const cur = buddyPosRef.current;
      const dx = target.x - cur.x;
      const dz = target.z - cur.z;
      const dist = Math.hypot(dx, dz);

      let nextAction: MultiplayerActionState = 'walk';
      let yaw = Math.atan2(dx, dz);

      if (dist < 0.65) {
        if (!activeLocalTarget) {
          buddyIdxRef.current = (buddyIdxRef.current + 1) % BUDDY_WAYPOINTS.length;
        }
        nextAction = 'wave';
        yaw = 0;
        if (lineCounter % 12 === 0) {
          onBuddyReachWaypointRef.current?.({ ...cur });
        }
        if (lineCounter % 22 === 0) {
          const line =
            localActivity?.mode === 'clue-tag'
              ? 'Over here! Follow the English clue to tag me!'
              : BUDDY_LINES[(lineCounter / 22) % BUDDY_LINES.length | 0];
          pushBubble(buddyId, line, 'chat', 4200);
        }
      } else {
        const step = Math.min(dist, 0.55);
        cur.x = Number((cur.x + (dx / dist) * step).toFixed(2));
        cur.z = Number((cur.z + (dz / dist) * step).toFixed(2));
        cur.y =
          Math.abs(cur.x - -19.5) <= 1.8 && cur.z >= 18.0 && cur.z <= 45.6
            ? cur.z >= 41.2
              ? 0.28
              : 0.24
            : getGrandWorldTerrainHeight(cur.x, cur.z);
      }
      lineCounter += 1;

      setDemoBuddyPlayer((prev) =>
        prev
          ? {
              ...prev,
              pos: { x: cur.x, y: cur.y, z: cur.z },
              yaw,
              action: nextAction,
            }
          : prev
      );
    }, 220);

    return () => window.clearInterval(timer);
  }, [demoBuddyActive, enabled, localActivity, pushBubble]);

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

  const activeMiniGame = useMemo(() => {
    const raw = connectionState === 'connected' ? activity : localActivity;
    if (!raw || raw.mode === 'free-roam' || raw.mode === 'speaking-club') return null;
    return raw;
  }, [activity, connectionState, localActivity]);

  const startMiniGame = useCallback(
    (mode: 'spatial-gather' | 'quiz-relay' | 'clue-tag' | 'scavenger-hunt') => {
      if (connectionState === 'connected') {
        sendWs({ type: 'mode:start', mode });
        return;
      }
      const now = Date.now();
      if (mode === 'quiz-relay') {
        const q = MULTIPLAYER_QUIZ_POOL[localQuizCursorRef.current % MULTIPLAYER_QUIZ_POOL.length];
        localQuizCursorRef.current += 1;
        setLocalActivity((prev) => ({
          mode: 'quiz-relay',
          roundId: `local_quiz_${now}_${localQuizCursorRef.current}`,
          startedAt: now,
          endsAt: now + 22_000,
          roundIndex: prev?.mode === 'quiz-relay' ? (prev.roundIndex % 3) + 1 : 1,
          totalRounds: 3,
          quiz: {
            question: q,
            answeredPlayerIds: [],
            correctPlayerIds: [],
            revealed: false,
          },
        }));
      } else if (mode === 'clue-tag') {
        const spot = MULTIPLAYER_CLUE_TAG_SPOTS[localTagCursorRef.current % MULTIPLAYER_CLUE_TAG_SPOTS.length];
        localTagCursorRef.current += 1;
        setLocalActivity((prev) => ({
          mode: 'clue-tag',
          roundId: `local_tag_${now}_${localTagCursorRef.current}`,
          startedAt: now,
          endsAt: now + 75_000,
          roundIndex: prev?.mode === 'clue-tag' ? (prev.roundIndex % 3) + 1 : 1,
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
        }));
      } else if (mode === 'scavenger-hunt') {
        const trinket =
          MEOWLAND_SCAVENGER_TRINKETS[localScavCursorRef.current % MEOWLAND_SCAVENGER_TRINKETS.length];
        localScavCursorRef.current += 1;
        setLocalActivity((prev) => ({
          mode: 'scavenger-hunt',
          roundId: `local_scav_${now}_${localScavCursorRef.current}`,
          startedAt: now,
          endsAt: now + 90_000,
          roundIndex: prev?.mode === 'scavenger-hunt' ? (prev.roundIndex % 3) + 1 : 1,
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
        }));
      } else {
        const spots = MULTIPLAYER_GATHER_SPOTS['grand-world'];
        const spot = spots[localGatherCursorRef.current % spots.length];
        localGatherCursorRef.current += 1;
        setLocalActivity({
          mode: 'spatial-gather',
          roundId: `local_gather_${now}_${localGatherCursorRef.current}`,
          startedAt: now,
          endsAt: now + 25_000,
          roundIndex: 1,
          totalRounds: 1,
          gather: {
            spot,
            arrivedPlayerIds: [],
            completed: false,
          },
        });
      }
    },
    [connectionState, sendWs]
  );

  const stopMiniGame = useCallback(() => {
    if (connectionState === 'connected') {
      sendWs({ type: 'mode:start', mode: 'free-roam' });
    } else {
      setLocalActivity(null);
    }
  }, [connectionState, sendWs]);

  const startGatherChallenge = useCallback(() => {
    startMiniGame('spatial-gather');
  }, [startMiniGame]);

  const submitQuizAnswer = useCallback(
    (option: string) => {
      if (!activeMiniGame || activeMiniGame.mode !== 'quiz-relay' || !activeMiniGame.quiz) {
        return;
      }
      if (activeMiniGame.quiz.answeredPlayerIds.includes(selfPlayerId)) return;
      if (connectionState === 'connected') {
        sendWs({
          type: 'mode:answer',
          roundId: activeMiniGame.roundId,
          option,
        });
      } else {
        const isCorrect = option === activeMiniGame.quiz.question.correctAnswer;
        setLocalActivity((prev) => {
          if (!prev || prev.mode !== 'quiz-relay' || !prev.quiz) return prev;
          return {
            ...prev,
            quiz: {
              ...prev.quiz,
              answeredPlayerIds: [selfPlayerId],
              correctPlayerIds: isCorrect ? [selfPlayerId] : [],
              revealed: true,
            },
          };
        });
        if (isCorrect) {
          onAwardMultiplayerReward?.(15, 10);
          if (demoBuddyActive) {
            pushBubble('gw_demo_buddy', 'Spot-on English! +10 Coins!', 'chat', 3600);
          }
        }
      }
    },
    [activeMiniGame, connectionState, demoBuddyActive, onAwardMultiplayerReward, pushBubble, selfPlayerId, sendWs]
  );

  const reportScavengerCollect = useCallback(
    (trinketId: string) => {
      if (!activeMiniGame || activeMiniGame.mode !== 'scavenger-hunt' || !activeMiniGame.scavenger) {
        return;
      }
      if (activeMiniGame.scavenger.trinketId !== trinketId) return;
      if (activeMiniGame.scavenger.collectedByPlayerIds.includes(selfPlayerId)) return;

      if (connectionState === 'connected') {
        sendWs({
          type: 'mode:collect_trinket',
          roundId: activeMiniGame.roundId,
          trinketId,
        });
      } else {
        setLocalActivity((prev) => {
          if (!prev || prev.mode !== 'scavenger-hunt' || !prev.scavenger) return prev;
          return {
            ...prev,
            scavenger: {
              ...prev.scavenger,
              collectedByPlayerIds: [selfPlayerId],
              completed: true,
            },
          };
        });
      }
    },
    [activeMiniGame, connectionState, selfPlayerId, sendWs]
  );

  const reportGatherReached = useCallback(
    (pos: Vec3Town) => {
      if (!activeMiniGame) return;
      if (connectionState === 'connected') {
        if (activeMiniGame.mode === 'spatial-gather' || activeMiniGame.mode === 'clue-tag') {
          sendWs({
            type: 'mode:reach_target',
            roundId: activeMiniGame.roundId,
            pos,
          });
        }
        return;
      }

      if (activeMiniGame.mode === 'spatial-gather' && activeMiniGame.gather) {
        if (activeMiniGame.gather.arrivedPlayerIds.includes(selfPlayerId)) return;
        setLocalActivity((prev) => {
          if (!prev || prev.mode !== 'spatial-gather' || !prev.gather) return prev;
          return {
            ...prev,
            gather: {
              ...prev.gather,
              arrivedPlayerIds: [selfPlayerId],
              completed: true,
            },
          };
        });
        onAwardMultiplayerReward?.(20, 15);
        if (demoBuddyActive) {
          pushBubble('gw_demo_buddy', 'We reached the meetup spot! +15 Coins!', 'chat', 4200);
        }
      } else if (activeMiniGame.mode === 'clue-tag' && activeMiniGame.clueTag) {
        if (activeMiniGame.clueTag.taggedPlayerIds.includes(selfPlayerId)) return;
        setLocalActivity((prev) => {
          if (!prev || prev.mode !== 'clue-tag' || !prev.clueTag) return prev;
          return {
            ...prev,
            clueTag: {
              ...prev.clueTag,
              taggedPlayerIds: [selfPlayerId],
              completed: true,
            },
          };
        });
        onAwardMultiplayerReward?.(25, 20);
        if (demoBuddyActive) {
          pushBubble('gw_demo_buddy', 'Tag! You solved the English clue! +20 Coins!', 'chat', 4200);
        }
      }
    },
    [
      activeMiniGame,
      connectionState,
      demoBuddyActive,
      onAwardMultiplayerReward,
      pushBubble,
      selfPlayerId,
      sendWs,
    ]
  );

  const activeGatherSpot: MultiplayerGatherSpot | null = useMemo(() => {
    if (!activeMiniGame) return null;
    if (activeMiniGame.mode === 'spatial-gather' && activeMiniGame.gather) {
      return activeMiniGame.gather.spot;
    }
    if (activeMiniGame.mode === 'clue-tag' && activeMiniGame.clueTag) {
      return {
        id: activeMiniGame.clueTag.spotId,
        locationId: 'grand-world',
        title: activeMiniGame.clueTag.title,
        prompt: activeMiniGame.clueTag.clue,
        targetPos: activeMiniGame.clueTag.targetPos,
        radius: activeMiniGame.clueTag.radius,
      };
    }
    return null;
  }, [activeMiniGame]);

  const gatherArrived = useMemo(() => {
    if (!activeMiniGame) return false;
    if (activeMiniGame.mode === 'spatial-gather' && activeMiniGame.gather) {
      return activeMiniGame.gather.arrivedPlayerIds.includes(selfPlayerId);
    }
    if (activeMiniGame.mode === 'clue-tag' && activeMiniGame.clueTag) {
      return activeMiniGame.clueTag.taggedPlayerIds.includes(selfPlayerId);
    }
    return false;
  }, [activeMiniGame, selfPlayerId]);

  const placeWorldProp = useCallback(
    (propType: MeowlandPlaceableId, pos: Vec3Town, yaw: number, customText?: string) => {
      if (connectionState === 'connected') {
        sendWs({
          type: 'prop:place',
          propType,
          pos,
          yaw,
          customText,
        });
      } else {
        const localProp: PlacedWorldProp = {
          id: `local_prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          ownerId: selfPlayerId,
          ownerNickname: cleanNickname,
          propType,
          pos,
          yaw,
          customText,
          placedAt: Date.now(),
        };
        setPlacedProps((prev) => [...prev.slice(-11), localProp]);
      }
    },
    [cleanNickname, connectionState, selfPlayerId, sendWs]
  );

  const removeWorldProp = useCallback(
    (propId: string) => {
      if (connectionState === 'connected') {
        sendWs({ type: 'prop:remove', propId });
      } else {
        setPlacedProps((prev) => prev.filter((p) => p.id !== propId));
      }
    },
    [connectionState, sendWs]
  );

  const sendSocialInteract = useCallback(
    (params: {
      targetId: string;
      targetName: string;
      itemId: MeowlandItemId | null;
      actionLabel: string;
      verb: string;
      fxKind: MeowlandFxKind;
      pos: Vec3Town;
    }) => {
      if (connectionState === 'connected') {
        sendWs({
          type: 'social:interact',
          ...params,
        });
      } else {
        const localFx: SocialInteractionEvent = {
          id: `soc_local_${Date.now().toString(36)}`,
          actorId: selfPlayerId,
          actorName: cleanNickname,
          ...params,
          createdAt: Date.now(),
        };
        setRecentSocialFx((prev) => [...prev.slice(-8), localFx]);
        pushBubble(selfPlayerId, `${params.actionLabel}!`, 'emote', 2500);
        if (demoBuddyActive && params.targetId === 'gw_demo_buddy') {
          setDemoBuddyPlayer((prev) =>
            prev ? { ...prev, action: 'wave', emoteUntilMs: Date.now() + 2000 } : prev
          );
          pushBubble('gw_demo_buddy', `Purr~ Thanks for "${params.verb}"!`, 'chat', 3200);
        }
      }
    },
    [cleanNickname, connectionState, demoBuddyActive, pushBubble, selfPlayerId, sendWs]
  );

  const reportCoopQuestAction = useCallback(
    (action: CityQuestEvalInput) => {
      if (connectionState !== 'connected') return;
      sendWs({ type: 'quest:coop_action', action });
    },
    [connectionState, sendWs]
  );

  return {
    inviteRoomFromUrl,
    roomCodeInput,
    setRoomCodeInput,
    activeRoomId,
    connectionState,
    roomError,
    selfPlayerId,
    remotePlayers,
    serverPlayers,
    selfServerPlayer:connectionState==='connected'?serverPlayers.find(p=>p.playerId===selfPlayerId):undefined,
    moderation,sendModeration:sendWs,
    placedProps,
    coopQuests,
    recentSocialFx,
    chatMessages,
    chatBubblesByPlayer,
    activeGatherSpot,
    gatherArrived,
    activeMiniGame,
    demoBuddyActive,
    setDemoBuddyActive,
    createFriendRoom,
    joinFriendRoom,
    leaveFriendRoom,
    sendMove,
    sendChat,
    sendEmote,
    placeWorldProp,
    removeWorldProp,
    sendSocialInteract,
    reportCoopQuestAction,
    startMiniGame,
    stopMiniGame,
    submitQuizAnswer,
    reportScavengerCollect,
    startGatherChallenge,
    reportGatherReached,
  };
}
