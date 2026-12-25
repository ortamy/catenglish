import type {
  ArchipelagoIslandId,
  MeowlandChestKind,
  PendingMilestoneChest,
  UserProgress,
} from '../types/learning.ts';
import { resolveAnchoredGroundY } from './catPhysicsEngine.ts';
import {
  type GrandWorldDistrictId,
  MEOWLAND_MAINLAND_TRIAL_SHRINES,
  type Vec3Town,
} from './catTownWorld.ts';
import {
  ARCHIPELAGO_TRIAL_SHRINE_SPECS,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
} from './meowlandArchipelagoEngine.ts';
import {
  awardActivityProgress,
  createDefaultMeowlandProgress,
  evaluateUnlockedBadges,
  getTodayIso,
  updateMeowlandProgressInProgress,
} from './progressEngine.ts';
import { enqueueStumbleItemInProgress } from './retentionEngine.ts';

export type MeowlandTrialId =
  | 'trial-sunbeam-market'
  | 'trial-reef-shrine'
  | 'trial-clocktower-crypt'
  | 'trial-mist-lantern'
  | 'trial-frost-sanctum'
  | 'trial-aurora-vault';

export interface MeowlandTrialStage {
  id: string;
  chamberTitle: string;
  skillTag: string;
  prompt: string;
  audioPhrase: string;
  options: [string, string, string];
  correctAnswer: string;
  coachingNote: string;
  reviewTag: string;
  lessonId: string;
}

export interface MeowlandSanctuaryTrial {
  id: MeowlandTrialId;
  title: string;
  subtitle: string;
  level: 'A2' | 'B1–B2' | 'B2' | 'C1' | 'C2';
  islandId: ArchipelagoIslandId;
  districtId?: GrandWorldDistrictId;
  pos: Vec3Town;
  accentHex: string;
  coinReward: number;
  xpReward: number;
  chestRewardKind?: MeowlandChestKind;
  stages: [MeowlandTrialStage, MeowlandTrialStage, MeowlandTrialStage];
}

export const DAILY_PATROL_XP = 30;
export const DAILY_PATROL_COINS = 25;

function mainlandShrinePos(
  trialId: 'trial-sunbeam-market' | 'trial-reef-shrine' | 'trial-clocktower-crypt'
): Vec3Town {
  const found = MEOWLAND_MAINLAND_TRIAL_SHRINES.find((s) => s.id === trialId);
  if (found) return { ...found.pos };
  return { x: 0, y: 0, z: 0 };
}

function islandShrinePos(
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>
): Vec3Town {
  const spec = ARCHIPELAGO_TRIAL_SHRINE_SPECS.find((s) => s.islandId === islandId);
  const dx = spec?.dx ?? 5.2;
  const dz = spec?.dz ?? -4.8;
  const isle = getArchipelagoIslandSpec(islandId);
  const x = Number((isle.center.x + dx).toFixed(2));
  const z = Number((isle.center.z + dz).toFixed(2));
  const y = resolveAnchoredGroundY(x, z, (px, pz) =>
    getArchipelagoIslandTerrainHeight(islandId, px, pz)
  );
  return { x, y, z };
}

export const MEOWLAND_SANCTUARY_TRIALS: readonly MeowlandSanctuaryTrial[] = [
  {
    id: 'trial-sunbeam-market',
    title: 'Sunbeam Bazaar Sanctuary',
    subtitle: '3-stage everyday English trial across phrasal actions, bearings, and cozy care.',
    level: 'A2',
    islandId: 'lighthouse-port',
    districtId: 'harbor-market',
    pos: mainlandShrinePos('trial-sunbeam-market'),
    accentHex: '#10B981',
    coinReward: 35,
    xpReward: 45,
    chestRewardKind: 'common',
    stages: [
      {
        id: 'stage-sunbeam-1',
        chamberTitle: 'Chamber I · Harbor Bearings',
        skillTag: 'Prepositions',
        prompt: 'Choose the clearest direction to guide a friend to the pier shrine:',
        audioPhrase: 'Walk straight past the market stalls and turn left beside the fountain.',
        options: [
          'Walk straight past the market stalls and turn left beside the fountain.',
          'Walk straight between the market stalls into left of fountain.',
          'Go through next the market stalls until turning above the fountain.',
        ],
        correctAnswer:
          'Walk straight past the market stalls and turn left beside the fountain.',
        coachingNote: '"Past" describes moving along and beyond a landmark; "beside" locates next to.',
        reviewTag: 'A2 · Street Directions',
        lessonId: 'in-on-at',
      },
      {
        id: 'stage-sunbeam-2',
        chamberTitle: 'Chamber II · Friendly Phrasal Verbs',
        skillTag: 'Phrasal Verbs',
        prompt: 'Which reply sounds most natural when offering a snack and rest?',
        audioPhrase: 'Feel free to drop by the terrace whenever you want to warm up.',
        options: [
          'Feel free to drop by the terrace whenever you want to warm up.',
          'Feel free to drop inside the terrace whenever you make warm.',
          'Feel free to drop under the terrace whenever you take up heat.',
        ],
        correctAnswer:
          'Feel free to drop by the terrace whenever you want to warm up.',
        coachingNote: '"Drop by" means pay a casual visit; "warm up" expresses becoming cozy and warm.',
        reviewTag: 'A2 · Phrasal Verbs',
        lessonId: 'phrasal-verbs-picture',
      },
      {
        id: 'stage-sunbeam-3',
        chamberTitle: 'Chamber III · Polite Requests',
        skillTag: 'Polite Tone',
        prompt: 'Select the polite shopfront question for borrowing a yarn toy:',
        audioPhrase: 'Would you mind handing me the ribbon box on the lower shelf?',
        options: [
          'Would you mind handing me the ribbon box on the lower shelf?',
          'Mind you give to me the ribbon box on down shelf now?',
          'Could you handing the ribbon box under shelf to me?',
        ],
        correctAnswer: 'Would you mind handing me the ribbon box on the lower shelf?',
        coachingNote: '"Would you mind + -ing" pairs courteous tone with accurate verb form.',
        reviewTag: 'A2 · Polite Requests',
        lessonId: 'polite-requests-could-would',
      },
    ],
  },
  {
    id: 'trial-reef-shrine',
    title: 'Emerald Reef Sanctuary',
    subtitle: 'Coastal B2 trial unlocking balanced concessions, idioms, and deduction modals.',
    level: 'B2',
    islandId: 'lighthouse-port',
    districtId: 'sunny-cove',
    pos: mainlandShrinePos('trial-reef-shrine'),
    accentHex: '#0EA5E9',
    coinReward: 50,
    xpReward: 70,
    chestRewardKind: 'rare',
    stages: [
      {
        id: 'stage-reef-1',
        chamberTitle: 'Chamber I · Fronted Concession',
        skillTag: 'Concession',
        prompt: 'Pick the sentence with grammatical B2 fronted-adjective concession:',
        audioPhrase: 'Turbulent though the tide appeared, the ferry kept a steady course.',
        options: [
          'Turbulent though the tide appeared, the ferry kept a steady course.',
          'Despite turbulent appeared the tide, the ferry kept steady course.',
          'Although of the turbulent tide, the ferry kept a course steadily.',
        ],
        correctAnswer:
          'Turbulent though the tide appeared, the ferry kept a steady course.',
        coachingNote: 'Fronted adjective + "though" + clause cleanly contrasts expectation with fact.',
        reviewTag: 'B2 · Concessive Fronting',
        lessonId: 'b2-participles-mixed-clauses',
      },
      {
        id: 'stage-reef-2',
        chamberTitle: 'Chamber II · Maritime Idioms',
        skillTag: 'Idioms',
        prompt: 'Which idiom fits a crew staying calm through tough squalls?',
        audioPhrase: 'Thanks to seasoned teamwork, we managed to weather the storm.',
        options: [
          'Thanks to seasoned teamwork, we managed to weather the storm.',
          'Thanks to seasoned teamwork, we managed to rain out the storm.',
          'Thanks to seasoned teamwork, we did the storm under our sleeve.',
        ],
        correctAnswer: 'Thanks to seasoned teamwork, we managed to weather the storm.',
        coachingNote: '"Weather the storm" means endure a difficult period successfully without lasting harm.',
        reviewTag: 'B2 · Natural Idioms',
        lessonId: 'b2-conditionals-hindsight',
      },
      {
        id: 'stage-reef-3',
        chamberTitle: 'Chamber III · Modal Hindsight',
        skillTag: 'Modal Perfects',
        prompt: 'Choose the accurate B2 hindsight critique for missed tide charts:',
        audioPhrase: 'They ought to have checked the barometer before casting off.',
        options: [
          'They ought to have checked the barometer before casting off.',
          'They must had checked the barometer before they cast off yesterday.',
          'They should been checking the barometer for cast off earlier.',
        ],
        correctAnswer: 'They ought to have checked the barometer before casting off.',
        coachingNote: '"Ought to have + past participle" expresses unfulfilled past advice or expectation.',
        reviewTag: 'B2 · Modal Perfects',
        lessonId: 'b2-modal-perfects-blueprint',
      },
    ],
  },
  {
    id: 'trial-clocktower-crypt',
    title: 'Clocktower Archive Crypt',
    subtitle: 'High-tower C1 vault testing negative inversion, formal register, and editorial nuance.',
    level: 'C1',
    islandId: 'lighthouse-port',
    districtId: 'library-clocktower',
    pos: mainlandShrinePos('trial-clocktower-crypt'),
    accentHex: '#6366F1',
    coinReward: 65,
    xpReward: 95,
    chestRewardKind: 'rare',
    stages: [
      {
        id: 'stage-clock-1',
        chamberTitle: 'Chamber I · Negative Inversion',
        skillTag: 'Inversion',
        prompt: 'Select the C1 sentence with properly balanced subject-auxiliary inversion:',
        audioPhrase: 'Not until the bell tolled midnight did the archivist seal the ledger.',
        options: [
          'Not until the bell tolled midnight did the archivist seal the ledger.',
          'Not until did the bell toll midnight the archivist sealed the ledger.',
          'Seldom the archivist did seal the ledger before the bell tolled.',
        ],
        correctAnswer:
          'Not until the bell tolled midnight did the archivist seal the ledger.',
        coachingNote: 'With "Not until + subordinate clause", inversion occurs in the main clause ("did the archivist seal").',
        reviewTag: 'C1 · Negative Inversion',
        lessonId: 'negative-inversion',
      },
      {
        id: 'stage-clock-2',
        chamberTitle: 'Chamber II · Editorial Hedging',
        skillTag: 'Hedging',
        prompt: 'Which revision replaces overstatement with measured C1 scholarly tone?',
        audioPhrase: 'These margin notes appear to corroborate the harbor chronicle.',
        options: [
          'These margin notes appear to corroborate the harbor chronicle.',
          'These margin notes totally prove every rumor beyond any speck of doubt.',
          'These margin notes are maybe kind of saying the chronicle was fine.',
        ],
        correctAnswer: 'These margin notes appear to corroborate the harbor chronicle.',
        coachingNote: '"Appear to corroborate" offers precise diplomatic hedging suited to formal analysis.',
        reviewTag: 'C1 · Register & Hedging',
        lessonId: 'c1-register-hedging',
      },
      {
        id: 'stage-clock-3',
        chamberTitle: 'Chamber III · Participle Compression',
        skillTag: 'Syntax',
        prompt: 'Choose the C1 participle clause with an unambiguous grammatical subject:',
        audioPhrase: 'Having cataloged every folio, the scholar locked the brass cabinet.',
        options: [
          'Having cataloged every folio, the scholar locked the brass cabinet.',
          'Having cataloged every folio, the brass cabinet clicked shut quietly.',
          'Cataloging every folio already, the desk held the sealed key.',
        ],
        correctAnswer:
          'Having cataloged every folio, the scholar locked the brass cabinet.',
        coachingNote: 'The subject of the main clause ("the scholar") matches the agent who performed "Having cataloged".',
        reviewTag: 'C1 · Dangling Modifiers',
        lessonId: 'c1-inversion-concessive-syntax',
      },
    ],
  },
  {
    id: 'trial-mist-lantern',
    title: 'Cloudcrest Mist Shrine',
    subtitle: 'Offshore B1–B2 atmospheric sanctuary for mixed conditionals and nuanced deduction.',
    level: 'B1–B2',
    islandId: 'mist-observatory',
    pos: islandShrinePos('mist-observatory'),
    accentHex: '#38BDF8',
    coinReward: 55,
    xpReward: 75,
    chestRewardKind: 'rare',
    stages: [
      {
        id: 'stage-mist-1',
        chamberTitle: 'Chamber I · Mixed Conditionals',
        skillTag: 'Conditionals',
        prompt: 'Select the mixed conditional linking a past oversight to a present result:',
        audioPhrase: 'Had we brought the spare barometer, we would know the pressure trend now.',
        options: [
          'Had we brought the spare barometer, we would know the pressure trend now.',
          'If we brought the spare barometer then, we will known the trend today.',
          'Had we bring the spare barometer, we knew the pressure trend right now.',
        ],
        correctAnswer:
          'Had we brought the spare barometer, we would know the pressure trend now.',
        coachingNote: 'Inverted third-type premise ("Had we brought") pairs with present unreal result ("would know ... now").',
        reviewTag: 'B2 · Mixed Conditionals',
        lessonId: 'b2-conditionals-hindsight',
      },
      {
        id: 'stage-mist-2',
        chamberTitle: 'Chamber II · Phrasal Nuance',
        skillTag: 'Collocations',
        prompt: 'Pick the sentence where "rule out" means exclude a possibility:',
        audioPhrase: 'We cannot rule out dense coastal fog before dawn clears.',
        options: [
          'We cannot rule out dense coastal fog before dawn clears.',
          'We cannot rule off dense coastal fog until noon.',
          'We cannot rule down fog when the lookout arrives.',
        ],
        correctAnswer: 'We cannot rule out dense coastal fog before dawn clears.',
        coachingNote: '"Rule out" is a natural B2 collocation for eliminating a scenario or risk.',
        reviewTag: 'B2 · Multi-Word Verbs',
        lessonId: 'phrasal-verbs-picture',
      },
      {
        id: 'stage-mist-3',
        chamberTitle: 'Chamber III · Speculative Deduction',
        skillTag: 'Modality',
        prompt: 'Choose the nuanced deduction expressing near-certainty about an earlier arrival:',
        audioPhrase: 'Judging by the damp mooring rope, the ferry must have docked minutes ago.',
        options: [
          'Judging by the damp mooring rope, the ferry must have docked minutes ago.',
          'Judging by the rope, the ferry can have docked minutes ago.',
          'Judging from the rope, the ferry has must docked just now.',
        ],
        correctAnswer:
          'Judging by the damp mooring rope, the ferry must have docked minutes ago.',
        coachingNote: '"Must have + past participle" expresses logical certainty grounded in visible evidence.',
        reviewTag: 'B2 · Epistemic Modals',
        lessonId: 'modal-verbs-nuance',
      },
    ],
  },
  {
    id: 'trial-frost-sanctum',
    title: 'Frost Hearth Runic Sanctum',
    subtitle: 'Northern C1 sanctuary testing cleft emphasis, formal register, and subtle contrast.',
    level: 'C1',
    islandId: 'frost-hearth',
    pos: islandShrinePos('frost-hearth'),
    accentHex: '#06B6D4',
    coinReward: 70,
    xpReward: 105,
    chestRewardKind: 'mythic',
    stages: [
      {
        id: 'stage-frost-1',
        chamberTitle: 'Chamber I · Wh-Cleft Emphasis',
        skillTag: 'Cleft Syntax',
        prompt: 'Identify the C1 wh-cleft highlighting the true reason ships shelter here:',
        audioPhrase: 'What keeps winter vessels safe is not luck, but disciplined watchkeeping.',
        options: [
          'What keeps winter vessels safe is not luck, but disciplined watchkeeping.',
          'Which keeps winter vessels safe are not luck, only watchkeeping.',
          'What keep safe the winter vessels is disciplined watchkeeping luck.',
        ],
        correctAnswer:
          'What keeps winter vessels safe is not luck, but disciplined watchkeeping.',
        coachingNote: 'Singular "What keeps..." takes singular "is", isolating focus before contrasting terms.',
        reviewTag: 'C1 · Cleft Focus',
        lessonId: 'c1-inversion-fronting-blueprint',
      },
      {
        id: 'stage-frost-2',
        chamberTitle: 'Chamber II · Formal Contrast',
        skillTag: 'Discourse',
        prompt: 'Select the precise C1 concessive phrase suited for a winter expedition log:',
        audioPhrase: 'Notwithstanding the subzero gale, visibility across the fjord stayed crisp.',
        options: [
          'Notwithstanding the subzero gale, visibility across the fjord stayed crisp.',
          'Notwithstanding that subzero gale blew, so visibility was staying crisp.',
          'Regardless the subzero gale blowing hard, visibility stays crisply.',
        ],
        correctAnswer:
          'Notwithstanding the subzero gale, visibility across the fjord stayed crisp.',
        coachingNote: '"Notwithstanding + noun phrase" expresses formal, concise concession without extra prepositions.',
        reviewTag: 'C1 · Discourse Connectors',
        lessonId: 'c1-register-hedging',
      },
      {
        id: 'stage-frost-3',
        chamberTitle: 'Chamber III · Register Consistency',
        skillTag: 'Precision',
        prompt: 'Choose the sentence that sustains formal C1 tone from start to finish:',
        audioPhrase: 'Thermal insulation substantially mitigates heat loss inside northern timber lodges.',
        options: [
          'Thermal insulation substantially mitigates heat loss inside northern timber lodges.',
          'Thermal insulation super helps stop cold air messing around inside timber lodges.',
          'Thermal insulation mitigates heat loss big-time in northern timber places.',
        ],
        correctAnswer:
          'Thermal insulation substantially mitigates heat loss inside northern timber lodges.',
        coachingNote: '"Substantially mitigates" pairs formal adverbial degree with exact academic collocation.',
        reviewTag: 'C1 · Academic Collocations',
        lessonId: 'c1-register-hedging',
      },
    ],
  },
  {
    id: 'trial-aurora-vault',
    title: 'Aurora Citadel Rhetorical Vault',
    subtitle: 'Apex C2 trial unifying mandative subjunctive, inversion, and idiomatic precision.',
    level: 'C2',
    islandId: 'aurora-citadel',
    pos: islandShrinePos('aurora-citadel'),
    accentHex: '#A855F7',
    coinReward: 90,
    xpReward: 135,
    chestRewardKind: 'mythic',
    stages: [
      {
        id: 'stage-aurora-1',
        chamberTitle: 'Chamber I · Mandative Subjunctive',
        skillTag: 'Subjunctive',
        prompt: 'Pick the sentence honoring the C2 mandative subjunctive in formal charter prose:',
        audioPhrase: 'The council stipulated that every envoy present credentials prior to docking.',
        options: [
          'The council stipulated that every envoy present credentials prior to docking.',
          'The council stipulated that every envoy presents credentials prior to dock.',
          'The council stipulated every envoy should presented credentials for dock.',
        ],
        correctAnswer:
          'The council stipulated that every envoy present credentials prior to docking.',
        coachingNote: 'Mandative verbs like "stipulated that" trigger the bare infinitive ("present") in formal charters.',
        reviewTag: 'C2 · Mandative Subjunctive',
        lessonId: 'c2-subjunctive-mood-blueprint',
      },
      {
        id: 'stage-aurora-2',
        chamberTitle: 'Chamber II · Correlative Inversion',
        skillTag: 'Correlatives',
        prompt: 'Choose the exact C2 correlative inversion marking immediate sequence:',
        audioPhrase: 'Scarcely had the aurora unfurled above the colonnade when chimes echoed.',
        options: [
          'Scarcely had the aurora unfurled above the colonnade when chimes echoed.',
          'Scarcely the aurora had unfurled above the colonnade than chimes echoed.',
          'No sooner had the aurora unfurled above the colonnade when chimes echoed.',
        ],
        correctAnswer:
          'Scarcely had the aurora unfurled above the colonnade when chimes echoed.',
        coachingNote: '"Scarcely had ... when ..." contrasts with "No sooner had ... than ..."; never mix "when" and "than".',
        reviewTag: 'C2 · Correlative Syntax',
        lessonId: 'c2-correlatives-subjunctive-clauses',
      },
      {
        id: 'stage-aurora-3',
        chamberTitle: 'Chamber III · Lexical Precision & Nuance',
        skillTag: 'Precision',
        prompt: 'Which closing synthesis uses idiomatic C2 nuance without cliché or redundancy?',
        audioPhrase: 'Her rebuttal cut straight to the heart of the methodological flaw.',
        options: [
          'Her rebuttal cut straight to the heart of the methodological flaw.',
          'Her rebuttal went sharply inside the center heart of the flaw problem.',
          'Her rebuttal did a straight cut around the methodological flaw issue.',
        ],
        correctAnswer:
          'Her rebuttal cut straight to the heart of the methodological flaw.',
        coachingNote: '"Cut straight to the heart of" delivers crisp, forceful idiomatic precision.',
        reviewTag: 'C2 · Precision Mastery',
        lessonId: 'c2-precision-mastery',
      },
    ],
  },
];

export function getMeowlandTrialById(trialId: string): MeowlandSanctuaryTrial | null {
  return MEOWLAND_SANCTUARY_TRIALS.find((t) => t.id === trialId) ?? null;
}

export function getTrialsForIsland(
  islandId: ArchipelagoIslandId
): MeowlandSanctuaryTrial[] {
  return MEOWLAND_SANCTUARY_TRIALS.filter((t) => t.islandId === islandId);
}

export function getMainlandTrialShrines(): MeowlandSanctuaryTrial[] {
  return MEOWLAND_SANCTUARY_TRIALS.filter((t) => t.islandId === 'lighthouse-port');
}

export function getDailyPatrolStatus(
  progress: UserProgress,
  todayIso: string = getTodayIso()
): {
  completedToday: boolean;
  totalPatrols: number;
  todayIso: string;
  rewardXp: number;
  rewardCoins: number;
} {
  const mp = progress.meowlandProgress;
  const claimId = `daily-patrol:${todayIso}`;
  const claimedSet = new Set(progress.claimedRewardIds ?? []);
  const completedToday =
    mp?.dailyPatrolDateIso === todayIso || claimedSet.has(claimId);
  return {
    completedToday,
    totalPatrols: mp?.dailyPatrolCount ?? 0,
    todayIso,
    rewardXp: DAILY_PATROL_XP,
    rewardCoins: DAILY_PATROL_COINS,
  };
}

export function claimDailyMeowlandPatrolInProgress(
  prev: UserProgress,
  payload?: { todayIso?: string }
): {
  nextProgress: UserProgress;
  awarded: boolean;
  awardedXp: number;
  awardedCoins: number;
  patrolCount: number;
  claimId: string;
} {
  const todayIso = payload?.todayIso ?? getTodayIso();
  const claimId = `daily-patrol:${todayIso}`;
  const status = getDailyPatrolStatus(prev, todayIso);
  if (status.completedToday) {
    return {
      nextProgress: prev,
      awarded: false,
      awardedXp: 0,
      awardedCoins: 0,
      patrolCount: status.totalPatrols,
      claimId,
    };
  }

  const nextPatrolCount = status.totalPatrols + 1;
  let next = updateMeowlandProgressInProgress(prev, (cur) => ({
    ...cur,
    dailyPatrolDateIso: todayIso,
    dailyPatrolCount: Math.max((cur.dailyPatrolCount ?? 0) + 1, nextPatrolCount),
  }));

  const awarded = awardActivityProgress(next, {
    xpReward: DAILY_PATROL_XP,
    coinReward: DAILY_PATROL_COINS,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });

  next = {
    ...awarded.nextProgress,
    claimedRewardIds: Array.from(
      new Set([...(awarded.nextProgress.claimedRewardIds ?? []), claimId])
    ),
  };

  return {
    nextProgress: {
      ...next,
      unlockedBadgeIds: evaluateUnlockedBadges(next),
    },
    awarded: true,
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    patrolCount: nextPatrolCount,
    claimId,
  };
}

export function completeSanctuaryTrialRunInProgress(
  prev: UserProgress,
  payload: {
    trialId: string;
    correctCount: number;
    missedStageIds?: string[];
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  cleared: boolean;
  stars: number;
  newlyCleared: boolean;
  awardedXp: number;
  awardedCoins: number;
  chestGranted: PendingMilestoneChest | null;
  dailyPatrolAwarded: boolean;
} {
  const trial = getMeowlandTrialById(payload.trialId);
  if (!trial) {
    return {
      nextProgress: prev,
      cleared: false,
      stars: 0,
      newlyCleared: false,
      awardedXp: 0,
      awardedCoins: 0,
      chestGranted: null,
      dailyPatrolAwarded: false,
    };
  }

  const todayIso = payload.todayIso ?? getTodayIso();
  const safeCorrect = Math.max(0, Math.min(3, Math.round(payload.correctCount)));
  const cleared = safeCorrect >= 2;
  const stars = safeCorrect;

  let working = prev;
  const missedSet = new Set(payload.missedStageIds ?? []);
  for (const stage of trial.stages) {
    if (missedSet.has(stage.id)) {
      working = enqueueStumbleItemInProgress(working, {
        id: `trial-${trial.id}-${stage.id}`,
        lessonId: stage.lessonId,
        exerciseId: stage.id,
        reviewTag: stage.reviewTag,
        prompt: stage.prompt,
        correctAnswer: stage.correctAnswer,
        missed: true,
        sourceKind: 'game',
        todayIso,
      });
    }
  }

  const baseMp = working.meowlandProgress ?? createDefaultMeowlandProgress();
  const prevCompleted = baseMp.completedTrialIds ?? [];
  const alreadyCleared = prevCompleted.includes(trial.id);
  const newlyCleared = cleared && !alreadyCleared;

  const prevBestStars = baseMp.trialBestStars?.[trial.id] ?? 0;
  const nextBestStars = Math.max(prevBestStars, stars);

  const xpReward = !cleared ? 5 : newlyCleared ? trial.xpReward : 8;
  const coinReward = !cleared ? 0 : newlyCleared ? trial.coinReward : 4;

  // Deterministic pending milestone chest on first 3-star mastery of a trial
  let chestGranted: PendingMilestoneChest | null = null;
  const chestClaimKey = `trial-chest:${trial.id}`;
  const existingClaims = new Set(working.claimedRewardIds ?? []);
  if (
    stars === 3 &&
    trial.chestRewardKind &&
    !existingClaims.has(chestClaimKey) &&
    !(baseMp.openedChestIds ?? []).includes(chestClaimKey) &&
    !(baseMp.pendingMilestoneChests ?? []).some((c) => c.sourceKey === chestClaimKey)
  ) {
    chestGranted = {
      id: `pending-${chestClaimKey}`,
      kind: trial.chestRewardKind,
      sourceKey: chestClaimKey,
      sourceLabel: `${trial.title} (3★ Clear)`,
      grantedAtIso: todayIso,
    };
  }

  working = updateMeowlandProgressInProgress(working, (cur) => ({
    ...cur,
    completedTrialIds: cleared
      ? Array.from(new Set([...(cur.completedTrialIds ?? []), trial.id]))
      : [...(cur.completedTrialIds ?? [])],
    trialBestStars: {
      ...(cur.trialBestStars ?? {}),
      [trial.id]: nextBestStars,
    },
    pendingMilestoneChests: chestGranted
      ? [...(cur.pendingMilestoneChests ?? []), chestGranted]
      : [...(cur.pendingMilestoneChests ?? [])],
  }));

  if (chestGranted) {
    working = {
      ...working,
      claimedRewardIds: Array.from(new Set([...(working.claimedRewardIds ?? []), chestClaimKey])),
    };
  }

  const awarded = awardActivityProgress(working, {
    xpReward,
    coinReward,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });

  working = {
    ...awarded.nextProgress,
    totalCorrectAnswers: (awarded.nextProgress.totalCorrectAnswers ?? 0) + safeCorrect,
    totalAnswers: (awarded.nextProgress.totalAnswers ?? 0) + trial.stages.length,
  };

  let totalXp = awarded.awardedXp;
  let totalCoins = awarded.awardedCoins;
  let dailyPatrolAwarded = false;

  if (cleared) {
    const patrolRes = claimDailyMeowlandPatrolInProgress(working, { todayIso });
    if (patrolRes.awarded) {
      working = patrolRes.nextProgress;
      totalXp += patrolRes.awardedXp;
      totalCoins += patrolRes.awardedCoins;
      dailyPatrolAwarded = true;
    }
  }

  return {
    nextProgress: {
      ...working,
      unlockedBadgeIds: evaluateUnlockedBadges(working),
    },
    cleared,
    stars,
    newlyCleared,
    awardedXp: totalXp,
    awardedCoins: totalCoins,
    chestGranted,
    dailyPatrolAwarded,
  };
}
