import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GameModeId } from '../engine/gamesCatalog';
import { createCatMaterialLibrary, type CatMaterialLibrary } from './catMaterials';
import { buildCatRig, type CatRig } from './catModel';
import {
  evaluateGameModePortraitPose,
  GAME_MODE_PORTRAIT_SPECS,
  type GameModePortraitPose,
} from './gameModePortraitSpec';

export interface PortraitTargetRegistration {
  id: number;
  modeId: GameModeId;
  canvas: HTMLCanvasElement;
  cssSize: number;
  hovered: boolean;
  reducedMotion: boolean;
  onReady?: () => void;
  onContextLost?: () => void;
}

interface PortraitEntry extends PortraitTargetRegistration {
  ctx2d: CanvasRenderingContext2D | null;
  hoverBlend: number;
  dirty: boolean;
}

interface BuiltPortraitProp {
  group: THREE.Group;
  update: (pose: GameModePortraitPose) => void;
  dispose: () => void;
}

interface BuiltPortraitScene {
  modeId: GameModeId;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rig: CatRig;
  prop: BuiltPortraitProp;
  dispose: () => void;
}

function createCompassDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal ticks
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r0 = i % 2 === 0 ? 38 : 44;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0);
    ctx.lineTo(64 + Math.cos(a) * 51, 64 + Math.sin(a) * 51);
    ctx.stroke();
  }

  ctx.fillStyle = '#0F766E';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 64, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLetterCubeTexture(letter: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);

  ctx.fillStyle = fgHex;
  ctx.font = '800 72px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClapperStripeTexture(isTopBar: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = isTopBar ? 48 : 96;
  const ctx = canvas.getContext('2d')!;

  if (isTopBar) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 128, 48);
    ctx.fillStyle = '#F8FAFC';
    for (let x = -48; x < 160; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x + 16, 48);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x + 16, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 116, 84);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(14, 24, 100, 4);
    ctx.fillRect(14, 46, 72, 4);
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('CAT', 14, 74);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPortraitProp(modeId: GameModeId): BuiltPortraitProp {
  const spec = GAME_MODE_PORTRAIT_SPECS[modeId];
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  let update: (pose: GameModePortraitPose) => void = () => {};

  if (spec.propKind === 'compass-island') {
    // 1) Floating brass & cream pocket compass at front-right
    const compassGroup = new THREE.Group();
    compassGroup.position.set(0.49, 0.88, 0.36);

    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.26 })
    );
    const dialTex = trackTex(createCompassDialTexture());
    const dialMat = trackMat(
      new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.45, metalness: 0.05 })
    );
    const needleRedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32, metalness: 0.12 })
    );

    const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.032, 12, 28)), brassMat);
    const caseBack = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.048, 24)),
      brassMat
    );
    caseBack.rotation.x = Math.PI / 2;
    caseBack.position.z = -0.014;
    const dialFace = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.165, 24)),
      dialMat
    );
    dialFace.position.z = 0.015;
    const crownRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.042, 0.012, 8, 16)),
      brassMat
    );
    crownRing.position.set(0, 0.225, 0);

    const needleGroup = new THREE.Group();
    needleGroup.position.z = 0.025;
    const needleN = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.028, 0.11, 4)),
      needleRedMat
    );
    needleN.position.y = 0.052;
    const needleS = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.028, 0.1, 4)),
      brassMat
    );
    needleS.rotation.z = Math.PI;
    needleS.position.y = -0.048;
    needleGroup.add(needleN, needleS);

    compassGroup.add(caseBack, bezel, dialFace, crownRing, needleGroup);
    group.add(compassGroup);

    // 2) Miniature island pedestal + lighthouse cue on front-left
    const islandGroup = new THREE.Group();
    islandGroup.position.set(-0.54, 0.78, 0.18);
    const sandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.82, metalness: 0.02 })
    );
    const turfMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65, metalness: 0.04 })
    );
    const whiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.04 })
    );
    const sandDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.055, 20)),
      sandMat
    );
    const turfCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.045, 18)),
      turfMat
    );
    turfCap.position.y = 0.036;
    const tower = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.052, 0.16, 14)),
      whiteMat
    );
    tower.position.set(0, 0.13, 0);
    const lantern = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.038, 12, 10)),
      brassMat
    );
    lantern.position.set(0, 0.22, 0);
    islandGroup.add(sandDisc, turfCap, tower, lantern);
    group.add(islandGroup);

    update = (pose) => {
      compassGroup.position.y = 0.88 + pose.propBob;
      compassGroup.rotation.set(-0.18 + pose.propRock * 0.4, -0.25 + pose.propRock * 0.3, 0.1);
      needleGroup.rotation.z = Math.sin(pose.propSpin * 1.4) * 0.75 - 0.35;
      islandGroup.position.y = 0.78 - pose.propBob * 0.6;
      islandGroup.rotation.y = pose.propSpin * 0.25;
    };
  } else if (spec.propKind === 'mic-wave') {
    // 1) Boom mic attached near cheek + 2) Floating soundwave arcs + speech orb
    const micGroup = new THREE.Group();
    const boomCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 1.15, 0.04),
      new THREE.Vector3(-0.42, 1.04, 0.26),
      new THREE.Vector3(-0.22, 1.03, 0.44),
    ]);
    const boomMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
    );
    const foamMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.04 })
    );
    const boomMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(boomCurve, 14, 0.018, 8, false)),
      boomMat
    );
    const foamTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 10)), foamMat);
    foamTip.position.set(-0.21, 1.03, 0.45);
    micGroup.add(boomMesh, foamTip);
    group.add(micGroup);

    const waveGroup = new THREE.Group();
    waveGroup.position.set(0.52, 1.08, 0.26);
    const aquaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.25,
        metalness: 0.15,
        emissive: 0x0284c7,
        emissiveIntensity: 0.22,
      })
    );
    const mintOrbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        roughness: 0.22,
        metalness: 0.12,
      })
    );
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 16, 14)), mintOrbMat);
    const arcInner = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.15, 0.018, 10, 24, Math.PI * 0.9)),
      aquaMat
    );
    arcInner.rotation.z = -Math.PI * 0.45;
    const arcOuter = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.22, 0.016, 10, 24, Math.PI * 0.85)),
      aquaMat
    );
    arcOuter.rotation.z = -Math.PI * 0.42;
    waveGroup.add(orb, arcInner, arcOuter);
    group.add(waveGroup);

    update = (pose) => {
      micGroup.rotation.y = pose.headYaw * 0.7;
      micGroup.position.y = pose.rootY;
      waveGroup.position.y = 1.08 + pose.propBob;
      waveGroup.scale.setScalar(pose.propPulse);
      arcInner.rotation.y = pose.propRock * 0.6;
      arcOuter.rotation.y = -pose.propRock * 0.5;
    };
  } else if (spec.propKind === 'social-orbs') {
    const socialGroup = new THREE.Group();
    const mintMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.28, metalness: 0.1 })
    );
    const coralMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.28, metalness: 0.1 })
    );
    const dotMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.05 })
    );

    const makeBubble = (mat: THREE.Material) => {
      const b = new THREE.Group();
      const shape = new THREE.Shape();
      shape.moveTo(-0.11, -0.07);
      shape.lineTo(0.11, -0.07);
      shape.quadraticCurveTo(0.16, 0, 0.11, 0.08);
      shape.lineTo(-0.11, 0.08);
      shape.quadraticCurveTo(-0.16, 0, -0.11, -0.07);
      const body = new THREE.Mesh(
        trackGeo(
          new THREE.ExtrudeGeometry(shape, {
            depth: 0.05,
            bevelEnabled: true,
            bevelThickness: 0.025,
            bevelSize: 0.025,
            bevelSegments: 3,
          })
        ),
        mat
      );
      body.position.z = -0.025;
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.038, 0.075, 4)), mat);
      tail.position.set(-0.07, -0.1, 0);
      tail.rotation.z = 2.6;
      const dotGeo = trackGeo(new THREE.SphereGeometry(0.018, 8, 8));
      [-0.055, 0, 0.055].forEach((dx) => {
        const d = new THREE.Mesh(dotGeo, dotMat);
        d.position.set(dx, 0.005, 0.052);
        b.add(d);
      });
      b.add(body, tail);
      return b;
    };

    const leftBubble = makeBubble(mintMat);
    leftBubble.position.set(-0.54, 1.18, 0.2);
    leftBubble.rotation.y = 0.25;

    const rightBubble = makeBubble(coralMat);
    rightBubble.position.set(0.54, 0.92, 0.26);
    rightBubble.scale.setScalar(0.88);
    rightBubble.rotation.y = -0.25;

    socialGroup.add(leftBubble, rightBubble);
    group.add(socialGroup);

    update = (pose) => {
      leftBubble.position.y = 1.18 + pose.propBob;
      leftBubble.rotation.z = pose.propRock * 0.45;
      rightBubble.position.y = 0.92 - pose.propBob * 0.9;
      rightBubble.rotation.z = -pose.propRock * 0.45;
      rightBubble.scale.setScalar(0.88 * pose.propPulse);
    };
  } else if (spec.propKind === 'physics-shapes') {
    const amberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.16 })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.72 })
    );
    const emeraldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.15 })
    );

    const cubeWrap = new THREE.Group();
    cubeWrap.position.set(0.52, 0.98, 0.28);
    const cube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.19, 0.19)), amberMat);
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.18, 0.015, 8, 24)),
      emeraldMat
    );
    ring.rotation.x = Math.PI / 2.6;
    const arrowHead = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.036, 0.08, 10)),
      emeraldMat
    );
    arrowHead.position.set(0.18, 0.02, 0);
    arrowHead.rotation.z = -Math.PI / 2;
    ring.add(arrowHead);
    cubeWrap.add(cube, ring);

    const octa = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.125, 0)),
      goldMat
    );
    octa.position.set(-0.54, 1.08, 0.2);

    group.add(cubeWrap, octa);

    update = (pose) => {
      cubeWrap.position.y = 0.98 + pose.propBob;
      cube.rotation.set(pose.propSpin * 0.65, pose.propSpin * 0.85, 0.2);
      ring.rotation.z = pose.propSpin * 0.9;
      octa.position.y = 1.08 - pose.propBob * 0.85;
      octa.rotation.set(pose.propRock * 0.9, -pose.propSpin * 1.1, 0.15);
    };
  } else if (spec.propKind === 'magnifying-glass') {
    const lensGroup = new THREE.Group();
    lensGroup.position.set(0.47, 0.88, 0.42);

    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.22 })
    );
    const walnutMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65, metalness: 0.05 })
    );
    const crystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0e7ff,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.58,
      })
    );

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.026, 12, 28)), brassMat);
    const lens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.018, 24)),
      crystalMat
    );
    lens.rotation.x = Math.PI / 2;
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.05, 12)),
      brassMat
    );
    collar.position.set(0, -0.19, 0);
    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.22, 12)),
      walnutMat
    );
    handle.position.set(0, -0.31, 0);
    lensGroup.add(rim, lens, collar, handle);

    // Floating indigo morphology clue cube ("un-") on left
    const clueTex = trackTex(createLetterCubeTexture('?', '#4F46E5', '#FFFFFF'));
    const clueMat = trackMat(
      new THREE.MeshStandardMaterial({ map: clueTex, roughness: 0.42, metalness: 0.06 })
    );
    const clueCube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.18)), clueMat);
    clueCube.position.set(-0.54, 1.02, 0.22);

    group.add(lensGroup, clueCube);

    update = (pose) => {
      lensGroup.position.set(
        0.47 + pose.propRock * 0.28,
        0.88 + pose.propBob,
        0.42
      );
      lensGroup.rotation.set(-0.14, -0.25 + pose.propSpin * 0.6, 0.26 + pose.propRock * 0.4);
      clueCube.position.y = 1.02 - pose.propBob * 0.7;
      clueCube.rotation.set(0.2, pose.propRock * 1.1, -0.15);
    };
  } else if (spec.propKind === 'letter-cubes') {
    const specs = [
      { letter: 'A', bg: '#FB7185', fg: '#FFFFFF', pos: [-0.54, 0.98, 0.24] as const },
      { letter: 'B', bg: '#FBBF24', fg: '#1E293B', pos: [0.54, 1.1, 0.24] as const },
      { letter: 'C', bg: '#34D399', fg: '#0F172A', pos: [0.46, 0.68, 0.34] as const },
    ];
    const cubes = specs.map((item) => {
      const tex = trackTex(createLetterCubeTexture(item.letter, item.bg, item.fg));
      const mat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.04 })
      );
      const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.19, 0.19)), mat);
      mesh.position.set(item.pos[0], item.pos[1], item.pos[2]);
      group.add(mesh);
      return { mesh, baseY: item.pos[1] };
    });

    update = (pose) => {
      cubes.forEach((c, idx) => {
        const phaseOffset = idx === 1 ? -1 : 1;
        c.mesh.position.y = c.baseY + pose.propBob * phaseOffset;
        c.mesh.rotation.set(
          0.18 + pose.propRock * (idx % 2 === 0 ? 0.6 : -0.6),
          pose.propSpin * (0.45 + idx * 0.15),
          pose.propRock * 0.35
        );
      });
    };
  } else if (spec.propKind === 'clapperboard-spotlight') {
    // 1) Director's striped clapperboard at front-right
    const clapGroup = new THREE.Group();
    clapGroup.position.set(0.49, 0.86, 0.34);

    const slateTex = trackTex(createClapperStripeTexture(false));
    const barTex = trackTex(createClapperStripeTexture(true));
    const slateMat = trackMat(
      new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.48, metalness: 0.08 })
    );
    const barMat = trackMat(
      new THREE.MeshStandardMaterial({ map: barTex, roughness: 0.42, metalness: 0.08 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.24 })
    );

    const slateBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.2, 0.028)),
      slateMat
    );
    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(-0.135, 0.105, 0);
    const topArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.056, 0.028)), barMat);
    topArm.position.set(0.135, 0.028, 0);
    const hingePin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.036, 10)),
      brassMat
    );
    hingePin.rotation.x = Math.PI / 2;
    hingeGroup.add(topArm, hingePin);
    clapGroup.add(slateBoard, hingeGroup);

    // 2) Warm golden studio spotlight housing at top-left
    const spotGroup = new THREE.Group();
    spotGroup.position.set(-0.54, 1.48, 0.24);
    spotGroup.rotation.set(0.45, 0, -0.78);
    const hoodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35, metalness: 0.55 })
    );
    const glowMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.32 })
    );
    const lampBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.09, 0.14, 16)),
      hoodMat
    );
    const lampRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.088, 0.014, 8, 20)),
      brassMat
    );
    lampRim.rotation.x = Math.PI / 2;
    lampRim.position.y = -0.07;
    const beamCone = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.22, 0.38, 18, 1, true)),
      glowMat
    );
    beamCone.position.y = -0.26;
    spotGroup.add(lampBody, lampRim, beamCone);

    group.add(clapGroup, spotGroup);

    update = (pose) => {
      clapGroup.position.y = 0.86 + pose.propBob;
      clapGroup.rotation.set(-0.08, -0.24 + pose.propSpin * 0.4, 0.08);
      hingeGroup.rotation.z = 0.08 + pose.propRock * 0.85;
      beamCone.scale.setScalar(pose.propPulse);
    };
  } else if (spec.propKind === 'quiz-board') {
    // 'quiz-board' (Meowthon)
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0.5, 0.94, 0.24);

    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb47b4a, roughness: 0.55, metalness: 0.08 })
    );
    const slateMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e3a38, roughness: 0.85, metalness: 0.02 })
    );
    const starMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.35,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.6,
      })
    );

    const boardFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.3, 0.04)), frameMat);
    const boardFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.046)), slateMat);
    boardGroup.add(boardFrame, boardFace);

    const chalkBarA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.022, 0.052)), starMat);
    chalkBarA.position.set(-0.04, 0.055, 0.002);
    const chalkBarB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.022, 0.052)), goldMat);
    chalkBarB.position.set(-0.02, 0.0, 0.002);
    const chalkBarC = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.022, 0.052)), starMat);
    chalkBarC.position.set(-0.06, -0.055, 0.002);
    boardGroup.add(chalkBarA, chalkBarB, chalkBarC);

    const badgeStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.068, 0)), goldMat);
    badgeStar.position.set(-0.5, 1.08, 0.24);
    const gemB = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.046, 0)), starMat);
    gemB.position.set(0.22, 0.19, 0.05);
    boardGroup.add(gemB);
    group.add(boardGroup, badgeStar);

    update = (pose) => {
      boardGroup.position.y = 0.94 + pose.propBob;
      boardGroup.rotation.set(-0.06, -0.22 + pose.propRock * 0.45, 0.04);
      badgeStar.position.y = 1.08 - pose.propBob * 0.8;
      badgeStar.rotation.y = pose.propSpin * 1.1;
      badgeStar.scale.setScalar(pose.propPulse);
      gemB.rotation.y = -pose.propSpin * 1.3;
    };
  } else {
    // 'lightning-crest' (Meowclawy)
    const speedGroup = new THREE.Group();
    speedGroup.position.set(0.49, 0.94, 0.32);

    const boltShape = new THREE.Shape();
    boltShape.moveTo(0.02, 0.22);
    boltShape.lineTo(-0.11, 0.02);
    boltShape.lineTo(-0.01, 0.02);
    boltShape.lineTo(-0.06, -0.22);
    boltShape.lineTo(0.11, -0.01);
    boltShape.lineTo(0.01, -0.01);
    boltShape.closePath();

    const boltMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.52,
        roughness: 0.2,
        emissive: 0xd97706,
        emissiveIntensity: 0.28,
      })
    );
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.28 })
    );

    const bolt = new THREE.Mesh(
      trackGeo(
        new THREE.ExtrudeGeometry(boltShape, {
          depth: 0.045,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.01,
          bevelSegments: 2,
        })
      ),
      boltMat
    );
    bolt.position.z = -0.022;

    const speedRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.018, 10, 28, Math.PI * 1.35)),
      ringMat
    );
    speedRing.rotation.x = Math.PI / 2.8;

    const sparkA = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), boltMat);
    sparkA.position.set(-0.52, 1.08, 0.24);
    const sparkB = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.042, 0)), boltMat);
    sparkB.position.set(0.16, -0.18, 0.08);

    speedGroup.add(bolt, speedRing, sparkB);
    group.add(speedGroup, sparkA);

    update = (pose) => {
      speedGroup.position.y = 0.94 + pose.propBob;
      bolt.scale.setScalar(pose.propPulse);
      bolt.rotation.z = -0.16 + pose.propRock * 0.45;
      speedRing.rotation.z = pose.propSpin;
      sparkA.position.y = 1.08 - pose.propBob * 0.7;
      sparkA.rotation.y = pose.propSpin * 1.4;
      sparkB.rotation.y = -pose.propSpin * 1.4;
    };
  }

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

class SharedGameModePortraitPool {
  private entries = new Map<number, PortraitEntry>();
  private scenes = new Map<GameModeId, BuiltPortraitScene>();
  private renderer: THREE.WebGLRenderer | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private mats: CatMaterialLibrary | null = null;
  private isSoftwareGl = false;
  private webglBroken = false;
  private contextLost = false;
  private frameId = 0;
  private afterDrawTimeoutId = 0;
  private startTimeMs = performance.now();
  private lastTickMs = performance.now();
  private visibilityListenerBound = false;

  private probeCapability(): { supported: boolean; isSoftwareGl: boolean } {
    if (typeof document === 'undefined') return { supported: false, isSoftwareGl: true };
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return { supported: false, isSoftwareGl: true };
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return {
        supported: true,
        isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
      };
    } catch {
      return { supported: false, isSoftwareGl: true };
    }
  }

  private ensureRenderer(): boolean {
    if (this.webglBroken || this.contextLost) return false;
    if (this.renderer) return true;

    const cap = this.probeCapability();
    if (!cap.supported) {
      this.webglBroken = true;
      return false;
    }
    this.isSoftwareGl = cap.isSoftwareGl;

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: !cap.isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(cap.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(128, 128, false);

      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

      const roomEnv = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      pmrem.dispose();

      const maxAniso = cap.isSoftwareGl
        ? 1
        : Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
      const mats = createCatMaterialLibrary(maxAniso);

      this.renderer = renderer;
      this.envRT = envRT;
      this.mats = mats;
      return true;
    } catch {
      this.webglBroken = true;
      this.disposeAllResources();
      return false;
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.stopLoop();
    for (const entry of this.entries.values()) {
      entry.onContextLost?.();
    }
    this.disposeAllResources();
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.webglBroken = false;
    if (this.entries.size > 0 && this.ensureRenderer()) {
      for (const entry of this.entries.values()) {
        entry.dirty = true;
      }
      this.scheduleNextTick(true);
    }
  };

  private getOrBuildScene(modeId: GameModeId): BuiltPortraitScene | null {
    const existing = this.scenes.get(modeId);
    if (existing) return existing;
    if (!this.mats || !this.envRT) return null;

    const spec = GAME_MODE_PORTRAIT_SPECS[modeId];
    const scene = new THREE.Scene();
    scene.environment = this.envRT.texture;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.05);
    const key = new THREE.DirectionalLight(spec.keyLightHex, 1.55);
    key.position.set(2.4, 3.8, 4.2);
    const fill = new THREE.DirectionalLight(spec.fillLightHex, 0.85);
    fill.position.set(-2.8, 2.0, 2.4);
    const rim = new THREE.DirectionalLight(spec.rimLightHex, 0.72);
    rim.position.set(0.6, 2.8, -3.5);
    scene.add(hemi, key, fill, rim);

    const rig = buildCatRig(this.mats, 'primary');
    rig.highlightRing.visible = false;
    rig.pointerStick.visible = false;
    rig.applyAppearance({
      persona: spec.persona,
      equippedOutfits: spec.outfits,
    });
    scene.add(rig.root);

    const prop = buildPortraitProp(modeId);
    scene.add(prop.group);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    camera.position.set(0.03, spec.cameraY, spec.cameraZ);
    camera.lookAt(0.03, spec.lookAtY, 0);
    camera.updateProjectionMatrix();

    const built: BuiltPortraitScene = {
      modeId,
      scene,
      camera,
      rig,
      prop,
      dispose: () => {
        rig.dispose();
        prop.dispose();
      },
    };
    this.scenes.set(modeId, built);
    return built;
  }

  private applyPose(built: BuiltPortraitScene, pose: GameModePortraitPose) {
    const { rig, prop } = built;
    rig.root.rotation.set(pose.rootPitch, pose.rootYaw, 0);
    rig.root.position.set(0, pose.rootY, 0);
    rig.headGroup.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
    rig.leftEar.rotation.z = pose.leftEarRoll;
    rig.rightEar.rotation.z = pose.rightEarRoll;
    rig.leftEye.scale.y = pose.eyeScaleY;
    rig.rightEye.scale.y = pose.eyeScaleY;
    rig.leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
    rig.rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
    rig.tailPivot.rotation.set(0.22, Math.sin(pose.propSpin * 0.45) * 0.18, 0);
    prop.update(pose);
  }

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.stopLoop();
    } else if (this.entries.size > 0) {
      this.lastTickMs = performance.now();
      this.scheduleNextTick(true);
    }
  };

  private bindVisibilityListener() {
    if (this.visibilityListenerBound || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerBound = true;
  }

  private unbindVisibilityListener() {
    if (!this.visibilityListenerBound || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerBound = false;
  }

  private stopLoop() {
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    }
    if (this.afterDrawTimeoutId) {
      window.clearTimeout(this.afterDrawTimeoutId);
      this.afterDrawTimeoutId = 0;
    }
  }

  private scheduleNextTick(immediate = false) {
    if (this.frameId || this.afterDrawTimeoutId || this.entries.size === 0) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const anyAnimated = Array.from(this.entries.values()).some((e) => !e.reducedMotion);
    const anyDirty = Array.from(this.entries.values()).some((e) => e.dirty);
    if (!anyAnimated && !anyDirty) return;

    if (this.isSoftwareGl && !immediate) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => {
        this.frameId = 0;
        this.tick();
      });
    }
  }

  private afterDraw(cb: () => void) {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!sync || this.entries.size === 0 || this.contextLost) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.afterDrawTimeoutId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          this.afterDrawTimeoutId = window.setTimeout(() => {
            this.afterDrawTimeoutId = 0;
            cb();
          }, 90);
        }
      };
      this.afterDrawTimeoutId = window.setTimeout(poll, 6);
    } else {
      this.afterDrawTimeoutId = window.setTimeout(() => {
        this.afterDrawTimeoutId = 0;
        cb();
      }, 90);
    }
  }

  private tick() {
    if (this.entries.size === 0 || this.contextLost) return;
    if (!this.ensureRenderer() || !this.renderer) return;

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;
    const elapsedSec = (now - this.startTimeMs) / 1000;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    let needsMoreFrames = false;

    for (const entry of this.entries.values()) {
      const targetHover = entry.hovered && !entry.reducedMotion ? 1 : 0;
      const hoverDelta = targetHover - entry.hoverBlend;
      if (Math.abs(hoverDelta) > 0.002) {
        entry.hoverBlend += hoverDelta * Math.min(1, dt * 8);
      } else {
        entry.hoverBlend = targetHover;
      }

      if (entry.reducedMotion && !entry.dirty) {
        continue;
      }

      const built = this.getOrBuildScene(entry.modeId);
      if (!built) continue;

      const cssSize = Math.max(48, Math.min(160, Math.round(entry.cssSize || 64)));
      const pixelTarget = Math.max(48, Math.min(256, Math.round(cssSize * dpr)));

      if (entry.canvas.width !== pixelTarget || entry.canvas.height !== pixelTarget) {
        entry.canvas.width = pixelTarget;
        entry.canvas.height = pixelTarget;
      }

      // Match shared renderer logical size to entry cssSize cleanly
      if (
        this.renderer.domElement.width !== pixelTarget ||
        this.renderer.domElement.height !== pixelTarget
      ) {
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(cssSize, cssSize, false);
      }

      const pose = evaluateGameModePortraitPose(
        entry.modeId,
        elapsedSec,
        entry.hoverBlend,
        entry.reducedMotion
      );
      this.applyPose(built, pose);
      this.renderer.render(built.scene, built.camera);

      if (!entry.ctx2d) {
        entry.ctx2d = entry.canvas.getContext('2d');
      }
      if (entry.ctx2d) {
        entry.ctx2d.clearRect(0, 0, pixelTarget, pixelTarget);
        entry.ctx2d.drawImage(this.renderer.domElement, 0, 0, pixelTarget, pixelTarget);
      }

      if (entry.dirty) {
        entry.dirty = false;
        entry.onReady?.();
      }

      if (!entry.reducedMotion) {
        needsMoreFrames = true;
      }
    }

    if (needsMoreFrames) {
      this.scheduleNextTick(false);
    }
  }

  public register(reg: PortraitTargetRegistration): () => void {
    this.bindVisibilityListener();
    const existing = this.entries.get(reg.id);
    const entry: PortraitEntry = {
      ...reg,
      ctx2d: existing?.ctx2d ?? reg.canvas.getContext('2d'),
      hoverBlend: existing?.hoverBlend ?? (reg.hovered ? 1 : 0),
      dirty: true,
    };
    this.entries.set(reg.id, entry);

    if (!this.ensureRenderer()) {
      reg.onContextLost?.();
    } else {
      this.scheduleNextTick(true);
    }

    return () => {
      this.entries.delete(reg.id);
      if (this.entries.size === 0) {
        this.stopLoop();
        this.unbindVisibilityListener();
        this.disposeAllResources();
        this.contextLost = false;
      }
    };
  }

  public update(id: number, patch: Partial<Pick<PortraitTargetRegistration, 'hovered' | 'reducedMotion' | 'cssSize'>>) {
    const entry = this.entries.get(id);
    if (!entry) return;
    let changed = false;
    if (patch.hovered !== undefined && patch.hovered !== entry.hovered) {
      entry.hovered = patch.hovered;
      changed = true;
    }
    if (patch.reducedMotion !== undefined && patch.reducedMotion !== entry.reducedMotion) {
      entry.reducedMotion = patch.reducedMotion;
      changed = true;
    }
    if (patch.cssSize !== undefined && Math.abs(patch.cssSize - entry.cssSize) > 1) {
      entry.cssSize = patch.cssSize;
      changed = true;
    }
    if (changed) {
      entry.dirty = true;
      this.scheduleNextTick(true);
    }
  }

  private disposeAllResources() {
    for (const sceneObj of this.scenes.values()) {
      sceneObj.dispose();
    }
    this.scenes.clear();

    this.mats?.dispose();
    this.mats = null;

    this.envRT?.dispose();
    this.envRT = null;

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener(
        'webglcontextrestored',
        this.handleContextRestored
      );
      const gl = this.renderer.getContext();
      this.renderer.dispose();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.renderer = null;
    }
  }
}

let sharedPool: SharedGameModePortraitPool | null = null;

export function getSharedGameModePortraitPool(): SharedGameModePortraitPool {
  if (!sharedPool) {
    sharedPool = new SharedGameModePortraitPool();
  }
  return sharedPool;
}
