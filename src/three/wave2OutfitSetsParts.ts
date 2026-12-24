import * as THREE from 'three';
import type { CatMaterialLibrary } from './catMaterials';
import type { NewOutfitSetPartsInput, NewOutfitSetPawCuffs } from './newOutfitSetsParts';

export interface Wave2OutfitAnimHandles {
  auroraHaloRingA: THREE.Mesh;
  auroraHaloRingB: THREE.Mesh;
  auroraStars: THREE.Mesh[];
  cloudTeaSteamWisps: THREE.Mesh[];
  origamiWingL: THREE.Group;
  origamiWingR: THREE.Group;
  dawnCloakPivot: THREE.Group;
  kiteTailNodes: THREE.Mesh[];
  lanternFireflies: THREE.Mesh[];
}

export interface Wave2OutfitSetParts {
  head: {
    cloudTeaBeret: THREE.Group;
    origamiCraneCrest: THREE.Group;
    mossTerraceCap: THREE.Group;
    waffleBeret: THREE.Group;
    auroraHalos: THREE.Group;
    dawnBrassAstrolabe: THREE.Group;
    sakuraPetalSpecs: THREE.Group;
    pearlCatMask: THREE.Group;
    amberTeaMonocle: THREE.Group;
  };
  body: {
    cloudTeaCardigan: THREE.Group;
    origamiKimonoWrap: THREE.Group;
    mossTerraceSweater: THREE.Group;
    cloudTeaTeapotCharm: THREE.Group;
    dawnCompassCollar: THREE.Group;
    mossTerraceScarf: THREE.Group;
    matchaBellRibbon: THREE.Group;
    celadonJadeAmulet: THREE.Group;
    lavenderShawlWrap: THREE.Group;
    cloudTeaSteamTray: THREE.Group;
    origamiPaperWings: THREE.Group;
    dawnStarCloak: THREE.Group;
    mossTerracePlanter: THREE.Group;
    kiteWindPack: THREE.Group;
    lanternFireflyPack: THREE.Group;
  };
  sleeves: {
    cloudTeaCardiganSleeveL: THREE.Group;
    cloudTeaCardiganSleeveR: THREE.Group;
    origamiKimonoSleeveL: THREE.Group;
    origamiKimonoSleeveR: THREE.Group;
    mossTerraceSweaterSleeveL: THREE.Group;
    mossTerraceSweaterSleeveR: THREE.Group;
  };
  pawCuffs: {
    origamiRibbonCuffs: NewOutfitSetPawCuffs;
    dawnStarMittens: NewOutfitSetPawCuffs;
    cloudPawWarmers: NewOutfitSetPawCuffs;
    moonstoneBangles: NewOutfitSetPawCuffs;
  };
  animated: Wave2OutfitAnimHandles;
  dispose: () => void;
}

export function buildWave2OutfitSetParts(input: NewOutfitSetPartsInput): Wave2OutfitSetParts {
  const { mats, trackGeo, buildBeretAssembly, createTailoredCoatShellGeo, buildArmSleeve } = input;
  const localMaterials: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  const hidden = () => {
    const g = new THREE.Group();
    g.visible = false;
    return g;
  };
  const ball = (r: number) => trackGeo(new THREE.SphereGeometry(r, 10, 8));

  // Pastel matte palette (low emissive <= 0.35 to preserve WCAG/canvas contrast)
  const cloudMintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa7f3d0, roughness: 0.78, metalness: 0.02 })
  );
  const creamFoamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.82, metalness: 0.0 })
  );
  const celadonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.55, metalness: 0.06 })
  );
  const origamiLilacMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xddd6fe, roughness: 0.74, metalness: 0.02 })
  );
  const origamiIvoryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02 })
  );
  const origamiTealMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.65, metalness: 0.04 })
  );
  const mossSageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b9e78, roughness: 0.84, metalness: 0.0 })
  );
  const mossDeepMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4d7c5c, roughness: 0.82, metalness: 0.02 })
  );
  const dawnIndigoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.66, metalness: 0.14 })
  );
  const dawnBrassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.58 })
  );
  const waffleGoldenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf6c270, roughness: 0.78, metalness: 0.02 })
  );
  const auroraRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.28,
      metalness: 0.22,
    })
  );
  const auroraMintGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.32,
      roughness: 0.25,
      metalness: 0.15,
    })
  );
  const sakuraRoseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.52, metalness: 0.1 })
  );
  const roseGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6a8a8, roughness: 0.32, metalness: 0.5 })
  );
  const pearlSoftMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.24, metalness: 0.12 })
  );
  const steamWispMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.68,
    })
  );
  const lanternWarmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.34,
      roughness: 0.5,
      metalness: 0.0,
    })
  );
  const moonstoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.24,
    })
  );

  // ===========================================================================
  // HEAD & FACE PIECES (9 total)
  // ===========================================================================

  // 1. Cloud Tea Beret
  const cloudTeaBeret = buildBeretAssembly(cloudMintMat, creamFoamMat, celadonMat, dawnBrassMat);
  cloudTeaBeret.visible = false;
  cloudTeaBeret.position.set(0.06, 0.42, 0.01);
  cloudTeaBeret.rotation.set(0.05, 0, -0.18);
  const cloudCurlA = new THREE.Mesh(ball(0.032), pearlSoftMat);
  cloudCurlA.position.set(0.15, 0.06, 0.21);
  const cloudCurlB = new THREE.Mesh(ball(0.024), pearlSoftMat);
  cloudCurlB.position.set(0.185, 0.048, 0.195);
  cloudTeaBeret.add(cloudCurlA, cloudCurlB);

  // 2. Origami Crane Crest
  const origamiCraneCrest = hidden();
  origamiCraneCrest.position.set(0, 0.46, 0.02);
  const craneBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.18, 0.014, 8, 22)),
    origamiTealMat
  );
  craneBand.rotation.x = Math.PI / 2;
  craneBand.position.y = -0.02;
  const craneBody = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.078, 0)), origamiIvoryMat);
  craneBody.scale.set(0.85, 0.72, 1.45);
  craneBody.position.y = 0.04;
  const craneNeck = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.026, 0.14, 4)), origamiLilacMat);
  craneNeck.position.set(0, 0.1, 0.085);
  craneNeck.rotation.x = 0.48;
  const craneWingGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.014, 0.09));
  const craneWingL = new THREE.Mesh(craneWingGeo, origamiLilacMat);
  craneWingL.position.set(-0.09, 0.075, 0);
  craneWingL.rotation.set(0.08, -0.22, 0.36);
  const craneWingR = new THREE.Mesh(craneWingGeo, origamiLilacMat);
  craneWingR.position.set(0.09, 0.075, 0);
  craneWingR.rotation.set(0.08, 0.22, -0.36);
  origamiCraneCrest.add(craneBand, craneBody, craneNeck, craneWingL, craneWingR);

  // 3. Moss Terrace Cap
  const mossTerraceCap = hidden();
  mossTerraceCap.position.set(0, 0.41, 0.02);
  const capCrown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    mossSageMat
  );
  capCrown.scale.set(1.02, 0.78, 1.06);
  const capBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.26, 0.28, 0.022, 22, 1, false, -Math.PI * 0.42, Math.PI * 0.84)),
    creamFoamMat
  );
  capBrim.position.set(0, 0.01, 0.13);
  capBrim.rotation.x = 0.12;
  const sproutPin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.024, 0.065, 6)), celadonMat);
  sproutPin.position.set(0, 0.09, 0.23);
  sproutPin.rotation.x = 0.35;
  mossTerraceCap.add(capCrown, capBrim, sproutPin);

  // 4. Waffle Beret
  const waffleBeret = buildBeretAssembly(waffleGoldenMat, creamFoamMat, mats.woodWarm, dawnBrassMat);
  waffleBeret.visible = false;
  waffleBeret.position.set(-0.06, 0.42, 0.01);
  waffleBeret.rotation.set(0.05, 0, 0.2);
  const butterPat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.032, 0.08)), creamFoamMat);
  butterPat.position.set(0, 0.13, 0);
  butterPat.rotation.y = 0.42;
  waffleBeret.add(butterPat);

  // 5. Aurora Halos
  const auroraHalos = hidden();
  auroraHalos.position.set(0, 0.58, 0);
  const auroraHaloRingA = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.016, 8, 32)),
    auroraRingMat
  );
  auroraHaloRingA.rotation.set(Math.PI / 2 - 0.16, 0.18, 0);
  const auroraHaloRingB = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.012, 8, 28)),
    auroraMintGlowMat
  );
  auroraHaloRingB.rotation.set(Math.PI / 2 + 0.18, -0.22, 0);
  auroraHaloRingB.position.y = 0.06;
  const auroraStars: THREE.Mesh[] = [];
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.028, 0));
  for (let i = 0; i < 4; i++) {
    const star = new THREE.Mesh(starGeo, auroraMintGlowMat);
    const a = (i / 4) * Math.PI * 2;
    star.position.set(Math.cos(a) * 0.34, 0.03, Math.sin(a) * 0.34);
    auroraHalos.add(star);
    auroraStars.push(star);
  }
  auroraHalos.add(auroraHaloRingA, auroraHaloRingB);

  // 6. Dawn Brass Astrolabe (open ring framing right eye cleanly without blocking raycast)
  const dawnBrassAstrolabe = hidden();
  const astroRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.112, 0.013, 10, 26)),
    dawnBrassMat
  );
  astroRim.position.set(0.16, 0.02, 0.46);
  const astroOuterArc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.138, 0.008, 8, 20, Math.PI * 0.72)),
    auroraMintGlowMat
  );
  astroOuterArc.position.set(0.16, 0.02, 0.462);
  astroOuterArc.rotation.z = -0.35;
  const astroPointer = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.022, 0)), dawnBrassMat);
  astroPointer.position.set(0.275, 0.08, 0.465);
  const astroTemple = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.014, 0.3)), dawnBrassMat);
  astroTemple.position.set(0.275, 0.03, 0.31);
  dawnBrassAstrolabe.add(astroRim, astroOuterArc, astroPointer, astroTemple);

  // 7. Sakura Petal Specs (open round sakura rims around eyes + temple petals)
  const sakuraPetalSpecs = hidden();
  const specRimGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.013, 10, 26));
  const petalGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 6));
  const specTempleGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.014, 0.3));
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(specRimGeo, roseGoldMat);
    rim.position.set(s * 0.16, 0.02, 0.46);
    const petal = new THREE.Mesh(petalGeo, sakuraRoseMat);
    petal.scale.set(1.1, 0.75, 0.35);
    petal.position.set(s * 0.272, 0.075, 0.464);
    const arm = new THREE.Mesh(specTempleGeo, roseGoldMat);
    arm.position.set(s * 0.275, 0.03, 0.31);
    sakuraPetalSpecs.add(rim, petal, arm);
  }
  const specBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.014, 0.014)), roseGoldMat);
  specBridge.position.set(0, 0.035, 0.465);
  sakuraPetalSpecs.add(specBridge);

  // 8. Pearl Cat Mask (winged forehead & cheek filigree leaving eye forward axes open)
  const pearlCatMask = hidden();
  const maskBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.04, 0.02)), pearlSoftMat);
  maskBridge.position.set(0, 0.08, 0.46);
  const maskBrowGeo = trackGeo(new THREE.TorusGeometry(0.125, 0.016, 8, 18, Math.PI * 0.85));
  const maskCheekGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
  for (const s of [-1, 1]) {
    const browArc = new THREE.Mesh(maskBrowGeo, pearlSoftMat);
    browArc.position.set(s * 0.16, 0.055, 0.455);
    browArc.rotation.z = s > 0 ? 0.12 : Math.PI - 0.12 - Math.PI * 0.85;
    const cheekWing = new THREE.Mesh(maskCheekGeo, auroraMintGlowMat);
    cheekWing.scale.set(1.3, 0.48, 0.38);
    cheekWing.position.set(s * 0.275, -0.04, 0.43);
    cheekWing.rotation.z = s * 0.35;
    const pearlGem = new THREE.Mesh(ball(0.018), pearlSoftMat);
    pearlGem.position.set(s * 0.285, 0.095, 0.455);
    pearlCatMask.add(browArc, cheekWing, pearlGem);
  }
  pearlCatMask.add(maskBridge);

  // 9. Amber Tea Monocle (open ring right eye + hanging tea-bead chain)
  const amberTeaMonocle = hidden();
  const monoRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.013, 10, 26)),
    dawnBrassMat
  );
  monoRim.position.set(0.16, 0.02, 0.46);
  const monoChain = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.11, 0.01)),
    dawnBrassMat
  );
  monoChain.position.set(0.27, -0.06, 0.45);
  const teaBead = new THREE.Mesh(ball(0.022), celadonMat);
  teaBead.position.set(0.27, -0.12, 0.45);
  amberTeaMonocle.add(monoRim, monoChain, teaBead);

  // ===========================================================================
  // TOPS + MATCHED SLEEVES (3 total)
  // ===========================================================================

  // 10. Cloud Tea Cardigan
  const cloudTeaCardigan = hidden();
  const teaCoatMesh = new THREE.Mesh(createTailoredCoatShellGeo(0.032, 0.16, 0.19), cloudMintMat);
  teaCoatMesh.scale.set(1.02, 1.0, 0.92);
  teaCoatMesh.castShadow = true;
  const teaCollarTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.305, 0.028, 10, 26)),
    creamFoamMat
  );
  teaCollarTrim.rotation.x = Math.PI / 2;
  teaCollarTrim.scale.set(1.05, 0.95, 1.0);
  teaCollarTrim.position.set(0, 0.85, 0.01);
  cloudTeaCardigan.add(teaCoatMesh, teaCollarTrim);
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(ball(0.024), pearlSoftMat);
    btn.position.set(0, 0.68 - i * 0.16, 0.45 - i * 0.01);
    cloudTeaCardigan.add(btn);
  }

  // 11. Origami Kimono Wrap
  const origamiKimonoWrap = hidden();
  const kimonoMesh = new THREE.Mesh(createTailoredCoatShellGeo(0.034, 0.15, 0.15), origamiLilacMat);
  kimonoMesh.scale.set(1.02, 1.0, 0.92);
  kimonoMesh.castShadow = true;
  const kimonoObi = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.475, 0.495, 0.13, 24)),
    origamiTealMat
  );
  kimonoObi.position.set(0, 0.44, 0);
  kimonoObi.scale.set(1.03, 1, 0.93);
  const kimonoLapelL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.42, 0.04)),
    origamiIvoryMat
  );
  kimonoLapelL.position.set(-0.07, 0.66, 0.39);
  kimonoLapelL.rotation.z = -0.34;
  const kimonoLapelR = kimonoLapelL.clone();
  kimonoLapelR.position.x = 0.07;
  kimonoLapelR.rotation.z = 0.34;
  origamiKimonoWrap.add(kimonoMesh, kimonoObi, kimonoLapelL, kimonoLapelR);

  // 12. Moss Terrace Sweater
  const mossTerraceSweater = hidden();
  const mossCoatMesh = new THREE.Mesh(createTailoredCoatShellGeo(0.032, 0.17, 0.12), mossSageMat);
  mossCoatMesh.scale.set(1.02, 1.0, 0.92);
  mossCoatMesh.castShadow = true;
  const mossHem = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.47, 0.024, 8, 28)),
    creamFoamMat
  );
  mossHem.rotation.x = Math.PI / 2;
  mossHem.scale.set(1.02, 0.92, 1);
  mossHem.position.y = 0.18;
  const mossPatch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), celadonMat);
  mossPatch.scale.set(1.2, 0.7, 0.35);
  mossPatch.position.set(0.16, 0.64, 0.415);
  mossTerraceSweater.add(mossCoatMesh, mossHem, mossPatch);

  const sleeves = {
    cloudTeaCardiganSleeveL: buildArmSleeve(-1, cloudMintMat, creamFoamMat, true),
    cloudTeaCardiganSleeveR: buildArmSleeve(1, cloudMintMat, creamFoamMat, true),
    origamiKimonoSleeveL: buildArmSleeve(-1, origamiLilacMat, origamiTealMat),
    origamiKimonoSleeveR: buildArmSleeve(1, origamiLilacMat, origamiTealMat),
    mossTerraceSweaterSleeveL: buildArmSleeve(-1, mossSageMat, creamFoamMat, true),
    mossTerraceSweaterSleeveR: buildArmSleeve(1, mossSageMat, creamFoamMat, true),
  };

  // ===========================================================================
  // NECKWEAR (6 total, on bodyPivot)
  // ===========================================================================

  // 13. Cloud Tea Teapot Charm
  const cloudTeaTeapotCharm = hidden();
  const potRibbon = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.285, 0.02, 8, 24)),
    celadonMat
  );
  potRibbon.rotation.x = Math.PI / 2;
  potRibbon.scale.set(1.04, 0.95, 1);
  potRibbon.position.set(0, 0.85, 0.01);
  const miniPotBody = new THREE.Mesh(ball(0.062), pearlSoftMat);
  miniPotBody.position.set(0, 0.73, 0.35);
  const miniPotLid = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), celadonMat);
  miniPotLid.position.set(0, 0.785, 0.35);
  cloudTeaTeapotCharm.add(potRibbon, miniPotBody, miniPotLid);

  // 14. Dawn Compass Collar
  const dawnCompassCollar = hidden();
  const compassStrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.29, 0.024, 8, 24)),
    dawnIndigoMat
  );
  compassStrap.rotation.x = Math.PI / 2;
  compassStrap.scale.set(1.04, 0.95, 1);
  compassStrap.position.set(0, 0.85, 0.01);
  const compassDial = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.026, 18)),
    dawnBrassMat
  );
  compassDial.rotation.x = Math.PI / 2;
  compassDial.position.set(0, 0.74, 0.35);
  const compassGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.026, 0)),
    auroraMintGlowMat
  );
  compassGem.position.set(0, 0.74, 0.37);
  dawnCompassCollar.add(compassStrap, compassDial, compassGem);

  // 15. Moss Terrace Scarf
  const mossTerraceScarf = hidden();
  const mossScarfRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.305, 0.045, 10, 26)),
    mossSageMat
  );
  mossScarfRing.rotation.x = Math.PI / 2;
  mossScarfRing.scale.set(1.05, 0.95, 1);
  mossScarfRing.position.set(0, 0.84, 0.01);
  const mossScarfTail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.24, 0.042)),
    mossDeepMat
  );
  mossScarfTail.position.set(0.06, 0.69, 0.34);
  mossScarfTail.rotation.set(-0.22, 0, -0.1);
  mossTerraceScarf.add(mossScarfRing, mossScarfTail);

  // 16. Matcha Bell Ribbon
  const matchaBellRibbon = hidden();
  const matchaRibbonRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.285, 0.022, 8, 24)),
    celadonMat
  );
  matchaRibbonRing.rotation.x = Math.PI / 2;
  matchaRibbonRing.scale.set(1.04, 0.95, 1);
  matchaRibbonRing.position.set(0, 0.85, 0.01);
  const goldenBell = new THREE.Mesh(ball(0.056), dawnBrassMat);
  goldenBell.position.set(0, 0.73, 0.35);
  matchaBellRibbon.add(matchaRibbonRing, goldenBell);

  // 17. Celadon Jade Amulet
  const celadonJadeAmulet = hidden();
  const jadeCord = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.285, 0.018, 8, 24)),
    mats.woodWarm
  );
  jadeCord.rotation.x = Math.PI / 2;
  jadeCord.scale.set(1.04, 0.95, 1);
  jadeCord.position.set(0, 0.85, 0.01);
  const jadeDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.024, 20)),
    celadonMat
  );
  jadeDisc.rotation.x = Math.PI / 2;
  jadeDisc.position.set(0, 0.73, 0.35);
  const jadeBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.072, 0.012, 8, 20)),
    dawnBrassMat
  );
  jadeBezel.position.set(0, 0.73, 0.352);
  celadonJadeAmulet.add(jadeCord, jadeDisc, jadeBezel);

  // 18. Lavender Shawl Wrap
  const lavenderShawlWrap = hidden();
  const shawlLoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.325, 0.052, 10, 28)),
    origamiLilacMat
  );
  shawlLoop.rotation.x = Math.PI / 2;
  shawlLoop.scale.set(1.06, 0.96, 1);
  shawlLoop.position.set(0, 0.82, 0.01);
  const shawlClasp = new THREE.Mesh(ball(0.04), pearlSoftMat);
  shawlClasp.position.set(0, 0.77, 0.36);
  lavenderShawlWrap.add(shawlLoop, shawlClasp);

  // ===========================================================================
  // BACK GEAR (6 total, anchored strictly outside torso & skull, min.y > 0.05)
  // ===========================================================================

  // 19. Cloud Tea Steam Tray
  const cloudTeaSteamTray = hidden();
  cloudTeaSteamTray.position.set(0, 0.56, -0.58);
  const trayBoard = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.2, 0.045, 22)),
    mats.woodWarm
  );
  trayBoard.rotation.x = Math.PI / 2;
  const trayPot = new THREE.Mesh(ball(0.085), celadonMat);
  trayPot.position.set(-0.04, 0.02, -0.07);
  const trayCup = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.048, 0.036, 0.065, 14)),
    pearlSoftMat
  );
  trayCup.position.set(0.08, -0.02, -0.07);
  const cloudTeaSteamWisps: THREE.Mesh[] = [];
  const wispGeo = trackGeo(new THREE.SphereGeometry(0.04, 8, 8));
  for (let i = 0; i < 3; i++) {
    const wisp = new THREE.Mesh(wispGeo, steamWispMat);
    wisp.position.set(-0.02 + i * 0.04, 0.14 + i * 0.09, -0.09);
    cloudTeaSteamTray.add(wisp);
    cloudTeaSteamWisps.push(wisp);
  }
  cloudTeaSteamTray.add(trayBoard, trayPot, trayCup);

  // 20. Origami Paper Wings
  const origamiPaperWings = hidden();
  origamiPaperWings.position.set(0, 0.62, -0.54);
  const wingSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.05)), origamiTealMat);
  const origamiWingL = new THREE.Group();
  origamiWingL.position.set(-0.08, 0.02, -0.03);
  const wingPanelGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.24, 0.024));
  const wingLMesh = new THREE.Mesh(wingPanelGeo, origamiLilacMat);
  wingLMesh.position.set(-0.22, 0.06, -0.05);
  wingLMesh.rotation.set(-0.18, 0.28, 0.22);
  const wingLTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.02)), origamiIvoryMat);
  wingLTrim.position.set(-0.18, -0.05, -0.04);
  wingLTrim.rotation.set(-0.18, 0.28, -0.18);
  origamiWingL.add(wingLMesh, wingLTrim);

  const origamiWingR = new THREE.Group();
  origamiWingR.position.set(0.08, 0.02, -0.03);
  const wingRMesh = new THREE.Mesh(wingPanelGeo, origamiLilacMat);
  wingRMesh.position.set(0.22, 0.06, -0.05);
  wingRMesh.rotation.set(-0.18, -0.28, -0.22);
  const wingRTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.02)), origamiIvoryMat);
  wingRTrim.position.set(0.18, -0.05, -0.04);
  wingRTrim.rotation.set(-0.18, -0.28, 0.18);
  origamiWingR.add(wingRMesh, wingRTrim);
  origamiPaperWings.add(wingSpine, origamiWingL, origamiWingR);

  // 21. Dawn Star Cloak
  const dawnStarCloak = hidden();
  dawnStarCloak.position.set(0, 0.78, -0.5);
  const dawnCloakPivot = new THREE.Group();
  const cloakPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 0.58, 0.038)),
    dawnIndigoMat
  );
  cloakPanel.position.set(0, -0.29, -0.06);
  cloakPanel.rotation.x = 0.24;
  const cloakTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.042, 0.044)),
    dawnBrassMat
  );
  cloakTrim.position.set(0, -0.56, -0.125);
  cloakTrim.rotation.x = 0.24;
  const starEmblem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.062, 0)),
    auroraMintGlowMat
  );
  starEmblem.position.set(0, -0.26, -0.09);
  dawnCloakPivot.add(cloakPanel, cloakTrim, starEmblem);
  dawnStarCloak.add(dawnCloakPivot);

  // 22. Moss Terrace Planter
  const mossTerracePlanter = hidden();
  mossTerracePlanter.position.set(0, 0.56, -0.59);
  const planterBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.34, 0.24, 0.16)),
    mats.woodWarm
  );
  const mossMoundL = new THREE.Mesh(ball(0.1), mossSageMat);
  mossMoundL.position.set(-0.08, 0.12, 0);
  const mossMoundR = new THREE.Mesh(ball(0.11), celadonMat);
  mossMoundR.position.set(0.07, 0.13, -0.01);
  const tinySprout = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.03, 0.11, 6)), mossDeepMat);
  tinySprout.position.set(0, 0.22, 0);
  mossTerracePlanter.add(planterBox, mossMoundL, mossMoundR, tinySprout);

  // 23. Kite Wind Pack
  const kiteWindPack = hidden();
  kiteWindPack.position.set(0, 0.62, -0.57);
  const kiteDiamond = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.032, 4)),
    origamiTealMat
  );
  kiteDiamond.rotation.x = Math.PI / 2;
  kiteDiamond.scale.set(0.82, 1, 1.12);
  const kiteCenter = new THREE.Mesh(ball(0.045), sakuraRoseMat);
  kiteCenter.position.z = -0.02;
  const kiteTailNodes: THREE.Mesh[] = [];
  const tailRibbonGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.075, 0.02));
  for (let i = 0; i < 3; i++) {
    const knot = new THREE.Mesh(tailRibbonGeo, i % 2 === 0 ? sakuraRoseMat : creamFoamMat);
    knot.position.set(0, -0.24 - i * 0.1, -0.03 - i * 0.02);
    kiteWindPack.add(knot);
    kiteTailNodes.push(knot);
  }
  kiteWindPack.add(kiteDiamond, kiteCenter);

  // 24. Lantern Firefly Pack
  const lanternFireflyPack = hidden();
  lanternFireflyPack.position.set(0, 0.56, -0.58);
  const packRack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.28, 0.08)), mats.woodWarm);
  const backLantern = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 14, 12)),
    lanternWarmGlowMat
  );
  backLantern.scale.set(0.95, 1.2, 0.95);
  backLantern.position.set(0, 0.03, -0.1);
  const lanternFireflies: THREE.Mesh[] = [];
  const ffGeo = trackGeo(new THREE.SphereGeometry(0.024, 8, 8));
  for (let i = 0; i < 4; i++) {
    const ff = new THREE.Mesh(ffGeo, auroraMintGlowMat);
    const a = (i / 4) * Math.PI * 2;
    ff.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.18 + 0.04, -0.12);
    lanternFireflyPack.add(ff);
    lanternFireflies.push(ff);
  }
  lanternFireflyPack.add(packRack, backLantern);

  // ===========================================================================
  // PAW CUFFS (4 left/right pairs attached to leftArm / rightArm)
  // ===========================================================================

  const buildWave2PawPair = (
    mainMat: THREE.Material,
    trimMat: THREE.Material,
    accentMat: THREE.Material
  ): NewOutfitSetPawCuffs => {
    const group = hidden();
    const makeCuff = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.04, -0.14, 0.05);
      g.rotation.set(-0.2, 0, -side * 0.25);
      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.126, 0.142, 0.1, 18)),
        mainMat
      );
      band.position.y = -0.1;
      band.castShadow = true;
      const trim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.128, 0.014, 8, 20)),
        trimMat
      );
      trim.rotation.x = Math.PI / 2;
      trim.position.y = -0.06;
      const charm = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.022, 0)), accentMat);
      charm.position.set(0, -0.1, 0.135);
      g.add(band, trim, charm);
      return g;
    };
    const left = makeCuff(-1);
    const right = makeCuff(1);
    left.visible = true;
    right.visible = true;
    return { group, left, right };
  };

  const pawCuffs = {
    origamiRibbonCuffs: buildWave2PawPair(origamiLilacMat, origamiTealMat, origamiIvoryMat),
    dawnStarMittens: buildWave2PawPair(dawnIndigoMat, dawnBrassMat, auroraMintGlowMat),
    cloudPawWarmers: buildWave2PawPair(pearlSoftMat, cloudMintMat, dawnBrassMat),
    moonstoneBangles: buildWave2PawPair(moonstoneMat, pearlSoftMat, auroraRingMat),
  };

  return {
    head: {
      cloudTeaBeret,
      origamiCraneCrest,
      mossTerraceCap,
      waffleBeret,
      auroraHalos,
      dawnBrassAstrolabe,
      sakuraPetalSpecs,
      pearlCatMask,
      amberTeaMonocle,
    },
    body: {
      cloudTeaCardigan,
      origamiKimonoWrap,
      mossTerraceSweater,
      cloudTeaTeapotCharm,
      dawnCompassCollar,
      mossTerraceScarf,
      matchaBellRibbon,
      celadonJadeAmulet,
      lavenderShawlWrap,
      cloudTeaSteamTray,
      origamiPaperWings,
      dawnStarCloak,
      mossTerracePlanter,
      kiteWindPack,
      lanternFireflyPack,
    },
    sleeves,
    pawCuffs,
    animated: {
      auroraHaloRingA,
      auroraHaloRingB,
      auroraStars,
      cloudTeaSteamWisps,
      origamiWingL,
      origamiWingR,
      dawnCloakPivot,
      kiteTailNodes,
      lanternFireflies,
    },
    dispose: () => {
      localMaterials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Allocation-free animation tick for Wave 2 animated hats/backpieces.
 */
export function updateWave2OutfitAnimations(
  parts: Wave2OutfitSetParts | undefined,
  elapsedSec: number,
  isMoving: boolean,
  reducedMotion: boolean
): void {
  if (!parts) return;
  const anim = parts.animated;
  const safeT = Number.isFinite(elapsedSec) ? elapsedSec : 0;

  if (parts.head.auroraHalos.visible) {
    if (reducedMotion) {
      anim.auroraHaloRingA.rotation.set(Math.PI / 2 - 0.16, 0.18, 0);
      anim.auroraHaloRingB.rotation.set(Math.PI / 2 + 0.18, -0.22, 0);
      for (let i = 0; i < anim.auroraStars.length; i++) {
        const a = (i / anim.auroraStars.length) * Math.PI * 2;
        anim.auroraStars[i].position.set(Math.cos(a) * 0.34, 0.03, Math.sin(a) * 0.34);
      }
    } else {
      anim.auroraHaloRingA.rotation.z = Math.sin(safeT * 1.4) * 0.09;
      anim.auroraHaloRingB.rotation.z = -Math.sin(safeT * 1.7 + 0.4) * 0.11;
      for (let i = 0; i < anim.auroraStars.length; i++) {
        const a = safeT * 1.1 + (i / anim.auroraStars.length) * Math.PI * 2;
        anim.auroraStars[i].position.set(
          Math.cos(a) * 0.34,
          0.03 + Math.sin(safeT * 2.2 + i) * 0.028,
          Math.sin(a) * 0.34
        );
      }
    }
  }

  if (parts.body.cloudTeaSteamTray.visible) {
    for (let i = 0; i < anim.cloudTeaSteamWisps.length; i++) {
      const wisp = anim.cloudTeaSteamWisps[i];
      if (reducedMotion) {
        wisp.position.set(-0.02 + i * 0.04, 0.14 + i * 0.09, -0.09);
        wisp.scale.setScalar(1);
      } else {
        const u = ((safeT * 0.55) + i * 0.33) % 1;
        wisp.position.set(
          -0.02 + Math.sin(safeT * 2.2 + i * 1.4) * 0.035,
          0.11 + u * 0.24,
          -0.09 - u * 0.04
        );
        wisp.scale.setScalar(0.7 + Math.sin(u * Math.PI) * 0.55);
      }
    }
  }

  if (parts.body.origamiPaperWings.visible) {
    const flap = reducedMotion
      ? 0
      : Math.sin(safeT * (isMoving ? 7.2 : 2.6)) * (isMoving ? 0.14 : 0.06);
    anim.origamiWingL.rotation.z = flap;
    anim.origamiWingR.rotation.z = -flap;
  }

  if (parts.body.dawnStarCloak.visible) {
    anim.dawnCloakPivot.rotation.x = reducedMotion
      ? 0.06
      : (isMoving ? 0.14 : 0.04) + Math.sin(safeT * (isMoving ? 6.4 : 2.1)) * 0.05;
  }

  if (parts.body.kiteWindPack.visible) {
    for (let i = 0; i < anim.kiteTailNodes.length; i++) {
      const node = anim.kiteTailNodes[i];
      if (reducedMotion) {
        node.position.x = 0;
        node.rotation.z = 0;
      } else {
        const amp = 0.035 + i * 0.022;
        node.position.x = Math.sin(safeT * (isMoving ? 7.5 : 3.2) - i * 0.9) * amp;
        node.rotation.z = Math.cos(safeT * 3.2 - i * 0.9) * 0.22;
      }
    }
  }

  if (parts.body.lanternFireflyPack.visible) {
    for (let i = 0; i < anim.lanternFireflies.length; i++) {
      const ff = anim.lanternFireflies[i];
      if (reducedMotion) {
        const a = (i / anim.lanternFireflies.length) * Math.PI * 2;
        ff.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.18 + 0.04, -0.12);
      } else {
        const a = safeT * 1.15 + (i / anim.lanternFireflies.length) * Math.PI * 2;
        ff.position.set(
          Math.cos(a) * 0.25,
          Math.sin(a * 0.9 + i) * 0.16 + 0.05,
          -0.12 - Math.sin(a) * 0.04
        );
      }
    }
  }
}
