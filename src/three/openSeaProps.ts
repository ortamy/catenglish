import * as THREE from 'three';
import {
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  SEA_WHIRLPOOLS,
  type SeaMerchantConfig,
  type SeaMicroIslandConfig,
  type SeaPirateConfig,
} from '../data/openSeaConfig.ts';
import {
  evaluateMerchantPosition,
  evaluatePiratePosition,
  generateOpenSeaPickups,
  type OpenSeaPickupSpec,
} from '../engine/openSeaEngine.ts';
import type { OpenSeaProgressState, OpenSeaRematchMarker } from '../types/learning.ts';
import { createCustomShip, type CustomShipHandle } from './customShipsBuilder.ts';
import { createOuterMountainRing } from './outerMountainRingProps.ts';

export type OpenSeaInteractiveKind =
  | 'merchant'
  | 'pirate'
  | 'derelict'
  | 'micro-island'
  | 'pickup'
  | 'rematch';

export interface OpenSeaLayerHandle {
  root: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  update: (
    elapsedSec: number,
    openSea: OpenSeaProgressState | undefined,
    reducedMotion: boolean,
    cameraPos?: { x: number; z: number }
  ) => void;
  dispose: () => void;
}

const SEA_WATER_Y = -0.32;

export function createOpenSeaLayer(parentScene: THREE.Scene): OpenSeaLayerHandle {
  const root = new THREE.Group();
  root.name = 'openSeaLayer';
  parentScene.add(root);
  const outerMountainRing = createOuterMountainRing(parentScene);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const shipHandles: CustomShipHandle[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared materials
  const hitMat = trackMat(
    new THREE.MeshBasicMaterial({
      visible: false,
      transparent: true,
      opacity: 0,
    })
  );
  const hullOakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.78, metalness: 0.08 })
  );
  const trimGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.55 })
  );
  const sailCreamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      roughness: 0.8,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  const crateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 })
  );
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92, metalness: 0.06 })
  );
  const sandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe7d2a5, roughness: 0.95 })
  );
  const mineIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.65 })
  );
  const mineTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  const bottleGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.88,
      roughness: 0.15,
    })
  );
  const rematchGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xa855f7,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const foamRingGeo = trackGeo(new THREE.RingGeometry(1.0, 1.45, 32));
  foamRingGeo.rotateX(-Math.PI / 2);

  // Shared helper to attach raycast hitbox
  function attachHitCylinder(
    group: THREE.Group,
    kind: OpenSeaInteractiveKind,
    id: string,
    radius: number,
    height: number
  ): THREE.Mesh {
    const hitGeo = trackGeo(new THREE.CylinderGeometry(radius, radius, height, 10));
    const mesh = new THREE.Mesh(hitGeo, hitMat);
    mesh.position.y = height * 0.5;
    mesh.userData.openSeaKind = kind;
    mesh.userData.openSeaId = id;
    group.add(mesh);
    interactiveMeshes.push(mesh);
    return mesh;
  }

  // 1. Merchants (custom composite brigs)
  const merchantGroups: Array<{
    cfg: SeaMerchantConfig;
    group: THREE.Group;
    handle: CustomShipHandle;
    phase: number;
  }> = [];
  for (let i = 0; i < SEA_MERCHANTS.length; i += 1) {
    const cfg = SEA_MERCHANTS[i];
    const g = new THREE.Group();
    g.name = `sea-merchant-${cfg.id}`;

    const handle = createCustomShip({
      archetype: 'brig',
      scale: 1.48,
      accentColor: new THREE.Color(cfg.accentHex).getHex(),
      name: `sea-merchant-hull-${cfg.id}`,
    });
    shipHandles.push(handle);
    g.add(handle.group);

    // Subtle friendly docking ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.accentHex),
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      })
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(6.8, 7.6, 28)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    attachHitCylinder(g, 'merchant', cfg.id, 6.8, 8.5);
    root.add(g);
    merchantGroups.push({ cfg, group: g, handle, phase: i * 1.9 });
  }

  // 2. Pirate & Sailor Ships (custom composite caravels)
  const pirateGroups: Array<{
    cfg: SeaPirateConfig;
    group: THREE.Group;
    handle: CustomShipHandle;
    aggroRing: THREE.Mesh;
    shieldAura?: THREE.Mesh;
    phase: number;
  }> = [];
  for (let i = 0; i < SEA_PIRATES.length; i += 1) {
    const cfg = SEA_PIRATES[i];
    const isCap = cfg.rank === 'captain';
    const scale = isCap ? 1.28 : 0.96;
    const g = new THREE.Group();
    g.name = `sea-pirate-${cfg.id}`;
    g.scale.setScalar(scale);

    const handle = createCustomShip({
      archetype: 'caravel',
      scale: 1.22,
      sailColor: isCap ? 0x2e1065 : 0x3f2e3e,
      accentColor: new THREE.Color(cfg.accentHex).getHex(),
      name: `sea-pirate-hull-${cfg.id}`,
    });
    shipHandles.push(handle);
    g.add(handle.group);

    const aggroMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.accentHex),
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const aggroRing = new THREE.Mesh(
      trackGeo(
        new THREE.RingGeometry(
          (cfg.aggroRadius - 1.2) / scale,
          cfg.aggroRadius / scale,
          36
        )
      ),
      aggroMat
    );
    aggroRing.rotation.x = -Math.PI / 2;
    aggroRing.position.y = 0.08;
    g.add(aggroRing);

    let shieldAura: THREE.Mesh | undefined;
    if (isCap) {
      const auraMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
        })
      );
      shieldAura = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.0, 0.16, 8, 32)), auraMat);
      shieldAura.rotation.x = Math.PI / 2;
      shieldAura.position.y = 2.6;
      g.add(shieldAura);
    }

    attachHitCylinder(g, 'pirate', cfg.id, 6.4, 9.5);
    root.add(g);
    pirateGroups.push({ cfg, group: g, handle, aggroRing, shieldAura, phase: i * 2.1 });
  }

  // 3. Derelict Ships (custom weathered wrecks)
  const derelictGroups: Array<{ id: string; group: THREE.Group; handle: CustomShipHandle; phase: number }> = [];
  for (let i = 0; i < SEA_DERELICTS.length; i += 1) {
    const der = SEA_DERELICTS[i];
    const g = new THREE.Group();
    g.name = `sea-derelict-${der.id}`;
    g.position.set(der.pos.x, SEA_WATER_Y + 0.15, der.pos.z);
    g.rotation.set(0.08, der.yaw, -0.14);

    const handle = createCustomShip({
      archetype: 'derelict',
      scale: 1.32,
      name: `sea-derelict-hull-${der.id}`,
    });
    shipHandles.push(handle);
    g.add(handle.group);

    attachHitCylinder(g, 'derelict', der.id, 7.2, 7.5);
    root.add(g);
    derelictGroups.push({ id: der.id, group: g, handle, phase: i * 1.4 });
  }

  // 4. Micro-Islands
  const microBeacons: Array<{ mesh: THREE.Object3D; cfg: SeaMicroIslandConfig }> = [];
  for (const cfg of SEA_MICRO_ISLANDS) {
    const g = new THREE.Group();
    g.position.set(cfg.pos.x, SEA_WATER_Y, cfg.pos.z);

    const rockBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(cfg.radius * 0.85, cfg.radius, 2.4, 14)),
      rockMat
    );
    rockBase.position.y = 1.0;
    const sandCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(cfg.radius * 0.72, cfg.radius * 0.84, 0.9, 14)),
      sandMat
    );
    sandCap.position.y = 2.4;
    g.add(rockBase, sandCap);

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(cfg.accentHex),
        emissive: new THREE.Color(cfg.accentHex),
        emissiveIntensity: 0.75,
        roughness: 0.3,
      })
    );

    if (cfg.kind === 'lighthouse-outpost') {
      const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.8, 7.6, 12)), sailCreamMat);
      tower.position.y = 6.3;
      const stripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.36, 1.56, 1.8, 12)), accentMat);
      stripe.position.y = 6.0;
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 12, 10)), lanternGlowMat);
      bulb.position.y = 10.6;
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.45, 1.8, 10)), rockMat);
      roof.position.y = 11.8;
      g.add(tower, stripe, bulb, roof);
      microBeacons.push({ mesh: bulb, cfg });
    } else if (cfg.kind === 'smuggler-cove') {
      const dock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.6, 5.4)), hullOakMat);
      dock.position.set(0, 1.6, -cfg.radius * 0.72);
      const shack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 3.2, 3.6)), hullOakMat);
      shack.position.y = 4.2;
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.5, 2.2, 4)), crateMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 6.8;
      const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.5, 10, 8)), accentMat);
      lantern.position.set(0, 3.2, -cfg.radius * 0.85);
      g.add(dock, shack, roof, lantern);
      microBeacons.push({ mesh: lantern, cfg });
    } else {
      const monolith = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(2.1, 0)), accentMat);
      monolith.position.y = 6.0;
      monolith.scale.set(0.8, 1.8, 0.8);
      const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.8, 1.4, 6)), rockMat);
      plinth.position.y = 3.2;
      g.add(plinth, monolith);
      microBeacons.push({ mesh: monolith, cfg });
    }

    attachHitCylinder(g, 'micro-island', cfg.id, cfg.radius, 11.0);
    root.add(g);
  }

  // 5. Whirlpools
  const whirlpoolGroups: Array<{ group: THREE.Group; inner: THREE.Mesh; outer: THREE.Mesh }> = [];
  const vortexMatOuter = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const vortexMatInner = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    })
  );
  for (const wp of SEA_WHIRLPOOLS) {
    const g = new THREE.Group();
    g.position.set(wp.pos.x, SEA_WATER_Y + 0.08, wp.pos.z);

    const outer = new THREE.Mesh(foamRingGeo, vortexMatOuter);
    outer.scale.setScalar(wp.outerRadius * 0.72);
    const mid = new THREE.Mesh(foamRingGeo, vortexMatOuter);
    mid.scale.setScalar(wp.outerRadius * 0.48);
    mid.position.y = 0.03;
    const inner = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(wp.innerRadius, 28)).rotateX(-Math.PI / 2),
      vortexMatInner
    );
    inner.position.y = 0.06;
    g.add(outer, mid, inner);
    root.add(g);
    whirlpoolGroups.push({ group: g, inner, outer });
  }

  // 6. Seeded Pickups (Flotsam, Bottles, Mines)
  const pickups = generateOpenSeaPickups();
  const pickupNodes: Array<{ spec: OpenSeaPickupSpec; group: THREE.Group; phase: number }> = [];
  for (let i = 0; i < pickups.length; i += 1) {
    const spec = pickups[i];
    const g = new THREE.Group();
    g.position.set(spec.x, SEA_WATER_Y + 0.35, spec.z);

    if (spec.kind === 'flotsam') {
      const raft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.38, 3.0)), hullOakMat);
      const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.65, 1.35, 10)), crateMat);
      barrel.position.set(-0.5, 0.75, 0);
      const glint = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.55, 0)), trimGoldMat);
      glint.position.set(0.7, 1.15, 0.2);
      g.add(raft, barrel, glint);
      attachHitCylinder(g, 'pickup', spec.id, 3.4, 3.5);
    } else if (spec.kind === 'bottle') {
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.75, 2.2, 10)), bottleGlowMat);
      body.position.y = 1.0;
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.45, 0.85, 8)), bottleGlowMat);
      neck.position.y = 2.4;
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.6, 2.2, 24)).rotateX(-Math.PI / 2),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          })
        )
      );
      ring.position.y = 0.05;
      g.add(body, neck, ring);
      attachHitCylinder(g, 'pickup', spec.id, 3.5, 4.2);
    } else {
      const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.5, 12, 10)), mineIronMat);
      sphere.position.y = 0.6;
      const spikeGeo = trackGeo(new THREE.ConeGeometry(0.26, 0.9, 6));
      const offsets: Array<[number, number, number, number, number]> = [
        [0, 2.1, 0, 0, 0],
        [1.4, 0.9, 0, 0, -Math.PI / 2],
        [-1.4, 0.9, 0, 0, Math.PI / 2],
        [0, 0.9, 1.4, Math.PI / 2, 0],
        [0, 0.9, -1.4, -Math.PI / 2, 0],
      ];
      for (const [ox, oy, oz, rx, rz] of offsets) {
        const sp = new THREE.Mesh(spikeGeo, mineTipMat);
        sp.position.set(ox, oy, oz);
        sp.rotation.set(rx, 0, rz);
        g.add(sp);
      }
      g.add(sphere);
    }

    root.add(g);
    pickupNodes.push({ spec, group: g, phase: i * 1.1 });
  }

  // 7. Dynamic SRS Rematch Markers pool
  const rematchPool = new Map<string, { group: THREE.Group; hitMesh: THREE.Mesh }>();

  function syncRematchNodes(markers: OpenSeaRematchMarker[], elapsedSec: number, reducedMotion: boolean) {
    const activeIds = new Set(markers.map((m) => m.id));
    for (const [id, entry] of rematchPool.entries()) {
      if (!activeIds.has(id)) {
        root.remove(entry.group);
        const idx = interactiveMeshes.indexOf(entry.hitMesh);
        if (idx >= 0) interactiveMeshes.splice(idx, 1);
        rematchPool.delete(id);
      }
    }

    for (const m of markers) {
      let entry = rematchPool.get(m.id);
      if (!entry) {
        const g = new THREE.Group();
        const raft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 10)), hullOakMat);
        const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.45, 1.6)), rematchGlowMat);
        chest.position.y = 0.95;
        const beam = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.85, 8.5, 12, 1, true)),
          trackMat(
            new THREE.MeshBasicMaterial({
              color: 0xc084fc,
              transparent: true,
              opacity: 0.36,
              side: THREE.DoubleSide,
            })
          )
        );
        beam.position.y = 4.6;
        g.add(raft, chest, beam);
        const hitMesh = attachHitCylinder(g, 'rematch', m.id, 4.2, 8.0);
        root.add(g);
        entry = { group: g, hitMesh };
        rematchPool.set(m.id, entry);
      }
      const bob = reducedMotion ? 0 : Math.sin(elapsedSec * 2.6 + m.x * 0.1) * 0.35;
      entry.group.position.set(m.x, SEA_WATER_Y + 0.3 + bob, m.z);
    }
  }

  return {
    root,
    interactiveMeshes,
    update(elapsedSec, openSea, reducedMotion, cameraPos) {
      const cleared = openSea?.clearedEncounterIds ?? [];
      const collected = openSea?.collectedPickupIds ?? [];

      // Merchants patrol
      for (const m of merchantGroups) {
        const pos = evaluateMerchantPosition(m.cfg, elapsedSec);
        const bob = reducedMotion ? 0 : Math.sin(elapsedSec * 1.9 + m.phase) * 0.22;
        const roll = reducedMotion ? 0 : Math.sin(elapsedSec * 1.4 + m.phase) * 0.04;
        m.group.position.set(pos.x, SEA_WATER_Y + bob, pos.z);
        m.group.rotation.set(0, pos.yaw, roll);
        const distSq = cameraPos
          ? (pos.x - cameraPos.x) * (pos.x - cameraPos.x) + (pos.z - cameraPos.z) * (pos.z - cameraPos.z)
          : 0;
        m.handle.updateAnimation(elapsedSec + m.phase, reducedMotion, true, distSq);
      }

      // Pirates patrol
      for (const p of pirateGroups) {
        const isCleared = cleared.includes(p.cfg.id);
        p.group.visible = !isCleared;
        if (isCleared) continue;
        const pos = evaluatePiratePosition(p.cfg, elapsedSec);
        const bob = reducedMotion ? 0 : Math.sin(elapsedSec * 2.1 + p.phase) * 0.24;
        const roll = reducedMotion ? 0 : Math.sin(elapsedSec * 1.55 + p.phase) * 0.045;
        p.group.position.set(pos.x, SEA_WATER_Y + bob, pos.z);
        p.group.rotation.set(0, pos.yaw, roll);
        const distSq = cameraPos
          ? (pos.x - cameraPos.x) * (pos.x - cameraPos.x) + (pos.z - cameraPos.z) * (pos.z - cameraPos.z)
          : 0;
        p.handle.updateAnimation(elapsedSec + p.phase, reducedMotion, true, distSq);
        if (p.shieldAura && !reducedMotion) {
          p.shieldAura.rotation.z = elapsedSec * 0.9;
        }
      }

      // Derelicts
      for (const d of derelictGroups) {
        d.group.visible = !cleared.includes(d.id);
        if (d.group.visible) {
          const dRoll = reducedMotion ? -0.14 : -0.14 + Math.sin(elapsedSec * 0.95 + d.phase) * 0.035;
          d.group.rotation.z = dRoll;
          const dx = d.group.position.x - (cameraPos?.x ?? d.group.position.x);
          const dz = d.group.position.z - (cameraPos?.z ?? d.group.position.z);
          d.handle.updateAnimation(elapsedSec + d.phase, reducedMotion, false, dx * dx + dz * dz);
        }
      }

      // Micro-island beacons
      for (const b of microBeacons) {
        if (!reducedMotion && b.cfg.kind === 'riddle-atoll') {
          b.mesh.rotation.y = elapsedSec * 0.85;
        }
      }

      // Whirlpools
      if (!reducedMotion) {
        for (const wp of whirlpoolGroups) {
          wp.outer.rotation.z = elapsedSec * 1.25;
          wp.inner.rotation.z = -elapsedSec * 2.1;
        }
      }

      // Pickups
      for (const node of pickupNodes) {
        const isTaken = collected.includes(node.spec.id);
        node.group.visible = !isTaken;
        if (isTaken) continue;
        const bob = reducedMotion ? 0 : Math.sin(elapsedSec * 2.2 + node.phase) * 0.26;
        node.group.position.y = SEA_WATER_Y + 0.35 + bob;
        if (!reducedMotion && node.spec.kind === 'bottle') {
          node.group.rotation.y = elapsedSec * 0.9;
        }
      }

      // SRS Rematches
      syncRematchNodes(openSea?.rematchMarkers ?? [], elapsedSec, reducedMotion);
    },
    dispose() {
      outerMountainRing.dispose();
      parentScene.remove(root);
      for (const h of shipHandles) h.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      interactiveMeshes.length = 0;
      rematchPool.clear();
    },
  };
}
