import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Crosshair, Maximize2, Minimize2 } from 'lucide-react';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { CatHeadAvatar } from '../components/CatHeadAvatar';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, CatRig } from './catModel';

export type HeroCatCommandId = 'idle' | 'jump' | 'yarn' | 'meow';

export interface HeroCatCommandState {
  id: HeroCatCommandId;
  nonce: number;
}

interface HeroCatWorldCanvasProps {
  command: HeroCatCommandState;
  persona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  onCatTap?: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const HeroCatWorldCanvas: React.FC<HeroCatWorldCanvasProps> = ({
  command,
  persona = 'classic',
  equippedOutfits = [],
  reducedMotion = false,
  staticSceneMode = false,
  onCatTap,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CatRig | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const commandRef = useRef<{ id: HeroCatCommandId; timer: number; duration: number }>({
    id: 'idle',
    timer: 0,
    duration: 1.4,
  });
  const lastNonceRef = useRef<number>(command.nonce);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [useStaticFallback, setUseStaticFallback] = useState<boolean>(
    () => staticSceneMode || (typeof document !== 'undefined' && detectSoftwareWebGL())
  );
  const [contextLost, setContextLost] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (staticSceneMode) {
      setUseStaticFallback(true);
      return;
    }
    setUseStaticFallback(typeof document !== 'undefined' && detectSoftwareWebGL());
  }, [staticSceneMode]);

  useEffect(() => {
    if (command.nonce === lastNonceRef.current) return;
    lastNonceRef.current = command.nonce;
    const duration =
      command.id === 'jump'
        ? 1.25
        : command.id === 'yarn'
          ? 1.55
          : command.id === 'meow'
            ? 1.05
            : 0;
    commandRef.current = {
      id: command.id,
      timer: duration,
      duration,
    };
  }, [command]);

  useEffect(() => {
    if (useStaticFallback || contextLost) return;
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseStaticFallback(true);
      return;
    }

    const width = Math.max(240, container.clientWidth || 440);
    const height = Math.max(220, container.clientHeight || 380);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xeef8f2, 7.5, 16);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xe0f7ec, 0xf1f5f9, 1.05);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.6);
    keyLight.position.set(3.8, 5.6, 4.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3.4;
      keyLight.shadow.camera.right = 3.4;
      keyLight.shadow.camera.top = 3.4;
      keyLight.shadow.camera.bottom = -3.4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    const fillLight = new THREE.DirectionalLight(0xd1fae5, 0.72);
    fillLight.position.set(-3.4, 2.6, 2.8);
    const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.65);
    rimLight.position.set(0.4, 3.6, -4.2);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 30);
    camera.position.set(0.45, 2.15, 5.05);
    camera.lookAt(0, 0.78, 0);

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

    const catMats = createCatMaterialLibrary(
      Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1)
    );

    // ------------------------------------------------------------------
    // Miniature Live Meowland Plaza (Stone Terrace, Shrubs, Box, Yarn)
    // ------------------------------------------------------------------
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const plazaMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, metalness: 0.02 })
    );
    const plazaEdgeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xa7f3d0, roughness: 0.62, metalness: 0.05 })
    );
    const shrubLeafMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.76, metalness: 0.02 })
    );
    const planterMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55, metalness: 0.08 })
    );

    // Plaza Terrace Base grounded at y = 0
    const plazaDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.65, 2.8, 0.22, 48)),
      plazaMat
    );
    plazaDisc.position.y = -0.11;
    plazaDisc.receiveShadow = true;
    worldGroup.add(plazaDisc);

    const plazaRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(2.05, 2.22, 48)),
      plazaEdgeMat
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.006;
    worldGroup.add(plazaRing);

    // Composite Planter Shrubs flanking backdrop
    const makeShrub = (x: number, z: number, scale: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.scale.setScalar(scale);

      const pot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 16)),
        planterMat
      );
      pot.position.y = 0.14;
      pot.castShadow = true;
      pot.receiveShadow = true;

      const bushMain = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.28, 16, 14)),
        shrubLeafMat
      );
      bushMain.position.y = 0.42;
      bushMain.castShadow = true;

      const bushTop = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.18, 14, 12)),
        plazaEdgeMat
      );
      bushTop.position.set(0.12, 0.56, 0.04);
      bushTop.castShadow = true;

      g.add(pot, bushMain, bushTop);
      return g;
    };
    worldGroup.add(makeShrub(-1.75, -1.25, 1.05), makeShrub(1.75, -1.18, 0.92));

    // Composite Mint Cardboard Box (Left-front of plaza so cat jumps cleanly over it)
    const boxGroup = new THREE.Group();
    boxGroup.position.set(-0.92, 0, 0.22);
    boxGroup.rotation.y = 0.26;
    const bw = 0.88;
    const bh = 0.46;
    const bd = 0.78;
    const bt = 0.04;
    const boxMainMat = catMats.mintPrimary;
    const boxTrimMat = catMats.mintEdge;

    const bFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bt, bd)), boxMainMat);
    bFloor.position.y = bt / 2;
    const bFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, bt)), boxMainMat);
    bFront.position.set(0, bh / 2, bd / 2 - bt / 2);
    bFront.castShadow = true;
    bFront.receiveShadow = true;
    const bBack = bFront.clone();
    bBack.position.z = -bd / 2 + bt / 2;
    const bLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bt, bh, bd - bt * 2)), boxTrimMat);
    bLeft.position.set(-bw / 2 + bt / 2, bh / 2, 0);
    bLeft.castShadow = true;
    const bRight = bLeft.clone();
    bRight.position.x = bw / 2 - bt / 2;

    const flapF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, 0.03, 0.2)), boxMainMat);
    flapF.position.set(0, bh + 0.02, bd / 2 + 0.06);
    flapF.rotation.x = 0.55;
    flapF.castShadow = true;
    const flapB = flapF.clone();
    flapB.position.z = -bd / 2 - 0.06;
    flapB.rotation.x = -0.55;

    boxGroup.add(bFloor, bFront, bBack, bLeft, bRight, flapF, flapB);
    worldGroup.add(boxGroup);

    // Composite Coral-Amber Yarn Ball (Front-right of plaza for rolling physics)
    const yarnGroup = new THREE.Group();
    const yarnHomeX = 1.02;
    const yarnHomeZ = 0.55;
    const yarnRadius = 0.24;
    yarnGroup.position.set(yarnHomeX, yarnRadius, yarnHomeZ);

    const yarnCoralMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.78, metalness: 0.04 })
    );
    const yarnAmberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.72, metalness: 0.04 })
    );
    const yarnCore = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(yarnRadius, 22, 18)),
      yarnCoralMat
    );
    yarnCore.castShadow = true;
    yarnCore.receiveShadow = true;
    yarnGroup.add(yarnCore);

    const bandGeo = trackGeo(new THREE.TorusGeometry(yarnRadius * 0.96, 0.036, 10, 28));
    [
      [0.45, 0.2, 0],
      [-0.6, 0.9, 0.3],
      [1.1, -0.4, 0.8],
    ].forEach(([rx, ry, rz], idx) => {
      const band = new THREE.Mesh(bandGeo, idx % 2 === 0 ? yarnAmberMat : yarnCoralMat);
      band.rotation.set(rx, ry, rz);
      yarnGroup.add(band);
    });

    const yarnTrailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -yarnRadius + 0.04, yarnRadius * 0.8),
      new THREE.Vector3(0.22, -yarnRadius + 0.02, yarnRadius + 0.16),
      new THREE.Vector3(0.42, -yarnRadius + 0.015, yarnRadius + 0.06),
    ]);
    const yarnTrail = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(yarnTrailCurve, 14, 0.022, 8, false)),
      yarnCoralMat
    );
    yarnGroup.add(yarnTrail);
    worldGroup.add(yarnGroup);

    // ------------------------------------------------------------------
    // Hero 3D Cat Mascot + Soft Ground Contact Shadow
    // ------------------------------------------------------------------
    const rig = buildCatRig(catMats, 'primary');
    rigRef.current = rig;
    rig.highlightRing.visible = false;
    rig.pointerStick.visible = false;
    rig.applyAppearance({
      persona,
      equippedOutfits,
      sceneProfessorMode: false,
    });
    const catHomeX = 0.25;
    const catHomeZ = 0.12;
    rig.root.position.set(catHomeX, 0, catHomeZ);
    rig.root.rotation.y = -0.18;
    worldGroup.add(rig.root);

    // Meow Sound Ring Accent around head (hidden unless meowing)
    const meowRingGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.026, 10, 36));
    const meowRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0,
      })
    );
    const meowRing = new THREE.Mesh(meowRingGeo, meowRingMat);
    meowRing.position.set(0, 1.35, 0.1);
    meowRing.visible = false;
    rig.root.add(meowRing);

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = Math.max(220, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    let frameId = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed || !renderer) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed || !renderer) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const isReduced = reducedMotionRef.current;
      const pointer = pointerTargetRef.current;

      // Advance active command animation
      const cmd = commandRef.current;
      let progress = 0;
      let activeId: HeroCatCommandId = 'idle';
      if (cmd.timer > 0) {
        cmd.timer = Math.max(0, cmd.timer - dt);
        activeId = cmd.id;
        progress = 1 - cmd.timer / Math.max(0.001, cmd.duration);
        if (cmd.timer === 0) {
          cmd.id = 'idle';
        }
      }

      // 1. Cursor / touch tracking for head & ear tilt
      const targetHeadYaw = pointer.active ? pointer.x * 0.42 : Math.sin(elapsed * 0.8) * 0.08;
      const targetHeadPitch = pointer.active ? -pointer.y * 0.2 : Math.sin(elapsed * 1.1) * 0.03;

      // 2. Natural procedural eye blink (~3.6s cycle)
      const blinkCycle = elapsed % 3.7;
      let eyeScaleY = 1;
      if (!isReduced && blinkCycle > 3.52) {
        const bp = (blinkCycle - 3.52) / 0.18;
        eyeScaleY = 1 - Math.sin(bp * Math.PI) * 0.92;
      }
      rig.leftEye.scale.y = eyeScaleY;
      rig.rightEye.scale.y = eyeScaleY;

      // Default transforms
      let targetCatX = catHomeX;
      let targetCatY = 0;
      let targetCatZ = catHomeZ;
      let targetBodyRotY = -0.18;
      let bodyScaleY = 1;
      let armWave = 0;
      let yarnX = yarnHomeX;
      let yarnZ = yarnHomeZ;
      let yarnRollZ = 0;

      if (activeId === 'jump' && !isReduced) {
        // Parabolic jump from catHome -> over box (-0.92, 0.22) -> back smoothly
        if (progress < 0.52) {
          const u = progress / 0.52;
          targetCatX = THREE.MathUtils.lerp(catHomeX, -1.52, u);
          targetCatZ = THREE.MathUtils.lerp(catHomeZ, 0.34, u);
          targetCatY = Math.sin(u * Math.PI) * 1.18;
          targetBodyRotY = -Math.PI * 0.48;
          bodyScaleY = u < 0.18 ? 0.88 : u > 0.82 ? 0.9 : 1.08;
        } else {
          const u = (progress - 0.52) / 0.48;
          targetCatX = THREE.MathUtils.lerp(-1.52, catHomeX, u);
          targetCatZ = THREE.MathUtils.lerp(0.34, catHomeZ, u);
          targetCatY = Math.sin(u * Math.PI) * 1.12;
          targetBodyRotY = Math.PI * 0.45;
          bodyScaleY = u > 0.85 ? 0.92 : 1.05;
        }
        armWave = Math.sin(progress * Math.PI * 2) * 0.7;
      } else if (activeId === 'yarn' && !isReduced) {
        if (progress < 0.28) {
          const u = progress / 0.28;
          targetCatX = THREE.MathUtils.lerp(catHomeX, 0.62, u);
          targetCatZ = THREE.MathUtils.lerp(catHomeZ, 0.42, u);
          targetBodyRotY = 0.68;
          armWave = Math.sin(u * Math.PI) * 1.1;
        } else {
          const u = (progress - 0.28) / 0.72;
          targetCatX = THREE.MathUtils.lerp(0.62, catHomeX, Math.min(1, u * 1.4));
          targetCatZ = THREE.MathUtils.lerp(0.42, catHomeZ, Math.min(1, u * 1.4));
          targetBodyRotY = THREE.MathUtils.lerp(0.68, -0.18, Math.min(1, u * 1.3));
          // Yarn rolls right then rebounds nicely
          const rollWave = Math.sin(u * Math.PI);
          yarnX = yarnHomeX + rollWave * 0.88;
          yarnZ = yarnHomeZ + Math.sin(u * Math.PI * 2) * 0.16;
          yarnRollZ = -rollWave * 4.8;
        }
      } else if (activeId === 'meow' && !isReduced) {
        const pulse = Math.sin(progress * Math.PI);
        targetCatY = Math.abs(Math.sin(progress * Math.PI * 2)) * 0.14;
        armWave = Math.sin(progress * Math.PI * 3) * 0.85;
        meowRing.visible = true;
        meowRing.scale.setScalar(0.85 + progress * 0.75);
        meowRingMat.opacity = (1 - progress) * 0.72;
        rig.headGroup.rotation.z = Math.sin(progress * Math.PI * 2) * 0.14 * pulse;
      } else {
        meowRing.visible = false;
        meowRingMat.opacity = 0;
        rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, 8, dt);
      }

      if (activeId !== 'meow') {
        meowRing.visible = false;
      }

      if (isReduced) {
        rig.root.position.set(catHomeX, 0, catHomeZ);
        rig.root.rotation.y = -0.18;
        rig.headGroup.rotation.y = pointer.active ? pointer.x * 0.25 : 0;
        rig.headGroup.rotation.x = pointer.active ? -pointer.y * 0.12 : 0;
        yarnGroup.position.set(yarnHomeX, yarnRadius, yarnHomeZ);
      } else {
        rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, targetCatX, 9, dt);
        rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, targetCatY, 14, dt);
        rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, targetCatZ, 9, dt);
        rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, targetBodyRotY, 8, dt);
        rig.bodyPivot.scale.y = THREE.MathUtils.damp(rig.bodyPivot.scale.y, bodyScaleY, 12, dt);

        rig.headGroup.rotation.y = THREE.MathUtils.damp(
          rig.headGroup.rotation.y,
          targetHeadYaw,
          7,
          dt
        );
        rig.headGroup.rotation.x = THREE.MathUtils.damp(
          rig.headGroup.rotation.x,
          targetHeadPitch,
          7,
          dt
        );

        const earPerch = activeId !== 'idle' ? 0.1 : Math.max(0, Math.sin(elapsed * 1.5)) * 0.045;
        rig.leftEar.rotation.z = 0.28 + earPerch + (pointer.active ? -pointer.x * 0.08 : 0);
        rig.rightEar.rotation.z = -0.28 - earPerch * 0.6 + (pointer.active ? -pointer.x * 0.08 : 0);

        rig.tailPivot.rotation.y = Math.sin(elapsed * 2.6) * (activeId !== 'idle' ? 0.42 : 0.2);
        rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -armWave, 10, dt);
        rig.leftArm.rotation.x = THREE.MathUtils.damp(
          rig.leftArm.rotation.x,
          activeId === 'jump' ? -armWave * 0.8 : Math.sin(elapsed * 1.6) * 0.04,
          10,
          dt
        );

        yarnGroup.position.x = THREE.MathUtils.damp(yarnGroup.position.x, yarnX, 9, dt);
        yarnGroup.position.z = THREE.MathUtils.damp(yarnGroup.position.z, yarnZ, 9, dt);
        yarnGroup.rotation.z = THREE.MathUtils.damp(yarnGroup.rotation.z, yarnRollZ, 9, dt);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver?.disconnect();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      }
      rigRef.current = null;
      rig.dispose();
      catMats.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer?.dispose();
    };
  }, [useStaticFallback, contextLost]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.applyAppearance({
      persona,
      equippedOutfits,
      sceneProfessorMode: false,
    });
    rig.pointerStick.visible = false;
  }, [persona, equippedOutfits]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0, active: false };
  };

  return (
    <div
      data-testid="landing-hero-3d-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onCatTap}
      role="img"
      aria-label="Interactive 3D Catenglish mascot standing in a miniature pastel Meowland plaza with a mint box and yarn ball"
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none'
          : 'relative w-full h-full rounded-3xl'
      } cursor-pointer select-none overflow-hidden bg-gradient-to-b from-[#eaf8f0] via-[#f2fbf6] to-[#ffffff]`}
    >
      {useStaticFallback || contextLost ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 gap-4">
          <div className="relative flex items-end justify-center gap-5">
            <div className="w-20 h-14 rounded-xl bg-[#a7f3d0] border-2 border-[#34d399] shadow-xs flex items-center justify-center text-[11px] font-bold text-emerald-950">
              Box
            </div>
            <div
              className={`transition-transform duration-300 ${
                command.id === 'jump'
                  ? '-translate-y-6 scale-105'
                  : command.id === 'meow'
                    ? '-translate-y-2 rotate-3'
                    : ''
              }`}
            >
              <CatHeadAvatar
                role="user"
                persona={persona}
                equippedOutfits={equippedOutfits}
                animateState={command.id === 'meow' ? 'speaking' : 'idle'}
                reducedMotion={reducedMotion}
                className="!w-28 !h-28"
              />
            </div>
            <div
              className={`w-12 h-12 rounded-full bg-gradient-to-br from-rose-400 to-amber-300 border-2 border-rose-500/40 shadow-xs transition-transform duration-500 ${
                command.id === 'yarn' ? 'translate-x-5 rotate-180' : ''
              }`}
            />
          </div>
          <p className="text-xs font-semibold text-emerald-900">
            Tap a command chip or tap the cat
          </p>
        </div>
      ) : (
        <div ref={containerRef} className="w-full h-full" />
      )}

      {/* Top-Right Compact Stage Controls (Center Cat + Full Screen) */}
      <div
        className="absolute top-3 right-3 z-10 flex items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            pointerTargetRef.current = { x: 0, y: 0, active: false };
            commandRef.current = { id: 'idle', timer: 0, duration: 1.4 };
          }}
          aria-label="Center Cat"
          title="Center Cat"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 hover:bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-slate-900 transition-colors"
        >
          <Crosshair className="w-4 h-4 text-emerald-700" />
        </button>
        <button
          type="button"
          data-testid="hero-fullscreen-btn"
          onClick={() => setIsFullscreen((v) => !v)}
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          className={`min-w-[40px] min-h-[40px] rounded-xl border shadow-xs flex items-center justify-center transition-colors ${
            isFullscreen
              ? 'bg-slate-900 border-slate-900 text-[#6ED3A7] hover:bg-slate-800'
              : 'bg-white/95 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-white'
          }`}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};
