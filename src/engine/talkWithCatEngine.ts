import {
  AgeTrack,
  CatOutfitId,
  CatPersonaId,
  SceneSpec,
} from '../types/learning';
import { CAT_OUTFIT_CATALOG } from './catOutfitShopEngine';

export type TalkDifficulty = 'kids' | 'easy-a2' | 'natural-b1' | 'fluent-c1';

export type TalkTopicId = 'routine' | 'scene' | 'outfits' | 'roleplay';

export type TalkSceneActionId =
  | 'lounge-chat'
  | 'lounge-listen'
  | 'box-jump'
  | 'box-sit'
  | 'box-out'
  | 'tunnel-run'
  | 'fence-jump'
  | 'sofa-under'
  | 'sofa-behind'
  | 'sofa-sit'
  | 'table-brush'
  | 'fish-eat'
  | 'fish-hungry'
  | 'music-listen'
  | 'bird-watch'
  | 'stairs-climb'
  | 'door-wave'
  | 'rug-stretch'
  | 'toy-search'
  | 'calm-down'
  | 'sleep-nap'
  | 'classroom-teach'
  | 'happy-smile';

export interface TalkTopicStarter {
  id: TalkTopicId;
  title: string;
  shortLabel: string;
  description: string;
  defaultActionId: TalkSceneActionId;
  openingByDifficulty: Record<TalkDifficulty, string>;
  hintsByDifficulty: Record<TalkDifficulty, string[]>;
}

export interface TalkMicroTask {
  id: string;
  title: string;
  promptHint: string;
  exampleByDifficulty: Record<TalkDifficulty, string>;
  coinReward: number;
  xpReward: number;
}

export interface TalkSceneResolution {
  matched: boolean;
  actionId: TalkSceneActionId | null;
  scene: SceneSpec;
  reactionType: 'happy' | 'pet';
  meowMood: 'friendly' | 'happy' | 'curious' | 'sleepy';
  actionLabel?: string;
}

export interface TalkChatTurnResult {
  reply: string;
  gentleCoach?: string;
  scene: SceneSpec;
  sceneChanged: boolean;
  actionId: TalkSceneActionId | null;
  actionLabel?: string;
  reactionType: 'happy' | 'pet';
  meowMood: 'friendly' | 'happy' | 'curious' | 'sleepy';
  completedTask: TalkMicroTask | null;
  followUpHints: string[];
}

export const TALK_DIFFICULTY_OPTIONS: {
  id: TalkDifficulty;
  label: string;
  shortNote: string;
}[] = [
  { id: 'kids', label: 'Kids', shortNote: 'Short & playful' },
  { id: 'easy-a2', label: 'Easy / A2', shortNote: 'Clear everyday English' },
  { id: 'natural-b1', label: 'Natural / B1', shortNote: 'Expressive chat' },
  { id: 'fluent-c1', label: 'Fluent / B2–C2', shortNote: 'Nuanced & idiomatic' },
];

export function getDifficultyDefaultFromTrack(track: AgeTrack): TalkDifficulty {
  if (track === 'kids') return 'kids';
  if (track === 'adults') return 'natural-b1';
  return 'easy-a2';
}

export function buildSceneForTalkAction(
  actionId: TalkSceneActionId,
  persona: CatPersonaId = 'classic',
  equippedOutfits: CatOutfitId[] = []
): {
  scene: SceneSpec;
  reactionType: 'happy' | 'pet';
  meowMood: 'friendly' | 'happy' | 'curious' | 'sleepy';
  actionLabel: string;
} {
  const isPink = persona === 'pink-teacher';
  const prof = equippedOutfits.includes('professor-set');

  switch (actionId) {
    case 'lounge-chat':
      return {
        actionLabel: 'Cozy lounge · friendly chat',
        reactionType: 'happy',
        meowMood: 'friendly',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'speakTo',
          mood: 'happy',
          characterCount: 2,
          highlight: 'speaker',
          professorMode: prof,
          accessibleText:
            'Two cats sit across from each other on cozy lounge sofas surrounded by warm bookshelves, talking together.',
          caption: 'Cozy lounge · sharing thoughts on the sofas',
        },
      };

    case 'lounge-listen':
      return {
        actionLabel: 'Cozy lounge · attentive reply',
        reactionType: 'pet',
        meowMood: 'curious',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'listenTo',
          mood: 'curious',
          characterCount: 2,
          highlight: 'listener',
          professorMode: prof,
          accessibleText:
            'In the warm lounge room with bookshelves and two sofas, one cat leans in attentively while the other responds.',
          caption: 'Cozy lounge · warm listening across the sofas',
        },
      };

    case 'calm-down':
      return {
        actionLabel: 'Calm down · low-battery rest',
        reactionType: 'pet',
        meowMood: 'sleepy',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'calmDown',
          mood: 'sleepy',
          characterCount: 2,
          highlight: 'speaker',
          professorMode: prof,
          accessibleText:
            'The cats relax calmly on the cozy lounge sofas as energy drops down into low-battery rest.',
          caption: 'Calm down · energy drops ↓ to flat calm',
        },
      };

    case 'sleep-nap':
      return {
        actionLabel: 'Cozy sleepy nap',
        reactionType: 'pet',
        meowMood: 'sleepy',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'sleep',
          mood: 'sleepy',
          characterCount: 2,
          highlight: 'speaker',
          professorMode: prof,
          accessibleText:
            'The cats rest peacefully on the cozy lounge sofas with low battery energy.',
          caption: 'Sleepy nap · low-battery rest on the sofa',
        },
      };

    case 'box-jump':
      return {
        actionLabel: 'Jump into the mint box',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'box-place',
          action: 'jumpInto',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat leaps neatly over the rim and lands inside the mint box.',
          caption: 'Jump INTO the mint box!',
        },
      };

    case 'box-out':
      return {
        actionLabel: 'Jump out of the box',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'box-place',
          action: 'jumpOutOf',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat springs out of the mint box onto the floor.',
          caption: 'Jump OUT OF the mint box!',
        },
      };

    case 'box-sit':
      return {
        actionLabel: 'Sit inside the box',
        reactionType: 'happy',
        meowMood: 'curious',
        scene: {
          sceneId: 'box-place',
          action: 'sitInside',
          mood: 'curious',
          professorMode: prof,
          accessibleText: 'The cat sits comfortably inside the mint box.',
          caption: 'Sitting IN the mint box.',
        },
      };

    case 'tunnel-run':
      return {
        actionLabel: 'Run through the tunnel',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'tunnel-path',
          action: 'moveThrough',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat dashes cleanly through the mint tunnel from side to side.',
          caption: 'Running THROUGH the mint tunnel!',
        },
      };

    case 'fence-jump':
      return {
        actionLabel: 'Jump over the fence',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'fence',
          action: 'jumpOver',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat clears the wooden fence with a smooth parabolic jump.',
          caption: 'Jumping OVER the fence!',
        },
      };

    case 'sofa-under':
      return {
        actionLabel: 'Hide under the sofa',
        reactionType: 'happy',
        meowMood: 'curious',
        scene: {
          sceneId: 'sofa',
          action: 'hideUnder',
          mood: 'curious',
          professorMode: prof,
          accessibleText: 'The cat ducks neatly under the sofa.',
          caption: 'Hiding UNDER the sofa!',
        },
      };

    case 'sofa-behind':
      return {
        actionLabel: 'Hide behind the sofa',
        reactionType: 'happy',
        meowMood: 'curious',
        scene: {
          sceneId: 'sofa',
          action: 'sitBehind',
          mood: 'curious',
          professorMode: prof,
          accessibleText: 'The cat peeks from behind the cozy sofa.',
          caption: 'Peeking BEHIND the sofa!',
        },
      };

    case 'sofa-sit':
      return {
        actionLabel: 'Sit on the sofa',
        reactionType: 'pet',
        meowMood: 'friendly',
        scene: {
          sceneId: 'sofa',
          action: 'sitOn',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat settles on top of the soft sofa cushion.',
          caption: 'Relaxing ON the sofa.',
        },
      };

    case 'table-brush':
      return {
        actionLabel: 'Brush beside the table',
        reactionType: 'pet',
        meowMood: 'happy',
        scene: {
          sceneId: 'table-counter',
          action: 'brushCat',
          mood: 'happy',
          secondaryProp: 'brush',
          professorMode: prof,
          accessibleText: 'The cat gets a gentle brush beside the café table.',
          caption: 'Morning brush beside the table!',
        },
      };

    case 'fish-eat':
      return {
        actionLabel: 'Eat a tasty fish snack',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'fish-meal',
          action: 'eatFish',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat happily nibbles a fish snack by the bowl.',
          caption: 'Enjoying a fresh fish snack!',
        },
      };

    case 'fish-hungry':
      return {
        actionLabel: 'Peek at the fish bowl',
        reactionType: 'happy',
        meowMood: 'curious',
        scene: {
          sceneId: 'fish-meal',
          action: 'lookHungry',
          mood: 'curious',
          professorMode: prof,
          accessibleText: 'The cat gazes curiously at the fish meal.',
          caption: 'Looking hungry by the fish bowl.',
        },
      };

    case 'music-listen':
      return {
        actionLabel: 'Listen to studio music',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'headphones-music',
          action: 'listenTo',
          mood: 'happy',
          showHeadphones: true,
          professorMode: prof,
          accessibleText: 'The cat bobs happily while listening to music on headphones.',
          caption: 'Listening to cozy beats!',
        },
      };

    case 'bird-watch':
      return {
        actionLabel: 'Watch the little bird',
        reactionType: 'happy',
        meowMood: 'curious',
        scene: {
          sceneId: 'bird-perch',
          action: 'watchBird',
          mood: 'curious',
          showBird: true,
          professorMode: prof,
          accessibleText: 'The cat watches a perched bird with curious eyes.',
          caption: 'Watching a tiny bird on the perch!',
        },
      };

    case 'stairs-climb':
      return {
        actionLabel: 'Climb up the stairs',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'stairs',
          action: 'climbUp',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat climbs step by step up the studio stairs.',
          caption: 'Climbing UP the stairs!',
        },
      };

    case 'door-wave':
      return {
        actionLabel: 'Wave hello at the doorway',
        reactionType: 'happy',
        meowMood: 'friendly',
        scene: {
          sceneId: 'doorway',
          action: 'waveHello',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat waves a friendly paw at the studio doorway.',
          caption: 'Waving hello at the doorway!',
        },
      };

    case 'rug-stretch':
      return {
        actionLabel: 'Big morning stretch',
        reactionType: 'pet',
        meowMood: 'friendly',
        scene: {
          sceneId: 'rug-chair',
          action: 'stretchBow',
          mood: 'happy',
          professorMode: prof,
          accessibleText: 'The cat does a big cozy stretch on the studio rug.',
          caption: 'Big cozy morning stretch!',
        },
      };

    case 'toy-search':
      return {
        actionLabel: 'Look for the toy fish',
        reactionType: 'happy',
        meowMood: 'curious',
        scene: {
          sceneId: 'toy-back',
          action: 'searchFor',
          mood: 'curious',
          showToyItem: true,
          professorMode: prof,
          accessibleText: 'The cat looks left and right searching for a hidden toy.',
          caption: 'Looking around for the toy fish!',
        },
      };

    case 'classroom-teach':
      return {
        actionLabel: isPink ? 'Pink Teacher Cat style check' : 'Professor style check',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'classroom-lecture',
          action: 'lecture',
          mood: 'teaching',
          professorMode: true,
          accessibleText: 'The cat stands proudly showing off equipped outfits and teaching gestures.',
          caption: isPink
            ? 'Pink Teacher Cat showing off her style!'
            : 'Showing off outfits in the studio!',
        },
      };

    case 'happy-smile':
    default:
      return {
        actionLabel: 'Cozy lounge · warm smile',
        reactionType: 'happy',
        meowMood: 'happy',
        scene: {
          sceneId: 'cozy-lounge',
          action: 'smileHappy',
          mood: 'happy',
          characterCount: 2,
          highlight: 'group',
          professorMode: prof,
          accessibleText:
            'Two cats smile warmly together on the two sofas in the cozy bookshelf lounge.',
          caption: 'Smiling together in the cozy lounge!',
        },
      };
  }
}

export const TALK_TOPICS: TalkTopicStarter[] = [
  {
    id: 'routine',
    title: 'Daily Routine',
    shortLabel: 'Routine',
    description: 'Unwind on the lounge sofas and chat about your day, energy level, or habits.',
    defaultActionId: 'lounge-chat',
    openingByDifficulty: {
      kids: 'Meow! Pull up a cozy sofa spot with us! How do you feel today, and what did you do this morning?',
      'easy-a2': 'Welcome to our cozy lounge! Get comfortable on the sofa — how is your day going so far?',
      'natural-b1': 'Make yourself comfortable in our chill lounge. Take a breath and tell me how your day has been feeling so far.',
      'fluent-c1': 'Pull up a cushion in the lounge and catch your breath — what has stood out in your day or thoughts so far?',
    },
    hintsByDifficulty: {
      kids: [
        'I woke up and brushed my hair!',
        'I am feeling happy today.',
        'I feel sleepy. Calm down with me!',
        'What do you eat for breakfast?',
      ],
      'easy-a2': [
        'I woke up early and drank some tea.',
        'I feel a little tired today.',
        'Do you like eating fish in the morning?',
        'Can you stretch on the rug?',
      ],
      'natural-b1': [
        'I started my morning slowly, so my battery is still warming up.',
        'After lunch I usually need a quick rest to calm down.',
        'What is your favorite part of your daily routine?',
        'Let us stretch and get ready for the day!',
      ],
      'fluent-c1': [
        'It has been a relentless morning, albeit a productive one — time to unwind.',
        'Even when my schedule fills up, I try to carve out twenty quiet minutes.',
        'Which part of your own routine keeps you grounded?',
        'Let us take a breather before tackling the next challenge!',
      ],
    },
  },
  {
    id: 'scene',
    title: '3D Scene & Actions',
    shortLabel: 'Scene & Actions',
    description: 'Tell the cat to jump, run through tunnels, hide, or describe what she did.',
    defaultActionId: 'box-jump',
    openingByDifficulty: {
      kids: 'Wheee! Watch me jump into the mint box! Tell me what I did, or ask me to jump over the fence!',
      'easy-a2': 'I just jumped into the mint box! Can you describe what happened, or ask me to run through the tunnel?',
      'natural-b1': 'Look at the 3D stage — I just leaped straight into the mint box! Describe my move, or challenge me with a new action and preposition.',
      'fluent-c1': 'Notice the spatial precision on stage — I just vaulted neatly into the mint box! Narrate the trajectory or propose a trickier sequence.',
    },
    hintsByDifficulty: {
      kids: [
        'You jumped into the mint box!',
        'Run through the tunnel!',
        'Jump over the fence!',
        'Hide under the sofa!',
      ],
      'easy-a2': [
        'The cat jumped into the mint box.',
        'Can you run through the green tunnel?',
        'Please climb up the stairs.',
        'Look behind the sofa!',
      ],
      'natural-b1': [
        'You leaped smoothly over the rim and landed inside the box.',
        'Try running through the tunnel and then jumping over the fence.',
        'Hide under the sofa so I can describe where you are.',
        'Show me how you calm down when your energy drops.',
      ],
      'fluent-c1': [
        'No sooner had you cleared the rim than you settled squarely inside the box.',
        'Dash straight through the tunnel before clearing the fence in a single arc.',
        'Tuck yourself beneath the sofa so we can contrast spatial boundaries.',
        'Demonstrate how you wind down once your focus starts flagging.',
      ],
    },
  },
  {
    id: 'outfits',
    title: 'Outfits & Mood',
    shortLabel: 'Outfits & Mood',
    description: 'Talk about crowns, wizard hats, wings, bows, or sleepy low-battery moods.',
    defaultActionId: 'classroom-teach',
    openingByDifficulty: {
      kids: 'Look at my cute outfit! Do you like my style today? Ask me how I feel!',
      'easy-a2': 'Check out my look on stage! Tell me what outfit you like, or ask how my energy feels today.',
      'natural-b1': 'Here I am in full studio style! What do you think of my accessories and mood right now?',
      'fluent-c1': 'Here I am dressed for the occasion! Does this aesthetic suit our lounge mood, or would you swap an accessory?',
    },
    hintsByDifficulty: {
      kids: [
        'You look so cute today!',
        'Do you like your bow or hat?',
        'You look sleepy! Take a nap.',
        'What is your favorite outfit?',
      ],
      'easy-a2': [
        'I love your outfit today! Do you feel happy?',
        'Show me your low battery sleepy pose!',
        'Which hat or wings do you want next?',
        'Are you wearing glasses right now?',
      ],
      'natural-b1': [
        'Your style looks great on stage — how are you feeling right now?',
        'Whenever you need a break, show me your low-battery calm pose.',
        'Do you prefer wearing a wizard hat or fairy wings?',
        'How many coins do we need for a new accessory?',
      ],
      'fluent-c1': [
        'That ensemble strikes a charming balance — albeit a touch whimsical!',
        'Whenever fatigue creeps in, let me see that tranquil low-battery posture.',
        'Would you rather showcase an understated beret or something theatrical?',
        'Let us earn enough coins to curate a cohesive studio wardrobe.',
      ],
    },
  },
  {
    id: 'roleplay',
    title: 'Cozy Lounge Chat',
    shortLabel: 'Lounge Chat',
    description: 'Practice calm check-ins, ordering tea, or relaxing together on the sofas.',
    defaultActionId: 'lounge-listen',
    openingByDifficulty: {
      kids: 'Meow, welcome to our cozy bookshelf room! Would you like warm tea or a relaxed chat?',
      'easy-a2': 'Welcome to the cozy lounge! We are both sitting by the bookshelves with warm tea. What is on your mind today?',
      'natural-b1': 'Settle into the quiet lounge — shelves of books, warm tea on the table, and plenty of space to talk. What would you like to chat about?',
      'fluent-c1': 'Make yourself at home in our quiet sanctuary — warm tea steeped, bookshelves lined, and zero rush. What topic deserves our attention today?',
    },
    hintsByDifficulty: {
      kids: [
        'Hello! Can I have a snack?',
        'Yes, let us listen to music!',
        'Can you eat fish with me?',
        'Thank you, cat friend!',
      ],
      'easy-a2': [
        'Hi! Could I have some fish and tea, please?',
        'Let us listen to relaxing music together.',
        'Can we sit on the sofa and chat?',
        'I had a busy day, so I want to rest.',
      ],
      'natural-b1': [
        'Good afternoon! Do you have a cozy spot near the sofa?',
        'I would love a warm drink and some gentle music while we talk.',
        'Why do you look so curious about that little bird outside?',
        'After a long afternoon, let us calm down and take it easy.',
      ],
      'fluent-c1': [
        'I could genuinely use a quiet brew and an unhurried exchange of ideas.',
        'Given how hectic the week has been, let us put on subtle background music.',
        'What caught your attention by the window — that perched bird outside?',
        'Rarely do we get an uninterrupted hour just to reflect and recharge.',
      ],
    },
  },
];

export const TALK_MICRO_TASKS: TalkMicroTask[] = [
  {
    id: 'warm-up-day',
    title: 'Warm-Up Reply',
    promptHint: 'Reply to your cat with a short greeting or share how your day feels.',
    exampleByDifficulty: {
      kids: 'Hi cat! I feel happy today.',
      'easy-a2': 'Hello! I feel pretty good today and ready to practice.',
      'natural-b1': 'Hey there! My day has been busy so far, and I am glad to chat.',
      'fluent-c1': 'Good to be here — today has been rather intense, albeit rewarding overall.',
    },
    coinReward: 10,
    xpReward: 10,
  },
  {
    id: 'describe-stage',
    title: 'Describe the 3D Stage',
    promptHint: 'Mention an action and place on stage (box, tunnel, fence, sofa, stairs, or fish).',
    exampleByDifficulty: {
      kids: 'You jumped into the box!',
      'easy-a2': 'The cat ran through the mint tunnel.',
      'natural-b1': 'You leaped cleanly over the fence and landed on the far side.',
      'fluent-c1': 'Scarcely had you vaulted over the fence when you tucked beneath the sofa.',
    },
    coinReward: 12,
    xpReward: 12,
  },
  {
    id: 'ask-cat-question',
    title: 'Ask Your Cat a Question',
    promptHint: 'Ask the cat any question using "?" or words like what, where, why, or do you.',
    exampleByDifficulty: {
      kids: 'What do you like to eat?',
      'easy-a2': 'Where do you like to hide when you play?',
      'natural-b1': 'What makes you feel happiest after a long day of teaching?',
      'fluent-c1': 'I was curious — what distinguishes a genuinely restorative break from a mere distraction?',
    },
    coinReward: 10,
    xpReward: 10,
  },
  {
    id: 'calm-energy-check',
    title: 'Calm & Low-Battery Check',
    promptHint: 'Tell the cat you are tired/sleepy or ask her to calm down and rest.',
    exampleByDifficulty: {
      kids: 'I feel sleepy. Calm down and nap!',
      'easy-a2': 'I feel tired today. Can you calm down and rest?',
      'natural-b1': 'My energy is running low, so let us calm down and rest quietly.',
      'fluent-c1': 'My bandwidth is fairly depleted tonight — let us unwind quietly on the sofa.',
    },
    coinReward: 12,
    xpReward: 12,
  },
  {
    id: 'outfit-or-roleplay',
    title: 'Style or Café Moment',
    promptHint: 'Comment on your cat’s outfit/persona or order something in the café.',
    exampleByDifficulty: {
      kids: 'I love your cute bow and outfit!',
      'easy-a2': 'Your outfit looks awesome! Could I have some tea and music?',
      'natural-b1': 'Your studio look fits you well — shall we listen to music on the sofa?',
      'fluent-c1': 'That understated studio outfit suits you — might we put on some lo-fi tea-time music?',
    },
    coinReward: 12,
    xpReward: 12,
  },
  {
    id: 'expand-sentence',
    title: 'Full Sentence Builder',
    promptHint: 'Write or speak a full 6+ word sentence connecting an idea or reason.',
    exampleByDifficulty: {
      kids: 'I like watching the little bird with you!',
      'easy-a2': 'The cat jumped over the fence because she saw a bird.',
      'natural-b1': 'After running through the tunnel, the cat curled up on the rug to rest.',
      'fluent-c1': 'Whereas hurried sprints drain focus, deliberate conversation builds lasting fluency.',
    },
    coinReward: 15,
    xpReward: 15,
  },
];

export function getRecommendedNextMicroTask(
  completedTaskIds: string[] = []
): TalkMicroTask | null {
  const completed = new Set(completedTaskIds);
  return TALK_MICRO_TASKS.find((t) => !completed.has(t.id)) ?? null;
}

export function detectSceneFromConversation(
  text: string,
  currentScene: SceneSpec,
  persona: CatPersonaId = 'classic',
  equippedOutfits: CatOutfitId[] = []
): TalkSceneResolution {
  const lower = text.trim().toLowerCase();
  if (!lower) {
    return {
      matched: false,
      actionId: null,
      scene: currentScene,
      reactionType: 'happy',
      meowMood: 'friendly',
    };
  }

  let actionId: TalkSceneActionId | null = null;

  // Low-battery / tired / calm down priority
  if (
    /\b(calm down|calm|tired|sleepy|exhausted|drained|low battery|battery|nap|snooze|rest|relax|burnout|overwhelmed)\b/.test(
      lower
    )
  ) {
    actionId = /\b(nap|sleep|sleepy|bedtime|snooze)\b/.test(lower) && !/\bcalm\b/.test(lower)
      ? 'sleep-nap'
      : 'calm-down';
  } else if (/\btunnel\b|\bthrough\b/.test(lower)) {
    actionId = 'tunnel-run';
  } else if (/\bfence\b|\bover\b/.test(lower)) {
    actionId = 'fence-jump';
  } else if (/\bbox\b/.test(lower)) {
    if (/\bout\b|\bout of\b/.test(lower)) {
      actionId = 'box-out';
    } else if (/\bsit\b|\binside\b|\bin\b/.test(lower) && !/\bjump\b|\bleap\b|\bhop\b/.test(lower)) {
      actionId = 'box-sit';
    } else {
      actionId = 'box-jump';
    }
  } else if (/\bsofa\b|\bcouch\b/.test(lower)) {
    if (/\bunder\b|\bbeneath\b/.test(lower)) {
      actionId = 'sofa-under';
    } else if (/\bbehind\b/.test(lower)) {
      actionId = 'sofa-behind';
    } else if (/\b(sofas|cozy|chat|talk|lounge|therapist|two cats|friends)\b/.test(lower)) {
      actionId = 'lounge-chat';
    } else {
      actionId = 'sofa-sit';
    }
  } else if (/\b(lounge|cozy|therapist|therapy|bookshelf|bookshelves|chill|tea|coffee|feelings|share)\b/.test(lower)) {
    actionId = 'lounge-chat';
  } else if (/\bhide\b|\bunder\b/.test(lower)) {
    actionId = 'sofa-under';
  } else if (/\bbehind\b|\bpeek\b/.test(lower)) {
    actionId = 'sofa-behind';
  } else if (/\bbrush\b|\bcomb\b|\bgroom\b/.test(lower)) {
    actionId = 'table-brush';
  } else if (/\bfish\b|\beat\b|\bbreakfast\b|\blunch\b|\bdinner\b|\bsnack\b|\bfood\b|\bhungry\b/.test(lower)) {
    actionId = /\bhungry\b/.test(lower) && !/\beat\b/.test(lower) ? 'fish-hungry' : 'fish-eat';
  } else if (/\bmusic\b|\bsong\b|\bheadphones\b|\bdance\b/.test(lower)) {
    actionId = 'music-listen';
  } else if (/\blisten\b/.test(lower)) {
    actionId = currentScene.sceneId === 'cozy-lounge' ? 'lounge-listen' : 'music-listen';
  } else if (/\bbird\b|\bwatch\b|\bwindow\b/.test(lower)) {
    actionId = 'bird-watch';
  } else if (/\bstairs\b|\bclimb\b|\bsteps\b/.test(lower)) {
    actionId = 'stairs-climb';
  } else if (/\bstretch\b|\bwake\b|\bmorning\b|\bexercise\b/.test(lower)) {
    actionId = 'rug-stretch';
  } else if (/\btoy\b|\bsearch\b|\blook for\b|\bfind\b/.test(lower)) {
    actionId = 'toy-search';
  } else if (/\bwave\b|\bhello\b|\bhi\b|\bhey\b|\bgood morning\b|\bgood afternoon\b|\bwelcome\b/.test(lower)) {
    actionId = currentScene.sceneId === 'cozy-lounge' ? 'lounge-chat' : 'door-wave';
  } else if (
    /\boutfit\b|\bhat\b|\bcrown\b|\bwings\b|\bcape\b|\bscarf\b|\bglasses\b|\bhelmet\b|\bbow\b|\bpink\b|\bteach\b|\bwear\b/.test(
      lower
    )
  ) {
    actionId = 'classroom-teach';
  } else if (/\bjump\b|\bhop\b|\bleap\b/.test(lower)) {
    actionId = 'box-jump';
  } else if (/\bhappy\b|\bsmile\b|\bgreat\b|\bawesome\b|\bcute\b|\blove\b/.test(lower)) {
    actionId = 'happy-smile';
  }

  if (!actionId) {
    return {
      matched: false,
      actionId: null,
      scene: currentScene,
      reactionType: 'happy',
      meowMood: 'curious',
    };
  }

  const built = buildSceneForTalkAction(actionId, persona, equippedOutfits);
  return {
    matched: true,
    actionId,
    scene: built.scene,
    reactionType: built.reactionType,
    meowMood: built.meowMood,
    actionLabel: built.actionLabel,
  };
}

export function evaluateGentleCoachTip(
  userText: string,
  difficulty: TalkDifficulty
): string | undefined {
  const trimmed = userText.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();

  if (/^(i|me)\s+(tired|sleepy|happy|hungry|sad|ready)\b/.test(lower)) {
    const adj = lower.match(/\b(tired|sleepy|happy|hungry|sad|ready)\b/)?.[1] ?? 'happy';
    return `Natural phrasing idea: "I feel ${adj} today!" (adding "feel" or "am" makes it flow smoothly).`;
  }
  if (/^me\s+(like|want|have|go|love)\b/.test(lower)) {
    const verb = lower.match(/^me\s+(\w+)/)?.[1] ?? 'like';
    return `Gentle tip: try "I ${verb}..." at the start of your sentence.`;
  }
  if (/\bcat\s+jump\s+box\b/.test(lower)) {
    return 'Smooth phrasing: "The cat jumped INTO the box!" (adding "the" and "into" paints the exact 3D path).';
  }
  if (/\brun\s+tunnel\b/.test(lower) && !/\bthrough\b/.test(lower)) {
    return 'Spatial tip: say "run THROUGH the tunnel" to show the path from entrance to exit!';
  }
  if (/\bjump\s+fence\b/.test(lower) && !/\bover\b/.test(lower)) {
    return 'Spatial tip: say "jump OVER the fence" to show the high arc above the rails!';
  }
  if (/\bhide\s+sofa\b/.test(lower) && !/\b(under|behind)\b/.test(lower)) {
    return 'Spatial tip: try "hide UNDER the sofa" or "hide BEHIND the sofa"!';
  }
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (wordCount === 1 && difficulty !== 'kids') {
    return `Try building a quick phrase next, like "I feel ${lower.replace(/[.!?]+$/, '')} today."`;
  }
  return undefined;
}

export function evaluateMicroTaskCompletion(params: {
  userText: string;
  resolvedScene: SceneSpec;
  detectedActionId: TalkSceneActionId | null;
  topicId: TalkTopicId;
  completedTaskIds: string[];
  activeTaskId?: string | null;
}): TalkMicroTask | null {
  const trimmed = params.userText.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const completedSet = new Set(params.completedTaskIds);

  const isTaskSatisfied = (taskId: string): boolean => {
    switch (taskId) {
      case 'warm-up-day':
        return words.length >= 2;
      case 'describe-stage':
        return (
          /\b(box|tunnel|fence|sofa|stairs|rug|table|fish|bird|brush|headphones|doorway|into|through|over|under|behind|on|up)\b/.test(
            lower
          ) && words.length >= 3
        );
      case 'ask-cat-question':
        return (
          trimmed.includes('?') ||
          /^(what|where|when|why|who|how|do you|can you|could you|are you|will you|did you|would you)\b/.test(
            lower
          )
        );
      case 'calm-energy-check':
        return (
          params.detectedActionId === 'calm-down' ||
          params.detectedActionId === 'sleep-nap' ||
          /\b(calm|tired|sleepy|rest|nap|battery|relax|exhausted)\b/.test(lower)
        );
      case 'outfit-or-roleplay':
        return (
          params.topicId === 'outfits' ||
          params.topicId === 'roleplay' ||
          /\b(outfit|hat|crown|wings|cape|scarf|glasses|helmet|bow|pink|cute|tea|coffee|cafe|café|order|snack|music|please|thank)\b/.test(
            lower
          )
        );
      case 'expand-sentence':
        return words.length >= 6;
      default:
        return false;
    }
  };

  // Prefer checking the highlighted active task first so progression feels responsive
  if (
    params.activeTaskId &&
    !completedSet.has(params.activeTaskId) &&
    isTaskSatisfied(params.activeTaskId)
  ) {
    return TALK_MICRO_TASKS.find((t) => t.id === params.activeTaskId) ?? null;
  }

  // Otherwise reward the first matching uncompleted task
  for (const task of TALK_MICRO_TASKS) {
    if (!completedSet.has(task.id) && isTaskSatisfied(task.id)) {
      return task;
    }
  }
  return null;
}

function summarizeEquippedOutfitNames(equippedOutfits: CatOutfitId[]): string[] {
  return equippedOutfits
    .map((id) => CAT_OUTFIT_CATALOG.find((item) => item.id === id)?.name)
    .filter((name): name is string => Boolean(name));
}

export function generateLocalCatReply(params: {
  userText: string;
  difficulty: TalkDifficulty;
  topicId: TalkTopicId;
  persona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  currentScene: SceneSpec;
  completedTaskIds: string[];
  activeTaskId?: string | null;
  turnCount?: number;
}): TalkChatTurnResult {
  const { userText, difficulty, topicId, persona, equippedOutfits } = params;
  const lower = userText.trim().toLowerCase();
  const isPink = persona === 'pink-teacher';
  const outfitNames = summarizeEquippedOutfitNames(equippedOutfits);

  const sceneResolution = detectSceneFromConversation(
    userText,
    params.currentScene,
    persona,
    equippedOutfits
  );

  // When already conversing in the cozy lounge and no external stunt prop was named,
  // alternate between speaker & listener animations so both cats visibly converse on the sofas.
  const shouldAdvanceLoungeTurn =
    !sceneResolution.matched && params.currentScene.sceneId === 'cozy-lounge';
  const nextTurnActionId: TalkSceneActionId | null = shouldAdvanceLoungeTurn
    ? params.currentScene.action === 'speakTo'
      ? 'lounge-listen'
      : 'lounge-chat'
    : sceneResolution.actionId;
  const loungeTurnBuilt =
    shouldAdvanceLoungeTurn && nextTurnActionId
      ? buildSceneForTalkAction(nextTurnActionId, persona, equippedOutfits)
      : null;

  const nextScene = loungeTurnBuilt ? loungeTurnBuilt.scene : sceneResolution.scene;
  const effectiveSceneChanged = sceneResolution.matched || Boolean(loungeTurnBuilt);
  const effectiveReactionType = loungeTurnBuilt
    ? loungeTurnBuilt.reactionType
    : sceneResolution.reactionType;
  const effectiveMeowMood = loungeTurnBuilt
    ? loungeTurnBuilt.meowMood
    : sceneResolution.meowMood;
  const effectiveActionLabel = loungeTurnBuilt
    ? loungeTurnBuilt.actionLabel
    : sceneResolution.actionLabel;

  const gentleCoach = evaluateGentleCoachTip(userText, difficulty);
  const completedTask = evaluateMicroTaskCompletion({
    userText,
    resolvedScene: nextScene,
    detectedActionId: nextTurnActionId,
    topicId,
    completedTaskIds: params.completedTaskIds,
    activeTaskId: params.activeTaskId,
  });

  const nextCompletedIds = completedTask
    ? [...params.completedTaskIds, completedTask.id]
    : params.completedTaskIds;
  const nextTask = getRecommendedNextMicroTask(nextCompletedIds);

  let reply = '';

  if (sceneResolution.actionId === 'calm-down' || sceneResolution.actionId === 'sleep-nap') {
    reply =
      difficulty === 'kids'
        ? 'Purr... my battery is low too! Look, we are resting calmly on the sofas. Take a slow breath with me! How do you feel now?'
        : difficulty === 'easy-a2'
          ? 'Purr... let us slow down together on the sofas. Watch my energy drop into calm low-battery rest. What helps you relax when you feel tired?'
          : difficulty === 'fluent-c1'
            ? 'Even the sharpest minds need deliberate downtime. Look at us decompressing on the sofas — what genuinely restores your focus after a demanding stretch?'
            : 'Meow, I hear you — even busy cats run low on battery sometimes. Look at us settling into calm rest in the lounge. What is your favorite way to recharge?';
  } else if (sceneResolution.actionId === 'box-jump' || sceneResolution.actionId === 'box-sit' || sceneResolution.actionId === 'box-out') {
    reply =
      difficulty === 'kids'
        ? 'Boing! I love my mint box! Did you see me jump cleanly? Try telling me to run through the tunnel next!'
        : difficulty === 'easy-a2'
          ? 'Look at that box move! Boxes are my favorite cozy spot. Can you describe where I am right now using "in" or "into"?'
          : difficulty === 'fluent-c1'
            ? 'Notice the crisp contrast between dynamic entry ("into") and stationary containment ("in"). Which spatial boundary nuance shall we test next?'
            : 'Nothing beats cardboard physics! Notice how "into" shows crossing the rim, while "in" shows resting inside. What should we try next?';
  } else if (sceneResolution.actionId === 'tunnel-run') {
    reply =
      difficulty === 'kids'
        ? 'Zoom! I ran straight through the mint tunnel! Where should I go next?'
        : difficulty === 'easy-a2'
          ? 'Whoosh — straight through from the entrance to the exit! What happens if I jump over the fence instead?'
          : difficulty === 'fluent-c1'
            ? 'Right through from entrance to exit in one fluid trajectory — "through" captures traversal across an enclosed corridor. Care to escalate the sequence?'
            : 'Full speed straight through the arched tunnel! Notice how "through" traces a line inside an enclosed space. Ready for another challenge?';
  } else if (sceneResolution.actionId === 'fence-jump') {
    reply =
      difficulty === 'kids'
        ? 'Hop! I jumped high over the fence! Did you like my big jump?'
        : difficulty === 'easy-a2'
          ? 'Up and over the wooden fence! That arc keeps my paws high above the rail. What can I try next?'
          : difficulty === 'fluent-c1'
            ? 'Cleared the barrier cleanly — albeit with just enough vertical margin! Ready to contrast "over" with another directional nuance?'
            : 'Cleared the fence with room to spare! That high arc illustrates "over" without touching the top rail. Where to next?';
  } else if (
    sceneResolution.actionId === 'sofa-under' ||
    sceneResolution.actionId === 'sofa-behind' ||
    sceneResolution.actionId === 'sofa-sit'
  ) {
    reply =
      difficulty === 'kids'
        ? 'Hee-hee! The sofa is so cozy for hiding and sitting! Can you find me?'
        : difficulty === 'easy-a2'
          ? 'Sofa time! Notice the difference between sitting on top, hiding under, or peeking behind. Which spot is your favorite?'
          : difficulty === 'fluent-c1'
            ? 'The studio sofa demonstrates subtle spatial distinctions — perched atop, tucked beneath, or concealed behind the upholstery. Which move next?'
            : 'The studio sofa works for every preposition — perched on top, tucked underneath, or peeking behind the cushions. Which move do you want next?';
  } else if (sceneResolution.actionId === 'lounge-chat' || sceneResolution.actionId === 'lounge-listen') {
    reply =
      difficulty === 'kids'
        ? 'Purr! We love sitting on our two cozy sofas by the bookshelves! Tell us more about your day!'
        : difficulty === 'easy-a2'
          ? 'It feels so peaceful chatting together on the lounge sofas. Take your time — what else is on your mind today?'
          : difficulty === 'fluent-c1'
            ? 'There is something remarkably grounding about an unhurried exchange here in the lounge. Feel free to explore any nuanced topic or prompt a 3D scene.'
            : 'We are right here listening from the cozy lounge sofas. Feel free to share whatever is on your mind, or ask us to act out a 3D scene!';
  } else if (sceneResolution.actionId === 'classroom-teach') {
    const styleLine =
      outfitNames.length > 0
        ? `I am wearing ${outfitNames.slice(0, 2).join(' and ')}`
        : isPink
          ? 'I have my signature pink ear bow ready'
          : 'I am rocking my crisp classic studio coat';
    reply =
      difficulty === 'kids'
        ? `Yay! ${styleLine}! Do you like how I look? Ask me what else we can wear from the shop!`
        : difficulty === 'easy-a2'
          ? `Thank you! ${styleLine}. We earn coins from micro-tasks right here to unlock more fun 3D outfits!`
          : difficulty === 'fluent-c1'
            ? `Much appreciated — ${styleLine}. Every micro-task you master here translates directly into coins for curating new 3D accessories.`
            : `Glad you noticed! ${styleLine}. Every micro-task we finish together adds coins toward new accessories in the Outfit Shop.`;
  } else if (sceneResolution.actionId === 'fish-eat' || sceneResolution.actionId === 'fish-hungry') {
    reply =
      difficulty === 'kids'
        ? 'Yum yum! Fish snacks make me purr! What is your favorite food?'
        : difficulty === 'easy-a2'
          ? 'Munch, crunch — fresh fish gives me energy for jumping! What do you enjoy eating for breakfast or lunch?'
          : difficulty === 'fluent-c1'
            ? 'Few culinary treats rival a crisp fish snack for restoring feline focus. What kind of meal feels genuinely restorative to you?'
            : 'Nothing recharges a cat faster than a crispy fish snack. What is a meal you always look forward to?';
  } else if (sceneResolution.actionId === 'music-listen') {
    reply =
      difficulty === 'kids'
        ? 'La la la! I love listening to music! What kind of songs make you smile?'
        : difficulty === 'easy-a2'
          ? 'Listening to steady beats helps me focus while practicing English. What music do you listen to?'
          : difficulty === 'fluent-c1'
            ? 'A subtle instrumental backdrop sets a wonderfully steady cadence for thoughtful expression. Do you lean toward ambient music or lyric-driven tracks?'
            : 'Music sets such a great rhythm for conversation. Do you prefer calm lo-fi tunes or upbeat songs?';
  } else if (sceneResolution.actionId === 'bird-watch') {
    reply =
      difficulty === 'kids'
        ? 'Chirp chirp! I see a tiny bird! Can you tell me what color it looks like?'
        : difficulty === 'easy-a2'
          ? 'Look at that little bird perching quietly! Remember: "watch" means looking closely at something moving.'
          : difficulty === 'fluent-c1'
            ? 'Observing that perched sparrow intently — notice how "watch" implies sustained, deliberate attention rather than a fleeting glance.'
            : 'I am keeping my eyes carefully on that little bird — notice how "watch" carries steady attention over time.';
  } else if (sceneResolution.actionId === 'table-brush' || sceneResolution.actionId === 'rug-stretch') {
    reply =
      difficulty === 'kids'
        ? 'Purr! Brushing and stretching feel so nice! What do you do every morning?'
        : difficulty === 'easy-a2'
          ? 'A quick morning brush and stretch wake up my whiskers! What is the first thing you do after waking up?'
          : difficulty === 'fluent-c1'
            ? 'Beginning the morning with an unhurried ritual sets the tone for everything that follows. Which small habit anchors your own day?'
            : 'Starting the morning with a neat brush and a full stretch makes everything smoother. What habits start your day right?';
  } else if (trimmedQuestionCheck(lower)) {
    const personaName = isPink ? 'Pink Teacher Cat' : 'Classic Cat';
    reply =
      difficulty === 'kids'
        ? `Great question! I am ${personaName}, and I love chatting with you on our cozy sofas! What should we talk about next?`
        : difficulty === 'easy-a2'
          ? `Good question! As ${personaName}, my friend and I love practicing English right here in our lounge. Ask me anything, or tell me to jump or calm down!`
          : difficulty === 'fluent-c1'
            ? `That is an intriguing angle! As ${personaName}, I enjoy unpacking subtle phrasing alongside playful 3D prompts here in the lounge. Where shall we steer the conversation next?`
            : `I love that curiosity! Here in the cozy lounge as ${personaName}, we learn alongside you through relaxed conversation and 3D movement. What would you like to explore next?`;
  } else {
    const topicHint =
      topicId === 'routine'
        ? 'Tell us one more thing about your morning, or ask us to calm down on the sofa!'
        : topicId === 'outfits'
          ? 'Ask about my outfits or tell us how your mood feels right now!'
          : topicId === 'roleplay'
            ? 'In our cozy lounge chat, would you like warm tea or a relaxing topic to discuss?'
            : 'Try commanding a 3D action like "Jump over the fence" or "Calm down"!';
    reply =
      difficulty === 'kids'
        ? `Meow! That is super fun to hear! ${topicHint}`
        : difficulty === 'easy-a2'
          ? `Nice! Both of us love hearing that from the sofas. ${topicHint}`
          : difficulty === 'fluent-c1'
            ? `Well articulated — I appreciate the nuance behind that thought. ${topicHint}`
            : `That makes a lot of sense — thank you for sharing that with us. ${topicHint}`;
  }

  const followUpHints: string[] = [];
  if (nextTask) {
    followUpHints.push(nextTask.exampleByDifficulty[difficulty]);
  }
  const activeTopic = TALK_TOPICS.find((t) => t.id === topicId) ?? TALK_TOPICS[0];
  for (const h of activeTopic.hintsByDifficulty[difficulty]) {
    if (!followUpHints.includes(h) && followUpHints.length < 4) {
      followUpHints.push(h);
    }
  }

  return {
    reply,
    gentleCoach,
    scene: nextScene,
    sceneChanged: effectiveSceneChanged,
    actionId: nextTurnActionId,
    actionLabel: effectiveActionLabel,
    reactionType: effectiveReactionType,
    meowMood: effectiveMeowMood,
    completedTask,
    followUpHints,
  };
}

function trimmedQuestionCheck(lower: string): boolean {
  return (
    lower.includes('?') ||
    /^(what|where|when|why|who|how|do you|can you|are you|did you|will you)\b/.test(lower)
  );
}
