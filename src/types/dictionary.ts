import type { UiLocale } from '../i18n/types.ts';
import type { WorldBridgeTarget } from '../engine/worldBridgeEngine.ts';
import type { CefrLevel } from './learning.ts';

export type MorphKind = 'prefix' | 'root' | 'suffix' | 'particle';

export type DictionaryRegister = 'everyday' | 'neutral' | 'formal' | 'idiomatic';

export type DictionaryWorldMode =
  | 'town'
  | 'detective'
  | 'lab'
  | 'cinema'
  | 'talk'
  | 'multiplayer'
  | 'vocab';

export type DictionaryVisualMotif =
  | 'lens-beam'
  | 'speech-wave'
  | 'send-arc'
  | 'carry-bridge'
  | 'step-yield'
  | 'arch-build'
  | 'vector-path'
  | 'polarity-flip'
  | 'shield-cushion'
  | 'idiom-spark';

export interface LocalizedCopy {
  en: string;
  ru: string;
  es: string;
}

export interface MorphBlock {
  id: string;
  text: string;
  kind: MorphKind;
  /** Canonical morpheme key used to link words sharing this root or affix (e.g. "spect", "un-", "-able"). */
  morphKey: string;
  literalMeaning: LocalizedCopy;
  functionNote: LocalizedCopy;
}

export interface RootFamilySpec {
  id: string;
  rootLabel: string;
  origin: 'Latin' | 'Greek' | 'Old English' | 'Old French' | 'Phrasal Vector' | 'Idiom';
  visualMotif: DictionaryVisualMotif;
  coreMetaphor: LocalizedCopy;
  etymologyStory: LocalizedCopy;
}

export interface DictionaryNuanceContrast {
  compareWord: string;
  literalTrap: LocalizedCopy;
  realUsage: LocalizedCopy;
  exampleA: string;
  exampleB: string;
}

export interface DictionaryExample {
  sentence: string;
  iPlusOneFocus: string;
  contextLabel: LocalizedCopy;
  translations: {
    ru: string;
    es: string;
  };
}

export interface DictionaryPosShift {
  word: string;
  partOfSpeech: string;
  meaning: string;
}

export interface DictionaryWorldLink {
  mode: DictionaryWorldMode;
  label: LocalizedCopy;
  detail: string;
  bridgeTarget?: WorldBridgeTarget;
  navTab?: 'town' | 'detective' | 'lab' | 'cinema' | 'talk' | 'multiplayer' | 'vocab';
}

export interface DictionaryEntry {
  id: string;
  word: string;
  lemma: string;
  phonetic: string;
  partOfSpeech: string;
  cefr: CefrLevel;
  register: DictionaryRegister;
  isIdiom?: boolean;
  familyId: string;
  morphemes: MorphBlock[];
  coreMeaning: string;
  translations: {
    ru: string;
    es: string;
  };
  etymologyHook: LocalizedCopy;
  nuanceContrast: DictionaryNuanceContrast;
  examples: DictionaryExample[];
  visualCue: {
    motif: DictionaryVisualMotif;
    formula: string;
    caption: LocalizedCopy;
  };
  posShifts?: DictionaryPosShift[];
  worldConnections: DictionaryWorldLink[];
  tags: string[];
  vocabCardId?: string;
}

export type DictionaryCefrFilter = 'all' | CefrLevel;
export type DictionaryWorldFilter = 'all' | DictionaryWorldMode;

export interface DictionaryFilterState {
  query: string;
  cefr: DictionaryCefrFilter;
  world: DictionaryWorldFilter;
  familyId: string | 'all';
  morphKey: string | 'all';
  savedOnly: boolean;
  idiomsOnly: boolean;
}

export function pickLocalizedCopy(copy: LocalizedCopy, locale: UiLocale): string {
  return copy[locale] ?? copy.en;
}
