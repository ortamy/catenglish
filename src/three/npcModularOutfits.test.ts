import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { CatMaterialLibrary } from './catMaterials.ts';
import { buildCatRig } from './catModel.ts';
import {
  attachNpcModularOutfits,
  createNpcOutfitAssetPool,
  NPC_MODULAR_PALETTE,
  resolveNpcModularPreset,
  type NpcHeadLayerId,
  type NpcPropLayerId,
  type NpcTorsoLayerId,
} from './npcModularOutfits.ts';

test('resolveNpcModularPreset assigns baker/merchant/helper/quest/villager presets cleanly', () => {
  const mimi = resolveNpcModularPreset({
    id: 'mimi-lantern',
    name: 'Mimi of Lantern Village',
    roleTitle: 'Market Baker',
    existingOutfits: ['professor-set'],
  });
  assert.equal(mimi.role, 'baker');
  assert.equal(mimi.head, 'kerchief');
  assert.deepEqual(mimi.torso, ['apron']);
  assert.equal(mimi.prop, 'basket');
  assert.equal(mimi.stripLegacyHeroOutfits, true);

  const barista = resolveNpcModularPreset({
    id: 'cafe-barista',
    name: 'Barista Kitten',
    roleTitle: 'Cat Café Counter',
  });
  assert.equal(barista.role, 'baker');
  assert.deepEqual(barista.torso, ['apron']);
  assert.equal(barista.prop, 'cup');

  const helper = resolveNpcModularPreset({
    id: 'helper-cat',
    name: 'Helper',
    roleTitle: 'Scout Companion',
  });
  assert.equal(helper.role, 'companion');
  assert.deepEqual(helper.torso, ['scarf-cape', 'crossbody-strap']);

  const beaconKeeper = resolveNpcModularPreset({
    id: 'beacon-coco',
    name: 'Beacon Keeper Coco',
    roleTitle: 'Pavilion Host',
  });
  assert.equal(beaconKeeper.role, 'quest');
  assert.equal(beaconKeeper.prop, 'lantern');

  const scholar = resolveNpcModularPreset({
    id: 'librarian-prof',
    name: 'Librarian Professor Cat',
    roleTitle: 'Library',
  });
  assert.equal(scholar.role, 'quest');
  assert.equal(scholar.head, 'monocle');

  const envoy = resolveNpcModularPreset({
    id: 'envoy-celeste',
    name: 'Harbor Envoy Celeste',
    roleTitle: 'Citadel Welcomer',
  });
  assert.equal(envoy.role, 'quest');
  assert.deepEqual(envoy.torso, ['scarf-cape']);

  const villagerA = resolveNpcModularPreset({ id: 'town-resident-1', name: 'Pebble' });
  const villagerB = resolveNpcModularPreset({ id: 'town-resident-2', name: 'Nutmeg' });
  assert.equal(villagerA.role, 'villager');
  assert.equal(villagerB.role, 'villager');
  assert.ok(villagerA.torso.length === 1);
  assert.ok(villagerA.head === null || villagerA.head === 'beanie' || villagerA.head === 'panama');
  assert.ok(villagerA.primaryColor in NPC_MODULAR_PALETTE);
});

test('createNpcOutfitAssetPool reuses geometries/materials and mounts every modular layer onto CatRig', () => {
  const matPool: THREE.MeshStandardMaterial[] = [];
  const mats = new Proxy(
    {},
    {
      get: () => {
        const m = new THREE.MeshStandardMaterial();
        matPool.push(m);
        return m;
      },
    }
  ) as CatMaterialLibrary;
  const rigA = buildCatRig(mats, 'companionA');
  const rigB = buildCatRig(mats, 'companionB');
  const pool = createNpcOutfitAssetPool();

  const heads: NpcHeadLayerId[] = ['kerchief', 'baker-toque', 'beanie', 'panama', 'monocle'];
  const torsos: NpcTorsoLayerId[] = ['apron', 'vest', 'sweater', 'scarf-cape', 'crossbody-strap'];
  const props: NpcPropLayerId[] = ['basket', 'cup', 'lantern'];

  // Verify every geometry in the shared pool has finite bounds
  for (const [name, geo] of Object.entries(pool.geometries)) {
    geo.computeBoundingSphere();
    assert.ok(geo.boundingSphere && Number.isFinite(geo.boundingSphere.radius), `${name} radius finite`);
    assert.ok(geo.boundingSphere.radius > 0, `${name} radius positive`);
  }

  // Verify every single head, torso, and prop layer attaches & detaches cleanly
  for (const head of heads) {
    const attached = attachNpcModularOutfits(
      rigA,
      {
        role: 'villager',
        head,
        torso: [],
        prop: null,
        primaryColor: 'sage',
        accentColor: 'terracotta',
        stripLegacyHeroOutfits: true,
      },
      pool
    );
    assert.ok(rigA.headGroup.getObjectByName(`NpcHead_${head}`));
    attached.detach();
    assert.equal(rigA.headGroup.getObjectByName(`NpcHead_${head}`), undefined);
  }

  for (const torso of torsos) {
    const attached = attachNpcModularOutfits(
      rigA,
      {
        role: 'companion',
        head: null,
        torso: [torso],
        prop: null,
        primaryColor: 'dustyBlue',
        accentColor: 'graphite',
        stripLegacyHeroOutfits: true,
      },
      pool
    );
    assert.ok(rigA.bodyPivot.getObjectByName(`NpcTorso_${torso}`));
    attached.detach();
    assert.equal(rigA.bodyPivot.getObjectByName(`NpcTorso_${torso}`), undefined);
  }

  for (const prop of props) {
    const attached = attachNpcModularOutfits(
      rigA,
      {
        role: 'baker',
        head: null,
        torso: [],
        prop,
        primaryColor: 'cream',
        accentColor: 'clay',
        stripLegacyHeroOutfits: true,
      },
      pool
    );
    const parent = prop === 'lantern' ? rigA.bodyPivot : rigA.rightArm;
    assert.ok(parent.getObjectByName(`NpcProp_${prop}`));
    attached.detach();
    assert.equal(parent.getObjectByName(`NpcProp_${prop}`), undefined);
  }

  // Verify two NPCs share the exact same BufferGeometry & Material references
  const mimiSpec = resolveNpcModularPreset({ id: 'mimi-1', name: 'Mimi', roleTitle: 'Market Baker' });
  const mochiSpec = resolveNpcModularPreset({ id: 'mochi-2', name: 'Mochi', roleTitle: 'Market Baker' });
  const m1 = attachNpcModularOutfits(rigA, mimiSpec, pool);
  const m2 = attachNpcModularOutfits(rigB, mochiSpec, pool);
  const apron1 = rigA.bodyPivot.getObjectByName('NpcTorso_apron')?.children[0] as THREE.Mesh;
  const apron2 = rigB.bodyPivot.getObjectByName('NpcTorso_apron')?.children[0] as THREE.Mesh;
  assert.strictEqual(apron1.geometry, apron2.geometry);
  assert.strictEqual(apron1.material, apron2.material);

  m1.detach();
  m2.detach();
  pool.dispose();
  rigA.dispose();
  rigB.dispose();
  matPool.forEach((m) => m.dispose());
});
