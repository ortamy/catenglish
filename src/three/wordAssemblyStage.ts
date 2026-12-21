import * as THREE from 'three';
import {
  WordAssemblyBlockKind,
  WordAssemblyBlockLayout,
  WordAssemblyFramePose,
  WordAssemblyPlan,
} from '../engine/wordAssemblyEngine';
import {
  type BlockStickerId,
  resolveBlockSticker,
} from '../engine/sleuthpawyRoomsEngine';
import {
  createBookshelfProp,
  createLeafyPlanterProp,
  createStudioBackdropRig,
  type PropHandle,
} from './sharedPropBuilders';
import {
  createPlaymatTexture,
  createTextureRegistry,
  createWainscotTexture,
  createWoodPlankTexture,
} from './proceduralTextures';
import { drawBlockStickerIcon } from './sleuthpawyStickers';

interface CubePalette {
  bodyHex: number;
  rimHex: number;
  badgeBg: string;
  badgeBorder: string;
  accentHex: number;
}

const KIND_PALETTES: Record<WordAssemblyBlockKind, CubePalette> = {
  prefix: {
    bodyHex: 0xd1fae5,
    rimHex: 0x34d399,
    badgeBg: '#ECFDF5',
    badgeBorder: '#10B981',
    accentHex: 0x10b981,
  },
  root: {
    bodyHex: 0xffffff,
    rimHex: 0x64748b,
    badgeBg: '#FFFFFF',
    badgeBorder: '#334155',
    accentHex: 0x334155,
  },
  suffix: {
    bodyHex: 0xfef3c7,
    rimHex: 0xf59e0b,
    badgeBg: '#FFFBEB',
    badgeBorder: '#D97706',
    accentHex: 0xd97706,
  },
  word: {
    bodyHex: 0xf8fafc,
    rimHex: 0x6ed3a7,
    badgeBg: '#FFFFFF',
    badgeBorder: '#10B981',
    accentHex: 0x10b981,
  },
  letter: {
    bodyHex: 0xfff1f2,
    rimHex: 0xfb7185,
    badgeBg: '#FFF1F2',
    badgeBorder: '#E11D48',
    accentHex: 0xe11d48,
  },
};

const LETTER_COLOR_PALETTES: CubePalette[] = [
  {
    bodyHex: 0xffe4e6,
    rimHex: 0xfb7185,
    badgeBg: '#FFF1F2',
    badgeBorder: '#E11D48',
    accentHex: 0xe11d48,
  },
  {
    bodyHex: 0xd1fae5,
    rimHex: 0x34d399,
    badgeBg: '#ECFDF5',
    badgeBorder: '#059669',
    accentHex: 0x059669,
  },
  {
    bodyHex: 0xe0f2fe,
    rimHex: 0x38bdf8,
    badgeBg: '#F0F9FF',
    badgeBorder: '#0284C7',
    accentHex: 0x0284c7,
  },
  {
    bodyHex: 0xfef3c7,
    rimHex: 0xfbbf24,
    badgeBg: '#FFFBEB',
    badgeBorder: '#D97706',
    accentHex: 0xd97706,
  },
  {
    bodyHex: 0xede9fe,
    rimHex: 0xa78bfa,
    badgeBg: '#F5F3FF',
    badgeBorder: '#7C3AED',
    accentHex: 0x7c3aed,
  },
];

function resolveCubePalette(block: WordAssemblyBlockLayout): CubePalette {
  if (block.kind === 'letter') {
    const idx =
      block.colorIndex !== undefined
        ? Math.abs(block.colorIndex)
        : block.text.charCodeAt(0) || 0;
    return LETTER_COLOR_PALETTES[idx % LETTER_COLOR_PALETTES.length];
  }
  return KIND_PALETTES[block.kind];
}

function createCubeFaceTexture(
  block: WordAssemblyBlockLayout,
  palette: CubePalette,
  maxAnisotropy: number,
  face: 'front' | 'top' | 'side' = 'front'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = face === 'front' && block.kind !== 'letter' ? 320 : 512;
  const ctx = canvas.getContext('2d')!;

  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = palette.badgeBg;
  ctx.fillRect(0, 0, w, h);

  const isTopOrSquare = face !== 'front' || block.kind === 'letter';
  const pad = isTopOrSquare ? 28 : 20;
  ctx.lineWidth = isTopOrSquare ? 18 : 14;
  ctx.strokeStyle = palette.badgeBorder;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 32);
  ctx.stroke();

  if (block.kind === 'letter') {
    // Tactile nursery wooden/vinyl letter block styling
    ctx.fillStyle = palette.badgeBorder;
    ctx.beginPath();
    ctx.roundRect(pad + 20, pad + 18, w - (pad + 20) * 2, 22, 11);
    ctx.fill();

    const display = block.text.trim();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 250px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(display, w / 2, h / 2 + 10);

    if (block.subText && face !== 'side') {
      ctx.font = '700 84px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = palette.badgeBorder;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(block.subText, w - 54, h - 44);
    }
  } else {
    if (face === 'front') {
      ctx.fillStyle = palette.badgeBorder;
      ctx.beginPath();
      ctx.roundRect(pad + 18, pad + 18, w - (pad + 18) * 2, 20, 10);
      ctx.fill();
    }

    // Optional interlocking silhouette notch on left/right border for morphemes
    if (block.rimTab === 'prefix-right') {
      ctx.fillStyle = palette.badgeBorder;
      ctx.beginPath();
      ctx.arc(w - pad, h * 0.56, 20, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
    } else if (block.rimTab === 'suffix-left') {
      ctx.fillStyle = palette.badgeBorder;
      ctx.beginPath();
      ctx.arc(pad, h * 0.56, 20, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
    }

    // Optional vector sticker badge in top-right corner (<= 22% area, zero text overlap)
    const stickerId: BlockStickerId =
      block.sticker !== undefined
        ? (block.sticker as BlockStickerId)
        : block.kind === 'prefix' || block.kind === 'root' || block.kind === 'suffix'
          ? resolveBlockSticker(block.text, block.kind)
          : 'none';
    if (stickerId !== 'none') {
      const badgeSize = face === 'front' ? 62 : 76;
      const bx = w - pad - badgeSize * 0.72;
      const by = pad + (face === 'front' ? 76 : 62);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = palette.badgeBorder;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(bx, by, badgeSize * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawBlockStickerIcon(ctx, stickerId, bx, by, badgeSize * 0.9, palette.badgeBorder);
    }

    const display = block.text.trim();
    const maxTextW = stickerId !== 'none' ? w - 150 : w - 96;
    let fontSize = isTopOrSquare ? 108 : 104;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    while (fontSize > 36) {
      ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
      if (ctx.measureText(display).width <= maxTextW) break;
      fontSize -= 6;
    }

    ctx.fillStyle = '#0F172A';
    ctx.fillText(display, stickerId !== 'none' ? w / 2 - 18 : w / 2, isTopOrSquare ? h / 2 + 12 : h / 2 + 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSlotBadgeTexture(slotNumber: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#D1FAE5';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#34D399';
  ctx.stroke();

  ctx.fillStyle = '#065F46';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(slotNumber), 64, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface BuiltCubeEntry {
  block: WordAssemblyBlockLayout;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  hoverRing: THREE.Mesh;
  floorShadow: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
}

interface BuiltSlotEntry {
  slotIndex: number;
  padMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
}

export interface WordAssemblyStageController {
  root: THREE.Group;
  rebuild: (plan: WordAssemblyPlan) => void;
  applyPose: (
    pose: WordAssemblyFramePose,
    hoveredBlockId: string | null,
    elapsedSec: number,
    reducedMotion: boolean
  ) => void;
  getHitMeshes: () => THREE.Object3D[];
  dispose: () => void;
}

export function createWordAssemblyStage(
  maxAnisotropy: number,
  contactShadowMat: THREE.MeshBasicMaterial,
  isSoftwareGl: boolean
): WordAssemblyStageController {
  const root = new THREE.Group();
  root.name = 'WordAssemblyStage';
  root.visible = false;

  let currentSignature = '';
  let dynamicDisposables: { dispose: () => void }[] = [];
  let cubeEntries = new Map<string, BuiltCubeEntry>();
  let slotEntries: BuiltSlotEntry[] = [];
  let hitMeshes: THREE.Object3D[] = [];
  let railCompleteBeam: THREE.Mesh | null = null;
  let railCompleteBeamMat: THREE.MeshStandardMaterial | null = null;

  const sharedHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });

  const sharedPedestalMat = new THREE.MeshStandardMaterial({
    color: 0xebeeed,
    roughness: 0.78,
    metalness: 0.02,
  });

  const sharedPedestalTrimMat = new THREE.MeshStandardMaterial({
    color: 0x6ed3a7,
    roughness: 0.6,
    metalness: 0.04,
  });

  const sharedRailBaseMat = new THREE.MeshStandardMaterial({
    color: 0xebeeed,
    roughness: 0.76,
    metalness: 0.02,
  });

  const sharedRailDeckMat = new THREE.MeshStandardMaterial({
    color: 0x80dcaf,
    roughness: 0.62,
    metalness: 0.03,
  });

  const sharedFloorPadMat = new THREE.MeshBasicMaterial({
    color: 0x6ed3a7,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });

  const texRegistry = createTextureRegistry();
  const playroomHandles: PropHandle[] = [];
  const playroomGeos: THREE.BufferGeometry[] = [];
  const playroomMats: THREE.Material[] = [];

  const playroomGroup = new THREE.Group();
  playroomGroup.name = 'MeowbloxyPlayroomDecor';

  const wainscotTex = texRegistry.track(
    createWainscotTexture({
      upperHex: '#e9f2ee',
      panelHex: '#d9eae2',
      trimHex: '#b8d4c6',
      maxAnisotropy,
    })
  );
  const woodTex = texRegistry.track(
    createWoodPlankTexture({
      baseHex: '#c6996c',
      repeat: [2, 2],
      maxAnisotropy,
    })
  );
  const playmatTex = texRegistry.track(
    createPlaymatTexture({
      baseHex: '#254a5a',
      ringHex: '#35677a',
      borderHex: '#6ed3a7',
      accentHex: '#fbbf24',
      maxAnisotropy,
    })
  );

  // Contrasting woven playmat beneath blocks & cat (y = 0.006 below floorPad/shadows)
  const playmatGeo = new THREE.PlaneGeometry(4.45, 3.65);
  playroomGeos.push(playmatGeo);
  const playmatMat = new THREE.MeshStandardMaterial({
    map: playmatTex,
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  playroomMats.push(playmatMat);
  const playmatMesh = new THREE.Mesh(playmatGeo, playmatMat);
  playmatMesh.rotation.x = -Math.PI / 2;
  playmatMesh.position.set(0, 0.006, 0.08);
  playmatMesh.receiveShadow = true;
  playroomGroup.add(playmatMesh);

  // Rear playroom half-wall & dado rig tucked safely behind the assembly rail
  const backdropRig = createStudioBackdropRig({
    width: 6.4,
    height: 2.32,
    curved: false,
    wallColor: '#eef4f1',
    wainscotColor: '#dcebe4',
    trimColor: '#c09369',
    windowGlowColor: '#dff3fe',
    wainscotMap: wainscotTex,
    castShadow: false,
  });
  backdropRig.group.position.set(0, 0, -2.42);
  playroomHandles.push(backdropRig);
  playroomGroup.add(backdropRig.group);

  // Low left-corner playroom bookshelf + right-corner leafy planter outside scatter bounds
  const lowShelf = createBookshelfProp({
    width: 1.04,
    height: 1.24,
    depth: 0.34,
    woodColor: '#c49263',
    backColor: '#966840',
    woodMap: woodTex,
    includeGlobe: true,
    castShadow: !isSoftwareGl,
  });
  lowShelf.group.position.set(-2.38, 0, -1.94);
  lowShelf.group.rotation.y = 0.24;
  playroomHandles.push(lowShelf);
  playroomGroup.add(lowShelf.group);

  const cornerPlanter = createLeafyPlanterProp({
    scale: 0.92,
    potColor: '#d98162',
    rimColor: '#e79a7d',
    leafColor: '#3f9164',
    leafCount: 12,
    includeStand: true,
    castShadow: !isSoftwareGl,
  });
  cornerPlanter.group.position.set(2.36, 0, -1.86);
  playroomHandles.push(cornerPlanter);
  playroomGroup.add(cornerPlanter.group);

  // Single-draw-call overhead bunting garland along upper backdrop
  const buntingCount = 11;
  const pennantGeo = new THREE.ConeGeometry(0.11, 0.22, 3);
  pennantGeo.rotateX(Math.PI);
  pennantGeo.scale(1, 1, 0.18);
  playroomGeos.push(pennantGeo);
  const pennantMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.64,
    metalness: 0.02,
  });
  playroomMats.push(pennantMat);
  const buntingMesh = new THREE.InstancedMesh(pennantGeo, pennantMat, buntingCount);
  const buntingPalette = ['#34d399', '#fbbf24', '#fb7185', '#38bdf8', '#a78bfa'];
  const buntingDummy = new THREE.Object3D();
  const buntingColor = new THREE.Color();
  for (let i = 0; i < buntingCount; i++) {
    const t = i / (buntingCount - 1);
    const bx = -2.45 + t * 4.9;
    const sag = Math.sin(t * Math.PI) * 0.18;
    buntingDummy.position.set(bx, 2.16 - sag, -2.26);
    buntingDummy.rotation.set(0, 0, (t - 0.5) * -0.18);
    buntingDummy.scale.set(1, 1, 1);
    buntingDummy.updateMatrix();
    buntingMesh.setMatrixAt(i, buntingDummy.matrix);
    buntingColor.set(buntingPalette[i % buntingPalette.length]);
    buntingMesh.setColorAt(i, buntingColor);
  }
  buntingMesh.instanceMatrix.needsUpdate = true;
  if (buntingMesh.instanceColor) buntingMesh.instanceColor.needsUpdate = true;
  buntingMesh.computeBoundingSphere();
  playroomGroup.add(buntingMesh);

  root.add(playroomGroup);

  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'WordAssemblyDynamic';
  root.add(dynamicGroup);

  const clearDynamic = () => {
    while (dynamicGroup.children.length > 0) {
      dynamicGroup.remove(dynamicGroup.children[0]);
    }
    dynamicDisposables.forEach((d) => d.dispose());
    dynamicDisposables = [];
    cubeEntries.clear();
    slotEntries = [];
    hitMeshes = [];
    railCompleteBeam = null;
    railCompleteBeamMat = null;
  };

  const track = <T extends { dispose: () => void }>(item: T): T => {
    dynamicDisposables.push(item);
    return item;
  };

  const rebuild = (plan: WordAssemblyPlan) => {
    const signature = JSON.stringify({
      mode: plan.mode,
      deliveryStyle: plan.deliveryStyle,
      blocks: plan.blocks.map((b) => [
        b.id,
        b.text,
        b.subText,
        b.kind,
        b.sticker,
        b.rimTab,
        b.colorIndex,
        b.scatterPos,
        b.cubeSize.w,
      ]),
      slots: plan.slots.map((s) => s.pos),
    });
    if (signature === currentSignature) return;
    currentSignature = signature;

    clearDynamic();

    // ------------------------------------------------------------------
    // 1. 3D Assembly Rail & Socket Pads (shown when word slots exist)
    // ------------------------------------------------------------------
    if (plan.slots.length > 0 && plan.railWidth > 0) {
      const railGroup = new THREE.Group();
      const baseGeo = track(new THREE.BoxGeometry(plan.railWidth, 0.24, 0.64));
      const baseMesh = new THREE.Mesh(baseGeo, sharedRailBaseMat);
      baseMesh.position.set(0, 0.12, plan.railCenterZ);
      baseMesh.castShadow = !isSoftwareGl;
      baseMesh.receiveShadow = true;

      const deckGeo = track(new THREE.BoxGeometry(plan.railWidth - 0.08, 0.06, 0.56));
      const deckMesh = new THREE.Mesh(deckGeo, sharedRailDeckMat);
      deckMesh.position.set(0, plan.railTopY - 0.03, plan.railCenterZ);
      deckMesh.castShadow = !isSoftwareGl;
      deckMesh.receiveShadow = true;

      railCompleteBeamMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.4,
          roughness: 0.3,
        })
      );
      const beamGeo = track(new THREE.BoxGeometry(Math.max(0.8, plan.railWidth - 0.3), 0.04, 0.08));
      railCompleteBeam = new THREE.Mesh(beamGeo, railCompleteBeamMat);
      railCompleteBeam.position.set(0, plan.railTopY + 0.02, plan.railCenterZ - 0.23);
      railCompleteBeam.visible = false;

      // Chamfered wooden end caps & front trim molding on the rail
      const capGeo = track(new THREE.BoxGeometry(0.08, 0.28, 0.68));
      const leftCap = new THREE.Mesh(capGeo, sharedPedestalTrimMat);
      leftCap.position.set(-plan.railWidth / 2 - 0.02, 0.14, plan.railCenterZ);
      leftCap.castShadow = !isSoftwareGl;
      const rightCap = new THREE.Mesh(capGeo, sharedPedestalTrimMat);
      rightCap.position.set(plan.railWidth / 2 + 0.02, 0.14, plan.railCenterZ);
      rightCap.castShadow = !isSoftwareGl;

      railGroup.add(baseMesh, deckMesh, railCompleteBeam, leftCap, rightCap);

      plan.slots.forEach((slot) => {
        const padGeo = track(new THREE.BoxGeometry(slot.width, 0.026, 0.44));
        const padMat = track(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.55,
            metalness: 0.02,
            emissive: 0x10b981,
            emissiveIntensity: 0.04,
          })
        );
        const padMesh = new THREE.Mesh(padGeo, padMat);
        padMesh.position.set(slot.pos.x, plan.railTopY + 0.013, slot.pos.z);
        padMesh.receiveShadow = true;

        const badgeTex = track(createSlotBadgeTexture(slot.slotIndex + 1, maxAnisotropy));
        const badgeMat = track(
          new THREE.MeshBasicMaterial({
            map: badgeTex,
            transparent: true,
          })
        );
        const badgeGeo = track(new THREE.PlaneGeometry(0.24, 0.24));
        const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
        badgeMesh.rotation.x = -Math.PI / 2;
        badgeMesh.position.set(slot.pos.x, plan.railTopY + 0.029, slot.pos.z);

        const frontBadgeGeo = track(new THREE.PlaneGeometry(0.18, 0.18));
        const frontBadgeMesh = new THREE.Mesh(frontBadgeGeo, badgeMat);
        frontBadgeMesh.position.set(slot.pos.x, 0.15, plan.railCenterZ + 0.325);

        const ringGeo = track(new THREE.RingGeometry(0.2, 0.255, 24));
        const ringMat = track(
          new THREE.MeshBasicMaterial({
            color: 0x059669,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.26,
          })
        );
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.set(slot.pos.x, plan.railTopY + 0.03, slot.pos.z);

        railGroup.add(padMesh, badgeMesh, frontBadgeMesh, ringMesh);
        slotEntries.push({
          slotIndex: slot.slotIndex,
          padMat,
          ringMesh,
        });
      });

      dynamicGroup.add(railGroup);
    }

    // ------------------------------------------------------------------
    // 2. Scattered Pedestals & Composite Collectible Cubes
    // ------------------------------------------------------------------
    const shadowGeo = track(new THREE.PlaneGeometry(0.84, 0.84));

    plan.blocks.forEach((block) => {
      const palette = resolveCubePalette(block);
      const { w, h, d } = block.cubeSize;

      // Pedestal / floor landing pad at scatter coordinate
      if (block.pedestalHeight > 0.02) {
        const colGeo = track(new THREE.BoxGeometry(w * 0.82, block.pedestalHeight, d * 0.82));
        const colMesh = new THREE.Mesh(colGeo, sharedPedestalMat);
        colMesh.position.set(block.scatterPos.x, block.pedestalHeight / 2, block.scatterPos.z);
        colMesh.castShadow = !isSoftwareGl;
        colMesh.receiveShadow = true;

        const plinthGeo = track(new THREE.BoxGeometry(w * 0.96, 0.048, d * 0.96));
        const plinthMesh = new THREE.Mesh(plinthGeo, sharedPedestalTrimMat);
        plinthMesh.position.set(block.scatterPos.x, 0.024, block.scatterPos.z);
        plinthMesh.receiveShadow = true;

        const capGeo = track(new THREE.BoxGeometry(w * 0.94, 0.045, d * 0.94));
        const capMesh = new THREE.Mesh(capGeo, sharedPedestalTrimMat);
        capMesh.position.set(
          block.scatterPos.x,
          block.pedestalHeight - 0.022,
          block.scatterPos.z
        );
        capMesh.castShadow = !isSoftwareGl;
        capMesh.receiveShadow = true;

        dynamicGroup.add(colMesh, plinthMesh, capMesh);
      } else {
        const padRingGeo = track(new THREE.RingGeometry(0.24, 0.34, 24));
        const padRing = new THREE.Mesh(padRingGeo, sharedFloorPadMat);
        padRing.rotation.x = -Math.PI / 2;
        padRing.position.set(block.scatterPos.x, 0.016, block.scatterPos.z);
        dynamicGroup.add(padRing);
      }

      const floorShadow = new THREE.Mesh(shadowGeo, contactShadowMat);
      floorShadow.rotation.x = -Math.PI / 2;
      floorShadow.position.set(block.scatterPos.x, 0.014, block.scatterPos.z);
      dynamicGroup.add(floorShadow);

      // Composite 3D Word / Letter Cube Group
      const cubeGroup = new THREE.Group();
      cubeGroup.position.set(block.scatterPos.x, block.scatterPos.y, block.scatterPos.z);
      cubeGroup.userData.blockId = block.id;

      const bodyMat = track(
        new THREE.MeshStandardMaterial({
          color: palette.bodyHex,
          roughness: 0.56,
          metalness: 0.03,
          emissive: palette.accentHex,
          emissiveIntensity: 0.04,
        })
      );
      const rimMat = track(
        new THREE.MeshStandardMaterial({
          color: palette.rimHex,
          roughness: 0.42,
          metalness: 0.08,
          emissive: palette.accentHex,
          emissiveIntensity: 0.08,
        })
      );

      const bodyGeo = track(new THREE.BoxGeometry(w, h, d));
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.castShadow = !isSoftwareGl;
      bodyMesh.receiveShadow = true;

      // Top + bottom accent bezel strips
      const bezelGeo = track(new THREE.BoxGeometry(w + 0.02, 0.044, d + 0.02));
      const topBezel = new THREE.Mesh(bezelGeo, rimMat);
      topBezel.position.y = h / 2 - 0.022;
      const botBezel = new THREE.Mesh(bezelGeo, rimMat);
      botBezel.position.y = -h / 2 + 0.022;

      // Crisp Front Face Label (+Z)
      const frontTex = track(createCubeFaceTexture(block, palette, maxAnisotropy, 'front'));
      const frontMat = track(
        new THREE.MeshStandardMaterial({
          map: frontTex,
          roughness: 0.44,
          metalness: 0.0,
        })
      );
      const frontGeo = track(new THREE.PlaneGeometry(w - 0.03, h - 0.05));
      const frontFace = new THREE.Mesh(frontGeo, frontMat);
      frontFace.position.set(0, 0, d / 2 + 0.005);

      // Crisp Top Face Label (+Y) so camera overhead angle always reads clearly
      const topTex = track(createCubeFaceTexture(block, palette, maxAnisotropy, 'top'));
      const topMat = track(
        new THREE.MeshStandardMaterial({
          map: topTex,
          roughness: 0.44,
          metalness: 0.0,
        })
      );
      const topGeo = track(new THREE.PlaneGeometry(w - 0.05, d - 0.05));
      const topFace = new THREE.Mesh(topGeo, topMat);
      topFace.rotation.x = -Math.PI / 2;
      topFace.position.set(0, h / 2 + 0.006, 0);

      // For letter cubes, also render crisp side face decals (+X, -X, -Z) so spinning/pushing looks full 360°!
      if (block.kind === 'letter') {
        const sideTex = track(createCubeFaceTexture(block, palette, maxAnisotropy, 'side'));
        const sideMat = track(
          new THREE.MeshStandardMaterial({
            map: sideTex,
            roughness: 0.44,
            metalness: 0.0,
          })
        );
        const sideGeo = track(new THREE.PlaneGeometry(d - 0.04, h - 0.05));
        const rightFace = new THREE.Mesh(sideGeo, sideMat);
        rightFace.rotation.y = Math.PI / 2;
        rightFace.position.set(w / 2 + 0.005, 0, 0);

        const leftFace = new THREE.Mesh(sideGeo, sideMat);
        leftFace.rotation.y = -Math.PI / 2;
        leftFace.position.set(-w / 2 - 0.005, 0, 0);

        const backFace = new THREE.Mesh(frontGeo, frontMat);
        backFace.rotation.y = Math.PI;
        backFace.position.set(0, 0, -d / 2 - 0.005);

        cubeGroup.add(rightFace, leftFace, backFace);
      }

      // Hover / active ring around cube base
      const hoverRingGeo = track(
        new THREE.RingGeometry(Math.max(w, d) * 0.56, Math.max(w, d) * 0.68, 28)
      );
      const hoverRingMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x059669,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.88,
        })
      );
      const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat);
      hoverRing.rotation.x = -Math.PI / 2;
      hoverRing.position.set(0, -h / 2 + 0.012, 0);
      hoverRing.visible = false;

      // Invisible, slightly padded raycast hit mesh for responsive mouse & touch picking
      const hitGeo = track(new THREE.BoxGeometry(w + 0.16, h + 0.18, d + 0.16));
      const hitMesh = new THREE.Mesh(hitGeo, sharedHitMat);
      hitMesh.userData.blockId = block.id;

      cubeGroup.add(
        bodyMesh,
        topBezel,
        botBezel,
        frontFace,
        topFace,
        hoverRing,
        hitMesh
      );
      dynamicGroup.add(cubeGroup);

      hitMeshes.push(hitMesh);
      cubeEntries.set(block.id, {
        block,
        group: cubeGroup,
        hitMesh,
        hoverRing,
        floorShadow,
        bodyMat,
        rimMat,
      });
    });
  };

  const applyPose = (
    pose: WordAssemblyFramePose,
    hoveredBlockId: string | null,
    elapsedSec: number,
    reducedMotion: boolean
  ) => {
    const occupiedSlots = new Set<number>();

    cubeEntries.forEach((entry, id) => {
      const cubePose = pose.cubes[id];
      if (!cubePose) return;

      const isHovered = hoveredBlockId === id;
      const isTargeted = pose.activeBlockId === id && cubePose.state !== 'assembled';

      if (cubePose.state === 'assembled' && cubePose.slotIndex !== null) {
        occupiedSlots.add(cubePose.slotIndex);
      }

      const hoverLift = isHovered && cubePose.state === 'scattered' ? 0.06 : 0;
      const idleFloat =
        !reducedMotion && cubePose.state === 'scattered' && entry.block.pedestalHeight === 0
          ? Math.sin(elapsedSec * 2.4 + entry.block.scatterPos.x * 2) * 0.02
          : 0;

      entry.group.position.set(
        cubePose.pos.x,
        cubePose.pos.y + hoverLift + idleFloat,
        cubePose.pos.z
      );
      entry.group.rotation.set(
        cubePose.rotX ?? 0,
        cubePose.rotY,
        cubePose.rotZ ?? 0
      );
      entry.group.scale.setScalar(cubePose.scale * (isHovered ? 1.06 : 1));

      entry.hoverRing.visible = isHovered || isTargeted;
      entry.rimMat.emissiveIntensity =
        (pose.isComplete && cubePose.state === 'assembled') || cubePose.state === 'celebrating'
          ? 0.34
          : isHovered || isTargeted
            ? 0.28
            : 0.08;
      entry.bodyMat.emissiveIntensity =
        (pose.isComplete && cubePose.state === 'assembled') || cubePose.state === 'celebrating'
          ? 0.16
          : isHovered
            ? 0.12
            : 0.04;

      // Update floor contact shadow beneath cube
      entry.floorShadow.position.set(cubePose.pos.x, 0.014, cubePose.pos.z);
      const heightFade = Math.max(0.28, 1 - cubePose.pos.y * 0.35);
      entry.floorShadow.scale.setScalar(heightFade);
    });

    slotEntries.forEach((slot) => {
      const filled = occupiedSlots.has(slot.slotIndex);
      slot.padMat.emissiveIntensity = pose.isComplete ? 0.32 : filled ? 0.18 : 0.04;
      const ringMat = slot.ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = filled ? 0.72 : 0.24;
    });

    if (railCompleteBeam) {
      railCompleteBeam.visible = pose.isComplete;
    }
  };

  return {
    root,
    rebuild,
    applyPose,
    getHitMeshes: () => hitMeshes,
    dispose: () => {
      clearDynamic();
      playroomHandles.forEach((h) => h.dispose());
      playroomGeos.forEach((g) => g.dispose());
      playroomMats.forEach((m) => m.dispose());
      texRegistry.dispose();
      sharedHitMat.dispose();
      sharedPedestalMat.dispose();
      sharedPedestalTrimMat.dispose();
      sharedRailBaseMat.dispose();
      sharedRailDeckMat.dispose();
      sharedFloorPadMat.dispose();
    },
  };
}
