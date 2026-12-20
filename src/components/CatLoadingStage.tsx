import React, { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE_NS from 'three';
import { useI18n } from '../context/I18nContext';
import {
  computeLoaderCameraDistance,
  evaluateTailRingPoint,
  getLoaderStatusPhrase,
  LOADER_TAIL_ROOT_FRACTION,
  LoaderSpringState,
  resolveLoaderProgressState,
  stepLoaderSpring,
} from '../three/catLoaderMath';

export interface CatLoadingStageProps {
  /** Optional custom loading status message. When omitted, friendly playful phrases rotate calmly. */
  label?: string;
  /** Optional determinate progress [0..100]. When omitted, tail sweeps smoothly in playful cycles. */
  progress?: number;
  /** Optional override for reduced motion testing/settings. */
  reducedMotion?: boolean;
  /** Test hook preserved from ViewLoadingFallback. */
  testId?: string;
}

type ThreeLoaderModules = [
  typeof THREE_NS,
  {
    RoomEnvironment: typeof import('three/addons/environments/RoomEnvironment.js').RoomEnvironment;
  },
];

let cachedThreeLoaderModules: Promise<ThreeLoaderModules> | null = null;

function loadThreeModules(): Promise<ThreeLoaderModules> {
  if (!cachedThreeLoaderModules) {
    cachedThreeLoaderModules = Promise.all([
      import('three'),
      import('three/addons/environments/RoomEnvironment.js'),
    ]);
  }
  return cachedThreeLoaderModules;
}

function probeWebGLCapability(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

function usePrefersReducedMotion(override?: boolean): boolean {
  const [systemPrefers, setSystemPrefers] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefers(e.matches);
    setSystemPrefers(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return Boolean(override || systemPrefers);
}

const TAIL_RING_RADIUS = 1.42;
const TAIL_TUBE_SEGMENTS = 200;
const TAIL_RADIAL_SEGMENTS = 14;
const PROGRESS_TUBE_SEGMENTS = 160;
const PROGRESS_RADIAL_SEGMENTS = 10;

export const CatLoadingStage: React.FC<CatLoadingStageProps> = ({
  label,
  progress,
  reducedMotion: reducedMotionOverride,
  testId = 'view-loading-fallback',
}) => {
  const { t, locale } = useI18n();
  const reducedMotion = usePrefersReducedMotion(reducedMotionOverride);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number | undefined>(progress);
  progressRef.current = progress;
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const tapBurstRef = useRef(0);
  const tapCountRef = useRef(0);
  const requestOnDemandRenderRef = useRef<(() => void) | null>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [restoreNonce, setRestoreNonce] = useState(0);
  const [statusLine, setStatusLine] = useState(() => getLoaderStatusPhrase(0, label));
  const [tapHintActive, setTapHintActive] = useState(false);

  // Sync status line calmly without forcing re-renders every frame
  useEffect(() => {
    setStatusLine(getLoaderStatusPhrase(0, label));
    if (label?.trim() || reducedMotion) return;

    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const elapsedSec = (performance.now() - startedAt) / 1000;
      setStatusLine(getLoaderStatusPhrase(elapsedSec, label));
    }, 1850);
    return () => window.clearInterval(timer);
  }, [label, reducedMotion]);

  // Re-render stationary 3D pose on demand when progress updates in reducedMotion mode
  useEffect(() => {
    requestOnDemandRenderRef.current?.();
  }, [progress, reducedMotion]);

  const handlePlayfulTap = useCallback(() => {
    if (reducedMotionRef.current) return;
    tapBurstRef.current = 1.0;
    tapCountRef.current += 1;
    setTapHintActive(true);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handlePlayfulTap();
      }
    },
    [handlePlayfulTap]
  );

  // Sole 3D Three.js cat + orbiting/arcing 3D tail loader (dynamic import, full cleanup)
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const capability = probeWebGLCapability();
    if (!capability.supported) {
      setWebglReady(false);
      return;
    }

    let cancelled = false;
    let frameId = 0;
    let renderer: THREE_NS.WebGLRenderer | null = null;
    let envRT: THREE_NS.WebGLRenderTarget | null = null;
    const disposablesGeo: THREE_NS.BufferGeometry[] = [];
    const disposablesMat: THREE_NS.Material[] = [];
    const disposablesTex: THREE_NS.Texture[] = [];

    const trackGeo = <T extends THREE_NS.BufferGeometry>(g: T): T => {
      disposablesGeo.push(g);
      return g;
    };
    const trackMat = <T extends THREE_NS.Material>(m: T): T => {
      disposablesMat.push(m);
      return m;
    };
    const trackTex = <T extends THREE_NS.Texture>(t: T): T => {
      disposablesTex.push(t);
      return t;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (frameId) {
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        frameId = 0;
      }
      setContextLost(true);
      setWebglReady(false);
    };

    const onContextRestored = () => {
      setContextLost(false);
      setRestoreNonce((n) => n + 1);
    };

    let removeResize: (() => void) | null = null;

    async function mountThreeStage() {
      const [THREE, { RoomEnvironment }] = await loadThreeModules();

      if (cancelled || !host) return;

      const isSoftwareGl = capability.isSoftwareGl;
      const width = Math.max(host.clientWidth || window.innerWidth, 1);
      const height = Math.max(host.clientHeight || window.innerHeight, 1);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const dom = renderer.domElement;
      dom.style.width = '100%';
      dom.style.height = '100%';
      dom.style.display = 'block';
      dom.addEventListener('webglcontextlost', onContextLost);
      dom.addEventListener('webglcontextrestored', onContextRestored);
      host.innerHTML = '';
      host.appendChild(dom);

      const scene = new THREE.Scene();

      // Procedural Studio Reflection Environment (disposed cleanly on unmount)
      const roomEnv = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();

      // Responsive Studio Camera framed identically on desktop & 375x812 portrait mobile
      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
      const updateCameraFraming = (w: number, h: number) => {
        const aspect = w / Math.max(h, 1);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        const dist = computeLoaderCameraDistance(aspect, 38);
        camera.position.set(0, dist * 0.49, dist * 0.87);
        camera.lookAt(0, 0.46, 0);
      };
      updateCameraFraming(width, height);

      // 3-Point Warm Daylight Lighting Rig
      const hemi = new THREE.HemisphereLight(0xfffdf5, 0xd8eee2, 1.15);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.4);
      keyLight.position.set(2.8, 5.2, 3.6);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.6;
      keyLight.shadow.camera.right = 2.6;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -2.6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xd2f4e6, 0.68);
      rimLight.position.set(-3.2, 2.4, -3.5);
      scene.add(rimLight);

      // Soft Floor Contact Shadow Texture (procedural, zero external URL)
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = 128;
      shadowCanvas.height = 128;
      const sCtx = shadowCanvas.getContext('2d');
      if (sCtx) {
        const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
        grad.addColorStop(0, 'rgba(30, 58, 50, 0.34)');
        grad.addColorStop(0.55, 'rgba(30, 58, 50, 0.14)');
        grad.addColorStop(1, 'rgba(30, 58, 50, 0)');
        sCtx.fillStyle = grad;
        sCtx.fillRect(0, 0, 128, 128);
      }
      const shadowTex = trackTex(new THREE.CanvasTexture(shadowCanvas));
      shadowTex.colorSpace = THREE.SRGBColorSpace;

      const shadowMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.78,
        })
      );
      const contactShadow = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.72, 1.56)),
        shadowMat
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.005;
      scene.add(contactShadow);

      // Subtle Daylight Shadow Receiver Pedestal Disc
      const stageFloorMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe6f2ec,
          roughness: 0.94,
          metalness: 0.0,
          transparent: true,
          opacity: 0.55,
        })
      );
      const stageFloor = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(1.78, 64)),
        stageFloorMat
      );
      stageFloor.rotation.x = -Math.PI / 2;
      stageFloor.position.y = 0.001;
      stageFloor.receiveShadow = true;
      scene.add(stageFloor);

      // Shared Cat Material Library
      const whiteFurMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.03 })
      );
      const creamPatchMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xfef8ec, roughness: 0.78, metalness: 0.02 })
      );
      const navyFurMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x253248, roughness: 0.64, metalness: 0.05 })
      );
      const coralPinkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf4726c, roughness: 0.58, metalness: 0.04 })
      );
      const blushMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfda4af,
          roughness: 0.7,
          metalness: 0.0,
          transparent: true,
          opacity: 0.75,
        })
      );
      const eyeDarkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.08 })
      );
      const eyeSparkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const mintCollarMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.42, metalness: 0.12 })
      );
      const goldBellMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2, metalness: 0.88 })
      );
      const whiskerMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.05 })
      );

      // Composite Stylized Cat Group (12+ parts, grounded at bottom-center)
      const catRoot = new THREE.Group();
      scene.add(catRoot);

      const bodyPivot = new THREE.Group();
      catRoot.add(bodyPivot);

      const torsoProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.3, 0.02),
        new THREE.Vector2(0.43, 0.14),
        new THREE.Vector2(0.45, 0.34),
        new THREE.Vector2(0.41, 0.56),
        new THREE.Vector2(0.34, 0.76),
        new THREE.Vector2(0.24, 0.88),
        new THREE.Vector2(0.0, 0.91),
      ];
      const torsoMesh = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(torsoProfile, 28)),
        whiteFurMat
      );
      torsoMesh.scale.set(1.02, 1.0, 0.94);
      torsoMesh.castShadow = true;
      torsoMesh.receiveShadow = true;
      bodyPivot.add(torsoMesh);

      // Soft Belly Patch
      const bellyMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.3, 22, 18)),
        creamPatchMat
      );
      bellyMesh.scale.set(0.86, 1.08, 0.48);
      bellyMesh.position.set(0, 0.38, 0.25);
      bodyPivot.add(bellyMesh);

      // Mint Collar + Gold Bell Accent
      const collarMesh = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.275, 0.036, 14, 36)),
        mintCollarMat
      );
      collarMesh.rotation.x = Math.PI / 2 - 0.08;
      collarMesh.position.set(0, 0.78, 0.04);
      collarMesh.castShadow = true;
      bodyPivot.add(collarMesh);

      const bellMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.068, 18, 14)),
        goldBellMat
      );
      bellMesh.position.set(0, 0.72, 0.31);
      bellMesh.castShadow = true;
      bodyPivot.add(bellMesh);

      // Tucked Paws & Haunches
      const pawGeo = trackGeo(new THREE.SphereGeometry(0.115, 18, 14));
      for (const side of [-1, 1]) {
        const frontPaw = new THREE.Mesh(pawGeo, whiteFurMat);
        frontPaw.scale.set(0.95, 0.82, 1.32);
        frontPaw.position.set(side * 0.21, 0.1, 0.34);
        frontPaw.castShadow = true;
        bodyPivot.add(frontPaw);

        const haunch = new THREE.Mesh(pawGeo, whiteFurMat);
        haunch.scale.set(1.2, 1.15, 1.38);
        haunch.position.set(side * 0.33, 0.16, 0.03);
        haunch.castShadow = true;
        bodyPivot.add(haunch);
      }

      // Expressive Head Group
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.94, 0.04);
      bodyPivot.add(headGroup);

      const headSphere = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.41, 28, 24)),
        whiteFurMat
      );
      headSphere.scale.set(1.08, 0.94, 0.96);
      headSphere.position.y = 0.22;
      headSphere.castShadow = true;
      headGroup.add(headSphere);

      const cheekPuffGeo = trackGeo(new THREE.SphereGeometry(0.16, 16, 14));
      for (const side of [-1, 1]) {
        const puff = new THREE.Mesh(cheekPuffGeo, creamPatchMat);
        puff.scale.set(1.1, 0.85, 0.82);
        puff.position.set(side * 0.11, 0.14, 0.33);
        headGroup.add(puff);
      }

      // Ears (Left White, Right Catenglish Signature Navy)
      const outerEarGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.34, 20));
      const innerEarGeo = trackGeo(new THREE.ConeGeometry(0.088, 0.21, 16));

      const leftEar = new THREE.Group();
      leftEar.position.set(-0.24, 0.51, 0.02);
      leftEar.rotation.z = 0.26;
      leftEar.rotation.x = 0.08;
      const leftOuterEar = new THREE.Mesh(outerEarGeo, whiteFurMat);
      leftOuterEar.position.y = 0.14;
      leftOuterEar.castShadow = true;
      const leftInnerEar = new THREE.Mesh(innerEarGeo, coralPinkMat);
      leftInnerEar.position.set(0, 0.12, 0.055);
      leftEar.add(leftOuterEar, leftInnerEar);
      headGroup.add(leftEar);

      const rightEar = new THREE.Group();
      rightEar.position.set(0.24, 0.51, 0.02);
      rightEar.rotation.z = -0.26;
      rightEar.rotation.x = 0.08;
      const rightOuterEar = new THREE.Mesh(outerEarGeo, navyFurMat);
      rightOuterEar.position.y = 0.14;
      rightOuterEar.castShadow = true;
      const rightInnerEar = new THREE.Mesh(innerEarGeo, coralPinkMat);
      rightInnerEar.position.set(0, 0.12, 0.055);
      rightEar.add(rightOuterEar, rightInnerEar);
      headGroup.add(rightEar);

      // Glossy Expressive Eyes + Catchlights
      const eyeBallGeo = trackGeo(new THREE.SphereGeometry(0.068, 18, 14));
      const catchGeo = trackGeo(new THREE.SphereGeometry(0.022, 12, 10));

      const makeEye = (side: -1 | 1) => {
        const g = new THREE.Group();
        g.position.set(side * 0.165, 0.25, 0.355);
        const ball = new THREE.Mesh(eyeBallGeo, eyeDarkMat);
        ball.scale.set(0.95, 1.1, 0.72);
        const catchMain = new THREE.Mesh(catchGeo, eyeSparkMat);
        catchMain.position.set(-0.018, 0.024, 0.044);
        const catchTiny = new THREE.Mesh(catchGeo, eyeSparkMat);
        catchTiny.scale.setScalar(0.55);
        catchTiny.position.set(0.02, -0.018, 0.045);
        g.add(ball, catchMain, catchTiny);
        headGroup.add(g);
        return g;
      };
      const leftEye = makeEye(-1);
      const rightEye = makeEye(1);

      // Coral Pink Nose & Cheek Blushes
      const noseMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.044, 14, 12)),
        coralPinkMat
      );
      noseMesh.scale.set(1.22, 0.85, 0.75);
      noseMesh.position.set(0, 0.175, 0.415);
      headGroup.add(noseMesh);

      const blushGeo = trackGeo(new THREE.SphereGeometry(0.065, 14, 12));
      for (const side of [-1, 1]) {
        const blush = new THREE.Mesh(blushGeo, blushMat);
        blush.scale.set(1.25, 0.65, 0.35);
        blush.position.set(side * 0.27, 0.145, 0.33);
        blush.rotation.y = side * 0.35;
        headGroup.add(blush);
      }

      // Whiskers
      const whiskerGeo = trackGeo(new THREE.CylinderGeometry(0.0055, 0.003, 0.24, 6));
      for (const side of [-1, 1]) {
        for (let row = -1; row <= 1; row += 1) {
          const w = new THREE.Mesh(whiskerGeo, whiskerMat);
          w.position.set(side * 0.36, 0.16 + row * 0.035, 0.32);
          w.rotation.z = Math.PI / 2 - side * (row * 0.14);
          w.rotation.y = -side * 0.22;
          headGroup.add(w);
        }
      }

      // Circular 3D Progress Tail Assembly
      const tailGroup = new THREE.Group();
      scene.add(tailGroup);

      // Subtle Circular Track Guide Ring on the floor
      const trackRingMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          roughness: 0.7,
          metalness: 0.05,
          transparent: true,
          opacity: 0.26,
        })
      );
      const trackRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(TAIL_RING_RADIUS, 0.034, 14, 96)),
        trackRingMat
      );
      trackRing.rotation.x = Math.PI / 2;
      trackRing.position.y = 0.095;
      tailGroup.add(trackRing);

      // 3D Emerald Progress Halo Ribbon sweeping right underneath the unrolling 3D tail
      const RING_SAMPLE_STEPS = 32;
      const ringTrackPts: THREE_NS.Vector3[] = [];
      for (let i = 0; i <= RING_SAMPLE_STEPS; i += 1) {
        const pt = evaluateTailRingPoint(i / RING_SAMPLE_STEPS, TAIL_RING_RADIUS);
        ringTrackPts.push(new THREE.Vector3(pt.x, 0.095, pt.z));
      }
      const progressRingCurve = new THREE.CatmullRomCurve3(
        ringTrackPts,
        false,
        'catmullrom',
        0.5
      );
      const progressTubeGeo = trackGeo(
        new THREE.TubeGeometry(
          progressRingCurve,
          PROGRESS_TUBE_SEGMENTS,
          0.036,
          PROGRESS_RADIAL_SEGMENTS,
          false
        )
      );
      const progressTubeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.18,
          roughness: 0.36,
          metalness: 0.08,
        })
      );
      const progressTubeMesh = new THREE.Mesh(progressTubeGeo, progressTubeMat);
      tailGroup.add(progressTubeMesh);

      // Continuous Sculpted 3D Tail Spline emerging from lower back & wrapping 360 deg around cat
      const curvePts: THREE_NS.Vector3[] = [
        new THREE.Vector3(0, 0.24, -0.32),
        new THREE.Vector3(0, 0.21, -0.82),
      ];
      for (let i = 0; i <= RING_SAMPLE_STEPS; i += 1) {
        const pt = evaluateTailRingPoint(i / RING_SAMPLE_STEPS, TAIL_RING_RADIUS);
        curvePts.push(new THREE.Vector3(pt.x, pt.y, pt.z));
      }
      const tailCurve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.45);
      const tailTubeGeo = trackGeo(
        new THREE.TubeGeometry(tailCurve, TAIL_TUBE_SEGMENTS, 0.074, TAIL_RADIAL_SEGMENTS, false)
      );
      const tailTubeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.52,
          metalness: 0.04,
          emissive: 0x10b981,
          emissiveIntensity: 0.06,
        })
      );
      const tailTubeMesh = new THREE.Mesh(tailTubeGeo, tailTubeMat);
      tailTubeMesh.castShadow = true;
      tailGroup.add(tailTubeMesh);

      // Fluffy Tail Tip Cap sealing the active leading edge cleanly
      const tailTipGroup = new THREE.Group();
      const tailBand = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.078, 0.024, 12, 24)),
        mintCollarMat
      );
      tailBand.position.z = -0.04;
      const tailTipBulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.112, 20, 16)),
        navyFurMat
      );
      tailTipBulb.scale.set(1.0, 1.0, 1.38);
      tailTipBulb.position.z = 0.045;
      tailTipBulb.castShadow = true;
      tailTipGroup.add(tailBand, tailTipBulb);
      tailGroup.add(tailTipGroup);

      // Pre-allocated Celebration / Tap Star Sparkles Pool (6 meshes, zero runtime GC)
      const sparkleGeo = trackGeo(new THREE.OctahedronGeometry(0.065, 0));
      const goldSparkMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.7,
        })
      );
      const mintSparkMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 0.4,
          roughness: 0.25,
          metalness: 0.5,
        })
      );
      const sparkleMeshes: THREE_NS.Mesh[] = [];
      for (let i = 0; i < 6; i += 1) {
        const sp = new THREE.Mesh(sparkleGeo, i % 2 === 0 ? goldSparkMat : mintSparkMat);
        sp.visible = false;
        scene.add(sp);
        sparkleMeshes.push(sp);
      }

      // Scratch Vectors (Zero allocations inside tick)
      const _tipPos = new THREE.Vector3();
      const _tipTan = new THREE.Vector3();
      const _lookTarget = new THREE.Vector3();

      // Springs for organic, damped playful cat kinematics
      const yawSpring: LoaderSpringState = { value: 0, velocity: 0 };
      const tiltSpring: LoaderSpringState = { value: 0, velocity: 0 };
      const pitchSpring: LoaderSpringState = { value: 0, velocity: 0 };
      const earSpring: LoaderSpringState = { value: 0, velocity: 0 };
      const hopSpring: LoaderSpringState = { value: 0, velocity: 0 };
      const arcSpring: LoaderSpringState = { value: 0.14, velocity: 0 };

      const applyArcAndPose = (
        elapsed: number,
        dt: number,
        isReducedMotion: boolean
      ) => {
        const pose = resolveLoaderProgressState(
          elapsed,
          progressRef.current,
          isReducedMotion
        );

        let tapEnergy = 0;
        let smoothYaw = pose.targetHeadYaw;
        let smoothTilt = pose.targetHeadTilt;
        let smoothPitch = pose.targetHeadPitch;
        let smoothEar = pose.targetEarPerk;
        let smoothHop = 0;
        let effectiveArc = pose.arcFraction;

        if (!isReducedMotion) {
          tapEnergy = tapBurstRef.current;
          if (tapEnergy > 0.95) {
            hopSpring.velocity += 3.2;
            earSpring.velocity += 7.2;
            tiltSpring.velocity += (tapCountRef.current % 2 === 0 ? 1 : -1) * 3.8;
            tapBurstRef.current = 0.94;
          } else if (tapEnergy > 0.001) {
            tapBurstRef.current = Math.max(0, tapEnergy - dt * 1.45);
            tapEnergy = tapBurstRef.current;
          } else {
            tapBurstRef.current = 0;
          }

          smoothYaw = stepLoaderSpring(yawSpring, pose.targetHeadYaw, 48, 9.5, dt);
          smoothTilt = stepLoaderSpring(tiltSpring, pose.targetHeadTilt, 52, 9.2, dt);
          smoothPitch = stepLoaderSpring(pitchSpring, pose.targetHeadPitch, 50, 10, dt);
          smoothEar = stepLoaderSpring(earSpring, pose.targetEarPerk, 95, 11, dt);
          smoothHop = Math.max(-0.02, stepLoaderSpring(hopSpring, 0, 140, 14, dt));

          const hasExplicit =
            typeof progressRef.current === 'number' && Number.isFinite(progressRef.current);
          effectiveArc = hasExplicit
            ? stepLoaderSpring(arcSpring, pose.arcFraction, 64, 12, dt)
            : pose.arcFraction;
        }

        const clampedArc = Math.max(0.02, Math.min(1, effectiveArc));
        const activeProgressSegs = Math.max(
          2,
          Math.min(PROGRESS_TUBE_SEGMENTS, Math.round(clampedArc * PROGRESS_TUBE_SEGMENTS))
        );
        progressTubeGeo.setDrawRange(0, activeProgressSegs * PROGRESS_RADIAL_SEGMENTS * 6);

        const curveU =
          LOADER_TAIL_ROOT_FRACTION + clampedArc * (1 - LOADER_TAIL_ROOT_FRACTION);
        const activeSegs = Math.max(
          2,
          Math.min(TAIL_TUBE_SEGMENTS, Math.round(curveU * TAIL_TUBE_SEGMENTS))
        );
        tailTubeGeo.setDrawRange(0, activeSegs * TAIL_RADIAL_SEGMENTS * 6);

        const exactTipU = activeSegs / TAIL_TUBE_SEGMENTS;
        tailCurve.getPointAt(exactTipU, _tipPos);
        tailCurve.getTangentAt(exactTipU, _tipTan);

        tailTipGroup.position.copy(_tipPos);
        _lookTarget.copy(_tipPos).add(_tipTan);
        tailTipGroup.lookAt(_lookTarget);
        tailTipGroup.rotateY(
          isReducedMotion ? 0 : pose.tipWagRad + tapEnergy * Math.sin(elapsed * 24) * 0.35
        );

        const tipScale = 1 + (pose.celebrationMix + tapEnergy) * 0.14;
        tailTipGroup.scale.setScalar(tipScale);

        // Subtle breathing & playful tap hop on cat body
        const breathY = isReducedMotion ? 0 : Math.sin(elapsed * 2.6) * 0.018;
        bodyPivot.position.y = breathY + smoothHop;
        bodyPivot.scale.set(
          1 - smoothHop * 0.14,
          1 + smoothHop * 0.16,
          1 - smoothHop * 0.14
        );
        contactShadow.scale.setScalar(Math.max(0.75, 1 - smoothHop * 0.5));

        headGroup.rotation.set(smoothPitch - tapEnergy * 0.08, smoothYaw, smoothTilt);
        leftEar.rotation.z = 0.26 + smoothEar;
        rightEar.rotation.z = -0.26 - smoothEar;

        const eyeScaleY = tapEnergy > 0.6 ? 0.3 : pose.blinkScaleY;
        leftEye.scale.y = eyeScaleY;
        rightEye.scale.y = eyeScaleY;

        // Celebration / Tap Star Sparkles around the active tail tip
        const sparkleStrength = isReducedMotion ? 0 : Math.max(pose.celebrationMix, tapEnergy);
        for (let i = 0; i < sparkleMeshes.length; i += 1) {
          const sp = sparkleMeshes[i];
          if (sparkleStrength <= 0.04) {
            sp.visible = false;
            continue;
          }
          sp.visible = true;
          const a = (i / sparkleMeshes.length) * Math.PI * 2 + elapsed * 2.8;
          const spread = 0.18 + (1 - sparkleStrength) * 0.26;
          sp.position.set(
            _tipPos.x + Math.cos(a) * spread,
            _tipPos.y + 0.14 + sparkleStrength * 0.28 + Math.sin(elapsed * 7 + i) * 0.06,
            _tipPos.z + Math.sin(a) * spread
          );
          sp.rotation.y = elapsed * 3.4 + i;
          sp.rotation.x = elapsed * 2.1;
          sp.scale.setScalar(sparkleStrength * (0.75 + 0.25 * Math.sin(elapsed * 9 + i)));
        }
      };

      const renderCurrentFrame = (elapsed: number, dt: number) => {
        if (cancelled || !renderer) return;
        applyArcAndPose(elapsed, dt, reducedMotionRef.current);
        renderer.render(scene, camera);
      };

      requestOnDemandRenderRef.current = () => {
        if (cancelled || !renderer || !reducedMotionRef.current) return;
        renderCurrentFrame(0, 1 / 60);
      };

      const handleResize = () => {
        if (!renderer || !host) return;
        const nextW = Math.max(host.clientWidth || window.innerWidth, 1);
        const nextH = Math.max(host.clientHeight || window.innerHeight, 1);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(nextW, nextH, false);
        updateCameraFraming(nextW, nextH);
        if (reducedMotionRef.current) {
          renderCurrentFrame(0, 1 / 60);
        }
      };
      window.addEventListener('resize', handleResize);
      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(host);
      }
      removeResize = () => {
        window.removeEventListener('resize', handleResize);
        resizeObserver?.disconnect();
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      setWebglReady(true);

      if (reducedMotionRef.current) {
        renderCurrentFrame(0, 1 / 60);
        return;
      }

      const startMs = performance.now();
      let prevMs = startMs;

      function afterDraw(cb: () => void) {
        if (!renderer || cancelled) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (cancelled) {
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
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      }

      const tick = () => {
        if (cancelled || !renderer) return;
        const nowMs = performance.now();
        const dt = Math.min((nowMs - prevMs) / 1000, 0.05);
        prevMs = nowMs;
        const elapsed = (nowMs - startMs) / 1000;

        renderCurrentFrame(elapsed, dt);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();
    }

    mountThreeStage().catch(() => {
      if (!cancelled) {
        setWebglReady(false);
      }
    });

    return () => {
      cancelled = true;
      requestOnDemandRenderRef.current = null;
      if (frameId) {
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
      removeResize?.();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
        renderer.domElement.remove();
      }
      envRT?.dispose();
      for (const g of disposablesGeo) g.dispose();
      for (const m of disposablesMat) m.dispose();
      for (const t of disposablesTex) t.dispose();
    };
  }, [reducedMotion, restoreNonce]);

  const showInteractiveTapHint = webglReady && !contextLost && !reducedMotion;
  const displayPercent =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.round(Math.max(0, Math.min(100, progress)))
      : null;

  return (
    <div
      data-testid={testId}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={statusLine}
      tabIndex={0}
      onClick={handlePlayfulTap}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      style={{
        background:
          'radial-gradient(circle at 50% 44%, #fffef8 0%, #f2f8f4 48%, #e4f1ea 100%)',
      }}
    >
      {/* Sole 3D Three.js Stage Container */}
      <div
        ref={canvasHostRef}
        data-testid="cat-loader-3d-canvas-host"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full"
      />

      {/* Minimal Charming Bottom Status Copy */}
      <div className="pointer-events-none fixed inset-x-0 bottom-8 sm:bottom-12 px-6 flex flex-col items-center gap-1.5 text-center">
        <p className="text-base sm:text-lg font-display font-semibold tracking-tight text-slate-800 dark:text-[var(--text-primary)]">
          {contextLost
            ? t('common.restoring3d')
            : label
              ? statusLine
              : locale === 'en'
                ? statusLine
                : t('common.loading3d')}
        </p>
        {displayPercent !== null ? (
          <p className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {displayPercent}%
          </p>
        ) : showInteractiveTapHint ? (
          <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">
            {tapHintActive ? t('common.tapCatPurr') : t('common.tapCatHi')}
          </p>
        ) : null}
      </div>
    </div>
  );
};
