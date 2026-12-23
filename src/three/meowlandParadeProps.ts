import type * as THREE from 'three';

export interface ParadePaletteMaterials {
  matWater: THREE.MeshStandardMaterial;
  matShallow: THREE.MeshStandardMaterial;
  matFoam: THREE.MeshBasicMaterial;
  matRock: THREE.MeshStandardMaterial;
  matRockMoss: THREE.MeshStandardMaterial;
  matEarth: THREE.MeshStandardMaterial;
  matTurf: THREE.MeshStandardMaterial;
  matTurfKnoll: THREE.MeshStandardMaterial;
  matTurfDeep: THREE.MeshStandardMaterial;
  matPath: THREE.MeshStandardMaterial;
  matCurb: THREE.MeshStandardMaterial;
  matWall: THREE.MeshStandardMaterial;
  matWallAlt: THREE.MeshStandardMaterial;
  matRoof: THREE.MeshStandardMaterial;
  matRoofWarm: THREE.MeshStandardMaterial;
  matAwning: THREE.MeshStandardMaterial;
  matWood: THREE.MeshStandardMaterial;
  matTrunk: THREE.MeshStandardMaterial;
  matFoliage: THREE.MeshStandardMaterial;
  matFoliageLight: THREE.MeshStandardMaterial;
  matPalmFrond: THREE.MeshStandardMaterial;
  matSail: THREE.MeshStandardMaterial;
  matWindow: THREE.MeshStandardMaterial;
  matBeacon: THREE.MeshStandardMaterial;
  matStripe: THREE.MeshStandardMaterial;
  matBeaconBeam: THREE.MeshBasicMaterial;
}

export interface ParadeBuiltProps {
  beamPivot: THREE.Group;
  sailboat: THREE.Group;
  sailboatBaseY: number;
  lighthouseWorldPos: readonly [number, number, number];
}

export type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
export type TrackMatFn = <T extends THREE.Material>(m: T) => T;

export function createParadePaletteMaterials(
  THREEMod: typeof THREE,
  trackMat: TrackMatFn
): ParadePaletteMaterials {
  return {
    matWater: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x102030, roughness: 0.42, metalness: 0.16 })
    ),
    matShallow: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x163143, roughness: 0.52, metalness: 0.08 })
    ),
    matFoam: trackMat(
      new THREEMod.MeshBasicMaterial({
        color: 0x4b7485,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    ),
    matRock: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x1e2835, roughness: 0.94, metalness: 0.02 })
    ),
    matRockMoss: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x203b35, roughness: 0.9, metalness: 0.02 })
    ),
    matEarth: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x3d2e22, roughness: 0.95, metalness: 0 })
    ),
    matTurf: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x174033, roughness: 0.88, metalness: 0 })
    ),
    matTurfKnoll: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x1d4f3f, roughness: 0.86, metalness: 0 })
    ),
    matTurfDeep: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x14362c, roughness: 0.9, metalness: 0 })
    ),
    matPath: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x222d3a, roughness: 0.88, metalness: 0 })
    ),
    matCurb: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x2c3a4a, roughness: 0.86, metalness: 0.02 })
    ),
    matWall: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x253240, roughness: 0.85, metalness: 0.03 })
    ),
    matWallAlt: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x2e3d4d, roughness: 0.85, metalness: 0.03 })
    ),
    matRoof: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x1a473a, roughness: 0.78, metalness: 0.04 })
    ),
    matRoofWarm: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x4d312a, roughness: 0.8, metalness: 0.04 })
    ),
    matAwning: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x15805d, roughness: 0.72, metalness: 0.04 })
    ),
    matWood: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.86, metalness: 0 })
    ),
    matTrunk: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x4a3527, roughness: 0.92, metalness: 0 })
    ),
    matFoliage: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x1b4e3e, roughness: 0.85, metalness: 0 })
    ),
    matFoliageLight: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x24634f, roughness: 0.82, metalness: 0 })
    ),
    matPalmFrond: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0x205946, roughness: 0.82, metalness: 0 })
    ),
    matSail: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0xcbd5df, roughness: 0.75, metalness: 0 })
    ),
    matWindow: trackMat(
      new THREEMod.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xd97706,
        emissiveIntensity: 0.42,
        roughness: 0.35,
      })
    ),
    matBeacon: trackMat(
      new THREEMod.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.82,
        roughness: 0.25,
      })
    ),
    matStripe: trackMat(
      new THREEMod.MeshStandardMaterial({ color: 0xa64444, roughness: 0.74, metalness: 0.04 })
    ),
    matBeaconBeam: trackMat(
      new THREEMod.MeshBasicMaterial({
        color: 0xfcd34d,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        side: THREEMod.DoubleSide,
      })
    ),
  };
}

export function applyParadePaletteTheme(mats: ParadePaletteMaterials, dark: boolean): void {
  if (dark) {
    mats.matWater.color.setHex(0x102030);
    mats.matShallow.color.setHex(0x163143);
    mats.matFoam.color.setHex(0x4b7485);
    mats.matFoam.opacity = 0.22;
    mats.matRock.color.setHex(0x1e2835);
    mats.matRockMoss.color.setHex(0x203b35);
    mats.matEarth.color.setHex(0x3d2e22);
    mats.matTurf.color.setHex(0x174033);
    mats.matTurfKnoll.color.setHex(0x1d4f3f);
    mats.matTurfDeep.color.setHex(0x14362c);
    mats.matPath.color.setHex(0x222d3a);
    mats.matCurb.color.setHex(0x2c3a4a);
    mats.matWall.color.setHex(0x253240);
    mats.matWallAlt.color.setHex(0x2e3d4d);
    mats.matRoof.color.setHex(0x1a473a);
    mats.matRoofWarm.color.setHex(0x4d312a);
    mats.matAwning.color.setHex(0x15805d);
    mats.matWood.color.setHex(0x5c4230);
    mats.matTrunk.color.setHex(0x4a3527);
    mats.matFoliage.color.setHex(0x1b4e3e);
    mats.matFoliageLight.color.setHex(0x24634f);
    mats.matPalmFrond.color.setHex(0x205946);
    mats.matSail.color.setHex(0xcbd5df);
    mats.matWindow.emissiveIntensity = 0.42;
    mats.matBeaconBeam.opacity = 0.12;
  } else {
    mats.matWater.color.setHex(0xb8d8e6);
    mats.matShallow.color.setHex(0x9bc4d6);
    mats.matFoam.color.setHex(0xeaf5f8);
    mats.matFoam.opacity = 0.48;
    mats.matRock.color.setHex(0x95a1ae);
    mats.matRockMoss.color.setHex(0x6c8c7f);
    mats.matEarth.color.setHex(0x8d6e54);
    mats.matTurf.color.setHex(0x598e73);
    mats.matTurfKnoll.color.setHex(0x6ba084);
    mats.matTurfDeep.color.setHex(0x4a7b62);
    mats.matPath.color.setHex(0xd2dbd6);
    mats.matCurb.color.setHex(0xc1ccc6);
    mats.matWall.color.setHex(0xe7ecef);
    mats.matWallAlt.color.setHex(0xdbe2e7);
    mats.matRoof.color.setHex(0x2e6653);
    mats.matRoofWarm.color.setHex(0x9b5845);
    mats.matAwning.color.setHex(0x15805d);
    mats.matWood.color.setHex(0x947050);
    mats.matTrunk.color.setHex(0x7a5c42);
    mats.matFoliage.color.setHex(0x2f7459);
    mats.matFoliageLight.color.setHex(0x3f8a6c);
    mats.matPalmFrond.color.setHex(0x347d60);
    mats.matSail.color.setHex(0xf4f7fa);
    mats.matWindow.emissiveIntensity = 0.14;
    mats.matBeaconBeam.opacity = 0.1;
  }
}

export function buildMeowlandParadeEnvironment(
  THREEMod: typeof THREE,
  scene: THREE.Scene,
  mats: ParadePaletteMaterials,
  trackGeo: TrackGeoFn
): ParadeBuiltProps {
  // 1. Wide horizon ocean & coastal cove shallows (prevents visible edge cutoff on ultrawide 1440px)
  const ocean = new THREEMod.Mesh(trackGeo(new THREEMod.PlaneGeometry(140, 72)), mats.matWater);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.22, -4);
  scene.add(ocean);

  const shallows = new THREEMod.Mesh(trackGeo(new THREEMod.PlaneGeometry(78, 13.5)), mats.matShallow);
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.set(0, -0.19, -0.5);
  scene.add(shallows);

  // Subtle cove water ripples around the two tidal inlets and harbor bay
  const rippleGeo = trackGeo(new THREEMod.BoxGeometry(2.6, 0.015, 0.2));
  const ripplePositions: [number, number, number][] = [
    [-9.65, -0.17, 2.7],
    [-9.4, -0.17, 0.15],
    [9.65, -0.17, 2.65],
    [9.9, -0.17, 0.15],
    [16.8, -0.17, -0.25],
    [15.4, -0.17, -2.35],
  ];
  for (const [rx, ry, rz] of ripplePositions) {
    const rip = new THREEMod.Mesh(rippleGeo, mats.matFoam);
    rip.position.set(rx, ry, rz);
    scene.add(rip);
  }

  // 2. Multi-layered coastal island masses (rock cliff base -> earth strata rim -> dark-green turf + undulating knolls)
  const addIslandSection = (
    x: number,
    z: number,
    width: number,
    depth: number,
    cliffHeight = 0.24
  ) => {
    const grp = new THREEMod.Group();
    grp.position.set(x, 0, z);

    const cliff = new THREEMod.Mesh(
      trackGeo(new THREEMod.BoxGeometry(width + 0.5, cliffHeight, depth + 0.5)),
      mats.matRock
    );
    cliff.position.y = -0.22 + cliffHeight * 0.5;

    const earthRim = new THREEMod.Mesh(
      trackGeo(new THREEMod.BoxGeometry(width + 0.22, 0.11, depth + 0.22)),
      mats.matEarth
    );
    earthRim.position.y = -0.025;

    const turf = new THREEMod.Mesh(
      trackGeo(new THREEMod.BoxGeometry(width, 0.08, depth)),
      mats.matTurf
    );
    turf.position.y = 0.02;

    grp.add(cliff, earthRim, turf);
    scene.add(grp);
  };

  // Left Headland (x in [-32, -11.4])
  addIslandSection(-21.7, -2.55, 20.6, 10.6, 0.25);
  // Central Heart Island (x in [-8.0, +8.0])
  addIslandSection(0, -2.5, 16.0, 10.8, 0.25);
  // Right Headland: split around an open Harbor Cove Bay (x in [11.4, 18.8], z in [-2.9, +0.45])
  // a) Southern Promenade Causeway (x in [11.4, 32.0], z in [0.45, 2.9])
  addIslandSection(21.7, 1.68, 20.6, 2.45, 0.25);
  // b) Back Headland Ridge (x in [11.4, 32.0], z in [-7.9, -2.9])
  addIslandSection(21.7, -5.4, 20.6, 5.0, 0.25);
  // c) Outer Right Meadow (x in [18.8, 32.0], z in [-2.9, 0.45])
  addIslandSection(25.4, -1.22, 13.2, 3.35, 0.25);

  // Southern foreground shoreline bank strips under the stone promenade
  const addShoreBank = (x: number, width: number) => {
    const rock = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(width + 0.4, 0.18, 1.3)), mats.matRock);
    rock.position.set(x, -0.14, 2.7);
    const soil = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(width + 0.15, 0.09, 1.0)), mats.matEarth);
    soil.position.set(x, -0.04, 2.65);
    const verge = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(width, 0.06, 0.85)), mats.matTurfDeep);
    verge.position.set(x, 0.015, 2.62);
    scene.add(rock, soil, verge);
  };
  addShoreBank(-21.7, 20.2);
  addShoreBank(0, 15.8);
  addShoreBank(21.7, 20.2);

  // Undulating terrain knolls & background grassy ridges (sculpted low-poly domes)
  const knollGeo = trackGeo(new THREEMod.CylinderGeometry(1.4, 2.5, 0.65, 9));
  const ridgeGeo = trackGeo(new THREEMod.ConeGeometry(3.8, 2.5, 8));
  const knolls: [number, number, number, number, number, boolean][] = [
    [-20.4, -3.4, 2.0, 0.95, 1.2, false],
    [-15.0, -2.9, 1.7, 0.72, 1.05, true],
    [-5.6, -3.2, 1.85, 0.68, 1.0, false],
    [0.9, -3.4, 2.1, 0.78, 1.1, true],
    [5.2, -2.9, 1.65, 0.85, 1.0, false],
    [15.4, -4.4, 1.8, 0.78, 1.05, true],
    [21.4, -3.9, 1.9, 0.92, 1.1, false],
  ];
  for (const [kx, kz, sx, sy, sz, deep] of knolls) {
    const knoll = new THREEMod.Mesh(knollGeo, deep ? mats.matTurfDeep : mats.matTurfKnoll);
    knoll.scale.set(sx, sy, sz);
    knoll.position.set(kx, 0.02 + (0.65 * sy) / 2, kz);
    scene.add(knoll);
  }

  const distantHills: [number, number, number, number][] = [
    [-22.5, -7.2, 1.5, 0.95],
    [-12.2, -7.4, 1.35, 1.05],
    [-4.8, -7.6, 1.4, 1.12],
    [3.2, -7.3, 1.45, 0.92],
    [11.8, -7.5, 1.3, 0.88],
    [21.4, -7.2, 1.55, 0.96],
  ];
  for (const [hx, hz, sx, sy] of distantHills) {
    const hill = new THREEMod.Mesh(ridgeGeo, mats.matTurfDeep);
    hill.scale.set(sx, sy, 0.92);
    hill.position.set(hx, (2.5 * sy) / 2 - 0.14, hz);
    scene.add(hill);
  }

  // 3. Stone coastal promenade segments + curbing (leaving clear tidal cove channels at [-11.3, -8.0] & [8.0, 11.3])
  const addPromenadeSegment = (centerX: number, width: number) => {
    const road = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(width, 0.08, 2.2)), mats.matPath);
    road.position.set(centerX, 0.04, 1.68);
    const curbBack = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(width, 0.12, 0.16)), mats.matCurb);
    curbBack.position.set(centerX, 0.06, 0.56);
    const curbFront = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(width, 0.1, 0.14)), mats.matCurb);
    curbFront.position.set(centerX, 0.05, 2.8);
    scene.add(road, curbBack, curbFront);
  };
  addPromenadeSegment(-21.7, 20.6);
  addPromenadeSegment(0, 16.0);
  addPromenadeSegment(21.7, 20.6);

  // 4. Two arched timber footbridges spanning the tidal coves along z = 1.68
  const buildFootbridge = (centerX: number) => {
    const grp = new THREEMod.Group();
    grp.position.set(centerX, 0, 1.68);
    const span = 3.35;
    const plankCount = 9;
    const plankGeo = trackGeo(new THREEMod.BoxGeometry(0.34, 0.08, 2.16));
    const postGeo = trackGeo(new THREEMod.BoxGeometry(0.11, 0.52, 0.11));
    const railGeo = trackGeo(new THREEMod.BoxGeometry(span + 0.16, 0.07, 0.08));
    const pilingGeo = trackGeo(new THREEMod.CylinderGeometry(0.11, 0.12, 0.72, 7));

    for (let i = 0; i < plankCount; i++) {
      const t = (i + 0.5) / plankCount;
      const px = -span * 0.5 + t * span;
      const archY = 0.085 * Math.sin(t * Math.PI);
      const plank = new THREEMod.Mesh(plankGeo, mats.matWood);
      plank.position.set(px, 0.04 + archY, 0);
      grp.add(plank);
    }

    for (const px of [-1.52, -0.52, 0.52, 1.52]) {
      const t = (px + span * 0.5) / span;
      const archY = 0.085 * Math.sin(t * Math.PI);
      for (const pz of [-1.01, 1.01]) {
        const post = new THREEMod.Mesh(postGeo, mats.matTrunk);
        post.position.set(px, 0.26 + archY, pz);
        const piling = new THREEMod.Mesh(pilingGeo, mats.matTrunk);
        piling.position.set(px, -0.14, pz * 0.96);
        grp.add(post, piling);
      }
    }

    for (const pz of [-1.01, 1.01]) {
      const rail = new THREEMod.Mesh(railGeo, mats.matWood);
      rail.position.set(0, 0.56, pz);
      grp.add(rail);
    }

    scene.add(grp);
  };
  buildFootbridge(-9.65);
  buildFootbridge(9.65);

  // 5. Procedural 3D nature & village prop builders
  const sphereLeafGeo = trackGeo(new THREEMod.DodecahedronGeometry(0.62, 1));
  const pineTrunkGeo = trackGeo(new THREEMod.CylinderGeometry(0.11, 0.17, 1.0, 8));
  const pineBough1Geo = trackGeo(new THREEMod.ConeGeometry(0.84, 1.24, 7));
  const pineBough2Geo = trackGeo(new THREEMod.ConeGeometry(0.62, 1.0, 7));
  const rockGeo = trackGeo(new THREEMod.DodecahedronGeometry(0.45, 0));

  const buildPineTree = (x: number, y: number, z: number, scale: number) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const trunk = new THREEMod.Mesh(pineTrunkGeo, mats.matTrunk);
    trunk.position.y = 0.5;
    const b1 = new THREEMod.Mesh(pineBough1Geo, mats.matFoliage);
    b1.position.y = 1.38;
    const b2 = new THREEMod.Mesh(pineBough2Geo, mats.matFoliageLight);
    b2.position.y = 2.08;
    g.add(trunk, b1, b2);
    scene.add(g);
  };

  const buildBroadleafTree = (x: number, y: number, z: number, scale: number) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const trunk = new THREEMod.Mesh(pineTrunkGeo, mats.matTrunk);
    trunk.position.y = 0.52;
    const cMain = new THREEMod.Mesh(sphereLeafGeo, mats.matFoliage);
    cMain.scale.set(1.18, 0.96, 1.05);
    cMain.position.set(0, 1.48, 0);
    const cLeft = new THREEMod.Mesh(sphereLeafGeo, mats.matFoliageLight);
    cLeft.scale.set(0.82, 0.78, 0.82);
    cLeft.position.set(-0.46, 1.28, 0.14);
    const cRight = new THREEMod.Mesh(sphereLeafGeo, mats.matFoliage);
    cRight.scale.set(0.78, 0.74, 0.8);
    cRight.position.set(0.44, 1.34, -0.1);
    g.add(trunk, cMain, cLeft, cRight);
    scene.add(g);
  };

  const palmSegGeo = trackGeo(new THREEMod.CylinderGeometry(0.09, 0.14, 0.82, 7));
  const frondGeo = trackGeo(new THREEMod.BoxGeometry(0.24, 0.05, 1.05));
  const coconutGeo = trackGeo(new THREEMod.DodecahedronGeometry(0.11, 0));

  const buildPalmTree = (x: number, y: number, z: number, scale: number, leanRad: number) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const seg1 = new THREEMod.Mesh(palmSegGeo, mats.matTrunk);
    seg1.position.set(0, 0.4, 0);
    seg1.rotation.z = leanRad * 0.45;
    const seg2 = new THREEMod.Mesh(palmSegGeo, mats.matTrunk);
    seg2.scale.set(0.84, 1.0, 0.84);
    seg2.position.set(-Math.sin(leanRad) * 0.25, 1.15, 0);
    seg2.rotation.z = leanRad * 0.9;
    const seg3 = new THREEMod.Mesh(palmSegGeo, mats.matTrunk);
    seg3.scale.set(0.68, 0.92, 0.68);
    seg3.position.set(-Math.sin(leanRad) * 0.62, 1.85, 0);
    seg3.rotation.z = leanRad * 1.15;
    g.add(seg1, seg2, seg3);

    const crown = new THREEMod.Group();
    crown.position.set(-Math.sin(leanRad) * 0.88, 2.25, 0);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const frondPivot = new THREEMod.Group();
      frondPivot.rotation.y = angle;
      const frond = new THREEMod.Mesh(frondGeo, i % 2 === 0 ? mats.matPalmFrond : mats.matFoliageLight);
      frond.position.set(0, -0.05, 0.56);
      frond.rotation.x = 0.26;
      frondPivot.add(frond);
      crown.add(frondPivot);
    }
    const coco1 = new THREEMod.Mesh(coconutGeo, mats.matEarth);
    coco1.position.set(0.11, -0.1, 0.08);
    const coco2 = new THREEMod.Mesh(coconutGeo, mats.matEarth);
    coco2.position.set(-0.1, -0.11, -0.08);
    crown.add(coco1, coco2);
    g.add(crown);
    scene.add(g);
  };

  const buildBoulderCluster = (x: number, y: number, z: number, scale: number, mossy = true) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const r1 = new THREEMod.Mesh(rockGeo, mossy ? mats.matRockMoss : mats.matRock);
    r1.scale.set(1.25, 0.78, 1.0);
    r1.position.set(0, 0.24, 0);
    r1.rotation.y = 0.4;
    const r2 = new THREEMod.Mesh(rockGeo, mats.matRock);
    r2.scale.set(0.85, 0.65, 0.82);
    r2.position.set(0.46, 0.16, 0.14);
    r2.rotation.z = -0.3;
    const r3 = new THREEMod.Mesh(rockGeo, mats.matRockMoss);
    r3.scale.set(0.62, 0.52, 0.68);
    r3.position.set(-0.42, 0.14, 0.18);
    g.add(r1, r2, r3);
    scene.add(g);
  };

  const buildCottage = (
    x: number,
    y: number,
    z: number,
    scale: number,
    warmRoof: boolean,
    rotY = 0
  ) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    g.rotation.y = rotY;

    const plinth = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(2.35, 0.22, 1.75)), mats.matRock);
    plinth.position.y = 0.11;
    const body = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(2.15, 1.35, 1.55)), mats.matWallAlt);
    body.position.y = 0.88;
    const roof = new THREEMod.Mesh(
      trackGeo(new THREEMod.ConeGeometry(1.62, 0.96, 4)),
      warmRoof ? mats.matRoofWarm : mats.matRoof
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1, 0.88);
    roof.position.y = 2.02;
    const chimney = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.26, 0.62, 0.26)), mats.matRock);
    chimney.position.set(0.55, 2.05, -0.25);
    const door = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.42, 0.8, 0.08)), mats.matWood);
    door.position.set(-0.36, 0.62, 0.79);
    const win = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.54, 0.48, 0.08)), mats.matWindow);
    win.position.set(0.45, 0.9, 0.79);
    const porchBeam = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.92, 0.08, 0.42)), mats.matWood);
    porchBeam.position.set(-0.36, 1.15, 0.94);

    g.add(plinth, body, roof, chimney, door, win, porchBeam);
    scene.add(g);
  };

  const postGeo = trackGeo(new THREEMod.CylinderGeometry(0.055, 0.075, 1.38, 8));
  const lampHeadGeo = trackGeo(new THREEMod.BoxGeometry(0.24, 0.28, 0.24));
  const lampCapGeo = trackGeo(new THREEMod.ConeGeometry(0.22, 0.16, 4));

  const buildLamppost = (x: number, y: number, z: number) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    const post = new THREEMod.Mesh(postGeo, mats.matWallAlt);
    post.position.y = 0.69;
    const lantern = new THREEMod.Mesh(lampHeadGeo, mats.matWindow);
    lantern.position.y = 1.44;
    const cap = new THREEMod.Mesh(lampCapGeo, mats.matRoof);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.65;
    g.add(post, lantern, cap);
    scene.add(g);
  };

  const buildSignpost = (x: number, y: number, z: number) => {
    const g = new THREEMod.Group();
    g.position.set(x, y, z);
    const pole = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.05, 0.06, 1.12, 7)), mats.matTrunk);
    pole.position.y = 0.56;
    const board1 = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.76, 0.18, 0.07)), mats.matWood);
    board1.position.set(0.18, 0.95, 0);
    board1.rotation.y = 0.18;
    const board2 = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.68, 0.17, 0.07)), mats.matAwning);
    board2.position.set(-0.15, 0.72, 0.02);
    board2.rotation.y = -0.2;
    g.add(pole, board1, board2);
    scene.add(g);
  };

  // 6. Populate Left Headland
  buildCottage(-14.6, 0.06, -2.05, 0.96, true, 0.14);
  buildPalmTree(-18.2, 0.06, -1.35, 1.05, 0.14);
  buildPalmTree(-12.3, 0.06, -0.9, 0.92, -0.16);
  buildPineTree(-20.4, 0.25, -3.1, 1.1);
  buildBroadleafTree(-16.8, 0.12, -2.8, 1.02);
  buildPineTree(-11.9, 0.06, -2.5, 0.94);
  buildBoulderCluster(-12.0, 0.02, 0.22, 0.85, true);
  buildBoulderCluster(-16.4, 0.02, 2.45, 0.72, false);
  buildLamppost(-11.6, 0.06, 0.48);

  // 7. Central Island Landmarks: Clocktower Archway, Cozy Cat Café & Village Park
  const plaza = new THREEMod.Group();
  plaza.position.set(-5.3, 0.06, -1.85);
  const pLeft = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.84, 2.32, 0.92)), mats.matWall);
  pLeft.position.set(-1.02, 1.16, 0);
  const pRight = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.84, 2.32, 0.92)), mats.matWall);
  pRight.position.set(1.02, 1.16, 0);
  const pBridge = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(2.96, 0.62, 1.02)), mats.matWallAlt);
  pBridge.position.set(0, 2.38, 0);
  const pTower = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(1.02, 1.18, 0.92)), mats.matWall);
  pTower.position.set(0, 3.16, 0);
  const pSpire = new THREEMod.Mesh(trackGeo(new THREEMod.ConeGeometry(0.8, 0.92, 4)), mats.matRoof);
  pSpire.rotation.y = Math.PI / 4;
  pSpire.position.set(0, 4.12, 0);
  const pClock = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.25, 0.25, 0.08, 16)), mats.matWindow);
  pClock.rotation.x = Math.PI / 2;
  pClock.position.set(0, 3.24, 0.48);
  plaza.add(pLeft, pRight, pBridge, pTower, pSpire, pClock);
  scene.add(plaza);

  const cafe = new THREEMod.Group();
  cafe.position.set(-1.3, 0.06, -1.9);
  const cPlinth = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(3.25, 0.2, 2.0)), mats.matRock);
  cPlinth.position.set(0, 0.1, 0);
  const cBody = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(3.0, 2.05, 1.82)), mats.matWallAlt);
  cBody.position.set(0, 1.12, 0);
  const cRoof = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(3.32, 0.24, 2.1)), mats.matRoof);
  cRoof.position.set(0, 2.24, 0);
  const cChimney = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.32, 0.56, 0.32)), mats.matRock);
  cChimney.position.set(0.95, 2.52, -0.32);
  const cAwning = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(2.74, 0.13, 0.9)), mats.matAwning);
  cAwning.rotation.x = 0.26;
  cAwning.position.set(0, 1.44, 1.14);
  const cWin1 = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.64, 0.66, 0.08)), mats.matWindow);
  cWin1.position.set(-0.76, 0.92, 0.93);
  const cWin2 = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.64, 0.66, 0.08)), mats.matWindow);
  cWin2.position.set(0.76, 0.92, 0.93);
  const cDoor = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.54, 0.98, 0.08)), mats.matWood);
  cDoor.position.set(0, 0.58, 0.93);
  cafe.add(cPlinth, cBody, cRoof, cChimney, cAwning, cWin1, cWin2, cDoor);
  scene.add(cafe);

  const bench = new THREEMod.Group();
  bench.position.set(1.55, 0.06, 0.28);
  const bSeat = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(1.05, 0.08, 0.36)), mats.matWood);
  bSeat.position.y = 0.28;
  const bBack = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(1.05, 0.26, 0.07)), mats.matWood);
  bBack.position.set(0, 0.46, -0.14);
  const bLegL = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.08, 0.28, 0.32)), mats.matRock);
  bLegL.position.set(-0.42, 0.14, 0);
  const bLegR = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.08, 0.28, 0.32)), mats.matRock);
  bLegR.position.set(0.42, 0.14, 0);
  bench.add(bSeat, bBack, bLegL, bLegR);
  scene.add(bench);

  buildBroadleafTree(-7.2, 0.06, -1.25, 0.92);
  buildPineTree(-3.4, 0.06, -2.9, 1.02);
  buildPalmTree(1.6, 0.06, -1.35, 1.04, -0.14);
  buildPineTree(2.9, 0.1, -2.55, 1.15);
  buildCottage(4.75, 0.06, -2.05, 0.92, false, -0.16);
  buildBroadleafTree(6.7, 0.06, -1.4, 0.95);
  buildBoulderCluster(-7.3, 0.02, 0.28, 0.78, true);
  buildBoulderCluster(3.1, 0.02, 0.24, 0.7, true);
  buildBoulderCluster(6.5, 0.02, 2.55, 0.68, false);
  buildSignpost(0.75, 0.06, 0.12);
  buildLamppost(-3.4, 0.06, 0.44);
  buildLamppost(7.55, 0.06, 0.45);

  // 8. Right Harbor Bay: Timber Pier, Lighthouse, Moored Sailboat & Outer Coastal Headland
  const pier = new THREEMod.Group();
  pier.position.set(13.8, 0, -1.05);
  const deck = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(4.4, 0.2, 2.4)), mats.matWood);
  deck.position.set(0, 0.32, 0);
  pier.add(deck);
  for (const px of [-1.8, -0.6, 0.6, 1.8]) {
    const pileL = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.1, 0.1, 0.8, 8)), mats.matTrunk);
    pileL.position.set(px, -0.04, 1.0);
    const pileR = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.1, 0.1, 0.8, 8)), mats.matTrunk);
    pileR.position.set(px, -0.04, -1.0);
    const bollard = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.09, 0.11, 0.38, 8)), mats.matWallAlt);
    bollard.position.set(px, 0.6, 0.96);
    pier.add(pileL, pileR, bollard);
  }

  // Lighthouse mounted flush on the timber pier over open bay water
  const lh = new THREEMod.Group();
  lh.position.set(-0.75, 0.42, -0.2);
  const lhBase = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.58, 0.7, 1.05, 12)), mats.matWallAlt);
  lhBase.position.y = 0.525;
  const lhStripe = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.48, 0.57, 0.66, 12)), mats.matStripe);
  lhStripe.position.y = 1.38;
  const lhTop = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.4, 0.48, 0.76, 12)), mats.matWallAlt);
  lhTop.position.y = 2.09;
  const lhLantern = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.26, 0.26, 0.42, 12)), mats.matBeacon);
  lhLantern.position.y = 2.68;
  const lhRoof = new THREEMod.Mesh(trackGeo(new THREEMod.ConeGeometry(0.42, 0.52, 12)), mats.matRoof);
  lhRoof.position.y = 3.15;

  const beamPivot = new THREEMod.Group();
  beamPivot.position.set(0, 2.68, 0);
  const beamGeo = trackGeo(new THREEMod.ConeGeometry(1.05, 7.2, 14, 1, true));
  beamGeo.translate(0, 3.6, 0);
  beamGeo.rotateZ(-Math.PI / 2);
  const beamMesh = new THREEMod.Mesh(beamGeo, mats.matBeaconBeam);
  beamPivot.add(beamMesh);
  lh.add(lhBase, lhStripe, lhTop, lhLantern, lhRoof, beamPivot);
  pier.add(lh);
  scene.add(pier);

  // Moored sailboat floating cleanly inside the open harbor bay
  const sailboat = new THREEMod.Group();
  const sailboatBaseY = -0.14;
  sailboat.position.set(17.1, sailboatBaseY, -1.35);
  sailboat.rotation.y = -0.28;
  const hull = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(1.65, 0.28, 0.64)), mats.matWood);
  hull.position.y = 0.14;
  const bow = new THREEMod.Mesh(trackGeo(new THREEMod.ConeGeometry(0.32, 0.56, 4)), mats.matWood);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.position.set(1.05, 0.16, 0);
  const cabin = new THREEMod.Mesh(trackGeo(new THREEMod.BoxGeometry(0.62, 0.22, 0.44)), mats.matWallAlt);
  cabin.position.set(-0.15, 0.36, 0);
  const mast = new THREEMod.Mesh(trackGeo(new THREEMod.CylinderGeometry(0.03, 0.04, 1.85, 6)), mats.matTrunk);
  mast.position.set(0.15, 1.12, 0);
  const mainSail = new THREEMod.Mesh(trackGeo(new THREEMod.ConeGeometry(0.54, 1.48, 3)), mats.matSail);
  mainSail.scale.set(0.12, 1, 1.05);
  mainSail.position.set(-0.14, 1.24, 0);
  sailboat.add(hull, bow, cabin, mast, mainSail);
  scene.add(sailboat);

  // Back ridge & outer right headland props
  buildPalmTree(12.2, 0.06, -3.45, 0.94, 0.15);
  buildPineTree(16.0, 0.1, -4.15, 1.08);
  buildCottage(21.2, 0.06, -1.9, 0.94, true, -0.14);
  buildPalmTree(23.5, 0.08, -1.2, 1.02, -0.16);
  buildBoulderCluster(11.8, 0.02, 2.52, 0.74, true);
  buildBoulderCluster(19.0, 0.02, 0.15, 0.76, false);
  buildLamppost(11.6, 0.06, 0.48);

  return {
    beamPivot,
    sailboat,
    sailboatBaseY,
    lighthouseWorldPos: [13.05, 3.1, -1.25],
  };
}
