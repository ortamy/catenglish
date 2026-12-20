import { DICTIONARY_ENTRIES, DICTIONARY_ROOT_FAMILIES } from '../data/dictionaryAtlas';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import type { UiLocale } from '../i18n/types';
import {
  type DictionaryEntry,
  type DictionaryFilterState,
  type DictionaryWorldMode,
  type MorphKind,
  type RootFamilySpec,
  pickLocalizedCopy,
} from '../types/dictionary';
import type { CefrLevel, UserProgress, VocabCardEntry } from '../types/learning';
import {
  isLookupWordSavedInFlashcards,
  type VocabCaptureSourceContext,
} from './vocabDeckEngine';
import { normalizeLookupToken, type WordLookupEntry } from './wordLookupEngine';

export const DICTIONARY_CEFR_LEVELS: readonly CefrLevel[] = [
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
];

export const DICTIONARY_WORLD_OPTIONS: readonly {
  id: DictionaryWorldMode;
  label: string;
}[] = [
  { id: 'town', label: 'Meowland' },
  { id: 'detective', label: 'Sleuthpawy' },
  { id: 'lab', label: 'Tinkerdeny' },
  { id: 'cinema', label: 'Meowscreeny' },
  { id: 'multiplayer', label: 'Meowhub' },
  { id: 'talk', label: 'Purrchat' },
  { id: 'vocab', label: 'Vocab Deck' },
];

export const DEFAULT_DICTIONARY_FILTERS: DictionaryFilterState = {
  query: '',
  cefr: 'all',
  world: 'all',
  familyId: 'all',
  morphKey: 'all',
  savedOnly: false,
  idiomsOnly: false,
};

export function getRootFamilyById(familyId: string): RootFamilySpec | undefined {
  return DICTIONARY_ROOT_FAMILIES.find((fam) => fam.id === familyId);
}

export function getFamilyMembers(
  familyId: string,
  excludeId?: string,
  entries: DictionaryEntry[] = DICTIONARY_ENTRIES
): DictionaryEntry[] {
  return entries.filter(
    (entry) => entry.familyId === familyId && entry.id !== excludeId
  );
}

export function getEntriesSharingMorpheme(
  morphKey: string,
  excludeId?: string,
  entries: DictionaryEntry[] = DICTIONARY_ENTRIES
): DictionaryEntry[] {
  const target = morphKey.trim().toLowerCase();
  if (!target) return [];
  return entries.filter(
    (entry) =>
      entry.id !== excludeId &&
      entry.morphemes.some((m) => m.morphKey.toLowerCase() === target)
  );
}

export interface MorphemeDirectoryItem {
  morphKey: string;
  displayText: string;
  kind: MorphKind;
  count: number;
}

export function getMorphemeDirectory(
  entries: DictionaryEntry[] = DICTIONARY_ENTRIES
): MorphemeDirectoryItem[] {
  const map = new Map<string, MorphemeDirectoryItem>();
  for (const entry of entries) {
    for (const block of entry.morphemes) {
      const key = block.morphKey.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          morphKey: block.morphKey,
          displayText: block.text,
          kind: block.kind,
          count: 1,
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.displayText.localeCompare(b.displayText);
  });
}

export function toDictionaryWordLookupEntry(
  entry: DictionaryEntry,
  locale: UiLocale = 'en'
): WordLookupEntry {
  return {
    word: entry.word,
    lemma: entry.lemma,
    level: entry.cefr,
    phonetic: entry.phonetic,
    partOfSpeech: entry.partOfSpeech,
    definition: entry.coreMeaning,
    kidsDefinition: pickLocalizedCopy(entry.etymologyHook, locale),
    ruTranslation: entry.translations.ru,
    physicsTip: entry.visualCue.formula,
    example: entry.examples[0]?.sentence ?? entry.word,
    vocabCardId: entry.vocabCardId,
    isPhrase: entry.word.includes(' '),
  };
}

export function buildDictionaryVocabContext(
  entry: DictionaryEntry,
  locale: UiLocale = 'en'
): VocabCaptureSourceContext {
  const family = getRootFamilyById(entry.familyId);
  return {
    originMode: 'dictionary',
    originLabel: 'Dictionary · Word Atlas',
    originDetail: family ? `${family.rootLabel} · ${entry.cefr}` : entry.cefr,
    visualTag: entry.visualCue.formula,
    ruContext: locale === 'es' ? entry.translations.es : entry.translations.ru,
    wordBlocks: entry.morphemes.map((m) => m.text),
  };
}

export function isDictionaryEntrySaved(
  progress: UserProgress,
  entry: DictionaryEntry,
  vocabCatalog: VocabCardEntry[] = VOCAB_CARD_SUMMARY_ENTRIES
): boolean {
  const lookupEntry = toDictionaryWordLookupEntry(entry);
  return isLookupWordSavedInFlashcards(progress, lookupEntry, vocabCatalog);
}

export function filterDictionaryEntries(
  entries: DictionaryEntry[],
  filters: DictionaryFilterState,
  progress: UserProgress,
  vocabCatalog: VocabCardEntry[] = VOCAB_CARD_SUMMARY_ENTRIES
): DictionaryEntry[] {
  const query = filters.query.trim().toLowerCase();
  const normalizedMorphFilter =
    filters.morphKey === 'all' ? null : filters.morphKey.toLowerCase();

  return entries.filter((entry) => {
    if (filters.cefr !== 'all' && entry.cefr !== filters.cefr) {
      return false;
    }

    if (
      filters.world !== 'all' &&
      !entry.worldConnections.some((conn) => conn.mode === filters.world)
    ) {
      return false;
    }

    if (filters.familyId !== 'all' && entry.familyId !== filters.familyId) {
      return false;
    }

    if (
      normalizedMorphFilter &&
      !entry.morphemes.some(
        (m) => m.morphKey.toLowerCase() === normalizedMorphFilter
      )
    ) {
      return false;
    }

    if (filters.idiomsOnly && !entry.isIdiom) {
      return false;
    }

    if (filters.savedOnly && !isDictionaryEntrySaved(progress, entry, vocabCatalog)) {
      return false;
    }

    if (!query) {
      return true;
    }

    const family = getRootFamilyById(entry.familyId);
    const haystackParts: string[] = [
      entry.word,
      entry.lemma,
      entry.coreMeaning,
      entry.translations.ru,
      entry.translations.es,
      entry.nuanceContrast.compareWord,
      entry.visualCue.formula,
      family?.rootLabel ?? '',
      ...entry.tags,
      ...entry.morphemes.flatMap((m) => [
        m.text,
        m.morphKey,
        m.literalMeaning.en,
        m.literalMeaning.ru,
        m.literalMeaning.es,
      ]),
      ...entry.examples.map((ex) => ex.sentence),
      ...(entry.posShifts?.map((s) => s.word) ?? []),
    ];

    return haystackParts.some((part) => part.toLowerCase().includes(query));
  });
}

export function findClosestDictionaryEntry(
  rawQuery: string,
  entries: DictionaryEntry[] = DICTIONARY_ENTRIES
): DictionaryEntry | null {
  const clean = normalizeLookupToken(rawQuery);
  const trimmed = rawQuery.trim().toLowerCase();
  if (!clean && !trimmed) return null;

  const target = clean || trimmed;
  const exact = entries.find(
    (e) =>
      e.word.toLowerCase() === target ||
      e.lemma.toLowerCase() === target ||
      e.id === `dict-${target}`
  );
  if (exact) return exact;

  const posShiftMatch = entries.find((e) =>
    e.posShifts?.some((s) => s.word.toLowerCase() === target)
  );
  if (posShiftMatch) return posShiftMatch;

  const prefixMatch = entries.find(
    (e) =>
      e.word.toLowerCase().startsWith(target) ||
      e.lemma.toLowerCase().startsWith(target)
  );
  if (prefixMatch) return prefixMatch;

  const substringMatch = entries.find(
    (e) =>
      e.word.toLowerCase().includes(target) ||
      e.tags.some((tag) => tag.toLowerCase().includes(target))
  );
  return substringMatch ?? null;
}
