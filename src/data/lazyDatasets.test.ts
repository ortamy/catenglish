import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CURRICULUM_LESSON_SUMMARIES,
  DASHBOARD_LESSON_STUBS,
  TOTAL_CURRICULUM_LESSONS_COUNT,
  TOTAL_CURRICULUM_ROADMAP_COUNT,
} from './curriculumIndex.ts';
import {
  loadCurriculumBundle,
  loadCurriculumLessons,
  loadCurriculumRoadmap,
  loadVocabDeckCatalog,
  peekCurriculumBundle,
  peekVocabDeckCatalog,
  resetLazyDatasetCacheForTest,
} from './lazyDatasets.ts';
import {
  VOCAB_CARD_SUMMARIES,
  VOCAB_CARD_SUMMARY_ENTRIES,
  VOCAB_CATALOG_TOTAL_COUNT,
} from './vocabCardIndex.ts';
import { tokenizeSentenceForLookup } from '../engine/wordLookupEngine.ts';

test('curriculumIndex and vocabCardIndex stay lightweight and aligned with full catalog counts', () => {
  assert.equal(CURRICULUM_LESSON_SUMMARIES.length, TOTAL_CURRICULUM_LESSONS_COUNT);
  assert.equal(DASHBOARD_LESSON_STUBS.length, TOTAL_CURRICULUM_ROADMAP_COUNT);
  assert.equal(VOCAB_CARD_SUMMARIES.length, VOCAB_CATALOG_TOTAL_COUNT);
  assert.equal(VOCAB_CARD_SUMMARY_ENTRIES.length, VOCAB_CATALOG_TOTAL_COUNT);

  for (const stub of DASHBOARD_LESSON_STUBS) {
    assert.ok(stub.id.length > 0);
    assert.ok(stub.title.length > 0);
    assert.equal(stub.exercises.length, 0);
  }
});

test('loadCurriculumBundle caches singleton bundle across concurrent and repeated calls', async () => {
  resetLazyDatasetCacheForTest();
  assert.equal(peekCurriculumBundle(), null);

  const [bundleA, bundleB] = await Promise.all([
    loadCurriculumBundle(),
    loadCurriculumBundle(),
  ]);

  assert.equal(bundleA, bundleB);
  assert.equal(peekCurriculumBundle(), bundleA);
  assert.equal(bundleA.lessons.length, TOTAL_CURRICULUM_LESSONS_COUNT);
  assert.equal(bundleA.roadmap.length, TOTAL_CURRICULUM_ROADMAP_COUNT);

  const firstStub = DASHBOARD_LESSON_STUBS[0];
  const hydratedFirst = bundleA.lessons.find((l) => l.id === firstStub.id);
  assert.ok(hydratedFirst);
  assert.ok(hydratedFirst.exercises.length > 0);

  const [lessons, roadmap] = await Promise.all([
    loadCurriculumLessons(),
    loadCurriculumRoadmap(),
  ]);
  assert.equal(lessons, bundleA.lessons);
  assert.equal(roadmap, bundleA.roadmap);
});

test('loadVocabDeckCatalog caches catalog and augments wordLookupEngine entries', async () => {
  resetLazyDatasetCacheForTest();
  assert.equal(peekVocabDeckCatalog(), null);

  const [catalogA, catalogB] = await Promise.all([
    loadVocabDeckCatalog(),
    loadVocabDeckCatalog(),
  ]);

  assert.equal(catalogA, catalogB);
  assert.equal(peekVocabDeckCatalog(), catalogA);
  assert.equal(catalogA.length, VOCAB_CATALOG_TOTAL_COUNT);

  const firstEntry = catalogA[0];
  assert.ok(firstEntry);
  assert.ok(firstEntry.example.length > 0);
  assert.ok(firstEntry.meaning.length > 0);

  const singleWordCard = catalogA.find((c) => !c.word.includes(' ') && /^[a-z]+$/i.test(c.word));
  if (singleWordCard) {
    const segments = tokenizeSentenceForLookup(singleWordCard.word);
    assert.ok(
      segments.some((seg) => Boolean(seg.entry)),
      `Expected tokenizeSentenceForLookup to resolve ${singleWordCard.word}`
    );
  }
});
