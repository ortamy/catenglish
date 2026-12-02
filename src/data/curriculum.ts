import {
  BadgeDefinition,
  ComplexGrammarLessonStructure,
  CurriculumTopicMeta,
  Lesson,
  SceneSpec,
} from '../types/learning';
import { CURRICULUM_ROADMAP as BASE_CURRICULUM_ROADMAP } from './curriculumRoadmap';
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

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-purr',
    title: 'First Purr',
    description: 'Complete your first interactive Catenglish lesson.',
    category: 'explorer',
    targetValue: 1,
  },
  {
    id: 'early-bird',
    title: 'Early Bird',
    description: 'Complete an interactive lesson during morning hours (5:00 AM–11:59 AM).',
    category: 'streak',
    targetValue: 1,
  },
  {
    id: 'spatial-whisker',
    title: 'Spatial Whisker',
    description: 'Complete the IN · ON · AT place & time lesson.',
    category: 'mastery',
    targetValue: 1,
  },
  {
    id: 'sharp-ears',
    title: 'Sharp Ears',
    description: 'Finish any lesson with 100% first-attempt accuracy.',
    category: 'accuracy',
    targetValue: 100,
  },
  {
    id: 'grammar-guru',
    title: 'Grammar Guru',
    description: 'Score 80%+ accuracy across at least 5 Spatial Quiz 3D scenes.',
    category: 'accuracy',
    targetValue: 5,
  },
  {
    id: 'three-day-streak',
    title: '3-Day Streak',
    description: 'Practice English 3 days in a row.',
    category: 'streak',
    targetValue: 3,
  },
  {
    id: 'all-age-scholar',
    title: 'Curious Explorer',
    description: 'Complete at least 3 lessons across the Catenglish curriculum.',
    category: 'explorer',
    targetValue: 3,
  },
  {
    id: 'word-detective',
    title: 'Word Detective',
    description: 'Solve at least 3 Word Detective mystery cases using clues.',
    category: 'explorer',
    targetValue: 3,
  },
  {
    id: 'vocab-collector',
    title: 'Deck Purr-fector',
    description: 'Review at least 5 flashcards in your 3D Vocab Deck.',
    category: 'mastery',
    targetValue: 5,
  },
  {
    id: 'cat-chronicler',
    title: 'Mood Whisperer',
    description: 'Log at least 5 reflections in your Cat Mood Diary.',
    category: 'explorer',
    targetValue: 5,
  },
  {
    id: 'upper-level-explorer',
    title: 'Nuance Seeker',
    description: 'Complete any B1, B2, C1, or C2 interactive lesson.',
    category: 'mastery',
    targetValue: 1,
  },
  {
    id: 'grammar-professor',
    title: 'Professor Whiskers',
    description: 'Earn 500 XP across exercises, reviews, and clues.',
    category: 'mastery',
    targetValue: 500,
  },
];

/**
 * Structured complex-grammar blueprints for B1–C2 that map directly onto
 * the CatStage 3D diorama props, actions, and contrast exercises.
 * All 311 A1–C2 roadmap modules are playable ready lessons.
 */
export const UPPER_LEVEL_COMPLEX_GRAMMAR_STRUCTURES: ComplexGrammarLessonStructure[] = [
  {
    id: 'b1-passive-voice-blueprint',
    title: 'Passive Voice: Agent vs. Receiver Spotlight',
    subtitle: 'be + past participle · by (agent) vs. with (instrument)',
    estimatedLevel: 'B1',
    grammarTopic: 'Passive Voice (Present, Past & Instrument Contrast)',
    category: 'sentence-structure',
    status: 'ready',
    estimatedMinutes: 6,
    prerequisites: ['build-a-sentence', 'b1-passive-relative-clauses'],
    objectives: [
      'Promote the receiver to subject position using be + past participle when the result matters most',
      'Distinguish the living agent (by the cat) from the tool/instrument (with a paw)',
    ],
    explanations: [
      'Passive voice shifts the camera spotlight from the doer onto the object that receives the action ("The toy fish was placed on the pedestal").',
    ],
    ruExplanations: [
      'Страдательный залог (be + V3) переносит фокус сцены на объект действия, а by и with разделяют исполнителя и инструмент.',
    ],
    reviewTags: ['passive-voice', 'by-vs-with', 'b1-complex-grammar'],
    defaultScene: {
      sceneId: 'passive-stage',
      action: 'focusReceiver',
      mood: 'curious',
      showToyItem: true,
      highlight: 'toy',
      accessibleText: 'Toy fish sits spotlighted on the center pedestal while the cat looks on from the side.',
      caption: 'PASSIVE · Receiver spotlight on center pedestal',
    },
    exploreOptions: [
      {
        id: 'b1-pass-active',
        label: 'Active agent focus',
        exampleSentence: 'The cat nudged the toy fish onto the mat.',
        explanation: 'Subject = doer. The cat leads the action on the floor.',
        ruExplanation: 'Активный залог: подлежащее — сам кот-исполнитель.',
        scene: {
          sceneId: 'passive-stage',
          action: 'focusAgent',
          mood: 'happy',
          showToyItem: true,
          highlight: 'speaker',
          accessibleText: 'The cat pushes the coral toy fish forward across the stage.',
          caption: 'ACTIVE · Cat is the subject',
        },
      },
      {
        id: 'b1-pass-receiver',
        label: 'Passive receiver spotlight',
        exampleSentence: 'The toy fish was placed on the pedestal by the cat.',
        explanation: 'Subject = receiver. Adding "by the cat" keeps the agent optional at the end.',
        ruExplanation: 'Пассив: в центре внимания сама игрушка; исполнителя можно указать через by.',
        scene: {
          sceneId: 'passive-stage',
          action: 'focusReceiver',
          mood: 'curious',
          showToyItem: true,
          highlight: 'toy',
          accessibleText: 'Coral toy fish gleams on the center pedestal under the green spotlight.',
          caption: 'PASSIVE · "The toy fish was placed..."',
        },
      },
    ],
    understand: {
      title: 'Pedestal Spotlight · Origin Force vs. Receiver',
      explanation: 'Active keeps the Force Emitter at index 0; Passive hoists the Target Receiver onto the glowing pedestal.',
      ruExplanation: 'Первое место в предложении задаёт прожектор сцены: источник силы или получатель на пьедестале.',
      physicsCue: 'Active spotlights the Force Emitter; Passive elevates the Target Receiver onto the center pedestal.',
      ruPhysicsCue: 'Актив подсвечивает источник силы; Пассив поднимает цель на центральный пьедестал.',
      vectorFormula: 'Active: [Emitter] ──▶ [Target] | Passive: [Target ↑ Pedestal]',
      contrastA: {
        label: 'Active (Doer first)',
        example: 'The cat opens the mint box.',
        note: 'Use when who did it is news.',
        scene: {
          sceneId: 'box-place',
          action: 'sitInside',
          mood: 'happy',
          accessibleText: 'The cat sits inside the mint box.',
          caption: 'ACTIVE · Focus on doer',
        },
      },
      contrastB: {
        label: 'Passive (Receiver first)',
        example: 'The mint box was opened quietly.',
        note: 'Use when the box or outcome is news.',
        scene: {
          sceneId: 'passive-stage',
          action: 'focusReceiver',
          mood: 'curious',
          showToyItem: true,
          highlight: 'toy',
          accessibleText: 'The toy rests highlighted on the passive stage pedestal.',
          caption: 'PASSIVE · Focus on receiver',
        },
      },
    },
    exercises: [
      {
        id: 'b1-pv-bp-1',
        stage: 'choose',
        type: 'choose-sentence',
        reviewTag: 'passive-voice',
        prompt: 'The spotlight shines on the elevated toy fish. Choose the passive sentence.',
        spokenSentence: 'The toy fish was placed on the center pedestal.',
        hint: 'Start with the receiver + was + past participle.',
        ruHint: 'Начните с объекта действия и конструкции was + V3.',
        scene: {
          sceneId: 'passive-stage',
          action: 'focusReceiver',
          mood: 'curious',
          showToyItem: true,
          highlight: 'toy',
          accessibleText: 'Toy fish highlighted on pedestal.',
          caption: 'CHOOSE · Passive receiver focus',
        },
        options: [
          'The toy fish was placed on the center pedestal.',
          'The toy fish placed the cat on the pedestal.',
          'The cat was placing on the toy fish.',
        ],
        correctAnswer: 'The toy fish was placed on the center pedestal.',
        explanation: 'The toy receives the action, so "was placed" puts it cleanly in the spotlight.',
        ruExplanation: 'Игрушку поместили на пьедестал — используем страдательный залог was placed.',
      },
      {
        id: 'b1-pv-bp-2',
        stage: 'build',
        type: 'sentence-builder',
        reviewTag: 'by-vs-with',
        prompt: 'Build the passive sentence naming the instrument.',
        spokenSentence: 'The latch was opened with a paw.',
        hint: 'Use "with" before a body part or tool.',
        ruHint: 'Перед инструментом или лапкой используйте предлог with.',
        scene: {
          sceneId: 'doorway',
          action: 'waitBeside',
          mood: 'curious',
          accessibleText: 'The cat sits beside the ajar mint doorway.',
          caption: 'BUILD · Passive + instrument (with)',
        },
        tokens: ['opened', 'a paw.', 'The latch', 'with', 'was'],
        correctAnswer: 'The latch was opened with a paw.',
        explanation: '"With a paw" names the tool/instrument, while "by" names an agent.',
        ruExplanation: 'Инструмент действия вводится предлогом with.',
      },
    ],
  },
  {
    id: 'b2-modal-perfects-blueprint',
    title: 'Modal Perfects: Past Clues & Hindsight',
    subtitle: 'must have · can’t have · might have · needn’t have done',
    estimatedLevel: 'B2',
    grammarTopic: 'Modal Perfects (Past Deduction & Counterfactual Hindsight)',
    category: 'grammar',
    status: 'ready',
    estimatedMinutes: 7,
    prerequisites: ['modal-verbs-nuance', 'b2-conditionals-hindsight'],
    objectives: [
      'Infer unseen past events from physical evidence using must have / can’t have / might have + V3',
      'Contrast "didn’t need to do" (not needed, skipped) with "needn’t have done" (done unnecessarily)',
    ],
    explanations: [
      'Modal + have + past participle lets you stand in the present scene and reason backward about what happened earlier.',
    ],
    ruExplanations: [
      'Конструкция modal + have + V3 позволяет строить логические выводы о прошлом по уликам или оценивать прошлые решения.',
    ],
    reviewTags: ['modal-perfects', 'past-deduction', 'b2-complex-grammar'],
    defaultScene: {
      sceneId: 'fallen-bowl',
      action: 'noticeSound',
      mood: 'surprised',
      showFallenBowl: true,
      accessibleText: 'The cat looks surprised beside a tipped mint bowl and spilled puddle.',
      caption: 'MODAL PERFECT · Clue after the event',
    },
    exploreOptions: [
      {
        id: 'b2-mp-must',
        label: 'must have bumped (near certainty)',
        exampleSentence: 'Someone must have bumped the bowl while racing past.',
        explanation: 'Strong deduction built from visible evidence: the tipped bowl and spill.',
        ruExplanation: 'Уверенный вывод по очевидной улике на полу.',
        scene: {
          sceneId: 'fallen-bowl',
          action: 'noticeSound',
          mood: 'surprised',
          showFallenBowl: true,
          accessibleText: 'Cat examines tipped bowl on the floor.',
          caption: 'MUST HAVE · Strong clue deduction',
        },
      },
      {
        id: 'b2-mp-neednt',
        label: 'needn’t have brought (unnecessary)',
        exampleSentence: 'You needn’t have brought a tiny box—this big one fits fine.',
        explanation: 'The action happened, and hindsight shows it was unnecessary.',
        ruExplanation: 'Действие уже сделали, хотя в этом не было нужды.',
        scene: {
          sceneId: 'tiny-vs-fit-box',
          action: 'squeezeFail',
          mood: 'curious',
          boxSize: 'tiny',
          accessibleText: 'Cat stands beside a tiny box that is too small.',
          caption: 'NEEDN’T HAVE · Done, but unnecessary',
        },
      },
    ],
    understand: {
      title: 'Standing at NOW · Backward Sightline to Clues',
      explanation: 'Modal + base verb scans the current space; modal + have + V3 shines a backward sightline onto a finished footprint.',
      ruExplanation: 'Добавление have + V3 переносит взгляд из точки СЕЙЧАС назад к оставленному следу.',
      physicsCue: 'Anchor at t=NOW and aim a backward sightline onto physical evidence left earlier.',
      ruPhysicsCue: 'Стоя в точке СЕЙЧАС, направьте обратный луч на оставленный ранее след.',
      vectorFormula: '[t=NOW] ◀──(Modal + have + V3)── [Past Footprint]',
      contrastA: {
        label: 'Past Evidence (must have)',
        example: 'The kitten must have climbed the stairs earlier.',
        note: 'Conclusion from clues seen now.',
        scene: {
          sceneId: 'stairs',
          action: 'climbUp',
          mood: 'curious',
          accessibleText: 'Cat climbs up the mint staircase.',
          caption: 'DEDUCTION · Looking back from clues',
        },
      },
      contrastB: {
        label: 'Hindsight Evaluation (should have)',
        example: 'It should have checked behind itself first.',
        note: 'Critique of a missed past action.',
        scene: {
          sceneId: 'clause-bridge',
          action: 'linkCauseEffect',
          mood: 'curious',
          clauseLabels: ['PAST ACTION', 'PRESENT CLUE', 'MODAL PERFECT'],
          accessibleText: 'Cat crosses the clause bridge linking past choice to present evidence.',
          caption: 'HINDSIGHT · Past choice → now',
        },
      },
    },
    exercises: [
      {
        id: 'b2-mp-bp-1',
        stage: 'choose',
        type: 'correct-error',
        reviewTag: 'modal-perfects',
        prompt: 'Fix the modal deduction form based on the tipped bowl clue.',
        spokenSentence: 'The playful kitten must have knocked over the bowl.',
        erroneousSentence: 'The playful kitten must knocked over the bowl.',
        hint: 'Modals need "have" before the past participle.',
        ruHint: 'После must перед V3 обязательно ставится have.',
        scene: {
          sceneId: 'fallen-bowl',
          action: 'noticeSound',
          mood: 'surprised',
          showFallenBowl: true,
          accessibleText: 'Cat stares at spilled bowl.',
          caption: 'REPAIR · Modal + have + V3',
        },
        options: [
          'The playful kitten must have knocked over the bowl.',
          'The playful kitten must had knocked over the bowl.',
          'The playful kitten must knocking over the bowl.',
        ],
        correctAnswer: 'The playful kitten must have knocked over the bowl.',
        explanation: 'Past modal deductions always keep the bare form "have" (never "had").',
        ruExplanation: 'В модальном перфекте всегда используется форма have + V3.',
      },
    ],
  },
  {
    id: 'c1-inversion-fronting-blueprint',
    title: 'Negative & Restrictive Inversion Mastery',
    subtitle: 'Hardly had… when · Only after… did · Under no circumstances…',
    estimatedLevel: 'C1',
    grammarTopic: 'Inversion After Fronted Negative & Restrictive Adverbials',
    category: 'sentence-structure',
    status: 'ready',
    estimatedMinutes: 7,
    prerequisites: ['negative-inversion', 'c1-inversion-concessive-syntax'],
    objectives: [
      'Trigger auxiliary + subject inversion immediately after negative adverbials (Hardly had..., Seldom does...)',
      'Delay inversion until the main clause when fronting "Only after / Only when / Not until" time phrases',
    ],
    explanations: [
      'Fronting a negative or restrictive phrase shifts emphatic weight to the start of the clause bridge and requires an auxiliary before the subject.',
    ],
    ruExplanations: [
      'Вынесение отрицательных и ограничительных наречий вперёд требует инверсии (вспомогательный глагол перед подлежащим) — в 1-й части для Hardly/Seldom или во 2-й для Only after/Not until.',
    ],
    reviewTags: ['c1-inversion', 'restrictive-fronting', 'c1-complex-grammar'],
    defaultScene: {
      sceneId: 'clause-bridge',
      action: 'invertClauses',
      mood: 'teaching',
      professorMode: true,
      clauseLabels: ['HARDLY HAD THE CAT...', 'WHEN THE BELL RANG', 'INVERSION'],
      accessibleText: 'Professor cat leaps from the right plinth to the fronted left plinth on the clause bridge.',
      caption: 'INVERSION · Fronted emphasis flips Aux + S',
    },
    exploreOptions: [
      {
        id: 'c1-inv-hardly',
        label: 'Hardly had... when (immediate inversion)',
        exampleSentence: 'Hardly had the cat stepped inside when the door clicked shut.',
        explanation: 'Negative adverbial at index 0 triggers immediate "had + subject + V3".',
        ruExplanation: 'Hardly/Scarcely требуют инверсии сразу в первой части и союза when во второй.',
        scene: {
          sceneId: 'clause-bridge',
          action: 'invertClauses',
          mood: 'teaching',
          professorMode: true,
          clauseLabels: ['HARDLY HAD S + V3', 'WHEN + PAST SIMPLE', 'IMMEDIATE'],
          accessibleText: 'Professor cat demonstrates immediate clause inversion on the bridge.',
          caption: 'HARDLY HAD... WHEN',
        },
      },
      {
        id: 'c1-inv-only-after',
        label: 'Only after... did (delayed inversion)',
        exampleSentence: 'Only after the fence fell quiet did the cat leap over.',
        explanation: 'Time clause stays normal; the main clause carries "did + subject + bare verb".',
        ruExplanation: 'После Only after / Only when инверсия переносится во вторую (главную) часть.',
        scene: {
          sceneId: 'fence',
          action: 'jumpOver',
          mood: 'happy',
          accessibleText: 'The cat leaps cleanly over the mint fence.',
          caption: 'ONLY AFTER... DID S + V',
        },
      },
    ],
    understand: {
      title: 'Immediate Torque Flip vs. Delayed Pivot Slot',
      explanation: 'Negative wedges (Hardly/Never/Rarely) flip Block 1 immediately; restrictive gatekeepers (Only after/Only by/Not until) wait and flip Block 2.',
      ruExplanation: 'Главное правило C1 — определить точку срабатывания рычага: 1-й блок или 2-й.',
      physicsCue: 'Spot whether the fronted wedge flips Block 1 immediately or waits across the bridge to flip Block 2.',
      ruPhysicsCue: 'Определите точку переворота рычага: сразу в 1-м блоке или после моста во 2-м.',
      vectorFormula: '[Neg Wedge] + [Aux ⇄ Actor] | [Only-Gate] → [Aux ⇄ Actor]',
      contrastA: {
        label: 'Immediate (Under no circumstances)',
        example: 'Under no circumstances should the kitten open the latch.',
        note: 'Aux "should" moves before "the kitten" immediately.',
        scene: {
          sceneId: 'doorway',
          action: 'waitBeside',
          mood: 'curious',
          accessibleText: 'Cat waits cautiously beside the doorway.',
          caption: 'IMMEDIATE · Aux + Subject',
        },
      },
      contrastB: {
        label: 'Delayed (Only by listening)',
        example: 'Only by listening closely did the cat locate the bird.',
        note: 'Main clause gets "did the cat locate".',
        scene: {
          sceneId: 'clause-bridge',
          action: 'invertClauses',
          mood: 'teaching',
          professorMode: true,
          clauseLabels: ['ONLY BY + -ING', 'DID THE CAT LOCATE', 'DELAYED'],
          accessibleText: 'Professor cat hops onto the fronted clause plinth.',
          caption: 'DELAYED · Inversion in main clause',
        },
      },
    },
    exercises: [
      {
        id: 'c1-inv-bp-1',
        stage: 'build',
        type: 'sentence-builder',
        reviewTag: 'c1-inversion',
        prompt: 'Assemble the C1 inverted sentence with "Hardly... when".',
        spokenSentence: 'Hardly had the cat jumped when the bell rang.',
        hint: 'Pair "Hardly had" with "when" (not "than").',
        ruHint: 'Hardly сочетается с союзом when, а No sooner — с than.',
        scene: {
          sceneId: 'clause-bridge',
          action: 'invertClauses',
          mood: 'teaching',
          professorMode: true,
          clauseLabels: ['HARDLY HAD', 'WHEN', 'C1 INVERSION'],
          accessibleText: 'Professor cat marks inverted word order.',
          caption: 'BUILD · Hardly had + S + V3 + when',
        },
        tokens: ['when', 'had', 'jumped', 'Hardly', 'the bell rang.', 'the cat'],
        correctAnswer: 'Hardly had the cat jumped when the bell rang.',
        explanation: '"Hardly" pairs with "when", and triggers immediate "had + the cat + jumped".',
        ruExplanation: 'После Hardly следует инверсия had the cat jumped и союз when.',
      },
    ],
  },
  {
    id: 'c2-subjunctive-mood-blueprint',
    title: 'Subjunctive Mood & Formulaic Clauses',
    subtitle: 'demand that it be · lest it wander · Were we to proceed · Be that as it may',
    estimatedLevel: 'C2',
    grammarTopic: 'Mandative, Lest, & Inverted Subjunctive Mood',
    category: 'fluency',
    status: 'ready',
    estimatedMinutes: 7,
    prerequisites: ['c2-precision-mastery', 'c2-correlatives-subjunctive-clauses'],
    objectives: [
      'Preserve the bare infinitive after mandative triggers ("insisted that the door stay closed", "vital that it be")',
      'Use "lest + bare subjunctive", inverted "Were it to...", and concessive idioms accurately without hypercorrection',
    ],
    explanations: [
      'The English subjunctive drops third-person -s and past inflections to signal obligation, formal urgency, or a purely hypothetical condition.',
    ],
    ruExplanations: [
      'Сослагательное наклонение на уровне C2 использует чистую основу глагола (be / remain / slip без -s) после глаголов требования, союза lest и в устойчивых оборотах.',
    ],
    reviewTags: ['subjunctive-mood', 'mandative', 'c2-complex-grammar'],
    defaultScene: {
      sceneId: 'classroom-lecture',
      action: 'lecture',
      mood: 'teaching',
      professorMode: true,
      accessibleText: 'Professor Whiskers stands at the podium pointing toward formal grammar rules on the easel.',
      caption: 'SUBJUNCTIVE · Bare form ("that it remain")',
    },
    exploreOptions: [
      {
        id: 'c2-subj-mandative',
        label: 'Mandative (essential that it be)',
        exampleSentence: 'Professor Whiskers insisted that the gate remain closed.',
        explanation: 'Uses bare "remain" (not "remains") regardless of singular subject.',
        ruExplanation: 'После insisted/essential глагол стоит в начальной форме без -s (remain, be).',
        scene: {
          sceneId: 'classroom-lecture',
          action: 'lecture',
          mood: 'teaching',
          professorMode: true,
          accessibleText: 'Professor cat gestures at formal mandative rule on board.',
          caption: 'MANDATIVE · "insisted that it remain"',
        },
      },
      {
        id: 'c2-subj-lest',
        label: 'Safeguard (lest it slip)',
        exampleSentence: 'She lowered the latch lest the curious cat slip outside.',
        explanation: '"Lest" means "for fear that", so it stays positive + bare verb (never "doesn’t slip").',
        ruExplanation: 'После lest не ставится отрицание not/doesn’t — используется чистый глагол.',
        scene: {
          sceneId: 'doorway',
          action: 'waitBeside',
          mood: 'curious',
          accessibleText: 'Cat waits beside the secured mint door.',
          caption: 'LEST · "...lest the cat slip outside"',
        },
      },
    ],
    understand: {
      title: 'Physical Snapshot vs. Mandate Blueprint Field',
      explanation: '"She noticed that the bowl WAS full" records physical fact; "She insisted that the bowl BE filled" projects an unbent mandate blueprint.',
      ruExplanation: 'Индикатив фиксирует реальный кадр; субъюнктив проецирует чертёж обязательного правила без окончаний.',
      physicsCue: 'Mandate triggers strip tense endings off the verb, leaving bare blueprint "be / remain".',
      ruPhysicsCue: 'Команда-требование снимает с глагола окончания времени, оставляя чистую основу чертежа.',
      vectorFormula: '[Demand Trigger] ──⊢ [Bare Blueprint: be / remain]',
      contrastA: {
        label: 'Indicative (Fact report)',
        example: 'Everyone sees that the cat is calm.',
        note: 'Normal present inflection "is".',
        scene: {
          sceneId: 'cushion-stool',
          action: 'recoverRest',
          mood: 'happy',
          accessibleText: 'Cat rests calmly on the mint cushion.',
          caption: 'INDICATIVE · Fact',
        },
      },
      contrastB: {
        label: 'Mandative Subjunctive (Requirement)',
        example: 'It is imperative that the cat remain calm.',
        note: 'Bare infinitive "remain" signals necessity.',
        scene: {
          sceneId: 'clause-bridge',
          action: 'correlateRise',
          mood: 'teaching',
          professorMode: true,
          clauseLabels: ['IMPERATIVE THAT', 'THE CAT REMAIN', 'SUBJUNCTIVE'],
          accessibleText: 'Professor cat highlights formal subjunctive structure on the clause bridge.',
          caption: 'SUBJUNCTIVE · Bare verb after "that"',
        },
      },
    },
    exercises: [
      {
        id: 'c2-subj-bp-1',
        stage: 'apply',
        type: 'typed-answer',
        isTransfer: true,
        reviewTag: 'subjunctive-mood',
        prompt: 'Complete the formal mandative sentence with the bare subjunctive of "be": "It is essential that every door ___ latched."',
        spokenSentence: 'It is essential that every door be latched.',
        hint: 'Do not conjugate to "is" or "are"—use the bare infinitive.',
        ruHint: 'После "It is essential that..." нужна начальная форма глагола be.',
        scene: {
          sceneId: 'classroom-lecture',
          action: 'lecture',
          mood: 'teaching',
          professorMode: true,
          accessibleText: 'Professor cat prompts completion of subjunctive clause.',
          caption: 'APPLY · Subjunctive "be"',
        },
        correctAnswer: 'be',
        acceptedAnswers: ['be', 'It is essential that every door be latched.', 'every door be latched'],
        explanation: 'Mandative adjectives ("essential", "vital", "crucial") take bare "be" rather than "is".',
        ruExplanation: 'В сослагательном требовании после essential используется форма be.',
      },
    ],
  },
];

const COMPLEX_STRUCTURE_BY_ID = new Map(
  UPPER_LEVEL_COMPLEX_GRAMMAR_STRUCTURES.map((item) => [item.id, item])
);

export const B1_C2_COMPLEX_ROADMAP_TOPICS: CurriculumTopicMeta[] =
  UPPER_LEVEL_COMPLEX_GRAMMAR_STRUCTURES.map((item, idx) => ({
    id: item.id,
    order: idx + 1,
    title: item.title,
    subtitle: item.subtitle,
    estimatedLevel: item.estimatedLevel,
    levelLabel: `${item.estimatedLevel} · Complex Grammar Blueprint`,
    category: item.category,
    prerequisites: item.prerequisites,
    objectives: item.objectives,
    explanations: item.explanations,
    ruExplanations: item.ruExplanations,
    examples: item.exploreOptions.map((o) => o.exampleSentence),
    sceneVariants: Array.from(
      new Set([
        item.defaultScene.sceneId,
        ...item.exploreOptions.map((o) => o.scene.sceneId),
        item.understand.contrastA.scene.sceneId,
        item.understand.contrastB.scene.sceneId,
      ])
    ),
    exerciseTypes: Array.from(new Set(item.exercises.map((e) => e.type))),
    reviewTags: item.reviewTags,
    status: item.status,
    ...(item.status === 'coming-soon' ? { queuePriority: 'next-content' as const } : {}),
  }));

const EXISTING_ROADMAP_IDS = new Set(BASE_CURRICULUM_ROADMAP.map((t) => t.id));
const UNIQUE_COMPLEX_TOPICS = B1_C2_COMPLEX_ROADMAP_TOPICS.filter(
  (t) => !EXISTING_ROADMAP_IDS.has(t.id)
);

export const CURRICULUM_ROADMAP: CurriculumTopicMeta[] = [
  ...BASE_CURRICULUM_ROADMAP.filter((t) => t.status === 'ready'),
  ...UNIQUE_COMPLEX_TOPICS,
  ...BASE_CURRICULUM_ROADMAP.filter((t) => t.status !== 'ready'),
].map((topic, idx) => ({
  ...topic,
  order: idx + 1,
}));

export const UPPER_LEVEL_ROADMAP: Record<'B1' | 'B2' | 'C1' | 'C2', CurriculumTopicMeta[]> = {
  B1: CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'B1'),
  B2: CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'B2'),
  C1: CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'C1'),
  C2: CURRICULUM_ROADMAP.filter((t) => t.estimatedLevel === 'C2'),
};

export function getComplexGrammarStructure(
  topicId: string
): ComplexGrammarLessonStructure | undefined {
  return COMPLEX_STRUCTURE_BY_ID.get(topicId);
}

export function getComplexGrammarPreviewScene(topicId: string): SceneSpec | undefined {
  const structure = COMPLEX_STRUCTURE_BY_ID.get(topicId);
  if (structure) return structure.defaultScene;

  const readyLesson = CURRICULUM_LESSONS.find((l) => l.id === topicId);
  if (readyLesson) return readyLesson.defaultScene;

  const topic = CURRICULUM_ROADMAP.find((t) => t.id === topicId);
  if (!topic || topic.sceneVariants.length === 0) return undefined;

  const sceneId = topic.sceneVariants[0];
  const fallbackActionByScene: Partial<Record<typeof sceneId, SceneSpec['action']>> = {
    'passive-stage': 'focusReceiver',
    'clause-bridge': 'linkCauseEffect',
    'fallen-bowl': 'noticeSound',
    'tiny-vs-fit-box': 'squeezeFail',
    'classroom-lecture': 'lecture',
    doorway: 'waitBeside',
    fence: 'jumpOver',
    'bird-perch': 'watchBird',
    stairs: 'climbUp',
    'two-cats-exchange': 'giveObject',
  };

  return {
    sceneId,
    action: fallbackActionByScene[sceneId] ?? 'idle',
    mood: 'curious',
    accessibleText: `${topic.title} — ${topic.subtitle}`,
    caption: `${topic.estimatedLevel} · ${topic.title}`,
    ...(sceneId === 'clause-bridge'
      ? { clauseLabels: ['CLAUSE A', 'CLAUSE B', topic.estimatedLevel] as [string, string, string] }
      : {}),
  };
}

export const CURRICULUM_LESSONS: Lesson[] = [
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
