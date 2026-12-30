import * as THREE from 'three';
import {
  createFerryCrewJointPose,
  createFerryCrewSimulation,
  evaluateFerryCrewPose,
  FERRY_CREW_SPECS,
  FERRY_YARN_TETHER_ANCHOR,
  stepFerryCrewSimulation,
  type FerryCrewMemberSpec,
  type FerryCrewSimulation,
} from '../engine/ferryCrewEngine.ts';
import type { FerryPbrTextureBundle } from './ferryPbrTextures.ts';

interface CrewRigVisual {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tailPivot: THREE.Group;
  rodPivot: THREE.Group | null;
  bobberMesh: THREE.Mesh | null;
  mapGroup: THREE.Group | null;
  yarnAnchorGroup: THREE.Group | null;
  yarnBall: THREE.Mesh | null;
  spec: FerryCrewMemberSpec;
}

export interface FerryCrewHandle {
  group: THREE.Group;
  simulation: FerryCrewSimulation;
  update: (elapsed: number, reduced: boolean) => void;
  dispose: () => void;
}

/**
 * Builds the living non-player cat crew aboard the Lighthouse Port ferry in
 * CatEnglish's canonical rounded-storybook style (distinct captain/sailor hats,
 * expressive ears/eyes/tail, walking paws, fishing rod + dipping bobber,
 * parchment chart map, safe deck-tethered yarn ball).
 */
export function createFerryCrewGroup(pbr: FerryPbrTextureBundle): FerryCrewHandle {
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

  // Shared low-overhead geometries & materials reused across all crew cats
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.72, 10));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.42, 12, 10));
  const snoutGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 6));
  const earGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.28, 6));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 6));
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.28, 4, 6));
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.12, 0.2, 4, 6));
  const tailGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 0.62, 7));
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.045, 6, 6));
  const scarfGeo = trackGeo(new THREE.TorusGeometry(0.34, 0.07, 6, 12));

  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28 }));
  const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.42 }));
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.72 }));
  const lineMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }));
  const bobberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
  const yarnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.88 }));
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.34, metalness: 0.72 })
  );
  const darkCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62, metalness: 0.08 })
  );
  const creamCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 })
  );
  const mapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pbr.mapColor,
      roughness: 0.82,
      side: THREE.DoubleSide,
    })
  );
  const scrollMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.82 }));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x1c1917,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.46, 12));
  shadowGeo.rotateX(-Math.PI / 2);

  const group = new THREE.Group();
  group.name = 'ferry-living-crew';

  const simulation = createFerryCrewSimulation(FERRY_CREW_SPECS);
  const poseScratch = createFerryCrewJointPose();
  const visuals: CrewRigVisual[] = [];

  for (let i = 0; i < FERRY_CREW_SPECS.length; i++) {
    const spec = FERRY_CREW_SPECS[i];
    const furMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.furHex, roughness: 0.78 })
    );
    const accentFurMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.accentFurHex, roughness: 0.78 })
    );
    const shirtMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.shirtHex, roughness: 0.72 })
    );
    const scarfMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.scarfHex, roughness: 0.66 })
    );

    const root = new THREE.Group();
    root.name = `ferry-npc-${spec.id}`;
    root.userData.isNpc = true;
    root.userData.npcId = spec.id;
    root.scale.setScalar(spec.scale);

    // Subtle deck contact shadow (prevents floating read without extra shadow maps)
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.015;
    root.add(contactShadow);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const torso = new THREE.Mesh(bodyGeo, shirtMat);
    torso.position.y = 0.62;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const scarf = new THREE.Mesh(scarfGeo, scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.96;
    bodyPivot.add(scarf);

    // Head + ears + snout + expressive eyes
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.04);
    const skull = new THREE.Mesh(headGeo, furMat);
    skull.scale.set(1.08, 0.94, 0.98);
    skull.castShadow = true;
    const snout = new THREE.Mesh(snoutGeo, accentFurMat);
    snout.position.set(0, -0.08, 0.34);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, -0.03, 0.48);

    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.16, 0.06, 0.35);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.16, 0.06, 0.35);

    const leftEar = new THREE.Group();
    leftEar.position.set(-0.26, 0.32, 0.0);
    const earMeshL = new THREE.Mesh(earGeo, furMat);
    earMeshL.position.y = 0.1;
    leftEar.rotation.z = 0.28;
    leftEar.add(earMeshL);

    const rightEar = new THREE.Group();
    rightEar.position.set(0.26, 0.32, 0.0);
    const earMeshR = new THREE.Mesh(earGeo, furMat);
    earMeshR.position.y = 0.1;
    rightEar.rotation.z = -0.28;
    rightEar.add(earMeshR);

    headGroup.add(skull, snout, nose, leftEye, rightEye, leftEar, rightEar);

    // Role-distinct sailor / captain headgear
    if (spec.hatStyle === 'captain') {
      const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 12)), darkCapMat);
      brim.position.set(0, 0.36, 0.05);
      const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.05, 0.26)), darkCapMat);
      visor.position.set(0, 0.34, 0.34);
      const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.32, 0.22, 12)), creamCapMat);
      crown.position.set(0, 0.48, 0.0);
      const badge = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 6)), brassMat);
      badge.position.set(0, 0.46, 0.34);
      headGroup.add(brim, visor, crown, badge);
    } else if (spec.hatStyle === 'bandana') {
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.4, 0.075, 6, 14)), scarfMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.24;
      const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 7, 6)), scarfMat);
      knot.position.set(0.14, 0.22, -0.38);
      headGroup.add(band, knot);
    } else {
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.34, 0.19, 12)), creamCapMat);
      cap.position.y = 0.38;
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.31, 0.04, 6, 12)), shirtMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.32;
      headGroup.add(cap, band);
    }

    bodyPivot.add(headGroup);

    // Arms & legs anchored at shoulder/hip pivots for crisp walk/action swings
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.42, 0.88, 0.04);
    const armMeshL = new THREE.Mesh(armGeo, shirtMat);
    armMeshL.position.y = -0.18;
    const pawMeshL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 7, 6)), accentFurMat);
    pawMeshL.position.y = -0.38;
    leftArm.add(armMeshL, pawMeshL);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.42, 0.88, 0.04);
    const armMeshR = new THREE.Mesh(armGeo, shirtMat);
    armMeshR.position.y = -0.18;
    const pawMeshR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 7, 6)), accentFurMat);
    pawMeshR.position.y = -0.38;
    rightArm.add(armMeshR, pawMeshR);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.2, 0.34, 0);
    const legMeshL = new THREE.Mesh(legGeo, furMat);
    legMeshL.position.y = -0.16;
    leftLeg.add(legMeshL);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.2, 0.34, 0);
    const legMeshR = new THREE.Mesh(legGeo, furMat);
    legMeshR.position.y = -0.16;
    rightLeg.add(legMeshR);

    // Tail pivot
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.42, -0.34);
    const tailMesh = new THREE.Mesh(tailGeo, furMat);
    tailMesh.rotation.x = -0.78;
    tailMesh.position.set(0, 0.24, -0.18);
    tailPivot.add(tailMesh);

    bodyPivot.add(leftArm, rightArm, leftLeg, rightLeg, tailPivot);

    // Action props attached conditionally per role
    let rodPivot: THREE.Group | null = null;
    let bobberMesh: THREE.Mesh | null = null;
    if (spec.role === 'mate') {
      rodPivot = new THREE.Group();
      rodPivot.position.set(0.16, 0.68, 0.32);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.048, 2.35, 6)), bambooMat);
      pole.rotation.x = 1.05;
      pole.position.set(0, 0.56, 1.0);
      const line = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 1.85, 4)), lineMat);
      line.position.set(0, 0.14, 2.02);
      bobberMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 8, 6)), bobberMat);
      bobberMesh.position.set(0, -0.78, 2.02);
      rodPivot.add(pole, line, bobberMesh);
      rodPivot.visible = false;
      bodyPivot.add(rodPivot);
    }

    let mapGroup: THREE.Group | null = null;
    if (spec.role === 'captain' || spec.role === 'deckhand') {
      mapGroup = new THREE.Group();
      mapGroup.position.set(0, 0.86, 0.58);
      mapGroup.rotation.x = -0.58;
      const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.72, 0.5)), mapMat);
      const rollL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.54, 7)), scrollMat);
      rollL.position.x = -0.36;
      const rollR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.54, 7)), scrollMat);
      rollR.position.x = 0.36;
      mapGroup.add(sheet, rollL, rollR);
      mapGroup.visible = false;
      bodyPivot.add(mapGroup);
    }

    let yarnAnchorGroup: THREE.Group | null = null;
    let yarnBall: THREE.Mesh | null = null;
    if (spec.role === 'deckhand') {
      yarnAnchorGroup = new THREE.Group();
      yarnAnchorGroup.name = 'ferry-deck-yarn-tether';
      yarnAnchorGroup.position.set(
        FERRY_YARN_TETHER_ANCHOR.x,
        FERRY_YARN_TETHER_ANCHOR.y,
        FERRY_YARN_TETHER_ANCHOR.z
      );
      const tetherPost = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.07, 6)),
        brassMat
      );
      tetherPost.position.y = -0.02;
      yarnBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), yarnMat);
      const stripeRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.066, 0.012, 5, 12)),
        creamCapMat
      );
      stripeRing.rotation.x = Math.PI * 0.35;
      yarnBall.add(stripeRing);
      yarnAnchorGroup.add(tetherPost, yarnBall);
      group.add(yarnAnchorGroup);
    }

    group.add(root);
    visuals.push({
      root,
      bodyPivot,
      headGroup,
      leftEar,
      rightEar,
      leftEye,
      rightEye,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      tailPivot,
      rodPivot,
      bobberMesh,
      mapGroup,
      yarnAnchorGroup,
      yarnBall,
      spec,
    });
  }

  const update = (elapsed: number, reduced: boolean) => {
    stepFerryCrewSimulation(simulation, elapsed, reduced, FERRY_CREW_SPECS);

    for (let i = 0; i < visuals.length; i++) {
      const v = visuals[i];
      const m = simulation.members[i];
      const pose = evaluateFerryCrewPose(m, elapsed, v.spec.phase, reduced, poseScratch);

      v.root.position.set(m.x, m.y, m.z);
      v.root.rotation.y = m.yaw;

      v.bodyPivot.position.y = pose.bodyOffsetY;
      v.bodyPivot.rotation.x = pose.bodyTiltX;
      v.headGroup.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);
      v.leftEye.scale.y = pose.eyeScaleY;
      v.rightEye.scale.y = pose.eyeScaleY;
      v.leftEar.rotation.z = 0.28 + pose.earDroopZ;
      v.rightEar.rotation.z = -0.28 - pose.earDroopZ;
      v.leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
      v.rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
      v.leftLeg.rotation.x = pose.leftLegX;
      v.rightLeg.rotation.x = pose.rightLegX;
      v.tailPivot.rotation.set(pose.tailRotX, pose.tailRotY, 0);

      if (v.rodPivot) {
        v.rodPivot.visible = pose.showRod;
        if (pose.showRod) {
          v.rodPivot.rotation.x = pose.rodDipX;
          if (v.bobberMesh) v.bobberMesh.position.y = -0.78 + pose.bobberOffsetY;
        }
      }
      if (v.mapGroup) {
        v.mapGroup.visible = pose.showMap;
      }
      if (v.yarnBall) {
        v.yarnBall.position.set(pose.yarnShiftX, pose.yarnHopY, 0);
        v.yarnBall.rotation.x = pose.yarnRollX;
      }
    }
  };

  // Run one initial pose evaluation so frame 0 starts grounded & clean
  update(0, true);

  return {
    group,
    simulation,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
