import {
  getGrandWorldDistrictAt,
  type GrandWorldDistrictId,
  type TownTargetId,
  type Vec3Town,
} from './catTownWorld.ts';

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
}

export interface CityQuestSpec {
  id: string;
  title: string;
  summary: string;
  level: 'A1' | 'A2' | 'B1';
  coinReward: number;
  xpReward: number;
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
    title: 'Four-District City Tour',
    summary: 'Explore all four connected districts across Meowland City.',
    level: 'A1',
    coinReward: 40,
    xpReward: 60,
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
        label: 'Visit Cat Café Quarter',
        cue: 'Head west across the wooden café terrace.',
        districtId: 'cat-cafe',
        matchDistrict: 'cat-cafe',
      },
      {
        id: 'step-visit-park',
        label: 'Visit Sunny Park & Tunnel',
        cue: 'Explore the sunny east meadow and park tunnel.',
        districtId: 'sunny-park',
        matchDistrict: 'sunny-park',
      },
      {
        id: 'step-visit-promenade',
        label: 'Visit Arch & Promenade',
        cue: 'Walk north to the Roman arch and post promenade.',
        districtId: 'arch-promenade',
        matchDistrict: 'arch-promenade',
      },
    ],
  },
  {
    id: 'quest-cafe-barista',
    title: 'Café Barista & Peek',
    summary: 'Order an espresso croissant and play hide-and-seek in Cat Café Quarter.',
    level: 'A1',
    coinReward: 35,
    xpReward: 45,
    steps: [
      {
        id: 'step-cafe-counter',
        label: 'Order at Espresso Counter',
        cue: 'Walk to the cafe counter to grab warm croissants.',
        districtId: 'cat-cafe',
        matchHotspotIds: ['hs-grand-cafe-order'],
        matchTargetIds: ['cafe-counter'],
      },
      {
        id: 'step-cafe-table',
        label: 'Perch on the Café Table',
        cue: 'Jump onto the cafe table or bistro table.',
        districtId: 'cat-cafe',
        matchSurfaceIds: ['cafe-table', 'bistro-table'],
        matchTargetIds: ['cafe-table', 'bistro-table'],
      },
      {
        id: 'step-cafe-sofa',
        label: 'Hide Behind the Mint Sofa',
        cue: 'Hide behind the sofa beside Barista Kitten.',
        districtId: 'cat-cafe',
        matchHotspotIds: ['hs-grand-cafe'],
        matchTargetIds: ['sofa'],
      },
    ],
  },
  {
    id: 'quest-sunny-agility',
    title: 'Sunny Park Obstacle Course',
    summary: 'Complete the tunnel sprint, bench hurdle, and ball-in-box challenge.',
    level: 'A2',
    coinReward: 40,
    xpReward: 50,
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
        id: 'step-park-box',
        label: 'Hop Into the Mint Box',
        cue: 'Jump into the box or put the ball in the box.',
        districtId: 'sunny-park',
        matchSurfaceIds: ['box-floor'],
        matchHotspotIds: ['hs-grand-park-box'],
      },
    ],
  },
  {
    id: 'quest-arch-ascent',
    title: 'Roman Arch & Ramp Ascent',
    summary: 'Master elevated landmarks along the Arch & Promenade boulevard.',
    level: 'B1',
    coinReward: 45,
    xpReward: 55,
    steps: [
      {
        id: 'step-promenade-arch',
        label: 'Pass Through the Roman Arch',
        cue: 'Walk through the arch between the marble piers.',
        districtId: 'arch-promenade',
        matchPortalIds: ['arch'],
        matchHotspotIds: ['hs-grand-arch'],
      },
      {
        id: 'step-promenade-plinth',
        label: 'Climb onto the Stone Plinth',
        cue: 'Jump onto the stepped stone plinth (y = 0.78).',
        districtId: 'arch-promenade',
        matchSurfaceIds: ['plinth'],
      },
      {
        id: 'step-promenade-ramp',
        label: 'Ascend the Delivery Ramp',
        cue: 'Climb up the ramp onto the wooden crate deck.',
        districtId: 'arch-promenade',
        matchSurfaceIds: ['ramp', 'crate'],
        matchHotspotIds: ['hs-grand-ramp'],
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
  let activeDistrict: GrandWorldDistrictId | null = null;
  if (event.pos) {
    activeDistrict = getGrandWorldDistrictAt(event.pos).id;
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
