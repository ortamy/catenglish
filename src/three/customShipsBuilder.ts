import * as THREE from 'three';
import {
  FERRY_CARGO_CRATE_ANCHOR,
  FERRY_DECK_TOP_Y,
} from '../engine/ferryCrewEngine.ts';
import { createFerryPbrTextureBundle, type FerryPbrTextureBundle } from './ferryPbrTextures.ts';
import { createFerryCrewGroup, type FerryCrewHandle } from './ferryCrewProps.ts';
import { createShipCrewGroup, type ShipCrewGroupHandle } from './shipCrewProps.ts';
import { acquireSharedShipPbr, releaseSharedShipPbr } from './shipPbrShared.ts';

export type CustomShipArchetype = 'ferry' | 'brig' | 'caravel' | 'skiff' | 'derelict';

export interface CustomShipCrewRig {
  root: THREE.Group;
  head: THREE.Group;
  phase: number;
}

export interface CustomShipOptions {
  archetype: CustomShipArchetype;
  hullColor?: number;
  trimColor?: number;
  sailColor?: number;
  accentColor?: number;
  scale?: number;
  name?: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Keep cockpit clear for the player cat at local (0, 0.58, -0.35). */
  playerCockpit?: boolean;
}

export interface CustomShipHandle {
  group: THREE.Group;
  sails: THREE.Mesh[];
  pennants: THREE.Mesh[];
  crew: CustomShipCrewRig[];
  shipCrewCount: number;
  bowFoam: THREE.Mesh | null;
  lanternMeshes: THREE.Mesh[];
  updateAnimation: (elapsed: number, reduced: boolean, wakeActive?: boolean, cameraDistSq?: number) => void;
  dispose: () => void;
}

/**
 * Generates a tapered beveled boat hull extruded vertically along Y,
 * oriented with bow facing +Z and stern at -Z.
 */
function createTaperedHullGeo(
  halfBeam: number,
  halfLen: number,
  height: number,
  bevelSize = 0.08
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Note: ExtrudeGeometry runs along +Z then we rotateX(-PI/2) so shape Y -> -Z.
  // Define bow at shape -Y so after rotateX(-PI/2) the pointed bow aims at +Z.
  shape.moveTo(0, -halfLen * 1.18); // Pointed bow tip
  shape.quadraticCurveTo(halfBeam * 1.05, -halfLen * 0.45, halfBeam, halfLen * 0.25);
  shape.quadraticCurveTo(halfBeam * 0.96, halfLen * 0.78, halfBeam * 0.72, halfLen);
  shape.lineTo(-halfBeam * 0.72, halfLen);
  shape.quadraticCurveTo(-halfBeam * 0.96, halfLen * 0.78, -halfBeam, halfLen * 0.25);
  shape.quadraticCurveTo(-halfBeam * 1.05, -halfLen * 0.45, 0, -halfLen * 1.18);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize * 0.85,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a 3D billowing wind-curved sail surface (parabolic belly along +Z).
 */
function createCurvedSailGeo(
  width: number,
  height: number,
  belly: number,
  taperTop = 0.88,
  segW = 8,
  segH = 6
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / Math.max(0.001, width * 0.5); // -1..1
    const v = (y + height * 0.5) / Math.max(0.001, height); // 0 bottom..1 top
    const topScale = 1 - (1 - taperTop) * v;
    const curveZ = (1 - u * u) * Math.sin(v * Math.PI) * belly;
    pos.setX(i, x * topScale);
    pos.setZ(i, curveZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a horizontal reef stripe band whose vertices lie strictly along the
 * parent `createCurvedSailGeo` surface (offset slightly outward along +Z) so
 * its top/bottom edges never drop to z=0 and slice through the billowing sail.
 */
function createSailBandGeo(
  parentWidth: number,
  parentHeight: number,
  bandHeight: number,
  parentBelly: number,
  taperTop = 0.88,
  zOffset = 0.012,
  segW = 8
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(parentWidth, bandHeight, segW, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / Math.max(0.001, parentWidth * 0.5);
    const v = (y + parentHeight * 0.5) / Math.max(0.001, parentHeight);
    const topScale = 1 - (1 - taperTop) * v;
    const curveZ = (1 - u * u) * Math.sin(v * Math.PI) * parentBelly;
    pos.setX(i, x * topScale * 0.996);
    pos.setZ(i, curveZ + zOffset);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a billowing triangular fore/jib sail curve.
 */
function createCurvedJibGeo(length: number, height: number, belly: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(length, height, 6, 5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + length * 0.5) / Math.max(0.001, length); // 0 back..1 tip
    const v = (y + height * 0.5) / Math.max(0.001, height); // 0 bottom..1 top
    const maxY = height * 0.5 * (1 - u * 0.92);
    const clampedY = Math.min(maxY, y);
    const bulgeX = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * belly;
    pos.setY(i, clampedY);
    pos.setZ(i, bulgeX);
  }
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a thin tilted shroud/stay cable between two 3D points on the ship.
 */
function createRiggingLine(
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = Math.max(0.05, dir.length());
  const geo = trackGeo(new THREE.CylinderGeometry(radius, radius, len, 5));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(from, to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function createCustomShip(options: CustomShipOptions): CustomShipHandle {
  const {
    archetype,
    scale = 1,
    name = `custom-ship-${archetype}`,
    castShadow = true,
    receiveShadow = true,
    playerCockpit = archetype === 'ferry',
  } = options;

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

  const defaults = {
    ferry: { hull: 0x0f766e, trim: 0xfef3c7, sail: 0xfffaf0, accent: 0xf97316 },
    brig: { hull: 0x8b5a2b, trim: 0xd4a373, sail: 0xfffbeb, accent: 0x0ea5e9 },
    caravel: { hull: 0x2c1e16, trim: 0xd97706, sail: 0x271e35, accent: 0xe11d48 },
    skiff: { hull: 0xb45309, trim: 0xfde68a, sail: 0xecfdf5, accent: 0x10b981 },
    derelict: { hull: 0x4b5563, trim: 0x6b7280, sail: 0x9ca3af, accent: 0x475569 },
  }[archetype];

  const hullColor = options.hullColor ?? defaults.hull;
  const trimColor = options.trimColor ?? defaults.trim;
  const sailColor = options.sailColor ?? defaults.sail;
  const accentColor = options.accentColor ?? defaults.accent;

  const ownsFerryPbr = archetype === 'ferry' && playerCockpit;
  const shipPbr: FerryPbrTextureBundle | null = ownsFerryPbr
    ? createFerryPbrTextureBundle()
    : acquireSharedShipPbr();
  const ferryPbr: FerryPbrTextureBundle | null = archetype === 'ferry' ? shipPbr : null;

  const hullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ownsFerryPbr && shipPbr?.hullColor ? 0xffffff : hullColor,
      map: shipPbr?.hullColor ?? null,
      bumpMap: shipPbr?.hullBump ?? null,
      bumpScale: 0.022,
      roughness: archetype === 'derelict' ? 0.88 : 0.62,
      metalness: archetype === 'derelict' ? 0.02 : 0.08,
    })
  );
  const hullDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hullColor).multiplyScalar(0.68),
      map: shipPbr?.hullColor ?? null,
      bumpMap: shipPbr?.hullBump ?? null,
      bumpScale: 0.016,
      roughness: archetype === 'derelict' ? 0.9 : 0.72,
      metalness: 0.05,
    })
  );
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: archetype === 'derelict' ? 0x7c8694 : ownsFerryPbr && shipPbr?.deckColor ? 0xffffff : 0xcfa06e,
      map: shipPbr?.deckColor ?? null,
      roughnessMap: shipPbr?.deckRoughness ?? null,
      bumpMap: shipPbr?.deckBump ?? null,
      bumpScale: 0.024,
      roughness: shipPbr?.deckRoughness ? 0.92 : 0.78,
      metalness: 0.02,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.42,
      metalness: archetype === 'caravel' ? 0.45 : 0.14,
    })
  );
  const mastMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b4528,
      bumpMap: shipPbr?.hullBump ?? null,
      bumpScale: 0.014,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: shipPbr?.ropeColor ? 0xffffff : 0x9c8260,
      map: shipPbr?.ropeColor ?? null,
      bumpMap: shipPbr?.ropeBump ?? null,
      bumpScale: 0.03,
      roughness: 0.92,
    })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.72 })
  );
  const sailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ownsFerryPbr && shipPbr?.sailColor ? 0xffffff : sailColor,
      map: shipPbr?.sailColor ?? null,
      roughnessMap: shipPbr?.sailRoughness ?? null,
      roughness: shipPbr?.sailRoughness ? 0.88 : 0.74,
      side: THREE.DoubleSide,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const creamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 })
  );
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    })
  );
  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.95,
      roughness: 0.28,
    })
  );

  const group = new THREE.Group();
  group.name = name;
  group.scale.setScalar(scale);

  const sails: THREE.Mesh[] = [];
  const pennants: THREE.Mesh[] = [];
  const crew: CustomShipCrewRig[] = [];
  const lanternMeshes: THREE.Mesh[] = [];
  let shipCrewHandle: ShipCrewGroupHandle | null = null;

  const mountLivingCrew = (crewArchetype: CustomShipArchetype) => {
    shipCrewHandle = createShipCrewGroup(crewArchetype, shipPbr);
    group.add(shipCrewHandle.group);
    for (let i = 0; i < shipCrewHandle.rigs.length; i++) {
      const rig = shipCrewHandle.rigs[i];
      crew.push({
        root: rig.root,
        head: rig.headGroup,
        phase: shipCrewHandle.states[i].spec.phase,
      });
    }
  };

  const markShadow = (obj: THREE.Mesh, cast = castShadow) => {
    obj.castShadow = cast;
    obj.receiveShadow = receiveShadow;
    return obj;
  };

  // Shared helper for cat sailor/pirate crew silhouettes
  const addCrewCat = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    furHex: number,
    shirtHex: number,
    hatStyle: 'sailor' | 'tricorne' | 'bandana' | 'sunhat',
    phase: number
  ) => {
    const cRoot = new THREE.Group();
    cRoot.position.set(x, y, z);
    cRoot.rotation.y = yaw;

    const furMat = trackMat(new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.78 }));
    const shirtMat = trackMat(new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 }));
    const stripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.16, 0.24, 5, 8)), shirtMat);
    torso.position.y = 0.28;
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.032, 6, 12)), stripeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.42;

    const head = new THREE.Group();
    head.position.y = 0.56;
    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.175, 10, 8)), furMat);
    const earGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.14, 4));
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(-0.1, 0.15, 0);
    earL.rotation.z = 0.3;
    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.1, 0.15, 0);
    earR.rotation.z = -0.3;
    head.add(skull, earL, earR);

    if (hatStyle === 'tricorne') {
      const hatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.58 }));
      const tri = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.18, 0.13, 3)), hatMat);
      tri.position.y = 0.16;
      tri.rotation.y = Math.PI / 6;
      head.add(tri);
    } else if (hatStyle === 'bandana') {
      const bandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.65 }));
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.036, 6, 12)), bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.09;
      head.add(band);
    } else if (hatStyle === 'sunhat') {
      const strawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 }));
      const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.27, 0.28, 0.03, 12)), strawMat);
      brim.position.y = 0.12;
      const dome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.16, 0.11, 10)), strawMat);
      dome.position.y = 0.18;
      head.add(brim, dome);
    } else {
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.165, 0.09, 10)), stripeMat);
      cap.position.y = 0.16;
      head.add(cap);
    }

    cRoot.add(torso, collar, head);
    group.add(cRoot);
    crew.push({ root: cRoot, head, phase });
  };

  // Helper for wooden steering helm wheel
  const addHelmWheel = (x: number, y: number, z: number, wheelScale = 1) => {
    const helm = new THREE.Group();
    helm.position.set(x, y, z);
    helm.scale.setScalar(wheelScale);
    const pedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.56, 0.18)), mastMat);
    pedestal.position.y = 0.28;
    const wheelRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.032, 8, 16)), trimMat);
    wheelRim.position.set(0, 0.56, 0.08);
    const hub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), ironMat);
    hub.position.set(0, 0.56, 0.08);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 6)), mastMat);
      spoke.position.set(0, 0.56, 0.08);
      spoke.rotation.z = (s / 4) * Math.PI;
      helm.add(spoke);
    }
    helm.add(pedestal, wheelRim, hub);
    group.add(helm);
  };

  // Helper for brass lantern
  const addLantern = (x: number, y: number, z: number, s = 1) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025 * s, 0.032 * s, 0.36 * s, 6)), ironMat);
    post.position.set(x, y - 0.16 * s, z);
    const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11 * s, 1)), lanternMat);
    bulb.position.set(x, y, z);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13 * s, 0.1 * s, 6)), ironMat);
    cap.position.set(x, y + 0.12 * s, z);
    group.add(post, bulb, cap);
    lanternMeshes.push(bulb);
  };

  let bowFoam: THREE.Mesh | null = null;
  let ferryCrewHandle: FerryCrewHandle | null = null;

  if (archetype === 'ferry') {
    const hull = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(1.06, 2.05, 0.46, 0.08)), hullMat));
    hull.position.y = 0.00; // Top 0.540, below gunwale and unchanged deck.
    const keel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.24, 3.6)), hullDarkMat);
    keel.position.set(0, -0.05, 0.1);
    const deck = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(0.92, 1.88, 0.08, 0.02)), deckMat), false);
    deck.position.y = 0.49;
    const gunwale = new THREE.Mesh(trackGeo(createTaperedHullGeo(1.12, 2.09, 0.09, 0.02)), trimMat);
    gunwale.position.y = 0.45; // Top 0.560; separate from hull 0.540 and deck 0.590.

    // Stern cabin with pitched coral roof & glowing brass portholes (kept behind player seat at z=-0.35!)
    const cabin = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.62, 0.92)), creamMat));
    cabin.position.set(0, 0.84, -1.25);
    const roof = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.12, 1.08)), accentMat));
    roof.position.set(0, 1.18, -1.25);
    const portholeGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12));
    portholeGeo.rotateZ(Math.PI / 2);
    const phL = new THREE.Mesh(portholeGeo, windowGlowMat);
    phL.position.set(-0.6, 0.86, -1.22);
    const phR = new THREE.Mesh(portholeGeo, windowGlowMat);
    phR.position.set(0.6, 0.86, -1.22);

    // Helm wheel in front of seat so player cat stands/sits right behind it!
    addHelmWheel(0, 0.5, 0.36, 0.85);

    // Bowsprit + iron anchor + coiled rope
    const bowsprit = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.075, 1.5, 8)), mastMat));
    bowsprit.rotation.x = Math.PI * 0.42;
    bowsprit.position.set(0, 0.84, 2.48);
    const anchor = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.032, 6, 10, Math.PI * 1.3)), ironMat);
    anchor.position.set(0.76, 0.34, 1.32);
    anchor.rotation.z = Math.PI * 0.85;
    const ropeCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.045, 6, 12)), ropeMat);
    ropeCoil.rotation.x = Math.PI / 2;
    ropeCoil.position.set(-0.55, 0.58, 0.92);

    // Mast, cross-yard, shrouds & billowing curved sails
    const mast = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 3.45, 10)), mastMat));
    mast.position.set(0, 2.15, 0.65);
    const yard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.15, 8)), mastMat);
    yard.rotation.z = Math.PI / 2;
    yard.position.set(0, 3.05, 0.72);
    const boom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.85, 8)), mastMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.set(0, 1.65, 0.72);

    const mainSail = markShadow(new THREE.Mesh(trackGeo(createCurvedSailGeo(2.0, 1.42, 0.36, 0.88)), sailMat));
    mainSail.position.set(0, 2.36, 0.76);
    const stripeFront = new THREE.Mesh(
      trackGeo(createSailBandGeo(2.0, 1.42, 0.28, 0.36, 0.88, 0.012)),
      accentMat
    );
    const stripeBack = new THREE.Mesh(
      trackGeo(createSailBandGeo(2.0, 1.42, 0.28, 0.36, 0.88, -0.012)),
      accentMat
    );
    mainSail.add(stripeFront, stripeBack);
    sails.push(mainSail);

    const jibSail = markShadow(new THREE.Mesh(trackGeo(createCurvedJibGeo(1.55, 1.75, 0.22)), sailMat));
    jibSail.position.set(0, 1.98, 1.68);
    sails.push(jibSail);

    const pennant = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.78, 3)), accentMat);
    pennant.rotation.z = -Math.PI / 2;
    pennant.position.set(0.36, 3.82, 0.65);
    pennants.push(pennant);

    group.add(
      hull, keel, deck, gunwale, cabin, roof, phL, phR,
      bowsprit, anchor, ropeCoil, mast, yard, boom, mainSail, jibSail, pennant,
      createRiggingLine(new THREE.Vector3(-0.98, 0.52, 0.55), new THREE.Vector3(0, 3.72, 0.65), 0.015, ropeMat, trackGeo),
      createRiggingLine(new THREE.Vector3(0.98, 0.52, 0.55), new THREE.Vector3(0, 3.72, 0.65), 0.015, ropeMat, trackGeo),
      createRiggingLine(new THREE.Vector3(0, 1.02, 3.05), new THREE.Vector3(0, 3.72, 0.65), 0.014, ropeMat, trackGeo)
    );

    addLantern(0, 1.04, 1.96, 1.1);
    addLantern(-0.56, 1.44, -1.62, 0.95);
    addLantern(0.56, 1.44, -1.62, 0.95);

    // Brass porthole bezels & iron mast collar strap (grounded storybook hardware)
    const bezelGeo = trackGeo(new THREE.TorusGeometry(0.128, 0.022, 6, 14));
    bezelGeo.rotateY(Math.PI / 2);
    const bzL = new THREE.Mesh(bezelGeo, ironMat);
    bzL.position.set(-0.61, 0.86, -1.22);
    const bzR = new THREE.Mesh(bezelGeo, ironMat);
    bzR.position.set(0.61, 0.86, -1.22);
    const mastCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.135, 0.09, 10)), ironMat);
    mastCollar.position.set(0, FERRY_DECK_TOP_Y + 0.04, 0.65);

    // Side safety handrails (leaving port gangway gap clear for boarding near z=-0.1..0.2)
    const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.34, 6));
    const railSpecs: Array<[number, number, number]> = [
      [-0.84, 0.32, 0.78], // port forward rail
      [0.84, -0.78, 0.78], // starboard continuous rail
    ];
    for (let r = 0; r < railSpecs.length; r++) {
      const [rx, zStart, zEnd] = railSpecs[r];
      const len = zEnd - zStart;
      const topBar = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.045, len)), trimMat), false);
      topBar.position.set(rx, FERRY_DECK_TOP_Y + 0.33, (zStart + zEnd) * 0.5);
      const midRope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, len, 5)), ropeMat);
      midRope.rotation.x = Math.PI / 2;
      midRope.position.set(rx, FERRY_DECK_TOP_Y + 0.18, (zStart + zEnd) * 0.5);
      group.add(topBar, midRope);
      const postCount = Math.max(2, Math.round(len / 0.52) + 1);
      for (let p = 0; p < postCount; p++) {
        const pz = zStart + (len * p) / (postCount - 1);
        const post = new THREE.Mesh(railPostGeo, mastMat);
        post.position.set(rx, FERRY_DECK_TOP_Y + 0.16, pz);
        group.add(post);
      }
    }
    // Port aft stanchion beside cabin corner
    const portAftPost = new THREE.Mesh(railPostGeo, mastMat);
    portAftPost.position.set(-0.84, FERRY_DECK_TOP_Y + 0.16, -0.72);
    group.add(bzL, bzR, mastCollar, portAftPost);

    // Single-source anchored starboard cargo crate (matches FERRY_DECK_OBSTACLES)
    const crateMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: ferryPbr?.deckColor ? 0xffe4c4 : 0xb47d4b,
        map: ferryPbr?.deckColor ?? null,
        bumpMap: ferryPbr?.deckBump ?? null,
        bumpScale: 0.018,
        roughness: 0.84,
      })
    );
    const cargoCrate = markShadow(
      new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            FERRY_CARGO_CRATE_ANCHOR.width,
            FERRY_CARGO_CRATE_ANCHOR.height,
            FERRY_CARGO_CRATE_ANCHOR.depth
          )
        ),
        crateMat
      )
    );
    cargoCrate.position.set(
      FERRY_CARGO_CRATE_ANCHOR.x,
      FERRY_CARGO_CRATE_ANCHOR.y + FERRY_CARGO_CRATE_ANCHOR.height * 0.5,
      FERRY_CARGO_CRATE_ANCHOR.z
    );
    const crateStrap = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          FERRY_CARGO_CRATE_ANCHOR.width + 0.018,
          0.045,
          FERRY_CARGO_CRATE_ANCHOR.depth + 0.018
        )
      ),
      ironMat
    );
    crateStrap.position.set(
      FERRY_CARGO_CRATE_ANCHOR.x,
      FERRY_CARGO_CRATE_ANCHOR.y + FERRY_CARGO_CRATE_ANCHOR.height * 0.72,
      FERRY_CARGO_CRATE_ANCHOR.z
    );
    group.add(cargoCrate, crateStrap);

    if (!playerCockpit) {
      mountLivingCrew('ferry');
    } else if (ferryPbr) {
      // Mount living non-player cat crew aboard the Lighthouse Port passenger ferry
      ferryCrewHandle = createFerryCrewGroup(ferryPbr);
      group.add(ferryCrewHandle.group);
    }

    // Dynamic bow foam crest visible when moving
    const foamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    bowFoam = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.95, 1.48, 16, 1, Math.PI * 0.12, Math.PI * 0.76)), foamMat);
    bowFoam.rotation.x = -Math.PI / 2;
    bowFoam.rotation.z = Math.PI;
    bowFoam.position.set(0, 0.06, 2.05);
    bowFoam.visible = false;
    group.add(bowFoam);
  } else if (archetype === 'brig' || archetype === 'derelict') {
    const isDerelict = archetype === 'derelict';
    const hull = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(1.52, 3.4, 0.92, 0.14)), hullMat));
    hull.position.y = 0.0;
    const keel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 6.2)), hullDarkMat);
    keel.position.set(0, -0.08, 0.15);
    const deck = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(1.36, 3.16, 0.12, 0.03)), deckMat), false);
    deck.position.y = 0.94;
    const trimBand = new THREE.Mesh(trackGeo(createTaperedHullGeo(1.58, 3.46, 0.14, 0.02)), trimMat);
    trimBand.position.y = 0.88;

    // Raised quarterdeck cabin & stern windows
    const sternHouse = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.38, 1.15, 2.1)), hullDarkMat));
    sternHouse.position.set(0, 1.54, -2.18);
    const sternRoof = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.16, 2.3)), trimMat));
    sternRoof.position.set(0, 2.14, -2.18);
    const winGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.32, 0.06));
    [-0.65, 0, 0.65].forEach((wx) => {
      const win = new THREE.Mesh(winGeo, isDerelict ? ironMat : windowGlowMat);
      win.position.set(wx, 1.62, -3.24);
      group.add(win);
    });

    // Bowsprit & cargo crates
    const bowsprit = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 2.65, 8)), mastMat));
    bowsprit.rotation.x = Math.PI * 0.42;
    bowsprit.position.set(0, 1.48, 4.35);
    const crate1 = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.65, 0.75)), ropeMat));
    crate1.position.set(-0.62, 1.32, 0.95);
    const crate2 = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.54, 0.62)), trimMat));
    crate2.position.set(0.58, 1.26, 0.85);
    const barrel = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 10)), mastMat));
    barrel.position.set(0.65, 1.3, -0.45);

    // Main + fore masts with yards & billowing curved sails
    const mainMast = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 10)), mastMat));
    mainMast.position.set(0, 3.9, 0.05);
    if (isDerelict) mainMast.rotation.z = 0.24;
    const foreMast = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 4.9, 8)), mastMat));
    foreMast.position.set(0, 3.25, 2.15);
    if (isDerelict) foreMast.rotation.z = -0.18;

    const mainYard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 8)), mastMat);
    mainYard.rotation.z = Math.PI / 2;
    mainYard.position.set(0, 5.4, 0.22);
    if (isDerelict) mainYard.rotation.z = Math.PI / 2 + 0.26;
    const foreYard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 8)), mastMat);
    foreYard.rotation.z = Math.PI / 2;
    foreYard.position.set(0, 4.45, 2.3);

    const nest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.36, 0.34, 10)), hullDarkMat);
    nest.position.set(0, 5.85, 0.05);

    const mainSailH = isDerelict ? 2.1 : 3.25;
    const mainSail = markShadow(
      new THREE.Mesh(trackGeo(createCurvedSailGeo(3.85, mainSailH, 0.72, 0.88)), sailMat)
    );
    mainSail.position.set(0, 3.85, 0.32);
    if (isDerelict) mainSail.rotation.z = 0.24;
    const mainStripe = new THREE.Mesh(
      trackGeo(createSailBandGeo(3.85, mainSailH, 0.52, 0.72, 0.88, 0.014)),
      accentMat
    );
    mainSail.add(mainStripe);
    sails.push(mainSail);

    const foreSail = markShadow(
      new THREE.Mesh(trackGeo(createCurvedSailGeo(2.95, isDerelict ? 1.5 : 2.35, 0.55, 0.86)), sailMat)
    );
    foreSail.position.set(0, 3.32, 2.38);
    if (isDerelict) foreSail.rotation.z = -0.18;
    sails.push(foreSail);

    if (!isDerelict) {
      const jib = markShadow(new THREE.Mesh(trackGeo(createCurvedJibGeo(2.6, 2.75, 0.36)), sailMat));
      jib.position.set(0, 3.1, 3.95);
      sails.push(jib);
      group.add(jib);

      const pennant = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 1.35, 3)), accentMat);
      pennant.rotation.z = -Math.PI / 2;
      pennant.position.set(0.65, 6.9, 0.05);
      pennants.push(pennant);
      group.add(pennant);

      addHelmWheel(0, 2.18, -1.35, 1.05);
      mountLivingCrew('brig');
      addLantern(0, 2.25, 3.65, 1.35);
      addLantern(-1.05, 2.55, -3.15, 1.25);
      addLantern(1.05, 2.55, -3.15, 1.25);
    } else {
      mountLivingCrew('derelict');
      addLantern(0, 2.45, -2.95, 1.2);
    }

    group.add(
      hull, keel, deck, trimBand, sternHouse, sternRoof,
      bowsprit, crate1, crate2, barrel,
      mainMast, foreMast, mainYard, foreYard, nest, mainSail, foreSail,
      createRiggingLine(new THREE.Vector3(-1.38, 1.02, 0.0), new THREE.Vector3(0, 6.4, 0.05), 0.025, ropeMat, trackGeo),
      createRiggingLine(new THREE.Vector3(1.38, 1.02, 0.0), new THREE.Vector3(0, 6.4, 0.05), 0.025, ropeMat, trackGeo),
      createRiggingLine(new THREE.Vector3(0, 1.85, 5.25), new THREE.Vector3(0, 5.3, 2.15), 0.022, ropeMat, trackGeo)
    );
  } else if (archetype === 'caravel') {
    const hull = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(1.62, 3.65, 1.02, 0.16)), hullMat));
    hull.position.y = 0.0;
    const keel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.42, 6.7)), hullDarkMat);
    keel.position.set(0, -0.1, 0.1);
    const deck = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(1.44, 3.38, 0.14, 0.03)), deckMat), false);
    deck.position.y = 1.05;
    const goldBand = new THREE.Mesh(trackGeo(createTaperedHullGeo(1.7, 3.7, 0.15, 0.02)), trimMat);
    goldBand.position.y = 0.96;

    // Tall dramatic pirate stern castle
    const castle = markShadow(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 1.75, 2.35)), hullMat));
    castle.position.set(0, 1.92, -2.3);
    const castleTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.85, 0.18, 2.52)), trimMat);
    castleTrim.position.set(0, 2.82, -2.3);
    [-0.78, 0, 0.78].forEach((wx) => {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.06)), windowGlowMat);
      win.position.set(wx, 2.08, -3.48);
      group.add(win);
    });

    // Side cannon ports
    const cannonGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.56, 8));
    cannonGeo.rotateZ(Math.PI / 2);
    [-1.4, 0, 1.4].forEach((cz) => {
      const cL = new THREE.Mesh(cannonGeo, ironMat);
      cL.position.set(-1.55, 0.72, cz);
      const cR = new THREE.Mesh(cannonGeo, ironMat);
      cR.position.set(1.55, 0.72, cz);
      group.add(cL, cR);
    });

    const bowsprit = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 3.0, 8)), mastMat));
    bowsprit.rotation.x = Math.PI * 0.42;
    bowsprit.position.set(0, 1.62, 4.75);

    const mainMast = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 7.1, 10)), mastMat));
    mainMast.position.set(0, 4.45, 0.05);
    const foreMast = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 8)), mastMat));
    foreMast.position.set(0, 3.6, 2.4);

    const mainYard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 4.7, 8)), mastMat);
    mainYard.rotation.z = Math.PI / 2;
    mainYard.position.set(0, 6.2, 0.28);
    const foreYard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 3.55, 8)), mastMat);
    foreYard.rotation.z = Math.PI / 2;
    foreYard.position.set(0, 4.9, 2.58);

    const nest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.4, 0.38, 10)), hullDarkMat);
    nest.position.set(0, 6.65, 0.05);

    // Dark curved sails with bold crimson pirate stripes (curved to parent surface — zero clipping)
    const mainSail = markShadow(new THREE.Mesh(trackGeo(createCurvedSailGeo(4.35, 3.6, 0.82, 0.86)), sailMat));
    mainSail.position.set(0, 4.45, 0.38);
    const stripeTop = new THREE.Mesh(
      trackGeo(createSailBandGeo(4.35, 3.6, 0.5, 0.82, 0.86, 0.015)),
      accentMat
    );
    stripeTop.position.set(0, 0.9, 0);
    const stripeBot = new THREE.Mesh(
      trackGeo(createSailBandGeo(4.35, 3.6, 0.5, 0.82, 0.86, 0.015)),
      accentMat
    );
    stripeBot.position.set(0, -0.9, 0);
    mainSail.add(stripeTop, stripeBot);
    sails.push(mainSail);

    const foreSail = markShadow(new THREE.Mesh(trackGeo(createCurvedSailGeo(3.2, 2.55, 0.62, 0.84)), sailMat));
    foreSail.position.set(0, 3.65, 2.66);
    sails.push(foreSail);

    const jib = markShadow(new THREE.Mesh(trackGeo(createCurvedJibGeo(2.85, 3.1, 0.4)), sailMat));
    jib.position.set(0, 3.4, 4.25);
    sails.push(jib);

    // Dramatic pirate masthead flag
    const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.68, 1.85)), accentMat);
    flag.position.set(0, 7.65, -0.82);
    pennants.push(flag);

    addHelmWheel(0, 2.86, -1.55, 1.1);
    mountLivingCrew('caravel');

    addLantern(-1.12, 3.18, -3.35, 1.35);
    addLantern(1.12, 3.18, -3.35, 1.35);
    addLantern(0, 2.45, 3.9, 1.3);

    group.add(
      hull, keel, deck, goldBand, castle, castleTrim,
      bowsprit, mainMast, foreMast, mainYard, foreYard, nest,
      mainSail, foreSail, jib, flag,
      createRiggingLine(new THREE.Vector3(-1.48, 1.12, 0.0), new THREE.Vector3(0, 7.25, 0.05), 0.028, ropeMat, trackGeo),
      createRiggingLine(new THREE.Vector3(1.48, 1.12, 0.0), new THREE.Vector3(0, 7.25, 0.05), 0.028, ropeMat, trackGeo),
      createRiggingLine(new THREE.Vector3(0, 1.98, 5.85), new THREE.Vector3(0, 5.85, 2.4), 0.024, ropeMat, trackGeo)
    );
  } else {
    // 'skiff' — coastal wooden fishing / harbor boat
    const hull = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(0.78, 1.85, 0.42, 0.06)), hullMat));
    hull.position.y = 0.02;
    const deck = markShadow(new THREE.Mesh(trackGeo(createTaperedHullGeo(0.68, 1.68, 0.07, 0.02)), deckMat), false);
    deck.position.y = 0.44;
    const trim = new THREE.Mesh(trackGeo(createTaperedHullGeo(0.84, 1.89, 0.07, 0.02)), trimMat);
    trim.position.y = 0.43;

    // Thwart benches & oars along rails
    [-0.7, 0.15].forEach((bz) => {
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.08, 0.34)), trimMat);
      bench.position.set(0, 0.52, bz);
      group.add(bench);
    });
    [-0.76, 0.76].forEach((ox) => {
      const oar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6)), mastMat);
      oar.rotation.x = Math.PI / 2;
      oar.position.set(ox, 0.54, -0.15);
      group.add(oar);
    });
    const basket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.19, 0.32, 8)), ropeMat);
    basket.position.set(0.32, 0.62, 0.95);

    const mast = markShadow(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 2.75, 8)), mastMat));
    mast.position.set(0, 1.78, 0.38);
    const jib = markShadow(new THREE.Mesh(trackGeo(createCurvedJibGeo(1.75, 2.0, 0.24)), sailMat));
    jib.position.set(0, 1.78, 0.98);
    sails.push(jib);

    const pennant = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.64, 3)), accentMat);
    pennant.rotation.z = -Math.PI / 2;
    pennant.position.set(0.28, 3.12, 0.38);
    pennants.push(pennant);

    mountLivingCrew('skiff');
    addLantern(0, 0.85, 1.72, 0.88);

    group.add(hull, deck, trim, basket, mast, jib, pennant);
  }

  const updateAnimation = (
    elapsed: number,
    reduced: boolean,
    wakeActive = false,
    cameraDistSq = 0
  ) => {
    if (bowFoam) {
      bowFoam.visible = wakeActive && !reduced;
      if (bowFoam.visible) {
        const pulse = 0.92 + Math.sin(elapsed * 6.5) * 0.1;
        bowFoam.scale.set(pulse, 1, pulse);
        (bowFoam.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(elapsed * 5.2) * 0.18;
      }
    }
    ferryCrewHandle?.update(elapsed, reduced);
    shipCrewHandle?.update(elapsed, reduced, cameraDistSq);
    if (reduced) return;

    for (let i = 0; i < sails.length; i++) {
      sails[i].scale.z = 1 + Math.sin(elapsed * 1.9 + i * 1.1) * 0.14;
    }
    for (let i = 0; i < pennants.length; i++) {
      pennants[i].rotation.y = Math.sin(elapsed * 4.8 + i * 1.6) * 0.22;
    }
    for (let i = 0; i < lanternMeshes.length; i++) {
      const s = 0.95 + Math.sin(elapsed * 3.1 + i) * 0.08;
      lanternMeshes[i].scale.setScalar(s);
    }
  };

  return {
    group,
    sails,
    pennants,
    crew,
    shipCrewCount: ferryCrewHandle
      ? ferryCrewHandle.simulation.members.length
      : crew.length,
    bowFoam,
    lanternMeshes,
    updateAnimation,
    dispose: () => {
      ferryCrewHandle?.dispose();
      shipCrewHandle?.dispose();
      if (ownsFerryPbr) {
        ferryPbr?.dispose();
      } else {
        releaseSharedShipPbr();
      }
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
