import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import {
  createInviteChestFrameState,
  evaluateInviteChestFrame,
  INVITE_CHEST_COIN_COUNT,
  INVITE_CHEST_LOOP_SECONDS,
  INVITE_CHEST_TARGET_FPS,
} from './inviteChestAnimMath';
import { createSafeWebGLRenderer, detectSoftwareWebGL } from './webglLifecycle';

export interface InviteCatChest3DProps {
  catPersona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
}

const FRAME_INTERVAL_MS = 1000 / INVITE_CHEST_TARGET_FPS;
const BG_COLOR_HEX = 0x161e24;

function useSystemReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    setPrefersReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

/**
 * Generates a soft radial contact shadow texture procedurally (zero 404 assets).
 */
function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(6, 10, 14, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 12, 16, 0.34)');
  grad.addColorStop(1, 'rgba(22, 30, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft warm radial inner-glow sprite texture for the opened chest.
 */
function createChestGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(255, 236, 179, 0.92)');
  grad.addColorStop(0.45, 'rgba(110, 231, 183, 0.42)');
  grad.addColorStop(1, 'rgba(22, 30, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface ChestAssembly {
  root: THREE.Group;
  lidPivot: THREE.Group;
  glowMesh: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  innerLight: THREE.PointLight;
  coins: Array<{ group: THREE.Group; materials: THREE.MeshStandardMaterial[] }>;
  dispose: () => void;
}

/**
 * Composite wooden & brushed-bronze reward chest (pivoted cleanly at bottom-center)
 * with hinged domed lid, front clasp plate, warm inner felt liner, soft glow, and
 * 5 beveled stylized medallion coins (zero casino aesthetic / zero real-money markings).
 */
function buildRewardChestAssembly(isSoftwareGl: boolean): ChestAssembly {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c3c28,
      roughness: 0.78,
      metalness: 0.06,
    })
  );
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2619,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a459,
      roughness: 0.28,
      metalness: 0.86,
    })
  );
  const linerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16382f,
      roughness: 0.92,
      metalness: 0.0,
      emissive: 0x10b981,
      emissiveIntensity: 0.12,
    })
  );
  const claspGemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      roughness: 0.18,
      metalness: 0.35,
      emissive: 0x34d399,
      emissiveIntensity: 0.35,
    })
  );

  const root = new THREE.Group();
  const W = 0.62;
  const H = 0.28;
  const D = 0.38;

  // Base wooden box (bottom sits at y = 0)
  const bodyMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, H, D)), woodMat);
  bodyMesh.position.y = H / 2;
  bodyMesh.castShadow = !isSoftwareGl;
  bodyMesh.receiveShadow = !isSoftwareGl;
  root.add(bodyMesh);

  // Subtle recessed top felt liner visible when lid opens
  const liner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(W - 0.08, D - 0.08)),
    linerMat
  );
  liner.rotation.x = -Math.PI / 2;
  liner.position.y = H + 0.004;
  root.add(liner);

  // Bottom plinth trim
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + 0.03, 0.036, D + 0.03)),
    woodDarkMat
  );
  plinth.position.y = 0.018;
  plinth.castShadow = !isSoftwareGl;
  root.add(plinth);

  // Vertical bronze corner straps
  const strapGeo = trackGeo(new THREE.BoxGeometry(0.048, H + 0.012, D + 0.022));
  for (const sx of [-0.23, 0.23]) {
    const strap = new THREE.Mesh(strapGeo, bronzeMat);
    strap.position.set(sx, H / 2, 0);
    strap.castShadow = !isSoftwareGl;
    root.add(strap);
  }

  // Front lip rim band
  const lipBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + 0.026, 0.032, D + 0.026)),
    bronzeMat
  );
  lipBand.position.y = H - 0.014;
  root.add(lipBand);

  // Front clasp backing plate + small emerald diamond stud
  const claspPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.035)),
    bronzeMat
  );
  claspPlate.position.set(0, H - 0.02, D / 2 + 0.018);
  root.add(claspPlate);

  const claspGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.028, 0)),
    claspGemMat
  );
  claspGem.position.set(0, H - 0.02, D / 2 + 0.038);
  claspGem.scale.set(0.85, 1.15, 0.55);
  root.add(claspGem);

  // Hinged domed lid pivoted at rear-top edge (y = H, z = -D/2)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H, -D / 2);
  root.add(lidPivot);

  const lidRadius = D / 2;
  const lidCylGeo = trackGeo(
    new THREE.CylinderGeometry(lidRadius, lidRadius, W, 20, 1, false, 0, Math.PI)
  );
  lidCylGeo.rotateZ(Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidCylGeo, woodMat);
  lidMesh.position.set(0, 0, D / 2);
  lidMesh.castShadow = !isSoftwareGl;
  lidMesh.receiveShadow = !isSoftwareGl;
  lidPivot.add(lidMesh);

  // Curved bronze ribs over the domed lid matching the body straps
  const lidRibGeo = trackGeo(
    new THREE.CylinderGeometry(lidRadius + 0.013, lidRadius + 0.013, 0.048, 20, 1, false, 0, Math.PI)
  );
  lidRibGeo.rotateZ(Math.PI / 2);
  for (const sx of [-0.23, 0.23]) {
    const rib = new THREE.Mesh(lidRibGeo, bronzeMat);
    rib.position.set(sx, 0, D / 2);
    lidPivot.add(rib);
  }

  // Front lid latch nose
  const latchNose = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.042, 0.028)),
    bronzeMat
  );
  latchNose.position.set(0, 0.01, D + 0.012);
  lidPivot.add(latchNose);

  // Rear hinges
  const hingeGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 10));
  hingeGeo.rotateZ(Math.PI / 2);
  for (const hx of [-0.23, 0.23]) {
    const hinge = new THREE.Mesh(hingeGeo, bronzeMat);
    hinge.position.set(hx, 0.005, 0);
    lidPivot.add(hinge);
  }

  // Soft interior glow plane (no harsh glare)
  const glowTex = createChestGlowTexture();
  if (glowTex) textures.push(glowTex);
  const glowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glowTex ?? undefined,
      color: 0xffebb8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  const glowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.76, 0.62)), glowMat);
  glowMesh.position.set(0, H + 0.16, 0.04);
  root.add(glowMesh);

  // Soft warm inner PointLight modulating cleanly with lid open state
  const innerLight = new THREE.PointLight(0xffd782, 0, 2.8, 2);
  innerLight.position.set(0, H + 0.18, 0.08);
  root.add(innerLight);

  // 5 stylized beveled medallion coins (clean star-emerald center, zero dollar/casino symbols)
  const coinBodyGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 24));
  coinBodyGeo.rotateX(Math.PI / 2);
  const coinRimGeo = trackGeo(new THREE.TorusGeometry(0.074, 0.01, 10, 24));
  const coinCoreGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 6));
  coinCoreGeo.rotateX(Math.PI / 2);

  const coins: Array<{ group: THREE.Group; materials: THREE.MeshStandardMaterial[] }> = [];
  for (let i = 0; i < INVITE_CHEST_COIN_COUNT; i++) {
    const group = new THREE.Group();
    group.position.set(0, H, 0);
    group.visible = false;

    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4c563,
        roughness: 0.24,
        metalness: 0.9,
        emissive: 0x996515,
        emissiveIntensity: 0.18,
        transparent: true,
        opacity: 1,
      })
    );
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe49e,
        roughness: 0.16,
        metalness: 0.94,
        emissive: 0xa16207,
        emissiveIntensity: 0.14,
        transparent: true,
        opacity: 1,
      })
    );
    const emblemMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        roughness: 0.22,
        metalness: 0.55,
        emissive: 0x10b981,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 1,
      })
    );

    const disc = new THREE.Mesh(coinBodyGeo, goldMat);
    const rim = new THREE.Mesh(coinRimGeo, rimMat);
    const core = new THREE.Mesh(coinCoreGeo, emblemMat);
    group.add(disc, rim, core);
    root.add(group);
    coins.push({ group, materials: [goldMat, rimMat, emblemMat] });
  }

  return {
    root,
    lidPivot,
    glowMesh,
    glowMat,
    innerLight,
    coins,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export const InviteCatChest3D: React.FC<InviteCatChest3DProps> = ({
  catPersona = 'classic',
  equippedOutfits = [],
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const systemReduced = useSystemReducedMotion();
  const effectiveStatic = Boolean(reducedMotion || systemReduced || staticSceneMode);

  const [contextLost, setContextLost] = useState(false);

  const personaRef = useRef<CatPersonaId>(catPersona);
  personaRef.current = catPersona;
  const outfitsRef = useRef<CatOutfitId[]>(equippedOutfits);
  outfitsRef.current = equippedOutfits;
  const staticRef = useRef<boolean>(effectiveStatic);
  staticRef.current = effectiveStatic;

  const applyAppearanceRef = useRef<(() => void) | null>(null);
  const renderStaticRef = useRef<(() => void) | null>(null);

  // Sync live cat persona / outfit updates without recreating the WebGL context
  useEffect(() => {
    applyAppearanceRef.current?.();
    if (staticRef.current) {
      renderStaticRef.current?.();
    }
  }, [catPersona, equippedOutfits]);

  useEffect(() => {
    if (effectiveStatic) {
      renderStaticRef.current?.();
    }
  }, [effectiveStatic]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createSafeWebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'default',
    });

    if (!renderer) {
      setContextLost(true);
      return;
    }

    setContextLost(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(BG_COLOR_HEX, 1);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('aria-hidden', 'true');
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG_COLOR_HEX);
    scene.fog = new THREE.Fog(BG_COLOR_HEX, 5.2, 11.5);

    // Subtle procedural studio environment for crisp bronze/gold reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const width = Math.max(120, mount.clientWidth || 240);
    const height = Math.max(100, mount.clientHeight || 168);
    renderer.setSize(width, height, false);

    // Close-up portrait framing focused on cat torso, paws, face, and chest arc
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 25);
    camera.position.set(0.32, 1.24, 3.35);
    camera.lookAt(0, 0.96, 0.12);

    // Balanced 3-point + rim studio lighting rig (dark #161e24 silhouette pop)
    const hemi = new THREE.HemisphereLight(0x88b4cc, 0x1a262e, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.42);
    keyLight.position.set(2.4, 3.8, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 0.8;
      keyLight.shadow.camera.far = 12;
      const d = 1.8;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Cool-emerald rim light sculpting ears, whiskers, and chest bevels
    const rimLeft = new THREE.DirectionalLight(0x6ee7b7, 1.08);
    rimLeft.position.set(-2.6, 2.2, -2.1);
    scene.add(rimLeft);

    // Warm subtle amber edge rim opposite side
    const rimRight = new THREE.DirectionalLight(0xfde68a, 0.58);
    rimRight.position.set(2.5, 1.8, -2.4);
    scene.add(rimRight);

    // Subtle dark matte studio plinth floor + contact shadow plane
    const floorGeo = new THREE.CircleGeometry(2.6, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x19232a,
      roughness: 0.92,
      metalness: 0.06,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.01;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex ?? undefined,
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.set(0, 0.004, 0.14);
    scene.add(contactShadow);

    // Canonical Catenglish character rig
    const maxAniso = isSoftwareGl
      ? 1
      : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mats = createCatMaterialLibrary(maxAniso);
    const rig = buildCatRig(mats, 'primary');
    rig.highlightRing.visible = false;
    rig.root.rotation.y = -0.14;
    scene.add(rig.root);

    const applyAppearance = () => {
      rig.applyAppearance({
        persona: personaRef.current,
        equippedOutfits: outfitsRef.current,
      });
    };
    applyAppearance();
    applyAppearanceRef.current = applyAppearance;

    // Reward chest mounted cleanly inside cat bodyPivot so paws & chest move as one
    const chest = buildRewardChestAssembly(isSoftwareGl);
    rig.bodyPivot.add(chest.root);

    // Pre-allocated animation state (zero per-frame GC)
    const frameState = createInviteChestFrameState();

    const applyPose = (phase01: number, isStaticPose: boolean) => {
      evaluateInviteChestFrame(phase01, isStaticPose, frameState);

      rig.bodyPivot.position.y = frameState.bodyBobY;
      rig.bodyPivot.rotation.x = frameState.bodyLeanX;
      rig.headGroup.rotation.x = frameState.headPitch;
      rig.headGroup.rotation.y = frameState.headYaw;

      rig.leftArm.rotation.x = frameState.leftArmRotX;
      rig.leftArm.rotation.z = frameState.leftArmRotZ;
      rig.rightArm.rotation.x = frameState.rightArmRotX;
      rig.rightArm.rotation.z = frameState.rightArmRotZ;

      rig.leftEar.rotation.z = 0.08 + frameState.earPerk;
      rig.rightEar.rotation.z = -0.08 - frameState.earPerk;
      rig.tailPivot.rotation.y = frameState.tailSwayY;
      rig.leftEye.scale.y = frameState.eyeScaleY;
      rig.rightEye.scale.y = frameState.eyeScaleY;

      chest.root.position.set(0, frameState.chestY, frameState.chestZ);
      chest.root.rotation.x = frameState.chestTiltX;
      chest.lidPivot.rotation.x = frameState.lidOpenRad;

      chest.glowMat.opacity = frameState.glowIntensity * 0.72;
      chest.innerLight.intensity = frameState.glowIntensity * 1.85;
      chest.glowMesh.visible = frameState.glowIntensity > 0.01;

      for (let i = 0; i < INVITE_CHEST_COIN_COUNT; i++) {
        const cState = frameState.coins[i];
        const coinObj = chest.coins[i];
        coinObj.group.visible = cState.opacity > 0.01;
        if (!coinObj.group.visible) continue;
        coinObj.group.position.set(cState.x, 0.28 + cState.y, cState.z);
        coinObj.group.rotation.set(cState.rotX, cState.rotY, cState.rotZ);
        coinObj.group.scale.setScalar(cState.scale);
        for (let m = 0; m < coinObj.materials.length; m++) {
          coinObj.materials[m].opacity = cState.opacity;
        }
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let isVisible = true;
    let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;
    let contextIsLost = false;
    let rafId = 0;
    let timerId = 0;
    let lastTickMs = 0;
    let elapsedSec = 0;

    const renderFrame = (phase01: number, isStaticPose: boolean) => {
      if (disposed || contextIsLost) return;
      applyPose(phase01, isStaticPose);
      renderer.render(scene, camera);
    };

    const scheduleAfterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 6);
      } else {
        timerId = window.setTimeout(cb, 80);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = 0;
      }
    };

    const tick = (nowMs: number) => {
      if (disposed || contextIsLost || !isVisible || isPageHidden) {
        rafId = 0;
        return;
      }
      if (staticRef.current) {
        renderFrame(0, true);
        rafId = 0;
        return;
      }

      if (!lastTickMs) lastTickMs = nowMs;
      const dtMs = nowMs - lastTickMs;

      if (dtMs >= FRAME_INTERVAL_MS || isSoftwareGl) {
        const clampedDtSec = Math.min(0.1, Math.max(0, dtMs / 1000));
        elapsedSec = (elapsedSec + clampedDtSec) % INVITE_CHEST_LOOP_SECONDS;
        lastTickMs = nowMs;
        renderFrame(elapsedSec / INVITE_CHEST_LOOP_SECONDS, false);
        if (isSoftwareGl) {
          scheduleAfterDraw(() => tick(performance.now()));
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const startOrRenderOnce = () => {
      stopLoop();
      if (disposed || contextIsLost || !isVisible || isPageHidden) return;
      if (staticRef.current) {
        renderFrame(0, true);
      } else {
        lastTickMs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    renderStaticRef.current = () => {
      stopLoop();
      renderFrame(0, true);
    };

    // Initial render immediately
    startOrRenderOnce();

    const onVisibilityChange = () => {
      isPageHidden = document.hidden;
      if (isPageHidden) {
        stopLoop();
      } else {
        startOrRenderOnce();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (!isVisible) {
            stopLoop();
          } else {
            startOrRenderOnce();
          }
        },
        { rootMargin: '60px' }
      );
      intersectionObserver.observe(mount);
    }

    let resizeObserver: ResizeObserver | null = null;
    const handleResize = () => {
      if (disposed) return;
      const nextW = Math.max(120, mount.clientWidth || 240);
      const nextH = Math.max(100, mount.clientHeight || 168);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
      if (staticRef.current) {
        renderFrame(0, true);
      }
    };
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(mount);
    }

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      contextIsLost = true;
      stopLoop();
      setContextLost(true);
    };
    const onContextRestored = () => {
      contextIsLost = false;
      setContextLost(false);
      startOrRenderOnce();
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    return () => {
      disposed = true;
      stopLoop();
      applyAppearanceRef.current = null;
      renderStaticRef.current = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      rig.bodyPivot.remove(chest.root);
      chest.dispose();
      rig.dispose();
      mats.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex?.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === mount) {
        mount.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      data-testid="invite-chest-3d"
      className={`relative overflow-hidden rounded-2xl bg-[#161e24] ${className}`}
    >
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-[#161e24] border border-slate-700/50 rounded-2xl"
        >
          <span className="text-[11px] font-semibold tracking-wide text-slate-400">
            3D Studio
          </span>
        </div>
      )}
    </div>
  );
};
