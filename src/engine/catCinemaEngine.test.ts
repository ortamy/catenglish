import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows';
import { getCinemaThumbnailSet } from '../three/cinemaThumbnailRenderer';
import { checkCatPropCollision } from '../three/propCollisionEngine';
import { getActionMotion, resolveCompanionPoses } from '../three/sceneMotion';
import { SceneSpec } from '../types/learning';
import {
  filterCinemaShows,
  getAvailableCinemaGenres,
  getCinemaPlaybackState,
  getEffectiveLineDurationMs,
} from './catCinemaEngine';

test('CAT_CINEMA_SHOWS provides multi-level shows, episodes, bilingual subtitles, and valid filtering', () => {
  assert.ok(CAT_CINEMA_SHOWS.length >= 6);

  const genres = getAvailableCinemaGenres(CAT_CINEMA_SHOWS);
  assert.ok(genres.includes('Mystery'));
  assert.ok(genres.includes('Comedy'));
  assert.ok(genres.includes('Cozy Lounge'));

  const kidsShows = filterCinemaShows(CAT_CINEMA_SHOWS, { level: 'Kids' });
  assert.ok(kidsShows.length >= 1);
  assert.ok(kidsShows.every((s) => s.level === 'Kids'));

  const mysteryShows = filterCinemaShows(CAT_CINEMA_SHOWS, { genre: 'Mystery' });
  assert.ok(mysteryShows.some((s) => s.id === 'missing-fish-mystery'));

  const queryMatches = filterCinemaShows(CAT_CINEMA_SHOWS, { query: 'umbrella' });
  assert.ok(queryMatches.some((s) => s.id === 'whiskers-corner-bookshop'));

  const emptySearch = filterCinemaShows(CAT_CINEMA_SHOWS, { query: 'zzzznotashow123' });
  assert.equal(emptySearch.length, 0);
});

test('getCinemaPlaybackState clamps line indices, calculates progress, and scales line timing safely', () => {
  const show = CAT_CINEMA_SHOWS[0];
  const episode = show.episodes[0];
  assert.ok(episode.lines.length >= 4);

  const start = getCinemaPlaybackState(episode, -5);
  assert.equal(start.lineIndex, 0);
  assert.equal(start.hasPrev, false);
  assert.equal(start.hasNext, true);
  assert.equal(start.nextIndex, 1);
  assert.ok(start.progressPercent > 0);

  const end = getCinemaPlaybackState(episode, 999);
  assert.equal(end.lineIndex, episode.lines.length - 1);
  assert.equal(end.hasPrev, true);
  assert.equal(end.hasNext, false);
  assert.equal(end.progressPercent, 100);

  const fastMs = getEffectiveLineDurationMs(episode.lines[0], 2);
  const slowMs = getEffectiveLineDurationMs(episode.lines[0], 0.5);
  assert.ok(fastMs < slowMs);
  assert.ok(fastMs >= 1800);
});

test('every Cat Cinema SceneSpec satisfies required flags and passes solid-prop collision checks', () => {
  const allTagged: { label: string; spec: SceneSpec }[] = [];

  for (const show of CAT_CINEMA_SHOWS) {
    assert.ok(show.featuredWords.length >= 4, `${show.id} needs featured vocabulary`);
    assert.ok(show.episodes.length >= 2, `${show.id} needs at least 2 episodes`);
    allTagged.push({ label: `${show.id}:thumbnail`, spec: show.thumbnailScene });

    for (const ep of show.episodes) {
      assert.ok(ep.lines.length >= 2, `${ep.id} needs scripted lines`);
      for (const line of ep.lines) {
        assert.ok(line.textEn.trim().length > 0, `${line.id} empty English subtitle`);
        assert.ok(line.textRu.trim().length > 0, `${line.id} empty Russian subtitle`);
        allTagged.push({ label: `${ep.id}:${line.id}`, spec: line.scene });
      }
    }
  }

  const pos = new THREE.Vector3();
  const companionVec = new THREE.Vector3();

  for (const { label, spec } of allTagged) {
    if (spec.sceneId === 'fallen-bowl') {
      assert.equal(spec.showFallenBowl, true, `${label}: fallen-bowl requires showFallenBowl: true`);
    }
    if (spec.sceneId === 'bird-perch') {
      assert.equal(typeof spec.showBird, 'boolean', `${label}: bird-perch requires showBird`);
    }
    if (spec.sceneId === 'headphones-music') {
      assert.equal(typeof spec.showHeadphones, 'boolean', `${label}: headphones-music requires showHeadphones`);
    }
    if (spec.sceneId === 'tiny-vs-fit-box') {
      assert.ok(spec.boxSize, `${label}: tiny-vs-fit-box requires boxSize`);
    }
    if (spec.sceneId === 'two-cats-exchange') {
      assert.ok((spec.characterCount ?? 0) >= 2, `${label}: two-cats-exchange requires characterCount >= 2`);
    }

    const motion = getActionMotion(spec);
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const pose = motion.catAtProgress(p, pos);
      const check = checkCatPropCollision(spec, pos, pose.scale, {
        isCrouched: spec.action === 'hideUnder',
      });
      assert.equal(
        check.colliding,
        false,
        `${label} p=${p} clipped with ${check.hitIds.join(', ')}`
      );
    }

    const companions = resolveCompanionPoses(spec);
    for (const comp of [companions.companionA, companions.companionB]) {
      if (!comp.visible) continue;
      companionVec.set(comp.x, comp.y, comp.z);
      const compCheck = checkCatPropCollision(spec, companionVec, comp.scale);
      assert.equal(
        compCheck.colliding,
        false,
        `${label} companion clipped with ${compCheck.hitIds.join(', ')}`
      );
    }
  }

  // Verify thumbnail renderer gracefully returns empty object outside browser DOM
  const thumbs = getCinemaThumbnailSet(CAT_CINEMA_SHOWS);
  assert.equal(typeof thumbs, 'object');
});
