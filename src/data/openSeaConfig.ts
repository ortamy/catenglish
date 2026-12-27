import type { ArchipelagoIslandId } from '../types/learning.ts';

export const OPEN_SEA_WORLD_SEED = 20261225;
export const OPEN_SEA_CHUNK_SIZE = 120;
export const OPEN_SEA_FOG_CELL_SIZE = 48;

export const OPEN_SEA_BOUNDS = {
  minX: -492,
  maxX: 512,
  minZ: 42,
  maxZ: 552,
} as const;

export const SEA_BASIN_BOUNDARY = {
  centerX: 10,
  centerZ: 296,
  rx: 496,
  rz: 252,
  exponent: 3.2,
  softWarningWidth: 32,
  hullClearance: 2.5,
  cliffRingMinPad: 11,
  cliffRingMaxPad: 112,
} as const;

export interface SeaLanguageQuestion {
  id: string;
  skillTag: string;
  prompt: string;
  audioPhrase: string;
  options: [string, string, string];
  correctAnswer: string;
  coachingNote: string;
  reviewTag: string;
  lessonId: string;
  wordKey: string;
}

export interface SeaMerchantConfig {
  id: string;
  name: string;
  vesselTitle: string;
  tierLabel: 'A1–A2' | 'B1–B2';
  accentHex: string;
  route: Array<{ x: number; z: number }>;
  speed: number;
  dockRadius: number;
  itemOffered: {
    label: string;
    basePrice: number;
    discountedPrice: number;
    planksBonus: number;
    cardFragmentBonus: number;
    cargoBonusOnSuccess: number;
  };
  dialogueIntro: string;
  dialogueTranslationRu: string;
  bargainQuestion: SeaLanguageQuestion;
}

export interface SeaPirateConfig {
  id: string;
  name: string;
  rank: 'sailor' | 'captain';
  outfitStyle: 'striped-bandana' | 'tricorne-coat';
  tierLabel: 'A1–A2' | 'B2–C1';
  accentHex: string;
  center: { x: number; z: number };
  patrolRadius: number;
  speed: number;
  aggroRadius: number;
  coinReward: number;
  xpReward: number;
  plankReward: number;
  fragmentReward: number;
  hullDamageOnMiss: number;
  shieldSlots: SeaLanguageQuestion[];
}

export interface SeaDerelictConfig {
  id: string;
  name: string;
  pos: { x: number; z: number };
  yaw: number;
  dockRadius: number;
  coinReward: number;
  xpReward: number;
  plankReward: number;
  fragmentReward: number;
  scenes: [
    {
      title: string;
      narrative: string;
      translationHintRu: string;
      question: SeaLanguageQuestion;
    },
    {
      title: string;
      narrative: string;
      translationHintRu: string;
      question: SeaLanguageQuestion;
    },
  ];
}

export interface SeaMicroIslandConfig {
  id: string;
  kind: 'lighthouse-outpost' | 'smuggler-cove' | 'riddle-atoll';
  name: string;
  subtitle: string;
  pos: { x: number; z: number };
  radius: number;
  dockRadius: number;
  accentHex: string;
  repairAmount: number;
  coinReward: number;
  xpReward: number;
  quickWords: Array<{ word: string; gloss: string; example: string }>;
  question: SeaLanguageQuestion;
}

export interface SeaWhirlpoolConfig {
  id: string;
  name: string;
  pos: { x: number; z: number };
  outerRadius: number;
  innerRadius: number;
  pullStrength: number;
  swirlStrength: number;
  crewCommands: Array<{
    id: string;
    command: string;
    audioPhrase: string;
    hint: string;
    prompt: string;
    options: [string, string, string];
    correctAnswer: string;
  }>;
}

export interface SeaWeatherZoneConfig {
  id: string;
  kind: 'fog' | 'storm';
  name: string;
  pos: { x: number; z: number };
  radius: number;
  fogNear: number;
  fogFar: number;
  fogHex: number;
  bearingHint: string;
  targetIslandId: ArchipelagoIslandId;
}

export interface SeaBottleQuestConfig {
  id: string;
  title: string;
  targetIslandId: ArchipelagoIslandId;
  clueText: string;
  coinReward: number;
  xpReward: number;
  question: SeaLanguageQuestion;
}

export const SEA_MERCHANTS: readonly SeaMerchantConfig[] = [
  {
    id: 'merchant-biscuit',
    name: 'Captain Biscuit',
    vesselTitle: 'Sunbeam Lantern Brig',
    tierLabel: 'A1–A2',
    accentHex: '#F59E0B',
    route: [
      { x: -16, z: 92 },
      { x: 34, z: 112 },
      { x: 18, z: 152 },
      { x: -48, z: 128 },
    ],
    speed: 4.0,
    dockRadius: 15,
    itemOffered: {
      label: 'Shipyard Supply Crate (Planks + Card Fragment)',
      basePrice: 30,
      discountedPrice: 18,
      planksBonus: 2,
      cardFragmentBonus: 1,
      cargoBonusOnSuccess: 1,
    },
    dialogueIntro:
      'Ahoy, traveler! Fair winds fill my lantern sails. Strike a clever bargain and I will cut the price.',
    dialogueTranslationRu:
      'Эй, путник! Попутный ветер надувает мои паруса. Договорись умело — и я скину цену.',
    bargainQuestion: {
      id: 'bargain-biscuit-1',
      skillTag: 'Polite Bargaining',
      prompt: 'Choose the most natural phrase to negotiate a friendly discount:',
      audioPhrase: 'Could you cut me a fair deal on those sturdy planks?',
      options: [
        'Could you cut me a fair deal on those sturdy planks?',
        'Would you drop the planks into ocean for free please?',
        'Give me cheap wood right now without saying hello.',
      ],
      correctAnswer: 'Could you cut me a fair deal on those sturdy planks?',
      coachingNote: '"Cut me a fair deal" is a warm, idiomatic way to negotiate a better price.',
      reviewTag: 'A2 · Bargaining Idioms',
      lessonId: 'polite-requests-could-would',
      wordKey: 'cut a fair deal',
    },
  },
  {
    id: 'merchant-saffron',
    name: 'Madam Saffron',
    vesselTitle: 'Spice & Chart Schooner',
    tierLabel: 'B1–B2',
    accentHex: '#EC4899',
    route: [
      { x: 86, z: 102 },
      { x: 204, z: 106 },
      { x: 246, z: 140 },
      { x: 114, z: 144 },
    ],
    speed: 4.4,
    dockRadius: 15,
    itemOffered: {
      label: 'Cartographer Pack (2 Planks + 2 Fragments)',
      basePrice: 40,
      discountedPrice: 24,
      planksBonus: 2,
      cardFragmentBonus: 2,
      cargoBonusOnSuccess: 1,
    },
    dialogueIntro:
      'Fresh sea charts and cedar timber aboard! Impress my crew with precise trade English.',
    dialogueTranslationRu:
      'На борту свежие морские карты и кедровые доски! Впечатли команду точным английским.',
    bargainQuestion: {
      id: 'bargain-saffron-1',
      skillTag: 'Trade Idioms',
      prompt: 'Pick the idiom meaning "reach a mutually fair agreement":',
      audioPhrase: 'Let us meet halfway on the price and shake on it.',
      options: [
        'Let us meet halfway on the price and shake on it.',
        'Let us throw halfway of the coins into the wake.',
        'Let us walk halfway out of the harbor before paying.',
      ],
      correctAnswer: 'Let us meet halfway on the price and shake on it.',
      coachingNote: '"Meet halfway" means compromise so both buyer and seller are satisfied.',
      reviewTag: 'B1 · Negotiation Idioms',
      lessonId: 'b2-conditionals-hindsight',
      wordKey: 'meet halfway',
    },
  },
];

export const SEA_PIRATES: readonly SeaPirateConfig[] = [
  {
    id: 'pirate-sailor-moss',
    name: 'Deckhand Moss',
    rank: 'sailor',
    outfitStyle: 'striped-bandana',
    tierLabel: 'A1–A2',
    accentHex: '#EF4444',
    center: { x: -64, z: 158 },
    patrolRadius: 14,
    speed: 3.4,
    aggroRadius: 21,
    coinReward: 28,
    xpReward: 40,
    plankReward: 1,
    fragmentReward: 1,
    hullDamageOnMiss: 16,
    shieldSlots: [
      {
        id: 'p-moss-1',
        skillTag: 'Articles',
        prompt: 'Break the shield! Choose the correct article:',
        audioPhrase: 'The lookout spotted an anchor resting on the reef.',
        options: [
          'The lookout spotted an anchor resting on the reef.',
          'The lookout spotted a anchor resting on the reef.',
          'The lookout spotted anchor resting on a water.',
        ],
        correctAnswer: 'The lookout spotted an anchor resting on the reef.',
        coachingNote: 'Use "an" before vowel sounds like "anchor".',
        reviewTag: 'A1 · Articles (a/an)',
        lessonId: 'in-on-at',
        wordKey: 'an anchor',
      },
      {
        id: 'p-moss-2',
        skillTag: 'Prepositions',
        prompt: 'Parry the oar! Select the right sea preposition:',
        audioPhrase: 'Our wooden dinghy glided smoothly across the calm bay.',
        options: [
          'Our wooden dinghy glided smoothly across the calm bay.',
          'Our wooden dinghy glided smoothly inside under the bay.',
          'Our wooden dinghy glided smoothly between into bay.',
        ],
        correctAnswer: 'Our wooden dinghy glided smoothly across the calm bay.',
        coachingNote: '"Across" describes moving from one side of a water surface to the other.',
        reviewTag: 'A2 · Prepositions',
        lessonId: 'in-on-at',
        wordKey: 'across the bay',
      },
      {
        id: 'p-moss-3',
        skillTag: 'Tenses',
        prompt: 'Final volley! Pick the grammatically sound past action:',
        audioPhrase: 'Yesterday the sailors hauled the soaked rope onto the deck.',
        options: [
          'Yesterday the sailors hauled the soaked rope onto the deck.',
          'Yesterday the sailors are hauling the rope onto deck.',
          'Yesterday the sailors haul the soaked rope tomorrow.',
        ],
        correctAnswer: 'Yesterday the sailors hauled the soaked rope onto the deck.',
        coachingNote: 'Completed past events with "yesterday" require the past simple ("hauled").',
        reviewTag: 'A2 · Past Simple',
        lessonId: 'present-simple',
        wordKey: 'hauled',
      },
    ],
  },
  {
    id: 'pirate-sailor-brine',
    name: 'Bosun Brine',
    rank: 'sailor',
    outfitStyle: 'striped-bandana',
    tierLabel: 'A1–A2',
    accentHex: '#F97316',
    center: { x: 58, z: 164 },
    patrolRadius: 15,
    speed: 3.6,
    aggroRadius: 21,
    coinReward: 32,
    xpReward: 44,
    plankReward: 2,
    fragmentReward: 1,
    hullDamageOnMiss: 18,
    shieldSlots: [
      {
        id: 'p-brine-1',
        skillTag: 'Daily Vocab',
        prompt: 'Choose the exact word for the rope that ties a boat to a pier:',
        audioPhrase: 'Fasten the mooring line tightly to the wooden bollard.',
        options: [
          'Fasten the mooring line tightly to the wooden bollard.',
          'Fasten the pillow blanket tightly to the wooden mast.',
          'Fasten the teapot spoon tightly to the harbor fog.',
        ],
        correctAnswer: 'Fasten the mooring line tightly to the wooden bollard.',
        coachingNote: 'A "mooring line" secures a vessel to a pier or dock bollard.',
        reviewTag: 'A2 · Sea Vocabulary',
        lessonId: 'phrasal-verbs-picture',
        wordKey: 'mooring line',
      },
      {
        id: 'p-brine-2',
        skillTag: 'Prepositions',
        prompt: 'Select the accurate phrase about sheltering from wind:',
        audioPhrase: 'The crew sheltered behind the rocky cliff during the squall.',
        options: [
          'The crew sheltered behind the rocky cliff during the squall.',
          'The crew sheltered above of cliff at squall.',
          'The crew sheltered beside under rocky cliff since squall.',
        ],
        correctAnswer: 'The crew sheltered behind the rocky cliff during the squall.',
        coachingNote: '"Behind" marks physical cover; "during" frames the period of the storm.',
        reviewTag: 'A2 · Place & Time',
        lessonId: 'in-on-at',
        wordKey: 'during the squall',
      },
      {
        id: 'p-brine-3',
        skillTag: 'Present Continuous',
        prompt: 'Pick the natural sentence describing action right now:',
        audioPhrase: 'Look! The lighthouse beam is sweeping over the harbor.',
        options: [
          'Look! The lighthouse beam is sweeping over the harbor.',
          'Look! The lighthouse beam swept right now over harbor.',
          'Look! The lighthouse beam sweep always right now.',
        ],
        correctAnswer: 'Look! The lighthouse beam is sweeping over the harbor.',
        coachingNote: 'Use "is + -ing" for events happening at the moment of speaking ("Look!").',
        reviewTag: 'A1 · Present Continuous',
        lessonId: 'present-simple',
        wordKey: 'is sweeping',
      },
    ],
  },
  {
    id: 'pirate-captain-squall',
    name: 'Captain Ironwhisker',
    rank: 'captain',
    outfitStyle: 'tricorne-coat',
    tierLabel: 'B2–C1',
    accentHex: '#9333EA',
    center: { x: 102, z: 356 },
    patrolRadius: 14,
    speed: 4.1,
    aggroRadius: 24,
    coinReward: 55,
    xpReward: 78,
    plankReward: 2,
    fragmentReward: 2,
    hullDamageOnMiss: 22,
    shieldSlots: [
      {
        id: 'p-squall-1',
        skillTag: 'Phrasal Verbs',
        prompt: 'Captain shield I! Which phrasal verb means "cancel or postpone the raid"?',
        audioPhrase: 'Due to heavy fog, the captain had to call off the raid.',
        options: [
          'Due to heavy fog, the captain had to call off the raid.',
          'Due to heavy fog, the captain had to call in the raid.',
          'Due to heavy fog, the captain had to call after the raid.',
        ],
        correctAnswer: 'Due to heavy fog, the captain had to call off the raid.',
        coachingNote: '"Call off" means cancel a planned event or action.',
        reviewTag: 'B2 · Phrasal Verbs',
        lessonId: 'phrasal-verbs-picture',
        wordKey: 'call off',
      },
      {
        id: 'p-squall-2',
        skillTag: 'False Friends',
        prompt: 'Captain shield II! Pick the accurate English word for "actually" (not "currently"):',
        audioPhrase: 'The old chart actually points to a hidden reef, not treasure.',
        options: [
          'The old chart actually points to a hidden reef, not treasure.',
          'The old chart currently means in fact to a reef today.',
          'The old chart eventually means really true yesterday.',
        ],
        correctAnswer: 'The old chart actually points to a hidden reef, not treasure.',
        coachingNote: '"Actually" means "in fact / really", whereas "currently" means "right now".',
        reviewTag: 'B2 · False Friends',
        lessonId: 'c1-register-hedging',
        wordKey: 'actually vs currently',
      },
      {
        id: 'p-squall-3',
        skillTag: 'Maritime Idioms',
        prompt: 'Captain shield III! Choose the idiom meaning "learn the basic skills of sailing":',
        audioPhrase: 'New deckhands need a week to learn the ropes aboard.',
        options: [
          'New deckhands need a week to learn the ropes aboard.',
          'New deckhands need a week to eat the ropes aboard.',
          'New deckhands need a week to tie the fog aboard.',
        ],
        correctAnswer: 'New deckhands need a week to learn the ropes aboard.',
        coachingNote: '"Learn the ropes" originated from sailing and means master the fundamentals.',
        reviewTag: 'B2 · Idioms',
        lessonId: 'b2-conditionals-hindsight',
        wordKey: 'learn the ropes',
      },
      {
        id: 'p-squall-4',
        skillTag: 'Listening Nuance',
        prompt: 'Final shield! Select the exact deduction matching the captain’s log:',
        audioPhrase: 'The crate must have slipped overboard before dawn broke.',
        options: [
          'The crate must have slipped overboard before dawn broke.',
          'The crate can have slip overboard before dawn broke.',
          'The crate should slipped overboard right now.',
        ],
        correctAnswer: 'The crate must have slipped overboard before dawn broke.',
        coachingNote: '"Must have + past participle" expresses strong deduction about the past.',
        reviewTag: 'C1 · Modal Deduction',
        lessonId: 'b2-modal-perfects-blueprint',
        wordKey: 'must have slipped',
      },
    ],
  },
];

export const SEA_DERELICTS: readonly SeaDerelictConfig[] = [
  {
    id: 'derelict-bellwether',
    name: 'Drifting Brig "Bellwether"',
    pos: { x: -112, z: 122 },
    yaw: 0.65,
    dockRadius: 15,
    coinReward: 38,
    xpReward: 50,
    plankReward: 2,
    fragmentReward: 2,
    scenes: [
      {
        title: 'Scene I · Damp Captain’s Log',
        narrative: 'A water-stained journal lies beside the helm. Translate the key warning accurately.',
        translationHintRu: 'Промокший журнал лежит у штурвала. Точно переведите предупреждение.',
        question: {
          id: 'derelict-bw-1',
          skillTag: 'Reading',
          prompt: 'Which note correctly conveys "Keep clear of the eastern shoals at low tide"?',
          audioPhrase: 'Keep clear of the eastern shoals when the tide runs low.',
          options: [
            'Stay well away from shallow eastern sandbanks during low tide.',
            'Anchor directly atop eastern sandbanks during strong waves.',
            'Sail east rapidly whenever water drops below the keel.',
          ],
          correctAnswer: 'Stay well away from shallow eastern sandbanks during low tide.',
          coachingNote: '"Keep clear of" means avoid approaching a hazard; "shoals" are shallow banks.',
          reviewTag: 'B1 · Reading',
          lessonId: 'prepositions-of-place-metaphorical',
          wordKey: 'keep clear of shoals',
        },
      },
      {
        title: 'Scene II · Sealed Cargo Locker',
        narrative: 'You pry open a brass locker holding planks and a coded English parcel tag.',
        translationHintRu: 'Вы открываете латунный ящик с досками и английской биркой груза.',
        question: {
          id: 'derelict-bw-2',
          skillTag: 'Vocabulary',
          prompt: 'What does "fragile · handle with care" instruct the crew to do?',
          audioPhrase: 'Mark the lantern glass fragile and handle it with care.',
          options: [
            'Lift it gently because it can break easily.',
            'Stack heavy anchors on top of it immediately.',
            'Leave it unlocked in the rain overnight.',
          ],
          correctAnswer: 'Lift it gently because it can break easily.',
          coachingNote: '"Fragile" warns that an item breaks easily and requires gentle handling.',
          reviewTag: 'A2 · Practical Tags',
          lessonId: 'polite-requests-could-would',
          wordKey: 'fragile',
        },
      },
    ],
  },
];

export const SEA_MICRO_ISLANDS: readonly SeaMicroIslandConfig[] = [
  {
    id: 'micro-lighthouse-spire',
    kind: 'lighthouse-outpost',
    name: 'Beacon Watch Outpost',
    subtitle: 'Hull repair · Quick 3-word drill',
    pos: { x: 24, z: 122 },
    radius: 7.5,
    dockRadius: 15,
    accentHex: '#10B981',
    repairAmount: 45,
    coinReward: 12,
    xpReward: 25,
    quickWords: [
      { word: 'hull', gloss: 'body of a ship', example: 'Check the hull for scratches.' },
      { word: 'beacon', gloss: 'guiding signal light', example: 'Follow the beacon through fog.' },
      { word: 'helm', gloss: 'steering wheel', example: 'Take the helm steady now.' },
    ],
    question: {
      id: 'micro-lh-1',
      skillTag: 'Quick Drill',
      prompt: 'Which word names the guiding tower light seen through thick sea fog?',
      audioPhrase: 'The bright beacon guides small boats safely past the reef.',
      options: ['beacon', 'anchor', 'rudder'],
      correctAnswer: 'beacon',
      coachingNote: 'A "beacon" sends a visible signal light to guide sailors at night or in fog.',
      reviewTag: 'A2 · Maritime Words',
      lessonId: 'in-on-at',
      wordKey: 'beacon',
    },
  },
  {
    id: 'micro-smuggler-cove',
    kind: 'smuggler-cove',
    name: 'Driftwood Cove',
    subtitle: 'Repair & rare card fragments',
    pos: { x: -196, z: 130 },
    radius: 8.5,
    dockRadius: 16,
    accentHex: '#F59E0B',
    repairAmount: 35,
    coinReward: 22,
    xpReward: 34,
    quickWords: [
      { word: 'cove', gloss: 'small sheltered bay', example: 'We anchored inside the quiet cove.' },
      { word: 'barter', gloss: 'trade without money', example: 'Merchants barter spices for planks.' },
      { word: 'cargo', gloss: 'goods carried by ship', example: 'Secure the cargo before dusk.' },
    ],
    question: {
      id: 'micro-sc-1',
      skillTag: 'Vocabulary',
      prompt: 'What is "a small sheltered bay where boats hide from wind"?',
      audioPhrase: 'The ferry slipped into the quiet cove before sunset.',
      options: ['cove', 'mast', 'compass'],
      correctAnswer: 'cove',
      coachingNote: 'A "cove" is a sheltered coastal recess ideal for safe anchoring.',
      reviewTag: 'B1 · Geography',
      lessonId: 'prepositions-of-place-metaphorical',
      wordKey: 'cove',
    },
  },
  {
    id: 'micro-riddle-atoll',
    kind: 'riddle-atoll',
    name: 'Echo Riddle Rock',
    subtitle: 'Context word puzzle & bonus coins',
    pos: { x: 282, z: 176 },
    radius: 7.5,
    dockRadius: 16,
    accentHex: '#38BDF8',
    repairAmount: 30,
    coinReward: 26,
    xpReward: 40,
    quickWords: [
      { word: 'bearing', gloss: 'compass direction', example: 'Hold a steady southern bearing.' },
      { word: 'squall', gloss: 'sudden sharp wind gust', example: 'A brief squall crossed the bay.' },
      { word: 'drift', gloss: 'float slowly off course', example: 'Do not let the dinghy drift.' },
    ],
    question: {
      id: 'micro-ra-1',
      skillTag: 'Context Puzzle',
      prompt: 'Solve the riddle: "I have no voice, yet I always point toward the North."',
      audioPhrase: 'Check your compass bearing before crossing the mist bank.',
      options: ['compass', 'sail', 'knot'],
      correctAnswer: 'compass',
      coachingNote: 'A "compass" guides your bearing by aligning its needle with magnetic north.',
      reviewTag: 'B1 · Word Riddles',
      lessonId: 'modal-verbs-nuance',
      wordKey: 'compass bearing',
    },
  },
];

export const SEA_WHIRLPOOLS: readonly SeaWhirlpoolConfig[] = [
  {
    id: 'whirlpool-central',
    name: 'Swirling Maw',
    pos: { x: -116, z: 158 },
    outerRadius: 18,
    innerRadius: 6.5,
    pullStrength: 8.2,
    swirlStrength: 5.5,
    crewCommands: [
      {
        id: 'wc-1',
        command: 'Hard to port!',
        audioPhrase: 'Hard to port! Steer away from the current!',
        hint: 'Turn sharply left to break the vortex spin.',
        prompt: 'Crew shout! Which command turns the boat sharply LEFT?',
        options: ['Hard to port!', 'Drop the cargo!', 'Dim the lantern!'],
        correctAnswer: 'Hard to port!',
      },
      {
        id: 'wc-2',
        command: 'Full sail ahead!',
        audioPhrase: 'Full sail ahead! Catch the wind!',
        hint: 'Boost forward speed to escape the outer rim.',
        prompt: 'Final push! Which order gives maximum forward speed?',
        options: ['Full sail ahead!', 'Reef the sails!', 'Sleep below deck!'],
        correctAnswer: 'Full sail ahead!',
      },
    ],
  },
  {
    id: 'whirlpool-east',
    name: 'Tidal Eddy',
    pos: { x: 266, z: 356 },
    outerRadius: 19,
    innerRadius: 6.5,
    pullStrength: 8.8,
    swirlStrength: 6.0,
    crewCommands: [
      {
        id: 'wc-3',
        command: 'Hard to starboard!',
        audioPhrase: 'Hard to starboard! Clear the eddy now!',
        hint: 'Turn sharply right to break outward.',
        prompt: 'Vortex rising! Which order turns the bow sharply RIGHT?',
        options: ['Hard to starboard!', 'Stop rowing!', 'Cut the compass!'],
        correctAnswer: 'Hard to starboard!',
      },
      {
        id: 'wc-4',
        command: 'Brace for the crest!',
        audioPhrase: 'Brace for the crest and hold the wheel steady!',
        hint: 'Steady the hull over the breaking wave.',
        prompt: 'Which crew call prepares everyone to steady the boat?',
        options: ['Brace for the crest!', 'Pass the soup!', 'Fold the map!'],
        correctAnswer: 'Brace for the crest!',
      },
    ],
  },
];

export const SEA_WEATHER_ZONES: readonly SeaWeatherZoneConfig[] = [
  {
    id: 'weather-mist-bank',
    kind: 'fog',
    name: 'Lantern Mist Bank',
    pos: { x: -78, z: 236 },
    radius: 44,
    fogNear: 28,
    fogFar: 135,
    fogHex: 0xcbd5e1,
    bearingHint: 'Thick fog ahead — follow the Lantern Cove beacon to the west or Compass Atoll east.',
    targetIslandId: 'lantern-cove',
  },
  {
    id: 'weather-squall-front',
    kind: 'storm',
    name: 'Northern Squall Front',
    pos: { x: 118, z: 326 },
    radius: 48,
    fogNear: 24,
    fogFar: 120,
    fogHex: 0x475569,
    bearingHint: 'Squall reducing sightlines — keep the Frost Hearth glow on your starboard bow.',
    targetIslandId: 'frost-hearth',
  },
];

export const SEA_BOTTLE_QUESTS: readonly SeaBottleQuestConfig[] = [
  {
    id: 'bottle-lantern-clue',
    title: 'Glass Bottle · West Wind Note',
    targetIslandId: 'lantern-cove',
    clueText: 'Next lesson tip: Head southwest toward Lantern Cove for everyday A1–A2 harbor dialogues.',
    coinReward: 18,
    xpReward: 28,
    question: {
      id: 'q-bottle-1',
      skillTag: 'Translation',
      prompt: 'Choose the clearest meaning of "Cast off at sunrise before the gale arrives."',
      audioPhrase: 'Cast off at sunrise before the gale arrives.',
      options: [
        'Leave the harbor at dawn before the strong wind reaches us.',
        'Paint the boat orange after the storm stops.',
        'Drop two anchors inside the bay until sunset.',
      ],
      correctAnswer: 'Leave the harbor at dawn before the strong wind reaches us.',
      coachingNote: '"Cast off" means untie mooring ropes and depart; a "gale" is a very strong wind.',
      reviewTag: 'A2 · Sea Expressions',
      lessonId: 'phrasal-verbs-picture',
      wordKey: 'cast off',
    },
  },
  {
    id: 'bottle-compass-clue',
    title: 'Corked Bottle · Atoll Bearing',
    targetIslandId: 'compass-atoll',
    clueText: 'Next lesson tip: Hold due south to reach Compass Atoll (B1 phrasal & travel English).',
    coinReward: 20,
    xpReward: 32,
    question: {
      id: 'q-bottle-2',
      skillTag: 'Translation',
      prompt: 'What does "We barely made it back to port before dusk" imply?',
      audioPhrase: 'We barely made it back to port before dusk.',
      options: [
        'We reached the harbor just in time, almost too late.',
        'We stayed away from the harbor for three full weeks.',
        'We arrived early with plenty of time to spare.',
      ],
      correctAnswer: 'We reached the harbor just in time, almost too late.',
      coachingNote: '"Barely" signals achieving something by a very narrow margin.',
      reviewTag: 'B1 · Adverbs of Degree',
      lessonId: 'modal-verbs-nuance',
      wordKey: 'barely made it',
    },
  },
  {
    id: 'bottle-mist-clue',
    title: 'Cobalt Bottle · Observatory Log',
    targetIslandId: 'mist-observatory',
    clueText: 'Next lesson tip: Steer southeast toward Mist Observatory for B2 mixed conditionals.',
    coinReward: 24,
    xpReward: 36,
    question: {
      id: 'q-bottle-3',
      skillTag: 'Idioms',
      prompt: 'Interpret: "Smooth sailing lies just beyond the outer lighthouse."',
      audioPhrase: 'Smooth sailing lies just beyond the outer lighthouse.',
      options: [
        'Easy progress awaits once you pass the tricky section.',
        'The lighthouse blocks every boat from turning around.',
        'Heavy hail will begin just past the stone wall.',
      ],
      correctAnswer: 'Easy progress awaits once you pass the tricky section.',
      coachingNote: '"Smooth sailing" is an idiom meaning trouble-free, easy progress.',
      reviewTag: 'B2 · Idioms',
      lessonId: 'b2-conditionals-hindsight',
      wordKey: 'smooth sailing',
    },
  },
  {
    id: 'bottle-aurora-clue',
    title: 'Violet Bottle · Citadel Dispatch',
    targetIslandId: 'aurora-citadel',
    clueText: 'Next lesson tip: Aurora Citadel gleams far east — home to C1–C2 rhetorical trials.',
    coinReward: 30,
    xpReward: 42,
    question: {
      id: 'q-bottle-4',
      skillTag: 'Register',
      prompt: 'Select the accurate formal paraphrase of "stand fast against adversity":',
      audioPhrase: 'Even when currents shift, wise captains stand fast against adversity.',
      options: [
        'Remain resolute and steady in the face of hardship.',
        'Abandon the vessel immediately when wind picks up.',
        'Delay checking the weather forecast until winter.',
      ],
      correctAnswer: 'Remain resolute and steady in the face of hardship.',
      coachingNote: '"Stand fast" means hold firm with courage and discipline despite difficulty.',
      reviewTag: 'C1 · Formal Expressions',
      lessonId: 'c1-register-hedging',
      wordKey: 'stand fast',
    },
  },
];
