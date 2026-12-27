import test from 'node:test';
import assert from 'node:assert/strict';
import { getGrandWorldTerrainHeight } from '../engine/catTownWorld.ts';
import { MAINLAND_TERRAIN_SEGMENTS, mainlandTerrainCoordinate, mainlandTerrainTint } from './meowlandTerrainMesh.ts';

const uniform = Array.from({length: MAINLAND_TERRAIN_SEGMENTS + 1}, (_, i) => -140 + 2 * i);
const xs = uniform.map(x => mainlandTerrainCoordinate(x, 56));
const zs = uniform.map(z => mainlandTerrainCoordinate(z, 48));

test('Terrain keeps the same vertex/triangle budget and bounds, with denser playable land', () => {
  assert.equal(xs.length, 141);
  assert.equal((xs.length - 1) * (zs.length - 1) * 2, 39200);
  assert.equal(xs[0], -140);
  assert.equal(xs.at(-1), 140);
  assert.equal(zs[0], -140);
  assert.equal(zs.at(-1), 140);
  assert.equal(xs.filter(x => x >= -56 && x <= 56).length, 113);
  assert.equal(zs.filter(z => z >= -48 && z <= 48).length, 113);
  assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]));
  assert.ok(zs.every((z, i) => i === 0 || z > zs[i - 1]));
});

function interpolateTerrain(x: number, z: number, gridX: number[], gridZ: number[]) {
  const ix = gridX.findIndex(v => v > x) - 1;
  const iz = gridZ.findIndex(v => v > z) - 1;
  const a = gridX[ix], b = gridX[ix+1], c = gridZ[iz], d = gridZ[iz+1];
  const u = (x - a)/(b-a), v = (z-c)/(d-c);
  const h00=getGrandWorldTerrainHeight(a,c), h10=getGrandWorldTerrainHeight(b,c);
  const h01=getGrandWorldTerrainHeight(a,d), h11=getGrandWorldTerrainHeight(b,d);
  // PlaneGeometry's shared diagonal is the anti-diagonal.
  return u+v <= 1 ? h00 + u*(h10-h00) + v*(h01-h00) :
    h11+(1-u)*(h01-h11)+(1-v)*(h10-h11);
}

test('Denser actual terrain triangles better follow analytical collision heights on coast and hills', () => {
  let oldSum = 0, newSum = 0, count = 0;
  for (let z = -47.75; z < 47.75; z += 0.57) {
    for (let x = -55.75; x < 55.75; x += 0.61) {
      const actual = getGrandWorldTerrainHeight(x,z);
      oldSum += Math.abs(interpolateTerrain(x,z,uniform,uniform)-actual);
      newSum += Math.abs(interpolateTerrain(x,z,xs,zs)-actual);
      count++;
    }
  }
  assert.ok(newSum/count < oldSum/count*0.7,
    `new mean error ${newSum/count}, baseline ${oldSum/count}`);
  assert.ok(count > 25000);
});

test('Subtle turf and sand tint is deterministic and bounded', () => {
  for (let x = -140; x < 140; x += 7) for (let z=-140; z<140; z+=11) {
    const tint = mainlandTerrainTint(x,z);
    assert.ok(tint >= 0.97 && tint <= 1.03);
    assert.equal(tint, mainlandTerrainTint(x,z));
  }
});
