import * as THREE from 'three';
import {
  createShipCrewStates,
  stepShipCrew,
  type ShipCrewArchetype,
  type ShipCrewMemberState,
} from '../engine/shipCrewEngine.ts';
import type { FerryPbrTextureBundle } from './ferryPbrTextures.ts';

export interface ShipCrewRigEntry {
  readonly specId: string;
  readonly root: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly headGroup: THREE.Group;
  readonly leftEye: THREE.Mesh;
  readonly rightEye: THREE.Mesh;
  readonly leftEar: THREE.Mesh;
  readonly rightEar: THREE.Mesh;
  readonly leftArm: THREE.Group;
  readonly rightArm: THREE.Group;
  readonly tailPivot: THREE.Group;
  readonly fishingProp: THREE.Group;
  readonly rodPivot: THREE.Group;
  readonly bobber: THREE.Mesh;
  readonly mapProp: THREE.Group;
  readonly spyglassProp: THREE.Group;
  readonly mopProp: THREE.Group;
  readonly yarnProp: THREE.Mesh;
  readonly lanternProp: THREE.Group;
  readonly detailGroup: THREE.Group;
}

export interface ShipCrewGroupHandle {
  readonly group: THREE.Group;
  readonly states: ShipCrewMemberState[];
  readonly rigs: ShipCrewRigEntry[];
  readonly update: (elapsed: number, reducedMotion: boolean, cameraDistSq?: number) => void;
  readonly dispose: () => void;
}

const LOD_DETAIL_DIST_SQ = 78 * 78;

/**
 * Builds fully articulated storybook cat NPC crews for any ship archetype
 * (`brig`, `caravel`, `skiff`, `derelict`, non-cockpit `ferry`).
 * Zero per-frame allocations; full deterministic disposal.
 */
export function createShipCrewGroup(
  archetype: ShipCrewArchetype,
  pbr?: FerryPbrTextureBundle | null
): ShipCrewGroupHandle {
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

  const group = new THREE.Group();
  group.name = `ship-crew-${archetype}`;
  group.userData.isNpcCrew = true;

  const states = createShipCrewStates(archetype);
  const rigs: ShipCrewRigEntry[] = [];

  // Shared geometries across all crew members on this ship
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.16, 12));
  shadowGeo.rotateX(-Math.PI / 2);
  const torsoGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.14, 6, 12));
  const bellyGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 8));
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.06, 4, 8));
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.033, 0.08, 4, 8));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.125, 14, 12));
  const snoutGeo = trackGeo(new THREE.SphereGeometry(0.052, 8, 6));
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.017, 6, 6));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.02, 8, 8));
  const glintGeo = trackGeo(new THREE.SphereGeometry(0.007, 5, 5));
  const earGeo = trackGeo(new THREE.ConeGeometry(0.046, 0.095, 6));
  const tailGeo = trackGeo(new THREE.CapsuleGeometry(0.024, 0.18, 4, 8));
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.019, 6, 12));

  // Shared materials
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
  const glintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 }));
  const woodPropMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.78 }));
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.72 })
  );
  const mapPaperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pbr?.sailColor ? 0xfff8dc : 0xfef3c7,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const bobberRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    })
  );
  const mopHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.96 }));
  const yarnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.85 }));
  const lineMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75 })
  );

  for (let i = 0; i < states.length; i++) {
    const st = states[i];
    const spec = st.spec;

    const furMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.furHex, roughness: 0.76 }));
    const patchMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.patchHex, roughness: 0.78 })
    );
    const shirtMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.shirtHex, roughness: 0.68 })
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.56 })
    );
    const hatMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.hatHex, roughness: 0.62 }));

    const root = new THREE.Group();
    root.name = `npc-crew-${spec.id}`;
    root.userData.isNpc = true;
    root.userData.crewName = spec.name;
    root.userData.crewRole = spec.role;
    root.position.set(st.x, st.y, st.z);
    root.rotation.y = st.yaw;
    root.scale.setScalar(spec.scale);

    // Grounded contact shadow on deck
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = 0.008;
    root.add(shadow);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Legs (grounded cleanly at y = 0)
    const legL = new THREE.Mesh(legGeo, furMat);
    legL.position.set(-0.055, 0.06, 0);
    const legR = new THREE.Mesh(legGeo, furMat);
    legR.position.set(0.055, 0.06, 0);
    bodyPivot.add(legL, legR);

    // Shirt torso + belly patch
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 0.22;
    torso.castShadow = true;
    const belly = new THREE.Mesh(bellyGeo, patchMat);
    belly.position.set(0, 0.21, 0.055);
    belly.scale.set(0.75, 0.85, 0.55);
    const collar = new THREE.Mesh(collarGeo, accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.34;
    bodyPivot.add(torso, belly, collar);

    // Articulated arms
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.125, 0.29, 0);
    const laMesh = new THREE.Mesh(armGeo, shirtMat);
    laMesh.position.y = -0.055;
    leftArm.add(laMesh);
    bodyPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.125, 0.29, 0);
    const raMesh = new THREE.Mesh(armGeo, shirtMat);
    raMesh.position.y = -0.055;
    rightArm.add(raMesh);
    bodyPivot.add(rightArm);

    // Wagging curved tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.14, -0.095);
    const tailMesh = new THREE.Mesh(tailGeo, patchMat);
    tailMesh.position.set(0, 0.09, -0.06);
    tailMesh.rotation.x = -0.62;
    tailPivot.add(tailMesh);
    bodyPivot.add(tailPivot);

    // Head, ears, snout, nose, blinking eyes + glints
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.44, 0.01);
    const headMesh = new THREE.Mesh(headGeo, furMat);
    headMesh.castShadow = true;
    const snout = new THREE.Mesh(snoutGeo, patchMat);
    snout.position.set(0, -0.03, 0.1);
    snout.scale.set(1.2, 0.78, 0.75);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, -0.015, 0.135);

    const leftEar = new THREE.Mesh(earGeo, furMat);
    leftEar.position.set(-0.082, 0.1, 0);
    leftEar.rotation.z = 0.24;
    const rightEar = new THREE.Mesh(earGeo, patchMat);
    rightEar.position.set(0.082, 0.1, 0);
    rightEar.rotation.z = -0.24;

    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.045, 0.015, 0.112);
    const lGlint = new THREE.Mesh(glintGeo, glintMat);
    lGlint.position.set(0.007, 0.007, 0.015);
    leftEye.add(lGlint);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.045, 0.015, 0.112);
    const rGlint = new THREE.Mesh(glintGeo, glintMat);
    rGlint.position.set(0.007, 0.007, 0.015);
    rightEye.add(rGlint);

    headGroup.add(headMesh, snout, nose, leftEar, rightEar, leftEye, rightEye);

    // Distinct nautical hat per character
    if (spec.hatStyle === 'captain') {
      const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.025, 12)), hatMat);
      brim.position.y = 0.11;
      const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.125, 0.08, 12)), hatMat);
      crown.position.y = 0.155;
      const badge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.032, 0.02)), brassMat);
      badge.position.set(0, 0.15, 0.115);
      headGroup.add(brim, crown, badge);
    } else if (spec.hatStyle === 'tricorne') {
      const hat = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.185, 0.11, 3)), hatMat);
      hat.position.y = 0.13;
      hat.rotation.y = Math.PI;
      const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.012, 5, 12)), brassMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.095;
      headGroup.add(hat, trim);
    } else if (spec.hatStyle === 'bandana') {
      const wrap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)), hatMat);
      wrap.position.y = 0.02;
      const knot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.035, 0.08, 5)), hatMat);
      knot.position.set(-0.08, 0.04, -0.11);
      knot.rotation.x = -0.8;
      headGroup.add(wrap, knot);
    } else if (spec.hatStyle === 'sunhat') {
      const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.21, 0.02, 14)), hatMat);
      brim.position.y = 0.105;
      const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), hatMat);
      dome.position.y = 0.11;
      const ribbon = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.108, 0.012, 5, 14)), accentMat);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.y = 0.118;
      headGroup.add(brim, dome, ribbon);
    } else if (spec.hatStyle === 'castaway') {
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.12, 7)), hatMat);
      cap.position.set(0.02, 0.14, 0);
      cap.rotation.z = -0.18;
      headGroup.add(cap);
    } else {
      // 'sailor'
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.098, 0.086, 0.055, 12)), hatMat);
      cap.position.y = 0.125;
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.011, 5, 12)), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.102;
      headGroup.add(cap, band);
    }

    bodyPivot.add(headGroup);

    // Detail props group (toggled cleanly by distance LOD)
    const detailGroup = new THREE.Group();
    root.add(detailGroup);

    // Fishing rod + bobber over rail
    const fishingProp = new THREE.Group();
    const rodPivot = new THREE.Group();
    rodPivot.position.set(0.06, 0.25, 0.08);
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.014, 0.85, 5)), woodPropMat);
    rod.position.set(0, 0.18, 0.34);
    rod.rotation.x = 1.05;
    const fLine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.56, 4)), lineMat);
    fLine.position.set(0, -0.05, 0.68);
    const bobber = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 6, 6)), bobberRedMat);
    bobber.position.set(0, -0.34, 0.68);
    rodPivot.add(rod, fLine, bobber);
    fishingProp.add(rodPivot);
    fishingProp.visible = false;
    detailGroup.add(fishingProp);

    // Parchment nautical chart
    const mapProp = new THREE.Group();
    const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.24, 0.16)), mapPaperMat);
    sheet.position.set(0, 0.27, 0.2);
    sheet.rotation.x = -0.68;
    const rollL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.17, 6)), woodPropMat);
    rollL.position.set(-0.12, 0.27, 0.2);
    rollL.rotation.x = Math.PI / 2 - 0.68;
    const rollR = rollL.clone();
    rollR.position.x = 0.12;
    mapProp.add(sheet, rollL, rollR);
    mapProp.visible = false;
    detailGroup.add(mapProp);

    // Brass spyglass
    const spyglassProp = new THREE.Group();
    const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.025, 0.26, 7)), brassMat);
    tube.rotation.x = Math.PI / 2 - 0.15;
    tube.position.set(0.045, 0.44, 0.22);
    spyglassProp.add(tube);
    spyglassProp.visible = false;
    detailGroup.add(spyglassProp);

    // Wooden swab / mop
    const mopProp = new THREE.Group();
    const mopStick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.012, 0.56, 5)), woodPropMat);
    mopStick.position.set(0.02, 0.22, 0.2);
    mopStick.rotation.x = 0.65;
    const mopHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 7, 6)), mopHeadMat);
    mopHead.scale.set(1.3, 0.55, 0.9);
    mopHead.position.set(0.02, 0.03, 0.34);
    mopProp.add(mopStick, mopHead);
    mopProp.visible = false;
    detailGroup.add(mopProp);

    // Tethered deck yarn ball
    const yarnProp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 8, 8)), yarnMat);
    yarnProp.position.set(0.04, 0.052, 0.26);
    yarnProp.visible = false;
    detailGroup.add(yarnProp);

    // Glowing brass signal lantern
    const lanternProp = new THREE.Group();
    lanternProp.position.set(0.14, 0.39, 0.16);
    const lCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.042, 0.036, 6)), brassMat);
    lCap.position.y = 0.045;
    const lGlow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.028, 0.068, 6)), lanternGlowMat);
    lanternProp.add(lGlow, lCap);
    lanternProp.visible = false;
    detailGroup.add(lanternProp);

    group.add(root);
    rigs.push({
      specId: spec.id,
      root,
      bodyPivot,
      headGroup,
      leftEye,
      rightEye,
      leftEar,
      rightEar,
      leftArm,
      rightArm,
      tailPivot,
      fishingProp,
      rodPivot,
      bobber,
      mapProp,
      spyglassProp,
      mopProp,
      yarnProp,
      lanternProp,
      detailGroup,
    });
  }

  let lastElapsed = 0;

  const update = (elapsed: number, reducedMotion: boolean, cameraDistSq = 0) => {
    const dt = lastElapsed === 0 ? 1 / 60 : Math.min(0.1, Math.max(0, elapsed - lastElapsed));
    lastElapsed = elapsed;

    const highDetail = cameraDistSq <= LOD_DETAIL_DIST_SQ;
    stepShipCrew(states, dt, elapsed, reducedMotion);

    for (let i = 0; i < rigs.length; i++) {
      const r = rigs[i];
      const st = states[i];

      r.root.position.set(st.x, st.y, st.z);
      r.root.rotation.y = st.yaw;
      r.bodyPivot.position.y = st.stepBob;
      r.bodyPivot.rotation.set(st.bodyPitch, 0, st.bodyRoll);
      r.headGroup.rotation.set(st.headPitch, st.headYaw, 0);
      r.leftArm.rotation.set(st.leftArmX, 0, st.leftArmZ);
      r.rightArm.rotation.set(st.rightArmX, 0, st.rightArmZ);
      r.tailPivot.rotation.y = st.tailWag;
      r.leftEar.rotation.z = 0.24 + st.earTwist;
      r.rightEar.rotation.z = -0.24 - st.earTwist;
      r.leftEye.scale.y = st.eyeOpen;
      r.rightEye.scale.y = st.eyeOpen;

      r.detailGroup.visible = highDetail;
      if (!highDetail) continue;

      r.fishingProp.visible = st.rodVisible;
      if (st.rodVisible) {
        r.rodPivot.rotation.x = st.rodDip;
        r.bobber.position.y = -0.34 + (reducedMotion ? 0 : Math.sin(elapsed * 3.8 + st.bobPhase) * 0.04);
      }
      r.mapProp.visible = st.mapVisible;
      r.spyglassProp.visible = st.spyglassVisible;
      r.mopProp.visible = st.mopVisible;
      if (st.mopVisible) {
        r.mopProp.rotation.z = reducedMotion ? 0 : Math.sin(st.actionTime * 3.1 + st.bobPhase) * 0.28;
      }
      r.yarnProp.visible = st.yarnVisible;
      if (st.yarnVisible) {
        r.yarnProp.position.x = 0.04 + st.yarnOffset;
      }
      r.lanternProp.visible = st.lanternVisible;
      if (st.lanternVisible) {
        r.lanternProp.rotation.z = st.lanternSwing;
      }
    }
  };

  // Run one initial pose snap so static frames immediately show grounded role poses
  update(0, false, 0);

  return {
    group,
    states,
    rigs,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
