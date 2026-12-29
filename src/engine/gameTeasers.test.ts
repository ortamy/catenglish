import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { GAME_TEASERS, nextTeaserIndex } from '../config/gameTeasers';

test('only Meowland has independently recorded, bounded local media', () => {
  assert.deepEqual(Object.keys(GAME_TEASERS), ['town']);
  const clips = GAME_TEASERS.town!;
  assert.equal(clips.length, 4);
  assert.equal(new Set(clips.map(clip => clip.id)).size, clips.length);
  let totalBytes = 0;
  for (const clip of clips) {
    assert.ok(clip.label.en && clip.label.ru && clip.label.es);
    for (const url of [clip.poster, clip.webm, clip.mp4]) {
      assert.match(url, /^\/assets\/game-teasers\/meowland-[a-z]+\.(webp|webm|mp4)$/);
      const file = new URL('../../public' + url, import.meta.url);
      const bytes = statSync(file).size;
      assert.ok(bytes > 0 && bytes < 256 * 1024, url);
      totalBytes += bytes;
      const head = readFileSync(file).subarray(0, 12);
      if (url.endsWith('.webm')) assert.equal(head.subarray(0, 4).toString('hex'), '1a45dfa3');
      if (url.endsWith('.mp4')) assert.equal(head.subarray(4, 8).toString(), 'ftyp');
      if (url.endsWith('.webp')) assert.equal(head.subarray(8, 12).toString(), 'WEBP');
    }
  }
  assert.ok(totalBytes < 1024 * 1024, 'all formats and posters together stay under 1 MiB');
});

test('manual and automatic clip indices wrap in both directions', () => {
  assert.equal(nextTeaserIndex(0, -1, 4), 3);
  assert.equal(nextTeaserIndex(3, 1, 4), 0);
  assert.equal(nextTeaserIndex(1, 1, 4), 2);
  assert.equal(nextTeaserIndex(0, 1, 0), 0);
});

test('carousel stays native, silent, lazy, interruptible and leaves existing launcher actions intact', () => {
  const component = readFileSync(new URL('../components/GameTeaserCarousel.tsx', import.meta.url), 'utf8');
  assert.match(component, /muted\s+playsInline\s+preload="none"/);
  assert.match(component, /IntersectionObserver/);
  assert.match(component, /visibilitychange/);
  assert.match(component, /prefers-reduced-motion/);
  assert.match(component, /el\.play\(\)\.catch/);
  assert.match(component, /el\.pause\(\)/);
  assert.match(component, /!effectiveReduced/);
  assert.doesNotMatch(component, /setInterval|new THREE|<canvas|new Audio/);
  const launcher = readFileSync(new URL('../components/MeowlandLauncherView.tsx', import.meta.url), 'utf8');
  assert.match(launcher, /<GameTeaserCarousel/);
  for (const id of ['town-enter-grand-world', 'town-grand-world-progress', 'town-open-neighborhoods-btn']) {
    assert.ok(launcher.includes(id));
  }
});
