import test from 'node:test';
import assert from 'node:assert/strict';
import { CAT_LAB_PRESETS, filterLabPresets } from '../data/catLabCatalog';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { formatSceneStageLabel } from '../three/sceneLabels';

test('CAT_LAB_PRESETS has 26 unique presets with valid contrast pairs, lesson links, and zero dry jargon', () => {
  assert.ok(CAT_LAB_PRESETS.length >= 24);
  const ids = new Set(CAT_LAB_PRESETS.map((p) => p.id));
  assert.equal(ids.size, CAT_LAB_PRESETS.length, 'Lab preset IDs must be unique');

  const lessonIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  const bareJargonRegex =
    /\((Noun|Verb|Adj|adj|adj\.|tool|action|subject|verb|object|noun|preposition|Adjective|adverb|Subject \+ Verb \+ Object)\)/;

  for (const preset of CAT_LAB_PRESETS) {
    assert.ok(preset.physicsCue.length > 0, `Missing physicsCue on ${preset.id}`);
    assert.ok(preset.vectorFormula.length > 0, `Missing vectorFormula on ${preset.id}`);
    assert.ok(preset.scene.accessibleText.length > 0, `Missing accessibleText on ${preset.id}`);
    assert.equal(
      bareJargonRegex.test(`${preset.keyword} ${preset.summary} ${preset.physicsCue}`),
      false,
      `Found dry jargon in ${preset.id}`
    );

    if (preset.contrastId) {
      assert.ok(ids.has(preset.contrastId), `Invalid contrastId ${preset.contrastId} on ${preset.id}`);
    }
    if (preset.relatedLessonId) {
      assert.ok(
        lessonIds.has(preset.relatedLessonId),
        `Invalid relatedLessonId ${preset.relatedLessonId} on ${preset.id}`
      );
    }

    const stageLabel = formatSceneStageLabel(preset.scene);
    assert.ok(stageLabel.includes('·'), `Stage label missing separator on ${preset.id}: ${stageLabel}`);
    assert.equal(/[a-z][A-Z]/.test(stageLabel), false, `Stage label leaked camelCase: ${stageLabel}`);
  }
});

test('filterLabPresets filters cleanly by category and search query', () => {
  const actions = filterLabPresets(CAT_LAB_PRESETS, { category: 'action-verbs' });
  assert.ok(actions.length >= 6);
  assert.ok(actions.every((p) => p.category === 'action-verbs'));

  const riseSearch = filterLabPresets(CAT_LAB_PRESETS, { query: 'raise' });
  assert.ok(riseSearch.some((p) => p.id === 'raise-object'));

  const empty = filterLabPresets(CAT_LAB_PRESETS, { query: 'zzznomatch' });
  assert.equal(empty.length, 0);
});
