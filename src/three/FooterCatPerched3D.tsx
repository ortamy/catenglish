import React, { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import {
  canStartFooterBorderRun,
  canTriggerFooterChase,
  clearFooterAwayUntilMs,
  computeFooterAwayUntilMs,
  evaluateFooterBorderRun,
  evaluateFooterChase,
  FOOTER_BORDER_RUN_DURATION_MS,
  FOOTER_BORDER_RUN_JITTER_MS,
  FOOTER_BORDER_RUN_MIN_DELAY_MS,
  FOOTER_CHASE_AWAY_DURATION_MS,
  FOOTER_CHASE_DURATION_MS,
  FOOTER_RETURN_DURATION_MS,
  FOOTER_SEASONAL_OUTFITS,
  type FooterMascotPhase,
  getRemainingFooterAwayMs,
  readFooterAwayUntilMs,
  resolveFooterEasterEggSeason,
  writeFooterAwayUntilMs,
} from '../engine/footerMascotSeasonalEngine';
import type { SeasonId } from '../engine/seasonalThemeEngine';

import { createSafeWebGLRenderer, detectSoftwareWebGL } from './webglLifecycle';

interface FooterCatPerched3DProps {
  brandActive?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  buttonAriaLabel?: string;
  className?: string;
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

export const FooterCatPerched3D: React.FC<FooterCatPerched3DProps> = ({
  brandActive = false,
  reducedMotion = false,
  staticSceneMode = false,
  buttonAriaLabel = 'Play with the seasonal cat and mouse',
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const systemReduced = useSystemReducedMotion();
  const isSmallScreen = useSmallViewport();

  const effectiveReduced = Boolean(reducedMotion || systemReduced);
  // Desktop and mobile share the single 3D WebGL cat; no 2D SVG cat at the body/footer seam.
  const shouldUseStatic = Boolean(staticSceneMode);

  // Pure calendar-driven season — completely independent of user preference settings
  const [season, setSeason] = useState<SeasonId>(() => resolveFooterEasterEggSeason());

  // Initialize away state cleanly from sessionStorage if the pair exited within the last 5 minutes
  const [phase, setPhase] = useState<FooterMascotPhase>(() => {
    const awayUntil = readFooterAwayUntilMs();
    return awayUntil !== null ? 'away' : 'idle';
  });

  const brandActiveRef = useRef(brandActive);
  brandActiveRef.current = brandActive;
  const reducedRef = useRef(effectiveReduced);
  reducedRef.current = effectiveReduced;
  const seasonRef = useRef(season);
  seasonRef.current = season;

  const phaseRef = useRef<FooterMascotPhase>(phase);
  phaseRef.current = phase;
  const phaseStartMsRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );
  const exitDistancePxRef = useRef<number>(900);
  const chaseProgressRef = useRef<number>(0);
  const borderRunProgressRef = useRef<number>(0);
  const chaseLockRef = useRef<boolean>(false);

  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const syncAwayTimerRef = useRef<number>(0);
  const returnTimerRef = useRef<number>(0);
  const borderRunScheduleRef = useRef<number>(0);
  const seasonalRigRef = useRef<{ setSeason: (s: SeasonId) => void } | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);

  const clearTimers = useCallback(() => {
    if (syncAwayTimerRef.current) {
      window.clearTimeout(syncAwayTimerRef.current);
      syncAwayTimerRef.current = 0;
    }
    if (returnTimerRef.current) {
      window.clearTimeout(returnTimerRef.current);
      returnTimerRef.current = 0;
    }
    if (borderRunScheduleRef.current) {
      window.clearTimeout(borderRunScheduleRef.current);
      borderRunScheduleRef.current = 0;
    }
  }, []);

  const beginReturnFromAway = useCallback(() => {
    clearFooterAwayUntilMs();
    chaseLockRef.current = false;
    phaseStartMsRef.current = performance.now();
    phaseRef.current = 'returning';
    setPhase('returning');

    if (returnTimerRef.current) {
      window.clearTimeout(returnTimerRef.current);
    }
    const settleDelay = reducedRef.current ? 320 : FOOTER_RETURN_DURATION_MS;
    returnTimerRef.current = window.setTimeout(() => {
      returnTimerRef.current = 0;
      phaseRef.current = 'idle';
      setPhase('idle');
      if (trackRef.current) {
        trackRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        trackRef.current.style.opacity = '1';
      }
    }, settleDelay);
  }, []);

  const scheduleReturnAfterMs = useCallback(
    (delayMs: number) => {
      if (syncAwayTimerRef.current) {
        window.clearTimeout(syncAwayTimerRef.current);
      }
      syncAwayTimerRef.current = window.setTimeout(() => {
        syncAwayTimerRef.current = 0;
        beginReturnFromAway();
      }, Math.max(0, delayMs));
    },
    [beginReturnFromAway]
  );

  // Keep calendar season fresh when tab returns to focus across midnight / season rollover
  useEffect(() => {
    const refreshCalendarSeason = () => {
      const next = resolveFooterEasterEggSeason(new Date());
      if (next !== seasonRef.current) {
        seasonRef.current = next;
        setSeason(next);
        seasonalRigRef.current?.setSeason(next);
      }
    };
    window.addEventListener('focus', refreshCalendarSeason);
    document.addEventListener('visibilitychange', refreshCalendarSeason);
    return () => {
      window.removeEventListener('focus', refreshCalendarSeason);
      document.removeEventListener('visibilitychange', refreshCalendarSeason);
    };
  }, []);

  // Reconcile any persisted away timestamp on mount and on tab wake-up
  useEffect(() => {
    const checkAwayPersistence = () => {
      if (phaseRef.current === 'chasing' || phaseRef.current === 'returning') return;
      const awayUntil = readFooterAwayUntilMs();
      if (awayUntil === null) {
        if (phaseRef.current === 'away') {
          beginReturnFromAway();
        }
        return;
      }
      const remaining = getRemainingFooterAwayMs(awayUntil);
      if (remaining <= 0) {
        beginReturnFromAway();
      } else {
        if (phaseRef.current !== 'away') {
          phaseRef.current = 'away';
          setPhase('away');
        }
        scheduleReturnAfterMs(remaining);
      }
    };

    checkAwayPersistence();
    document.addEventListener('visibilitychange', checkAwayPersistence);
    return () => {
      document.removeEventListener('visibilitychange', checkAwayPersistence);
      clearTimers();
    };
  }, [beginReturnFromAway, clearTimers, scheduleReturnAfterMs]);

  // Occasional subtle border runs while resting in idle (disabled under reducedMotion or staticSceneMode)
  useEffect(() => {
    if (!canStartFooterBorderRun(phase, effectiveReduced, staticSceneMode)) {
      return;
    }

    const delayMs =
      FOOTER_BORDER_RUN_MIN_DELAY_MS +
      Math.round(Math.random() * FOOTER_BORDER_RUN_JITTER_MS);

    borderRunScheduleRef.current = window.setTimeout(() => {
      borderRunScheduleRef.current = 0;
      if (
        !canStartFooterBorderRun(phaseRef.current, reducedRef.current, staticSceneMode) ||
        document.hidden
      ) {
        return;
      }
      phaseStartMsRef.current = performance.now();
      borderRunProgressRef.current = 0;
      phaseRef.current = 'border-run';
      setPhase('border-run');
    }, delayMs);

    return () => {
      if (borderRunScheduleRef.current) {
        window.clearTimeout(borderRunScheduleRef.current);
        borderRunScheduleRef.current = 0;
      }
    };
  }, [phase, effectiveReduced, staticSceneMode]);

  // Drive smooth compositor-only translate3d motion for 'border-run', 'chasing', and 'returning'
  useEffect(() => {
    if (phase !== 'border-run' && phase !== 'chasing' && phase !== 'returning') {
      if (trackRef.current) {
        trackRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        trackRef.current.style.opacity = phase === 'away' ? '0' : '1';
      }
      return;
    }

    let rafId = 0;
    const chaseDuration = effectiveReduced ? 420 : FOOTER_CHASE_DURATION_MS;

    const stepMotion = () => {
      const now = performance.now();
      const elapsedMs = now - phaseStartMsRef.current;

      if (phase === 'border-run') {
        const t = Math.min(1, elapsedMs / FOOTER_BORDER_RUN_DURATION_MS);
        borderRunProgressRef.current = t;
        const maxTravel = isSmallScreen ? 42 : 76;
        const pose = evaluateFooterBorderRun(t, maxTravel);
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${pose.offsetPx}px, ${pose.hopY}px, 0px)`;
          trackRef.current.style.opacity = '1';
        }
        if (t >= 1) {
          borderRunProgressRef.current = 0;
          phaseRef.current = 'idle';
          setPhase('idle');
          return;
        }
      } else if (phase === 'chasing') {
        const t = Math.min(1, elapsedMs / chaseDuration);
        chaseProgressRef.current = t;
        const pose = evaluateFooterChase(
          t,
          exitDistancePxRef.current,
          effectiveReduced
        );
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${pose.trackOffsetPx.toFixed(1)}px, 0px, 0px)`;
          trackRef.current.style.opacity = pose.opacity.toFixed(3);
        }
        if (t >= 1) {
          const awayUntil = computeFooterAwayUntilMs(
            Date.now(),
            FOOTER_CHASE_AWAY_DURATION_MS
          );
          writeFooterAwayUntilMs(awayUntil);
          chaseProgressRef.current = 0;
          chaseLockRef.current = false;
          phaseRef.current = 'away';
          setPhase('away');
          scheduleReturnAfterMs(FOOTER_CHASE_AWAY_DURATION_MS);
          return;
        }
      } else if (phase === 'returning') {
        const dur = effectiveReduced ? 320 : FOOTER_RETURN_DURATION_MS;
        const t = Math.min(1, elapsedMs / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        if (trackRef.current) {
          const slideX = effectiveReduced ? 0 : (1 - ease) * 44;
          trackRef.current.style.transform = `translate3d(${slideX.toFixed(1)}px, 0px, 0px)`;
          trackRef.current.style.opacity = ease.toFixed(3);
        }
        if (t >= 1) {
          if (trackRef.current) {
            trackRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
            trackRef.current.style.opacity = '1';
          }
          return;
        }
      }

      rafId = requestAnimationFrame(stepMotion);
    };

    rafId = requestAnimationFrame(stepMotion);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [effectiveReduced, isSmallScreen, phase, scheduleReturnAfterMs]);

  const handleMascotInteract = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      // Hard double-click / rapid re-trigger guard while chasing, away, or returning
      if (chaseLockRef.current || !canTriggerFooterChase(phaseRef.current)) {
        return;
      }
      chaseLockRef.current = true;
      if (borderRunScheduleRef.current) {
        window.clearTimeout(borderRunScheduleRef.current);
        borderRunScheduleRef.current = 0;
      }

      const hostRect = hostRef.current?.getBoundingClientRect();
      const viewportW =
        typeof window !== 'undefined' ? window.innerWidth : 1280;
      const startLeft = hostRect ? hostRect.left : 24;
      exitDistancePxRef.current = Math.max(360, viewportW - startLeft + 120);

      const awayUntil = computeFooterAwayUntilMs(
        Date.now(),
        (reducedRef.current ? 420 : FOOTER_CHASE_DURATION_MS) +
          FOOTER_CHASE_AWAY_DURATION_MS
      );
      writeFooterAwayUntilMs(awayUntil);

      chaseProgressRef.current = 0;
      phaseStartMsRef.current = performance.now();
      phaseRef.current = 'chasing';
      setPhase('chasing');
    },
    []
  );

  // Sync live 3D accessories if calendar season rolls over while mounted
  useEffect(() => {
    seasonalRigRef.current?.setSeason(season);
    renderOnceRef.current?.();
  }, [season]);

  // 3D WebGL scene setup & lifecycle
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
    let seasonalDispose: (() => void) | null = null;
    const customGeos: THREE.BufferGeometry[] = [];
    const customMats: THREE.Material[] = [];

    let frameId = 0;
    let timeoutId = 0;
    let bootStarted = false;
    let isInViewport = true;
    let bootObs: IntersectionObserver | null = null;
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
      const [
        THREEMod,
        { RoomEnvironment },
        { createCatMaterialLibrary },
        { buildCatRig },
        { attachFooterSeasonalAccessories },
      ] = await Promise.all([
        import('three'),
        import('three/addons/environments/RoomEnvironment.js'),
        import('./catMaterials'),
        import('./catModel'),
        import('./footerSeasonalOutfits'),
      ]);

      if (cancelled || !canvasHost) return;

      const isSoftwareGl = detectSoftwareWebGL();
      renderer = createSafeWebGLRenderer(
        {
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'default',
        },
        THREEMod
      );
      if (!renderer) {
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

      // Slightly generous headroom so hats, flower crowns & autumn umbrella fit flush above mint seam
      const camera = new THREEMod.PerspectiveCamera(32, width / height, 0.1, 20);
      camera.position.set(0.14, 0.82, 4.08);
      camera.lookAt(0.14, 0.82, 0);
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

      rig.root.position.set(-0.34, 0, 0);
      rig.root.rotation.y = 0.24;
      rig.bodyPivot.rotation.x = 0.1;

      const leftArmBasePos = { x: -0.37, y: 0.52, z: 0.16 };
      const rightArmBasePos = { x: 0.35, y: 0.34, z: 0.28 };
      rig.leftArm.position.set(leftArmBasePos.x, leftArmBasePos.y, leftArmBasePos.z);
      rig.leftArm.rotation.set(-0.42, 0, 0.14);
      rig.rightArm.position.set(rightArmBasePos.x, rightArmBasePos.y, rightArmBasePos.z);
      rig.rightArm.scale.set(1.0, 1.32, 1.0);
      rig.rightArm.rotation.set(-0.18, 0, -0.06);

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

      scene.add(rig.root);
      scene.add(mouseGroup);

      // Attach composite seasonal wardrobes to BOTH cat and mouse
      const seasonalAcc = attachFooterSeasonalAccessories(rig, mouseGroup);
      seasonalAcc.setSeason(seasonRef.current);
      seasonalRigRef.current = seasonalAcc;
      seasonalDispose = () => {
        seasonalRigRef.current = null;
        seasonalAcc.dispose();
      };

      let prevTime = performance.now();
      let elapsed = 0;
      let brandBlend = 0;

      const renderFrame = (dt: number) => {
        if (cancelled || !renderer) return;
        elapsed += dt;

        const currentPhase = phaseRef.current;
        const targetBrand =
          brandActiveRef.current && !reducedRef.current && currentPhase === 'idle'
            ? 1
            : 0;
        brandBlend += (targetBrand - brandBlend) * Math.min(1, dt * 7);

        if (currentPhase === 'chasing' && !reducedRef.current) {
          const t = chaseProgressRef.current;
          const chasePose = evaluateFooterChase(t, exitDistancePxRef.current, false);
          const stride = chasePose.catStridePhase;

          // Mouse bolts ahead horizontally inside frame first
          mouseGroup.position.set(
            0.68 + Math.min(0.62, chasePose.mouseLeadPx * 0.011),
            Math.abs(Math.sin(t * 28)) * 0.08,
            0.18
          );
          mouseGroup.rotation.y = 1.48;
          mouseTail.rotation.y = Math.sin(t * 36) * 0.25;

          // Cat perks & un-drapes paw into energetic pursuit
          const pursueBlend = chasePose.catRunning ? 1 : t / 0.16;
          rig.root.rotation.y = 0.24 + pursueBlend * 0.92;
          rig.root.position.y = chasePose.catRunning
            ? Math.abs(Math.sin(stride)) * 0.075
            : 0;
          rig.bodyPivot.rotation.x = 0.1 + pursueBlend * 0.22;
          rig.headGroup.rotation.set(-0.08, 0.12, 0);
          rig.leftEar.rotation.z = 0.18;
          rig.rightEar.rotation.z = -0.18;

          const armSwing = chasePose.catRunning ? Math.sin(stride) * 0.65 : 0;
          rig.leftArm.position.set(-0.37, 0.56, 0.16);
          rig.leftArm.rotation.set(-0.35 + armSwing, 0, 0.12);
          rig.rightArm.scale.set(1.0, 1.0 + (1 - pursueBlend) * 0.32, 1.0);
          rig.rightArm.position.set(
            0.35,
            0.34 + pursueBlend * 0.2,
            0.28 - pursueBlend * 0.08
          );
          rig.rightArm.rotation.set(-0.35 - armSwing, 0, -0.12);
          rig.tailPivot.rotation.set(0.55, Math.sin(stride) * 0.28, 0);

          seasonalAcc.update(elapsed, true, 1.2);
        } else if (currentPhase === 'border-run' && !reducedRef.current) {
          const bPose = evaluateFooterBorderRun(borderRunProgressRef.current);
          const isScampering = Math.abs(bPose.mouseLeadPx) > 1.5;

          rig.root.position.set(-0.34, Math.abs(bPose.hopY) * 0.008, 0);
          rig.root.rotation.y = 0.24 + bPose.facingDir * 0.22;
          rig.bodyPivot.position.y = Math.sin(elapsed * 8) * 0.01;
          rig.bodyPivot.rotation.x = 0.12;
          rig.headGroup.rotation.set(0.02, bPose.facingDir * 0.14, 0);
          rig.leftArm.position.set(leftArmBasePos.x, leftArmBasePos.y, leftArmBasePos.z);
          rig.leftArm.rotation.set(
            -0.42 + (isScampering ? Math.sin(elapsed * 12) * 0.14 : 0),
            0,
            0.14
          );
          rig.rightArm.scale.set(1.0, 1.15, 1.0);
          rig.rightArm.position.set(rightArmBasePos.x, 0.42, 0.24);
          rig.rightArm.rotation.set(
            -0.25 - (isScampering ? Math.sin(elapsed * 12) * 0.14 : 0),
            0,
            -0.06
          );
          rig.tailPivot.rotation.set(0.28, 0.35 + Math.sin(elapsed * 4) * 0.2, 0);

          mouseGroup.position.set(
            0.68 + bPose.mouseLeadPx * 0.01,
            Math.abs(Math.sin(elapsed * 14)) * 0.035,
            0.18
          );
          mouseGroup.rotation.y = bPose.facingDir > 0 ? 1.15 : -1.15;
          mouseTail.rotation.y = Math.sin(elapsed * 7) * 0.16;

          seasonalAcc.update(elapsed, true, 0.65);
        } else {
          // Idle resting perch with paw draped over mint edge
          const breath = Math.sin(elapsed * 1.45) * 0.012;
          rig.root.position.set(-0.34, 0, 0);
          rig.root.rotation.y = 0.24;
          rig.bodyPivot.position.y = breath;
          rig.bodyPivot.rotation.x = 0.1;
          rig.tailPivot.rotation.set(
            0.18,
            0.44 + Math.sin(elapsed * 1.55) * 0.16,
            Math.sin(elapsed * 0.95) * 0.05
          );

          const blinkCycle = elapsed % 3.8;
          const eyeScaleY =
            !reducedRef.current && blinkCycle > 3.63
              ? 1 - Math.sin(((blinkCycle - 3.63) / 0.17) * Math.PI) * 0.92
              : 1;
          rig.leftEye.scale.y = eyeScaleY;
          rig.rightEye.scale.y = eyeScaleY;

          const earTwitch =
            brandBlend > 0.02 ? Math.sin(elapsed * 11) * 0.05 * brandBlend : 0;
          rig.headGroup.rotation.set(
            0.04 - brandBlend * 0.08,
            0.06 - brandBlend * 0.18 + Math.sin(elapsed * 0.7) * 0.04,
            brandBlend * 0.13
          );
          rig.leftEar.rotation.z = 0.28 + earTwitch;
          rig.rightEar.rotation.z = -0.28 - brandBlend * 0.08;

          // Keep left paw angled slightly upward to grip autumn umbrella handle naturally
          if (seasonRef.current === 'autumn') {
            rig.leftArm.position.set(-0.39, 0.54, 0.18);
            rig.leftArm.rotation.set(-0.62, 0.12, 0.08);
          } else {
            rig.leftArm.position.set(leftArmBasePos.x, leftArmBasePos.y, leftArmBasePos.z);
            rig.leftArm.rotation.set(-0.42, 0, 0.14);
          }
          rig.rightArm.position.set(rightArmBasePos.x, rightArmBasePos.y, rightArmBasePos.z);
          rig.rightArm.scale.set(1.0, 1.32, 1.0);
          rig.rightArm.rotation.set(-0.18, 0, -0.06);

          mouseGroup.position.set(0.68, 0, 0.18);
          mouseGroup.rotation.y =
            -0.92 + Math.sin(elapsed * 1.1) * 0.04 - brandBlend * 0.12;
          mouseTail.rotation.y = Math.sin(elapsed * 2.1) * 0.09;

          seasonalAcc.update(elapsed, false, 0);
        }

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
        if (cancelled || !renderer || !isInViewport || document.hidden || reducedRef.current) return;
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
        if (phaseRef.current !== 'away') {
          renderFrame(dt);
        }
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

      renderOnceRef.current = () => {
        if (!cancelled && renderer) {
          renderFrame(0.001);
        }
      };
      renderFrame(0.016);
      setWebglReady(true);
      scheduleTick();

      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
        renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
      };
    };

    let teardownListeners: (() => void) | undefined;
    const triggerBoot = () => {
      if (bootStarted || cancelled) return;
      bootStarted = true;
      bootObs?.disconnect();
      bootObs = null;
      boot()
        .then((teardown) => {
          teardownListeners = teardown;
        })
        .catch(() => {
          if (!cancelled) {
            setWebglFailed(true);
          }
        });
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const rect = host.getBoundingClientRect();
      const viewH = window.innerHeight || 900;
      if (rect.top <= viewH + 240 && rect.bottom >= -240) {
        triggerBoot();
      } else {
        bootObs = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              triggerBoot();
            }
          },
          { rootMargin: '240px 0px', threshold: 0.01 }
        );
        bootObs.observe(host);
      }
    } else {
      triggerBoot();
    }

    return () => {
      cancelled = true;
      renderOnceRef.current = null;
      cleanupHandles();
      teardownListeners?.();
      bootObs?.disconnect();
      intersectionObs?.disconnect();
      resizeObs?.disconnect();
      seasonalDispose?.();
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

  const isAway = phase === 'away';
  const showWebgl = webglReady && !shouldUseStatic && !webglFailed;
  const canInteract = showWebgl && canTriggerFooterChase(phase);
  const outfitSpec = FOOTER_SEASONAL_OUTFITS[season];

  return (
    <div
      ref={hostRef}
      data-testid="footer-cat-perched"
      data-season={season}
      data-chase-state={phase}
      data-render-mode={showWebgl ? 'webgl' : 'none'}
      className={`pointer-events-none select-none relative w-[132px] h-[82px] sm:w-[216px] sm:h-[132px] ${className}`}
    >
      <div
        ref={trackRef}
        className={`pointer-events-none absolute inset-0 will-change-transform ${
          isAway ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Live 3D WebGL canvas on both mobile and desktop (no 2D SVG cat at body/footer seam) */}
        {!shouldUseStatic && !webglFailed && (
          <div
            ref={canvasHostRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
              webglReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Accessible >=44px hit target over the cat+mouse silhouette without blocking footer links or page scroll */}
        <button
          type="button"
          data-testid="footer-cat-mouse-trigger"
          data-season-outfit={`${outfitSpec.catLabel}; ${outfitSpec.mouseLabel}`}
          aria-label={buttonAriaLabel}
          aria-hidden={!canInteract}
          disabled={!canInteract}
          tabIndex={canInteract ? 0 : -1}
          onClick={handleMascotInteract}
          className={`absolute left-0 right-0 top-[4px] bottom-[12px] sm:top-[6px] sm:bottom-[14px] min-w-[44px] min-h-[44px] rounded-2xl bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6ED3A7] touch-manipulation ${
            canInteract ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        />
      </div>
    </div>
  );
};
