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
  formatEpisodeDurationLabel,
  formatShowDurationLabel,
  getAvailableCinemaGenres,
  getCinemaPlaybackState,
  getEffectiveLineDurationMs,
  getEpisodeScenes,
} from './catCinemaEngine';

test('CAT_CINEMA_SHOWS provides multi-level shows, serialized episodes, bilingual subtitles, and valid filtering', () => {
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

test('getCinemaPlaybackState clamps line indices, tracks multi-scene beats, and scales line timing safely', () => {
  const show = CAT_CINEMA_SHOWS[0];
  const episode = show.episodes[0];
  assert.ok(episode.lines.length >= 16);

  const scenes = getEpisodeScenes(episode);
  assert.ok(scenes.length >= 3);
  assert.equal(scenes[0].startLineIndex, 0);
  assert.equal(scenes[scenes.length - 1].endLineIndex, episode.lines.length - 1);

  const start = getCinemaPlaybackState(episode, -5);
  assert.equal(start.lineIndex, 0);
  assert.equal(start.hasPrev, false);
  assert.equal(start.hasNext, true);
  assert.equal(start.isLastLine, false);
  assert.equal(start.nextIndex, 1);
  assert.equal(start.sceneNumber, scenes[0].sceneNumber);
  assert.equal(start.sceneCount, scenes.length);
  assert.equal(start.currentSceneStartIndex, 0);
  assert.ok(start.progressPercent > 0);

  const midScene = scenes[1];
  const mid = getCinemaPlaybackState(episode, midScene.startLineIndex);
  assert.equal(mid.sceneNumber, midScene.sceneNumber);
  assert.equal(mid.sceneTitle, midScene.sceneTitle);
  assert.equal(mid.currentSceneStartIndex, midScene.startLineIndex);

  const end = getCinemaPlaybackState(episode, 999);
  assert.equal(end.lineIndex, episode.lines.length - 1);
  assert.equal(end.hasPrev, true);
  assert.equal(end.hasNext, false);
  assert.equal(end.isLastLine, true);
  assert.equal(end.progressPercent, 100);

  const fastMs = getEffectiveLineDurationMs(episode.lines[0], 2);
  const slowMs = getEffectiveLineDurationMs(episode.lines[0], 0.5);
  assert.ok(fastMs < slowMs);
  assert.ok(fastMs >= 1800);

  assert.match(formatEpisodeDurationLabel(episode.lines), /^\d+ min$/);
  assert.match(formatShowDurationLabel(show.episodes), /^\d+ min$/);
});

test('every Cat Cinema SceneSpec satisfies required flags and passes solid-prop collision checks', () => {
  const allTagged: { label: string; spec: SceneSpec }[] = [];

  for (const show of CAT_CINEMA_SHOWS) {
    assert.ok(show.featuredWords.length >= 4, `${show.id} needs featured vocabulary`);
    assert.ok(show.episodes.length >= 3, `${show.id} needs at least 3 episodes`);
    assert.match(show.durationLabel, /^\d+ min$/, `${show.id} needs valid durationLabel`);
    allTagged.push({ label: `${show.id}:thumbnail`, spec: show.thumbnailScene });

    for (let epIdx = 0; epIdx < show.episodes.length; epIdx++) {
      const ep = show.episodes[epIdx];
      assert.ok(
        ep.lines.length >= 16 && ep.lines.length <= 24,
        `${ep.id} has ${ep.lines.length} lines; expected 16-24`
      );
      const epScenes = getEpisodeScenes(ep);
      assert.ok(epScenes.length >= 3, `${ep.id} needs at least 3 distinct scenes`);
      assert.ok(ep.summary.trim().length > 0, `${ep.id} needs a summary`);
      if (epIdx < show.episodes.length - 1) {
        assert.ok(
          Boolean(ep.cliffhangerTeaser && ep.cliffhangerTeaser.trim().length > 0),
          `${ep.id} needs a cliffhangerTeaser`
        );
      }
      assert.match(ep.durationLabel, /^\d+ min$/, `${ep.id} needs valid durationLabel`);

      for (const line of ep.lines) {
        assert.ok(line.textEn.trim().length > 0, `${line.id} empty English subtitle`);
        assert.ok(line.textRu.trim().length > 0, `${line.id} empty Russian subtitle`);
        assert.ok(line.sceneTitle && line.sceneTitle.trim().length > 0, `${line.id} needs sceneTitle`);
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
