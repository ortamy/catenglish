import { BoxCollider, CylinderCollider, WorldPhysicsLayout } from './catPhysicsEngine';

export type CastleWordBlockKind = 'prefix' | 'root' | 'suffix' | 'preposition';

export interface CastleWordBlockSpec {
  id: string;
  text: string;
  kind: CastleWordBlockKind;
  meaning: string;
  ruMeaning: string;
  roomId: string;
  position: { x: number; y: number; z: number };
}

export interface CastlePropSpec {
  id: string;
  kind: 'pillar' | 'pedestal' | 'arch-pier' | 'desk' | 'bookshelf' | 'chest-pedestal' | 'crate';
  roomId: string;
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  radius?: number;
}

export interface CastleRoomSpec {
  id: string;
  caseId: string;
  roomNumber: number;
  title: string;
  subtitle: string;
  level: 'A1–A2' | 'A2–B1' | 'B1' | 'B2–C2';
  zMin: number;
  zMax: number;
  gateZ: number | null; // null on final room (treasure chest shrine instead of north gate)
  spawnPos: { x: number; z: number };
  clueSentence: string;
  cluePrompt: string;
  targetWord: string;
  requiredBlockIds: string[];
  wrongComboHints: Record<string, string>;
  hintText: string;
  explanation: string;
  ruExplanation: string;
  xpReward: number;
  accentHex: string;
}

export interface CastleSolutionEvaluation {
  solved: boolean;
  assembledWord: string;
  feedback: string;
}

export const CASTLE_WORLD_BOUNDS = {
  minX: -5.6,
  maxX: 5.6,
  minZ: -28.2,
  maxZ: 14.2,
  floorY: 0,
} as const;

export const CASTLE_ROOMS: CastleRoomSpec[] = [
  {
    id: 'entrance-hall',
    caseId: 'wd-castle-hall',
    roomNumber: 1,
    title: 'Entrance Hall',
    subtitle: 'Prefix Rescue',
    level: 'A1–A2',
    zMin: 4.0,
    zMax: 14.2,
    gateZ: 4.0,
    spawnPos: { x: 0, z: 11.4 },
    clueSentence: 'The cat felt very ___ when the knight lost the castle key.',
    cluePrompt: 'Collect a prefix + root word to unlock the North Brick Gate.',
    targetWord: 'unhappy',
    requiredBlockIds: ['blk-un', 'blk-happy'],
    wrongComboHints: {
      're-+happy': '"re-" means "again", so "rehappy" is not a real word. Try the opposite prefix!',
      'un-+read': '"unread" means not read yet—here the clue describes the cat’s mood.',
      're-+read': '"reread" means to read again—look for a feeling word for the lost key.',
    },
    hintText: 'Look on the left and right flagstones for "un-" (not) and "happy".',
    explanation: 'Prefix "un-" flips "happy" into its opposite: "unhappy" (sad / not happy).',
    ruExplanation: 'Приставка "un-" меняет значение на противоположное: unhappy = грустный.',
    xpReward: 20,
    accentHex: '#10B981',
  },
  {
    id: 'affix-gallery',
    caseId: 'wd-castle-gallery',
    roomNumber: 2,
    title: 'Affix Gallery',
    subtitle: 'Suffix Forge',
    level: 'A2–B1',
    zMin: -6.5,
    zMax: 4.0,
    gateZ: -6.5,
    spawnPos: { x: 0, z: 2.3 },
    clueSentence: 'A warm lantern in a dark brick corridor is very ___.',
    cluePrompt: 'Pair a root word with the suffix meaning "full of" to lift Gate 2.',
    targetWord: 'helpful',
    requiredBlockIds: ['blk-help', 'blk-ful'],
    wrongComboHints: {
      'help+-less': '"helpless" means WITHOUT help. A bright lantern gives plenty of help!',
      'help+-able': '"helpable" is rarely used—look for the suffix meaning "full of".',
    },
    hintText: 'Pair "help" with "-ful" (full of help), not "-less" (without).',
    explanation: 'Suffix "-ful" builds an adjective meaning "full of": help + -ful = helpful.',
    ruExplanation: 'Суффикс "-ful" означает «полный чего-то»: helpful = полезный.',
    xpReward: 25,
    accentHex: '#F59E0B',
  },
  {
    id: 'preposition-passage',
    caseId: 'wd-castle-passage',
    roomNumber: 3,
    title: 'Preposition Passage',
    subtitle: 'Spatial Archway',
    level: 'B1',
    zMin: -17.5,
    zMax: -6.5,
    gateZ: -17.5,
    spawnPos: { x: 0, z: -8.3 },
    clueSentence: 'To cross the stone corridor, the cat must walk ___ the arch.',
    cluePrompt: 'Walk inside the stone arch to grab the spatial preposition block.',
    targetWord: 'through',
    requiredBlockIds: ['blk-through'],
    wrongComboHints: {
      under: '"under" means below a roof or table, while entering and exiting an arch uses "through".',
      beside: '"beside" means next to the wall, not passing from one side to the other.',
      arch: '"arch" is the noun itself—we need the preposition of motion!',
    },
    hintText: 'Walk straight inside the central stone arch to pick up "through".',
    explanation: '"Through" describes movement entering one side of an opening/arch and coming out the other.',
    ruExplanation: '"Through" («сквозь / через») показывает движение внутрь арки и выход с другой стороны.',
    xpReward: 25,
    accentHex: '#0284C7',
  },
  {
    id: 'mystery-study',
    caseId: 'wd-castle-study',
    roomNumber: 4,
    title: 'Mystery Study',
    subtitle: 'Master Sleuth Vault',
    level: 'B2–C2',
    zMin: -28.2,
    zMax: -17.5,
    gateZ: null,
    spawnPos: { x: 0, z: -19.2 },
    clueSentence: 'Never ___ a quiet clue—inspect the bricks carefully first!',
    cluePrompt: 'Combine the prefix for "wrongly" + root verb to open the Detective Chest.',
    targetWord: 'misjudge',
    requiredBlockIds: ['blk-mis', 'blk-judge'],
    wrongComboHints: {
      'dis-+judge': '"dis-" makes an opposite, whereas "mis-" means doing an action WRONGLY.',
      'mis-+care': '"miscare" is not standard English—check the verb meaning "form an opinion".',
      'dis-+care': '"discare" is not a valid word—combine "mis-" + "judge".',
    },
    hintText: 'Collect "mis-" (wrongly) on the left and "judge" (decide) on the right.',
    explanation: 'Prefix "mis-" means "wrongly or badly": mis- + judge = misjudge (judge unfairly/wrongly).',
    ruExplanation: 'Приставка "mis-" означает «неправильно, ошибочно»: misjudge = ошибочно судить.',
    xpReward: 35,
    accentHex: '#7C3AED',
  },
];

export const CASTLE_WORD_BLOCKS: CastleWordBlockSpec[] = [
  // Room 1 — Entrance Hall
  {
    id: 'blk-un',
    text: 'un-',
    kind: 'prefix',
    meaning: 'not / opposite of',
    ruMeaning: 'не / противоположность',
    roomId: 'entrance-hall',
    position: { x: -3.2, y: 0.55, z: 9.4 },
  },
  {
    id: 'blk-happy',
    text: 'happy',
    kind: 'root',
    meaning: 'glad, cheerful',
    ruMeaning: 'счастливый, радостный',
    roomId: 'entrance-hall',
    position: { x: 3.1, y: 0.55, z: 8.8 },
  },
  {
    id: 'blk-re',
    text: 're-',
    kind: 'prefix',
    meaning: 'again / back',
    ruMeaning: 'снова / пере-',
    roomId: 'entrance-hall',
    position: { x: -2.6, y: 0.55, z: 5.8 },
  },
  {
    id: 'blk-read',
    text: 'read',
    kind: 'root',
    meaning: 'look at written words',
    ruMeaning: 'читать',
    roomId: 'entrance-hall',
    position: { x: 2.6, y: 0.55, z: 5.8 },
  },

  // Room 2 — Affix Gallery
  {
    id: 'blk-help',
    text: 'help',
    kind: 'root',
    meaning: 'aid or support',
    ruMeaning: 'помощь / помогать',
    roomId: 'affix-gallery',
    position: { x: -3.4, y: 0.55, z: 0.8 },
  },
  {
    id: 'blk-ful',
    text: '-ful',
    kind: 'suffix',
    meaning: 'full of',
    ruMeaning: 'полный чего-то',
    roomId: 'affix-gallery',
    position: { x: 3.4, y: 0.55, z: 0.6 },
  },
  {
    id: 'blk-less',
    text: '-less',
    kind: 'suffix',
    meaning: 'without',
    ruMeaning: 'без чего-то',
    roomId: 'affix-gallery',
    position: { x: -2.8, y: 0.55, z: -3.8 },
  },
  {
    id: 'blk-able',
    text: '-able',
    kind: 'suffix',
    meaning: 'capable of being',
    ruMeaning: 'способный к',
    roomId: 'affix-gallery',
    position: { x: 2.8, y: 0.55, z: -3.9 },
  },

  // Room 3 — Preposition Passage
  {
    id: 'blk-through',
    text: 'through',
    kind: 'preposition',
    meaning: 'in one side & out the other',
    ruMeaning: 'сквозь / через',
    roomId: 'preposition-passage',
    position: { x: 0.0, y: 0.55, z: -12.0 },
  },
  {
    id: 'blk-under',
    text: 'under',
    kind: 'preposition',
    meaning: 'below / beneath',
    ruMeaning: 'под',
    roomId: 'preposition-passage',
    position: { x: -3.6, y: 0.55, z: -10.3 },
  },
  {
    id: 'blk-beside',
    text: 'beside',
    kind: 'preposition',
    meaning: 'next to',
    ruMeaning: 'рядом с',
    roomId: 'preposition-passage',
    position: { x: 3.6, y: 0.55, z: -10.3 },
  },
  {
    id: 'blk-arch',
    text: 'arch',
    kind: 'root',
    meaning: 'curved stone opening',
    ruMeaning: 'арка',
    roomId: 'preposition-passage',
    position: { x: -2.9, y: 0.55, z: -15.0 },
  },

  // Room 4 — Mystery Study
  {
    id: 'blk-mis',
    text: 'mis-',
    kind: 'prefix',
    meaning: 'wrongly / badly',
    ruMeaning: 'неправильно / ошибочно',
    roomId: 'mystery-study',
    position: { x: -3.5, y: 0.55, z: -21.0 },
  },
  {
    id: 'blk-judge',
    text: 'judge',
    kind: 'root',
    meaning: 'decide / evaluate',
    ruMeaning: 'судить / оценивать',
    roomId: 'mystery-study',
    position: { x: 3.5, y: 0.55, z: -21.2 },
  },
  {
    id: 'blk-dis',
    text: 'dis-',
    kind: 'prefix',
    meaning: 'opposite / away',
    ruMeaning: 'противоположность / от-',
    roomId: 'mystery-study',
    position: { x: 3.1, y: 0.55, z: -25.1 },
  },
  {
    id: 'blk-care',
    text: 'care',
    kind: 'root',
    meaning: 'attention / concern',
    ruMeaning: 'забота / внимание',
    roomId: 'mystery-study',
    position: { x: -3.1, y: 0.55, z: -25.1 },
  },
];

export const CASTLE_PROPS: CastlePropSpec[] = [
  // Room 1 pillars
  { id: 'prop-r1-pillar-l', kind: 'pillar', roomId: 'entrance-hall', x: -4.2, z: 7.4, width: 0.85, height: 2.9, depth: 0.85, radius: 0.45 },
  { id: 'prop-r1-pillar-r', kind: 'pillar', roomId: 'entrance-hall', x: 4.2, z: 7.4, width: 0.85, height: 2.9, depth: 0.85, radius: 0.45 },

  // Room 2 pedestals & crates
  { id: 'prop-r2-ped-l', kind: 'pedestal', roomId: 'affix-gallery', x: -3.8, z: -1.4, width: 0.95, height: 1.05, depth: 0.95 },
  { id: 'prop-r2-ped-r', kind: 'pedestal', roomId: 'affix-gallery', x: 3.8, z: -1.4, width: 0.95, height: 1.05, depth: 0.95 },
  { id: 'prop-r2-crate', kind: 'crate', roomId: 'affix-gallery', x: -4.5, z: 2.1, width: 0.9, height: 0.8, depth: 0.9 },

  // Room 3 walkable stone arch piers (open center x in [-1.25, 1.25]!)
  { id: 'prop-r3-arch-l', kind: 'arch-pier', roomId: 'preposition-passage', x: -1.65, z: -12.0, width: 0.72, height: 2.6, depth: 1.15 },
  { id: 'prop-r3-arch-r', kind: 'arch-pier', roomId: 'preposition-passage', x: 1.65, z: -12.0, width: 0.72, height: 2.6, depth: 1.15 },
  { id: 'prop-r3-crate-l', kind: 'crate', roomId: 'preposition-passage', x: -4.2, z: -13.5, width: 0.9, height: 0.85, depth: 0.9 },
  { id: 'prop-r3-crate-r', kind: 'crate', roomId: 'preposition-passage', x: 4.2, z: -13.5, width: 0.9, height: 0.85, depth: 0.9 },

  // Room 4 detective study & treasure chest
  { id: 'prop-r4-desk', kind: 'desk', roomId: 'mystery-study', x: -3.8, z: -23.0, width: 1.55, height: 0.92, depth: 0.95 },
  { id: 'prop-r4-shelf', kind: 'bookshelf', roomId: 'mystery-study', x: 4.1, z: -23.0, width: 1.15, height: 2.15, depth: 0.75 },
  { id: 'prop-r4-chest', kind: 'chest-pedestal', roomId: 'mystery-study', x: 0.0, z: -26.4, width: 1.45, height: 0.85, depth: 1.05 },
];

/**
 * Generates deterministic 3D physics colliders (outer perimeter, room partition brick walls
 * flanking the 3-unit doorways, locked room gates, and interior props).
 */
export function getCastlePhysicsLayout(unlockedRoomIds: string[]): WorldPhysicsLayout {
  const unlockedSet = new Set(unlockedRoomIds);
  const boxes: BoxCollider[] = [];
  const cylinders: CylinderCollider[] = [];

  // Partition walls between rooms (doorway opening spans x in [-1.55, 1.55])
  for (const room of CASTLE_ROOMS) {
    if (room.gateZ === null) continue;
    const z = room.gateZ;
    // Left brick wing
    boxes.push({
      id: `wall-${room.id}-left`,
      minX: -6.2,
      maxX: -1.55,
      minY: 0,
      maxY: 3.4,
      minZ: z - 0.42,
      maxZ: z + 0.42,
      label: `${room.title} Wall Left`,
    });
    // Right brick wing
    boxes.push({
      id: `wall-${room.id}-right`,
      minX: 1.55,
      maxX: 6.2,
      minY: 0,
      maxY: 3.4,
      minZ: z - 0.42,
      maxZ: z + 0.42,
      label: `${room.title} Wall Right`,
    });

    // Locked stone portcullis barrier when room is NOT yet unlocked
    if (!unlockedSet.has(room.id)) {
      boxes.push({
        id: `gate-${room.id}`,
        minX: -1.62,
        maxX: 1.62,
        minY: 0,
        maxY: 3.2,
        minZ: z - 0.34,
        maxZ: z + 0.34,
        label: `${room.title} Gate`,
      });
    }
  }

  // Interior room props
  for (const prop of CASTLE_PROPS) {
    if (prop.kind === 'pillar' && prop.radius) {
      cylinders.push({
        id: prop.id,
        x: prop.x,
        z: prop.z,
        radius: prop.radius,
        minY: 0,
        maxY: prop.height,
        label: prop.id,
      });
    } else {
      boxes.push({
        id: prop.id,
        minX: prop.x - prop.width / 2,
        maxX: prop.x + prop.width / 2,
        minY: 0,
        maxY: prop.height,
        minZ: prop.z - prop.depth / 2,
        maxZ: prop.z + prop.depth / 2,
        label: prop.id,
      });
    }
  }

  return {
    locationId: 'detective-castle',
    bounds: {
      minX: CASTLE_WORLD_BOUNDS.minX,
      maxX: CASTLE_WORLD_BOUNDS.maxX,
      minZ: CASTLE_WORLD_BOUNDS.minZ,
      maxZ: CASTLE_WORLD_BOUNDS.maxZ,
      margin: 0.45,
    },
    boxes,
    cylinders,
    ramps: [],
    portals: [],
  };
}

export function getRoomForZ(z: number): CastleRoomSpec {
  for (const room of CASTLE_ROOMS) {
    if (z >= room.zMin && z <= room.zMax) {
      return room;
    }
  }
  if (z > CASTLE_ROOMS[0].zMax) return CASTLE_ROOMS[0];
  return CASTLE_ROOMS[CASTLE_ROOMS.length - 1];
}

export function findNearbyCollectibleBlock(
  catPos: { x: number; z: number },
  collectedBlockIds: string[],
  maxDistance = 1.35
): CastleWordBlockSpec | null {
  const collected = new Set(collectedBlockIds);
  let nearest: CastleWordBlockSpec | null = null;
  let nearestDistSq = maxDistance * maxDistance;

  for (const blk of CASTLE_WORD_BLOCKS) {
    if (collected.has(blk.id)) continue;
    const dx = catPos.x - blk.position.x;
    const dz = catPos.z - blk.position.z;
    const d2 = dx * dx + dz * dz;
    if (d2 <= nearestDistSq) {
      nearestDistSq = d2;
      nearest = blk;
    }
  }
  return nearest;
}

function sortMorphemesForWord(blocks: CastleWordBlockSpec[]): CastleWordBlockSpec[] {
  const order: Record<CastleWordBlockKind, number> = {
    prefix: 0,
    preposition: 1,
    root: 2,
    suffix: 3,
  };
  return [...blocks].sort((a, b) => order[a.kind] - order[b.kind]);
}

export function formatAssembledBlocks(blocks: CastleWordBlockSpec[]): string {
  const sorted = sortMorphemesForWord(blocks);
  return sorted
    .map((b) => b.text.replace(/^-|-$/g, ''))
    .join('');
}

export function evaluateCastleRoomSolution(
  roomId: string,
  selectedBlockIds: string[]
): CastleSolutionEvaluation {
  const room = CASTLE_ROOMS.find((r) => r.id === roomId);
  if (!room) {
    return { solved: false, assembledWord: '', feedback: 'Unknown castle room.' };
  }

  const uniqueIds = Array.from(new Set(selectedBlockIds));
  const selectedBlocks = uniqueIds
    .map((id) => CASTLE_WORD_BLOCKS.find((b) => b.id === id))
    .filter((b): b is CastleWordBlockSpec => Boolean(b));

  const assembledWord = formatAssembledBlocks(selectedBlocks);

  if (selectedBlocks.length === 0) {
    return {
      solved: false,
      assembledWord: '',
      feedback: 'Pick collected word blocks below to fill the clue slot.',
    };
  }

  const requiredSet = new Set(room.requiredBlockIds);
  const exactMatch =
    selectedBlocks.length === requiredSet.size &&
    selectedBlocks.every((b) => requiredSet.has(b.id));

  if (exactMatch) {
    return {
      solved: true,
      assembledWord: room.targetWord,
      feedback: `${room.targetWord.toUpperCase()} unlocked! ${room.explanation}`,
    };
  }

  const sortedTexts = sortMorphemesForWord(selectedBlocks).map((b) => b.text);
  const comboKey = sortedTexts.join('+');
  if (room.wrongComboHints[comboKey]) {
    return {
      solved: false,
      assembledWord,
      feedback: room.wrongComboHints[comboKey],
    };
  }

  if (selectedBlocks.length < room.requiredBlockIds.length) {
    return {
      solved: false,
      assembledWord,
      feedback: `You need ${room.requiredBlockIds.length} blocks for this clue (${selectedBlocks.length}/${room.requiredBlockIds.length} placed).`,
    };
  }

  if (selectedBlocks.length > room.requiredBlockIds.length) {
    return {
      solved: false,
      assembledWord,
      feedback: `Too many blocks! This clue needs exactly ${room.requiredBlockIds.length} block${room.requiredBlockIds.length > 1 ? 's' : ''}.`,
    };
  }

  return {
    solved: false,
    assembledWord,
    feedback: `"${assembledWord}" does not match the mystery clue. ${room.hintText}`,
  };
}

export function getUnlockedCastleRoomsFromCaseIds(solvedDetectiveIds: string[]): string[] {
  const solvedSet = new Set(solvedDetectiveIds);
  return CASTLE_ROOMS.filter((room) => solvedSet.has(room.caseId)).map((room) => room.id);
}
