import * as THREE from 'three';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, type CatRig } from './catModel';
import {
  createRoomEnvironmentTexture,
  createSafeWebGLRenderer,
  probeWebGLCapability,
} from './webglLifecycle';

/**
 * Catenglish "Chest Cat" invite hero loop.
 * A canonical 3D cat holds a treasure chest in both paws and cycles through four beats:
 *   1. open     the lid swings open, glowing inside and coins stream upward
 *   2. toss     coins are scattered in every direction (left, right, over the head, toward the viewer)
 *   3. triumph  the cat hops, squashes and stretches and raises the chest above its head
 *   4. settle   the chest comes back down and the lid closes with a gentle bounce
 * All motion is a pure function of elapsed seconds, so it is deterministic and testable.
 * Rendering uses one shared GPU scene for the single on-screen hero, pauses off-screen,
 * on hidden tabs, for reduced motion / static mode (golden celebratory frame), and
 * falls back to a static CSS frame when WebGL is unavailable.
 */

export const CHEST_CAT_CYCLE_SEC = 6.4;

export type ChestCatPhase = 'open' | 'toss' | 'triumph' | 'settle';

export interface ChestCatPose {
  phase: ChestCatPhase;
  /** 0..1 progress inside the current phase. */
  phaseT: number;
  /** 0..1 overall cycle position. */
  cycleT: number;
  /** Chest lid opening angle in radians (0 = fully closed). */
  lidAngle: number;
  /** Chest lift above the cat's nose in world units. */
  chestLift: number;
  /** Extra chest tilt around Z (radians): left/right raise while lifting overhead. */
  chestRoll: number;
  /** Body vertical offset (jump). */
  hopY: number;
  /** Squash and stretch factor (1 = neutral). */
  squash: number;
  /** Head nod offset (radians). */
  headTilt: number;
  /** Cat tail wag amplitude (radians). */
  tailWag: number;
  /** Ear perk amplitude (radians). */
  earPerk: number;
  /** Arm target blend 0..1 where 0 = paws at the chest handles, 1 = arms fully raised overhead. */
  armsUp: number;
  /** Eye scale Y (1 = open, 0.25 = happy squint). */
  eyeOpen: number;
  /** 0..1 glow inside the open chest. */
  chestGlow: number;
  /** Coin visibility and spread 0..1. */
  coinSpread: number;
  /** 0..1 sparkle strength around the open chest. */
  sparkle: number;
}

export interface ChestCoinState {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spin: number;
  visible: boolean;
  scale: number;
}

export interface ChestCatScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rig: CatRig;
  /** Parent node holding the chest; position/rotation animated by the pose. */
  chestPivot: THREE.Group;
  chestLid: THREE.Group;
  chestGlowMesh: THREE.Mesh;
  chestGlowLight: THREE.PointLight;
  coins: THREE.Mesh[];
  coinMaterials: THREE.MeshStandardMaterial[];
  sparkles: THREE.Mesh[];
  sparkleMaterial: THREE.MeshBasicMaterial;
  /** Resting position of the chest pivot (chest held in front of the cat's belly). */
  restPosition: THREE.Vector3;
  /** Arm-local rest pose values captured for blending toward overhead. */
  baseLeftArmMeshZ: number;
  baseRightArmMeshZ: number;
  baseLeftArmMeshX: number;
  baseRightArmMeshX: number;
  dispose: () => void;
}

/** Small deterministic hash in [0, 1) for coin directions and spin phases. */
function hash01(i: number, salt: number): number {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function evaluateChestCatPose(elapsedSec: number): ChestCatPose {
  const t = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const cycleT = (((t % CHEST_CAT_CYCLE_SEC) + CHEST_CAT_CYCLE_SEC) % CHEST_CAT_CYCLE_SEC) / CHEST_CAT_CYCLE_SEC;

  // Phase boundaries (fraction of the cycle).
  const OPEN_END = 0.2;
  const TOSS_END = 0.46;
  const TRIUMPH_END = 0.78;

  let phase: ChestCatPhase;
  let phaseT: number;
  if (cycleT < OPEN_END) {
    phase = 'open';
    phaseT = cycleT / OPEN_END;
  } else if (cycleT < TOSS_END) {
    phase = 'toss';
    phaseT = (cycleT - OPEN_END) / (TOSS_END - OPEN_END);
  } else if (cycleT < TRIUMPH_END) {
    phase = 'triumph';
    phaseT = (cycleT - TOSS_END) / (TRIUMPH_END - TOSS_END);
  } else {
    phase = 'settle';
    phaseT = (cycleT - TRIUMPH_END) / (1 - TRIUMPH_END);
  }

  const ease = (x: number) => x * x * (3 - 2 * x);
  const easeOut = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  const easeIn = (x: number) => Math.pow(Math.max(0, Math.min(1, x)), 3);

  let lidAngle = 0;
  let armsUp = 0;
  let chestLift = 0;
  let chestRoll = 0;
  let hopY = 0;
  let squash = 1;
  let headTilt = 0;
  let eyeOpen = 1;
  let chestGlow = 0;
  let coinSpread = 0;
  let sparkle = 0;

  if (phase === 'open') {
    // Anticipation lean, then the lid swings open with a springy overshoot.
    const k = easeOut(phaseT);
    const overshoot = Math.max(0, Math.sin(phaseT * Math.PI)) * 0.18;
    lidAngle = (k + overshoot) * 1.75;
    armsUp = 0;
    chestLift = 0.02 * Math.sin(phaseT * Math.PI);
    chestGlow = ease(Math.min(1, phaseT * 1.4));
    coinSpread = 0;
    sparkle = easeOut(phaseT);
    eyeOpen = 1 - 0.1 * ease(phaseT);
    squash = 1 - 0.055 * Math.sin(phaseT * Math.PI);
    headTilt = 0.06 * Math.sin(phaseT * Math.PI);
    hopY = 0;
  } else if (phase === 'toss') {
    // Coins burst sideways; the cat leans left then right, eyes wide.
    lidAngle = 1.75 + 0.12 * Math.sin(phaseT * Math.PI * 2);
    armsUp = 0;
    chestRoll = 0.11 * Math.sin(phaseT * Math.PI * 2);
    chestLift = 0.03 + 0.025 * Math.abs(Math.sin(phaseT * Math.PI * 2));
    headTilt = 0.13 * Math.sin(phaseT * Math.PI * 2);
    chestGlow = 1;
    coinSpread = Math.min(1, phaseT * 1.25);
    sparkle = 1;
    eyeOpen = 1.08;
    hopY = 0.03 * Math.abs(Math.sin(phaseT * Math.PI * 2));
    squash = 1.02;
  } else if (phase === 'triumph') {
    // Lift overhead: arms rise from the belly handles to above the head, then a happy bounce.
    const up = easeOut(Math.min(1, phaseT * 1.5));
    const bounce = Math.abs(Math.sin(phaseT * Math.PI * 2.5)) * (1 - phaseT * 0.55);
    armsUp = up;
    lidAngle = 1.75;
    chestLift = up;
    chestRoll = Math.sin(phaseT * Math.PI * 4) * 0.06 * (1 - phaseT);
    hopY = bounce * 0.1;
    squash = 1 + bounce * 0.055;
    headTilt = -0.12 * up + bounce * 0.05;
    eyeOpen = 0.44; // happy squint
    chestGlow = 1;
    coinSpread = 1 - Math.min(1, phaseT * 1.4);
    sparkle = 0.85;
  } else {
    // Settle: arms return, chest lowers, lid closes with a small bounce, cat settles.
    const down = ease(Math.min(1, phaseT * 1.6));
    armsUp = 1 - down;
    chestLift = 1 - down;
    const closeStart = 0.52;
    const closeT = Math.max(0, Math.min(1, (phaseT - closeStart) / (1 - closeStart)));
    const closeEase = easeOut(closeT);
    lidAngle = 1.75 * (1 - closeEase);
    if (phaseT > 0.9) {
      // tiny lid bounce after contact
      lidAngle += Math.sin((phaseT - 0.9) * Math.PI * 10) * 0.03 * (1 - phaseT) * 10 * 0.3;
      lidAngle = Math.max(0, lidAngle);
    }
    const landed = Math.max(0, Math.min(1, (phaseT - 0.6) / 0.4));
    squash = 1 - 0.06 * Math.sin(landed * Math.PI);
    hopY = 0;
    headTilt = 0.08 * Math.sin(landed * Math.PI);
    eyeOpen = 0.44 + 0.56 * ease(Math.max(0, (phaseT - 0.6) / 0.4));
    chestGlow = 1 - ease(closeT);
    coinSpread = 0;
    sparkle = 0.85 * (1 - closeT);
  }

  const tailWag = 0.42 * Math.sin(t * (phase === 'triumph' ? 8.4 : 3.6)) * (phase === 'triumph' ? 1.25 : 1);
  const earPerk = phase === 'triumph' ? 0.2 * Math.sin(phaseT * Math.PI * 6) : 0;

  return {
    phase,
    phaseT,
    cycleT,
    lidAngle,
    chestLift,
    chestRoll,
    hopY,
    squash,
    headTilt,
    tailWag,
    earPerk,
    armsUp,
    eyeOpen,
    chestGlow,
    coinSpread,
    sparkle,
  };
}

/** Number of pooled coins scattered by the chest. */
export const CHEST_COIN_COUNT = 18;

/**
 * Pure deterministic coin trajectory. Coins start inside the chest mouth and fan out
 * in every direction (left, right, up, toward camera) with gravity.
 */
export function evaluateChestCoin(
  index: number,
  coinSpread: number,
  elapsedSec: number
): ChestCoinState {
  const spread = Math.max(0, Math.min(1, coinSpread));
  const i = index % CHEST_COIN_COUNT;
  const visible = spread > 0.01;
  if (!visible) {
    return { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0, spin: 0, visible: false, scale: 0 };
  }
  // Direction on a wide fan: angle across the screen, lateral lift, forward toward camera.
  const a = hash01(i, 1.7) * Math.PI * 2;
  const b = hash01(i, 3.1);
  const burstSpeed = 0.055 + hash01(i, 5.3) * 0.075;
  const travel = spread * (1.0 - Math.pow(1 - spread, 2.2));
  // Fan out of the mouth: every coin gets its own sideways lift and arc.
  const dirX = Math.cos(a);
  const lateral = 0.55 + b * 0.75;
  const x = dirX * lateral * travel * 1.35;
  const z = Math.sin(a) * (0.18 + b * 0.4) * travel * 1.1 + 0.14 * travel;
  const peakY = 0.22 + hash01(i, 7.7) * 0.34;
  const arc = Math.sin(Math.min(1, spread * 1.05) * Math.PI);
  const y = 0.06 + peakY * arc * 1.1 + 0.16 * Math.abs(dirX) * arc - 0.16 * spread * spread * hash01(i, 11.3);
  const spin = spread * burstSpeed * 40;
  return {
    x,
    y,
    z,
    rotX: elapsedSec * 5 + spin * 2.2,
    rotY: elapsedSec * 4 + spin * 1.7,
    rotZ: elapsedSec * 3 + i,
    spin,
    visible: true,
    scale: 0.05 + 0.025 * hash01(i, 9.1) + (1 - spread) * 0.5 + 0.12 * Math.sin(spread * Math.PI),
  };
}

function buildChestGroup(): {
  pivot: THREE.Group;
  lid: THREE.Group;
  glow: THREE.Mesh;
  glowLight: THREE.PointLight;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
} {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8a4b22, roughness: 0.55, metalness: 0.12 })
  );
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5d2f14, roughness: 0.6, metalness: 0.1 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5c542,
      roughness: 0.25,
      metalness: 0.85,
      emissive: 0x6b4508,
      emissiveIntensity: 0.25,
    })
  );
  const innerGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe58a,
      roughness: 0.4,
      metalness: 0.2,
      emissive: 0xffb020,
      emissiveIntensity: 0.8,
    })
  );

  const pivot = new THREE.Group();
  pivot.name = 'ChestPivot';

  // Base body (chest sits in front of the cat belly, mouth up)
  const baseW = 0.5;
  const baseH = 0.28;
  const baseD = 0.34;
  const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW, baseH, baseD)), woodMat);
  base.position.y = baseH / 2;
  base.castShadow = true;
  pivot.add(base);

  // Golden corner trims and straps
  const strapGeo = trackGeo(new THREE.BoxGeometry(0.05, baseH + 0.012, baseD + 0.012));
  for (const sx of [-baseW / 2 + 0.035, baseW / 2 - 0.035]) {
    const strap = new THREE.Mesh(strapGeo, goldMat);
    strap.position.set(sx, baseH / 2, 0);
    pivot.add(strap);
  }
  const bandGeo = trackGeo(new THREE.BoxGeometry(baseW + 0.012, 0.045, baseD + 0.012));
  const bandTop = new THREE.Mesh(bandGeo, goldMat);
  bandTop.position.y = baseH - 0.02;
  const bandBottom = new THREE.Mesh(bandGeo, goldMat);
  bandBottom.position.y = 0.03;
  pivot.add(bandTop, bandBottom);

  // Cat-face medallion on the front (three.js +Z faces the camera)
  const faceMedal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20)), goldMat);
  faceMedal.rotation.x = Math.PI / 2;
  faceMedal.position.set(0, baseH * 0.5, baseD / 2 + 0.012);
  pivot.add(faceMedal);
  const earGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.05, 10));
  for (const sx of [-0.045, 0.045]) {
    const ear = new THREE.Mesh(earGeo, goldMat);
    ear.position.set(sx, baseH * 0.5 + 0.075, baseD / 2 + 0.012);
    pivot.add(ear);
  }

  // Open top: dark rim + glowing inner mouth
  const innerMouth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(baseW - 0.07, 0.02, baseD - 0.07)),
    innerGlowMat
  );
  innerMouth.position.y = baseH + 0.002;
  pivot.add(innerMouth);
  const rimGeo = trackGeo(new THREE.BoxGeometry(baseW + 0.02, 0.03, baseD + 0.02));
  for (const sz of [-baseD / 2, baseD / 2]) {
    const rim = new THREE.Mesh(rimGeo, woodDarkMat);
    rim.position.set(0, baseH, sz);
    rim.scale.set(1, 1, 0.16);
    pivot.add(rim);
  }

  // Hinged lid (rounded barrel top)
  const lid = new THREE.Group();
  lid.name = 'ChestLid';
  lid.position.set(0, baseH, -baseD / 2);
  pivot.add(lid);
  const lidGeo = trackGeo(new THREE.CylinderGeometry(baseD * 0.52, baseD * 0.52, baseW + 0.02, 18, 1, false, 0, Math.PI));
  const lidMesh = new THREE.Mesh(lidGeo, woodMat);
  // Cylinder half exposed upward; rotate so the flat cut rests on the chest rim.
  lidMesh.rotation.z = Math.PI / 2;
  lidMesh.rotation.y = 0;
  lidMesh.position.set(0, 0, baseD / 2);
  // half-cylinder: orient the arc upward (rotate around X axis so flat side faces down)
  lidMesh.rotation.set(0, 0, Math.PI / 2);
  lidMesh.rotation.x = Math.PI / 2;
  lid.add(lidMesh);
  // golden lid bands
  const lidBandGeo = trackGeo(new THREE.TorusGeometry(baseD * 0.525, 0.022, 8, 18, Math.PI));
  for (const sx of [-baseW / 2 + 0.035, baseW / 2 - 0.035]) {
    const lidBand = new THREE.Mesh(lidBandGeo, goldMat);
    lidBand.position.set(sx, 0, baseD / 2);
    lidBand.rotation.y = Math.PI / 2;
    lid.add(lidBand);
  }
  // golden lock plate on the lid front
  const lockPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.075, 0.03)), goldMat);
  lockPlate.position.set(0, 0.015, baseD + 0.012);
  lid.add(lockPlate);

  const glowLight = new THREE.PointLight(0xffc64d, 0, 4, 2);
  glowLight.position.set(0, baseH + 0.08, 0.08);
  pivot.add(glowLight);

  const glow = innerMouth;

  return { pivot, lid, glow, glowLight, materials, geometries };
}

/**
 * Builds the full chest cat 3D scene. Exported for tests (geometry counts, skeleton integrity).
 */
export function buildChestCatScene(
  envTexture: THREE.Texture | null,
  materialLibrary?: ReturnType<typeof createCatMaterialLibrary>
): ChestCatScene {
  const scene = new THREE.Scene();
  if (envTexture) scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(34, 1.2, 0.1, 30);
  camera.position.set(0, 1.45, 6.2);
  camera.lookAt(0, 1.52, 0);

  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x0b4f3a, 1.15);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff7ed, 2.1);
  key.position.set(2.6, 4.2, 3.6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6ee7b7, 1.25);
  rim.position.set(-3.0, 2.2, -2.4);
  scene.add(rim);

  const mats = materialLibrary ?? createCatMaterialLibrary(1);
  const rig = buildCatRig(mats, 'primary');
  rig.root.position.set(0, -0.02, 0);
  scene.add(rig.root);

  // The hero cat smiles wide, eyes bright, ears perked.
  const chest = buildChestGroup();
  const chestPivot = chest.pivot;
  const restPosition = new THREE.Vector3(0, 0.29, 0.72);
  chestPivot.position.copy(restPosition);
  scene.add(chestPivot);

  // Coin pool (shared gold material, instanced by reuse)
  const coinGeos: THREE.BufferGeometry[] = [];
  const coinMaterials: THREE.MeshStandardMaterial[] = [];
  const coins: THREE.Mesh[] = [];
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xffcf3f,
    roughness: 0.22,
    metalness: 0.9,
    emissive: 0x7a5208,
    emissiveIntensity: 0.3,
  });
  coinMaterials.push(coinMat);
  const coinGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.024, 18);
  coinGeo.rotateX(Math.PI / 2);
  coinGeos.push(coinGeo);
  for (let i = 0; i < CHEST_COIN_COUNT; i++) {
    const coin = new THREE.Mesh(coinGeo, coinMat);
    coin.visible = false;
    coin.castShadow = false;
    scene.add(coin);
    coins.push(coin);
  }

  // Sparkle pool: small eight-point stars sparkling around the opening chest.
  const sparkleGeo = new THREE.OctahedronGeometry(0.045, 0);
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffe58a, transparent: true, opacity: 0.9 });
  const sparkles: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Mesh(sparkleGeo, sparkleMat);
    sp.visible = false;
    scene.add(sp);
    sparkles.push(sp);
  }

  // Remove the default hold props that the chest cat does not use (pencil/brush sticks)
  rig.pointerStick.visible = false;
  rig.pawBrushGroup.visible = false;
  if (rig.pencilQuiverGroup) rig.pencilQuiverGroup.visible = false;

  const baseLeftArmMeshZ = rig.leftArmMesh.rotation.z;
  const baseRightArmMeshZ = rig.rightArmMesh.rotation.z;
  const baseLeftArmMeshX = rig.leftArmMesh.rotation.x;
  const baseRightArmMeshX = rig.rightArmMesh.rotation.x;

  const dispose = () => {
    rig.dispose();
    for (const g of chest.geometries) g.dispose();
    for (const m of chest.materials) m.dispose();
    for (const g of coinGeos) g.dispose();
    for (const m of coinMaterials) m.dispose();
    sparkleGeo.dispose();
    sparkleMat.dispose();
    scene.environment = null;
    scene.clear();
  };

  return {
    scene,
    camera,
    rig,
    chestPivot,
    chestLid: chest.lid,
    chestGlowMesh: chest.glow,
    chestGlowLight: chest.glowLight,
    coins,
    coinMaterials,
    sparkles,
    sparkleMaterial: sparkleMat,
    restPosition,
    baseLeftArmMeshZ,
    baseRightArmMeshZ,
    baseLeftArmMeshX,
    baseRightArmMeshX,
    dispose,
  };
}

const _scratchPos = new THREE.Vector3();

/**
 * Applies a pose to the live scene graph. Allocation-free: uses module scratch objects only.
 */
export function applyChestCatPose(scene: ChestCatScene, elapsedSec: number): ChestCatPose {
  const pose = evaluateChestCatPose(elapsedSec);
  const rig = scene.rig;

  // --- Body: hop + squash/stretch ---
  rig.bodyPivot.position.y = pose.hopY;
  rig.bodyPivot.scale.set(1 / Math.sqrt(pose.squash), pose.squash, 1 / Math.sqrt(pose.squash));
  rig.bodyPivot.rotation.z = -pose.chestRoll * 0.25;
  rig.bodyPivot.rotation.x = pose.phase === 'triumph' ? -0.06 : 0.03;

  // --- Head & face ---
  rig.headGroup.rotation.z = pose.headTilt;
  rig.headGroup.rotation.x = pose.phase === 'triumph' ? -0.16 * pose.armsUp : 0.05;
  rig.leftEye.scale.y = pose.eyeOpen;
  rig.rightEye.scale.y = pose.eyeOpen;
  rig.leftEar.rotation.z = 0.28 + pose.earPerk;
  rig.rightEar.rotation.z = -0.28 - pose.earPerk;

  // --- Tail: lively wag ---
  rig.tailPivot.rotation.z = pose.tailWag;
  rig.tailPivot.rotation.x = 0.05 * Math.sin(elapsedSec * 2.2);

  // --- Arms: blend from cradling the chest to raising it overhead ---
  const up = pose.armsUp;
  const sway = Math.sin(elapsedSec * (pose.phase === 'triumph' ? 9 : 3.2)) * (0.04 + 0.06 * up);
  // When lifting, arms rotate forward/up around X so paws rise above the head.
  rig.leftArm.rotation.x = -up * 2.55 + (1 - up) * 0.18 + pose.chestRoll * 0.4;
  rig.rightArm.rotation.x = -up * 2.55 + (1 - up) * 0.18 + pose.chestRoll * 0.4;
  rig.leftArm.rotation.z = up * 0.22 + sway * 0.4;
  rig.rightArm.rotation.z = -up * 0.22 - sway * 0.4;
  // Inner arm meshes: while cradling, rotate them inward so the paws wrap the chest handles.
  const cradle = 1 - up;
  rig.leftArmMesh.rotation.z = scene.baseLeftArmMeshZ + cradle * -0.95;
  rig.rightArmMesh.rotation.z = scene.baseRightArmMeshZ + cradle * 0.95;
  rig.leftArmMesh.rotation.x = scene.baseLeftArmMeshX + cradle * -0.55;
  rig.rightArmMesh.rotation.x = scene.baseRightArmMeshX + cradle * -0.55;

  // --- Chest: rests in the paws, then rides up to hover above the head ---
  // Rest world position is belly height in front of the torso; overhead target is
  // above the head with a little forward offset so the paws visibly hold it.
  const bodyY = pose.hopY;
  const restY = scene.restPosition.y;
  // Above the ears: arm pivots are at y=0.72; lifting rotates them forward/up around X.
  const overheadY = 2.36;
  const chestY = restY + (overheadY - restY) * up + (pose.chestLift - 0.02 * Math.sin(pose.phaseT * Math.PI)) * (1 - up) + bodyY;
  const chestZ = scene.restPosition.z - up * 0.42;
  scene.chestPivot.position.set(0, chestY, chestZ);
  scene.chestPivot.rotation.z = pose.chestRoll;
  scene.chestPivot.rotation.x = up * 0.22 - 0.04 * (1 - up); // tip mouth slightly toward the viewer at rest
  scene.chestPivot.rotation.y = Math.sin(elapsedSec * 0.8) * 0.04;

  // Lid hinges open around its back hinge.
  scene.chestLid.rotation.x = -pose.lidAngle;

  // Inner glow + point light
  const glowMat = scene.chestGlowMesh.material as THREE.MeshStandardMaterial;
  glowMat.emissiveIntensity = 0.6 + 1.4 * pose.chestGlow;
  scene.chestGlowLight.intensity = pose.chestGlow * 2.2;
  scene.chestGlowLight.position.set(0, chestY + 0.36, chestZ + 0.06);

  // --- Coins: scatter from the chest mouth in every direction ---
  for (let i = 0; i < scene.coins.length; i++) {
    const coin = scene.coins[i];
    const state = evaluateChestCoin(i, pose.coinSpread, elapsedSec);
    coin.visible = state.visible;
    if (!state.visible) continue;
    // Origin = mouth of the chest in world space
    _scratchPos.set(0, 0.3, 0.02).applyEuler(scene.chestPivot.rotation);
    coin.position.set(
      _scratchPos.x + state.x,
      chestY + _scratchPos.y + state.y,
      chestZ + _scratchPos.z + state.z
    );
    coin.rotation.set(state.rotX, state.rotY, state.rotZ);
    coin.scale.setScalar(state.scale);
  }

  // --- Sparkles: twinkle around the chest mouth while it is open ---
  for (let i = 0; i < scene.sparkles.length; i++) {
    const sp = scene.sparkles[i];
    const strength = pose.sparkle;
    if (strength < 0.02) {
      sp.visible = false;
      continue;
    }
    const a = hash01(i, 13.1) * Math.PI * 2 + elapsedSec * (1.2 + hash01(i, 2.2));
    const rad = 0.28 + hash01(i, 4.4) * 0.42;
    const twinkle = 0.55 + 0.45 * Math.sin(elapsedSec * (5 + hash01(i, 6.6) * 4) + i);
    sp.visible = true;
    sp.position.set(
      Math.cos(a) * rad,
      chestY + 0.32 + Math.sin(a * 1.3 + i) * 0.2 + 0.12 * Math.sin(elapsedSec * 3 + i),
      chestZ + 0.1 + Math.sin(a) * 0.22
    );
    sp.scale.setScalar(0.5 + twinkle * 0.9 * strength);
    sp.rotation.set(elapsedSec * 2 + i, elapsedSec * 2.6 + i, 0);
  }

  scene.sparkleMaterial.opacity = 0.35 + 0.55 * pose.sparkle;

  return pose;
}

interface ChestCatHost {
  canvas: HTMLCanvasElement;
  onReady?: () => void;
  onContextLost?: () => void;
}

/**
 * Single hero renderer. One shared scene and one WebGL context for the invite page.
 * Pauses when the tab is hidden or the hero is off-screen; reduces to a single static
 * golden frame under reduced motion / static mode; paints exactly one frame under software GL.
 */
export class ChestCatController {
  private host: ChestCatHost | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private built: ChestCatScene | null = null;
  private rafId: number | null = null;
  private running = false;
  private contextLost = false;
  private webglBroken = false;
  private isSoftwareGl = false;
  private hasAnimated = false;
  private reducedMotion = false;
  private staticSceneMode = false;
  private viewportVisible = true;
  private elapsedSec = 0;
  private lastMs = 0;
  private hasFrame = false;
  private started = false;
  private visibilityHandler: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private readonly onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.stopLoop();
    this.disposeGpu();
    this.hasFrame = false;
    this.host?.onContextLost?.();
  };
  private readonly onContextRestored = () => {
    this.contextLost = false;
    this.webglBroken = false;
    if (this.ensureRenderer()) {
      this.paint(this.frozenTime());
      this.host?.onReady?.();
      this.schedule();
    }
  };

  attach(host: ChestCatHost): void {
    this.detach();
    this.host = host;
    this.started = true;
    this.applyCanvasSize();

    if (typeof document !== 'undefined') {
      this.visibilityHandler = () => {
        if (document.hidden) {
          this.stopLoop();
        } else {
          this.lastMs = 0;
          this.schedule();
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
    if (typeof ResizeObserver !== 'undefined' && this.canvas('host')) {
      this.resizeObserver = new ResizeObserver(() => {
        this.applyCanvasSize();
        this.paint(this.frozenTime());
      });
      this.resizeObserver.observe(host.canvas);
    }

    if (this.ensureRenderer()) {
      this.paint(this.frozenTime());
      this.hasFrame = true;
      this.host?.onReady?.();
      this.schedule();
    } else {
      this.host?.onContextLost?.();
    }
  }

  private canvas(kind: 'host'): HTMLCanvasElement | null {
    return this.host?.canvas ?? null;
  }

  detach(): void {
    this.stopLoop();
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
    this.visibilityHandler = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.disposeGpu();
    this.host = null;
    this.hasFrame = false;
    this.hasAnimated = false;
    this.elapsedSec = 0;
  }

  setOptions(opts: { reducedMotion?: boolean; staticSceneMode?: boolean }): void {
    const nextReduced = opts.reducedMotion ?? this.reducedMotion;
    const nextStatic = opts.staticSceneMode ?? this.staticSceneMode;
    if (nextReduced === this.reducedMotion && nextStatic === this.staticSceneMode) return;
    this.reducedMotion = nextReduced;
    this.staticSceneMode = nextStatic;
    if (this.reducedMotion || this.staticSceneMode) {
      this.stopLoop();
      this.paint(this.frozenTime());
    } else if (this.host) {
      this.lastMs = 0;
      this.schedule();
    }
  }

  setVisible(visible: boolean): void {
    if (visible === this.viewportVisible) return;
    this.viewportVisible = visible;
    if (visible) {
      this.lastMs = 0;
      this.schedule();
    } else {
      this.stopLoop();
    }
  }

  isRunning(): boolean {
    return this.running;
  }

  getElapsedSec(): number {
    return this.elapsedSec;
  }

  private frozenTime(): number {
    // Golden celebratory frame: top of the triumph beat, chest raised overhead with lid open.
    return CHEST_CAT_CYCLE_SEC * 0.62;
  }

  private canAnimate(): boolean {
    if (!this.host || this.contextLost || this.webglBroken || this.isSoftwareGl) return false;
    if (this.reducedMotion || this.staticSceneMode) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    return this.viewportVisible;
  }

  private schedule(): void {
    if (!this.started || !this.host) return;
    if (!this.canAnimate()) {
      this.stopLoop();
      return;
    }
    if (this.running) return;
    if (typeof window === 'undefined' || !this.renderer) return;
    this.running = true;
    this.lastMs = 0;
    const tick = () => {
      this.rafId = null;
      if (!this.running) return;
      if (!this.canAnimate()) {
        this.running = false;
        return;
      }
      if (this.isSoftwareGl && this.hasAnimated) {
        // Software GL: one animated frame per wake-up at most, then idle.
        this.running = false;
        return;
      }
      this.step(performance.now());
      this.hasAnimated = true;
      if (!this.running) return;
      if (typeof window !== 'undefined') {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };
    if (typeof window !== 'undefined') {
      this.rafId = window.requestAnimationFrame(tick);
    }
  }

  private stopLoop(): void {
    this.running = false;
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
  }

  private step(nowMs: number): void {
    if (!this.renderer || !this.built) return;
    const dt = this.lastMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - this.lastMs) / 1000)) : 0.016;
    this.lastMs = nowMs;
    this.elapsedSec = (this.elapsedSec + dt) % CHEST_CAT_CYCLE_SEC;
    this.paint(this.elapsedSec);
  }

  private applyCanvasSize(): void {
    const canvas = this.host?.canvas;
    if (!canvas || !this.renderer || !this.built) return;
    const dpr = this.isSoftwareGl ? 1 : Math.min((window.devicePixelRatio || 1), 2);
    const w = Math.max(160, Math.min(520, Math.round((canvas.clientWidth || 212) * dpr)));
    const h = Math.max(130, Math.min(440, Math.round((canvas.clientHeight || 176) * dpr)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.renderer.setSize(w, h, false);
    this.built.camera.aspect = w / h;
    // Slight pull-back on very wide banners so the raised chest stays in frame.
    const aspect = w / h;
    const baseZ = aspect > 1.5 ? 6.6 : 6.2;
    const lookY = 1.52;
    this.built.camera.position.set(0, lookY - 0.07, baseZ);
    this.built.camera.lookAt(0, lookY, 0);
    this.built.camera.updateProjectionMatrix();
  }

  private ensureRenderer(): boolean {
    if (this.webglBroken || this.contextLost) return false;
    if (typeof document === 'undefined') return false;
    if (this.renderer && this.built) return true;
    const cap = probeWebGLCapability();
    if (!cap.supported) {
      this.webglBroken = true;
      return false;
    }
    this.isSoftwareGl = cap.isSoftwareGl;
    try {
      const renderer = createSafeWebGLRenderer({
        antialias: !cap.isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      if (!renderer) {
        this.webglBroken = true;
        return false;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(1);
      renderer.setSize(256, 212, false);

      renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

      const env = createRoomEnvironmentTexture(renderer, 0.04);
    this.envTarget = env as unknown as THREE.WebGLRenderTarget;
      this.renderer = renderer;
      const built = buildChestCatScene(env);
      this.built = built;
      this.elapsedSec = this.reducedMotion || this.staticSceneMode ? this.elapsedSec : 0;
      this.applyCanvasSize();
      return true;
    } catch {
      this.webglBroken = true;
      this.disposeGpu();
      return false;
    }
  }

  private paint(elapsedSec: number): void {
    const renderer = this.renderer;
    const built = this.built;
    const host = this.host;
    if (!renderer || !built || !host) return;
    const canvas = host.canvas;
    if (canvas.width === 0 || canvas.height === 0) {
      this.applyCanvasSize();
    }
    applyChestCatPose(built, elapsedSec);
    try {
      renderer.clear();
      renderer.render(built.scene, built.camera);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
      }
    } catch {
      this.webglBroken = true;
      this.stopLoop();
      for (const item of [this.host]) {
        this.disposeGpu();
        item?.onContextLost?.();
      }
    }
  }

  private disposeGpu(): void {
    if (this.built) {
      this.built.dispose();
      this.built = null;
    }
    if (this.envTarget) {
      this.envTarget.dispose();
      this.envTarget = null;
    }
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
      this.renderer.dispose();
      this.renderer = null;
    }
  }
}

