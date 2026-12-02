import { CefrLevel, CurriculumTopicMeta, ExerciseType, LessonCategory, SceneId } from '../types/learning';
import { LESSONS_12 } from './lessons12';
import { LESSONS_A1_REMAINING } from './lessonsA1Remaining';
import { LESSONS_A2_REMAINING } from './lessonsA2Remaining';
import { LESSONS_B1_REMAINING } from './lessonsB1Remaining';
import { LESSONS_B2_REMAINING } from './lessonsB2Remaining';
import { LESSONS_C1_C2_REMAINING } from './lessonsC1C2Remaining';
import { LESSONS_COMPLEX_ROADMAP } from './lessonsComplexRoadmap';
import { LESSONS_EXPANDED } from './lessonsExpanded';
import { LESSONS_PROMOTED } from './lessonsPromoted';
import { LESSONS_UPPER_LEVELS } from './lessonsUpperLevels';

const ALL_READY_LESSONS = [
  ...LESSONS_12,
  ...LESSONS_UPPER_LEVELS,
  ...LESSONS_COMPLEX_ROADMAP,
  ...LESSONS_EXPANDED,
  ...LESSONS_PROMOTED,
  ...LESSONS_A1_REMAINING,
  ...LESSONS_A2_REMAINING,
  ...LESSONS_B1_REMAINING,
  ...LESSONS_B2_REMAINING,
  ...LESSONS_C1_C2_REMAINING,
];
const READY_ID_SET = new Set(ALL_READY_LESSONS.map((l) => l.id));
const READY_LEVEL_TITLE_SET = new Set(
  ALL_READY_LESSONS.map((l) => `${l.estimatedLevel}::${l.title}`)
);

const READY_TOPICS: CurriculumTopicMeta[] = ALL_READY_LESSONS.map((lesson) => ({
  id: lesson.id,
  order: lesson.order,
  title: lesson.title,
  subtitle: lesson.subtitle,
  estimatedLevel: lesson.estimatedLevel,
  levelLabel: lesson.levelLabel,
  category: lesson.category,
  prerequisites: lesson.prerequisites,
  objectives: lesson.objectives,
  explanations: [lesson.understand.explanation],
  ruExplanations: [lesson.understand.ruExplanation],
  examples: lesson.exploreOptions.map((o) => o.exampleSentence),
  sceneVariants: Array.from(
    new Set([
      lesson.defaultScene.sceneId,
      ...lesson.exploreOptions.map((o) => o.scene.sceneId),
    ])
  ),
  exerciseTypes: Array.from(new Set(lesson.exercises.map((e) => e.type))),
  reviewTags: lesson.reviewTags,
  status: 'ready',
}));

const NEXT_CONTENT_QUEUE: CurriculumTopicMeta[] = [
  {
    id: 'say-tell',
    order: 13,
    title: 'Say vs. Tell',
    subtitle: 'Words you speak vs. telling a listener',
    estimatedLevel: 'A2',
    category: 'verbs-perspective',
    prerequisites: ['build-a-sentence', 'subject-pronouns'],
    objectives: [
      'Use "say" when focusing on the words ("say something to someone")',
      'Use "tell" when a listener object immediately follows ("tell someone something")',
    ],
    explanations: [
      'Say highlights the message ("The cat says hello"). Tell highlights informing a listener ("The cat tells its friend a secret").',
    ],
    ruExplanations: [
      'Say — сказать слова (без прямого адресата или через to); Tell — рассказать кому-то (сразу объект-человек/кот).',
    ],
    examples: ['The cat says hello to the bird.', 'The cat tells a friend the story.'],
    sceneVariants: ['two-cats-exchange', 'bird-perch'],
    exerciseTypes: ['choose-sentence', 'fill-gap', 'correct-error', 'typed-answer'],
    acceptedAnswers: ['The cat tells its friend a secret.', 'The cat says hello to its friend.'],
    feedback: 'Check whether a listener immediately follows the verb: "tell someone", not "say someone".',
    reviewTags: ['say-tell', 'reporting-verbs'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'learn-teach',
    order: 14,
    title: 'Learn vs. Teach',
    subtitle: 'Gaining skill vs. guiding someone else',
    estimatedLevel: 'A2',
    category: 'verbs-perspective',
    prerequisites: ['borrow-lend', 'bring-take'],
    objectives: [
      'Distinguish the learner ("learn") from the instructor ("teach")',
      'Avoid the common mistake "teach me vs. learn me"',
    ],
    explanations: [
      'A student learns a skill. A teacher teaches a student or shows how something works.',
    ],
    ruExplanations: [
      'Learn — учиться самому; Teach — учить кого-то другого.',
    ],
    examples: ['The kitten is learning English.', 'Professor Whiskers teaches the kitten.'],
    sceneVariants: ['classroom-lecture', 'two-cats-exchange'],
    exerciseTypes: ['choose-sentence', 'choose-scene', 'switch-compare', 'correct-error'],
    reviewTags: ['learn-teach', 'perspective-verbs'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'win-beat',
    order: 15,
    title: 'Win vs. Beat',
    subtitle: 'Winning a prize/game vs. beating an opponent',
    estimatedLevel: 'A2',
    category: 'verbs-perspective',
    prerequisites: ['build-a-sentence'],
    objectives: [
      'Use "win" with a prize, match, or competition',
      'Use "beat" with an opponent or rival team',
    ],
    explanations: [
      'You win a game, medal, or match. You beat another player or team.',
    ],
    ruExplanations: [
      'Win — выиграть приз или игру; Beat — победить конкретного соперника.',
    ],
    examples: ['The cat won the race.', 'The cat beat the blue team.'],
    sceneVariants: ['two-cats-exchange', 'fence'],
    exerciseTypes: ['choose-sentence', 'fill-gap', 'correct-error', 'typed-answer'],
    reviewTags: ['win-beat', 'verb-objects'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'do-make',
    order: 16,
    title: 'Do vs. Make',
    subtitle: 'Tasks and routines vs. creating outcomes',
    estimatedLevel: 'A2',
    category: 'fluency',
    prerequisites: ['build-a-sentence'],
    objectives: [
      'Pair "do" with tasks, chores, and homework',
      'Pair "make" with creating things, plans, and mistakes',
    ],
    explanations: [
      '"Do" focuses on completing a task or work ("do homework"); "make" focuses on producing something or reaching a result ("make a plan", "make a mistake").',
    ],
    ruExplanations: [
      'Do — выполнять дело/задание; Make — создавать результат, план или ошибку.',
    ],
    examples: ['The cat does its homework.', 'The cat makes a paper boat.'],
    sceneVariants: ['classroom-lecture', 'table-counter'],
    exerciseTypes: ['choose-sentence', 'fill-gap', 'correct-error', 'sentence-builder'],
    reviewTags: ['do-make', 'collocations'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'lose-miss',
    order: 17,
    title: 'Lose vs. Miss',
    subtitle: 'Misplacing an object vs. arriving too late',
    estimatedLevel: 'A2',
    category: 'vocabulary',
    prerequisites: ['look-for-find'],
    objectives: [
      'Use "lose" for objects, games, or paths',
      'Use "miss" for buses, classes, opportunities, or missing someone',
    ],
    explanations: [
      'You lose your toy or keys when you cannot find them. You miss the bus when you arrive after it leaves.',
    ],
    ruExplanations: [
      'Lose — потерять предмет или проиграть; Miss — опоздать на транспорт/встречу или скучать.',
    ],
    examples: ['The cat lost its toy fish.', 'The cat missed the morning bus.'],
    sceneVariants: ['toy-back', 'doorway'],
    exerciseTypes: ['choose-sentence', 'choose-scene', 'fill-gap', 'correct-error'],
    reviewTags: ['lose-miss', 'lexical-contrast'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'remember-remind',
    order: 18,
    title: 'Remember vs. Remind',
    subtitle: 'Recalling yourself vs. helping another recall',
    estimatedLevel: 'B1',
    category: 'verbs-perspective',
    prerequisites: ['say-tell', 'borrow-lend'],
    objectives: [
      'Use "remember" when memory stays inside your own mind',
      'Use "remind someone (to/about)" when an external person or prop triggers memory',
    ],
    explanations: [
      'You remember something on your own. Someone or a clock reminds you so you do not forget.',
    ],
    ruExplanations: [
      'Remember — помнить самому; Remind — напоминать кому-то.',
    ],
    examples: ['The cat remembers the fish bowl.', 'The alarm clock reminds the cat to leave.'],
    sceneVariants: ['calendar-clock', 'two-cats-exchange'],
    exerciseTypes: ['choose-sentence', 'switch-compare', 'correct-error', 'typed-answer'],
    reviewTags: ['remember-remind', 'perspective-verbs'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'rise-raise',
    order: 19,
    title: 'Rise vs. Raise',
    subtitle: 'Self-upward ascent vs. external lift applied to a target',
    estimatedLevel: 'B1',
    category: 'verbs-perspective',
    prerequisites: ['build-a-sentence', 'position-and-movement'],
    objectives: [
      'Use "rise" for self-powered upward ascent with zero external target',
      'Use "raise" when an actor applies upward lift force onto a target object',
    ],
    explanations: [
      'Warm steam rises upward on its own buoyancy (no target). The cat raises its paw or raises a box by applying external upward force onto that target.',
    ],
    ruExplanations: [
      'Rise — самостоятельный подъём вверх без объекта; Raise — приложение внешней подъёмной силы к конкретному объекту.',
    ],
    examples: ['The balloon rises above the table.', 'The cat raises its paw in class.'],
    sceneVariants: ['classroom-lecture', 'table-counter'],
    exerciseTypes: ['choose-sentence', 'fill-gap', 'correct-error', 'sentence-builder'],
    reviewTags: ['rise-raise', 'intransitive'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'look-phrasals',
    order: 20,
    title: 'Look Up At · Look Into · Look After',
    subtitle: 'How directional particles steer the gaze & focus beam',
    estimatedLevel: 'B1',
    category: 'phrasal-verbs',
    prerequisites: ['look-for-find', 'position-and-movement'],
    objectives: [
      'Aim gaze beams physically: "look up at" (upward ray locked on target) vs. "look into" (inward probe inside a container)',
      'Trace figurative vectors: "look up" (pull info up), "look after" (keep watch behind/over), and "look forward to" (gaze ahead)',
    ],
    explanations: [
      'Every "look" particle steers your sight beam in 3D space: "look up at" fires upward onto an elevated coordinate, "look into" probes across a boundary inside a container, "look after" guards safely, and "look forward to" leans sight ahead in anticipation.',
    ],
    ruExplanations: [
      'Каждая частица задаёт 3D-вектор взгляда: look up at — луч вверх точно на цель; look into — зонд внутрь контейнера; look after — присмотр и забота; look forward to — взгляд вперёд с предвкушением.',
    ],
    examples: [
      'The cat looks up at the bird.',
      'The cat looks into the open box.',
      'The cat looks up a word in a book.',
      'The cat looks after a tiny kitten.',
      'The cat looks forward to the weekend.',
    ],
    sceneVariants: ['bird-perch', 'classroom-lecture', 'two-cats-exchange'],
    exerciseTypes: ['choose-sentence', 'choose-scene', 'switch-compare', 'typed-answer'],
    reviewTags: ['phrasal-verbs', 'look-particles'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'simple-continuous-perfect',
    order: 21,
    title: 'Simple · Continuous · Perfect',
    subtitle: 'Routine, in-progress action, and reference-time link',
    estimatedLevel: 'B1',
    category: 'grammar',
    prerequisites: ['am-is-are', 'look-for-find'],
    objectives: [
      'Contrast habitual/completed facts (Simple) with ongoing scenes (Continuous)',
      'Understand Perfect as linking an earlier situation to a reference time (not only visible present results)',
    ],
    explanations: [
      'Simple frames habits or complete facts. Continuous zooms into an action happening around a moment. Perfect connects an earlier event or experience to the reference time ("The cat has visited three rooms today" or "has lived here since June").',
    ],
    ruExplanations: [
      'Simple — факт/привычка; Continuous — процесс в моменте; Perfect — связь более ранней ситуации с моментом отсчёта (не обязательно видимый физический след).',
    ],
    examples: [
      'The cat drinks milk every morning.',
      'The cat is drinking milk right now.',
      'The cat has already visited that room before.',
    ],
    sceneVariants: ['fish-meal', 'calendar-clock', 'box-place'],
    exerciseTypes: ['choose-sentence', 'switch-compare', 'fill-gap', 'typed-answer'],
    reviewTags: ['aspect-contrast', 'tenses'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'modal-verbs-nuance',
    order: 22,
    title: 'Modal Verbs in Context',
    subtitle: 'Possibility, necessity, permission, and advice',
    estimatedLevel: 'B1',
    category: 'grammar',
    prerequisites: ['build-a-sentence', 'am-is-are'],
    objectives: [
      'Express possibility (might/could/may), logical deduction (must/can’t), and obligation (must/have to/should)',
      'Judge strength from context instead of memorizing rigid percentage numbers',
    ],
    explanations: [
      'Modals express the speaker’s attitude—permission, advice, necessity, or how likely something seems given the clues in the scene. Context determines strength rather than fixed percentage charts.',
    ],
    ruExplanations: [
      'Модальные глаголы передают отношение говорящего (разрешение, совет, необходимость, вывод по уликам) и зависят от контекста, а не от фиксированных процентов вероятности.',
    ],
    examples: [
      'The bowl is empty, so the cat must be hungry.',
      'The cat might be behind the sofa.',
      'You can’t park by the door.',
    ],
    sceneVariants: ['fallen-bowl', 'sofa', 'doorway'],
    exerciseTypes: ['choose-sentence', 'fill-gap', 'switch-compare', 'typed-answer'],
    reviewTags: ['modals', 'deduction-obligation'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'word-parts-noun-suffixes',
    order: 23,
    title: 'Word Parts & Spatial Suffixes',
    subtitle: 'Unpack -ment, -tion, -ship, -ness, and directional prefixes',
    estimatedLevel: 'B2',
    category: 'vocabulary',
    prerequisites: ['bored-boring', 'too-enough'],
    objectives: [
      'See how suffixes pack actions and traits into -ment (concrete outcome), -tion (active process), -ship (relational bridge), and -ness (pure state in vacuum)',
      'Decode unfamiliar B2/C1 vocabulary by snapping apart prefix force + root core + suffix container',
    ],
    explanations: [
      'Suffixes pack roots physically: kindness (-ness pure quality in a vacuum), movement (-ment tangible footprint), celebration (-tion active mechanism), friendship (-ship relational force bridge).',
    ],
    ruExplanations: [
      'Суффиксы упаковывают корни физически: -ness — чистое свойство в вакууме; -ment — осязаемый результат; -tion — механизм процесса; -ship — мост связи.',
    ],
    examples: [
      'The kitten showed great curiosity.',
      'Her encouragement sparked true friendship.',
    ],
    sceneVariants: ['classroom-lecture', 'box-place'],
    exerciseTypes: ['choose-sentence', 'fill-gap', 'sentence-builder', 'typed-answer'],
    reviewTags: ['word-formation', 'noun-suffixes'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'b1-reported-indirect-questions',
    order: 24,
    title: 'Reported Speech & Indirect Questions',
    subtitle: 'Statement word order inside embedded questions (where the bowl was)',
    estimatedLevel: 'B1',
    category: 'sentence-structure',
    prerequisites: ['b1-passive-relative-clauses'],
    objectives: [
      'Keep subject-before-verb order inside embedded questions ("Could you tell me where the cat is?")',
      'Shift pronouns, place markers, and backshifted tenses cleanly in reported speech',
    ],
    explanations: [
      'Direct questions invert auxiliary + subject ("Where is the toy?"), whereas indirect/reported questions restore statement order ("She asked where the toy was").',
    ],
    ruExplanations: [
      'В косвенных вопросах после what/where/whether сохраняется прямой порядок слов (подлежащее + сказуемое), без инверсии do/did.',
    ],
    examples: [
      'Do you know where the mint box is?',
      'The kitten asked whether the door was open.',
    ],
    sceneVariants: ['two-cats-exchange', 'clause-bridge'],
    exerciseTypes: ['choose-sentence', 'correct-error', 'sentence-builder', 'typed-answer'],
    acceptedAnswers: ['Do you know where the mint box is?', 'She asked whether the door was open.'],
    feedback: 'Check the verb position: embedded questions stay "where the box is", not "where is the box".',
    reviewTags: ['reported-speech', 'indirect-questions', 'b1-complex-grammar'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'b2-causative-have-get',
    order: 25,
    title: 'Causative Have / Get Something Done',
    subtitle: 'Arranging an action vs. performing it yourself',
    estimatedLevel: 'B2',
    category: 'sentence-structure',
    prerequisites: ['b1-passive-relative-clauses', 'b2-participles-mixed-clauses'],
    objectives: [
      'Contrast doing a task yourself ("I painted the pedestal") with arranging it ("I had the pedestal painted")',
      'Use "have/get + object + past participle" accurately for services and unexpected events',
    ],
    explanations: [
      'Causative passive places the object between have/get and the past participle ("We had the latch repaired") to show someone else carried out the work.',
    ],
    ruExplanations: [
      'Каузатив have/get + объект + V3 показывает, что действие выполнил кто-то другой по просьбе/заказу подлежащего.',
    ],
    examples: [
      'The owner had the wooden perch painted mint green.',
      'The cat got its collar adjusted before winter.',
    ],
    sceneVariants: ['passive-stage', 'table-counter'],
    exerciseTypes: ['choose-sentence', 'switch-compare', 'fill-gap', 'sentence-builder'],
    acceptedAnswers: ['The owner had the perch painted.', 'We got the latch fixed.'],
    feedback: 'Put the object BEFORE the past participle: "had [object] [done]".',
    reviewTags: ['causative', 'passive-structure', 'b2-complex-grammar'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'c1-pied-piping-relatives',
    order: 26,
    title: 'Formal Prepositional Relatives (On Which · By Whom)',
    subtitle: 'Fronting prepositions cleanly in formal analytical clauses',
    estimatedLevel: 'C1',
    category: 'sentence-structure',
    prerequisites: ['b1-passive-relative-clauses', 'c1-inversion-concessive-syntax'],
    objectives: [
      'Contrast natural spoken stranded prepositions ("the shelf the cat sits on") with formal fronted prepositions ("the shelf on which the cat sits")',
      'Avoid using "that" or "who" immediately after a fronted preposition ("on whom", never "on who" or "on that")',
    ],
    explanations: [
      'When a preposition moves before the relative pronoun in formal prose, only "which" (for things) or "whom" (for people/agents) can follow it.',
    ],
    ruExplanations: [
      'В официальном стиле предлог можно вынести перед союзным словом, но после предлога ставятся только which или whom (никогда that или who).',
    ],
    examples: [
      'That is the high pedestal upon which the toy rested.',
      'Professor Whiskers is the mentor to whom the kitten turned for help.',
    ],
    sceneVariants: ['passive-stage', 'clause-bridge'],
    exerciseTypes: ['choose-sentence', 'correct-error', 'sentence-builder', 'typed-answer'],
    acceptedAnswers: ['the pedestal on which the toy rested', 'the mentor to whom the kitten turned'],
    feedback: 'Never write "on that" or "to who" after a preposition; use "on which" or "to whom".',
    reviewTags: ['prepositional-relatives', 'register-c1', 'c1-complex-grammar'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
  {
    id: 'c2-counterfactual-inversion-lest',
    order: 27,
    title: 'Extraposition, Right-Dislocation & Lest Clauses',
    subtitle: 'It strikes me as curious that… · lest it slip · Be that as it may',
    estimatedLevel: 'C2',
    category: 'fluency',
    prerequisites: ['c1-inversion-concessive-syntax', 'c2-correlatives-subjunctive-clauses'],
    objectives: [
      'Balance heavy subject clauses using anticipatory "it" extraposition ("It remains unclear whether...")',
      'Apply negative purpose safeguards ("lest") and literary inverted comparisons effortlessly',
    ],
    explanations: [
      'Long "that-" subjects feel top-heavy; C2 speakers delay them cleanly with anticipatory "it" extraposition and preserve bare subjunctive forms after "lest".',
    ],
    ruExplanations: [
      'Экстрапозиция с формальным it переносит тяжёлое придаточное в конец фразы, сохраняя лёгкость и баланс предложения на уровне C2.',
    ],
    examples: [
      'It struck everyone as odd that the bowl had moved silently.',
      'She checked the latch twice lest the playful kitten slip out.',
    ],
    sceneVariants: ['clause-bridge', 'doorway'],
    exerciseTypes: ['choose-sentence', 'switch-compare', 'correct-error', 'typed-answer'],
    acceptedAnswers: ['It struck everyone as odd that...', 'lest the kitten slip out'],
    feedback: 'Use anticipatory "It" to avoid front-heavy subjects and keep "lest" positive in form (no "not").',
    reviewTags: ['extraposition', 'c2-subjunctive', 'c2-complex-grammar'],
    status: 'coming-soon',
    queuePriority: 'next-content',
  },
];

// Generate structured A1–C2 roadmap topics across all levels
interface TopicBlueprint {
  slug: string;
  title: string;
  subtitle: string;
  level: CefrLevel;
  category: LessonCategory;
  scene: SceneId;
  altScenes?: SceneId[];
  example: string;
  objective: string;
  ruExplanation?: string;
}

const BLUEPRINTS: TopicBlueprint[] = [
  // A1 Foundations (orders 24..52)
  { slug: 'a-an-the', title: 'A · An · The (Intro)', subtitle: 'First mention vs. specific thing', level: 'A1', category: 'grammar', scene: 'box-place', example: 'I see a box. The box is mint.', objective: 'Choose a/an for new singular nouns and the for shared known items' },
  { slug: 'this-that-these-those', title: 'This · That · These · Those', subtitle: 'Near vs. far, singular vs. plural', level: 'A1', category: 'pronouns-verbs', scene: 'table-counter', example: 'This toy is here; that bowl is there.', objective: 'Point to nearby vs. distant objects cleanly' },
  { slug: 'plural-nouns', title: 'Regular & Irregular Plurals', subtitle: 'Cats, boxes, fish, and mice', level: 'A1', category: 'vocabulary', scene: 'fish-meal', example: 'Two cats share three boxes.', objective: 'Form regular -s/-es and high-frequency irregular plurals' },
  { slug: 'there-is-are', title: 'There is / There are', subtitle: 'Saying what exists in a place', level: 'A1', category: 'sentence-structure', scene: 'rug-chair', example: 'There is a rug under the chair.', objective: 'Introduce objects in a scene with there is / there are' },
  { slug: 'have-got-possession', title: 'Have / Have Got', subtitle: 'Showing ownership & features', level: 'A1', category: 'verbs-perspective', scene: 'toy-back', example: 'The cat has a mint toy.', objective: 'Describe possessions and appearance with have/has' },
  { slug: 'possessive-adjectives', title: 'My · Your · His · Her · Its · Their', subtitle: 'Who owns the toy?', level: 'A1', category: 'pronouns-verbs', scene: 'two-cats-exchange', example: 'That is its favorite bowl.', objective: 'Match possessive determiners to owners' },
  { slug: 'negatives-do-does', title: 'Don’t / Doesn’t Statements', subtitle: 'Everyday present negatives', level: 'A1', category: 'grammar', scene: 'fish-meal', example: 'The cat doesn’t eat lemons.', objective: 'Form third-person singular doesn’t + base verb accurately' },
  { slug: 'yes-no-questions-be', title: 'Questions with Am / Is / Are', subtitle: 'Inverting subject and be', level: 'A1', category: 'sentence-structure', scene: 'doorway', example: 'Is the cat at the door?', objective: 'Ask and answer yes/no questions with be' },
  { slug: 'yes-no-questions-do', title: 'Do / Does Questions', subtitle: 'Asking about routines and likes', level: 'A1', category: 'sentence-structure', scene: 'fish-meal', example: 'Does the cat like fish?', objective: 'Form Do/Does questions with base verbs' },
  { slug: 'wh-questions-basic', title: 'Who · What · Where · When', subtitle: 'Asking for specific details', level: 'A1', category: 'sentence-structure', scene: 'doorway', example: 'Where is the toy hiding?', objective: 'Place question words first before auxiliary + subject' },
  { slug: 'can-ability', title: 'Can / Can’t for Ability', subtitle: 'What the cat can do', level: 'A1', category: 'grammar', scene: 'fence', example: 'The cat can jump over the fence.', objective: 'Use can/can’t + base verb without -s' },
  { slug: 'imperatives', title: 'Polite Requests & Commands', subtitle: 'Open the door · Wait here', level: 'A1', category: 'sentence-structure', scene: 'requester-path', example: 'Please sit on the chair.', objective: 'Give gentle directions using base verbs and please' },
  { slug: 'object-pronouns', title: 'Me · You · Him · Her · It · Us · Them', subtitle: 'Receiving actions', level: 'A1', category: 'pronouns-verbs', scene: 'two-cats-exchange', example: 'Pass the toy to me.', objective: 'Use object pronouns after verbs and prepositions' },
  { slug: 'adverbs-of-frequency', title: 'Always · Usually · Sometimes · Never', subtitle: 'Word position in routines', level: 'A1', category: 'sentence-structure', scene: 'calendar-clock', example: 'The cat always naps at noon.', objective: 'Place frequency adverbs before main verbs and after be' },
  { slug: 'present-continuous-now', title: 'Present Continuous Right Now', subtitle: 'Actions happening at this moment', level: 'A1', category: 'grammar', scene: 'headphones-music', example: 'The cat is listening to music.', objective: 'Describe ongoing visible actions with be + -ing' },
  { slug: 'telling-the-time', title: 'Clock Times & Daily Schedule', subtitle: 'O’clock, half past, quarter to', level: 'A1', category: 'vocabulary', scene: 'calendar-clock', example: 'Breakfast starts at half past seven.', objective: 'Read and express common clock expressions' },
  { slug: 'numbers-dates-seasons', title: 'Ordinals, Dates & Seasons', subtitle: 'On 5 June · in summer', level: 'A1', category: 'vocabulary', scene: 'calendar-clock', example: 'My birthday is on the fifth of June.', objective: 'Combine ordinal numbers and prepositions naturally' },
  { slug: 'family-friends-vocab', title: 'People, Pets & Daily Introductions', subtitle: 'Names, ages, and relationships', level: 'A1', category: 'vocabulary', scene: 'two-cats-exchange', example: 'Meet my neighbor’s two kittens.', objective: 'Introduce friends and family clearly' },
  { slug: 'rooms-furniture', title: 'Rooms & Everyday Furniture', subtitle: 'Rug, sofa, table, shelf, doorway', level: 'A1', category: 'vocabulary', scene: 'rug-chair', example: 'The soft rug sits near the sofa.', objective: 'Name household objects used in spatial scenes' },
  { slug: 'food-drink-countable', title: 'Some / Any with Food & Bowls', subtitle: 'Countable & uncountable basics', level: 'A1', category: 'grammar', scene: 'fish-meal', example: 'Is there any milk in the bowl?', objective: 'Use some in offers/positives and any in questions/negatives' },
  { slug: 'like-love-hate-ing', title: 'Like / Love / Hate + -ing', subtitle: 'Talking about preferences', level: 'A1', category: 'fluency', scene: 'headphones-music', example: 'The cat loves chasing paper balls.', objective: 'Pair preference verbs with -ing activities' },
  { slug: 'conjunctions-and-but-so', title: 'And · But · Because · So', subtitle: 'Connecting short ideas', level: 'A1', category: 'sentence-structure', scene: 'tiny-vs-fit-box', example: 'The box is small, so the cat waits.', objective: 'Join two simple clauses smoothly' },
  { slug: 'in-front-behind-between', title: 'In Front Of · Behind · Between', subtitle: 'Three-way spatial relations', level: 'A1', category: 'prepositions', scene: 'sofa', example: 'The cat hides behind the sofa.', objective: 'Place landmarks accurately in relative 3D space' },
  { slug: 'past-simple-was-were', title: 'Was / Were in the Past', subtitle: 'Yesterday’s locations & moods', level: 'A1', category: 'grammar', scene: 'box-place', example: 'Yesterday the cat was in the box.', objective: 'Choose was vs. were for past states' },
  { slug: 'past-simple-regular', title: 'Past Simple Regular (-ed)', subtitle: 'Jumped, walked, played, waited', level: 'A1', category: 'grammar', scene: 'fence', example: 'The cat jumped over the fence.', objective: 'Narrate simple finished events with -ed' },
  { slug: 'past-simple-irregular', title: 'Common Irregular Past Verbs', subtitle: 'Went, saw, ate, found, took', level: 'A1', category: 'grammar', scene: 'toy-back', example: 'The cat found its toy fish.', objective: 'Use top 20 irregular verbs in short stories' },
  { slug: 'going-to-plans', title: 'Be Going To for Plans', subtitle: 'Next week’s cat adventures', level: 'A1', category: 'grammar', scene: 'calendar-clock', example: 'We are going to visit the park on Monday.', objective: 'State clear intentions with going to' },
  { slug: 'adjective-order-basic', title: 'Describing Size & Color', subtitle: 'A small mint box', level: 'A1', category: 'vocabulary', scene: 'tiny-vs-fit-box', example: 'It is a small mint box.', objective: 'Place size adjectives before color adjectives' },
  { slug: 'shopping-prices', title: 'How Much / How Many', subtitle: 'Asking quantities & prices', level: 'A1', category: 'fluency', scene: 'two-cats-exchange', example: 'How many bowls are on the counter?', objective: 'Distinguish countable how many vs. uncountable how much' },
  { slug: 'weather-expressions', title: 'Weather & Dressing Properly', subtitle: 'Sunny, rainy, windy, coat on', level: 'A1', category: 'vocabulary', scene: 'doorway', example: 'It is raining outside the door.', objective: 'Use "It is + weather adjective" cleanly' },

  // A2 Consolidation (orders 54..96)
  { slug: 'comparatives-er-more', title: 'Comparatives (-er / more)', subtitle: 'Comparing two boxes or rooms', level: 'A2', category: 'grammar', scene: 'tiny-vs-fit-box', example: 'This green box is bigger than the small one.', objective: 'Form short (-er) and long (more) comparisons' },
  { slug: 'superlatives-est-most', title: 'Superlatives (-est / most)', subtitle: 'The coziest spot in the house', level: 'A2', category: 'grammar', scene: 'sofa', example: 'The sofa is the softest place in the room.', objective: 'Identify extremes with the + -est / most' },
  { slug: 'as-as-comparisons', title: 'As ... As & Not As ... As', subtitle: 'Equal vs. unequal qualities', level: 'A2', category: 'grammar', scene: 'tiny-vs-fit-box', example: 'This box isn’t as wide as the table.', objective: 'Compare things fairly using as + adjective + as' },
  { slug: 'much-many-lot-few-little', title: 'A Lot Of · A Few · A Little', subtitle: 'Quantifiers in daily life', level: 'A2', category: 'grammar', scene: 'fish-meal', example: 'There is only a little water left.', objective: 'Match a few/a little to countable/uncountable nouns' },
  { slug: 'someone-anyone-no-one', title: 'Someone · Anyone · Everyone · Nothing', subtitle: 'Indefinite pronouns', level: 'A2', category: 'pronouns-verbs', scene: 'doorway', example: 'Someone is knocking at the door.', objective: 'Select compound pronouns accurately without double negatives' },
  { slug: 'past-continuous-while', title: 'Past Continuous vs. Past Simple', subtitle: 'When the bowl fell while sleeping', level: 'A2', category: 'grammar', scene: 'fallen-bowl', example: 'The cat was sleeping when the bowl fell.', objective: 'Show an interrupted background action cleanly' },
  { slug: 'present-perfect-ever-never', title: 'Have You Ever...? (Experience)', subtitle: 'Life experiences without a date', level: 'A2', category: 'grammar', scene: 'tunnel-path', example: 'Have you ever run through a tunnel?', objective: 'Ask about general experience with ever/never' },
  { slug: 'present-perfect-just-already-yet', title: 'Just · Already · Yet', subtitle: 'Recent actions & expectations', level: 'A2', category: 'grammar', scene: 'toy-back', example: 'The cat has already found its toy.', objective: 'Place just, already, and yet in natural positions' },
  { slug: 'for-since-duration', title: 'For vs. Since', subtitle: 'Length of time vs. starting point', level: 'A2', category: 'prepositions', scene: 'calendar-clock', example: 'The cat has waited since eight o’clock.', objective: 'Choose for + duration vs. since + starting point' },
  { slug: 'will-spontaneous-decisions', title: 'Will for Offers & Quick Decisions', subtitle: 'I’ll open the door!', level: 'A2', category: 'fluency', scene: 'doorway', example: 'I’ll carry that box for you.', objective: 'Offer help naturally on the spot with I’ll' },
  { slug: 'will-vs-going-to', title: 'Will vs. Going To', subtitle: 'Predictions, plans, and instant choices', level: 'A2', category: 'grammar', scene: 'calendar-clock', example: 'She’s going to study tomorrow; wait—I’ll join too.', objective: 'Contrast prior plans with spontaneous decisions' },
  { slug: 'first-conditional', title: 'First Conditional (If + Present)', subtitle: 'Real future causes & results', level: 'A2', category: 'grammar', scene: 'bird-perch', example: 'If you whisper, the bird will stay.', objective: 'Avoid putting will inside the if-clause' },
  { slug: 'should-must-have-to', title: 'Should · Have To · Don’t Have To', subtitle: 'Advice vs. necessity vs. no need', level: 'A2', category: 'grammar', scene: 'classroom-lecture', example: 'You don’t have to finish every book today.', objective: 'Distinguish "don’t have to" from "mustn’t"' },
  { slug: 'adverbs-manner', title: 'Adjectives vs. Adverbs (-ly)', subtitle: 'Quiet cat vs. walks quietly', level: 'A2', category: 'vocabulary', scene: 'bird-perch', example: 'The cat moves quietly past the bird.', objective: 'Distinguish noun modifiers from verb modifiers' },
  { slug: 'go-come-direction', title: 'Come vs. Go', subtitle: 'Moving toward vs. away from listener', level: 'A2', category: 'verbs-perspective', scene: 'requester-path', example: 'Come here to the table, then go to the door.', objective: 'Align motion direction with speaker perspective' },
  { slug: 'put-on-take-off', title: 'Put On · Take Off · Try On', subtitle: 'Clothing & accessories', level: 'A2', category: 'phrasal-verbs', scene: 'headphones-music', example: 'Put on your headphones before playing music.', objective: 'Separate phrasal verbs naturally with short objects' },
  { slug: 'turn-on-turn-off', title: 'Turn On · Turn Off · Turn Down', subtitle: 'Devices, lamps, and sound', level: 'A2', category: 'phrasal-verbs', scene: 'headphones-music', example: 'Turn down the music—it’s too loud.', objective: 'Control everyday devices using common phrasal verbs' },
  { slug: 'wake-up-get-up', title: 'Wake Up · Get Up · Lie Down', subtitle: 'Daily routines in motion', level: 'A2', category: 'phrasal-verbs', scene: 'rug-chair', example: 'The cat wakes up at seven and gets up quickly.', objective: 'Narrate morning and evening routines fluently' },
  { slug: 'verb-to-infinitive-vs-ing', title: 'Want To Do vs. Enjoy Doing', subtitle: 'Verb patterns Part 1', level: 'A2', category: 'grammar', scene: 'headphones-music', example: 'The cat enjoys listening to soft tunes.', objective: 'Select to-infinitive vs. -ing after top 15 everyday verbs' },
  { slug: 'reflexive-pronouns', title: 'Myself · Yourself · Itself', subtitle: 'Same subject and object', level: 'A2', category: 'pronouns-verbs', scene: 'toy-back', example: 'The cat entertained itself with a ribbon.', objective: 'Use reflexive pronouns naturally without overusing them' },
  { slug: 'everybody-one-ones', title: 'One / Ones Substitution', subtitle: 'Avoiding repeating nouns', level: 'A2', category: 'pronouns-verbs', scene: 'tiny-vs-fit-box', example: 'Not the tiny box—pick the bigger one.', objective: 'Replace repeated countable nouns smoothly' },
  { slug: 'directions-town', title: 'Around Town & Directions', subtitle: 'Turn left, cross the street, past the shop', level: 'A2', category: 'prepositions', scene: 'tunnel-path', example: 'Walk past the bus stop and turn right.', objective: 'Guide someone clearly using prepositions of movement' },
  { slug: 'wait-hope-expect', title: 'Wait For · Hope · Expect', subtitle: 'Time vs. wish vs. prediction', level: 'A2', category: 'vocabulary', scene: 'doorway', example: 'The cat is waiting for a friend at the door.', objective: 'Avoid translating "wait" without "for" before an object' },
  { slug: 'fun-vs-funny', title: 'Fun vs. Funny', subtitle: 'Enjoyable vs. makes you laugh', level: 'A2', category: 'vocabulary', scene: 'headphones-music', example: 'The game was fun, and the cat’s jump was funny.', objective: 'Keep enjoyable experiences distinct from humorous things' },
  { slug: 'good-at-interested-in', title: 'Adjective + Preposition Pairs', subtitle: 'Good at, afraid of, interested in', level: 'A2', category: 'prepositions', scene: 'classroom-lecture', example: 'She is good at solving puzzles.', objective: 'Use -ing verb forms after adjective + preposition pairs' },
  { slug: 'polite-requests-could-would', title: 'Could You...? / Would You Mind...?', subtitle: 'Sounding polite in requests', level: 'A2', category: 'fluency', scene: 'two-cats-exchange', example: 'Could you lend me a pencil for a minute?', objective: 'Soften requests for real conversations' },
  { slug: 'so-neither-agreement', title: 'So Do I / Neither Do I', subtitle: 'Short natural agreement', level: 'A2', category: 'fluency', scene: 'two-cats-exchange', example: 'I love quiet mornings. — So do I!', objective: 'Agree briefly in positive and negative statements' },
  { slug: 'question-tags-intro', title: 'Basic Question Tags', subtitle: 'It’s warm today, isn’t it?', level: 'A2', category: 'fluency', scene: 'two-cats-exchange', example: 'The cat is sleepy, isn’t it?', objective: 'Check confirmation with matching auxiliary tags' },
  { slug: 'feel-look-sound-seem', title: 'Linking Verbs + Adjectives', subtitle: 'Look tired · sound great · seem calm', level: 'A2', category: 'perception', scene: 'bird-perch', example: 'The music sounds peaceful.', objective: 'Use adjectives rather than -ly adverbs after sensory linking verbs' },
  { slug: 'both-either-neither', title: 'Both · Either · Neither', subtitle: 'Talking about two choices', level: 'A2', category: 'grammar', scene: 'tiny-vs-fit-box', example: 'Neither box fits on the narrow shelf.', objective: 'Compare pairs cleanly with singular/plural verb agreement' },

  // B1 Intermediate Fluency (orders 84..135)
  { slug: 'used-to-habits', title: 'Used To & Would (Past Habits)', subtitle: 'Routines that changed', level: 'B1', category: 'grammar', scene: 'rug-chair', example: 'The cat used to sleep in that tiny basket.', objective: 'Contrast past discontinued habits with present life' },
  { slug: 'be-used-to-get-used-to', title: 'Be Used To / Get Used To + -ing', subtitle: 'Becoming comfortable with something', level: 'B1', category: 'fluency', scene: 'headphones-music', example: 'The cat soon got used to wearing headphones.', objective: 'Avoid confusing "used to do" with "be used to doing"' },
  { slug: 'present-perfect-continuous', title: 'Present Perfect Continuous', subtitle: 'How long an activity has been happening', level: 'B1', category: 'grammar', scene: 'toy-back', example: 'The cat has been searching under the sofa for ten minutes.', objective: 'Emphasize ongoing duration leading up to now' },
  { slug: 'past-perfect-sequence', title: 'Past Perfect (Earlier Past)', subtitle: 'Ordering two past events clearly', level: 'B1', category: 'grammar', scene: 'fish-meal', example: 'When the cat arrived, someone had already filled the bowl.', objective: 'Use had + past participle for the earlier background action' },
  { slug: 'defining-relative-clauses', title: 'Who · Which · That · Where', subtitle: 'Defining relative clauses', level: 'B1', category: 'sentence-structure', scene: 'box-place', example: 'That is the box that the cat prefers.', objective: 'Join sentences neatly without extra pronouns ("that I found it")' },
  { slug: 'non-defining-relative-clauses', title: 'Extra-Information Relative Clauses', subtitle: 'Adding background detail with commas', level: 'B1', category: 'sentence-structure', scene: 'classroom-lecture', example: 'Professor Whiskers, who wears glasses, paused the slide.', objective: 'Use commas and which/who rather than that for extra details' },
  { slug: 'passive-voice-present-past', title: 'Passive Voice (Is Made / Was Found)', subtitle: 'When the receiver is the focus', level: 'B1', category: 'sentence-structure', scene: 'toy-back', example: 'The lost toy was found behind the chair.', objective: 'Shift focus from doer to object cleanly' },
  { slug: 'second-conditional', title: 'Second Conditional (Hypothetical)', subtitle: 'If the cat could fly...', level: 'B1', category: 'grammar', scene: 'bird-perch', example: 'If the cat had wings, it would visit the clouds.', objective: 'Imagine unreal present/future scenarios naturally' },
  { slug: 'reported-speech-statements', title: 'Reported Speech Basics', subtitle: 'He said he was hungry', level: 'B1', category: 'verbs-perspective', scene: 'two-cats-exchange', example: 'The kitten said that it was tired.', objective: 'Shift pronouns and backshift tenses logically when needed' },
  { slug: 'reported-questions-requests', title: 'Reported Questions & Requests', subtitle: 'She asked where the box was', level: 'B1', category: 'verbs-perspective', scene: 'two-cats-exchange', example: 'She asked whether the seat was free.', objective: 'Keep statement word order inside indirect questions' },
  { slug: 'indirect-questions-polite', title: 'Do You Know Where...? / Could You Tell Me...', subtitle: 'Polite embedded questions', level: 'B1', category: 'fluency', scene: 'doorway', example: 'Could you tell me when the library opens?', objective: 'Avoid subject-verb inversion in indirect questions' },
  { slug: 'gerunds-as-subjects', title: 'Verb + -ing as Subject', subtitle: 'Listening carefully helps!', level: 'B1', category: 'sentence-structure', scene: 'headphones-music', example: 'Reading short stories builds intuition.', objective: 'Start sentences smoothly with gerund phrases' },
  { slug: 'remember-stop-try-patterns', title: 'Stop Doing vs. Stop To Do', subtitle: 'Meaning changes with -ing vs. to', level: 'B1', category: 'grammar', scene: 'stairs', example: 'The cat stopped climbing to rest on a step.', objective: 'Contrast try/stop/remember + -ing vs. to-infinitive' },
  { slug: 'make-let-allow', title: 'Make · Let · Allow', subtitle: 'Permission vs. obligation structures', level: 'B1', category: 'verbs-perspective', scene: 'doorway', example: 'They let the cat nap near the window.', objective: 'Use bare infinitive after let/make and to-infinitive after allow' },
  { slug: 'have-something-done', title: 'Have / Get Something Done', subtitle: 'Arranging a service', level: 'B1', category: 'sentence-structure', scene: 'table-counter', example: 'We had the table painted mint green.', objective: 'Express services done for you cleanly' },
  { slug: 'so-such-contrast', title: 'So + Adj vs. Such + Noun Phrase', subtitle: 'Adding natural emphasis', level: 'B1', category: 'grammar', scene: 'tiny-vs-fit-box', example: 'It was such a small box that nobody noticed it.', objective: 'Pair so with adjectives/adverbs and such with noun phrases' },
  { slug: 'despite-although-however', title: 'Although · Even Though · Despite · In Spite Of', subtitle: 'Contrast connectors & grammar', level: 'B1', category: 'sentence-structure', scene: 'fence', example: 'Despite the rain, the cat crossed the yard.', objective: 'Use clause after although vs. noun/-ing after despite' },
  { slug: 'in-case-vs-if', title: 'In Case vs. If', subtitle: 'Preparing ahead vs. waiting for condition', level: 'B1', category: 'grammar', scene: 'doorway', example: 'Take an umbrella in case it rains.', objective: 'Distinguish precautionary actions from conditional triggers' },
  { slug: 'lend-borrow-owe-pay', title: 'Money & Exchange Verbs', subtitle: 'Lend, borrow, owe, afford, charge', level: 'B1', category: 'vocabulary', scene: 'two-cats-exchange', example: 'Can I borrow your notebook until Friday?', objective: 'Use prepositions accurately with exchange verbs' },
  { slug: 'bring-take-fetch-carry', title: 'Bring · Take · Fetch · Carry', subtitle: 'Four nuanced transport verbs', level: 'B1', category: 'verbs-perspective', scene: 'requester-path', example: 'Wait here—I’ll fetch your scarf from the hall.', objective: 'Pick the exact verb for direction, round-trip, or holding' },
  { slug: 'see-watch-notice-stare', title: 'Ways of Looking & Seeing', subtitle: 'Glance, stare, watch, notice, spot', level: 'B1', category: 'perception', scene: 'bird-perch', example: 'The cat spotted a tiny bird on the branch.', objective: 'Match attention span and emotion to precise perception verbs' },
  { slug: 'hear-overhear-eavesdrop', title: 'Ways of Hearing & Listening', subtitle: 'Catch, hear, overhear, tune in', level: 'B1', category: 'perception', scene: 'headphones-music', example: 'I accidentally overheard their plan.', objective: 'Express accidental vs. deliberate listening precisely' },
  { slug: 'feel-touch-hold-grab', title: 'Touch & Handling Verbs', subtitle: 'Hold, grab, tap, drop, pick up', level: 'B1', category: 'vocabulary', scene: 'fallen-bowl', example: 'Don’t drop the ceramic bowl!', objective: 'Describe physical interactions with clear verbs' },
  { slug: 'phrasal-run-out-of', title: 'Run Out Of · Give Up · Put Off', subtitle: 'Essential B1 three-word & separable phrasals', level: 'B1', category: 'phrasal-verbs', scene: 'fish-meal', example: 'We’ve run out of milk—time to shop.', objective: 'Recognize multi-word verbs in conversation' },
  { slug: 'phrasal-carry-on-give-in', title: 'Carry On · Figure Out · Sort Out', subtitle: 'Problem-solving phrasal verbs', level: 'B1', category: 'phrasal-verbs', scene: 'toy-back', example: 'Let’s figure out where the ribbon went.', objective: 'Replace stiff phrasing with natural spoken phrasals' },
  { slug: 'phrasal-get-along-fall-out', title: 'Get Along · Catch Up · Hang Out', subtitle: 'Friendship & social phrasals', level: 'B1', category: 'phrasal-verbs', scene: 'two-cats-exchange', example: 'The two neighbors get along really well.', objective: 'Talk comfortably about social relationships' },
  { slug: 'ed-ing-adjectives-expanded', title: '-ed vs. -ing Beyond Bored/Boring', subtitle: 'Confused/confusing, amazed/amazing, tired/tiring', level: 'B1', category: 'grammar', scene: 'classroom-lecture', example: 'The puzzle was confusing, so the cat looked confused.', objective: 'Apply -ed/-ing contrasts across 12 common emotion pairs' },
  { slug: 'extreme-adjectives-modifiers', title: 'Very Tired vs. Absolutely Exhausted', subtitle: 'Gradable vs. extreme adjectives', level: 'B1', category: 'vocabulary', scene: 'rug-chair', example: 'After climbing five flights of stairs, he was completely exhausted.', objective: 'Pair very/really vs. absolutely/completely naturally' },
  { slug: 'prepositions-of-place-metaphorical', title: 'At Work · On Time · In Time · On Purpose', subtitle: 'Fixed prepositional phrases', level: 'B1', category: 'prepositions', scene: 'calendar-clock', example: 'The train arrived on time, just in time for tea.', objective: 'Distinguish on time (punctual) vs. in time (not too late)' },
  { slug: 'by-until-during-while', title: 'By · Until · During · While', subtitle: 'Deadlines vs. stretches of time', level: 'B1', category: 'prepositions', scene: 'calendar-clock', example: 'Finish the note by noon; I’ll wait until eleven.', objective: 'Choose deadline (by) vs. continuation (until)' },
  { slug: 'whose-whom-where-relatives', title: 'Whose · Where · When in Relative Clauses', subtitle: 'Showing possession, place & time inside noun clauses', level: 'B1', category: 'sentence-structure', scene: 'passive-stage', altScenes: ['box-place'], example: 'The kitten whose bowl tipped waited near the shelf.', objective: 'Connect possession and places cleanly without repeating pronouns', ruExplanation: 'Whose указывает на принадлежность («чей»), where — на место внутри придаточного.' },
  { slug: 'passive-by-agent-vs-with', title: 'Passive Agent (By) vs. Instrument (With)', subtitle: 'Was opened by the cat vs. was propped with a book', level: 'B1', category: 'grammar', scene: 'passive-stage', example: 'The latch was nudged open by the cat with a wooden spoon.', objective: 'Separate the doer (by) from the tool used (with)', ruExplanation: 'By — кем выполнено действие; with — каким инструментом или материалом.' },
  { slug: 'zero-first-second-conditional-map', title: 'Zero · First · Second Conditional Map', subtitle: 'Facts vs. likely plans vs. imagined scenes', level: 'B1', category: 'grammar', scene: 'clause-bridge', example: 'If you tap the bowl, the cat runs over; if it flew, it would perch high.', objective: 'Select the exact verb pair for truth, plan, or fantasy', ruExplanation: 'Zero — закономерность; 1st — реальное будущее; 2nd — воображаемое условие.' },

  // B2 Upper-Intermediate Precision & Complex Grammar
  { slug: 'future-continuous-perfect', title: 'Future Continuous & Future Perfect', subtitle: 'Will be doing vs. will have done', level: 'B2', category: 'grammar', scene: 'calendar-clock', example: 'By eight o’clock, the cat will have finished dinner.', objective: 'Frame future actions in progress vs. completed by a deadline' },
  { slug: 'third-conditional', title: 'Third Conditional (Past Regrets)', subtitle: 'If the cat had checked behind itself...', level: 'B2', category: 'grammar', scene: 'toy-back', altScenes: ['clause-bridge'], example: 'If it had looked in the mirror, it would have seen the fish.', objective: 'Discuss imaginary past outcomes accurately' },
  { slug: 'mixed-conditionals', title: 'Mixed Conditionals', subtitle: 'Past choice affecting present reality', level: 'B2', category: 'grammar', scene: 'clause-bridge', altScenes: ['fallen-bowl'], example: 'If I hadn’t dropped the bowl, the floor would be dry now.', objective: 'Blend past causes with present consequences naturally' },
  { slug: 'wish-if-only', title: 'Wish & If Only', subtitle: 'Present wishes, past regrets, and annoyance', level: 'B2', category: 'grammar', scene: 'bird-perch', example: 'I wish the window opened wider.', objective: 'Choose wish + past simple, past perfect, or would cleanly' },
  { slug: 'modals-of-past-deduction', title: 'Must Have · Can’t Have · Might Have', subtitle: 'Explaining clues after the fact', level: 'B2', category: 'grammar', scene: 'fallen-bowl', example: 'Someone must have bumped the table earlier.', objective: 'Infer past events from present clues without rigid percentage myths' },
  { slug: 'should-have-neednt-have', title: 'Should Have Done vs. Needn’t Have Done', subtitle: 'Hindsight & unnecessary actions', level: 'B2', category: 'fluency', scene: 'tiny-vs-fit-box', example: 'You needn’t have brought two boxes—one fits!', objective: 'Critique past choices tactfully' },
  { slug: 'passive-reporting-structures', title: 'It Is Believed That / Is Known To', subtitle: 'Objective academic & news tone', level: 'B2', category: 'sentence-structure', scene: 'passive-stage', altScenes: ['classroom-lecture'], example: 'Cats are known to hear very high frequencies.', objective: 'Report general consensus cleanly' },
  { slug: 'participle-clauses', title: 'Participle Clauses (-ing / -ed)', subtitle: 'Compact storytelling sentences', level: 'B2', category: 'sentence-structure', scene: 'bird-perch', altScenes: ['clause-bridge'], example: 'Sitting quietly by the window, the cat watched the sparrow.', objective: 'Keep subject alignment clear to avoid dangling participles' },
  { slug: 'cleft-sentences-it-what', title: 'Cleft Sentences (It was... / What I need...)', subtitle: 'Highlighting key focus', level: 'B2', category: 'sentence-structure', scene: 'passive-stage', altScenes: ['two-cats-exchange'], example: 'What the cat actually wanted was a quiet nap.', objective: 'Shift emphasis cleanly in spoken arguments' },
  { slug: 'prefer-would-rather', title: 'Prefer · Would Rather · Had Better', subtitle: 'Nuanced preferences & strong warnings', level: 'B2', category: 'fluency', scene: 'rug-chair', example: 'We’d rather stay inside while it rains.', objective: 'Master tense shifts after "would rather someone did"' },
  { slug: 'verb-complementation-nuances', title: 'Advise · Suggest · Recommend Patterns', subtitle: 'Avoid "suggest me to go"', level: 'B2', category: 'verbs-perspective', scene: 'two-cats-exchange', example: 'She suggested taking the shortcut through the garden.', objective: 'Replace non-standard infinitive errors after suggest/recommend' },
  { slug: 'phrasal-verbs-separable-rules', title: 'Separable vs. Inseparable Phrasal Verbs', subtitle: 'Put it off vs. look after it', level: 'B2', category: 'phrasal-verbs', scene: 'toy-back', example: 'Pick it up vs. look for it.', objective: 'Place object pronouns accurately in the middle or at the end' },
  { slug: 'come-across-turn-out', title: 'Come Across · Turn Out · End Up', subtitle: 'Unexpected discoveries & outcomes', level: 'B2', category: 'phrasal-verbs', scene: 'toy-back', example: 'The missing scarf turned up behind the chair.', objective: 'Tell engaging stories with natural outcome verbs' },
  { slug: 'bring-up-bring-about-bring-back', title: 'Phrasals with Bring & Take', subtitle: 'Bring up a topic vs. take after someone', level: 'B2', category: 'phrasal-verbs', scene: 'classroom-lecture', example: 'Someone brought up an interesting question.', objective: 'Differentiate figurative phrasal clusters' },
  { slug: 'give-away-give-in-give-off', title: 'Phrasals with Give, Keep & Put', subtitle: 'Give away, keep up with, put up with', level: 'B2', category: 'phrasal-verbs', scene: 'headphones-music', example: 'It’s hard to put up with loud noise.', objective: 'Use three-word phrasal verbs fluently' },
  { slug: 'collocations-verb-noun-b2', title: 'High-Value Verb–Noun Collocations', subtitle: 'Draw a conclusion, meet a deadline, raise a point', level: 'B2', category: 'fluency', scene: 'classroom-lecture', example: 'Let’s draw a clear conclusion from the chart.', objective: 'Sound natural in presentations and essays' },
  { slug: 'adverb-collocations', title: 'Strong Adverb–Adjective Pairs', subtitle: 'Deeply concerned, bitterly cold, highly likely', level: 'B2', category: 'vocabulary', scene: 'doorway', example: 'It is highly likely to clear up before noon.', objective: 'Select natural intensifiers beyond "very"' },
  { slug: 'prefixes-negative-nuance', title: 'Prefixes: Un- · In- · Dis- · Mis- · Over-', subtitle: 'Contrast misread vs. reread, overcook vs. undercook', level: 'B2', category: 'vocabulary', scene: 'classroom-lecture', example: 'I misread the clock and arrived early.', objective: 'Infer nuanced meanings from prefixes' },
  { slug: 'verb-adjective-suffixes', title: 'Adjective & Verb Suffixes (-able, -ful, -less, -ize, -ify)', subtitle: 'Word family flexibility', level: 'B2', category: 'vocabulary', scene: 'classroom-lecture', example: 'Clarify the rule to make it memorable.', objective: 'Transform roots smoothly across parts of speech' },
  { slug: 'discourse-markers-spoken', title: 'Spoken Discourse Markers', subtitle: 'Actually, by the way, mind you, on the other hand', level: 'B2', category: 'fluency', scene: 'two-cats-exchange', example: 'Actually, I meant the green box on the left.', objective: 'Manage turns, corrections, and topic shifts smoothly' },
  { slug: 'hedging-softening', title: 'Hedging & Diplomatic Tone', subtitle: 'Tend to, seem to, a bit, to some extent', level: 'B2', category: 'fluency', scene: 'two-cats-exchange', example: 'The schedule seems slightly tight for Monday.', objective: 'Soften claims politely in discussions' },
  { slug: 'articles-abstract-institutions', title: 'Zero Article vs. The (School, Hospital, Nature)', subtitle: 'Institutional function vs. physical building', level: 'B2', category: 'grammar', scene: 'classroom-lecture', example: 'He goes to school at eight; his friend waited outside the school.', objective: 'Understand why "at school" drops "the"' },
  { slug: 'linking-reason-purpose', title: 'So That · In Order To · Provided That', subtitle: 'Expressing purpose & strict conditions', level: 'B2', category: 'sentence-structure', scene: 'clause-bridge', altScenes: ['stairs'], example: 'Move quietly so that nobody wakes up.', objective: 'Express clear intentions and conditions' },
  { slug: 'contrast-conjunctions-b2', title: 'Whereas · While · Nonetheless · On the Contrary', subtitle: 'Balanced comparison & rebuttal', level: 'B2', category: 'fluency', scene: 'tiny-vs-fit-box', example: 'One box is cramped, whereas the other gives plenty of room.', objective: 'Distinguish "on the other hand" from "on the contrary"' },
  { slug: 'b2-continuous-passive-perfect-infinitive', title: 'Passive Continuous & Perfect Infinitives', subtitle: 'Is being painted · seems to have left', level: 'B2', category: 'grammar', scene: 'passive-stage', example: 'The box is being measured now; the cat seems to have chosen the soft cushion.', objective: 'Express ongoing passive actions and earlier inferred states cleanly', ruExplanation: 'is being done показывает пассивный процесс сейчас; to have done — более раннее действие после seem/appear.' },

  // C1 Advanced Nuance, Inversion & Complex Syntax
  { slug: 'negative-inversion', title: 'Negative & Restrictive Inversion', subtitle: 'Not only did..., Rarely have..., Little did...', level: 'C1', category: 'sentence-structure', scene: 'clause-bridge', altScenes: ['toy-back'], example: 'Little did the cat know the fish was on its back.', objective: 'Use subject–auxiliary inversion for dramatic emphasis' },
  { slug: 'fronting-topicalization', title: 'Fronting & Focus Shifts', subtitle: 'Quietly into the room crept the cat', level: 'C1', category: 'sentence-structure', scene: 'doorway', altScenes: ['clause-bridge'], example: 'Right beside the doorway stood the empty bowl.', objective: 'Vary sentence openings cleanly for narrative flow' },
  { slug: 'ellipsis-substitution', title: 'Ellipsis & Auxiliaries (So, Too, Do)', subtitle: 'Leaving out understood words gracefully', level: 'C1', category: 'fluency', scene: 'two-cats-exchange', example: 'She wanted to go, though she didn’t have to.', objective: 'Avoid clumsy repetition in dialogue and prose' },
  { slug: 'subjunctive-formal', title: 'Mandative Subjunctive & Formulaic Forms', subtitle: 'It is essential that he arrive on time', level: 'C1', category: 'grammar', scene: 'classroom-lecture', example: 'The chair insisted that the schedule be updated.', objective: 'Recognize and deploy formal base-verb clauses' },
  { slug: 'conditional-inversion', title: 'Inverted Conditionals (Were / Had / Should)', subtitle: 'Had I known · Were it larger', level: 'C1', category: 'grammar', scene: 'clause-bridge', altScenes: ['tiny-vs-fit-box'], example: 'Had the box been wider, the cat would have jumped right in.', objective: 'Express formal hypothetical conditions without "if"' },
  { slug: 'concessive-inversion-as-though', title: 'Concessive Fronting (Adj + As / Though + S + V)', subtitle: 'Tall as the fence was · Try as it might', level: 'C1', category: 'sentence-structure', scene: 'fence', altScenes: ['clause-bridge'], example: 'Try as it might, the kitten could not reach the top shelf alone.', objective: 'Build dramatic concessive openings with fronted adjectives or bare verbs', ruExplanation: 'Конструкция Adj/Verb + as + подлежащее + глагол передаёт яркую уступку («Как бы ни старался…»).' },
  { slug: 'not-until-only-after-inversion', title: 'Delayed Inversion (Not Until · Only When · Only By)', subtitle: 'Inverting the main clause, not the trigger clause', level: 'C1', category: 'sentence-structure', scene: 'clause-bridge', altScenes: ['doorway'], example: 'Only after the door clicked did the cat step outside.', objective: 'Avoid misplacing auxiliary inversion inside the adverbial trigger clause', ruExplanation: 'После Only when / Not until инверсия переносится во вторую (главную) часть.' },
  { slug: 'distancing-reporting-verbs', title: 'Nuanced Reporting Verbs', subtitle: 'Claim, allege, concede, urge, point out', level: 'C1', category: 'verbs-perspective', scene: 'two-cats-exchange', example: 'He conceded that the lesson needed better examples.', objective: 'Signal stance and credibility through verb choice' },
  { slug: 'hedging-boosters-academic', title: 'Academic Hedging & Precision Modifiers', subtitle: 'Arguably, ostensibly, overwhelmingly, marginally', level: 'C1', category: 'fluency', scene: 'classroom-lecture', example: 'Context arguably matters more than isolated rules.', objective: 'Calibrate claims accurately in analytical writing' },
  { slug: 'nominalization-style', title: 'Nominalization & Sentence Weight', subtitle: 'Turning actions into concise noun phrases', level: 'C1', category: 'sentence-structure', scene: 'classroom-lecture', example: 'The rapid relocation of the bowl surprised the cat.', objective: 'Balance concise formal style with readable active verbs' },
  { slug: 'c1-idiomatic-phrasals', title: 'Low-Frequency Idiomatic Phrasal Verbs', subtitle: 'Brush up on, boil down to, clamp down on, rule out', level: 'C1', category: 'phrasal-verbs', scene: 'classroom-lecture', example: 'The whole debate boils down to perspective.', objective: 'Interpret and use figurative phrasal verbs naturally' },
  { slug: 'binomial-expressions', title: 'Fixed Binomials & Rhythm', subtitle: 'Odds and ends, trial and error, now and then', level: 'C1', category: 'vocabulary', scene: 'rug-chair', example: 'We solved the puzzle through trial and error.', objective: 'Respect fixed irreversible word pairs' },
  { slug: 'register-shifting', title: 'Register Shifting (Casual ↔ Formal)', subtitle: 'Put up with ↔ tolerate · Find out ↔ ascertain', level: 'C1', category: 'fluency', scene: 'two-cats-exchange', example: 'Let’s look into it ↔ We will investigate the matter.', objective: 'Adapt tone deliberately to audience and setting' },
  { slug: 'prepositional-precision-c1', title: 'Subtle Preposition Shifts', subtitle: 'Differ from/with · consist of/in · result in/from', level: 'C1', category: 'prepositions', scene: 'two-cats-exchange', example: 'Carelessness results in errors; success results from practice.', objective: 'Avoid reversed cause–effect prepositions' },

  // C2 Mastery Syntax, Subjunctive, Correlatives & Ellipsis
  { slug: 'c2-correlative-comparatives', title: 'Proportional Correlatives (The More…, The Less…)', subtitle: 'Paired fronted comparatives without filler words', level: 'C2', category: 'sentence-structure', scene: 'clause-bridge', altScenes: ['stairs'], example: 'The closer the kitten crept, the quieter its footsteps grew.', objective: 'Coordinate rising/falling parallel clauses cleanly without extraneous auxiliaries', ruExplanation: 'Двойная сравнительная конструкция The + comp..., the + comp... связывает два параллельных процесса.' },
  { slug: 'c2-negative-counterfactual-inversion', title: 'Counterfactual Safeguards (Were It Not For · Had It Not Been For)', subtitle: 'Uncontracted formal negative inversion', level: 'C2', category: 'grammar', scene: 'cushion-stool', altScenes: ['clause-bridge'], example: 'Were it not for the plush rug, that leap would have stung.', objective: 'Place uncontracted "not" after the subject in formal hypotheticals', ruExplanation: 'В полной инверсии частица not идёт после подлежащего: Were it not for / Had it not been for.' },
  { slug: 'c2-lest-subjunctive-clauses', title: 'Negative Purpose Safeguards (Lest + Bare Subjunctive)', subtitle: 'For fear that it slip · lest anyone notice', level: 'C2', category: 'grammar', scene: 'bird-perch', altScenes: ['doorway'], example: 'She closed the latch softly lest the noise wake the kitten.', objective: 'Use bare-infinitive subjunctive after "lest" without double negation', ruExplanation: 'После lest не ставится отрицание и окончание -s: используется базовая форма глагола.' },
  { slug: 'c2-comparative-auxiliary-ellipsis', title: 'Comparative & Post-Auxiliary Ellipsis', subtitle: 'Faster than we thought it would · wanted to do so', level: 'C2', category: 'fluency', scene: 'clause-bridge', altScenes: ['two-cats-exchange'], example: 'He offered to rearrange the bowls, though nobody asked him to.', objective: 'Compress dialogue and prose while preserving tense sequence cleanly', ruExplanation: 'Эллипсис после модальных и вспомогательных глаголов устраняет повторы при точном согласовании времён.' },
  { slug: 'c2-so-such-inverted-result', title: 'So + Adj / Such + Be Inversion (So Tall Was the Fence…)', subtitle: 'Fronted degree clauses with inversion', level: 'C2', category: 'sentence-structure', scene: 'fence', altScenes: ['clause-bridge'], example: 'So quiet was the studio that you could hear a feather land.', objective: 'Front "So + adj + be + S + that..." for vivid descriptive emphasis', ruExplanation: 'Вынесение So + прилагательное на первое место запускает инверсию глагола-связки и подлежащего.' },
  { slug: 'c2-pseudo-cleft-all-what', title: 'Reversed & All-Cleft Focusing (All It Needed Was…)', subtitle: 'Weighting end-focus for argumentative precision', level: 'C2', category: 'fluency', scene: 'passive-stage', example: 'All the frightened kitten really needed was a quiet corner.', objective: 'Use reversed wh-clefts and all-clefts to frame arguments cleanly', ruExplanation: 'Конструкции All X needed was... и X is what... точно управляют логическим ударением.' },
  { slug: 'c2-appositive-extraposition', title: 'Extraposition & Non-Restrictive Apposition', subtitle: 'Balancing complex noun clauses cleanly', level: 'C2', category: 'sentence-structure', scene: 'classroom-lecture', example: 'It strikes observers as remarkable that cats land with such poise.', objective: 'Keep long nominal clauses from overloading sentence openings', ruExplanation: 'Экстрапозиция с формальным it делает тяжёлые придаточные подлежащего лёгкими и естественными.' },
  { slug: 'c2-ever-wh-concessives', title: 'Wh-ever Concessive Clauses (However Hard · Whatever)', subtitle: 'Universal concession without superfluous "but"', level: 'C2', category: 'grammar', scene: 'stairs', example: 'However carefully the cat stepped, the loose board always creaked.', objective: 'Separate "however + adj/adv" concession from standalone discourse "however"', ruExplanation: 'However + прилагательное/наречие означает «как бы ни…» и не требует союза but во второй части.' },
];

// Expand with systematic micro-skill modules across A1–C1 so ROADMAP reaches 200 distinct entries cleanly
const MICRO_THEMES: { level: CefrLevel; category: LessonCategory; scene: SceneId; titles: string[] }[] = [
  {
    level: 'A1',
    category: 'vocabulary',
    scene: 'fish-meal',
    titles: [
      'Days of the Week & Daily Meals',
      'Colors, Shapes & Common Objects',
      'Classroom Objects & Study Verbs',
      'Body Parts & Animal Features',
      'Clothes & Seasonal Items',
      'Transport Words (Bus, Train, Bike)',
      'Action Verbs Around the House',
      'Numbers 1–100 & Telling Age',
      'Feelings Basics (Happy, Sad, Hungry, Tired)',
      'Greeting & Saying Goodbye',
    ],
  },
  {
    level: 'A2',
    category: 'prepositions',
    scene: 'tunnel-path',
    titles: [
      'At Home · At School · At Work',
      'In the Street vs. On the Street',
      'Arrive In vs. Arrive At',
      'By Car vs. On Foot',
      'Wait At vs. Wait For vs. Wait Until',
      'Listen To vs. Hear About',
      'Talk To vs. Talk About',
      'Ask For vs. Ask About',
      'Belong To · Depend On · Consist Of',
      'Next To · Near · Far From',
      'Inside vs. Outside',
      'Upstairs vs. Downstairs',
    ],
  },
  {
    level: 'A2',
    category: 'vocabulary',
    scene: 'tiny-vs-fit-box',
    titles: [
      'Big · Large · Huge · Tiny',
      'Quick vs. Fast vs. Early',
      'Hard vs. Hardly',
      'Late vs. Lately',
      'Quiet vs. Quite',
      'Alone vs. Lonely',
      'Fun vs. Funny Practice',
      'Job vs. Work',
      'Travel · Trip · Journey',
      'House vs. Home',
      'Cloth vs. Clothes',
      'Cook vs. Cooker',
    ],
  },
  {
    level: 'B1',
    category: 'grammar',
    scene: 'calendar-clock',
    titles: [
      'Countable & Uncountable Traps (Advice, News, Luggage)',
      'A Number Of vs. The Number Of',
      'Every vs. Each',
      'Other · Another · The Other',
      'Little vs. A Little · Few vs. A Few',
      'Enough Placement: Enough Time vs. Warm Enough',
      'Too Much / Too Many vs. Too',
      'Be Able To vs. Manage To',
      'May Well vs. Might Not',
      'Had Better for Practical Warnings',
      'Infinitive of Purpose (To / In Order To)',
      'Verb + Object + To-Infinitive (Expect, Encourage, Warn)',
      'Passive with Modals (Can Be Seen, Must Be Checked)',
      'Reflexive vs. Reciprocal (Each Other)',
      'Compound Adjectives (Well-Known, Two-Hour)',
    ],
  },
  {
    level: 'B1',
    category: 'phrasal-verbs',
    scene: 'toy-back',
    titles: [
      'Look Into · Look Over · Look Out',
      'Pick Out · Pick Up · Drop Off',
      'Put Away · Put Back · Put Off',
      'Take Off · Take Over · Take Up',
      'Set Off · Set Up · Set Out',
      'Break Down · Break Up · Break Into',
      'Check In · Check Out · Check Over',
      'Fill In · Fill Out · Cross Out',
      'Show Up · Turn Up · End Up',
      'Work Out · Find Out · Point Out',
      'Calm Down · Slow Down · Cheer Up',
      'Hold On · Hang On · Keep On',
    ],
  },
  {
    level: 'B2',
    category: 'verbs-perspective',
    scene: 'two-cats-exchange',
    titles: [
      'Refuse vs. Deny',
      'Persuade vs. Convince',
      'Prevent From vs. Avoid Doing',
      'Notice vs. Realize vs. Recognize',
      'Wonder vs. Wander',
      'Lie vs. Lay (Position vs. Placement)',
      'Rob vs. Steal',
      'Expect vs. Wait vs. Hope',
      'Manage To vs. Succeed In',
      'Blame For vs. Accuse Of',
      'Permit vs. Forbid',
      'Recall vs. Remind vs. Recognize',
    ],
  },
  {
    level: 'B2',
    category: 'fluency',
    scene: 'classroom-lecture',
    titles: [
      'Making Concessions Smoothly',
      'Clarifying Misunderstandings',
      'Agreeing Partially Without Friction',
      'Summarizing Someone Else’s Argument',
      'Expressing Mild Skepticism',
      'Structuring Pros & Cons',
      'Giving Constructive Feedback',
      'Explaining Cause & Unintended Effect',
      'Comparing Trends & Charts Naturally',
      'Transitioning Between Examples',
    ],
  },
  {
    level: 'C1',
    category: 'vocabulary',
    scene: 'classroom-lecture',
    titles: [
      'Connotation: Thrifty vs. Stingy, Determined vs. Stubborn',
      'Precision Verbs: Scrutinize, Glance, Glimpse, Survey',
      'Precision Speech: Mutters, Whispers, Insists, Counters',
      'Adjective–Noun Collocations: Steep Learning Curve, Stark Contrast',
      'Verb–Adverb Collocations: Flatly Refuse, Strongly Imply',
      'Greek & Latin Roots (Spec, Duct, Port, Tract)',
      'Metaphors in Everyday English (Bridge a Gap, Shed Light)',
      'Understatement & Irony Cues',
      'Precision Connectors: Albeit, Thereby, Notwithstanding',
      'Cohesive Reference: Former, Latter, Such Measures',
      'Wordiness Reduction & Clarity Editing',
      'Subtle Tense Shifts in Storytelling',
      'Aspect & Punctual vs. Stative Verbs (Know, Own, Resemble)',
      'Stative Verbs in Continuous for Temporary Behavior (You’re Being Kind)',
      'C1 Register Check: Emails, Notes & Spoken Idioms',
    ],
  },
  {
    level: 'C2',
    category: 'fluency',
    scene: 'classroom-lecture',
    titles: [
      'Pragmatic Understatement & Polite Refusal',
      'Discourse Compression: Pro-Forms & So / Not Substitution',
      'Subjunctive Nuances: Be That As It May · Lest · Come What May',
      'Irony, Litotes & Double-Negative Calibration',
      'Near-Synonym Precision: Mitigate vs. Allay vs. Appease',
      'Rhetorical Balance: Parallelism & Chiasmus in Essays',
      'Translating Idiomatic Flavor Across Contexts',
      'Academic Stance: Hedging Without Sounding Indecisive',
      'Collocational Constraints with Abstract Nouns',
      'C2 Editing Clinic: Precision, Flow & Zero Ambiguity',
    ],
  },
  {
    level: 'B1',
    category: 'sentence-structure',
    scene: 'passive-stage',
    titles: [
      'Passive Questions & Short Answers (Was It Found?)',
      'Defining vs. Non-Defining Punctuation Check',
      'Relative Pronoun Omission (The Box [That] You Chose)',
      'Indirect Yes/No Questions (Whether vs. If)',
      'Reported Commands & Advice (Told Me To / Warned Me Not To)',
      'Past Perfect Negative & Question Forms',
    ],
  },
  {
    level: 'B2',
    category: 'sentence-structure',
    scene: 'clause-bridge',
    titles: [
      'Dangling Participle Repair Clinic',
      'Participle Clauses of Reason & Time (Not Knowing What To Do…)',
      'Having + Been + V3 Passive Participles',
      'Mixed Conditionals: Present Trait → Past Choice',
      'Causative Passive vs. Active (Had Him Repair vs. Had It Repaired)',
      'Fronted Prepositional Relatives in Formal Prose (In Which / By Whom)',
    ],
  },
  {
    level: 'C1',
    category: 'sentence-structure',
    scene: 'clause-bridge',
    titles: [
      'Scarcely / Barely Had… When vs. No Sooner… Than',
      'Only After / Only By / Only If Delayed Inversion',
      'Little Did / Seldom Have / Under No Circumstances Inversion',
      'Concessive Verb Fronting (Try As It Might · Fail Though We Did)',
      'Split Infinitives vs. Mid-Verb Adverb Placement',
      'Reduced Relative Clauses with Past & Present Participles',
    ],
  },
  {
    level: 'C2',
    category: 'grammar',
    scene: 'clause-bridge',
    titles: [
      'Proportional Correlatives (The Sooner…, The Safer…)',
      'Were It Not For vs. But For Counterfactual Economy',
      'Mandative Subjunctive After Adjectives (Essential That It Remain)',
      'Lest & For Fear That Clauses Without Double Negatives',
      'So + Adjective / Such + Be Narrative Fronting',
      'Comparative Ellipsis & Tense Backshift Alignment',
    ],
  },
];

const ACTIVE_NEXT_QUEUE = NEXT_CONTENT_QUEUE.filter((t) => !READY_ID_SET.has(t.id));

function defaultPrerequisitesForLevel(level: CefrLevel): string[] {
  switch (level) {
    case 'A1':
      return ['build-a-sentence'];
    case 'A2':
      return ['in-on-at', 'position-and-movement'];
    case 'B1':
      return ['b1-passive-relative-clauses'];
    case 'B2':
      return ['b2-participles-mixed-clauses'];
    case 'C1':
      return ['c1-inversion-concessive-syntax'];
    case 'C2':
      return ['c2-correlatives-subjunctive-clauses'];
  }
}

function buildExpandedTopics(startOrder: number): CurriculumTopicMeta[] {
  const result: CurriculumTopicMeta[] = [];
  let order = startOrder;

  for (const bp of BLUEPRINTS) {
    if (READY_ID_SET.has(bp.slug)) continue;
    const scenes = Array.from(new Set<SceneId>([bp.scene, ...(bp.altScenes ?? [])]));
    result.push({
      id: bp.slug,
      order: order++,
      title: bp.title,
      subtitle: bp.subtitle,
      estimatedLevel: bp.level,
      category: bp.category,
      prerequisites: defaultPrerequisitesForLevel(bp.level),
      objectives: [bp.objective],
      explanations: [`Structured ${bp.level} scene-backed lesson focusing on ${bp.subtitle.toLowerCase()}.`],
      ...(bp.ruExplanation ? { ruExplanations: [bp.ruExplanation] } : {}),
      examples: [bp.example],
      sceneVariants: scenes,
      exerciseTypes: ['choose-sentence', 'switch-compare', 'fill-gap', 'sentence-builder', 'typed-answer'],
      reviewTags: [bp.slug, bp.category, `${bp.level.toLowerCase()}-roadmap`],
      status: 'coming-soon',
      queuePriority: 'roadmap',
    });
  }

  for (const group of MICRO_THEMES) {
    for (const title of group.titles) {
      if (order > 360) break;
      if (READY_LEVEL_TITLE_SET.has(`${group.level}::${title}`)) continue;
      const id = `topic-${order}-${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}`;
      if (READY_ID_SET.has(id)) continue;
      result.push({
        id,
        order: order++,
        title,
        subtitle: `${group.level} ${group.category.replace('-', ' ')} module`,
        estimatedLevel: group.level,
        category: group.category,
        prerequisites: defaultPrerequisitesForLevel(group.level),
        objectives: [`Practice "${title}" through contrasting cat scenes and context drills.`],
        explanations: [`Part of the structured ${group.level} curriculum roadmap (${title}).`],
        examples: [`Contextual ${group.level} cat example for ${title}.`],
        sceneVariants: [group.scene],
        exerciseTypes: ['choose-sentence', 'fill-gap', 'correct-error', 'typed-answer'],
        reviewTags: [group.category, group.level.toLowerCase()],
        status: 'coming-soon',
        queuePriority: 'roadmap',
      });
    }
  }

  return result;
}

const ROADMAP_EXPANSION = buildExpandedTopics(
  READY_TOPICS.length + ACTIVE_NEXT_QUEUE.length + 1
);

export const CURRICULUM_ROADMAP: CurriculumTopicMeta[] = [
  ...READY_TOPICS,
  ...ACTIVE_NEXT_QUEUE,
  ...ROADMAP_EXPANSION,
].map((topic, idx) => ({
  ...topic,
  order: idx + 1,
}));
