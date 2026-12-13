import type {
  ComplexGrammarLessonStructure,
  CurriculumTopicMeta,
  Lesson,
  SceneSpec,
  VocabCardEntry,
} from '../types/learning';
import { augmentWordLookupWithVocabCatalog } from '../engine/wordLookupEngine';

export interface CurriculumBundle {
  lessons: Lesson[];
  roadmap: CurriculumTopicMeta[];
  getComplexGrammarStructure: (
    topicId: string
  ) => ComplexGrammarLessonStructure | undefined;
  getComplexGrammarPreviewScene: (topicId: string) => SceneSpec | undefined;
}

let curriculumBundleCache: CurriculumBundle | null = null;
let curriculumBundlePromise: Promise<CurriculumBundle> | null = null;

let vocabDeckCache: VocabCardEntry[] | null = null;
let vocabDeckPromise: Promise<VocabCardEntry[]> | null = null;

export function peekCurriculumBundle(): CurriculumBundle | null {
  return curriculumBundleCache;
}

export async function loadCurriculumBundle(): Promise<CurriculumBundle> {
  if (curriculumBundleCache) {
    return curriculumBundleCache;
  }
  if (!curriculumBundlePromise) {
    curriculumBundlePromise = import('./curriculum')
      .then((mod) => {
        const bundle: CurriculumBundle = {
          lessons: mod.CURRICULUM_LESSONS,
          roadmap: mod.CURRICULUM_ROADMAP,
          getComplexGrammarStructure: mod.getComplexGrammarStructure,
          getComplexGrammarPreviewScene: mod.getComplexGrammarPreviewScene,
        };
        curriculumBundleCache = bundle;
        return bundle;
      })
      .catch((err) => {
        curriculumBundlePromise = null;
        throw err;
      });
  }
  return curriculumBundlePromise;
}

export async function loadCurriculumLessons(): Promise<Lesson[]> {
  const bundle = await loadCurriculumBundle();
  return bundle.lessons;
}

export async function loadCurriculumRoadmap(): Promise<CurriculumTopicMeta[]> {
  const bundle = await loadCurriculumBundle();
  return bundle.roadmap;
}

export function peekVocabDeckCatalog(): VocabCardEntry[] | null {
  return vocabDeckCache;
}

export async function loadVocabDeckCatalog(): Promise<VocabCardEntry[]> {
  if (vocabDeckCache) {
    return vocabDeckCache;
  }
  if (!vocabDeckPromise) {
    vocabDeckPromise = import('./vocabDeck')
      .then((mod) => {
        vocabDeckCache = mod.VOCAB_DECK_CATALOG;
        augmentWordLookupWithVocabCatalog(mod.VOCAB_DECK_CATALOG);
        return mod.VOCAB_DECK_CATALOG;
      })
      .catch((err) => {
        vocabDeckPromise = null;
        throw err;
      });
  }
  return vocabDeckPromise;
}

export function resetLazyDatasetCacheForTest(): void {
  curriculumBundleCache = null;
  curriculumBundlePromise = null;
  vocabDeckCache = null;
  vocabDeckPromise = null;
}
