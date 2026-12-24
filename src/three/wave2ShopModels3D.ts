import * as THREE from 'three';
import type { CatDecorId, CatEmoteId, CatStateId, CatToyId, CatWishId } from '../types/learning';
import type { CatMaterialLibrary } from './catMaterials';
import type { CatRig } from './catModel';

export const WAVE2_TOY_IDS = new Set<CatToyId>([
  'bell-mouse',
  'matcha-whisk-toy',
  'origami-crane-toy',
  'star-prism-wand',
]);

export const WAVE2_DECOR_IDS = new Set<CatDecorId>([
  'terracotta-herb-box',
  'bonsai-window-planter',
  'matcha-tea-table',
  'shoji-floor-lamp',
  'pastel-bookshelf',
  'starlight-wind-chime',
  'ceramic-fish-fountain',
  'aurora-hearth-rug',
]);

export const WAVE2_WISH_IDS = new Set<CatWishId>([
  'matcha-tea-wish',
  'harbor-salmon-wish',
  'sunbeam-sill-wish',
  'origami-friend-wish',
  'stargazer-lantern-wish',
  'rainbow-yarn-wish',
]);

export const WAVE2_EMOTE_IDS = new Set<CatEmoteId>([
  'teapot-bow',
  'coffee-sip',
  'origami-flap',
  'drum-roll-paws',
  'sky-gaze',
  'aurora-float',
]);

export const WAVE2_STATE_IDS = new Set<CatStateId>([
  'state-matcha-zen',
  'state-curious-spark',
  'state-breezy-daydream',
  'state-library-scholar',
  'state-aurora-dreamer',
]);

export const WAVE2_STATE_RING_COLOR: Record<string, number> = {
  'state-matcha-zen': 0x6ee7b7,
  'state-curious-spark': 0xfbbf24,
  'state-breezy-daydream': 0x7dd3fc,
  'state-library-scholar': 0xc4b5fd,
  'state-aurora-dreamer': 0x2dd4bf,
};

export function applyWave2EmotePose(rig: CatRig, id: CatEmoteId): boolean {
  if (!WAVE2_EMOTE_IDS.has(id)) return false;
  if (id === 'teapot-bow') {
    rig.bodyPivot.rotation.set(0.18, 0, 0);
    rig.headGroup.rotation.set(0.16, 0, 0.04);
    rig.leftArm.rotation.set(-0.42, 0, 0.25);
    rig.rightArm.rotation.set(-0.42, 0, -0.25);
  } else if (id === 'coffee-sip') {
    rig.headGroup.rotation.set(-0.08, -0.1, 0.08);
    rig.rightArm.rotation.set(-0.78, 0, -0.45);
    rig.leftArm.rotation.set(-0.15, 0, 0.22);
  } else if (id === 'origami-flap') {
    rig.leftArm.rotation.set(-0.22, 0, 1.25);
    rig.rightArm.rotation.set(-0.22, 0, -1.25);
    rig.headGroup.rotation.set(-0.06, 0, 0.05);
  } else if (id === 'drum-roll-paws') {
    rig.leftArm.rotation.set(-0.65, 0, 0.18);
    rig.rightArm.rotation.set(-0.45, 0, -0.18);
    rig.headGroup.rotation.set(0.08, 0.1, -0.06);
  } else if (id === 'sky-gaze') {
    rig.headGroup.rotation.set(-0.32, 0.12, 0.06);
    rig.tailPivot.rotation.set(0.32, 0.24, 0);
  } else {
    // aurora-float
    rig.bodyPivot.position.y = 0.14;
    rig.leftArm.rotation.set(-0.36, 0, 0.85);
    rig.rightArm.rotation.set(-0.36, 0, -0.85);
    rig.headGroup.rotation.set(-0.12, 0, -0.05);
  }
  return true;
}

export function applyWave2StatePose(rig: CatRig, id: CatStateId): boolean {
  if (!WAVE2_STATE_IDS.has(id)) return false;
  if (id === 'state-matcha-zen') {
    rig.leftEye.scale.y = 0.35;
    rig.rightEye.scale.y = 0.35;
    rig.headGroup.rotation.set(0.1, 0, 0.04);
    rig.leftArm.rotation.set(-0.32, 0, 0.22);
    rig.rightArm.rotation.set(-0.32, 0, -0.22);
  } else if (id === 'state-curious-spark') {
    rig.headGroup.rotation.set(0.08, -0.22, 0.24);
    rig.rightArm.rotation.set(-0.48, 0, -0.35);
  } else if (id === 'state-breezy-daydream') {
    rig.headGroup.rotation.set(-0.16, 0.14, 0.12);
    rig.tailPivot.rotation.set(0.28, -0.35, 0);
  } else if (id === 'state-library-scholar') {
    rig.headGroup.rotation.set(0.15, -0.1, 0.06);
    rig.rightArm.rotation.set(-0.56, 0, -0.28);
  } else {
    // state-aurora-dreamer
    rig.headGroup.rotation.set(-0.14, 0, -0.08);
    rig.leftArm.rotation.set(-0.28, 0, 0.52);
    rig.rightArm.rotation.set(-0.28, 0, -0.52);
  }
  return true;
}

function makePalette(trackMat: <T extends THREE.Material>(m: T) => T) {
  return {
    mint: trackMat(new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.72, metalness: 0.02 })),
    celadon: trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.6, metalness: 0.05 })),
    lilac: trackMat(new THREE.MeshStandardMaterial({ color: 0xddd6fe, roughness: 0.72, metalness: 0.02 })),
    terracotta: trackMat(new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.78, metalness: 0.0 })),
    sage: trackMat(new THREE.MeshStandardMaterial({ color: 0x6b9e78, roughness: 0.82, metalness: 0.0 })),
    gold: trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.34, metalness: 0.45 })),
    sky: trackMat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.45, metalness: 0.12 })),
    auroraGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x99f6e4,
        emissive: 0x2dd4bf,
        emissiveIntensity: 0.3,
        roughness: 0.3,
      })
    ),
    lanternGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.32,
        roughness: 0.55,
      })
    ),
  };
}

export function buildWave2ToyObject(
  id: CatToyId,
  lib: CatMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const group = new THREE.Group();
  const p = makePalette(trackMat);

  if (id === 'bell-mouse') {
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 16, 12)), p.lilac);
    body.scale.set(0.95, 0.82, 1.35);
    body.position.y = 0.13;
    const earGeo = trackGeo(new THREE.SphereGeometry(0.06, 10, 8));
    const earL = new THREE.Mesh(earGeo, lib.coralToy);
    earL.scale.set(0.9, 1.1, 0.4);
    earL.position.set(-0.08, 0.22, 0.12);
    const earR = earL.clone();
    earR.position.x = 0.08;
    const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), p.gold);
    bell.position.set(0, 0.1, 0.24);
    group.add(body, earL, earR, bell);
  } else if (id === 'matcha-whisk-toy') {
    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 14)),
      lib.woodWarm
    );
    handle.position.y = 0.11;
    const dome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.07, 0.22, 16)), p.mint);
    dome.position.y = 0.31;
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.074, 0.015, 8, 16)), lib.coralToy);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.22;
    group.add(handle, dome, band);
  } else if (id === 'origami-crane-toy') {
    const body = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), lib.creamPorcelain);
    body.scale.set(0.85, 0.72, 1.45);
    body.position.y = 0.18;
    const wingGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.025, 0.15));
    const wingL = new THREE.Mesh(wingGeo, p.lilac);
    wingL.position.set(-0.15, 0.22, 0);
    wingL.rotation.z = 0.38;
    const wingR = new THREE.Mesh(wingGeo, p.lilac);
    wingR.position.set(0.15, 0.22, 0);
    wingR.rotation.z = -0.38;
    const head = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.18, 4)), p.mint);
    head.position.set(0, 0.3, 0.15);
    head.rotation.x = 0.5;
    group.add(body, wingL, wingR, head);
  } else {
    // star-prism-wand
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.045, 16)),
      lib.woodDark
    );
    base.position.y = 0.022;
    const rod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.52, 10)),
      lib.woodWarm
    );
    rod.position.y = 0.28;
    rod.rotation.z = -0.18;
    const prism = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), p.auroraGlow);
    prism.position.set(0.06, 0.56, 0);
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.014, 8, 22)), p.gold);
    halo.position.set(0.06, 0.56, 0);
    group.add(base, rod, prism, halo);
  }

  return group;
}

export function buildWave2DecorObject(
  id: CatDecorId,
  lib: CatMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  stageScale = 1
): THREE.Group {
  const group = new THREE.Group();
  const p = makePalette(trackMat);

  if (id === 'terracotta-herb-box') {
    const pot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.24, 0.26)), p.terracotta);
    pot.position.y = 0.12;
    const herbA = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), p.sage);
    herbA.position.set(-0.15, 0.28, 0);
    const herbB = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 10, 8)), p.celadon);
    herbB.position.set(0.04, 0.3, 0.02);
    const herbC = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), p.mint);
    herbC.position.set(0.18, 0.26, -0.02);
    group.add(pot, herbA, herbB, herbC);
  } else if (id === 'bonsai-window-planter') {
    const tray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.14, 18)), p.terracotta);
    tray.position.y = 0.07;
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.055, 0.38, 10)), lib.woodWarm);
    trunk.position.set(-0.04, 0.28, 0);
    trunk.rotation.z = -0.24;
    const canopyA = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), p.sage);
    canopyA.scale.set(1.25, 0.68, 1.1);
    canopyA.position.set(0.05, 0.46, 0);
    const canopyB = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), p.mint);
    canopyB.scale.set(1.2, 0.65, 1.0);
    canopyB.position.set(-0.12, 0.38, 0.05);
    group.add(tray, trunk, canopyA, canopyB);
  } else if (id === 'matcha-tea-table') {
    const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24)), lib.woodWarm);
    top.position.y = 0.28;
    for (const [lx, lz] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.27, 10)), lib.woodDark);
      leg.position.set(lx, 0.135, lz);
      group.add(leg);
    }
    const teapot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 12, 10)), p.celadon);
    teapot.position.set(-0.08, 0.36, 0);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.07, 12)), lib.creamPorcelain);
    cup.position.set(0.11, 0.34, 0.06);
    group.add(top, teapot, cup);
  } else if (id === 'shoji-floor-lamp') {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.72, 0.32)), p.lanternGlow);
    frame.position.y = 0.42;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.06, 0.38)), lib.woodDark);
    base.position.y = 0.03;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.05, 0.36)), lib.woodDark);
    cap.position.y = 0.8;
    group.add(base, frame, cap);
  } else if (id === 'pastel-bookshelf') {
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.82, 0.04)), lib.woodWarm);
    back.position.set(0, 0.41, -0.1);
    const shelfBtm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.04, 0.24)), lib.woodWarm);
    shelfBtm.position.y = 0.02;
    const shelfMid = shelfBtm.clone();
    shelfMid.position.y = 0.42;
    const shelfTop = shelfBtm.clone();
    shelfTop.position.y = 0.8;
    const bookA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.26, 0.16)), p.mint);
    bookA.position.set(-0.14, 0.56, 0);
    const bookB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.16)), p.lilac);
    bookB.position.set(-0.04, 0.55, 0);
    const bookC = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.28, 0.16)), lib.coralToy);
    bookC.position.set(0.08, 0.18, 0);
    group.add(back, shelfBtm, shelfMid, shelfTop, bookA, bookB, bookC);
  } else if (id === 'starlight-wind-chime') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 16)), lib.woodDark);
    base.position.y = 0.02;
    const arch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.84, 10)), lib.woodWarm);
    arch.position.set(-0.1, 0.44, 0);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.015, 8, 18)), p.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.04, 0.72, 0);
    for (let i = 0; i < 3; i++) {
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.28 - i * 0.04, 8)),
        i % 2 === 0 ? p.sky : p.auroraGlow
      );
      pipe.position.set(-0.03 + i * 0.07, 0.55, 0);
      group.add(pipe);
    }
    group.add(base, arch, ring);
  } else if (id === 'ceramic-fish-fountain') {
    const basin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.36, 0.28, 0.2, 22)),
      lib.creamPorcelain
    );
    basin.position.y = 0.1;
    const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 20)), p.sky);
    pool.position.y = 0.19;
    const fishArch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.12, 0.036, 10, 18, Math.PI)),
      p.celadon
    );
    fishArch.position.y = 0.28;
    const ripple = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.012, 8, 22)), p.auroraGlow);
    ripple.rotation.x = Math.PI / 2;
    ripple.position.y = 0.21;
    group.add(basin, pool, fishArch, ripple);
  } else {
    // aurora-hearth-rug
    const rugBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.86, 0.88, 0.025, 32)),
      p.lilac
    );
    rugBase.position.y = 0.012;
    const trim = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.64, 0.8, 32)), p.auroraGlow);
    trim.rotation.x = -Math.PI / 2;
    trim.position.y = 0.028;
    const centerStar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.015, 6)),
      p.mint
    );
    centerStar.position.y = 0.026;
    group.add(rugBase, trim, centerStar);
  }

  if (stageScale !== 1) {
    group.scale.setScalar(stageScale);
  }
  return group;
}

export function buildWave2WishObject(
  id: CatWishId,
  lib: CatMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const group = new THREE.Group();
  const p = makePalette(trackMat);

  if (id === 'matcha-tea-wish') {
    const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.28, 0.05, 22)), lib.creamPorcelain);
    saucer.position.y = -0.12;
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.14, 0.24, 18)), lib.creamPorcelain);
    const tea = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 18)), p.celadon);
    tea.position.y = 0.11;
    group.add(saucer, cup, tea);
  } else if (id === 'harbor-salmon-wish') {
    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.3, 0.07, 22)), lib.creamPorcelain);
    plate.position.y = -0.08;
    const fillet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.11, 0.18)), lib.coralToy);
    fillet.position.y = 0.02;
    const herb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 6)), p.mint);
    herb.position.set(0.08, 0.09, 0.02);
    group.add(plate, fillet, herb);
  } else if (id === 'sunbeam-sill-wish') {
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.12, 0.42)), p.lanternGlow);
    cushion.position.y = -0.1;
    const sunDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 22)), p.gold);
    sunDisc.rotation.x = Math.PI / 2;
    sunDisc.position.set(0, 0.2, -0.08);
    group.add(cushion, sunDisc);
  } else if (id === 'origami-friend-wish') {
    const craneA = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), p.lilac);
    craneA.scale.set(0.9, 0.7, 1.4);
    craneA.position.set(-0.1, 0.04, 0);
    const craneB = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), p.mint);
    craneB.scale.set(0.9, 0.7, 1.4);
    craneB.position.set(0.16, 0.12, 0.04);
    group.add(craneA, craneB);
  } else if (id === 'stargazer-lantern-wish') {
    const frame = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 14)), p.lanternGlow);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14)), lib.woodDark);
    cap.position.y = 0.2;
    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), p.auroraGlow);
    star.position.set(0.22, 0.24, 0.06);
    group.add(frame, cap, star);
  } else {
    // rainbow-yarn-wish
    const ballA = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 18, 14)), p.mint);
    const wrapA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.23, 0.035, 8, 22)), lib.coralToy);
    wrapA.rotation.set(0.6, 0.4, 0);
    const wrapB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.23, 0.032, 8, 22)), p.lilac);
    wrapB.rotation.set(-0.5, 1.1, 0);
    group.add(ballA, wrapA, wrapB);
  }

  return group;
}
