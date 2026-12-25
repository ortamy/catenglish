import * as THREE from 'three';
import type { CatRig } from './catModel';
import type { CatOutfitId } from '../types/learning';

export type NpcHeadLayerId = 'kerchief' | 'baker-toque' | 'beanie' | 'panama' | 'monocle';
export type NpcTorsoLayerId = 'apron' | 'vest' | 'sweater' | 'scarf-cape' | 'crossbody-strap';
export type NpcPropLayerId = 'basket' | 'cup' | 'lantern';
export type NpcOutfitRole = 'baker' | 'companion' | 'villager' | 'quest';

export type NpcPaletteKey =
  | 'sage'
  | 'cream'
  | 'dustyBlue'
  | 'oat'
  | 'clay'
  | 'terracotta'
  | 'graphite'
  | 'warmUmber'
  | 'softSlate'
  | 'mutedPlum'
  | 'brassMuted'
  | 'lanternAmber'
  | 'lensTint';

export const NPC_MODULAR_PALETTE: Record<
  NpcPaletteKey,
  { hex: number; roughness: number; metalness: number; opacity?: number; emissive?: number; emissiveIntensity?: number }
> = {
  sage: { hex: 0x9fb3a2, roughness: 0.9, metalness: 0.02 },
  cream: { hex: 0xede6d8, roughness: 0.92, metalness: 0.01 },
  dustyBlue: { hex: 0x8ea6b8, roughness: 0.88, metalness: 0.02 },
  oat: { hex: 0xd9cbb6, roughness: 0.91, metalness: 0.02 },
  clay: { hex: 0xc98a74, roughness: 0.86, metalness: 0.03 },
  terracotta: { hex: 0xb56e58, roughness: 0.84, metalness: 0.03 },
  graphite: { hex: 0x4a4f57, roughness: 0.82, metalness: 0.06 },
  warmUmber: { hex: 0x785e4c, roughness: 0.62, metalness: 0.04 },
  softSlate: { hex: 0x6c7684, roughness: 0.85, metalness: 0.04 },
  mutedPlum: { hex: 0x9c8494, roughness: 0.88, metalness: 0.03 },
  brassMuted: { hex: 0xb89c68, roughness: 0.34, metalness: 0.72 },
  lanternAmber: {
    hex: 0xf2c97d,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0xe8a84a,
    emissiveIntensity: 0.65,
  },
  lensTint: { hex: 0xd9e8f2, roughness: 0.14, metalness: 0.1, opacity: 0.42 },
};

export interface NpcModularOutfitSpec {
  role: NpcOutfitRole;
  head: NpcHeadLayerId | null;
  torso: NpcTorsoLayerId[];
  prop: NpcPropLayerId | null;
  primaryColor: NpcPaletteKey;
  accentColor: NpcPaletteKey;
  /** Outfits stripped from legacy CatRig.applyAppearance so NPCs don't clash with the player's crown/cape. */
  stripLegacyHeroOutfits: boolean;
}

export interface NpcPresetInput {
  id: string;
  name?: string;
  roleTitle?: string;
  existingOutfits?: CatOutfitId[];
}

export interface NpcOutfitAssetPool {
  geometries: Record<string, THREE.BufferGeometry>;
  materials: Record<NpcPaletteKey, THREE.MeshStandardMaterial>;
  getMaterial: (key: NpcPaletteKey) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface AttachedNpcModularOutfit {
  role: NpcOutfitRole;
  rootGroups: THREE.Group[];
  detach: () => void;
}

const VILLAGER_PRIMARY_POOL: NpcPaletteKey[] = ['sage', 'dustyBlue', 'oat', 'clay', 'mutedPlum', 'softSlate'];
const VILLAGER_ACCENT_POOL: NpcPaletteKey[] = ['cream', 'terracotta', 'graphite', 'warmUmber'];

function hashStable(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Resolves a calm, silhouette-readable modular outfit preset for an NPC or companion cat.
 * Keeps NPCs visually subordinate to the player hero (never uses bright crowns or superhero capes).
 */
export function resolveNpcModularPreset(input: NpcPresetInput): NpcModularOutfitSpec {
  const haystack = `${input.id} ${input.name ?? ''} ${input.roleTitle ?? ''}`.toLowerCase();
  const h = hashStable(input.id || input.name || 'npc');

  // 1. Baker / Merchant / Café role preset
  if (
    /baker|mimi|mochi|pastry|chef|barista|merchant|spice|market|stove|bakery|café|cafe/.test(
      haystack
    )
  ) {
    const isBarista = /barista|espresso|café|cafe/.test(haystack);
    const usesKerchief = /mimi|merchant|spice|market/.test(haystack) || (!isBarista && h % 2 === 0);
    return {
      role: 'baker',
      head: isBarista ? 'kerchief' : usesKerchief ? 'kerchief' : 'baker-toque',
      torso: ['apron'],
      prop: isBarista ? 'cup' : 'basket',
      primaryColor: 'cream',
      accentColor: isBarista ? 'sage' : h % 2 === 0 ? 'terracotta' : 'clay',
      stripLegacyHeroOutfits: true,
    };
  }

  // 2. Quest / Rare NPC role preset — 1 unmistakable silhouette accent
  if (
    /beacon|lighthouse|lantern|night|watch|foghorn|envoy|orator|professor|archivist|astronomer|inspector|cartographer|scribe|keeper|director|centurion|stargazer/.test(
      haystack
    )
  ) {
    if (/beacon|lighthouse|lantern|night|foghorn/.test(haystack)) {
      return {
        role: 'quest',
        head: null,
        torso: [],
        prop: 'lantern',
        primaryColor: 'graphite',
        accentColor: 'brassMuted',
        stripLegacyHeroOutfits: true,
      };
    }
    if (/envoy|orator|centurion|stargazer/.test(haystack)) {
      return {
        role: 'quest',
        head: null,
        torso: ['scarf-cape'],
        prop: null,
        primaryColor: 'mutedPlum',
        accentColor: 'graphite',
        stripLegacyHeroOutfits: true,
      };
    }
    return {
      role: 'quest',
      head: 'monocle',
      torso: [],
      prop: null,
      primaryColor: 'graphite',
      accentColor: 'brassMuted',
      stripLegacyHeroOutfits: true,
    };
  }

  // 3. Companion / Helper / Scout role preset — scarf-cape + crossbody-strap
  if (
    /helper|companion|buddy|courier|ranger|guide|skipper|lookout|navigator|diver|surfer|runner|playful|first mate|bosun|sailor|captain/.test(
      haystack
    )
  ) {
    const usesWarmTone = h % 2 === 1;
    return {
      role: 'companion',
      head: /ranger|mountain|summit/.test(haystack) ? 'beanie' : null,
      torso: ['scarf-cape', 'crossbody-strap'],
      prop: null,
      primaryColor: usesWarmTone ? 'sage' : 'dustyBlue',
      accentColor: usesWarmTone ? 'warmUmber' : 'graphite',
      stripLegacyHeroOutfits: true,
    };
  }

  // 4. Resident / Villager fallback — 1–2 restrained layers with deterministic pastel variety
  const primaryColor = VILLAGER_PRIMARY_POOL[h % VILLAGER_PRIMARY_POOL.length];
  const accentColor = VILLAGER_ACCENT_POOL[(h >> 3) % VILLAGER_ACCENT_POOL.length];
  const torsoLayer: NpcTorsoLayerId = h % 2 === 0 ? 'vest' : 'sweater';
  const headLayer: NpcHeadLayerId | null =
    h % 3 === 0 ? 'beanie' : h % 3 === 1 ? 'panama' : null;

  return {
    role: 'villager',
    head: headLayer,
    torso: [torsoLayer],
    prop: null,
    primaryColor,
    accentColor,
    stripLegacyHeroOutfits: true,
  };
}

/**
 * Shared geometry & material pool allocated once per CatTownStage mount and disposed on unmount.
 * Keeps draw-call overhead tiny and eliminates per-NPC duplicate BufferGeometry allocations.
 */
export function createNpcOutfitAssetPool(): NpcOutfitAssetPool {
  const materials = {} as Record<NpcPaletteKey, THREE.MeshStandardMaterial>;
  (Object.keys(NPC_MODULAR_PALETTE) as NpcPaletteKey[]).forEach((key) => {
    const spec = NPC_MODULAR_PALETTE[key];
    const isTranslucent = spec.opacity !== undefined && spec.opacity < 1;
    materials[key] = new THREE.MeshStandardMaterial({
      color: spec.hex,
      roughness: spec.roughness,
      metalness: spec.metalness,
      transparent: isTranslucent,
      opacity: spec.opacity ?? 1,
      depthWrite: !isTranslucent,
      emissive: spec.emissive ?? 0x000000,
      emissiveIntensity: spec.emissiveIntensity ?? 0,
      side: key === 'cream' || key === 'sage' || key === 'dustyBlue' || key === 'oat' || key === 'clay' || key === 'terracotta' || key === 'mutedPlum' || key === 'softSlate' || key === 'graphite'
        ? THREE.DoubleSide
        : THREE.FrontSide,
    });
  });

  // Reusable sculpted geometries anchored to CatRig coordinates
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 0.88, 0.14),
    new THREE.Vector3(0.0, 0.62, 0.44),
    new THREE.Vector3(0.36, 0.34, 0.25),
    new THREE.Vector3(0.36, 0.34, -0.22),
    new THREE.Vector3(0.0, 0.62, -0.43),
    new THREE.Vector3(-0.27, 0.88, -0.14),
  ]);

  const basketHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.08, 0),
    new THREE.Vector3(-0.11, 0.25, 0),
    new THREE.Vector3(0, 0.3, 0),
    new THREE.Vector3(0.11, 0.25, 0),
    new THREE.Vector3(0.14, 0.08, 0),
  ]);

  const geometries: Record<string, THREE.BufferGeometry> = {
    // Head: kerchief (pleated triangle wrap + knot)
    kerchiefBand: new THREE.TorusGeometry(0.425, 0.048, 8, 22, Math.PI * 1.45),
    kerchiefTop: new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    kerchiefKnot: new THREE.SphereGeometry(0.068, 10, 8),
    kerchiefTail: new THREE.BoxGeometry(0.085, 0.14, 0.028),

    // Head: baker-toque (fitted headband + low mushroom puff)
    toqueBand: new THREE.CylinderGeometry(0.33, 0.345, 0.14, 18, 1, true),
    toquePuff: new THREE.SphereGeometry(0.32, 16, 12),

    // Head: beanie (ribbed dome + folded cuff)
    beanieDome: new THREE.SphereGeometry(0.445, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    beanieCuff: new THREE.TorusGeometry(0.41, 0.058, 8, 22),

    // Head: panama (shallow flat crown + soft curved brim + ribbon)
    panamaBrim: new THREE.CylinderGeometry(0.56, 0.59, 0.032, 22),
    panamaCrown: new THREE.CylinderGeometry(0.31, 0.34, 0.22, 18),
    panamaRibbon: new THREE.CylinderGeometry(0.342, 0.348, 0.055, 18),

    // Head: monocle (thin rim + lens + delicate chain)
    monocleRim: new THREE.TorusGeometry(0.092, 0.012, 8, 20),
    monocleLens: new THREE.CircleGeometry(0.085, 16),
    monocleChain: new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6),

    // Torso: apron (front curved skirt + bib + waist tie + pocket)
    apronSkirt: new THREE.CylinderGeometry(0.44, 0.525, 0.48, 18, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
    apronBib: new THREE.BoxGeometry(0.36, 0.26, 0.04),
    apronPocket: new THREE.BoxGeometry(0.24, 0.15, 0.036),
    apronTie: new THREE.TorusGeometry(0.43, 0.028, 6, 22),

    // Torso: vest (open-front tailored wrap + buttons)
    vestWrap: new THREE.CylinderGeometry(0.36, 0.48, 0.52, 20, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    vestHem: new THREE.TorusGeometry(0.455, 0.03, 6, 22),
    buttonDisc: new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8),

    // Torso: sweater (cozy full torso shell + rolled ribbed collar + hem)
    sweaterBody: new THREE.CylinderGeometry(0.355, 0.495, 0.56, 20, 1, true),
    sweaterCollar: new THREE.TorusGeometry(0.315, 0.058, 8, 22),
    sweaterHem: new THREE.TorusGeometry(0.485, 0.042, 8, 22),

    // Torso: scarf-cape (soft shoulder drape + front scarf tail)
    scarfWrap: new THREE.TorusGeometry(0.34, 0.068, 8, 22),
    scarfTail: new THREE.BoxGeometry(0.14, 0.34, 0.042),
    capeDrape: new THREE.CylinderGeometry(0.34, 0.56, 0.36, 18, 1, true, Math.PI * 0.55, Math.PI * 0.9),

    // Torso: crossbody-strap (diagonal bandolier + buckle + side pouch)
    crossStrap: new THREE.TubeGeometry(strapCurve, 28, 0.034, 8, true),
    strapBuckle: new THREE.BoxGeometry(0.08, 0.08, 0.028),
    strapPouch: new THREE.BoxGeometry(0.15, 0.16, 0.1),

    // Prop: basket (woven tapered basket + arch handle + bun/cloth accent)
    basketBody: new THREE.CylinderGeometry(0.16, 0.115, 0.17, 14),
    basketRim: new THREE.TorusGeometry(0.155, 0.018, 6, 16),
    basketHandle: new THREE.TubeGeometry(basketHandleCurve, 14, 0.015, 6, false),
    basketLoaf: new THREE.SphereGeometry(0.095, 12, 10),

    // Prop: cup (ceramic mug + handle + coffee/foam cap)
    cupBody: new THREE.CylinderGeometry(0.072, 0.06, 0.135, 14),
    cupHandle: new THREE.TorusGeometry(0.038, 0.012, 6, 12, Math.PI * 1.25),
    cupTop: new THREE.CylinderGeometry(0.064, 0.064, 0.014, 12),

    // Prop: lantern (brass cap + base + glowing core + bail ring)
    lanternCap: new THREE.ConeGeometry(0.082, 0.065, 8),
    lanternBase: new THREE.CylinderGeometry(0.068, 0.076, 0.036, 8),
    lanternCore: new THREE.CylinderGeometry(0.052, 0.052, 0.11, 10),
    lanternHook: new THREE.TorusGeometry(0.038, 0.01, 6, 10),
  };

  let disposed = false;
  return {
    geometries,
    materials,
    getMaterial: (key: NpcPaletteKey) => materials[key],
    dispose: () => {
      if (disposed) return;
      disposed = true;
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
}

function makeMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.MeshStandardMaterial,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

function buildHeadLayer(
  headId: NpcHeadLayerId,
  spec: NpcModularOutfitSpec,
  pool: NpcOutfitAssetPool
): THREE.Group {
  const g = new THREE.Group();
  g.name = `NpcHead_${headId}`;
  const mainMat = pool.getMaterial(spec.primaryColor);
  const accentMat = pool.getMaterial(spec.accentColor);
  const gGeo = pool.geometries;

  if (headId === 'kerchief') {
    const cap = makeMesh(gGeo.kerchiefTop, mainMat);
    cap.position.set(0, 0.12, -0.02);
    cap.scale.set(1.18, 0.96, 1.05);
    g.add(cap);

    const band = makeMesh(gGeo.kerchiefBand, accentMat);
    band.position.set(0, 0.25, -0.01);
    band.rotation.set(Math.PI / 2 - 0.18, 0, Math.PI * 0.78);
    g.add(band);

    const knot = makeMesh(gGeo.kerchiefKnot, mainMat);
    knot.position.set(0, 0.08, -0.46);
    g.add(knot);

    const tailL = makeMesh(gGeo.kerchiefTail, accentMat, false);
    tailL.position.set(-0.055, -0.01, -0.47);
    tailL.rotation.set(0.24, 0, 0.22);
    const tailR = makeMesh(gGeo.kerchiefTail, accentMat, false);
    tailR.position.set(0.055, -0.01, -0.47);
    tailR.rotation.set(0.24, 0, -0.22);
    g.add(tailL, tailR);
  } else if (headId === 'baker-toque') {
    const band = makeMesh(gGeo.toqueBand, pool.getMaterial('cream'));
    band.position.set(0, 0.42, 0.01);
    band.rotation.x = -0.08;
    g.add(band);

    const puffCenter = makeMesh(gGeo.toquePuff, pool.getMaterial('cream'));
    puffCenter.position.set(0, 0.56, 0.01);
    puffCenter.scale.set(1.12, 0.62, 1.05);
    const puffL = makeMesh(gGeo.toquePuff, pool.getMaterial('cream'));
    puffL.position.set(-0.18, 0.55, 0.01);
    puffL.scale.set(0.68, 0.56, 0.68);
    const puffR = makeMesh(gGeo.toquePuff, pool.getMaterial('cream'));
    puffR.position.set(0.18, 0.55, 0.01);
    puffR.scale.set(0.68, 0.56, 0.68);
    g.add(puffCenter, puffL, puffR);
  } else if (headId === 'beanie') {
    const dome = makeMesh(gGeo.beanieDome, mainMat);
    dome.position.set(0, 0.14, -0.02);
    dome.scale.set(1.13, 0.88, 1.02);
    g.add(dome);

    const cuff = makeMesh(gGeo.beanieCuff, accentMat);
    cuff.position.set(0, 0.24, -0.01);
    cuff.rotation.x = Math.PI / 2 - 0.1;
    cuff.scale.set(1.12, 1.02, 1.0);
    g.add(cuff);
  } else if (headId === 'panama') {
    const brim = makeMesh(gGeo.panamaBrim, pool.getMaterial('oat'));
    brim.position.set(0, 0.36, 0.01);
    brim.rotation.x = -0.08;
    brim.scale.set(1.06, 1.0, 1.0);
    g.add(brim);

    const crown = makeMesh(gGeo.panamaCrown, pool.getMaterial('oat'));
    crown.position.set(0, 0.47, 0.0);
    crown.rotation.x = -0.08;
    g.add(crown);

    const ribbon = makeMesh(gGeo.panamaRibbon, accentMat);
    ribbon.position.set(0, 0.4, 0.006);
    ribbon.rotation.x = -0.08;
    g.add(ribbon);
  } else if (headId === 'monocle') {
    const rim = makeMesh(gGeo.monocleRim, pool.getMaterial('brassMuted'), false);
    rim.position.set(0.16, 0.02, 0.455);
    g.add(rim);

    const lens = makeMesh(gGeo.monocleLens, pool.getMaterial('lensTint'), false);
    lens.position.set(0.16, 0.02, 0.456);
    g.add(lens);

    const chain = makeMesh(gGeo.monocleChain, pool.getMaterial('brassMuted'), false);
    chain.position.set(0.26, -0.07, 0.425);
    chain.rotation.z = -0.35;
    g.add(chain);
  }

  return g;
}

function buildTorsoLayer(
  torsoId: NpcTorsoLayerId,
  spec: NpcModularOutfitSpec,
  pool: NpcOutfitAssetPool
): THREE.Group {
  const g = new THREE.Group();
  g.name = `NpcTorso_${torsoId}`;
  const mainMat = pool.getMaterial(spec.primaryColor);
  const accentMat = pool.getMaterial(spec.accentColor);
  const gGeo = pool.geometries;

  if (torsoId === 'apron') {
    const skirt = makeMesh(gGeo.apronSkirt, pool.getMaterial('cream'));
    skirt.position.set(0, 0.34, 0.02);
    skirt.scale.set(1.04, 1.0, 0.96);
    g.add(skirt);

    const bib = makeMesh(gGeo.apronBib, pool.getMaterial('cream'));
    bib.position.set(0, 0.68, 0.39);
    bib.rotation.x = -0.18;
    g.add(bib);

    const pocket = makeMesh(gGeo.apronPocket, accentMat);
    pocket.position.set(0, 0.36, 0.465);
    pocket.rotation.x = -0.05;
    g.add(pocket);

    const tie = makeMesh(gGeo.apronTie, accentMat);
    tie.position.set(0, 0.56, 0.01);
    tie.rotation.x = Math.PI / 2;
    tie.scale.set(1.08, 0.96, 1.0);
    g.add(tie);
  } else if (torsoId === 'vest') {
    const wrap = makeMesh(gGeo.vestWrap, mainMat);
    wrap.position.set(0, 0.5, 0.0);
    wrap.scale.set(1.05, 1.0, 0.97);
    g.add(wrap);

    const hem = makeMesh(gGeo.vestHem, accentMat);
    hem.position.set(0, 0.27, 0.0);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.08, 0.98, 1.0);
    g.add(hem);

    for (let i = 0; i < 2; i += 1) {
      const btn = makeMesh(gGeo.buttonDisc, pool.getMaterial('warmUmber'), false);
      btn.position.set(0.16, 0.55 - i * 0.14, 0.425 + i * 0.022);
      btn.rotation.x = Math.PI / 2;
      g.add(btn);
    }
  } else if (torsoId === 'sweater') {
    const body = makeMesh(gGeo.sweaterBody, mainMat);
    body.position.set(0, 0.49, 0.0);
    body.scale.set(1.04, 1.0, 0.96);
    g.add(body);

    const collar = makeMesh(gGeo.sweaterCollar, accentMat);
    collar.position.set(0, 0.81, 0.01);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1.06, 0.96, 1.0);
    g.add(collar);

    const hem = makeMesh(gGeo.sweaterHem, accentMat);
    hem.position.set(0, 0.24, 0.0);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.08, 0.98, 1.0);
    g.add(hem);
  } else if (torsoId === 'scarf-cape') {
    const wrap = makeMesh(gGeo.scarfWrap, mainMat);
    wrap.position.set(0, 0.82, 0.01);
    wrap.rotation.x = Math.PI / 2 + 0.08;
    wrap.scale.set(1.06, 0.96, 1.0);
    g.add(wrap);

    const tail = makeMesh(gGeo.scarfTail, mainMat);
    tail.position.set(0.14, 0.62, 0.42);
    tail.rotation.set(-0.22, 0.15, -0.18);
    g.add(tail);

    const drape = makeMesh(gGeo.capeDrape, accentMat);
    drape.position.set(0, 0.68, -0.02);
    drape.scale.set(1.04, 1.0, 0.98);
    g.add(drape);
  } else if (torsoId === 'crossbody-strap') {
    const strap = makeMesh(gGeo.crossStrap, pool.getMaterial('warmUmber'));
    g.add(strap);

    const buckle = makeMesh(gGeo.strapBuckle, pool.getMaterial('brassMuted'), false);
    buckle.position.set(-0.08, 0.69, 0.415);
    buckle.rotation.set(-0.24, -0.18, -0.58);
    g.add(buckle);

    const pouch = makeMesh(gGeo.strapPouch, pool.getMaterial('warmUmber'));
    pouch.position.set(0.39, 0.34, 0.02);
    pouch.rotation.z = -0.1;
    g.add(pouch);
  }

  return g;
}

function buildPropLayer(
  propId: NpcPropLayerId,
  spec: NpcModularOutfitSpec,
  pool: NpcOutfitAssetPool
): { group: THREE.Group; target: 'body' | 'rightArm' } {
  const g = new THREE.Group();
  g.name = `NpcProp_${propId}`;
  const gGeo = pool.geometries;

  if (propId === 'basket') {
    const body = makeMesh(gGeo.basketBody, pool.getMaterial('oat'));
    body.position.set(0, 0, 0);
    const rim = makeMesh(gGeo.basketRim, pool.getMaterial('warmUmber'));
    rim.position.set(0, 0.082, 0);
    rim.rotation.x = Math.PI / 2;
    const handle = makeMesh(gGeo.basketHandle, pool.getMaterial('warmUmber'), false);
    const loaf = makeMesh(gGeo.basketLoaf, pool.getMaterial(spec.accentColor));
    loaf.position.set(0, 0.088, 0);
    loaf.scale.set(1.1, 0.58, 0.85);
    g.add(body, rim, handle, loaf);
    g.position.set(0.18, -0.28, 0.14);
    return { group: g, target: 'rightArm' };
  }

  if (propId === 'cup') {
    const body = makeMesh(gGeo.cupBody, pool.getMaterial('cream'));
    const top = makeMesh(gGeo.cupTop, pool.getMaterial('warmUmber'), false);
    top.position.set(0, 0.064, 0);
    const handle = makeMesh(gGeo.cupHandle, pool.getMaterial(spec.accentColor), false);
    handle.position.set(0.072, 0.0, 0);
    handle.rotation.z = -Math.PI / 2;
    g.add(body, top, handle);
    g.position.set(0.1, -0.23, 0.16);
    g.rotation.x = 0.2;
    return { group: g, target: 'rightArm' };
  }

  // belt lantern anchored cleanly at the waist/hip on bodyPivot
  const cap = makeMesh(gGeo.lanternCap, pool.getMaterial('brassMuted'));
  cap.position.set(0, 0.088, 0);
  const core = makeMesh(gGeo.lanternCore, pool.getMaterial('lanternAmber'), false);
  const base = makeMesh(gGeo.lanternBase, pool.getMaterial('brassMuted'));
  base.position.set(0, -0.072, 0);
  const hook = makeMesh(gGeo.lanternHook, pool.getMaterial('brassMuted'), false);
  hook.position.set(0, 0.125, 0);
  g.add(cap, core, base, hook);
  g.position.set(-0.44, 0.36, 0.12);
  g.rotation.z = 0.14;
  return { group: g, target: 'body' };
}

/**
 * Attaches modular outfit layers directly to existing CatRig bones so animations,
 * head tilts, waves, and social poses work seamlessly with zero extra collision changes.
 */
export function attachNpcModularOutfits(
  rig: CatRig,
  spec: NpcModularOutfitSpec,
  pool: NpcOutfitAssetPool
): AttachedNpcModularOutfit {
  const rootGroups: THREE.Group[] = [];

  if (spec.head) {
    const headLayer = buildHeadLayer(spec.head, spec, pool);
    rig.headGroup.add(headLayer);
    rootGroups.push(headLayer);
  }

  for (let i = 0; i < spec.torso.length; i += 1) {
    const torsoLayer = buildTorsoLayer(spec.torso[i], spec, pool);
    rig.bodyPivot.add(torsoLayer);
    rootGroups.push(torsoLayer);
  }

  if (spec.prop) {
    const { group, target } = buildPropLayer(spec.prop, spec, pool);
    if (target === 'rightArm') {
      rig.rightArm.add(group);
    } else {
      rig.bodyPivot.add(group);
    }
    rootGroups.push(group);
  }

  return {
    role: spec.role,
    rootGroups,
    detach: () => {
      for (let i = 0; i < rootGroups.length; i += 1) {
        const grp = rootGroups[i];
        grp.parent?.remove(grp);
      }
      rootGroups.length = 0;
    },
  };
}
