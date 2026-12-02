export type WordPartKind = 'prefix' | 'root' | 'suffix';

export interface DetectedWordPart {
  text: string;
  kind: WordPartKind;
  meaning: string;
}

export interface WordDetectiveReport {
  cleanWord: string;
  parts: DetectedWordPart[];
  hasPrefix: boolean;
  hasSuffix: boolean;
  roleClue: string;
  possiblePos: string[];
  polysemyNote: string | null;
  falseClueWarning: string | null;
  strategySummary: string;
}

const PREFIX_RULES: { prefix: string; meaning: string; minRemainder: number }[] = [
  { prefix: 'under', meaning: 'too little / beneath', minRemainder: 3 },
  { prefix: 'over', meaning: 'too much / above', minRemainder: 3 },
  { prefix: 'mis', meaning: 'wrongly / badly', minRemainder: 3 },
  { prefix: 'dis', meaning: 'not / opposite / undo', minRemainder: 3 },
  { prefix: 'pre', meaning: 'before', minRemainder: 3 },
  { prefix: 'non', meaning: 'not', minRemainder: 3 },
  { prefix: 'un', meaning: 'not / reverse action', minRemainder: 3 },
  { prefix: 're', meaning: 'again / back', minRemainder: 3 },
  { prefix: 'im', meaning: 'not (before m/p/b)', minRemainder: 3 },
  { prefix: 'in', meaning: 'not (in some words)', minRemainder: 3 },
];

const SUFFIX_RULES: { suffix: string; meaning: string; posHint: string; minStem: number }[] = [
  { suffix: 'ableness', meaning: 'tangible capability state packed into one concept', posHint: 'Packed State', minStem: 3 },
  { suffix: 'ship', meaning: 'relational bridge or force field connecting entities or marking mastery (friendship, ownership)', posHint: 'Relational Bridge', minStem: 3 },
  { suffix: 'tion', meaning: 'process, mechanism, or system in motion', posHint: 'Active Mechanism', minStem: 3 },
  { suffix: 'sion', meaning: 'process, mechanism, or energy flow in motion', posHint: 'Active Mechanism', minStem: 3 },
  { suffix: 'ment', meaning: 'tangible result or packed footprint left behind by an action', posHint: 'Tangible Outcome', minStem: 3 },
  { suffix: 'ness', meaning: 'pure state or quality isolated in a vacuum', posHint: 'Isolated State', minStem: 3 },
  { suffix: 'able', meaning: 'open capability — built to receive an action', posHint: 'Capability Property', minStem: 3 },
  { suffix: 'ible', meaning: 'structural capability — ready to receive an action', posHint: 'Capability Property', minStem: 3 },
  { suffix: 'less', meaning: 'zero trace / empty vacuum without this item', posHint: 'Empty State', minStem: 3 },
  { suffix: 'ity', meaning: 'concentrated quality container', posHint: 'Quality Container', minStem: 3 },
  { suffix: 'ful', meaning: 'container packed full of that quality', posHint: 'Filled Property', minStem: 3 },
  { suffix: 'ly', meaning: 'trajectory modifier shaping how an action unfolds', posHint: 'Motion Modifier', minStem: 3 },
  { suffix: 'er', meaning: 'active entity or tool driving the action', posHint: 'Active Driver', minStem: 3 },
  { suffix: 'ed', meaning: 'internal receiver state — energy absorbed inside', posHint: 'Receiver State', minStem: 3 },
  { suffix: 'ing', meaning: 'external emitter source — energy radiating outward', posHint: 'Emitter Source', minStem: 3 },
];

// High-frequency traps where leading letters look like prefixes but are part of the root
const FALSE_CLUE_TRAPS: Record<string, string> = {
  uncle: '"uncle" starts with un-, but "cle" is not a root word. Clues help—always check a dictionary on short lookalikes.',
  under: '"under" is a whole base word, not un- + der.',
  unit: '"unit" is a single root word, not un- + it.',
  union: '"union" comes from Latin unus (one), not un- + ion.',
  read: '"read" starts with re-, but it is a base verb (contrast with re-read = launch the reading action again).',
  real: '"real" starts with re-, not re- + al.',
  ready: '"ready" is a whole root word, not re- + ady.',
  reach: '"reach" starts with re-, not re- + ach.',
  reason: '"reason" is a single root word, not re- + ason.',
  dish: '"dish" is a single solid object, not dis- + h.',
  miss: '"miss" is a single base action, not mis- + s.',
  pretty: '"pretty" is a single base quality, not pre- + tty.',
  ostensibly: 'No common English prefix here — rely on sentence contrast (e.g. "though worries lingered") and check a dictionary.',
  mitigate: 'Derived from Latin mitis (mild) — sentence context ("helped soften/reduce noise") is your best clue.',
};

const DUAL_USE_AND_POLYSEMY: Record<string, { pos: string[]; note: string }> = {
  brush: {
    pos: ['Packaged Static Object [a brush]', 'Directed Launch Vector [to → brush]'],
    note: '[a] Object Packaging isolates one bristled tool resting in space ("a green brush"); [to →] Launch Vector directs energy onto fur ("to brush the cat").',
  },
  run: {
    pos: ['Fast Physical Propulsion', 'Steering a System / Shop', 'Single Sprint Burst'],
    note: '"run fast" fires physical propulsion across the floor != "run a shop" steers a neighborhood store. Neighboring objects decide the vector!',
  },
  book: {
    pos: ['Packaged Object [a book]', 'Reserve Action Vector [to → book]'],
    note: '"read a book" handles a physical reading object vs. "to book a table" launches an action vector reserving space.',
  },
  watch: {
    pos: ['Packaged Timepiece [a watch]', 'Sustained Gaze Vector [to → watch]'],
    note: '"check your watch" points to a wrist object vs. "watch the bird" locks an ongoing gaze vector onto motion.',
  },
  light: {
    pos: ['Packaged Lamp / Brightness', 'Low-Mass Property', 'Ignite Vector [to → light]'],
    note: 'Check surrounding anchors: "a light box" signals low physical weight, while "turn on the light" names a glowing source.',
  },
  match: {
    pos: ['Game Event / Fire Stick', 'Alignment Vector [to → match]'],
    note: 'Look at nearby anchors: "win the match" packages an event, whereas "colors match" aligns two patterns in space.',
  },
  park: {
    pos: ['Open Green Volume [in the park]', 'Settle Position Vector [to → park]'],
    note: '"walk in the park" frames a 3D outdoor space vs. "park near the door" directs a vehicle to rest at a point.',
  },
  play: {
    pos: ['Staged Theater Piece', 'Energy Release / Perform Vector'],
    note: '[a] + play frames a staged work; Anchor + play + game/instrument launches active energy.',
  },
};

export function normalizeWordToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[^a-z]+|[^a-z]+$/g, '');
}

export function detectWordRoleInContext(word: string, sentence: string): {
  roleClue: string;
  inferredPos: string | null;
} {
  const clean = normalizeWordToken(word);
  if (!clean || !sentence.trim()) {
    return {
      roleClue: 'Add a short sentence to see whether surrounding markers package a static object or fire an action vector.',
      inferredPos: null,
    };
  }

  const tokens = sentence
    .toLowerCase()
    .replace(/[^a-z'\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const idx = tokens.findIndex((t) => t === clean || t.startsWith(clean));
  if (idx === -1) {
    return {
      roleClue: 'Include the target word inside your sentence so its spatial neighbors can be checked.',
      inferredPos: null,
    };
  }

  const prev = idx > 0 ? tokens[idx - 1] : '';
  const prev2 = idx > 1 ? tokens[idx - 2] : '';
  const next = idx < tokens.length - 1 ? tokens[idx + 1] : '';

  const determiners = new Set(['a', 'an', 'the', 'this', 'that', 'my', 'your', 'its', 'their', 'some', 'every']);
  const verbMarkers = new Set(['to', 'will', 'would', 'can', 'could', 'must', 'should', 'might', 'may', 'did', 'does', 'do', 'dont', "don't"]);
  const subjectPronouns = new Set(['i', 'you', 'we', 'they', 'he', 'she', 'it']);
  const degreeWords = new Set(['very', 'so', 'too', 'quite', 'extremely', 'ostensibly', 'slightly']);
  const linkingVerbs = new Set(['is', 'are', 'was', 'were', 'looks', 'seems', 'feels', 'sounds', 'became']);

  if (determiners.has(prev) || (determiners.has(prev2) && !verbMarkers.has(prev))) {
    if (next && !['in', 'on', 'at', 'by', 'to', 'for', 'with', 'and', 'or', 'that'].includes(next) && determiners.has(prev)) {
      return {
        roleClue: `Follows packaging marker "${prev}" before "${next}" — acts as a packaged object or shape modifier.`,
        inferredPos: 'Noun / Adjective',
      };
    }
    return {
      roleClue: `Follows packaging marker "${prev}" — [${prev}] isolates "${clean}" as a concrete static item in space.`,
      inferredPos: 'Noun',
    };
  }

  if (verbMarkers.has(prev) || subjectPronouns.has(prev)) {
    return {
      roleClue: `Follows launch marker "${prev}" — [${prev} →] aims "${clean}" as an active motion or action vector.`,
      inferredPos: 'Verb',
    };
  }

  if (degreeWords.has(prev) || linkingVerbs.has(prev)) {
    return {
      roleClue: `Follows state connector "${prev}" — tunes the quality or state of an anchor.`,
      inferredPos: 'Adjective / Adverb',
    };
  }

  return {
    roleClue: `Check neighboring anchors ("${prev || 'start'} … ${next || 'end'}") to see whether "${clean}" rests as an object or fires an action.`,
    inferredPos: null,
  };
}

export function analyzeUnknownWord(rawWord: string, contextSentence = ''): WordDetectiveReport {
  const cleanWord = normalizeWordToken(rawWord);
  if (!cleanWord) {
    return {
      cleanWord: '',
      parts: [],
      hasPrefix: false,
      hasSuffix: false,
      roleClue: 'Enter a word to inspect its parts, grammatical role, and context.',
      possiblePos: [],
      polysemyNote: null,
      falseClueWarning: null,
      strategySummary: 'Spot clues -> Guess -> Check a dictionary.',
    };
  }

  const parts: DetectedWordPart[] = [];
  let working = cleanWord;
  let detectedPrefix: DetectedWordPart | null = null;
  let detectedSuffix: DetectedWordPart | null = null;
  let suffixPos: string | null = null;

  const trap = FALSE_CLUE_TRAPS[cleanWord] ?? null;

  if (!trap) {
    for (const rule of PREFIX_RULES) {
      if (
        working.startsWith(rule.prefix) &&
        working.length - rule.prefix.length >= rule.minRemainder
      ) {
        detectedPrefix = {
          text: `${rule.prefix}-`,
          kind: 'prefix',
          meaning: rule.meaning,
        };
        working = working.slice(rule.prefix.length);
        break;
      }
    }

    for (const rule of SUFFIX_RULES) {
      if (
        working.endsWith(rule.suffix) &&
        working.length - rule.suffix.length >= rule.minStem
      ) {
        detectedSuffix = {
          text: `-${rule.suffix}`,
          kind: 'suffix',
          meaning: rule.meaning,
        };
        suffixPos = rule.posHint;
        working = working.slice(0, working.length - rule.suffix.length);
        break;
      }
    }
  }

  if (detectedPrefix) parts.push(detectedPrefix);
  parts.push({
    text: working,
    kind: 'root',
    meaning:
      detectedPrefix || detectedSuffix
        ? `base stem ("${working}")`
        : 'single root / base word',
  });
  if (detectedSuffix) parts.push(detectedSuffix);

  const { roleClue, inferredPos } = detectWordRoleInContext(cleanWord, contextSentence);
  const poly = DUAL_USE_AND_POLYSEMY[cleanWord] ?? null;

  const posSet = new Set<string>();
  if (inferredPos) posSet.add(inferredPos);
  if (suffixPos) posSet.add(suffixPos);
  if (poly) poly.pos.forEach((p) => posSet.add(p));

  const strategySummary = trap
    ? 'Word parts look misleading here — check sentence context and verify in a dictionary.'
    : detectedPrefix || detectedSuffix
      ? `Combine parts (${parts.map((p) => p.text).join(' + ')}) with spatial context, then verify in a dictionary.`
      : poly
        ? 'No affixes found — check whether the slot packages a static object [a] or fires an action vector [to →].'
        : 'Spot surrounding context clues, map the spatial role, then verify the exact sense in a dictionary.';

  return {
    cleanWord,
    parts,
    hasPrefix: Boolean(detectedPrefix),
    hasSuffix: Boolean(detectedSuffix),
    roleClue,
    possiblePos: Array.from(posSet),
    polysemyNote: poly?.note ?? null,
    falseClueWarning: trap,
    strategySummary,
  };
}
