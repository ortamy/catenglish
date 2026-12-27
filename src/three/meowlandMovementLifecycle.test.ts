import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('./CatTownStage.tsx', import.meta.url), 'utf8');

test('Reduced-motion click and manual movement use fixed-step physics rather than teleporting', () => {
  const manual = source.slice(source.indexOf('} else if (hasManualInput)'), source.indexOf('} else if (s.voicePlan && s.voiceRuntime)'));
  const click = source.slice(source.indexOf('} else if (s.clickTarget) {'), source.indexOf('// Emit discrete physics events'));
  assert.match(manual, /stepCatPhysics\(s\.physicsBody, activePhysicsLayout/);
  assert.match(manual, /reducedMotion: false/);
  assert.match(click, /stepCatPhysics\(s\.physicsBody, activePhysicsLayout/);
  assert.match(click, /reducedMotion: false/);
  assert.doesNotMatch(click, /resolveCatWorldCollisions\(s\.clickTarget/);
  assert.match(click, /s\.catPos\.y = s\.physicsBody\.pos\.y/);
});

test('Static and offscreen stages cancel their frame, resume one chain, and clean up observers', () => {
  assert.match(source, /stateRef\.current\.refreshRenderModeNow\?\.\(\);\s*\}, \[staticSceneMode\]\)/);
  const refresh = source.slice(source.indexOf('function refreshRenderMode()'), source.indexOf('const onVisibilityChange'));
  assert.match(refresh, /cancelPending\?\.\(\)/);
  assert.match(refresh, /pausedForOffscreen/);
  assert.match(refresh, /lastTime = performance\.now\(\)/);
  assert.match(refresh, /tick\(\)/);
  assert.match(source, /intersectionObserver\?\.disconnect\(\)/);
  assert.match(source, /if \(disposed \|\| contextLost \|\| pausedForHidden \|\| pausedForOffscreen\) return/);
});
