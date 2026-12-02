import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeUnknownWord,
  detectWordRoleInContext,
} from './wordDetectiveEngine';

test('analyzeUnknownWord decomposes prefixes and suffixes cleanly', () => {
  const unhappy = analyzeUnknownWord('unhappy');
  assert.equal(unhappy.hasPrefix, true);
  assert.equal(unhappy.parts[0].text, 'un-');
  assert.equal(unhappy.parts[1].text, 'happy');

  const reread = analyzeUnknownWord('reread');
  assert.equal(reread.hasPrefix, true);
  assert.equal(reread.parts[0].text, 're-');
  assert.equal(reread.parts[1].text, 'read');

  const unpredictable = analyzeUnknownWord('unpredictable');
  assert.equal(unpredictable.hasPrefix, true);
  assert.equal(unpredictable.hasSuffix, true);
  assert.deepEqual(
    unpredictable.parts.map((p) => p.text),
    ['un-', 'predict', '-able']
  );

  const friendship = analyzeUnknownWord('friendship');
  assert.equal(friendship.hasSuffix, true);
  assert.deepEqual(
    friendship.parts.map((p) => p.text),
    ['friend', '-ship']
  );
  assert.ok(friendship.parts[1].meaning.includes('relational bridge'));
});

test('analyzeUnknownWord catches false-prefix traps like uncle and read', () => {
  const uncle = analyzeUnknownWord('uncle');
  assert.equal(uncle.hasPrefix, false);
  assert.ok(uncle.falseClueWarning?.includes('dictionary'));

  const readWord = analyzeUnknownWord('read');
  assert.equal(readWord.hasPrefix, false);
  assert.ok(readWord.falseClueWarning?.includes('base verb'));
});

test('detectWordRoleInContext distinguishes noun vs verb usage and polysemy', () => {
  const nounBrush = detectWordRoleInContext('brush', 'This is a green brush.');
  assert.ok(nounBrush.inferredPos?.includes('Noun'));

  const verbBrush = detectWordRoleInContext('brush', 'I will brush my sleepy cat.');
  assert.equal(verbBrush.inferredPos, 'Verb');

  const runShop = analyzeUnknownWord('run', 'They run a cozy shop near the park.');
  assert.ok(runShop.polysemyNote?.includes('run fast'));
  assert.ok(runShop.possiblePos.length >= 2);
});
