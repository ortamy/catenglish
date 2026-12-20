import * as THREE from 'three';
import type { SeasonId } from '../engine/seasonalThemeEngine';
import type { CatRig } from './catModel';

export interface FooterSeasonalAccessoryRig {
  setSeason: (season: SeasonId) => void;
  update: (elapsed: number, isMoving: boolean, pace: number) => void;
  dispose: () => void;
}

/**
 * Builds composite PBR seasonal outfits for BOTH the footer 3D Cat and Mouse.
 * All geometries and materials are tracked and deterministically disposed on cleanup.
 */
export function attachFooterSeasonalAccessories(
  rig: CatRig,
  mouseGroup: THREE.Group
): FooterSeasonalAccessoryRig {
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

  // Shared tactile materials (high roughness felt/wool vs gloss sunglasses/metal)
  const crimsonWoolMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.88, metalness: 0.02 })
  );
  const creamWoolMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9, metalness: 0.02 })
  );
  const iceSkyWoolMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.85, metalness: 0.04 })
  );

  const springPetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.55, metalness: 0.05 })
  );
  const springCenterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.1 })
  );
  const springMintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ed3a7, roughness: 0.5, metalness: 0.06 })
  );

  const strawMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf3d08a, roughness: 0.84, metalness: 0.02 })
  );
  const tealBandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.45, metalness: 0.08 })
  );
  const shadeFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.45 })
  );
  const shadeLensMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.12, metalness: 0.72 })
  );

  const autumnRustMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.82, metalness: 0.04 })
  );
  const autumnGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.75, metalness: 0.06 })
  );
  const umbrellaCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.42,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const umbrellaRibMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.48, metalness: 0.15 })
  );
  const woodHandleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.62, metalness: 0.05 })
  );
  const brassTipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.78 })
  );

  // ---------------------------------------------------------------------------
  // CAT SEASONAL GROUPS
  // ---------------------------------------------------------------------------
  const catWinterHead = new THREE.Group();
  const catWinterBody = new THREE.Group();
  const catSpringHead = new THREE.Group();
  const catSpringBody = new THREE.Group();
  const catSummerHead = new THREE.Group();
  const catSummerBody = new THREE.Group();
  const catAutumnBody = new THREE.Group();

  // 1. WINTER CAT: ribbed pom-pom beanie + cozy crimson scarf
  {
    const brim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.065, 12, 24)),
      crimsonWoolMat
    );
    brim.rotation.x = Math.PI / 2;
    brim.position.set(0, 0.36, -0.02);

    const crown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.23, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      iceSkyWoolMat
    );
    crown.position.set(0, 0.36, -0.02);

    const stripe = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.195, 0.028, 10, 22)),
      creamWoolMat
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, 0.45, -0.02);

    const pomPom = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.085, 14, 12)),
      creamWoolMat
    );
    pomPom.position.set(0, 0.62, -0.03);

    catWinterHead.add(brim, crown, stripe, pomPom);
    rig.headGroup.add(catWinterHead);

    const scarfRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.072, 12, 26)),
      crimsonWoolMat
    );
    scarfRing.rotation.x = Math.PI / 2 + 0.12;
    scarfRing.position.set(0, 0.83, 0.03);

    const scarfTail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.32, 0.06)),
      crimsonWoolMat
    );
    scarfTail.position.set(0.15, 0.64, 0.33);
    scarfTail.rotation.set(-0.22, 0, -0.14);

    const scarfStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.146, 0.06, 0.066)),
      creamWoolMat
    );
    scarfStripe.position.set(0.16, 0.55, 0.35);
    scarfStripe.rotation.set(-0.22, 0, -0.14);

    catWinterBody.add(scarfRing, scarfTail, scarfStripe);
    rig.bodyPivot.add(catWinterBody);
  }

  // 2. SPRING CAT: blossom flower crown + pastel mint chest bow
  {
    const vine = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.25, 0.024, 10, 26)),
      springMintMat
    );
    vine.rotation.x = Math.PI / 2 + 0.08;
    vine.position.set(0, 0.37, 0.01);
    catSpringHead.add(vine);

    const blossomGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
    const centerGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 8));
    const flowerAngles = [-0.95, -0.45, 0, 0.45, 0.95];
    flowerAngles.forEach((ang, idx) => {
      const x = Math.sin(ang) * 0.255;
      const z = Math.cos(ang) * 0.255 + 0.02;
      const petal = new THREE.Mesh(blossomGeo, idx % 2 === 0 ? springPetalMat : springMintMat);
      petal.scale.set(1.1, 0.55, 1.1);
      petal.position.set(x, 0.39, z);
      const center = new THREE.Mesh(centerGeo, springCenterMat);
      center.position.set(x, 0.405, z + 0.01);
      catSpringHead.add(petal, center);
    });
    rig.headGroup.add(catSpringHead);

    const bowLoopGeo = trackGeo(new THREE.SphereGeometry(0.075, 12, 10));
    const leftBow = new THREE.Mesh(bowLoopGeo, springMintMat);
    leftBow.scale.set(1.25, 0.72, 0.45);
    leftBow.position.set(-0.08, 0.81, 0.37);
    leftBow.rotation.z = 0.25;
    const rightBow = new THREE.Mesh(bowLoopGeo, springMintMat);
    rightBow.scale.set(1.25, 0.72, 0.45);
    rightBow.position.set(0.08, 0.81, 0.37);
    rightBow.rotation.z = -0.25;
    const bowKnot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.044, 10, 8)),
      springPetalMat
    );
    bowKnot.position.set(0, 0.81, 0.39);
    catSpringBody.add(leftBow, rightBow, bowKnot);
    rig.bodyPivot.add(catSpringBody);
  }

  // 3. SUMMER CAT: woven straw sunhat + cool sunglasses + teal coastal bandana
  {
    const brim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.47, 0.51, 0.025, 28)),
      strawMat
    );
    brim.position.set(0, 0.39, 0.02);
    brim.rotation.x = 0.08;

    const crown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.27, 0.16, 24)),
      strawMat
    );
    crown.position.set(0, 0.47, 0.01);
    crown.rotation.x = 0.08;

    const ribbon = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.268, 0.275, 0.045, 24)),
      tealBandMat
    );
    ribbon.position.set(0, 0.425, 0.015);
    ribbon.rotation.x = 0.08;

    // Sunglasses over cat eyes
    const bridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.022, 0.022)),
      shadeFrameMat
    );
    bridge.position.set(0, 0.065, 0.455);
    const lensGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.095, 0.026));
    const leftLens = new THREE.Mesh(lensGeo, shadeLensMat);
    leftLens.position.set(-0.145, 0.055, 0.45);
    leftLens.rotation.y = -0.14;
    const rightLens = new THREE.Mesh(lensGeo, shadeLensMat);
    rightLens.position.set(0.145, 0.055, 0.45);
    rightLens.rotation.y = 0.14;

    catSummerHead.add(brim, crown, ribbon, bridge, leftLens, rightLens);
    rig.headGroup.add(catSummerHead);

    const bandanaRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.305, 0.052, 10, 24)),
      tealBandMat
    );
    bandanaRing.rotation.x = Math.PI / 2 + 0.12;
    bandanaRing.position.set(0, 0.82, 0.03);

    const bandanaV = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.15, 0.22, 4)),
      tealBandMat
    );
    bandanaV.rotation.x = Math.PI - 0.25;
    bandanaV.rotation.y = Math.PI / 4;
    bandanaV.position.set(0, 0.72, 0.35);

    catSummerBody.add(bandanaRing, bandanaV);
    rig.bodyPivot.add(catSummerBody);
  }

  // 4. AUTUMN CAT: warm amber/rust scarf + held autumn umbrella
  let umbrellaSwingRoot: THREE.Group | null = null;
  let scarfTailRef: THREE.Mesh | null = null;
  {
    const scarfRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.072, 12, 26)),
      autumnRustMat
    );
    scarfRing.rotation.x = Math.PI / 2 + 0.14;
    scarfRing.position.set(0, 0.83, 0.03);

    const scarfTail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.062)),
      autumnRustMat
    );
    scarfTail.position.set(0.16, 0.64, 0.33);
    scarfTail.rotation.set(-0.22, 0, -0.15);
    scarfTailRef = scarfTail;

    const scarfGoldTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.146, 0.065, 0.068)),
      autumnGoldMat
    );
    scarfGoldTrim.position.set(0, -0.11, 0);
    scarfTail.add(scarfGoldTrim);

    // Umbrella anchored cleanly beside/into left paw grip (-0.40, 0.42, 0.22)
    const umbrellaPivot = new THREE.Group();
    umbrellaPivot.position.set(-0.41, 0.42, 0.2);
    umbrellaPivot.rotation.set(-0.08, 0.06, -0.22);
    umbrellaSwingRoot = umbrellaPivot;

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.16, 0),
      new THREE.Vector3(0, -0.02, 0),
      new THREE.Vector3(-0.035, -0.11, 0),
      new THREE.Vector3(-0.1, -0.085, 0),
    ]);
    const handle = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(handleCurve, 14, 0.024, 8, false)),
      woodHandleMat
    );

    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.017, 0.017, 1.18, 10)),
      umbrellaRibMat
    );
    shaft.position.set(0, 0.72, 0);

    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.68, 0.28, 8, 1, true)),
      umbrellaCanopyMat
    );
    canopy.position.set(0, 1.15, 0);

    // Gold trim ring & top finial tip on umbrella
    const canopyCap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.24, 0.09, 8)),
      autumnGoldMat
    );
    canopyCap.position.set(0, 1.25, 0);

    const topTip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.024, 0.12, 8)),
      brassTipMat
    );
    topTip.position.set(0, 1.33, 0);

    umbrellaPivot.add(handle, shaft, canopy, canopyCap, topTip);
    catAutumnBody.add(scarfRing, scarfTail, umbrellaPivot);
    rig.bodyPivot.add(catAutumnBody);
  }

  // ---------------------------------------------------------------------------
  // MOUSE SEASONAL GROUPS (mouseGroup is scaled 1.16, body at y=0.075, head y=0.095,z=0.12)
  // ---------------------------------------------------------------------------
  const mouseWinter = new THREE.Group();
  const mouseSpring = new THREE.Group();
  const mouseSummer = new THREE.Group();
  const mouseAutumn = new THREE.Group();

  // Winter Mouse: mini knit cap + red scarf
  {
    const capDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      iceSkyWoolMat
    );
    capDome.position.set(0, 0.155, 0.125);
    const capBrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.054, 0.016, 8, 18)),
      crimsonWoolMat
    );
    capBrim.rotation.x = Math.PI / 2;
    capBrim.position.set(0, 0.155, 0.125);
    const capPom = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.022, 8, 8)),
      creamWoolMat
    );
    capPom.position.set(0, 0.215, 0.125);

    const scarf = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.018, 8, 18)),
      crimsonWoolMat
    );
    scarf.rotation.x = Math.PI / 2 + 0.15;
    scarf.position.set(0, 0.09, 0.075);

    mouseWinter.add(capDome, capBrim, capPom, scarf);
    mouseGroup.add(mouseWinter);
  }

  // Spring Mouse: blossom petal cap + pastel mint ribbon
  {
    const petalCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.04, 0.024, 6)),
      springPetalMat
    );
    petalCap.position.set(0, 0.168, 0.128);
    const petalCore = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.02, 8, 8)),
      springCenterMat
    );
    petalCore.position.set(0, 0.18, 0.128);

    const ribbon = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.066, 0.015, 8, 18)),
      springMintMat
    );
    ribbon.rotation.x = Math.PI / 2 + 0.15;
    ribbon.position.set(0, 0.088, 0.075);

    mouseSpring.add(petalCap, petalCore, ribbon);
    mouseGroup.add(mouseSpring);
  }

  // Summer Mouse: mini straw sun cap + tiny cool sunglasses
  {
    const capBrim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 0.01, 16)),
      strawMat
    );
    capBrim.position.set(0, 0.162, 0.13);
    const capCrown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.055, 0.036, 14)),
      strawMat
    );
    capCrown.position.set(0, 0.182, 0.128);
    const band = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.057, 0.012, 14)),
      tealBandMat
    );
    band.position.set(0, 0.17, 0.128);

    const shades = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.092, 0.022, 0.015)),
      shadeLensMat
    );
    shades.position.set(0, 0.118, 0.184);

    mouseSummer.add(capBrim, capCrown, band, shades);
    mouseGroup.add(mouseSummer);
  }

  // Autumn Mouse: cozy acorn cap + warm amber scarf
  {
    const acornCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.06, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      woodHandleMat
    );
    acornCap.position.set(0, 0.156, 0.126);
    const acornStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.032, 8)),
      umbrellaRibMat
    );
    acornStem.position.set(0, 0.222, 0.126);
    acornStem.rotation.z = 0.2;

    const scarf = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.018, 8, 18)),
      autumnRustMat
    );
    scarf.rotation.x = Math.PI / 2 + 0.15;
    scarf.position.set(0, 0.09, 0.075);

    const scarfKnot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.048, 0.018)),
      autumnGoldMat
    );
    scarfKnot.position.set(0.025, 0.068, 0.13);

    mouseAutumn.add(acornCap, acornStem, scarf, scarfKnot);
    mouseGroup.add(mouseAutumn);
  }

  let activeSeason: SeasonId = 'autumn';

  const setSeason = (season: SeasonId) => {
    activeSeason = season;
    catWinterHead.visible = season === 'winter';
    catWinterBody.visible = season === 'winter';
    catSpringHead.visible = season === 'spring';
    catSpringBody.visible = season === 'spring';
    catSummerHead.visible = season === 'summer';
    catSummerBody.visible = season === 'summer';
    catAutumnBody.visible = season === 'autumn';

    mouseWinter.visible = season === 'winter';
    mouseSpring.visible = season === 'spring';
    mouseSummer.visible = season === 'summer';
    mouseAutumn.visible = season === 'autumn';
  };

  setSeason('autumn');

  const update = (elapsed: number, isMoving: boolean, pace: number) => {
    const breeze = Math.sin(elapsed * 1.9);
    if (umbrellaSwingRoot && activeSeason === 'autumn') {
      const tiltBoost = isMoving ? 0.16 * pace : 0;
      umbrellaSwingRoot.rotation.set(
        -0.08 + breeze * 0.035 + tiltBoost,
        0.06,
        -0.22 - tiltBoost * 0.7 + Math.cos(elapsed * 1.5) * 0.025
      );
    }
    if (scarfTailRef && activeSeason === 'autumn') {
      scarfTailRef.rotation.set(
        -0.22 - (isMoving ? 0.25 : 0),
        0,
        -0.15 + breeze * (isMoving ? 0.12 : 0.04)
      );
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return {
    setSeason,
    update,
    dispose,
  };
}
