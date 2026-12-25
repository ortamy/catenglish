import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import {
  ALL_TOWN_HOTSPOTS,
  countSolvedTownHotspots,
  GRAND_WORLD_DISTRICTS,
} from './catTownWorld';
import { PHYSICS_PUZZLES } from './physicsPuzzlesEngine';
import {
  DAILY_SPOTLIGHT_COINS,
  DAILY_SPOTLIGHT_XP,
  getDailySpotlightClaimId,
  isDailyGameSpotlightClaimed,
  resolveDailySpotlightModeId,
} from './dailySpotlightEngine';
import type { UserProgress } from '../types/learning';

export type GameModeId =
  | 'town'
  | 'talk'
  | 'multiplayer'
  | 'lab'
  | 'detective'
  | 'alphabet'
  | 'cinema'
  | 'gambit'
  | 'meowthon';

export type GameModeCategory = 'worlds' | 'speaking' | 'labs' | 'challenges';

export interface GameModeHighlight {
  id: string;
  title: string;
  description: string;
}

export interface GameModeSubLauncher {
  id: 'lab' | 'arcade' | 'puzzles';
  label: string;
  description: string;
}

export interface GameModeSpec {
  id: GameModeId;
  title: string;
  tagline: string;
  overview: string;
  category: GameModeCategory;
  categoryLabel: string;
  levelRange: string;
  formatLabel: string;
  rating: string;
  playsFullscreen: boolean;
  iconGradient: string;
  badgeAccent: string;
  primaryPlayLabel: string;
  highlights: GameModeHighlight[];
  tips: string[];
  subLaunchers?: GameModeSubLauncher[];
}

export const GAME_MODE_IDS: GameModeId[] = [
  'town',
  'talk',
  'multiplayer',
  'lab',
  'detective',
  'alphabet',
  'cinema',
  'gambit',
  'meowthon',
];

export const GAME_MODE_CATEGORIES: { id: 'all' | GameModeCategory; label: string }[] = [
  { id: 'all', label: 'All Modes' },
  { id: 'worlds', label: '3D Worlds' },
  { id: 'speaking', label: 'Speaking & Co-op' },
  { id: 'labs', label: '3D Labs' },
  { id: 'challenges', label: 'Stories & Runs' },
];

export const GAME_MODES: GameModeSpec[] = [
  {
    id: 'town',
    title: 'Meowland',
    tagline: 'Move the cat with English voice or text commands.',
    overview:
      'Roam seven interconnected biomes, speak or type spatial English commands, collect paw tools, complete city quests, and explore with friends.',
    category: 'worlds',
    categoryLabel: '3D Open World',
    levelRange: 'A1–C2',
    formatLabel: 'Fullscreen 3D World',
    rating: '4.9',
    playsFullscreen: true,
    iconGradient: 'from-emerald-500 to-teal-700',
    badgeAccent: 'bg-emerald-50 dark:bg-[#122621] border-emerald-200 dark:border-emerald-500/45 text-emerald-800 dark:text-emerald-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'districts',
        title: `${GRAND_WORLD_DISTRICTS.length} Districts & Biomes`,
        description:
          'Walk through Fountain Plaza, Cat Café, Sunny Park, Harbor Market, Library, Emerald Cove lighthouse, and Pine Peaks.',
      },
      {
        id: 'quests',
        title: 'Quests, Bag & Props',
        description:
          'Collect items, place picnic blankets or custom signs, and solve curriculum-linked English missions.',
      },
      {
        id: 'friends',
        title: 'Solo or With Friends',
        description:
          'Create or join a room code to meet companions, wave emotes, and practice together.',
      },
    ],
    tips: [
      'Use WASD / arrow keys or the touch pad inside the world to explore.',
      'Open Quests or Bag from the world corner drawers whenever you need a target.',
    ],
  },
  {
    id: 'talk',
    title: 'Meowchat',
    tagline: 'Chat tasks that turn into actions.',
    overview:
      'Practice real conversations with a responsive 3D cat tutor, switch difficulty and focus modes, earn XP for target words, and save useful phrases straight to your Vocab Deck.',
    category: 'speaking',
    categoryLabel: 'Speaking & AI Coach',
    levelRange: 'A1–C2',
    formatLabel: 'Voice & Text Chat',
    rating: '4.9',
    playsFullscreen: false,
    iconGradient: 'from-sky-500 to-indigo-700',
    badgeAccent: 'bg-sky-50 dark:bg-[#122434] border-sky-200 dark:border-sky-500/45 text-sky-800 dark:text-sky-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'live-stage',
        title: 'Reactive 3D Stage',
        description:
          'Every chat prompt drives animations, props, and mood reactions on the 3D cat stage.',
      },
      {
        id: 'target-words',
        title: 'Target Word Missions',
        description:
          'Use natural target expressions in context to clear speaking tasks and collect coins.',
      },
      {
        id: 'phrase-capture',
        title: 'One-Tap Phrase Saving',
        description:
          'Save standout replies and quick-check nuances directly into your spaced-repetition deck.',
      },
    ],
    tips: [
      'Tap starter intent chips if you want a quick warm-up prompt.',
      'Enable Voice in Settings or the stage bar to hear natural neural speech.',
    ],
  },
  {
    id: 'multiplayer',
    title: 'Meowhub',
    tagline: 'Speak with friends and AI cats in live 3D topic rooms.',
    overview:
      'Step into shared 3D rooms with friends or Speaking Club topics, move around together, trigger emotes, and complete collaborative English rounds.',
    category: 'speaking',
    categoryLabel: 'Co-op & Speaking Club',
    levelRange: 'A1–C2',
    formatLabel: 'Multiplayer 3D Room',
    rating: '4.8',
    playsFullscreen: false,
    iconGradient: 'from-teal-500 to-emerald-700',
    badgeAccent: 'bg-teal-50 dark:bg-[#122726] border-teal-200 dark:border-teal-500/45 text-teal-800 dark:text-teal-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'speaking-clubs',
        title: 'Themed Speaking Clubs',
        description:
          'Pick CEFR-matched topic rooms with structured discussion prompts and round timers.',
      },
      {
        id: 'live-sync',
        title: 'Shareable Room Codes',
        description:
          'Host a room instantly as a guest or linked learner and invite others with one code.',
      },
      {
        id: 'shared-actions',
        title: '3D Emotes & Quick Chat',
        description:
          'Wave, purr, jump, and swap outfits while practicing live social English.',
      },
    ],
    tips: [
      'Pick Quick Join for an instant room or switch to Speaking Club tabs inside.',
      'Use arrow keys or on-screen movement buttons to explore the shared patio.',
    ],
  },
  {
    id: 'lab',
    title: 'Meowlab',
    tagline: 'Test verbs, prepositions, and slow-mo jumps in 3D.',
    overview:
      'Experiment directly with English spatial logic: preview cat action vectors in Verb Lab, drag 3D props freely in Arcade Mode, or tune launch arcs in Meowphysics.',
    category: 'labs',
    categoryLabel: '3D Sandbox & Physics',
    levelRange: 'A1–C2',
    formatLabel: '3 Sandboxes Inside',
    rating: '4.9',
    playsFullscreen: false,
    iconGradient: 'from-amber-500 to-orange-700',
    badgeAccent: 'bg-amber-50 dark:bg-[#241e13] border-amber-200 dark:border-amber-500/45 text-amber-800 dark:text-amber-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'verb-lab',
        title: '3D Verb & Vector Lab',
        description:
          'Compare tricky prepositions and verb pairs side-by-side with live spatial physics arrows.',
      },
      {
        id: 'arcade',
        title: 'Spatial Arcade Mode',
        description:
          'Drag and drop 3D props onto the floor or surfaces to inspect coordinates and distances.',
      },
      {
        id: 'puzzles',
        title: `${PHYSICS_PUZZLES.length} Meowphysics`,
        description:
          'Adjust angle, force, and Slow-Mo playback speed to help the cat land cleanly on targets.',
      },
    ],
    tips: [
      'Switch anytime between Verb Lab, Arcade Mode, and Meowphysics using the mode bar.',
      'Toggle 0.5x or 0.25x Slow-Mo to study exact jump arcs and collision boundaries.',
    ],
    subLaunchers: [
      {
        id: 'lab',
        label: 'Verb Lab',
        description: 'Action vectors & contrast demos',
      },
      {
        id: 'arcade',
        label: 'Arcade Mode',
        description: 'Drag 3D props & test coordinates',
      },
      {
        id: 'puzzles',
        label: 'Meowphysics',
        description: `Solve ${PHYSICS_PUZZLES.length} trajectory challenges`,
      },
    ],
  },
  {
    id: 'detective',
    title: 'Meowsleuth',
    tagline: 'Decode words by roots and clues.',
    overview:
      'Assemble 3D prefix, root, and suffix blocks to crack unfamiliar words and compare brick-yard and castle clue scenes across A1–C2 cases.',
    category: 'labs',
    categoryLabel: 'Morphology Detective',
    levelRange: 'A1–C2',
    formatLabel: 'Fullscreen & Quick View',
    rating: '4.9',
    playsFullscreen: true,
    iconGradient: 'from-violet-600 to-indigo-800',
    badgeAccent: 'bg-violet-50 dark:bg-[#211936] border-violet-200 dark:border-violet-500/45 text-violet-800 dark:text-violet-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'word-blocks',
        title: '3D Word-Block Clues',
        description:
          'Snap prefixes, stems, and suffixes together to see how word parts shift meaning.',
      },
      {
        id: 'castle-brick',
        title: 'Castle & Brick Rooms',
        description:
          'Inspect contextual 3D prop scenes and spot false-prefix traps like "uncle" or "read".',
      },
      {
        id: 'cases',
        title: `${WORD_DETECTIVE_CASES.length} Mystery Cases`,
        description:
          'Solve everyday and advanced clue cases or analyze custom unfamiliar words live.',
      },
    ],
    tips: [
      'Launch Play for the immersive fullscreen 3D detective shell or open Quick View anytime.',
      'Tap any unfamiliar word inside a clue sentence to inspect its breakdown and save it.',
    ],
  },
  {
    id: 'alphabet',
    title: 'Meowbloxy',
    tagline: 'Spell first English words with 3D letter cubes.',
    overview:
      'Tap bright 3D letter cubes, spell starter words step-by-step, and hunt letters on stage with playful phonics feedback.',
    category: 'labs',
    categoryLabel: 'Phonics & First Words',
    levelRange: 'Kids · A1',
    formatLabel: 'Interactive 3D Cubes',
    rating: '4.9',
    playsFullscreen: false,
    iconGradient: 'from-rose-500 to-pink-700',
    badgeAccent: 'bg-rose-50 dark:bg-[#2a1920] border-rose-200 dark:border-rose-500/45 text-rose-800 dark:text-rose-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'explore',
        title: 'A–Z 3D Cube Shelf',
        description:
          'Tap every letter cube from A to Z to hear crystal-clear sounds and watch cube pops.',
      },
      {
        id: 'spell',
        title: 'Step-by-Step Spelling',
        description:
          'Assemble first-word cubes in order and unlock starter vocabulary stars.',
      },
      {
        id: 'hunt',
        title: 'Letter Hunt Game',
        description:
          'Spot the target letter cube quickly to build letter recognition and streaks.',
      },
    ],
    tips: [
      'Try Explore first for sounds, then switch to Spell or Hunt to earn coins.',
      'Keep Voice enabled to hear each letter and spelled word spoken slowly.',
    ],
  },
  {
    id: 'cinema',
    title: 'Meowscreeny',
    tagline: 'Watch 3D mini-stories and tap any subtitle word.',
    overview:
      'Watch episodic 3D cat stories with distinct character voices, interactive tappable subtitles that save directly to your Vocab Deck, and linked grammar lessons.',
    category: 'challenges',
    categoryLabel: '3D Interactive Cinema',
    levelRange: 'Kids–C1',
    formatLabel: `${CAT_CINEMA_SHOWS.length} Original Series`,
    rating: '4.9',
    playsFullscreen: false,
    iconGradient: 'from-indigo-500 to-sky-700',
    badgeAccent: 'bg-indigo-50 dark:bg-[#1b1f33] border-indigo-200 dark:border-indigo-500/45 text-indigo-800 dark:text-indigo-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'series',
        title: `${CAT_CINEMA_SHOWS.length} Story Series`,
        description:
          'Stream animated 3D scenes across mystery, bookshop, and lab storylines.',
      },
      {
        id: 'subtitles',
        title: 'Tappable Subtitle Lookup',
        description:
          'Tap any word in the subtitles to pause, hear pronunciation, and save with a scene memory anchor.',
      },
      {
        id: 'voices',
        title: 'Distinct Character Voices',
        description:
          'Inspector Purr, Professor Nova, Ginger, and Mochi speak with matched neural voices.',
      },
    ],
    tips: [
      'Tap any highlighted deck word during playback to jump straight to its definition.',
      'Toggle Russian subtitles or playback speed from the player bar.',
    ],
  },
  {
    id: 'gambit',
    title: 'Meowclawy',
    tagline: 'Beat timed grammar rounds and keep your streak alive.',
    overview:
      'Test your accuracy under gentle timer pressure, stack combo multipliers, choose between cashing out coins or taking high-stakes relic pacts, and climb your high score.',
    category: 'challenges',
    categoryLabel: 'Strategy & Speed Rounds',
    levelRange: 'A2–C2',
    formatLabel: '3D Arena Runs',
    rating: '4.8',
    playsFullscreen: false,
    iconGradient: 'from-slate-800 to-amber-700',
    badgeAccent: 'bg-amber-50 dark:bg-[#241e13] border-amber-200 dark:border-amber-500/45 text-amber-900 dark:text-amber-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'push-luck',
        title: 'Cash Out or Push Luck',
        description:
          'Bank coins safely between rounds or risk your streak for bigger multipliers.',
      },
      {
        id: 'relics',
        title: 'Synergies & Pact Scars',
        description:
          'Draft game-changing spatial synergies or accept tricky pact constraints for bonus payouts.',
      },
      {
        id: '3d-arena',
        title: 'Live 3D Gambit Stage',
        description:
          'Watch your armored or scholarly cat react to streaks, calm windows, and victories.',
      },
    ],
    tips: [
      'Use calm windows to catch your breath before locking in your next wager.',
      'Bank your coins early if you are protecting a high streak run.',
    ],
  },
  {
    id: 'meowthon',
    title: 'Meowthon',
    tagline: 'Co-op timed lesson marathon with blind answers and live reveal.',
    overview:
      'Pick one or more lessons from the curriculum, lock answers privately in turns against a shared timer, reveal everyone together, and climb the room leaderboard.',
    category: 'speaking',
    categoryLabel: 'Co-op Lesson Marathon',
    levelRange: 'A1–C2',
    formatLabel: '2–4 Players · Local',
    rating: '4.9',
    playsFullscreen: false,
    iconGradient: 'from-emerald-600 to-cyan-700',
    badgeAccent: 'bg-emerald-50 dark:bg-[#122621] border-emerald-200 dark:border-emerald-500/45 text-emerald-900 dark:text-emerald-200',
    primaryPlayLabel: 'Play',
    highlights: [
      {
        id: 'blind-turns',
        title: 'Blind Turns & Live Reveal',
        description:
          'Answers stay hidden until every player locks in or time runs out, then all cards flip at once.',
      },
      {
        id: 'lesson-blocks',
        title: 'Pick Any Lessons',
        description:
          'Combine curriculum lessons by CEFR level into crisp 5, 8, or 12-question marathon blocks.',
      },
      {
        id: 'coop-bonus',
        title: 'Speed, Streak & Co-op Coins',
        description:
          'Earn accuracy, speed, and streak points plus extra company coins for playing together.',
      },
    ],
    tips: [
      'Press keys 1–4 to lock your answer quickly before the turn timer expires.',
      'Hit Next Lesson on the summary card to roll straight into the next topic.',
    ],
  },
];

export function isGameModeTab(tab: string): tab is GameModeId {
  return (GAME_MODE_IDS as string[]).includes(tab);
}

export function getGameModeSpec(modeId: GameModeId): GameModeSpec {
  return GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0];
}

export function getOrderedGameModes(
  progress: Pick<UserProgress, 'track' | 'preferredCefrLevel'>
): GameModeSpec[] {
  const priorityMap = new Map<GameModeId, number>();
  if (progress.track === 'kids') {
    priorityMap.set('alphabet', 0);
    priorityMap.set('town', 1);
    priorityMap.set('cinema', 2);
    priorityMap.set('talk', 3);
    priorityMap.set('lab', 4);
    priorityMap.set('multiplayer', 5);
    priorityMap.set('detective', 6);
    priorityMap.set('gambit', 7);
    priorityMap.set('meowthon', 8);
  } else if (progress.preferredCefrLevel === 'B1+') {
    priorityMap.set('talk', 0);
    priorityMap.set('detective', 1);
    priorityMap.set('gambit', 2);
    priorityMap.set('meowthon', 3);
    priorityMap.set('town', 4);
    priorityMap.set('multiplayer', 5);
    priorityMap.set('cinema', 6);
    priorityMap.set('lab', 7);
    priorityMap.set('alphabet', 8);
  } else if (progress.preferredCefrLevel === 'A2') {
    priorityMap.set('town', 0);
    priorityMap.set('talk', 1);
    priorityMap.set('cinema', 2);
    priorityMap.set('meowthon', 3);
    priorityMap.set('detective', 4);
    priorityMap.set('multiplayer', 5);
    priorityMap.set('lab', 6);
    priorityMap.set('gambit', 7);
    priorityMap.set('alphabet', 8);
  } else {
    GAME_MODES.forEach((m, idx) => priorityMap.set(m.id, idx));
  }

  return [...GAME_MODES].sort(
    (a, b) => (priorityMap.get(a.id) ?? 99) - (priorityMap.get(b.id) ?? 99)
  );
}

export function getRecommendedModeIds(
  progress: Pick<UserProgress, 'track' | 'preferredCefrLevel'>
): Set<GameModeId> {
  if (progress.track === 'kids') {
    return new Set<GameModeId>(['alphabet', 'town', 'cinema']);
  }
  if (progress.preferredCefrLevel === 'B1+') {
    return new Set<GameModeId>(['talk', 'detective', 'gambit']);
  }
  if (progress.preferredCefrLevel === 'A2') {
    return new Set<GameModeId>(['town', 'talk', 'cinema']);
  }
  return new Set<GameModeId>(['town', 'talk', 'lab']);
}

export function getGameModeProgressSummary(
  modeId: GameModeId,
  progress: UserProgress
): string {
  switch (modeId) {
    case 'town': {
      const solved = countSolvedTownHotspots(progress.townCompletedChallengeIds);
      return solved > 0
        ? `${solved}/${ALL_TOWN_HOTSPOTS.length} world tasks solved`
        : `${GRAND_WORLD_DISTRICTS.length} districts · ${ALL_TOWN_HOTSPOTS.length} tasks`;
    }
    case 'talk': {
      const done = (progress.talkCompletedTaskIds ?? []).length;
      return done > 0 ? `${done}/6 voice & chat tasks` : '6 guided chat tasks';
    }
    case 'multiplayer':
      return 'Live rooms · Speaking Club';
    case 'lab': {
      const puzzlesSolved = (progress.solvedPuzzleIds ?? []).length;
      return puzzlesSolved > 0
        ? `${puzzlesSolved}/${PHYSICS_PUZZLES.length} physics puzzles solved`
        : `Verb Lab · ${PHYSICS_PUZZLES.length} slow-mo puzzles`;
    }
    case 'detective': {
      const solved = progress.solvedDetectiveIds.length;
      return solved > 0
        ? `${solved}/${WORD_DETECTIVE_CASES.length} mystery cases solved`
        : `${WORD_DETECTIVE_CASES.length} word mystery cases`;
    }
    case 'alphabet': {
      const letters = (progress.kidsAlphabetLetters ?? []).length;
      return letters > 0 ? `${letters}/26 letter cubes explored` : '26 3D letter cubes';
    }
    case 'cinema': {
      const totalEpisodes = CAT_CINEMA_SHOWS.reduce(
        (sum, s) => sum + s.episodes.length,
        0
      );
      const done = (progress.completedCinemaEpisodeIds ?? []).length;
      return done > 0 ? `${done}/${totalEpisodes} episodes watched` : `${totalEpisodes} 3D story episodes`;
    }
    case 'gambit': {
      const best = progress.gambitBestScore ?? 0;
      const runs = progress.gambitRunsCompleted ?? 0;
      return runs > 0 ? `Best score ${best} · ${runs} runs` : '5-round streak runs';
    }
    case 'meowthon': {
      const best = progress.meowthonBestScore ?? 0;
      const runs = progress.meowthonRunsCompleted ?? 0;
      return runs > 0
        ? `Best score ${best} · ${runs} runs`
        : '2–4 player lesson marathon';
    }
  }
}

export interface DailyGameSpotlight {
  mode: GameModeSpec;
  claimId: string;
  claimed: boolean;
  xpReward: number;
  coinReward: number;
}

export function getDailyGameSpotlight(
  todayIso: string,
  progress: Pick<UserProgress, 'track' | 'claimedRewardIds'>
): DailyGameSpotlight {
  const modeId = resolveDailySpotlightModeId(todayIso, progress.track);
  return {
    mode: getGameModeSpec(modeId),
    claimId: getDailySpotlightClaimId(todayIso),
    claimed: isDailyGameSpotlightClaimed(progress.claimedRewardIds, todayIso),
    xpReward: DAILY_SPOTLIGHT_XP,
    coinReward: DAILY_SPOTLIGHT_COINS,
  };
}

