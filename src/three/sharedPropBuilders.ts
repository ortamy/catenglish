import * as THREE from 'three';

export interface PropHandle {
  group: THREE.Group;
  dispose: () => void;
}

class PropTracker {
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly texs: THREE.Texture[] = [];

  geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }

  mat<T extends THREE.Material>(m: T): T {
    this.mats.push(m);
    return m;
  }

  tex<T extends THREE.Texture>(t: T): T {
    this.texs.push(t);
    return t;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.texs.forEach((t) => t.dispose());
    this.geos.length = 0;
    this.mats.length = 0;
    this.texs.length = 0;
  }
}

export interface StudioBackdropRigOptions {
  width?: number;
  height?: number;
  curved?: boolean;
  wallColor?: THREE.ColorRepresentation;
  wainscotColor?: THREE.ColorRepresentation;
  trimColor?: THREE.ColorRepresentation;
  windowGlowColor?: THREE.ColorRepresentation;
  castShadow?: boolean;
  wainscotMap?: THREE.Texture;
}

/**
 * Composite half-wall + wainscot + dado rail + arched window backdrop rig.
 * Built cleanly behind camera targets so studio cats and props stay visually grounded.
 */
export function createStudioBackdropRig(
  options: StudioBackdropRigOptions = {}
): PropHandle {
  const {
    width = 6.2,
    height = 2.25,
    curved = false,
    wallColor = '#e4ede8',
    wainscotColor = '#cfe0d7',
    trimColor = '#b48a62',
    windowGlowColor = '#e0f2fe',
    castShadow = false,
    wainscotMap,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'StudioBackdropRig';

  const wallMat = t.mat(
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9, metalness: 0.02 })
  );
  const wainscotMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: wainscotColor,
      map: wainscotMap ?? null,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const trimMat = t.mat(
    new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.72, metalness: 0.04 })
  );
  const windowMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: windowGlowColor,
      emissive: windowGlowColor,
      emissiveIntensity: 0.28,
      roughness: 0.25,
    })
  );

  if (curved) {
    const r = Math.max(3.6, width * 0.78);
    const arcSpan = Math.PI * 0.84;
    const arcStart = Math.PI - arcSpan / 2;

    const wallShell = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(r, r, height, 32, 1, true, arcStart, arcSpan)),
      t.mat(
        new THREE.MeshStandardMaterial({
          color: wallColor,
          roughness: 0.9,
          side: THREE.BackSide,
        })
      )
    );
    wallShell.position.y = height / 2;
    wallShell.receiveShadow = true;
    group.add(wallShell);

    const wainscotShell = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.72, 32, 1, true, arcStart, arcSpan)),
      t.mat(
        new THREE.MeshStandardMaterial({
          color: wainscotColor,
          map: wainscotMap ?? null,
          roughness: 0.86,
          side: THREE.BackSide,
        })
      )
    );
    wainscotShell.position.y = 0.36;
    wainscotShell.receiveShadow = true;
    group.add(wainscotShell);

    const dadoRing = new THREE.Mesh(
      t.geo(new THREE.TorusGeometry(r - 0.04, 0.045, 8, 36, arcSpan)),
      trimMat
    );
    dadoRing.rotation.x = Math.PI / 2;
    dadoRing.rotation.z = Math.PI / 2 - arcSpan / 2;
    dadoRing.position.y = 0.74;
    group.add(dadoRing);

    const baseRing = new THREE.Mesh(
      t.geo(new THREE.TorusGeometry(r - 0.04, 0.055, 8, 36, arcSpan)),
      trimMat
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.rotation.z = Math.PI / 2 - arcSpan / 2;
    baseRing.position.y = 0.05;
    group.add(baseRing);
  } else {
    const backWall = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(width, height, 0.1)),
      wallMat
    );
    backWall.position.set(0, height / 2, 0);
    backWall.receiveShadow = true;
    group.add(backWall);

    const wainscot = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(width, 0.72, 0.12)),
      wainscotMat
    );
    wainscot.position.set(0, 0.36, 0.01);
    wainscot.receiveShadow = true;
    group.add(wainscot);

    const dado = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(width + 0.08, 0.06, 0.15)),
      trimMat
    );
    dado.position.set(0, 0.74, 0.02);
    dado.castShadow = castShadow;
    group.add(dado);

    const baseboard = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(width + 0.06, 0.11, 0.14)),
      trimMat
    );
    baseboard.position.set(0, 0.055, 0.015);
    group.add(baseboard);

    // Subtle recessed window sill + paned studio frame on rear wall
    const winW = Math.min(1.5, width * 0.28);
    const winFrame = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(winW + 0.12, 0.96, 0.06)),
      trimMat
    );
    winFrame.position.set(0, 1.48, 0.055);
    const winPane = new THREE.Mesh(
      t.geo(new THREE.PlaneGeometry(winW, 0.84)),
      windowMat
    );
    winPane.position.set(0, 1.48, 0.088);
    const mullionV = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(0.04, 0.84, 0.02)),
      trimMat
    );
    mullionV.position.set(0, 1.48, 0.092);
    const mullionH = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(winW, 0.04, 0.02)),
      trimMat
    );
    mullionH.position.set(0, 1.48, 0.092);
    const sill = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(winW + 0.2, 0.055, 0.14)),
      trimMat
    );
    sill.position.set(0, 0.99, 0.08);
    group.add(winFrame, winPane, mullionV, mullionH, sill);
  }

  return { group, dispose: () => t.dispose() };
}

export interface BookshelfPropOptions {
  width?: number;
  height?: number;
  depth?: number;
  woodColor?: THREE.ColorRepresentation;
  backColor?: THREE.ColorRepresentation;
  woodMap?: THREE.Texture;
  bookPalette?: string[];
  includeGlobe?: boolean;
  castShadow?: boolean;
}

/**
 * Multi-tier bookshelf with crown molding, plinth, InstancedMesh books, and optional desk globe.
 */
export function createBookshelfProp(
  options: BookshelfPropOptions = {}
): PropHandle {
  const {
    width = 1.18,
    height = 1.72,
    depth = 0.36,
    woodColor = '#b98356',
    backColor = '#8f5e39',
    woodMap,
    bookPalette = ['#2563eb', '#059669', '#d97706', '#e11d48', '#7c3aed'],
    includeGlobe = true,
    castShadow = false,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'BookshelfProp';

  const woodMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: woodColor,
      map: woodMap ?? null,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const backMat = t.mat(
    new THREE.MeshStandardMaterial({ color: backColor, roughness: 0.82 })
  );

  const sideGeo = t.geo(new THREE.BoxGeometry(0.05, height, depth));
  const leftSide = new THREE.Mesh(sideGeo, woodMat);
  leftSide.position.set(-width / 2 + 0.025, height / 2, 0);
  leftSide.castShadow = castShadow;
  leftSide.receiveShadow = true;
  const rightSide = new THREE.Mesh(sideGeo, woodMat);
  rightSide.position.set(width / 2 - 0.025, height / 2, 0);
  rightSide.castShadow = castShadow;
  rightSide.receiveShadow = true;

  const backBoard = new THREE.Mesh(
    t.geo(new THREE.BoxGeometry(width - 0.04, height - 0.04, 0.03)),
    backMat
  );
  backBoard.position.set(0, height / 2, -depth / 2 + 0.015);
  backBoard.receiveShadow = true;

  const plinth = new THREE.Mesh(
    t.geo(new THREE.BoxGeometry(width, 0.09, depth - 0.02)),
    backMat
  );
  plinth.position.set(0, 0.045, 0);

  const crown = new THREE.Mesh(
    t.geo(new THREE.BoxGeometry(width + 0.08, 0.06, depth + 0.04)),
    woodMat
  );
  crown.position.set(0, height + 0.02, 0.01);
  crown.castShadow = castShadow;

  group.add(leftSide, rightSide, backBoard, plinth, crown);

  const shelfLevels = [0.1, 0.58, 1.08, height - 0.03];
  const plankGeo = t.geo(new THREE.BoxGeometry(width - 0.08, 0.036, depth - 0.03));
  for (const sy of shelfLevels) {
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, sy, 0.005);
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Instanced books across lower and middle tiers (single draw call)
  const bookCount = 18;
  const bookGeo = t.geo(new THREE.BoxGeometry(0.058, 0.28, depth * 0.62));
  const bookMat = t.mat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 }));
  const booksMesh = new THREE.InstancedMesh(bookGeo, bookMat, bookCount);
  booksMesh.castShadow = castShadow;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let idx = 0;
  const rows = [
    { y: 0.118, startX: -width * 0.36, count: 7 },
    { y: 0.598, startX: -width * 0.32, count: 6 },
    { y: 1.098, startX: -width * 0.14, count: 5 },
  ];
  for (const r of rows) {
    for (let i = 0; i < r.count && idx < bookCount; i++) {
      const hScale = 0.86 + ((idx * 37) % 5) * 0.08;
      const tilt = i === r.count - 1 ? -0.14 : 0;
      dummy.position.set(
        r.startX + i * 0.074 + (tilt !== 0 ? 0.025 : 0),
        r.y + (0.28 * hScale) / 2,
        0.02
      );
      dummy.rotation.set(0, 0, tilt);
      dummy.scale.set(0.9 + (idx % 2) * 0.16, hScale, 1);
      dummy.updateMatrix();
      booksMesh.setMatrixAt(idx, dummy.matrix);
      color.set(bookPalette[idx % bookPalette.length]);
      booksMesh.setColorAt(idx, color);
      idx++;
    }
  }
  booksMesh.instanceMatrix.needsUpdate = true;
  if (booksMesh.instanceColor) booksMesh.instanceColor.needsUpdate = true;
  booksMesh.computeBoundingSphere();
  group.add(booksMesh);

  if (includeGlobe) {
    const globeBase = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.04, 14)),
      backMat
    );
    globeBase.position.set(width * 0.24, height + 0.07, 0.02);
    const globeArc = new THREE.Mesh(
      t.geo(new THREE.TorusGeometry(0.115, 0.012, 8, 18, Math.PI)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.8, roughness: 0.25 }))
    );
    globeArc.rotation.z = -Math.PI / 2;
    globeArc.position.set(width * 0.24, height + 0.21, 0.02);
    const globeOrb = new THREE.Mesh(
      t.geo(new THREE.SphereGeometry(0.095, 16, 12)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 }))
    );
    globeOrb.position.set(width * 0.24, height + 0.21, 0.02);
    group.add(globeBase, globeArc, globeOrb);
  }

  return { group, dispose: () => t.dispose() };
}

export interface LeafyPlanterOptions {
  scale?: number;
  potColor?: THREE.ColorRepresentation;
  rimColor?: THREE.ColorRepresentation;
  leafColor?: THREE.ColorRepresentation;
  leafCount?: number;
  includeStand?: boolean;
  castShadow?: boolean;
}

/**
 * Handcrafted planter with tapered pot, rim collar, dark soil disc, stand, and InstancedMesh angled leaf blades.
 */
export function createLeafyPlanterProp(
  options: LeafyPlanterOptions = {}
): PropHandle {
  const {
    scale = 1,
    potColor = '#d47c5b',
    rimColor = '#e29273',
    leafColor = '#3f8f63',
    leafCount = 12,
    includeStand = true,
    castShadow = false,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'LeafyPlanterProp';

  const potMat = t.mat(new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.72 }));
  const rimMat = t.mat(new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.68 }));
  const soilMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.96 }));
  const standMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 0.75 }));
  const leafMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.56, side: THREE.DoubleSide })
  );

  const potY = includeStand ? 0.26 : 0.17;
  if (includeStand) {
    const standRing = new THREE.Mesh(
      t.geo(new THREE.TorusGeometry(0.18, 0.018, 8, 20)),
      standMat
    );
    standRing.rotation.x = Math.PI / 2;
    standRing.position.y = 0.14;
    group.add(standRing);
    const legGeo = t.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.22, 8));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, standMat);
      leg.position.set(Math.cos(ang) * 0.17, 0.11, Math.sin(ang) * 0.17);
      group.add(leg);
    }
  }

  const potBody = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.21, 0.15, 0.34, 18)),
    potMat
  );
  potBody.position.y = potY;
  potBody.castShadow = castShadow;
  potBody.receiveShadow = true;

  const potRim = new THREE.Mesh(
    t.geo(new THREE.TorusGeometry(0.205, 0.025, 10, 22)),
    rimMat
  );
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = potY + 0.165;

  const soil = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 16)),
    soilMat
  );
  soil.position.y = potY + 0.14;
  group.add(potBody, potRim, soil);

  // Leaf blades rendered as a single InstancedMesh
  const bladeGeo = t.geo(new THREE.ConeGeometry(0.078, 0.36, 5));
  bladeGeo.scale(1, 1, 0.22);
  bladeGeo.translate(0, 0.18, 0);
  const leavesMesh = new THREE.InstancedMesh(bladeGeo, leafMat, leafCount);
  leavesMesh.castShadow = castShadow;

  const dummy = new THREE.Object3D();
  const baseLeafColor = new THREE.Color(leafColor);
  const instColor = new THREE.Color();
  for (let i = 0; i < leafCount; i++) {
    const tier = i < Math.ceil(leafCount * 0.5) ? 0 : 1;
    const ang = (i * Math.PI * 2) / leafCount + tier * 0.35;
    const lean = tier === 0 ? 0.58 : 0.32;
    const s = tier === 0 ? 1.05 : 0.85;
    dummy.position.set(
      Math.cos(ang) * (tier === 0 ? 0.05 : 0.025),
      potY + 0.14 + tier * 0.06,
      Math.sin(ang) * (tier === 0 ? 0.05 : 0.025)
    );
    dummy.rotation.set(0, -ang + Math.PI / 2, lean);
    dummy.scale.set(s, s * (0.9 + (i % 3) * 0.12), s);
    dummy.updateMatrix();
    leavesMesh.setMatrixAt(i, dummy.matrix);

    instColor.copy(baseLeafColor).offsetHSL(0, 0, (i % 3) * 0.04 - 0.03);
    leavesMesh.setColorAt(i, instColor);
  }
  leavesMesh.instanceMatrix.needsUpdate = true;
  if (leavesMesh.instanceColor) leavesMesh.instanceColor.needsUpdate = true;
  leavesMesh.computeBoundingSphere();
  group.add(leavesMesh);

  group.scale.setScalar(scale);
  return { group, dispose: () => t.dispose() };
}

export interface PalmClusterOptions {
  scale?: number;
  trunkColor?: THREE.ColorRepresentation;
  frondColor?: THREE.ColorRepresentation;
  frondCount?: number;
  castShadow?: boolean;
}

/**
 * Compact curved-trunk palm cluster using InstancedMesh fronds (ready for outdoor/lounge corners).
 */
export function createPalmClusterProp(options: PalmClusterOptions = {}): PropHandle {
  const {
    scale = 1,
    trunkColor = '#8c6239',
    frondColor = '#2e8b57',
    frondCount = 7,
    castShadow = false,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'PalmClusterProp';

  const trunkMat = t.mat(new THREE.MeshStandardMaterial({ color: trunkColor, roughness: 0.85 }));
  const frondMat = t.mat(
    new THREE.MeshStandardMaterial({ color: frondColor, roughness: 0.62, side: THREE.DoubleSide })
  );

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.55, 0.02),
    new THREE.Vector3(0.14, 1.12, -0.02),
  ]);
  const trunk = new THREE.Mesh(t.geo(new THREE.TubeGeometry(curve, 10, 0.065, 8, false)), trunkMat);
  trunk.castShadow = castShadow;
  group.add(trunk);

  const frondGeo = t.geo(new THREE.ConeGeometry(0.16, 0.68, 5));
  frondGeo.scale(1, 1, 0.16);
  frondGeo.rotateX(Math.PI * 0.42);
  frondGeo.translate(0, 0, 0.32);

  const fronds = new THREE.InstancedMesh(frondGeo, frondMat, frondCount);
  fronds.castShadow = castShadow;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < frondCount; i++) {
    const ang = (i * Math.PI * 2) / frondCount;
    dummy.position.set(0.14, 1.12, -0.02);
    dummy.rotation.set(-0.18 + (i % 2) * 0.15, ang, 0);
    dummy.scale.setScalar(0.92 + (i % 3) * 0.1);
    dummy.updateMatrix();
    fronds.setMatrixAt(i, dummy.matrix);
  }
  fronds.instanceMatrix.needsUpdate = true;
  fronds.computeBoundingSphere();
  group.add(fronds);

  group.scale.setScalar(scale);
  return { group, dispose: () => t.dispose() };
}

export interface PipedCushionOptions {
  radius?: number;
  height?: number;
  fabricColor?: THREE.ColorRepresentation;
  pipingColor?: THREE.ColorRepresentation;
  buttonColor?: THREE.ColorRepresentation;
  castShadow?: boolean;
}

/**
 * Plush cylindrical floor cushion with rounded top crown, contrasting perimeter piping, and tuft button.
 */
export function createPipedCushionProp(
  options: PipedCushionOptions = {}
): PropHandle {
  const {
    radius = 0.56,
    height = 0.14,
    fabricColor = '#f4ede2',
    pipingColor = '#2f9e75',
    buttonColor = '#d97706',
    castShadow = false,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'PipedCushionProp';

  const fabricMat = t.mat(new THREE.MeshStandardMaterial({ color: fabricColor, roughness: 0.88 }));
  const pipingMat = t.mat(new THREE.MeshStandardMaterial({ color: pipingColor, roughness: 0.72 }));
  const btnMat = t.mat(new THREE.MeshStandardMaterial({ color: buttonColor, roughness: 0.5 }));

  const baseMesh = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(radius, radius * 1.03, height * 0.85, 24)),
    fabricMat
  );
  baseMesh.position.y = height * 0.425;
  baseMesh.castShadow = castShadow;
  baseMesh.receiveShadow = true;

  const topCrown = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(radius * 0.92, radius, height * 0.2, 24)),
    fabricMat
  );
  topCrown.position.y = height * 0.9;
  topCrown.receiveShadow = true;

  const piping = new THREE.Mesh(
    t.geo(new THREE.TorusGeometry(radius * 0.97, 0.018, 8, 28)),
    pipingMat
  );
  piping.rotation.x = Math.PI / 2;
  piping.position.y = height * 0.85;

  const button = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 12)),
    btnMat
  );
  button.position.y = height * 0.99;

  group.add(baseMesh, topCrown, piping, button);
  return { group, dispose: () => t.dispose() };
}

export interface SlatCrateOptions {
  width?: number;
  height?: number;
  depth?: number;
  woodColor?: THREE.ColorRepresentation;
  frameColor?: THREE.ColorRepresentation;
  woodMap?: THREE.Texture;
  castShadow?: boolean;
}

/**
 * Framed wooden slat crate using InstancedMesh side slats instead of a plain cube.
 */
export function createSlatCrateProp(options: SlatCrateOptions = {}): PropHandle {
  const {
    width = 0.62,
    height = 0.42,
    depth = 0.52,
    woodColor = '#c89b6b',
    frameColor = '#9b6e44',
    woodMap,
    castShadow = false,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'SlatCrateProp';

  const woodMat = t.mat(
    new THREE.MeshStandardMaterial({ color: woodColor, map: woodMap ?? null, roughness: 0.78 })
  );
  const frameMat = t.mat(new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.82 }));

  const bottom = new THREE.Mesh(
    t.geo(new THREE.BoxGeometry(width - 0.04, 0.035, depth - 0.04)),
    frameMat
  );
  bottom.position.y = 0.018;
  bottom.receiveShadow = true;
  group.add(bottom);

  const postGeo = t.geo(new THREE.BoxGeometry(0.055, height, 0.055));
  for (const px of [-width / 2 + 0.03, width / 2 - 0.03]) {
    for (const pz of [-depth / 2 + 0.03, depth / 2 - 0.03]) {
      const post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(px, height / 2, pz);
      post.castShadow = castShadow;
      group.add(post);
    }
  }

  // 6 horizontal slats (3 front, 3 back) as InstancedMesh
  const slatGeo = t.geo(new THREE.BoxGeometry(width, 0.078, 0.025));
  const slats = new THREE.InstancedMesh(slatGeo, woodMat, 6);
  slats.castShadow = castShadow;
  const dummy = new THREE.Object3D();
  let sIdx = 0;
  for (const sz of [-depth / 2 + 0.014, depth / 2 - 0.014]) {
    for (let r = 0; r < 3; r++) {
      dummy.position.set(0, 0.08 + r * 0.125, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slats.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  slats.instanceMatrix.needsUpdate = true;
  slats.computeBoundingSphere();

  const sideSlatGeo = t.geo(new THREE.BoxGeometry(0.025, 0.078, depth - 0.04));
  const sideSlats = new THREE.InstancedMesh(sideSlatGeo, woodMat, 6);
  sideSlats.castShadow = castShadow;
  let ssIdx = 0;
  for (const sx of [-width / 2 + 0.014, width / 2 - 0.014]) {
    for (let r = 0; r < 3; r++) {
      dummy.position.set(sx, 0.08 + r * 0.125, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sideSlats.setMatrixAt(ssIdx++, dummy.matrix);
    }
  }
  sideSlats.instanceMatrix.needsUpdate = true;
  sideSlats.computeBoundingSphere();

  group.add(slats, sideSlats);
  return { group, dispose: () => t.dispose() };
}

export interface WarmSconceOptions {
  brassColor?: THREE.ColorRepresentation;
  shadeColor?: THREE.ColorRepresentation;
  glowColor?: THREE.ColorRepresentation;
  scale?: number;
}

/**
 * Wall-mounted brass + linen bell sconce with warm emissive core (no extra shadow lights).
 */
export function createWarmSconceProp(options: WarmSconceOptions = {}): PropHandle {
  const {
    brassColor = '#d4ab5a',
    shadeColor = '#fff7e8',
    glowColor = '#fde68a',
    scale = 1,
  } = options;

  const t = new PropTracker();
  const group = new THREE.Group();
  group.name = 'WarmSconceProp';

  const brassMat = t.mat(
    new THREE.MeshStandardMaterial({ color: brassColor, roughness: 0.28, metalness: 0.85 })
  );
  const shadeMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: shadeColor,
      emissive: '#f59e0b',
      emissiveIntensity: 0.22,
      roughness: 0.72,
    })
  );
  const bulbMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: glowColor,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );

  const backplate = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 16)),
    brassMat
  );
  backplate.rotation.x = Math.PI / 2;

  const arm = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 10)),
    brassMat
  );
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, -0.02, 0.07);

  const shade = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.075, 0.135, 0.18, 18, 1, true)),
    shadeMat
  );
  shade.position.set(0, 0.05, 0.14);

  const bulb = new THREE.Mesh(
    t.geo(new THREE.SphereGeometry(0.045, 10, 10)),
    bulbMat
  );
  bulb.position.set(0, 0.02, 0.14);

  group.add(backplate, arm, shade, bulb);
  group.scale.setScalar(scale);
  return { group, dispose: () => t.dispose() };
}
