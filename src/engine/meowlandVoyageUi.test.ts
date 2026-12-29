import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('voyage request identity persists when the current request is cleared', () => {
  // The repeat-trip browser test covers actual behaviour; this guard prevents
  // coupling stage request identity to the nullable voyage state again.
  const view = readFileSync(new URL('../components/CatTownView.tsx', import.meta.url), 'utf8');
  assert.match(view, /const voyageNonceRef = useRef\(0\)/);
  assert.match(view, /nonce: \+\+voyageNonceRef\.current/);
  assert.doesNotMatch(view, /setVoyageRequest\(\(prev\)\s*=>/);
});
