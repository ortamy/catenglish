import {
  getGrandWorldDistrictAt,
  getGrandWorldTerrainHeight,
  type GrandWorldDistrictId,
  type Vec3Town,
} from './catTownWorld.ts';
import type { CefrLevel } from '../types/learning.ts';

export type TrinketVisualShape =
  | 'coin'
  | 'croissant'
  | 'whistle'
  | 'stamp'
  | 'key'
  | 'bookmark'
  | 'shell'
  | 'bell'
  | 'pinecone'
  | 'astrolabe';

export interface MeowlandScavengerTrinket {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  shape: TrinketVisualShape;
  districtId: GrandWorldDistrictId;
  cefr: CefrLevel;
  pos: Vec3Town;
  clue: string;
  ruClue: string;
  foundSentence: string;
  accentHex: string;
  coinReward: number;
  xpReward: number;
}

export interface MeowlandScavengerState {
  foundTrinketIds: string[];
  activeHintTrinketId: string | null;
  completedAllBonusClaimed: boolean;
}

export const SCAVENGER_STORAGE_KEY = 'catenglish_meowland_scavenger_v1';
export const SCAVENGER_COMPLETION_BONUS = { coins: 40, xp: 60 };

/**
 * Resolve grounded world Y for a collectible trinket in Meowland.
 * Ocean pier / lighthouse platform sits above sea terrain; all land points
 * follow the continuous terrain heightfield cleanly.
 */
function resolveTrinketY(x: number, z: number): number {
  const onOceanPier = Math.abs(x - -19.5) <= 1.8 && z >= 18.0 && z <= 45.6;
  if (onOceanPier) {
    return z >= 41.2 ? 0.28 : 0.24;
  }
  const onHarborBoardwalk = x >= -27.2 && x <= -5.2 && z >= 14.2 && z <= 20.4;
  if (onHarborBoardwalk) {
    return 0.24;
  }
  return getGrandWorldTerrainHeight(x, z);
}

export const MEOWLAND_SCAVENGER_TRINKETS: MeowlandScavengerTrinket[] = [
  {
    id: 'trinket-plaza-coin',
    name: 'Golden Wishing Coin',
    shortLabel: 'Wishing Coin',
    icon: '🪙',
    shape: 'coin',
    districtId: 'fountain-plaza',
    cefr: 'A1',
    pos: { x: 2.95, y: resolveTrinketY(2.95, -0.5), z: -0.5 },
    clue: 'Look beside the sparkling Central Fountain in the heart of the plaza.',
    ruClue: 'Поищи рядом с центральным фонтаном на главной площади.',
    foundSentence: 'You found a gleaming wishing coin beside the central fountain.',
    accentHex: '#F59E0B',
    coinReward: 10,
    xpReward: 15,
  },
  {
    id: 'trinket-cafe-croissant',
    name: 'Warm Butter Croissant',
    shortLabel: 'Croissant',
    icon: '🥐',
    shape: 'croissant',
    districtId: 'cat-cafe',
    cefr: 'A1',
    pos: { x: -20.8, y: resolveTrinketY(-20.8, -3.3), z: -3.3 },
    clue: 'Follow the buttery smell right in front of the Cat Bakery & Pâtisserie.',
    ruClue: 'Иди на аромат свежей выпечки прямо перед пекарней Cat Bakery.',
    foundSentence: 'A golden croissant rests warmly outside the neighborhood bakery.',
    accentHex: '#D97706',
    coinReward: 10,
    xpReward: 15,
  },
  {
    id: 'trinket-park-whistle',
    name: 'Emerald Acorn Whistle',
    shortLabel: 'Acorn Whistle',
    icon: '🌰',
    shape: 'whistle',
    districtId: 'sunny-park',
    cefr: 'A2',
    pos: { x: 18.2, y: resolveTrinketY(18.2, 10.6), z: 10.6 },
    clue: 'Run east past the Sunny Park Mint Tunnel onto the sunny picnic lawn.',
    ruClue: 'Пробеги на восток мимо мятного тоннеля на солнечную лужайку парка.',
    foundSentence: 'This tiny acorn whistle echoes cheerfully across the sunny lawn.',
    accentHex: '#10B981',
    coinReward: 12,
    xpReward: 18,
  },
  {
    id: 'trinket-harbor-stamp',
    name: 'Crimson Air-Mail Stamp',
    shortLabel: 'Mail Stamp',
    icon: '📮',
    shape: 'stamp',
    districtId: 'harbor-market',
    cefr: 'A2',
    pos: { x: -5.4, y: resolveTrinketY(-5.4, 12.2), z: 12.2 },
    clue: 'Check near the red pillar postbox along Harbor & Market Row.',
    ruClue: 'Загляни к красному почтовому ящику в квартале гавани и рынка.',
    foundSentence: 'The vintage air-mail stamp must have slipped out beside the postbox.',
    accentHex: '#EF4444',
    coinReward: 12,
    xpReward: 18,
  },
  {
    id: 'trinket-clock-key',
    name: 'Brass Clockwork Key',
    shortLabel: 'Clock Key',
    icon: '🗝️',
    shape: 'key',
    districtId: 'library-clocktower',
    cefr: 'B1',
    pos: { x: 18.6, y: resolveTrinketY(18.6, -13.6), z: -13.6 },
    clue: 'Walk near the towering brick Clocktower in the northern Library Quarter.',
    ruClue: 'Подойди к высокой кирпичной часовой башне в северном квартале.',
    foundSentence: 'You discovered an ornate brass key beneath the ancient clocktower.',
    accentHex: '#EAB308',
    coinReward: 15,
    xpReward: 20,
  },
  {
    id: 'trinket-library-bookmark',
    name: 'Indigo Silk Bookmark',
    shortLabel: 'Bookmark',
    icon: '🔖',
    shape: 'bookmark',
    districtId: 'library-clocktower',
    cefr: 'B1',
    pos: { x: 2.2, y: resolveTrinketY(2.2, -16.8), z: -16.8 },
    clue: 'Inspect the quiet terrace in front of the Public Library columns.',
    ruClue: 'Осмотри тихую террасу перед колоннами публичной библиотеки.',
    foundSentence: 'An embroidered silk bookmark waits neatly beside the library steps.',
    accentHex: '#6366F1',
    coinReward: 15,
    xpReward: 20,
  },
  {
    id: 'trinket-cove-shell',
    name: 'Pearl Spiral Seashell',
    shortLabel: 'Seashell',
    icon: '🐚',
    shape: 'shell',
    districtId: 'sunny-cove',
    cefr: 'B1',
    pos: { x: 28.4, y: resolveTrinketY(28.4, 29.2), z: 29.2 },
    clue: 'Stroll south onto the warm sand of Emerald Cove near the sparkling surf.',
    ruClue: 'Спустись на юг к тёплому песку Изумрудной бухты у самой воды.',
    foundSentence: 'Waves left a pearly spiral seashell glistening along the shoreline.',
    accentHex: '#06B6D4',
    coinReward: 16,
    xpReward: 22,
  },
  {
    id: 'trinket-lighthouse-bell',
    name: 'Harbor Signal Bell',
    shortLabel: 'Harbor Bell',
    icon: '🔔',
    shape: 'bell',
    districtId: 'sunny-cove',
    cefr: 'B2',
    pos: { x: -19.5, y: resolveTrinketY(-19.5, 41.8), z: 41.8 },
    clue: 'Cross the long wooden Ocean Pier all the way to the red-and-white Lighthouse.',
    ruClue: 'Пройди по длинному деревянному пирсу прямо к красно-белому маяку.',
    foundSentence: 'From the distant lighthouse deck, you can hear the harbor bell ring.',
    accentHex: '#F43F5E',
    coinReward: 18,
    xpReward: 25,
  },
  {
    id: 'trinket-peaks-pinecone',
    name: 'Frosted Alpine Pinecone',
    shortLabel: 'Pinecone',
    icon: '🌲',
    shape: 'pinecone',
    districtId: 'pine-peaks',
    cefr: 'B2',
    pos: { x: -24.8, y: resolveTrinketY(-24.8, -35.8), z: -35.8 },
    clue: 'Climb north across the stone stream bridge to the Pine Peaks campfire plateau.',
    ruClue: 'Поднимись на север через каменный мост к лесному костру в Pine Peaks.',
    foundSentence: 'This resinous pinecone must have fallen beside the glowing campfire.',
    accentHex: '#0D9488',
    coinReward: 18,
    xpReward: 25,
  },
  {
    id: 'trinket-summit-astrolabe',
    name: 'Celestial Star Astrolabe',
    shortLabel: 'Astrolabe',
    icon: '🧭',
    shape: 'astrolabe',
    districtId: 'pine-peaks',
    cefr: 'C1',
    pos: { x: 26.8, y: resolveTrinketY(26.8, -39.4), z: -39.4 },
    clue: 'Ascend to the highest northeastern ridge beside the Summit Lookout Gazebo.',
    ruClue: 'Взберись на самый высокий северо-восточный склон к обзорной беседке.',
    foundSentence: 'Seldom have explorers spotted such a crisp celestial view from the summit.',
    accentHex: '#8B5CF6',
    coinReward: 25,
    xpReward: 35,
  },
];

export function createInitialScavengerState(): MeowlandScavengerState {
  return {
    foundTrinketIds: [],
    activeHintTrinketId: MEOWLAND_SCAVENGER_TRINKETS[0].id,
    completedAllBonusClaimed: false,
  };
}

export function loadScavengerState(): MeowlandScavengerState {
  if (typeof window === 'undefined') return createInitialScavengerState();
  try {
    const raw = window.localStorage.getItem(SCAVENGER_STORAGE_KEY);
    if (!raw) return createInitialScavengerState();
    const parsed = JSON.parse(raw) as Partial<MeowlandScavengerState>;
    const validIds = new Set(MEOWLAND_SCAVENGER_TRINKETS.map((t) => t.id));
    const found = Array.isArray(parsed.foundTrinketIds)
      ? Array.from(new Set(parsed.foundTrinketIds.filter((id) => validIds.has(id))))
      : [];
    const nextMissing =
      MEOWLAND_SCAVENGER_TRINKETS.find((t) => !found.includes(t.id))?.id ?? null;
    return {
      foundTrinketIds: found,
      activeHintTrinketId:
        parsed.activeHintTrinketId && validIds.has(parsed.activeHintTrinketId)
          ? parsed.activeHintTrinketId
          : nextMissing,
      completedAllBonusClaimed: Boolean(parsed.completedAllBonusClaimed),
    };
  } catch {
    return createInitialScavengerState();
  }
}

export function saveScavengerState(state: MeowlandScavengerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCAVENGER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getScavengerTrinketById(id: string): MeowlandScavengerTrinket | undefined {
  return MEOWLAND_SCAVENGER_TRINKETS.find((t) => t.id === id);
}

export function collectScavengerTrinket(
  state: MeowlandScavengerState,
  trinketId: string
): {
  nextState: MeowlandScavengerState;
  trinket: MeowlandScavengerTrinket | null;
  newlyFound: boolean;
  completedAllNow: boolean;
  coinsAwarded: number;
  xpAwarded: number;
} {
  const trinket = getScavengerTrinketById(trinketId);
  if (!trinket) {
    return {
      nextState: state,
      trinket: null,
      newlyFound: false,
      completedAllNow: false,
      coinsAwarded: 0,
      xpAwarded: 0,
    };
  }

  if (state.foundTrinketIds.includes(trinketId)) {
    return {
      nextState: state,
      trinket,
      newlyFound: false,
      completedAllNow: false,
      coinsAwarded: 0,
      xpAwarded: 0,
    };
  }

  const nextFound = [...state.foundTrinketIds, trinketId];
  const allCollected = nextFound.length >= MEOWLAND_SCAVENGER_TRINKETS.length;
  const completedAllNow = allCollected && !state.completedAllBonusClaimed;
  const nextHint =
    state.activeHintTrinketId === trinketId || !state.activeHintTrinketId
      ? (MEOWLAND_SCAVENGER_TRINKETS.find((t) => !nextFound.includes(t.id))?.id ?? null)
      : state.activeHintTrinketId;

  const coinsAwarded =
    trinket.coinReward + (completedAllNow ? SCAVENGER_COMPLETION_BONUS.coins : 0);
  const xpAwarded =
    trinket.xpReward + (completedAllNow ? SCAVENGER_COMPLETION_BONUS.xp : 0);

  return {
    nextState: {
      foundTrinketIds: nextFound,
      activeHintTrinketId: nextHint,
      completedAllBonusClaimed: state.completedAllBonusClaimed || completedAllNow,
    },
    trinket,
    newlyFound: true,
    completedAllNow,
    coinsAwarded,
    xpAwarded,
  };
}

export function findNearestUnfoundTrinket(
  pos: Vec3Town,
  foundTrinketIds: string[],
  maxRadius = 1.5
): MeowlandScavengerTrinket | null {
  let best: MeowlandScavengerTrinket | null = null;
  let bestDist = maxRadius;
  for (const t of MEOWLAND_SCAVENGER_TRINKETS) {
    if (foundTrinketIds.includes(t.id)) continue;
    const d = Math.hypot(pos.x - t.pos.x, pos.z - t.pos.z);
    if (d <= bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return best;
}

export function getCompassBearingHint(from: Vec3Town, target: Vec3Town): string {
  const dx = target.x - from.x;
  const dz = target.z - from.z;
  const dist = Math.round(Math.hypot(dx, dz));
  if (dist <= 2) return 'Right nearby!';
  const ns = Math.abs(dz) > 3 ? (dz < 0 ? 'north' : 'south') : '';
  const ew = Math.abs(dx) > 3 ? (dx > 0 ? 'east' : 'west') : '';
  const dir = [ns, ew].filter(Boolean).join('-') || 'nearby';
  const district = getGrandWorldDistrictAt(target).shortName;
  return `${dist}m ${dir} (${district})`;
}
