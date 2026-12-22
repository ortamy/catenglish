import type { CefrLevel, SceneSpec, VocabCardEntry } from '../types/learning';
import { VOCAB_CARD_SEEDS_WAVE2 } from './vocabCardSeedsWave2.ts';

export interface VocabCardSummary {
  id: string;
  word: string;
  level: CefrLevel;
  meaning: string;
  sourceLessonId: string;
  sourceLessonTitle: string;
  sourceDetectiveId?: string;
  reviewTags: string[];
}

export const VOCAB_CATALOG_TOTAL_COUNT = 41 + VOCAB_CARD_SEEDS_WAVE2.length;

const BASE_VOCAB_CARD_SUMMARIES: VocabCardSummary[] = [
  {
    "id": "vc-subject-vs-object",
    "word": "domino chain: actor vs. target",
    "level": "A1",
    "meaning": "Energy travels left-to-right down a physical domino chain: the Actor strikes first, then the Action Vector hits the Target.",
    "sourceLessonId": "build-a-sentence",
    "sourceLessonTitle": "Build a Sentence",
    "reviewTags": [
      "word-order",
      "subject-verb-object"
    ]
  },
  {
    "id": "vc-beside",
    "word": "beside",
    "level": "A1",
    "meaning": "Resting at an outside coordinate right alongside a frame, with zero contact on top and zero entry inside.",
    "sourceLessonId": "in-on-at",
    "sourceLessonTitle": "In / On / At",
    "reviewTags": [
      "in-on-at",
      "prepositions"
    ]
  },
  {
    "id": "vc-through",
    "word": "through",
    "level": "A1",
    "meaning": "Piercing straight into one side of a 3D tunnel or enclosed volume and bursting out the opposite opening.",
    "sourceLessonId": "position-and-movement",
    "sourceLessonTitle": "Position & Movement",
    "reviewTags": [
      "movement-prepositions",
      "position-movement"
    ]
  },
  {
    "id": "vc-past",
    "word": "past",
    "level": "A1",
    "meaning": "Gliding cleanly along a bypass lane beside an anchor and continuing beyond it with zero collision or entry.",
    "sourceLessonId": "position-and-movement",
    "sourceLessonTitle": "Position & Movement",
    "reviewTags": [
      "movement-prepositions",
      "position-movement"
    ]
  },
  {
    "id": "vc-beneath-under",
    "word": "underneath / hide under",
    "level": "A1",
    "meaning": "Tucked into the shaded cavity directly below a solid upper plane or roof.",
    "sourceLessonId": "position-and-movement",
    "sourceLessonTitle": "Position & Movement",
    "reviewTags": [
      "position-movement",
      "prepositions"
    ]
  },
  {
    "id": "vc-look-for-vs-find",
    "word": "look for vs. find",
    "level": "A2",
    "meaning": "\"Look for\" casts a scanning radar sweep toward something missing; \"find\" snaps a target lock at the moment of contact.",
    "sourceLessonId": "look-for-find",
    "sourceLessonTitle": "Look For / Find",
    "reviewTags": [
      "look-for-find",
      "search-vs-result"
    ]
  },
  {
    "id": "vc-borrow-vs-lend",
    "word": "borrow vs. lend",
    "level": "A2",
    "meaning": "Borrow pulls a temporary item INWARD to you (← from someone); Lend pushes it OUTWARD from you (→ to someone).",
    "sourceLessonId": "borrow-lend",
    "sourceLessonTitle": "Borrow / Lend",
    "reviewTags": [
      "borrow-lend",
      "perspective-verbs"
    ]
  },
  {
    "id": "vc-bring-vs-take",
    "word": "bring vs. take",
    "level": "A2",
    "meaning": "\"Bring\" pulls motion TOWARD the speaker/listener anchor point; \"take\" carries it AWAY toward a distant coordinate.",
    "sourceLessonId": "bring-take",
    "sourceLessonTitle": "Bring / Take",
    "reviewTags": [
      "bring-take",
      "perspective-verbs"
    ]
  },
  {
    "id": "vc-hear-vs-listen",
    "word": "hear vs. listen to",
    "level": "A2",
    "meaning": "\"Hear\" is passive sound waves hitting your ears automatically; \"listen to\" aims an intentional attention beam onto a source.",
    "sourceLessonId": "hear-listen",
    "sourceLessonTitle": "Hear / Listen",
    "reviewTags": [
      "hear-listen",
      "perception-verbs"
    ]
  },
  {
    "id": "vc-see-vs-watch",
    "word": "see vs. watch",
    "level": "A2",
    "meaning": "\"See\" captures light landing on open eyes instantly; \"watch\" locks a continuous tracking beam onto moving action.",
    "sourceLessonId": "see-watch",
    "sourceLessonTitle": "See / Watch",
    "reviewTags": [
      "see-watch",
      "perception-verbs"
    ]
  },
  {
    "id": "vc-bored-vs-boring",
    "word": "bored vs. boring",
    "level": "A2",
    "meaning": "[-ed] marks the Internal Receiver State absorbing energy; [-ing] marks the External Emitter Source radiating energy outward.",
    "sourceLessonId": "bored-boring",
    "sourceLessonTitle": "Bored / Boring",
    "reviewTags": [
      "bored-boring",
      "ed-ing-adjectives"
    ]
  },
  {
    "id": "vc-too-vs-enough",
    "word": "too vs. enough",
    "level": "A2",
    "meaning": "\"Too + quality\" breaks past the physical tolerance limit (won’t fit); \"quality + enough\" hits the exact clearance threshold.",
    "sourceLessonId": "too-enough",
    "sourceLessonTitle": "Too / Enough",
    "reviewTags": [
      "too-enough",
      "degree-adverbs"
    ]
  },
  {
    "id": "vc-brush-dual",
    "word": "a brush vs. to brush",
    "level": "A2",
    "meaning": "Article [a] packages a single physical brush sitting motionless in space; particle [to →] converts it into a launch vector directing bristles onto fur.",
    "sourceLessonId": "build-a-sentence",
    "sourceLessonTitle": "Build a Sentence",
    "sourceDetectiveId": "wd-brush",
    "reviewTags": [
      "word-order",
      "parts-of-speech"
    ]
  },
  {
    "id": "vc-get-over",
    "word": "get over",
    "level": "B1",
    "meaning": "To arc cleanly above an obstacle or emotional shock and land safely on the far side.",
    "sourceLessonId": "phrasal-verbs-picture",
    "sourceLessonTitle": "Picture the Action: Phrasal Verbs",
    "reviewTags": [
      "phrasal-verbs",
      "b1-phrasal"
    ]
  },
  {
    "id": "vc-figure-out",
    "word": "figure out",
    "level": "B1",
    "meaning": "To pull the hidden shape OUT of a tangled knot of clues until the mechanism clicks clear.",
    "sourceLessonId": "phrasal-verbs-picture",
    "sourceLessonTitle": "Picture the Action: Phrasal Verbs",
    "reviewTags": [
      "phrasal-verbs",
      "b1-phrasal"
    ]
  },
  {
    "id": "vc-look-vectors",
    "word": "look up at vs. look into",
    "level": "B1",
    "meaning": "\"Look up at\" fires an upward gaze beam locking onto a high point; \"look into\" aims an inward tunnel probe into an interior or mystery.",
    "sourceLessonId": "phrasal-verbs-picture",
    "sourceLessonTitle": "Picture the Action: Phrasal Verbs",
    "reviewTags": [
      "phrasal-verbs",
      "b1-phrasal"
    ]
  },
  {
    "id": "vc-encouragement-ment",
    "word": "encouragement (-ment)",
    "level": "B1",
    "meaning": "Suffix [-ment] stamps a concrete packed outcome or physical footprint left behind by an action (like payment, development, equipment).",
    "sourceLessonId": "word-parts-noun-suffixes",
    "sourceLessonTitle": "Word Parts & Building Families",
    "reviewTags": [
      "word-parts",
      "noun-suffixes"
    ]
  },
  {
    "id": "vc-celebration-tion",
    "word": "celebration (-tion / -sion)",
    "level": "B1",
    "meaning": "Suffix [-tion / -sion] turns a dynamic root into a running process, mechanism, or coordinated system in motion.",
    "sourceLessonId": "word-parts-noun-suffixes",
    "sourceLessonTitle": "Word Parts & Building Families",
    "reviewTags": [
      "word-parts",
      "noun-suffixes"
    ]
  },
  {
    "id": "vc-friendship-ship",
    "word": "friendship (-ship)",
    "level": "B1",
    "meaning": "Suffix [-ship] stretches a relational force field, bond bridge, or mastery status between anchors (friendship, ownership, craftsmanship).",
    "sourceLessonId": "word-parts-noun-suffixes",
    "sourceLessonTitle": "Word Parts & Building Families",
    "sourceDetectiveId": "wd-friendship",
    "reviewTags": [
      "word-parts",
      "noun-suffixes"
    ]
  },
  {
    "id": "vc-meanwhile",
    "word": "meanwhile",
    "level": "B1",
    "meaning": "Syncs two parallel tracks happening inside the exact same slice of time.",
    "sourceLessonId": "simple-continuous-perfect",
    "sourceLessonTitle": "One Action, Three Views",
    "reviewTags": [
      "aspect-tenses",
      "simple-continuous-perfect"
    ]
  },
  {
    "id": "vc-mustnt-vs-dont-have-to",
    "word": "mustn’t vs. don’t have to",
    "level": "B1",
    "meaning": "\"Mustn’t\" plants a locked force barrier (entry blocked); \"don’t have to\" unlocks the latch (zero pressure, free choice).",
    "sourceLessonId": "modal-verbs-nuance",
    "sourceLessonTitle": "Modal Verbs in Context",
    "reviewTags": [
      "modal-verbs",
      "prohibition-vs-optional"
    ]
  },
  {
    "id": "vc-run-a-shop",
    "word": "run (a business / shop)",
    "level": "B1",
    "meaning": "To channel forward energy into driving and steering a shop, engine, or organization.",
    "sourceLessonId": "phrasal-verbs-picture",
    "sourceLessonTitle": "Picture the Action: Phrasal Verbs",
    "sourceDetectiveId": "wd-run",
    "reviewTags": [
      "phrasal-verbs",
      "context-meaning"
    ]
  },
  {
    "id": "vc-misjudge",
    "word": "misjudge",
    "level": "B1",
    "meaning": "To fire a judgment beam off center and land wide of the real mark.",
    "sourceLessonId": "word-parts-noun-suffixes",
    "sourceLessonTitle": "Word Parts & Building Families",
    "sourceDetectiveId": "wd-misjudge",
    "reviewTags": [
      "word-parts",
      "prefixes"
    ]
  },
  {
    "id": "vc-pedestal",
    "word": "pedestal",
    "level": "B1",
    "meaning": "A raised 3D plinth that lifts the receiving target up into front-and-center visual focus.",
    "sourceLessonId": "b1-passive-voice-blueprint",
    "sourceLessonTitle": "Passive Voice: Agent vs. Receiver Spotlight",
    "reviewTags": [
      "passive-voice",
      "b1-complex-grammar"
    ]
  },
  {
    "id": "vc-by-vs-with",
    "word": "by (agent) vs. with (instrument)",
    "level": "B1",
    "meaning": "In passive transfers, [by] anchors the self-driven Originator of the force, while [with] hooks onto the passive Instrument transferring that push.",
    "sourceLessonId": "b1-passive-relative-clauses",
    "sourceLessonTitle": "Passive Spotlight & Relative Clauses",
    "reviewTags": [
      "by-vs-with",
      "passive-voice"
    ]
  },
  {
    "id": "vc-unpredictable",
    "word": "unpredictable",
    "level": "B2",
    "meaning": "Swerving so sharply that forward sightlines cannot lock onto the next position.",
    "sourceLessonId": "word-parts-noun-suffixes",
    "sourceLessonTitle": "Word Parts & Building Families",
    "sourceDetectiveId": "wd-unpredictable",
    "reviewTags": [
      "word-parts",
      "suffixes"
    ]
  },
  {
    "id": "vc-curiosity",
    "word": "curiosity",
    "level": "B2",
    "meaning": "An inner magnetic pull packed into a concentrated trait drawing the cat toward unknown spaces.",
    "sourceLessonId": "word-parts-noun-suffixes",
    "sourceLessonTitle": "Word Parts & Building Families",
    "sourceDetectiveId": "wd-curiosity",
    "reviewTags": [
      "word-parts",
      "noun-suffixes"
    ]
  },
  {
    "id": "vc-raise-vs-rise",
    "word": "raise vs. rise",
    "level": "B2",
    "meaning": "\"Raise\" applies an external lifting force to an object (Actor lifts → Target); \"rise\" traces pure self-upward motion with no external target pushed.",
    "sourceLessonId": "b2-participles-mixed-clauses",
    "sourceLessonTitle": "Participle Clauses & Mixed Conditionals",
    "reviewTags": [
      "word-order",
      "participle-clauses"
    ]
  },
  {
    "id": "vc-hindsight",
    "word": "hindsight",
    "level": "B2",
    "meaning": "Standing on the present platform and shining a clear beam backward onto a past turning point.",
    "sourceLessonId": "b2-conditionals-hindsight",
    "sourceLessonTitle": "Conditionals & Past Deduction",
    "reviewTags": [
      "conditionals",
      "past-deduction"
    ]
  },
  {
    "id": "vc-neednt-have",
    "word": "needn’t have (done)",
    "level": "B2",
    "meaning": "You physically spent energy performing the action in the past, only to discover afterward zero force was needed.",
    "sourceLessonId": "b2-modal-perfects-blueprint",
    "sourceLessonTitle": "Modal Perfects: Past Clues & Hindsight",
    "reviewTags": [
      "modal-perfects",
      "b2-complex-grammar"
    ]
  },
  {
    "id": "vc-participle-alignment",
    "word": "having finished (anchored vector)",
    "level": "B2",
    "meaning": "Locks an earlier completed phase onto the exact same physical Actor standing immediately after the comma.",
    "sourceLessonId": "b2-participles-mixed-clauses",
    "sourceLessonTitle": "Participle Clauses & Mixed Conditionals",
    "reviewTags": [
      "participle-clauses",
      "mixed-conditionals"
    ]
  },
  {
    "id": "vc-hardly-when",
    "word": "hardly … when",
    "level": "C1",
    "meaning": "Two domino collisions stacked with zero breathing room: fronting \"Hardly\" flips the auxiliary before the anchor, then \"when\" snaps the second impact.",
    "sourceLessonId": "c1-inversion-fronting-blueprint",
    "sourceLessonTitle": "Negative & Restrictive Inversion Mastery",
    "reviewTags": [
      "c1-inversion",
      "restrictive-fronting"
    ]
  },
  {
    "id": "vc-seldom-inversion",
    "word": "seldom / rarely (fronted)",
    "level": "C1",
    "meaning": "Placing a low-frequency limiter at the very front edge tilts the clause so an auxiliary lever [do/does/did/have] steps in front of the actor.",
    "sourceLessonId": "negative-inversion",
    "sourceLessonTitle": "Negative Inversion & Cleft Focus",
    "reviewTags": [
      "negative-inversion",
      "cleft-focus"
    ]
  },
  {
    "id": "vc-ostensibly",
    "word": "ostensibly",
    "level": "C1",
    "meaning": "Painted smoothly onto the visible outer shell while counter-pressure hums beneath.",
    "sourceLessonId": "c1-register-hedging",
    "sourceLessonTitle": "Register, Hedging & Subtle Prepositions",
    "sourceDetectiveId": "wd-ostensibly",
    "reviewTags": [
      "c1-register",
      "hedging"
    ]
  },
  {
    "id": "vc-mitigate",
    "word": "mitigate",
    "level": "C1",
    "meaning": "To insert felt padding that dampens a sharp impact wave—reducing damage without erasing the source to zero.",
    "sourceLessonId": "c1-register-hedging",
    "sourceLessonTitle": "Register, Hedging & Subtle Prepositions",
    "sourceDetectiveId": "wd-mitigate",
    "reviewTags": [
      "c1-register",
      "hedging"
    ]
  },
  {
    "id": "vc-no-sooner-than",
    "word": "no sooner … than",
    "level": "C1",
    "meaning": "Measures zero gap between two bursts—the comparative [-er] tilt in \"sooner\" locks mechanically onto \"than\".",
    "sourceLessonId": "c1-inversion-concessive-syntax",
    "sourceLessonTitle": "Inversion & Concessive Fronting",
    "reviewTags": [
      "c1-inversion",
      "concessive-fronting"
    ]
  },
  {
    "id": "vc-under-no-circumstances",
    "word": "under no circumstances",
    "level": "C1",
    "meaning": "Seals all possible world states shut with zero exceptions; fronting it locks the auxiliary ahead of the actor.",
    "sourceLessonId": "c1-inversion-fronting-blueprint",
    "sourceLessonTitle": "Negative & Restrictive Inversion Mastery",
    "reviewTags": [
      "c1-inversion",
      "c1-complex-grammar"
    ]
  },
  {
    "id": "vc-lest",
    "word": "lest (+ bare form)",
    "level": "C2",
    "meaning": "Erects a protective guard rail blocking an unwanted slip—stays positive + raw uninflected verb form.",
    "sourceLessonId": "c2-correlatives-subjunctive-clauses",
    "sourceLessonTitle": "Correlatives, Subjunctive & Counterfactuals",
    "reviewTags": [
      "subjunctive-mood",
      "c2-complex-grammar"
    ]
  },
  {
    "id": "vc-imperative-subjunctive",
    "word": "imperative that … be",
    "level": "C2",
    "meaning": "Projects a high-priority blueprint field demanding a required future state, stripping away tense markers into raw bare [be / remain / stay].",
    "sourceLessonId": "c2-subjunctive-mood-blueprint",
    "sourceLessonTitle": "Subjunctive Mood & Formulaic Clauses",
    "reviewTags": [
      "subjunctive-mood",
      "mandative"
    ]
  },
  {
    "id": "vc-latch",
    "word": "a latch vs. to latch",
    "level": "C2",
    "meaning": "[a latch] packages a physical metal bar sitting on a gate; [to latch] drives that bar sideways to seal the doorway.",
    "sourceLessonId": "c2-subjunctive-mood-blueprint",
    "sourceLessonTitle": "Subjunctive Mood & Formulaic Clauses",
    "reviewTags": [
      "subjunctive-mood",
      "by-vs-with"
    ]
  },
  {
    "id": "vc-concede",
    "word": "concede (a point)",
    "level": "C2",
    "meaning": "To yield a specific patch of ground deliberately after weighing the weight of opposing proof.",
    "sourceLessonId": "c2-precision-mastery",
    "sourceLessonTitle": "Subtle Nuance, Ellipsis & Subjunctive",
    "reviewTags": [
      "c2-nuance",
      "ellipsis"
    ]
  }
];

export const VOCAB_CARD_SUMMARIES: VocabCardSummary[] = [
  ...BASE_VOCAB_CARD_SUMMARIES,
  ...VOCAB_CARD_SEEDS_WAVE2.map(
    ([idSuffix, word, level, , , , en, , lessonId, lessonTitle, tag]) => ({
      id: `vc-w2-${idSuffix.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      word,
      level,
      meaning: en,
      sourceLessonId: lessonId,
      sourceLessonTitle: lessonTitle,
      reviewTags: [tag, level.toLowerCase()],
    })
  ),
];

const SUMMARY_SCENE: SceneSpec = {
  sceneId: 'doorway',
  action: 'waitBeside',
  mood: 'curious',
  accessibleText: 'Vocab summary card preview.',
  caption: 'Vocab card preview',
};

export function toVocabSummaryEntry(summary: VocabCardSummary): VocabCardEntry {
  return {
    id: summary.id,
    word: summary.word,
    phonetic: '',
    partOfSpeech: 'vocabulary',
    level: summary.level,
    sourceLessonId: summary.sourceLessonId,
    sourceLessonTitle: summary.sourceLessonTitle,
    ...(summary.sourceDetectiveId ? { sourceDetectiveId: summary.sourceDetectiveId } : {}),
    meaning: summary.meaning,
    ruMeaning: '',
    example: '',
    memoryNote: '',
    physicsCue: '',
    reviewTags: summary.reviewTags,
    scene: SUMMARY_SCENE,
  };
}

export const VOCAB_CARD_SUMMARY_ENTRIES: VocabCardEntry[] = VOCAB_CARD_SUMMARIES.map(
  toVocabSummaryEntry
);
