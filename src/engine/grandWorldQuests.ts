import {
  getGrandWorldDistrictAt,
  type GrandWorldDistrictId,
  type TownTargetId,
  type Vec3Town,
} from './catTownWorld.ts';
import type { MeowlandPlaceableId } from './meowlandInventoryEngine.ts';

export interface CityQuestStep {
  id: string;
  label: string;
  cue: string;
  districtId: GrandWorldDistrictId;
  /** Any of these triggers can satisfy the step */
  matchDistrict?: GrandWorldDistrictId;
  matchHotspotIds?: string[];
  matchSurfaceIds?: string[];
  matchPortalIds?: string[];
  matchTargetIds?: TownTargetId[];
  matchInteractionVerbs?: string[];
  matchPlacedPropTypes?: MeowlandPlaceableId[];
  matchCheckId?: string;
  matchTrialIds?: string[];
  matchLitBeaconIds?: string[];
  matchCatCare?: boolean;
}

export interface CityQuestQuickCheck {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  targetStepId: string;
}

export interface CityQuestSpec {
  id: string;
  title: string;
  summary: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  lessonId: string;
  lessonTitle: string;
  coinReward: number;
  xpReward: number;
  quickCheck?: CityQuestQuickCheck;
  steps: CityQuestStep[];
}

export interface GrandWorldQuestProgressState {
  visitedDistrictIds: GrandWorldDistrictId[];
  completedStepIds: string[];
  completedQuestIds: string[];
}

export const GRAND_WORLD_QUESTS: CityQuestSpec[] = [
  {
    id: 'quest-city-tour',
    title: 'Five-District City Tour',
    summary: 'Explore all five connected districts across Meowland City.',
    level: 'A1',
    lessonId: 'position-and-movement',
    lessonTitle: 'Position & Movement',
    coinReward: 50,
    xpReward: 70,
    steps: [
      {
        id: 'step-visit-plaza',
        label: 'Visit Fountain Plaza',
        cue: 'Stroll around the bubbling central fountain.',
        districtId: 'fountain-plaza',
        matchDistrict: 'fountain-plaza',
      },
      {
        id: 'step-visit-cafe',
        label: 'Visit Cat Café & Bakery',
        cue: 'Head west to the espresso terrace and bakery.',
        districtId: 'cat-cafe',
        matchDistrict: 'cat-cafe',
      },
      {
        id: 'step-visit-park',
        label: 'Visit Sunny Park & Trail',
        cue: 'Explore the sunny east meadow and park tunnel.',
        districtId: 'sunny-park',
        matchDistrict: 'sunny-park',
      },
      {
        id: 'step-visit-harbor',
        label: 'Visit Harbor & Market Row',
        cue: 'Head south across the crosswalk to the harbor pier.',
        districtId: 'harbor-market',
        matchDistrict: 'harbor-market',
      },
      {
        id: 'step-visit-library',
        label: 'Visit Library & Clocktower',
        cue: 'Walk north to the public library, clocktower, and arch.',
        districtId: 'library-clocktower',
        matchDistrict: 'library-clocktower',
      },
    ],
  },
  {
    id: 'quest-cafe-barista',
    title: 'Café & Kindness Helper',
    summary: 'Brush a neighbor cat, visit the bakery, and set out a picnic blanket.',
    level: 'A1',
    lessonId: 'in-on-at',
    lessonTitle: 'Place & Time: In, On, At',
    coinReward: 40,
    xpReward: 50,
    steps: [
      {
        id: 'step-cafe-counter',
        label: 'Order at Espresso Counter',
        cue: 'Walk to the cafe counter to grab warm croissants.',
        districtId: 'cat-cafe',
        matchHotspotIds: ['hs-grand-cafe-order', 'hs-grand-bakery'],
        matchTargetIds: ['cafe-counter', 'bakery'],
      },
      {
        id: 'step-cafe-brush',
        label: 'Brush or Greet a Cat Friend',
        cue: 'Equip your Soft Brush and press [E] near any cat.',
        districtId: 'cat-cafe',
        matchInteractionVerbs: ['brush', 'greet', 'serve'],
      },
      {
        id: 'step-cafe-blanket',
        label: 'Place a Picnic Blanket or Cushion',
        cue: 'Open Quick Bar and place a blanket or cushion outdoors.',
        districtId: 'fountain-plaza',
        matchPlacedPropTypes: ['picnic-blanket', 'cozy-cushion'],
      },
    ],
  },
  {
    id: 'quest-sunny-agility',
    title: 'Sunny Park & Yarn Play',
    summary: 'Sprint through the tunnel, hurdle the bench, and share a treat or yarn toss.',
    level: 'A2',
    lessonId: 'do-make',
    lessonTitle: 'Do vs. Make Collocations',
    coinReward: 45,
    xpReward: 55,
    quickCheck: {
      id: 'chk-a2-do-make',
      targetStepId: 'step-park-check',
      prompt: 'Choose the natural English phrase for Sunny Park:',
      options: ['do a favor for a friend', 'make a favor for a friend'],
      correctAnswer: 'do a favor for a friend',
      explanation: 'We "do a favor" and "make a wish" or "make a treat".',
    },
    steps: [
      {
        id: 'step-park-tunnel',
        label: 'Run Through the Mint Tunnel',
        cue: 'Dash cleanly through the enclosed park tunnel.',
        districtId: 'sunny-park',
        matchPortalIds: ['tunnel'],
        matchHotspotIds: ['hs-grand-tunnel'],
      },
      {
        id: 'step-park-bench',
        label: 'Hurdle Over the Park Bench',
        cue: 'Jump over the wooden park bench cleanly.',
        districtId: 'sunny-park',
        matchHotspotIds: ['hs-grand-park-bench'],
        matchSurfaceIds: ['bench'],
      },
      {
        id: 'step-park-check',
        label: 'Quick English Check (A2)',
        cue: 'Answer the Sunny Park phrasing check.',
        districtId: 'sunny-park',
        matchCheckId: 'chk-a2-do-make',
      },
    ],
  },
  {
    id: 'quest-harbor-phrasal',
    title: 'Harbor Delivery & Phrasal Verbs',
    summary: 'Explore the harbor pier, feed a harbor cat, and climb the cargo ramp.',
    level: 'B1',
    lessonId: 'phrasal-verbs-picture',
    lessonTitle: 'Phrasal Verbs in Motion',
    coinReward: 50,
    xpReward: 65,
    quickCheck: {
      id: 'chk-b1-phrasal',
      targetStepId: 'step-harbor-check',
      prompt: 'When a harbor courier hands cargo to you, they ___ the parcel:',
      options: ['hand over', 'turn off', 'look down'],
      correctAnswer: 'hand over',
      explanation: '"Hand over" means transfer possession cleanly from one cat to another.',
    },
    steps: [
      {
        id: 'step-harbor-dock',
        label: 'Step onto Harbor Timber Pier',
        cue: 'Walk onto the harbor pier boardwalk or visit Market Stall.',
        districtId: 'harbor-market',
        matchSurfaceIds: ['harbor-dock', 'market-stall'],
        matchHotspotIds: ['hs-grand-harbor-market'],
      },
      {
        id: 'step-harbor-ramp',
        label: 'Climb the Harbor Cargo Ramp',
        cue: 'Ascend the ramp onto the raised wooden crate.',
        districtId: 'harbor-market',
        matchSurfaceIds: ['ramp', 'crate'],
        matchHotspotIds: ['hs-grand-ramp'],
      },
      {
        id: 'step-harbor-check',
        label: 'Quick Phrasal Verb Check (B1)',
        cue: 'Complete the harbor phrasal verb check.',
        districtId: 'harbor-market',
        matchCheckId: 'chk-b1-phrasal',
      },
    ],
  },
  {
    id: 'quest-word-parts-craft',
    title: 'Clocktower Affix & Deduction',
    summary: 'Master un-/re-/mis- and -ful/-less/-able suffixes around the Arch & Plinth.',
    level: 'B2',
    lessonId: 'word-parts-noun-suffixes',
    lessonTitle: 'Word Parts & Suffixes',
    coinReward: 55,
    xpReward: 70,
    quickCheck: {
      id: 'chk-b2-affix',
      targetStepId: 'step-b2-affix',
      prompt: 'Craft the word meaning "able to be rebuilt carefully":',
      options: ['rebuildable', 'mishelpful', 'unrepaired'],
      correctAnswer: 'rebuildable',
      explanation: '"re-" (again) + "build" + "-able" (capable of) = rebuildable.',
    },
    steps: [
      {
        id: 'step-promenade-arch',
        label: 'Pass Through the Roman Arch',
        cue: 'Walk through the arch between the marble piers.',
        districtId: 'library-clocktower',
        matchPortalIds: ['arch'],
        matchHotspotIds: ['hs-grand-arch'],
      },
      {
        id: 'step-promenade-plinth',
        label: 'Climb onto the Stone Plinth',
        cue: 'Jump onto the stepped stone plinth (y = 0.78).',
        districtId: 'library-clocktower',
        matchSurfaceIds: ['plinth'],
      },
      {
        id: 'step-b2-affix',
        label: 'Craft Clocktower Suffixes (B2)',
        cue: 'Solve the morphology word-building puzzle.',
        districtId: 'library-clocktower',
        matchCheckId: 'chk-b2-affix',
      },
    ],
  },
  {
    id: 'quest-library-inversion',
    title: 'Library Salon: Inversion & Nuance',
    summary: 'Step up to the library lectern and master negative inversion & formal register.',
    level: 'C1',
    lessonId: 'negative-inversion',
    lessonTitle: 'Negative Inversion & Emphasis',
    coinReward: 65,
    xpReward: 85,
    quickCheck: {
      id: 'chk-c1-inversion',
      targetStepId: 'step-c1-check',
      prompt: 'Choose the inverted C1 opening for the Library notice:',
      options: [
        'Seldom have cats gathered in such silence.',
        'Seldom cats have gathered in such silence.',
      ],
      correctAnswer: 'Seldom have cats gathered in such silence.',
      explanation: 'Fronted negative adverbs ("Seldom", "Never") invert the auxiliary verb and subject.',
    },
    steps: [
      {
        id: 'step-c1-lectern',
        label: 'Visit Library Grammar Lectern',
        cue: 'Walk to the reading lectern in Library & Clocktower.',
        districtId: 'library-clocktower',
        matchHotspotIds: ['hs-grand-library-lectern'],
        matchTargetIds: ['lectern', 'library'],
      },
      {
        id: 'step-c1-check',
        label: 'Solve Negative Inversion (C1)',
        cue: 'Verify the inverted sentence at the Library.',
        districtId: 'library-clocktower',
        matchCheckId: 'chk-c1-inversion',
      },
    ],
  },
  {
    id: 'quest-clocktower-subjunctive',
    title: 'Grand Subjunctive Charter',
    summary: 'Sign a community welcome charter using mandative subjunctive mastery.',
    level: 'C2',
    lessonId: 'c2-subjunctive-mood-blueprint',
    lessonTitle: 'Subjunctive Mood Mastery',
    coinReward: 75,
    xpReward: 100,
    quickCheck: {
      id: 'chk-c2-subjunctive',
      targetStepId: 'step-c2-check',
      prompt: 'Complete the formal Meowland charter clause:',
      options: [
        'It is vital that every visitor be welcomed kindly.',
        'It is vital that every visitor is welcomed kindly.',
      ],
      correctAnswer: 'It is vital that every visitor be welcomed kindly.',
      explanation: 'Mandative "It is vital that..." selects the bare subjunctive "be" in C2 register.',
    },
    steps: [
      {
        id: 'step-c2-sign',
        label: 'Set Up a Welcome Sign or Lantern',
        cue: 'Place a Chalkboard Sign or Paper Lantern anywhere in town.',
        districtId: 'fountain-plaza',
        matchPlacedPropTypes: ['message-sign', 'paper-lantern'],
      },
      {
        id: 'step-c2-check',
        label: 'Verify Subjunctive Clause (C2)',
        cue: 'Select the precise C2 mandative subjunctive.',
        districtId: 'library-clocktower',
        matchCheckId: 'chk-c2-subjunctive',
      },
    ],
  },
  {
    id: 'quest-emerald-cove',
    title: 'Emerald Cove & Lighthouse Voyage',
    summary: 'Walk the ocean pier to the harbor lighthouse and explore golden cove sands.',
    level: 'A2',
    lessonId: 'see-watch',
    lessonTitle: 'See, Look & Watch',
    coinReward: 55,
    xpReward: 75,
    quickCheck: {
      id: 'chk-a2-cove-watch',
      targetStepId: 'step-cove-check',
      prompt: 'On the beach, you ___ the sailboats gliding past the lighthouse:',
      options: ['watch', 'listen'],
      correctAnswer: 'watch',
      explanation: 'We "watch" moving ships and waves intentionally along the horizon.',
    },
    steps: [
      {
        id: 'step-cove-visit',
        label: 'Explore Emerald Cove Sands',
        cue: 'Walk south past Sunny Park onto the golden beach.',
        districtId: 'sunny-cove',
        matchDistrict: 'sunny-cove',
      },
      {
        id: 'step-cove-lighthouse',
        label: 'Reach the Harbor Lighthouse',
        cue: 'Stroll out along the Ocean Pier to the lighthouse island deck.',
        districtId: 'sunny-cove',
        matchHotspotIds: ['hs-grand-lighthouse'],
        matchSurfaceIds: ['ocean-pier', 'lighthouse-deck'],
      },
      {
        id: 'step-cove-check',
        label: 'Coastal Perception Check (A2)',
        cue: 'Pick the accurate sea-watching verb.',
        districtId: 'sunny-cove',
        matchCheckId: 'chk-a2-cove-watch',
      },
    ],
  },
  {
    id: 'quest-pine-peaks-summit',
    title: 'Pine Peaks Trail & Summit',
    summary: 'Cross the Alpine Stream Bridge, warm by the campfire, and reach Summit Gazebo.',
    level: 'B2',
    lessonId: 'b2-modal-perfects-blueprint',
    lessonTitle: 'Modal Perfects & Deduction',
    coinReward: 70,
    xpReward: 90,
    quickCheck: {
      id: 'chk-b2-peaks-deduction',
      targetStepId: 'step-peaks-check',
      prompt: 'The glowing campfire stones are warm — hikers ___ left only moments ago:',
      options: ['must have', 'cant have'],
      correctAnswer: 'must have',
      explanation: '"must have + past participle" expresses near-certain deduction from clear evidence.',
    },
    steps: [
      {
        id: 'step-peaks-camp',
        label: 'Visit Pine Camp & Waterfall',
        cue: 'Hike north across the stone stream bridge up to the alpine campfire.',
        districtId: 'pine-peaks',
        matchHotspotIds: ['hs-grand-campfire'],
        matchTargetIds: ['campfire', 'mountain-trail', 'waterfall'],
      },
      {
        id: 'step-peaks-overlook',
        label: 'Ascend Summit Lookout Gazebo',
        cue: 'Climb to the 4.78m eastern ridge pavilion overlooking the whole world.',
        districtId: 'pine-peaks',
        matchHotspotIds: ['hs-grand-overlook'],
        matchSurfaceIds: ['overlook'],
      },
      {
        id: 'step-peaks-check',
        label: 'Summit Deduction Check (B2)',
        cue: 'Deduce what happened at Pine Camp.',
        districtId: 'pine-peaks',
        matchCheckId: 'chk-b2-peaks-deduction',
      },
    ],
  },
  {
    id: 'quest-care-kindness-bridge',
    title: 'Cozy Companion & Toy Care',
    summary: 'Share a toy or cozy care item with neighbor cats and anchor a cushion in town.',
    level: 'A2',
    lessonId: 'phrasal-verbs-picture',
    lessonTitle: 'Daily Care & Phrasal Actions',
    coinReward: 40,
    xpReward: 55,
    quickCheck: {
      id: 'qc-care-kindness',
      prompt: 'Choose the most natural English way to cheer up a tired cat:',
      options: [
        'Let us wind down on the cozy cushion together.',
        'Let us wind up on the cozy cushion forever.',
        'Let us do tired on the cushion now.',
      ],
      correctAnswer: 'Let us wind down on the cozy cushion together.',
      explanation: '"Wind down" means relax calmly after busy play or study.',
      targetStepId: 'step-care-check',
    },
    steps: [
      {
        id: 'step-care-play',
        label: 'Share Play or Gift With a Neighbor Cat',
        cue: 'Use a toy or brush from your bag, or high-paw a neighbor cat.',
        districtId: 'fountain-plaza',
        matchInteractionVerbs: ['brush', 'toss', 'gift', 'greet', 'inspect'],
        matchCatCare: true,
      },
      {
        id: 'step-care-cushion',
        label: 'Set Out a Cozy Cushion or Blanket',
        cue: 'Place a cozy cushion or picnic blanket anywhere in Meowland.',
        districtId: 'sunny-park',
        matchPlacedPropTypes: ['cozy-cushion', 'picnic-blanket'],
      },
      {
        id: 'step-care-check',
        label: 'Complete the Cozy Care Quick Check',
        cue: 'Answer the phrasal verb check in the Quests drawer.',
        districtId: 'fountain-plaza',
        matchCheckId: 'qc-care-kindness',
      },
    ],
  },
  {
    id: 'quest-voyager-atoll',
    title: 'Voyager of the Southern Beacons',
    summary: 'Depart from Harbor Market Jetty, sail across open water, and light an offshore island beacon.',
    level: 'B1',
    lessonId: 'prepositions-of-place-metaphorical',
    lessonTitle: 'Prepositions of Voyage & Bearing',
    coinReward: 55,
    xpReward: 75,
    quickCheck: {
      id: 'qc-voyager-bearing',
      prompt: 'Which sentence uses natural maritime navigation phrasing?',
      options: [
        'We set sail across the channel toward Lantern Cove at dawn.',
        'We sailed between the water into dawn boat.',
        'We crossed over sail on the sea harbor.',
      ],
      correctAnswer: 'We set sail across the channel toward Lantern Cove at dawn.',
      explanation: '"Set sail across ... toward ..." accurately expresses departure, surface traversal, and destination.',
      targetStepId: 'step-voyager-check',
    },
    steps: [
      {
        id: 'step-voyager-harbor',
        label: 'Board at Lighthouse Harbor Jetty',
        cue: 'Head south to Harbor & Market Row to prepare for your voyage.',
        districtId: 'harbor-market',
        matchDistrict: 'harbor-market',
        matchHotspotIds: ['hs-grand-harbor-pier'],
      },
      {
        id: 'step-voyager-beacon',
        label: 'Light Any Island Crystal Beacon',
        cue: 'Sail to any archipelago island and solve its 3 beacon challenges.',
        districtId: 'sunny-cove',
        matchLitBeaconIds: [
          'lantern-cove',
          'compass-atoll',
          'mist-observatory',
          'aurora-citadel',
          'oasis-dunes',
          'coral-lagoon',
          'citrus-harbor',
          'frost-hearth',
        ],
      },
      {
        id: 'step-voyager-check',
        label: 'Pass Maritime Phrasing Check',
        cue: 'Solve the voyage bearing quick check in the Quests drawer.',
        districtId: 'harbor-market',
        matchCheckId: 'qc-voyager-bearing',
      },
    ],
  },
  {
    id: 'quest-b2-nuance-discourse',
    title: 'Reef Shrine & B2 Hedging Logic',
    summary: 'Master balanced concession, idioms, and Emerald Cove or Mist Observatory trials.',
    level: 'B2',
    lessonId: 'b2-conditionals-hindsight',
    lessonTitle: 'Conditionals & Balanced Concession',
    coinReward: 65,
    xpReward: 95,
    quickCheck: {
      id: 'qc-b2-concession',
      prompt: 'Pick the clearest B2 diplomatic concession for a harbor briefing:',
      options: [
        'Compelling though the shortcut looks, coastal currents remain unpredictable.',
        'Despite the shortcut looks compelling, currents unpredictable.',
        'Although of the compelling shortcut, currents are risky.',
      ],
      correctAnswer: 'Compelling though the shortcut looks, coastal currents remain unpredictable.',
      explanation: 'Adjective + "though" + subject + verb ("Compelling though it looks") is a crisp B2+ concessive structure.',
      targetStepId: 'step-b2-check',
    },
    steps: [
      {
        id: 'step-b2-cove-visit',
        label: 'Survey Emerald Cove Pier',
        cue: 'Walk down to Emerald Cove to inspect tidal bearings.',
        districtId: 'sunny-cove',
        matchDistrict: 'sunny-cove',
      },
      {
        id: 'step-b2-trial',
        label: 'Clear Reef Shrine or Mist Trial',
        cue: 'Enter a B1–B2 Sanctuary Trial shrine in 3D and clear all 3 stages.',
        districtId: 'sunny-cove',
        matchTrialIds: ['trial-reef-shrine', 'trial-mist-lantern', 'trial-citrus-trade'],
      },
      {
        id: 'step-b2-check',
        label: 'Pass B2 Concession Quick Check',
        cue: 'Verify fronted concessive syntax in the Quests drawer.',
        districtId: 'sunny-cove',
        matchCheckId: 'qc-b2-concession',
      },
    ],
  },
  {
    id: 'quest-c1-rhetoric-frost',
    title: 'Clocktower & Frost Editorial Register',
    summary: 'Navigate C1 inversion, hedging, and formal editorial synthesis across Library & Frost Hearth.',
    level: 'C1',
    lessonId: 'c1-register-hedging',
    lessonTitle: 'C1 Academic Register & Hedging',
    coinReward: 75,
    xpReward: 115,
    quickCheck: {
      id: 'qc-c1-hedging',
      prompt: 'Which opening best signals cautious C1 academic hedging?',
      options: [
        'Evidence tentatively suggests that trade winds shaped the cove harbor.',
        'It is 100% completely obvious forever that trade winds shaped it.',
        'Maybe sort of like trade winds did everything at the cove.',
      ],
      correctAnswer: 'Evidence tentatively suggests that trade winds shaped the cove harbor.',
      explanation: '"Tentatively suggests" conveys measured scholarly evidence without overclaiming.',
      targetStepId: 'step-c1-check',
    },
    steps: [
      {
        id: 'step-c1-trial',
        label: 'Clear Clocktower Crypt or Frost Sanctum',
        cue: 'Complete either the C1 Library Vault or Frost Hearth Sanctuary Trial.',
        districtId: 'library-clocktower',
        matchTrialIds: ['trial-clocktower-crypt', 'trial-frost-sanctum', 'trial-citrus-trade'],
      },
      {
        id: 'step-c1-check',
        label: 'Pass C1 Hedging Register Check',
        cue: 'Answer the C1 register quick check in the Quests drawer.',
        districtId: 'library-clocktower',
        matchCheckId: 'qc-c1-hedging',
      },
    ],
  },
  {
    id: 'quest-c2-aurora-summit',
    title: 'Aurora Citadel Rhetorical Crown',
    summary: 'Unlock C2 mastery across precision collocations, mandative subjunctives, and the Aurora Vault.',
    level: 'C2',
    lessonId: 'c2-precision-mastery',
    lessonTitle: 'C2 Collocations & Subjunctive Nuance',
    coinReward: 95,
    xpReward: 140,
    quickCheck: {
      id: 'qc-c2-precision',
      prompt: 'Identify the C2 sentence with idiomatic precision and zero redundancy:',
      options: [
        'Were the archive to lose its brass astrolabe, navigators would be left high and dry.',
        'If the archive would lose its astrolabe, navigators will be in high and dry water.',
        'Had the archive been losing its astrolabe tomorrow, they are left dry.',
      ],
      correctAnswer:
        'Were the archive to lose its brass astrolabe, navigators would be left high and dry.',
      explanation: 'Inverted hypothetical "Were [subject] to [verb]" paired cleanly with "high and dry" delivers natural C2 register.',
      targetStepId: 'step-c2-check',
    },
    steps: [
      {
        id: 'step-c2-trial',
        label: 'Conquer Aurora Vault or Pine Summit Sanctum',
        cue: 'Complete the C2 Sanctuary Trial at Pine Peaks Summit or Aurora Citadel.',
        districtId: 'pine-peaks',
        matchTrialIds: ['trial-aurora-vault', 'trial-frost-sanctum'],
      },
      {
        id: 'step-c2-beacon',
        label: 'Illuminate Aurora Citadel Beacon',
        cue: 'Sail to Aurora Citadel in the southern sea and light its crystal beacon.',
        districtId: 'harbor-market',
        matchLitBeaconIds: ['aurora-citadel'],
      },
      {
        id: 'step-c2-check',
        label: 'Pass C2 Rhetorical Check',
        cue: 'Complete the final C2 precision check in the Quests drawer.',
        districtId: 'library-clocktower',
        matchCheckId: 'qc-c2-precision',
      },
    ],
  },
];

export function createInitialCityQuestState(): GrandWorldQuestProgressState {
  return {
    visitedDistrictIds: ['fountain-plaza'],
    completedStepIds: ['step-visit-plaza'],
    completedQuestIds: [],
  };
}

export interface CityQuestEvalInput {
  pos?: Vec3Town;
  standingOnSurfaceId?: string | null;
  passedPortalId?: string | null;
  completedHotspotId?: string | null;
  commandTargetId?: TownTargetId | null;
  interactionVerb?: string | null;
  placedPropType?: MeowlandPlaceableId | null;
  completedCheckId?: string | null;
  completedTrialId?: string | null;
  litBeaconIslandId?: string | null;
  catCareTriggered?: boolean;
}

export function evaluateCityQuestProgress(
  prev: GrandWorldQuestProgressState,
  event: CityQuestEvalInput
): {
  next: GrandWorldQuestProgressState;
  newlyCompletedSteps: CityQuestStep[];
  newlyCompletedQuests: CityQuestSpec[];
} {
  const visitedDistricts = new Set<GrandWorldDistrictId>(prev.visitedDistrictIds);
  if (event.pos) {
    const activeDistrict = getGrandWorldDistrictAt(event.pos).id;
    visitedDistricts.add(activeDistrict);
  }

  const completedSteps = new Set<string>(prev.completedStepIds);
  const newlyCompletedSteps: CityQuestStep[] = [];

  for (const quest of GRAND_WORLD_QUESTS) {
    for (const step of quest.steps) {
      if (completedSteps.has(step.id)) continue;

      let matched = false;
      if (step.matchDistrict && visitedDistricts.has(step.matchDistrict)) {
        matched = true;
      }
      if (
        !matched &&
        step.matchHotspotIds &&
        event.completedHotspotId &&
        step.matchHotspotIds.includes(event.completedHotspotId)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchSurfaceIds &&
        event.standingOnSurfaceId &&
        step.matchSurfaceIds.includes(event.standingOnSurfaceId)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchPortalIds &&
        event.passedPortalId &&
        step.matchPortalIds.includes(event.passedPortalId)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchTargetIds &&
        event.commandTargetId &&
        step.matchTargetIds.includes(event.commandTargetId)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchInteractionVerbs &&
        event.interactionVerb &&
        step.matchInteractionVerbs.includes(event.interactionVerb)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchPlacedPropTypes &&
        event.placedPropType &&
        step.matchPlacedPropTypes.includes(event.placedPropType)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchCheckId &&
        event.completedCheckId &&
        step.matchCheckId === event.completedCheckId
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchTrialIds &&
        event.completedTrialId &&
        step.matchTrialIds.includes(event.completedTrialId)
      ) {
        matched = true;
      }
      if (
        !matched &&
        step.matchLitBeaconIds &&
        event.litBeaconIslandId &&
        step.matchLitBeaconIds.includes(event.litBeaconIslandId)
      ) {
        matched = true;
      }
      if (!matched && step.matchCatCare && event.catCareTriggered) {
        matched = true;
      }

      if (matched) {
        completedSteps.add(step.id);
        newlyCompletedSteps.push(step);
      }
    }
  }

  const completedQuests = new Set<string>(prev.completedQuestIds);
  const newlyCompletedQuests: CityQuestSpec[] = [];

  for (const quest of GRAND_WORLD_QUESTS) {
    if (completedQuests.has(quest.id)) continue;
    if (quest.steps.every((s) => completedSteps.has(s.id))) {
      completedQuests.add(quest.id);
      newlyCompletedQuests.push(quest);
    }
  }

  return {
    next: {
      visitedDistrictIds: Array.from(visitedDistricts),
      completedStepIds: Array.from(completedSteps),
      completedQuestIds: Array.from(completedQuests),
    },
    newlyCompletedSteps,
    newlyCompletedQuests,
  };
}
