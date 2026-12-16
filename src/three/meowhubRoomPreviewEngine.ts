import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getSpeakingClubRoomByTheme, type SpeakingClubRoomSpec } from '../engine/speakingClubCatalog';
import type { SpeakingClubThemeId } from '../types/multiplayer';
import { createCatMaterialLibrary, type CatMaterialLibrary } from './catMaterials';
import { buildCatRig, type CatRig } from './catModel';
import { buildMeowhubBreakoutEnvironment, type MeowhubBreakoutEnvironment } from './meowhubProps';
import {
  evaluateMeowhubRoomPreviewFrame,
  type PreviewHostPose,
} from './meowhubRoomPreviewSpec';

export interface MeowhubRoomPreviewRegistration {
  id: number;
  themeId: SpeakingClubThemeId;
  canvas: HTMLCanvasElement;
  cssWidth: number;
  cssHeight: number;
  visible: boolean;
  hovered: boolean;
  reducedMotion: boolean;
  onReady?: () => void;
  onContextLost?: () => void;
}

interface RoomPreviewEntry extends MeowhubRoomPreviewRegistration {
  ctx2d: CanvasRenderingContext2D | null;
  hoverBlend: number;
  dirty: boolean;
}

interface BuiltRoomPreviewScene {
  themeId: SpeakingClubThemeId;
  roomSpec: SpeakingClubRoomSpec;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  env: MeowhubBreakoutEnvironment;
  hostARig: CatRig;
  hostBRig: CatRig;
  baseCamPos: THREE.Vector3;
  baseTargetPos: THREE.Vector3;
  dispose: () => void;
}

function applyHostPose(
  rig: CatRig,
  anchorX: number,
  anchorY: number,
  anchorZ: number,
  anchorYaw: number,
  pose: PreviewHostPose
) {
  rig.root.position.set(anchorX, anchorY, anchorZ);
  rig.root.rotation.set(0, anchorYaw + pose.yawOffset, 0);
  rig.bodyPivot.position.set(0, pose.bodyY, 0);
  rig.bodyPivot.rotation.set(pose.bodyPitch, 0, 0);
  rig.headGroup.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
  rig.leftEar.rotation.z = pose.leftEarRoll;
  rig.rightEar.rotation.z = pose.rightEarRoll;
  rig.leftEye.scale.y = pose.eyeScaleY;
  rig.rightEye.scale.y = pose.eyeScaleY;
  rig.leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
  rig.rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
  rig.tailPivot.rotation.set(0.28, pose.tailYaw, 0);
}

class SharedMeowhubRoomPreviewPool {
  private entries = new Map<number, RoomPreviewEntry>();
  private scenes = new Map<SpeakingClubThemeId, BuiltRoomPreviewScene>();
  private renderer: THREE.WebGLRenderer | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private mats: CatMaterialLibrary | null = null;
  private maxAniso = 1;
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
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = false;
      renderer.setPixelRatio(cap.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(400, 225, false);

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
      this.maxAniso = maxAniso;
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

  private getOrBuildScene(themeId: SpeakingClubThemeId): BuiltRoomPreviewScene | null {
    const existing = this.scenes.get(themeId);
    if (existing) return existing;
    if (!this.mats || !this.envRT) return null;

    const roomSpec = getSpeakingClubRoomByTheme(themeId);
    const scene = new THREE.Scene();
    scene.environment = this.envRT.texture;

    const env = buildMeowhubBreakoutEnvironment(this.mats, themeId, this.maxAniso);
    scene.add(env.root);

    const { mood } = env;
    scene.background = new THREE.Color(mood.skyHex);
    scene.fog = new THREE.Fog(mood.fogHex, mood.fogNear, mood.fogFar);
    scene.environmentIntensity = mood.envIntensity;

    const hemi = new THREE.HemisphereLight(mood.hemiSkyHex, mood.hemiGroundHex, mood.hemiIntensity);
    const key = new THREE.DirectionalLight(mood.sunHex, mood.sunIntensity);
    key.position.set(...mood.sunPosition);
    const rim = new THREE.DirectionalLight(0xa7f3d0, 0.45);
    rim.position.set(-7, 6, -8);
    scene.add(hemi, key, rim);

    const hostARig = buildCatRig(this.mats, 'companionA');
    hostARig.highlightRing.visible = false;
    hostARig.pointerStick.visible = false;
    const hostBRig = buildCatRig(this.mats, 'companionB');
    hostBRig.highlightRing.visible = false;
    hostBRig.pointerStick.visible = false;

    const [hostA, hostB] = roomSpec.coHosts;
    hostARig.applyAppearance({
      persona: hostA.catPersona,
      equippedOutfits: hostA.equippedOutfits,
    });
    hostBRig.applyAppearance({
      persona: hostB.catPersona,
      equippedOutfits: hostB.equippedOutfits,
    });
    scene.add(hostARig.root, hostBRig.root);

    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
    const baseCamPos = new THREE.Vector3(
      roomSpec.spawn.position.x + roomSpec.cameraOffset.x * 1.15,
      roomSpec.cameraOffset.y * 1.06,
      roomSpec.spawn.position.z + roomSpec.cameraOffset.z * 1.15
    );
    const baseTargetPos = new THREE.Vector3(
      roomSpec.cameraTargetOffset.x,
      roomSpec.cameraTargetOffset.y + 0.15,
      roomSpec.cameraTargetOffset.z - 0.65
    );
    camera.position.copy(baseCamPos);
    camera.lookAt(baseTargetPos);
    camera.updateProjectionMatrix();

    const built: BuiltRoomPreviewScene = {
      themeId,
      roomSpec,
      scene,
      camera,
      env,
      hostARig,
      hostBRig,
      baseCamPos,
      baseTargetPos,
      dispose: () => {
        hostARig.dispose();
        hostBRig.dispose();
        env.dispose();
      },
    };
    this.scenes.set(themeId, built);
    return built;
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

    const anyDirty = Array.from(this.entries.values()).some((e) => e.dirty);
    const anyActive = Array.from(this.entries.values()).some(
      (e) => e.visible && !e.reducedMotion
    );
    if (!anyDirty && !anyActive) return;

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

      const shouldRender = entry.dirty || (entry.visible && !entry.reducedMotion);
      if (!shouldRender) continue;

      const built = this.getOrBuildScene(entry.themeId);
      if (!built) continue;

      const cssW = Math.max(220, Math.min(560, Math.round(entry.cssWidth || 384)));
      const cssH = Math.max(124, Math.min(315, Math.round(entry.cssHeight || Math.round((cssW * 9) / 16))));
      const pixelW = Math.max(240, Math.min(720, Math.round(cssW * dpr)));
      const pixelH = Math.max(135, Math.min(405, Math.round(cssH * dpr)));

      if (entry.canvas.width !== pixelW || entry.canvas.height !== pixelH) {
        entry.canvas.width = pixelW;
        entry.canvas.height = pixelH;
      }

      if (
        this.renderer.domElement.width !== pixelW ||
        this.renderer.domElement.height !== pixelH
      ) {
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(pixelW / dpr, pixelH / dpr, false);
      }

      const aspect = pixelW / pixelH;
      if (Math.abs(built.camera.aspect - aspect) > 0.01) {
        built.camera.aspect = aspect;
        built.camera.updateProjectionMatrix();
      }

      const frame = evaluateMeowhubRoomPreviewFrame(
        entry.themeId,
        elapsedSec,
        entry.hoverBlend,
        entry.reducedMotion
      );

      const [hostA, hostB] = built.roomSpec.coHosts;
      applyHostPose(
        built.hostARig,
        hostA.anchorPos.x,
        hostA.anchorPos.y,
        hostA.anchorPos.z,
        hostA.anchorYaw,
        frame.hostA
      );
      applyHostPose(
        built.hostBRig,
        hostB.anchorPos.x,
        hostB.anchorPos.y,
        hostB.anchorPos.z,
        hostB.anchorYaw,
        frame.hostB
      );

      built.env.updateIdle(frame.envElapsedSec, entry.reducedMotion);

      built.camera.position.set(
        built.baseCamPos.x + frame.cameraDriftX,
        built.baseCamPos.y + frame.cameraDriftY,
        built.baseCamPos.z + frame.cameraDriftZ
      );
      built.camera.lookAt(
        built.baseTargetPos.x + frame.targetDriftX,
        built.baseTargetPos.y + frame.targetDriftY,
        built.baseTargetPos.z
      );

      this.renderer.toneMappingExposure = built.env.mood.exposure;
      this.renderer.render(built.scene, built.camera);

      if (!entry.ctx2d) {
        entry.ctx2d = entry.canvas.getContext('2d');
      }
      if (entry.ctx2d) {
        entry.ctx2d.drawImage(this.renderer.domElement, 0, 0, pixelW, pixelH);
      }

      if (entry.dirty) {
        entry.dirty = false;
        entry.onReady?.();
      }

      if (entry.visible && !entry.reducedMotion) {
        needsMoreFrames = true;
      }
    }

    if (needsMoreFrames) {
      this.scheduleNextTick(false);
    }
  }

  public register(reg: MeowhubRoomPreviewRegistration): () => void {
    this.bindVisibilityListener();
    const existing = this.entries.get(reg.id);
    const entry: RoomPreviewEntry = {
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

  public update(
    id: number,
    patch: Partial<
      Pick<
        MeowhubRoomPreviewRegistration,
        'visible' | 'hovered' | 'reducedMotion' | 'cssWidth' | 'cssHeight'
      >
    >
  ) {
    const entry = this.entries.get(id);
    if (!entry) return;
    let changed = false;

    if (patch.visible !== undefined && patch.visible !== entry.visible) {
      entry.visible = patch.visible;
      if (patch.visible) {
        entry.dirty = true;
      }
      changed = true;
    }
    if (patch.hovered !== undefined && patch.hovered !== entry.hovered) {
      entry.hovered = patch.hovered;
      changed = true;
    }
    if (patch.reducedMotion !== undefined && patch.reducedMotion !== entry.reducedMotion) {
      entry.reducedMotion = patch.reducedMotion;
      entry.dirty = true;
      changed = true;
    }
    if (patch.cssWidth !== undefined && Math.abs(patch.cssWidth - entry.cssWidth) > 4) {
      entry.cssWidth = patch.cssWidth;
      entry.dirty = true;
      changed = true;
    }
    if (patch.cssHeight !== undefined && Math.abs(patch.cssHeight - entry.cssHeight) > 4) {
      entry.cssHeight = patch.cssHeight;
      entry.dirty = true;
      changed = true;
    }

    if (changed) {
      this.scheduleNextTick(true);
    }
  }

  private disposeAllResources() {
    for (const built of this.scenes.values()) {
      built.dispose();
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

let sharedRoomPool: SharedMeowhubRoomPreviewPool | null = null;

export function getSharedMeowhubRoomPreviewPool(): SharedMeowhubRoomPreviewPool {
  if (!sharedRoomPool) {
    sharedRoomPool = new SharedMeowhubRoomPreviewPool();
  }
  return sharedRoomPool;
}
