import * as THREE from 'three';
import {
  getItemSpec,
  MEOWLAND_WORLD_PICKUPS,
  type MeowlandFxKind,
  type MeowlandItemId,
  type MeowlandPlaceableId,
} from '../engine/meowlandInventoryEngine';
import type { Vec3Town } from '../engine/catTownWorld';
import type { PlacedWorldProp } from '../types/multiplayer';

export interface HeldItemAttachment {
  group: THREE.Group;
  setEquippedItem: (itemId: MeowlandItemId | null) => void;
  dispose: () => void;
}

export function createHeldItemAttachment(): HeldItemAttachment {
  const group = new THREE.Group();
  group.position.set(0.09, -0.24, 0.22);
  group.rotation.set(0.28, -0.2, 0.12);
  group.visible = false;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const map = new Map<MeowlandItemId, THREE.Group>();

  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb47b4d, roughness: 0.65 }));
  const mintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 }));
  const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }));
  const salmonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
  const pinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.55 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.45 }));
  const charcoalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.2 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    })
  );
  const espressoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.4 }));

  // 1. Soft Brush
  {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 10)), woodMat);
    handle.rotation.x = Math.PI / 2.2;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 12, 10)), mintMat);
    head.scale.set(1.0, 0.52, 1.3);
    head.position.set(0, 0.02, 0.14);
    g.add(handle, head);
    g.visible = false;
    group.add(g);
    map.set('soft-brush', g);
  }

  // 2. Fish Treat
  {
    const g = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), salmonMat);
    body.scale.set(0.65, 0.75, 1.4);
    body.position.set(0, 0.02, 0.08);
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.09, 6)), goldMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, 0.02, -0.05);
    g.add(body, tail);
    g.visible = false;
    group.add(g);
    map.set('fish-treat', g);
  }

  // 3. Yarn Ball
  {
    const g = new THREE.Group();
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), pinkMat);
    sphere.position.set(0, 0.03, 0.1);
    const wrap1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.105, 0.014, 8, 20)), mintMat);
    wrap1.position.copy(sphere.position);
    wrap1.rotation.set(0.5, 0.4, 0.2);
    g.add(sphere, wrap1);
    g.visible = false;
    group.add(g);
    map.set('yarn-ball', g);
  }

  // 4. Espresso Cup
  {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.055, 0.12, 14)), creamMat);
    cup.position.set(0, 0.04, 0.09);
    const foam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.015, 14)), espressoMat);
    foam.position.set(0, 0.1, 0.09);
    const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.038, 0.011, 8, 12)), creamMat);
    handle.position.set(0.075, 0.045, 0.09);
    g.add(cup, foam, handle);
    g.visible = false;
    group.add(g);
    map.set('espresso-cup', g);
  }

  // 5. Snapshot Camera
  {
    const g = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.12, 0.09)), charcoalMat);
    body.position.set(0, 0.04, 0.09);
    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14)), goldMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.04, 0.15);
    const glass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.035, 14)), glassMat);
    glass.position.set(0, 0.04, 0.177);
    g.add(body, lens, glass);
    g.visible = false;
    group.add(g);
    map.set('snapshot-camera', g);
  }

  // 6. Magnifier Loupe
  {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 10)), woodMat);
    handle.rotation.x = Math.PI / 2.6;
    handle.position.set(0, 0.01, 0.03);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.078, 0.014, 10, 20)), goldMat);
    rim.position.set(0, 0.06, 0.15);
    const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.072, 18)), glassMat);
    lens.position.set(0, 0.06, 0.15);
    g.add(handle, rim, lens);
    g.visible = false;
    group.add(g);
    map.set('magnifier', g);
  }

  // 7. Ribbon Gift
  {
    const g = new THREE.Group();
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.16)), creamMat);
    box.position.set(0, 0.04, 0.11);
    const ribbonA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.146, 0.032)), mintMat);
    ribbonA.position.copy(box.position);
    const ribbonB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.146, 0.17)), mintMat);
    ribbonB.position.copy(box.position);
    const bow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 8)), goldMat);
    bow.position.set(0, 0.12, 0.11);
    g.add(box, ribbonA, ribbonB, bow);
    g.visible = false;
    group.add(g);
    map.set('ribbon-gift', g);
  }

  let currentId: MeowlandItemId | null = null;
  const setEquippedItem = (itemId: MeowlandItemId | null) => {
    if (itemId === currentId) return;
    currentId = itemId;
    group.visible = itemId !== null;
    for (const [id, child] of map.entries()) {
      child.visible = id === itemId;
    }
  };

  return {
    group,
    setEquippedItem,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

function createSignCanvasTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MEOWLAND SIGN', canvas.width / 2, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > 430 && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const visibleLines = lines.slice(0, 3);
    const startY = visibleLines.length === 1 ? 152 : visibleLines.length === 2 ? 128 : 112;
    visibleLines.forEach((line, idx) => {
      ctx.fillText(line, canvas.width / 2, startY + idx * 44);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlanketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cell = 32;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const even = (x + y) % 2 === 0;
        ctx.fillStyle = even ? '#d1fae5' : '#fef9c3';
        if (x % 2 === 1 && y % 2 === 1) ctx.fillStyle = '#34d399';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface MeowlandDynamicLayer {
  root: THREE.Group;
  pickupHitMeshes: THREE.Mesh[];
  syncPickupCooldowns: (cooldowns: Record<string, number>, nowMs: number) => void;
  syncPlacedProps: (props: PlacedWorldProp[]) => void;
  spawnSocialBurst: (pos: Vec3Town, fxKind: MeowlandFxKind, nowMs?: number) => void;
  update: (elapsed: number, nowMs: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function createMeowlandDynamicLayer(sceneRoot: THREE.Scene): MeowlandDynamicLayer {
  const root = new THREE.Group();
  root.name = 'MeowlandDynamicLayer';
  sceneRoot.add(root);

  const sharedGeos: THREE.BufferGeometry[] = [];
  const sharedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    sharedMats.push(m);
    return m;
  };

  // --- 1. World Pickup Nodes ---
  const pickupHitMeshes: THREE.Mesh[] = [];
  const pickupRingGeo = trackGeo(new THREE.RingGeometry(0.42, 0.58, 24));
  const pickupOrbGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 1));
  const pickupHitGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.35, 12));
  const pickupHitMat = trackMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );

  const pickupSlots = MEOWLAND_WORLD_PICKUPS.map((node, index) => {
    const spec = getItemSpec(node.itemId);
    const holder = new THREE.Group();
    holder.position.set(node.pos.x, node.pos.y, node.pos.z);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: spec.accentHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const ring = new THREE.Mesh(pickupRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;

    const orbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.accentHex,
        emissive: spec.accentHex,
        emissiveIntensity: 0.38,
        roughness: 0.3,
        metalness: 0.15,
      })
    );
    const orb = new THREE.Mesh(pickupOrbGeo, orbMat);
    orb.position.y = 0.56;
    orb.castShadow = true;

    const hitMesh = new THREE.Mesh(pickupHitGeo, pickupHitMat);
    hitMesh.position.y = 0.65;
    hitMesh.userData.pickupId = node.id;
    pickupHitMeshes.push(hitMesh);

    holder.add(ring, orb, hitMesh);
    root.add(holder);

    return {
      id: node.id,
      holder,
      orb,
      ring,
      baseY: node.pos.y,
      phase: index * 1.1,
      available: true,
    };
  });

  const syncPickupCooldowns = (cooldowns: Record<string, number>, nowMs: number) => {
    for (const slot of pickupSlots) {
      const readyAt = cooldowns[slot.id] ?? 0;
      const available = nowMs >= readyAt;
      slot.available = available;
      slot.holder.visible = available;
    }
  };

  // --- 2. Placed World Props ---
  const blanketTex = createBlanketTexture();
  const propGeos: THREE.BufferGeometry[] = [
    new THREE.BoxGeometry(1.42, 0.04, 1.16), // blanket
    new THREE.BoxGeometry(0.32, 0.22, 0.24), // basket
    new THREE.CylinderGeometry(0.42, 0.46, 0.22, 18), // cushion
    new THREE.BoxGeometry(0.54, 0.3, 0.24), // boombox
    new THREE.CylinderGeometry(0.05, 0.06, 1.25, 10), // lantern pole
    new THREE.SphereGeometry(0.24, 14, 12), // lantern bulb
    new THREE.BoxGeometry(0.86, 0.48, 0.06), // chalkboard face
    new THREE.BoxGeometry(0.07, 0.72, 0.07), // chalkboard leg
  ];
  propGeos.forEach((g) => sharedGeos.push(g));

  const blanketMat = trackMat(new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.9 }));
  const basketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 }));
  const cushionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 }));
  const boomboxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45 }));
  const speakerAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.4,
    })
  );
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }));
  const lanternBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfecaca,
      emissive: 0xf97316,
      emissiveIntensity: 0.8,
      roughness: 0.35,
    })
  );
  const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }));

  interface ActivePropRecord {
    prop: PlacedWorldProp;
    group: THREE.Group;
    customTex?: THREE.CanvasTexture;
    customMat?: THREE.MeshBasicMaterial;
  }
  const activeProps = new Map<string, ActivePropRecord>();

  const buildPlacedPropVisual = (prop: PlacedWorldProp): ActivePropRecord => {
    const group = new THREE.Group();
    group.position.set(prop.pos.x, prop.pos.y, prop.pos.z);
    group.rotation.y = prop.yaw;

    let customTex: THREE.CanvasTexture | undefined;
    let customMat: THREE.MeshBasicMaterial | undefined;

    const kind: MeowlandPlaceableId = prop.propType;
    if (kind === 'picnic-blanket') {
      const matMesh = new THREE.Mesh(propGeos[0], blanketMat);
      matMesh.position.y = 0.025;
      matMesh.receiveShadow = true;
      const basket = new THREE.Mesh(propGeos[1], basketMat);
      basket.position.set(0.36, 0.14, -0.25);
      basket.castShadow = true;
      group.add(matMesh, basket);
    } else if (kind === 'cozy-cushion') {
      const cushion = new THREE.Mesh(propGeos[2], cushionMat);
      cushion.position.y = 0.12;
      cushion.castShadow = true;
      cushion.receiveShadow = true;
      group.add(cushion);
    } else if (kind === 'mini-boombox') {
      const box = new THREE.Mesh(propGeos[3], boomboxMat);
      box.position.y = 0.16;
      box.castShadow = true;
      const strip = new THREE.Mesh(propGeos[1], speakerAccentMat);
      strip.scale.set(1.4, 0.3, 0.25);
      strip.position.set(0, 0.18, 0.12);
      group.add(box, strip);
    } else if (kind === 'paper-lantern') {
      const pole = new THREE.Mesh(propGeos[4], poleMat);
      pole.position.y = 0.62;
      pole.castShadow = true;
      const bulb = new THREE.Mesh(propGeos[5], lanternBulbMat);
      bulb.position.y = 1.28;
      group.add(pole, bulb);
    } else {
      // message-sign
      const legL = new THREE.Mesh(propGeos[7], frameMat);
      legL.position.set(-0.34, 0.36, 0);
      legL.castShadow = true;
      const legR = new THREE.Mesh(propGeos[7], frameMat);
      legR.position.set(0.34, 0.36, 0);
      legR.castShadow = true;

      customTex = createSignCanvasTexture(prop.customText || 'Welcome to Meowland!');
      customMat = new THREE.MeshBasicMaterial({ map: customTex });
      const board = new THREE.Mesh(propGeos[6], customMat);
      board.position.set(0, 0.56, 0);
      board.castShadow = true;
      group.add(legL, legR, board);
    }

    root.add(group);
    return { prop, group, customTex, customMat };
  };

  const syncPlacedProps = (props: PlacedWorldProp[]) => {
    const incomingIds = new Set(props.map((p) => p.id));
    for (const [id, rec] of activeProps.entries()) {
      if (!incomingIds.has(id)) {
        root.remove(rec.group);
        rec.customMat?.dispose();
        rec.customTex?.dispose();
        activeProps.delete(id);
      }
    }
    for (const prop of props) {
      const existing = activeProps.get(prop.id);
      if (!existing) {
        activeProps.set(prop.id, buildPlacedPropVisual(prop));
      } else {
        existing.group.position.set(prop.pos.x, prop.pos.y, prop.pos.z);
        existing.group.rotation.y = prop.yaw;
      }
    }
  };

  // --- 3. Pooled 3D Social Burst FX ---
  const burstParticleGeo = trackGeo(new THREE.SphereGeometry(0.09, 10, 8));
  const burstMats: Record<MeowlandFxKind, THREE.MeshBasicMaterial> = {
    hearts: trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e })),
    sparkles: trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 })),
    notes: trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399 })),
    camera: trackMat(new THREE.MeshBasicMaterial({ color: 0x60a5fa })),
  };

  interface BurstSlot {
    active: boolean;
    startedAt: number;
    group: THREE.Group;
    particles: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[];
  }

  const BURST_POOL_SIZE = 8;
  const burstPool: BurstSlot[] = Array.from({ length: BURST_POOL_SIZE }, () => {
    const group = new THREE.Group();
    group.visible = false;
    const particles = Array.from({ length: 6 }, (_, i) => {
      const angle = (i / 6) * Math.PI * 2;
      const mesh = new THREE.Mesh(burstParticleGeo, burstMats.hearts);
      group.add(mesh);
      return {
        mesh,
        vx: Math.cos(angle) * 0.65,
        vy: 0.9 + (i % 2) * 0.25,
        vz: Math.sin(angle) * 0.65,
      };
    });
    root.add(group);
    return { active: false, startedAt: 0, group, particles };
  });
  let burstCursor = 0;

  const spawnSocialBurst = (
    pos: Vec3Town,
    fxKind: MeowlandFxKind,
    nowMs: number = performance.now()
  ) => {
    const slot = burstPool[burstCursor % BURST_POOL_SIZE];
    burstCursor = (burstCursor + 1) % BURST_POOL_SIZE;
    slot.active = true;
    slot.startedAt = nowMs;
    slot.group.visible = true;
    slot.group.position.set(pos.x, pos.y + 0.95, pos.z);
    const mat = burstMats[fxKind] ?? burstMats.hearts;
    slot.particles.forEach((p) => {
      p.mesh.material = mat;
      p.mesh.position.set(0, 0, 0);
      p.mesh.scale.setScalar(1);
    });
  };

  const update = (elapsed: number, nowMs: number, reducedMotion: boolean) => {
    for (const slot of pickupSlots) {
      if (!slot.available) continue;
      if (reducedMotion) {
        slot.orb.position.y = 0.56;
        slot.orb.rotation.y = 0.4;
      } else {
        slot.orb.position.y = 0.54 + Math.sin(elapsed * 2.8 + slot.phase) * 0.1;
        slot.orb.rotation.y = elapsed * 1.4 + slot.phase;
        const pulse = 1 + Math.sin(elapsed * 3.4 + slot.phase) * 0.08;
        slot.ring.scale.setScalar(pulse);
      }
    }

    for (const b of burstPool) {
      if (!b.active) continue;
      const ageSec = (nowMs - b.startedAt) / 1000;
      if (ageSec >= 1.5 || ageSec < 0) {
        b.active = false;
        b.group.visible = false;
        continue;
      }
      const norm = ageSec / 1.5;
      const scale = Math.max(0.01, (1 - norm) * 1.15);
      for (const p of b.particles) {
        p.mesh.position.set(p.vx * ageSec, p.vy * ageSec, p.vz * ageSec);
        p.mesh.scale.setScalar(scale);
      }
    }
  };

  const dispose = () => {
    for (const rec of activeProps.values()) {
      root.remove(rec.group);
      rec.customMat?.dispose();
      rec.customTex?.dispose();
    }
    activeProps.clear();
    blanketTex.dispose();
    sharedGeos.forEach((g) => g.dispose());
    sharedMats.forEach((m) => m.dispose());
    sceneRoot.remove(root);
  };

  return {
    root,
    pickupHitMeshes,
    syncPickupCooldowns,
    syncPlacedProps,
    spawnSocialBurst,
    update,
    dispose,
  };
}
