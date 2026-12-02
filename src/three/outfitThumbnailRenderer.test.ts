import test from 'node:test';
import assert from 'node:assert/strict';
import { CAT_OUTFIT_CATALOG, CAT_PERSONA_CATALOG } from '../engine/catOutfitShopEngine';
import {
  getShopThumbnailSet,
  OUTFIT_THUMBNAIL_SPECS,
  PERSONA_THUMBNAIL_SPECS,
} from './outfitThumbnailRenderer';

test('every catalog outfit and persona has a dedicated 3D thumbnail camera/pose spec', () => {
  for (const item of CAT_OUTFIT_CATALOG) {
    const spec = OUTFIT_THUMBNAIL_SPECS[item.id];
    assert.ok(spec, `Missing OUTFIT_THUMBNAIL_SPECS for ${item.id}`);
    assert.equal(spec.id, item.id);
    assert.ok(Number.isFinite(spec.yaw));
    assert.ok(Number.isFinite(spec.pitch));
    assert.ok(spec.fitPadding > 1.0);
  }

  for (const persona of CAT_PERSONA_CATALOG) {
    const spec = PERSONA_THUMBNAIL_SPECS[persona.id];
    assert.ok(spec, `Missing PERSONA_THUMBNAIL_SPECS for ${persona.id}`);
    assert.equal(spec.id, persona.id);
    assert.ok(Number.isFinite(spec.yaw));
    assert.ok(Number.isFinite(spec.pitch));
  }
});

test('getShopThumbnailSet gracefully returns empty maps outside browser DOM', () => {
  const res = getShopThumbnailSet();
  assert.deepEqual(res, { outfits: {}, personas: {} });
});
