import * as THREE from 'three';
import {
  getItemSpec,
  MEOWLAND_WORLD_PICKUPS,
  type MeowlandFxKind,
  type MeowlandItemId,
  type MeowlandPlaceableId,
} from '../engine/meowlandInventoryEngine';
import {
  getGrandWorldTerrainHeight,
  MEOWLAND_CHEST_SPAWNS,
  MEOWLAND_MAINLAND_TRIAL_SHRINES,
  type Vec3Town,
} from '../engine/catTownWorld';
import { resolveAnchoredGroundY } from '../engine/catPhysicsEngine';
import {
  MEOWLAND_SCAVENGER_TRINKETS,
  type TrinketVisualShape,
} from '../engine/meowlandScavengerEngine';
import type { PlacedWorldProp } from '../types/multiplayer';
import type { MeowlandSurfaceKind } from '../audio/soundEffects';

export type SurfaceFxKind = MeowlandSurfaceKind;
export const SURFACE_FX_POOL_SIZE = 32;

export interface SurfaceFxPool {
  readonly maxParticles: number;
  spawnStep: (
    x: number,
    y: number,
    z: number,
    surface: SurfaceFxKind,
    nowMs: number,
    burstCount?: number
  ) => void;
  update: (nowMs: number, reducedMotion: boolean) => void;
  getActiveCount: () => number;
  dispose: () => void;
}

function createSoftParticleDataTexture(): THREE.DataTexture {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.min(1, Math.hypot(dx, dy));
      const alpha = Math.max(0, Math.pow(1 - dist, 1.85));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

const SURFACE_FX_COLORS: Record<SurfaceFxKind, number> = {
  sand: 0xf4d58d,
  grass: 0x6ee7b7,
  pier: 0xd9b382,
  water: 0xbae6fd,
  snow: 0xf0f9ff,
  stone: 0xcbd5e1,
};

const SURFACE_SPREAD_ANGLES = [0.25, 2.15, 4.05, 5.25, 1.15, 3.35];

/**
 * Fixed-capacity (32 quads/sprites) surface-reactive particle pool with zero per-frame
 * allocations for sand, grass, wood pier, shallow water, Frost Hearth snow, and stone.
 */
export function createSurfaceFxPool(sceneRoot: THREE.Scene): SurfaceFxPool {
  const group = new THREE.Group();
  group.name = 'MeowlandSurfaceFxPool';
  sceneRoot.add(group);

  const particleTex = createSoftParticleDataTexture();
  interface PoolSlot {
    active: boolean;
    startedAt: number;
    durationMs: number;
    baseX: number;
    baseY: number;
    baseZ: number;
    vx: number;
    vy: number;
    vz: number;
    startScale: number;
    endScale: number;
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
  }

  const slots: PoolSlot[] = [];
  for (let i = 0; i < SURFACE_FX_POOL_SIZE; i++) {
    const mat = new THREE.SpriteMaterial({
      map: particleTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    slots.push({
      active: false,
      startedAt: 0,
      durationMs: 420,
      baseX: 0,
      baseY: 0,
      baseZ: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      startScale: 0.14,
      endScale: 0.34,
      sprite,
      mat,
    });
  }

  let cursor = 0;
  let patternStep = 0;

  const spawnStep = (
    x: number,
    y: number,
    z: number,
    surface: SurfaceFxKind,
    nowMs: number,
    burstCount = 2
  ) => {
    const count = Math.max(1, Math.min(6, burstCount));
    const colorHex = SURFACE_FX_COLORS[surface] ?? 0xe2e8f0;
    const isWater = surface === 'water';
    const isSnow = surface === 'snow';
    const isGrass = surface === 'grass';

    for (let i = 0; i < count; i++) {
      const slot = slots[cursor];
      cursor = (cursor + 1) % SURFACE_FX_POOL_SIZE;
      const angle =
        SURFACE_SPREAD_ANGLES[(patternStep + i) % SURFACE_SPREAD_ANGLES.length] +
        (i % 2 === 0 ? 0.18 : -0.18);
      patternStep = (patternStep + 1) % 24;

      const lateralSpeed = isWater ? 0.95 : isSnow ? 0.72 : 0.58;
      slot.active = true;
      slot.startedAt = nowMs;
      slot.durationMs = isWater ? 460 : isSnow ? 520 : 380;
      slot.baseX = x + Math.cos(angle) * 0.14;
      slot.baseY = y + 0.06;
      slot.baseZ = z + Math.sin(angle) * 0.14;
      slot.vx = Math.cos(angle) * lateralSpeed;
      slot.vy = isWater ? 1.15 : isGrass ? 0.85 : isSnow ? 0.55 : 0.65;
      slot.vz = Math.sin(angle) * lateralSpeed;
      slot.startScale = isWater ? 0.18 : 0.14;
      slot.endScale = isWater ? 0.44 : isSnow ? 0.36 : 0.3;

      slot.mat.color.setHex(colorHex);
      slot.mat.opacity = 0.72;
      slot.sprite.position.set(slot.baseX, slot.baseY, slot.baseZ);
      slot.sprite.scale.setScalar(slot.startScale);
      slot.sprite.visible = true;
    }
  };

  const update = (nowMs: number, reducedMotion: boolean) => {
    for (let i = 0; i < SURFACE_FX_POOL_SIZE; i++) {
      const slot = slots[i];
      if (!slot.active) continue;
      if (reducedMotion) {
        slot.active = false;
        slot.sprite.visible = false;
        continue;
      }
      const ageMs = nowMs - slot.startedAt;
      if (ageMs < 0 || ageMs >= slot.durationMs) {
        slot.active = false;
        slot.sprite.visible = false;
        continue;
      }
      const t = ageMs / slot.durationMs;
      const ageSec = ageMs * 0.001;
      const invT = 1 - t;
      const arcY = slot.vy * ageSec - 1.75 * ageSec * ageSec;
      slot.sprite.position.set(
        slot.baseX + slot.vx * ageSec,
        Math.max(slot.baseY - 0.02, slot.baseY + arcY),
        slot.baseZ + slot.vz * ageSec
      );
      const scale = slot.startScale + (slot.endScale - slot.startScale) * t;
      slot.sprite.scale.setScalar(scale);
      slot.mat.opacity = 0.72 * invT * invT;
    }
  };

  const getActiveCount = () => {
    let n = 0;
    for (let i = 0; i < SURFACE_FX_POOL_SIZE; i++) {
      if (slots[i].active) n += 1;
    }
    return n;
  };

  const dispose = () => {
    for (let i = 0; i < SURFACE_FX_POOL_SIZE; i++) {
      slots[i].mat.dispose();
    }
    particleTex.dispose();
    sceneRoot.remove(group);
  };

  return {
    maxParticles: SURFACE_FX_POOL_SIZE,
    spawnStep,
    update,
    getActiveCount,
    dispose,
  };
}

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
  const canvas =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : ({ width: 512, height: 256, getContext: () => null } as unknown as HTMLCanvasElement);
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
  const canvas =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : ({ width: 256, height: 256, getContext: () => null } as unknown as HTMLCanvasElement);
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
  trinketHitMeshes: THREE.Mesh[];
  chestHitMeshes: THREE.Mesh[];
  trialHitMeshes: THREE.Mesh[];
  syncPickupCooldowns: (cooldowns: Record<string, number>, nowMs: number) => void;
  syncScavengerTrinkets: (foundIds: string[], highlightTrinketId?: string | null) => void;
  syncChests: (openedChestIds: string[]) => void;
  syncTrials: (completedTrialIds: string[]) => void;
  triggerChestOpenAnimation: (chestId: string, nowMs?: number) => void;
  syncPlacedProps: (props: PlacedWorldProp[]) => void;
  spawnSocialBurst: (pos: Vec3Town, fxKind: MeowlandFxKind, nowMs?: number) => void;
  spawnCelebrationBurst: (pos: Vec3Town, nowMs?: number) => void;
  spawnChestCoinBurst: (pos: Vec3Town, nowMs?: number) => void;
  spawnSocialExchange: (
    fromPos: Vec3Town,
    toPos: Vec3Town,
    itemId: MeowlandItemId | null,
    nowMs?: number
  ) => void;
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

  // --- 1B. City Scavenger Trinkets (Grounded + Distinct 3D Silhouettes) ---
  const trinketHitMeshes: THREE.Mesh[] = [];
  const chestHitMeshes: THREE.Mesh[] = [];
  const trinketHitGeo = trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 1.35, 12));
  const trinketHaloGeo = trackGeo(new THREE.RingGeometry(0.32, 0.44, 24));
  const trinketHighlightGeo = trackGeo(new THREE.RingGeometry(0.5, 0.62, 24));
  const trinketSparkGeo = trackGeo(new THREE.OctahedronGeometry(0.065, 0));

  const coinDiscGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18));
  const croissantArcGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.065, 10, 16, Math.PI * 1.25));
  const whistleBodyGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 12));
  const whistleCapGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
  const stampBaseGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.06, 0.32));
  const stampCapGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.04, 0.24));
  const keyBowGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.032, 10, 16));
  const keyShaftGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 10));
  const keyToothGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.05, 0.03));
  const bookmarkCardGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.32, 0.04));
  const shellConeGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.3, 12));
  const shellRidgeGeo = trackGeo(new THREE.TorusGeometry(0.1, 0.032, 8, 16));
  const bellBodyGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.26, 16, 1, true));
  const bellClapperGeo = trackGeo(new THREE.SphereGeometry(0.055, 10, 8));
  const pineLayerGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.16, 10));
  const astrolabeOuterGeo = trackGeo(new THREE.TorusGeometry(0.21, 0.026, 10, 20));
  const astrolabeInnerGeo = trackGeo(new THREE.TorusGeometry(0.13, 0.022, 10, 18));

  const highlightRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const creamTrinketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
  const darkTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));

  const createTrinketSculpture = (
    shape: TrinketVisualShape,
    mat: THREE.MeshStandardMaterial
  ): THREE.Group => {
    const g = new THREE.Group();
    if (shape === 'coin') {
      const disc = new THREE.Mesh(coinDiscGeo, mat);
      disc.rotation.x = Math.PI / 2;
      disc.castShadow = true;
      const star = new THREE.Mesh(trinketSparkGeo, creamTrinketMat);
      star.position.z = 0.035;
      g.add(disc, star);
    } else if (shape === 'croissant') {
      const arc = new THREE.Mesh(croissantArcGeo, mat);
      arc.rotation.x = Math.PI * 0.42;
      arc.castShadow = true;
      g.add(arc);
    } else if (shape === 'whistle') {
      const body = new THREE.Mesh(whistleBodyGeo, mat);
      body.rotation.z = 0.35;
      body.castShadow = true;
      const cap = new THREE.Mesh(whistleCapGeo, creamTrinketMat);
      cap.position.set(-0.04, 0.1, 0);
      g.add(body, cap);
    } else if (shape === 'stamp') {
      const card = new THREE.Mesh(stampBaseGeo, creamTrinketMat);
      card.rotation.x = -0.35;
      card.castShadow = true;
      const crest = new THREE.Mesh(stampCapGeo, mat);
      crest.rotation.x = -0.35;
      crest.position.set(0, 0.02, 0.025);
      g.add(card, crest);
    } else if (shape === 'key') {
      const bow = new THREE.Mesh(keyBowGeo, mat);
      bow.position.set(0, 0.12, 0);
      bow.castShadow = true;
      const shaft = new THREE.Mesh(keyShaftGeo, mat);
      shaft.position.set(0, -0.06, 0);
      shaft.castShadow = true;
      const tooth = new THREE.Mesh(keyToothGeo, mat);
      tooth.position.set(0.05, -0.15, 0);
      g.add(bow, shaft, tooth);
    } else if (shape === 'bookmark') {
      const card = new THREE.Mesh(bookmarkCardGeo, mat);
      card.castShadow = true;
      const tassel = new THREE.Mesh(trinketSparkGeo, creamTrinketMat);
      tassel.position.set(0, 0.2, 0);
      g.add(card, tassel);
    } else if (shape === 'shell') {
      const cone = new THREE.Mesh(shellConeGeo, mat);
      cone.rotation.x = 0.4;
      cone.castShadow = true;
      const ridge = new THREE.Mesh(shellRidgeGeo, creamTrinketMat);
      ridge.rotation.x = Math.PI / 2 + 0.4;
      ridge.position.set(0, -0.04, 0.01);
      g.add(cone, ridge);
    } else if (shape === 'bell') {
      const bell = new THREE.Mesh(bellBodyGeo, mat);
      bell.castShadow = true;
      const clapper = new THREE.Mesh(bellClapperGeo, creamTrinketMat);
      clapper.position.set(0, -0.12, 0);
      g.add(bell, clapper);
    } else if (shape === 'pinecone') {
      const l1 = new THREE.Mesh(pineLayerGeo, mat);
      l1.position.y = -0.08;
      l1.castShadow = true;
      const l2 = new THREE.Mesh(pineLayerGeo, mat);
      l2.scale.setScalar(0.84);
      l2.position.y = 0.03;
      const l3 = new THREE.Mesh(pineLayerGeo, creamTrinketMat);
      l3.scale.setScalar(0.62);
      l3.position.y = 0.13;
      g.add(l1, l2, l3);
    } else {
      // astrolabe
      const outer = new THREE.Mesh(astrolabeOuterGeo, mat);
      outer.castShadow = true;
      const inner = new THREE.Mesh(astrolabeInnerGeo, creamTrinketMat);
      inner.rotation.y = Math.PI / 3;
      const core = new THREE.Mesh(trinketSparkGeo, darkTrimMat);
      g.add(outer, inner, core);
    }
    return g;
  };

  const trinketSlots = MEOWLAND_SCAVENGER_TRINKETS.map((trinket, index) => {
    const holder = new THREE.Group();
    holder.position.set(trinket.pos.x, trinket.pos.y, trinket.pos.z);

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: trinket.accentHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const halo = new THREE.Mesh(trinketHaloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.035;

    const highlightRing = new THREE.Mesh(trinketHighlightGeo, highlightRingMat);
    highlightRing.rotation.x = -Math.PI / 2;
    highlightRing.position.y = 0.04;
    highlightRing.visible = false;

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: trinket.accentHex,
        emissive: trinket.accentHex,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.24,
      })
    );
    const visual = createTrinketSculpture(trinket.shape, bodyMat);
    visual.position.y = 0.56;

    const hitMesh = new THREE.Mesh(trinketHitGeo, pickupHitMat);
    hitMesh.position.y = 0.65;
    hitMesh.userData.trinketId = trinket.id;
    trinketHitMeshes.push(hitMesh);

    holder.add(halo, highlightRing, visual, hitMesh);
    root.add(holder);

    return {
      id: trinket.id,
      holder,
      visual,
      halo,
      highlightRing,
      phase: index * 0.85,
      available: true,
      highlighted: false,
    };
  });

  const syncScavengerTrinkets = (foundIds: string[], highlightTrinketId?: string | null) => {
    const foundSet = new Set(foundIds);
    for (const slot of trinketSlots) {
      const available = !foundSet.has(slot.id);
      slot.available = available;
      slot.highlighted = available && highlightTrinketId === slot.id;
      slot.holder.visible = available;
      slot.highlightRing.visible = slot.highlighted;
    }
  };

  // --- 1c. Grounded 3D Interactive Treasure Chests (common & rare tiers) ---
  const chestBaseGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.36, 0.56));
  const chestTrimHGeo = trackGeo(new THREE.BoxGeometry(0.79, 0.055, 0.59));
  const chestStrapGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.37, 0.58));
  const chestLidArchGeo = trackGeo(
    new THREE.CylinderGeometry(0.28, 0.28, 0.76, 16, 1, false, 0, Math.PI)
  );
  const chestLidBandGeo = trackGeo(
    new THREE.CylinderGeometry(0.292, 0.292, 0.065, 16, 1, false, 0, Math.PI)
  );
  const chestClaspGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.05));
  const chestHaloGeo = trackGeo(new THREE.RingGeometry(0.56, 0.72, 28));
  const chestSparkGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
  const chestHitGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 12));

  const chestWoodCommonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb98252, roughness: 0.62, metalness: 0.06 })
  );
  const chestWoodRareMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.42, metalness: 0.16 })
  );
  const chestTrimBrassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.28, metalness: 0.55 })
  );
  const chestTrimSkyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.24, metalness: 0.42 })
  );
  const chestInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.28,
      roughness: 0.5,
    })
  );
  const chestAuraCommonMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const chestAuraRareMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    })
  );

  interface ChestSlot {
    id: string;
    worldPos: Vec3Town;
    opened: boolean;
    openingStartedAt: number | null;
    lidPivot: THREE.Group;
    auraRing: THREE.Mesh;
    sparkOrb: THREE.Mesh;
    phase: number;
  }

  const chestSlots: ChestSlot[] = MEOWLAND_CHEST_SPAWNS.map((spawn, idx) => {
    const groundY = resolveAnchoredGroundY(
      spawn.pos.x,
      spawn.pos.z,
      getGrandWorldTerrainHeight
    );
    const holder = new THREE.Group();
    holder.position.set(spawn.pos.x, groundY, spawn.pos.z);
    holder.rotation.y = spawn.yaw;

    const isRare = spawn.kind === 'rare';
    const bodyMat = isRare ? chestWoodRareMat : chestWoodCommonMat;
    const trimMat = isRare ? chestTrimSkyMat : chestTrimBrassMat;
    const auraMat = isRare ? chestAuraRareMat : chestAuraCommonMat;

    const base = new THREE.Mesh(chestBaseGeo, bodyMat);
    base.position.y = 0.18;
    base.castShadow = true;
    base.receiveShadow = true;

    const rim = new THREE.Mesh(chestTrimHGeo, trimMat);
    rim.position.y = 0.345;
    rim.castShadow = true;

    const strapL = new THREE.Mesh(chestStrapGeo, trimMat);
    strapL.position.set(-0.24, 0.185, 0);
    const strapR = new THREE.Mesh(chestStrapGeo, trimMat);
    strapR.position.set(0.24, 0.185, 0);

    const clasp = new THREE.Mesh(chestClaspGeo, chestTrimBrassMat);
    clasp.position.set(0, 0.31, 0.295);

    const glowFill = new THREE.Mesh(chestTrimHGeo, chestInteriorMat);
    glowFill.scale.set(0.84, 0.4, 0.78);
    glowFill.position.y = 0.35;

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.36, -0.28);

    const lidBody = new THREE.Mesh(chestLidArchGeo, bodyMat);
    lidBody.rotation.z = Math.PI / 2;
    lidBody.rotation.y = Math.PI / 2;
    lidBody.position.set(0, 0, 0.28);
    lidBody.castShadow = true;

    const lidBandL = new THREE.Mesh(chestLidBandGeo, trimMat);
    lidBandL.rotation.z = Math.PI / 2;
    lidBandL.rotation.y = Math.PI / 2;
    lidBandL.position.set(-0.24, 0, 0.28);

    const lidBandR = new THREE.Mesh(chestLidBandGeo, trimMat);
    lidBandR.rotation.z = Math.PI / 2;
    lidBandR.rotation.y = Math.PI / 2;
    lidBandR.position.set(0.24, 0, 0.28);

    lidPivot.add(lidBody, lidBandL, lidBandR);

    const auraRing = new THREE.Mesh(chestHaloGeo, auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.032;

    const sparkOrb = new THREE.Mesh(chestSparkGeo, isRare ? chestTrimSkyMat : chestTrimBrassMat);
    sparkOrb.position.set(0, 0.88, 0);

    const hitMesh = new THREE.Mesh(chestHitGeo, pickupHitMat);
    hitMesh.position.y = 0.48;
    hitMesh.userData.chestId = spawn.id;
    chestHitMeshes.push(hitMesh);

    holder.add(base, rim, strapL, strapR, clasp, glowFill, lidPivot, auraRing, sparkOrb, hitMesh);
    root.add(holder);

    return {
      id: spawn.id,
      worldPos: { x: spawn.pos.x, y: groundY, z: spawn.pos.z },
      opened: false,
      openingStartedAt: null,
      lidPivot,
      auraRing,
      sparkOrb,
      phase: idx * 0.9,
    };
  });

  const syncChests = (openedChestIds: string[]) => {
    const openedSet = new Set(openedChestIds);
    for (const slot of chestSlots) {
      const isOpened = openedSet.has(slot.id);
      if (isOpened && !slot.opened) {
        slot.opened = true;
        if (slot.openingStartedAt === null) {
          slot.lidPivot.rotation.x = -Math.PI * 0.62;
        }
      } else if (!isOpened && slot.opened) {
        slot.opened = false;
        slot.openingStartedAt = null;
        slot.lidPivot.rotation.x = 0;
      }
      slot.auraRing.visible = !slot.opened;
      slot.sparkOrb.visible = !slot.opened;
    }
  };

  let triggerChestCoinBurstRef: ((pos: Vec3Town, nowMs?: number) => void) | null = null;
  const triggerChestOpenAnimation = (chestId: string, nowMs: number = performance.now()) => {
    const slot = chestSlots.find((c) => c.id === chestId);
    if (!slot) return;
    slot.opened = true;
    slot.openingStartedAt = nowMs;
    slot.auraRing.visible = false;
    slot.sparkOrb.visible = false;
    triggerChestCoinBurstRef?.(slot.worldPos, nowMs);
  };

  // --- 1d. Grounded 3D Mainland Sanctuary Trial Shrines ---
  const trialHitMeshes: THREE.Mesh[] = [];
  const shrinePlinthGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.84, 0.62, 8));
  const shrineStepGeo = trackGeo(new THREE.CylinderGeometry(0.88, 0.96, 0.16, 8));
  const shrineHaloGeo = trackGeo(new THREE.RingGeometry(0.95, 1.24, 28));
  const shrineCrystalGeo = trackGeo(new THREE.OctahedronGeometry(0.36, 0));
  const shrineRingGeo = trackGeo(new THREE.TorusGeometry(0.56, 0.04, 8, 24));
  const shrineHitGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.5, 12));
  const shrineStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 })
  );
  const shrineClearedColorHex = 0xfbbf24;

  interface TrialShrineSlot {
    id: string;
    accentHex: string;
    cleared: boolean;
    crystal: THREE.Mesh;
    crystalMat: THREE.MeshStandardMaterial;
    orbitRing: THREE.Mesh;
    haloRing: THREE.Mesh;
    haloMat: THREE.MeshBasicMaterial;
    phase: number;
  }

  const trialShrineSlots: TrialShrineSlot[] = MEOWLAND_MAINLAND_TRIAL_SHRINES.map((shrine, idx) => {
    const groundY = resolveAnchoredGroundY(
      shrine.pos.x,
      shrine.pos.z,
      getGrandWorldTerrainHeight
    );
    const holder = new THREE.Group();
    holder.position.set(shrine.pos.x, groundY - 0.1, shrine.pos.z);

    const step = new THREE.Mesh(shrineStepGeo, shrineStoneMat);
    step.position.y = 0.08;
    step.receiveShadow = true;

    const plinth = new THREE.Mesh(shrinePlinthGeo, shrineStoneMat);
    plinth.position.y = 0.45;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const crystalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: shrine.accentHex,
        emissive: shrine.accentHex,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    const crystal = new THREE.Mesh(shrineCrystalGeo, crystalMat);
    crystal.position.y = 1.48;
    crystal.castShadow = true;

    const orbitRing = new THREE.Mesh(shrineRingGeo, crystalMat);
    orbitRing.position.y = 1.48;
    orbitRing.rotation.x = Math.PI * 0.35;

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: shrine.accentHex,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    const haloRing = new THREE.Mesh(shrineHaloGeo, haloMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.14;

    const hitMesh = new THREE.Mesh(shrineHitGeo, pickupHitMat);
    hitMesh.position.y = 1.25;
    hitMesh.userData.trialId = shrine.id;
    trialHitMeshes.push(hitMesh);

    holder.add(step, plinth, crystal, orbitRing, haloRing, hitMesh);
    root.add(holder);

    return {
      id: shrine.id,
      accentHex: shrine.accentHex,
      cleared: false,
      crystal,
      crystalMat,
      orbitRing,
      haloRing,
      haloMat,
      phase: idx * 1.3,
    };
  });

  const syncTrials = (completedTrialIds: string[]) => {
    const doneSet = new Set(completedTrialIds);
    for (const slot of trialShrineSlots) {
      const cleared = doneSet.has(slot.id);
      if (cleared === slot.cleared) continue;
      slot.cleared = cleared;
      if (cleared) {
        slot.crystalMat.color.setHex(shrineClearedColorHex);
        slot.crystalMat.emissive.setHex(shrineClearedColorHex);
        slot.crystalMat.emissiveIntensity = 1.05;
        slot.haloMat.color.setHex(shrineClearedColorHex);
        slot.haloMat.opacity = 0.85;
      } else {
        slot.crystalMat.color.set(slot.accentHex);
        slot.crystalMat.emissive.set(slot.accentHex);
        slot.crystalMat.emissiveIntensity = 0.65;
        slot.haloMat.color.set(slot.accentHex);
        slot.haloMat.opacity = 0.55;
      }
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

  const celebrationMats: THREE.MeshBasicMaterial[] = [
    burstMats.sparkles,
    burstMats.notes,
    burstMats.hearts,
    burstMats.camera,
  ];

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

  const spawnCelebrationBurst = (
    pos: Vec3Town,
    nowMs: number = performance.now()
  ) => {
    for (let wave = 0; wave < 2; wave++) {
      const slot = burstPool[burstCursor % BURST_POOL_SIZE];
      burstCursor = (burstCursor + 1) % BURST_POOL_SIZE;
      slot.active = true;
      slot.startedAt = nowMs - wave * 120;
      slot.group.visible = true;
      slot.group.position.set(pos.x, pos.y + 0.85 + wave * 0.35, pos.z);
      slot.particles.forEach((p, idx) => {
        p.mesh.material = celebrationMats[(idx + wave) % celebrationMats.length];
        p.mesh.position.set(0, 0, 0);
        p.mesh.scale.setScalar(1.25);
      });
    }
  };

  // --- 3b. Pooled Golden Chest Particle Burst + Floating Spinning Coins ---
  const chestCoinGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.036, 18));
  const chestCoinRimGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.018, 6, 18));
  const chestCoinSparkTex = createSoftParticleDataTexture();
  const chestCoinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.85,
      transparent: true,
      opacity: 1,
    })
  );
  const chestSparkPalette = [0xfef08a, 0xfbbf24, 0xfde68a, 0xffffff, 0xf59e0b];

  interface ChestCoinItem {
    group: THREE.Group;
    vx: number;
    vy: number;
    vz: number;
    spinY: number;
    spinZ: number;
    delaySec: number;
    floatPhase: number;
  }
  interface ChestSparkItem {
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    vx: number;
    vy: number;
    vz: number;
    startScale: number;
    endScale: number;
  }
  interface ChestCoinBurstSlot {
    active: boolean;
    startedAt: number;
    durationSec: number;
    group: THREE.Group;
    coins: ChestCoinItem[];
    sparks: ChestSparkItem[];
    coinMat: THREE.MeshStandardMaterial;
  }

  const COIN_BURST_POOL_SIZE = 3;
  const COIN_COUNT_PER_BURST = 7;
  const SPARK_COUNT_PER_BURST = 10;
  const chestCoinBurstPool: ChestCoinBurstSlot[] = Array.from(
    { length: COIN_BURST_POOL_SIZE },
    () => {
      const group = new THREE.Group();
      group.visible = false;
      // Dedicated per-slot coin material so concurrent chest bursts fade independently
      const slotCoinMat = trackMat(chestCoinMat.clone());

      const coins: ChestCoinItem[] = Array.from({ length: COIN_COUNT_PER_BURST }, (_, idx) => {
        const angle = (idx / COIN_COUNT_PER_BURST) * Math.PI * 2 + 0.22;
        const speed = idx === 0 ? 0.14 : 0.62 + (idx % 3) * 0.2;
        const coinGroup = new THREE.Group();
        const disc = new THREE.Mesh(chestCoinGeo, slotCoinMat);
        disc.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(chestCoinRimGeo, slotCoinMat);
        coinGroup.add(disc, rim);
        group.add(coinGroup);
        return {
          group: coinGroup,
          vx: Math.cos(angle) * speed,
          vy: idx === 0 ? 2.55 : 1.75 + (idx % 3) * 0.32,
          vz: Math.sin(angle) * speed,
          spinY: 6.2 + (idx % 3) * 1.4,
          spinZ: (idx % 2 === 0 ? 1 : -1) * 1.25,
          delaySec: idx * 0.045,
          floatPhase: idx * 1.15,
        };
      });

      const sparks: ChestSparkItem[] = Array.from({ length: SPARK_COUNT_PER_BURST }, (_, idx) => {
        const angle = (idx / SPARK_COUNT_PER_BURST) * Math.PI * 2;
        const speed = 0.85 + (idx % 4) * 0.24;
        const sMat = trackMat(
          new THREE.SpriteMaterial({
            map: chestCoinSparkTex,
            color: chestSparkPalette[idx % chestSparkPalette.length],
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        const sprite = new THREE.Sprite(sMat);
        sprite.visible = false;
        group.add(sprite);
        return {
          sprite,
          mat: sMat,
          vx: Math.cos(angle) * speed,
          vy: 1.2 + (idx % 3) * 0.42,
          vz: Math.sin(angle) * speed,
          startScale: 0.22 + (idx % 2) * 0.09,
          endScale: 0.56 + (idx % 3) * 0.14,
        };
      });

      root.add(group);
      return {
        active: false,
        startedAt: 0,
        durationSec: 1.65,
        group,
        coins,
        sparks,
        coinMat: slotCoinMat,
      };
    }
  );
  let chestCoinBurstCursor = 0;

  const spawnChestCoinBurst = (pos: Vec3Town, nowMs: number = performance.now()) => {
    const slot = chestCoinBurstPool[chestCoinBurstCursor % COIN_BURST_POOL_SIZE];
    chestCoinBurstCursor = (chestCoinBurstCursor + 1) % COIN_BURST_POOL_SIZE;
    slot.active = true;
    slot.startedAt = nowMs;
    slot.group.visible = true;
    slot.group.position.set(pos.x, pos.y + 0.44, pos.z);
    slot.coinMat.opacity = 1;
    for (let i = 0; i < slot.coins.length; i++) {
      const c = slot.coins[i];
      c.group.visible = true;
      c.group.position.set(0, 0, 0);
      c.group.rotation.set(0, i * 0.6, 0);
      c.group.scale.setScalar(0.01);
    }
    for (let i = 0; i < slot.sparks.length; i++) {
      const sp = slot.sparks[i];
      sp.sprite.visible = true;
      sp.sprite.position.set(0, 0.06, 0);
      sp.sprite.scale.setScalar(sp.startScale);
      sp.mat.opacity = 0.95;
    }
  };
  triggerChestCoinBurstRef = spawnChestCoinBurst;

  // --- 4. Pooled 3D Item Exchange FX (arc prop / brush sweep / camera flash) ---
  const exchangeOrbGeo = trackGeo(new THREE.SphereGeometry(0.14, 14, 12));
  const exchangeBoxGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.2, 0.22));
  const exchangeCupGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.065, 0.14, 12));
  const exchangeFlashGeo = trackGeo(new THREE.RingGeometry(0.15, 0.42, 20));
  const exchangeFlashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const exchangeItemMats: Record<string, THREE.MeshStandardMaterial> = {
    'soft-brush': trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.4 })),
    'fish-treat': trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })),
    'yarn-ball': trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 })),
    'espresso-cup': trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 })),
    'snapshot-camera': trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })),
    magnifier: trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 })),
    'ribbon-gift': trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 })),
    greeting: trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 })),
  };

  interface ExchangeSlot {
    active: boolean;
    startedAt: number;
    durationMs: number;
    itemId: MeowlandItemId | null;
    fromX: number;
    fromY: number;
    fromZ: number;
    toX: number;
    toY: number;
    toZ: number;
    tokenMesh: THREE.Mesh;
    flashMesh: THREE.Mesh;
  }

  const EXCHANGE_POOL_SIZE = 4;
  const exchangePool: ExchangeSlot[] = Array.from({ length: EXCHANGE_POOL_SIZE }, () => {
    const tokenMesh = new THREE.Mesh(exchangeOrbGeo, exchangeItemMats.greeting);
    tokenMesh.visible = false;
    tokenMesh.castShadow = true;
    const flashMesh = new THREE.Mesh(exchangeFlashGeo, exchangeFlashMat);
    flashMesh.visible = false;
    root.add(tokenMesh, flashMesh);
    return {
      active: false,
      startedAt: 0,
      durationMs: 1100,
      itemId: null,
      fromX: 0,
      fromY: 0,
      fromZ: 0,
      toX: 0,
      toY: 0,
      toZ: 0,
      tokenMesh,
      flashMesh,
    };
  });
  let exchangeCursor = 0;

  const spawnSocialExchange = (
    fromPos: Vec3Town,
    toPos: Vec3Town,
    itemId: MeowlandItemId | null,
    nowMs: number = performance.now()
  ) => {
    const slot = exchangePool[exchangeCursor % EXCHANGE_POOL_SIZE];
    exchangeCursor = (exchangeCursor + 1) % EXCHANGE_POOL_SIZE;
    slot.active = true;
    slot.startedAt = nowMs;
    slot.itemId = itemId;
    slot.durationMs = itemId === 'yarn-ball' ? 1200 : itemId === 'snapshot-camera' ? 950 : 1050;
    slot.fromX = fromPos.x;
    slot.fromY = fromPos.y + 0.86;
    slot.fromZ = fromPos.z;
    slot.toX = toPos.x;
    slot.toY = toPos.y + 0.86;
    slot.toZ = toPos.z;

    slot.tokenMesh.geometry =
      itemId === 'ribbon-gift'
        ? exchangeBoxGeo
        : itemId === 'espresso-cup'
          ? exchangeCupGeo
          : exchangeOrbGeo;
    slot.tokenMesh.material = exchangeItemMats[itemId ?? 'greeting'] ?? exchangeItemMats.greeting;
    slot.tokenMesh.visible = itemId !== 'snapshot-camera';
    slot.tokenMesh.position.set(slot.fromX, slot.fromY, slot.fromZ);
    slot.tokenMesh.scale.setScalar(1);
    slot.flashMesh.visible = itemId === 'snapshot-camera';
    slot.flashMesh.position.set(fromPos.x, fromPos.y + 1.05, fromPos.z);
    slot.flashMesh.scale.setScalar(0.3);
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

    for (const slot of trinketSlots) {
      if (!slot.available) continue;
      if (reducedMotion) {
        slot.visual.position.y = 0.54;
        slot.visual.rotation.y = 0.45;
        slot.highlightRing.scale.setScalar(1);
      } else {
        slot.visual.position.y = 0.52 + Math.sin(elapsed * 2.5 + slot.phase) * 0.09;
        slot.visual.rotation.y = elapsed * 1.55 + slot.phase;
        const haloPulse = 1 + Math.sin(elapsed * 3.1 + slot.phase) * 0.07;
        slot.halo.scale.setScalar(haloPulse);
        if (slot.highlighted) {
          slot.highlightRing.scale.setScalar(1.04 + Math.sin(elapsed * 4.4) * 0.12);
        }
      }
    }

    for (const slot of trialShrineSlots) {
      if (reducedMotion) {
        slot.crystal.position.y = 1.48;
        slot.crystal.rotation.y = 0.4;
        slot.orbitRing.rotation.z = 0.2;
        slot.haloRing.scale.setScalar(1);
      } else {
        slot.crystal.position.y = 1.48 + Math.sin(elapsed * 2.2 + slot.phase) * 0.1;
        slot.crystal.rotation.y = elapsed * (slot.cleared ? 1.5 : 0.75) + slot.phase;
        slot.orbitRing.rotation.z = elapsed * 0.9 + slot.phase;
        slot.orbitRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.1 + slot.phase) * 0.2;
        const hp = slot.cleared
          ? 1.08 + Math.sin(elapsed * 2.8 + slot.phase) * 0.08
          : 1.0 + Math.sin(elapsed * 2.2 + slot.phase) * 0.06;
        slot.haloRing.scale.setScalar(hp);
      }
    }

    for (const slot of chestSlots) {
      if (!slot.opened) {
        if (reducedMotion) {
          slot.sparkOrb.position.y = 0.88;
          slot.auraRing.scale.setScalar(1);
        } else {
          slot.sparkOrb.position.y = 0.86 + Math.sin(elapsed * 2.6 + slot.phase) * 0.08;
          slot.sparkOrb.rotation.y = elapsed * 1.6 + slot.phase;
          slot.auraRing.scale.setScalar(1 + Math.sin(elapsed * 3.0 + slot.phase) * 0.08);
        }
      } else if (slot.openingStartedAt !== null) {
        if (reducedMotion) {
          slot.lidPivot.rotation.x = -Math.PI * 0.62;
          slot.openingStartedAt = null;
        } else {
          const openT = Math.min(1, Math.max(0, (nowMs - slot.openingStartedAt) / 580));
          const inv = openT - 1;
          const eased = 1 + 2.1 * inv * inv * inv + 1.1 * inv * inv;
          slot.lidPivot.rotation.x = -Math.PI * 0.62 * Math.max(0, Math.min(1.08, eased));
          if (openT >= 1) {
            slot.lidPivot.rotation.x = -Math.PI * 0.62;
            slot.openingStartedAt = null;
          }
        }
      }
    }

    for (const b of burstPool) {
      if (!b.active) continue;
      if (reducedMotion) {
        b.active = false;
        b.group.visible = false;
        continue;
      }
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

    for (const cb of chestCoinBurstPool) {
      if (!cb.active) continue;
      if (reducedMotion) {
        cb.active = false;
        cb.group.visible = false;
        continue;
      }
      const ageSec = (nowMs - cb.startedAt) / 1000;
      if (ageSec < 0 || ageSec >= cb.durationSec) {
        cb.active = false;
        cb.group.visible = false;
        continue;
      }
      const norm = ageSec / cb.durationSec;
      const fadeOut = norm > 0.68 ? Math.max(0, (1 - norm) / 0.32) : 1;
      cb.coinMat.opacity = fadeOut;

      for (let i = 0; i < cb.coins.length; i++) {
        const c = cb.coins[i];
        const localAge = ageSec - c.delaySec;
        if (localAge <= 0) {
          c.group.visible = false;
          continue;
        }
        c.group.visible = true;
        const localNorm = Math.min(1, localAge / Math.max(0.4, cb.durationSec - c.delaySec));
        const drag = 1 - localNorm * 0.42;
        const x = c.vx * localAge * drag;
        const z = c.vz * localAge * drag;
        const y = c.vy * localAge - 0.92 * localAge * localAge + Math.sin(localAge * 4.2 + c.floatPhase) * 0.04;
        c.group.position.set(x, Math.max(0.02, y), z);
        c.group.rotation.y = localAge * c.spinY + c.floatPhase;
        c.group.rotation.z = Math.sin(localAge * 3.8 + c.floatPhase) * 0.25 * c.spinZ;
        const popScale =
          localNorm < 0.14
            ? 0.2 + (localNorm / 0.14) * 0.95
            : localNorm > 0.78
              ? Math.max(0.01, ((1 - localNorm) / 0.22) * 1.1)
              : 1.05;
        c.group.scale.setScalar(popScale);
      }

      for (let i = 0; i < cb.sparks.length; i++) {
        const sp = cb.sparks[i];
        const spNorm = Math.min(1, ageSec / 1.05);
        if (spNorm >= 1) {
          sp.sprite.visible = false;
          continue;
        }
        sp.sprite.visible = true;
        const ease = 1 - (1 - spNorm) * (1 - spNorm);
        sp.sprite.position.set(
          sp.vx * ease * 0.95,
          sp.vy * ease * 0.95 - 0.35 * spNorm * spNorm,
          sp.vz * ease * 0.95
        );
        sp.sprite.scale.setScalar(sp.startScale + (sp.endScale - sp.startScale) * spNorm);
        sp.mat.opacity = 0.95 * (1 - spNorm) * (1 - spNorm);
      }
    }

    for (const ex of exchangePool) {
      if (!ex.active) continue;
      if (reducedMotion) {
        ex.active = false;
        ex.tokenMesh.visible = false;
        ex.flashMesh.visible = false;
        continue;
      }
      const age = nowMs - ex.startedAt;
      if (age < 0 || age >= ex.durationMs) {
        ex.active = false;
        ex.tokenMesh.visible = false;
        ex.flashMesh.visible = false;
        continue;
      }
      const t = age / ex.durationMs;
      if (ex.itemId === 'snapshot-camera') {
        const flashWindow = t >= 0.25 && t <= 0.65;
        ex.flashMesh.visible = flashWindow;
        if (flashWindow) {
          const ft = (t - 0.25) / 0.4;
          const dx = ex.toX - ex.fromX;
          const dz = ex.toZ - ex.fromZ;
          ex.flashMesh.position.set(
            ex.fromX + dx * 0.3,
            ex.fromY + 0.18,
            ex.fromZ + dz * 0.3
          );
          ex.flashMesh.rotation.y = Math.atan2(dx, dz);
          ex.flashMesh.scale.setScalar(0.5 + ft * 1.65);
        }
      } else {
        const arcHeight = ex.itemId === 'yarn-ball' ? 0.88 : 0.36;
        const x = THREE.MathUtils.lerp(ex.fromX, ex.toX, t);
        const z = THREE.MathUtils.lerp(ex.fromZ, ex.toZ, t);
        const y = THREE.MathUtils.lerp(ex.fromY, ex.toY, t) + Math.sin(t * Math.PI) * arcHeight;
        ex.tokenMesh.visible = true;
        ex.tokenMesh.position.set(x, y, z);
        ex.tokenMesh.rotation.y = elapsed * 5.2;
        ex.tokenMesh.rotation.x = ex.itemId === 'yarn-ball' ? elapsed * 6.5 : 0;
        const popScale = t > 0.85 ? Math.max(0.05, (1 - t) / 0.15) : 1;
        ex.tokenMesh.scale.setScalar(popScale);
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
    chestCoinSparkTex.dispose();
    sharedGeos.forEach((g) => g.dispose());
    sharedMats.forEach((m) => m.dispose());
    sceneRoot.remove(root);
  };

  return {
    root,
    pickupHitMeshes,
    trinketHitMeshes,
    chestHitMeshes,
    trialHitMeshes,
    syncPickupCooldowns,
    syncScavengerTrinkets,
    syncChests,
    syncTrials,
    triggerChestOpenAnimation,
    syncPlacedProps,
    spawnSocialBurst,
    spawnCelebrationBurst,
    spawnChestCoinBurst,
    spawnSocialExchange,
    update,
    dispose,
  };
}
