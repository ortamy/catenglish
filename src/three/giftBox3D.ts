import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSafeWebGLRenderer, probeWebGLCapability } from './webglLifecycle';

export type GiftIconTone = 'emerald' | 'amber' | 'purple';

export interface GiftTonePalette {
  lid: number;
  lidSide: number;
  ribbon: number;
  knot: number;
  emblem: number;
}

/** Shared header palette for the 3D gift icon (emerald), plus amber + purple accents. */
export const GIFT_ICON_TONES: Record<GiftIconTone, GiftTonePalette> = {
  emerald: { lid: 0x6ee7b7, lidSide: 0x34d399, ribbon: 0xf59e0b, knot: 0xfbbf24, emblem: 0x047857 },
  amber: { lid: 0xfcd34d, lidSide: 0xf59e0b, ribbon: 0xb45309, knot: 0xfde68a, emblem: 0x78350f },
  purple: { lid: 0xc084fc, lidSide: 0x9333ea, ribbon: 0xe9d5ff, knot: 0xf5f3ff, emblem: 0x5b21b6 },
};

export function resolveGiftTone(tone?: string | null): GiftTonePalette {
  if (tone === 'amber' || tone === 'purple') return GIFT_ICON_TONES[tone];
  return GIFT_ICON_TONES.emerald;
}

export interface GiftTargetRegistration {
  id: number;
  canvas: HTMLCanvasElement;
  cssSize: number;
  tone?: GiftIconTone;
  hovered: boolean;
  reducedMotion: boolean;
  staticSceneMode: boolean;
  visible?: boolean;
  onReady?: () => void;
  onContextLost?: () => void;
}

export interface GiftBoxPose {
  rotY: number;
  rotX: number;
  rotZ: number;
  bobY: number;
  lidLiftY: number;
  lidTiltZ: number;
  scale: number;
}

interface GiftEntry extends GiftTargetRegistration {
  visible: boolean;
  ctx2d: CanvasRenderingContext2D | null;
  hoverBlend: number;
  hasInitialFrame: boolean;
  dirty: boolean;
  tone?: GiftIconTone;
}

interface BuiltGiftScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  root: THREE.Group;
  lidGroup: THREE.Group;
  applyTone: (tone?: string | null) => void;
  dispose: () => void;
}

const STATIC_YAW = 0.56;
const STATIC_PITCH = 0.34;
const DEFAULT_CAMERA_FOV = 34;

/**
 * Pure deterministic pose math for the pooled 3D gift box.
 * Exported for unit tests so motion rules stay verifiable without WebGL.
 */
export function evaluateGiftBoxPose(
  elapsedSec: number,
  hovered: boolean | number,
  reducedMotion: boolean
): GiftBoxPose {
  const hoverAmount =
    typeof hovered === 'number'
      ? Math.max(0, Math.min(1, hovered))
      : hovered
        ? 1
        : 0;

  if (reducedMotion) {
    return {
      rotY: STATIC_YAW + hoverAmount * 0.08,
      rotX: STATIC_PITCH,
      rotZ: 0,
      bobY: hoverAmount * 0.02,
      lidLiftY: hoverAmount * 0.045,
      lidTiltZ: 0,
      scale: 1 + hoverAmount * 0.04,
    };
  }

  const t = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  return {
    rotY: STATIC_YAW + Math.sin(t * 1.15) * 0.24 + hoverAmount * 0.38,
    rotX: STATIC_PITCH + Math.cos(t * 0.9) * 0.035 - hoverAmount * 0.04,
    rotZ: Math.sin(t * 1.7) * (0.02 + hoverAmount * 0.035),
    bobY: Math.sin(t * 2.1) * 0.032 + hoverAmount * 0.055,
    lidLiftY: Math.max(0, Math.sin(t * 2.4)) * 0.018 + hoverAmount * 0.11,
    lidTiltZ: -hoverAmount * 0.11 + Math.sin(t * 2.4) * hoverAmount * 0.025,
    scale: 1 + hoverAmount * 0.07,
  };
}

function createRoundedSquareShape(halfSize: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const r = Math.min(radius, halfSize * 0.45);
  s.moveTo(-halfSize + r, -halfSize);
  s.lineTo(halfSize - r, -halfSize);
  s.quadraticCurveTo(halfSize, -halfSize, halfSize, -halfSize + r);
  s.lineTo(halfSize, halfSize - r);
  s.quadraticCurveTo(halfSize, halfSize, halfSize - r, halfSize);
  s.lineTo(-halfSize + r, halfSize);
  s.quadraticCurveTo(-halfSize, halfSize, -halfSize, halfSize - r);
  s.lineTo(-halfSize, -halfSize + r);
  s.quadraticCurveTo(-halfSize, -halfSize, -halfSize + r, -halfSize);
  return s;
}

function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel: number
): THREE.BufferGeometry {
  const shape = createRoundedSquareShape(Math.max(0.05, width / 2 - bevel), radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  // Extrude runs along Z; scale Y to match requested box height cleanly.
  const scaleY = height / width;
  if (Math.abs(scaleY - 1) > 0.001) {
    geo.scale(1, scaleY, 1);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildGiftScene(envTexture: THREE.Texture | null): BuiltGiftScene {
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

  const scene = new THREE.Scene();
  if (envTexture) {
    scene.environment = envTexture;
  }

  const camera = new THREE.PerspectiveCamera(DEFAULT_CAMERA_FOV, 1, 0.1, 20);
  camera.position.set(0, 0.45, 4.75);
  camera.lookAt(0, 0.08, 0);

  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x064e3b, 1.35);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.35);
  keyLight.position.set(3.2, 4.8, 3.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x6ee7b7, 1.15);
  rimLight.position.set(-3.4, 2.2, -2.5);
  scene.add(rimLight);

  const root = new THREE.Group();
  root.position.y = -0.14;
  scene.add(root);

  // Warm ivory pearl body — crisp luminance contrast on deep emerald banners & pills.
  const boxMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      roughness: 0.34,
      metalness: 0.06,
      envMapIntensity: 0.9,
    })
  );

  // Luminous mint-emerald lid matching Catenglish brand palette.
  const lidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      roughness: 0.28,
      metalness: 0.12,
      envMapIntensity: 1.05,
    })
  );

  // Side band of the lid (darker tone for a crisp two-tone bevel read at 20px).
  const lidSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.36,
      metalness: 0.1,
      envMapIntensity: 0.9,
    })
  );

  // Brushed amber-gold ribbon & sculpted bow.
  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.24,
      metalness: 0.42,
      emissive: 0x78350f,
      emissiveIntensity: 0.16,
      envMapIntensity: 1.25,
    })
  );

  const knotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.5,
      emissive: 0x92400e,
      emissiveIntensity: 0.18,
      envMapIntensity: 1.35,
    })
  );

  // Front gift-tag medallion (round emblem with a tiny cat-ear notch).
  const tagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x047857,
      roughness: 0.32,
      metalness: 0.3,
      emissive: 0x064e3b,
      emissiveIntensity: 0.2,
      envMapIntensity: 1.1,
    })
  );

  const medalGroup = new THREE.Group();
  medalGroup.position.set(0, -0.03, 0.71);
  root.add(medalGroup);
  const medalGeo = trackGeo(new THREE.CircleGeometry(0.2, 28));
  const medal = new THREE.Mesh(medalGeo, tagMat);
  medalGroup.add(medal);
  const earGeo = trackGeo(new THREE.CircleGeometry(0.075, 16));
  const earL = new THREE.Mesh(earGeo, tagMat);
  earL.position.set(-0.115, 0.155, -0.002);
  earL.rotation.z = 0.5;
  const earR = new THREE.Mesh(earGeo, tagMat);
  earR.position.set(0.115, 0.155, -0.002);
  earR.rotation.z = -0.5;
  medalGroup.add(earL, earR);

  // Base box
  const baseGeo = trackGeo(createRoundedBoxGeometry(1.36, 1.02, 1.36, 0.14, 0.05));
  const baseMesh = new THREE.Mesh(baseGeo, boxMat);
  baseMesh.position.y = -0.02;
  root.add(baseMesh);

  // Cross ribbons wrapping base box
  const baseRibbonXGeo = trackGeo(new THREE.BoxGeometry(1.41, 1.03, 0.28));
  const baseRibbonZGeo = trackGeo(new THREE.BoxGeometry(0.28, 1.03, 1.41));
  const baseRibbonX = new THREE.Mesh(baseRibbonXGeo, ribbonMat);
  baseRibbonX.position.y = -0.02;
  const baseRibbonZ = new THREE.Mesh(baseRibbonZGeo, ribbonMat);
  baseRibbonZ.position.y = -0.02;
  root.add(baseRibbonX, baseRibbonZ);

  // Subtle dark gold collar recess under the lid for depth at 20x20px
  const seamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.5,
      metalness: 0.15,
    })
  );
  const seamGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.05, 1.32));
  const seamMesh = new THREE.Mesh(seamGeo, seamMat);
  seamMesh.position.y = 0.49;
  root.add(seamMesh);

  // Lid + bow group so hover lifts/tilts the lid smoothly
  const lidGroup = new THREE.Group();
  lidGroup.position.y = 0.58;
  root.add(lidGroup);

  const lidGeo = trackGeo(createRoundedBoxGeometry(1.52, 0.34, 1.52, 0.14, 0.045));
  const lidMesh = new THREE.Mesh(lidGeo, lidMat);
  lidGroup.add(lidMesh);
  const lidBandGeo = trackGeo(new THREE.BoxGeometry(1.535, 0.085, 1.535));
  const lidBand = new THREE.Mesh(lidBandGeo, lidSideMat);
  lidBand.position.y = -0.07;
  lidGroup.add(lidBand);

  // Cross ribbons wrapping lid
  const lidRibbonXGeo = trackGeo(new THREE.BoxGeometry(1.56, 0.365, 0.31));
  const lidRibbonZGeo = trackGeo(new THREE.BoxGeometry(0.31, 0.365, 1.56));
  const lidRibbonX = new THREE.Mesh(lidRibbonXGeo, ribbonMat);
  const lidRibbonZ = new THREE.Mesh(lidRibbonZGeo, ribbonMat);
  lidGroup.add(lidRibbonX, lidRibbonZ);

  // Sculpted double-loop bow on top of lid
  const bowGroup = new THREE.Group();
  bowGroup.position.y = 0.24;
  lidGroup.add(bowGroup);

  const loopGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.088, 12, 24));
  const loopConfigs: Array<{ x: number; z: number; ry: number; rz: number; rx: number }> = [
    { x: -0.22, z: 0.05, ry: 0.25, rz: 0.58, rx: 0.14 },
    { x: 0.22, z: -0.05, ry: 0.25, rz: -0.58, rx: -0.14 },
    { x: -0.06, z: -0.21, ry: Math.PI / 2 + 0.2, rz: 0.62, rx: 0.12 },
    { x: 0.06, z: 0.21, ry: Math.PI / 2 + 0.2, rz: -0.62, rx: -0.12 },
  ];

  for (const cfg of loopConfigs) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(cfg.x, 0.16, cfg.z);
    loop.rotation.set(cfg.rx, cfg.ry, cfg.rz);
    loop.scale.set(1.18, 0.86, 0.78);
    bowGroup.add(loop);
  }

  // Center satin knot
  const knotGeo = trackGeo(new THREE.SphereGeometry(0.155, 16, 12));
  const knot = new THREE.Mesh(knotGeo, knotMat);
  knot.position.y = 0.09;
  knot.scale.set(1.08, 0.82, 1.08);
  bowGroup.add(knot);

  // Two short curved ribbon tails resting over the lid corners
  const tailGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.045, 0.42));
  const tailLeft = new THREE.Mesh(tailGeo, knotMat);
  tailLeft.position.set(-0.22, -0.02, 0.28);
  tailLeft.rotation.set(0.18, -0.52, -0.1);
  const tailRight = new THREE.Mesh(tailGeo, knotMat);
  tailRight.position.set(0.24, -0.02, -0.26);
  tailRight.rotation.set(-0.18, -0.55, 0.1);
  bowGroup.add(tailLeft, tailRight);

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    scene.environment = null;
    scene.clear();
  };

  const applyTone = (toneName?: string | null) => {
    const pal = resolveGiftTone(toneName);
    lidMat.color.setHex(pal.lid);
    lidSideMat.color.setHex(pal.lidSide);
    ribbonMat.color.setHex(pal.ribbon);
    knotMat.color.setHex(pal.knot);
    tagMat.color.setHex(pal.emblem);
    medal.visible = true;
    earL.visible = true;
    earR.visible = true;
  };

  return { scene, camera, root, lidGroup, dispose, applyTone };
}

/**
 * Single shared offscreen WebGLRenderer pool for all 3D gift icons
 * (e.g. Refer & Earn banner + TopNav Earn pill).
 */
export class GiftBoxPool {
  private entries = new Map<number, GiftEntry>();
  private renderer: THREE.WebGLRenderer | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private giftScene: BuiltGiftScene | null = null;
  private rafId: number | null = null;
  private lastTickMs = 0;
  private elapsedSec = 0;
  private contextLost = false;
  private webglBroken = false;
  private isSoftwareGl = false;
  private visibilityBound = false;
  private currentRenderPx = 0;
  private appliedTone: string = 'emerald';

  register(reg: GiftTargetRegistration): () => void {
    const entry: GiftEntry = {
      ...reg,
      visible: reg.visible ?? true,
      ctx2d: reg.canvas.getContext('2d'),
      tone: reg.tone ?? 'emerald',
      hoverBlend: reg.hovered ? 1 : 0,
      hasInitialFrame: false,
      dirty: true,
    };

    this.entries.set(reg.id, entry);
    this.bindVisibilityListener();

    if (this.ensureRenderer()) {
      this.renderEntry(entry);
      this.scheduleNextTick();
    } else if (this.webglBroken || this.contextLost) {
      entry.onContextLost?.();
    }

    return () => this.unregister(reg.id);
  }

  update(
    id: number,
    patch: Partial<
      Pick<
        GiftTargetRegistration,
        'cssSize' | 'hovered' | 'reducedMotion' | 'staticSceneMode' | 'visible' | 'tone'
      >
    >
  ): void {
    const entry = this.entries.get(id);
    if (!entry) return;

    let needsImmediateFrame = false;

    if (patch.cssSize !== undefined && patch.cssSize !== entry.cssSize) {
      entry.cssSize = patch.cssSize;
      needsImmediateFrame = true;
    }
    if (patch.hovered !== undefined && patch.hovered !== entry.hovered) {
      entry.hovered = patch.hovered;
      if (entry.reducedMotion || entry.staticSceneMode || this.isSoftwareGl) {
        entry.hoverBlend = patch.hovered ? 1 : 0;
      }
      needsImmediateFrame = true;
    }
    if (patch.reducedMotion !== undefined && patch.reducedMotion !== entry.reducedMotion) {
      entry.reducedMotion = patch.reducedMotion;
      needsImmediateFrame = true;
    }
    if (patch.staticSceneMode !== undefined && patch.staticSceneMode !== entry.staticSceneMode) {
      entry.staticSceneMode = patch.staticSceneMode;
      needsImmediateFrame = true;
    }
    if (patch.hovered !== undefined && patch.hovered !== entry.hovered && entry.staticSceneMode) {
      needsImmediateFrame = true;
    }
    if (patch.tone !== undefined && patch.tone !== entry.tone) {
      entry.tone = patch.tone;
      needsImmediateFrame = true;
    }
    if (patch.visible !== undefined && patch.visible !== entry.visible) {
      entry.visible = patch.visible;
      if (patch.visible && !entry.hasInitialFrame) {
        needsImmediateFrame = true;
      }
    }

    if (needsImmediateFrame) {
      entry.dirty = true;
      if (entry.visible && this.ensureRenderer()) {
        this.renderEntry(entry);
      }
    }

    this.scheduleNextTick();
  }

  unregister(id: number): void {
    this.entries.delete(id);
    if (this.entries.size === 0) {
      this.stopLoop();
      this.unbindVisibilityListener();
      this.disposeAllResources();
      this.elapsedSec = 0;
      this.lastTickMs = 0;
    }
  }

  getActiveCount(): number {
    return this.entries.size;
  }

  dispose(): void {
    this.entries.clear();
    this.stopLoop();
    this.unbindVisibilityListener();
    this.disposeAllResources();
    this.elapsedSec = 0;
    this.lastTickMs = 0;
  }

  /** True when the pool can paint a 3D frame (animated or single static snapshot). */
  getRenderable(): boolean {
    if (this.webglBroken || this.contextLost || typeof document === 'undefined') return false;
    return this.ensureRenderer();
  }

  private ensureRenderer(): boolean {
    if (this.webglBroken || this.contextLost || typeof document === 'undefined') return false;
    if (this.renderer && this.giftScene) return true;

    const cap = probeWebGLCapability();
    if (!cap.supported) {
      this.webglBroken = true;
      return false;
    }
    this.isSoftwareGl = cap.isSoftwareGl;

    try {
      const renderer = createSafeWebGLRenderer({
        antialias: !cap.isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      if (!renderer) {
        this.webglBroken = true;
        return false;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(1);
      renderer.setSize(128, 128, false);
      this.currentRenderPx = 128;

      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

      const roomEnv = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      pmrem.dispose();

      this.renderer = renderer;
      this.envRT = envRT;
      this.giftScene = buildGiftScene(envRT.texture);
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
        entry.hasInitialFrame = false;
        entry.dirty = true;
        if (entry.visible) {
          this.renderEntry(entry);
        }
      }
      this.scheduleNextTick();
    }
  };

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.stopLoop();
    } else if (this.entries.size > 0) {
      this.lastTickMs = 0;
      this.scheduleNextTick();
    }
  };

  private bindVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityBound = true;
  }

  private unbindVisibilityListener(): void {
    if (!this.visibilityBound || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityBound = false;
  }

  private shouldAnimate(): boolean {
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (this.contextLost || this.webglBroken || this.isSoftwareGl) return false;
    for (const entry of this.entries.values()) {
      if (!entry.visible || entry.reducedMotion) continue;
      // Continuously animated icons (heads-up CTA, animated prop) keep the loop alive;
      // static icons only wake it while their hover lift is settling.
      if (!entry.staticSceneMode) return true;
      if (entry.hovered || entry.dirty) return true;
    }
    return false;
  }

  private scheduleNextTick(): void {
    if (!this.shouldAnimate()) {
      this.stopLoop();
      return;
    }
    if (this.rafId !== null || typeof window === 'undefined') return;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTickMs = 0;
  }

  private tick = (nowMs: number) => {
    this.rafId = null;
    if (!this.ensureRenderer()) return;
    if (!this.shouldAnimate()) {
      // Software GL: paint one static 3D frame per visible icon, then idle (no rAF loop).
      if (this.isSoftwareGl) {
        for (const entry of this.entries.values()) {
          if (!entry.hasInitialFrame && entry.visible) this.renderEntry(entry);
        }
      }
      return;
    }

    const dt =
      this.lastTickMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - this.lastTickMs) / 1000)) : 0.016;
    this.lastTickMs = nowMs;
    this.elapsedSec += dt;

    for (const entry of this.entries.values()) {
      if (!entry.visible) continue;
      if (entry.reducedMotion) {
        if (entry.dirty) this.renderEntry(entry);
        continue;
      }
      const targetHover = entry.hovered ? 1 : 0;
      const continuous = !entry.staticSceneMode && !this.isSoftwareGl;
      if (!continuous && !entry.dirty && !entry.hovered && entry.hoverBlend === 0) {
        continue; // static icon at rest: nothing to repaint
      }
      entry.hoverBlend += (targetHover - entry.hoverBlend) * (1 - Math.exp(-dt * 11));
      if (!entry.hovered && entry.hoverBlend < 0.004) entry.hoverBlend = 0;
      if (entry.hovered && entry.hoverBlend > 0.996) entry.hoverBlend = 1;
      this.renderEntry(entry);
    }

    this.scheduleNextTick();
  };

  private renderEntry(entry: GiftEntry): void {
    if (!this.renderer || !this.giftScene) return;

    const dpr = this.isSoftwareGl
      ? 1
      : Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, 2);
    const targetPx = Math.max(40, Math.min(256, Math.round(entry.cssSize * dpr)));

    if (entry.canvas.width !== targetPx || entry.canvas.height !== targetPx) {
      entry.canvas.width = targetPx;
      entry.canvas.height = targetPx;
      entry.ctx2d = entry.canvas.getContext('2d');
    }
    if (!entry.ctx2d) {
      entry.ctx2d = entry.canvas.getContext('2d');
    }
    if (!entry.ctx2d) return;

    if (this.currentRenderPx !== targetPx) {
      this.renderer.setSize(targetPx, targetPx, false);
      this.currentRenderPx = targetPx;
    }

    const freezePose = entry.reducedMotion || entry.staticSceneMode || this.isSoftwareGl;
    const pose = evaluateGiftBoxPose(
      freezePose ? 0 : this.elapsedSec,
      freezePose ? (entry.hovered ? 1 : 0) : entry.hoverBlend,
      freezePose
    );

    const { scene, camera, root, lidGroup } = this.giftScene;
    root.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
    root.position.y = -0.14 + pose.bobY;
    root.scale.setScalar(pose.scale);
    lidGroup.position.y = 0.58 + pose.lidLiftY;
    lidGroup.rotation.z = pose.lidTiltZ;
    if (this.appliedTone !== (entry.tone ?? 'emerald')) {
      this.appliedTone = entry.tone ?? 'emerald';
      this.giftScene.applyTone(entry.tone);
    }

    try {
      this.renderer.clear();
      this.renderer.render(scene, camera);

      entry.ctx2d.clearRect(0, 0, targetPx, targetPx);
      entry.ctx2d.drawImage(this.renderer.domElement, 0, 0, targetPx, targetPx);

      const wasInitial = !entry.hasInitialFrame;
      entry.hasInitialFrame = true;
      entry.dirty = false;
      if (wasInitial) {
        entry.onReady?.();
      }
    } catch {
      this.webglBroken = true;
      this.stopLoop();
      for (const item of this.entries.values()) {
        item.onContextLost?.();
      }
      this.disposeAllResources();
    }
  }

  private disposeAllResources(): void {
    if (this.giftScene) {
      this.giftScene.dispose();
      this.giftScene = null;
    }
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.renderer.dispose();
      this.renderer = null;
    }
    this.currentRenderPx = 0;
  }
}

let sharedGiftPool: GiftBoxPool | null = null;

export function getSharedGiftBoxPool(): GiftBoxPool {
  if (!sharedGiftPool) {
    sharedGiftPool = new GiftBoxPool();
  }
  return sharedGiftPool;
}
