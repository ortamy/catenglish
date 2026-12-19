import type {
  ArchipelagoIslandId,
  ArchipelagoProgressState,
  CatOutfitId,
  CefrLevel,
  PreferredCefrChoice,
  UserProgress,
} from '../types/learning.ts';
import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { Vec3Town } from './catTownWorld.ts';
import {
  awardActivityProgress,
  evaluateUnlockedBadges,
  getTodayIso,
  updateMeowlandProgressInProgress,
} from './progressEngine.ts';
import { enqueueStumbleItemInProgress } from './retentionEngine.ts';

export type { ArchipelagoIslandId, ArchipelagoProgressState };

export type ArchipelagoTierLabel = 'Hub' | 'A1–A2' | 'B1' | 'B2' | 'C1–C2';
export type ArchipelagoVoyagePhase = 'docked' | 'boarding' | 'sailing' | 'arriving';
export type ArchipelagoTreeKind = 'palm' | 'pine' | 'cypress';

export interface ArchipelagoLightingMood {
  skyHex: number;
  fogHex: number;
  ambientHex: number;
  sunHex: number;
  accentHex: string;
}

export interface ArchipelagoIslandTreeSpec {
  id: string;
  x: number;
  z: number;
  scale: number;
  kind: ArchipelagoTreeKind;
}

export interface ArchipelagoIslandBoulderSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface ArchipelagoIslandPillarSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface ArchipelagoIslandSpec {
  id: ArchipelagoIslandId;
  name: string;
  tierLabel: ArchipelagoTierLabel;
  badgeKey: string;
  subtitle: string;
  center: { x: number; z: number };
  radius: number;
  peakY: number;
  spawnPos: Vec3Town;
  boatDockPos: Vec3Town;
  boatDockYaw: number;
  pierStartZ: number;
  pierEndZ: number;
  beaconPos: Vec3Town;
  beaconColorHex: number;
  sandColorHex: number;
  turfColorHex: number;
  stoneColorHex: number;
  roofColorHex: number;
  lightingMood: ArchipelagoLightingMood;
  landmarkStyle: 'lighthouse-hub' | 'coral-pavilion' | 'compass-terrace' | 'cloud-observatory' | 'aurora-colonnade';
  trees: ArchipelagoIslandTreeSpec[];
  boulders: ArchipelagoIslandBoulderSpec[];
  pillars: ArchipelagoIslandPillarSpec[];
}

export interface ArchipelagoIslandChallenge {
  id: string;
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  cefr: CefrLevel;
  topic: string;
  prompt: string;
  audioPhrase: string;
  options: [string, string, string];
  correctAnswer: string;
  coachingNote: string;
  reviewTag: string;
  lessonId: string;
}

export interface ArchipelagoSailorMilestone {
  requiredBeacons: number;
  outfitId: CatOutfitId;
  label: string;
}

export const ARCHIPELAGO_SAILOR_MILESTONES: ArchipelagoSailorMilestone[] = [
  { requiredBeacons: 1, outfitId: 'sailor-scarf', label: 'Harbor Neckerchief' },
  { requiredBeacons: 2, outfitId: 'sailor-hat', label: 'Harbor Sailor Cap' },
  { requiredBeacons: 4, outfitId: 'sailor-jacket', label: 'Harbor Sailor Jacket' },
];

export const ARCHIPELAGO_OFFSHORE_IDS: Exclude<ArchipelagoIslandId, 'lighthouse-port'>[] = [
  'lantern-cove',
  'compass-atoll',
  'mist-observatory',
  'aurora-citadel',
];

export const MEOWLAND_ARCHIPELAGO_ISLANDS: ArchipelagoIslandSpec[] = [
  {
    id: 'lighthouse-port',
    name: 'Lighthouse Port',
    tierLabel: 'Hub',
    badgeKey: 'Hub',
    subtitle: 'Mainland breakwater jetty where every archipelago voyage sets sail',
    center: { x: -19.5, z: 43.8 },
    radius: 6.5,
    peakY: 0.28,
    spawnPos: { x: -17.2, y: 0.28, z: 44.2 },
    boatDockPos: { x: -13.6, y: 0.04, z: 45.2 },
    boatDockYaw: 0.42,
    pierStartZ: 41.2,
    pierEndZ: 46.2,
    beaconPos: { x: -19.5, y: 0.28, z: 43.8 },
    beaconColorHex: 0xfef08a,
    sandColorHex: 0xfde68a,
    turfColorHex: 0x6ee7b7,
    stoneColorHex: 0xf1f5f9,
    roofColorHex: 0xf43f5e,
    lightingMood: {
      skyHex: 0xbae6fd,
      fogHex: 0xdbeafe,
      ambientHex: 0xffffff,
      sunHex: 0xfff5e4,
      accentHex: '#0ea5e9',
    },
    landmarkStyle: 'lighthouse-hub',
    trees: [],
    boulders: [],
    pillars: [],
  },
  {
    id: 'lantern-cove',
    name: 'Lantern Cove',
    tierLabel: 'A1–A2',
    badgeKey: 'A1-A2',
    subtitle: 'Sunlit coral quay & beach pavilion for everyday foundations',
    center: { x: -38, z: 76 },
    radius: 11.5,
    peakY: 0.92,
    spawnPos: { x: -38, y: 0.28, z: 65.4 },
    boatDockPos: { x: -38, y: 0.04, z: 62.6 },
    boatDockYaw: Math.PI,
    pierStartZ: 64.0,
    pierEndZ: 67.6,
    beaconPos: { x: -38, y: 0.92, z: 79.4 },
    beaconColorHex: 0xfb7185,
    sandColorHex: 0xfde68a,
    turfColorHex: 0x6ee7b7,
    stoneColorHex: 0xfef3c7,
    roofColorHex: 0xfb7185,
    lightingMood: {
      skyHex: 0xbef2ff,
      fogHex: 0xdcfce7,
      ambientHex: 0xfffbeb,
      sunHex: 0xfff4d6,
      accentHex: '#f43f5e',
    },
    landmarkStyle: 'coral-pavilion',
    trees: [
      { id: 'lc-palm-w', x: -43.4, z: 74.2, scale: 1.05, kind: 'palm' },
      { id: 'lc-palm-e', x: -32.6, z: 74.6, scale: 1.0, kind: 'palm' },
      { id: 'lc-palm-s', x: -41.5, z: 81.8, scale: 0.95, kind: 'palm' },
    ],
    boulders: [
      { id: 'lc-rock-w', x: -44.2, z: 78.6, radius: 0.95, height: 1.1 },
      { id: 'lc-rock-e', x: -32.2, z: 80.5, radius: 0.85, height: 0.95 },
    ],
    pillars: [
      { id: 'lc-pav-nw', label: 'Coral Pavilion Pillar', x: -40.2, z: 77.4, radius: 0.34, height: 3.1 },
      { id: 'lc-pav-ne', label: 'Coral Pavilion Pillar', x: -35.8, z: 77.4, radius: 0.34, height: 3.1 },
      { id: 'lc-pav-sw', label: 'Coral Pavilion Pillar', x: -40.2, z: 81.4, radius: 0.34, height: 3.1 },
      { id: 'lc-pav-se', label: 'Coral Pavilion Pillar', x: -35.8, z: 81.4, radius: 0.34, height: 3.1 },
    ],
  },
  {
    id: 'compass-atoll',
    name: 'Compass Atoll',
    tierLabel: 'B1',
    badgeKey: 'B1',
    subtitle: 'Terracotta harbor terrace for natural phrasing & time anchors',
    center: { x: -12, z: 92 },
    radius: 11.5,
    peakY: 0.94,
    spawnPos: { x: -12, y: 0.28, z: 81.4 },
    boatDockPos: { x: -12, y: 0.04, z: 78.6 },
    boatDockYaw: Math.PI,
    pierStartZ: 80.0,
    pierEndZ: 83.6,
    beaconPos: { x: -12, y: 0.94, z: 95.4 },
    beaconColorHex: 0xf59e0b,
    sandColorHex: 0xfed7aa,
    turfColorHex: 0x86efac,
    stoneColorHex: 0xffedd5,
    roofColorHex: 0xea580c,
    lightingMood: {
      skyHex: 0xa5f3fc,
      fogHex: 0xe0f2fe,
      ambientHex: 0xfff7ed,
      sunHex: 0xffe8c2,
      accentHex: '#d97706',
    },
    landmarkStyle: 'compass-terrace',
    trees: [
      { id: 'ca-palm-w', x: -17.5, z: 90.0, scale: 1.0, kind: 'palm' },
      { id: 'ca-cypress-e', x: -6.4, z: 90.6, scale: 1.08, kind: 'cypress' },
      { id: 'ca-palm-s', x: -16.2, z: 98.2, scale: 0.95, kind: 'palm' },
    ],
    boulders: [
      { id: 'ca-rock-w', x: -18.0, z: 94.8, radius: 0.9, height: 1.05 },
      { id: 'ca-rock-e', x: -6.2, z: 96.4, radius: 0.85, height: 0.95 },
    ],
    pillars: [
      { id: 'ca-perg-nw', label: 'Compass Terrace Column', x: -14.3, z: 93.4, radius: 0.34, height: 3.2 },
      { id: 'ca-perg-ne', label: 'Compass Terrace Column', x: -9.7, z: 93.4, radius: 0.34, height: 3.2 },
      { id: 'ca-perg-sw', label: 'Compass Terrace Column', x: -14.3, z: 97.4, radius: 0.34, height: 3.2 },
      { id: 'ca-perg-se', label: 'Compass Terrace Column', x: -9.7, z: 97.4, radius: 0.34, height: 3.2 },
    ],
  },
  {
    id: 'mist-observatory',
    name: 'Mist Observatory',
    tierLabel: 'B2',
    badgeKey: 'B2',
    subtitle: 'Cloudcrest limestone bluff with wind-vane library & cedar pines',
    center: { x: 18, z: 92 },
    radius: 12.0,
    peakY: 1.05,
    spawnPos: { x: 18, y: 0.28, z: 81.0 },
    boatDockPos: { x: 18, y: 0.04, z: 78.2 },
    boatDockYaw: Math.PI,
    pierStartZ: 79.6,
    pierEndZ: 83.2,
    beaconPos: { x: 18, y: 1.05, z: 95.6 },
    beaconColorHex: 0x38bdf8,
    sandColorHex: 0xe2e8f0,
    turfColorHex: 0xa7f3d0,
    stoneColorHex: 0xf1f5f9,
    roofColorHex: 0x0284c7,
    lightingMood: {
      skyHex: 0xc7d2fe,
      fogHex: 0xe0e7ff,
      ambientHex: 0xf8fafc,
      sunHex: 0xeff6ff,
      accentHex: '#0284c7',
    },
    landmarkStyle: 'cloud-observatory',
    trees: [
      { id: 'mo-pine-w', x: 12.2, z: 90.4, scale: 1.1, kind: 'pine' },
      { id: 'mo-pine-e', x: 23.8, z: 90.8, scale: 1.05, kind: 'pine' },
      { id: 'mo-pine-s', x: 14.0, z: 99.0, scale: 1.0, kind: 'pine' },
    ],
    boulders: [
      { id: 'mo-rock-w', x: 11.4, z: 95.4, radius: 1.0, height: 1.2 },
      { id: 'mo-rock-e', x: 24.4, z: 96.6, radius: 0.9, height: 1.05 },
    ],
    pillars: [
      { id: 'mo-obs-nw', label: 'Observatory Limestone Pillar', x: 15.6, z: 93.4, radius: 0.36, height: 3.4 },
      { id: 'mo-obs-ne', label: 'Observatory Limestone Pillar', x: 20.4, z: 93.4, radius: 0.36, height: 3.4 },
      { id: 'mo-obs-sw', label: 'Observatory Limestone Pillar', x: 15.6, z: 97.6, radius: 0.36, height: 3.4 },
      { id: 'mo-obs-se', label: 'Observatory Limestone Pillar', x: 20.4, z: 97.6, radius: 0.36, height: 3.4 },
    ],
  },
  {
    id: 'aurora-citadel',
    name: 'Aurora Citadel',
    tierLabel: 'C1–C2',
    badgeKey: 'C1-C2',
    subtitle: 'Starlight marble sanctuary for precision, nuance & rhetoric',
    center: { x: 42, z: 74 },
    radius: 11.5,
    peakY: 1.02,
    spawnPos: { x: 42, y: 0.28, z: 63.4 },
    boatDockPos: { x: 42, y: 0.04, z: 60.6 },
    boatDockYaw: Math.PI,
    pierStartZ: 62.0,
    pierEndZ: 65.6,
    beaconPos: { x: 42, y: 1.02, z: 77.6 },
    beaconColorHex: 0xa855f7,
    sandColorHex: 0xe9d5ff,
    turfColorHex: 0x99f6e4,
    stoneColorHex: 0xf5f3ff,
    roofColorHex: 0x7c3aed,
    lightingMood: {
      skyHex: 0xddd6fe,
      fogHex: 0xede9fe,
      ambientHex: 0xfaf5ff,
      sunHex: 0xf3e8ff,
      accentHex: '#7c3aed',
    },
    landmarkStyle: 'aurora-colonnade',
    trees: [
      { id: 'ac-cypress-w', x: 36.4, z: 72.2, scale: 1.15, kind: 'cypress' },
      { id: 'ac-cypress-e', x: 47.6, z: 72.5, scale: 1.12, kind: 'cypress' },
      { id: 'ac-pine-s', x: 46.2, z: 80.6, scale: 1.0, kind: 'pine' },
    ],
    boulders: [
      { id: 'ac-rock-w', x: 35.8, z: 77.2, radius: 0.92, height: 1.1 },
      { id: 'ac-rock-e', x: 48.0, z: 77.5, radius: 0.88, height: 1.0 },
    ],
    pillars: [
      { id: 'ac-col-nw', label: 'Citadel Marble Column', x: 39.6, z: 75.4, radius: 0.36, height: 3.5 },
      { id: 'ac-col-ne', label: 'Citadel Marble Column', x: 44.4, z: 75.4, radius: 0.36, height: 3.5 },
      { id: 'ac-col-sw', label: 'Citadel Marble Column', x: 39.6, z: 79.6, radius: 0.36, height: 3.5 },
      { id: 'ac-col-se', label: 'Citadel Marble Column', x: 44.4, z: 79.6, radius: 0.36, height: 3.5 },
    ],
  },
];

export const ARCHIPELAGO_ISLAND_CHALLENGES: ArchipelagoIslandChallenge[] = [
  // Lantern Cove (A1-A2)
  {
    id: 'lc-ch-1',
    islandId: 'lantern-cove',
    cefr: 'A1',
    topic: 'Polite Harbor Requests',
    prompt: 'Choose the most natural request at the Lantern Cove kiosk:',
    audioPhrase: 'Could I have two ferry tickets to the cove, please?',
    options: [
      'Could I have two ferry tickets to the cove, please?',
      'Give to me ferry two tickets now.',
      'I am wanting ticket on water boat.',
    ],
    correctAnswer: 'Could I have two ferry tickets to the cove, please?',
    coachingNote: '"Could I have ..., please?" is polite, clear, and natural for any ticket counter.',
    reviewTag: 'polite-requests',
    lessonId: 'lesson-08',
  },
  {
    id: 'lc-ch-2',
    islandId: 'lantern-cove',
    cefr: 'A1',
    topic: 'Place Prepositions',
    prompt: 'Pick the sentence that matches the glowing lantern on the pier:',
    audioPhrase: 'The coral lantern hangs above the wooden boardwalk.',
    options: [
      'The coral lantern hangs above the wooden boardwalk.',
      'The coral lantern hangs inside the ocean floor.',
      'The coral lantern hangs between the single rope.',
    ],
    correctAnswer: 'The coral lantern hangs above the wooden boardwalk.',
    coachingNote: '"Above" describes an object suspended overhead without touching the surface.',
    reviewTag: 'prepositions-spatial',
    lessonId: 'lesson-03',
  },
  {
    id: 'lc-ch-3',
    islandId: 'lantern-cove',
    cefr: 'A2',
    topic: 'Present Continuous vs Simple',
    prompt: 'Select the right description for a boat arriving right now:',
    audioPhrase: 'Look! The blue ferry is pulling into the pier right now.',
    options: [
      'Look! The blue ferry is pulling into the pier right now.',
      'Look! The blue ferry pulls into the pier every yesterday.',
      'Look! The blue ferry was pulling right now always.',
    ],
    correctAnswer: 'Look! The blue ferry is pulling into the pier right now.',
    coachingNote: 'Use Present Continuous ("is pulling") for visible action happening right now.',
    reviewTag: 'present-continuous',
    lessonId: 'lesson-14',
  },

  // Compass Atoll (B1)
  {
    id: 'ca-ch-1',
    islandId: 'compass-atoll',
    cefr: 'B1',
    topic: 'Time Anchors (for vs since)',
    prompt: 'Choose the natural way to state how long the crew has sailed:',
    audioPhrase: 'Our harbor captain has steered this route for six years.',
    options: [
      'Our harbor captain has steered this route for six years.',
      'Our harbor captain has steered this route since six years.',
      'Our harbor captain steers this route during six years ago.',
    ],
    correctAnswer: 'Our harbor captain has steered this route for six years.',
    coachingNote: 'Pair "for" with measured durations ("for six years") and "since" with starting points.',
    reviewTag: 'present-perfect-duration',
    lessonId: 'lesson-42',
  },
  {
    id: 'ca-ch-2',
    islandId: 'compass-atoll',
    cefr: 'B1',
    topic: 'Navigation Phrasal Verbs',
    prompt: 'Pick the idiomatic verb phrase for starting a sea journey:',
    audioPhrase: 'We set off at sunrise before the midday tide rises.',
    options: [
      'We set off at sunrise before the midday tide rises.',
      'We put off at sunrise toward the open sea.',
      'We make off our suitcases on the boat.',
    ],
    correctAnswer: 'We set off at sunrise before the midday tide rises.',
    coachingNote: '"Set off" means begin a trip; "put off" means postpone.',
    reviewTag: 'phrasal-travel',
    lessonId: 'lesson-58',
  },
  {
    id: 'ca-ch-3',
    islandId: 'compass-atoll',
    cefr: 'B1',
    topic: 'Modal Advice & Seamanship',
    prompt: 'Select the best advice before stepping onto a wet pier:',
    audioPhrase: 'You ought to watch your step because the planks are damp.',
    options: [
      'You ought to watch your step because the planks are damp.',
      'You mustn’t to watch your step on damp planks.',
      'You should watching every step carefully.',
    ],
    correctAnswer: 'You ought to watch your step because the planks are damp.',
    coachingNote: '"Ought to + base verb" gives thoughtful advice; modal verbs never take "-ing" after "should".',
    reviewTag: 'modal-advice',
    lessonId: 'lesson-49',
  },

  // Mist Observatory (B2)
  {
    id: 'mo-ch-1',
    islandId: 'mist-observatory',
    cefr: 'B2',
    topic: 'Second Conditional',
    prompt: 'Complete the hypothetical weather reflection cleanly:',
    audioPhrase: 'If the sea fog cleared early, we would spot every distant beacon.',
    options: [
      'If the sea fog cleared early, we would spot every distant beacon.',
      'If the sea fog would clear early, we spotted every distant beacon.',
      'If the sea fog clears early, we would have spotted tomorrow.',
    ],
    correctAnswer: 'If the sea fog cleared early, we would spot every distant beacon.',
    coachingNote: 'Second Conditional pairs past simple in the "if" clause with "would + base verb" in the result.',
    reviewTag: 'conditionals-b2',
    lessonId: 'lesson-104',
  },
  {
    id: 'mo-ch-2',
    islandId: 'mist-observatory',
    cefr: 'B2',
    topic: 'Perception & Deduction',
    prompt: 'Deduce what must have happened when the lighthouse bell rings softly:',
    audioPhrase: 'The lookout must have spotted an incoming ship through the mist.',
    options: [
      'The lookout must have spotted an incoming ship through the mist.',
      'The lookout can’t spotted an incoming ship through the mist.',
      'The lookout must spotting ships earlier today.',
    ],
    correctAnswer: 'The lookout must have spotted an incoming ship through the mist.',
    coachingNote: 'Use "must have + past participle" for strong logical deduction about a past event.',
    reviewTag: 'modals-deduction',
    lessonId: 'lesson-112',
  },
  {
    id: 'mo-ch-3',
    islandId: 'mist-observatory',
    cefr: 'B2',
    topic: 'Concessive Contrast',
    prompt: 'Pick the sentence using "despite" grammatically:',
    audioPhrase: 'Despite the brisk coastal breeze, the observatory lanterns glowed steadily.',
    options: [
      'Despite the brisk coastal breeze, the observatory lanterns glowed steadily.',
      'Despite it blew briskly, the lanterns glowed steadily.',
      'Although the brisk coastal breeze, lanterns stayed bright.',
    ],
    correctAnswer: 'Despite the brisk coastal breeze, the observatory lanterns glowed steadily.',
    coachingNote: '"Despite" takes a noun phrase or "-ing" gerund, whereas "although" takes a full clause.',
    reviewTag: 'contrast-linkers',
    lessonId: 'lesson-121',
  },

  // Aurora Citadel (C1-C2)
  {
    id: 'ac-ch-1',
    islandId: 'aurora-citadel',
    cefr: 'C1',
    topic: 'Negative Inversion',
    prompt: 'Select the C1–C2 inverted emphasis that reads crisply:',
    audioPhrase: 'Seldom have navigators witnessed so vivid a reflection across the bay.',
    options: [
      'Seldom have navigators witnessed so vivid a reflection across the bay.',
      'Seldom navigators have witnessed such vivid reflection across bay.',
      'Seldom did navigators witnessed a reflection so vivid.',
    ],
    correctAnswer: 'Seldom have navigators witnessed so vivid a reflection across the bay.',
    coachingNote: 'Fronting "Seldom" triggers auxiliary-subject inversion: "Seldom have navigators witnessed...".',
    reviewTag: 'inversion-c1',
    lessonId: 'lesson-210',
  },
  {
    id: 'ac-ch-2',
    islandId: 'aurora-citadel',
    cefr: 'C1',
    topic: 'Mixed Conditional Nuance',
    prompt: 'Link a past archival choice to present harbor safety:',
    audioPhrase: 'Had the architects reinforced that pier, it would withstand winter gales effortlessly today.',
    options: [
      'Had the architects reinforced that pier, it would withstand winter gales effortlessly today.',
      'Had reinforced the architects that pier, it withstands gales today.',
      'If the architects reinforced that pier earlier, it would have withstood today.',
    ],
    correctAnswer: 'Had the architects reinforced that pier, it would withstand winter gales effortlessly today.',
    coachingNote: 'Inverted past unreal condition ("Had + subject + V3") + present result ("would withstand ... today").',
    reviewTag: 'mixed-conditionals',
    lessonId: 'lesson-224',
  },
  {
    id: 'ac-ch-3',
    islandId: 'aurora-citadel',
    cefr: 'C2',
    topic: 'Precision Collocation',
    prompt: 'Choose the most idiomatic academic/maritime phrasing:',
    audioPhrase: 'Clear signals proved instrumental in guiding distant vessels back to port.',
    options: [
      'Clear signals proved instrumental in guiding distant vessels back to port.',
      'Clear signals proved instrumentally to guide ships in harbor.',
      'Clear signals were instrumental for guide distant ships back.',
    ],
    correctAnswer: 'Clear signals proved instrumental in guiding distant vessels back to port.',
    coachingNote: '"Proved instrumental in + -ing" is a crisp C2 collocation meaning decisive in achieving an outcome.',
    reviewTag: 'c2-collocations',
    lessonId: 'lesson-248',
  },
];

export function createDefaultArchipelagoProgress(): ArchipelagoProgressState {
  return {
    currentIslandId: 'lighthouse-port',
    visitedIslandIds: ['lighthouse-port'],
    completedChallengeIds: [],
    litBeaconIslandIds: [],
    totalVoyages: 0,
    isOnIsland: false,
    currentHarborId: 'grand-world',
    voyageStatus: 'skipped',
  };
}

export function getArchipelagoIslandSpec(id: ArchipelagoIslandId): ArchipelagoIslandSpec {
  return (
    MEOWLAND_ARCHIPELAGO_ISLANDS.find((island) => island.id === id) ??
    MEOWLAND_ARCHIPELAGO_ISLANDS[0]
  );
}

export function getArchipelagoIslandChallenges(
  islandId: ArchipelagoIslandId
): ArchipelagoIslandChallenge[] {
  return ARCHIPELAGO_ISLAND_CHALLENGES.filter((c) => c.islandId === islandId);
}

/**
 * Computes walkable terrain height for any island.
 * Meets ocean water (y = 0) smoothly around the coastline and rises evenly
 * to an elevated central terrace so cats walk uphill/downhill without snagging.
 */
export function getArchipelagoIslandTerrainHeight(
  islandId: ArchipelagoIslandId,
  x: number,
  z: number
): number {
  if (islandId === 'lighthouse-port') return 0;
  const spec = getArchipelagoIslandSpec(islandId);
  const dx = x - spec.center.x;
  const dz = z - spec.center.z;
  const r = Math.hypot(dx, dz);
  const edge = Math.max(1, spec.radius - 0.35);
  if (r >= edge) return 0;
  const u = Math.max(0, Math.min(1, 1 - r / edge));
  return Number((spec.peakY * Math.sin(u * Math.PI * 0.5)).toFixed(4));
}

export function clampToArchipelagoIslandBounds(
  pos: Vec3Town,
  islandId: ArchipelagoIslandId
): Vec3Town {
  if (islandId === 'lighthouse-port') return pos;
  const spec = getArchipelagoIslandSpec(islandId);
  const margin = 0.85;
  const minX = spec.center.x - spec.radius + margin;
  const maxX = spec.center.x + spec.radius - margin;
  const minZ = spec.boatDockPos.z + 1.2;
  const maxZ = spec.center.z + spec.radius - margin;
  const cx = Math.max(minX, Math.min(maxX, pos.x));
  const cz = Math.max(minZ, Math.min(maxZ, pos.z));
  const layout = getArchipelagoIslandPhysicsLayout(islandId);
  const res = resolvePointInsideIslandCircleOrPier(cx, cz, spec);
  const baseTerrainY = getArchipelagoIslandTerrainHeight(islandId, res.x, res.z);
  let supportY = baseTerrainY;
  for (const box of layout.boxes) {
    if (
      box.topSurfaceY !== undefined &&
      res.x >= box.minX &&
      res.x <= box.maxX &&
      res.z >= box.minZ &&
      res.z <= box.maxZ &&
      box.topSurfaceY > supportY
    ) {
      supportY = box.topSurfaceY;
    }
  }
  return { x: res.x, y: supportY, z: res.z };
}

function resolvePointInsideIslandCircleOrPier(
  x: number,
  z: number,
  spec: ArchipelagoIslandSpec
): { x: number; z: number } {
  const onPier =
    Math.abs(x - spec.center.x) <= 1.85 &&
    z >= spec.pierStartZ &&
    z <= spec.pierEndZ + 0.5;
  if (onPier) {
    return { x, z };
  }
  const dx = x - spec.center.x;
  const dz = z - spec.center.z;
  const r = Math.hypot(dx, dz);
  const maxWalkR = spec.radius - 0.95;
  if (r <= maxWalkR || r < 1e-5) return { x, z };
  return {
    x: spec.center.x + (dx / r) * maxWalkR,
    z: spec.center.z + (dz / r) * maxWalkR,
  };
}

const layoutCache = new Map<ArchipelagoIslandId, WorldPhysicsLayout>();

export function getArchipelagoIslandPhysicsLayout(
  islandId: ArchipelagoIslandId
): WorldPhysicsLayout {
  const cached = layoutCache.get(islandId);
  if (cached) return cached;

  const spec = getArchipelagoIslandSpec(islandId);
  const terrainHeightAt = (x: number, z: number) =>
    getArchipelagoIslandTerrainHeight(islandId, x, z);

  const cylinders: CylinderCollider[] = [];
  const boxes: BoxCollider[] = [];

  // Walkable wooden pier connecting boat berth cleanly to island shore slope
  const pierMidZ = (spec.pierStartZ + spec.pierEndZ) * 0.5;
  const pierHalfZ = (spec.pierEndZ - spec.pierStartZ) * 0.5;
  boxes.push({
    id: `${spec.id}-pier`,
    label: `${spec.name} Timber Pier`,
    minX: spec.center.x - 1.9,
    maxX: spec.center.x + 1.9,
    minY: -0.9,
    maxY: 0.28,
    minZ: spec.pierStartZ,
    maxZ: spec.pierEndZ,
    topSurfaceY: 0.28,
    stepUpTolerance: 0.35,
    kind: 'pier',
  });
  // Left and right timber pier rails (open north & south ends)
  boxes.push(
    {
      id: `${spec.id}-pier-rail-w`,
      label: `${spec.name} Pier Railing`,
      minX: spec.center.x - 2.15,
      maxX: spec.center.x - 1.78,
      minY: 0,
      maxY: 1.2,
      minZ: pierMidZ - pierHalfZ + 0.15,
      maxZ: pierMidZ + pierHalfZ - 0.2,
      kind: 'wall',
    },
    {
      id: `${spec.id}-pier-rail-e`,
      label: `${spec.name} Pier Railing`,
      minX: spec.center.x + 1.78,
      maxX: spec.center.x + 2.15,
      minY: 0,
      maxY: 1.2,
      minZ: pierMidZ - pierHalfZ + 0.15,
      maxZ: pierMidZ + pierHalfZ - 0.2,
      kind: 'wall',
    }
  );

  // Island Beacon Pedestal (anchored cleanly to peak slope with minYPad)
  const beaconPlinth = createAnchoredCylinderEntity({
    id: `${spec.id}-beacon-pedestal`,
    label: `${spec.name} Beacon Pedestal`,
    x: spec.beaconPos.x,
    z: spec.beaconPos.z,
    radius: 0.95,
    height: 3.4,
    terrainHeightAt,
    sinkOffset: 0.18,
    minYPad: 0.45,
    kind: 'fountain',
  });
  cylinders.push(beaconPlinth.collider);

  // Pavilion / Colonnade Pillars
  for (const pillar of spec.pillars) {
    const entity = createAnchoredCylinderEntity({
      id: pillar.id,
      label: pillar.label,
      x: pillar.x,
      z: pillar.z,
      radius: pillar.radius + 0.06,
      height: pillar.height,
      terrainHeightAt,
      sinkOffset: 0.16,
      minYPad: 0.45,
      kind: 'column',
    });
    cylinders.push(entity.collider);
  }

  // Trees (pine skirt clearance 0.62 * scale on evergreens!)
  for (const tree of spec.trees) {
    const colliderRadius =
      tree.kind === 'pine' ? Number((0.62 * tree.scale).toFixed(2)) : Number((0.36 * tree.scale).toFixed(2));
    const entity = createAnchoredCylinderEntity({
      id: tree.id,
      label: `${spec.name} ${tree.kind === 'pine' ? 'Pine Tree' : tree.kind === 'cypress' ? 'Cypress Tree' : 'Palm Tree'}`,
      x: tree.x,
      z: tree.z,
      radius: colliderRadius,
      height: 3.8 * tree.scale,
      terrainHeightAt,
      sinkOffset: 0.18,
      minYPad: 0.48,
      kind: 'tree',
    });
    cylinders.push(entity.collider);
  }

  // Boulders
  for (const rock of spec.boulders) {
    const entity = createAnchoredCylinderEntity({
      id: rock.id,
      label: `${spec.name} Coastal Boulder`,
      x: rock.x,
      z: rock.z,
      radius: rock.radius,
      height: rock.height + 0.35,
      terrainHeightAt,
      sinkOffset: 0.2,
      minYPad: 0.48,
      kind: 'prop',
    });
    cylinders.push(entity.collider);
  }

  const layout: WorldPhysicsLayout = {
    locationId: spec.id,
    bounds: {
      minX: spec.center.x - spec.radius,
      maxX: spec.center.x + spec.radius,
      minZ: Math.min(spec.pierStartZ, spec.center.z - spec.radius),
      maxZ: spec.center.z + spec.radius,
      margin: 0.75,
    },
    cylinders,
    boxes,
    ramps: [],
    portals: [],
    terrainHeightAt,
  };

  layoutCache.set(islandId, layout);
  return layout;
}

export interface ArchipelagoBoatTrajectory {
  fromId: ArchipelagoIslandId;
  toId: ArchipelagoIslandId;
  startPos: Vec3Town;
  endPos: Vec3Town;
  controlPos: Vec3Town;
  boardingSec: number;
  sailingSec: number;
  arrivingSec: number;
  totalSec: number;
  fromSpawnPos: Vec3Town;
  toSpawnPos: Vec3Town;
}

export interface ArchipelagoBoatFramePose {
  phase: ArchipelagoVoyagePhase;
  tNorm: number;
  boatPos: Vec3Town;
  boatYaw: number;
  catPos: Vec3Town;
  catYaw: number;
  rollRad: number;
  pitchRad: number;
  wakeActive: boolean;
  complete: boolean;
}

export function createArchipelagoBoatTrajectory(
  fromId: ArchipelagoIslandId,
  toId: ArchipelagoIslandId
): ArchipelagoBoatTrajectory {
  const fromSpec = getArchipelagoIslandSpec(fromId);
  const toSpec = getArchipelagoIslandSpec(toId);
  const startPos = { ...fromSpec.boatDockPos };
  const endPos = { ...toSpec.boatDockPos };
  const dist = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);

  // Arc south slightly around Lighthouse breakwater when departing/returning from hub
  const midX = (startPos.x + endPos.x) * 0.5;
  const midZ = (startPos.z + endPos.z) * 0.5 + (fromId === 'lighthouse-port' || toId === 'lighthouse-port' ? 4.5 : -5.5);

  const boardingSec = 0.45;
  const sailingSec = Math.max(1.85, Math.min(3.1, 1.45 + dist * 0.028));
  const arrivingSec = 0.45;

  return {
    fromId,
    toId,
    startPos,
    endPos,
    controlPos: { x: midX, y: 0.04, z: midZ },
    boardingSec,
    sailingSec,
    arrivingSec,
    totalSec: boardingSec + sailingSec + arrivingSec,
    fromSpawnPos: { ...fromSpec.spawnPos },
    toSpawnPos: { ...toSpec.spawnPos },
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function quadBezierDeriv(p0: number, p1: number, p2: number, t: number): number {
  return 2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1);
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function evaluateBoatVoyageFrame(
  trajectory: ArchipelagoBoatTrajectory,
  elapsedSec: number,
  reducedMotion = false
): ArchipelagoBoatFramePose {
  if (reducedMotion || elapsedSec >= trajectory.totalSec) {
    const destSpec = getArchipelagoIslandSpec(trajectory.toId);
    return {
      phase: 'docked',
      tNorm: 1,
      boatPos: { ...trajectory.endPos },
      boatYaw: destSpec.boatDockYaw,
      catPos: { ...trajectory.toSpawnPos },
      catYaw: 0,
      rollRad: 0,
      pitchRad: 0,
      wakeActive: false,
      complete: true,
    };
  }

  const t = Math.max(0, elapsedSec);
  const deckOffsetY = 0.48;

  if (t < trajectory.boardingSec) {
    const p = smoothstep01(t / Math.max(0.01, trajectory.boardingSec));
    const catX = lerp(trajectory.fromSpawnPos.x, trajectory.startPos.x, p);
    const catZ = lerp(trajectory.fromSpawnPos.z, trajectory.startPos.z, p);
    const catY = lerp(trajectory.fromSpawnPos.y, trajectory.startPos.y + deckOffsetY, p) + Math.sin(p * Math.PI) * 0.45;
    const dx = trajectory.controlPos.x - trajectory.startPos.x;
    const dz = trajectory.controlPos.z - trajectory.startPos.z;
    const yaw = Math.atan2(dx, dz);
    return {
      phase: 'boarding',
      tNorm: t / trajectory.totalSec,
      boatPos: { ...trajectory.startPos },
      boatYaw: yaw,
      catPos: { x: catX, y: catY, z: catZ },
      catYaw: yaw,
      rollRad: Math.sin(p * Math.PI) * 0.04,
      pitchRad: 0,
      wakeActive: false,
      complete: false,
    };
  }

  const sailEnd = trajectory.boardingSec + trajectory.sailingSec;
  if (t < sailEnd) {
    const sRaw = (t - trajectory.boardingSec) / Math.max(0.01, trajectory.sailingSec);
    const s = smoothstep01(sRaw);
    const bx = quadBezier(trajectory.startPos.x, trajectory.controlPos.x, trajectory.endPos.x, s);
    const bz = quadBezier(trajectory.startPos.z, trajectory.controlPos.z, trajectory.endPos.z, s);
    const vx = quadBezierDeriv(trajectory.startPos.x, trajectory.controlPos.x, trajectory.endPos.x, s);
    const vz = quadBezierDeriv(trajectory.startPos.z, trajectory.controlPos.z, trajectory.endPos.z, s);
    const boatYaw = Math.atan2(vx, vz);
    const bob = Math.sin(t * 3.8) * 0.05;
    const rollRad = Math.sin(t * 2.9) * 0.055;
    const pitchRad = Math.cos(t * 3.4) * 0.035;

    return {
      phase: 'sailing',
      tNorm: t / trajectory.totalSec,
      boatPos: { x: bx, y: trajectory.startPos.y + bob, z: bz },
      boatYaw,
      catPos: { x: bx, y: trajectory.startPos.y + deckOffsetY + bob, z: bz },
      catYaw: boatYaw,
      rollRad,
      pitchRad,
      wakeActive: true,
      complete: false,
    };
  }

  const aRaw = (t - sailEnd) / Math.max(0.01, trajectory.arrivingSec);
  const a = smoothstep01(aRaw);
  const destSpec = getArchipelagoIslandSpec(trajectory.toId);
  const catX = lerp(trajectory.endPos.x, trajectory.toSpawnPos.x, a);
  const catZ = lerp(trajectory.endPos.z, trajectory.toSpawnPos.z, a);
  const catY = lerp(trajectory.endPos.y + deckOffsetY, trajectory.toSpawnPos.y, a) + Math.sin(a * Math.PI) * 0.42;
  const stepYaw = Math.atan2(trajectory.toSpawnPos.x - trajectory.endPos.x, trajectory.toSpawnPos.z - trajectory.endPos.z);

  return {
    phase: 'arriving',
    tNorm: t / trajectory.totalSec,
    boatPos: { ...trajectory.endPos },
    boatYaw: destSpec.boatDockYaw,
    catPos: { x: catX, y: catY, z: catZ },
    catYaw: a < 0.85 ? stepYaw : 0,
    rollRad: Math.sin(a * Math.PI) * 0.035,
    pitchRad: 0,
    wakeActive: false,
    complete: false,
  };
}

const PREFERRED_TO_ISLAND: Record<PreferredCefrChoice, Exclude<ArchipelagoIslandId, 'lighthouse-port'>> = {
  A1: 'lantern-cove',
  A2: 'lantern-cove',
  'B1+': 'compass-atoll',
};

export function getRecommendedIslandForProgress(
  progress: UserProgress
): Exclude<ArchipelagoIslandId, 'lighthouse-port'> {
  const lit = new Set(progress.meowlandProgress?.archipelago?.litBeaconIslandIds ?? []);
  const baseline = progress.preferredCefrLevel
    ? PREFERRED_TO_ISLAND[progress.preferredCefrLevel]
    : progress.xp >= 1200
      ? 'aurora-citadel'
      : progress.xp >= 650
        ? 'mist-observatory'
        : progress.xp >= 260
          ? 'compass-atoll'
          : 'lantern-cove';

  if (!lit.has(baseline)) return baseline;
  const nextUnlit = ARCHIPELAGO_OFFSHORE_IDS.find((id) => !lit.has(id));
  return nextUnlit ?? baseline;
}

export function resolveBoatDestinationFromText(
  rawText: string,
  currentIslandId: ArchipelagoIslandId = 'lighthouse-port',
  recommendedIslandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'> = 'lantern-cove'
): { action: 'sail' | 'return'; destinationId: ArchipelagoIslandId } | null {
  const cleaned = rawText
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;

  const hasBoatOrSailIntent =
    /\b(sail|sailing|boat|ferry|voyage|ship|row|paddle|embark|board)\b/.test(cleaned);
  const hasReturnIntent =
    /\b(return|go back|head back|come back|sail back|back)\b/.test(cleaned);
  const mentionsMainland =
    /\b(mainland|lighthouse(?:\s*port)?|harbor|harbour|port|dock|quay|jetty|home)\b/.test(
      cleaned
    );

  // Explicit named offshore islands
  const islandPatterns: Array<{
    id: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
    re: RegExp;
  }> = [
    { id: 'lantern-cove', re: /\blantern(?:\s*cove)?\b/ },
    { id: 'compass-atoll', re: /\bcompass(?:\s*atoll)?\b/ },
    { id: 'mist-observatory', re: /\bmist(?:\s*observatory)?\b/ },
    { id: 'aurora-citadel', re: /\baurora(?:\s*citadel)?\b/ },
  ];

  // Return to mainland / dock commands (priority when mentioning mainland or sailing back from an island)
  if (
    (hasReturnIntent && (mentionsMainland || hasBoatOrSailIntent || currentIslandId !== 'lighthouse-port')) ||
    (hasBoatOrSailIntent && mentionsMainland && !/\bisland\b/.test(cleaned))
  ) {
    if (
      mentionsMainland ||
      hasBoatOrSailIntent ||
      /\b(go back|return|sail back|head back)\b/.test(cleaned)
    ) {
      return { action: 'return', destinationId: 'lighthouse-port' };
    }
  }

  for (const entry of islandPatterns) {
    if (entry.re.test(cleaned) && (hasBoatOrSailIntent || /\b(go|head|walk|visit|travel|cross)\b/.test(cleaned) || cleaned === entry.id)) {
      return { action: 'sail', destinationId: entry.id };
    }
  }

  // Generic "sail to island" / "take the boat"
  if (hasBoatOrSailIntent && /\b(island|islands|archipelago|across|out)\b/.test(cleaned)) {
    return { action: 'sail', destinationId: recommendedIslandId };
  }

  if (hasBoatOrSailIntent && /\b(to)\b/.test(cleaned) && currentIslandId === 'lighthouse-port') {
    return { action: 'sail', destinationId: recommendedIslandId };
  }

  if (hasBoatOrSailIntent && currentIslandId !== 'lighthouse-port' && !islandPatterns.some((e) => e.re.test(cleaned))) {
    return { action: 'return', destinationId: 'lighthouse-port' };
  }

  return null;
}

export function recordArchipelagoVoyageInProgress(
  prev: UserProgress,
  destIslandId: ArchipelagoIslandId,
  harborId = 'grand-world'
): UserProgress {
  return updateMeowlandProgressInProgress(prev, (cur) => {
    const base = cur.archipelago ?? createDefaultArchipelagoProgress();
    const visited = Array.from(new Set([...base.visitedIslandIds, destIslandId]));
    const isOnIsland = destIslandId !== 'lighthouse-port';
    return {
      ...cur,
      archipelago: {
        ...base,
        currentIslandId: destIslandId,
        visitedIslandIds: visited,
        totalVoyages: base.totalVoyages + (base.currentIslandId === destIslandId ? 0 : 1),
        isOnIsland,
        currentHarborId: harborId,
        voyageStatus: isOnIsland ? 'boarded' : 'returned',
      },
    };
  });
}

export function completeIslandChallengeInProgress(
  prev: UserProgress,
  payload: {
    challengeId: string;
    selectedOption: string;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  correct: boolean;
  awardedXp: number;
  awardedCoins: number;
  beaconJustLit: boolean;
  newlyUnlockedOutfits: CatOutfitId[];
} {
  const challenge = ARCHIPELAGO_ISLAND_CHALLENGES.find((c) => c.id === payload.challengeId);
  if (!challenge) {
    return {
      nextProgress: prev,
      correct: false,
      awardedXp: 0,
      awardedCoins: 0,
      beaconJustLit: false,
      newlyUnlockedOutfits: [],
    };
  }

  const todayIso = payload.todayIso ?? getTodayIso();
  const correct = payload.selectedOption.trim() === challenge.correctAnswer;

  if (!correct) {
    const missedNext = enqueueStumbleItemInProgress(prev, {
      id: `archipelago-${challenge.id}`,
      lessonId: challenge.lessonId,
      exerciseId: `archipelago-${challenge.id}`,
      reviewTag: challenge.reviewTag,
      prompt: challenge.prompt,
      correctAnswer: challenge.correctAnswer,
      missed: true,
      sourceKind: 'game',
      todayIso,
    });
    return {
      nextProgress: {
        ...missedNext,
        totalAnswers: (missedNext.totalAnswers ?? 0) + 1,
      },
      correct: false,
      awardedXp: 0,
      awardedCoins: 0,
      beaconJustLit: false,
      newlyUnlockedOutfits: [],
    };
  }

  const baseArch = prev.meowlandProgress?.archipelago ?? createDefaultArchipelagoProgress();
  const alreadyCompleted = baseArch.completedChallengeIds.includes(challenge.id);
  const completedChallengeIds = Array.from(
    new Set([...baseArch.completedChallengeIds, challenge.id])
  );

  const islandChallengeIds = getArchipelagoIslandChallenges(challenge.islandId).map((c) => c.id);
  const islandAllSolved = islandChallengeIds.every((id) => completedChallengeIds.includes(id));
  const beaconWasLit = baseArch.litBeaconIslandIds.includes(challenge.islandId);
  const beaconJustLit = islandAllSolved && !beaconWasLit;
  const litBeaconIslandIds: ArchipelagoIslandId[] = beaconJustLit
    ? [...baseArch.litBeaconIslandIds, challenge.islandId]
    : [...baseArch.litBeaconIslandIds];

  // Award proportional XP + Coins through canonical activity pipeline
  const xpReward = alreadyCompleted ? 5 : beaconJustLit ? 32 : 18;
  const coinReward = alreadyCompleted ? 3 : beaconJustLit ? 22 : 10;

  let next = updateMeowlandProgressInProgress(prev, (cur) => {
    const curArch = cur.archipelago ?? createDefaultArchipelagoProgress();
    return {
      ...cur,
      archipelago: {
        ...curArch,
        completedChallengeIds,
        litBeaconIslandIds,
      },
    };
  });

  // Unlock sailor milestones cleanly as beacons illuminate
  const newlyUnlockedOutfits: CatOutfitId[] = [];
  const nextOwned = [...next.ownedOutfitIds];
  for (const milestone of ARCHIPELAGO_SAILOR_MILESTONES) {
    if (litBeaconIslandIds.length >= milestone.requiredBeacons && !nextOwned.includes(milestone.outfitId)) {
      nextOwned.push(milestone.outfitId);
      newlyUnlockedOutfits.push(milestone.outfitId);
    }
  }
  next = {
    ...next,
    ownedOutfitIds: nextOwned,
    totalCorrectAnswers: (next.totalCorrectAnswers ?? 0) + 1,
    totalAnswers: (next.totalAnswers ?? 0) + 1,
  };

  const awarded = awardActivityProgress(next, {
    xpReward,
    coinReward,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });

  return {
    nextProgress: {
      ...awarded.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(awarded.nextProgress),
    },
    correct: true,
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    beaconJustLit,
    newlyUnlockedOutfits,
  };
}
