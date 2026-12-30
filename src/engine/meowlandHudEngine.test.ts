import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getMeowlandCompactCopy,
  getSocialSafeguardPolicy,
  isNearHarborOrPier,
  resolveHudMenuToggle,
} from './meowlandHudEngine.ts';
import { getArchipelagoIslandSpec } from './meowlandArchipelagoEngine.ts';

describe('meowlandHudEngine', () => {
  it('toggles menus mutually exclusively and collapses on repeat click', () => {
    assert.equal(resolveHudMenuToggle(null, 'brand'), 'brand');
    assert.equal(resolveHudMenuToggle('brand', 'brand'), null);
    assert.equal(resolveHudMenuToggle('brand', 'explore'), 'explore');
    assert.equal(resolveHudMenuToggle('explore', 'learn'), 'learn');
    assert.equal(resolveHudMenuToggle('learn', 'social'), 'social');
    assert.equal(resolveHudMenuToggle('social', 'social'), null);
  });

  it('provides concise single-word localized microcopy for en/ru/es', () => {
    for (const locale of ['en', 'ru', 'es'] as const) {
      const copy = getMeowlandCompactCopy(locale);
      assert.ok(copy.explore.length > 0 && !copy.explore.includes(' '));
      assert.ok(copy.learn.length > 0 && !copy.learn.includes(' '));
      assert.ok(copy.social.length > 0 && !copy.social.includes(' '));
      assert.ok(copy.sail.length > 0 && !copy.sail.includes(' '));
      assert.ok(copy.returnPort.length > 0 && !copy.returnPort.includes(' '));
      assert.ok(copy.chart.length > 0 && !copy.chart.includes(' '));
      assert.ok(copy.safeBadge.length > 0 && !copy.safeBadge.includes(' '));
      assert.ok(copy.safeNotice.length > 10);
    }
  });

  it('enforces age-appropriate free-text chat safeguards for kids tracks', () => {
    const kids = getSocialSafeguardPolicy({ track: 'kids', learnerFor: 'child' }, 'en');
    assert.equal(kids.isKidsSafe, true);
    assert.equal(kids.allowFreeTextRoomChat, false);
    assert.equal(kids.allowPresetGreetings, true);
    assert.equal(kids.allowNpcTalk, true);
    assert.ok(kids.badgeLabel.length > 0);
    assert.ok(kids.noticeText.length > 0);

    const childLearner = getSocialSafeguardPolicy({ track: 'teens', learnerFor: 'child' }, 'ru');
    assert.equal(childLearner.isKidsSafe, true);
    assert.equal(childLearner.allowFreeTextRoomChat, false);

    const adult = getSocialSafeguardPolicy({ track: 'adults', learnerFor: 'self' }, 'en');
    assert.equal(adult.isKidsSafe, false);
    assert.equal(adult.allowFreeTextRoomChat, true);
    assert.equal(adult.allowPresetGreetings, true);
    assert.equal(adult.allowNpcTalk, true);

    const teen = getSocialSafeguardPolicy({ track: 'teens', learnerFor: 'self' }, 'es');
    assert.equal(teen.isKidsSafe, false);
    assert.equal(teen.allowFreeTextRoomChat, true);
  });

  it('shows contextual transport bar only near a pier/harbor or aboard/voyaging', () => {
    // Mainland Plaza (far from pier) -> hidden
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: 0, y: 0, z: 0 },
        activeIslandId: 'lighthouse-port',
        isVoyaging: false,
        seaHudMode: 'docked',
      }),
      false
    );

    // Mainland Ocean Pier approach -> visible
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: -18, y: 0.4, z: 36 },
        activeIslandId: 'lighthouse-port',
        isVoyaging: false,
        seaHudMode: 'docked',
      }),
      true
    );

    // Mainland Lighthouse Port boat dock -> visible
    const hub = getArchipelagoIslandSpec('lighthouse-port');
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: hub.boatDockPos.x, y: 0.2, z: hub.boatDockPos.z - 4 },
        activeIslandId: 'lighthouse-port',
        isVoyaging: false,
        seaHudMode: 'docked',
      }),
      true
    );

    // Offshore island inland (near center / ridge) -> hidden
    const compass = getArchipelagoIslandSpec('compass-atoll');
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: compass.center.x, y: 4.0, z: compass.center.z + 4 },
        activeIslandId: 'compass-atoll',
        isVoyaging: false,
        seaHudMode: 'docked',
      }),
      false
    );

    // Offshore island landing jetty / dock -> visible
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: compass.boatDockPos.x, y: 0.3, z: compass.boatDockPos.z + 2 },
        activeIslandId: 'compass-atoll',
        isVoyaging: false,
        seaHudMode: 'docked',
      }),
      true
    );

    // Actively voyaging or free-sailing even far from pier -> visible
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: 0, y: 0, z: 0 },
        activeIslandId: 'lighthouse-port',
        isVoyaging: true,
        seaHudMode: 'docked',
      }),
      true
    );
    assert.equal(
      isNearHarborOrPier({
        catPos: { x: 0, y: 0, z: 0 },
        activeIslandId: 'lighthouse-port',
        isVoyaging: false,
        seaHudMode: 'explore',
      }),
      true
    );
  });
});
