import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { formatSceneStageLabel } from './sceneLabels';

test('formatSceneStageLabel never exposes raw camelCase or all-caps enum tokens', () => {
  for (const lesson of CURRICULUM_LESSONS) {
    const label = formatSceneStageLabel(lesson.defaultScene);
    assert.ok(label.includes('·'), `Expected separator in "${label}"`);
    assert.equal(label === label.toUpperCase(), false, `Must not be all-caps: "${label}"`);
    assert.equal(/[a-z][A-Z]/.test(label), false, `Must not leak camelCase action: "${label}"`);
  }
});

test('formatSceneStageLabel formats box-place sitInside naturally', () => {
  const label = formatSceneStageLabel({
    sceneId: 'box-place',
    action: 'sitInside',
    mood: 'curious',
  });
  assert.equal(label, 'Mint Box · Sitting inside');
});
