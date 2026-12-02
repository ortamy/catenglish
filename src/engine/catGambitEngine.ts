import { SceneSpec } from '../types/learning';

export type GambitDomain = 'context' | 'grammar' | 'vocab';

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

export interface GambitChallenge {
  id: string;
  domain: GambitDomain;
  domainLabel: string;
  level: 'A1' | 'A2' | 'B1' | 'B2';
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
];

const CHALLENGE_BY_ID = new Map(GAMBIT_CHALLENGE_POOL.map((c) => [c.id, c]));

export function getChallengeById(id: string): GambitChallenge {
  return CHALLENGE_BY_ID.get(id) ?? GAMBIT_CHALLENGE_POOL[0];
}

export function buildChallengeDeckOrder(seed = 1): string[] {
  // Deterministic interleaved shuffle across context -> grammar -> vocab so runs always offer synergy lines
  const ctx = GAMBIT_CHALLENGE_POOL.filter((c) => c.domain === 'context');
  const grm = GAMBIT_CHALLENGE_POOL.filter((c) => c.domain === 'grammar');
  const voc = GAMBIT_CHALLENGE_POOL.filter((c) => c.domain === 'vocab');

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
  options: { startImmediately?: boolean; seed?: number } = {}
): GambitRunState {
  const deck = buildChallengeDeckOrder(options.seed ?? 1);
  const firstChallenge = getChallengeById(deck[0]);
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

  // Advance to next micro-turn in current round
  const { challenge: nextChallenge, nextIndex } = getNextDeckChallenge(
    state,
    options.preferredNextDomain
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
  const { challenge: nextChallenge, nextIndex } = getNextDeckChallenge(state);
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
