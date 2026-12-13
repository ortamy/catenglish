import type {
  CefrLevel,
  CurriculumTopicMeta,
  Lesson,
  LessonCategory,
  SceneSpec,
} from '../types/learning';

export interface CurriculumLessonSummary {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  estimatedLevel: CefrLevel;
  levelLabel?: string;
  category: LessonCategory;
  estimatedMinutes: number;
  firstObjective: string;
  reviewTags: string[];
}

export const TOTAL_CURRICULUM_LESSONS_COUNT = 311;
export const TOTAL_CURRICULUM_ROADMAP_COUNT = 311;

export const CURRICULUM_LESSON_SUMMARIES: CurriculumLessonSummary[] = [
  {
    "id": "build-a-sentence",
    "order": 1,
    "title": "Build a Sentence",
    "subtitle": "Domino chain: Actor → Action Vector → Target · [a] vs. [to →]",
    "estimatedLevel": "A1",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Line up energy left-to-right down a Physical Domino Chain (Actor Anchor → Action Vector → Target)",
    "reviewTags": [
      "word-order",
      "svo",
      "intransitive"
    ]
  },
  {
    "id": "subject-pronouns",
    "order": 2,
    "title": "Subject Pronouns",
    "subtitle": "I, you, he, she, it, we, they",
    "estimatedLevel": "A1",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Match I, you, he, she, it, we, and they to speaker, listener, toy, or group",
    "reviewTags": [
      "pronouns",
      "we-vs-they",
      "it-toy"
    ]
  },
  {
    "id": "am-is-are",
    "order": 3,
    "title": "Am / Is / Are",
    "subtitle": "Present forms of \"to be\"",
    "estimatedLevel": "A1",
    "category": "pronouns-verbs",
    "estimatedMinutes": 4,
    "firstObjective": "Pair I with am, singular he/she/it/the cat with is, and you/we/they with are",
    "reviewTags": [
      "be-verb",
      "agreement"
    ]
  },
  {
    "id": "in-on-at",
    "order": 4,
    "title": "In / On / At",
    "subtitle": "Place & time patterns",
    "estimatedLevel": "A1",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Contrast enclosed space (in), surface contact (on), and specific point (at)",
    "reviewTags": [
      "in-on-at-place",
      "in-on-at-time"
    ]
  },
  {
    "id": "position-and-movement",
    "order": 5,
    "title": "Position & Movement",
    "subtitle": "in, into, through, out of, on, off, up, down, over, under, across, past",
    "estimatedLevel": "A1",
    "levelLabel": "A1–A2 Review",
    "category": "prepositions",
    "estimatedMinutes": 6,
    "firstObjective": "Distinguish static position (in, on, under) from directional paths (into, out of, off, through, over, across, past)",
    "reviewTags": [
      "movement-prepositions",
      "past-vs-under",
      "through-vs-across"
    ]
  },
  {
    "id": "look-for-find",
    "order": 6,
    "title": "Look For / Find",
    "subtitle": "Searching process vs. discovery",
    "estimatedLevel": "A2",
    "category": "verbs-perspective",
    "estimatedMinutes": 4,
    "firstObjective": "Contrast \"look for\" (the act of searching) with \"find\" (discovering what was sought)",
    "reviewTags": [
      "look-for-vs-find"
    ]
  },
  {
    "id": "borrow-lend",
    "order": 7,
    "title": "Borrow / Lend",
    "subtitle": "One temporary transfer, two perspectives",
    "estimatedLevel": "A2",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Understand that borrow = receive temporarily and lend = give temporarily",
    "reviewTags": [
      "borrow-vs-lend"
    ]
  },
  {
    "id": "bring-take",
    "order": 8,
    "title": "Bring / Take",
    "subtitle": "Movement toward or away from a reference point",
    "estimatedLevel": "A2",
    "category": "verbs-perspective",
    "estimatedMinutes": 4,
    "firstObjective": "Use \"bring\" for movement toward the speaker/listener reference point",
    "reviewTags": [
      "bring-vs-take"
    ]
  },
  {
    "id": "hear-listen",
    "order": 9,
    "title": "Hear / Listen",
    "subtitle": "Passive perception vs. focused attention",
    "estimatedLevel": "A2",
    "category": "perception",
    "estimatedMinutes": 4,
    "firstObjective": "Contrast \"hear\" (a sound reaches your ears) with \"listen to\" (deliberately paying attention)",
    "reviewTags": [
      "hear-vs-listen",
      "listen-to"
    ]
  },
  {
    "id": "see-watch",
    "order": 10,
    "title": "See / Watch",
    "subtitle": "Noticing vs. observing over time",
    "estimatedLevel": "A2",
    "category": "perception",
    "estimatedMinutes": 4,
    "firstObjective": "Contrast \"see\" (noticing/visual perception) with \"watch\" (observing movement or change over time)",
    "reviewTags": [
      "see-vs-watch"
    ]
  },
  {
    "id": "bored-boring",
    "order": 11,
    "title": "Bored / Boring",
    "subtitle": "Feeling (-ed) vs. Cause (-ing)",
    "estimatedLevel": "A2",
    "category": "grammar",
    "estimatedMinutes": 4,
    "firstObjective": "Use -ed adjectives (bored, excited, tired) for the experiencer’s internal feeling",
    "reviewTags": [
      "ed-vs-ing"
    ]
  },
  {
    "id": "too-enough",
    "order": 12,
    "title": "Too / Enough",
    "subtitle": "too + adjective vs. adjective + enough",
    "estimatedLevel": "A2",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"too + adjective\" when a degree causes a problem (too small to fit)",
    "reviewTags": [
      "too-vs-enough",
      "enough-word-order"
    ]
  },
  {
    "id": "phrasal-verbs-picture",
    "order": 13,
    "title": "Picture the Action: Phrasal Verbs",
    "subtitle": "get up · calm down · figure out · get over",
    "estimatedLevel": "B1",
    "levelLabel": "B1",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "See how a verb + particle (up, down, out, over) shifts the meaning together",
    "reviewTags": [
      "phrasal-verbs",
      "particles",
      "b1-core"
    ]
  },
  {
    "id": "simple-continuous-perfect",
    "order": 14,
    "title": "One Action, Three Views",
    "subtitle": "Simple · Continuous · Perfect",
    "estimatedLevel": "B1",
    "levelLabel": "B1",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Separate tense (when: past/present/future) from aspect/view (how we see the action)",
    "reviewTags": [
      "aspect-contrast",
      "simple-continuous-perfect",
      "b1-core"
    ]
  },
  {
    "id": "modal-verbs-nuance",
    "order": 15,
    "title": "Modal Verbs in Context",
    "subtitle": "must · might · can’t · should · mustn’t vs. don’t have to",
    "estimatedLevel": "B1",
    "levelLabel": "B1",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Separate certainty/deduction (must be / might be / can’t be) from rules/advice (must / should / can)",
    "reviewTags": [
      "modals",
      "deduction-obligation",
      "b1-core"
    ]
  },
  {
    "id": "word-parts-noun-suffixes",
    "order": 16,
    "title": "Word Parts & Building Families",
    "subtitle": "Prefixes (un-, re-, mis-) & Spatial Suffixes (-ment, -tion, -ship, -ness)",
    "estimatedLevel": "B2",
    "levelLabel": "B2",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Snap word blocks together like physical LEGO payloads (prefix force + root core + suffix container)",
    "reviewTags": [
      "word-formation",
      "noun-suffixes",
      "b2-core"
    ]
  },
  {
    "id": "b2-conditionals-hindsight",
    "order": 17,
    "title": "Conditionals & Past Deduction",
    "subtitle": "If it had checked · must have · can’t have",
    "estimatedLevel": "B2",
    "levelLabel": "B2",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Use 3rd Conditional (If + had + past participle, would have + past participle) for imaginary past outcomes",
    "reviewTags": [
      "conditionals",
      "past-modals",
      "b2-core"
    ]
  },
  {
    "id": "negative-inversion",
    "order": 18,
    "title": "Negative Inversion & Cleft Focus",
    "subtitle": "Little did… · Rarely have… · What X wanted was…",
    "estimatedLevel": "C1",
    "levelLabel": "C1",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Invert auxiliary and subject after fronted negative/restrictive adverbs (Little did, Rarely have, Not only did)",
    "reviewTags": [
      "inversion",
      "cleft-sentences",
      "c1-core"
    ]
  },
  {
    "id": "c1-register-hedging",
    "order": 19,
    "title": "Register, Hedging & Subtle Prepositions",
    "subtitle": "tolerate ↔ put up with · result in vs. from · diplomatic tone",
    "estimatedLevel": "C1",
    "levelLabel": "C1",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Shift naturally between conversational phrasals and formal single-word verbs (put up with <-> tolerate)",
    "reviewTags": [
      "register",
      "hedging",
      "c1-prepositions"
    ]
  },
  {
    "id": "c2-precision-mastery",
    "order": 20,
    "title": "Subtle Nuance, Ellipsis & Subjunctive",
    "subtitle": "Were it… · auxiliary ellipsis · collocation & tone precision",
    "estimatedLevel": "C2",
    "levelLabel": "C2",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Compress dialogue gracefully using post-auxiliary ellipsis (\"wanted to, yet couldn’t bring herself to\")",
    "reviewTags": [
      "c2-ellipsis",
      "subjunctive",
      "collocation-precision"
    ]
  },
  {
    "id": "b1-passive-relative-clauses",
    "order": 21,
    "title": "Passive Spotlight & Relative Clauses",
    "subtitle": "was placed (passive focus) · that / which / who (defining which one)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Complex Grammar",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Shift spotlight cleanly from actor (active) to receiver (passive: be + past participle)",
    "reviewTags": [
      "passive-voice",
      "relative-clauses",
      "b1-complex-grammar"
    ]
  },
  {
    "id": "b2-participles-mixed-clauses",
    "order": 22,
    "title": "Participle Clauses & Mixed Conditionals",
    "subtitle": "Sitting by the perch… · Having finished… · If hadn’t done → would be now",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Complex Grammar",
    "category": "grammar",
    "estimatedMinutes": 7,
    "firstObjective": "Compress simultaneous or sequential actions using -ing and Having + V3 participle clauses",
    "reviewTags": [
      "participle-clauses",
      "mixed-conditionals",
      "dangling-participles"
    ]
  },
  {
    "id": "c1-inversion-concessive-syntax",
    "order": 23,
    "title": "Inversion & Concessive Fronting",
    "subtitle": "No sooner had… than · Not until… did · Tall as the fence was…",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Complex Grammar",
    "category": "sentence-structure",
    "estimatedMinutes": 7,
    "firstObjective": "Invert delayed time triggers cleanly (\"Not until the latch clicked did the cat move\")",
    "reviewTags": [
      "c1-inversion",
      "concessive-as",
      "inverted-conditionals"
    ]
  },
  {
    "id": "c2-correlatives-subjunctive-clauses",
    "order": 24,
    "title": "Correlatives, Subjunctive & Counterfactuals",
    "subtitle": "The higher…, the further… · lest it fall · Were it not for…",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Complex Grammar",
    "category": "fluency",
    "estimatedMinutes": 7,
    "firstObjective": "Coordinate proportional cause and effect via double comparatives (\"The higher…, the further…\")",
    "reviewTags": [
      "c2-correlatives",
      "c2-subjunctive",
      "counterfactual-ellipsis"
    ]
  },
  {
    "id": "b1-passive-voice-blueprint",
    "order": 25,
    "title": "Passive Voice: Agent vs. Receiver Spotlight",
    "subtitle": "be + past participle · by (agent) vs. with (instrument)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Complex Grammar",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Promote the receiver to subject position using be + past participle when the result matters most",
    "reviewTags": [
      "passive-voice",
      "by-vs-with",
      "b1-complex-grammar"
    ]
  },
  {
    "id": "b2-modal-perfects-blueprint",
    "order": 26,
    "title": "Modal Perfects: Past Clues & Hindsight",
    "subtitle": "must have · can’t have · might have · needn’t have done",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Complex Grammar",
    "category": "grammar",
    "estimatedMinutes": 7,
    "firstObjective": "Infer unseen past events from present clues using must have / can’t have / might have + V3",
    "reviewTags": [
      "modal-perfects",
      "past-deduction",
      "b2-complex-grammar"
    ]
  },
  {
    "id": "c1-inversion-fronting-blueprint",
    "order": 27,
    "title": "Negative & Restrictive Inversion Mastery",
    "subtitle": "Hardly had… when · Only after… did · Under no circumstances…",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Complex Grammar",
    "category": "sentence-structure",
    "estimatedMinutes": 7,
    "firstObjective": "Invert auxiliary + subject immediately after negative adverbials (Hardly had…, Under no circumstances should…)",
    "reviewTags": [
      "c1-inversion",
      "restrictive-fronting",
      "c1-complex-grammar"
    ]
  },
  {
    "id": "c2-subjunctive-mood-blueprint",
    "order": 28,
    "title": "Subjunctive Mood & Formulaic Clauses",
    "subtitle": "demand that it be · lest it slip · Were we to proceed · Be that as it may",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Complex Grammar",
    "category": "fluency",
    "estimatedMinutes": 7,
    "firstObjective": "Preserve bare-infinitive verbs in mandative subjunctives (\"insisted that the door remain shut\", \"vital that it be\")",
    "reviewTags": [
      "subjunctive-mood",
      "mandative",
      "c2-complex-grammar"
    ]
  },
  {
    "id": "say-tell",
    "order": 29,
    "title": "Say vs. Tell",
    "subtitle": "Broadcasting words outward vs. targeting a listener directly",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Verbs & Perspective",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"say\" to launch words into open air (or aim indirectly with \"to someone\")",
    "reviewTags": [
      "say-tell",
      "reporting-verbs"
    ]
  },
  {
    "id": "learn-teach",
    "order": 30,
    "title": "Learn vs. Teach",
    "subtitle": "Absorbing skill inward vs. projecting guidance outward",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Verbs & Perspective",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"learn\" when knowledge flows INWARD into the subject’s own mind",
    "reviewTags": [
      "learn-teach",
      "perspective-verbs"
    ]
  },
  {
    "id": "do-make",
    "order": 31,
    "title": "Do vs. Make",
    "subtitle": "Running a routine process vs. assembling a tangible creation",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Fluency & Collocations",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"do\" for running tasks, chores, work, or non-physical routines (\"do homework\", \"do the dishes\")",
    "reviewTags": [
      "do-make",
      "collocations"
    ]
  },
  {
    "id": "lose-miss",
    "order": 32,
    "title": "Lose vs. Miss",
    "subtitle": "Dropping possession of an item vs. arriving after a moving window closes",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Space & Timing Vocabulary",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"lose\" when something in your grip disappears or when you finish behind in a game",
    "reviewTags": [
      "lose-miss",
      "lexical-contrast"
    ]
  },
  {
    "id": "remember-remind",
    "order": 33,
    "title": "Remember vs. Remind",
    "subtitle": "Internal memory recall vs. an external trigger pinging your mind",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Verbs & Perspective",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"remember\" for solo internal recall inside your own head (\"I remember the code\")",
    "reviewTags": [
      "remember-remind",
      "perspective-verbs"
    ]
  },
  {
    "id": "rise-raise",
    "order": 34,
    "title": "Rise vs. Raise",
    "subtitle": "Self-powered upward buoyancy vs. external paw force lifting a target",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Force & Motion Verbs",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"rise\" (rose / risen) for self-powered upward motion with zero external object",
    "reviewTags": [
      "rise-raise",
      "intransitive"
    ]
  },
  {
    "id": "in-front-behind-between",
    "order": 35,
    "title": "In Front Of · Behind · Between",
    "subtitle": "Depth alignment and midpoints in 3D space",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Prepositions",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Separate foreground visibility (\"in front of\") from hidden rear depth (\"behind\") along the Z-axis",
    "reviewTags": [
      "spatial-depth",
      "in-front-behind-between"
    ]
  },
  {
    "id": "there-is-are",
    "order": 36,
    "title": "There Is / There Are",
    "subtitle": "Placing single items vs. groups onto an empty stage",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Sentence Structure",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"There is\" to drop one single object anchor onto a room coordinate",
    "reviewTags": [
      "there-is-are",
      "existential-anchor"
    ]
  },
  {
    "id": "win-beat",
    "order": 37,
    "title": "Win vs. Beat",
    "subtitle": "Claiming a prize or race vs. defeating a rival",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Verbs & Perspective",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Aim \"win\" at a trophy, race, game, or prize",
    "reviewTags": [
      "win-beat",
      "verb-objects"
    ]
  },
  {
    "id": "comparatives-er-more",
    "order": 38,
    "title": "Comparatives (-er / more)",
    "subtitle": "Measuring size and quality gaps between two anchors",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Grammar",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Attach \"-er\" onto compact 1-syllable scales (\"bigger\", \"smaller\", \"taller\")",
    "reviewTags": [
      "comparatives",
      "scale-gap"
    ]
  },
  {
    "id": "past-continuous-while",
    "order": 39,
    "title": "Past Continuous vs. Past Simple",
    "subtitle": "Background stream in motion interrupted by a sudden spike",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Grammar",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Frame an ongoing background activity in the past with \"was/were + -ing\"",
    "reviewTags": [
      "past-continuous",
      "interrupted-action"
    ]
  },
  {
    "id": "first-conditional",
    "order": 40,
    "title": "First Conditional (If + Present)",
    "subtitle": "Real trigger switch on the left launching a likely future outcome",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Grammar",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Build real future cause-and-effect bridges: \"If + Present Simple, ... will + base verb\"",
    "reviewTags": [
      "first-conditional",
      "clause-trigger"
    ]
  },
  {
    "id": "look-phrasals",
    "order": 41,
    "title": "Look Up At · Look Into · Look After",
    "subtitle": "Steering the gaze and care vector with 3D particles",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Phrasal Verbs",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Aim \"look up at\" as an upward gaze ray locked onto an elevated target coordinate",
    "reviewTags": [
      "phrasal-verbs",
      "look-particles"
    ]
  },
  {
    "id": "used-to-habits",
    "order": 42,
    "title": "Used To & Past Habits",
    "subtitle": "Old loops left behind on the past timeline vs. present habits",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Grammar",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"used to + base verb\" for repeated past routines or states that stopped before now",
    "reviewTags": [
      "used-to",
      "past-habits"
    ]
  },
  {
    "id": "a-an-the",
    "order": 43,
    "title": "A · An · The (Intro)",
    "subtitle": "Packaging any item vs. locking onto a specific target",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Spatial Packaging",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"a\" or \"an\" to pack one unspecified item out of a group (\"a box\", \"an apple\")",
    "reviewTags": [
      "articles",
      "a-an-the",
      "a1-roadmap"
    ]
  },
  {
    "id": "this-that-these-those",
    "order": 44,
    "title": "This · That · These · Those",
    "subtitle": "Near reach vs. far laser + 1 unit vs. 2+ cluster",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Reach & Quantity",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"this\" (1 item) and \"these\" (2+ items) inside your close paw-reach zone",
    "reviewTags": [
      "demonstratives",
      "this-that-these-those",
      "a1-roadmap"
    ]
  },
  {
    "id": "plural-nouns",
    "order": 45,
    "title": "Regular & Irregular Plurals",
    "subtitle": "Packing 2+ items into a cluster (-s / -es / shape shifts)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Multi-Unit Clusters",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Add -s to pack most single objects into a plural cluster (cat -> cats)",
    "reviewTags": [
      "plurals",
      "plural-nouns",
      "a1-roadmap"
    ]
  },
  {
    "id": "have-got-possession",
    "order": 46,
    "title": "Have / Have Got",
    "subtitle": "Roles in a scene: speaker, listener, and one third-party target",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Possession Zone",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Match have (got) to speaker/listener/plural roles (I, you, we, they)",
    "reviewTags": [
      "possession",
      "have-got-possession",
      "a1-roadmap"
    ]
  },
  {
    "id": "possessive-adjectives",
    "order": 47,
    "title": "My · Your · His · Her · Its · Their",
    "subtitle": "Attaching an owner-tag straight onto an object",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Owner Tags",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Lock each owner-tag directly before an object (\"my bowl\", \"its tail\", \"their box\")",
    "reviewTags": [
      "possessives",
      "possessive-adjectives",
      "a1-roadmap"
    ]
  },
  {
    "id": "negatives-do-does",
    "order": 48,
    "title": "Don’t / Doesn’t Statements",
    "subtitle": "Blocking an action vector with a do/does shield",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Negative Shield",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Insert \"don’t\" before action verbs for I, you, we, they",
    "reviewTags": [
      "present-negatives",
      "negatives-do-does",
      "a1-roadmap"
    ]
  },
  {
    "id": "yes-no-questions-be",
    "order": 49,
    "title": "Questions with Am / Is / Are",
    "subtitle": "Swapping the BE anchor to the front doorway",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Front Flip (BE)",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Launch a yes/no state question by sliding \"am / is / are\" ahead of the subject",
    "reviewTags": [
      "questions",
      "yes-no-questions-be",
      "a1-roadmap"
    ]
  },
  {
    "id": "yes-no-questions-do",
    "order": 50,
    "title": "Do / Does Questions",
    "subtitle": "Sending a DO/DOES scout ahead of an action verb",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Action Scout (DO/DOES)",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Send \"Do\" to the front for I, you, we, they before an action verb",
    "reviewTags": [
      "questions",
      "yes-no-questions-do",
      "a1-roadmap"
    ]
  },
  {
    "id": "wh-questions-basic",
    "order": 51,
    "title": "Who · What · Where · When",
    "subtitle": "Aiming a missing-piece radar beam at the front",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Missing-Slot Radar",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Match Who (actor), What (object/action), Where (3D place), and When (time coordinate)",
    "reviewTags": [
      "wh-questions",
      "wh-questions-basic",
      "a1-roadmap"
    ]
  },
  {
    "id": "can-ability",
    "order": 52,
    "title": "Can / Can’t for Ability",
    "subtitle": "Power switch enabling or blocking a physical feat",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Power Switch",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"can\" + clean action to show physical power or skill for ANY actor (never \"cans\" or \"can to\")",
    "reviewTags": [
      "can-ability",
      "modals-intro",
      "a1-roadmap"
    ]
  },
  {
    "id": "imperatives",
    "order": 53,
    "title": "Polite Requests & Commands",
    "subtitle": "Firing a direct action signal from you -> target right now",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Direct Launch Signal",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Start commands directly with a clean bare action (\"Sit!\", \"Open the box!\")—no subject needed",
    "reviewTags": [
      "imperatives",
      "commands",
      "a1-roadmap"
    ]
  },
  {
    "id": "object-pronouns",
    "order": 54,
    "title": "Me · You · Him · Her · It · Us · Them",
    "subtitle": "Launcher forms (front) vs. Receiver forms (target end)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Target Receivers",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Place launcher pronouns (I, he, she, we, they) BEFORE the action vector",
    "reviewTags": [
      "object-pronouns",
      "pronoun-slots",
      "a1-roadmap"
    ]
  },
  {
    "id": "adverbs-of-frequency",
    "order": 55,
    "title": "Always · Usually · Sometimes · Never",
    "subtitle": "Dialing habit density onto the timeline (100% -> 0%)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Timeline Habit Dial",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Rank habit density cleanly: always (100%) > usually > often > sometimes > never (0%)",
    "reviewTags": [
      "frequency-adverbs",
      "adverbs-of-frequency",
      "a1-roadmap"
    ]
  },
  {
    "id": "present-continuous-now",
    "order": 56,
    "title": "Present Continuous Right Now",
    "subtitle": "Camera live-stream: am/is/are + live -ing motion",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Live Motion Frame",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Capture actions happening RIGHT NOW with two locked parts: am/is/are + action-ing",
    "reviewTags": [
      "present-continuous",
      "present-continuous-now",
      "a1-roadmap"
    ]
  },
  {
    "id": "telling-the-time",
    "order": 57,
    "title": "Clock Times & Daily Schedule",
    "subtitle": "Pinning exact ticks on the clock dial with AT",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Clock Coordinate Pin",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Read exact hours (\"seven o’clock\"), half hours (\"half past seven\"), and quarters (\"quarter past / to\")",
    "reviewTags": [
      "clock-time",
      "telling-the-time",
      "a1-roadmap"
    ]
  },
  {
    "id": "numbers-dates-seasons",
    "order": 58,
    "title": "Ordinals, Dates & Seasons",
    "subtitle": "Line positions (1st, 2nd, 3rd) + Calendar Tile (ON) vs. Wide Season/Month Box (IN)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Calendar Grid",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Rank spots in a line using ordinals: 1st (first), 2nd (second), 3rd (third), 4th (fourth)",
    "reviewTags": [
      "dates-seasons",
      "numbers-dates-seasons",
      "a1-roadmap"
    ]
  },
  {
    "id": "family-friends-vocab",
    "order": 59,
    "title": "People, Pets & Daily Introductions",
    "subtitle": "Connecting social nodes in a room with names, ages, and links",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Social Bridges",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Introduce people and pets naturally using \"This is my friend / sister / cat\"",
    "reviewTags": [
      "family-friends-vocab",
      "introductions",
      "a1-roadmap"
    ]
  },
  {
    "id": "rooms-furniture",
    "order": 60,
    "title": "Rooms & Everyday Furniture",
    "subtitle": "Mapping 3D containers (rooms) and contact surfaces (furniture)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Home Diorama Map",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Distinguish 3D enclosed rooms (in the kitchen, in the bedroom) from open furniture tops (on the sofa, on the rug)",
    "reviewTags": [
      "rooms-furniture",
      "home-space",
      "a1-roadmap"
    ]
  },
  {
    "id": "food-drink-countable",
    "order": 61,
    "title": "Some / Any with Food & Bowls",
    "subtitle": "Countable pieces vs. fluid/mass amounts + positive SOME vs. open ANY",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Countable vs. Mass",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Separate countable individual items (three biscuits, two apples) from continuous mass liquids/foods (milk, water, rice)",
    "reviewTags": [
      "some-any",
      "food-drink-countable",
      "a1-roadmap"
    ]
  },
  {
    "id": "like-love-hate-ing",
    "order": 62,
    "title": "Like / Love / Hate + -ing",
    "subtitle": "Aiming your feeling-meter onto an ongoing activity (-ing)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Feeling Meter + Activity",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Turn any activity into a thing you enjoy or dislike by snapping -ing onto it (\"loves sleeping\")",
    "reviewTags": [
      "preferences",
      "like-love-hate-ing",
      "a1-roadmap"
    ]
  },
  {
    "id": "conjunctions-and-but-so",
    "order": 63,
    "title": "And · But · Because · So",
    "subtitle": "Four mechanical bridges: add (+), clash (↔), cause (◀), result (▶)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Logical Bridges",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Add matching ideas forward with AND (+)",
    "reviewTags": [
      "conjunctions",
      "conjunctions-and-but-so",
      "a1-roadmap"
    ]
  },
  {
    "id": "past-simple-was-were",
    "order": 64,
    "title": "Was / Were in the Past",
    "subtitle": "Yesterday’s locations & moods on the BE timeline",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Past BE States",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Shift \"am / is\" into the past as WAS (I, he, she, it)",
    "reviewTags": [
      "past-be",
      "past-simple-was-were",
      "a1-roadmap"
    ]
  },
  {
    "id": "past-simple-regular",
    "order": 65,
    "title": "Past Simple Regular (-ed)",
    "subtitle": "Stamping finished motion vectors onto the past timeline (-ed / didn’t)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Finished Action Stamp",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Stamp regular finished actions with -ed for ALL actors (jumped, walked, played, waited)",
    "reviewTags": [
      "past-simple-regular",
      "finished-actions",
      "a1-roadmap"
    ]
  },
  {
    "id": "past-simple-irregular",
    "order": 66,
    "title": "Common Irregular Past Verbs",
    "subtitle": "High-speed core shifts: went, saw, ate, found, took, came, made",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Core Shape Shifts",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use top high-frequency irregular past shapes cleanly: go->went, see->saw, eat->ate, find->found, take->took",
    "reviewTags": [
      "irregular-past",
      "past-simple-irregular",
      "a1-roadmap"
    ]
  },
  {
    "id": "going-to-plans",
    "order": 67,
    "title": "Be Going To for Plans",
    "subtitle": "Aiming a forward launch ramp (am/is/are + going to + action)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Future Launch Ramp",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Build future plans on the full 3-part ramp: [am/is/are] + [going to] + [bare action]",
    "reviewTags": [
      "going-to",
      "going-to-plans",
      "a1-roadmap"
    ]
  },
  {
    "id": "adjective-order-basic",
    "order": 68,
    "title": "Describing Size & Color",
    "subtitle": "Outer frame before material tint: Size -> Color -> Object",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Visual Layer Order",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Stack visual layers from outer outline to surface paint: Size BEFORE Color (\"a small mint box\")",
    "reviewTags": [
      "adjective-order",
      "adjective-order-basic",
      "a1-roadmap"
    ]
  },
  {
    "id": "shopping-prices",
    "order": 69,
    "title": "How Much / How Many",
    "subtitle": "Counting separate blocks (How many) vs. measuring total flow/price (How much)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Count vs. Price Radar",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Ask about separate countable items with \"How many + plural item + are there?\"",
    "reviewTags": [
      "how-much-many",
      "shopping-prices",
      "a1-roadmap"
    ]
  },
  {
    "id": "weather-expressions",
    "order": 70,
    "title": "Weather & Dressing Properly",
    "subtitle": "Anchor the sky state with \"It is...\" before stepping outside",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Atmosphere Anchor",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Anchor every weather condition onto dummy subject \"It is...\" (\"It is sunny / windy / cold\")",
    "reviewTags": [
      "weather",
      "weather-expressions",
      "a1-roadmap"
    ]
  },
  {
    "id": "days-of-the-week-daily-meals",
    "order": 71,
    "title": "Days of the Week & Daily Meals",
    "subtitle": "Pinning events onto calendar day tiles (ON Monday) + meal slots (for breakfast)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Day Tiles & Meals",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Pin all seven days onto flat calendar tiles using ON + Capital Letter (\"on Monday\", \"on Friday\")",
    "reviewTags": [
      "days-meals",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "colors-shapes-common-objects",
    "order": 72,
    "title": "Colors, Shapes & Common Objects",
    "subtitle": "Tagging geometry (round, square) and surface tint onto studio objects",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Visual Geometry",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Describe geometry cleanly: round (ball/bowl), square (box/tile), flat (rug/table), long (ribbon)",
    "reviewTags": [
      "colors-shapes",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "classroom-objects-study-verbs",
    "order": 73,
    "title": "Classroom Objects & Study Verbs",
    "subtitle": "Directing attention energy onto books, desks, pens, and boards",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Study Focus Vectors",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Name essential classroom tools: desk, notebook, book, pen, pencil, board, bag",
    "reviewTags": [
      "classroom-vocab",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "body-parts-animal-features",
    "order": 74,
    "title": "Body Parts & Animal Features",
    "subtitle": "Mapping parts onto a 3D creature (ears, paws, tail, wings, beak)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Creature Anatomy",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Name everyday head and body parts: head, eyes, ears, nose, mouth, legs, feet",
    "reviewTags": [
      "body-animals",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "clothes-seasonal-items",
    "order": 75,
    "title": "Clothes & Seasonal Items",
    "subtitle": "Wearing an active layer (is wearing) vs. putting on / taking off",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Outer Gear Layers",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Name everyday items: shirt, coat, jacket, sweater, hat, scarf, dress, and paired items (shoes, socks, pants/jeans, glasses)",
    "reviewTags": [
      "clothes-seasonal",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "transport-words-bus-train-bike",
    "order": 76,
    "title": "Transport Words (Bus, Train, Bike)",
    "subtitle": "Travel method channel (BY bus) vs. surface/steps (ON foot)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Travel Channels",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Name everyday transport vehicles: bus, train, car, bike/bicycle, plane, boat",
    "reviewTags": [
      "transport-words",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "action-verbs-around-the-house",
    "order": 77,
    "title": "Action Verbs Around the House",
    "subtitle": "Physical energy in every room: wash, clean, cook, open, close, sleep, rest",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Home Motion Vectors",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Match core daily house verbs to their exact physical motion: open/close, wash/clean, cook, sweep, sleep, rest",
    "reviewTags": [
      "house-actions",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "numbers-1-100-telling-age",
    "order": 78,
    "title": "Numbers 1–100 & Telling Age",
    "subtitle": "Distinguishing -TEEN (13–19) vs. -TY (30–90) + anchoring age on BE",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Scale & Age Coordinates",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Separate -TEEN pulses (thirteen..nineteen) cleanly from tens -TY blocks (thirty..ninety)",
    "reviewTags": [
      "numbers-age",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "feelings-basics-happy-sad-hungry-tired",
    "order": 79,
    "title": "Feelings Basics (Happy, Sad, Hungry, Tired)",
    "subtitle": "Internal energy gauges anchored onto BE (is happy / hungry / tired / surprised)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Mood & Energy Gauges",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Anchor physical and emotional states onto BE: happy, sad, hungry, thirsty, tired, sleepy, scared, surprised",
    "reviewTags": [
      "feelings-basics",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "greeting-saying-goodbye",
    "order": 80,
    "title": "Greeting & Saying Goodbye",
    "subtitle": "Opening an arrival wave (Hello / Good morning) vs. closing departure (Goodbye / See you)",
    "estimatedLevel": "A1",
    "levelLabel": "A1 · Threshold Signals",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Match greetings cleanly to the time window: Good morning (AM), Good afternoon (PM), Good evening (arrival), Good night (bedtime departure)",
    "reviewTags": [
      "greetings-farewells",
      "vocabulary",
      "a1-roadmap"
    ]
  },
  {
    "id": "superlatives-est-most",
    "order": 81,
    "title": "Superlatives (-est / most)",
    "subtitle": "Crowning the #1 extreme peak across a whole group (3+)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Peak Crown",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"the + -est\" for short 1-syllable qualities and \"the most + word\" for longer multi-beat words",
    "reviewTags": [
      "superlatives",
      "superlatives-est-most",
      "a2-roadmap"
    ]
  },
  {
    "id": "as-as-comparisons",
    "order": 82,
    "title": "As ... As & Not As ... As",
    "subtitle": "Leveling a balance scale (equal) vs. dipping below (not as)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Balance Beam Scale",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Hold two objects at the exact same height on a level beam: [as] + [plain quality] + [as]",
    "reviewTags": [
      "as-as",
      "as-as-comparisons",
      "a2-roadmap"
    ]
  },
  {
    "id": "much-many-lot-few-little",
    "order": 83,
    "title": "A Lot Of · A Few · A Little",
    "subtitle": "Separate unit handfuls (a few) vs. small fluid pours (a little) vs. big piles (a lot of)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Quantity Gauges",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"a lot of / lots of\" as a universal big pile for BOTH countable units and liquid mass",
    "reviewTags": [
      "quantifiers",
      "much-many-lot-few-little",
      "a2-roadmap"
    ]
  },
  {
    "id": "someone-anyone-no-one",
    "order": 84,
    "title": "Someone · Anyone · Everyone · Nothing",
    "subtitle": "Swapping in mystery capsules (+ SOME / ?- ANY / 100% EVERY / 0% NO) with singular IS",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Mystery Capsules",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Snap a prefix (some / any / every / no) onto a target capsule (-one/-body for living, -thing for object, -where for place)",
    "reviewTags": [
      "indefinite-pronouns",
      "someone-anyone-no-one",
      "a2-roadmap"
    ]
  },
  {
    "id": "present-perfect-ever-never",
    "order": 85,
    "title": "Have You Ever...? (Experience)",
    "subtitle": "Dropping timeless badges onto your life-map up to NOW (no date stamp!)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Life-Map Archive",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Build the life-experience bridge: [have / has] + [ever / never] + [V3 experience form]",
    "reviewTags": [
      "present-perfect",
      "present-perfect-ever-never",
      "a2-roadmap"
    ]
  },
  {
    "id": "present-perfect-just-already-yet",
    "order": 86,
    "title": "Just · Already · Yet",
    "subtitle": "Timing signals right beside NOW: fresh (just), ahead of schedule (already), pending (yet)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Arrival Radar Around NOW",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Signal a moment that landed seconds ago right before NOW with JUST (\"It has just arrived\")",
    "reviewTags": [
      "just-already-yet",
      "present-perfect-just-already-yet",
      "a2-roadmap"
    ]
  },
  {
    "id": "for-since-duration",
    "order": 87,
    "title": "For vs. Since",
    "subtitle": "Measuring the length of a bar (FOR 2 hours) vs. pinning the start dot (SINCE 8:00)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Timeline Span vs. Start Pin",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Measure a total time bar or duration length with FOR (\"for ten minutes\", \"for two years\")",
    "reviewTags": [
      "for-vs-since",
      "for-since-duration",
      "a2-roadmap"
    ]
  },
  {
    "id": "will-spontaneous-decisions",
    "order": 88,
    "title": "Will for Offers & Quick Decisions",
    "subtitle": "Instant reflex spark fired RIGHT NOW on the spot (\"I’ll open the door!\")",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Instant Future Spark",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Fire spontaneous, on-the-spot decisions and helpful offers with \"I’ll / We’ll + bare action\"",
    "reviewTags": [
      "will-decisions",
      "will-spontaneous-decisions",
      "a2-roadmap"
    ]
  },
  {
    "id": "will-vs-going-to",
    "order": 89,
    "title": "Will vs. Going To",
    "subtitle": "Pre-built prior plan / visible sign (going to) vs. instant decision / opinion (will)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Pre-Plan vs. Spark",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Choose \"be going to\" when the decision was ALREADY made before speaking—or when physical clues right in front of you predict the next frame",
    "reviewTags": [
      "will-vs-going-to",
      "future-contrast",
      "a2-roadmap"
    ]
  },
  {
    "id": "should-must-have-to",
    "order": 90,
    "title": "Should · Have To · Don’t Have To",
    "subtitle": "Friendly nudge (should) vs. locked rule (have to) vs. optional freedom (don’t have to)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Force Dial: Advice vs. Rule",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Give helpful advice or gentle guidance with SHOULD / SHOULDN’T + bare action",
    "reviewTags": [
      "obligation-advice",
      "should-must-have-to",
      "a2-roadmap"
    ]
  },
  {
    "id": "adverbs-manner",
    "order": 91,
    "title": "Adjectives vs. Adverbs (-ly)",
    "subtitle": "Painting a static object (quiet cat) vs. tuning a motion vector (walks quietly)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Object Paint vs. Motion Tuner",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Use base form (quiet, careful, slow) to describe a NOUN object or state after BE (\"The cat is quiet\")",
    "reviewTags": [
      "adverbs-manner",
      "ly-modifiers",
      "a2-roadmap"
    ]
  },
  {
    "id": "go-come-direction",
    "order": 92,
    "title": "Come vs. Go",
    "subtitle": "Motion vector TOWARD speaker/listener anchor (COME) vs. AWAY to another spot (GO)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Perspective Direction Vector",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Aim motion TOWARD where the speaker or listener is anchored using COME (\"Come here!\", \"I’m coming to you\")",
    "reviewTags": [
      "come-vs-go",
      "go-come-direction",
      "a2-roadmap"
    ]
  },
  {
    "id": "put-on-take-off",
    "order": 93,
    "title": "Put On · Take Off · Try On",
    "subtitle": "Adding an outer layer (ON), peeling it away (OFF), or testing size first (TRY ON)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Contact-Layer Phrasals",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Attach gear onto your body surface with PUT ON (\"put on headphones\", \"put on a coat\")",
    "reviewTags": [
      "phrasal-verbs",
      "put-on-take-off",
      "a2-roadmap"
    ]
  },
  {
    "id": "turn-on-turn-off",
    "order": 94,
    "title": "Turn On · Turn Off · Turn Down",
    "subtitle": "Engaging a power circuit (ON), cutting current (OFF), and sliding amplitude down (DOWN)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Energy Dial & Circuit",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Flip an energy circuit active with ON and break the connection with OFF",
    "reviewTags": [
      "turn-on-turn-off",
      "phrasal-verbs",
      "a2-roadmap"
    ]
  },
  {
    "id": "wake-up-get-up",
    "order": 95,
    "title": "Wake Up · Get Up · Lie Down",
    "subtitle": "Consciousness sparks open (wake up), body rises vertically (get up), spine flattens horizontally (lie down)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Vertical Body Vectors",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Separate opening your eyes mentally (wake up) from lifting your body vertically off a surface (get up)",
    "reviewTags": [
      "wake-up-get-up",
      "phrasal-verbs",
      "a2-roadmap"
    ]
  },
  {
    "id": "verb-to-infinitive-vs-ing",
    "order": 96,
    "title": "Want To Do vs. Enjoy Doing",
    "subtitle": "Forward launch vectors (to + action) vs. ongoing sensory bubbles (-ing experience)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Launch Vector vs. Activity Cloud",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Aim forward-looking plans and desires through the launch arrow \"to\" (want to, hope to, decide to, learn to)",
    "reviewTags": [
      "infinitive-vs-ing",
      "to-vs-ing",
      "a2-roadmap"
    ]
  },
  {
    "id": "reflexive-pronouns",
    "order": 97,
    "title": "Myself · Yourself · Itself",
    "subtitle": "Boomerang action vectors looping straight back onto the actor (-self / -selves)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Boomerang Self-Loop",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Loop an action vector right back onto the exact same actor using -self (singular) or -selves (plural)",
    "reviewTags": [
      "reflexive-pronouns",
      "pronouns",
      "a2-roadmap"
    ]
  },
  {
    "id": "everybody-one-ones",
    "order": 98,
    "title": "One / Ones Substitution",
    "subtitle": "Ghost-cloning a countable item with ONE (1 unit) or ONES (2+ units) instead of repeating the word",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Smart Ghost Token",
    "category": "pronouns-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Replace a repeated singular countable object with ONE (\"the soft one\", \"a small one\")",
    "reviewTags": [
      "one-ones",
      "pronouns",
      "a2-roadmap"
    ]
  },
  {
    "id": "directions-town",
    "order": 99,
    "title": "Around Town & Directions",
    "subtitle": "Aiming movement along corridors (go straight, turn left, walk past, cross the street)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Street Vector GPS",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Project forward corridors with GO STRAIGHT ON / ALONG the street",
    "reviewTags": [
      "directions-town",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "wait-hope-expect",
    "order": 100,
    "title": "Wait For · Hope · Expect",
    "subtitle": "Holding position at a point (wait for), wishing warmly (hope), vs. reading timetable certainty (expect)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Anchor · Wish · Forecast",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Anchor your body physically in time/space with WAIT FOR + target",
    "reviewTags": [
      "wait-hope-expect",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "fun-vs-funny",
    "order": 101,
    "title": "Fun vs. Funny",
    "subtitle": "Enjoyable playground energy (fun) vs. comedy sparkle that triggers laughter (funny)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Joy Wave vs. Laughter Spark",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Describe enjoyable games, trips, and good times with FUN (also used as \"have fun\")",
    "reviewTags": [
      "fun-vs-funny",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "good-at-interested-in",
    "order": 102,
    "title": "Adjective + Preposition Pairs",
    "subtitle": "Aiming skills at a target (good AT), absorbing inside a topic (interested IN), shrinking from threat (afraid OF)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Preposition Magnets",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Aim skill targets precisely with GOOD AT / BAD AT + activity or -ing",
    "reviewTags": [
      "adjective-preposition",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "polite-requests-could-would",
    "order": 103,
    "title": "Could You...? / Would You Mind...?",
    "subtitle": "Softening force into polite invitations: open palm (Could you) vs. zero-friction bridge (Would you mind -ing)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Soft Social Vectors",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Lift blunt commands into polite requests using \"Could you + base action, please?\"",
    "reviewTags": [
      "polite-requests",
      "fluency",
      "a2-roadmap"
    ]
  },
  {
    "id": "so-neither-agreement",
    "order": 104,
    "title": "So Do I / Neither Do I",
    "subtitle": "Mirroring a partner’s positive arrow (SO + Aux + I) or zero-energy mirror (NEITHER + Aux + I)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Mirror Echo Switch",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Echo positive statements effortlessly with SO + matching engine (am / do / did / can) + I",
    "reviewTags": [
      "so-neither",
      "fluency",
      "a2-roadmap"
    ]
  },
  {
    "id": "question-tags-intro",
    "order": 105,
    "title": "Basic Question Tags",
    "subtitle": "Checking agreement with a balanced counterweight tag at the tail (+ sentence ➔ - tag, - sentence ➔ + tag)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Polarity Counterweight",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Flip sentence polarity on the tail tag so a seesaw stays balanced (+ statement -> - tag; - statement -> + tag)",
    "reviewTags": [
      "question-tags",
      "fluency",
      "a2-roadmap"
    ]
  },
  {
    "id": "feel-look-sound-seem",
    "order": 106,
    "title": "Linking Verbs + Adjectives",
    "subtitle": "Sensory bridges connecting an object straight to a state quality (look soft, sound nice, feel warm)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Sensory Mirror Bridge",
    "category": "perception",
    "estimatedMinutes": 5,
    "firstObjective": "Spot sensory bridges (look, sound, feel, smell, taste, seem) that link straight to a plain quality—never \"-ly\"!",
    "reviewTags": [
      "linking-verbs",
      "perception",
      "a2-roadmap"
    ]
  },
  {
    "id": "both-either-neither",
    "order": 107,
    "title": "Both · Either · Neither",
    "subtitle": "Two-slot selectors: ALL two (both), PICK ONE of two (either), ZERO of two (neither)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Dual-Slot Selectors",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Lock two items together in a plural pair with BOTH A AND B / BOTH boxes",
    "reviewTags": [
      "both-either-neither",
      "grammar",
      "a2-roadmap"
    ]
  },
  {
    "id": "at-home-at-school-at-work",
    "order": 108,
    "title": "At Home · At School · At Work",
    "subtitle": "Pinning a person onto a functional station on the map (AT) vs. sitting inside physical walls (IN)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Activity Map Pins",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Pin everyday functional stations with zero article: at home, at school, at work",
    "reviewTags": [
      "at-home-at-school-at-work",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "in-the-street-vs-on-the-street",
    "order": 109,
    "title": "In the Street vs. On the Street",
    "subtitle": "Inside a walled street canyon (IN the street) vs. sitting along the road strip/surface (ON the street)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Canyon Volume vs. Road Surface",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "See a street as a walled corridor/channel with children or cats playing IN the street (especially British focus)",
    "reviewTags": [
      "in-on-street",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "arrive-in-vs-arrive-at",
    "order": 110,
    "title": "Arrive In vs. Arrive At",
    "subtitle": "Landing inside a giant city/country container (arrive IN) vs. touching a pinpoint spot (arrive AT)—never \"arrive to\"!",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Container Landing vs. Pin Touch",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Drop inside a wide region, city, or country with ARRIVE IN (\"arrive in London\", \"arrive in Japan\")",
    "reviewTags": [
      "arrive-in-at",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "by-car-vs-on-foot",
    "order": 111,
    "title": "By Car vs. On Foot",
    "subtitle": "Riding inside a bare transport system (BY car/train) vs. stepping onto the ground yourself (ON foot)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Vehicle Mode vs. Surface Step",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Name general travel mode with zero article: BY car, BY bus, BY train, BY bike, BY plane",
    "reviewTags": [
      "by-car-on-foot",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "wait-at-vs-wait-for-vs-wait-until",
    "order": 112,
    "title": "Wait At vs. Wait For vs. Wait Until",
    "subtitle": "Your pause spot (AT the door), your wanted target (FOR the bus), and your timer cutoff (UNTIL 5 PM)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Place · Target · Deadline",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Pin WHERE your paws stand waiting with WAIT AT + place pin (\"wait at the door\", \"wait at the bus stop\")",
    "reviewTags": [
      "wait-at-for-until",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "listen-to-vs-hear-about",
    "order": 113,
    "title": "Listen To vs. Hear About",
    "subtitle": "Aiming your active ear radar onto a source (listen TO) vs. catching floating news around a topic (hear ABOUT)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Active Aim vs. News Halo",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Aim deliberate attention straight onto sound with LISTEN TO + sound source (never drop \"to\"!)",
    "reviewTags": [
      "listen-to-hear-about",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "talk-to-vs-talk-about",
    "order": 114,
    "title": "Talk To vs. Talk About",
    "subtitle": "Aiming your voice vector at a person (talk TO) vs. circling a topic (talk ABOUT)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Voice Target vs. Topic Cloud",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Direct speech vectors straight toward a listener with TALK TO / SPEAK TO (\"talk to my friend\")",
    "reviewTags": [
      "talk-to-talk-about",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "ask-for-vs-ask-about",
    "order": 115,
    "title": "Ask For vs. Ask About",
    "subtitle": "Holding paws out to receive an item (ask FOR) vs. seeking information around a topic (ask ABOUT)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Request Hand vs. Info Radar",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Extend an open hand to request an object, favor, or help with ASK FOR (\"ask for water\", \"ask for help\")",
    "reviewTags": [
      "ask-for-ask-about",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "belong-to-depend-on-consist-of",
    "order": 116,
    "title": "Belong To · Depend On · Consist Of",
    "subtitle": "Ownership arrow (belong TO), weight resting atop support (depend ON), parts built out of material (consist OF)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Structural Forces & Links",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Point an ownership arrow straight from an object back to its owner with BELONG TO (no continuous \"-ing\"!)",
    "reviewTags": [
      "belong-depend-consist",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "next-to-near-far-from",
    "order": 117,
    "title": "Next To · Near · Far From",
    "subtitle": "Measuring 3D gap distance: touching shoulder-to-shoulder (NEXT TO), close orbit (NEAR), vs. wide separation (FAR FROM)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Proximity Radius Scale",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Lock zero-gap side-by-side contact with NEXT TO / BESIDE (\"next to the box\"—never \"next the box\")",
    "reviewTags": [
      "next-near-far",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "inside-vs-outside",
    "order": 118,
    "title": "Inside vs. Outside",
    "subtitle": "Crossing the 3D container boundary: enclosed within walls (INSIDE) vs. beyond the outer shell (OUTSIDE)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Shell Boundary Contrast",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Highlight clear shelter inside four walls or a closed box with INSIDE (stronger boundary focus than \"in\")",
    "reviewTags": [
      "inside-outside",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "upstairs-vs-downstairs",
    "order": 119,
    "title": "Upstairs vs. Downstairs",
    "subtitle": "Vertical multi-floor elevator vectors inside a building: rising UPstairs vs. descending DOWNstairs",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Multi-Floor Verticality",
    "category": "prepositions",
    "estimatedMinutes": 5,
    "firstObjective": "Track upward climbing or upper-floor location with UPSTAIRS (NO \"to\", NO \"at\"!)",
    "reviewTags": [
      "upstairs-downstairs",
      "prepositions",
      "a2-roadmap"
    ]
  },
  {
    "id": "big-large-huge-tiny",
    "order": 120,
    "title": "Big · Large · Huge · Tiny",
    "subtitle": "Zooming physical volume across 3D scale: micro speck (TINY), broad capacity (LARGE), strong everyday size (BIG), giant skyscraper (HUGE)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · 3D Volume Scale",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Rank physical size along one clear 3D scale: TINY < SMALL < BIG / LARGE < HUGE",
    "reviewTags": [
      "big-large-huge-tiny",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "quick-vs-fast-vs-early",
    "order": 121,
    "title": "Quick vs. Fast vs. Early",
    "subtitle": "Short stopwatch burst (QUICK), high speed km/h (FAST), vs. arriving ahead of the clock mark (EARLY)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Duration · Velocity · Clock Lead",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Measure high movement speed (km/h) with FAST—remembering BOTH quality AND motion forms are identical: FAST (never \"fastly\"!)",
    "reviewTags": [
      "quick-fast-early",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "hard-vs-hardly",
    "order": 122,
    "title": "Hard vs. Hardly",
    "subtitle": "Full solid impact 100% effort (HARD) vs. near-zero trace 5% energy (HARDLY = almost not!)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · 100% Force vs. 5% Trace",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Express strong 100% effort or solid surface texture with HARD (\"study hard\", \"rain hard\", \"hard wood\")",
    "reviewTags": [
      "hard-hardly",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "late-vs-lately",
    "order": 123,
    "title": "Late vs. Lately",
    "subtitle": "Arriving past the clock target (LATE) vs. scanning the recent past window up to NOW (LATELY = recently)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Clock Overrun vs. Recent Window",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Pin arrival AFTER a scheduled clock time with LATE (\"arrive late\"—zero \"-ly\"!)",
    "reviewTags": [
      "late-lately",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "quiet-vs-quite",
    "order": 124,
    "title": "Quiet vs. Quite",
    "subtitle": "Decibel silence in the room (QUIET — ends in -ET) vs. medium-to-strong dial booster (QUITE — ends in -TE)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Decibel Silence vs. Dial Booster",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Spot acoustic calm (near-zero decibels, gentle sound) with two-beat QUIET (qui-et)",
    "reviewTags": [
      "quiet-quite",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "alone-vs-lonely",
    "order": 125,
    "title": "Alone vs. Lonely",
    "subtitle": "Headcount = 1 in physical space (ALONE) vs. empty-heart ache longing for company (LONELY)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Headcount (1) vs. Heart Signal",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Count physical presence with ALONE (headcount = 1; peaceful OR neutral, never placed before a noun!)",
    "reviewTags": [
      "alone-lonely",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "fun-vs-funny-practice",
    "order": 126,
    "title": "Fun vs. Funny Practice",
    "subtitle": "Live contrast drills: sorting thrilling activities (FUN) from comedy surprises (FUNNY) in real-world scenes",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Joy vs. Comedy Drills",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Make split-second choices between enjoyable excitement (\"a fun trip\", \"more fun\") and comedic humor (\"a funny face\")",
    "reviewTags": [
      "fun-funny-practice",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "job-vs-work",
    "order": 127,
    "title": "Job vs. Work",
    "subtitle": "One countable role badge you hold (A JOB) vs. continuous energy/effort mass (WORK—never \"a work\"!)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Role Slot (1) vs. Effort Flow",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Package specific paid roles or clear single tasks inside \"a/an\" + plural \"-s\" with JOB (\"a good job\", \"two part-time jobs\")",
    "reviewTags": [
      "job-work",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "travel-trip-journey",
    "order": 128,
    "title": "Travel · Trip · Journey",
    "subtitle": "General motion/concept (TRAVEL), round-trip loop there-and-back (A TRIP), vs. long Point A → Point B route (A JOURNEY)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Motion · Loop · Long Line",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Use TRAVEL as an action verb (\"travel by plane\") or uncountable big concept (\"love travel\"—NO \"a travel\"!)",
    "reviewTags": [
      "travel-trip-journey",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "house-vs-home",
    "order": 129,
    "title": "House vs. Home",
    "subtitle": "Physical brick-and-roof shell (A HOUSE) vs. your warm belonging anchor/base (HOME—no \"to\" on motion!)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Brick Shell vs. Warm Anchor",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Point to the literal wooden/brick building structure with A HOUSE (\"paint the house\", \"two houses\")",
    "reviewTags": [
      "house-home",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "cloth-vs-clothes",
    "order": 130,
    "title": "Cloth vs. Clothes",
    "subtitle": "Raw fabric sheet or wiping rag (CLOTH) vs. wearable outfits ALWAYS in plural (CLOTHES + ARE)",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Raw Fabric vs. Wearable Outfit",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Picture raw woven fabric material (\"cotton cloth\") or 1 small cleaning rag (\"a soft cloth\") with CLOTH",
    "reviewTags": [
      "cloth-clothes",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "cook-vs-cooker",
    "order": 131,
    "title": "Cook vs. Cooker",
    "subtitle": "Living person/cat preparing meals (A COOK) vs. metal kitchen stove machine (A COOKER)—never call a person a cooker!",
    "estimatedLevel": "A2",
    "levelLabel": "A2 · Living Chef vs. Stove Machine",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Spot the living person/chef who prepares food: A COOK (identical spelling to the action \"to cook\"!)",
    "reviewTags": [
      "cook-cooker",
      "vocabulary",
      "a2-roadmap"
    ]
  },
  {
    "id": "b1-reported-indirect-questions",
    "order": 132,
    "title": "Reported Speech & Indirect Questions",
    "subtitle": "Statement word order inside embedded questions (where the bowl was)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Frame Shift & Rail Alignment",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Straighten question word order back into [Actor + Action] inside indirect and reported questions",
    "reviewTags": [
      "reported-speech",
      "indirect-questions",
      "b1-complex-grammar"
    ]
  },
  {
    "id": "reported-speech-statements",
    "order": 133,
    "title": "Reported Speech Basics",
    "subtitle": "He said he was hungry",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Echoing From Another Speaker Frame",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Shift first-person pronouns (\"I\", \"my\") to match the new speaker camera (\"he\", \"she\", \"it\", \"their\")",
    "reviewTags": [
      "reported-speech",
      "reported-speech-statements",
      "b1-roadmap"
    ]
  },
  {
    "id": "reported-questions-requests",
    "order": 134,
    "title": "Reported Questions & Requests",
    "subtitle": "She asked where the box was",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Inquiry Relay & Force Requests",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Report wh-questions with [asked + wh-word + Actor + Backshifted Action] and zero question marks",
    "reviewTags": [
      "reported-questions",
      "reported-questions-requests",
      "b1-roadmap"
    ]
  },
  {
    "id": "indirect-questions-polite",
    "order": 135,
    "title": "Do You Know Where...? / Could You Tell Me...",
    "subtitle": "Polite embedded questions",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Softening the Entry Frame",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Open polite conversations with soft lead-ins (\"Do you know...\", \"Could you tell me...\", \"I wonder...\")",
    "reviewTags": [
      "indirect-questions",
      "indirect-questions-polite",
      "b1-roadmap"
    ]
  },
  {
    "id": "be-used-to-get-used-to",
    "order": 136,
    "title": "Be Used To / Get Used To + -ing",
    "subtitle": "Becoming comfortable with something",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Equilibrium vs. Adapting to New Terrain",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Recognize \"to\" here as a directional preposition landing on a noun or -ing activity (never bare verb)",
    "reviewTags": [
      "used-to-contrast",
      "be-used-to-get-used-to",
      "b1-roadmap"
    ]
  },
  {
    "id": "present-perfect-continuous",
    "order": 137,
    "title": "Present Perfect Continuous",
    "subtitle": "How long an activity has been happening",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Continuous Motion Vector Reaching NOW",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Trace an unbroken motion/activity stream from a past start right up into [t=NOW] using have/has been + -ing",
    "reviewTags": [
      "present-perfect-continuous",
      "tenses",
      "b1-roadmap"
    ]
  },
  {
    "id": "past-perfect-sequence",
    "order": 138,
    "title": "Past Perfect (Earlier Past)",
    "subtitle": "Ordering two past events clearly",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Anchoring Milestone [-2] Behind Checkpoint [-1]",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Anchor an earlier finished milestone behind a past checkpoint using [had + V3]",
    "reviewTags": [
      "past-perfect",
      "past-perfect-sequence",
      "b1-roadmap"
    ]
  },
  {
    "id": "defining-relative-clauses",
    "order": 139,
    "title": "Who · Which · That · Where",
    "subtitle": "Defining relative clauses",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Target-Lock Identifier Tags",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Lock onto the exact target noun using who (beings), which/that (things), and where (places)",
    "reviewTags": [
      "defining-relatives",
      "defining-relative-clauses",
      "b1-roadmap"
    ]
  },
  {
    "id": "non-defining-relative-clauses",
    "order": 140,
    "title": "Extra-Information Relative Clauses",
    "subtitle": "Adding background detail with commas",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Comma-Padded Sidecar Pod",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Recognize already-unique anchors (\"Professor Whiskers\", \"my green bowl\") that take comma-padded extra info",
    "reviewTags": [
      "non-defining-relatives",
      "non-defining-relative-clauses",
      "b1-roadmap"
    ]
  },
  {
    "id": "whose-whom-where-relatives",
    "order": 141,
    "title": "Whose · Where · When in Relative Clauses",
    "subtitle": "Showing possession, place & time inside noun clauses",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Ownership Cable & Space/Time Anchors",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Link an owner to its belonging smoothly using \"whose + noun\" without keeping \"its/his/her\"",
    "reviewTags": [
      "whose-relatives",
      "whose-whom-where-relatives",
      "b1-roadmap"
    ]
  },
  {
    "id": "passive-voice-present-past",
    "order": 142,
    "title": "Passive Voice (Is Made / Was Found)",
    "subtitle": "When the receiver is the focus",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Pedestal Spotlight (Present & Past Passive)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Promote the target receiver onto the center pedestal using [is/are + V3] for routines and [was/were + V3] for past events",
    "reviewTags": [
      "passive-voice",
      "passive-voice-present-past",
      "b1-roadmap"
    ]
  },
  {
    "id": "passive-by-agent-vs-with",
    "order": 143,
    "title": "Passive Agent (By) vs. Instrument (With)",
    "subtitle": "Was opened by the cat vs. was propped with a book",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Origin Emitter (by) vs. Contact Tool (with)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Separate the force source/doer (\"by the cat\", \"by the wind\") from the passive tool held in contact (\"with a spoon\", \"with a book\")",
    "reviewTags": [
      "by-vs-with",
      "passive-by-agent-vs-with",
      "b1-roadmap"
    ]
  },
  {
    "id": "second-conditional",
    "order": 144,
    "title": "Second Conditional (Hypothetical)",
    "subtitle": "If the cat could fly...",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Floating Sky-Track (Unreal Present/Future)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Signal an unreal/imagined present or future world using [If + Past Simple] ──▶ [would/could + V1]",
    "reviewTags": [
      "second-conditional",
      "conditionals",
      "b1-roadmap"
    ]
  },
  {
    "id": "zero-first-second-conditional-map",
    "order": 145,
    "title": "Zero · First · Second Conditional Map",
    "subtitle": "Facts vs. likely plans vs. imagined scenes",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · 3-Track Branching Switchboard",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Route any \"if\" sentence onto its exact physical track: Law of Nature (0), Live Plan (1), or Unreal Sky-Track (2)",
    "reviewTags": [
      "conditional-map",
      "zero-first-second-conditional-map",
      "b1-roadmap"
    ]
  },
  {
    "id": "in-case-vs-if",
    "order": 146,
    "title": "In Case vs. If",
    "subtitle": "Preparing ahead vs. waiting for condition",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Proactive Shield vs. Reactive Trigger",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"in case\" when taking a proactive precaution NOW regardless of whether the event happens later",
    "reviewTags": [
      "in-case-vs-if",
      "conditionals",
      "b1-roadmap"
    ]
  },
  {
    "id": "have-something-done",
    "order": 147,
    "title": "Have / Get Something Done",
    "subtitle": "Arranging a service",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Delegated Force Through an Object",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Contrast doing a task yourself (\"We painted the table\") with arranging a pro service (\"We had the table painted\")",
    "reviewTags": [
      "causative",
      "have-something-done",
      "b1-roadmap"
    ]
  },
  {
    "id": "despite-although-however",
    "order": 148,
    "title": "Although · Even Though · Despite · In Spite Of",
    "subtitle": "Contrast connectors & grammar",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Resistance Coupling (Full Clause vs. Noun Block)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Couple full [Actor + Action] clauses onto \"Although / Even though\"",
    "reviewTags": [
      "contrast-connectors",
      "despite-although-however",
      "b1-roadmap"
    ]
  },
  {
    "id": "so-such-contrast",
    "order": 149,
    "title": "So + Adj vs. Such + Noun Phrase",
    "subtitle": "Adding natural emphasis",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Laser Dial (SO) vs. Container Amplifier (SUCH)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Aim \"so\" directly at a bare quality or manner (\"so small\", \"so quietly\") without any trailing noun",
    "reviewTags": [
      "so-such",
      "so-such-contrast",
      "b1-roadmap"
    ]
  },
  {
    "id": "gerunds-as-subjects",
    "order": 150,
    "title": "Verb + -ing as Subject",
    "subtitle": "Listening carefully helps!",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Packing an Action Into a Launch Block",
    "category": "sentence-structure",
    "estimatedMinutes": 5,
    "firstObjective": "Turn any activity into an object-like subject block by adding \"-ing\" at slot 0 (\"Listening carefully helps\")",
    "reviewTags": [
      "gerund-subjects",
      "gerunds-as-subjects",
      "b1-roadmap"
    ]
  },
  {
    "id": "remember-stop-try-patterns",
    "order": 151,
    "title": "Stop Doing vs. Stop To Do",
    "subtitle": "Meaning changes with -ing vs. to",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Backward Loop (-ing) vs. Forward Arrow (to)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"-ing\" for an ongoing/past loop already running (\"stop climbing\", \"remember locking\")",
    "reviewTags": [
      "verb-patterns-meaning",
      "remember-stop-try-patterns",
      "b1-roadmap"
    ]
  },
  {
    "id": "make-let-allow",
    "order": 152,
    "title": "Make · Let · Allow",
    "subtitle": "Permission vs. obligation structures",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Direct Push/Gate (Bare Verb) vs. Formal Rail (To-Verb)",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Use bare infinitive (NO \"to\") directly after active \"make\" and \"let\" (\"let the cat nap\", \"made him wait\")",
    "reviewTags": [
      "make-let-allow",
      "causative-verbs",
      "b1-roadmap"
    ]
  },
  {
    "id": "lend-borrow-owe-pay",
    "order": 153,
    "title": "Money & Exchange Verbs",
    "subtitle": "Lend, borrow, owe, afford, charge",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Bidirectional Value Vectors & Prepositions",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Route outward loans (lend TO), inward loans (borrow FROM), lingering debts (owe TO), price demands (charge FOR), and budget capacity (can afford)",
    "reviewTags": [
      "money-verbs",
      "lend-borrow-owe-pay",
      "b1-roadmap"
    ]
  },
  {
    "id": "bring-take-fetch-carry",
    "order": 154,
    "title": "Bring · Take · Fetch · Carry",
    "subtitle": "Four nuanced transport verbs",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · 3D Transport Vectors (Toward, Away, Round-Trip, Load)",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Aim \"bring\" toward the speaker/listener’s destination and \"take\" away from here to another point",
    "reviewTags": [
      "transport-verbs",
      "bring-take-fetch-carry",
      "b1-roadmap"
    ]
  },
  {
    "id": "see-watch-notice-stare",
    "order": 155,
    "title": "Ways of Looking & Seeing",
    "subtitle": "Glance, stare, watch, notice, spot",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Gaze Beam Duration, Focus & Motion Tracking",
    "category": "perception",
    "estimatedMinutes": 6,
    "firstObjective": "Measure gaze beam width and time: flash pulse (glance), locked unblinking beam (stare), dynamic motion tracker (watch)",
    "reviewTags": [
      "perception-looking",
      "see-watch-notice-stare",
      "b1-roadmap"
    ]
  },
  {
    "id": "hear-overhear-eavesdrop",
    "order": 156,
    "title": "Ways of Hearing & Listening",
    "subtitle": "Catch, hear, overhear, tune in",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Acoustic Antenna Direction (Passive, Accidental, Deliberate)",
    "category": "perception",
    "estimatedMinutes": 5,
    "firstObjective": "Contrast passive sound reception (hear) with accidental interception of someone else’s talk (overhear)",
    "reviewTags": [
      "perception-hearing",
      "hear-overhear-eavesdrop",
      "b1-roadmap"
    ]
  },
  {
    "id": "feel-touch-hold-grab",
    "order": 157,
    "title": "Touch & Handling Verbs",
    "subtitle": "Hold, grab, tap, drop, pick up",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Contact Impulse, Grip & Gravity Release",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Match contact force and duration: light brief pulse (tap), steady grip (hold), fast sudden snatch (grab)",
    "reviewTags": [
      "handling-verbs",
      "feel-touch-hold-grab",
      "b1-roadmap"
    ]
  },
  {
    "id": "ed-ing-adjectives-expanded",
    "order": 158,
    "title": "-ed vs. -ing Beyond Bored/Boring",
    "subtitle": "Confused/confusing, amazed/amazing, tired/tiring",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Wave Emitter (-ing) vs. Feeling Receiver (-ed)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Extend Emitter (-ing) vs. Receiver (-ed) across B1 pairs: confused/ing, amazed/ing, tired/ing, disappointed/ing, fascinated/ing, exhausted/ing",
    "reviewTags": [
      "ed-ing-expanded",
      "ed-ing-adjectives-expanded",
      "b1-roadmap"
    ]
  },
  {
    "id": "extreme-adjectives-modifiers",
    "order": 159,
    "title": "Very Tired vs. Absolutely Exhausted",
    "subtitle": "Gradable vs. extreme adjectives",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Sliding Dimmer (Very) vs. Maxed Ceiling (Absolutely)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Pair sliding-scale words (tired, cold, big, hungry, surprised) with scalar boosters (very, fairly, a bit, really)",
    "reviewTags": [
      "extreme-adjectives",
      "extreme-adjectives-modifiers",
      "b1-roadmap"
    ]
  },
  {
    "id": "prepositions-of-place-metaphorical",
    "order": 160,
    "title": "At Work · On Time · In Time · On Purpose",
    "subtitle": "Fixed prepositional phrases",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Precision Vector Metaphors (Contact Line vs. Safety Window)",
    "category": "prepositions",
    "estimatedMinutes": 6,
    "firstObjective": "Separate punctual target contact (ON time = right on the scheduled dot) from safety margin inside a window (IN time = before it is too late)",
    "reviewTags": [
      "fixed-prepositions",
      "prepositions-of-place-metaphorical",
      "b1-roadmap"
    ]
  },
  {
    "id": "by-until-during-while",
    "order": 161,
    "title": "By · Until · During · While",
    "subtitle": "Deadlines vs. stretches of time",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Vertical Finish Wall (By) vs. Continuous Span (Until / During / While)",
    "category": "prepositions",
    "estimatedMinutes": 6,
    "firstObjective": "Separate a one-shot deadline wall (BY noon = no later than noon) from an unbroken stretch stopping at a boundary (UNTIL noon = continuously up to noon)",
    "reviewTags": [
      "time-boundaries",
      "by-until-during-while",
      "b1-roadmap"
    ]
  },
  {
    "id": "phrasal-run-out-of",
    "order": 162,
    "title": "Run Out Of · Give Up · Put Off",
    "subtitle": "Essential B1 three-word & separable phrasals",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Particle Physics (Depletion, Release, Delay)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Visualize particle physics: RUN OUT OF (supply empties out to zero), GIVE UP (release hold upward/quit), PUT OFF (push forward off today’s plate)",
    "reviewTags": [
      "phrasal-verbs",
      "phrasal-run-out-of",
      "b1-roadmap"
    ]
  },
  {
    "id": "phrasal-carry-on-give-in",
    "order": 163,
    "title": "Carry On · Figure Out · Sort Out",
    "subtitle": "Problem-solving phrasal verbs",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Momentum Vector (On) & Clarity Extraction (Out)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"carry on (+ -ing / with)\" for continuing forward momentum without stopping",
    "reviewTags": [
      "problem-solving-phrasals",
      "phrasal-carry-on-give-in",
      "b1-roadmap"
    ]
  },
  {
    "id": "phrasal-get-along-fall-out",
    "order": 164,
    "title": "Get Along · Catch Up · Hang Out",
    "subtitle": "Friendship & social phrasals",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Parallel Social Orbits (Along, Up, Out, Apart)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Model social motion: GET ALONG (with) = walk smoothly in parallel; FALL OUT (with) = break orbit after a clash",
    "reviewTags": [
      "social-phrasals",
      "phrasal-get-along-fall-out",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-countable-uncountable-traps",
    "order": 165,
    "title": "Countable & Uncountable Traps (Advice, News, Luggage)",
    "subtitle": "Liquid-mass concepts that refuse -s and \"a/an\"",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Solid Bricks vs. Uncountable Flow Mass",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Recognize high-frequency B1 uncountable mass concepts: advice, news, luggage, information, furniture, equipment",
    "reviewTags": [
      "uncountable-traps",
      "countable-uncountable",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-a-number-of-vs-the-number-of",
    "order": 166,
    "title": "A Number Of vs. The Number Of",
    "subtitle": "Plural crowd (\"several\") vs. single stat figure (\"the count\")",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Active Crowd (Plural) vs. Single Meter Reading (Singular)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Pair \"A number of + plural noun\" (= \"several / many\") with a PLURAL verb (\"A number of cats ARE sleeping\")",
    "reviewTags": [
      "number-of-agreement",
      "a-number-of-vs-the-number-of",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-every-vs-each",
    "order": 167,
    "title": "Every vs. Each",
    "subtitle": "Group sweep (3+) vs. one-by-one spotlight (2+)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Wide Group Sweep (Every) vs. Individual Pinpoint (Each)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"every\" as a wide sweep across a group of 3+ (\"every cat in the room\") without \"every of\"",
    "reviewTags": [
      "every-vs-each",
      "determiners",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-other-another-the-other",
    "order": 168,
    "title": "Other · Another · The Other",
    "subtitle": "An extra one vs. the remaining last one vs. remaining plural",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Open Extra (+1) vs. Closed Final Remaining (THE Other)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"another\" (an + other) strictly for ONE extra indefinite singular item (\"another cookie\")",
    "reviewTags": [
      "other-another",
      "other-another-the-other",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-little-vs-a-little-few-vs-a-few",
    "order": 169,
    "title": "Little vs. A Little · Few vs. A Few",
    "subtitle": "Scarcity warning (almost none) vs. positive reserve (enough to smile)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Glass Half-Full (+A) vs. Alarm Empty Tank (No A)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Separate countable bricks (FEW / A FEW + plural) from uncountable streams (LITTLE / A LITTLE + mass)",
    "reviewTags": [
      "few-little-nuance",
      "little-vs-a-little-few-vs-a-few",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-enough-placement",
    "order": 170,
    "title": "Enough Placement: Enough Time vs. Warm Enough",
    "subtitle": "Front-docking on nouns vs. rear-propulsion behind qualities",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Front Noun Dock vs. Rear Booster Rocket",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Dock \"enough\" IN FRONT of nouns (\"enough time\", \"enough boxes\", \"not enough milk\")",
    "reviewTags": [
      "enough-placement",
      "b1-enough-placement",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-too-much-too-many-vs-too",
    "order": 171,
    "title": "Too Much / Too Many vs. Too",
    "subtitle": "Excess mass/count vs. excess intensity on a quality",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Excess Dial: Pure Intensity (Too) vs. Noun Overflow (Too Much / Many)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Aim bare \"too\" directly onto standalone qualities or speeds (\"too noisy\", \"too fast\", NEVER \"too much noisy\")",
    "reviewTags": [
      "excess-quantifiers",
      "too-much-too-many-vs-too",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-be-able-to-vs-manage-to",
    "order": 172,
    "title": "Be Able To vs. Manage To",
    "subtitle": "General/future capability vs. clearing a tough single obstacle",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Capacity Engine (Be Able To) vs. Barrier Breakthrough (Manage To)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"be able to\" wherever \"can/could\" cannot fit—after \"will\", \"might\", \"has been\", or \"want to\"",
    "reviewTags": [
      "ability-nuance",
      "be-able-to-vs-manage-to",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-may-well-vs-might-not",
    "order": 173,
    "title": "May Well vs. Might Not",
    "subtitle": "Boosting likelihood upward (\"quite likely\") vs. leaving doubt open",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Probability Weight (May Well ↑) vs. Open Uncertainty (Might Not)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Boost possibility upward to \"quite likely / good chance\" with \"may well / might well + bare verb\"",
    "reviewTags": [
      "modal-probability",
      "may-well-vs-might-not",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-had-better-warnings",
    "order": 174,
    "title": "Had Better for Practical Warnings",
    "subtitle": "Urgent advice right now or trouble happens (\"You’d better...\")",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Urgent Warning Cone (Act Now or Consequence Hits)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"had better (’d better) + bare verb\" strictly for specific urgent present/near-future warnings (\"You’d better hurry!\")",
    "reviewTags": [
      "had-better",
      "b1-had-better-warnings",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-infinitive-of-purpose",
    "order": 175,
    "title": "Infinitive of Purpose (To / In Order To)",
    "subtitle": "Aiming an action forward (\"Why? To + Verb\" — never \"for + Verb\")",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Forward Purpose Laser (To / In Order To vs. For + Noun)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Aim a verb’s WHY-goal forward using \"to + Base Verb\" or formal \"in order to / so as to\" (\"climbed up to watch the bird\")",
    "reviewTags": [
      "infinitive-purpose",
      "b1-infinitive-of-purpose",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-verb-object-to-infinitive",
    "order": 176,
    "title": "Verb + Object + To-Infinitive (Expect, Encourage, Warn)",
    "subtitle": "Directing someone else’s next move with \"to\" or \"not to\"",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Directed Force Vector: [Actor A] ──Verb──▶ [Actor B] ──▶ [TO + Move]",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Route influence from Speaker/Actor A onto Target B using [Verb + Target + to + Base]: expect, encourage, remind, advise, warn, persuade",
    "reviewTags": [
      "verb-object-infinitive",
      "b1-verb-object-to-infinitive",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-passive-with-modals",
    "order": 177,
    "title": "Passive with Modals (Can Be Seen, Must Be Checked)",
    "subtitle": "Modal + BE + V3 when possibility or obligation targets an object",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Modal Shield Over Pedestal Receiver ([Modal] + BE + V3)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Combine any modal force (can, could, must, should, might) with passive focus using [Modal + BE + V3]",
    "reviewTags": [
      "modal-passive",
      "b1-passive-with-modals",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-reflexive-vs-reciprocal",
    "order": 178,
    "title": "Reflexive vs. Reciprocal (Each Other)",
    "subtitle": "Self-boomerang loop (themselves) vs. two-way ping-pong (each other)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Boomerang Loop (Themselves) vs. Ping-Pong Exchange (Each Other)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Separate self-directed loops (themselves / itself: Cat A ⟲ Cat A, Cat B ⟲ Cat B) from mutual exchange (each other / one another: Cat A ⇄ Cat B)",
    "reviewTags": [
      "reciprocal-pronouns",
      "reflexive-vs-reciprocal",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-compound-adjectives",
    "order": 179,
    "title": "Compound Adjectives (Well-Known, Two-Hour)",
    "subtitle": "Hyphen-welded modifiers before nouns (zero plural \"-s\" inside!)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Hyphen Welding & Zero-Plural Lock Before Nouns",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Weld number + unit into a pre-noun badge with a hyphen and NO \"-s\" (\"a two-hour walk\", \"a five-year-old cat\", NEVER \"a two-hours walk\")",
    "reviewTags": [
      "compound-adjectives",
      "b1-compound-adjectives",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-look-into-over-out",
    "order": 180,
    "title": "Look Into · Look Over · Look Out",
    "subtitle": "Inward probe (investigate) vs. surface sweep (review) vs. outward alert (watch out!)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Gaze Particle Vectors (Into, Over, Out)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Probe INSIDE a mystery or issue with \"look into\" (inseparable inward laser)",
    "reviewTags": [
      "look-particles-b1",
      "look-into-over-out",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-pick-out-up-drop-off",
    "order": 181,
    "title": "Pick Out · Pick Up · Drop Off",
    "subtitle": "Select from a group (out) · Collect/lift (up) · Deliver/leave (off)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Select (Out) · Collect (Up) · Release at Destination (Off)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Pull ONE chosen option OUT of a display crowd with \"pick out\" (\"pick out a blue ribbon\")",
    "reviewTags": [
      "pick-drop-phrasals",
      "pick-out-up-drop-off",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-put-away-back-off",
    "order": 182,
    "title": "Put Away · Put Back · Put Off",
    "subtitle": "Store out of sight (away) · Return to spot (back) · Postpone (off)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Placement Vectors (Storage Away, Origin Back, Schedule Off)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Store messy items neatly into drawers/closets with \"put away\" (move AWAY into storage container)",
    "reviewTags": [
      "put-particles",
      "put-away-back-off",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-take-off-over-up",
    "order": 183,
    "title": "Take Off · Take Over · Take Up",
    "subtitle": "Detach/launch (off) · Assume control (over) · Start hobby/occupy space (up)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Detach/Ascend (Off) · Cover Control (Over) · Absorb Space/Hobby (Up)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Extend \"take off\" from detaching clothes/shoes to lifting off a runway (\"The plane took off\", \"sales took off\")",
    "reviewTags": [
      "take-particles",
      "take-off-over-up",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-set-off-up-out",
    "order": 184,
    "title": "Set Off · Set Up · Set Out",
    "subtitle": "Begin a trip (off) · Build/arrange (up) · Explain/depart with mission (out)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Ignition Vectors (Depart Off, Assemble Up, Display/Embark Out)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Launch a journey/trip (or trigger an alarm!) with \"set off\" (\"set off at dawn\")",
    "reviewTags": [
      "set-particles",
      "set-off-up-out",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-break-down-up-into",
    "order": 185,
    "title": "Break Down · Break Up · Break Into",
    "subtitle": "Stop running (down) · Split apart (up) · Force entry (into)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Failure Collapse (Down) · Shatter/End (Up) · Barrier Breach (Into)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"break down\" when machines/cars collapse and stop working (OR when you split a big problem down into tiny pieces)",
    "reviewTags": [
      "break-particles",
      "break-down-up-into",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-check-in-out-over",
    "order": 186,
    "title": "Check In · Check Out · Check Over",
    "subtitle": "Register arrival (in) · Leave/inspect (out) · Verify carefully (over)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Gate Logging (In vs. Out) & Thorough Inspection (Over)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Log arrival inside a hotel, clinic, or airport desk using \"check in\" (inward entry registration)",
    "reviewTags": [
      "check-particles",
      "check-in-out-over",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-fill-in-out-cross-out",
    "order": 187,
    "title": "Fill In · Fill Out · Cross Out",
    "subtitle": "Blanks (in) · Full forms (out) · Strike wrong lines (cross out)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Paper Coordinates (Into Blanks, Out to Edges, Strike Out)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Pour answers INTO empty blanks/gaps using \"fill in\" (\"fill in the missing word\")",
    "reviewTags": [
      "form-phrasals",
      "fill-in-out-cross-out",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-show-up-turn-up-end-up",
    "order": 188,
    "title": "Show Up · Turn Up · End Up",
    "subtitle": "Arrive visible (show up) · Appear unexpectedly (turn up) · Final destination (end up)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Arrival & Final Endpoint Vectors (Up)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"show up\" when a person arrives visibly at a meeting or appointment (\"didn’t show up on time\")",
    "reviewTags": [
      "arrival-outcome-phrasals",
      "show-up-turn-up-end-up",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-work-out-find-out-point-out",
    "order": 189,
    "title": "Work Out · Find Out · Point Out",
    "subtitle": "Solve/exercise (work out) · Uncover truth (find out) · Aim beam at clue (point out)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Output Vectors Outward (Solve, Discover, Spotlight)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"work out\" when solving a puzzle/total through effort, training physically, or ending smoothly (\"everything worked out!\")",
    "reviewTags": [
      "out-cognitive-phrasals",
      "work-find-point-out",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-calm-down-slow-down-cheer-up",
    "order": 190,
    "title": "Calm Down · Slow Down · Cheer Up",
    "subtitle": "Lower energy (down) vs. lift mood upward (cheer up)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Vertical Energy Sliders (Down = Dampen, Up = Boost)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Lower excited/anxious emotion downward to baseline with \"calm down\" (and calm someone down)",
    "reviewTags": [
      "vertical-energy-phrasals",
      "calm-slow-cheer",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-hold-on-hang-on-keep-on",
    "order": 191,
    "title": "Hold On · Hang On · Keep On",
    "subtitle": "Grip / pause a second (hold/hang on) vs. persist endlessly (keep on + -ing)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Contact Coupling \"On\" (Grip, Brief Pause, Continuous Momentum)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"hold on\" for physically gripping a rail (\"hold on tight!\"), waiting on a phone line, or pausing briefly",
    "reviewTags": [
      "on-persistence-phrasals",
      "hold-hang-keep-on",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-passive-questions-short-answers",
    "order": 192,
    "title": "Passive Questions & Short Answers (Was It Found?)",
    "subtitle": "Flipping auxiliary + receiver, and replying with the matching \"be\" form",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Pedestal Query Flip & Auxiliary Echo",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Form yes/no and wh- passive questions by swinging ONLY the first \"be\"/modal auxiliary ahead of the receiver (\"Was the key found?\", \"Where was it hidden?\")",
    "reviewTags": [
      "passive-questions",
      "short-answers",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-defining-vs-non-defining-punctuation",
    "order": 193,
    "title": "Defining vs. Non-Defining Punctuation Check",
    "subtitle": "Commas = optional sidecar · No commas = essential ID lock (and \"that\" ban)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Structural Bolt vs. Detachable Comma Sidecar",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Recognize how TWO commas act like sidecar brackets you can unhook without breaking identity (\"Leo, who loves tuna, ...\")",
    "reviewTags": [
      "relative-punctuation",
      "comma-clamps",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-relative-pronoun-omission",
    "order": 194,
    "title": "Relative Pronoun Omission (The Box [That] You Chose)",
    "subtitle": "Drop who/which/that ONLY when a new actor immediately follows (Object position)",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Contact-Clause Snap (Object Bolt Optional vs. Subject Bolt Locked)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Drop \"who / which / that\" cleanly when a NEW subject follows right after it (\"the box [that] YOU chose\", \"the cat [who] WE met\")",
    "reviewTags": [
      "relative-omission",
      "contact-clauses",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-indirect-yes-no-whether-if",
    "order": 195,
    "title": "Indirect Yes/No Questions (Whether vs. If)",
    "subtitle": "Swinging \"if / whether\" onto the door + keeping [Actor + Action] rails straight",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Binary Gate Switch (If / Whether) + Straight Rail",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"if\" or \"whether\" (never \"that\" or bare inversion!) when embedding a yes/no question inside a frame (\"Do you know IF the shop is open?\")",
    "reviewTags": [
      "indirect-yes-no",
      "whether-vs-if",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-reported-commands-advice",
    "order": 196,
    "title": "Reported Commands & Advice (Told Me To / Warned Me Not To)",
    "subtitle": "Direct imperatives shrink into [Reporting Verb + Listener + (Not) To + Base Verb]",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Vector Steering Beam ([Verb + Target + (Not) To + Action])",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Convert direct orders and polite requests into [told / asked + Listener + to + base verb] (\"Sit down!\" -> \"She told me to sit down\")",
    "reviewTags": [
      "reported-commands",
      "negative-infinitive",
      "b1-roadmap"
    ]
  },
  {
    "id": "b1-past-perfect-negative-question",
    "order": 197,
    "title": "Past Perfect Negative & Question Forms",
    "subtitle": "Hadn’t + V3 (missing checkpoint) & Had + S + V3? (never \"didn’t had\" or \"did had\")",
    "estimatedLevel": "B1",
    "levelLabel": "B1 · Deep-Past Pivot Control (Hadn’t + V3 / Had + Actor + V3?)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Form Past Perfect negatives with \"had not / hadn’t + past participle (V3)\" (\"hadn’t eaten yet\", never \"didn’t had\")",
    "reviewTags": [
      "past-perfect-forms",
      "hadnt-had-questions",
      "b1-roadmap"
    ]
  },
  {
    "id": "b2-causative-have-get",
    "order": 198,
    "title": "Causative Have / Get Something Done",
    "subtitle": "Arranging an action vs. performing it yourself",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Delegated Force Vector (Own Outcome, Outsource Effort)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Use [have / get + Object + V3] when an owner arranges/commissions a task without doing the labor personally (\"We had the roof fixed\")",
    "reviewTags": [
      "b2-causative-have-get",
      "causative-delegation",
      "b2-roadmap"
    ]
  },
  {
    "id": "future-continuous-perfect",
    "order": 199,
    "title": "Future Continuous & Future Perfect",
    "subtitle": "Will be doing vs. will have done",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Future Scanner Window (Will Be -ing) vs. Finish Line (Will Have V3)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Project a moving action IN PROGRESS right across a future timestamp with Future Continuous (\"At 9 PM, I’ll be sleeping\")",
    "reviewTags": [
      "future-continuous-perfect",
      "future-timeline-vectors",
      "b2-roadmap"
    ]
  },
  {
    "id": "third-conditional",
    "order": 200,
    "title": "Third Conditional (Past Regrets)",
    "subtitle": "If the cat had checked behind itself...",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Counterfactual Alternate Timeline Anchored in Past (Had V3 → Would Have V3)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Split off an imaginary past branch using [If + S + had (not) + V3, S + would (not) have + V3]",
    "reviewTags": [
      "third-conditional",
      "counterfactual-past",
      "b2-roadmap"
    ]
  },
  {
    "id": "mixed-conditionals",
    "order": 201,
    "title": "Mixed Conditionals",
    "subtitle": "Past choice affecting present reality",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Cross-Time Vector Bridge (Past Choice t-1 ➔ Present Reality t=NOW)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Cross-wire a PAST counterfactual action (\"If I hadn’t dropped the bowl\") to a PRESENT ongoing result (\"the floor would be dry now\")",
    "reviewTags": [
      "mixed-conditionals",
      "cross-time-bridge",
      "b2-roadmap"
    ]
  },
  {
    "id": "wish-if-only",
    "order": 202,
    "title": "Wish & If Only",
    "subtitle": "Present wishes, past regrets, and annoyance",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Gravity Shift Lens (Now → Past Simple | Regret → Past Perfect | Annoyance → Would)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Pull present wishes ONE step back into Past Simple (\"I wish the window opened wider / I wish I were taller\")",
    "reviewTags": [
      "wish-if-only",
      "tense-backshift-lens",
      "b2-roadmap"
    ]
  },
  {
    "id": "modals-of-past-deduction",
    "order": 203,
    "title": "Must Have · Can’t Have · Might Have",
    "subtitle": "Explaining clues after the fact",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Backward Probability Weight Vectors (95%+ Must Have, 0% Can’t Have, Open Might Have)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Deduce near-certain past events from visible evidence using [must have + V3] (\"Someone must have bumped the bowl\")",
    "reviewTags": [
      "modals-of-past-deduction",
      "backward-clues",
      "b2-roadmap"
    ]
  },
  {
    "id": "should-have-neednt-have",
    "order": 204,
    "title": "Should Have Done vs. Needn’t Have Done",
    "subtitle": "Hindsight & unnecessary actions",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Hindsight Vectors (Missed Good Action vs. Wasted Extra Action)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Critique missed smart actions in hindsight using [should (not) have + V3] (\"We should have brought the wide box!\")",
    "reviewTags": [
      "should-have-neednt-have",
      "hindsight-contrast",
      "b2-roadmap"
    ]
  },
  {
    "id": "passive-reporting-structures",
    "order": 205,
    "title": "It Is Believed That / Is Known To",
    "subtitle": "Objective academic & news tone",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Impersonal Broadcast Tower (It Is Believed That ↔ Subject Is Known To)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Broadcast consensus neutrally using dummy-subject [It is believed / thought / reported that...]",
    "reviewTags": [
      "passive-reporting-structures",
      "impersonal-passive",
      "b2-roadmap"
    ]
  },
  {
    "id": "participle-clauses",
    "order": 206,
    "title": "Participle Clauses (-ing / -ed)",
    "subtitle": "Compact storytelling sentences",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Frame Compression (Simultaneous -ing Motion vs. Passive -ed State)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Compress two parallel or rapid consecutive actions into one sleek frame using [-ing] (\"Sitting by the window, the cat watched...\")",
    "reviewTags": [
      "participle-clauses",
      "frame-compression",
      "b2-roadmap"
    ]
  },
  {
    "id": "cleft-sentences-it-what",
    "order": 207,
    "title": "Cleft Sentences (It was... / What I need...)",
    "subtitle": "Highlighting key focus",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Pedestal Spotlight Prisms (It-Cleft & Wh-Cleft Focus)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Split a flat clause into an IT-CLEFT prism [It was + Highlighted Focus + that/who + rest] to correct assumptions (\"It was the GREEN box that Leo picked, not the red one\")",
    "reviewTags": [
      "cleft-sentences",
      "focus-spotlight",
      "b2-roadmap"
    ]
  },
  {
    "id": "prefer-would-rather",
    "order": 208,
    "title": "Prefer · Would Rather · Had Better",
    "subtitle": "Nuanced preferences & strong warnings",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Choice Scales (Prefer To/-ing vs. Rather Bare Verb vs. Better Urgency)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Separate connectors: \"prefer X TO Y\" / \"prefer doing X TO doing Y\" vs. \"would prefer TO do X RATHER THAN (do) Y\"",
    "reviewTags": [
      "prefer-would-rather",
      "choice-tension",
      "b2-roadmap"
    ]
  },
  {
    "id": "verb-complementation-nuances",
    "order": 209,
    "title": "Advise · Suggest · Recommend Patterns",
    "subtitle": "Avoid \"suggest me to go\"",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Slot Gateways (Suggest + -ing/That vs. Advise + Listener + To)",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Block the #1 B2 mistake: NEVER say \"suggest someone to do\" or \"recommend someone to do\"—pair \"suggest / recommend\" directly with [-ing] or a [that-clause] (\"She suggested taking the shortcut\")",
    "reviewTags": [
      "verb-complementation-nuances",
      "suggest-vs-advise",
      "b2-roadmap"
    ]
  },
  {
    "id": "phrasal-verbs-separable-rules",
    "order": 210,
    "title": "Separable vs. Inseparable Phrasal Verbs",
    "subtitle": "Put it off vs. look after it",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Pronoun Clamp Law (Split [Put It Off] vs. Welded [Look After It])",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Enforce the iron rule for separable phrasal verbs: short pronouns (\"it / them / me\") MUST go IN THE MIDDLE (\"put it off\", \"pick them up\")—never after the particle!",
    "reviewTags": [
      "phrasal-verbs-separable-rules",
      "pronoun-clamp",
      "b2-roadmap"
    ]
  },
  {
    "id": "come-across-turn-out",
    "order": 211,
    "title": "Come Across · Turn Out · End Up",
    "subtitle": "Unexpected discoveries & outcomes",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Collision (Come Across) · Unfold Truth (Turn Out) · Final Stop (End Up)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Use welded \"come across\" for stumbling unexpectedly upon an item, photo, or clue (\"came across an old photo\")",
    "reviewTags": [
      "come-across-turn-out",
      "outcome-phrasals",
      "b2-roadmap"
    ]
  },
  {
    "id": "bring-up-bring-about-bring-back",
    "order": 212,
    "title": "Phrasals with Bring & Take",
    "subtitle": "Bring up a topic vs. take after someone",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Lifting Topics & Causing Change (Bring) vs. Inheriting Traits & Digesting Info (Take)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Separate BRING particles: \"bring up\" (raise a child OR raise a topic into view), \"bring about\" (cause a major shift/result), \"bring back\" (revive memories/rules)",
    "reviewTags": [
      "bring-take-b2-phrasals",
      "bring-up-about-take-after",
      "b2-roadmap"
    ]
  },
  {
    "id": "give-away-give-in-give-off",
    "order": 213,
    "title": "Phrasals with Give, Keep & Put",
    "subtitle": "Give away, keep up with, put up with",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Outward Release (Give Away/Off) · Pace Matching (Keep Up With) · Endurance (Put Up With)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Separate GIVE outward leaks: \"give away\" (donate free OR accidentally reveal a secret), \"give off\" (emit smell/heat/light without running out), and \"give in\" (surrender under pressure)",
    "reviewTags": [
      "give-keep-put-phrasals",
      "three-word-phrasals",
      "b2-roadmap"
    ]
  },
  {
    "id": "collocations-verb-noun-b2",
    "order": 214,
    "title": "High-Value Verb–Noun Collocations",
    "subtitle": "Draw a conclusion, meet a deadline, raise a point",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Precision Gear Teeth (Draw Conclusion, Meet Deadline, Make/Do, Raise vs. Rise)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Lock natural B2 gear pairs: DRAW a conclusion, MEET a deadline, RAISE a point/question, PAY attention, TAKE responsibility",
    "reviewTags": [
      "collocations-verb-noun-b2",
      "precision-gears",
      "b2-roadmap"
    ]
  },
  {
    "id": "adverb-collocations",
    "order": 215,
    "title": "Strong Adverb–Adjective Pairs",
    "subtitle": "Deeply concerned, bitterly cold, highly likely",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Precision Boosters (Bitterly Cold, Deeply Concerned, Highly Likely, Utterly Exhausted)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Upgrade repetitive \"very\" with crisp sensory intensifiers: BITTERLY cold/disappointed, DEEPLY concerned/grateful, HIGHLY likely/unlikely",
    "reviewTags": [
      "adverb-collocations",
      "precision-boosters",
      "b2-roadmap"
    ]
  },
  {
    "id": "prefixes-negative-nuance",
    "order": 216,
    "title": "Prefixes: Un- · In- · Dis- · Mis- · Over-",
    "subtitle": "Contrast misread vs. reread, overcook vs. undercook",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Front Prefix Modulators (Flip, Error Mis-, Replay Re-, Excess Over-/Under-)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Separate pure negation (UN-/IN-/IM-/IL-/IR-: \"unfair, invisible\") from active reversal or mistake (DIS-/MIS-: \"disconnect, misread, misunderstand\")",
    "reviewTags": [
      "prefixes-negative-nuance",
      "prefix-vectors",
      "b2-roadmap"
    ]
  },
  {
    "id": "verb-adjective-suffixes",
    "order": 217,
    "title": "Adjective & Verb Suffixes (-able, -ful, -less, -ize, -ify)",
    "subtitle": "Word family flexibility",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Rear Gear Converters (Capacity -able, Fuel -ful/-less, Actionize -ize/-ify)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Convert nouns/verbs into vivid trait cards using -ABLE (capable of being: \"comfortable, memorable\"), -FUL (charged full of: \"helpful\"), and -LESS (empty/zero: \"helpless, careless\")",
    "reviewTags": [
      "verb-adjective-suffixes",
      "word-family-gears",
      "b2-roadmap"
    ]
  },
  {
    "id": "discourse-markers-spoken",
    "order": 218,
    "title": "Spoken Discourse Markers",
    "subtitle": "Actually, by the way, mind you, on the other hand",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Conversation Steering Signals (Correct Actually · Side-Step By The Way · Caveat Mind You)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Use \"actually\" accurately to gently correct an expectation or reveal a surprising fact (NOT as a fake \"right now\" false friend!)",
    "reviewTags": [
      "discourse-markers-spoken",
      "turn-steering",
      "b2-roadmap"
    ]
  },
  {
    "id": "hedging-softening",
    "order": 219,
    "title": "Hedging & Diplomatic Tone",
    "subtitle": "Tend to, seem to, a bit, to some extent",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Cushion Pads (Tend To · Seem To · Slightly · To Some Extent)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Replace rigid all-or-nothing attacks (\"Cats ALWAYS hate water / This schedule IS terrible\") with calm B2 cushions (\"Cats TEND TO avoid water / The schedule SEEMS slightly tight\")",
    "reviewTags": [
      "hedging-softening",
      "diplomatic-cushions",
      "b2-roadmap"
    ]
  },
  {
    "id": "articles-abstract-institutions",
    "order": 220,
    "title": "Zero Article vs. The (School, Hospital, Nature)",
    "subtitle": "Institutional function vs. physical building",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Purpose Field (Zero Article) vs. Physical Building Coordinates (The)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Drop \"the\" when someone attends an institution for its PRIMARY PURPOSE: go to school (to study), go to hospital/bed/prison/university (\"She’s in hospital\" = a patient)",
    "reviewTags": [
      "articles-abstract-institutions",
      "zero-article-purpose",
      "b2-roadmap"
    ]
  },
  {
    "id": "linking-reason-purpose",
    "order": 221,
    "title": "So That · In Order To · Provided That",
    "subtitle": "Expressing purpose & strict conditions",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Aim Beams (In Order To / So That) & Strict Gatekeepers (Provided That / As Long As)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Choose [in order (not) to + bare verb] when one actor stays constant (\"Walk softly in order not to wake the kitten\")",
    "reviewTags": [
      "linking-reason-purpose",
      "purpose-and-strict-condition",
      "b2-roadmap"
    ]
  },
  {
    "id": "contrast-conjunctions-b2",
    "order": 222,
    "title": "Whereas · While · Nonetheless · On the Contrary",
    "subtitle": "Balanced comparison & rebuttal",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Dual Scales (Whereas/While) vs. Rebuttal Flip (On The Contrary) vs. Concession (Nonetheless)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Place two contrasting facts side-by-side on a balance scale using WHEREAS or WHILE (\"One box is cramped, whereas the other gives plenty of room\")",
    "reviewTags": [
      "contrast-conjunctions-b2",
      "rebuttal-vs-balance",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-continuous-passive-perfect-infinitive",
    "order": 223,
    "title": "Passive Continuous & Perfect Infinitives",
    "subtitle": "Is being painted · seems to have left",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Live Work-in-Progress Pedestal (Is Being V3) & Backward Infinitive (To Have V3)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Signal a passive task HAPPENING RIGHT NOW / AT THAT MOMENT using [is / are / was / were + BEING + V3] (\"The porch is being painted right now\")",
    "reviewTags": [
      "b2-continuous-passive-perfect-infinitive",
      "being-v3-vs-to-have-v3",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-refuse-vs-deny",
    "order": 224,
    "title": "Refuse vs. Deny",
    "subtitle": "Say NO to a future action (refuse to) vs. say NO to a past/fact accusation (deny -ing / that)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Forward Gate Lock (Refuse To Do) vs. Fact Shield (Deny Doing / That)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use REFUSE + [to + bare verb] (or noun) when someone says \"I won’t do it!\" or declines an offer/order (\"Leo refused to wear the hat\")",
    "reviewTags": [
      "b2-refuse-vs-deny",
      "perspective-gates",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-persuade-vs-convince",
    "order": 225,
    "title": "Persuade vs. Convince",
    "subtitle": "Steering an action (persuade someone to) vs. changing a belief (convince someone that / of)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Action Push (Persuade To Do) vs. Belief Shift (Convince That / Of)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use PERSUADE + Listener + TO + Verb when talking someone INTO taking a concrete action (\"She persuaded Leo to try the tuna\")",
    "reviewTags": [
      "b2-persuade-vs-convince",
      "action-vs-belief",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-prevent-from-vs-avoid-doing",
    "order": 226,
    "title": "Prevent From vs. Avoid Doing",
    "subtitle": "Block someone else (prevent O from -ing) vs. steer yourself around a hazard (avoid -ing)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · External Shield Wall (Prevent From) vs. Self-Steering Curve (Avoid -ing)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use AVOID + [-ing / noun] strictly when YOU steer yourself clear of something (\"Milo avoided stepping in the puddle\")—NEVER \"avoid someone to do\"!",
    "reviewTags": [
      "b2-prevent-from-vs-avoid-doing",
      "steering-vs-barrier",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-notice-vs-realize-vs-recognize",
    "order": 227,
    "title": "Notice vs. Realize vs. Recognize",
    "subtitle": "Sensor blip (notice) vs. mental click (realize) vs. ID match from memory (recognize)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Perception Sensors (Notice Detail · Realize Truth · Recognize Match)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use NOTICE for raw sensory detection with eyes/ears (\"Did you notice the scratch on the door?\" / \"notice someone leave\")",
    "reviewTags": [
      "b2-notice-vs-realize-vs-recognize",
      "perception-detectors",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-wonder-vs-wander",
    "order": 228,
    "title": "Wonder vs. Wander",
    "subtitle": "Curious mind orbit (wonder if/why) vs. aimless paw roaming (wander around)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Mind Orbit (Wonder = Question/Awe) vs. Free Path (Wander = Stroll Aimlessly)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use WONDER (with \"O\" — like \"open question\"!) when thinking curiously (\"I wonder where Leo went\" / polite \"I was wondering if...\")",
    "reviewTags": [
      "b2-wonder-vs-wander",
      "mind-vs-path",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-lie-vs-lay",
    "order": 229,
    "title": "Lie vs. Lay (Position vs. Placement)",
    "subtitle": "Rest flat yourself (lie - lay - lain) vs. set an object down (lay - laid - laid)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Static Flat Posture (Lie / Lay / Lain) vs. Active Placement Drop (Lay / Laid / Laid)",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Lock zero-object self-resting LIE (lie - lay - lain - lying): \"Yesterday Leo LAY on the warm rug for hours\"",
    "reviewTags": [
      "b2-lie-vs-lay",
      "posture-vs-placement",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-rob-vs-steal",
    "order": 230,
    "title": "Rob vs. Steal",
    "subtitle": "Target the Victim/Place (rob + bank) vs. grab the Loot Item (steal + tuna)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Target Container/Victim (Rob Someone Of) vs. Loot Vector (Steal Item From)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Aim STEAL (stole, stolen) strictly at the REMOVED OBJECT / LOOT (\"The seagull stole the tuna from the tray\")",
    "reviewTags": [
      "b2-rob-vs-steal",
      "loot-vs-victim",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-expect-vs-wait-vs-hope",
    "order": 231,
    "title": "Expect vs. Wait vs. Hope",
    "subtitle": "Predict likely timeline (expect) vs. pause at location (wait for) vs. wish warmly (hope)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Forecast Lens (Expect) · Stationary Timer (Wait For) · Warm Desire (Hope)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use WAIT (FOR) for physically pausing on the clock until someone/something arrives (\"wait for the bus\", \"wait to see\")",
    "reviewTags": [
      "b2-expect-vs-wait-vs-hope",
      "time-forecast-wish",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-manage-to-vs-succeed-in",
    "order": 232,
    "title": "Manage To vs. Succeed In",
    "subtitle": "Clear tough friction with [manage to V] vs. [succeed in V-ing]",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Friction Breakthroughs (Manage + To + Verb ↔ Succeed + In + V-ing)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use BOTH \"manage to + base verb\" and \"succeed in + -ing\" when overcoming ONE specific hard challenge (\"Milo managed to open the latch / succeeded in opening the latch\")",
    "reviewTags": [
      "b2-manage-to-vs-succeed-in",
      "effort-breakthrough-slots",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-blame-for-vs-accuse-of",
    "order": 233,
    "title": "Blame For vs. Accuse Of",
    "subtitle": "Preposition pairing: [blame Person FOR Fault] vs. [accuse Person OF Fault]",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Preposition Locks ([Blame + Person + FOR] ↔ [Accuse + Person + OF])",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Pair BLAME cleanly with FOR when attributing cause/fault to a person (\"Don’t blame Leo FOR the spilled milk!\")—or flip it with ON (\"blame the spill ON Leo\")!",
    "reviewTags": [
      "b2-blame-for-vs-accuse-of",
      "fault-preposition-locks",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-permit-vs-forbid",
    "order": 234,
    "title": "Permit vs. Forbid",
    "subtitle": "Green-light entry (permit) vs. hard red gate (forbid + O + to V / from -ing)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Formal Gate Control (Permit -ing/O+To vs. Forbid -ing/O+To/From)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Apply the two-way slot gate on formal PERMIT: no person -> [-ing] (\"Rules permit running\"); named person -> [to + V] (\"Guards permitted Leo to enter\")",
    "reviewTags": [
      "b2-permit-vs-forbid",
      "formal-gate-verbs",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-recall-vs-remind-vs-recognize",
    "order": 235,
    "title": "Recall vs. Remind vs. Recognize",
    "subtitle": "Pull up own memory (recall -ing) vs. trigger another’s memory (remind O to/of) vs. ID match (recognize)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Memory Vectors (Self-Pull Recall · External Bell Remind · Pattern Match Recognize)",
    "category": "verbs-perspective",
    "estimatedMinutes": 5,
    "firstObjective": "Use RECALL + [-ing / noun / wh-clause] for deliberately pulling up an earlier memory inside your OWN head (\"I vaguely recall meeting her\")—no listener inside!",
    "reviewTags": [
      "b2-recall-vs-remind-vs-recognize",
      "memory-vectors",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-making-concessions-smoothly",
    "order": 236,
    "title": "Making Concessions Smoothly",
    "subtitle": "Yield a true point gracefully before pivoting to your main claim (Granted / Admittedly / While)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Aikido Pivot (Admittedly / Granted / Even So → Strong Core Claim)",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Lower defensiveness in debates by acknowledging the opponent’s strongest valid point first using \"Admittedly, ...\" or \"Granted, ...\"",
    "reviewTags": [
      "b2-making-concessions-smoothly",
      "aikido-pivot",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-clarifying-misunderstandings",
    "order": 237,
    "title": "Clarifying Misunderstandings",
    "subtitle": "Re-aligning wires politely (\"What I meant was...\", \"Don’t get me wrong...\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Signal Re-Alignment (\"What I Meant Was...\", \"To Be Clear...\", \"That Came Out Wrong\")",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Diffuse accidental friction gently using \"Don’t get me wrong—...\", \"What I actually meant was...\", or \"Sorry, that came out wrong!\"",
    "reviewTags": [
      "b2-clarifying-misunderstandings",
      "signal-realignment",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-agreeing-partially-without-friction",
    "order": 238,
    "title": "Agreeing Partially Without Friction",
    "subtitle": "Yes-and diplomacy (\"I see where you’re coming from, though...\", \"True up to a point...\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Frictionless Alignment (\"See Where You’re Coming From\" + Soft \"Though\")",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Validate the speaker’s perspective FIRST (\"I see where you’re coming from\" / \"You’ve got a point there\") before introducing a gentle counterpoint",
    "reviewTags": [
      "b2-agreeing-partially-without-friction",
      "yes-and-diplomacy",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-summarizing-someone-elses-argument",
    "order": 239,
    "title": "Summarizing Someone Else’s Argument",
    "subtitle": "Neutral mirror reporting (\"According to Mia...\", \"Her main point is that...\", \"So if I understand correctly...\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Mirror Lens (Fair Paraphrase: According To · Argues That · In Essence)",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Mirror another speaker’s thesis fairly before reacting using \"So if I understand you correctly, you’re saying that...\" or \"Her core argument is that...\"",
    "reviewTags": [
      "b2-summarizing-someone-elses-argument",
      "mirror-paraphrase",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-expressing-mild-skepticism",
    "order": 240,
    "title": "Expressing Mild Skepticism",
    "subtitle": "Curious pushback without harshness (\"I’m not entirely convinced...\", \"Isn’t that a bit risky?\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Calibrated Questioning (Not Entirely Convinced · Take With Pinch Of Salt · Remains To Be Seen)",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Signal polite doubt without shouting \"Nonsense!\" using \"I’m not entirely convinced (that)...\", \"I have my doubts about...\", or \"It remains to be seen whether...\"",
    "reviewTags": [
      "b2-expressing-mild-skepticism",
      "calibrated-doubt",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-structuring-pros-cons",
    "order": 241,
    "title": "Structuring Pros & Cons",
    "subtitle": "Weighing two balance pans (\"On the plus side...\", \"One clear drawback is...\", \"On balance...\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Dual-Pan Balance Beam (Upside Pan · Downside Pan · Net Verdict \"On Balance\")",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Signpost positive weight cleanly (\"One major advantage is...\", \"On the plus side...\", \"The main benefit of X is...\")",
    "reviewTags": [
      "b2-structuring-pros-cons",
      "dual-pan-balance",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-giving-constructive-feedback",
    "order": 242,
    "title": "Giving Constructive Feedback",
    "subtitle": "Strength-first framing + actionable \"could\" nudge (\"What works well is...; one area to refine might be...\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Uplift Trajectory (Anchor Strength ➔ Specific Future Nudge, Not Personal Blame)",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Start feedback by locking onto a concrete working strength (\"What really works well here is...\", \"I loved how clearly you...\")",
    "reviewTags": [
      "b2-giving-constructive-feedback",
      "uplift-feedback",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-explaining-cause-unintended-effect",
    "order": 243,
    "title": "Explaining Cause & Unintended Effect",
    "subtitle": "Domino links (lead to, result in, stem from) & unexpected side-effects (inadvertently)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Domino Vectors (Forward Lead To / Result In ↔ Backward Stem From / Result From)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Trace direction accurately between IN and FROM: [Cause] RESULTS IN [Effect] / LEADS TO [Effect]; conversely [Effect] RESULTS FROM [Cause] / STEMS FROM [Cause]",
    "reviewTags": [
      "b2-explaining-cause-unintended-effect",
      "domino-arrows",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-comparing-trends-charts-naturally",
    "order": 244,
    "title": "Comparing Trends & Charts Naturally",
    "subtitle": "Slope curves (rose steadily, peaked at, leveled off) & gap multipliers (twice as high as)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Trajectory Slope Curves (Climb Steadily · Peak At · Level Off · Twice As High As)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Describe line graphs smoothly using exact slope verbs + adverbs: \"rose steadily\", \"dropped sharply\", \"peaked AT 90%\", \"leveled off\"",
    "reviewTags": [
      "b2-comparing-trends-charts-naturally",
      "slope-vectors",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-transitioning-between-examples",
    "order": 245,
    "title": "Transitioning Between Examples",
    "subtitle": "Beyond repetitive \"For example\": \"A case in point is...\", \"Similarly...\", \"Take, for instance...\"",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Specimen Spotlights (A Case In Point · Take For Instance · By Contrast)",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Avoid stacking clumsy \"For example\" in every paragraph—rotate smoothly into \"A classic case in point is...\", \"Take [X], for instance\", and \"To illustrate this, ...\"",
    "reviewTags": [
      "b2-transitioning-between-examples",
      "specimen-spotlights",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-dangling-participle-repair-clinic",
    "order": 246,
    "title": "Dangling Participle Repair Clinic",
    "subtitle": "Fix \"Walking into the kitchen, the bowl looked empty\" by snapping the real doer right after the comma",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Subject-Alignment Wrench (Preventing Bowls From Walking!)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Spot absurd physical collisions caused by dangling participles (\"Barking loudly, the fence scared the kitten\" -> fences don’t bark!)",
    "reviewTags": [
      "b2-dangling-participle-repair-clinic",
      "subject-alignment-wrench",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-participle-clauses-reason-time",
    "order": 247,
    "title": "Participle Clauses of Reason & Time (Not Knowing What To Do…)",
    "subtitle": "Compressing \"Because she didn’t know...\" → \"Not knowing...\" & \"After finishing...\" → \"Having finished...\"",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Negative & Sequential Participles (Not Knowing · Having Finished)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Form negative participle clauses cleanly by placing \"NOT\" BEFORE the participle (\"Not knowing what to do, Leo sat still\" — never \"Don’t knowing\" or \"Knowing not\"!)",
    "reviewTags": [
      "b2-participle-clauses-reason-time",
      "not-knowing-having-done",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-having-been-v3-passive-participles",
    "order": 248,
    "title": "Having + Been + V3 Passive Participles",
    "subtitle": "Prior passive experience compressed (\"Having been repaired, the bridge reopened\")",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Earlier-Passive Pedestal (Having Been + V3, Matching Receiver Subject)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Stack BOTH time-anteriority (\"Having\") AND passive voice (\"been + V3\") into one sleek B2 opener: [Having been + V3, Main Clause]",
    "reviewTags": [
      "b2-having-been-v3-passive-participles",
      "passive-perfect-participle",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-mixed-conditionals-present-trait-past-choice",
    "order": 249,
    "title": "Mixed Conditionals: Present Trait → Past Choice",
    "subtitle": "Flip direction: permanent trait NOW (If I weren’t shy) → different PAST decision (would have gone)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Reverse Cross-Time Bridge (Ongoing Trait NOW ➔ Past Fork t-1)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Build the SECOND mixed conditional direction: ongoing timeless/present trait in the IF-clause [If + S + Past Simple / were] -> unreal past result [S + would have + V3]",
    "reviewTags": [
      "b2-mixed-conditionals-present-trait-past-choice",
      "reverse-mixed-conditional",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-causative-passive-vs-active",
    "order": 250,
    "title": "Causative Passive vs. Active (Had Him Repair vs. Had It Repaired)",
    "subtitle": "Helper named in middle → bare verb / to V; Thing named in middle → past participle V3!",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Middle-Slot Switch (Helper Actor = Active V / To V · Thing = Passive V3)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Master causative ACTIVE when naming WHO did the work: [have + Person + BARE verb] (\"I had the mechanic check the brakes\") vs. [get + Person + TO + verb] (\"I got Leo to carry the box\")",
    "reviewTags": [
      "b2-causative-passive-vs-active",
      "causative-active-switch",
      "b2-roadmap"
    ]
  },
  {
    "id": "b2-fronted-prepositional-relatives",
    "order": 251,
    "title": "Fronted Prepositional Relatives in Formal Prose (In Which / By Whom)",
    "subtitle": "Pull the trailing preposition forward onto WHICH or WHOM (never \"in that\" or \"by who\"!)",
    "estimatedLevel": "B2",
    "levelLabel": "B2 · Formal Preposition Docking ([Prep + WHICH] · [Prep + WHOM] — Zero \"That/Who\")",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Pull a stranded end preposition (\"the box which Leo slept IN\") cleanly to the front of the relative clause for formal elegance (\"the box IN WHICH Leo slept\")",
    "reviewTags": [
      "b2-fronted-prepositional-relatives",
      "prep-which-whom",
      "b2-roadmap"
    ]
  },
  {
    "id": "c1-pied-piping-relatives",
    "order": 252,
    "title": "Formal Prepositional Relatives (On Which · By Whom)",
    "subtitle": "Fronting prepositions cleanly in formal analytical clauses",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Vector Anchor Fronting (Pied-Piping: Prep + Which / Whom)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Move a spatial or relational preposition to the bridge gate before the pronoun (\"the pedestal upon which the toy rested\") without doubling the preposition at the end",
    "reviewTags": [
      "c1-pied-piping-relatives",
      "prepositional-relatives",
      "c1-roadmap"
    ]
  },
  {
    "id": "fronting-topicalization",
    "order": 253,
    "title": "Fronting & Focus Shifts",
    "subtitle": "Quietly into the room crept the cat",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Camera Panning & Stage Fronting (Locative Inversion vs. Contrast Fronting)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Pull a spatial place phrase to slot 0 to pan the camera across a room before revealing the subject (\"Right beside the doorway stood an empty bowl\")",
    "reviewTags": [
      "fronting-topicalization",
      "locative-inversion",
      "c1-roadmap"
    ]
  },
  {
    "id": "ellipsis-substitution",
    "order": 254,
    "title": "Ellipsis & Auxiliaries (So, Too, Do)",
    "subtitle": "Leaving out understood words gracefully",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Structural Compression & Clean Auxiliary Anchors",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Trim repeated infinitive tails cleanly at the particle \"to\" (\"She wanted to leap, though she knew she shouldn’t have to\") instead of repeating the whole verb phrase",
    "reviewTags": [
      "ellipsis-substitution",
      "auxiliary-anchoring",
      "c1-roadmap"
    ]
  },
  {
    "id": "subjunctive-formal",
    "order": 255,
    "title": "Mandative Subjunctive & Formulaic Forms",
    "subtitle": "It is essential that he arrive on time",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Unbent Blueprint Field (Mandative Bare Verb & Negative No-Do)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Strip third-person \"-s\" and tense endings inside THAT-clauses triggered by urgency or authority (\"insisted that he arrive\", \"vital that the latch be oiled\")",
    "reviewTags": [
      "subjunctive-formal",
      "mandative-subjunctive",
      "c1-roadmap"
    ]
  },
  {
    "id": "conditional-inversion",
    "order": 256,
    "title": "Inverted Conditionals (Were / Had / Should)",
    "subtitle": "Had I known · Were it larger",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Delete \"If\" & Vault the Auxiliary Forward (Should / Were / Had)",
    "category": "grammar",
    "estimatedMinutes": 7,
    "firstObjective": "Delete \"if\" and vault the conditional operator to slot 0 across all 3 levels: Should (Type 1), Were... to (Type 2), and Had (Type 3)",
    "reviewTags": [
      "conditional-inversion",
      "inverted-conditionals",
      "c1-roadmap"
    ]
  },
  {
    "id": "concessive-inversion-as-though",
    "order": 257,
    "title": "Concessive Fronting (Adj + As / Though + S + V)",
    "subtitle": "Tall as the fence was · Try as it might",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Obstacle Spike Fronting (Yielding Without \"Although\" or \"But\")",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Front an adjective or adverb directly ahead of \"as / though + Subject + Verb\" (\"Tall as the fence was, the kitten cleared it\")",
    "reviewTags": [
      "concessive-inversion-as-though",
      "concessive-fronting",
      "c1-roadmap"
    ]
  },
  {
    "id": "not-until-only-after-inversion",
    "order": 258,
    "title": "Delayed Inversion (Not Until · Only When · Only By)",
    "subtitle": "Inverting the main clause, not the trigger clause",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Two-Plinth Delay (Hold Charge Across Plinth 1 ➔ Flip Plinth 2)",
    "category": "sentence-structure",
    "estimatedMinutes": 7,
    "firstObjective": "Hold normal S + V word order inside the fronted condition/time trigger (\"Not until the bell rang...\", \"Only after the door clicked...\")",
    "reviewTags": [
      "not-until-only-after-inversion",
      "delayed-inversion",
      "c1-roadmap"
    ]
  },
  {
    "id": "distancing-reporting-verbs",
    "order": 259,
    "title": "Nuanced Reporting Verbs",
    "subtitle": "Claim, allege, concede, urge, point out",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Stance Force Vectors (Endorse · Distance · Yield · Press)",
    "category": "verbs-perspective",
    "estimatedMinutes": 6,
    "firstObjective": "Signal authorial distance vs. endorsement using stance vectors: \"allege / claim\" (unproven push) vs. \"demonstrate / point out\" (verified fact)",
    "reviewTags": [
      "distancing-reporting-verbs",
      "stance-verbs",
      "c1-roadmap"
    ]
  },
  {
    "id": "hedging-boosters-academic",
    "order": 260,
    "title": "Academic Hedging & Precision Modifiers",
    "subtitle": "Arguably, ostensibly, overwhelmingly, marginally",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Force Dials (Arguably · Ostensibly · Overwhelmingly · Marginally)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Dial claim strength accurately instead of vague \"very/really\": \"overwhelmingly positive\" (massive majority), \"marginally higher\" (tiny sliver), \"ostensibly helpful\" (surface appearance hiding another motive)",
    "reviewTags": [
      "hedging-boosters-academic",
      "precision-modifiers",
      "c1-roadmap"
    ]
  },
  {
    "id": "nominalization-style",
    "order": 261,
    "title": "Nominalization & Sentence Weight",
    "subtitle": "Turning actions into concise noun phrases",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Mass Packing & Center-of-Gravity Control (Pack Event ➔ Cause/Result)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Pack an entire event clause (\"The bowl was moved suddenly\") into one compact noun block (\"The sudden relocation of the bowl...\") so a strong causal verb can link it smoothly",
    "reviewTags": [
      "nominalization-style",
      "sentence-weight",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-idiomatic-phrasals",
    "order": 262,
    "title": "Low-Frequency Idiomatic Phrasal Verbs",
    "subtitle": "Brush up on, boil down to, clamp down on, rule out",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Precision Metaphor Vectors (Compress · Seal Down · Sweep Clean)",
    "category": "phrasal-verbs",
    "estimatedMinutes": 6,
    "firstObjective": "Trace physical origins behind C1 phrasals: \"boil down to\" (reduce complex soup down to its single core drop), \"clamp down on\" (snap a metal vise down onto misbehavior), \"rule out\" (draw an ink line across an invalid clue), and \"brush up on\" (dust off rusty skills)",
    "reviewTags": [
      "c1-idiomatic-phrasals",
      "idiomatic-phrasals",
      "c1-roadmap"
    ]
  },
  {
    "id": "binomial-expressions",
    "order": 263,
    "title": "Fixed Binomials & Rhythm",
    "subtitle": "Odds and ends, trial and error, now and then",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · One-Way Acoustic Locks (Sound Order & Irreversible Pairs)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Preserve irreversible binomial order dictated by English sound & time physics (\"trial and error\", \"sooner or later\", \"safe and sound\", \"peace and quiet\", \"give and take\")",
    "reviewTags": [
      "binomial-expressions",
      "fixed-pairs",
      "c1-roadmap"
    ]
  },
  {
    "id": "register-shifting",
    "order": 264,
    "title": "Register Shifting (Casual ↔ Formal)",
    "subtitle": "Put up with ↔ tolerate · Find out ↔ ascertain",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Social Distance Slider (Warm Conversational ↔ Crisp Formal)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Map everyday phrasal verbs cleanly to single-word Latinate formal equivalents (\"put up with ↔ tolerate\", \"look into ↔ investigate\", \"turn down ↔ decline\", \"find out ↔ ascertain\")",
    "reviewTags": [
      "register-shifting",
      "register-calibration",
      "c1-roadmap"
    ]
  },
  {
    "id": "prepositional-precision-c1",
    "order": 265,
    "title": "Subtle Preposition Shifts",
    "subtitle": "Differ from/with · consist of/in · result in/from",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Vector Reversal Pairs (From ◀── Source vs. In ──▶ Outcome)",
    "category": "prepositions",
    "estimatedMinutes": 6,
    "firstObjective": "Reverse cause-and-effect cleanly with RESULT IN (Cause ──▶ Effect) vs. RESULT FROM (Effect ◀── Root Cause)",
    "reviewTags": [
      "prepositional-precision-c1",
      "preposition-shifts",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-connotation-thrifty-stingy",
    "order": 266,
    "title": "Connotation: Thrifty vs. Stingy, Determined vs. Stubborn",
    "subtitle": "Same behavior coordinate—opposite emotional spotlight (+ / −)",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Polarity Spin (Virtue Light vs. Flaw Shadow)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Separate words sharing the SAME physical behavior by speaker judgment: thrifty (+) vs. stingy (−), determined (+) vs. stubborn (−), confident (+) vs. arrogant (−)",
    "reviewTags": [
      "c1-connotation-thrifty-stingy",
      "connotation",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-precision-verbs-scrutinize-glance",
    "order": 267,
    "title": "Precision Verbs: Scrutinize, Glance, Glimpse, Survey",
    "subtitle": "Four distinct optical beams (magnify · flick · flash · sweep)",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Optical Laser Modes (Focus Beam · Duration · Sweep Radius)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Separate voluntary optical beams (\"glance AT\" = brief deliberate flick; \"scrutinize\" = intense magnifying-glass exam; \"survey\" = wide sweeping overview) from involuntary flashes (\"glimpse\" = accidental 0.2s flash without \"at\")",
    "reviewTags": [
      "c1-precision-verbs-scrutinize-glance",
      "optical-verbs",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-precision-speech-mutters-insists",
    "order": 268,
    "title": "Precision Speech: Mutters, Whispers, Insists, Counters",
    "subtitle": "Acoustic volume & pushback trajectories in dialogue",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Vocal Vectors (Low Rumble · Soft Air · Firm Lock · Rebound Shot)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Separate low-volume speech verbs: \"whisper\" (soft breathy air/secrecy) vs. \"mutter\" (grumbling low under breath in annoyance) vs. \"murmur\" (gentle soft flow)",
    "reviewTags": [
      "c1-precision-speech-mutters-insists",
      "speech-verbs",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-adj-noun-collocations",
    "order": 269,
    "title": "Adjective–Noun Collocations: Steep Learning Curve, Stark Contrast",
    "subtitle": "Magnetic high-impact geometry pairs in C1 prose",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Spatial Geometry Metaphors (Steep Slope · Stark Gap · Narrow Margin)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Master spatial C1 adjective-noun collocations: \"steep learning curve\" (rapid climb), \"stark contrast\" (sharp black-vs-white cliff), \"foregone conclusion\" (finish line already locked), \"viable alternative\" (bridge that holds weight)",
    "reviewTags": [
      "c1-adj-noun-collocations",
      "adj-noun-collocations",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-verb-adverb-collocations",
    "order": 270,
    "title": "Verb–Adverb Collocations: Flatly Refuse, Strongly Imply",
    "subtitle": "Exact high-impact amplifier pairings beyond \"very\"",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Precision Impulse Vectors (Flatly · Categorically · Strongly · Readily)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Pair absolute rejection verbs with crisp force adverbs: \"flatly refuse / deny\", \"categorically reject\", \"bitterly resent / regret\"",
    "reviewTags": [
      "c1-verb-adverb-collocations",
      "collocations",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-greek-latin-roots",
    "order": 271,
    "title": "Greek & Latin Roots (Spec, Duct, Port, Tract)",
    "subtitle": "Decoding unseen C1 words by snapping 3D root vectors apart",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Root Physics (SPEC Look · DUCT Lead · PORT Carry · TRACT Pull)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Decode unseen academic words on sight using 4 mechanical root cores: SPEC (look/beam), DUCT/DUCE (channel/lead), PORT (carry across), TRACT (pull/drag)",
    "reviewTags": [
      "c1-greek-latin-roots",
      "etymology-roots",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-everyday-metaphors",
    "order": 272,
    "title": "Metaphors in Everyday English (Bridge a Gap, Shed Light)",
    "subtitle": "Architectural & light-beam idioms kept cleanly unmixed",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Spatial Force Metaphors (Bridge Gaps · Shed Light · Pave the Way)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Use physical construction & light metaphors naturally: \"bridge a gap\" (connect two sides), \"shed light on\" (aim lamp onto dark mystery), \"pave the way for\" (smooth road ahead), \"spark a debate\" (ignite friction)",
    "reviewTags": [
      "c1-everyday-metaphors",
      "idiomatic-metaphors",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-understatement-irony-cues",
    "order": 273,
    "title": "Understatement & Irony Cues",
    "subtitle": "Not exactly thrilled · somewhat less than ideal · To put it mildly",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Vector Restraint (Dial Down the Surface ➔ Signal Huge Gap Beneath)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Decode British/academic understatement cues accurately: \"not exactly delighted\" (= furious), \"somewhat less than ideal\" (= a disaster), \"hardly a triumph\" (= clear failure)",
    "reviewTags": [
      "c1-understatement-irony-cues",
      "pragmatics-irony",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-precision-connectors-albeit-thereby",
    "order": 274,
    "title": "Precision Connectors: Albeit, Thereby, Notwithstanding",
    "subtitle": "Compact bridge hinges for dense academic synthesis",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Precision Hinges (Albeit Mid-Phrase · Thereby Causal -ing · Notwithstanding)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Use ALBEIT strictly as a verbless mid-phrase qualifier (\"slowly, albeit steadily\"; \"a cozy room, albeit noisy\")—NEVER followed by a full finite verb clause (\"albeit it was small\")",
    "reviewTags": [
      "c1-precision-connectors-albeit-thereby",
      "precision-connectors",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-cohesive-reference-former-latter",
    "order": 275,
    "title": "Cohesive Reference: Former, Latter, Such Measures",
    "subtitle": "Backward pointer magnets linking multi-sentence paragraphs",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Backward Radar (Former = #1 · Latter = #2 · Such + Shell Noun)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Lock \"the former\" (#1 item named) vs. \"the latter\" (#2 item named) strictly onto TWO-item pairs—NEVER use them for three or more items (\"the first\", \"the last\")",
    "reviewTags": [
      "c1-cohesive-reference-former-latter",
      "cohesive-reference",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-wordiness-reduction-editing",
    "order": 276,
    "title": "Wordiness Reduction & Clarity Editing",
    "subtitle": "Trimming dead weight & pleonasms for effortless aerodynamic flow",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Aerodynamic Trim (Delete Dead Padding · Cut Double Echoes)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Spot and delete classic redundancies/pleonasms (\"past history\" -> \"history\", \"advance warning\" -> \"warning\", \"revert back\" -> \"revert\", \"mutual cooperation\" -> \"cooperation\", \"free gift\" -> \"gift\")",
    "reviewTags": [
      "c1-wordiness-reduction-editing",
      "conciseness-editing",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-subtle-tense-shifts-storytelling",
    "order": 277,
    "title": "Subtle Tense Shifts in Storytelling",
    "subtitle": "Historic present · background past continuous · timeless essay truth",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Camera Timeline Switching (Past Reel ↔ Live Present Flash)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Use the Historic Present deliberately inside spoken anecdotes and reviews for vivid closeness (\"So I open the door, and there sits Leo holding my slipper!\")—without drifting randomly mid-sentence",
    "reviewTags": [
      "c1-subtle-tense-shifts-storytelling",
      "tense-shifts",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-aspect-punctual-vs-stative",
    "order": 278,
    "title": "Aspect & Punctual vs. Stative Verbs (Know, Own, Resemble)",
    "subtitle": "Continuous states vs. dual-state/action shifts (think, have, see, weigh)",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · State Field vs. Active Vector (Static Equilibrium ≠ Dynamic Motion)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Explain physically why pure state verbs (\"know, own, belong, resemble, consist, contain\") lock OUT \"-ing\"—they have no dynamic step-by-step motion",
    "reviewTags": [
      "c1-aspect-punctual-vs-stative",
      "stative-aspect",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-stative-temporary-behavior",
    "order": 279,
    "title": "Stative Verbs in Continuous for Temporary Behavior (You’re Being Kind)",
    "subtitle": "Permanent character trait (\"is selfish\") vs. live act (\"is being selfish\")",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Live-Act Toggle (Permanent Core vs. Temporary Stage Performance)",
    "category": "vocabulary",
    "estimatedMinutes": 5,
    "firstObjective": "Contrast permanent personality (\"Milo IS patient\") against an uncharacteristic temporary performance (\"Milo IS BEING unusually stubborn today\")",
    "reviewTags": [
      "c1-stative-temporary-behavior",
      "temporary-behavior",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-register-check-emails-idioms",
    "order": 280,
    "title": "C1 Register Check: Emails, Notes & Spoken Idioms",
    "subtitle": "Workplace correspondence, crisp shorthand notes & lively speech",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Three-Channel Calibration (Formal Email · Telegraphic Note · Spoken Idiom)",
    "category": "vocabulary",
    "estimatedMinutes": 6,
    "firstObjective": "Select modern crisp email openings & closings (\"Further to our call\", \"Should you need anything further\", \"Kind regards\") over archaic stiff Victorian phrasing (\"Enclosed please find herewith per your esteemed self\")",
    "reviewTags": [
      "c1-register-check-emails-idioms",
      "three-channel-register",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-scarcely-hardly-no-sooner",
    "order": 281,
    "title": "Scarcely / Barely Had… When vs. No Sooner… Than",
    "subtitle": "Instant paired sequence hinges in inverted Past Perfect",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Dual-Pair Magnet Hinges (Hardly/Scarcely ➔ WHEN · No Sooner ➔ THAN)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Lock the magnetic partner for each rapid-sequence opener: Hardly / Scarcely / Barely... WHEN vs. No sooner... THAN",
    "reviewTags": [
      "c1-scarcely-hardly-no-sooner",
      "paired-inversion",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-only-after-by-if-inversion",
    "order": 282,
    "title": "Only After / Only By / Only If Delayed Inversion",
    "subtitle": "Knowing exact gate boundaries before flipping Auxiliary + Subject",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Three \"Only\" Gates (When to Hold vs. When to Flip)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Invert the main clause cleanly across three \"Only\" gates: \"Only after [noun/clause]...\", \"Only by [-ing/noun]...\", \"Only if [condition clause]...\"",
    "reviewTags": [
      "c1-only-after-by-if-inversion",
      "only-inversion",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-little-seldom-under-no-circumstances",
    "order": 283,
    "title": "Little Did / Seldom Have / Under No Circumstances Inversion",
    "subtitle": "Emphatic negative & semi-negative wedges at slot 0",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Immediate Torque Wedges (Little Did · Seldom Have · Zero-Permission Lock)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Deploy three high-impact negative wedges fluently: \"Little did [S] know/realize...\", \"Seldom have [S] seen...\", and \"Under no circumstances should/may [S]...\"",
    "reviewTags": [
      "c1-little-seldom-under-no-circumstances",
      "negative-wedges",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-concessive-verb-fronting",
    "order": 284,
    "title": "Concessive Verb Fronting (Try As It Might · Fail Though We Did)",
    "subtitle": "Maximum force hitting an unyielding wall—without \"but\"",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Effort-First Vector ([Bare Verb] + As/Though + [S + Modal/Did])",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Front pure uninflected effort verbs (\"Try as she might\", \"Search as we may\", \"Shout though he did\", \"Argue as they will\") cleanly ahead of \"as/though\"",
    "reviewTags": [
      "c1-concessive-verb-fronting",
      "verb-fronting",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-split-infinitives-adverb-placement",
    "order": 285,
    "title": "Split Infinitives vs. Mid-Verb Adverb Placement",
    "subtitle": "Avoiding awkward ambiguity while placing adverbs cleanly in C1 prose",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Precision Scopes (Mid-Auxiliary Slot vs. Intentional Infinitive Split)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Lock adverbs into the clean mid-verb engine slot: AFTER the FIRST auxiliary and BEFORE the main verb (\"has ALREADY been checked\", \"could EASILY have slipped\")",
    "reviewTags": [
      "c1-split-infinitives-adverb-placement",
      "adverb-placement",
      "c1-roadmap"
    ]
  },
  {
    "id": "c1-reduced-relative-clauses",
    "order": 286,
    "title": "Reduced Relative Clauses with Past & Present Participles",
    "subtitle": "Trimming \"who is / which was\" for lean, punchy C1 prose",
    "estimatedLevel": "C1",
    "levelLabel": "C1 · Delete \"Who/Which + Be\" (Active Engine ➔ -ing | Passive Target ➔ V3)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Compress relative clauses directly onto nouns by deleting [who/which/that + be]: Active/ongoing verbs become V-ing (\"the kitten sleeping on the rug\"); Passive targets become V3 (\"the message written on the board\")",
    "reviewTags": [
      "c1-reduced-relative-clauses",
      "reduced-relatives",
      "c1-roadmap"
    ]
  },
  {
    "id": "c2-counterfactual-inversion-lest",
    "order": 287,
    "title": "Extraposition, Right-Dislocation & Lest Clauses",
    "subtitle": "It strikes me as curious that… · lest it slip · Be that as it may",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · End-Weight Balance, Anticipatory IT & Negative-Purpose Safeguards",
    "category": "fluency",
    "estimatedMinutes": 7,
    "firstObjective": "Shift bulky subject clauses effortlessly to the right end-focus weight slot using anticipatory \"It\" (\"It struck everyone as odd that the bowl had moved silently\")",
    "reviewTags": [
      "c2-counterfactual-inversion-lest",
      "extraposition-lest",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-correlative-comparatives",
    "order": 288,
    "title": "Proportional Correlatives (The More…, The Less…)",
    "subtitle": "Paired fronted comparatives without filler words",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Coupled Gradient Gears ([The + Comp...] ⇄ [The + Comp...])",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Couple rising/falling trajectories precisely: [The + comparative (+ S + V)], [the + comparative (+ S + V)] (\"The closer the kitten crept, the quieter its paws grew\")",
    "reviewTags": [
      "c2-correlative-comparatives",
      "proportional-correlatives",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-negative-counterfactual-inversion",
    "order": 289,
    "title": "Counterfactual Safeguards (Were It Not For · Had It Not Been For)",
    "subtitle": "Uncontracted formal negative inversion without \"if\"",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Shield Removal Field (Present Shield: Were It Not For · Past Shield: Had It Not Been For)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Separate timeframes cleanly without \"if\": \"Were it not for + Noun\" (present/ongoing shield: \"would fall / would be\") vs. \"Had it not been for + Noun\" (past rescue shield: \"would have fallen\")",
    "reviewTags": [
      "c2-negative-counterfactual-inversion",
      "counterfactual-shields",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-lest-subjunctive-clauses",
    "order": 290,
    "title": "Negative Purpose Safeguards (Lest + Bare Subjunctive)",
    "subtitle": "For fear that it slip · lest anyone notice",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Negative Barrier Field (\"Lest\" Already Contains \"NOT\")",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Use \"lest\" cleanly in both preventive safeguards (\"walked softly lest he wake the dog\") and anxiety reports (\"feared lest the storm break\")",
    "reviewTags": [
      "c2-lest-subjunctive-clauses",
      "lest-subjunctive",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-comparative-auxiliary-ellipsis",
    "order": 291,
    "title": "Comparative & Post-Auxiliary Ellipsis",
    "subtitle": "Faster than we thought it would · wanted to do so",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Tense-True Shortcuts (Match Hidden Stack · Never Strand Wrong Aux)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Preserve tense & voice integrity inside comparative ellipsis (\"Milo jumped higher than anyone thought he COULD / WOULD\", NOT \"...thought he can\"!) ",
    "reviewTags": [
      "c2-comparative-auxiliary-ellipsis",
      "comparative-ellipsis",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-so-such-inverted-result",
    "order": 292,
    "title": "So + Adj / Such + Be Inversion (So Tall Was the Fence…)",
    "subtitle": "Fronted degree clauses with inversion",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Fronted Magnitude Waves (So + Adj + V + S + That · Such + Be + N + That)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Front intense degree clauses cleanly for vivid literary force: \"So quiet WAS the studio that you could hear a feather land\" (never \"So quiet the studio was\")",
    "reviewTags": [
      "c2-so-such-inverted-result",
      "so-such-inversion",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-pseudo-cleft-all-what",
    "order": 293,
    "title": "Reversed & All-Cleft Focusing (All It Needed Was…)",
    "subtitle": "Weighting end-focus for argumentative precision",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Spotlight Laser Frames (All-Cleft Limit vs. Reversed End-Target)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Wield ALL-CLEFTS to narrow focus down to ONE sole essential item (\"All the frightened kitten really needed was a quiet corner\")—with zero plural traps (\"All I want IS/ARE...\")",
    "reviewTags": [
      "c2-pseudo-cleft-all-what",
      "all-reversed-clefts",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-appositive-extraposition",
    "order": 294,
    "title": "Extraposition & Non-Restrictive Apposition",
    "subtitle": "Balancing complex noun clauses cleanly",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Balanced Beams (Anticipatory Object \"It\" & Paired Appositive Side-Notes)",
    "category": "sentence-structure",
    "estimatedMinutes": 6,
    "firstObjective": "Master OBJECT extraposition after perception & stance verbs: \"find/consider/make/think IT + Adjective + to/that...\" (\"We found it striking that...\", \"She made it clear that...\", NEVER \"We found striking that...\")",
    "reviewTags": [
      "c2-appositive-extraposition",
      "object-extraposition",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-ever-wh-concessives",
    "order": 295,
    "title": "Wh-ever Concessive Clauses (However Hard · Whatever)",
    "subtitle": "Universal concession without superfluous \"but\"",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · All-Range Sweeps (However + Adj/Adv · Whatever / No Matter What · Zero \"But\")",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Separate two completely different uses of HOWEVER: (1) Standalone contrast adverb (\"However, the latch held\" + comma) vs. (2) Degree subordinator pulling its adjective/adverb straight upfront (\"However carefully the cat stepped, the loose board creaked\")",
    "reviewTags": [
      "c2-ever-wh-concessives",
      "wh-ever-concessives",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-pragmatic-understatement-refusal",
    "order": 296,
    "title": "Pragmatic Understatement & Polite Refusal",
    "subtitle": "Declining gracefully without friction or awkward bluntness",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Soft Deflection Shields (Preserve Relationship While Holding Boundary)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Deflect unwelcome requests cleanly without blunt \"No\" or dishonest false promises (\"Much as I’d love to help, my schedule won’t stretch that far\")",
    "reviewTags": [
      "c2-pragmatic-understatement-refusal",
      "polite-refusal",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-discourse-compression-pro-forms",
    "order": 297,
    "title": "Discourse Compression: Pro-Forms & So / Not Substitution",
    "subtitle": "Ultra-lean dialogue pivots (If so · If not · Appear not to)",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Zero-Drag Pivots (If So / If Not · Think Not · Do So · Such That)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Compress entire conditional clauses down to 2 words cleanly: \"If so\" (= if that is true) vs. \"If not\" (= otherwise)",
    "reviewTags": [
      "c2-discourse-compression-pro-forms",
      "pro-forms",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-subjunctive-nuances-be-that-come-what-may",
    "order": 298,
    "title": "Subjunctive Nuances: Be That As It May · Lest · Come What May",
    "subtitle": "Formulaic architectural pivots in polished C2 speech & prose",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Formulaic Force Pivots (Concede & Pivot · Unconditional Resolve · Safeguard)",
    "category": "fluency",
    "estimatedMinutes": 5,
    "firstObjective": "Wield signature formulaic subjunctives effortlessly in spoken debate and essays: \"Be that as it may...\" (grant point yet move forward), \"Come what may\" (no matter what happens), \"Suffice it to say...\" (enough said without rambling), \"Far be it from me to...\" (tactful humble disclaimer)",
    "reviewTags": [
      "c2-subjunctive-nuances-be-that-come-what-may",
      "formulaic-subjunctives",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-irony-litotes-double-negative",
    "order": 299,
    "title": "Irony, Litotes & Double-Negative Calibration",
    "subtitle": "Calculated double-negation (\"not unimpressed\") vs. accidental crashes",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Scalar Litotes (Not Un- = Guarded Approval ≠ Enthusiastic Yes)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Separate intentional C2 LITOTES (\"not displeased\", \"not insignificant\", \"not uncommon\") from sloppy double negatives (\"didn’t find nothing\")",
    "reviewTags": [
      "c2-irony-litotes-double-negative",
      "litotes-calibration",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-near-synonym-mitigate-allay-appease",
    "order": 300,
    "title": "Near-Synonym Precision: Mitigate vs. Allay vs. Appease",
    "subtitle": "Exact target compatibility across harm, fear, and anger",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Target-Locked Verbs (Mitigate Harm · Allay Fears · Appease Critics)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Lock each C2 soothing verb strictly to its rightful object: MITIGATE (damage/risk/pain—reduce physical/systemic severity), ALLAY (fears/doubts/suspicions—calm inner anxiety), APPEASE (critics/angry crowds/appetite—satisfy a demanding person/force, sometimes reluctantly)",
    "reviewTags": [
      "c2-near-synonym-mitigate-allay-appease",
      "near-synonyms",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-rhetorical-balance-parallelism-chiasmus",
    "order": 301,
    "title": "Rhetorical Balance: Parallelism & Chiasmus in Essays",
    "subtitle": "Symmetric cadence, tricolon & mirror inversion (A–B / B–A)",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Structural Symmetry (Parallel Tracks · Rule-of-Three · Mirror Chiasmus)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Enforce strict grammatical symmetry across lists and correlatives (\"neither X nor Y\", \"not only to inspire, but also to challenge\")—never break shapes mid-track (\"enjoyed climbing, sprinting, and to nap\" -> \"napping\")",
    "reviewTags": [
      "c2-rhetorical-balance-parallelism-chiasmus",
      "parallelism-chiasmus",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-translating-idiomatic-flavor",
    "order": 302,
    "title": "Translating Idiomatic Flavor Across Contexts",
    "subtitle": "Transferring intent, rhythm, and social temperature rather than dead literal words",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Equivalence Calibration (Literal Trap vs. Idiomatic Counterpart)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Avoid absurd word-for-word L1 idiom transfers by matching functional English equivalents with identical emotional heat and register",
    "reviewTags": [
      "c2-translating-idiomatic-flavor",
      "idiomatic-equivalence",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-academic-stance-hedging-clarity",
    "order": 303,
    "title": "Academic Stance: Hedging Without Sounding Indecisive",
    "subtitle": "Authoritative C2 precision (\"the evidence points strongly toward...\")",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Calibrated Authority (Strong Claim Backbone + Exact Scope Limits)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Replace weak apologetic double hedges (\"It kind of might possibly suggest maybe...\") with ONE strong evidence-backed C2 verb (\"strongly suggests\", \"points convincingly toward\", \"lends weight to\")",
    "reviewTags": [
      "c2-academic-stance-hedging-clarity",
      "academic-stance",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-collocational-constraints-abstract-nouns",
    "order": 304,
    "title": "Collocational Constraints with Abstract Nouns",
    "subtitle": "Wielding exact verb-noun pairs (\"pose a threat · exert influence · harbor doubts\")",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Precision Magnets (Pose Threat · Exert Force · Harbor Doubt · Warrant Attention)",
    "category": "fluency",
    "estimatedMinutes": 6,
    "firstObjective": "Master C2 abstract verb-noun locks: \"pose a threat/challenge\" (never \"make a threat\" for inanimate hazards!), \"exert pressure/influence\" (apply steady force), \"harbor doubts/suspicions\" (shelter hidden worry inside), \"warrant attention/caution\" (deserve action)",
    "reviewTags": [
      "c2-collocational-constraints-abstract-nouns",
      "abstract-collocations",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-editing-clinic-precision-flow",
    "order": 305,
    "title": "C2 Editing Clinic: Precision, Flow & Zero Ambiguity",
    "subtitle": "Polishing pronoun chains, squinting modifiers & rhythm to publication grade",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Final Diagnostic Pass (Squinting Modifiers · Pronoun Clarity · Cadence)",
    "category": "fluency",
    "estimatedMinutes": 7,
    "firstObjective": "Spot and untangle AMBIGUOUS PRONOUN CHAINS (\"When Leo greeted Milo, he purred\" ➔ \"Milo purred when Leo greeted him\")",
    "reviewTags": [
      "c2-editing-clinic-precision-flow",
      "editing-clinic",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-proportional-correlatives-sooner-safer",
    "order": 306,
    "title": "Proportional Correlatives (The Sooner…, The Safer…)",
    "subtitle": "Compressed aphorisms, complex noun pulls & elliptical balance",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Precision Correlative Mastery (Long Noun Pulls & Verbless Compression)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Compress paired statements cleanly into timeless C2 aphorisms (\"The sooner, the safer\"; \"The simpler the rule, the higher the compliance\")",
    "reviewTags": [
      "c2-proportional-correlatives-sooner-safer",
      "correlatives-clinic",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-were-it-not-for-vs-but-for",
    "order": 307,
    "title": "Were It Not For vs. But For Counterfactual Economy",
    "subtitle": "Choosing between 4-word ceremony, 2-word punch, and \"If it weren’t for\"",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Economy Dial (Ceremonial \"Were/Had It Not Been For\" ↔ Sleek 2-Word \"But For\")",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Compare three ways to remove a rescuing factor by register: \"If it hadn’t been for\" (warm conversation) ↔ \"Had it not been for\" (ceremonial/formal emphasis) ↔ \"But for\" (razor-sharp 2-word C2 compression)",
    "reviewTags": [
      "c2-were-it-not-for-vs-but-for",
      "counterfactual-economy",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-mandative-subjunctive-adjectives",
    "order": 308,
    "title": "Mandative Subjunctive After Adjectives (Essential That It Remain)",
    "subtitle": "Adjective & noun triggers (\"vital / imperative / condition that...\")",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Blueprint Authority (Adjective & Noun Mandates: Imperative · Condition · Proposal)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Spot ALL mandative trigger shapes beyond verbs: Adjectives (\"It is essential / imperative / advisable / crucial / preferable that...\") AND Nouns (\"on condition that...\", \"the requirement / suggestion that...\")",
    "reviewTags": [
      "c2-mandative-subjunctive-adjectives",
      "mandative-adjectives",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-lest-for-fear-that-clinic",
    "order": 309,
    "title": "Lest & For Fear That Clauses Without Double Negatives",
    "subtitle": "Contrasting bare subjunctive \"lest\" vs. modal \"for fear that... might\"",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Twin Caution Rails (Lest + Bare Subjunctive vs. For Fear That + Might/Should)",
    "category": "grammar",
    "estimatedMinutes": 5,
    "firstObjective": "Contrast LEST (takes bare subjunctive or \"should\", zero \"not\") cleanly against FOR FEAR (THAT) (takes normal tense or \"might / would\", also zero redundant \"not\"!)",
    "reviewTags": [
      "c2-lest-for-fear-that-clinic",
      "for-fear-that",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-so-adj-such-be-fronting",
    "order": 310,
    "title": "So + Adjective / Such + Be Narrative Fronting",
    "subtitle": "Storytelling surge curves (\"So fierce was the gale... · Such was his poise...\")",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Literary Narrative Curves (Intensity Fronting + Auxiliary/Be Flip)",
    "category": "grammar",
    "estimatedMinutes": 6,
    "firstObjective": "Craft vivid storytelling peaks using \"So + Adj/Adv + BE/DID/COULD + S + that...\" and \"Such + WAS/WERE + Noun + that...\"",
    "reviewTags": [
      "c2-so-adj-such-be-fronting",
      "narrative-fronting",
      "c2-roadmap"
    ]
  },
  {
    "id": "c2-comparative-ellipsis-tense-backshift",
    "order": 311,
    "title": "Comparative Ellipsis & Tense Backshift Alignment",
    "subtitle": "Resolving tricky \"than / as\" omissions & reported backshifts without drift",
    "estimatedLevel": "C2",
    "levelLabel": "C2 · Finale Diagnostic (Comparative Target Alignment · Tense Anchor Sync)",
    "category": "grammar",
    "estimatedMinutes": 7,
    "firstObjective": "Avoid absurd comparative ellipsis ambiguities (\"Milo trusts Leo more than Sam\" = more than Sam trusts Leo OR more than Milo trusts Sam? ➔ add \"than Sam does\" or \"than he does Sam\"!)",
    "reviewTags": [
      "c2-comparative-ellipsis-tense-backshift",
      "ellipsis-backshift",
      "c2-roadmap"
    ]
  }
];

const DEFAULT_STUB_SCENE: SceneSpec = {
  sceneId: 'doorway',
  action: 'waitBeside',
  mood: 'curious',
  accessibleText: 'The cat waits beside a doorway.',
  caption: 'Interactive 3D lesson preview',
};

export function toDashboardLessonStub(summary: CurriculumLessonSummary): Lesson {
  return {
    id: summary.id,
    order: summary.order,
    title: summary.title,
    subtitle: summary.subtitle,
    estimatedLevel: summary.estimatedLevel,
    ...(summary.levelLabel ? { levelLabel: summary.levelLabel } : {}),
    category: summary.category,
    estimatedMinutes: summary.estimatedMinutes,
    prerequisites: [],
    objectives: summary.firstObjective ? [summary.firstObjective] : [],
    defaultScene: DEFAULT_STUB_SCENE,
    understand: {
      title: summary.title,
      explanation: summary.subtitle,
      ruExplanation: '',
      contrastA: { label: 'A', example: '', note: '', scene: DEFAULT_STUB_SCENE },
      contrastB: { label: 'B', example: '', note: '', scene: DEFAULT_STUB_SCENE },
    },
    exploreOptions: [],
    exercises: [],
    reviewTags: summary.reviewTags,
  };
}

export const DASHBOARD_LESSON_STUBS: Lesson[] = CURRICULUM_LESSON_SUMMARIES.map(
  toDashboardLessonStub
);

export const DASHBOARD_ROADMAP_STUBS: CurriculumTopicMeta[] = CURRICULUM_LESSON_SUMMARIES.map(
  (summary) => ({
    id: summary.id,
    order: summary.order,
    title: summary.title,
    subtitle: summary.subtitle,
    estimatedLevel: summary.estimatedLevel,
    ...(summary.levelLabel ? { levelLabel: summary.levelLabel } : {}),
    category: summary.category,
    prerequisites: [],
    objectives: summary.firstObjective ? [summary.firstObjective] : [],
    explanations: [],
    ruExplanations: [],
    examples: [],
    sceneVariants: [],
    exerciseTypes: [],
    reviewTags: summary.reviewTags,
    status: 'ready',
  })
);
