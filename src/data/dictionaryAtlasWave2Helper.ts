import type {
  DictionaryEntry,
  DictionaryPosShift,
  DictionaryRegister,
  DictionaryVisualMotif,
  DictionaryWorldMode,
  MorphKind,
  RootFamilySpec,
} from '../types/dictionary';
import type { CefrLevel } from '../types/learning';

export interface Wave2MorphSeed {
  text: string;
  kind: MorphKind;
  key: string;
  en: string;
  ru: string;
  es: string;
}

export interface Wave2EntrySeed {
  id: string;
  word: string;
  lemma?: string;
  phonetic: string;
  pos: string;
  cefr: CefrLevel;
  reg?: DictionaryRegister;
  familyId: string;
  motif: DictionaryVisualMotif;
  formula: string;
  en: string;
  ru: string;
  es: string;
  hookEn: string;
  hookRu: string;
  hookEs: string;
  compare: string;
  trapEn: string;
  trapRu: string;
  trapEs: string;
  realEn: string;
  realRu: string;
  realEs: string;
  ex1: string;
  ex1Ru: string;
  ex1Es: string;
  ex2: string;
  ex2Ru: string;
  ex2Es: string;
  shift?: [string, string, string];
  world?: DictionaryWorldMode;
  morphs?: Wave2MorphSeed[];
  tags?: string[];
}

export const WAVE2_ROOT_FAMILIES: RootFamilySpec[] = [
  {
    id: 'core-a1',
    rootLabel: 'core everyday anchors',
    origin: 'Old English',
    visualMotif: 'arch-build',
    coreMetaphor: {
      en: 'High-frequency nouns, verbs, and articles that anchor every English sentence.',
      ru: 'Базовые существительные, глаголы и артикли, на которых держится каждая английская фраза.',
      es: 'Sustantivos, verbos y artículos esenciales que sostienen cada frase cotidiana.',
    },
    etymologyStory: {
      en: 'Most everyday A1 words come from Old English home life—short, crisp sounds designed for fast, clear communication.',
      ru: 'Большинство базовых слов A1 пришли из древнеанглийского быта: короткие, ёмкие звуки для быстрой и ясной речи.',
      es: 'La mayoría de las palabras A1 provienen del inglés antiguo: sonidos breves y directos para hablar con claridad.',
    },
  },
  {
    id: 'perception-wave2',
    rootLabel: 'see · hear · sense · know',
    origin: 'Old English',
    visualMotif: 'lens-beam',
    coreMetaphor: {
      en: 'How attention enters through eyes, ears, and memory—passive flash vs. focused tracking.',
      ru: 'Как внимание проходит через глаза, уши и память: случайный импульс vs. сфокусированное слежение.',
      es: 'Cómo entra la atención por los ojos, oídos y memoria: destello pasivo frente a foco sostenido.',
    },
    etymologyStory: {
      en: 'English splits perception by effort: see/hear happen on their own, while look at/listen/watch/eavesdrop steer your attention beam on purpose.',
      ru: 'Английский разделяет восприятие по усилию: see/hear происходят сами, а look at/listen/watch/eavesdrop направляют луч внимания осознанно.',
      es: 'El inglés divide la percepción según el esfuerzo: see/hear ocurren solos y look at/listen/watch/eavesdrop dirigen el foco adrede.',
    },
  },
  {
    id: 'motion-transfer',
    rootLabel: 'walk · carry · shift · flow',
    origin: 'Old English',
    visualMotif: 'vector-path',
    coreMetaphor: {
      en: 'Physical trajectories and directional swaps between places, speakers, and objects.',
      ru: 'Физические траектории и обмен предметами между местами, собеседниками и объектами.',
      es: 'Trayectorias físicas e intercambios direccionales entre lugares, personas y objetos.',
    },
    etymologyStory: {
      en: 'From calm steps (walk) to anxious loops (pace) and stealth (sneak), English motion verbs encode manner right inside the verb core.',
      ru: 'От ровного шага (walk) до тревожного кружения (pace) и скрытности (sneak) английские глаголы движения прячут манеру внутри самого корня.',
      es: 'Desde el paso tranquilo (walk) hasta el vaivén inquieto (pace) y el sigilo (sneak), los verbos de movimiento codifican la manera en la raíz.',
    },
  },
];

const WORLD_LABEL: Record<DictionaryWorldMode, { en: string; ru: string; es: string; detail: string }> = {
  town: { en: 'Meowland', ru: 'Meowland', es: 'Meowland', detail: 'Explore in Meowland districts' },
  detective: { en: 'Meowsleuth', ru: 'Meowsleuth', es: 'Meowsleuth', detail: 'Use in Meowsleuth clue cases' },
  lab: { en: 'Cat Lab', ru: 'Cat Lab', es: 'Cat Lab', detail: 'Test physics cues in Cat Lab' },
  cinema: { en: 'Meowscreeny', ru: 'Meowscreeny', es: 'Meowscreeny', detail: 'Watch in Meowscreeny scenes' },
  talk: { en: 'Meowchat', ru: 'Meowchat', es: 'Meowchat', detail: 'Practice aloud in Meowchat' },
  multiplayer: { en: 'Meowhub', ru: 'Meowhub', es: 'Meowhub', detail: 'Play in Meowhub rooms' },
  vocab: { en: 'Vocab Deck', ru: 'Колода', es: 'Mazo', detail: 'Review in spaced-repetition deck' },
};

export function buildWave2Entry(s: Wave2EntrySeed): DictionaryEntry {
  const lemma = s.lemma ?? s.word;
  const worldMode: DictionaryWorldMode = s.world ?? 'town';
  const worldMeta = WORLD_LABEL[worldMode];
  const morphs = s.morphs?.length
    ? s.morphs.map((m, idx) => ({
        id: `${s.id}-m${idx}`,
        text: m.text,
        kind: m.kind,
        morphKey: m.key,
        literalMeaning: { en: m.en, ru: m.ru, es: m.es },
        functionNote: { en: m.en, ru: m.ru, es: m.es },
      }))
    : [
        {
          id: `${s.id}-m0`,
          text: lemma,
          kind: (lemma.includes(' ') ? 'particle' : 'root') as MorphKind,
          morphKey: lemma.toLowerCase().replace(/\s+/g, '-'),
          literalMeaning: { en: s.en, ru: s.ru, es: s.es },
          functionNote: { en: s.pos, ru: s.ru, es: s.es },
        },
      ];

  return {
    id: s.id,
    word: s.word,
    lemma,
    phonetic: s.phonetic,
    partOfSpeech: s.pos,
    cefr: s.cefr,
    register: s.reg ?? 'everyday',
    familyId: s.familyId,
    morphemes: morphs,
    coreMeaning: s.en,
    translations: { ru: s.ru, es: s.es },
    etymologyHook: { en: s.hookEn, ru: s.hookRu, es: s.hookEs },
    nuanceContrast: {
      compareWord: s.compare,
      literalTrap: { en: s.trapEn, ru: s.trapRu, es: s.trapEs },
      realUsage: { en: s.realEn, ru: s.realRu, es: s.realEs },
      exampleA: s.ex1,
      exampleB: s.ex2,
    },
    examples: [
      {
        sentence: s.ex1,
        iPlusOneFocus: s.word,
        contextLabel: { en: `Core ${s.cefr}`, ru: `База ${s.cefr}`, es: `Base ${s.cefr}` },
        translations: { ru: s.ex1Ru, es: s.ex1Es },
      },
      {
        sentence: s.ex2,
        iPlusOneFocus: `${s.word} (${s.pos})`,
        contextLabel: { en: `Context ${s.cefr}`, ru: `Контекст ${s.cefr}`, es: `Contexto ${s.cefr}` },
        translations: { ru: s.ex2Ru, es: s.ex2Es },
      },
    ],
    visualCue: {
      motif: s.motif,
      formula: s.formula,
      caption: { en: s.hookEn, ru: s.hookRu, es: s.hookEs },
    },
    posShifts: s.shift
      ? [{ word: s.shift[0], partOfSpeech: s.shift[1], meaning: s.shift[2] }]
      : [{ word: `${lemma}`, partOfSpeech: s.pos, meaning: s.en }],
    worldConnections: [
      {
        mode: worldMode,
        label: { en: worldMeta.en, ru: worldMeta.ru, es: worldMeta.es },
        detail: worldMeta.detail,
        navTab: worldMode,
      },
    ],
    tags: s.tags ?? [s.cefr.toLowerCase(), s.pos, s.familyId],
  };
}

/** Patches for the 19 base DICTIONARY_ENTRIES whose posShifts were previously empty. */
export const BASE_POS_SHIFTS_PATCH: Record<string, DictionaryPosShift[]> = {
  'dict-message': [{ word: 'message', partOfSpeech: 'verb', meaning: 'To send a short written or spoken note to someone.' }],
  'dict-passport': [{ word: 'passport-holder', partOfSpeech: 'noun', meaning: 'A person who holds an official travel passport.' }],
  'dict-beside': [{ word: 'besides', partOfSpeech: 'adverb / prep', meaning: 'In addition to; apart from (do not confuse with spatial "beside").' }],
  'dict-through': [{ word: 'thorough', partOfSpeech: 'adjective', meaning: 'Done completely from start to finish (related spelling).' }],
  'dict-look-for': [{ word: 'look-for (search)', partOfSpeech: 'noun phrase', meaning: 'A search aimed at locating a missing item or clue.' }],
  'dict-get-over': [{ word: 'get-over', partOfSpeech: 'verb phrase', meaning: 'Recovery arc over an obstacle, illness, or surprise.' }],
  'dict-figure-out': [{ word: 'figure', partOfSpeech: 'verb / noun', meaning: 'To calculate, shape, or represent a number or form.' }],
  'dict-break-the-ice': [{ word: 'icebreaker', partOfSpeech: 'noun', meaning: 'A warm question or game that helps strangers relax and talk.' }],
  'dict-read-between-the-lines': [{ word: 'subtext', partOfSpeech: 'noun', meaning: 'The unspoken meaning implied beneath literal words.' }],
  'dict-move-the-goalposts': [{ word: 'goalpost', partOfSpeech: 'noun', meaning: 'One of the posts marking the target boundary or rule standard.' }],
  'dict-pyrrhic-victory': [{ word: 'Pyrrhic', partOfSpeech: 'adjective', meaning: 'Won at such a steep cost that it feels close to a defeat.' }],
  'dict-elephant-in-the-room': [{ word: 'unaddressed', partOfSpeech: 'adjective', meaning: 'Known by everyone yet left unspoken or ignored.' }],
  'dict-borrow': [{ word: 'borrower', partOfSpeech: 'noun', meaning: 'A person who takes an item or money temporarily.' }],
  'dict-piece-of-cake': [{ word: 'effortless', partOfSpeech: 'adjective', meaning: 'Requiring very little effort; remarkably easy to accomplish.' }],
  'dict-on-the-same-page': [{ word: 'aligned', partOfSpeech: 'adjective', meaning: 'Sharing the exact same plan, facts, or understanding.' }],
  'dict-burn-midnight-oil': [{ word: 'late-night', partOfSpeech: 'adjective', meaning: 'Happening deep into the night, especially study or work.' }],
  'dict-hit-the-nail': [{ word: 'spot-on', partOfSpeech: 'adjective', meaning: 'Completely accurate and precisely identifying the core issue.' }],
  'dict-cut-corners': [{ word: 'shortcut', partOfSpeech: 'noun', meaning: 'A faster path that often skips careful quality checks.' }],
  'dict-devils-advocate': [{ word: 'counterargument', partOfSpeech: 'noun', meaning: 'A reasoned objection raised to test the strength of an idea.' }],
};
