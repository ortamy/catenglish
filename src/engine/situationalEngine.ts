import type {
  CefrLevel,
  LessonRecord,
  ReviewItem,
  SceneSpec,
  UserProgress,
} from '../types/learning.ts';
import type { HydratedVocabCard } from './vocabDeckEngine.ts';
import { normalizeClaimedRewardIds } from './economySecurity.ts';
import {
  awardActivityProgress,
  evaluateUnlockedBadges,
  getTodayIso,
  shiftIsoDate,
} from './progressEngine.ts';

export type StageReactionKind = 'celebrate' | 'thinking' | 'happy' | 'oops';

export interface SituationalTurnOption {
  id: string;
  text: string;
  isNatural: boolean;
  coachingNote: string;
  reaction: StageReactionKind;
}

export interface SituationalTurn {
  id: string;
  partnerRole: string;
  partnerLine: string;
  prompt: string;
  scene: SceneSpec;
  options: SituationalTurnOption[];
}

export interface SituationalMiniScene {
  id: string;
  title: string;
  settingLabel: string;
  level: CefrLevel;
  summary: string;
  turns: SituationalTurn[];
}

export const MINI_SCENE_FIRST_CLEAR_COINS = 10;
export const MINI_SCENE_BASE_XP = 20;

export const SITUATIONAL_MINI_SCENES: SituationalMiniScene[] = [
  {
    id: 'coffee-shop',
    title: 'Coffee Shop Order',
    settingLabel: 'Morning Café',
    level: 'A1',
    summary: 'Order a drink politely, answer a follow-up question, and pick up your cup.',
    turns: [
      {
        id: 'coffee-1',
        partnerRole: 'Barista',
        partnerLine: 'Morning! What can I get started for you today?',
        prompt: 'Choose the most polite and natural cafe order:',
        scene: {
          sceneId: 'table-counter',
          action: 'waitBeside',
          mood: 'happy',
          accessibleText: 'Cat waiting politely beside a coffee counter',
          caption: 'Ordering at a cafe counter',
        },
        options: [
          {
            id: 'c1-nat',
            text: 'Could I have an oat latte to go, please?',
            isNatural: true,
            coachingNote: '"Could I have... please?" sounds warm and natural in every cafe.',
            reaction: 'celebrate',
          },
          {
            id: 'c1-lit',
            text: 'Give me one coffee quickly now.',
            isNatural: false,
            coachingNote: 'Too blunt — softening with "Could I have..." or "I’d like..." feels much friendlier.',
            reaction: 'thinking',
          },
          {
            id: 'c1-awk',
            text: 'I am wanting coffee inside a cup.',
            isNatural: false,
            coachingNote: 'Avoid "-ing" with "want" for orders; use "I’d like" or "Could I have".',
            reaction: 'oops',
          },
        ],
      },
      {
        id: 'coffee-2',
        partnerRole: 'Barista',
        partnerLine: 'Sure thing! Would you like that hot or iced?',
        prompt: 'Reply clearly and keep the conversation friendly:',
        scene: {
          sceneId: 'cafe-lounge',
          action: 'sitOn',
          mood: 'curious',
          accessibleText: 'Cat sitting neatly at the coffee bar',
          caption: 'Hot or iced preference',
        },
        options: [
          {
            id: 'c2-nat',
            text: 'Iced, please, with just a little ice.',
            isNatural: true,
            coachingNote: 'Short, crisp answer with an easy customization ("with just a little ice").',
            reaction: 'happy',
          },
          {
            id: 'c2-awk',
            text: 'Yes, hot and cold both together.',
            isNatural: false,
            coachingNote: 'Pick one option clearly ("Hot, please" or "Iced, please").',
            reaction: 'thinking',
          },
          {
            id: 'c2-lit',
            text: 'Make it ice temperature.',
            isNatural: false,
            coachingNote: 'Baristas say "iced" rather than "ice temperature".',
            reaction: 'oops',
          },
        ],
      },
      {
        id: 'coffee-3',
        partnerRole: 'Barista',
        partnerLine: 'Can I grab a name for the cup?',
        prompt: 'Give your name naturally:',
        scene: {
          sceneId: 'word-blocks',
          action: 'inspectClues',
          mood: 'happy',
          accessibleText: 'Cat checking a name cup tag',
          caption: 'Name for the order',
        },
        options: [
          {
            id: 'c3-nat',
            text: 'It’s Whiskers — thanks!',
            isNatural: true,
            coachingNote: '"It’s [Name]" plus a quick "thanks" is effortless everyday English.',
            reaction: 'celebrate',
          },
          {
            id: 'c3-awk',
            text: 'My passport title belongs to Whiskers.',
            isNatural: false,
            coachingNote: 'Way too formal for a coffee cup — a simple "It’s..." works best.',
            reaction: 'oops',
          },
          {
            id: 'c3-lit',
            text: 'Write my calling word.',
            isNatural: false,
            coachingNote: 'Use "It’s [Name]" or "You can put [Name]".',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'coffee-4',
        partnerRole: 'Barista',
        partnerLine: 'Here’s your iced oat latte! Have a great morning.',
        prompt: 'Close the interaction warmly:',
        scene: {
          sceneId: 'two-cats-exchange',
          action: 'giveObject',
          mood: 'happy',
          characterCount: 2,
          accessibleText: 'Two cats exchanging a friendly farewell',
          caption: 'Warm cafe thank-you',
        },
        options: [
          {
            id: 'c4-nat',
            text: 'Thanks so much! You too.',
            isNatural: true,
            coachingNote: '"You too!" naturally mirrors "Have a great morning."',
            reaction: 'celebrate',
          },
          {
            id: 'c4-awk',
            text: 'You have morning also.',
            isNatural: false,
            coachingNote: 'Shorten to "You too!" or "Have a great day too!"',
            reaction: 'thinking',
          },
          {
            id: 'c4-lit',
            text: 'Receipt finished, goodbye.',
            isNatural: false,
            coachingNote: 'A warm "Thanks so much, you too!" sounds natural and polite.',
            reaction: 'oops',
          },
        ],
      },
    ],
  },
  {
    id: 'hotel-checkin',
    title: 'Hotel Check-In',
    settingLabel: 'Lobby Desk',
    level: 'A2',
    summary: 'Confirm your reservation, ask about breakfast hours, and grab your key card.',
    turns: [
      {
        id: 'hotel-1',
        partnerRole: 'Receptionist',
        partnerLine: 'Welcome to Pine Peaks Inn! How can I help you today?',
        prompt: 'State why you are here:',
        scene: {
          sceneId: 'doorway',
          action: 'waitBeside',
          mood: 'happy',
          accessibleText: 'Cat arriving at the hotel check-in desk',
          caption: 'Checking in at reception',
        },
        options: [
          {
            id: 'h1-nat',
            text: 'Hi! I have a reservation under Alex Mercer.',
            isNatural: true,
            coachingNote: '"A reservation under [Name]" is the standard check-in phrase.',
            reaction: 'celebrate',
          },
          {
            id: 'h1-awk',
            text: 'I booked a sleeping room on my phone.',
            isNatural: false,
            coachingNote: 'People simply say "I have a reservation" or "I’m checking in".',
            reaction: 'thinking',
          },
          {
            id: 'h1-lit',
            text: 'Give my room key immediately.',
            isNatural: false,
            coachingNote: 'Mentioning your reservation first lets reception look you up smoothly.',
            reaction: 'oops',
          },
        ],
      },
      {
        id: 'hotel-2',
        partnerRole: 'Receptionist',
        partnerLine: 'Found it! Two nights in a quiet courtyard room. Any questions?',
        prompt: 'Ask politely about breakfast timing:',
        scene: {
          sceneId: 'calendar-clock',
          action: 'waitBeside',
          mood: 'curious',
          timeDisplay: { kind: 'clock', label: '08:00' },
          accessibleText: 'Cat checking breakfast hours by a clock',
          caption: 'Asking about hotel schedule',
        },
        options: [
          {
            id: 'h2-nat',
            text: 'What time is breakfast served tomorrow morning?',
            isNatural: true,
            coachingNote: '"What time is breakfast served?" is polite and crystal clear.',
            reaction: 'celebrate',
          },
          {
            id: 'h2-awk',
            text: 'When does morning food happen?',
            isNatural: false,
            coachingNote: 'Use "breakfast" and "served" (or "start") for hotel meals.',
            reaction: 'thinking',
          },
          {
            id: 'h2-lit',
            text: 'Where do you put breakfast hours?',
            isNatural: false,
            coachingNote: '"What time is breakfast?" directly asks for the schedule.',
            reaction: 'oops',
          },
        ],
      },
      {
        id: 'hotel-3',
        partnerRole: 'Receptionist',
        partnerLine: 'From 7:00 to 10:00 AM downstairs. Here is your key card for room 304.',
        prompt: 'Confirm where the elevator is:',
        scene: {
          sceneId: 'stairs-hall',
          action: 'climbUp',
          mood: 'curious',
          accessibleText: 'Cat looking toward the upper floor stairs',
          caption: 'Asking for directions inside a building',
        },
        options: [
          {
            id: 'h3-nat',
            text: 'Got it, thanks! Which way are the elevators?',
            isNatural: true,
            coachingNote: '"Which way is/are...?" is the cleanest way to ask indoor directions.',
            reaction: 'happy',
          },
          {
            id: 'h3-awk',
            text: 'Show me the lifting machine.',
            isNatural: false,
            coachingNote: 'Use "elevator" (US) or "lift" (UK).',
            reaction: 'oops',
          },
          {
            id: 'h3-lit',
            text: 'Where stays the up-room?',
            isNatural: false,
            coachingNote: '"Which way are the elevators?" sounds smooth and natural.',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'hotel-4',
        partnerRole: 'Receptionist',
        partnerLine: 'Just around the corner to your right. Enjoy your stay!',
        prompt: 'Wrap up politely:',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'calmDown',
          mood: 'happy',
          accessibleText: 'Relaxed cat heading up to the hotel room',
          caption: 'Smooth check-in complete',
        },
        options: [
          {
            id: 'h4-nat',
            text: 'Thank you! Have a great evening.',
            isNatural: true,
            coachingNote: 'Warm and natural closing with zero friction.',
            reaction: 'celebrate',
          },
          {
            id: 'h4-awk',
            text: 'Yes, I go sleep right away.',
            isNatural: false,
            coachingNote: 'A simple "Thank you!" is much smoother.',
            reaction: 'thinking',
          },
          {
            id: 'h4-lit',
            text: 'Good bye, desk worker.',
            isNatural: false,
            coachingNote: '"Thank you, have a great evening!" sounds much friendlier.',
            reaction: 'oops',
          },
        ],
      },
    ],
  },
  {
    id: 'work-call',
    title: 'Quick Work Call',
    settingLabel: 'Team Stand-Up',
    level: 'B1',
    summary: 'Give a crisp status update, handle a brief audio glitch, and confirm next steps.',
    turns: [
      {
        id: 'work-1',
        partnerRole: 'Teammate',
        partnerLine: 'Hey! Before we start, can you hear me okay on your end?',
        prompt: 'Confirm audio clearly on a call:',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'listenMusic',
          mood: 'curious',
          accessibleText: 'Cat listening carefully to a quick team call',
          caption: 'Checking call audio',
        },
        options: [
          {
            id: 'w1-nat',
            text: 'Loud and clear! How about my audio?',
            isNatural: true,
            coachingNote: '"Loud and clear" is the classic, friendly phrase for call audio checks.',
            reaction: 'celebrate',
          },
          {
            id: 'w1-awk',
            text: 'Your mouth noise reaches my ears.',
            isNatural: false,
            coachingNote: 'Way too literal — say "Loud and clear!" or "I can hear you clearly."',
            reaction: 'oops',
          },
          {
            id: 'w1-lit',
            text: 'Audio is currently existing.',
            isNatural: false,
            coachingNote: '"I can hear you fine, thanks!" sounds much more natural.',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'work-2',
        partnerRole: 'Teammate',
        partnerLine: 'Sounds great. How is the design draft coming along?',
        prompt: 'Share a realistic, calm status update:',
        scene: {
          sceneId: 'table-counter',
          action: 'makeBuild',
          mood: 'teaching',
          professorMode: true,
          accessibleText: 'Professor cat presenting a project update',
          caption: 'Concise work update',
        },
        options: [
          {
            id: 'w2-nat',
            text: 'Almost there — I’ll send over the updated draft by 3 PM.',
            isNatural: true,
            coachingNote: '"Almost there" + a clear deadline ("by 3 PM") keeps teammates aligned.',
            reaction: 'celebrate',
          },
          {
            id: 'w2-awk',
            text: 'I am doing many works on it yesterday.',
            isNatural: false,
            coachingNote: '"Work" is uncountable; use "Almost there" or "I’m wrapping up the draft now."',
            reaction: 'oops',
          },
          {
            id: 'w2-lit',
            text: 'The file goes to finish later someday.',
            isNatural: false,
            coachingNote: 'Give a concrete estimate like "by 3 PM" or "this afternoon".',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'work-3',
        partnerRole: 'Teammate',
        partnerLine: 'Perfect. Oh, sorry — you cut out for two seconds. Could you repeat the deadline?',
        prompt: 'Clarify politely without frustration:',
        scene: {
          sceneId: 'calendar-clock',
          action: 'waitBeside',
          mood: 'curious',
          timeDisplay: { kind: 'clock', label: '15:00' },
          accessibleText: 'Cat pointing clearly to 3:00 PM on a clock',
          caption: 'Clarifying a time window',
        },
        options: [
          {
            id: 'w3-nat',
            text: 'No problem at all — I’ll share it by 3 PM today.',
            isNatural: true,
            coachingNote: '"No problem at all" keeps remote calls upbeat even with lag.',
            reaction: 'happy',
          },
          {
            id: 'w3-awk',
            text: 'Your internet is broken, listen better.',
            isNatural: false,
            coachingNote: 'Stay collaborative — "No problem, I said 3 PM today."',
            reaction: 'oops',
          },
          {
            id: 'w3-lit',
            text: 'Clock number three afternoon.',
            isNatural: false,
            coachingNote: 'Use "by 3 PM" or "at 3 o’clock this afternoon".',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'work-4',
        partnerRole: 'Teammate',
        partnerLine: 'Got it! Anything blocking you before then?',
        prompt: 'Close the check-in smoothly:',
        scene: {
          sceneId: 'two-cats-exchange',
          action: 'giveObject',
          mood: 'happy',
          characterCount: 2,
          accessibleText: 'Two cats wrapping up a productive call',
          caption: 'Confirming zero blockers',
        },
        options: [
          {
            id: 'w4-nat',
            text: 'All good on my side — I’ll ping you once it’s up!',
            isNatural: true,
            coachingNote: '"All good on my side" + "I’ll ping you" sounds crisp and modern.',
            reaction: 'celebrate',
          },
          {
            id: 'w4-awk',
            text: 'Nothing blocks my road.',
            isNatural: false,
            coachingNote: 'In team stand-ups, say "No blockers on my end" or "All good on my side."',
            reaction: 'thinking',
          },
          {
            id: 'w4-lit',
            text: 'Zero walls exist now.',
            isNatural: false,
            coachingNote: 'Say "All set for now!" or "No blockers on my end."',
            reaction: 'oops',
          },
        ],
      },
    ],
  },
  {
    id: 'street-chat',
    title: 'Weekend Street Chat',
    settingLabel: 'Neighborhood Park',
    level: 'A2',
    summary: 'Greet a neighbor, chat briefly about weekend plans, and wrap up naturally.',
    turns: [
      {
        id: 'street-1',
        partnerRole: 'Neighbor',
        partnerLine: 'Hey! Lovely weather today, isn’t it?',
        prompt: 'Respond warmly to casual small talk:',
        scene: {
          sceneId: 'bird-perch',
          action: 'watchBird',
          mood: 'happy',
          showBird: true,
          accessibleText: 'Cat enjoying sunny weather outdoors with a bird',
          caption: 'Friendly weather small talk',
        },
        options: [
          {
            id: 's1-nat',
            text: 'It really is! I had to get outside for a walk.',
            isNatural: true,
            coachingNote: '"It really is!" echoes the tag question ("isn’t it?") smoothly.',
            reaction: 'celebrate',
          },
          {
            id: 's1-awk',
            text: 'The sun atmosphere is acceptable.',
            isNatural: false,
            coachingNote: 'Too robotic for street small talk — "It really is!" feels warm.',
            reaction: 'oops',
          },
          {
            id: 's1-lit',
            text: 'Yes, weather exists nicely.',
            isNatural: false,
            coachingNote: '"Yeah, it’s gorgeous out!" is much more natural.',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'street-2',
        partnerRole: 'Neighbor',
        partnerLine: 'Totally! Are you up to anything fun this weekend?',
        prompt: 'Share a relaxed weekend plan:',
        scene: {
          sceneId: 'fence',
          action: 'jumpOver',
          mood: 'happy',
          accessibleText: 'Playful cat hopping outside on the weekend',
          caption: 'Talking about weekend plans',
        },
        options: [
          {
            id: 's2-nat',
            text: 'I’m meeting a friend for coffee and maybe checking out the book market.',
            isNatural: true,
            coachingNote: 'Present continuous ("I’m meeting...") is ideal for arranged plans.',
            reaction: 'celebrate',
          },
          {
            id: 's2-awk',
            text: 'I will doing coffee meeting.',
            isNatural: false,
            coachingNote: 'Avoid "will doing"; use "I’m meeting..." or "I’m going to meet...".',
            reaction: 'oops',
          },
          {
            id: 's2-lit',
            text: 'Weekend has no meaning for me.',
            isNatural: false,
            coachingNote: 'Even if relaxing at home, say "Just taking it easy at home!"',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'street-3',
        partnerRole: 'Neighbor',
        partnerLine: 'Oh nice, the book market by the fountain has great pastries too!',
        prompt: 'Show friendly interest:',
        scene: {
          sceneId: 'fish-meal',
          action: 'happySmile',
          mood: 'happy',
          accessibleText: 'Happy cat excited about market pastries',
          caption: 'Reacting with warm interest',
        },
        options: [
          {
            id: 's3-nat',
            text: 'Ooh, good tip — I’ll definitely grab a pastry while I’m there!',
            isNatural: true,
            coachingNote: '"Good tip!" + "while I’m there" keeps the chat light and natural.',
            reaction: 'happy',
          },
          {
            id: 's3-awk',
            text: 'Your food information is received.',
            isNatural: false,
            coachingNote: '"Thanks for the tip!" is far friendlier.',
            reaction: 'oops',
          },
          {
            id: 's3-lit',
            text: 'Pastry shall be acquired by me.',
            isNatural: false,
            coachingNote: 'Casual speech favors active verbs: "I’ll grab one!"',
            reaction: 'thinking',
          },
        ],
      },
      {
        id: 'street-4',
        partnerRole: 'Neighbor',
        partnerLine: 'Enjoy it! Catch you next week.',
        prompt: 'Say a casual neighborhood goodbye:',
        scene: {
          sceneId: 'two-cats-exchange',
          action: 'giveObject',
          mood: 'happy',
          characterCount: 2,
          accessibleText: 'Two neighbor cats waving goodbye',
          caption: 'Casual goodbye',
        },
        options: [
          {
            id: 's4-nat',
            text: 'See you around! Have a great weekend.',
            isNatural: true,
            coachingNote: '"See you around!" matches "Catch you next week" effortlessly.',
            reaction: 'celebrate',
          },
          {
            id: 's4-awk',
            text: 'We terminate speaking now.',
            isNatural: false,
            coachingNote: 'Say "See you later!" or "Have a good weekend!"',
            reaction: 'oops',
          },
          {
            id: 's4-lit',
            text: 'Next seven days, neighbor.',
            isNatural: false,
            coachingNote: '"Catch you later!" or "See you around!" sounds completely natural.',
            reaction: 'thinking',
          },
        ],
      },
    ],
  },
];

export function completeSituationalMiniSceneInProgress(
  prev: UserProgress,
  payload: {
    sceneId: string;
    naturalChoicesCount: number;
    totalTurns: number;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedXp: number;
  awardedCoins: number;
  firstClear: boolean;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const claimId = `mini-scene:${payload.sceneId}`;
  const existingClaims = normalizeClaimedRewardIds(prev.claimedRewardIds);
  const completedIds = Array.isArray(prev.completedMiniSceneIds)
    ? prev.completedMiniSceneIds
    : [];
  const firstClear =
    !completedIds.includes(payload.sceneId) && !existingClaims.includes(claimId);

  const xpReward = MINI_SCENE_BASE_XP + Math.max(0, payload.naturalChoicesCount) * 3;
  const coinReward = firstClear ? MINI_SCENE_FIRST_CLEAR_COINS : 3;

  const updatedBase: UserProgress = {
    ...prev,
    completedMiniSceneIds: Array.from(new Set([...completedIds, payload.sceneId])),
    claimedRewardIds: firstClear ? [...existingClaims, claimId] : existingClaims,
    totalCorrectAnswers: prev.totalCorrectAnswers + Math.max(0, payload.naturalChoicesCount),
    totalAnswers: prev.totalAnswers + Math.max(0, payload.totalTurns),
  };

  const awarded = awardActivityProgress(updatedBase, {
    xpReward,
    coinReward,
    category: 'fluency',
    todayIso,
  });

  return {
    nextProgress: {
      ...awarded.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(awarded.nextProgress),
    },
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    firstClear,
  };
}

export interface DailyMicroChallengePrompt {
  id: string;
  level: CefrLevel;
  topic: string;
  prompt: string;
  audioPhrase: string;
  options: string[];
  correctAnswer: string;
  coachingNote: string;
  scene: SceneSpec;
}

export const DAILY_MICRO_CHALLENGE_COINS = 15;
export const DAILY_MICRO_CHALLENGE_XP = 15;

export const DAILY_MICRO_CHALLENGES: DailyMicroChallengePrompt[] = [
  {
    id: 'dm-1',
    level: 'A1',
    topic: 'Prepositions',
    prompt: 'Tap the phrase that matches the cat’s cozy spot:',
    audioPhrase: 'The kitten curls up inside the warm box.',
    options: ['inside the warm box', 'across the warm box', 'through the warm box'],
    correctAnswer: 'inside the warm box',
    coachingNote: '"Inside" places the cat enclosed by four walls.',
    scene: {
      sceneId: 'box-place',
      action: 'sitInside',
      mood: 'happy',
      accessibleText: 'Cat curled up inside a warm box',
      caption: 'INSIDE = enclosed in a container',
    },
  },
  {
    id: 'dm-2',
    level: 'A2',
    topic: 'Polite Requests',
    prompt: 'Pick the smoothest cafe request:',
    audioPhrase: 'Could I get a small tea to go, please?',
    options: [
      'Could I get a small tea to go, please?',
      'Give a small tea to my hand.',
      'I am needing tea quickly.',
    ],
    correctAnswer: 'Could I get a small tea to go, please?',
    coachingNote: '"Could I get ... to go, please?" is natural everywhere.',
    scene: {
      sceneId: 'table-counter',
      action: 'waitBeside',
      mood: 'happy',
      accessibleText: 'Cat waiting politely at a cafe counter',
      caption: 'Polite cafe phrasing',
    },
  },
  {
    id: 'dm-3',
    level: 'B1',
    topic: 'Time Anchors',
    prompt: 'Choose the right duration anchor:',
    audioPhrase: 'She has practiced English for fifteen minutes every morning.',
    options: ['for fifteen minutes', 'since fifteen minutes', 'during fifteen minutes'],
    correctAnswer: 'for fifteen minutes',
    coachingNote: 'Use "for" before a measured length of time.',
    scene: {
      sceneId: 'calendar-clock',
      action: 'waitBeside',
      mood: 'teaching',
      professorMode: true,
      timeDisplay: { kind: 'clock', label: '15m' },
      accessibleText: 'Professor cat beside a 15-minute clock',
      caption: 'FOR + length of time',
    },
  },
  {
    id: 'dm-4',
    level: 'A1',
    topic: 'Motion Arcs',
    prompt: 'Pick the phrase describing this leap:',
    audioPhrase: 'Watch the cat jump right over the white fence.',
    options: ['over the white fence', 'under the white fence', 'between the white fence'],
    correctAnswer: 'over the white fence',
    coachingNote: '"Over" arcs cleanly above a barrier.',
    scene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      accessibleText: 'Cat jumping over a white fence',
      caption: 'OVER = arc above a barrier',
    },
  },
  {
    id: 'dm-5',
    level: 'A2',
    topic: 'Make vs. Do',
    prompt: 'Choose the natural verb collocation:',
    audioPhrase: 'Let’s make a quick decision before lunch.',
    options: ['make a quick decision', 'do a quick decision', 'say a quick decision'],
    correctAnswer: 'make a quick decision',
    coachingNote: 'In English, you "make" decisions, plans, and mistakes.',
    scene: {
      sceneId: 'word-blocks',
      action: 'makeBuild',
      mood: 'teaching',
      professorMode: true,
      accessibleText: 'Cat assembling word blocks',
      caption: 'MAKE a decision',
    },
  },
  {
    id: 'dm-6',
    level: 'B1',
    topic: 'Remote Calls',
    prompt: 'Confirm audio clearly on a call:',
    audioPhrase: 'I can hear you loud and clear!',
    options: [
      'I can hear you loud and clear!',
      'Your voice is listening to me.',
      'I watch your speaking sound.',
    ],
    correctAnswer: 'I can hear you loud and clear!',
    coachingNote: '"Loud and clear" means audio comes through cleanly.',
    scene: {
      sceneId: 'cozy-lounge',
      action: 'listenMusic',
      mood: 'happy',
      accessibleText: 'Cat listening attentively on a call',
      caption: 'Loud and clear',
    },
  },
  {
    id: 'dm-7',
    level: 'A2',
    topic: 'Perception',
    prompt: 'Track ongoing motion carefully:',
    audioPhrase: 'The cat watches the little sparrow hop across the branch.',
    options: ['watches the little sparrow', 'sees the sparrow quickly', 'hears the sparrow color'],
    correctAnswer: 'watches the little sparrow',
    coachingNote: '"Watch" fits focused, continuous observation of movement.',
    scene: {
      sceneId: 'bird-perch',
      action: 'watchBird',
      mood: 'curious',
      showBird: true,
      accessibleText: 'Cat watching a bird hop along a perch',
      caption: 'WATCH = active ongoing focus',
    },
  },
  {
    id: 'dm-8',
    level: 'B1',
    topic: 'Comfort & Habits',
    prompt: 'Describe feeling comfortable with something now:',
    audioPhrase: 'After a month abroad, she is used to driving on the left.',
    options: ['is used to driving', 'used to driving', 'use to drive'],
    correctAnswer: 'is used to driving',
    coachingNote: '"be used to + -ing" means familiar and comfortable now.',
    scene: {
      sceneId: 'doorway',
      action: 'calmDown',
      mood: 'happy',
      stageTheme: 'rainy',
      gagEffect: 'rain',
      propItem: 'umbrella',
      accessibleText: 'Calm cat under rainy sky with umbrella',
      caption: 'BE USED TO = comfortable now',
    },
  },
];

function computeDayNumber(isoDate: string): number {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(ms)) return 0;
  return Math.floor(ms / 86_400_000);
}

export function getDailyMicroChallenge(
  progress: UserProgress,
  todayIso = getTodayIso()
): DailyMicroChallengePrompt {
  const dayNum = computeDayNumber(todayIso);
  const preferred = progress.preferredCefrLevel;
  const pool =
    preferred === 'B1+'
      ? DAILY_MICRO_CHALLENGES.filter((c) => c.level === 'B1' || c.level === 'A2')
      : preferred === 'A1'
        ? DAILY_MICRO_CHALLENGES.filter((c) => c.level === 'A1' || c.level === 'A2')
        : DAILY_MICRO_CHALLENGES;
  const activePool = pool.length > 0 ? pool : DAILY_MICRO_CHALLENGES;
  return activePool[((dayNum % activePool.length) + activePool.length) % activePool.length];
}

export function isDailyMicroChallengeCompletedToday(
  progress: UserProgress,
  todayIso = getTodayIso()
): boolean {
  const claimId = `daily-micro:${todayIso}`;
  const claims = normalizeClaimedRewardIds(progress.claimedRewardIds);
  return (
    progress.dailyMicroChallenge?.lastCompletedDateIso === todayIso || claims.includes(claimId)
  );
}

export function completeDailyMicroChallengeInProgress(
  prev: UserProgress,
  payload: {
    correct: boolean;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedXp: number;
  awardedCoins: number;
  alreadyCompletedToday: boolean;
  dailyMicroStreak: number;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const claimId = `daily-micro:${todayIso}`;
  const existingClaims = normalizeClaimedRewardIds(prev.claimedRewardIds);
  const alreadyCompletedToday =
    prev.dailyMicroChallenge?.lastCompletedDateIso === todayIso ||
    existingClaims.includes(claimId);

  if (alreadyCompletedToday) {
    return {
      nextProgress: prev,
      awardedXp: 0,
      awardedCoins: 0,
      alreadyCompletedToday: true,
      dailyMicroStreak: prev.dailyMicroChallenge?.streakDays ?? 0,
    };
  }

  const prevMeta = prev.dailyMicroChallenge;
  const yesterdayIso = shiftIsoDate(todayIso, -1);
  const nextMicroStreak =
    prevMeta?.lastCompletedDateIso === yesterdayIso
      ? (prevMeta.streakDays ?? 0) + 1
      : 1;

  const updatedBase: UserProgress = {
    ...prev,
    claimedRewardIds: [...existingClaims, claimId],
    dailyMicroChallenge: {
      lastCompletedDateIso: todayIso,
      totalCompleted: (prevMeta?.totalCompleted ?? 0) + 1,
      streakDays: nextMicroStreak,
      lastCorrect: payload.correct,
    },
    totalCorrectAnswers: prev.totalCorrectAnswers + (payload.correct ? 1 : 0),
    totalAnswers: prev.totalAnswers + 1,
  };

  const awarded = awardActivityProgress(updatedBase, {
    xpReward: DAILY_MICRO_CHALLENGE_XP,
    coinReward: DAILY_MICRO_CHALLENGE_COINS,
    category: 'fluency',
    todayIso,
  });

  return {
    nextProgress: {
      ...awarded.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(awarded.nextProgress),
    },
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    alreadyCompletedToday: false,
    dailyMicroStreak: nextMicroStreak,
  };
}

export type MasteryStatus = 'new' | 'practicing' | 'needs-review' | 'mastered';

export function getVocabMasteryStatus(card: Pick<HydratedVocabCard, 'srs' | 'isChallenging' | 'isMastered'>): MasteryStatus {
  if (card.isMastered) return 'mastered';
  if (card.isChallenging || (card.srs?.lapses ?? 0) > 0) return 'needs-review';
  if (card.srs && (card.srs.repetitions > 0 || card.srs.lastReviewedAt)) return 'practicing';
  return 'new';
}

export function getReviewItemMasteryStatus(
  item: Pick<ReviewItem, 'timesMissed' | 'timesResolved' | 'intervalDays' | 'nextReviewDateIso'>,
  todayIso = getTodayIso()
): MasteryStatus {
  if (item.timesResolved >= 2 && (item.intervalDays ?? 0) >= 4) return 'mastered';
  if (!item.nextReviewDateIso || item.nextReviewDateIso <= todayIso || item.timesMissed > item.timesResolved) {
    return 'needs-review';
  }
  return 'practicing';
}

export function getLessonMasteryStatus(record: LessonRecord | undefined): MasteryStatus {
  if (!record) return 'new';
  if (record.needsReview) return 'needs-review';
  if (record.bestAccuracy >= 85 && record.completedCount >= 1) return 'mastered';
  return 'practicing';
}
