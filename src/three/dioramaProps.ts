import { isFirstLessonFishDoubleTake } from './eatFishDoubleTake';
import * as THREE from 'three';
import { SceneSpec } from '../types/learning';
import { TUNNEL_DIMENSIONS } from './catEnergyState';
import { CatMaterialLibrary } from './catMaterials';
import { buildDioramaBackdrops, DioramaBackdropsHandle } from './dioramaBackdrops';
import { buildDioramaPropItems, DioramaPropItemsHandle } from './dioramaPropItems';

export interface DioramaProps {
  root: THREE.Group;
  backdrops: DioramaBackdropsHandle;
  boxGroup: THREE.Group;
  tableGroup: THREE.Group;
  doorwayGroup: THREE.Group;
  calendarClockGroup: THREE.Group;
  fishMealGroup: THREE.Group;
  tunnelGroup: THREE.Group;
  stairsGroup: THREE.Group;
  fenceGroup: THREE.Group;
  sofaGroup: THREE.Group;
  rugChairGroup: THREE.Group;
  requesterPathGroup: THREE.Group;
  fallenBowlGroup: THREE.Group;
  birdPerchGroup: THREE.Group;
  birdHead: THREE.Group;
  birdWingL: THREE.Mesh;
  birdWingR: THREE.Mesh;
  classroomGroup: THREE.Group;
  wordBlocksGroup: THREE.Group;
  shopCounterGroup: THREE.Group;
  cushionStoolGroup: THREE.Group;
  passiveStageGroup: THREE.Group;
  clauseBridgeGroup: THREE.Group;
  cozyLoungeGroup: THREE.Group;
  toyFishGroup: THREE.Group;
  toyHighlightRing: THREE.Mesh;
  propItems: DioramaPropItemsHandle;
  vectorArrowGroup: THREE.Group;
  slowMoBoundaryGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  applySceneSpec: (spec: SceneSpec) => void;
  tickAnimation: (elapsed: number, reduced: boolean, spec: SceneSpec) => void;
  setSlowMoInspection: (enabled: boolean, spec: SceneSpec) => void;
  dispose: () => void;
}

export function buildDioramaProps(mats: CatMaterialLibrary): DioramaProps {
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const root = new THREE.Group();
  root.name = 'DioramaPropsRoot';

  const shadowGeo = trackGeo(new THREE.CircleGeometry(1.25, 32));
  const contactShadow = new THREE.Mesh(shadowGeo, mats.contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.014;
  root.add(contactShadow);

  // ------------------------------------------------------------------
  // 1. MINT CARDBOARD BOX ('box-place' & 'tiny-vs-fit-box')
  // ------------------------------------------------------------------
  const boxGroup = new THREE.Group();
  const boxW = 1.52;
  const boxH = 0.78;
  const boxD = 1.38;
  const wallT = 0.055;

  const boxBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boxW, wallT, boxD)),
    mats.mintPrimary
  );
  boxBase.position.y = wallT / 2;
  boxBase.receiveShadow = true;
  boxGroup.add(boxBase);

  const frontWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boxW, boxH, wallT)),
    mats.mintPrimary
  );
  frontWall.position.set(0, boxH / 2, boxD / 2 - wallT / 2);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;

  const backWall = frontWall.clone();
  backWall.position.z = -boxD / 2 + wallT / 2;

  const leftWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallT, boxH, boxD - wallT * 2)),
    mats.mintEdge
  );
  leftWall.position.set(-boxW / 2 + wallT / 2, boxH / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = leftWall.clone();
  rightWall.position.x = boxW / 2 - wallT / 2;
  boxGroup.add(frontWall, backWall, leftWall, rightWall);

  const flapDepth = 0.34;
  const makeFlap = (w: number, d: number, x: number, z: number, rx: number, rz: number, mat: THREE.Material) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, boxH, z);
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.04, d)), mat);
    if (rx !== 0) {
      mesh.position.set(0, 0, rx > 0 ? d / 2 : -d / 2);
      pivot.rotation.x = rx;
    } else {
      mesh.position.set(rz < 0 ? w / 2 : -w / 2, 0, 0);
      pivot.rotation.z = rz;
    }
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };
  boxGroup.add(
    makeFlap(boxW, flapDepth, 0, boxD / 2, 0.62, 0, mats.mintPrimary),
    makeFlap(boxW, flapDepth, 0, -boxD / 2, -0.58, 0, mats.mintPrimary),
    makeFlap(0.32, boxD - 0.08, -boxW / 2, 0, 0, 0.66, mats.mintEdge),
    makeFlap(0.32, boxD - 0.08, boxW / 2, 0, 0, -0.66, mats.mintEdge)
  );
  root.add(boxGroup);

  // ------------------------------------------------------------------
  // 2. MINT TABLE / COUNTER ('table-counter')
  // ------------------------------------------------------------------
  const tableGroup = new THREE.Group();
  const tableTopY = 1.05;
  const tableTopH = 0.14;
  const tableW = 1.95;
  const tableD = 1.48;

  const tabletop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(tableW, tableTopH, tableD)),
    mats.mintPrimary
  );
  tabletop.position.y = tableTopY - tableTopH / 2;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  tableGroup.add(tabletop);

  const tableRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(tableW + 0.04, 0.04, tableD + 0.04)),
    mats.mintEdge
  );
  tableRim.position.y = tableTopY - tableTopH + 0.02;
  tableGroup.add(tableRim);

  const legH = tableTopY - tableTopH;
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, legH, 14));
  const legOffsets: [number, number][] = [
    [-tableW / 2 + 0.16, -tableD / 2 + 0.16],
    [tableW / 2 - 0.16, -tableD / 2 + 0.16],
    [-tableW / 2 + 0.16, tableD / 2 - 0.16],
    [tableW / 2 - 0.16, tableD / 2 - 0.16],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.mintEdge);
    leg.position.set(lx, legH / 2, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });
  root.add(tableGroup);

  // ------------------------------------------------------------------
  // 3. DOORWAY ('doorway' — at the door)
  // ------------------------------------------------------------------
  const doorwayGroup = new THREE.Group();
  doorwayGroup.position.set(0.68, 0, -0.25);

  const jambGeo = trackGeo(new THREE.BoxGeometry(0.14, 2.35, 0.16));
  const leftJamb = new THREE.Mesh(jambGeo, mats.podiumWhite);
  leftJamb.position.set(-0.68, 1.175, 0);
  leftJamb.castShadow = true;
  const rightJamb = new THREE.Mesh(jambGeo, mats.podiumWhite);
  rightJamb.position.set(0.68, 1.175, 0);
  rightJamb.castShadow = true;
  const headerBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.5, 0.16, 0.18)),
    mats.podiumWhite
  );
  headerBar.position.set(0, 2.32, 0);
  headerBar.castShadow = true;

  // Slightly ajar mint door panel + brass handle
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0.6, 0, 0);
  doorPivot.rotation.y = -0.38;
  const doorLeaf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.2, 2.22, 0.08)),
    mats.mintPrimary
  );
  doorLeaf.position.set(-0.6, 1.11, 0);
  doorLeaf.castShadow = true;
  const knob = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.06, 12, 10)),
    mats.furNavy
  );
  knob.position.set(-1.05, 1.02, 0.08);
  doorPivot.add(doorLeaf, knob);

  // Welcome mat
  const matMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 0.03, 0.65)),
    mats.mintEdge
  );
  matMesh.position.set(-0.05, 0.015, 0.42);
  matMesh.receiveShadow = true;

  doorwayGroup.add(leftJamb, rightJamb, headerBar, doorPivot, matMesh);
  root.add(doorwayGroup);

  // ------------------------------------------------------------------
  // 4. CALENDAR & CLOCK DESK STAND ('calendar-clock')
  // ------------------------------------------------------------------
  const calendarClockGroup = new THREE.Group();
  calendarClockGroup.position.set(0.75, 0, -0.15);

  const standBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.14, 0.72)),
    mats.podiumWhite
  );
  standBase.position.y = 0.07;
  standBase.castShadow = true;

  const boardBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.28, 1.28, 0.08)),
    mats.mintPrimary
  );
  boardBack.position.set(0, 0.85, 0);
  boardBack.castShadow = true;

  const boardFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.16, 1.16)),
    mats.timeDisplayMat
  );
  boardFront.position.set(0, 0.85, 0.044);

  calendarClockGroup.add(standBase, boardBack, boardFront);
  root.add(calendarClockGroup);

  // ------------------------------------------------------------------
  // 5. FISH MEAL BOWL ('fish-meal')
  // ------------------------------------------------------------------
  const fishMealGroup = new THREE.Group();
  fishMealGroup.position.set(0.68, 0, 0.45);

  const mealMat = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.025, 24)),
    mats.podiumWhite
  );
  mealMat.position.y = 0.012;
  mealMat.receiveShadow = true;

  const bowlOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.25, 0.22, 24)),
    mats.mintPrimary
  );
  bowlOuter.position.y = 0.12;
  bowlOuter.castShadow = true;

  const bowlRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.31, 0.032, 10, 24)),
    mats.mintEdge
  );
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.position.y = 0.22;

  const milkSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.265, 0.265, 0.02, 22)),
    mats.creamPorcelain
  );
  milkSurface.position.y = 0.2;
  milkSurface.visible = false;

  fishMealGroup.add(mealMat, bowlOuter, bowlRim, milkSurface);
  root.add(fishMealGroup);

  // ------------------------------------------------------------------
  // 6. TUNNEL & PATH ('tunnel-path' — moveThrough)
  // Sized with generous vertical headroom (apex 1.82 m) so cat + ears + hat fit inside cleanly.
  // ------------------------------------------------------------------
  const tunnelGroup = new THREE.Group();
  const { wallHeight, archRadius, length, stripWidth, stripDepth } = TUNNEL_DIMENSIONS;
  const tunnelArchGeo = trackGeo(
    new THREE.CylinderGeometry(archRadius, archRadius, length, 28, 1, true, 0, Math.PI)
  );
  const tunnelArch = new THREE.Mesh(tunnelArchGeo, mats.mintTunnelArch);
  tunnelArch.rotation.z = Math.PI / 2;
  tunnelArch.position.set(0, wallHeight, -0.05);
  tunnelArch.renderOrder = 2;

  const tunnelWallGeo = trackGeo(new THREE.BoxGeometry(length, wallHeight, 0.14));
  const tunnelWallFront = new THREE.Mesh(tunnelWallGeo, mats.mintPrimary);
  tunnelWallFront.position.set(0, wallHeight / 2, -0.05 + archRadius);
  tunnelWallFront.castShadow = true;
  tunnelWallFront.receiveShadow = true;
  const tunnelWallBack = new THREE.Mesh(tunnelWallGeo, mats.mintPrimary);
  tunnelWallBack.position.set(0, wallHeight / 2, -0.05 - archRadius);
  tunnelWallBack.castShadow = true;
  tunnelWallBack.receiveShadow = true;

  // Tunnel floor strip
  const tunnelStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(stripWidth, 0.03, stripDepth)),
    mats.podiumWhite
  );
  tunnelStrip.position.set(0, 0.015, -0.05);
  tunnelStrip.receiveShadow = true;

  // Trim rings + vertical portal pillars at left and right openings
  const archRimGeo = trackGeo(new THREE.TorusGeometry(archRadius, 0.065, 10, 28, Math.PI));
  const portalPillarGeo = trackGeo(new THREE.BoxGeometry(0.11, wallHeight + 0.04, 0.16));
  const portalX = length / 2;
  const rimL = new THREE.Mesh(archRimGeo, mats.mintEdge);
  rimL.rotation.y = Math.PI / 2;
  rimL.position.set(-portalX, wallHeight, -0.05);
  const rimR = new THREE.Mesh(archRimGeo, mats.mintEdge);
  rimR.rotation.y = Math.PI / 2;
  rimR.position.set(portalX, wallHeight, -0.05);

  [-portalX, portalX].forEach((px) => {
    [-archRadius, archRadius].forEach((pz) => {
      const pillar = new THREE.Mesh(portalPillarGeo, mats.mintEdge);
      pillar.position.set(px, (wallHeight + 0.04) / 2, -0.05 + pz);
      pillar.castShadow = true;
      tunnelGroup.add(pillar);
    });
  });

  tunnelGroup.add(tunnelArch, tunnelWallFront, tunnelWallBack, tunnelStrip, rimL, rimR);
  root.add(tunnelGroup);

  // ------------------------------------------------------------------
  // 7. STAIRS ('stairs' — climbUp / climbDown)
  // ------------------------------------------------------------------
  const stairsGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const stepH = 0.26 * (i + 1);
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, stepH, 1.2)),
      i % 2 === 0 ? mats.mintPrimary : mats.mintEdge
    );
    step.position.set(-0.9 + i * 0.6, stepH / 2, 0);
    step.castShadow = true;
    step.receiveShadow = true;
    stairsGroup.add(step);
  }
  root.add(stairsGroup);

  // ------------------------------------------------------------------
  // 8. FENCE HURDLE ('fence' — jumpOver)
  // ------------------------------------------------------------------
  const fenceGroup = new THREE.Group();
  const postGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.92, 0.14));
  [-0.95, 0.95].forEach((px) => {
    const post = new THREE.Mesh(postGeo, mats.podiumWhite);
    post.position.set(px, 0.46, 0);
    post.castShadow = true;
    fenceGroup.add(post);
  });
  [0.34, 0.68].forEach((ry) => {
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.12, 0.08)),
      mats.mintPrimary
    );
    rail.position.set(0, ry, 0);
    rail.castShadow = true;
    fenceGroup.add(rail);
  });
  root.add(fenceGroup);

  // ------------------------------------------------------------------
  // 9. SOFA ('sofa' — under/on sofa)
  // ------------------------------------------------------------------
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(0, 0, -0.15);

  const sofaBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 0.3, 1.05)),
    mats.mintPrimary
  );
  sofaBase.position.set(0, 0.73, 0);
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;

  const sofaBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 0.62, 0.26)),
    mats.mintEdge
  );
  sofaBack.position.set(0, 1.12, -0.4);
  sofaBack.castShadow = true;

  [-1.08, 1.08].forEach((ax) => {
    const arm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.48, 1.05)),
      mats.mintEdge
    );
    arm.position.set(ax, 0.96, 0);
    arm.castShadow = true;
    sofaGroup.add(arm);
  });
  // Sofa legs with generous 0.58-unit underside clearance for hiding without clipping
  const sofaLegGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.58, 10));
  [
    [-1.02, -0.38],
    [1.02, -0.38],
    [-1.02, 0.38],
    [1.02, 0.38],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(sofaLegGeo, mats.woodDark);
    leg.position.set(lx, 0.29, lz);
    sofaGroup.add(leg);
  });

  sofaGroup.add(sofaBase, sofaBack);

  // Plush seat seam & button-tufted back detailing (stays clear of underside y <= 0.58)
  const seatPadGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.04, 0.78));
  [-0.5, 0.5].forEach((cx) => {
    const seatPad = new THREE.Mesh(seatPadGeo, mats.mintBook);
    seatPad.position.set(cx, 0.885, 0.08);
    seatPad.receiveShadow = true;
    sofaGroup.add(seatPad);
  });
  const backTuftGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 10));
  [-0.58, 0, 0.58].forEach((tx) => {
    const tuft = new THREE.Mesh(backTuftGeo, mats.brassGold);
    tuft.rotation.x = Math.PI / 2;
    tuft.position.set(tx, 1.15, -0.26);
    sofaGroup.add(tuft);
  });
  // Corner throw pillows tucked safely at outer arms (leaving center seat clear)
  const pillowGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.14));
  [-0.82, 0.82].forEach((px, idx) => {
    const pillow = new THREE.Mesh(
      pillowGeo,
      idx === 0 ? mats.loungePillowTerracottaMat : mats.loungePillowCreamMat
    );
    pillow.position.set(px, 1.02, -0.14);
    pillow.rotation.set(-0.22, idx === 0 ? 0.32 : -0.32, idx === 0 ? 0.18 : -0.18);
    pillow.castShadow = true;
    sofaGroup.add(pillow);
  });

  root.add(sofaGroup);

  // ------------------------------------------------------------------
  // 10. RUG & CHAIR ('rug-chair' — moveAcross / movePast)
  // ------------------------------------------------------------------
  const rugChairGroup = new THREE.Group();

  const rugMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.38, 1.38, 0.03, 36)),
    mats.mintBook
  );
  rugMesh.position.set(0, 0.015, 0.15);
  rugMesh.receiveShadow = true;
  rugChairGroup.add(rugMesh);

  // Small chair landmark off-center for "past the chair"
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0.1, 0, -0.62);
  const chairSeat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.09, 0.72)),
    mats.woodWarm
  );
  chairSeat.position.y = 0.56;
  chairSeat.castShadow = true;
  const chairBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.65, 0.09)),
    mats.woodDark
  );
  chairBack.position.set(0, 0.9, -0.32);
  chairBack.castShadow = true;
  const cLegGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.56, 10));
  [
    [-0.3, -0.28],
    [0.3, -0.28],
    [-0.3, 0.28],
    [0.3, 0.28],
  ].forEach(([cx, cz]) => {
    const cl = new THREE.Mesh(cLegGeo, mats.woodDark);
    cl.position.set(cx, 0.28, cz);
    chairGroup.add(cl);
  });
  chairGroup.add(chairSeat, chairBack);
  rugChairGroup.add(chairGroup);
  root.add(rugChairGroup);

  // ------------------------------------------------------------------
  // 11. REQUESTER PATH MARKERS ('requester-path' — bring vs take)
  // ------------------------------------------------------------------
  const requesterPathGroup = new THREE.Group();
  const herePad = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 24)),
    mats.mintPrimary
  );
  herePad.position.set(-1.15, 0.02, 0.2);

  const thereBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.85, 0.45, 0.85)),
    mats.podiumWhite
  );
  thereBox.position.set(1.25, 0.225, -0.15);
  thereBox.castShadow = true;

  const pathStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 0.02, 0.16)),
    mats.mintEdge
  );
  pathStrip.position.set(0.05, 0.01, 0.02);

  requesterPathGroup.add(herePad, thereBox, pathStrip);
  root.add(requesterPathGroup);

  // ------------------------------------------------------------------
  // 12. FALLEN BOWL ('fallen-bowl' — hear unexpected noise)
  // ------------------------------------------------------------------
  const fallenBowlGroup = new THREE.Group();
  fallenBowlGroup.position.set(0.88, 0, 0.32);

  const tippedBowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.24, 20)),
    mats.mintPrimary
  );
  tippedBowl.rotation.z = Math.PI * 0.62;
  tippedBowl.rotation.y = 0.45;
  tippedBowl.position.set(0, 0.25, 0);
  tippedBowl.castShadow = true;

  const spillDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.36, 20)),
    mats.mintBook
  );
  spillDisc.rotation.x = -Math.PI / 2;
  spillDisc.position.set(-0.28, 0.018, 0.08);
  fallenBowlGroup.add(tippedBowl, spillDisc);
  root.add(fallenBowlGroup);

  // ------------------------------------------------------------------
  // 13. BIRD PERCH ('bird-perch' — see vs watch)
  // ------------------------------------------------------------------
  const birdPerchGroup = new THREE.Group();
  birdPerchGroup.position.set(1.12, 0, -0.35);

  const perchBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 20)),
    mats.podiumWhite
  );
  perchBase.position.y = 0.05;
  const perchPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.55, 14)),
    mats.woodDark
  );
  perchPost.position.y = 0.82;
  perchPost.castShadow = true;
  const perchBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 12)),
    mats.woodWarm
  );
  perchBar.rotation.z = Math.PI / 2;
  perchBar.position.set(-0.1, 1.58, 0);

  // Bird body
  const birdGroup = new THREE.Group();
  birdGroup.position.set(-0.14, 1.73, 0.04);
  birdGroup.rotation.y = -0.55;
  const birdBody = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.15, 18, 14)),
    mats.birdBlue
  );
  birdBody.scale.set(1.15, 0.9, 0.9);
  birdBody.castShadow = true;
  birdGroup.add(birdBody);

  const birdHead = new THREE.Group();
  birdHead.position.set(-0.12, 0.12, 0);
  const birdHeadSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.105, 14, 12)),
    mats.birdBlue
  );
  const beak = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.038, 0.1, 10)),
    mats.coralToy
  );
  beak.rotation.z = Math.PI / 2;
  beak.position.set(-0.13, -0.01, 0);
  const bEye = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.018, 8, 8)),
    mats.eyeDark
  );
  bEye.position.set(-0.06, 0.03, 0.082);
  birdHead.add(birdHeadSphere, beak, bEye);
  birdGroup.add(birdHead);

  const wingGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
  const birdWingL = new THREE.Mesh(wingGeo, mats.birdWing);
  birdWingL.scale.set(1.3, 0.6, 0.45);
  birdWingL.position.set(0.04, 0.03, 0.12);
  const birdWingR = birdWingL.clone();
  birdWingR.position.set(0.04, 0.03, -0.12);
  birdGroup.add(birdWingL, birdWingR);

  birdPerchGroup.add(perchBase, perchPost, perchBar, birdGroup);
  root.add(birdPerchGroup);

  // ------------------------------------------------------------------
  // 14. CLASSROOM LECTURE ('classroom-lecture')
  // ------------------------------------------------------------------
  const classroomGroup = new THREE.Group();

  const podium = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.16, 0.22, 0.92)),
    mats.podiumWhite
  );
  podium.position.set(-0.78, 0.11, 0.2);
  podium.castShadow = true;
  podium.receiveShadow = true;
  classroomGroup.add(podium);

  const easelGroup = new THREE.Group();
  easelGroup.position.set(0.32, 0, -0.58);
  easelGroup.rotation.y = -0.12;

  const easelLegGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.038, 1.6, 12));
  const easelLegL = new THREE.Mesh(easelLegGeo, mats.podiumWhite);
  easelLegL.position.set(-0.56, 0.76, 0.08);
  easelLegL.rotation.z = -0.12;
  easelLegL.rotation.x = 0.14;
  const easelLegR = new THREE.Mesh(easelLegGeo, mats.podiumWhite);
  easelLegR.position.set(0.56, 0.76, 0.08);
  easelLegR.rotation.z = 0.12;
  easelLegR.rotation.x = 0.14;

  const boardPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.62, 1.32, 0.06)),
    mats.podiumWhite
  );
  boardPanel.position.set(0, 1.56, 0);
  boardPanel.castShadow = true;

  const boardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.52, 1.22)),
    mats.whiteboardMat
  );
  boardFace.position.set(0, 1.56, 0.033);

  const boardTopBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.72, 14)),
    mats.mintPrimary
  );
  boardTopBar.rotation.z = Math.PI / 2;
  boardTopBar.position.set(0, 2.24, 0.01);

  const boardBottomBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.66, 0.07, 0.1)),
    mats.mintEdge
  );
  boardBottomBar.position.set(0, 0.9, 0.02);

  easelGroup.add(
    easelLegL,
    easelLegR,
    boardPanel,
    boardFace,
    boardTopBar,
    boardBottomBar
  );
  classroomGroup.add(easelGroup);

  const bookGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.038, 0.56));
  const bookCount = 16;
  const bookStack = new THREE.InstancedMesh(bookGeo, mats.mintBook, bookCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bookCount; i++) {
    dummy.position.set(
      1.55 + Math.sin(i * 1.4) * 0.015,
      0.02 + i * 0.04,
      -0.12 + Math.cos(i * 1.1) * 0.015
    );
    dummy.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.04;
    dummy.updateMatrix();
    bookStack.setMatrixAt(i, dummy.matrix);
  }
  bookStack.instanceMatrix.needsUpdate = true;
  bookStack.computeBoundingSphere();
  bookStack.castShadow = true;
  classroomGroup.add(bookStack);
  root.add(classroomGroup);

  // ------------------------------------------------------------------
  // 15. SHARED TOY FISH PROP ('toyFishGroup')
  // ------------------------------------------------------------------
  const toyFishGroup = new THREE.Group();
  const fishBody = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.19, 18, 14)),
    mats.coralToy
  );
  fishBody.scale.set(1.4, 0.85, 0.65);
  fishBody.castShadow = true;
  const fishTail = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.13, 0.22, 12)),
    mats.coralToy
  );
  fishTail.rotation.z = -Math.PI / 2;
  fishTail.position.set(0.28, 0, 0);
  const fishEye = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.028, 8, 8)),
    mats.eyeDark
  );
  fishEye.position.set(-0.14, 0.04, 0.11);

  const toyHighlightRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.32, 0.42, 24)),
    mats.highlightRingMat
  );
  toyHighlightRing.rotation.x = -Math.PI / 2;
  toyHighlightRing.position.y = -0.14;
  toyHighlightRing.visible = false;

  toyFishGroup.add(fishBody, fishTail, fishEye, toyHighlightRing);
  root.add(toyFishGroup);

  // ------------------------------------------------------------------
  // 16. WORD BLOCKS & MAGNIFIER ('word-blocks')
  // ------------------------------------------------------------------
  const wordBlocksGroup = new THREE.Group();
  wordBlocksGroup.position.set(0.76, 0, -0.06);

  const wbBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.36, 0.16, 0.72)),
    mats.podiumWhite
  );
  wbBase.position.y = 0.08;
  wbBase.castShadow = true;
  wbBase.receiveShadow = true;

  const wbTower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 1.18, 0.42)),
    mats.mintPrimary
  );
  wbTower.position.set(0, 0.74, 0);
  wbTower.castShadow = true;

  const wbFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.08, 1.08)),
    mats.wordBlockMat
  );
  wbFace.position.set(0, 0.74, 0.215);

  const studGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14));
  [-0.32, 0, 0.32].forEach((sx) => {
    const stud = new THREE.Mesh(studGeo, mats.mintEdge);
    stud.position.set(sx, 1.37, 0);
    stud.castShadow = true;
    wordBlocksGroup.add(stud);
  });

  // Mint detective magnifying glass resting neatly on the right side of the pedestal
  const magPivot = new THREE.Group();
  magPivot.position.set(0.76, 0.44, 0.24);
  magPivot.rotation.z = 0.36;
  magPivot.rotation.y = -0.22;
  const magRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.22, 0.042, 10, 24)),
    mats.mintPrimary
  );
  magRing.position.y = 0.3;
  magRing.castShadow = true;
  const magHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.44, 12)),
    mats.mintEdge
  );
  magHandle.position.y = -0.08;
  magHandle.castShadow = true;
  magPivot.add(magRing, magHandle);

  wordBlocksGroup.add(wbBase, wbTower, wbFace, magPivot);
  root.add(wordBlocksGroup);

  // ------------------------------------------------------------------
  // 17. SHOP COUNTER & REGISTER ('shop-counter' — run a shop)
  // ------------------------------------------------------------------
  const shopCounterGroup = new THREE.Group();
  shopCounterGroup.position.set(0, 0, 0.35);

  const counterBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.15, 0.78, 0.68)),
    mats.mintPrimary
  );
  counterBody.position.y = 0.39;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;

  const counterTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.26, 0.1, 0.78)),
    mats.mintEdge
  );
  counterTop.position.y = 0.82;
  counterTop.castShadow = true;

  const registerBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.24, 0.38)),
    mats.podiumWhite
  );
  registerBase.position.set(0.65, 0.99, 0.02);
  registerBase.castShadow = true;

  const registerScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 0.2, 0.06)),
    mats.mintPrimary
  );
  registerScreen.position.set(0.65, 1.2, -0.06);

  shopCounterGroup.add(counterBody, counterTop, registerBase, registerScreen);

  // Front wainscot trim panels & brass kickplate (facing +Z, keeping rear z <= -0.45 clear)
  const panelTrimGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.52, 0.03));
  [-0.66, 0, 0.66].forEach((px) => {
    const panel = new THREE.Mesh(panelTrimGeo, mats.creamPorcelain);
    panel.position.set(px, 0.42, 0.345);
    panel.receiveShadow = true;
    shopCounterGroup.add(panel);
  });
  const kickplate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.16, 0.08, 0.7)),
    mats.woodDark
  );
  kickplate.position.set(0, 0.04, 0.005);
  shopCounterGroup.add(kickplate);

  // Display glass jars & pastry tray on left counter surface
  const trayMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.03, 18)),
    mats.woodWarm
  );
  trayMesh.position.set(-0.62, 0.885, 0.04);
  const jarBodyGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 14));
  const jarLidGeo = trackGeo(new THREE.CylinderGeometry(0.086, 0.086, 0.03, 14));
  [
    [-0.72, mats.coralToy],
    [-0.5, mats.warmAmber],
  ].forEach(([jx, jarMat]) => {
    const jar = new THREE.Mesh(jarBodyGeo, jarMat as THREE.Material);
    jar.position.set(jx as number, 0.99, 0.04);
    jar.castShadow = true;
    const lid = new THREE.Mesh(jarLidGeo, mats.creamPorcelain);
    lid.position.set(jx as number, 1.09, 0.04);
    shopCounterGroup.add(jar, lid);
  });
  shopCounterGroup.add(trayMesh);

  // Striped market awning elevated cleanly above cat (poles at z = 0.28 in front of counter)
  const awningPostGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 1.15, 10));
  [-1.04, 1.04].forEach((ax) => {
    const post = new THREE.Mesh(awningPostGeo, mats.woodDark);
    post.position.set(ax, 1.42, 0.28);
    post.castShadow = true;
    shopCounterGroup.add(post);
  });
  const awningStripeGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.055, 0.62));
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      awningStripeGeo,
      i % 2 === 0 ? mats.mintPrimary : mats.creamPorcelain
    );
    stripe.position.set(-0.9 + i * 0.36, 2.02, 0.24);
    stripe.rotation.x = 0.22;
    stripe.castShadow = true;
    shopCounterGroup.add(stripe);
  }
  root.add(shopCounterGroup);

  // ------------------------------------------------------------------
  // 18. CUSHION & STOOL ('cushion-stool' — rest / permission / get up)
  // ------------------------------------------------------------------
  const cushionStoolGroup = new THREE.Group();

  const cushionMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.82, 24, 16)),
    mats.mintPrimary
  );
  cushionMesh.scale.set(1.25, 0.28, 1.05);
  cushionMesh.position.set(-0.28, 0.18, 0.08);
  cushionMesh.castShadow = true;
  cushionMesh.receiveShadow = true;

  const cushionPiping = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.83, 0.026, 8, 28)),
    mats.creamPorcelain
  );
  cushionPiping.rotation.x = Math.PI / 2;
  cushionPiping.scale.set(1.24, 1.04, 1);
  cushionPiping.position.set(-0.28, 0.21, 0.08);

  const cushionTuft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.026, 12)),
    mats.warmAmber
  );
  cushionTuft.position.set(-0.28, 0.4, 0.08);

  const stoolTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 24)),
    mats.mintEdge
  );
  stoolTop.position.set(0.95, 0.68, -0.08);
  stoolTop.castShadow = true;

  const stoolPiping = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.47, 0.02, 8, 24)),
    mats.creamPorcelain
  );
  stoolPiping.rotation.x = Math.PI / 2;
  stoolPiping.position.set(0.95, 0.74, -0.08);

  const stoolRung = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.022, 8, 24)),
    mats.woodDark
  );
  stoolRung.rotation.x = Math.PI / 2;
  stoolRung.position.set(0.95, 0.24, -0.08);

  const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.68, 10));
  [
    [0.72, -0.28],
    [1.18, -0.28],
    [0.72, 0.12],
    [1.18, 0.12],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(stoolLegGeo, mats.mintPrimary);
    leg.position.set(lx, 0.34, lz);
    leg.rotation.z = lx < 0.95 ? 0.08 : -0.08;
    leg.castShadow = true;
    cushionStoolGroup.add(leg);
  });

  cushionStoolGroup.add(
    cushionMesh,
    cushionPiping,
    cushionTuft,
    stoolTop,
    stoolPiping,
    stoolRung
  );
  root.add(cushionStoolGroup);

  // ------------------------------------------------------------------
  // 19. PASSIVE STAGE ('passive-stage' — active vs passive & relatives)
  // ------------------------------------------------------------------
  const passiveStageGroup = new THREE.Group();

  const receiverPlinth = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.36, 28)),
    mats.podiumWhite
  );
  receiverPlinth.position.set(0.45, 0.18, 0.05);
  receiverPlinth.castShadow = true;
  receiverPlinth.receiveShadow = true;

  const receiverTopTrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 28)),
    mats.mintPrimary
  );
  receiverTopTrim.position.set(0.45, 0.38, 0.05);

  const passiveSpotRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.76, 0.9, 32)),
    mats.highlightRingMat
  );
  passiveSpotRing.rotation.x = -Math.PI / 2;
  passiveSpotRing.position.set(0.45, 0.02, 0.05);

  const sideSmallCrate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.42, 0.56)),
    mats.mintEdge
  );
  sideSmallCrate.position.set(-1.12, 0.21, -0.58);
  sideSmallCrate.castShadow = true;

  passiveStageGroup.add(receiverPlinth, receiverTopTrim, passiveSpotRing, sideSmallCrate);
  root.add(passiveStageGroup);

  // ------------------------------------------------------------------
  // 20. CLAUSE BRIDGE ('clause-bridge' — conditionals, inversion, correlatives)
  // ------------------------------------------------------------------
  const clauseBridgeGroup = new THREE.Group();

  const leftClausePlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 0.38, 0.88)),
    mats.podiumWhite
  );
  leftClausePlinth.position.set(-0.98, 0.19, 0.08);
  leftClausePlinth.castShadow = true;
  leftClausePlinth.receiveShadow = true;

  const rightClausePlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 0.52, 0.88)),
    mats.mintPrimary
  );
  rightClausePlinth.position.set(0.98, 0.26, 0.08);
  rightClausePlinth.castShadow = true;
  rightClausePlinth.receiveShadow = true;

  const bridgeDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 0.12, 0.56)),
    mats.mintEdge
  );
  bridgeDeck.position.set(0, 0.28, 0.08);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;

  const clauseBoardBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.3, 0.96, 0.08)),
    mats.podiumWhite
  );
  clauseBoardBack.position.set(0, 1.82, -0.82);
  clauseBoardBack.castShadow = true;

  const clauseBoardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.18, 0.84)),
    mats.clauseBridgeMat
  );
  clauseBoardFace.position.set(0, 1.82, -0.775);

  const clausePostGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.44, 12));
  [-0.72, 0.72].forEach((px) => {
    const post = new THREE.Mesh(clausePostGeo, mats.mintEdge);
    post.position.set(px, 0.72, -0.82);
    post.castShadow = true;
    clauseBridgeGroup.add(post);
  });

  clauseBridgeGroup.add(
    leftClausePlinth,
    rightClausePlinth,
    bridgeDeck,
    clauseBoardBack,
    clauseBoardFace
  );
  root.add(clauseBridgeGroup);

  // ------------------------------------------------------------------
  // 20b. COZY THERAPIST / CHILL LOUNGE ('cozy-lounge')
  // Two angled plush sofas, warm oak bookshelves, area rug, low coffee table,
  // arched brass lamp, botanical frames, and corner plant.
  // ------------------------------------------------------------------
  const cozyLoungeGroup = new THREE.Group();
  cozyLoungeGroup.name = 'CozyLoungeGroup';

  // Warm back accent wall + oak wainscoting trim (set back at z = -1.86)
  const backWallPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 2.55, 0.08)),
    mats.loungeWallMat
  );
  backWallPanel.position.set(0, 1.275, -1.86);
  backWallPanel.receiveShadow = true;

  const backWainscot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 0.72, 0.1)),
    mats.loungeWainscotMat
  );
  backWainscot.position.set(0, 0.36, -1.84);
  backWainscot.receiveShadow = true;

  const backDadoRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.64, 0.055, 0.13)),
    mats.loungeOakMat
  );
  backDadoRail.position.set(0, 0.73, -1.83);

  cozyLoungeGroup.add(backWallPanel, backWainscot, backDadoRail);

  // Two minimalist framed botanical artworks centered between the bookshelves
  [-0.36, 0.36].forEach((fx, idx) => {
    const frameGroup = new THREE.Group();
    frameGroup.position.set(fx, 1.56, -1.8);
    const frameOuter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.54, 0.66, 0.04)),
      mats.loungeOakMat
    );
    frameOuter.castShadow = true;
    const frameMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.44, 0.56, 0.045)),
      mats.loungePillowCreamMat
    );
    const artStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.01, 0.28, 8)),
      mats.loungeWalnutMat
    );
    artStem.position.set(0, -0.02, 0.026);
    const artLeafGeo = trackGeo(new THREE.SphereGeometry(0.065, 12, 10));
    const leafA = new THREE.Mesh(
      artLeafGeo,
      idx === 0 ? mats.loungeLeafMat : mats.loungeSofaSageMat
    );
    leafA.scale.set(0.65, 1.25, 0.22);
    leafA.position.set(-0.045, 0.06, 0.028);
    leafA.rotation.z = 0.42;
    const leafB = leafA.clone();
    leafB.position.set(0.045, 0.01, 0.028);
    leafB.rotation.z = -0.46;
    const leafC = leafA.clone();
    leafC.position.set(0, 0.12, 0.028);
    leafC.rotation.z = 0.04;
    frameGroup.add(frameOuter, frameMat, artStem, leafA, leafB, leafC);
    cozyLoungeGroup.add(frameGroup);
  });

  // Warm woven oval area rug (offset y >= 0.02 above floor to avoid Z-fighting)
  const loungeRugTrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.78, 1.78, 0.02, 44)),
    mats.loungeRugTrimMat
  );
  loungeRugTrim.scale.set(1.14, 1, 0.72);
  loungeRugTrim.position.set(0, 0.022, 0.2);
  loungeRugTrim.receiveShadow = true;

  const loungeRugInner = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.68, 1.68, 0.024, 44)),
    mats.loungeRugMat
  );
  loungeRugInner.scale.set(1.12, 1, 0.7);
  loungeRugInner.position.set(0, 0.028, 0.2);
  loungeRugInner.receiveShadow = true;
  cozyLoungeGroup.add(loungeRugTrim, loungeRugInner);

  // Wooden bookshelves framing the back corners
  const makeLoungeBookshelf = (xPos: number, zPos: number, isLeft: boolean) => {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(xPos, 0, zPos);

    const w = 1.22;
    const h = 1.98;
    const d = 0.4;
    const sideGeo = trackGeo(new THREE.BoxGeometry(0.055, h, d));
    const sideL = new THREE.Mesh(sideGeo, mats.loungeOakMat);
    sideL.position.set(-w / 2 + 0.028, h / 2, 0);
    sideL.castShadow = true;
    sideL.receiveShadow = true;
    const sideR = sideL.clone();
    sideR.position.x = w / 2 - 0.028;

    const backBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.03)),
      mats.loungeWalnutMat
    );
    backBoard.position.set(0, h / 2, -d / 2 + 0.018);

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.1, d - 0.02)),
      mats.loungeWalnutMat
    );
    plinth.position.set(0, 0.05, 0);

    const crown = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.08, 0.065, d + 0.05)),
      mats.loungeOakMat
    );
    crown.position.set(0, h + 0.02, 0.01);
    crown.castShadow = true;

    shelfGroup.add(sideL, sideR, backBoard, plinth, crown);

    const plankGeo = trackGeo(new THREE.BoxGeometry(w - 0.08, 0.04, d - 0.04));
    const shelfYs = [0.12, 0.64, 1.18, 1.72];
    shelfYs.forEach((sy) => {
      const plank = new THREE.Mesh(plankGeo, mats.loungeOakMat);
      plank.position.set(0, sy, 0.01);
      plank.castShadow = true;
      plank.receiveShadow = true;
      shelfGroup.add(plank);
    });

    // Curated colorful hardcover books with subtle height & tilt variation
    const bookMats = [
      mats.loungeBookNavyMat,
      mats.loungeBookTerracottaMat,
      mats.loungeBookAmberMat,
      mats.loungeSofaSageMat,
      mats.loungePillowCreamMat,
    ];
    const shelfRows: { y: number; offsets: number[]; tiltLast?: boolean }[] = [
      { y: 1.2, offsets: [-0.42, -0.34, -0.26, -0.18, -0.1, 0.02] },
      { y: 0.66, offsets: [-0.38, -0.3, -0.22, 0.18, 0.26, 0.34], tiltLast: true },
      { y: 1.74, offsets: isLeft ? [-0.36, -0.28, -0.2] : [0.14, 0.22, 0.3, 0.38] },
    ];
    shelfRows.forEach((row, rIdx) => {
      row.offsets.forEach((bx, bIdx) => {
        const bh = 0.28 + ((bIdx + rIdx) % 3) * 0.045;
        const book = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.062, bh, 0.22)),
          bookMats[(bIdx + rIdx + (isLeft ? 0 : 2)) % bookMats.length]
        );
        book.position.set(bx, row.y + bh / 2, 0.02);
        if (row.tiltLast && bIdx === row.offsets.length - 1) {
          book.rotation.z = -0.18;
          book.position.x += 0.03;
        }
        book.castShadow = true;
        shelfGroup.add(book);
      });
    });

    // Cozy bookshelf accents: woven basket on bottom shelf + tiny potted succulent
    const basket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.26, 0.28)),
      mats.loungeRugTrimMat
    );
    basket.position.set(isLeft ? -0.24 : 0.24, 0.27, 0.02);
    basket.castShadow = true;
    shelfGroup.add(basket);

    const smallPot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.085, 0.065, 0.14, 14)),
      mats.loungePotMat
    );
    smallPot.position.set(isLeft ? 0.28 : -0.28, 1.81, 0.03);
    const smallPlantCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
      mats.loungeLeafMat
    );
    smallPlantCrown.scale.set(1.15, 0.85, 1.15);
    smallPlantCrown.position.set(isLeft ? 0.28 : -0.28, 1.92, 0.03);
    shelfGroup.add(smallPot, smallPlantCrown);

    return shelfGroup;
  };

  cozyLoungeGroup.add(
    makeLoungeBookshelf(-1.46, -1.52, true),
    makeLoungeBookshelf(1.46, -1.52, false)
  );

  // Helper to build a composite multi-part plush sofa (seat surface top = y: 0.50)
  const makePlushSofa = (
    fabricMat: THREE.MeshStandardMaterial,
    pillowMat: THREE.MeshStandardMaterial,
    pillowSideSign: number
  ) => {
    const sofa = new THREE.Group();

    // 4 tapered walnut legs (y = 0..0.18)
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.028, 0.18, 10));
    [
      [-0.5, -0.38],
      [0.5, -0.38],
      [-0.5, 0.38],
      [0.5, 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.loungeWalnutMat);
      leg.position.set(lx, 0.09, lz);
      leg.castShadow = true;
      sofa.add(leg);
    });

    // Upholstered base frame (y = 0.18..0.35)
    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.24, 0.17, 0.98)),
      fabricMat
    );
    frame.position.set(0, 0.265, 0);
    frame.castShadow = true;
    frame.receiveShadow = true;
    sofa.add(frame);

    // Soft seat cushion deck (top flush at y = 0.50!)
    const cushion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.02, 0.15, 0.78)),
      fabricMat
    );
    cushion.position.set(0, 0.425, 0.09);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    sofa.add(cushion);

    // Rounded front seat lip bolster
    const frontBolster = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 1.02, 16)),
      fabricMat
    );
    frontBolster.rotation.z = Math.PI / 2;
    frontBolster.position.set(0, 0.425, 0.47);
    frontBolster.castShadow = true;
    sofa.add(frontBolster);

    // Plush angled backrest (behind local z = -0.32 so seated cat has clean clearance)
    const backrest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.24, 0.56, 0.2)),
      fabricMat
    );
    backrest.position.set(0, 0.72, -0.4);
    backrest.rotation.x = -0.1;
    backrest.castShadow = true;
    backrest.receiveShadow = true;
    sofa.add(backrest);

    const backTopRoll = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 1.24, 16)),
      fabricMat
    );
    backTopRoll.rotation.z = Math.PI / 2;
    backTopRoll.position.set(0, 0.99, -0.43);
    sofa.add(backTopRoll);

    // Two low rolled armrests
    const armBodyGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.34, 0.96));
    const armRollGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.96, 14));
    [-0.55, 0.55].forEach((ax) => {
      const armBody = new THREE.Mesh(armBodyGeo, fabricMat);
      armBody.position.set(ax, 0.5, 0);
      armBody.castShadow = true;
      armBody.receiveShadow = true;
      const armRoll = new THREE.Mesh(armRollGeo, fabricMat);
      armRoll.rotation.x = Math.PI / 2;
      armRoll.position.set(ax, 0.67, 0);
      armRoll.castShadow = true;
      sofa.add(armBody, armRoll);
    });

    // Tucked accent throw pillow positioned to outer corner so cat sits centered without clipping
    const pillow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.25, 0.11)),
      pillowMat
    );
    pillow.position.set(pillowSideSign * 0.32, 0.61, -0.22);
    pillow.rotation.set(-0.24, -pillowSideSign * 0.35, pillowSideSign * 0.14);
    pillow.castShadow = true;
    sofa.add(pillow);

    return sofa;
  };

  // Left Therapist Sofa (angled +0.72 rad toward companion & viewer)
  const leftTherapistSofa = makePlushSofa(
    mats.loungeSofaSageMat,
    mats.loungePillowCreamMat,
    -1
  );
  leftTherapistSofa.position.set(-1.22, 0, 0.18);
  leftTherapistSofa.rotation.y = 0.72;
  cozyLoungeGroup.add(leftTherapistSofa);

  // Right Companion Sofa (angled -0.72 rad toward primary cat & viewer)
  const rightCompanionSofa = makePlushSofa(
    mats.loungeSofaCreamMat,
    mats.loungePillowTerracottaMat,
    1
  );
  rightCompanionSofa.position.set(1.22, 0, 0.18);
  rightCompanionSofa.rotation.y = -0.72;
  cozyLoungeGroup.add(rightCompanionSofa);

  // Low round walnut coffee table between the two sofas (compact height y = 0.35 so sightlines stay wide open)
  const coffeeTableGroup = new THREE.Group();
  coffeeTableGroup.position.set(0, 0, 0.42);
  const ctTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.048, 28)),
    mats.loungeWalnutMat
  );
  ctTop.position.y = 0.326;
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  const ctRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.025, 28)),
    mats.loungeOakMat
  );
  ctRim.position.y = 0.295;
  coffeeTableGroup.add(ctTop, ctRim);

  const ctLegGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.02, 0.31, 10));
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 + 0.3;
    const leg = new THREE.Mesh(ctLegGeo, mats.loungeWalnutMat);
    leg.position.set(Math.cos(ang) * 0.24, 0.15, Math.sin(ang) * 0.24);
    leg.rotation.z = -Math.cos(ang) * 0.14;
    leg.rotation.x = Math.sin(ang) * 0.14;
    leg.castShadow = true;
    coffeeTableGroup.add(leg);
  }

  // Warm ceramic teapot + two tiny mugs on the coffee table
  const teapotBody = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.085, 16, 12)),
    mats.creamPorcelain
  );
  teapotBody.scale.set(1.1, 0.85, 1.1);
  teapotBody.position.set(0, 0.41, -0.06);
  teapotBody.castShadow = true;
  const teapotLid = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.032, 12, 10)),
    mats.loungeSofaSageMat
  );
  teapotLid.position.set(0, 0.49, -0.06);
  coffeeTableGroup.add(teapotBody, teapotLid);

  const mugGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.075, 14));
  [
    [-0.17, 0.09],
    [0.17, 0.09],
  ].forEach(([mx, mz]) => {
    const mug = new THREE.Mesh(mugGeo, mats.loungePillowCreamMat);
    mug.position.set(mx, 0.388, mz);
    mug.castShadow = true;
    coffeeTableGroup.add(mug);
  });
  cozyLoungeGroup.add(coffeeTableGroup);

  // Warm Arched Brass Floor Lamp (left flank)
  const floorLampGroup = new THREE.Group();
  floorLampGroup.position.set(-2.02, 0, -0.68);
  const lampBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.23, 0.04, 24)),
    mats.brassGold
  );
  lampBase.position.y = 0.02;
  lampBase.castShadow = true;
  const lampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(-0.04, 1.12, 0),
    new THREE.Vector3(0.06, 1.98, 0.12),
    new THREE.Vector3(0.32, 2.08, 0.26),
  ]);
  const lampStem = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(lampCurve, 22, 0.022, 10, false)),
    mats.brassGold
  );
  lampStem.castShadow = true;
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 0.28, 22)),
    mats.loungeLampShadeMat
  );
  lampShade.position.set(0.34, 1.92, 0.28);
  floorLampGroup.add(lampBase, lampStem, lampShade);
  cozyLoungeGroup.add(floorLampGroup);

  // Calm Corner Lounge Plant (right flank)
  const loungePlantGroup = new THREE.Group();
  loungePlantGroup.position.set(2.02, 0, -0.72);
  const plantStand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.19, 0.17, 0.18, 18)),
    mats.loungeWalnutMat
  );
  plantStand.position.y = 0.09;
  const plantPot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.16, 0.34, 20)),
    mats.loungePotMat
  );
  plantPot.position.y = 0.34;
  plantPot.castShadow = true;
  loungePlantGroup.add(plantStand, plantPot);

  const leafGeo = trackGeo(new THREE.SphereGeometry(0.16, 12, 10));
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.42, 8)),
      mats.loungeLeafMat
    );
    stem.position.set(Math.cos(ang) * 0.08, 0.64, Math.sin(ang) * 0.08);
    stem.rotation.z = -Math.cos(ang) * 0.34;
    stem.rotation.x = Math.sin(ang) * 0.34;
    const leaf = new THREE.Mesh(leafGeo, mats.loungeLeafMat);
    leaf.scale.set(0.65, 1.35, 0.24);
    leaf.position.set(Math.cos(ang) * 0.18, 0.84 + (i % 2) * 0.08, Math.sin(ang) * 0.18);
    leaf.rotation.y = -ang + Math.PI / 2;
    leaf.rotation.x = 0.48;
    leaf.castShadow = true;
    loungePlantGroup.add(stem, leaf);
  }
  cozyLoungeGroup.add(loungePlantGroup);

  root.add(cozyLoungeGroup);

  // ------------------------------------------------------------------
  // 21. SPATIAL PHYSICS VECTOR INDICATORS ('vectorArrowGroup')
  // ------------------------------------------------------------------
  const vectorArrowGroup = new THREE.Group();
  vectorArrowGroup.name = 'VectorArrowGroup';
  vectorArrowGroup.visible = false;

  const straightArrow = new THREE.Group();
  const straightShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.88, 12)),
    mats.vectorMintMat
  );
  straightShaft.rotation.z = Math.PI / 2;
  straightShaft.position.x = -0.1;
  const straightTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.11, 0.28, 14)),
    mats.vectorMintMat
  );
  straightTip.rotation.z = -Math.PI / 2;
  straightTip.position.x = 0.45;
  straightArrow.add(straightShaft, straightTip);

  const curvedArrow = new THREE.Group();
  const arcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, -0.08, 0),
    new THREE.Vector3(-0.22, 0.36, 0),
    new THREE.Vector3(0.22, 0.36, 0),
    new THREE.Vector3(0.52, 0.04, 0),
  ]);
  const curvedTube = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(arcCurve, 20, 0.032, 10, false)),
    mats.vectorMintMat
  );
  const curvedTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.105, 0.26, 14)),
    mats.vectorMintMat
  );
  curvedTip.position.set(0.59, -0.06, 0);
  curvedTip.rotation.z = -Math.PI * 0.72;
  curvedArrow.add(curvedTube, curvedTip);

  const anchorPin = new THREE.Group();
  const anchorHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.024, 10, 28)),
    mats.vectorMintMat
  );
  anchorHalo.rotation.x = Math.PI / 2;
  const anchorTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.1, 0.26, 14)),
    mats.vectorMintMat
  );
  anchorTip.rotation.x = Math.PI;
  anchorTip.position.y = 0.32;
  anchorPin.add(anchorHalo, anchorTip);

  vectorArrowGroup.add(straightArrow, curvedArrow, anchorPin);
  root.add(vectorArrowGroup);

  const setVectorMaterial = (mat: THREE.MeshStandardMaterial) => {
    straightShaft.material = mat;
    straightTip.material = mat;
    curvedTube.material = mat;
    curvedTip.material = mat;
    anchorHalo.material = mat;
    anchorTip.material = mat;
  };

  // ------------------------------------------------------------------
  // 22. SLOW-MO PHYSICS SPATIAL BOUNDARY OVERLAYS ('slowMoBoundaryGroup')
  // ------------------------------------------------------------------
  const slowMoBoundaryGroup = new THREE.Group();
  slowMoBoundaryGroup.name = 'SlowMoBoundaryGroup';
  slowMoBoundaryGroup.visible = false;
  root.add(slowMoBoundaryGroup);

  const makeBoxWireframe = (
    w: number,
    h: number,
    d: number,
    mat: THREE.LineBasicMaterial = mats.boundaryLineMat
  ) => {
    const src = new THREE.BoxGeometry(w, h, d);
    const edges = trackGeo(new THREE.EdgesGeometry(src));
    src.dispose();
    return new THREE.LineSegments(edges, mat);
  };

  const makeRingWire = (
    innerR: number,
    outerR: number,
    mat: THREE.MeshBasicMaterial = mats.boundaryPlaneMat
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.RingGeometry(innerR, outerR, 36)), mat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };

  // Box boundary (volume + top rim plane)
  const boxBoundary = new THREE.Group();
  const boxWire = makeBoxWireframe(1.56, 0.82, 1.42, mats.boundaryLineMat);
  boxWire.position.y = 0.41;
  const boxRimPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.48, 1.34)),
    mats.boundaryPlaneMat
  );
  boxRimPlane.rotation.x = -Math.PI / 2;
  boxRimPlane.position.y = 0.79;
  boxBoundary.add(boxWire, boxRimPlane);

  // Table boundary (top surface plane + under-table clearance volume)
  const tableBoundary = new THREE.Group();
  const tableTopWire = makeBoxWireframe(2.02, 0.04, 1.54, mats.boundaryLineMat);
  tableTopWire.position.y = 1.07;
  const tableTopPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.96, 1.48)),
    mats.boundaryPlaneMat
  );
  tableTopPlane.rotation.x = -Math.PI / 2;
  tableTopPlane.position.y = 1.075;
  const tableUnderWire = makeBoxWireframe(1.62, 0.88, 1.18, mats.boundaryWarnLineMat);
  tableUnderWire.position.y = 0.45;
  tableBoundary.add(tableTopWire, tableTopPlane, tableUnderWire);

  // Doorway portal threshold plane
  const doorwayBoundary = new THREE.Group();
  doorwayBoundary.position.set(0.68, 0, -0.25);
  const doorThresholdPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.24, 2.24)),
    mats.boundaryPlaneMat
  );
  doorThresholdPlane.position.set(0, 1.12, 0.02);
  const doorWire = makeBoxWireframe(1.26, 2.24, 0.2, mats.boundaryLineMat);
  doorWire.position.set(0, 1.12, 0);
  doorwayBoundary.add(doorThresholdPlane, doorWire);

  // Tunnel entry/exit rings & axis centerline
  const tunnelBoundary = new THREE.Group();
  const entryRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(archRadius - 0.1, archRadius + 0.06, 28, 1, 0, Math.PI)),
    mats.boundaryPlaneMat
  );
  entryRing.rotation.y = Math.PI / 2;
  entryRing.position.set(-1.06, wallHeight, -0.05);
  const exitRing = entryRing.clone();
  exitRing.position.set(1.06, wallHeight, -0.05);
  const axisLineGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.55, 0.04, -0.05),
      new THREE.Vector3(1.55, 0.04, -0.05),
    ])
  );
  const tunnelAxisLine = new THREE.Line(axisLineGeo, mats.boundaryLineMat);
  tunnelBoundary.add(entryRing, exitRing, tunnelAxisLine);

  // Stairs step envelopes
  const stairsBoundary = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const sh = 0.26 * (i + 1);
    const stepWire = makeBoxWireframe(0.64, sh + 0.02, 1.24, mats.boundaryLineMat);
    stepWire.position.set(-0.9 + i * 0.6, (sh + 0.02) / 2, 0);
    stairsBoundary.add(stepWire);
  }

  // Fence hurdle crossing plane (z = 0)
  const fenceBoundary = new THREE.Group();
  const hurdlePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.18, 1.35)),
    mats.boundaryWarnPlaneMat
  );
  hurdlePlane.position.set(0, 0.68, 0);
  const hurdleWire = makeBoxWireframe(2.18, 1.35, 0.06, mats.boundaryWarnLineMat);
  hurdleWire.position.set(0, 0.68, 0);
  fenceBoundary.add(hurdlePlane, hurdleWire);

  // Sofa seat surface vs. under-sofa clearance boundary
  const sofaBoundary = new THREE.Group();
  sofaBoundary.position.set(0, 0, -0.15);
  const sofaUnderWire = makeBoxWireframe(1.96, 0.56, 0.92, mats.boundaryWarnLineMat);
  sofaUnderWire.position.set(0, 0.28, 0);
  const sofaSeatPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.05, 0.78)),
    mats.boundaryPlaneMat
  );
  sofaSeatPlane.rotation.x = -Math.PI / 2;
  sofaSeatPlane.position.set(0, 0.9, 0.08);
  sofaBoundary.add(sofaUnderWire, sofaSeatPlane);

  // Rug perimeter & chair flank
  const rugChairBoundary = new THREE.Group();
  const rugPerimeter = makeRingWire(1.36, 1.44, mats.boundaryPlaneMat);
  rugPerimeter.position.set(0, 0.036, 0.15);
  const flankAxisGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0.95, 0.05, -1.35),
      new THREE.Vector3(0.95, 0.05, 1.25),
    ])
  );
  const flankLine = new THREE.Line(flankAxisGeo, mats.boundaryWarnLineMat);
  const chairZoneWire = makeBoxWireframe(0.84, 1.22, 0.8, mats.boundaryLineMat);
  chairZoneWire.position.set(0.1, 0.61, -0.62);
  rugChairBoundary.add(rugPerimeter, flankLine, chairZoneWire);

  // Requester path corridor
  const requesterBoundary = new THREE.Group();
  const hereRing = makeRingWire(0.46, 0.54, mats.boundaryPlaneMat);
  hereRing.position.set(-1.15, 0.04, 0.2);
  const thereWire = makeBoxWireframe(0.92, 0.5, 0.92, mats.boundaryWarnLineMat);
  thereWire.position.set(1.25, 0.25, -0.15);
  const reqAxisGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.15, 0.05, 0.2),
      new THREE.Vector3(1.25, 0.05, -0.15),
    ])
  );
  const reqAxis = new THREE.Line(reqAxisGeo, mats.boundaryLineMat);
  requesterBoundary.add(hereRing, thereWire, reqAxis);

  // Passive stage spotlight zone
  const passiveBoundary = new THREE.Group();
  const plinthRing = makeRingWire(0.68, 0.84, mats.boundaryPlaneMat);
  plinthRing.position.set(0.45, 0.4, 0.05);
  const passiveWire = makeBoxWireframe(1.45, 0.62, 1.45, mats.boundaryLineMat);
  passiveWire.position.set(0.45, 0.31, 0.05);
  passiveBoundary.add(plinthRing, passiveWire);

  // Clause bridge two-zone + link corridor
  const clauseBoundary = new THREE.Group();
  const leftZoneWire = makeBoxWireframe(0.98, 0.44, 0.94, mats.boundaryLineMat);
  leftZoneWire.position.set(-0.98, 0.22, 0.08);
  const rightZoneWire = makeBoxWireframe(0.98, 0.56, 0.94, mats.boundaryWarnLineMat);
  rightZoneWire.position.set(0.98, 0.28, 0.08);
  const bridgeCorridorPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.2, 0.6)),
    mats.boundaryPlaneMat
  );
  bridgeCorridorPlane.rotation.x = -Math.PI / 2;
  bridgeCorridorPlane.position.set(0, 0.36, 0.08);
  clauseBoundary.add(leftZoneWire, rightZoneWire, bridgeCorridorPlane);

  // Generic spatial reference ring + axes (for social / perception / neutral scenes)
  const genericBoundary = new THREE.Group();
  const stageRing = makeRingWire(1.18, 1.24, mats.boundaryPlaneMat);
  stageRing.position.set(0, 0.032, 0.04);
  const axisXGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.35, 0.034, 0.04),
      new THREE.Vector3(1.35, 0.034, 0.04),
    ])
  );
  const axisZGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.034, -1.25),
      new THREE.Vector3(0, 0.034, 1.3),
    ])
  );
  genericBoundary.add(
    stageRing,
    new THREE.Line(axisXGeo, mats.boundaryLineMat),
    new THREE.Line(axisZGeo, mats.boundaryLineMat)
  );

  const allBoundaryGroups = [
    boxBoundary,
    tableBoundary,
    doorwayBoundary,
    tunnelBoundary,
    stairsBoundary,
    fenceBoundary,
    sofaBoundary,
    rugChairBoundary,
    requesterBoundary,
    passiveBoundary,
    clauseBoundary,
    genericBoundary,
  ];
  slowMoBoundaryGroup.add(...allBoundaryGroups);

  const setSlowMoInspection = (enabled: boolean, spec: SceneSpec) => {
    slowMoBoundaryGroup.visible = enabled;
    if (!enabled) return;

    allBoundaryGroups.forEach((bg) => {
      bg.visible = false;
    });

    switch (spec.sceneId) {
      case 'box-place':
      case 'tiny-vs-fit-box':
        boxBoundary.visible = true;
        boxBoundary.scale.copy(boxGroup.scale);
        break;
      case 'table-counter':
        tableBoundary.visible = true;
        break;
      case 'doorway':
        doorwayBoundary.visible = true;
        break;
      case 'tunnel-path':
        tunnelBoundary.visible = true;
        break;
      case 'stairs':
        stairsBoundary.visible = true;
        break;
      case 'fence':
        fenceBoundary.visible = true;
        break;
      case 'sofa':
        sofaBoundary.visible = true;
        break;
      case 'rug-chair':
        rugChairBoundary.visible = true;
        break;
      case 'requester-path':
        requesterBoundary.visible = true;
        break;
      case 'passive-stage':
        passiveBoundary.visible = true;
        break;
      case 'clause-bridge':
        clauseBoundary.visible = true;
        if (spec.action === 'correlateRise') {
          leftZoneWire.scale.set(1, 0.65, 1);
          leftZoneWire.position.set(-0.98, 0.14, 0.08);
          rightZoneWire.scale.set(1, 1.32, 1);
          rightZoneWire.position.set(0.98, 0.37, 0.08);
          bridgeCorridorPlane.position.set(0, 0.42, 0.08);
          bridgeCorridorPlane.rotation.z = 0.21;
        } else {
          leftZoneWire.scale.set(1, 1, 1);
          leftZoneWire.position.set(-0.98, 0.22, 0.08);
          rightZoneWire.scale.set(1, 1, 1);
          rightZoneWire.position.set(0.98, 0.28, 0.08);
          bridgeCorridorPlane.position.set(0, 0.36, 0.08);
          bridgeCorridorPlane.rotation.z = 0;
        }
        break;
      default:
        genericBoundary.visible = true;
        break;
    }

    if (vectorArrowGroup.visible) {
      vectorArrowGroup.scale.multiplyScalar(1.12);
    }
  };

  const extraBoxA = boxGroup.clone();
  extraBoxA.visible = false;
  const extraBoxB = boxGroup.clone();
  extraBoxB.visible = false;
  root.add(extraBoxA, extraBoxB);

  const extraFishBowlA = fishMealGroup.clone();
  extraFishBowlA.visible = false;
  const extraFishBowlB = fishMealGroup.clone();
  extraFishBowlB.visible = false;
  root.add(extraFishBowlA, extraFishBowlB);

  const allSceneGroups = [
    boxGroup,
    extraBoxA,
    extraBoxB,
    tableGroup,
    doorwayGroup,
    calendarClockGroup,
    fishMealGroup,
    extraFishBowlA,
    extraFishBowlB,
    tunnelGroup,
    stairsGroup,
    fenceGroup,
    sofaGroup,
    rugChairGroup,
    requesterPathGroup,
    fallenBowlGroup,
    birdPerchGroup,
    classroomGroup,
    wordBlocksGroup,
    shopCounterGroup,
    cushionStoolGroup,
    passiveStageGroup,
    clauseBridgeGroup,
    cozyLoungeGroup,
  ];

  const backdrops = buildDioramaBackdrops(mats, trackGeo);
  root.add(backdrops.root);

  const propItems = buildDioramaPropItems(mats, trackGeo);
  root.add(propItems.group);

  const applySceneSpec = (spec: SceneSpec) => {
    allSceneGroups.forEach((g) => {
      g.visible = false;
    });
    backdrops.applySceneSpec(spec);
    propItems.placeForScene(spec);
    const sceneText = `${spec.accessibleText} ${spec.caption}`;
    const isEmptyMilk = /\b(empty|finished|run out)\b/i.test(sceneText);
    milkSurface.visible = spec.sceneId === 'fish-meal' && spec.propItem === 'milk' && !isEmptyMilk;
    spillDisc.material = spec.propItem === 'milk' ? mats.creamPorcelain : mats.mintBook;
    const toyFishMat = isFirstLessonFishDoubleTake(spec) ? mats.coralToy : /\b(green|mint)\b/i.test(sceneText) ? mats.mintPrimary : mats.coralToy;
    fishBody.material = toyFishMat;
    fishTail.material = toyFishMat;

    switch (spec.sceneId) {
      case 'box-place':
      case 'tiny-vs-fit-box': {
        boxGroup.visible = true;
        const boxCount = spec.propCount ?? 1;
        if (boxCount >= 3) {
          boxGroup.scale.setScalar(0.54);
          boxGroup.position.set(-0.25, 0, 0.06);
          extraBoxA.visible = true;
          extraBoxA.scale.setScalar(0.54);
          extraBoxA.position.set(0.64, 0, 0.06);
          extraBoxB.visible = true;
          extraBoxB.scale.setScalar(0.54);
          extraBoxB.position.set(1.53, 0, 0.06);
        } else if (boxCount === 2) {
          boxGroup.scale.setScalar(0.66);
          boxGroup.position.set(-0.14, 0, 0.05);
          extraBoxA.visible = true;
          extraBoxA.scale.setScalar(0.66);
          extraBoxA.position.set(0.98, 0, 0.05);
        } else {
          boxGroup.position.set(0, 0, 0);
          if (spec.boxSize === 'tiny') {
            boxGroup.scale.set(0.56, 0.62, 0.56);
          } else if (spec.boxSize === 'adequate') {
            boxGroup.scale.set(1.22, 1.0, 1.18);
          } else {
            boxGroup.scale.set(1.0, 1.0, 1.0);
          }
        }
        break;
      }
      case 'table-counter':
        tableGroup.visible = true;
        break;
      case 'doorway':
        doorwayGroup.visible = true;
        break;
      case 'calendar-clock':
        calendarClockGroup.visible = true;
        if (spec.timeDisplay) {
          mats.updateTimeDisplay(spec.timeDisplay.kind, spec.timeDisplay.label);
        }
        break;
      case 'fish-meal': {
        fishMealGroup.visible = true;
        const bowlCount = spec.propCount ?? 1;
        if (bowlCount >= 3) {
          fishMealGroup.position.set(0.46, 0, 0.45);
          fishMealGroup.scale.setScalar(0.72);
          extraFishBowlA.visible = true;
          extraFishBowlA.position.set(1.04, 0, 0.45);
          extraFishBowlA.scale.setScalar(0.72);
          extraFishBowlB.visible = true;
          extraFishBowlB.position.set(1.62, 0, 0.45);
          extraFishBowlB.scale.setScalar(0.72);
        } else if (bowlCount === 2) {
          fishMealGroup.position.set(0.54, 0, 0.45);
          fishMealGroup.scale.setScalar(0.8);
          extraFishBowlA.visible = true;
          extraFishBowlA.position.set(1.24, 0, 0.45);
          extraFishBowlA.scale.setScalar(0.8);
        } else {
          fishMealGroup.position.set(0.68, 0, 0.45);
          fishMealGroup.scale.setScalar(1);
        }
        break;
      }
      case 'tunnel-path':
        tunnelGroup.visible = true;
        break;
      case 'stairs':
        stairsGroup.visible = true;
        break;
      case 'fence':
        fenceGroup.visible = true;
        break;
      case 'sofa':
        sofaGroup.visible = true;
        break;
      case 'rug-chair':
        rugChairGroup.visible = true;
        break;
      case 'requester-path':
        requesterPathGroup.visible = true;
        break;
      case 'fallen-bowl':
        fallenBowlGroup.visible = true;
        break;
      case 'bird-perch':
        birdPerchGroup.visible = true;
        birdGroup.visible = spec.showBird !== false;
        break;
      case 'classroom-lecture':
        classroomGroup.visible = true;
        break;
      case 'word-blocks':
        wordBlocksGroup.visible = true;
        mats.updateWordBlocks(spec.wordBlocksLabels ?? ['un-', 'happy']);
        break;
      case 'shop-counter':
        shopCounterGroup.visible = true;
        break;
      case 'cushion-stool':
        cushionStoolGroup.visible = true;
        break;
      case 'passive-stage':
        passiveStageGroup.visible = true;
        passiveSpotRing.visible = spec.action === 'focusReceiver' || spec.highlight === 'toy';
        break;
      case 'clause-bridge':
        clauseBridgeGroup.visible = true;
        mats.updateClauseBridge(
          spec.clauseLabels ?? ['CONDITION', 'OUTCOME', 'CLAUSE LINK']
        );
        if (spec.action === 'correlateRise') {
          leftClausePlinth.position.set(-0.98, 0.12, 0.08);
          leftClausePlinth.scale.set(1, 0.65, 1);
          rightClausePlinth.position.set(0.98, 0.34, 0.08);
          rightClausePlinth.scale.set(1, 1.32, 1);
          bridgeDeck.position.set(0, 0.34, 0.08);
          bridgeDeck.rotation.z = 0.21;
        } else if (spec.action === 'invertClauses') {
          leftClausePlinth.position.set(-0.98, 0.22, 0.28);
          leftClausePlinth.scale.set(1.06, 1.15, 1.06);
          rightClausePlinth.position.set(0.98, 0.23, -0.08);
          rightClausePlinth.scale.set(1, 0.9, 1);
          bridgeDeck.position.set(0, 0.26, 0.08);
          bridgeDeck.rotation.z = 0;
        } else {
          leftClausePlinth.position.set(-0.98, 0.19, 0.08);
          leftClausePlinth.scale.set(1, 1, 1);
          rightClausePlinth.position.set(0.98, 0.26, 0.08);
          rightClausePlinth.scale.set(1, 1, 1);
          bridgeDeck.position.set(0, 0.28, 0.08);
          bridgeDeck.rotation.z = 0;
        }
        break;
      case 'cozy-lounge':
        cozyLoungeGroup.visible = true;
        break;
      case 'studio-neutral':
      case 'toy-back':
      case 'two-cats-exchange':
      case 'headphones-music':
      default:
        break;
    }

    if (spec.showBird) {
      birdPerchGroup.visible = true;
      birdGroup.visible = true;
    }
    if (spec.showFallenBowl) {
      fallenBowlGroup.visible = true;
    }

    toyHighlightRing.visible = spec.highlight === 'toy';

    // Synchronize 3D spatial physics vector arrows with action direction
    vectorArrowGroup.visible = false;
    vectorArrowGroup.position.set(0, 0, 0);
    vectorArrowGroup.rotation.set(0, 0, 0);
    vectorArrowGroup.scale.set(1, 1, 1);
    straightArrow.visible = false;
    curvedArrow.visible = false;
    anchorPin.visible = false;
    setVectorMaterial(mats.vectorMintMat);

    switch (spec.action) {
      case 'jumpInto':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        vectorArrowGroup.position.set(-0.74, 0.92, 0.02);
        break;
      case 'jumpOutOf':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(-0.74, 0.92, 0.06);
        vectorArrowGroup.rotation.y = Math.PI;
        break;
      case 'moveThrough':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0, 1.6, -0.05);
        vectorArrowGroup.scale.set(1.3, 0.9, 0.9);
        break;
      case 'moveAcross':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0, 0.16, 0.42);
        vectorArrowGroup.scale.set(1.35, 1, 1);
        break;
      case 'movePast':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0.95, 0.46, -0.1);
        vectorArrowGroup.rotation.y = -Math.PI / 2;
        vectorArrowGroup.scale.set(1.35, 1, 1);
        break;
      case 'jumpOver':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        vectorArrowGroup.position.set(0, 1.06, 0);
        vectorArrowGroup.rotation.y = -Math.PI / 2;
        vectorArrowGroup.scale.set(1.22, 1.1, 1);
        break;
      case 'jumpOff':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(0.84, 0.92, 0.14);
        vectorArrowGroup.rotation.z = -0.36;
        vectorArrowGroup.scale.set(0.95, 0.85, 1);
        break;
      case 'climbUp':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(-0.18, 1.06, 0.08);
        vectorArrowGroup.rotation.z = 0.46;
        vectorArrowGroup.scale.set(1.28, 1, 1);
        break;
      case 'climbDown':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(-0.18, 1.06, 0.08);
        vectorArrowGroup.rotation.z = Math.PI + 0.46;
        vectorArrowGroup.scale.set(1.28, 1, 1);
        break;
      case 'giveObject':
        vectorArrowGroup.visible = true;
        if (spec.sceneId === 'requester-path') {
          straightArrow.visible = true;
          vectorArrowGroup.position.set(0.08, 0.82, 0.14);
          vectorArrowGroup.rotation.y = Math.PI;
          vectorArrowGroup.scale.set(1.25, 1, 1);
        } else {
          curvedArrow.visible = true;
          setVectorMaterial(mats.vectorCoralMat);
          vectorArrowGroup.position.set(0, 1.04, 0.14);
        }
        break;
      case 'receiveObject':
        vectorArrowGroup.visible = true;
        if (spec.sceneId === 'requester-path') {
          straightArrow.visible = true;
          setVectorMaterial(mats.vectorCoralMat);
          vectorArrowGroup.position.set(0.18, 0.82, 0.14);
          vectorArrowGroup.scale.set(1.25, 1, 1);
        } else {
          curvedArrow.visible = true;
          vectorArrowGroup.position.set(0, 1.04, 0.14);
          vectorArrowGroup.rotation.y = Math.PI;
        }
        break;
      case 'watchBird':
      case 'noticeBird':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0.24, 1.18, -0.05);
        vectorArrowGroup.rotation.set(0, 0.25, 0.48);
        vectorArrowGroup.scale.set(0.92, 0.9, 0.9);
        break;
      case 'focusReceiver':
        vectorArrowGroup.visible = true;
        anchorPin.visible = true;
        vectorArrowGroup.position.set(0.45, 0.94, 0.05);
        break;
      case 'waitBeside':
        if (spec.sceneId === 'doorway') {
          vectorArrowGroup.visible = true;
          anchorPin.visible = true;
          vectorArrowGroup.position.set(-0.52, 1.38, 0.15);
        } else if (spec.sceneId === 'calendar-clock') {
          vectorArrowGroup.visible = true;
          anchorPin.visible = true;
          vectorArrowGroup.position.set(0.75, 1.72, -0.15);
        } else if (spec.sceneId === 'box-place' || spec.sceneId === 'table-counter') {
          vectorArrowGroup.visible = true;
          anchorPin.visible = true;
          vectorArrowGroup.position.set(spec.sceneId === 'table-counter' ? -1.55 : -1.42, 1.36, 0.12);
        }
        break;
      case 'hoverAbove':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0, spec.sceneId === 'table-counter' ? 1.56 : 1.12, 0.12);
        vectorArrowGroup.rotation.z = Math.PI / 2;
        vectorArrowGroup.scale.set(0.85, 0.85, 0.85);
        break;
      case 'sitBehind':
        vectorArrowGroup.visible = true;
        anchorPin.visible = true;
        vectorArrowGroup.position.set(
          0.28,
          spec.sceneId === 'sofa' ? 1.62 : 1.54,
          spec.sceneId === 'sofa' ? -1.18 : -1.36
        );
        break;
      case 'sitInFront':
        vectorArrowGroup.visible = true;
        anchorPin.visible = true;
        vectorArrowGroup.position.set(0.08, 1.36, 1.36);
        break;
      case 'sitBetween':
        vectorArrowGroup.visible = true;
        anchorPin.visible = true;
        vectorArrowGroup.position.set(0, 1.48, 0.08);
        break;
      case 'hideUnder':
        vectorArrowGroup.visible = true;
        anchorPin.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(
          0,
          spec.sceneId === 'sofa' ? 0.34 : 0.72,
          spec.sceneId === 'sofa' ? 0.52 : 0.45
        );
        vectorArrowGroup.scale.setScalar(spec.sceneId === 'sofa' ? 0.72 : 0.85);
        break;
      case 'linkCauseEffect':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0, 0.86, 0.08);
        vectorArrowGroup.scale.set(1.15, 1, 1);
        break;
      case 'invertClauses':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(0, 0.9, 0.1);
        vectorArrowGroup.rotation.y = Math.PI;
        break;
      case 'correlateRise':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0, 0.92, 0.08);
        vectorArrowGroup.rotation.z = 0.24;
        vectorArrowGroup.scale.set(1.22, 1, 1);
        break;
      case 'pounceSpring':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        vectorArrowGroup.position.set(0.05, 0.88, 0.14);
        vectorArrowGroup.scale.set(1.15, 0.9, 1);
        break;
      case 'stretchBow':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0.1, 0.38, 0.36);
        vectorArrowGroup.scale.set(1.18, 0.85, 0.85);
        break;
      case 'knockOver':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(0.35, 0.72, 0.25);
        vectorArrowGroup.scale.set(0.85, 0.85, 0.85);
        break;
      case 'peekOut':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0.2, 1.08, 0.22);
        vectorArrowGroup.rotation.z = 0.28;
        vectorArrowGroup.scale.set(0.85, 0.85, 0.85);
        break;
      case 'sayWords':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        vectorArrowGroup.position.set(0.15, 1.38, 0.15);
        vectorArrowGroup.scale.set(0.95, 0.9, 0.9);
        break;
      case 'tellListener':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(0.0, 1.24, 0.14);
        vectorArrowGroup.scale.set(1.12, 1, 1);
        break;
      case 'makeBuild':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0.18, 1.12, 0.2);
        vectorArrowGroup.rotation.z = Math.PI / 2;
        vectorArrowGroup.scale.set(0.85, 0.85, 0.85);
        break;
      case 'doTask':
        vectorArrowGroup.visible = true;
        anchorPin.visible = true;
        vectorArrowGroup.position.set(0.15, 1.32, 0.12);
        break;
      case 'riseSelf':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        vectorArrowGroup.position.set(0.62, 1.06, 0.08);
        vectorArrowGroup.rotation.z = Math.PI / 2;
        vectorArrowGroup.scale.set(1.15, 1, 1);
        break;
      case 'raiseObject':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(0.45, 0.92, 0.25);
        vectorArrowGroup.rotation.z = Math.PI / 2;
        vectorArrowGroup.scale.set(1.05, 1, 1);
        break;
      case 'remindTrigger':
        vectorArrowGroup.visible = true;
        straightArrow.visible = true;
        setVectorMaterial(mats.vectorCoralMat);
        vectorArrowGroup.position.set(0.12, 1.36, 0.06);
        vectorArrowGroup.rotation.y = Math.PI;
        vectorArrowGroup.scale.set(1.05, 1, 1);
        break;
      case 'waveHello':
        vectorArrowGroup.visible = true;
        curvedArrow.visible = true;
        vectorArrowGroup.position.set(0.48, 1.32, 0.12);
        vectorArrowGroup.scale.set(0.68, 0.72, 0.68);
        break;
      default:
        break;
    }
    vectorArrowGroup.userData.baseY = vectorArrowGroup.position.y;

    if (spec.sceneId === 'cozy-lounge') {
      contactShadow.visible = false;
    } else if (
      spec.sceneId === 'classroom-lecture' ||
      spec.sceneId === 'clause-bridge' ||
      spec.sceneId === 'passive-stage' ||
      (spec.characterCount ?? 1) >= 2
    ) {
      contactShadow.visible = true;
      contactShadow.scale.set(1.65, 1.25, 1);
      contactShadow.position.set(0, 0.014, 0);
    } else {
      contactShadow.visible = true;
      contactShadow.scale.set(1.15, 1.05, 1);
      contactShadow.position.set(0, 0.014, 0);
    }
  };

  const tickAnimation = (elapsed: number, reduced: boolean, spec: SceneSpec) => {
    backdrops.tickAnimation(elapsed, reduced, spec);
    propItems.tickPropAnimation(elapsed, reduced, spec);
  };

  return {
    root,
    backdrops,
    boxGroup,
    tableGroup,
    doorwayGroup,
    calendarClockGroup,
    fishMealGroup,
    tunnelGroup,
    stairsGroup,
    fenceGroup,
    sofaGroup,
    rugChairGroup,
    requesterPathGroup,
    fallenBowlGroup,
    birdPerchGroup,
    birdHead,
    birdWingL,
    birdWingR,
    classroomGroup,
    wordBlocksGroup,
    shopCounterGroup,
    cushionStoolGroup,
    passiveStageGroup,
    clauseBridgeGroup,
    cozyLoungeGroup,
    toyFishGroup,
    toyHighlightRing,
    propItems,
    vectorArrowGroup,
    slowMoBoundaryGroup,
    contactShadow,
    applySceneSpec,
    tickAnimation,
    setSlowMoInspection,
    dispose: () => {
      backdrops.dispose();
      propItems.dispose();
      geometries.forEach((g) => g.dispose());
    },
  };
}
