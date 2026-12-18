import React, { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';

interface FooterCatPerched3DProps {
  brandActive?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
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

function useSmallViewport(): boolean {
  const [isSmall, setIsSmall] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 639px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsSmall(e.matches);
    setIsSmall(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isSmall;
}

/**
 * Crisp static SVG fallback used on mobile (<640px), when prefers-reduced-motion
 * or staticSceneMode is active, and seamlessly beneath WebGL while loading.
 * Depicts the Catenglish mascot sitting on the mint border with one paw draped over
 * the edge and a tiny mouse nearby.
 */
const FooterCatStaticIllustration: React.FC = () => (
  <svg
    viewBox="0 0 216 132"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="w-full h-full block select-none"
  >
    {/* Tail curving gracefully behind */}
    <path
      d="M52 104 C30 98, 22 76, 31 58 C36 47, 45 45, 48 53"
      stroke="#253248"
      strokeWidth="9.5"
      strokeLinecap="round"
    />
    {/* Seated pear-shaped body resting on y=110 border line */}
    <path
      d="M50 110 C50 84, 58 66, 77 66 C96 66, 104 84, 104 110 Z"
      fill="#FFFBF5"
      stroke="#0F172A"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {/* Left resting paw on the border */}
    <ellipse cx="62" cy="108" rx="9" ry="5.5" fill="#FFFBF5" stroke="#0F172A" strokeWidth="2" />
    {/* Right paw draped OVER the top border line (y=110 down to y=126) */}
    <path
      d="M89 88 C95 95, 97 110, 96 121 C96 126, 85 126, 84 120 C83 111, 83 97, 81 90"
      fill="#FFFBF5"
      stroke="#0F172A"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M88 122 L88 124 M92 122 L92 124" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />

    {/* Mint collar dot */}
    <circle cx="77" cy="70" r="4.2" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.5" />

    {/* Head */}
    <g>
      {/* Ears */}
      <path d="M53 45 L49 23 L66 35 Z" fill="#FFFBF5" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M54 41 L52 28 L62 36 Z" fill="#F6B8C4" />
      <path d="M101 45 L105 23 L88 35 Z" fill="#253248" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M100 41 L102 28 L92 36 Z" fill="#F6B8C4" opacity="0.82" />
      {/* Cranium */}
      <ellipse cx="77" cy="49" rx="25" ry="20.5" fill="#FFFBF5" stroke="#0F172A" strokeWidth="2.2" />
      {/* Signature navy patch on right ear/temple */}
      <path
        d="M80 29 C91 31, 99 38, 101 47 C93 48, 84 43, 80 35 Z"
        fill="#253248"
      />
      {/* Eyes with catchlight */}
      <circle cx="67.5" cy="48.5" r="2.7" fill="#0F172A" />
      <circle cx="68.3" cy="47.4" r="0.9" fill="#FFFFFF" />
      <circle cx="86.5" cy="48.5" r="2.7" fill="#0F172A" />
      <circle cx="87.3" cy="47.4" r="0.9" fill="#FFFFFF" />
      {/* Nose & Smile */}
      <polygon points="75,52.5 79,52.5 77,55" fill="#253248" />
      <path
        d="M72.5 56.5 Q74.8 59 77 56.2 Q79.2 59 81.5 56.5"
        stroke="#0F172A"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Whiskers */}
      <path d="M47 49 L56 50 M46 53 L56 52.5 M107 49 L98 50 M108 53 L98 52.5" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
    </g>

    {/* Tiny Mouse sitting nearby on the mint border (x≈148..178, y=110) */}
    <g>
      <path
        d="M170 107 C181 106, 189 99, 194 103 C198 106, 194 111, 188 110"
        stroke="#FDA4AF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <ellipse cx="158" cy="103" rx="13" ry="7.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.8" />
      <circle cx="151" cy="96" r="4.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.6" />
      <circle cx="151" cy="96" r="2.2" fill="#F9A8D4" />
      <circle cx="158" cy="95" r="4.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.6" />
      <circle cx="158" cy="95" r="2.2" fill="#F9A8D4" />
      <circle cx="148.5" cy="102" r="1.4" fill="#0F172A" />
      <circle cx="144.8" cy="104.2" r="2" fill="#F472B6" />
    </g>
  </svg>
);

export const FooterCatPerched3D: React.FC<FooterCatPerched3DProps> = ({
  brandActive = false,
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const systemReduced = useSystemReducedMotion();
  const isSmallScreen = useSmallViewport();

  const effectiveReduced = Boolean(reducedMotion || systemReduced);
  const shouldUseStatic = Boolean(staticSceneMode || effectiveReduced || isSmallScreen);

  const brandActiveRef = useRef(brandActive);
  brandActiveRef.current = brandActive;
  const reducedRef = useRef(effectiveReduced);
  reducedRef.current = effectiveReduced;

  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (shouldUseStatic || webglFailed) {
      setWebglReady(false);
      return;
    }

    const host = hostRef.current;
    const canvasHost = canvasHostRef.current;
    if (!host || !canvasHost) return;

    let cancelled = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    let rigDispose: (() => void) | null = null;
    let matsDispose: (() => void) | null = null;
    const customGeos: THREE.BufferGeometry[] = [];
    const customMats: THREE.Material[] = [];

    let frameId = 0;
    let timeoutId = 0;
    let isInViewport = true;
    let intersectionObs: IntersectionObserver | null = null;
    let resizeObs: ResizeObserver | null = null;

    const cleanupHandles = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
        timeoutId = 0;
      }
    };

    const boot = async () => {
      const [THREEMod, { RoomEnvironment }, { createCatMaterialLibrary }, { buildCatRig }] =
        await Promise.all([
          import('three'),
          import('three/addons/environments/RoomEnvironment.js'),
          import('./catMaterials'),
          import('./catModel'),
        ]);

      if (cancelled || !canvasHost) return;

      const isSoftwareGl = detectSoftwareWebGL();
      try {
        renderer = new THREEMod.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglFailed(true);
        return;
      }

      const width = Math.max(160, canvasHost.clientWidth || 216);
      const height = Math.max(100, canvasHost.clientHeight || 132);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREEMod.SRGBColorSpace;
      renderer.toneMapping = THREEMod.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      canvasHost.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        cleanupHandles();
        setWebglReady(false);
        setWebglFailed(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      const scene = new THREEMod.Scene();
      pmrem = new THREEMod.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      scene.environment = envTex;

      const hemi = new THREEMod.HemisphereLight(0xf8fafc, 0x1e293b, 0.86);
      const key = new THREEMod.DirectionalLight(0xfffbeb, 1.55);
      key.position.set(2.8, 3.6, 3.8);
      const fill = new THREEMod.DirectionalLight(0x6ee7b7, 0.72);
      fill.position.set(-3.0, 2.0, 2.0);
      const rim = new THREEMod.DirectionalLight(0x94a3b8, 0.65);
      rim.position.set(-1.4, 2.8, -3.2);
      scene.add(hemi, key, fill, rim);

      // Frame y in [-0.32, +1.88] so world y=0 rests cleanly along the footer top mint border,
      // while the draped front paw dips below y=0 over the edge.
      const camera = new THREEMod.PerspectiveCamera(32, width / height, 0.1, 20);
      camera.position.set(0.14, 0.78, 3.88);
      camera.lookAt(0.14, 0.78, 0);
      camera.updateProjectionMatrix();

      const catMats = createCatMaterialLibrary(
        Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1)
      );
      matsDispose = () => catMats.dispose();

      const rig = buildCatRig(catMats, 'primary');
      rigDispose = () => rig.dispose();
      rig.highlightRing.visible = false;
      rig.pointerStick.visible = false;
      rig.applyAppearance({
        persona: 'classic',
        equippedOutfits: [],
      });

      // Sit on the border edge (y = 0) with right front paw draped over the border (y < 0)
      rig.root.position.set(-0.34, 0, 0);
      rig.root.rotation.y = 0.24;
      rig.bodyPivot.rotation.x = 0.1;

      // Left paw rests calmly atop the mint border
      rig.leftArm.position.set(-0.37, 0.52, 0.16);
      rig.leftArm.rotation.set(-0.42, 0, 0.14);

      // Right paw extends slightly forward and drapes cleanly OVER the border edge below y = 0
      rig.rightArm.position.set(0.35, 0.34, 0.28);
      rig.rightArm.scale.set(1.0, 1.32, 1.0);
      rig.rightArm.rotation.set(-0.18, 0, -0.06);

      // Tiny mint collar charm accent
      const collarCharm = new THREEMod.Mesh(
        new THREEMod.SphereGeometry(0.055, 12, 10),
        catMats.mintPrimary
      );
      customGeos.push(collarCharm.geometry);
      collarCharm.position.set(0, 0.81, 0.37);
      rig.bodyPivot.add(collarCharm);

      scene.add(rig.root);

      // Tiny signature 3D mouse perched nearby on the right side of the border (y = 0)
      const mouseGroup = new THREEMod.Group();
      mouseGroup.position.set(0.68, 0, 0.18);
      mouseGroup.rotation.y = -0.92;
      mouseGroup.scale.setScalar(1.16);

      const mouseBodyMat = new THREEMod.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.52,
        metalness: 0.08,
      });
      const mouseEarPinkMat = new THREEMod.MeshStandardMaterial({
        color: 0xf9a8d4,
        roughness: 0.45,
        metalness: 0.04,
      });
      const mouseNoseMat = new THREEMod.MeshStandardMaterial({
        color: 0xf472b6,
        roughness: 0.35,
        metalness: 0.05,
      });
      const mouseEyeMat = new THREEMod.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.2,
      });
      customMats.push(mouseBodyMat, mouseEarPinkMat, mouseNoseMat, mouseEyeMat);

      const mouseBodyGeo = new THREEMod.SphereGeometry(0.115, 16, 14);
      customGeos.push(mouseBodyGeo);
      const mouseBody = new THREEMod.Mesh(mouseBodyGeo, mouseBodyMat);
      mouseBody.scale.set(0.82, 0.68, 1.25);
      mouseBody.position.set(0, 0.075, 0);
      mouseGroup.add(mouseBody);

      const mouseHeadGeo = new THREEMod.SphereGeometry(0.078, 14, 12);
      customGeos.push(mouseHeadGeo);
      const mouseHead = new THREEMod.Mesh(mouseHeadGeo, mouseBodyMat);
      mouseHead.scale.set(0.9, 0.8, 1.15);
      mouseHead.position.set(0, 0.095, 0.12);
      mouseGroup.add(mouseHead);

      const mouseEarGeo = new THREEMod.SphereGeometry(0.048, 12, 10);
      const mouseEarInnerGeo = new THREEMod.SphereGeometry(0.028, 10, 8);
      customGeos.push(mouseEarGeo, mouseEarInnerGeo);
      [-1, 1].forEach((side) => {
        const earOuter = new THREEMod.Mesh(mouseEarGeo, mouseBodyMat);
        earOuter.scale.set(0.95, 0.95, 0.35);
        earOuter.position.set(side * 0.055, 0.165, 0.095);
        earOuter.rotation.y = side * 0.32;
        const earInner = new THREEMod.Mesh(mouseEarInnerGeo, mouseEarPinkMat);
        earInner.scale.set(0.9, 0.9, 0.35);
        earInner.position.set(side * 0.056, 0.165, 0.104);
        earInner.rotation.y = side * 0.32;
        mouseGroup.add(earOuter, earInner);
      });

      const mouseEyeGeo = new THREEMod.SphereGeometry(0.015, 8, 8);
      customGeos.push(mouseEyeGeo);
      [-1, 1].forEach((side) => {
        const eye = new THREEMod.Mesh(mouseEyeGeo, mouseEyeMat);
        eye.position.set(side * 0.036, 0.115, 0.175);
        mouseGroup.add(eye);
      });

      const mouseNoseGeo = new THREEMod.SphereGeometry(0.02, 10, 8);
      customGeos.push(mouseNoseGeo);
      const mouseNose = new THREEMod.Mesh(mouseNoseGeo, mouseNoseMat);
      mouseNose.position.set(0, 0.095, 0.21);
      mouseGroup.add(mouseNose);

      const mouseTailCurve = new THREEMod.CatmullRomCurve3([
        new THREEMod.Vector3(0, 0.05, -0.12),
        new THREEMod.Vector3(0.08, 0.04, -0.22),
        new THREEMod.Vector3(0.18, 0.08, -0.26),
        new THREEMod.Vector3(0.24, 0.06, -0.18),
      ]);
      const mouseTailGeo = new THREEMod.TubeGeometry(mouseTailCurve, 14, 0.013, 8, false);
      customGeos.push(mouseTailGeo);
      const mouseTail = new THREEMod.Mesh(mouseTailGeo, mouseEarPinkMat);
      mouseGroup.add(mouseTail);

      scene.add(mouseGroup);

      let prevTime = performance.now();
      let elapsed = 0;
      let brandBlend = 0;

      const renderFrame = (dt: number) => {
        if (cancelled || !renderer) return;
        elapsed += dt;

        const targetBrand = brandActiveRef.current && !reducedRef.current ? 1 : 0;
        brandBlend += (targetBrand - brandBlend) * Math.min(1, dt * 7);

        // Gentle idle tail sway & chest breath (zero running)
        const breath = Math.sin(elapsed * 1.45) * 0.012;
        rig.bodyPivot.position.y = breath;
        rig.tailPivot.rotation.set(
          0.18,
          0.44 + Math.sin(elapsed * 1.55) * 0.16,
          Math.sin(elapsed * 0.95) * 0.05
        );

        // Occasional natural blink every ~3.8s
        const blinkCycle = elapsed % 3.8;
        const eyeScaleY =
          !reducedRef.current && blinkCycle > 3.63
            ? 1 - Math.sin(((blinkCycle - 3.63) / 0.17) * Math.PI) * 0.92
            : 1;
        rig.leftEye.scale.y = eyeScaleY;
        rig.rightEye.scale.y = eyeScaleY;

        // Subtle head tilt & curious ear twitch on hover/focus of the Brand area
        const earTwitch =
          brandBlend > 0.02
            ? Math.sin(elapsed * 11) * 0.05 * brandBlend
            : 0;
        rig.headGroup.rotation.set(
          0.04 - brandBlend * 0.08,
          0.06 - brandBlend * 0.18 + Math.sin(elapsed * 0.7) * 0.04,
          brandBlend * 0.13
        );
        rig.leftEar.rotation.z = 0.28 + earTwitch;
        rig.rightEar.rotation.z = -0.28 - brandBlend * 0.08;

        // Subtle idle wiggle on the tiny mouse
        mouseGroup.rotation.y = -0.92 + Math.sin(elapsed * 1.1) * 0.04 - brandBlend * 0.12;
        mouseTail.rotation.y = Math.sin(elapsed * 2.1) * 0.09;

        renderer.render(scene, camera);
      };

      const afterDraw = (cb: () => void) => {
        if (cancelled || !renderer) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          timeoutId = window.setTimeout(cb, 85);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (cancelled) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 85);
          }
        };
        timeoutId = window.setTimeout(poll, 6);
      };

      const scheduleTick = () => {
        if (cancelled || !renderer || !isInViewport || document.hidden) return;
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const tick = () => {
        frameId = 0;
        timeoutId = 0;
        if (cancelled || !renderer || !isInViewport || document.hidden) return;
        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        renderFrame(dt);
        scheduleTick();
      };

      const handleVisibility = () => {
        if (document.hidden) {
          cleanupHandles();
        } else if (isInViewport && !cancelled) {
          prevTime = performance.now();
          scheduleTick();
        }
      };

      const handleResize = () => {
        if (!renderer || !canvasHost) return;
        const w = Math.max(160, canvasHost.clientWidth || 216);
        const h = Math.max(100, canvasHost.clientHeight || 132);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        renderFrame(0.001);
      };

      document.addEventListener('visibilitychange', handleVisibility);
      if (typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(handleResize);
        resizeObs.observe(canvasHost);
      }

      if (typeof IntersectionObserver !== 'undefined') {
        intersectionObs = new IntersectionObserver(
          (entries) => {
            const visible = entries.some((entry) => entry.isIntersecting);
            if (visible === isInViewport) return;
            isInViewport = visible;
            if (!visible) {
              cleanupHandles();
            } else if (!document.hidden && !cancelled) {
              prevTime = performance.now();
              scheduleTick();
            }
          },
          { rootMargin: '180px 0px', threshold: 0.01 }
        );
        intersectionObs.observe(host);
      }

      // Paint initial frame cleanly and signal WebGL canvas ready
      renderFrame(0.016);
      setWebglReady(true);
      scheduleTick();

      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
        renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
      };
    };

    let teardownListeners: (() => void) | undefined;
    boot()
      .then((teardown) => {
        teardownListeners = teardown;
      })
      .catch(() => {
        if (!cancelled) {
          setWebglFailed(true);
        }
      });

    return () => {
      cancelled = true;
      cleanupHandles();
      teardownListeners?.();
      intersectionObs?.disconnect();
      resizeObs?.disconnect();
      customGeos.forEach((g) => g.dispose());
      customMats.forEach((m) => m.dispose());
      rigDispose?.();
      matsDispose?.();
      envTex?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.domElement.remove();
        renderer.dispose();
        renderer = null;
      }
    };
  }, [shouldUseStatic, webglFailed]);

  return (
    <div
      ref={hostRef}
      data-testid="footer-cat-perched"
      data-render-mode={webglReady && !shouldUseStatic && !webglFailed ? 'webgl' : 'static'}
      aria-hidden="true"
      className={`pointer-events-none select-none relative w-[132px] h-[82px] sm:w-[216px] sm:h-[132px] ${className}`}
    >
      {/* Static fallback SVG shown on mobile (<640px), reduced-motion, or while WebGL warms up */}
      <div
        className={`absolute inset-0 transition-opacity duration-200 ${
          webglReady && !shouldUseStatic && !webglFailed ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <FooterCatStaticIllustration />
      </div>

      {/* Live 3D WebGL canvas on sm+ viewports */}
      {!shouldUseStatic && !webglFailed && (
        <div
          ref={canvasHostRef}
          className={`absolute inset-0 transition-opacity duration-200 ${
            webglReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
