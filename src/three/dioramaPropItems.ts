import * as THREE from 'three';
import { ScenePropItem, SceneSpec } from '../types/learning';
import { CatMaterialLibrary } from './catMaterials';

export interface DioramaPropItemsHandle {
  group: THREE.Group;
  items: Partial<Record<ScenePropItem, THREE.Group>>;
  tableBowlGroup: THREE.Group;
  windowFrameGroup: THREE.Group;
  placeForScene: (spec: SceneSpec) => void;
  tickPropAnimation: (elapsed: number, reduced: boolean, spec: SceneSpec) => void;
  dispose: () => void;
}

export function buildDioramaPropItems(
  mats: CatMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): DioramaPropItemsHandle {
  const localMaterials: THREE.Material[] = [];
  const makeMat = (color: number, roughness = 0.65, metalness = 0.04, emissive = 0, emissiveIntensity = 0) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
    });
    localMaterials.push(m);
    return m;
  };

  const matAppleRed = makeMat(0xef4444, 0.34, 0.06);
  const matLeafGreen = makeMat(0x22c55e, 0.56, 0.02);
  const matWormMint = makeMat(0x6ee7b7, 0.45, 0.02);
  const matMouseGrey = makeMat(0xcbd5e1, 0.72, 0.02);
  const matMouseEar = makeMat(0xfda4af, 0.68, 0.02);
  const matDishWhite = makeMat(0xffffff, 0.28, 0.06);
  const matDishRim = makeMat(0x6ed3a7, 0.38, 0.05);
  const matStarGold = makeMat(0xfacc15, 0.32, 0.25, 0xfbbf24, 0.24);
  const matSunGold = makeMat(0xf59e0b, 0.38, 0.12, 0xfbbf24, 0.28);
  const matCakeFrosting = makeMat(0xfbcfe8, 0.56, 0.02);
  const matCakeSponge = makeMat(0xfde68a, 0.78, 0.0);
  const matSatchelTan = makeMat(0xc88a55, 0.68, 0.04);
  const matSoapPink = makeMat(0xfb7185, 0.48, 0.04);
  const matSoapFoam = makeMat(0xf0fdf9, 0.35, 0.02);

  const group = new THREE.Group();
  group.name = 'DioramaPropItems';

  // ------------------------------------------------------------------
  // TABLE COUNTER BOWL (for "green brush beside the bowl" on table-counter)
  // ------------------------------------------------------------------
  const tableBowlGroup = new THREE.Group();
  tableBowlGroup.visible = false;
  tableBowlGroup.position.set(0.46, 1.05, 0.04);
  const tbMat = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.018, 22)),
    mats.podiumWhite
  );
  tbMat.position.y = 0.009;
  const tbBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.17, 22)),
    mats.mintPrimary
  );
  tbBody.position.y = 0.095;
  tbBody.castShadow = true;
  const tbRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.23, 0.025, 10, 22)),
    mats.mintEdge
  );
  tbRim.rotation.x = Math.PI / 2;
  tbRim.position.y = 0.175;
  tableBowlGroup.add(tbMat, tbBody, tbRim);
  group.add(tableBowlGroup);

  // ------------------------------------------------------------------
  // 1. GREEN GROOMING BRUSH ('brush')
  // ------------------------------------------------------------------
  const brushGroup = new THREE.Group();
  const brushHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.056, 0.42, 14)),
    mats.mintEdge
  );
  brushHandle.rotation.z = Math.PI / 2;
  brushHandle.position.set(-0.26, 0.075, 0);
  brushHandle.castShadow = true;
  const brushEndCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.056, 12, 10)),
    mats.mintPrimary
  );
  brushEndCap.position.set(-0.47, 0.075, 0);
  const brushFerrule = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14)),
    mats.brassGold
  );
  brushFerrule.rotation.z = Math.PI / 2;
  brushFerrule.position.set(-0.04, 0.075, 0);
  const brushHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 16, 12)),
    mats.mintPrimary
  );
  brushHead.scale.set(1.38, 0.42, 1.0);
  brushHead.position.set(0.18, 0.075, 0);
  brushHead.castShadow = true;
  const brushPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.2)),
    mats.creamPorcelain
  );
  brushPad.position.set(0.18, 0.12, 0);
  brushGroup.add(brushHandle, brushEndCap, brushFerrule, brushHead, brushPad);

  const bristleGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.08, 6));
  [0.07, 0.14, 0.21, 0.28].forEach((bx) => {
    [-0.05, 0.05].forEach((bz) => {
      const tuft = new THREE.Mesh(bristleGeo, mats.creamPorcelain);
      tuft.position.set(bx, 0.17, bz);
      brushGroup.add(tuft);
    });
  });

  // ------------------------------------------------------------------
  // 2. MILK BOTTLE ('milk')
  // ------------------------------------------------------------------
  const milkGroup = new THREE.Group();
  const milkCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.125, 0.135, 0.34, 18)),
    mats.creamPorcelain
  );
  milkCore.position.y = 0.17;
  milkCore.castShadow = true;
  const milkShoulder = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.125, 0.12, 18)),
    mats.creamPorcelain
  );
  milkShoulder.position.y = 0.39;
  const milkGlassShell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.135, 0.145, 0.36, 18)),
    mats.glassSky
  );
  milkGlassShell.position.y = 0.18;
  const milkNeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.065, 0.09, 16)),
    mats.glassSky
  );
  milkNeck.position.y = 0.48;
  const milkCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.055, 16)),
    mats.coralToy
  );
  milkCap.position.y = 0.54;
  milkCap.castShadow = true;
  const milkBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.137, 0.137, 0.08, 18)),
    mats.mintPrimary
  );
  milkBand.position.y = 0.2;
  milkGroup.add(milkCore, milkShoulder, milkGlassShell, milkNeck, milkCap, milkBand);

  // ------------------------------------------------------------------
  // 3. HARDBOUND BOOK / NOTEBOOK ('book')
  // ------------------------------------------------------------------
  const bookGroup = new THREE.Group();
  const bookBottomCover = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.52)),
    mats.ceruleanCoat
  );
  bookBottomCover.position.y = 0.015;
  bookBottomCover.castShadow = true;
  const bookPages = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.09, 0.48)),
    mats.creamPorcelain
  );
  bookPages.position.set(0.01, 0.07, 0);
  const bookTopCover = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.52)),
    mats.mintPrimary
  );
  bookTopCover.position.y = 0.125;
  bookTopCover.castShadow = true;
  const bookSpine = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.045, 0.14, 0.52)),
    mats.ceruleanCoat
  );
  bookSpine.position.set(-0.2, 0.07, 0);
  const bookBookmark = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.012, 0.18)),
    mats.coralToy
  );
  bookBookmark.position.set(0.05, 0.08, 0.27);
  bookGroup.add(bookBottomCover, bookPages, bookTopCover, bookSpine, bookBookmark);

  // ------------------------------------------------------------------
  // 4. BRASS KEY ('key')
  // ------------------------------------------------------------------
  const keyGroup = new THREE.Group();
  const keyBow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.028, 10, 20)),
    mats.brassGold
  );
  keyBow.rotation.x = Math.PI / 2;
  keyBow.position.set(-0.18, 0.04, 0);
  keyBow.castShadow = true;
  const keyShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 12)),
    mats.brassGold
  );
  keyShaft.rotation.z = Math.PI / 2;
  keyShaft.position.set(0.08, 0.04, 0);
  keyShaft.castShadow = true;
  const keyTooth1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.045, 0.032, 0.08)),
    mats.brassGold
  );
  keyTooth1.position.set(0.21, 0.04, 0.05);
  const keyTooth2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.032, 0.06)),
    mats.brassGold
  );
  keyTooth2.position.set(0.13, 0.04, 0.04);
  keyGroup.add(keyBow, keyShaft, keyTooth1, keyTooth2);

  // ------------------------------------------------------------------
  // 5. YARN / BOUNCY BALL ('ball')
  // ------------------------------------------------------------------
  const ballGroup = new THREE.Group();
  const ballCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.21, 20, 16)),
    mats.plumAccent
  );
  ballCore.position.y = 0.21;
  ballCore.castShadow = true;
  const ballWrapA = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.205, 0.024, 8, 24)),
    mats.mintPrimary
  );
  ballWrapA.position.y = 0.21;
  ballWrapA.rotation.x = 0.7;
  const ballWrapB = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.205, 0.022, 8, 24)),
    mats.coralToy
  );
  ballWrapB.position.y = 0.21;
  ballWrapB.rotation.y = 0.9;
  const yarnTail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8)),
    mats.plumAccent
  );
  yarnTail.rotation.z = Math.PI / 2.2;
  yarnTail.position.set(0.25, 0.02, 0.14);
  ballGroup.add(ballCore, ballWrapA, ballWrapB, yarnTail);

  // ------------------------------------------------------------------
  // 6. WRAPPED GIFT BOX ('gift')
  // ------------------------------------------------------------------
  const giftGroup = new THREE.Group();
  const giftBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.32, 0.38)),
    mats.podiumWhite
  );
  giftBox.position.y = 0.16;
  giftBox.castShadow = true;
  const giftLid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.07, 0.42)),
    mats.mintPrimary
  );
  giftLid.position.y = 0.34;
  giftLid.castShadow = true;
  const ribbonX = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.43, 0.38, 0.07)),
    mats.coralToy
  );
  ribbonX.position.y = 0.19;
  const ribbonZ = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.07, 0.38, 0.43)),
    mats.coralToy
  );
  ribbonZ.position.y = 0.19;
  const bowL = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.065, 0.02, 8, 16)),
    mats.coralToy
  );
  bowL.position.set(-0.06, 0.41, 0);
  bowL.rotation.set(0.3, 0, 0.5);
  const bowR = bowL.clone();
  bowR.position.set(0.06, 0.41, 0);
  bowR.rotation.set(0.3, 0, -0.5);
  giftGroup.add(giftBox, giftLid, ribbonX, ribbonZ, bowL, bowR);

  // ------------------------------------------------------------------
  // 7. TEA CUP & SAUCER ('cup')
  // ------------------------------------------------------------------
  const cupGroup = new THREE.Group();
  const saucer = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.15, 0.035, 22)),
    mats.creamPorcelain
  );
  saucer.position.y = 0.018;
  saucer.castShadow = true;
  const cupBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.145, 0.105, 0.2, 20)),
    mats.creamPorcelain
  );
  cupBody.position.y = 0.13;
  cupBody.castShadow = true;
  const cupTea = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.016, 18)),
    mats.warmAmber
  );
  cupTea.position.y = 0.21;
  const cupHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.065, 0.018, 8, 16, Math.PI)),
    mats.mintPrimary
  );
  cupHandle.rotation.z = -Math.PI / 2;
  cupHandle.position.set(0.145, 0.14, 0);
  const steamWisp1 = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.036, 10, 10)),
    mats.steamWispMat
  );
  steamWisp1.position.set(-0.025, 0.31, 0);
  steamWisp1.scale.set(0.85, 1.45, 0.85);
  const steamWisp2 = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.044, 10, 10)),
    mats.steamWispMat
  );
  steamWisp2.position.set(0.03, 0.42, 0.015);
  steamWisp2.scale.set(0.9, 1.55, 0.9);
  const steamWisp3 = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.038, 10, 10)),
    mats.steamWispMat
  );
  steamWisp3.position.set(-0.015, 0.54, -0.01);
  steamWisp3.scale.set(0.95, 1.35, 0.95);
  cupGroup.add(saucer, cupBody, cupTea, cupHandle, steamWisp1, steamWisp2, steamWisp3);

  // ------------------------------------------------------------------
  // 8. COZY UMBRELLA ('umbrella')
  // ------------------------------------------------------------------
  const umbrellaGroup = new THREE.Group();
  const umbShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 10)),
    mats.woodDark
  );
  umbShaft.position.y = 0.42;
  const umbCanopy = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.26, 0.42, 14)),
    mats.mintPrimary
  );
  umbCanopy.position.y = 0.56;
  umbCanopy.castShadow = true;
  const umbTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.25, 0.02, 8, 18)),
    mats.coralToy
  );
  umbTrim.rotation.x = Math.PI / 2;
  umbTrim.position.y = 0.36;
  const umbHook = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.07, 0.02, 8, 16, Math.PI)),
    mats.woodDark
  );
  umbHook.rotation.z = Math.PI;
  umbHook.position.set(0.07, 0.08, 0);
  umbrellaGroup.add(umbShaft, umbCanopy, umbTrim, umbHook);
  umbrellaGroup.rotation.z = -0.24;

  // ------------------------------------------------------------------
  // 9. DESK LAMP ('lamp')
  // ------------------------------------------------------------------
  const lampGroup = new THREE.Group();
  const lampBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.05, 18)),
    mats.mintEdge
  );
  lampBase.position.y = 0.025;
  lampBase.castShadow = true;
  const lampStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 10)),
    mats.brassGold
  );
  lampStem.position.set(-0.04, 0.24, 0);
  lampStem.rotation.z = -0.18;
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.19, 0.2, 16)),
    mats.mintPrimary
  );
  lampShade.position.set(0.06, 0.48, 0);
  lampShade.rotation.z = -0.35;
  lampShade.castShadow = true;
  const lampBulb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.068, 12, 10)),
    mats.warmAmber
  );
  lampBulb.position.set(0.09, 0.39, 0);
  lampGroup.add(lampBase, lampStem, lampShade, lampBulb);

  // ------------------------------------------------------------------
  // 10. WAX-SEALED LETTER ('letter')
  // ------------------------------------------------------------------
  const letterGroup = new THREE.Group();
  const envBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.28)),
    mats.creamPorcelain
  );
  envBody.position.y = 0.02;
  envBody.castShadow = true;
  const envFlap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.16, 4)),
    mats.mintBook
  );
  envFlap.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  envFlap.scale.set(1.2, 0.12, 0.8);
  envFlap.position.set(0, 0.042, -0.02);
  const waxSeal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 16)),
    mats.coralToy
  );
  waxSeal.position.set(0, 0.052, 0.03);
  letterGroup.add(envBody, envFlap, waxSeal);

  // ------------------------------------------------------------------
  // 11. STANDING VANITY MIRROR ('mirror')
  // ------------------------------------------------------------------
  const mirrorGroup = new THREE.Group();
  const mirrorBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 20)),
    mats.podiumWhite
  );
  mirrorBase.position.y = 0.03;
  mirrorBase.castShadow = true;
  const mirrorStand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 12)),
    mats.brassGold
  );
  mirrorStand.position.y = 0.22;
  const mirrorFrame = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.36, 0.042, 12, 28)),
    mats.brassGold
  );
  mirrorFrame.scale.set(0.86, 1.15, 1.0);
  mirrorFrame.position.y = 0.78;
  mirrorFrame.castShadow = true;
  const mirrorGlass = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.33, 28)),
    mats.glassSky
  );
  mirrorGlass.scale.set(0.86, 1.15, 1.0);
  mirrorGlass.position.set(0, 0.78, 0.01);
  mirrorGroup.add(mirrorBase, mirrorStand, mirrorFrame, mirrorGlass);

  // ------------------------------------------------------------------
  // 12. STUDIO PHONE ('phone')
  // ------------------------------------------------------------------
  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.03, 0.38)),
    mats.furNavy
  );
  phoneBody.position.y = 0.015;
  phoneBody.castShadow = true;
  const phoneScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.01, 0.32)),
    mats.glassSky
  );
  phoneScreen.position.y = 0.032;
  const phoneRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.16, 0.015, 8, 22)),
    mats.warmAmber
  );
  phoneRing.rotation.x = Math.PI / 2;
  phoneRing.position.y = 0.025;
  phoneGroup.add(phoneBody, phoneScreen, phoneRing);

  // ------------------------------------------------------------------
  // 13. GOLDEN TREAT PLATE ('treat')
  // ------------------------------------------------------------------
  const treatGroup = new THREE.Group();
  const treatPlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.04, 24)),
    mats.creamPorcelain
  );
  treatPlate.position.y = 0.02;
  treatPlate.castShadow = true;
  treatGroup.add(treatPlate);
  const treatGeo = trackGeo(new THREE.SphereGeometry(0.065, 12, 10));
  [
    [-0.07, 0.07, 0.04],
    [0.08, 0.07, 0.02],
    [0, 0.07, -0.07],
    [0.01, 0.13, 0],
  ].forEach(([tx, ty, tz]) => {
    const biscuit = new THREE.Mesh(treatGeo, mats.warmAmber);
    biscuit.scale.set(1.2, 0.72, 0.9);
    biscuit.position.set(tx, ty, tz);
    biscuit.castShadow = true;
    treatGroup.add(biscuit);
  });

  // ------------------------------------------------------------------
  // 14. COAT ON WOODEN RACK ('coat')
  // ------------------------------------------------------------------
  const coatGroup = new THREE.Group();
  const rackBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 18)),
    mats.woodDark
  );
  rackBase.position.y = 0.025;
  const rackPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 1.35, 12)),
    mats.woodDark
  );
  rackPole.position.y = 0.7;
  rackPole.castShadow = true;
  const coatTorso = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.26, 0.72, 14)),
    mats.ceruleanCoat
  );
  coatTorso.position.set(0.08, 0.95, 0);
  coatTorso.castShadow = true;
  const coatCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.035, 8, 16)),
    mats.warmAmber
  );
  coatCollar.rotation.x = Math.PI / 2;
  coatCollar.position.set(0.08, 1.31, 0);
  coatGroup.add(rackBase, rackPole, coatTorso, coatCollar);

  // ------------------------------------------------------------------
  // 15. STUDIO WINDOW FRAME ('windowFrameGroup')
  // ------------------------------------------------------------------
  const windowFrameGroup = new THREE.Group();
  windowFrameGroup.visible = false;
  windowFrameGroup.position.set(0.6, 1.56, -1.08);
  const winOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 1.34, 0.08)),
    mats.podiumWhite
  );
  winOuter.castShadow = true;
  const winGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.36, 1.14)),
    mats.glassSky
  );
  winGlass.position.z = 0.045;
  const winBarV = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 1.18, 0.09)),
    mats.mintPrimary
  );
  winBarV.position.z = 0.02;
  const winBarH = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.06, 0.09)),
    mats.mintPrimary
  );
  winBarH.position.z = 0.02;
  const winSill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.68, 0.08, 0.24)),
    mats.mintEdge
  );
  winSill.position.set(0, -0.68, 0.08);
  windowFrameGroup.add(winOuter, winGlass, winBarV, winBarH, winSill);
  group.add(windowFrameGroup);

  // ------------------------------------------------------------------
  // 16. CAMERA ('camera')
  // ------------------------------------------------------------------
  const cameraGroup = new THREE.Group();
  const camBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.16)),
    mats.furNavy
  );
  camBody.position.y = 0.12;
  camBody.castShadow = true;
  const camLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 18)),
    mats.brassGold
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 0.12, 0.11);
  const camGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 16)),
    mats.glassSky
  );
  camGlass.rotation.x = Math.PI / 2;
  camGlass.position.set(0, 0.12, 0.17);
  cameraGroup.add(camBody, camLens, camGlass);

  // ------------------------------------------------------------------
  // 17. TICKET ('ticket')
  // ------------------------------------------------------------------
  const ticketGroup = new THREE.Group();
  const ticketBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.024, 0.2)),
    mats.warmAmber
  );
  ticketBase.position.y = 0.012;
  ticketBase.castShadow = true;
  const ticketStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.028, 0.05)),
    mats.mintPrimary
  );
  ticketStripe.position.y = 0.014;
  ticketGroup.add(ticketBase, ticketStripe);

  // ------------------------------------------------------------------
  // 18. POLISHED MINI PIANO ('piano')
  // ------------------------------------------------------------------
  const pianoGroup = new THREE.Group();
  const pBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.62, 0.56)),
    mats.furNavy
  );
  pBody.position.y = 0.36;
  pBody.castShadow = true;
  const pKeysBed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.02, 0.08, 0.24)),
    mats.creamPorcelain
  );
  pKeysBed.position.set(0, 0.44, 0.3);
  const pTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.14, 0.06, 0.6)),
    mats.brassGold
  );
  pTrim.position.y = 0.68;
  pianoGroup.add(pBody, pKeysBed, pTrim);

  // ------------------------------------------------------------------
  // 19. SHINY RED APPLE WITH CHEEKY PEEKING WORM ('apple')
  // ------------------------------------------------------------------
  const appleGroup = new THREE.Group();
  const appleBodyL = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 16, 14)),
    matAppleRed
  );
  appleBodyL.scale.set(0.95, 1.02, 0.96);
  appleBodyL.position.set(-0.045, 0.19, 0);
  appleBodyL.castShadow = true;
  const appleBodyR = appleBodyL.clone();
  appleBodyR.position.set(0.045, 0.19, 0);
  const appleStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.12, 8)),
    mats.woodDark
  );
  appleStem.position.set(0, 0.39, 0);
  appleStem.rotation.z = -0.18;
  const appleLeaf = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.065, 10, 8)),
    matLeafGreen
  );
  appleLeaf.scale.set(1.35, 0.32, 0.72);
  appleLeaf.position.set(0.08, 0.4, 0.02);
  appleLeaf.rotation.z = 0.38;

  // Silly tiny mint worm peeking out the right cheek of the apple!
  const wormPivot = new THREE.Group();
  wormPivot.position.set(0.16, 0.22, 0.11);
  const wSeg1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), matWormMint);
  const wSeg2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 8)), matWormMint);
  wSeg2.position.set(0.04, 0.035, 0.02);
  const wEye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.01, 6, 6)), mats.eyeDark);
  wEye.position.set(0.055, 0.055, 0.048);
  wormPivot.add(wSeg1, wSeg2, wEye);
  appleGroup.add(appleBodyL, appleBodyR, appleStem, appleLeaf, wormPivot);

  // ------------------------------------------------------------------
  // 20. CHUNKY PLUSH / WIND-UP MOUSE ('mouse')
  // ------------------------------------------------------------------
  const makeMouseMeshGroup = () => {
    const mg = new THREE.Group();
    const body = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 14, 12)),
      matMouseGrey
    );
    body.scale.set(1.35, 0.85, 0.92);
    body.position.set(0, 0.095, 0);
    body.castShadow = true;
    const earL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.016, 12)), matMouseEar);
    earL.rotation.x = Math.PI / 2;
    earL.position.set(0.075, 0.175, 0.058);
    const earR = earL.clone();
    earR.position.z = -0.058;
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), matMouseEar);
    nose.position.set(0.155, 0.095, 0);
    const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 8, 8)), mats.eyeDark);
    eyeL.position.set(0.1, 0.13, 0.055);
    const eyeR = eyeL.clone();
    eyeR.position.z = -0.055;
    const tail = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.01, 0.014, 0.2, 8)),
      matMouseEar
    );
    tail.rotation.z = Math.PI / 2.4;
    tail.position.set(-0.18, 0.09, 0);
    mg.add(body, earL, earR, nose, eyeL, eyeR, tail);
    return mg;
  };
  const mouseGroup = makeMouseMeshGroup();

  // ------------------------------------------------------------------
  // 21. CERAMIC WASHABLE DISH / PLATE ('dish')
  // ------------------------------------------------------------------
  const dishGroup = new THREE.Group();
  const dishBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.09, 22)),
    matDishWhite
  );
  dishBase.position.y = 0.045;
  dishBase.castShadow = true;
  const dishRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.23, 0.022, 10, 24)),
    matDishRim
  );
  dishRim.rotation.x = Math.PI / 2;
  dishRim.position.y = 0.088;
  const dishWell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.014, 18)),
    mats.mintBook
  );
  dishWell.position.y = 0.088;
  dishGroup.add(dishBase, dishRim, dishWell);

  // ------------------------------------------------------------------
  // 22. GOLDEN 5-POINT STAR ('star')
  // ------------------------------------------------------------------
  const starGroup = new THREE.Group();
  const starPedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 16)),
    mats.podiumWhite
  );
  starPedestal.position.y = 0.03;
  const starCore = new THREE.Group();
  starCore.position.y = 0.32;
  const starHub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 12, 10)), matStarGold);
  starHub.scale.set(1, 1, 0.45);
  starCore.add(starHub);
  const starPointGeo = trackGeo(new THREE.ConeGeometry(0.072, 0.2, 8));
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const pt = new THREE.Mesh(starPointGeo, matStarGold);
    pt.position.set(Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0);
    pt.rotation.z = -a;
    pt.castShadow = true;
    starCore.add(pt);
  }
  starGroup.add(starPedestal, starCore);

  // ------------------------------------------------------------------
  // 23. SMILING GOLDEN SUN ('sun')
  // ------------------------------------------------------------------
  const sunGroup = new THREE.Group();
  const sunDisc = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 18, 14)), matSunGold);
  sunDisc.scale.set(1, 1, 0.55);
  sunDisc.position.y = 0.34;
  sunDisc.castShadow = true;
  sunGroup.add(sunDisc);
  const rayGeo = trackGeo(new THREE.ConeGeometry(0.042, 0.12, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const ray = new THREE.Mesh(rayGeo, matStarGold);
    ray.position.set(Math.sin(a) * 0.27, 0.34 + Math.cos(a) * 0.27, 0);
    ray.rotation.z = -a;
    sunGroup.add(ray);
  }

  // ------------------------------------------------------------------
  // 24. BLOOMING FLOWER POT ('flower')
  // ------------------------------------------------------------------
  const flowerGroup = new THREE.Group();
  const fPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.11, 0.2, 16)), mats.coralToy);
  fPot.position.y = 0.1;
  fPot.castShadow = true;
  const fStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.28, 8)), matLeafGreen);
  fStem.position.y = 0.32;
  const fCenter = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), matStarGold);
  fCenter.position.y = 0.48;
  flowerGroup.add(fPot, fStem, fCenter);
  const fPetalGeo = trackGeo(new THREE.SphereGeometry(0.055, 10, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const petal = new THREE.Mesh(fPetalGeo, mats.pinkBowRibbonMat);
    petal.scale.set(1.2, 0.45, 0.85);
    petal.position.set(Math.cos(a) * 0.1, 0.48, Math.sin(a) * 0.1);
    flowerGroup.add(petal);
  }

  // ------------------------------------------------------------------
  // 25. LAYERED CELEBRATION CAKE ('cake')
  // ------------------------------------------------------------------
  const cakeGroup = new THREE.Group();
  const cakePlate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.03, 20)), mats.creamPorcelain);
  cakePlate.position.y = 0.015;
  const cakeBottom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 20)), matCakeSponge);
  cakeBottom.position.y = 0.1;
  cakeBottom.castShadow = true;
  const cakeTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20)), matCakeFrosting);
  cakeTop.position.y = 0.19;
  const cakeCherry = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 10)), matAppleRed);
  cakeCherry.position.y = 0.26;
  cakeGroup.add(cakePlate, cakeBottom, cakeTop, cakeCherry);

  // ------------------------------------------------------------------
  // 26. GOLDEN TROPHY CUP ('trophy')
  // ------------------------------------------------------------------
  const trophyGroup = new THREE.Group();
  const trBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.08, 0.26)), mats.woodDark);
  trBase.position.y = 0.04;
  trBase.castShadow = true;
  const trStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.07, 0.14, 14)), matStarGold);
  trStem.position.y = 0.14;
  const trCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.08, 0.24, 18)), matStarGold);
  trCup.position.y = 0.32;
  trCup.castShadow = true;
  const trEarL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.07, 0.018, 8, 14)), matStarGold);
  trEarL.position.set(-0.16, 0.34, 0);
  const trEarR = trEarL.clone();
  trEarR.position.x = 0.16;
  trophyGroup.add(trBase, trStem, trCup, trEarL, trEarR);

  // ------------------------------------------------------------------
  // 27. SCHOOL SATCHEL / BAG ('bag')
  // ------------------------------------------------------------------
  const bagGroup = new THREE.Group();
  const bagBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.28, 0.18)), matSatchelTan);
  bagBody.position.y = 0.14;
  bagBody.castShadow = true;
  const bagFlap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.37, 0.12, 0.2)), mats.ceruleanCoat);
  bagFlap.position.set(0, 0.24, 0.01);
  const bagBuckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.05, 0.03)), mats.brassGold);
  bagBuckle.position.set(0, 0.18, 0.11);
  bagGroup.add(bagBody, bagFlap, bagBuckle);

  const items: Partial<Record<ScenePropItem, THREE.Group>> = {
    brush: brushGroup,
    milk: milkGroup,
    book: bookGroup,
    key: keyGroup,
    ball: ballGroup,
    gift: giftGroup,
    cup: cupGroup,
    umbrella: umbrellaGroup,
    lamp: lampGroup,
    letter: letterGroup,
    mirror: mirrorGroup,
    phone: phoneGroup,
    treat: treatGroup,
    coat: coatGroup,
    camera: cameraGroup,
    ticket: ticketGroup,
    piano: pianoGroup,
    apple: appleGroup,
    mouse: mouseGroup,
    dish: dishGroup,
    star: starGroup,
    sun: sunGroup,
    flower: flowerGroup,
    cake: cakeGroup,
    trophy: trophyGroup,
    bag: bagGroup,
  };

  Object.values(items).forEach((prop) => {
    if (prop) {
      prop.visible = false;
      group.add(prop);
    }
  });

  // ------------------------------------------------------------------
  // PLURAL & SECONDARY COMPACT PROP POOLS (up to 4 items total, 0 allocations at runtime)
  // ------------------------------------------------------------------
  const extraPropPool: THREE.Group[] = [];
  const createCloneableItem = (key: ScenePropItem): THREE.Group => {
    const src = items[key];
    return src ? src.clone() : new THREE.Group();
  };
  const extraPoolsByKind: Partial<Record<ScenePropItem, THREE.Group[]>> = {};
  const countableKinds: ScenePropItem[] = [
    'dish',
    'mouse',
    'apple',
    'cup',
    'book',
    'key',
    'ball',
    'gift',
    'flower',
    'star',
    'bag',
    'treat',
    'coat',
    'ticket',
  ];
  countableKinds.forEach((kind) => {
    const arr: THREE.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const clone = createCloneableItem(kind);
      clone.visible = false;
      group.add(clone);
      arr.push(clone);
      extraPropPool.push(clone);
    }
    extraPoolsByKind[kind] = arr;
  });

  // Secondary coral fish pool (up to 3 fish for "past three fish", "four toy mice hide behind the fish")
  const secondaryFishPool: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const fg = new THREE.Group();
    const fBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 14, 10)), mats.coralToy);
    fBody.scale.set(1.4, 0.85, 0.65);
    fBody.castShadow = true;
    const fTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.16, 10)), mats.coralToy);
    fTail.rotation.z = -Math.PI / 2;
    fTail.position.set(0.2, 0, 0);
    const fEye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), mats.eyeDark);
    fEye.position.set(-0.1, 0.03, 0.08);
    fg.add(fBody, fTail, fEye);
    fg.visible = false;
    group.add(fg);
    secondaryFishPool.push(fg);
  }

  // Secondary Soap & Sponge prop (for dishwashing scenes!)
  const soapSpongeGroup = new THREE.Group();
  const spongeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.075, 0.14)), mats.warmAmber);
  spongeBody.position.set(0, 0.038, 0);
  spongeBody.castShadow = true;
  const soapBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.055, 0.11)), matSoapPink);
  soapBar.position.set(0.18, 0.028, 0.06);
  soapBar.rotation.y = 0.25;
  const foamA = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), matSoapFoam);
  foamA.position.set(-0.04, 0.09, 0.02);
  const foamB = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), matSoapFoam);
  foamB.position.set(0.05, 0.085, -0.02);
  soapSpongeGroup.add(spongeBody, soapBar, foamA, foamB);
  soapSpongeGroup.visible = false;
  group.add(soapSpongeGroup);

  // Secondary doorway companion frame (for "Three mint boxes stand beside the doorway")
  const companionDoorGroup = new THREE.Group();
  const cDoorJambL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.05, 0.14)), mats.podiumWhite);
  cDoorJambL.position.set(-0.52, 1.025, 0);
  const cDoorJambR = cDoorJambL.clone();
  cDoorJambR.position.x = 0.52;
  const cDoorTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.14, 0.16)), mats.podiumWhite);
  cDoorTop.position.set(0, 2.02, 0);
  const cDoorPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.92, 0.07)), mats.mintPrimary);
  cDoorPanel.position.set(0, 0.96, -0.02);
  const cDoorKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 8)), mats.brassGold);
  cDoorKnob.position.set(-0.32, 0.92, 0.04);
  companionDoorGroup.add(cDoorJambL, cDoorJambR, cDoorTop, cDoorPanel, cDoorKnob);
  companionDoorGroup.visible = false;
  group.add(companionDoorGroup);

  let activeExtrasForAnim: THREE.Group[] = [];
  let activePrimaryForAnim: THREE.Group | null = null;
  let activePropKind: ScenePropItem | undefined;

  const getBasePos = (spec: SceneSpec, propKey: ScenePropItem, out: { x: number; y: number; z: number; ry: number }) => {
    out.ry = 0;
    if (spec.sceneId === 'table-counter') {
      const hasBowl = spec.secondaryProp === 'bowl' || spec.propItem === 'brush';
      out.x = hasBowl ? -0.34 : 0.0;
      out.y = 1.05;
      out.z = 0.14;
      out.ry = propKey === 'brush' ? 0.28 : 0.18;
    } else if (spec.sceneId === 'shop-counter') {
      out.x = -0.38;
      out.y = 0.87;
      out.z = 0.35;
      out.ry = 0.22;
    } else if (spec.sceneId === 'sofa') {
      out.x = 0.55;
      out.y = 0.88;
      out.z = 0.08;
      out.ry = -0.25;
    } else if (spec.sceneId === 'cushion-stool') {
      out.x = 0.95;
      out.y = 0.74;
      out.z = -0.08;
    } else if (spec.sceneId === 'fish-meal') {
      out.x = propKey === 'mouse' ? 0.05 : propKey === 'milk' ? 1.12 : 1.08;
      out.y = 0;
      out.z = propKey === 'mouse' ? 0.52 : 0.24;
    } else if (spec.sceneId === 'fallen-bowl') {
      out.x = 1.22;
      out.y = 0;
      out.z = 0.16;
    } else if (spec.sceneId === 'doorway') {
      out.x = propKey === 'coat' ? -0.55 : -0.18;
      out.y = 0.03;
      out.z = 0.38;
      out.ry = 0.24;
    } else if (spec.sceneId === 'calendar-clock') {
      out.x = 0.08;
      out.y = 0;
      out.z = 0.56;
    } else if (spec.sceneId === 'box-place' || spec.sceneId === 'tiny-vs-fit-box') {
      out.x = 1.05;
      out.y = 0;
      out.z = 0.38;
    } else if (spec.sceneId === 'classroom-lecture') {
      out.x = propKey === 'piano' ? 0.85 : -0.34;
      out.y = propKey === 'piano' ? 0 : 0.22;
      out.z = 0.42;
      out.ry = propKey === 'piano' ? -0.35 : 0;
    } else if (spec.sceneId === 'two-cats-exchange') {
      out.x = 0.0;
      out.y = 0.0;
      out.z = propKey === 'mirror' ? -0.52 : 0.38;
    } else if (spec.sceneId === 'studio-neutral' && propKey === 'mirror') {
      if ((spec.characterCount ?? 1) >= 2) {
        out.x = 0.05;
        out.y = 0;
        out.z = -0.58;
      } else {
        out.x = 0.78;
        out.y = 0;
        out.z = 0.05;
        out.ry = -0.78;
      }
    } else {
      out.x = 0.78;
      out.y = 0;
      out.z = 0.45;
    }
  };

  const _basePos = { x: 0, y: 0, z: 0, ry: 0 };

  const placeForScene = (spec: SceneSpec) => {
    Object.values(items).forEach((prop) => {
      if (prop) prop.visible = false;
    });
    extraPropPool.forEach((p) => {
      p.visible = false;
    });
    secondaryFishPool.forEach((f) => {
      f.visible = false;
    });
    tableBowlGroup.visible = false;
    windowFrameGroup.visible = false;
    soapSpongeGroup.visible = false;
    companionDoorGroup.visible = false;

    activeExtrasForAnim = [];
    activePrimaryForAnim = null;
    activePropKind = spec.propItem;

    const showCounterBowl =
      spec.sceneId === 'table-counter' &&
      (spec.secondaryProp === 'bowl' || spec.propItem === 'brush');
    if (showCounterBowl) {
      tableBowlGroup.visible = true;
    }

    const wantWindow =
      spec.propItem === 'window' ||
      spec.secondaryProp === 'window' ||
      (spec.sceneId === 'bird-perch' && /\bwindow\b/i.test(`${spec.accessibleText} ${spec.caption}`));
    if (wantWindow) {
      windowFrameGroup.visible = true;
      windowFrameGroup.position.set(
        spec.sceneId === 'bird-perch' ? 0.88 : 0.0,
        spec.sceneId === 'bird-perch' ? 1.56 : 1.52,
        -1.08
      );
    }

    if (spec.secondaryProp === 'soap') {
      soapSpongeGroup.visible = true;
      if (spec.sceneId === 'table-counter') {
        soapSpongeGroup.position.set(0.56, 1.05, 0.22);
      } else {
        soapSpongeGroup.position.set(0.28, 0, 0.62);
      }
    }

    if (spec.secondaryProp === 'door') {
      companionDoorGroup.visible = true;
      companionDoorGroup.position.set(-1.35, 0, -1.25);
      companionDoorGroup.rotation.y = 0.28;
    }

    if (spec.secondaryProp === 'fish') {
      const fishCount = Math.min(3, Math.max(1, spec.secondaryPropCount ?? 1));
      const baseFishX = spec.sceneId === 'fish-meal' ? 0.72 : 0.85;
      const baseFishZ = spec.sceneId === 'fish-meal' ? 0.36 : 0.42;
      for (let i = 0; i < fishCount; i++) {
        const f = secondaryFishPool[i];
        f.visible = true;
        const col = i - (fishCount - 1) / 2;
        f.position.set(baseFishX + col * 0.36, 0.14, baseFishZ + (i % 2) * 0.14);
        f.rotation.set(0, 0.35 - i * 0.25, 0);
      }
    }

    if (spec.secondaryProp === 'flowers') {
      const flowerCount = Math.min(3, Math.max(1, spec.secondaryPropCount ?? 2));
      const fPool = extraPoolsByKind['flower'] ?? [];
      for (let i = 0; i < flowerCount; i++) {
        const fl = i === 0 ? items['flower'] : fPool[i - 1];
        if (!fl) continue;
        fl.visible = true;
        fl.scale.setScalar(0.85);
        fl.position.set(-1.35 + i * 0.42, 0, 0.55);
      }
    }

    const propKey = spec.propItem;
    if (!propKey || propKey === 'hat' || propKey === 'fish' || propKey === 'window') {
      return;
    }

    if (
      propKey === 'brush' &&
      spec.sceneId === 'two-cats-exchange' &&
      (spec.action === 'brushCat' || spec.action === 'giveObject')
    ) {
      return;
    }

    const target = items[propKey];
    if (!target) return;
    target.visible = true;
    target.rotation.set(0, 0, 0);
    target.scale.setScalar(1);
    activePrimaryForAnim = target;

    if (propKey === 'ball') {
      const ballText = `${spec.accessibleText} ${spec.caption}`;
      const ballMat = /\bred\b/i.test(ballText)
        ? matAppleRed
        : /\bblue\b/i.test(ballText)
          ? mats.ceruleanCoat
          : /\b(green|mint)\b/i.test(ballText)
            ? mats.mintPrimary
            : mats.plumAccent;
      ballCore.material = ballMat;
      yarnTail.material = ballMat;
    }

    if (propKey === 'umbrella') {
      target.rotation.z = -0.24;
    }

    getBasePos(spec, propKey, _basePos);

    if (spec.sceneId === 'fallen-bowl' && propKey === 'milk') {
      target.position.set(1.18, 0.14, 0.38);
      target.rotation.z = Math.PI * 0.48;
      return;
    }

    const count = Math.min(4, Math.max(1, spec.propCount ?? 1));
    const pool = extraPoolsByKind[propKey] ?? [];
    const spacing =
      propKey === 'dish' ? 0.52 : propKey === 'mouse' ? 0.36 : propKey === 'apple' ? 0.38 : 0.44;

    if (count === 1 || pool.length === 0) {
      target.position.set(_basePos.x, _basePos.y, _basePos.z);
      target.rotation.y = _basePos.ry;
      target.userData.baseX = target.position.x;
      target.userData.baseY = target.position.y;
      target.userData.baseZ = target.position.z;
    } else {
      const startOffset = -((count - 1) * spacing) / 2;
      target.position.set(_basePos.x + startOffset, _basePos.y, _basePos.z);
      target.rotation.y = _basePos.ry;
      for (let i = 1; i < count; i++) {
        const clone = pool[i - 1];
        if (!clone) continue;
        clone.visible = true;
        clone.rotation.set(0, _basePos.ry + ((i % 2 === 0 ? 1 : -1) * 0.14), 0);
        clone.position.set(
          _basePos.x + startOffset + i * spacing,
          _basePos.y,
          _basePos.z + (i % 2 === 0 ? 0.08 : -0.06)
        );
        clone.userData.baseX = clone.position.x;
        clone.userData.baseY = clone.position.y;
        clone.userData.baseZ = clone.position.z;
        activeExtrasForAnim.push(clone);
      }
      target.userData.baseX = target.position.x;
      target.userData.baseY = target.position.y;
      target.userData.baseZ = target.position.z;
    }
  };

  const tickPropAnimation = (elapsed: number, reduced: boolean, spec: SceneSpec) => {
    if (reduced || !activePrimaryForAnim || !activePrimaryForAnim.visible) return;

    if (activePropKind === 'mouse') {
      const bx = (activePrimaryForAnim.userData.baseX as number | undefined) ?? activePrimaryForAnim.position.x;
      const bz = (activePrimaryForAnim.userData.baseZ as number | undefined) ?? activePrimaryForAnim.position.z;
      const scurryAmt = spec.gagEffect === 'scurry' || spec.gagEffect === 'doubleTake' ? 0.14 : 0.06;
      activePrimaryForAnim.position.x = bx + Math.sin(elapsed * 5.2) * scurryAmt;
      activePrimaryForAnim.position.z = bz + Math.cos(elapsed * 4.4) * (scurryAmt * 0.6);
      activePrimaryForAnim.rotation.y = Math.sin(elapsed * 5.2) * 0.32;
      for (let i = 0; i < activeExtrasForAnim.length; i++) {
        const c = activeExtrasForAnim[i];
        if (!c.visible) continue;
        const cbx = (c.userData.baseX as number | undefined) ?? c.position.x;
        const cbz = (c.userData.baseZ as number | undefined) ?? c.position.z;
        c.position.x = cbx + Math.sin(elapsed * 5.4 + (i + 1) * 1.3) * scurryAmt;
        c.position.z = cbz + Math.cos(elapsed * 4.6 + (i + 1) * 1.1) * (scurryAmt * 0.6);
        c.rotation.y = Math.sin(elapsed * 5.4 + i) * 0.35;
      }
    } else if (activePropKind === 'star' || activePropKind === 'sun') {
      activePrimaryForAnim.rotation.y = Math.sin(elapsed * 1.4) * 0.25;
      const by = (activePrimaryForAnim.userData.baseY as number | undefined) ?? 0;
      activePrimaryForAnim.position.y = by + Math.sin(elapsed * 2.6) * 0.04;
    } else if (activePropKind === 'apple') {
      wormPivot.rotation.z = Math.sin(elapsed * 4.8) * 0.18;
    } else if (activePropKind === 'cup') {
      steamWisp1.position.y = 0.31 + ((elapsed * 0.16) % 0.12);
      steamWisp2.position.y = 0.42 + (((elapsed + 0.3) * 0.16) % 0.12);
      steamWisp3.position.y = 0.54 + (((elapsed + 0.6) * 0.16) % 0.12);
    }
  };

  return {
    group,
    items,
    tableBowlGroup,
    windowFrameGroup,
    placeForScene,
    tickPropAnimation,
    dispose: () => {
      localMaterials.forEach((m) => m.dispose());
    },
  };
}
