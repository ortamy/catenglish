import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DICTIONARY_ENTRIES, DICTIONARY_ROOT_FAMILIES } from '../data/dictionaryAtlas.ts';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex.ts';
import {
  buildDictionaryVocabContext,
  DEFAULT_DICTIONARY_FILTERS,
  DICTIONARY_CEFR_LEVELS,
  DICTIONARY_WORLD_OPTIONS,
  filterDictionaryEntries,
  findClosestDictionaryEntry,
  getEntriesSharingMorpheme,
  getFamilyMembers,
  getMorphemeDirectory,
  getRootFamilyById,
  isDictionaryEntrySaved,
  toDictionaryWordLookupEntry,
} from './dictionaryAtlasEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { toggleSaveLookupWordInProgress } from './vocabDeckEngine.ts';

test('Dictionary Atlas covers A1-C2 CEFR levels with complete Word Anatomy, nuance contrasts, and EN/RU/ES metadata', () => {
  assert.ok(DICTIONARY_ROOT_FAMILIES.length >= 14);
  assert.ok(DICTIONARY_ENTRIES.length >= 250);
  assert.ok(DICTIONARY_ENTRIES.every((e) => Array.isArray(e.posShifts) && e.posShifts.length >= 1));
  assert.ok(DICTIONARY_ROOT_FAMILIES.some((fam) => fam.id === 'duc'));

  const coveredLevels = new Set(DICTIONARY_ENTRIES.map((e) => e.cefr));
  for (const level of DICTIONARY_CEFR_LEVELS) {
    assert.equal(coveredLevels.has(level), true, `Missing dictionary entries for CEFR ${level}`);
  }

  const idiomLevels = new Set(
    DICTIONARY_ENTRIES.filter((e) => e.isIdiom).map((e) => e.cefr)
  );
  for (const level of DICTIONARY_CEFR_LEVELS) {
    assert.equal(idiomLevels.has(level), true, `Missing idiom coverage for CEFR ${level}`);
  }

  const seenIds = new Set<string>();
  const validVocabIds = new Set(VOCAB_CARD_SUMMARY_ENTRIES.map((v) => v.id));
  for (const entry of DICTIONARY_ENTRIES) {
    assert.equal(seenIds.has(entry.id), false, `Duplicate dictionary id: ${entry.id}`);
    seenIds.add(entry.id);

    assert.ok(entry.word.length > 0);
    assert.ok(entry.lemma.length > 0);
    assert.ok(entry.phonetic.length > 0);
    assert.ok(entry.morphemes.length >= 1, `Entry ${entry.id} missing morphemes`);
    assert.ok(entry.examples.length >= 2, `Entry ${entry.id} needs >= 2 i+1 examples`);
    assert.ok(entry.worldConnections.length >= 1, `Entry ${entry.id} needs >= 1 linked world`);
    if (entry.vocabCardId) {
      assert.equal(
        validVocabIds.has(entry.vocabCardId),
        true,
        `Invalid vocabCardId ${entry.vocabCardId} on ${entry.id}`
      );
    }

    for (const locale of ['en', 'ru', 'es'] as const) {
      assert.ok(entry.etymologyHook[locale].trim().length > 0);
      assert.ok(entry.nuanceContrast.literalTrap[locale].trim().length > 0);
      assert.ok(entry.nuanceContrast.realUsage[locale].trim().length > 0);
      assert.ok(entry.visualCue.caption[locale].trim().length > 0);
    }

    assert.ok(entry.translations.ru.trim().length > 0);
    assert.ok(entry.translations.es.trim().length > 0);
  }
});

test('filterDictionaryEntries filters accurately by query, CEFR, world, root family, morpheme, idiom, and saved status', () => {
  const initialProgress = createInitialProgress();
  const all = filterDictionaryEntries(DICTIONARY_ENTRIES, DEFAULT_DICTIONARY_FILTERS, initialProgress);
  assert.equal(all.length, DICTIONARY_ENTRIES.length);

  const b2Only = filterDictionaryEntries(
    DICTIONARY_ENTRIES,
    { ...DEFAULT_DICTIONARY_FILTERS, cefr: 'B2' },
    initialProgress
  );
  assert.ok(b2Only.length >= 4);
  assert.ok(b2Only.every((e) => e.cefr === 'B2'));

  const spectFamily = filterDictionaryEntries(
    DICTIONARY_ENTRIES,
    { ...DEFAULT_DICTIONARY_FILTERS, familyId: 'spect' },
    initialProgress
  );
  assert.ok(spectFamily.length >= 3);
  assert.ok(spectFamily.every((e) => e.familyId === 'spect'));

  const ducFamily = filterDictionaryEntries(
    DICTIONARY_ENTRIES,
    { ...DEFAULT_DICTIONARY_FILTERS, familyId: 'duc' },
    initialProgress
  );
  assert.ok(ducFamily.length >= 3);
  assert.ok(ducFamily.some((e) => e.id === 'dict-deduce'));

  const rePrefixEntries = filterDictionaryEntries(
    DICTIONARY_ENTRIES,
    { ...DEFAULT_DICTIONARY_FILTERS, morphKey: 're-' },
    initialProgress
  );
  assert.ok(rePrefixEntries.length >= 2);
  assert.ok(rePrefixEntries.every((e) => e.morphemes.some((m) => m.morphKey === 're-')));

  const idioms = filterDictionaryEntries(
    DICTIONARY_ENTRIES,
    { ...DEFAULT_DICTIONARY_FILTERS, idiomsOnly: true },
    initialProgress
  );
  assert.ok(idioms.length >= 11);
  assert.ok(idioms.every((e) => Boolean(e.isIdiom)));

  for (const world of DICTIONARY_WORLD_OPTIONS) {
    const worldMatches = filterDictionaryEntries(
      DICTIONARY_ENTRIES,
      { ...DEFAULT_DICTIONARY_FILTERS, world: world.id },
      initialProgress
    );
    assert.ok(worldMatches.length >= 1, `Expected entries linked to world ${world.id}`);
  }
});

test('Word Anatomy root families, shared morphemes, and closest-entry lookups resolve reliably', () => {
  const spectFamily = getRootFamilyById('spect');
  assert.ok(spectFamily);

  const inspectEntry = findClosestDictionaryEntry('inspect');
  assert.ok(inspectEntry);
  assert.equal(inspectEntry.id, 'dict-inspect');

  // Inflected / POS-shift forms resolve to the parent Word Anatomy entry
  const inspectionShift = findClosestDictionaryEntry('inspection');
  assert.equal(inspectionShift?.id, 'dict-inspect');

  const siblings = getFamilyMembers('spect', 'dict-inspect');
  assert.ok(siblings.length >= 2);
  assert.equal(siblings.some((e) => e.id === 'dict-inspect'), false);

  const sharedRoot = getEntriesSharingMorpheme('spect', 'dict-inspect');
  assert.ok(sharedRoot.length >= 2);

  const directory = getMorphemeDirectory();
  assert.ok(directory.some((item) => item.morphKey === 'spect' && item.count >= 3));

  // Core A1 entries now resolve to their exact dedicated atlas articles (never false tag/prefix hits)
  assert.equal(findClosestDictionaryEntry('cat')?.id, 'dict-cat');
  assert.equal(findClosestDictionaryEntry('the')?.id, 'dict-the');
  assert.equal(findClosestDictionaryEntry('jump')?.id, 'dict-jump');
  // Unknown non-atlas tokens still fail closed to null
  assert.equal(findClosestDictionaryEntry('zzznonexistentword'), null);
});

test('Saving a Dictionary entry syncs cleanly with Vocab Deck and reflects isDictionaryEntrySaved', () => {
  const initial = createInitialProgress();
  const target = findClosestDictionaryEntry('unpredictable');
  assert.ok(target);
  assert.equal(isDictionaryEntrySaved(initial, target, VOCAB_CARD_SUMMARY_ENTRIES), false);

  const lookupEntry = toDictionaryWordLookupEntry(target);
  const sourceContext = buildDictionaryVocabContext(target, 'en');
  const firstSentence = target.examples[0]?.sentence ?? target.coreMeaning;

  const savedResult = toggleSaveLookupWordInProgress(
    initial,
    lookupEntry,
    firstSentence,
    '2026-12-16',
    VOCAB_CARD_SUMMARY_ENTRIES,
    sourceContext
  );
  assert.equal(savedResult.saved, true);
  assert.equal(
    isDictionaryEntrySaved(savedResult.nextProgress, target, VOCAB_CARD_SUMMARY_ENTRIES),
    true
  );

  // Saved-only filter surfaces the newly synced card
  const savedFiltered = filterDictionaryEntries(
    DICTIONARY_ENTRIES,
    { ...DEFAULT_DICTIONARY_FILTERS, savedOnly: true },
    savedResult.nextProgress,
    VOCAB_CARD_SUMMARY_ENTRIES
  );
  assert.ok(savedFiltered.some((e) => e.id === target.id));

  // Toggling again removes it cleanly
  const unsavedResult = toggleSaveLookupWordInProgress(
    savedResult.nextProgress,
    lookupEntry,
    firstSentence,
    '2026-12-16',
    VOCAB_CARD_SUMMARY_ENTRIES,
    sourceContext
  );
  assert.equal(unsavedResult.saved, false);
  assert.equal(
    isDictionaryEntrySaved(unsavedResult.nextProgress, target, VOCAB_CARD_SUMMARY_ENTRIES),
    false
  );
});

test('DictionaryView Word Anatomy blocks include spring hover/tap physics, per-kind glow transitions, and reducedMotion guards', () => {
  const dictViewSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/DictionaryView.tsx'),
    'utf8'
  );
  assert.ok(dictViewSrc.includes("from 'motion/react'"));
  assert.ok(dictViewSrc.includes('<motion.button'));
  assert.ok(dictViewSrc.includes('whileHover'));
  assert.ok(dictViewSrc.includes('whileTap'));
  assert.ok(dictViewSrc.includes("type: 'spring'"));
  assert.ok(dictViewSrc.includes('MORPH_GLOW_OVERLAY'));
  assert.ok(dictViewSrc.includes('clickedMorphPulse'));
  assert.ok(dictViewSrc.includes('data-morph-kind={block.kind}'));
  assert.ok(dictViewSrc.includes("data-morph-glow={isFilteredMorph ? 'active' : 'idle'}"));
  assert.ok(dictViewSrc.includes('progress.reducedMotion'));
});

test('DictionaryView renders quick root family filter and jump buttons above Word Anatomy for multi-word root families', () => {
  for (const family of DICTIONARY_ROOT_FAMILIES) {
    const members = DICTIONARY_ENTRIES.filter((entry) => entry.familyId === family.id);
    assert.ok(
      members.length >= 2,
      `Expected root family ${family.id} to have at least 2 related words`
    );
  }

  const dictViewSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/DictionaryView.tsx'),
    'utf8'
  );
  const quickBarIdx = dictViewSrc.indexOf('dictionary-quick-root-family-bar');
  const anatomyIdx = dictViewSrc.indexOf('dictionary-morpheme-blocks');
  assert.ok(quickBarIdx > 0, 'dictionary-quick-root-family-bar exists');
  assert.ok(anatomyIdx > quickBarIdx, 'quick root family bar renders above Word Anatomy blocks');
  assert.ok(dictViewSrc.includes('dictionary-quick-family-filter-btn'));
  assert.ok(dictViewSrc.includes('dictionary-quick-family-word-'));
  assert.ok(dictViewSrc.includes('playMorphemeBlockClick(progress.soundEnabled'));
  assert.ok(dictViewSrc.includes("playDictionaryFilterToggle(progress.soundEnabled, 'cefr'"));
  assert.ok(dictViewSrc.includes("playDictionaryFilterToggle(progress.soundEnabled, 'family'"));
});

