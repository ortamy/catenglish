import * as THREE from 'three';
import { createCatMaterialLibrary, type CatMaterialLibrary } from './catMaterials';
import { buildCatRig, type CatRig } from './catModel';
import {
  CAT_CHEST_COIN_COUNT,
  buildCoinBurstSpecs,
  evaluateCatChestPose,
  evaluateCoinBurstPosition,
  type CoinBurstSpec,
} from './catChestCelebrationMath';

export interface CatChestCoinEntry {
  mesh: THREE.Object3D;
  spec: CoinBurstSpec;
}

export interface CatChestRig {
  root: THREE.Group;
  lidGroup: THREE.Group;
  coinsRoot: THREE.Group;
  coins: CatChestCoinEntry[];
  glowMaterial: THREE.MeshStandardMaterial;
  goldTrimMaterial: THREE.MeshStandardMaterial;
}

export interface BuiltCatChestCelebrationScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  catRig: CatRig;
  chest: CatChestRig;
  update: (elapsedSec: number, reducedMotion?: boolean) => void;
  resize: (aspect: number) => void;
  dispose: () => void;
}

function trackGeometry<T extends THREE.BufferGeometry>(
  geometries: THREE.BufferGeometry[],
  geo: T
): T {
  geometries.push(geo);
  return geo;
}

function trackMaterial<T extends THREE.Material>(
  materials: THREE.Material[],
  mat: T
): T {
  materials.push(mat);
  return mat;
}

function buildTreasureChest(
  materials: THREE.Material[],
  geometries: THREE.BufferGeometry[]
): CatChestRig {
  const root = new THREE.Group();
  root.name = 'InviteTreasureChest';

  const woodMat = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0x9a5b2c,
      roughness: 0.58,
      metalness: 0.05,
    })
  );
  const woodDarkMat = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0x6b3a1d,
      roughness: 0.66,
      metalness: 0.04,
    })
  );
  const goldTrimMaterial = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.26,
      metalness: 0.78,
      emissive: 0x92400e,
      emissiveIntensity: 0.22,
    })
  );
  const innerMat = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0x3b2412,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const glowMaterial = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.1,
    })
  );
  const pawMat = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      roughness: 0.48,
      metalness: 0.02,
    })
  );
  const coinMat = trackMaterial(
    materials,
    new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      roughness: 0.24,
      metalness: 0.82,
      emissive: 0x92400e,
      emissiveIntensity: 0.3,
    })
  );

  // Base chest body, slightly wider than tall for a chunky toy silhouette.
  const baseGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.62, 0.33, 0.42));
  const baseMesh = new THREE.Mesh(baseGeo, woodMat);
  root.add(baseMesh);

  // Horizontal dark wood slats for readable plank detail at small sizes.
  const slatGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.632, 0.025, 0.43));
  [-0.09, 0.045, 0.13].forEach((y) => {
    const slat = new THREE.Mesh(slatGeo, woodDarkMat);
    slat.position.y = y;
    root.add(slat);
  });

  // Vertical gold corner brackets.
  const cornerGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.055, 0.355, 0.445));
  [-0.305, 0.305].forEach((x) => {
    const corner = new THREE.Mesh(cornerGeo, goldTrimMaterial);
    corner.position.set(x, 0, 0);
    root.add(corner);
  });

  // Front gold band + lock plate.
  const frontBandGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.64, 0.05, 0.025));
  const frontBandTop = new THREE.Mesh(frontBandGeo, goldTrimMaterial);
  frontBandTop.position.set(0, 0.135, 0.218);
  const frontBandBottom = new THREE.Mesh(frontBandGeo, goldTrimMaterial);
  frontBandBottom.position.set(0, -0.135, 0.218);
  root.add(frontBandTop, frontBandBottom);

  const lockGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.11, 0.13, 0.04));
  const lockMesh = new THREE.Mesh(lockGeo, goldTrimMaterial);
  lockMesh.position.set(0, 0.025, 0.228);
  root.add(lockMesh);
  const keyholeGeo = trackGeometry(geometries, new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10));
  const keyhole = new THREE.Mesh(keyholeGeo, woodDarkMat);
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.set(0, 0.03, 0.252);
  root.add(keyhole);

  // Dark open cavity top so the interior reads once the lid lifts.
  const cavityGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.54, 0.022, 0.34));
  const cavity = new THREE.Mesh(cavityGeo, innerMat);
  cavity.position.y = 0.168;
  root.add(cavity);

  // Warm glow pool inside the chest (intensity pulsed by lid opening).
  const glowGeo = trackGeometry(geometries, new THREE.PlaneGeometry(0.46, 0.27));
  const glowMesh = new THREE.Mesh(glowGeo, glowMaterial);
  glowMesh.rotation.x = -Math.PI / 2;
  glowMesh.position.y = 0.182;
  root.add(glowMesh);

  // A few coins resting inside the open chest.
  const restingCoinGeo = trackGeometry(geometries, new THREE.CylinderGeometry(0.062, 0.062, 0.022, 14));
  const restingCoins: Array<[number, number, number, number]> = [
    [-0.15, 0.19, 0.02, 0.3],
    [0.06, 0.195, -0.04, -0.4],
    [0.17, 0.19, 0.06, 0.8],
    [-0.04, 0.205, 0.08, 1.2],
    [-0.1, 0.2, -0.08, -0.9],
  ];
  restingCoins.forEach(([x, y, z, ry]) => {
    const coin = new THREE.Mesh(restingCoinGeo, coinMat);
    coin.position.set(x, y, z);
    coin.rotation.set(0.18, ry, 0.12);
    root.add(coin);
  });

  // Hinged lid at the back top edge.
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.165, -0.21);
  root.add(lidGroup);

  const lidGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.65, 0.13, 0.44));
  const lidMesh = new THREE.Mesh(lidGeo, woodMat);
  lidMesh.position.set(0, 0.06, 0.21);
  lidGroup.add(lidMesh);

  const lidSlatGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.662, 0.026, 0.452));
  const lidSlat = new THREE.Mesh(lidSlatGeo, woodDarkMat);
  lidSlat.position.set(0, 0.085, 0.21);
  lidGroup.add(lidSlat);

  const lidBandGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.058, 0.145, 0.448));
  [-0.3, 0.3].forEach((x) => {
    const band = new THREE.Mesh(lidBandGeo, goldTrimMaterial);
    band.position.set(x, 0.058, 0.21);
    lidGroup.add(band);
  });

  const lidFrontBandGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.67, 0.035, 0.03));
  const lidFrontBand = new THREE.Mesh(lidFrontBandGeo, goldTrimMaterial);
  lidFrontBand.position.set(0, -0.008, 0.425);
  lidGroup.add(lidFrontBand);

  // Clasp tab hanging from the lid front.
  const claspGeo = trackGeometry(geometries, new THREE.BoxGeometry(0.085, 0.07, 0.035));
  const clasp = new THREE.Mesh(claspGeo, goldTrimMaterial);
  clasp.position.set(0, -0.03, 0.425);
  lidGroup.add(clasp);

  // Stylized cream paws gripping the chest sides (so it reads as held in paws).
  const pawGeo = trackGeometry(geometries, new THREE.SphereGeometry(0.085, 14, 12));
  [-0.33, 0.33].forEach((x) => {
    const paw = new THREE.Mesh(pawGeo, pawMat);
    paw.position.set(x, 0.01, 0.07);
    paw.scale.set(0.78, 0.92, 1.05);
    root.add(paw);
  });

  // Burst coins live on their own group so they can hide when idle.
  const coinsRoot = new THREE.Group();
  coinsRoot.name = 'InviteCoinBurst';
  root.add(coinsRoot);

  const burstCoinGeo = trackGeometry(geometries, new THREE.CylinderGeometry(0.066, 0.066, 0.024, 16));
  const burstCoinRimGeo = trackGeometry(geometries, new THREE.TorusGeometry(0.062, 0.012, 8, 16));
  const specs = buildCoinBurstSpecs(CAT_CHEST_COIN_COUNT);
  const coins: CatChestCoinEntry[] = [];
  for (const spec of specs) {
    const coinGroup = new THREE.Group();
    const face = new THREE.Mesh(burstCoinGeo, coinMat);
    face.rotation.x = 0;
    const rim = new THREE.Mesh(burstCoinRimGeo, goldTrimMaterial);
    rim.rotation.x = Math.PI / 2;
    coinGroup.add(face, rim);
    coinGroup.visible = false;
    coinsRoot.add(coinGroup);
    coins.push({ mesh: coinGroup, spec });
  }

  return { root, lidGroup, coinsRoot, coins, glowMaterial, goldTrimMaterial };
}

/**
 * Builds the complete 3D scene: canonical Catenglish cat rig holding a
 * hinged treasure chest, plus a pooled burst of 18 gold coins.
 */
export function createCatChestCelebrationScene(
  maxAnisotropy = 1
): BuiltCatChestCelebrationScene {
  const scene = new THREE.Scene();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const camera = new THREE.PerspectiveCamera(27, 1.25, 0.1, 30);
  camera.position.set(0, 1.2, 5.45);
  camera.lookAt(0, 1.12, 0);

  const hemi = new THREE.HemisphereLight(0xfff7e8, 0x64748b, 1.25);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3dc, 2.15);
  key.position.set(3.2, 5.2, 4.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfe8ff, 0.75);
  fill.position.set(-3.4, 2.4, 3.1);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0x6ee7b7, 0.95);
  rim.position.set(-2.2, 3.4, -3.4);
  scene.add(rim);

  const catMats: CatMaterialLibrary = createCatMaterialLibrary(maxAnisotropy);
  const catRig = buildCatRig(catMats, 'primary');
  catRig.applyAppearance({ persona: 'classic', equippedOutfits: [] });
  catRig.highlightRing.visible = false;
  catRig.root.name = 'InviteCelebrationCat';
  scene.add(catRig.root);

  const chest = buildTreasureChest(materials, geometries);
  // Attach chest to bodyPivot so bouncing moves cat + chest together.
  catRig.bodyPivot.add(chest.root);
  // Burst coins also live inside bodyPivot so carry bounces apply consistently.
  catRig.bodyPivot.remove(chest.coinsRoot);

  // Soft ground contact shadow.
  const shadowMat = trackMaterial(
    materials,
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    })
  );
  const shadowGeo = trackGeometry(geometries, new THREE.CircleGeometry(0.62, 24));
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.006, 0.08);
  shadow.scale.set(1.05, 0.75, 1);
  scene.add(shadow);

  const leftEarBaseZ = catRig.leftEar.rotation.z;
  const rightEarBaseZ = catRig.rightEar.rotation.z;

  // Burst coin meshes need to be children of bodyPivot but positioned from
  // their spec independently of the chest group's own transform.
  const coinEntries: CatChestCoinEntry[] = chest.coins.map((entry) => {
    catRig.bodyPivot.add(entry.mesh);
    return entry;
  });
  chest.coinsRoot.visible = false;

  const update = (elapsedSec: number, reducedMotion = false) => {
    const pose = evaluateCatChestPose(elapsedSec, reducedMotion);

    catRig.bodyPivot.position.y = pose.bodyBounceY;
    catRig.bodyPivot.rotation.x = pose.bodyLeanX;
    catRig.bodyPivot.rotation.z = pose.bodyLeanZ;

    catRig.headGroup.rotation.set(pose.headTiltX, pose.headTurnY, pose.headTiltZ);
    catRig.leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
    catRig.rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
    catRig.leftArm.scale.y = pose.armScaleY;
    catRig.rightArm.scale.y = pose.armScaleY;
    catRig.tailPivot.rotation.y = pose.tailSwayY;
    catRig.leftEar.rotation.z = leftEarBaseZ + pose.earWiggleZ;
    catRig.rightEar.rotation.z = rightEarBaseZ - pose.earWiggleZ;
    catRig.leftEye.scale.y = 1 - pose.eyeSquint;
    catRig.rightEye.scale.y = 1 - pose.eyeSquint;

    chest.root.position.set(0, pose.chestOffsetY, pose.chestOffsetZ);
    chest.root.rotation.set(pose.chestTiltX, 0, pose.chestTiltZ);
    chest.lidGroup.rotation.x = -pose.lidOpen * 1.78;
    chest.glowMaterial.emissiveIntensity =
      pose.lidOpen > 0.02 ? 0.4 + pose.lidOpen * 1.25 + pose.joy * 0.35 : 0.18;

    for (const entry of coinEntries) {
      const pos = evaluateCoinBurstPosition(
        entry.spec,
        pose.coinsVisible ? pose.coinBurstSeconds : 0,
        reducedMotion
      );
      const active = pose.coinsVisible && pos.visible;
      entry.mesh.visible = active;
      if (active) {
        entry.mesh.position.set(pos.x, pos.y, pos.z);
        entry.mesh.rotation.set(pos.rotX, pos.rotY, pos.rotZ);
        entry.mesh.scale.setScalar(pos.scale);
      }
    }
  };

  const resize = (aspect: number) => {
    const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 1.25;
    camera.aspect = safeAspect;
    const narrow = safeAspect < 0.95;
    const medium = safeAspect < 1.2;
    camera.position.set(0, narrow ? 1.18 : 1.2, narrow ? 6.55 : medium ? 5.9 : 5.35);
    camera.lookAt(0, narrow ? 1.12 : 1.12, 0);
    camera.updateProjectionMatrix();
  };

  const dispose = () => {
    catRig.dispose();
    catMats.dispose();
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    scene.environment = null;
    scene.clear();
  };

  // Initialize static pose so the first paint is never an unposed rig.
  update(0, true);

  return { scene, camera, catRig, chest, update, resize, dispose };
}
