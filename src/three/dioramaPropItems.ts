import * as THREE from 'three';
import { ScenePropItem, SceneSpec } from '../types/learning';
import { CatMaterialLibrary } from './catMaterials';

export interface DioramaPropItemsHandle {
  group: THREE.Group;
  items: Partial<Record<ScenePropItem, THREE.Group>>;
  tableBowlGroup: THREE.Group;
  windowFrameGroup: THREE.Group;
  placeForScene: (spec: SceneSpec) => void;
}

export function buildDioramaPropItems(
  mats: CatMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): DioramaPropItemsHandle {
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
  // 1. GREEN GROOMING BRUSH ('brush') — handle + ferrule + pad + bristles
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
  // 2. MILK BOTTLE ('milk') — bottle + cream milk body + neck + cap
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
  // 15. STUDIO WINDOW FRAME ('windowFrameGroup' — separate so it stacks cleanly with bird-perch or room scenes)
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
  };

  Object.values(items).forEach((prop) => {
    if (prop) {
      prop.visible = false;
      group.add(prop);
    }
  });

  const placeForScene = (spec: SceneSpec) => {
    Object.values(items).forEach((prop) => {
      if (prop) prop.visible = false;
    });
    tableBowlGroup.visible = false;
    windowFrameGroup.visible = false;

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

    const propKey = spec.propItem;
    if (!propKey || propKey === 'hat' || propKey === 'fish' || propKey === 'window') {
      return;
    }

    // Active brushing in two-cats-exchange uses CatRig's pawBrushGroup; resting brush stays hidden unless static!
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

    if (propKey === 'umbrella') {
      target.rotation.z = -0.24;
    }

    if (spec.sceneId === 'table-counter') {
      const hasBowl = showCounterBowl;
      target.position.set(hasBowl ? -0.34 : 0.0, 1.05, 0.14);
      target.rotation.y = propKey === 'brush' ? 0.28 : 0.18;
    } else if (spec.sceneId === 'shop-counter') {
      target.position.set(-0.38, 0.87, 0.35);
      target.rotation.y = 0.22;
    } else if (spec.sceneId === 'sofa') {
      target.position.set(0.55, 0.88, 0.08);
      target.rotation.y = -0.25;
    } else if (spec.sceneId === 'cushion-stool') {
      target.position.set(0.95, 0.74, -0.08);
    } else if (spec.sceneId === 'fish-meal') {
      if (propKey === 'milk') {
        target.position.set(1.12, 0, 0.26);
      } else {
        target.position.set(1.08, 0, 0.24);
      }
    } else if (spec.sceneId === 'fallen-bowl') {
      target.position.set(1.22, 0, 0.16);
      if (propKey === 'milk') {
        // Tipped empty milk bottle beside fallen bowl!
        target.position.set(1.18, 0.14, 0.38);
        target.rotation.z = Math.PI * 0.48;
      }
    } else if (spec.sceneId === 'doorway') {
      target.position.set(propKey === 'coat' ? -0.55 : -0.18, 0.03, 0.38);
      target.rotation.y = 0.24;
    } else if (spec.sceneId === 'calendar-clock') {
      target.position.set(0.08, 0, 0.56);
    } else if (spec.sceneId === 'box-place' || spec.sceneId === 'tiny-vs-fit-box') {
      target.position.set(1.05, 0, 0.38);
    } else if (spec.sceneId === 'classroom-lecture') {
      target.position.set(-0.34, 0.22, 0.42);
      if (propKey === 'piano') {
        target.position.set(0.85, 0, 0.42);
        target.rotation.y = -0.35;
      }
    } else if (spec.sceneId === 'two-cats-exchange') {
      target.position.set(0.0, 0.0, 0.38);
      if (propKey === 'mirror') {
        target.position.set(0.05, 0, -0.52);
      }
    } else if (spec.sceneId === 'studio-neutral' && propKey === 'mirror') {
      if ((spec.characterCount ?? 1) >= 2) {
        target.position.set(0.05, 0, -0.58);
        target.rotation.y = 0;
      } else {
        target.position.set(0.78, 0, 0.05);
        target.rotation.y = -0.78;
      }
    } else {
      target.position.set(0.78, 0, 0.45);
    }
  };

  return {
    group,
    items,
    tableBowlGroup,
    windowFrameGroup,
    placeForScene,
  };
}
