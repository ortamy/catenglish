import { SceneSpec } from '../types/learning';

export type GambitDomain = 'context' | 'grammar' | 'vocab';

export type GambitQuestionKind =
  | 'scene-context'
  | 'verb-vector'
  | 'collocation-cloze'
  | 'nuance-trap'
  | 'sentence-repair';

export const GAMBIT_QUESTION_KIND_LABELS: Record<GambitQuestionKind, string> = {
  'scene-context': 'Scene Context',
  'verb-vector': 'Verb Vector',
  'collocation-cloze': 'Collocation / Cloze',
  'nuance-trap': 'Nuance / Trap',
  'sentence-repair': 'Sentence Repair',
};

export type GambitSynergyId =
  | 'spatial-echo'
  | 'lexicon-chain'
  | 'precision-trifecta'
  | 'cool-pressure';

export type GambitScarId =
  | 'blood-moon'
  | 'glass-whisker'
  | 'silent-scholar'
  | 'hyper-pounce';

export type GambitPhase =
  | 'title'
  | 'playing'
  | 'calm-window'
  | 'decision'
  | 'scar-offer'
  | 'paused'
  | 'gameover';

export type GambitEndReason = 'cashed-out' | 'busted' | 'grand-victory' | null;

export type GambitLevelFilter = 'ALL' | 'A1-A2' | 'B1-B2' | 'C1-C2';

export const GAMBIT_LEVEL_FILTERS: Array<{ id: GambitLevelFilter; label: string }> = [
  { id: 'ALL', label: 'All (A1–C2)' },
  { id: 'A1-A2', label: 'A1–A2' },
  { id: 'B1-B2', label: 'B1–B2' },
  { id: 'C1-C2', label: 'C1–C2' },
];

export interface GambitChallenge {
  id: string;
  domain: GambitDomain;
  domainLabel: string;
  questionKind?: GambitQuestionKind;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  prompt: string;
  sentenceEn: string;
  sentenceRu: string;
  highlightTerms: string[];
  options: [string, string, string, string];
  correctAnswer: string;
  hint: string;
  calmTip: string;
  baseCoins: number;
  baseXp: number;
  scene: SceneSpec;
}

export interface GambitSynergyDefinition {
  id: GambitSynergyId;
  title: string;
  rule: string;
  rewardSummary: string;
}

export interface GambitScarDefinition {
  id: GambitScarId;
  title: string;
  gainLabel: string;
  scarLabel: string;
  worldEffectLabel: string;
}

export interface GambitTurnFeedback {
  isCorrect: boolean;
  timedOut: boolean;
  selectedOption: string | null;
  correctAnswer: string;
  coinsDelta: number;
  xpDelta: number;
  hazardDelta: number;
  speedBonusTriggered: boolean;
  triggeredSynergies: GambitSynergyId[];
  busted: boolean;
  challengeId?: string;
  prompt?: string;
  reviewTag?: string;
}

export interface GambitRunState {
  phase: GambitPhase;
  phaseBeforePause: Exclude<GambitPhase, 'paused'> | null;
  endReason: GambitEndReason;
  round: number; // 1..4
  turnInRound: number; // 0..TURNS_PER_ROUND - 1
  turnsPerRound: number;
  turnDurationSec: number;
  turnRemainingSec: number;
  unbankedCoins: number;
  unbankedXp: number;
  finalBankedCoins: number;
  finalBankedXp: number;
  multiplier: number;
  combo: number;
  bestCombo: number;
  hazardMeter: number; // 0..100
  hazardFloor: number; // 0 normally, 35 with glass-whisker
  correctCount: number;
  totalTurnsAnswered: number;
  roundsCleared: number;
  lastDomain: GambitDomain | null;
  roundDomains: GambitDomain[];
  activeSynergies: GambitSynergyId[];
  synergyTriggerCount: number;
  appliedScars: GambitScarId[];
  offeredScarChoices: [GambitScarId, GambitScarId] | null;
  hintsDisabled: boolean;
  nextTurnTimerBonusSec: number;
  challengeOrder: string[];
  challengeIndex: number;
  seed: number;
  levelFilter?: GambitLevelFilter;
  currentChallenge: GambitChallenge;
  lastTurnFeedback: GambitTurnFeedback | null;
  calmSentenceEn: string;
  calmSentenceRu: string;
  calmHighlightTerms: string[];
  calmTip: string;
  calmBonusClaimedThisRound: boolean;
}

export const GAMBIT_TURNS_PER_ROUND = 3;
export const GAMBIT_MAX_ROUNDS = 4;

export const GAMBIT_SYNERGY_CATALOG: Record<GambitSynergyId, GambitSynergyDefinition> = {
  'spatial-echo': {
    id: 'spatial-echo',
    title: 'Spatial Echo',
    rule: 'Pair a Scene Context move with a Grammar Vector move back-to-back.',
    rewardSummary: '+0.4x Multiplier & -12% Hazard',
  },
  'lexicon-chain': {
    id: 'lexicon-chain',
    title: 'Lexicon Chain',
    rule: 'Chain two Vocabulary / Root moves in a row.',
    rewardSummary: '+12 Coins & +2.0s next turn timer',
  },
  'precision-trifecta': {
    id: 'precision-trifecta',
    title: 'Precision Trifecta',
    rule: 'Land Context + Grammar + Vocab inside the same 3-turn round.',
    rewardSummary: '+0.8x Multiplier & +25 XP',
  },
  'cool-pressure': {
    id: 'cool-pressure',
    title: 'Cool Under Pressure',
    rule: 'Answer right with >= 55% Hazard OR <= 35% timer remaining.',
    rewardSummary: '+18 Coins & -10% Hazard',
  },
};

export const GAMBIT_SCAR_CATALOG: Record<GambitScarId, GambitScarDefinition> = {
  'blood-moon': {
    id: 'blood-moon',
    title: 'Blood Moon Pact',
    gainLabel: 'Doubles unbanked Coin payouts (2x)',
    scarLabel: 'Locks turn timer to 9.5s forever',
    worldEffectLabel: 'Crimson twilight fog & tense arena speed',
  },
  'glass-whisker': {
    id: 'glass-whisker',
    title: 'Glass Whisker',
    gainLabel: '+0.9x Multiplier & +30 Unbanked XP now',
    scarLabel: 'Hazard floor rises to 35%; errors deal +45% Hazard',
    worldEffectLabel: 'High-contrast edge glow & sharp staccato cues',
  },
  'silent-scholar': {
    id: 'silent-scholar',
    title: 'Silent Scholar',
    gainLabel: 'Doubles Synergy payouts & +15 XP per Calm Window',
    scarLabel: 'Permanently hides all turn hint clues',
    worldEffectLabel: 'Deep nocturnal study aura & lower cat pitch',
  },
  'hyper-pounce': {
    id: 'hyper-pounce',
    title: 'Hyper Pounce',
    gainLabel: 'Fast-answer coin bonuses doubled (+14 Coins)',
    scarLabel: 'Removes normal hazard cooling on correct answers',
    worldEffectLabel: 'Tight close-up camera & 1.45x cat motion',
  },
};

export const GAMBIT_CHALLENGE_POOL: GambitChallenge[] = [
  // CONTEXT & SPATIAL CLUES
  {
    id: 'cg-ctx-through',
    domain: 'context',
    domainLabel: 'Scene Context',
    level: 'A1',
    prompt: 'The cat darts inside one end of the tube and out the other. Pick the exact spatial vector:',
    sentenceEn: 'The playful kitten dashes straight through the mint tunnel.',
    sentenceRu: 'Игривый котёнок мчится прямо сквозь мятный туннель.',
    highlightTerms: ['through', 'tunnel'],
    options: ['through', 'across', 'under', 'beside'],
    correctAnswer: 'through',
    hint: 'Enclosed 3D walls surround the cat from entry to exit.',
    calmTip: 'Use "through" for 3D enclosed volumes (tunnel, doorway) and "across" for flat 2D surfaces (rug, street).',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'tunnel-path',
      action: 'moveThrough',
      mood: 'happy',
      accessibleText: 'Cat running through a mint tunnel.',
      caption: 'Entry -> [3D Tunnel] -> Exit',
    },
  },
  {
    id: 'cg-ctx-beside',
    domain: 'context',
    domainLabel: 'Scene Context',
    level: 'A1',
    prompt: 'The cat waits right next to the doorway frame without going inside. Which word fits?',
    sentenceEn: 'The patient cat waits beside the wooden doorway until noon.',
    sentenceRu: 'Терпеливый кот ждёт у деревянной двери до полудня.',
    highlightTerms: ['beside', 'doorway'],
    options: ['beside', 'inside', 'above', 'into'],
    correctAnswer: 'beside',
    hint: 'Outside coordinate parked alongside the boundary, zero entry.',
    calmTip: '"Beside" means right next to an edge; "besides" means in addition to.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'doorway',
      action: 'waitBeside',
      mood: 'curious',
      accessibleText: 'Cat sitting beside the doorway.',
      caption: 'Wait beside = parked at the outer edge',
    },
  },
  {
    id: 'cg-ctx-under',
    domain: 'context',
    domainLabel: 'Scene Context',
    level: 'A1',
    prompt: 'When thunder claps, where does the shy cat shelter relative to the sofa roof?',
    sentenceEn: 'The startled cat hides quietly under the warm sofa.',
    sentenceRu: 'Испуганный кот тихо прячется под тёплым диваном.',
    highlightTerms: ['hides', 'under'],
    options: ['under', 'over', 'onto', 'across'],
    correctAnswer: 'under',
    hint: 'Shaded cavity directly beneath an upper horizontal shield.',
    calmTip: '"Under" maps the protected lower space below a cover, whereas "on" rests atop the surface.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'sofa',
      action: 'hideUnder',
      mood: 'surprised',
      accessibleText: 'Cat hiding underneath the sofa.',
      caption: 'Shaded space beneath the sofa',
    },
  },
  {
    id: 'cg-ctx-past',
    domain: 'context',
    domainLabel: 'Scene Context',
    level: 'A2',
    prompt: 'The cat sprints along a bypass lane without touching the armchair. Complete the path:',
    sentenceEn: 'The swift cat jogs past the armchair toward the sunny rug.',
    sentenceRu: 'Быстрый кот пробегает мимо кресла к солнечному коврику.',
    highlightTerms: ['past', 'toward'],
    options: ['past', 'into', 'between', 'atop'],
    correctAnswer: 'past',
    hint: 'Parallel glide alongside an anchor with zero collision.',
    calmTip: '"Past" describes a trajectory moving by an anchor; "passed" is the past-tense verb.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'rug-chair',
      action: 'movePast',
      mood: 'happy',
      accessibleText: 'Cat moving past the armchair.',
      caption: 'Bypass lane without stopping',
    },
  },
  {
    id: 'cg-ctx-over',
    domain: 'context',
    domainLabel: 'Scene Context',
    level: 'A2',
    prompt: 'The agile cat clears the wooden fence in one high arc. Pick the trajectory:',
    sentenceEn: 'The agile cat leaps cleanly over the tall garden fence.',
    sentenceRu: 'Ловкий кот чисто перепрыгивает через высокий садовый забор.',
    highlightTerms: ['leaps', 'over'],
    options: ['over', 'under', 'through', 'among'],
    correctAnswer: 'over',
    hint: 'An upward arc crossing above a vertical barrier.',
    calmTip: '"Over" traces an arch clearing an obstacle from one side to the other.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      accessibleText: 'Cat jumping over a garden fence.',
      caption: 'Arc clearing the fence barrier',
    },
  },
  {
    id: 'cg-ctx-between',
    domain: 'context',
    domainLabel: 'Scene Context',
    level: 'B1',
    prompt: 'Two cats flank our hero on left and right. Which coordinate locks the center spot?',
    sentenceEn: 'Our calico sits neatly between two sleepy companions on the mat.',
    sentenceRu: 'Наша трёхцветная кошка аккуратно сидит между двумя сонными друзьями.',
    highlightTerms: ['between', 'companions'],
    options: ['between', 'among', 'against', 'beyond'],
    correctAnswer: 'between',
    hint: 'Exact midpoint separating two distinct anchors.',
    calmTip: 'Use "between" for two clearly distinct items/anchors and "among" when surrounded by a group.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'sitBetween',
      mood: 'happy',
      characterCount: 3,
      accessibleText: 'Cat sitting neatly between two companion cats.',
      caption: 'Anchor A — [Hero] — Anchor B',
    },
  },

  // GRAMMAR VECTOR & STRUCTURE
  {
    id: 'cg-grm-svo',
    domain: 'grammar',
    domainLabel: 'Grammar Vector',
    level: 'A1',
    prompt: 'Who launches the action force? Pick the sentence where the cat performs the eating:',
    sentenceEn: 'The hungry cat eats fresh fish beside the counter.',
    sentenceRu: 'Голодный кот ест свежую рыбу у стойки.',
    highlightTerms: ['hungry', 'fish'],
    options: [
      'The cat eats fresh fish.',
      'Fresh fish eats the cat.',
      'Eats the cat fresh fish.',
      'The fish cat fresh eats.',
    ],
    correctAnswer: 'The cat eats fresh fish.',
    hint: 'English domino order: Actor Anchor -> Action Vector -> Target.',
    calmTip: 'Position determines force direction in English: placing the actor first avoids reversing who bites whom.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'fish-meal',
      action: 'eatFish',
      mood: 'happy',
      accessibleText: 'Cat happily eating fish from a bowl.',
      caption: 'Actor (cat) -> Action (eats) -> Target (fish)',
    },
  },
  {
    id: 'cg-grm-passive',
    domain: 'grammar',
    domainLabel: 'Grammar Vector',
    level: 'B1',
    prompt: 'Put the spotlight on the treated kitten as the receiver of care:',
    sentenceEn: 'The sleepy kitten was gently brushed before bedtime.',
    sentenceRu: 'Сонного котёнка аккуратно расчесали перед сном.',
    highlightTerms: ['sleepy', 'gently'],
    options: [
      'was gently brushed',
      'was gently brushing',
      'has gently brush',
      'is gently brush',
    ],
    correctAnswer: 'was gently brushed',
    hint: 'Passive spotlight: [be] + past participle receives the grooming.',
    calmTip: 'Passive voice ("was brushed") turns the camera toward the receiver instead of the actor.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'brushCat',
      mood: 'happy',
      characterCount: 2,
      propItem: 'brush',
      accessibleText: 'Kitten receiving gentle brush strokes from a companion cat.',
      caption: 'Receiver in focus: was gently brushed',
    },
  },
  {
    id: 'cg-grm-give-receive',
    domain: 'grammar',
    domainLabel: 'Grammar Vector',
    level: 'A2',
    prompt: 'The gift moves from the tall cat TO the little kitten. Complete the vector:',
    sentenceEn: 'The generous cat gives a wrapped gift to the tiny kitten.',
    sentenceRu: 'Щедрый кот дарит завёрнутый подарок маленькому котёнку.',
    highlightTerms: ['gives', 'gift'],
    options: [
      'gives a gift to the kitten',
      'receives a gift to the kitten',
      'gives a gift from the kitten',
      'borrows a gift into the kitten',
    ],
    correctAnswer: 'gives a gift to the kitten',
    hint: 'Outward transfer flows with "give ... to"; inward intake uses "receive ... from".',
    calmTip: 'Match vector verbs with directional prepositions: give TO a target, receive FROM a source.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'giveObject',
      mood: 'happy',
      characterCount: 2,
      propItem: 'gift',
      accessibleText: 'Cat handing a gift box to another cat.',
      caption: 'Outward transfer: give -> to',
    },
  },
  {
    id: 'cg-grm-listen-vs-hear',
    domain: 'grammar',
    domainLabel: 'Grammar Vector',
    level: 'A2',
    prompt: 'The cat intentionally focuses its ears on the melody. Which verb shows active focus?',
    sentenceEn: 'The focused cat listens closely to calm piano music.',
    sentenceRu: 'Сосредоточенный кот внимательно слушает спокойную музыку пианино.',
    highlightTerms: ['listens', 'calm'],
    options: [
      'listens to calm music',
      'hears at calm music',
      'listens calm music',
      'notices to calm music',
    ],
    correctAnswer: 'listens to calm music',
    hint: 'Intentional aim locks onto the target with "to".',
    calmTip: '"Listen to" marks purposeful focus aimed at sound; "hear" registers sound passively without "to".',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'headphones-music',
      action: 'listenTo',
      mood: 'happy',
      showHeadphones: true,
      accessibleText: 'Cat wearing headphones listening attentively to music.',
      caption: 'Intentional aim -> listen TO',
    },
  },
  {
    id: 'cg-grm-raise-vs-rise',
    domain: 'grammar',
    domainLabel: 'Grammar Vector',
    level: 'B1',
    prompt: 'The cat uses its own paws to lift the trophy higher. Pick the transitive verb:',
    sentenceEn: 'Our champion proudly raises the golden cup after the round.',
    sentenceRu: 'Наш чемпион гордо поднимает золотой кубок после раунда.',
    highlightTerms: ['proudly', 'cup'],
    options: [
      'raises the golden cup',
      'rises the golden cup',
      'arises the golden cup',
      'raises up to sleeping',
    ],
    correctAnswer: 'raises the golden cup',
    hint: 'Needs an external object being lifted.',
    calmTip: '"Raise" lifts something else (needs an object); "rise" moves upward by itself (no object).',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'table-counter',
      action: 'raiseObject',
      mood: 'happy',
      propItem: 'cup',
      accessibleText: 'Cat lifting a trophy cup upward.',
      caption: 'Raise + [Object] vs. Rise [Self]',
    },
  },
  {
    id: 'cg-grm-inversion',
    domain: 'grammar',
    domainLabel: 'Grammar Vector',
    level: 'B2',
    prompt: 'Front-loading "Seldom" triggers formal inversion. Choose the crisp B2 clause:',
    sentenceEn: 'Seldom has a detective cat solved such a tricky riddle so quickly.',
    sentenceRu: 'Редко кот-детектив разгадывал столь хитрую загадку так быстро.',
    highlightTerms: ['seldom', 'solved'],
    options: [
      'Seldom has a cat solved it',
      'Seldom a cat has solved it',
      'Seldom did a cat has solved',
      'Seldom solving a cat it',
    ],
    correctAnswer: 'Seldom has a cat solved it',
    hint: 'Negative adverb at the front pulls the auxiliary ahead of the subject.',
    calmTip: 'Opening with "Seldom", "Never", or "Rarely" swaps auxiliary and subject ("Seldom has a cat...").',
    baseCoins: 16,
    baseXp: 18,
    scene: {
      sceneId: 'clause-bridge',
      action: 'invertClauses',
      mood: 'teaching',
      professorMode: true,
      accessibleText: 'Professor cat standing between inverted clause bridges.',
      caption: 'Seldom + Auxiliary + Subject + Verb',
    },
  },

  // LEXICON & PHRASAL / WORD PARTS
  {
    id: 'cg-voc-unhappy',
    domain: 'vocab',
    domainLabel: 'Lexicon & Roots',
    level: 'A2',
    prompt: 'The prefix [un-] flips polarity 180°. Decode "unhappy" beside an empty bowl:',
    sentenceEn: 'The cat feels unhappy when the dinner bowl stays empty.',
    sentenceRu: 'Кот чувствует себя грустным, когда миска остаётся пустой.',
    highlightTerms: ['unhappy', 'empty'],
    options: [
      'sad or not pleased',
      'extremely cheerful',
      'happy a second time',
      'too full to move',
    ],
    correctAnswer: 'sad or not pleased',
    hint: '[un-] reverses a real root adjective like happy -> not happy.',
    calmTip: 'Prefix [un-] flips meaning when attached to a root, though words like "under" are single base roots.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'fallen-bowl',
      action: 'lookHungry',
      mood: 'bored',
      showFallenBowl: true,
      accessibleText: 'Cat looking disappointed near an empty bowl.',
      caption: 'un- (flip) + happy -> unhappy',
    },
  },
  {
    id: 'cg-voc-reread',
    domain: 'vocab',
    domainLabel: 'Lexicon & Roots',
    level: 'A2',
    prompt: 'Prefix [re-] bends an action into a rewind loop. What does "reread" mean?',
    sentenceEn: 'Wise detectives reread every clue before making a bold wager.',
    sentenceRu: 'Мудрые детективы перечитывают каждую улику перед смелой ставкой.',
    highlightTerms: ['reread', 'clue'],
    options: [
      'read again from the start',
      'refuse to open a book',
      'read backwards letter by letter',
      'forget what was written',
    ],
    correctAnswer: 'read again from the start',
    hint: '[re-] + [read] = second pass over the same text.',
    calmTip: 'Verify the root after [re-]: "re-read" loops back to read again; "ready" has no separate root.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'word-blocks',
      action: 'inspectClues',
      mood: 'curious',
      wordBlocksLabels: ['re-', 'read'],
      accessibleText: 'Cat inspecting re- and read word blocks.',
      caption: 're- (loop) + read -> reread',
    },
  },
  {
    id: 'cg-voc-brush-role',
    domain: 'vocab',
    domainLabel: 'Lexicon & Roots',
    level: 'A2',
    prompt: 'Look at the wrapper word before "brush": "Hand me A brush." What role is it?',
    sentenceEn: 'Hand me a clean brush before I gently brush my dusty tail.',
    sentenceRu: 'Подай мне чистую щётку, прежде чем я почищу свой пыльный хвост.',
    highlightTerms: ['brush', 'tail'],
    options: [
      'A physical grooming tool (noun)',
      'A fast running motion (verb)',
      'A color shade of fur (adjective)',
      'A time marker (adverb)',
    ],
    correctAnswer: 'A physical grooming tool (noun)',
    hint: 'Article [a / the] packages the root as a static object in space.',
    calmTip: 'Many English roots shift roles via wrappers: "a brush" = object; "to brush" = directed action.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'table-counter',
      action: 'waitBeside',
      mood: 'curious',
      propItem: 'brush',
      accessibleText: 'Cat beside a packaged brush resting on the table.',
      caption: '[a] brush = Packaged Object',
    },
  },
  {
    id: 'cg-voc-calm-down',
    domain: 'vocab',
    domainLabel: 'Lexicon & Roots',
    level: 'B1',
    prompt: 'Particle "down" lowers excited energy back to baseline. Pick the match for "calm down":',
    sentenceEn: 'Take one slow breath in the lounge to calm down after a tense round.',
    sentenceRu: 'Сделай один медленный вдох в гостиной, чтобы успокоиться после напряжённого раунда.',
    highlightTerms: ['calm', 'lounge'],
    options: [
      'become quiet and relaxed again',
      'sprint up a tall staircase',
      'shout louder across the street',
      'drop an empty bowl on the floor',
    ],
    correctAnswer: 'become quiet and relaxed again',
    hint: 'Vertical particle "down" dials energy lower toward rest.',
    calmTip: 'In phrasal verbs like "calm down" or "cool down", "down" tracks energy settling toward rest.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'cozy-lounge',
      action: 'calmDown',
      mood: 'idle',
      characterCount: 2,
      accessibleText: 'Two cats relaxing peacefully in the cozy lounge.',
      caption: 'calm + down -> settle energy low',
    },
  },
  {
    id: 'cg-voc-run-shop',
    domain: 'vocab',
    domainLabel: 'Lexicon & Roots',
    level: 'B1',
    prompt: 'Here "run" has an organization object: "She runs the corner cat shop." Meaning?',
    sentenceEn: 'The clever tabby runs a cozy bookshop near the station.',
    sentenceRu: 'Умный полосатый кот управляет уютным книжным магазином у вокзала.',
    highlightTerms: ['runs', 'cozy'],
    options: [
      'manages and operates the shop',
      'sprints fast around the shelves',
      'locks the door forever',
      'paints the roof bright red',
    ],
    correctAnswer: 'manages and operates the shop',
    hint: '"Run + [organization]" means keeping the whole engine moving smoothly.',
    calmTip: 'Intransitive "run" means sprint on paws; transitive "run a shop" means manage its daily operations.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'shop-counter',
      action: 'runShop',
      mood: 'happy',
      propItem: 'book',
      accessibleText: 'Cat running a cozy counter shop with books.',
      caption: 'Run + [shop] = operate and manage',
    },
  },
  {
    id: 'cg-voc-squeeze-fit',
    domain: 'vocab',
    domainLabel: 'Lexicon & Roots',
    level: 'B1',
    prompt: 'The cardboard box is far too narrow for the big cat. Choose the honest fit word:',
    sentenceEn: 'The fluffy cat tries to squeeze into a tiny gift box without luck.',
    sentenceRu: 'Пушистый кот пытается втиснуться в крошечную подарочную коробку.',
    highlightTerms: ['squeeze', 'tiny'],
    options: [
      'squeeze tightly into a small space',
      'stretch out comfortably in luxury',
      'glide effortlessly through a gate',
      'vanish completely into thin air',
    ],
    correctAnswer: 'squeeze tightly into a small space',
    hint: 'High friction + tight walls = forced compression.',
    calmTip: '"Squeeze" implies resistance and tight walls, while "fit" means matching capacity comfortably.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'tiny-vs-fit-box',
      action: 'squeezeFail',
      mood: 'surprised',
      boxSize: 'tiny',
      accessibleText: 'Fluffy cat trying to squeeze into a tiny box.',
      caption: 'Squeeze = tight friction vs. capacity',
    },
  },

  // COLLOCATION / CLOZE
  {
    id: 'cg-col-make-mistake',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'A2',
    prompt: 'Fill the natural English collocation: "Don’t worry if you ___ a mistake during training."',
    sentenceEn: 'Calm detectives learn quickly even when they make a mistake.',
    sentenceRu: 'Спокойные детективы быстро учатся, даже когда совершают ошибку.',
    highlightTerms: ['make', 'mistake'],
    options: ['make', 'do', 'put', 'carry'],
    correctAnswer: 'make',
    hint: 'English pairs creative or unintended outcomes with "make".',
    calmTip: 'Always say "make a mistake / make a decision / make progress", NOT "do a mistake".',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'table-counter',
      action: 'inspectClues',
      mood: 'curious',
      propItem: 'book',
      accessibleText: 'Cat checking notes at a counter table.',
      caption: 'MAKE + a mistake / a decision',
    },
  },
  {
    id: 'cg-col-take-nap',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'A2',
    prompt: 'Complete the cozy afternoon phrase: "After chasing shadows, the cat decided to ___ a nap."',
    sentenceEn: 'The tired tabby curls up to take a nap on the warm sofa.',
    sentenceRu: 'Усталый кот сворачивается калачиком, чтобы вздремнуть на тёплом диване.',
    highlightTerms: ['take', 'nap'],
    options: ['take', 'build', 'drop', 'win'],
    correctAnswer: 'take',
    hint: 'Short breaks and rests commonly pair with "take".',
    calmTip: 'Say "take a nap / take a break / take a walk" for compact pauses.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'sofa',
      action: 'calmDown',
      mood: 'idle',
      accessibleText: 'Cat relaxing peacefully on a sofa.',
      caption: 'TAKE + a nap / a break',
    },
  },
  {
    id: 'cg-col-keep-promise',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'B1',
    prompt: 'Pick the natural verb: "The loyal cat always ___ its promise to guard the bowl."',
    sentenceEn: 'True champions keep their promise under intense pressure.',
    sentenceRu: 'Настоящие чемпионы держат слово даже под сильным давлением.',
    highlightTerms: ['keep', 'promise'],
    options: ['keep', 'catch', 'save', 'spend'],
    correctAnswer: 'keep',
    hint: 'Think of holding onto something intact over time.',
    calmTip: 'Pair "keep" with commitments: keep a promise, keep a secret, keep calm.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'fish-meal',
      action: 'waitBeside',
      mood: 'happy',
      accessibleText: 'Loyal cat waiting calmly beside a bowl.',
      caption: 'KEEP + a promise / a secret',
    },
  },
  {
    id: 'cg-col-pay-attention',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'B1',
    prompt: 'Fill the sharp focus collocation: "___ close attention to the hazard ring!"',
    sentenceEn: 'Smart players pay attention to subtle clues before wagering.',
    sentenceRu: 'Умные игроки обращают внимание на тонкие подсказки перед ставкой.',
    highlightTerms: ['pay', 'attention'],
    options: ['pay', 'buy', 'throw', 'break'],
    correctAnswer: 'pay',
    hint: 'Attention is metaphorically "paid" like coin currency.',
    calmTip: 'Use "pay attention TO" when directing focus deliberately.',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'word-blocks',
      action: 'inspectClues',
      mood: 'teaching',
      professorMode: true,
      accessibleText: 'Professor cat focusing intently on clues.',
      caption: 'PAY + attention to clues',
    },
  },

  // NUANCE / TRAP
  {
    id: 'cg-nua-borrow-lend',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'A2',
    prompt: 'The kitten has no umbrella and asks for one from Ginger. Which verb fits the kitten’s request?',
    sentenceEn: 'Could I borrow your mint umbrella until the rain stops?',
    sentenceRu: 'Можно мне одолжить твой мятный зонт, пока не кончится дождь?',
    highlightTerms: ['borrow', 'until'],
    options: ['borrow', 'lend', 'steal', 'send'],
    correctAnswer: 'borrow',
    hint: 'Inward flow (take temporarily TO yourself) vs. outward flow (give temporarily).',
    calmTip: 'BORROW = take temporarily FROM someone; LEND = give temporarily TO someone.',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'giveObject',
      mood: 'curious',
      characterCount: 2,
      propItem: 'gift',
      accessibleText: 'Two cats exchanging a borrowed item.',
      caption: 'BORROW (inward) vs. LEND (outward)',
    },
  },
  {
    id: 'cg-nua-bored-boring',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'A2',
    prompt: 'The movie has zero action, so the cat starts yawning. Describe the CAT’s feeling:',
    sentenceEn: 'The sleepy cat felt bored during the slow, boring lecture.',
    sentenceRu: 'Сонному коту было скучно во время медленной, скучной лекции.',
    highlightTerms: ['bored', 'boring'],
    options: ['bored', 'boring', 'bore', 'boredom'],
    correctAnswer: 'bored',
    hint: '-ed describes the experiencer’s inner feeling; -ing describes the cause.',
    calmTip: 'Feeling = -ED (bored, tired, amazed). Source/cause = -ING (boring, tiring, amazing).',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'fallen-bowl',
      action: 'lookHungry',
      mood: 'bored',
      showFallenBowl: true,
      accessibleText: 'Cat looking visibly bored.',
      caption: '-ED = feeling · -ING = cause',
    },
  },
  {
    id: 'cg-nua-bring-take',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'B1',
    prompt: 'Standing INSIDE the cozy bookshop, you ask a friend coming toward you to carry a book HERE:',
    sentenceEn: 'Please bring the old map here to the shop counter.',
    sentenceRu: 'Пожалуйста, принеси старую карту сюда к прилавку магазина.',
    highlightTerms: ['bring', 'here'],
    options: ['bring', 'take', 'push', 'hide'],
    correctAnswer: 'bring',
    hint: 'Motion moving TOWARD the speaker’s current location.',
    calmTip: 'BRING moves toward "here"; TAKE carries away toward "there".',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'shop-counter',
      action: 'runShop',
      mood: 'happy',
      propItem: 'book',
      accessibleText: 'Cat beckoning from behind the shop counter.',
      caption: 'BRING → here · TAKE → there',
    },
  },
  {
    id: 'cg-nua-few-afew',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'B2',
    prompt: 'Choose the optimistic tone meaning "a small but sufficient number of coins":',
    sentenceEn: 'We still have a few shiny coins left to stay in the game.',
    sentenceRu: 'У нас всё ещё есть несколько блестящих монет, чтобы остаться в игре.',
    highlightTerms: ['a few', 'shiny'],
    options: ['a few', 'few', 'little', 'much'],
    correctAnswer: 'a few',
    hint: 'Adding the tiny article "a" shifts the tone from scarce/negative to enough/positive.',
    calmTip: '"a few" = some, enough (optimistic). "few" = almost none (negative). Use with countable nouns.',
    baseCoins: 16,
    baseXp: 18,
    scene: {
      sceneId: 'cozy-lounge',
      action: 'smileHappy',
      mood: 'happy',
      characterCount: 2,
      accessibleText: 'Two relieved cats smiling in the lounge.',
      caption: 'a few = enough · few = almost none',
    },
  },

  // SENTENCE REPAIR
  {
    id: 'cg-rep-does-like',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'A2',
    prompt: 'Repair the broken question: "Does the cat likes warm milk?"',
    sentenceEn: 'Does the cat like warm milk beside the window?',
    sentenceRu: 'Любит ли кот тёплое молоко у окна?',
    highlightTerms: ['Does', 'like'],
    options: [
      'Does the cat like warm milk?',
      'Does the cat likes warm milk?',
      'Do the cat likes warm milk?',
      'Does liking the cat warm milk?',
    ],
    correctAnswer: 'Does the cat like warm milk?',
    hint: '"Does" already carries the third-person -s marker!',
    calmTip: 'Never double-mark -s: once "does" enters, the main verb returns to base form ("like").',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'doorway',
      action: 'waitBeside',
      mood: 'curious',
      accessibleText: 'Cat looking curiously near the doorway.',
      caption: 'Does + subject + BASE verb',
    },
  },
  {
    id: 'cg-rep-depend-on',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'B1',
    prompt: 'Fix the preposition error: "Our final payout depends from the combo meter."',
    sentenceEn: 'Our final payout depends on the active combo meter.',
    sentenceRu: 'Наша итоговая выплата зависит от активного счётчика комбо.',
    highlightTerms: ['depends', 'on'],
    options: [
      'depends on the combo meter',
      'depends from the combo meter',
      'depends of the combo meter',
      'depends at the combo meter',
    ],
    correctAnswer: 'depends on the combo meter',
    hint: 'Think of resting weight directly atop a support surface.',
    calmTip: 'Always pair "depend ON" (and "rely ON"), never "depend from" or "depend of".',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'rug-chair',
      action: 'sitOn',
      mood: 'happy',
      accessibleText: 'Cat balancing steadily atop a support.',
      caption: 'DEPEND + ON (resting support)',
    },
  },
  {
    id: 'cg-rep-look-forward',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'B2',
    prompt: 'Spot and fix the B2 gerund trap: "I look forward to meet you in the hall."',
    sentenceEn: 'I look forward to meeting you at the grand finale.',
    sentenceRu: 'Я с нетерпением жду встречи с тобой в грандиозном финале.',
    highlightTerms: ['look forward to', 'meeting'],
    options: [
      'look forward to meeting you',
      'look forward to meet you',
      'look forward meeting you',
      'look forward for meet you',
    ],
    correctAnswer: 'look forward to meeting you',
    hint: 'Here "to" is a real preposition, so it locks in a noun/gerund (-ing).',
    calmTip: 'After "look forward to", "be used to", and "object to", use Verb-ING!',
    baseCoins: 16,
    baseXp: 18,
    scene: {
      sceneId: 'clause-bridge',
      action: 'waveHello',
      mood: 'happy',
      professorMode: true,
      accessibleText: 'Professor cat waving warmly across a bridge.',
      caption: 'look forward TO + V-ing',
    },
  },
  {
    id: 'cg-rep-despite',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'B2',
    prompt: 'Repair the excess word: "Despite of the high hazard, the cat cashed out."',
    sentenceEn: 'Despite the high hazard, the brave cat cashed out cleanly.',
    sentenceRu: 'Несмотря на высокий риск, смелый кот вовремя забрал выигрыш.',
    highlightTerms: ['Despite', 'hazard'],
    options: [
      'Despite the high hazard',
      'Despite of the high hazard',
      'In despite of high hazard',
      'Although the high hazard',
    ],
    correctAnswer: 'Despite the high hazard',
    hint: '"Despite" works solo without "of" — contrast with "in spite OF".',
    calmTip: 'Say either "Despite + noun" (NO "of") OR "In spite of + noun".',
    baseCoins: 16,
    baseXp: 18,
    scene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      accessibleText: 'Brave cat clearing a high fence obstacle.',
      caption: 'DESPITE [no of] vs. IN SPITE OF',
    },
  },

  // BALANCED EXPANSION (A1 & B2 parity across all 5 question kinds -> 36 total)
  {
    id: 'cg-ctx-above-b2',
    domain: 'context',
    domainLabel: 'Scene Context',
    questionKind: 'scene-context',
    level: 'B2',
    prompt: 'The lantern floats strictly higher than the archway without touching it. Pick the precise vertical vector:',
    sentenceEn: 'A glowing brass lantern hangs suspended directly above the stone arch.',
    sentenceRu: 'Светящийся латунный фонарь висит прямо над каменной аркой.',
    highlightTerms: ['suspended', 'above'],
    options: ['above', 'onto', 'along', 'through'],
    correctAnswer: 'above',
    hint: 'Higher vertical coordinate with an open air gap below.',
    calmTip: 'Use "above" for higher vertical position with no contact; "over" often implies crossing motion or covering.',
    baseCoins: 16,
    baseXp: 18,
    scene: {
      sceneId: 'doorway',
      action: 'waitBeside',
      mood: 'curious',
      accessibleText: 'Cat looking up beneath a high glowing lantern.',
      caption: 'Vertical gap with no contact -> ABOVE',
    },
  },
  {
    id: 'cg-ctx-across-b2',
    domain: 'context',
    domainLabel: 'Scene Context',
    questionKind: 'scene-context',
    level: 'B2',
    prompt: 'The tabby walks from the left border to the right border of an open flat rug. Pick the planar vector:',
    sentenceEn: 'The poised tabby paced gracefully across the sunlit woven rug.',
    sentenceRu: 'Статный полосатый кот грациозно прошёл по залитому солнцем ковру.',
    highlightTerms: ['gracefully', 'across'],
    options: ['across', 'into', 'within', 'beneath'],
    correctAnswer: 'across',
    hint: '2D surface crossing from one open edge to the opposite edge.',
    calmTip: 'Contrast "across" (flat 2D surface) with "through" (enclosed 3D tunnel or room).',
    baseCoins: 16,
    baseXp: 18,
    scene: {
      sceneId: 'rug-chair',
      action: 'movePast',
      mood: 'happy',
      accessibleText: 'Cat crossing smoothly over a sunlit flat rug.',
      caption: 'Flat 2D edge-to-edge -> ACROSS',
    },
  },
  {
    id: 'cg-col-have-breakfast-a1',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'A1',
    prompt: 'Pick the natural morning phrase: "At 8 AM, the happy cat likes to ___ breakfast."',
    sentenceEn: 'Every morning the cheerful kitten loves to have breakfast near the window.',
    sentenceRu: 'Каждое утро весёлый котёнок любит завтракать у окна.',
    highlightTerms: ['have', 'breakfast'],
    options: ['have', 'make', 'open', 'turn'],
    correctAnswer: 'have',
    hint: 'English pairs daily meals with "have" (eating the meal).',
    calmTip: 'Say "have breakfast / have lunch / have dinner" to mean eating a meal.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'fish-meal',
      action: 'eatFish',
      mood: 'happy',
      accessibleText: 'Cheerful kitten eating breakfast from its bowl.',
      caption: 'HAVE + breakfast / lunch / dinner',
    },
  },
  {
    id: 'cg-col-play-game-a1',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'A1',
    prompt: 'Complete the playful line: "Let us ___ a quick game before nap time."',
    sentenceEn: 'The energetic kitten wants to play a game on the warm rug.',
    sentenceRu: 'Энергичный котёнок хочет поиграть в игру на тёплом ковре.',
    highlightTerms: ['play', 'game'],
    options: ['play', 'read', 'sleep', 'cook'],
    correctAnswer: 'play',
    hint: 'Matches sports, music, and fun challenges.',
    calmTip: 'English uses "play" with games, sports, and musical instruments.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'sofa',
      action: 'waveHello',
      mood: 'happy',
      accessibleText: 'Playful kitten inviting you to play a game.',
      caption: 'PLAY + a game / music',
    },
  },
  {
    id: 'cg-nua-hear-listen-a1',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'A1',
    prompt: 'Suddenly a loud bell rings in the hall. Even without trying, the cat’s ears catch it. Which verb fits?',
    sentenceEn: 'From the cozy sofa, the quiet cat can hear the golden bell.',
    sentenceRu: 'С уютного дивана тихий кот слышит золотой колокольчик.',
    highlightTerms: ['can', 'hear'],
    options: ['hear', 'listen', 'watch', 'read'],
    correctAnswer: 'hear',
    hint: 'Passive sound hitting the ears without needing "to".',
    calmTip: 'HEAR = sound reaches your ears naturally (no "to"). LISTEN TO = focus on purpose.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'headphones-music',
      action: 'listenTo',
      mood: 'surprised',
      showHeadphones: true,
      accessibleText: 'Cat reacting as a bell sound reaches its ears.',
      caption: 'HEAR (passive) vs. LISTEN TO (active)',
    },
  },
  {
    id: 'cg-rep-cat-are-a1',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'A1',
    prompt: 'Fix the broken verb: "The sleepy cat are on the warm sofa."',
    sentenceEn: 'The sleepy cat is on the warm sofa right now.',
    sentenceRu: 'Сонный кот сейчас на тёплом диване.',
    highlightTerms: ['cat', 'is'],
    options: [
      'The sleepy cat is on the sofa.',
      'The sleepy cat are on the sofa.',
      'The sleepy cat am on the sofa.',
      'The sleepy cat be on the sofa.',
    ],
    correctAnswer: 'The sleepy cat is on the sofa.',
    hint: 'One single cat pairs with singular "is".',
    calmTip: 'Match subjects with "be": I am · one cat is · two cats are.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'sofa',
      action: 'calmDown',
      mood: 'idle',
      accessibleText: 'One sleepy cat resting calmly on a warm sofa.',
      caption: 'One cat + IS (singular)',
    },
  },
  {
    id: 'cg-ctx-into-box-a1',
    domain: 'context',
    domainLabel: 'Scene Context',
    questionKind: 'scene-context',
    level: 'A1',
    prompt: 'Starting outside on the rug, the kitten leaps clear over the cardboard wall to land inside.',
    sentenceEn: 'The excited kitten jumps straight into the open cardboard box.',
    sentenceRu: 'Взволнованный котёнок прыгает прямо в открытую картонную коробку.',
    highlightTerms: ['jumps', 'into'],
    options: ['into', 'between', 'behind', 'until'],
    correctAnswer: 'into',
    hint: 'Crosses an outside-to-inside boundary in motion.',
    calmTip: 'IN marks static location inside; INTO tracks dynamic motion crossing inside.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'box-place',
      action: 'jumpInto',
      mood: 'happy',
      accessibleText: 'Kitten leaping from rug into an open box.',
      caption: 'Outside → Inside boundary crossing = INTO',
    },
  },
  {
    id: 'cg-grm-off-table-a1',
    domain: 'grammar',
    domainLabel: 'Verb Vector',
    questionKind: 'verb-vector',
    level: 'A1',
    prompt: 'From atop the kitchen table, the cat drops cleanly down onto the floor pad.',
    sentenceEn: 'After checking the fruit bowl, the cat hops off the counter.',
    sentenceRu: 'Проверив миску, кот спрыгивает со стойки вниз.',
    highlightTerms: ['hops', 'off'],
    options: ['off', 'into', 'between', 'among'],
    correctAnswer: 'off',
    hint: 'Detaches downward away from a flat upper surface.',
    calmTip: 'ON lands atop a flat surface; OFF separates away from contact with that surface.',
    baseCoins: 10,
    baseXp: 12,
    scene: {
      sceneId: 'table-counter',
      action: 'jumpOff',
      mood: 'happy',
      accessibleText: 'Cat jumping off the counter surface.',
      caption: 'Surface separation vector = OFF',
    },
  },
  {
    id: 'cg-col-take-care-a2',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'A2',
    prompt: 'Pick the warm verb that completes the gentle promise: "I will ___ good care of your kitten."',
    sentenceEn: 'Our kind neighbor promised to take care of the kitten all weekend.',
    sentenceRu: 'Наша добрая соседка пообещала заботиться о котёнке все выходные.',
    highlightTerms: ['take', 'care'],
    options: ['take', 'make', 'raise', 'say'],
    correctAnswer: 'take',
    hint: 'Pairs with "care of" when protecting someone.',
    calmTip: 'Natural English always uses "take care of", never "make care of".',
    baseCoins: 12,
    baseXp: 14,
    scene: {
      sceneId: 'sofa',
      action: 'calmDown',
      mood: 'happy',
      accessibleText: 'Happy kitten resting safely in good care.',
      caption: 'TAKE care of = look after gently',
    },
  },
  {
    id: 'cg-rep-used-to-a2',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'A2',
    prompt: 'Fix the broken past-habit sentence about old naps:',
    sentenceEn: 'Last winter the old cat used to sleep beside the warm radiator.',
    sentenceRu: 'Прошлой зимой старый кот раньше спал у тёплой батареи.',
    highlightTerms: ['used', 'sleep'],
    options: [
      'The old cat used to sleep by the fire.',
      'The old cat use to sleeping by the fire.',
      'The old cat used sleep by the fire.',
      'The old cat is used sleep by the fire.',
    ],
    correctAnswer: 'The old cat used to sleep by the fire.',
    hint: 'Past habits take "used to + base verb".',
    calmTip: 'Use "used to + infinitive" for past routines that stopped.',
    baseCoins: 12,
    baseXp: 15,
    scene: {
      sceneId: 'rug-chair',
      action: 'sleep',
      mood: 'sleepy',
      accessibleText: 'Older cat sleeping peacefully on the rug.',
      caption: 'USED TO + base verb = past habit',
    },
  },
  {
    id: 'cg-nua-say-tell-b1',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'B1',
    prompt: 'There is a listener directly after the verb ("___ me the harbor secret"). Which verb takes that listener object?',
    sentenceEn: 'Please tell me where you hid the glowing harbor key.',
    sentenceRu: 'Пожалуйста, скажи мне, где ты спрятал светящийся ключ от гавани.',
    highlightTerms: ['tell', 'me'],
    options: ['tell', 'say', 'listen', 'hear'],
    correctAnswer: 'tell',
    hint: 'Needs an immediate listener pronoun ("tell me", never "say me").',
    calmTip: 'SAY + words ("say hello"); TELL + person + message ("tell me the plan").',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'tellListener',
      mood: 'curious',
      characterCount: 2,
      accessibleText: 'One cat leaning in to tell a secret directly to a listener cat.',
      caption: 'TELL + person vs. SAY + words',
    },
  },
  {
    id: 'cg-grm-remember-remind-b1',
    domain: 'grammar',
    domainLabel: 'Verb Vector',
    questionKind: 'verb-vector',
    level: 'B1',
    prompt: 'This sea shell triggers an old memory in my friend’s mind. Pick the outward trigger verb:',
    sentenceEn: 'Soft chimes always remind my cat of sunny harbor mornings.',
    sentenceRu: 'Мягкий звон всегда напоминает моему коту о солнечном утре в гавани.',
    highlightTerms: ['remind', 'of'],
    options: ['remind', 'remember', 'borrow', 'discover'],
    correctAnswer: 'remind',
    hint: 'Outward trigger + someone + OF something.',
    calmTip: 'REMEMBER works internally inside your own head; REMIND triggers memory in someone ("remind A of B").',
    baseCoins: 14,
    baseXp: 16,
    scene: {
      sceneId: 'two-cats-exchange',
      action: 'remindTrigger',
      mood: 'happy',
      characterCount: 2,
      accessibleText: 'Bell prompt reminding the listening cat of a warm memory.',
      caption: 'REMIND someone OF something',
    },
  },
  {
    id: 'cg-col-pay-compliment-b2',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'B2',
    prompt: 'Select the precise verb that collocates naturally with "conclusion": "After checking the logs, we ___ a clear conclusion."',
    sentenceEn: 'After checking every clue, the detective cats drew a firm conclusion.',
    sentenceRu: 'Проверив каждую улику, коты-сыщики сделали твёрдый вывод.',
    highlightTerms: ['drew', 'conclusion'],
    options: ['drew', 'painted', 'did', 'borrowed'],
    correctAnswer: 'drew',
    hint: 'Think of drawing a straight line linking clues to an answer.',
    calmTip: 'English pairs "draw a conclusion" or "reach a conclusion" — not "do a conclusion".',
    baseCoins: 16,
    baseXp: 20,
    scene: {
      sceneId: 'word-blocks',
      action: 'discover',
      mood: 'happy',
      wordBlocksLabels: ['draw', 'clue'],
      stageTheme: 'detective',
      accessibleText: 'Detective cat drawing a clear logical conclusion.',
      caption: 'DRAW a conclusion = reach a firm finding',
    },
  },
  {
    id: 'cg-nua-affect-effect-b2',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'B2',
    prompt: 'We need the active verb here: "Sudden fog can ___ how far sailors see from the deck."',
    sentenceEn: 'Heavy sea fog can quickly affect visibility along the rocky cape.',
    sentenceRu: 'Густой морской туман может быстро повлиять на видимость у скалистого мыса.',
    highlightTerms: ['affect', 'visibility'],
    options: ['affect', 'effect', 'effort', 'affair'],
    correctAnswer: 'affect',
    hint: 'A = Action verb ("to influence"); E = End result noun.',
    calmTip: 'AFFECT is normally the action verb (influence); EFFECT is normally the noun outcome.',
    baseCoins: 16,
    baseXp: 20,
    scene: {
      sceneId: 'doorway',
      action: 'noticeSound',
      mood: 'curious',
      stageTheme: 'rainy',
      accessibleText: 'Cat peering out at mist affecting doorway visibility.',
      caption: 'AFFECT (Action verb) vs. EFFECT (Result noun)',
    },
  },
  {
    id: 'cg-grm-inversion-c1',
    domain: 'grammar',
    domainLabel: 'Verb Vector',
    questionKind: 'verb-vector',
    level: 'C1',
    prompt: 'Fronted negative phrase "Seldom ___" pulls the auxiliary verb ahead of the subject:',
    sentenceEn: 'Seldom had the lighthouse keeper witnessed such a calm emerald dawn.',
    sentenceRu: 'Редко смотритель маяка видел столь спокойный изумрудный рассвет.',
    highlightTerms: ['Seldom', 'had'],
    options: ['had', 'has been', 'was did', 'did had'],
    correctAnswer: 'had',
    hint: 'Fronted "Seldom" triggers auxiliary + subject + past participle.',
    calmTip: 'After fronted negative/restrictive adverbs ("Seldom / Rarely / Never"), invert auxiliary before subject.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'clause-bridge',
      action: 'invertClauses',
      mood: 'teaching',
      clauseLabels: ['SELDOM', 'HAD', 'KEEPER SEEN'],
      accessibleText: 'Clause bridge highlighting inverted Seldom + had structure.',
      caption: 'Fronted Seldom + Auxiliary + Subject',
    },
  },
  {
    id: 'cg-rep-subjunctive-c1',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'C1',
    prompt: 'Choose the crisp mandative subjunctive sentence for a harbor safety rule:',
    sentenceEn: 'The captain insisted that every crew cat wear a reflective scarf.',
    sentenceRu: 'Капитан настоял, чтобы каждый матрос-кот носил светоотражающий шарф.',
    highlightTerms: ['insisted', 'wear'],
    options: [
      'The captain insisted that the cat wear a vest.',
      'The captain insisted that the cat wears a vest.',
      'The captain insisted that the cat wearing a vest.',
      'The captain insisted the cat to wears a vest.',
    ],
    correctAnswer: 'The captain insisted that the cat wear a vest.',
    hint: 'After "insisted that...", keep the verb in its bare base form.',
    calmTip: 'Formal directives ("insist/demand/suggest that X + base verb") drop the "-s" ending.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'classroom-lecture',
      action: 'lecture',
      mood: 'teaching',
      professorMode: true,
      stageTheme: 'classroom',
      accessibleText: 'Captain cat explaining formal rule posture cleanly.',
      caption: 'Insist that + subject + bare base verb',
    },
  },
  {
    id: 'cg-col-mitigate-c1',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'C1',
    prompt: 'Pick the C1 verb meaning "cushion or reduce harsh impact without erasing it 100%":',
    sentenceEn: 'Thick wool curtains helped mitigate the street clatter inside the reading room.',
    sentenceRu: 'Плотные шерстяные шторы помогли смягчить уличный шум в читальном зале.',
    highlightTerms: ['mitigate', 'clatter'],
    options: ['mitigate', 'escalate', 'fabricate', 'hesitate'],
    correctAnswer: 'mitigate',
    hint: 'Pads shockwaves down without deleting the source completely.',
    calmTip: 'Use "mitigate risk / noise / impact" when softening severity.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'doorway',
      action: 'sleep',
      mood: 'sleepy',
      stageTheme: 'library',
      accessibleText: 'Quiet felt doorway cushioning outside sound.',
      caption: 'MITIGATE = cushion severity cleanly',
    },
  },
  {
    id: 'cg-ctx-sooner-inversion-c1',
    domain: 'context',
    domainLabel: 'Scene Context',
    questionKind: 'scene-context',
    level: 'C1',
    prompt: 'Two events happen back-to-back in a split second: "No sooner ___ the bell rung than every cat turned!"',
    sentenceEn: 'No sooner had the silver bell rung than every ear swiveled toward the door.',
    sentenceRu: 'Едва прозвенел серебряный колокольчик, как все уши повернулись к двери.',
    highlightTerms: ['No', 'sooner', 'had'],
    options: ['had', 'did had', 'was', 'were'],
    correctAnswer: 'had',
    hint: '"No sooner had + subject + V3 than..." marks immediate trigger sequence.',
    calmTip: 'Pair "No sooner had ... than ..." (never "when") for instant back-to-back actions.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'headphones-music',
      action: 'noticeSound',
      mood: 'surprised',
      showHeadphones: true,
      accessibleText: 'Cat reacting instantaneously the moment the bell chimes.',
      caption: 'No sooner HAD ... THAN ...',
    },
  },
  {
    id: 'cg-nua-albeit-c1',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'C1',
    prompt: 'Add a compact C1 concession ("even though it was slightly damp") without starting a new clause:',
    sentenceEn: 'The lantern terrace felt serene, albeit slightly chilly after twilight.',
    sentenceRu: 'Терраса у маяка казалась безмятежной, хоть и чуть прохладной после заката.',
    highlightTerms: ['serene', 'albeit'],
    options: ['albeit', 'whereas', 'despite', 'nonetheless'],
    correctAnswer: 'albeit',
    hint: 'Concedes a modest caveat directly before an adjective or short phrase.',
    calmTip: 'Use "albeit + adjective/adverb" to fold a brief concession gracefully into one clause.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'cozy-lounge',
      action: 'calmDown',
      mood: 'idle',
      characterCount: 2,
      accessibleText: 'Two cats resting calmly inside the twilight lounge.',
      caption: 'ALBEIT + adjective = concise caveat',
    },
  },
  {
    id: 'cg-col-stone-unturned-c1',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'C1',
    prompt: 'Complete the idiomatic detective vow: "Inspector Purr left no stone ___ until the key turned up."',
    sentenceEn: 'Our thorough detective cat left no stone unturned across the harbor.',
    sentenceRu: 'Наш дотошный кот-сыщик не оставил камня на камне в поисках по гавани.',
    highlightTerms: ['stone', 'unturned'],
    options: ['unturned', 'unbroken', 'unpacked', 'untouched'],
    correctAnswer: 'unturned',
    hint: 'Fixed English idiom for inspecting every possible spot.',
    calmTip: '"Leave no stone unturned" means check every avenue thoroughly.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'word-blocks',
      action: 'inspectClues',
      mood: 'curious',
      stageTheme: 'detective',
      wordBlocksLabels: ['no stone', 'unturned'],
      accessibleText: 'Detective cat inspecting clue blocks carefully.',
      caption: 'Leave no stone UNTURNED',
    },
  },
  {
    id: 'cg-ctx-astride-c1',
    domain: 'context',
    domainLabel: 'Scene Context',
    questionKind: 'scene-context',
    level: 'C1',
    prompt: 'With paws planted squarely on opposite flanks of the ridge, pick the exact C1 spatial relation:',
    sentenceEn: 'The poised gymnast cat balanced astride the narrow pine beam.',
    sentenceRu: 'Грациозный кот-гимнаст балансировал верхом по обе стороны узкой сосновой балки.',
    highlightTerms: ['balanced', 'astride'],
    options: ['astride', 'within', 'throughout', 'pending'],
    correctAnswer: 'astride',
    hint: 'Literally one side on left, one side on right across a central bar.',
    calmTip: '"Astride" places a figure spanning symmetrically across both sides of an axis.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'fence',
      action: 'sitOn',
      mood: 'happy',
      accessibleText: 'Cat perched balanced on top of a wooden rail.',
      caption: 'Paws spanning left & right = ASTRIDE',
    },
  },
  {
    id: 'cg-rep-little-did-c1',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'C1',
    prompt: 'Choose the natural C1 negative inversion with "Little...":',
    sentenceEn: 'Little did the sleepy kitten realize how loud the toy chime rang.',
    sentenceRu: 'Едва ли сонный котёнок догадывался, как громко зазвенела игрушка.',
    highlightTerms: ['Little', 'did', 'realize'],
    options: [
      'Little did the sleepy kitten realize it.',
      'Little did the sleepy kitten realized it.',
      'Little the sleepy kitten did realize it.',
      'Little did realize the sleepy kitten it.',
    ],
    correctAnswer: 'Little did the sleepy kitten realize it.',
    hint: '"did" already carries past tense — keep the main verb in bare base form.',
    calmTip: '"Little did + subject + base verb" emphasizes complete unawareness.',
    baseCoins: 20,
    baseXp: 26,
    scene: {
      sceneId: 'clause-bridge',
      action: 'invertClauses',
      mood: 'surprised',
      clauseLabels: ['LITTLE DID', 'KITTEN', 'REALIZE'],
      accessibleText: 'Cat reacting in surprise on an inverted clause bridge.',
      caption: 'Little did + Subject + Base Verb',
    },
  },
  {
    id: 'cg-grm-inverted-conditional-c2',
    domain: 'grammar',
    domainLabel: 'Verb Vector',
    questionKind: 'verb-vector',
    level: 'C2',
    prompt: 'Complete the formal inverted third conditional: "Had the harbor master not intervened, the tiny boat ___ out to sea."',
    sentenceEn: 'Had the keeper not intervened, the wooden skiff would have drifted past the cove.',
    sentenceRu: 'Не вмешайся смотритель, деревянная лодка давно унеслась бы в открытое море.',
    highlightTerms: ['Had', 'would have drifted'],
    options: ['would have drifted', 'will drift', 'drifted', 'had drifted'],
    correctAnswer: 'would have drifted',
    hint: 'Counterfactual past result pairs "Had X not + V3" with "would have + V3".',
    calmTip: '"Had + subject + not + V3, ... would have + V3" omits "if" for crisp formal register.',
    baseCoins: 24,
    baseXp: 32,
    scene: {
      sceneId: 'clause-bridge',
      action: 'invertClauses',
      mood: 'teaching',
      professorMode: true,
      clauseLabels: ['HAD NOT', 'INTERVENED →', 'WOULD HAVE'],
      accessibleText: 'Professor cat modeling formal inverted third conditional.',
      caption: 'Had X not V3 → would have V3',
    },
  },
  {
    id: 'cg-nua-lest-subjunctive-c2',
    domain: 'context',
    domainLabel: 'Nuance / Trap',
    questionKind: 'nuance-trap',
    level: 'C2',
    prompt: 'Pick the C2 conjunction meaning "for fear that / in order to prevent something happening":',
    sentenceEn: 'The watchcat muffled every step lest an errant creak wake the kittens.',
    sentenceRu: 'Сторожевой кот приглушал каждый шаг, чтобы случайный скрип не разбудил котят.',
    highlightTerms: ['muffled', 'lest'],
    options: ['lest', 'provided', 'inasmuch as', 'whereby'],
    correctAnswer: 'lest',
    hint: 'Pairs naturally with a bare subjunctive verb ("lest X wake") to prevent a mishap.',
    calmTip: '"Lest + subject + bare verb/should" expresses precautionary avoidance.',
    baseCoins: 24,
    baseXp: 32,
    scene: {
      sceneId: 'doorway',
      action: 'waitBeside',
      mood: 'curious',
      accessibleText: 'Quiet cat tiptoeing gently past a doorway.',
      caption: 'LEST + subjunctive = avoid unwanted event',
    },
  },
  {
    id: 'cg-col-bear-brunt-c2',
    domain: 'vocab',
    domainLabel: 'Collocation / Cloze',
    questionKind: 'collocation-cloze',
    level: 'C2',
    prompt: 'Fill the C2 collocation meaning "absorb the worst impact directly": "The stout timber barrier ___ the brunt of the gale."',
    sentenceEn: 'Throughout winter storms, the stout seawall bore the brunt of every wave.',
    sentenceRu: 'Всю зиму прочный мол принимал на себя основной удар каждой волны.',
    highlightTerms: ['bore', 'brunt'],
    options: ['bore', 'held', 'made', 'kept'],
    correctAnswer: 'bore',
    hint: 'Past tense of "bear" pairs with "the brunt of".',
    calmTip: 'Always use "bear (past: bore) the brunt of" for absorbing the sharpest force.',
    baseCoins: 24,
    baseXp: 32,
    scene: {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      accessibleText: 'Sturdy wooden barrier holding steady in the breeze.',
      caption: 'BEAR / BORE the brunt of',
    },
  },
  {
    id: 'cg-rep-scarcely-when-c2',
    domain: 'grammar',
    domainLabel: 'Sentence Repair',
    questionKind: 'sentence-repair',
    level: 'C2',
    prompt: 'Select the immaculate C2 inversion pair using "Scarcely...":',
    sentenceEn: 'Scarcely had the bell sounded when every scholar cat opened a notebook.',
    sentenceRu: 'Едва прозвенел звонок, как каждый кот-ученик открыл тетрадь.',
    highlightTerms: ['Scarcely', 'had', 'when'],
    options: [
      'Scarcely had the bell sounded when cats cheered.',
      'Scarcely had the bell sounded than cats cheered.',
      'Scarcely the bell had sounded when cats cheered.',
      'Scarcely did the bell sounded when cats cheered.',
    ],
    correctAnswer: 'Scarcely had the bell sounded when cats cheered.',
    hint: '"Hardly / Scarcely had ... WHEN ...", whereas "No sooner had ... THAN ...".',
    calmTip: 'Keep the pair exact: "Scarcely / Hardly + had + V3 + WHEN", vs. "No sooner + had + V3 + THAN".',
    baseCoins: 24,
    baseXp: 32,
    scene: {
      sceneId: 'classroom-lecture',
      action: 'lecture',
      mood: 'teaching',
      professorMode: true,
      stageTheme: 'classroom',
      accessibleText: 'Professor cat signaling instant sequence in classroom.',
      caption: 'Scarcely HAD ... WHEN ...',
    },
  },
];

const CHALLENGE_BY_ID = new Map(GAMBIT_CHALLENGE_POOL.map((c) => [c.id, c]));

export function inferQuestionKind(challenge: GambitChallenge): GambitQuestionKind {
  if (challenge.questionKind) return challenge.questionKind;
  if (challenge.domain === 'context') return 'scene-context';
  if (challenge.domain === 'grammar') return 'verb-vector';
  return 'collocation-cloze';
}

function hashGambitSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically shuffles a challenge's 4 answer options using a seeded Fisher-Yates pass.
 * Guarantees reproducible test results AND eliminates the always-index-0 bias.
 */
export function shuffleGambitOptions(
  challenge: GambitChallenge,
  seed: number,
  turnSalt = 0
): GambitChallenge {
  const arr: [string, string, string, string] = [...challenge.options] as [
    string,
    string,
    string,
    string,
  ];
  let state = hashGambitSeed(`${seed}:${turnSalt}:${challenge.id}`);
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return {
    ...challenge,
    options: arr,
  };
}

export function getChallengeById(id: string): GambitChallenge {
  return CHALLENGE_BY_ID.get(id) ?? GAMBIT_CHALLENGE_POOL[0];
}

export function filterGambitChallengesByLevel(
  levelFilter: GambitLevelFilter = 'ALL'
): GambitChallenge[] {
  if (levelFilter === 'ALL') return GAMBIT_CHALLENGE_POOL;
  if (levelFilter === 'A1-A2') {
    return GAMBIT_CHALLENGE_POOL.filter((c) => c.level === 'A1' || c.level === 'A2');
  }
  if (levelFilter === 'B1-B2') {
    return GAMBIT_CHALLENGE_POOL.filter((c) => c.level === 'B1' || c.level === 'B2');
  }
  return GAMBIT_CHALLENGE_POOL.filter((c) => c.level === 'C1' || c.level === 'C2');
}

export function buildChallengeDeckOrder(
  seed = 1,
  levelFilter: GambitLevelFilter = 'ALL'
): string[] {
  // Deterministic interleaved shuffle across context -> grammar -> vocab so runs always offer synergy lines
  const pool = filterGambitChallengesByLevel(levelFilter);
  const ctx = pool.filter((c) => c.domain === 'context');
  const grm = pool.filter((c) => c.domain === 'grammar');
  const voc = pool.filter((c) => c.domain === 'vocab');

  const rotate = <T,>(arr: T[], offset: number): T[] => {
    if (arr.length === 0) return [];
    const shift = ((offset % arr.length) + arr.length) % arr.length;
    return [...arr.slice(shift), ...arr.slice(0, shift)];
  };

  const rCtx = rotate(ctx, seed);
  const rGrm = rotate(grm, seed + 1);
  const rVoc = rotate(voc, seed + 2);

  const merged: GambitChallenge[] = [];
  const maxLen = Math.max(rCtx.length, rGrm.length, rVoc.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < rCtx.length) merged.push(rCtx[i]);
    if (i < rGrm.length) merged.push(rGrm[i]);
    if (i < rVoc.length) merged.push(rVoc[i]);
  }
  return merged.map((c) => c.id);
}

export function computeTurnDurationSec(round: number, scars: GambitScarId[]): number {
  if (scars.includes('blood-moon')) {
    return 9.5;
  }
  const base = 14.0 - Math.max(0, round - 1) * 0.9;
  return Math.max(10.0, Number(base.toFixed(1)));
}

export function createInitialGambitRun(
  options: { startImmediately?: boolean; seed?: number; levelFilter?: GambitLevelFilter } = {}
): GambitRunState {
  const runSeed = options.seed ?? 1;
  const levelFilter = options.levelFilter ?? 'ALL';
  const deck = buildChallengeDeckOrder(runSeed, levelFilter);
  const firstChallenge = shuffleGambitOptions(getChallengeById(deck[0]), runSeed, 0);
  const baseDuration = computeTurnDurationSec(1, []);
  return {
    phase: options.startImmediately ? 'playing' : 'title',
    phaseBeforePause: null,
    endReason: null,
    round: 1,
    turnInRound: 0,
    turnsPerRound: GAMBIT_TURNS_PER_ROUND,
    turnDurationSec: baseDuration,
    turnRemainingSec: baseDuration,
    unbankedCoins: 0,
    unbankedXp: 0,
    finalBankedCoins: 0,
    finalBankedXp: 0,
    multiplier: 1.0,
    combo: 0,
    bestCombo: 0,
    hazardMeter: 0,
    hazardFloor: 0,
    correctCount: 0,
    totalTurnsAnswered: 0,
    roundsCleared: 0,
    lastDomain: null,
    roundDomains: [],
    activeSynergies: [],
    synergyTriggerCount: 0,
    appliedScars: [],
    offeredScarChoices: null,
    hintsDisabled: false,
    nextTurnTimerBonusSec: 0,
    challengeOrder: deck,
    challengeIndex: 0,
    seed: runSeed,
    levelFilter,
    currentChallenge: firstChallenge,
    lastTurnFeedback: null,
    calmSentenceEn: firstChallenge.sentenceEn,
    calmSentenceRu: firstChallenge.sentenceRu,
    calmHighlightTerms: firstChallenge.highlightTerms,
    calmTip: firstChallenge.calmTip,
    calmBonusClaimedThisRound: false,
  };
}

export function pickScarOfferPair(
  appliedScars: GambitScarId[],
  round: number
): [GambitScarId, GambitScarId] | null {
  const allScars: GambitScarId[] = [
    'blood-moon',
    'glass-whisker',
    'silent-scholar',
    'hyper-pounce',
  ];
  const remaining = allScars.filter((id) => !appliedScars.includes(id));
  if (remaining.length < 2) return null;
  const idxA = (round - 1) % remaining.length;
  const idxB = (idxA + 1) % remaining.length;
  return [remaining[idxA], remaining[idxB]];
}

export function evaluateSynergiesForMove(params: {
  domain: GambitDomain;
  lastDomain: GambitDomain | null;
  roundDomainsAfterMove: GambitDomain[];
  hazardBeforeMove: number;
  turnRemainingSec: number;
  turnDurationSec: number;
}): GambitSynergyId[] {
  const triggered: GambitSynergyId[] = [];
  if (
    (params.lastDomain === 'context' && params.domain === 'grammar') ||
    (params.lastDomain === 'grammar' && params.domain === 'context')
  ) {
    triggered.push('spatial-echo');
  }
  if (params.lastDomain === 'vocab' && params.domain === 'vocab') {
    triggered.push('lexicon-chain');
  }
  const hasAllThree =
    params.roundDomainsAfterMove.includes('context') &&
    params.roundDomainsAfterMove.includes('grammar') &&
    params.roundDomainsAfterMove.includes('vocab');
  if (hasAllThree) {
    triggered.push('precision-trifecta');
  }
  const timerRatio =
    params.turnDurationSec > 0 ? params.turnRemainingSec / params.turnDurationSec : 1;
  if (params.hazardBeforeMove >= 55 || timerRatio <= 0.35) {
    triggered.push('cool-pressure');
  }
  return triggered;
}

export function getNextDeckChallenge(
  state: GambitRunState,
  preferredDomain?: GambitDomain
): { challenge: GambitChallenge; nextIndex: number } {
  const len = state.challengeOrder.length;
  const startIdx = (state.challengeIndex + 1) % len;
  if (preferredDomain) {
    for (let offset = 0; offset < len; offset++) {
      const idx = (startIdx + offset) % len;
      const cand = getChallengeById(state.challengeOrder[idx]);
      if (cand.domain === preferredDomain) {
        return { challenge: cand, nextIndex: idx };
      }
    }
  }
  const idx = startIdx;
  return { challenge: getChallengeById(state.challengeOrder[idx]), nextIndex: idx };
}

export function submitGambitAnswer(
  state: GambitRunState,
  selectedOption: string | null,
  options: { timedOut?: boolean; preferredNextDomain?: GambitDomain } = {}
): GambitRunState {
  if (state.phase !== 'playing') return state;

  const timedOut = Boolean(options.timedOut);
  const challenge = state.currentChallenge;
  const isCorrect = !timedOut && selectedOption === challenge.correctAnswer;

  const hasBloodMoon = state.appliedScars.includes('blood-moon');
  const hasGlassWhisker = state.appliedScars.includes('glass-whisker');
  const hasSilentScholar = state.appliedScars.includes('silent-scholar');
  const hasHyperPounce = state.appliedScars.includes('hyper-pounce');

  let nextMultiplier = state.multiplier;
  let nextCombo = state.combo;
  let nextBestCombo = state.bestCombo;
  let nextHazard = state.hazardMeter;
  let coinsDelta = 0;
  let xpDelta = 0;
  let nextTurnBonusSec = 0;
  let triggeredSynergies: GambitSynergyId[] = [];
  let speedBonusTriggered = false;
  let nextRoundDomains = [...state.roundDomains];

  if (isCorrect) {
    nextCombo += 1;
    nextBestCombo = Math.max(nextBestCombo, nextCombo);
    nextRoundDomains = [...nextRoundDomains, challenge.domain];

    const timerRatio =
      state.turnDurationSec > 0 ? state.turnRemainingSec / state.turnDurationSec : 0;
    speedBonusTriggered = timerRatio >= 0.42;

    triggeredSynergies = evaluateSynergiesForMove({
      domain: challenge.domain,
      lastDomain: state.lastDomain,
      roundDomainsAfterMove: nextRoundDomains,
      hazardBeforeMove: state.hazardMeter,
      turnRemainingSec: state.turnRemainingSec,
      turnDurationSec: state.turnDurationSec,
    });

    const synergyScale = hasSilentScholar ? 2 : 1;
    let synergyCoins = 0;
    let synergyXp = 0;
    let synergyMult = 0;
    let synergyHazardRelief = 0;

    for (const syn of triggeredSynergies) {
      if (syn === 'spatial-echo') {
        synergyMult += 0.4 * synergyScale;
        synergyHazardRelief += 12;
      } else if (syn === 'lexicon-chain') {
        synergyCoins += 12 * synergyScale;
        nextTurnBonusSec += 2.0;
      } else if (syn === 'precision-trifecta') {
        synergyMult += 0.8 * synergyScale;
        synergyXp += 25 * synergyScale;
      } else if (syn === 'cool-pressure') {
        synergyCoins += 18 * synergyScale;
        synergyHazardRelief += 10;
      }
    }

    const streakMultGain = hasHyperPounce ? 0.35 : 0.2;
    nextMultiplier = Number(Math.min(8.0, nextMultiplier + streakMultGain + synergyMult).toFixed(2));

    const speedCoins = speedBonusTriggered ? (hasHyperPounce ? 14 : 5) : 0;
    const rawCoins = Math.round(challenge.baseCoins * nextMultiplier) + speedCoins + synergyCoins;
    coinsDelta = hasBloodMoon ? rawCoins * 2 : rawCoins;
    xpDelta = Math.round(challenge.baseXp * Math.max(1, nextMultiplier * 0.75)) + synergyXp;

    // Normal calm hazard cooling (-6) unless Hyper Pounce scar removes it
    const baseCooling = hasHyperPounce ? 0 : 6;
    nextHazard = Math.max(state.hazardFloor, nextHazard - baseCooling - synergyHazardRelief);
  } else {
    nextCombo = 0;
    nextMultiplier = Number(Math.max(1.0, nextMultiplier - 0.25).toFixed(2));
    const hazardHit = hasGlassWhisker ? 45 : 28;
    nextHazard = Math.min(100, nextHazard + hazardHit);
  }

  const hazardDelta = nextHazard - state.hazardMeter;
  const busted = nextHazard >= 100;

  const feedback: GambitTurnFeedback = {
    isCorrect,
    timedOut,
    selectedOption,
    correctAnswer: challenge.correctAnswer,
    coinsDelta,
    xpDelta,
    hazardDelta,
    speedBonusTriggered,
    triggeredSynergies,
    busted,
    challengeId: challenge.id,
    prompt: challenge.prompt,
    reviewTag:
      challenge.domain === 'vocab'
        ? 'vocabulary'
        : challenge.domain === 'context'
          ? 'prepositions'
          : 'grammar',
  };

  if (busted) {
    return {
      ...state,
      phase: 'gameover',
      phaseBeforePause: null,
      endReason: 'busted',
      unbankedCoins: 0,
      unbankedXp: 0,
      finalBankedCoins: 0,
      finalBankedXp: 0,
      multiplier: nextMultiplier,
      combo: 0,
      bestCombo: nextBestCombo,
      hazardMeter: 100,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      totalTurnsAnswered: state.totalTurnsAnswered + 1,
      lastTurnFeedback: feedback,
    };
  }

  const nextUnbankedCoins = state.unbankedCoins + coinsDelta;
  const nextUnbankedXp = state.unbankedXp + xpDelta;
  const nextSynergySet = Array.from(new Set([...state.activeSynergies, ...triggeredSynergies]));
  const nextTurnInRound = state.turnInRound + 1;
  const roundFinished = nextTurnInRound >= state.turnsPerRound;

  if (roundFinished) {
    const nextRoundsCleared = state.roundsCleared + 1;
    // Clear all 4 rounds -> Grand Gambit Victory!
    if (state.round >= GAMBIT_MAX_ROUNDS) {
      const victoryBonusCoins = hasBloodMoon ? 80 : 40;
      const victoryBonusXp = 50;
      const grandCoins = nextUnbankedCoins + victoryBonusCoins;
      const grandXp = nextUnbankedXp + victoryBonusXp;
      return {
        ...state,
        phase: 'gameover',
        phaseBeforePause: null,
        endReason: 'grand-victory',
        turnInRound: nextTurnInRound,
        roundsCleared: nextRoundsCleared,
        unbankedCoins: 0,
        unbankedXp: 0,
        finalBankedCoins: grandCoins,
        finalBankedXp: grandXp,
        multiplier: nextMultiplier,
        combo: nextCombo,
        bestCombo: nextBestCombo,
        hazardMeter: nextHazard,
        correctCount: state.correctCount + (isCorrect ? 1 : 0),
        totalTurnsAnswered: state.totalTurnsAnswered + 1,
        lastDomain: isCorrect ? challenge.domain : state.lastDomain,
        roundDomains: nextRoundDomains,
        activeSynergies: nextSynergySet,
        synergyTriggerCount: state.synergyTriggerCount + triggeredSynergies.length,
        lastTurnFeedback: feedback,
      };
    }

    // Enter Calm Window: timer pauses cleanly, user can inspect words via <InteractiveText />
    const calmBonusXp = hasSilentScholar ? 15 : 0;
    return {
      ...state,
      phase: 'calm-window',
      phaseBeforePause: null,
      turnInRound: nextTurnInRound,
      roundsCleared: nextRoundsCleared,
      unbankedCoins: nextUnbankedCoins,
      unbankedXp: nextUnbankedXp + calmBonusXp,
      multiplier: nextMultiplier,
      combo: nextCombo,
      bestCombo: nextBestCombo,
      hazardMeter: nextHazard,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      totalTurnsAnswered: state.totalTurnsAnswered + 1,
      lastDomain: isCorrect ? challenge.domain : state.lastDomain,
      roundDomains: nextRoundDomains,
      activeSynergies: nextSynergySet,
      synergyTriggerCount: state.synergyTriggerCount + triggeredSynergies.length,
      nextTurnTimerBonusSec: nextTurnBonusSec,
      lastTurnFeedback: feedback,
      calmSentenceEn: challenge.sentenceEn,
      calmSentenceRu: challenge.sentenceRu,
      calmHighlightTerms: challenge.highlightTerms,
      calmTip: challenge.calmTip,
      calmBonusClaimedThisRound: calmBonusXp > 0,
    };
  }

  // Advance to next micro-turn in current round with freshly shuffled answer tokens
  const { challenge: rawNextChallenge, nextIndex } = getNextDeckChallenge(
    state,
    options.preferredNextDomain
  );
  const nextChallenge = shuffleGambitOptions(
    rawNextChallenge,
    state.seed,
    state.totalTurnsAnswered + 1
  );
  const nextDur = computeTurnDurationSec(state.round, state.appliedScars) + nextTurnBonusSec;

  return {
    ...state,
    turnInRound: nextTurnInRound,
    turnDurationSec: nextDur,
    turnRemainingSec: nextDur,
    unbankedCoins: nextUnbankedCoins,
    unbankedXp: nextUnbankedXp,
    multiplier: nextMultiplier,
    combo: nextCombo,
    bestCombo: nextBestCombo,
    hazardMeter: nextHazard,
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    totalTurnsAnswered: state.totalTurnsAnswered + 1,
    lastDomain: isCorrect ? challenge.domain : state.lastDomain,
    roundDomains: nextRoundDomains,
    activeSynergies: nextSynergySet,
    synergyTriggerCount: state.synergyTriggerCount + triggeredSynergies.length,
    nextTurnTimerBonusSec: 0,
    challengeIndex: nextIndex,
    currentChallenge: nextChallenge,
    lastTurnFeedback: feedback,
  };
}

export function proceedFromCalmWindow(state: GambitRunState): GambitRunState {
  if (state.phase !== 'calm-window') return state;
  return {
    ...state,
    phase: 'decision',
  };
}

export function cashOutGambitRun(state: GambitRunState): GambitRunState {
  if (state.phase !== 'decision' && state.phase !== 'calm-window') {
    return state;
  }
  return {
    ...state,
    phase: 'gameover',
    phaseBeforePause: null,
    endReason: 'cashed-out',
    finalBankedCoins: state.unbankedCoins,
    finalBankedXp: state.unbankedXp,
    unbankedCoins: 0,
    unbankedXp: 0,
  };
}

export function pushLuckFromDecision(state: GambitRunState): GambitRunState {
  if (state.phase !== 'decision') return state;

  // Offer an irreversible Trade-Off with a Scar before entering Round 2 or Round 3
  const scarOffer = pickScarOfferPair(state.appliedScars, state.round);
  if (scarOffer && state.round < GAMBIT_MAX_ROUNDS) {
    return {
      ...state,
      phase: 'scar-offer',
      offeredScarChoices: scarOffer,
    };
  }

  return advanceToNextRound(state);
}

export function acceptGambitScar(state: GambitRunState, scarId: GambitScarId): GambitRunState {
  if (state.phase !== 'scar-offer') return state;
  if (state.appliedScars.includes(scarId)) {
    return advanceToNextRound(state);
  }

  const nextScars: GambitScarId[] = [...state.appliedScars, scarId];
  let nextMultiplier = state.multiplier;
  let nextUnbankedXp = state.unbankedXp;
  let nextHazard = state.hazardMeter;
  let nextHazardFloor = state.hazardFloor;
  let nextHintsDisabled = state.hintsDisabled;

  if (scarId === 'glass-whisker') {
    nextMultiplier = Number(Math.min(8.0, nextMultiplier + 0.9).toFixed(2));
    nextUnbankedXp += 30;
    nextHazardFloor = 35;
    nextHazard = Math.max(nextHazard, 35);
  } else if (scarId === 'silent-scholar') {
    nextHintsDisabled = true;
  }

  const withScar: GambitRunState = {
    ...state,
    appliedScars: nextScars,
    offeredScarChoices: null,
    multiplier: nextMultiplier,
    unbankedXp: nextUnbankedXp,
    hazardMeter: nextHazard,
    hazardFloor: nextHazardFloor,
    hintsDisabled: nextHintsDisabled,
  };

  return advanceToNextRound(withScar);
}

export function advanceToNextRound(state: GambitRunState): GambitRunState {
  const nextRound = Math.min(GAMBIT_MAX_ROUNDS, state.round + 1);
  const { challenge: rawNextChallenge, nextIndex } = getNextDeckChallenge(state);
  const nextChallenge = shuffleGambitOptions(
    rawNextChallenge,
    state.seed,
    state.totalTurnsAnswered + nextRound * 17
  );
  const nextDur =
    computeTurnDurationSec(nextRound, state.appliedScars) + state.nextTurnTimerBonusSec;
  const escalationBonusMult = Number(Math.min(8.0, state.multiplier + 0.35).toFixed(2));
  const escalationHazard = Math.min(85, Math.max(state.hazardFloor, state.hazardMeter + 8));

  return {
    ...state,
    phase: 'playing',
    round: nextRound,
    turnInRound: 0,
    turnDurationSec: nextDur,
    turnRemainingSec: nextDur,
    multiplier: escalationBonusMult,
    hazardMeter: escalationHazard,
    roundDomains: [],
    offeredScarChoices: null,
    nextTurnTimerBonusSec: 0,
    challengeIndex: nextIndex,
    currentChallenge: nextChallenge,
    calmBonusClaimedThisRound: false,
  };
}

export function togglePauseGambitRun(state: GambitRunState): GambitRunState {
  if (state.phase === 'title' || state.phase === 'gameover') return state;
  if (state.phase === 'paused') {
    return {
      ...state,
      phase: state.phaseBeforePause ?? 'playing',
      phaseBeforePause: null,
    };
  }
  return {
    ...state,
    phase: 'paused',
    phaseBeforePause: state.phase,
  };
}

export function tickGambitTimer(state: GambitRunState, dtSec: number): GambitRunState {
  if (state.phase !== 'playing') return state;
  const safeDt = Math.max(0, dtSec);
  const nextRem = Math.max(0, Number((state.turnRemainingSec - safeDt).toFixed(2)));
  if (nextRem <= 0) {
    return submitGambitAnswer(
      { ...state, turnRemainingSec: 0 },
      null,
      { timedOut: true }
    );
  }
  return {
    ...state,
    turnRemainingSec: nextRem,
  };
}

export type GambitHazardTier = 'calm' | 'elevated' | 'critical';

export function getGambitHazardTier(hazardMeter: number): GambitHazardTier {
  if (hazardMeter >= 65) return 'critical';
  if (hazardMeter >= 35) return 'elevated';
  return 'calm';
}

export function computeVaultFillRatio(unbankedCoins: number, round: number): number {
  const target = Math.max(60, round * 65);
  return Math.max(0, Math.min(1, unbankedCoins / target));
}

export type GambitEscapeAction = 'noop' | 'close-split' | 'resume-or-pause' | 'exit';

export function resolveGambitEscapeAction(state: {
  lookupOpen: boolean;
  phase: GambitPhase;
  isSplit: boolean;
}): GambitEscapeAction {
  if (state.lookupOpen) return 'noop';
  if (state.isSplit) return 'close-split';
  if (state.phase === 'playing') return 'resume-or-pause';
  return 'exit';
}
