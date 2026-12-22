import type {
  MultiplayerActionState,
  MultiplayerChatMessage,
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  MultiplayerQuizQuestion,
  MultiplayerRoomSummary,
} from '../types/multiplayer.ts';
import {
  getGrandWorldTerrainHeight,
  type GrandWorldDistrictId,
  type TownLocationId,
  type Vec3Town,
} from './catTownWorld.ts';
import { SPEAKING_CLUB_ROOMS } from './speakingClubCatalog.ts';

export const MAX_ROOM_CAPACITY = 12;
export const MAX_NICKNAME_LENGTH = 18;
export const MIN_NICKNAME_LENGTH = 2;
export const MAX_CHAT_LENGTH = 180;
export const CHAT_MIN_INTERVAL_MS = 700;
export const CHAT_BURST_WINDOW_MS = 6000;
export const CHAT_BURST_MAX_MESSAGES = 4;
export const MOVE_MIN_INTERVAL_MS = 32;

const GUEST_PREFIXES = [
  'Mint',
  'Mochi',
  'Pixel',
  'Sunny',
  'Luna',
  'Cosmo',
  'Velvet',
  'Biscuit',
  'Ginger',
  'Clover',
  'Nova',
  'Honey',
];

const GUEST_NOUNS = [
  'Paw',
  'Whisker',
  'Tail',
  'Purr',
  'Cat',
  'Hop',
  'Spark',
  'Kit',
  'Dash',
  'Bean',
  'Cloud',
  'Star',
];

export const PRESET_MULTIPLAYER_ROOMS: Omit<
  MultiplayerRoomSummary,
  'playerCount' | 'activeMode'
>[] = SPEAKING_CLUB_ROOMS.map((room) => ({
  roomId: room.roomId,
  title: room.title,
  description: room.subtitle,
  locationId: room.locationId,
  maxCapacity: MAX_ROOM_CAPACITY,
  themeId: room.themeId,
  topicTitle: room.topicTitle,
  level: room.level,
  keywords: room.keywords,
}));

export const MULTIPLAYER_QUIZ_POOL: MultiplayerQuizQuestion[] = [
  {
    id: 'mq-1',
    level: 'A1',
    prompt: 'The cat sits ___ the cozy mint sofa.',
    options: ['on', 'between', 'through', 'into'],
    correctAnswer: 'on',
    explanation: '"On" places the cat directly atop the flat sofa cushion.',
  },
  {
    id: 'mq-2',
    level: 'A1',
    prompt: 'Please put the coral ball ___ the box.',
    options: ['in', 'above', 'past', 'under'],
    correctAnswer: 'in',
    explanation: '"In" places the ball inside the four walls of the container.',
  },
  {
    id: 'mq-3',
    level: 'A2',
    prompt: 'We dashed ___ the hollow mint tunnel to reach the park.',
    options: ['through', 'onto', 'beside', 'behind'],
    correctAnswer: 'through',
    explanation: '"Through" enters one opening of a passage and exits the other side.',
  },
  {
    id: 'mq-4',
    level: 'A2',
    prompt: 'I can ___ my friend calling from beside the fountain.',
    options: ['hear', 'listen', 'watch', 'look'],
    correctAnswer: 'hear',
    explanation: '"Hear" is passive sound perception reaching your ears automatically.',
  },
  {
    id: 'mq-5',
    level: 'A2',
    prompt: 'Could you ___ me your umbrella for five minutes?',
    options: ['lend', 'borrow', 'take', 'listen'],
    correctAnswer: 'lend',
    explanation: '"Lend" pushes an item outward from the owner to someone else.',
  },
  {
    id: 'mq-6',
    level: 'B1',
    prompt: 'The glowing lantern was ___ by the plaza keeper at dusk.',
    options: ['lit', 'lighting', 'lighted up to', 'lending'],
    correctAnswer: 'lit',
    explanation: 'Passive voice uses "was + past participle" ("was lit").',
  },
  {
    id: 'mq-7',
    level: 'B1',
    prompt: 'We walked ___ the wooden ocean pier all the way to the lighthouse.',
    options: ['along', 'among', 'inside', 'underneath'],
    correctAnswer: 'along',
    explanation: '"Along" follows a narrow linear path such as a pier, road, or shoreline.',
  },
  {
    id: 'mq-8',
    level: 'B1',
    prompt: 'We stayed calm ___ the sudden rain started.',
    options: ['when', 'during', 'despite', 'until to'],
    correctAnswer: 'when',
    explanation: '"When" connects two clauses cleanly; "during" only takes a noun phrase.',
  },
  {
    id: 'mq-9',
    level: 'B2',
    prompt: 'Look at the empty bowl — the kitten ___ eaten all the fish!',
    options: ['must have', 'mustn’t have', 'can’t had', 'needn’t to'],
    correctAnswer: 'must have',
    explanation: 'Present evidence supports a strong past deduction using "must have + V3".',
  },
  {
    id: 'mq-10',
    level: 'C1',
    prompt: 'Rarely ___ climbers seen both the sea and mountains from one ridge!',
    options: ['have', 'did had', 'are been', 'had to'],
    correctAnswer: 'have',
    explanation: 'Negative/restrictive adverbials like "Rarely" trigger subject-auxiliary inversion ("Rarely have climbers...").',
  },
  {
    id: 'mq-11',
    level: 'A1',
    prompt: 'Look up! The curious kitten sits ___ the warm kitchen chair.',
    options: ['under', 'among', 'into', 'across'],
    correctAnswer: 'under',
    explanation: '"Under" places the kitten directly in the shaded space below the chair seat.',
  },
  {
    id: 'mq-12',
    level: 'A1',
    prompt: 'My tabby cat ___ two crisp bells near the sunny window.',
    options: ['hears', 'hearing', 'are hear', 'listen'],
    correctAnswer: 'hears',
    explanation: 'Third-person singular ("my tabby cat") takes the "-s" present verb "hears".',
  },
  {
    id: 'mq-13',
    level: 'A1',
    prompt: 'Hand me ___ green brush on the wooden table, please.',
    options: ['that', 'those', 'these', 'them'],
    correctAnswer: 'that',
    explanation: '"That" points to one singular brush across space; "those/these" require plurals.',
  },
  {
    id: 'mq-14',
    level: 'A2',
    prompt: 'Could you turn ___ the lamp so we can read our picture book?',
    options: ['on', 'between', 'behind', 'until'],
    correctAnswer: 'on',
    explanation: '"Turn on" activates a light or device; "turn off" switches it dark.',
  },
  {
    id: 'mq-15',
    level: 'A2',
    prompt: 'Can I ___ your notebook until tomorrow morning?',
    options: ['borrow', 'lend', 'say', 'remind'],
    correctAnswer: 'borrow',
    explanation: '"Borrow" pulls an item inward toward the speaker for temporary use.',
  },
  {
    id: 'mq-16',
    level: 'A2',
    prompt: 'The sleepy puppy curled up ___ the two velvet cushions.',
    options: ['between', 'into', 'off', 'through'],
    correctAnswer: 'between',
    explanation: '"Between" anchors a resting point flanked by two distinct objects.',
  },
  {
    id: 'mq-17',
    level: 'B1',
    prompt: 'Remember to ___ your shoes off before stepping onto the white rug.',
    options: ['take', 'make', 'do', 'raise'],
    correctAnswer: 'take',
    explanation: '"Take off" removes clothing or lifts upward from a surface.',
  },
  {
    id: 'mq-18',
    level: 'B1',
    prompt: 'If the tide rises higher, we ___ move the picnic onto the deck.',
    options: ['will', 'would had', 'are been', 'must to'],
    correctAnswer: 'will',
    explanation: 'First conditional pairs present simple ("if the tide rises") with "will + base verb".',
  },
  {
    id: 'mq-19',
    level: 'B1',
    prompt: 'The library clock, ___ chimes every hour, hangs above the oak door.',
    options: ['which', 'who', 'where', 'whom'],
    correctAnswer: 'which',
    explanation: 'Non-defining clauses for objects use "which", never "who" or "where" as subject.',
  },
  {
    id: 'mq-20',
    level: 'B2',
    prompt: 'Despite ___ late to the harbor ferry, she caught the last boarding bell.',
    options: ['arriving', 'arrived', 'to arrive', 'arrive'],
    correctAnswer: 'arriving',
    explanation: '"Despite" takes a noun or "-ing" gerund directly without "of".',
  },
  {
    id: 'mq-21',
    level: 'B2',
    prompt: 'I am really looking forward to ___ our friends at Emerald Cove.',
    options: ['meeting', 'meet', 'met', 'have meet'],
    correctAnswer: 'meeting',
    explanation: 'In "look forward to", "to" is a preposition followed by a "-ing" gerund.',
  },
  {
    id: 'mq-22',
    level: 'B2',
    prompt: 'By the time the train pulled in, the station cat ___ already left.',
    options: ['had', 'has', 'did', 'was been'],
    correctAnswer: 'had',
    explanation: 'Past perfect ("had + V3") marks an earlier event completed before another past anchor.',
  },
  {
    id: 'mq-23',
    level: 'C1',
    prompt: 'Not only ___ the lantern shine far, but it also guided every boat home.',
    options: ['did', 'was do', 'had to', 'were'],
    correctAnswer: 'did',
    explanation: 'Fronted "Not only" requires auxiliary inversion: "Not only did the lantern shine...".',
  },
  {
    id: 'mq-24',
    level: 'C2',
    prompt: 'It is essential that every harbor watchman ___ the fog bell before dusk.',
    options: ['check', 'checks', 'to check', 'checking'],
    correctAnswer: 'check',
    explanation: 'Formal mandative subjunctive uses the bare infinitive ("that every watchman check") regardless of subject.',
  },
  {
    id: 'mq-25',
    level: 'C2',
    prompt: '___ had the morning mist lifted than the distant lighthouse shone clear across the bay.',
    options: ['Scarcely', 'No sooner', 'Barely when', 'Only if'],
    correctAnswer: 'No sooner',
    explanation: '"No sooner ... than ..." pairs with "than"; "Scarcely/Barely" require "when".',
  },
];

export interface MultiplayerClueTagSpot {
  id: string;
  districtId: GrandWorldDistrictId;
  title: string;
  clue: string;
  targetPos: Vec3Town;
  radius: number;
}

export const MULTIPLAYER_CLUE_TAG_SPOTS: MultiplayerClueTagSpot[] = [
  {
    id: 'tag-lighthouse',
    districtId: 'sunny-cove',
    title: 'Ocean Pier Lighthouse',
    clue: 'Follow the wooden pier south into Emerald Cove—tag me right in front of the red-and-white Lighthouse!',
    targetPos: { x: -19.5, y: 0.28, z: 41.8 },
    radius: 2.3,
  },
  {
    id: 'tag-campfire',
    districtId: 'pine-peaks',
    title: 'Pine Peaks Campfire',
    clue: 'Climb north across the stone stream bridge—find me warming up beside the glowing campfire!',
    targetPos: { x: -20.2, y: getGrandWorldTerrainHeight(-20.2, -36.8), z: -36.8 },
    radius: 2.3,
  },
  {
    id: 'tag-overlook',
    districtId: 'pine-peaks',
    title: 'Summit Lookout Gazebo',
    clue: 'Ascend to the highest northeastern ridge—tag me beside the Summit Gazebo overlooking the bay!',
    targetPos: { x: 26.2, y: getGrandWorldTerrainHeight(26.2, -39.4), z: -39.4 },
    radius: 2.3,
  },
  {
    id: 'tag-beach',
    districtId: 'sunny-cove',
    title: 'Emerald Cove Surf & Umbrellas',
    clue: 'Head southeast down to the golden sand between the striped beach umbrellas!',
    targetPos: { x: 24.4, y: getGrandWorldTerrainHeight(24.4, 26.8), z: 26.8 },
    radius: 2.4,
  },
  {
    id: 'tag-tunnel',
    districtId: 'sunny-park',
    title: 'Sunny Park Mint Tunnel',
    clue: 'Dash east into Sunny Park and tag me beside the curved bright mint tunnel!',
    targetPos: { x: 12.2, y: 0, z: 3.4 },
    radius: 2.2,
  },
  {
    id: 'tag-bakery',
    districtId: 'cat-cafe',
    title: 'Cat Bakery Patio',
    clue: 'Follow the scent of fresh pastries west to the cozy front door of Cat Bakery!',
    targetPos: { x: -21.2, y: 0, z: -3.8 },
    radius: 2.2,
  },
  {
    id: 'tag-arch',
    districtId: 'library-clocktower',
    title: 'Roman Stone Arch',
    clue: 'Look north beside the tall Clocktower—I am standing right beneath the Roman Stone Arch!',
    targetPos: { x: 9.8, y: 0, z: -5.4 },
    radius: 2.2,
  },
];

export const MULTIPLAYER_GATHER_SPOTS: Record<TownLocationId, MultiplayerGatherSpot[]> = {
  'grand-world': [
    {
      id: 'gather-grand-fountain',
      locationId: 'grand-world',
      title: 'Central Fountain Plaza',
      prompt: 'Gather around the Central Fountain!',
      targetPos: { x: 0, y: 0, z: 2.35 },
      radius: 2.2,
    },
    {
      id: 'gather-grand-cafe',
      locationId: 'grand-world',
      title: 'Cat Café Espresso Counter',
      prompt: 'Meet at the Cat Café Espresso Counter!',
      targetPos: { x: -11.4, y: 0, z: -4.8 },
      radius: 2.2,
    },
    {
      id: 'gather-grand-park',
      locationId: 'grand-world',
      title: 'Sunny Park Mint Tunnel',
      prompt: 'Race to the Sunny Park Mint Tunnel!',
      targetPos: { x: 12.6, y: 0, z: 3.4 },
      radius: 2.2,
    },
    {
      id: 'gather-grand-arch',
      locationId: 'grand-world',
      title: 'Roman Archway',
      prompt: 'Meet beneath the Roman Stone Arch!',
      targetPos: { x: 9.8, y: 0, z: -5.2 },
      radius: 2.2,
    },
    {
      id: 'gather-grand-harbor',
      locationId: 'grand-world',
      title: 'Harbor Market Stall',
      prompt: 'Gather beside the Harbor Market Stall!',
      targetPos: { x: -10.8, y: 0, z: 13.8 },
      radius: 2.2,
    },
    {
      id: 'gather-grand-library',
      locationId: 'grand-world',
      title: 'Public Library Portico',
      prompt: 'Meet at the Library Reading Lectern!',
      targetPos: { x: 12.0, y: 0, z: -11.2 },
      radius: 2.2,
    },
    {
      id: 'gather-grand-cove',
      locationId: 'grand-world',
      title: 'Emerald Cove Beach',
      prompt: 'Meet on the warm sand at Emerald Cove!',
      targetPos: { x: 18.2, y: getGrandWorldTerrainHeight(18.2, 26.8), z: 26.8 },
      radius: 2.4,
    },
    {
      id: 'gather-grand-lighthouse',
      locationId: 'grand-world',
      title: 'Ocean Pier Lighthouse',
      prompt: 'Sprint down Ocean Pier to the Harbor Lighthouse!',
      targetPos: { x: -19.5, y: 0.28, z: 41.2 },
      radius: 2.4,
    },
    {
      id: 'gather-grand-campfire',
      locationId: 'grand-world',
      title: 'Pine Peaks Campfire',
      prompt: 'Climb to the Pine Peaks Campfire plateau!',
      targetPos: { x: -20.2, y: getGrandWorldTerrainHeight(-20.2, -37.2), z: -37.2 },
      radius: 2.4,
    },
    {
      id: 'gather-grand-summit',
      locationId: 'grand-world',
      title: 'Summit Lookout Gazebo',
      prompt: 'Race to the Summit Overlook Gazebo high above the city!',
      targetPos: { x: 26.2, y: getGrandWorldTerrainHeight(26.2, -39.4), z: -39.4 },
      radius: 2.4,
    },
  ],
  plaza: [
    {
      id: 'gather-plaza-fountain',
      locationId: 'plaza',
      title: 'Fountain Rim',
      prompt: 'Gather beside the Central Fountain!',
      targetPos: { x: 0, y: 0, z: 2.0 },
      radius: 1.9,
    },
    {
      id: 'gather-plaza-bench',
      locationId: 'plaza',
      title: 'East Plaza Bench',
      prompt: 'Meet near the East Plaza Bench!',
      targetPos: { x: 3.4, y: 0, z: 1.3 },
      radius: 1.85,
    },
    {
      id: 'gather-plaza-lantern',
      locationId: 'plaza',
      title: 'North Lantern Corner',
      prompt: 'Walk under the North Lantern!',
      targetPos: { x: -3.6, y: 0, z: -2.8 },
      radius: 1.9,
    },
  ],
  cafe: [
    {
      id: 'gather-cafe-table',
      locationId: 'cafe',
      title: 'Café Tea Table',
      prompt: 'Meet around the Cozy Café Table!',
      targetPos: { x: 0, y: 0, z: 1.5 },
      radius: 1.85,
    },
    {
      id: 'gather-cafe-sofa',
      locationId: 'cafe',
      title: 'Mint Sofa Corner',
      prompt: 'Gather by the Mint Sofa!',
      targetPos: { x: -2.8, y: 0, z: -0.9 },
      radius: 1.85,
    },
  ],
  park: [
    {
      id: 'gather-park-tunnel',
      locationId: 'park',
      title: 'Mint Tunnel Exit',
      prompt: 'Run through and gather at the Mint Tunnel!',
      targetPos: { x: -2.3, y: 0, z: 1.9 },
      radius: 1.9,
    },
    {
      id: 'gather-park-bench',
      locationId: 'park',
      title: 'Park Bench Spot',
      prompt: 'Race to the Sunny Park Bench!',
      targetPos: { x: 2.5, y: 0, z: 0.7 },
      radius: 1.9,
    },
  ],
  'post-office': [
    {
      id: 'gather-post-box',
      locationId: 'post-office',
      title: 'Postbox Corner',
      prompt: 'Gather beside the Postbox!',
      targetPos: { x: -2.4, y: 0, z: 1.6 },
      radius: 1.9,
    },
  ],
  'bus-stop': [
    {
      id: 'gather-bus-canopy',
      locationId: 'bus-stop',
      title: 'Bus Stop Shelter',
      prompt: 'Wait together under the Bus Stop Canopy!',
      targetPos: { x: 0, y: 0, z: -0.8 },
      radius: 1.9,
    },
  ],
  'roman-ruins': [
    {
      id: 'gather-ruins-arch',
      locationId: 'roman-ruins',
      title: 'Roman Arch',
      prompt: 'Meet beneath the Stone Arch!',
      targetPos: { x: 0, y: 0, z: 0.5 },
      radius: 2.0,
    },
  ],
  observatory: [
    {
      id: 'gather-obs-telescope',
      locationId: 'observatory',
      title: 'Brass Telescope',
      prompt: 'Gather beside the Brass Telescope!',
      targetPos: { x: 0.2, y: 0, z: 1.4 },
      radius: 1.9,
    },
    {
      id: 'gather-obs-lantern',
      locationId: 'observatory',
      title: 'Star Lantern Terrace',
      prompt: 'Meet near the Star Lantern!',
      targetPos: { x: -2.6, y: 0, z: 1.2 },
      radius: 1.9,
    },
  ],
};

export function generateRandomGuestNickname(): string {
  const prefix = GUEST_PREFIXES[Math.floor(Math.random() * GUEST_PREFIXES.length)];
  const noun = GUEST_NOUNS[Math.floor(Math.random() * GUEST_NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}${noun}${num}`.slice(0, MAX_NICKNAME_LENGTH);
}

export function generateUniquePlayerId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `plyr_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `plyr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function computeTagSuffix(playerId: string): string {
  const clean = playerId.replace(/[^a-zA-Z0-9]/g, '');
  if (clean.length >= 4) {
    return clean.slice(-4).toUpperCase();
  }
  return clean.padEnd(4, '0').toUpperCase();
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NICKNAME_LENGTH);
  if (cleaned.length < MIN_NICKNAME_LENGTH) {
    return generateRandomGuestNickname();
  }
  return cleaned;
}

export function sanitizeRoomId(raw: string): string | null {
  const clean = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  if (clean.length < 2) return null;
  return clean;
}

export function sanitizeRoomTitle(raw: string, fallback = 'Custom Cat Room'): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 36);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function sanitizeChatMessage(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CHAT_LENGTH);
}

export function sanitizeActionState(raw: unknown): MultiplayerActionState {
  switch (raw) {
    case 'walk':
    case 'jump':
    case 'wave':
    case 'sit':
    case 'dance':
    case 'meow':
      return raw;
    default:
      return 'idle';
  }
}

export function formatPlayerDisplayName(
  player: Pick<MultiplayerPlayerState, 'nickname' | 'tagSuffix'>,
  allPlayers: Pick<MultiplayerPlayerState, 'playerId' | 'nickname'>[]
): string {
  const lower = player.nickname.toLowerCase();
  const duplicates = allPlayers.filter((p) => p.nickname.toLowerCase() === lower).length;
  return duplicates > 1 ? `${player.nickname} #${player.tagSuffix}` : player.nickname;
}

export function isPlayerWithinGatherRadius(
  pos: Vec3Town,
  targetPos: Vec3Town,
  radius: number
): boolean {
  const dx = pos.x - targetPos.x;
  const dz = pos.z - targetPos.z;
  return Math.hypot(dx, dz) <= radius;
}

export class ChatSpamLimiter {
  private timestampsByPlayer = new Map<string, number[]>();

  check(
    playerId: string,
    nowMs = Date.now()
  ): { allowed: true } | { allowed: false; retryAfterMs: number; reason: string } {
    const prev = this.timestampsByPlayer.get(playerId) ?? [];
    const recent = prev.filter((ts) => nowMs - ts < CHAT_BURST_WINDOW_MS);

    const lastTs = recent[recent.length - 1];
    if (lastTs !== undefined && nowMs - lastTs < CHAT_MIN_INTERVAL_MS) {
      const retryAfterMs = CHAT_MIN_INTERVAL_MS - (nowMs - lastTs);
      this.timestampsByPlayer.set(playerId, recent);
      return {
        allowed: false,
        retryAfterMs,
        reason: 'Slow down a tiny bit before sending another message.',
      };
    }

    if (recent.length >= CHAT_BURST_MAX_MESSAGES) {
      const oldest = recent[0];
      const retryAfterMs = Math.max(500, CHAT_BURST_WINDOW_MS - (nowMs - oldest));
      this.timestampsByPlayer.set(playerId, recent);
      return {
        allowed: false,
        retryAfterMs,
        reason: 'Chat burst limit reached — take a quick breath.',
      };
    }

    recent.push(nowMs);
    this.timestampsByPlayer.set(playerId, recent);
    return { allowed: true };
  }

  clearPlayer(playerId: string): void {
    this.timestampsByPlayer.delete(playerId);
  }
}

export function generateRoomCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = 'cat-';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const PRESENCE_SYSTEM_MSG_COOLDOWN_MS = 10_000;
export const RECONNECT_BASE_DELAY_MS = 1_600;
export const RECONNECT_MAX_DELAY_MS = 15_000;
export const MAX_CHAT_HISTORY_LENGTH = 60;

export type PresenceSystemKind = 'join' | 'leave';

export interface PresenceSystemRecord {
  kind: PresenceSystemKind;
  at: number;
}

/**
 * Returns true when emitting a join/leave system chat message is allowed
 * for the given (roomId, playerId) pair. Suppresses duplicate same-kind logs
 * and rapid join/leave flaps inside the cooldown window.
 */
export function shouldEmitPresenceSystemMessage(
  lastRecord: PresenceSystemRecord | undefined,
  nextKind: PresenceSystemKind,
  nowMs: number,
  cooldownMs = PRESENCE_SYSTEM_MSG_COOLDOWN_MS
): boolean {
  if (!lastRecord) return true;
  if (lastRecord.kind === nextKind && nowMs - lastRecord.at < cooldownMs) {
    return false;
  }
  if (nowMs - lastRecord.at < Math.min(cooldownMs, 2_500)) {
    return false;
  }
  return true;
}

/**
 * Bounded exponential backoff for WebSocket reconnect attempts.
 */
export function computeReconnectDelayMs(attempt: number): number {
  const clamped = Math.max(0, Math.min(attempt, 6));
  return Math.min(RECONNECT_MAX_DELAY_MS, RECONNECT_BASE_DELAY_MS * 2 ** clamped);
}

/**
 * Idempotency guard checking whether the current socket already targets
 * the exact same (playerId, roomId) session and should be kept alive.
 */
export function shouldReuseActiveSocket(params: {
  activeRoomId: string | null;
  activePlayerId: string | null;
  nextRoomId: string;
  nextPlayerId: string;
  readyState: number | null;
  forceReconnect?: boolean;
}): boolean {
  if (params.forceReconnect) return false;
  if (params.readyState !== 0 && params.readyState !== 1) return false;
  return (
    params.activeRoomId === params.nextRoomId &&
    params.activePlayerId === params.nextPlayerId
  );
}

/**
 * Appends a chat message while deduplicating by message id and suppressing
 * rapid duplicate identical system presence entries for the same room.
 */
export function appendDedupedChatMessage(
  history: MultiplayerChatMessage[],
  incoming: MultiplayerChatMessage,
  maxLen = MAX_CHAT_HISTORY_LENGTH,
  cooldownMs = PRESENCE_SYSTEM_MSG_COOLDOWN_MS
): MultiplayerChatMessage[] {
  if (history.some((m) => m.id === incoming.id)) {
    return history;
  }
  if (incoming.kind === 'system') {
    for (let i = history.length - 1; i >= 0; i--) {
      const prev = history[i];
      if (prev.kind !== 'system') continue;
      if (prev.roomId !== incoming.roomId) continue;
      if (prev.text === incoming.text && incoming.createdAt - prev.createdAt < cooldownMs) {
        return history;
      }
      break;
    }
  }
  return [...history, incoming].slice(-maxLen);
}

export function dedupeChatHistory(
  messages: MultiplayerChatMessage[],
  maxLen = MAX_CHAT_HISTORY_LENGTH
): MultiplayerChatMessage[] {
  let out: MultiplayerChatMessage[] = [];
  for (const msg of messages) {
    out = appendDedupedChatMessage(out, msg, maxLen);
  }
  return out;
}
