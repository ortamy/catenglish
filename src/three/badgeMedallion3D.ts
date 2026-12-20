import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary, type CatMaterialLibrary } from './catMaterials';
import { buildCatRig, type CatRig } from './catModel';
import { buildDioramaPropItems, type DioramaPropItemsHandle } from './dioramaPropItems';

export type BadgeMedallionId =
  | 'first-purr'
  | 'early-bird'
  | 'spatial-whisker'
  | 'sharp-ears'
  | 'grammar-guru'
  | 'three-day-streak'
  | 'all-age-scholar'
  | 'word-detective'
  | 'vocab-collector'
  | 'cat-chronicler'
  | 'upper-level-explorer'
  | 'grammar-professor';

export type BadgeMedallionSize = 'sm' | 'md' | 'lg';

export interface BadgeMedallionSpec {
  id: BadgeMedallionId;
  persona: CatPersonaId;
  outfits: CatOutfitId[];
  baseYaw: number;
  basePitch: number;
  accentHex: number;
  discTintHex: number;
  rimHex: number;
  keyLightHex: number;
}

export const BADGE_MEDALLION_SPECS: Record<BadgeMedallionId, BadgeMedallionSpec> = {
  'first-purr': {
    id: 'first-purr',
    persona: 'classic',
    outfits: ['mint-scarf'],
    baseYaw: 0.24,
    basePitch: 0.14,
    accentHex: 0xfb7185,
    discTintHex: 0xd1fae5,
    rimHex: 0xf59e0b,
    keyLightHex: 0xfff7ed,
  },
  'early-bird': {
    id: 'early-bird',
    persona: 'classic',
    outfits: ['explorer-hat'],
    baseYaw: -0.22,
    basePitch: 0.12,
    accentHex: 0x38bdf8,
    discTintHex: 0xfef3c7,
    rimHex: 0xfbbf24,
    keyLightHex: 0xfffbeb,
  },
  'spatial-whisker': {
    id: 'spatial-whisker',
    persona: 'classic',
    outfits: ['sailor-scarf'],
    baseYaw: 0.34,
    basePitch: 0.16,
    accentHex: 0x34d399,
    discTintHex: 0xccfbf1,
    rimHex: 0x10b981,
    keyLightHex: 0xf0fdfa,
  },
  'sharp-ears': {
    id: 'sharp-ears',
    persona: 'classic',
    outfits: ['headphones'],
    baseYaw: -0.18,
    basePitch: 0.12,
    accentHex: 0x10b981,
    discTintHex: 0xecfdf5,
    rimHex: 0x34d399,
    keyLightHex: 0xffffff,
  },
  'grammar-guru': {
    id: 'grammar-guru',
    persona: 'classic',
    outfits: ['professor-set'],
    baseYaw: 0.22,
    basePitch: 0.14,
    accentHex: 0xfbbf24,
    discTintHex: 0x1e293b,
    rimHex: 0xf59e0b,
    keyLightHex: 0xeef2ff,
  },
  'three-day-streak': {
    id: 'three-day-streak',
    persona: 'classic',
    outfits: ['superhero-cape'],
    baseYaw: -0.2,
    basePitch: 0.14,
    accentHex: 0xf43f5e,
    discTintHex: 0xffe4e6,
    rimHex: 0xf97316,
    keyLightHex: 0xfff1f2,
  },
  'all-age-scholar': {
    id: 'all-age-scholar',
    persona: 'classic',
    outfits: ['explorer-hat', 'mint-scarf'],
    baseYaw: 0.28,
    basePitch: 0.15,
    accentHex: 0x059669,
    discTintHex: 0xdcfce7,
    rimHex: 0xd97706,
    keyLightHex: 0xf0fdf4,
  },
  'word-detective': {
    id: 'word-detective',
    persona: 'classic',
    outfits: ['detective-cap', 'detective-loupe'],
    baseYaw: -0.26,
    basePitch: 0.14,
    accentHex: 0xd97706,
    discTintHex: 0xfef9c3,
    rimHex: 0xf59e0b,
    keyLightHex: 0xfefce8,
  },
  'vocab-collector': {
    id: 'vocab-collector',
    persona: 'classic',
    outfits: ['beret'],
    baseYaw: 0.26,
    basePitch: 0.16,
    accentHex: 0x06b6d4,
    discTintHex: 0xcffafe,
    rimHex: 0x10b981,
    keyLightHex: 0xecfeff,
  },
  'cat-chronicler': {
    id: 'cat-chronicler',
    persona: 'pink-teacher',
    outfits: ['pastel-cardigan', 'dapper-bowtie'],
    baseYaw: -0.18,
    basePitch: 0.13,
    accentHex: 0xf472b6,
    discTintHex: 0xfce7f3,
    rimHex: 0xfbbf24,
    keyLightHex: 0xfff1f2,
  },
  'upper-level-explorer': {
    id: 'upper-level-explorer',
    persona: 'classic',
    outfits: ['roman-crest', 'navy-beret'],
    baseYaw: 0.24,
    basePitch: 0.15,
    accentHex: 0x8b5cf6,
    discTintHex: 0xede9fe,
    rimHex: 0xfbbf24,
    keyLightHex: 0xf5f3ff,
  },
  'grammar-professor': {
    id: 'grammar-professor',
    persona: 'classic',
    outfits: ['professor-set', 'dapper-bowtie', 'scholar-blazer'],
    baseYaw: -0.16,
    basePitch: 0.13,
    accentHex: 0x6ed3a7,
    discTintHex: 0x253248,
    rimHex: 0xfbbf24,
    keyLightHex: 0xf8fafc,
  },
};

export interface BadgeMedallionPose {
  turntableYaw: number;
  pitch: number;
  bobY: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  leftEarRoll: number;
  rightEarRoll: number;
  eyeScaleY: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  tailYaw: number;
  propFloat: number;
  propSpin: number;
}

export function resolveBadgeMedallionId(rawId: string): BadgeMedallionId {
  return rawId in BADGE_MEDALLION_SPECS
    ? (rawId as BadgeMedallionId)
    : 'grammar-professor';
}

export function evaluateBadgeMedallionPose(
  badgeId: string,
  elapsedSec: number,
  hoverBlend: number,
  unlocked: boolean,
  reducedMotion: boolean,
  out: BadgeMedallionPose = {
    turntableYaw: 0,
    pitch: 0,
    bobY: 0,
    headPitch: 0,
    headYaw: 0,
    headRoll: 0,
    leftEarRoll: 0,
    rightEarRoll: 0,
    eyeScaleY: 1,
    leftArmX: 0,
    leftArmZ: 0,
    rightArmX: 0,
    rightArmZ: 0,
    tailYaw: 0,
    propFloat: 0,
    propSpin: 0,
  }
): BadgeMedallionPose {
  const spec = BADGE_MEDALLION_SPECS[resolveBadgeMedallionId(badgeId)];
  const t = reducedMotion ? 0 : elapsedSec;
  const activeFactor = reducedMotion ? 0 : unlocked ? 1 : 0.35;
  const hover = reducedMotion ? 0 : hoverBlend;

  const slowOsc = Math.sin(t * 1.45);
  const pulseOsc = Math.sin(t * 2.8);
  const blinkPhase = (t * 0.34) % 1;
  const blinking = !reducedMotion && blinkPhase > 0.94 && blinkPhase < 0.985;

  out.turntableYaw =
    spec.baseYaw +
    Math.sin(t * 0.85) * 0.24 * activeFactor +
    hover * Math.sin(t * 1.9 + 0.5) * 0.28;
  out.pitch = spec.basePitch + hover * 0.04;
  out.bobY = Math.sin(t * 2.1) * 0.018 * activeFactor + hover * 0.025;
  out.headPitch = 0.03 + slowOsc * 0.05 * activeFactor - hover * 0.05;
  out.headYaw = Math.cos(t * 1.15) * 0.09 * activeFactor;
  out.headRoll = Math.sin(t * 1.3) * 0.06 * activeFactor;
  out.leftEarRoll = 0.06 * hover + Math.max(0, pulseOsc) * 0.05 * activeFactor;
  out.rightEarRoll = -0.06 * hover - Math.max(0, -pulseOsc) * 0.05 * activeFactor;
  out.eyeScaleY = badgeId === 'first-purr' && !hover ? 0.22 : blinking ? 0.14 : 1;
  out.leftArmX = -0.22 - hover * 0.22 + slowOsc * 0.06 * activeFactor;
  out.leftArmZ = 0.24 + hover * 0.14;
  out.rightArmX = -0.34 - hover * 0.35 - slowOsc * 0.08 * activeFactor;
  out.rightArmZ = -0.38 - hover * 0.2;
  out.tailYaw = 0.22 + Math.sin(t * 2.4) * 0.22 * activeFactor;
  out.propFloat = Math.sin(t * 2.2) * 0.025 * activeFactor + hover * 0.02;
  out.propSpin = t * (0.9 + hover * 1.2) * activeFactor;

  return out;
}

export interface BadgeMedallionRegistration {
  id: number;
  badgeId: string;
  unlocked: boolean;
  size: BadgeMedallionSize;
  canvas: HTMLCanvasElement;
  cssSize: number;
  visible: boolean;
  hovered: boolean;
  interactive: boolean;
  yawOffset: number;
  pitchOffset: number;
  reducedMotion: boolean;
  staticSceneMode: boolean;
  onReady?: () => void;
  onContextLost?: () => void;
}

interface BadgePoolEntry extends BadgeMedallionRegistration {
  ctx2d: CanvasRenderingContext2D | null;
  hoverBlend: number;
  dirty: boolean;
  hasInitialFrame: boolean;
}

interface MedallionPalette {
  emeraldMat: THREE.MeshStandardMaterial;
  emeraldDarkMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshPhysicalMaterial;
  rubyHeartMat: THREE.MeshStandardMaterial;
  skyBirdMat: THREE.MeshStandardMaterial;
  flameMat: THREE.MeshStandardMaterial;
  violetMat: THREE.MeshStandardMaterial;
  slateDiscMat: THREE.MeshStandardMaterial;
  slateRimMat: THREE.MeshStandardMaterial;
  slateAccentMat: THREE.MeshStandardMaterial;
  slateCatFurMat: THREE.MeshStandardMaterial;
  slateCatSpotMat: THREE.MeshStandardMaterial;
  slateCatEyeMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createMedallionPalette(): MedallionPalette {
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.28,
    metalness: 0.25,
  });
  const emeraldDarkMat = new THREE.MeshStandardMaterial({
    color: 0x047857,
    roughness: 0.35,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  });
  const rubyHeartMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.28,
    metalness: 0.14,
  });
  const skyBirdMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.36,
    metalness: 0.08,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xfb923c,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.1,
  });
  const violetMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.32,
    metalness: 0.18,
  });

  // Frosted slate palette for locked medallions
  const slateDiscMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.12,
  });
  const slateRimMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.64,
    metalness: 0.26,
  });
  const slateAccentMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.74,
    metalness: 0.18,
  });
  const slateCatFurMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.82,
    metalness: 0.06,
  });
  const slateCatSpotMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const slateCatEyeMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.6,
    metalness: 0.1,
  });

  const all = [
    emeraldMat,
    emeraldDarkMat,
    goldMat,
    rubyHeartMat,
    skyBirdMat,
    flameMat,
    violetMat,
    slateDiscMat,
    slateRimMat,
    slateAccentMat,
    slateCatFurMat,
    slateCatSpotMat,
    slateCatEyeMat,
  ];

  return {
    emeraldMat,
    emeraldDarkMat,
    goldMat,
    rubyHeartMat,
    skyBirdMat,
    flameMat,
    violetMat,
    slateDiscMat,
    slateRimMat,
    slateAccentMat,
    slateCatFurMat,
    slateCatSpotMat,
    slateCatEyeMat,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

interface CachedMedallionModel {
  key: string;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pivot: THREE.Group;
  rig: CatRig;
  updateDetail: (pose: BadgeMedallionPose) => void;
  dispose: () => void;
}

const MAX_CACHED_MEDALLIONS = 26;

function buildMedallionScene(
  rawBadgeId: string,
  unlocked: boolean,
  mats: CatMaterialLibrary,
  palette: MedallionPalette,
  envTexture: THREE.Texture | null
): CachedMedallionModel {
  const badgeId = resolveBadgeMedallionId(rawBadgeId);
  const spec = BADGE_MEDALLION_SPECS[badgeId];

  const geometries: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  const scene = new THREE.Scene();
  if (envTexture) {
    scene.environment = envTexture;
  }

  const hemi = new THREE.HemisphereLight(
    unlocked ? 0xffffff : 0xe2e8f0,
    unlocked ? 0xdbeafe : 0x94a3b8,
    unlocked ? 1.15 : 0.92
  );
  const keyLight = new THREE.DirectionalLight(
    unlocked ? spec.keyLightHex : 0xe2e8f0,
    unlocked ? 1.68 : 1.15
  );
  keyLight.position.set(2.4, 3.8, 4.2);
  const fillLight = new THREE.DirectionalLight(
    unlocked ? 0xd1fae5 : 0xcbd5e1,
    unlocked ? 0.78 : 0.55
  );
  fillLight.position.set(-2.8, 2.0, 2.6);
  const rimLight = new THREE.DirectionalLight(
    unlocked ? spec.rimHex : 0x94a3b8,
    unlocked ? 0.72 : 0.45
  );
  rimLight.position.set(0.4, 3.0, -3.6);
  scene.add(hemi, keyLight, fillLight, rimLight);

  const pivot = new THREE.Group();
  scene.add(pivot);

  // 1. Medallion Coin Base & Beveled Rim
  const discMat = unlocked
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.discTintHex,
          roughness: 0.34,
          metalness: 0.24,
        })
      )
    : palette.slateDiscMat;
  const rimMat = unlocked ? palette.goldMat : palette.slateRimMat;
  const accentMat = unlocked
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.accentHex,
          roughness: 0.3,
          metalness: 0.28,
        })
      )
    : palette.slateAccentMat;

  const coinGroup = new THREE.Group();
  const basePlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 0.8, 0.16, 32)),
    discMat
  );
  basePlate.position.y = -0.08;

  const rimRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.78, 0.075, 14, 40)),
    rimMat
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.0;

  const backCrest = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.75, 0.048, 10, 32)),
    unlocked ? palette.emeraldMat : palette.slateRimMat
  );
  backCrest.position.set(0, 0.5, -0.26);

  const innerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.63, 0.022, 10, 32)),
    unlocked ? palette.emeraldDarkMat : palette.slateAccentMat
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.012;

  coinGroup.add(basePlate, rimRing, backCrest, innerRing);
  pivot.add(coinGroup);

  // 2. Central Cat Rig (prominently scaled inside medallion plinth)
  const rig = buildCatRig(mats, 'primary');
  rig.highlightRing.visible = false;
  rig.pointerStick.visible = false;
  rig.applyAppearance({
    persona: spec.persona,
    equippedOutfits: spec.outfits,
  });
  rig.root.scale.setScalar(0.84);
  rig.root.position.set(0, 0.01, 0.04);

  if (!unlocked) {
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const curMat = obj.material;
        if (curMat === mats.eyeDark) {
          obj.material = palette.slateCatEyeMat;
        } else if (curMat === mats.furNavy || curMat === mats.furPinkSpot) {
          obj.material = palette.slateCatSpotMat;
        } else if (curMat === mats.furWhite || curMat === mats.furPinkCream) {
          obj.material = palette.slateCatFurMat;
        } else {
          obj.material = palette.slateAccentMat;
        }
      }
    });
  }
  pivot.add(rig.root);

  // 3. Reused Diorama Props (dioramaPropItems.ts) + Badge-Specific 3D Props
  const diorama: DioramaPropItemsHandle = buildDioramaPropItems(mats, trackGeo);
  pivot.add(diorama.group);

  if (!unlocked) {
    diorama.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.material = palette.slateAccentMat;
      }
    });
  }

  let animatedPropA: THREE.Object3D | null = null;
  let animatedPropB: THREE.Object3D | null = null;
  const animatedSpinners: THREE.Object3D[] = [];

  const accentPrimary = unlocked ? accentMat : palette.slateAccentMat;
  const goldOrSlate = unlocked ? palette.goldMat : palette.slateRimMat;
  const emeraldOrSlate = unlocked ? palette.emeraldMat : palette.slateRimMat;
  const rubyOrSlate = unlocked ? palette.rubyHeartMat : palette.slateAccentMat;

  if (badgeId === 'first-purr') {
    const mat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.5, 0.56, 0.06, 24)),
      emeraldOrSlate
    );
    mat.position.set(0, 0.03, 0);
    const heartGroup = new THREE.Group();
    heartGroup.position.set(0.42, 0.86, 0.14);
    const lobeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), rubyOrSlate);
    lobeL.position.set(-0.08, 0.05, 0);
    const lobeR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), rubyOrSlate);
    lobeR.position.set(0.08, 0.05, 0);
    const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.24, 14)), rubyOrSlate);
    tip.rotation.z = Math.PI;
    tip.position.set(0, -0.07, 0);
    heartGroup.add(lobeL, lobeR, tip);
    pivot.add(mat, heartGroup);
    animatedPropA = heartGroup;
  } else if (badgeId === 'early-bird') {
    const sunProp = diorama.items.sun;
    if (sunProp) {
      sunProp.visible = true;
      sunProp.scale.setScalar(0.78);
      sunProp.position.set(-0.42, 0.66, -0.18);
      animatedPropA = sunProp;
    }
    const birdGroup = new THREE.Group();
    birdGroup.position.set(0.44, 0.54, 0.18);
    const bMat = unlocked ? palette.skyBirdMat : palette.slateAccentMat;
    const bBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 14, 12)), bMat);
    bBody.scale.set(1.2, 0.95, 0.9);
    const bHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), bMat);
    bHead.position.set(-0.1, 0.09, 0.03);
    const bBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.035, 0.09, 8)), goldOrSlate);
    bBeak.rotation.z = Math.PI / 2;
    bBeak.position.set(-0.2, 0.08, 0.03);
    const bWing = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 10, 8)), mats.podiumWhite);
    bWing.scale.set(1.2, 0.4, 0.8);
    bWing.position.set(0.03, 0.04, 0.09);
    if (!unlocked) bWing.material = palette.slateRimMat;
    birdGroup.add(bBody, bHead, bBeak, bWing);
    pivot.add(birdGroup);
    animatedPropB = birdGroup;
  } else if (badgeId === 'spatial-whisker') {
    const cubeMat = unlocked
      ? trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0x6ed3a7,
            roughness: 0.2,
            metalness: 0.05,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          })
        )
      : trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.72,
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
          })
        );
    const cube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.78, 0.78)), cubeMat);
    cube.position.set(0, 0.46, 0.06);
    cube.renderOrder = 3;
    const pin = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), goldOrSlate);
    pin.position.set(0, 1.02, 0.06);
    pivot.add(cube, pin);
    animatedPropA = pin;
    animatedSpinners.push(pin);
  } else if (badgeId === 'sharp-ears') {
    for (const side of [-1, 1]) {
      const outer = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.26, 0.028, 10, 22, Math.PI * 0.65)),
        emeraldOrSlate
      );
      outer.position.set(side * 0.48, 0.66, 0.05);
      outer.rotation.z = side === -1 ? Math.PI * 0.68 : -Math.PI * 0.32;
      const inner = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.17, 0.024, 10, 18, Math.PI * 0.65)),
        goldOrSlate
      );
      inner.position.set(side * 0.43, 0.66, 0.05);
      inner.rotation.z = outer.rotation.z;
      pivot.add(outer, inner);
      if (side === -1) animatedPropA = outer;
      else animatedPropB = outer;
    }
  } else if (badgeId === 'grammar-guru') {
    const axisMat = unlocked ? palette.emeraldMat : palette.slateAccentMat;
    const axX = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.08, 10)), axisMat);
    axX.rotation.z = Math.PI / 2;
    axX.position.set(0, 0.64, -0.22);
    const axY = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.06, 10)), axisMat);
    axY.position.set(0, 0.64, -0.22);
    const starProp = diorama.items.star;
    if (starProp) {
      starProp.visible = true;
      starProp.scale.setScalar(0.62);
      starProp.position.set(0.44, 0.7, 0.12);
      animatedPropA = starProp;
      animatedSpinners.push(starProp);
    }
    pivot.add(axX, axY);
  } else if (badgeId === 'three-day-streak') {
    const fMat = unlocked ? palette.flameMat : palette.slateAccentMat;
    const flameMain = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.48, 14)), fMat);
    flameMain.position.set(0.42, 0.52, -0.08);
    const flameCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 10)), goldOrSlate);
    flameCore.position.set(0.42, 0.36, -0.04);
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.12 + i * 0.09, 0.09)),
        i === 2 ? goldOrSlate : accentPrimary
      );
      bar.position.set(-0.48 + i * 0.13, 0.1 + i * 0.05, 0.3);
      pivot.add(bar);
    }
    pivot.add(flameMain, flameCore);
    animatedPropA = flameMain;
  } else if (badgeId === 'all-age-scholar') {
    const compassGroup = new THREE.Group();
    compassGroup.position.set(0.44, 0.42, 0.24);
    const cCase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 20)),
      goldOrSlate
    );
    cCase.rotation.x = Math.PI / 2 - 0.3;
    const cDial = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 18)),
      unlocked ? mats.podiumWhite : palette.slateDiscMat
    );
    cDial.rotation.x = Math.PI / 2 - 0.3;
    const cNeedle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.16, 6)), rubyOrSlate);
    cNeedle.position.set(0, 0.02, 0.04);
    cNeedle.rotation.z = -0.5;
    compassGroup.add(cCase, cDial, cNeedle);
    const scroll = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 12)),
      unlocked ? mats.creamPorcelain : palette.slateDiscMat
    );
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(-0.16, 0.08, 0.46);
    pivot.add(compassGroup, scroll);
    animatedPropA = compassGroup;
    animatedSpinners.push(cNeedle);
  } else if (badgeId === 'word-detective') {
    const magGroup = new THREE.Group();
    magGroup.position.set(0.42, 0.54, 0.2);
    magGroup.rotation.z = -0.35;
    const lensRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.036, 12, 24)), goldOrSlate);
    const glassMat = unlocked ? mats.glassSky : palette.slateDiscMat;
    const lensGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.18, 20)), glassMat);
    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.038, 0.28, 12)),
      unlocked ? mats.woodDark : palette.slateRimMat
    );
    handle.position.y = -0.3;
    magGroup.add(lensRim, lensGlass, handle);
    const pawPad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 10, 8)), emeraldOrSlate);
    pawPad.scale.set(1.1, 0.45, 1);
    pawPad.position.set(-0.42, 0.06, 0.38);
    pivot.add(magGroup, pawPad);
    animatedPropA = magGroup;
  } else if (badgeId === 'vocab-collector') {
    const bookProp = diorama.items.book;
    if (bookProp) {
      bookProp.visible = true;
      bookProp.scale.setScalar(0.68);
      bookProp.position.set(0.38, 0.06, 0.26);
      bookProp.rotation.y = -0.4;
      animatedPropA = bookProp;
    }
    const cardFan = new THREE.Group();
    cardFan.position.set(-0.4, 0.4, 0.2);
    for (let i = -1; i <= 1; i++) {
      const card = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.2, 0.28, 0.025)),
        i === 0 ? (unlocked ? mats.podiumWhite : palette.slateDiscMat) : emeraldOrSlate
      );
      card.position.set(i * 0.055, Math.abs(i) * -0.02, i * 0.03);
      card.rotation.z = -i * 0.22;
      cardFan.add(card);
    }
    pivot.add(cardFan);
    animatedPropB = cardFan;
  } else if (badgeId === 'cat-chronicler') {
    const petalColors = unlocked
      ? [emeraldOrSlate, palette.skyBirdMat, goldOrSlate, rubyOrSlate]
      : [palette.slateAccentMat, palette.slateRimMat, palette.slateAccentMat, palette.slateRimMat];
    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(0, 0.54, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 14, 12)), petalColors[i]);
      orb.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.2 + 0.14, Math.sin(a) * 0.28);
      orbitGroup.add(orb);
    }
    pivot.add(orbitGroup);
    animatedPropA = orbitGroup;
    animatedSpinners.push(orbitGroup);
  } else if (badgeId === 'upper-level-explorer') {
    const vMat = unlocked ? palette.violetMat : palette.slateAccentMat;
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.15 * (i + 1), 0.28)),
        vMat
      );
      step.position.set(-0.4 + i * 0.2, 0.075 * (i + 1), -0.18);
      pivot.add(step);
    }
    const moon = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.15, 0.048, 10, 20, Math.PI * 1.25)),
      goldOrSlate
    );
    moon.position.set(0.42, 0.9, -0.08);
    moon.rotation.z = 0.65;
    pivot.add(moon);
    animatedPropA = moon;
  } else {
    // grammar-professor
    const capGroup = new THREE.Group();
    capGroup.position.set(0.4, 0.84, 0.14);
    capGroup.rotation.set(0.1, -0.2, -0.18);
    const crown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.11, 16)),
      unlocked ? mats.furNavy : palette.slateRimMat
    );
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.42)),
      emeraldOrSlate
    );
    board.position.y = 0.07;
    board.rotation.y = Math.PI / 4;
    const tassel = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.038, 0.15, 8)), goldOrSlate);
    tassel.position.set(0.19, -0.02, 0.06);
    capGroup.add(crown, board, tassel);
    pivot.add(capGroup);
    animatedPropA = capGroup;
  }

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
  camera.position.set(0, 1.02, 2.74);
  camera.lookAt(0, 0.48, 0);
  camera.updateProjectionMatrix();

  const updateDetail = (pose: BadgeMedallionPose) => {
    pivot.rotation.set(pose.pitch, pose.turntableYaw, 0);
    rig.root.position.y = 0.01 + pose.bobY;
    rig.headGroup.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
    rig.leftEar.rotation.z = pose.leftEarRoll;
    rig.rightEar.rotation.z = pose.rightEarRoll;
    rig.leftEye.scale.y = pose.eyeScaleY;
    rig.rightEye.scale.y = pose.eyeScaleY;
    rig.leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
    rig.rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
    rig.tailPivot.rotation.set(0.22, pose.tailYaw, 0);

    if (animatedPropA) {
      if (animatedPropA.userData.baseY === undefined) {
        animatedPropA.userData.baseY = animatedPropA.position.y;
      }
      animatedPropA.position.y = (animatedPropA.userData.baseY as number) + pose.propFloat;
    }
    if (animatedPropB) {
      if (animatedPropB.userData.baseY === undefined) {
        animatedPropB.userData.baseY = animatedPropB.position.y;
      }
      animatedPropB.position.y = (animatedPropB.userData.baseY as number) - pose.propFloat * 0.75;
    }
    for (let i = 0; i < animatedSpinners.length; i++) {
      animatedSpinners[i].rotation.y = pose.propSpin;
    }
  };

  return {
    key: `${badgeId}:${unlocked ? 'u' : 'l'}`,
    scene,
    camera,
    pivot,
    rig,
    updateDetail,
    dispose: () => {
      rig.dispose();
      diorama.dispose();
      geometries.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };
}

class SharedBadgeMedallionPool {
  private entries = new Map<number, BadgePoolEntry>();
  private modelCache = new Map<string, CachedMedallionModel>();
  private initialQueue: number[] = [];
  private renderer: THREE.WebGLRenderer | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private mats: CatMaterialLibrary | null = null;
  private palette: MedallionPalette | null = null;

  private isSoftwareGl = false;
  private webglBroken = false;
  private contextLost = false;
  private refCount = 0;
  private disposeTimerId = 0;
  private frameId = 0;
  private afterDrawTimeoutId = 0;
  private startTimeMs = typeof performance !== 'undefined' ? performance.now() : 0;
  private visibilityListenerBound = false;

  private readonly scratchPose: BadgeMedallionPose = {
    turntableYaw: 0,
    pitch: 0,
    bobY: 0,
    headPitch: 0,
    headYaw: 0,
    headRoll: 0,
    leftEarRoll: 0,
    rightEarRoll: 0,
    eyeScaleY: 1,
    leftArmX: 0,
    leftArmZ: 0,
    rightArmX: 0,
    rightArmZ: 0,
    tailYaw: 0,
    propFloat: 0,
    propSpin: 0,
  };

  retain(): void {
    this.refCount += 1;
    if (this.disposeTimerId && typeof window !== 'undefined') {
      window.clearTimeout(this.disposeTimerId);
      this.disposeTimerId = 0;
    }
  }

  release(): void {
    this.refCount = Math.max(0, this.refCount - 1);
    if (this.refCount === 0 && typeof window !== 'undefined') {
      if (this.disposeTimerId) {
        window.clearTimeout(this.disposeTimerId);
      }
      this.disposeTimerId = window.setTimeout(() => {
        this.disposeTimerId = 0;
        if (this.refCount === 0 && this.entries.size === 0) {
          this.stopLoop();
          this.unbindVisibilityListener();
          this.disposeAllResources();
        }
      }, 600);
    }
  }

  private probeCapability(): { supported: boolean; isSoftwareGl: boolean } {
    if (typeof document === 'undefined') return { supported: false, isSoftwareGl: true };
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return { supported: false, isSoftwareGl: true };
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return {
        supported: true,
        isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
      };
    } catch {
      return { supported: false, isSoftwareGl: true };
    }
  }

  private ensureRenderer(): boolean {
    if (this.webglBroken || this.contextLost || typeof document === 'undefined') return false;
    if (this.renderer && this.mats && this.palette) return true;

    const cap = this.probeCapability();
    if (!cap.supported) {
      this.webglBroken = true;
      return false;
    }
    this.isSoftwareGl = cap.isSoftwareGl;

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: !cap.isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(
        cap.isSoftwareGl ? 1 : Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, 2)
      );
      renderer.setSize(128, 128, false);

      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

      const roomEnv = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      pmrem.dispose();

      const maxAniso = cap.isSoftwareGl
        ? 1
        : Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);

      this.renderer = renderer;
      this.envRT = envRT;
      this.mats = createCatMaterialLibrary(maxAniso);
      this.palette = createMedallionPalette();
      return true;
    } catch {
      this.webglBroken = true;
      this.disposeAllResources();
      return false;
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.stopLoop();
    for (const entry of this.entries.values()) {
      entry.onContextLost?.();
    }
    this.disposeAllResources();
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.webglBroken = false;
    if (this.entries.size > 0 && this.ensureRenderer()) {
      for (const entry of this.entries.values()) {
        if (entry.visible && !entry.staticSceneMode) {
          entry.hasInitialFrame = false;
          entry.dirty = true;
          this.enqueueInitial(entry.id);
        }
      }
      this.scheduleNextTick(true);
    }
  };

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.stopLoop();
    } else if (this.entries.size > 0) {
      this.scheduleNextTick(true);
    }
  };

  private bindVisibilityListener(): void {
    if (this.visibilityListenerBound || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerBound = true;
  }

  private unbindVisibilityListener(): void {
    if (!this.visibilityListenerBound || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerBound = false;
  }

  private getOrBuildModel(badgeId: string, unlocked: boolean): CachedMedallionModel | null {
    if (!this.mats || !this.palette) return null;
    const resolvedId = resolveBadgeMedallionId(badgeId);
    const key = `${resolvedId}:${unlocked ? 'u' : 'l'}`;
    const cached = this.modelCache.get(key);
    if (cached) {
      this.modelCache.delete(key);
      this.modelCache.set(key, cached);
      return cached;
    }

    const built = buildMedallionScene(
      resolvedId,
      unlocked,
      this.mats,
      this.palette,
      this.envRT?.texture ?? null
    );
    this.modelCache.set(key, built);

    if (this.modelCache.size > MAX_CACHED_MEDALLIONS) {
      const oldestKey = this.modelCache.keys().next().value;
      if (oldestKey) {
        const oldest = this.modelCache.get(oldestKey);
        this.modelCache.delete(oldestKey);
        oldest?.dispose();
      }
    }
    return built;
  }

  private isContinuouslyAnimated(entry: BadgePoolEntry): boolean {
    if (!entry.visible || entry.reducedMotion || entry.staticSceneMode) return false;
    return entry.size === 'lg' || entry.interactive || entry.hovered;
  }

  private enqueueInitial(id: number): void {
    if (!this.initialQueue.includes(id)) {
      this.initialQueue.push(id);
    }
  }

  private stopLoop(): void {
    if (this.frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    }
    if (this.afterDrawTimeoutId && typeof window !== 'undefined') {
      window.clearTimeout(this.afterDrawTimeoutId);
      this.afterDrawTimeoutId = 0;
    }
  }

  private scheduleNextTick(immediate = false): void {
    if (this.frameId || this.afterDrawTimeoutId || this.entries.size === 0 || this.contextLost) {
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) return;

    const hasPendingWork =
      this.initialQueue.length > 0 ||
      Array.from(this.entries.values()).some(
        (e) =>
          !e.staticSceneMode &&
          e.visible &&
          (e.dirty || this.isContinuouslyAnimated(e))
      );

    if (!hasPendingWork) return;

    if (this.isSoftwareGl && !immediate && typeof window !== 'undefined') {
      this.afterDraw(() => this.tick());
    } else if (typeof requestAnimationFrame === 'function') {
      this.frameId = requestAnimationFrame(() => {
        this.frameId = 0;
        this.tick();
      });
    }
  }

  private afterDraw(cb: () => void): void {
    if (!this.renderer || typeof window === 'undefined') return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!sync || this.entries.size === 0 || this.contextLost) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.afterDrawTimeoutId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          this.afterDrawTimeoutId = window.setTimeout(() => {
            this.afterDrawTimeoutId = 0;
            cb();
          }, 80);
        }
      };
      this.afterDrawTimeoutId = window.setTimeout(poll, 6);
    } else {
      this.afterDrawTimeoutId = window.setTimeout(() => {
        this.afterDrawTimeoutId = 0;
        cb();
      }, 80);
    }
  }

  private renderEntryFrame(entry: BadgePoolEntry, elapsedSec: number, dpr: number): void {
    if (!this.renderer) return;
    const built = this.getOrBuildModel(entry.badgeId, entry.unlocked);
    if (!built) return;

    const cssSize = Math.max(36, Math.min(180, Math.round(entry.cssSize || 64)));
    const pixelTarget = Math.max(48, Math.min(288, Math.round(cssSize * dpr)));

    if (entry.canvas.width !== pixelTarget || entry.canvas.height !== pixelTarget) {
      entry.canvas.width = pixelTarget;
      entry.canvas.height = pixelTarget;
    }

    if (
      this.renderer.domElement.width !== pixelTarget ||
      this.renderer.domElement.height !== pixelTarget
    ) {
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(cssSize, cssSize, false);
    }

    evaluateBadgeMedallionPose(
      entry.badgeId,
      elapsedSec,
      entry.hoverBlend,
      entry.unlocked,
      entry.reducedMotion,
      this.scratchPose
    );
    this.scratchPose.turntableYaw += entry.yawOffset;
    this.scratchPose.pitch += entry.pitchOffset;

    built.updateDetail(this.scratchPose);
    this.renderer.render(built.scene, built.camera);

    if (!entry.ctx2d) {
      entry.ctx2d = entry.canvas.getContext('2d');
    }
    if (entry.ctx2d) {
      entry.ctx2d.clearRect(0, 0, pixelTarget, pixelTarget);
      entry.ctx2d.drawImage(this.renderer.domElement, 0, 0, pixelTarget, pixelTarget);
    }

    if (!entry.hasInitialFrame) {
      entry.hasInitialFrame = true;
      entry.onReady?.();
    }
    entry.dirty = false;
  }

  private tick(): void {
    if (this.entries.size === 0 || this.contextLost) return;
    if (!this.ensureRenderer() || !this.renderer) return;

    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const elapsedSec = (now - this.startTimeMs) / 1000;
    const dpr = this.isSoftwareGl
      ? 1
      : Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, 2);

    // 1. Staggered initial queue (max 3 builds/blits per frame so gallery mount never stalls)
    let budget = 3;
    while (budget > 0 && this.initialQueue.length > 0) {
      const nextId = this.initialQueue.shift();
      if (nextId === undefined) break;
      const entry = this.entries.get(nextId);
      if (!entry || !entry.visible || entry.staticSceneMode || entry.hasInitialFrame) continue;
      this.renderEntryFrame(entry, elapsedSec, dpr);
      budget -= 1;
    }

    // 2. Active Spotlight / hovered cards + explicit dirty redraws
    let needsMoreFrames = this.initialQueue.length > 0;

    for (const entry of this.entries.values()) {
      if (entry.staticSceneMode || !entry.visible) continue;

      const animated = this.isContinuouslyAnimated(entry);
      const targetHover = entry.hovered && !entry.reducedMotion ? 1 : 0;
      const hoverDelta = Math.abs(targetHover - entry.hoverBlend);
      let settlingHover = false;
      if (hoverDelta > 0.02) {
        entry.hoverBlend += (targetHover - entry.hoverBlend) * 0.2;
        settlingHover = true;
      } else if (entry.hoverBlend !== targetHover) {
        entry.hoverBlend = targetHover;
        entry.dirty = true;
      }

      if (animated || settlingHover || entry.dirty) {
        this.renderEntryFrame(entry, elapsedSec, dpr);
      }

      if (animated || settlingHover) {
        needsMoreFrames = true;
      }
    }

    if (needsMoreFrames) {
      this.scheduleNextTick(false);
    }
  }

  public register(reg: BadgeMedallionRegistration): () => void {
    this.retain();
    this.bindVisibilityListener();

    const existing = this.entries.get(reg.id);
    const entry: BadgePoolEntry = {
      ...reg,
      ctx2d: existing?.ctx2d ?? reg.canvas.getContext('2d'),
      hoverBlend: existing?.hoverBlend ?? (reg.hovered ? 1 : 0),
      dirty: true,
      hasInitialFrame: false,
    };
    this.entries.set(reg.id, entry);

    if (entry.staticSceneMode) {
      return () => this.unregister(reg.id);
    }

    if (!this.ensureRenderer()) {
      reg.onContextLost?.();
    } else if (entry.visible) {
      this.enqueueInitial(entry.id);
      this.scheduleNextTick(true);
    }

    return () => this.unregister(reg.id);
  }

  private unregister(id: number): void {
    this.entries.delete(id);
    const qIdx = this.initialQueue.indexOf(id);
    if (qIdx !== -1) {
      this.initialQueue.splice(qIdx, 1);
    }
    if (this.entries.size === 0) {
      this.stopLoop();
    }
    this.release();
  }

  public update(
    id: number,
    patch: Partial<
      Pick<
        BadgeMedallionRegistration,
        | 'badgeId'
        | 'unlocked'
        | 'size'
        | 'cssSize'
        | 'visible'
        | 'hovered'
        | 'interactive'
        | 'yawOffset'
        | 'pitchOffset'
        | 'reducedMotion'
        | 'staticSceneMode'
      >
    >
  ): void {
    const entry = this.entries.get(id);
    if (!entry) return;

    let changed = false;
    let needsInitial = false;

    if (patch.badgeId !== undefined && patch.badgeId !== entry.badgeId) {
      entry.badgeId = patch.badgeId;
      entry.hasInitialFrame = false;
      changed = true;
      needsInitial = true;
    }
    if (patch.unlocked !== undefined && patch.unlocked !== entry.unlocked) {
      entry.unlocked = patch.unlocked;
      entry.hasInitialFrame = false;
      changed = true;
      needsInitial = true;
    }
    if (patch.size !== undefined && patch.size !== entry.size) {
      entry.size = patch.size;
      changed = true;
    }
    if (patch.cssSize !== undefined && Math.abs(patch.cssSize - entry.cssSize) > 1) {
      entry.cssSize = patch.cssSize;
      changed = true;
    }
    if (patch.visible !== undefined && patch.visible !== entry.visible) {
      entry.visible = patch.visible;
      if (patch.visible && !entry.hasInitialFrame) {
        needsInitial = true;
      }
      changed = true;
    }
    if (patch.hovered !== undefined && patch.hovered !== entry.hovered) {
      entry.hovered = patch.hovered;
      changed = true;
    }
    if (patch.interactive !== undefined && patch.interactive !== entry.interactive) {
      entry.interactive = patch.interactive;
      changed = true;
    }
    if (patch.yawOffset !== undefined && patch.yawOffset !== entry.yawOffset) {
      entry.yawOffset = patch.yawOffset;
      changed = true;
    }
    if (patch.pitchOffset !== undefined && patch.pitchOffset !== entry.pitchOffset) {
      entry.pitchOffset = patch.pitchOffset;
      changed = true;
    }
    if (patch.reducedMotion !== undefined && patch.reducedMotion !== entry.reducedMotion) {
      entry.reducedMotion = patch.reducedMotion;
      changed = true;
    }
    if (patch.staticSceneMode !== undefined && patch.staticSceneMode !== entry.staticSceneMode) {
      entry.staticSceneMode = patch.staticSceneMode;
      if (!patch.staticSceneMode && entry.visible && !entry.hasInitialFrame) {
        needsInitial = true;
      }
      changed = true;
    }

    if (!entry.staticSceneMode && changed) {
      entry.dirty = true;
      if (needsInitial && entry.visible) {
        this.enqueueInitial(entry.id);
      }
      if (entry.visible) {
        this.scheduleNextTick(true);
      }
    }
  }

  public getCachedModelCount(): number {
    return this.modelCache.size;
  }

  public disposeAllResources(): void {
    this.initialQueue = [];
    for (const model of this.modelCache.values()) {
      model.dispose();
    }
    this.modelCache.clear();

    this.mats?.dispose();
    this.mats = null;

    this.palette?.dispose();
    this.palette = null;

    this.envRT?.dispose();
    this.envRT = null;

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener(
        'webglcontextrestored',
        this.handleContextRestored
      );
      try {
        const gl = this.renderer.getContext();
        this.renderer.dispose();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // Ignore teardown errors
      }
      this.renderer = null;
    }
  }
}

let sharedBadgePool: SharedBadgeMedallionPool | null = null;

export function getSharedBadgeMedallionPool(): SharedBadgeMedallionPool {
  if (!sharedBadgePool) {
    sharedBadgePool = new SharedBadgeMedallionPool();
  }
  return sharedBadgePool;
}

export function disposeBadgeMedallionPool(): void {
  if (sharedBadgePool) {
    sharedBadgePool.disposeAllResources();
  }
}
