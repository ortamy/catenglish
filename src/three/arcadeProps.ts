import * as THREE from 'three';
import { ArcadePropKind } from '../engine/arcadeSpatialEngine';
import { CatMaterialLibrary } from './catMaterials';

export interface ArcadePropInstance {
  uid: string;
  kind: ArcadePropKind;
  root: THREE.Group;
  selectionRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  setSelected: (selected: boolean) => void;
  dispose: () => void;
}

export function buildArcadePropInstance(
  uid: string,
  kind: ArcadePropKind,
  mats: CatMaterialLibrary
): ArcadePropInstance {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `ArcadeProp_${kind}_${uid}`;
  root.userData.arcadeUid = uid;
  root.userData.arcadeKind = kind;

  // Selection ring grounded slightly above y = 0
  const ringRadius =
    kind === 'wooden-table' || kind === 'tunnel-arch'
      ? 0.96
      : kind === 'mint-box' || kind === 'cozy-cushion'
        ? 0.8
        : kind === 'coral-fish' || kind === 'yarn-ball'
          ? 0.33
          : 0.45;
  const selectionRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x059669,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    })
  );
  const selectionRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(ringRadius, ringRadius + 0.08, 36)),
    selectionRingMat
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.022;
  selectionRing.visible = false;
  root.add(selectionRing);

  // Soft contact shadow disc
  const shadowScale =
    kind === 'wooden-table' || kind === 'tunnel-arch'
      ? 1.05
      : kind === 'mint-box' || kind === 'cozy-cushion'
        ? 0.88
        : 0.48;
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(shadowScale, 24)),
    mats.contactShadowMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.014;
  root.add(contactShadow);

  const meshGroup = new THREE.Group();
  root.add(meshGroup);

  switch (kind) {
    case 'mint-box': {
      // Open cardboard box (base + 4 walls + 4 open flaps + inner pad = 10 parts)
      const boxW = 1.36;
      const boxH = 0.72;
      const boxD = 1.24;
      const wallT = 0.05;

      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(boxW, 0.06, boxD)),
        mats.mintPrimary
      );
      base.position.y = 0.03;
      base.receiveShadow = true;
      base.castShadow = true;
      meshGroup.add(base);

      const innerPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(boxW - 0.14, 0.02, boxD - 0.14)),
        mats.podiumWhite
      );
      innerPad.position.y = 0.065;
      innerPad.receiveShadow = true;
      meshGroup.add(innerPad);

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

      const rightWall = leftWall.clone();
      rightWall.position.x = boxW / 2 - wallT / 2;
      meshGroup.add(frontWall, backWall, leftWall, rightWall);

      const addFlap = (w: number, d: number, x: number, z: number, rx: number, rz: number, mat: THREE.Material) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, boxH, z);
        const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.036, d)), mat);
        if (rx !== 0) {
          flap.position.set(0, 0, rx > 0 ? d / 2 : -d / 2);
          pivot.rotation.x = rx;
        } else {
          flap.position.set(rz < 0 ? w / 2 : -w / 2, 0, 0);
          pivot.rotation.z = rz;
        }
        flap.castShadow = true;
        pivot.add(flap);
        meshGroup.add(pivot);
      };
      addFlap(boxW, 0.28, 0, boxD / 2, 0.64, 0, mats.mintPrimary);
      addFlap(boxW, 0.28, 0, -boxD / 2, -0.58, 0, mats.mintPrimary);
      addFlap(0.28, boxD - 0.08, -boxW / 2, 0, 0, 0.68, mats.mintEdge);
      addFlap(0.28, boxD - 0.08, boxW / 2, 0, 0, -0.68, mats.mintEdge);
      break;
    }

    case 'wooden-table': {
      // Tabletop + beveled edge frame + apron + 4 legs = 7 parts
      const topY = 0.96;
      const topH = 0.12;
      const tableW = 1.76;
      const tableD = 1.36;

      const tabletop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tableW, topH, tableD)),
        mats.woodWarm
      );
      tabletop.position.y = topY - topH / 2;
      tabletop.castShadow = true;
      tabletop.receiveShadow = true;

      const rimTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tableW + 0.04, 0.045, tableD + 0.04)),
        mats.mintEdge
      );
      rimTrim.position.y = topY - topH + 0.01;
      rimTrim.castShadow = true;

      const legH = topY - topH;
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.048, legH, 14));
      const legOffsets: [number, number][] = [
        [-tableW / 2 + 0.15, -tableD / 2 + 0.15],
        [tableW / 2 - 0.15, -tableD / 2 + 0.15],
        [-tableW / 2 + 0.15, tableD / 2 - 0.15],
        [tableW / 2 - 0.15, tableD / 2 - 0.15],
      ];
      legOffsets.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, mats.woodDark);
        leg.position.set(lx, legH / 2, lz);
        leg.castShadow = true;
        meshGroup.add(leg);
      });
      meshGroup.add(tabletop, rimTrim);
      break;
    }

    case 'coral-fish': {
      // Grounded at y = 0: sculpted body + tail fin + dorsal fin + glossy eye + eye glint = 5 parts
      const fishAccentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffb4a2,
          roughness: 0.34,
          metalness: 0.04,
        })
      );
      const body = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.18, 20, 14)),
        mats.coralToy
      );
      body.scale.set(1.42, 0.85, 0.65);
      body.position.y = 0.16;
      body.castShadow = true;

      const tail = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.13, 0.24, 12)),
        fishAccentMat
      );
      tail.rotation.z = -Math.PI / 2;
      tail.position.set(0.28, 0.16, 0);
      tail.castShadow = true;

      const dorsal = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.07, 0.14, 10)),
        fishAccentMat
      );
      dorsal.position.set(0.02, 0.32, 0);
      dorsal.rotation.z = -0.35;

      const eye = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.028, 10, 10)),
        mats.eyeDark
      );
      eye.position.set(-0.14, 0.19, 0.11);

      const glint = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.01, 8, 8)),
        mats.eyeHighlight
      );
      glint.position.set(-0.15, 0.2, 0.135);

      meshGroup.add(body, tail, dorsal, eye, glint);
      break;
    }

    case 'yarn-ball': {
      // Core sphere + 3 torus yarn wraps + trailing strand = 5 parts
      const yarnBaseMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.85,
          metalness: 0.0,
        })
      );
      const yarnWrapMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          roughness: 0.52,
          metalness: 0.04,
        })
      );
      const core = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.21, 20, 16)),
        yarnBaseMat
      );
      core.position.y = 0.22;
      core.castShadow = true;

      const wrapGeo = trackGeo(new THREE.TorusGeometry(0.205, 0.026, 8, 24));
      const wrap1 = new THREE.Mesh(wrapGeo, yarnWrapMat);
      wrap1.position.y = 0.22;
      wrap1.rotation.set(0.45, 0.2, 0.1);

      const wrap2 = new THREE.Mesh(wrapGeo, yarnWrapMat);
      wrap2.position.y = 0.22;
      wrap2.rotation.set(-0.6, 1.1, 0.4);

      const wrap3 = new THREE.Mesh(wrapGeo, mats.podiumWhite);
      wrap3.position.y = 0.22;
      wrap3.rotation.set(1.2, -0.4, 0.7);

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.16, 0.12, 0.1),
        new THREE.Vector3(0.28, 0.04, 0.18),
        new THREE.Vector3(0.38, 0.02, 0.08),
      ]);
      const strand = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(tailCurve, 12, 0.018, 8, false)),
        yarnWrapMat
      );

      meshGroup.add(core, wrap1, wrap2, wrap3, strand);
      break;
    }

    case 'cozy-cushion': {
      // Flattened pillow body + piped border ring + center tuft button + 4 corner tassels = 7 parts
      const pillowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x80dcaf,
          roughness: 0.84,
          metalness: 0.01,
        })
      );
      const pillowBody = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.64, 24, 16)),
        pillowMat
      );
      pillowBody.scale.set(1.06, 0.21, 0.9);
      pillowBody.position.y = 0.12;
      pillowBody.castShadow = true;
      pillowBody.receiveShadow = true;

      const piping = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.62, 0.026, 10, 32)),
        mats.mintEdge
      );
      piping.rotation.x = Math.PI / 2;
      piping.scale.set(1.04, 0.88, 1);
      piping.position.y = 0.12;

      const button = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14)),
        mats.coralToy
      );
      button.position.y = 0.245;

      meshGroup.add(pillowBody, piping, button);
      const tasselGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
      [
        [-0.56, -0.42],
        [0.56, -0.42],
        [-0.56, 0.42],
        [0.56, 0.42],
      ].forEach(([tx, tz]) => {
        const tassel = new THREE.Mesh(tasselGeo, mats.coralToy);
        tassel.position.set(tx, 0.06, tz);
        meshGroup.add(tassel);
      });
      break;
    }

    case 'gift-parcel': {
      // Cream box + lid + 2 ribbon straps + 2 bow loops = 6 parts
      const ribbonMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          roughness: 0.34,
          metalness: 0.12,
        })
      );
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.5, 0.76)),
        mats.podiumWhite
      );
      body.position.y = 0.25;
      body.castShadow = true;
      body.receiveShadow = true;

      const lid = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.82, 0.09, 0.82)),
        mats.mintPrimary
      );
      lid.position.y = 0.515;
      lid.castShadow = true;
      lid.receiveShadow = true;

      const ribbonX = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.57, 0.1)),
        ribbonMat
      );
      ribbonX.position.y = 0.285;

      const ribbonZ = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, 0.57, 0.84)),
        ribbonMat
      );
      ribbonZ.position.y = 0.285;

      const bowGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.025, 8, 18));
      const bowL = new THREE.Mesh(bowGeo, ribbonMat);
      bowL.position.set(-0.08, 0.62, 0);
      bowL.rotation.y = 0.4;
      const bowR = new THREE.Mesh(bowGeo, ribbonMat);
      bowR.position.set(0.08, 0.62, 0);
      bowR.rotation.y = -0.4;

      meshGroup.add(body, lid, ribbonX, ribbonZ, bowL, bowR);
      break;
    }

    case 'tunnel-arch': {
      // Curved arch shell + floor strip + 2 end trim rims = 4 parts
      const archMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x73d5a8,
          roughness: 0.62,
          metalness: 0.02,
          side: THREE.DoubleSide,
        })
      );
      const arch = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 1.65, 24, 1, true, 0, Math.PI)),
        archMat
      );
      arch.rotation.z = Math.PI / 2;
      arch.position.y = 0.02;
      arch.castShadow = true;

      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.72, 0.03, 1.18)),
        mats.podiumWhite
      );
      strip.position.y = 0.015;
      strip.receiveShadow = true;

      const rimGeo = trackGeo(new THREE.TorusGeometry(0.84, 0.05, 10, 24, Math.PI));
      const rimL = new THREE.Mesh(rimGeo, mats.mintEdge);
      rimL.rotation.y = Math.PI / 2;
      rimL.position.set(-0.82, 0.02, 0);

      const rimR = new THREE.Mesh(rimGeo, mats.mintEdge);
      rimR.rotation.y = Math.PI / 2;
      rimR.position.set(0.82, 0.02, 0);

      meshGroup.add(arch, strip, rimL, rimR);
      break;
    }

    case 'milk-bowl': {
      // Ceramic outer body + rim ring + glossy inner milk disc + emblem = 4 parts
      const milkMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.16,
          metalness: 0.04,
        })
      );
      const bowl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.25, 0.22, 24)),
        mats.mintPrimary
      );
      bowl.position.y = 0.11;
      bowl.castShadow = true;

      const rim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.31, 0.032, 10, 24)),
        mats.mintEdge
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.22;

      const milk = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.28, 24)),
        milkMat
      );
      milk.rotation.x = -Math.PI / 2;
      milk.position.y = 0.19;

      const emblem = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.038, 10, 8)),
        mats.coralToy
      );
      emblem.scale.set(1.2, 0.8, 0.5);
      emblem.position.set(0, 0.12, 0.28);

      meshGroup.add(bowl, rim, milk, emblem);
      break;
    }
  }

  return {
    uid,
    kind,
    root,
    selectionRing,
    contactShadow,
    setSelected: (selected: boolean) => {
      selectionRing.visible = selected;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
