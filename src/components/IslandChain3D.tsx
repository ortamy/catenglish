import React, { useEffect, useRef, useState } from 'react';

interface IslandChain3DProps {
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);
    setPrefersReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

function isDocumentDark(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

export const IslandChain3D: React.FC<IslandChain3DProps> = ({
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const osReducedMotion = usePrefersReducedMotion();
  const isStatic = Boolean(reducedMotion || staticSceneMode || osReducedMotion);

  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const staticRef = useRef(isStatic);
  staticRef.current = isStatic;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let disposed = false;
    let bootStarted = false;
    let inViewport = true;
    let docHidden = typeof document !== 'undefined' ? document.hidden : false;
    let cancelFrame: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let bootObserver: IntersectionObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let themeObserver: MutationObserver | null = null;
    let cleanupScene: (() => void) | null = null;

    const init = async () => {
      try {
        const [THREE, lifecycle] = await Promise.all([
          import('three'),
          import('../three/webglLifecycle'),
        ]);
        if (disposed || !hostRef.current || !canvasRef.current) return;

        const isSoftwareGl = lifecycle.detectSoftwareWebGL();
        const renderer = lifecycle.createSafeWebGLRenderer(
          {
            canvas,
            antialias: !isSoftwareGl,
            alpha: false,
            powerPreference: 'default',
          },
          THREE
        );
        if (!renderer) {
          setContextLost(true);
          return;
        }
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.02;
        renderer.shadowMap.enabled = false;

        const scene = new THREE.Scene();
        const envTexture = lifecycle.createRoomEnvironmentTexture(renderer, 0.05);
        scene.environment = envTexture;

        const fog = new THREE.Fog(0x0f1419, 22, 48);
        scene.fog = fog;
        const bgColor = new THREE.Color(0x0f1419);
        scene.background = bgColor;

        const camera = new THREE.PerspectiveCamera(24, 4.5, 0.5, 75);
        camera.position.set(0, 4.1, 14.2);
        camera.lookAt(0, 0.72, 0);

        const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92);
        scene.add(hemiLight);
        const keyLight = new THREE.DirectionalLight(0xfff4df, 1.45);
        keyLight.position.set(8, 12, 9);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0x8ec5d6, 0.52);
        rimLight.position.set(-9, 5, -8);
        scene.add(rimLight);

        const geometries: import('three').BufferGeometry[] = [];
        const materials: import('three').Material[] = [];
        const trackGeo = <T extends import('three').BufferGeometry>(g: T): T => {
          geometries.push(g);
          return g;
        };
        const trackMat = <T extends import('three').Material>(m: T): T => {
          materials.push(m);
          return m;
        };

        const matWater = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x132638, roughness: 0.34, metalness: 0.2 })
        );
        const matFoam = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x94a3b8,
            transparent: true,
            opacity: 0.18,
            depthWrite: false,
          })
        );
        const matGrass = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x226652, roughness: 0.86, metalness: 0 })
        );
        const matCoveCoral = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xb98d68, roughness: 0.9, metalness: 0.02 })
        );
        const matSand = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xc2a26f, roughness: 0.92, metalness: 0 })
        );
        const matStone = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.9, metalness: 0.04 })
        );
        const matSnow = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xdbe5ee, roughness: 0.8, metalness: 0 })
        );
        const matBasalt = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x33353b, roughness: 0.94, metalness: 0.08 })
        );
        const matLava = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xea580c,
            emissiveIntensity: 0.85,
            roughness: 0.3,
          })
        );
        const matWood = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x6b4e38, roughness: 0.88, metalness: 0 })
        );
        const matTower = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.06 })
        );
        const matStripe = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xc95252, roughness: 0.7, metalness: 0.05 })
        );
        const matLeaf = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x2f8564, roughness: 0.82, metalness: 0 })
        );
        const matBeacon = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfde68a,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.9,
            roughness: 0.25,
          })
        );
        const matEmerald = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x1e5c4a, roughness: 0.84, metalness: 0.04 })
        );
        const matRoute = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.55,
          })
        );

        // Calm ocean floor
        const water = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(56, 20)), matWater);
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0;
        scene.add(water);

        // Shared island geometries
        const baseGeo = trackGeo(new THREE.CylinderGeometry(1.04, 1.3, 0.5, 10));
        const ringGeo = trackGeo(new THREE.RingGeometry(1.18, 1.36, 20));
        ringGeo.rotateX(-Math.PI / 2);

        const islands: { group: import('three').Group; baseY: number; phase: number }[] = [];
        const xs = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];

        const makeIslandBase = (x: number, mat: import('three').Material, phase: number) => {
          const g = new THREE.Group();
          g.position.set(x, 0.1, 0);
          const rock = new THREE.Mesh(baseGeo, mat);
          rock.position.y = 0.22;
          const foam = new THREE.Mesh(ringGeo, matFoam);
          foam.position.y = 0.02;
          g.add(rock, foam);
          scene.add(g);
          islands.push({ group: g, baseY: 0.1, phase });
          return g;
        };

        // 1. A1 Port: Lighthouse & wooden pier
        const port = makeIslandBase(xs[0], matGrass, 0);
        const portTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 1.25, 10)), matTower);
        portTower.position.set(0.28, 1.02, -0.08);
        const portBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.29, 0.28, 10)), matStripe);
        portBand.position.set(0.28, 1.15, -0.08);
        const portLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), matBeacon);
        portLamp.position.set(0.28, 1.72, -0.08);
        const portPier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.1, 0.34)), matWood);
        portPier.position.set(-0.56, 0.42, 0.44);
        port.add(portTower, portBand, portLamp, portPier);

        // 2. A2 Cove: Sandstone arch, coastal lantern post & cove jetty
        const cove = makeIslandBase(xs[1], matCoveCoral, 0.85);
        const coveTerrace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.84, 0.24, 9)), matGrass);
        coveTerrace.position.set(-0.08, 0.52, -0.08);
        const covePillarGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.9, 8));
        const covePillarL = new THREE.Mesh(covePillarGeo, matTower);
        covePillarL.position.set(-0.34, 1.04, -0.08);
        const covePillarR = new THREE.Mesh(covePillarGeo, matTower);
        covePillarR.position.set(0.24, 1.04, -0.08);
        const coveArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.16, 0.22)), matStripe);
        coveArch.position.set(-0.05, 1.52, -0.08);
        const coveLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 9, 9)), matBeacon);
        coveLantern.position.set(-0.05, 1.24, -0.08);
        const coveJetty = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.09, 0.32)), matWood);
        coveJetty.position.set(0.54, 0.42, 0.38);
        cove.add(coveTerrace, covePillarL, covePillarR, coveArch, coveLantern, coveJetty);

        // 3. B1 Tropics: Sand dome & twin palms
        const tropics = makeIslandBase(xs[2], matSand, 1.7);
        const addPalm = (px: number, pz: number, lean: number) => {
          const p = new THREE.Group();
          p.position.set(px, 0.44, pz);
          const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.1, 1.12, 7)), matWood);
          trunk.position.y = 0.56;
          trunk.rotation.z = lean;
          const crown = new THREE.Group();
          crown.position.set(-Math.sin(lean) * 0.52, 1.08, 0);
          for (let i = 0; i < 4; i++) {
            const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.66, 5)), matLeaf);
            frond.rotation.z = Math.PI * 0.42;
            frond.rotation.y = (i * Math.PI) / 2;
            frond.position.set(Math.cos((i * Math.PI) / 2) * 0.25, 0, -Math.sin((i * Math.PI) / 2) * 0.25);
            crown.add(frond);
          }
          p.add(trunk, crown);
          tropics.add(p);
        };
        addPalm(-0.18, 0.02, -0.2);
        addPalm(0.42, -0.16, 0.25);

        // 4. B2 North: Snow-capped mountain peak & frosted pine
        const north = makeIslandBase(xs[3], matStone, 2.55);
        const peak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.82, 1.72, 7)), matStone);
        peak.position.set(-0.08, 1.24, -0.1);
        const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 0.76, 7)), matSnow);
        cap.position.set(-0.08, 1.76, -0.1);
        const sidePeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.52, 1.08, 6)), matStone);
        sidePeak.position.set(0.48, 0.94, 0.12);
        const sideCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.26, 0.46, 6)), matSnow);
        sideCap.position.set(0.48, 1.3, 0.12);
        const pine = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.74, 6)), matGrass);
        pine.position.set(-0.58, 0.82, 0.26);
        north.add(peak, cap, sidePeak, sideCap, pine);

        // 5. C1 Volcano: Basalt cone with warm glowing crater
        const volcano = makeIslandBase(xs[4], matBasalt, 3.6);
        const cone = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.9, 1.54, 9)), matBasalt);
        cone.position.set(0, 1.18, -0.05);
        const crater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.19, 0.14, 9)), matLava);
        crater.position.set(0, 1.92, -0.05);
        const ember = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 8)), matLava);
        ember.position.set(0, 2.08, -0.05);
        volcano.add(cone, crater, ember);

        // 6. C2 Horizon: Emerald citadel with golden beacon star
        const horizon = makeIslandBase(xs[5], matEmerald, 4.7);
        const mound = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.72, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2)), matGrass);
        mound.position.set(0, 0.42, 0);
        const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 0.76, 8)), matTower);
        plinth.position.set(0, 1.24, 0);
        const starBeacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.26, 0)), matBeacon);
        starBeacon.position.set(0, 1.88, 0);
        horizon.add(mound, plinth, starBeacon);

        // Dotted sea route beads connecting A1 → A2 → B1 → B2 → C1 → C2
        const beadGeo = trackGeo(new THREE.SphereGeometry(0.055, 6, 6));
        for (let i = 0; i < xs.length - 1; i++) {
          const x0 = xs[i] + 1.18;
          const x1 = xs[i + 1] - 1.18;
          for (let b = 0; b < 3; b++) {
            const bead = new THREE.Mesh(beadGeo, matRoute);
            bead.position.set(x0 + ((x1 - x0) * (b + 0.5)) / 3, 0.12, 0);
            scene.add(bead);
          }
        }

        const applyTheme = () => {
          const dark = isDocumentDark();
          if (dark) {
            bgColor.setHex(0x0f1419);
            fog.color.setHex(0x0f1419);
            matWater.color.setHex(0x132638);
            matFoam.color.setHex(0x94a3b8);
            matFoam.opacity = 0.18;
            hemiLight.intensity = 0.85;
            keyLight.intensity = 1.32;
            matRoute.opacity = 0.58;
          } else {
            bgColor.setHex(0xf8faf9);
            fog.color.setHex(0xf8faf9);
            matWater.color.setHex(0xbad9e8);
            matFoam.color.setHex(0xffffff);
            matFoam.opacity = 0.55;
            hemiLight.intensity = 1.1;
            keyLight.intensity = 1.4;
            matRoute.opacity = 0.72;
          }
        };

        applyTheme();

        const updateSize = () => {
          const width = Math.max(260, Math.round(host.clientWidth || 800));
          const height = Math.max(120, Math.round(host.clientHeight || 190));
          renderer.setSize(width, height, false);
          const aspect = width / height;
          camera.aspect = aspect;
          const isNarrow = width < 640;
          camera.fov = isNarrow ? 32 : aspect < 3.5 ? 27 : 21;
          camera.position.set(0, isNarrow ? 5.6 : 4.0, isNarrow ? 18.2 : 14.2);
          camera.lookAt(0, 0.76, 0);
          camera.updateProjectionMatrix();
        };

        updateSize();

        let elapsed = 0;
        let lastMs = performance.now();
        let isContextLostLocal = false;

        const renderFrame = (dt: number, animate: boolean) => {
          if (disposed || isContextLostLocal) return;
          if (animate) {
            elapsed += dt;
            starBeacon.rotation.y = elapsed * 0.9;
            ember.position.y = 2.08 + Math.sin(elapsed * 2.1) * 0.08;
            portLamp.scale.setScalar(1 + Math.sin(elapsed * 2.0) * 0.08);
            coveLantern.scale.setScalar(1 + Math.sin(elapsed * 2.2 + 1.0) * 0.07);
          } else {
            starBeacon.rotation.y = 0.4;
            ember.position.y = 2.08;
            portLamp.scale.setScalar(1);
            coveLantern.scale.setScalar(1);
          }

          for (const isl of islands) {
            isl.group.position.y = animate
              ? isl.baseY + Math.sin(elapsed * 0.9 + isl.phase) * 0.06
              : isl.baseY;
            isl.group.rotation.y = animate ? Math.sin(elapsed * 0.3 + isl.phase) * 0.08 : 0.12;
          }

          renderer.render(scene, camera);
        };

        const canLoop = () =>
          !disposed &&
          !isContextLostLocal &&
          !docHidden &&
          inViewport &&
          !staticRef.current;

        const tick = () => {
          cancelFrame = null;
          if (!canLoop()) return;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
          lastMs = now;
          renderFrame(dt, true);
          cancelFrame = lifecycle.scheduleWebGLFrame(
            renderer,
            isSoftwareGl,
            () => !canLoop(),
            tick,
            64
          );
        };

        const startOrRenderStatic = () => {
          cancelFrame?.();
          cancelFrame = null;
          if (disposed || isContextLostLocal) return;
          if (staticRef.current) {
            renderFrame(0, false);
            return;
          }
          if (canLoop()) {
            lastMs = performance.now();
            tick();
          }
        };

        const onContextLost = (event: Event) => {
          event.preventDefault();
          isContextLostLocal = true;
          cancelFrame?.();
          cancelFrame = null;
          if (!disposed) setContextLost(true);
        };

        const onContextRestored = () => {
          isContextLostLocal = false;
          if (!disposed) {
            setContextLost(false);
            applyTheme();
            updateSize();
            renderFrame(0, false);
            startOrRenderStatic();
          }
        };

        const onVisibilityChange = () => {
          docHidden = document.hidden;
          if (docHidden) {
            cancelFrame?.();
            cancelFrame = null;
          } else {
            startOrRenderStatic();
          }
        };

        canvas.addEventListener('webglcontextlost', onContextLost);
        canvas.addEventListener('webglcontextrestored', onContextRestored);
        document.addEventListener('visibilitychange', onVisibilityChange);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (disposed || isContextLostLocal) return;
            updateSize();
            if (!canLoop()) renderFrame(0, false);
          });
          resizeObserver.observe(host);
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const first = entries[0];
              if (!first) return;
              inViewport = first.isIntersecting;
              if (!inViewport) {
                cancelFrame?.();
                cancelFrame = null;
              } else {
                startOrRenderStatic();
              }
            },
            { rootMargin: '80px' }
          );
          intersectionObserver.observe(host);
        }

        if (typeof MutationObserver !== 'undefined') {
          themeObserver = new MutationObserver(() => {
            if (disposed || isContextLostLocal) return;
            applyTheme();
            if (!canLoop()) renderFrame(0, false);
          });
          themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
          });
        }

        renderFrame(0, false);
        setReady(true);
        startOrRenderStatic();

        cleanupScene = () => {
          cancelFrame?.();
          cancelFrame = null;
          canvas.removeEventListener('webglcontextlost', onContextLost);
          canvas.removeEventListener('webglcontextrestored', onContextRestored);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          resizeObserver?.disconnect();
          intersectionObserver?.disconnect();
          themeObserver?.disconnect();
          for (const g of geometries) g.dispose();
          for (const m of materials) m.dispose();
          envTexture.dispose();
          renderer.dispose();
        };
      } catch {
        if (!disposed) {
          setContextLost(true);
        }
      }
    };

    const triggerBoot = () => {
      if (bootStarted || disposed) return;
      bootStarted = true;
      bootObserver?.disconnect();
      bootObserver = null;
      void init();
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const rect = host.getBoundingClientRect();
      const viewH = window.innerHeight || 900;
      if (rect.top <= viewH + 240 && rect.bottom >= -240) {
        triggerBoot();
      } else {
        bootObserver = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              triggerBoot();
            }
          },
          { rootMargin: '240px' }
        );
        bootObserver.observe(host);
      }
    } else {
      triggerBoot();
    }

    return () => {
      disposed = true;
      cancelFrame?.();
      bootObserver?.disconnect();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      cleanupScene?.();
    };
  }, []);

  useEffect(() => {
    if (!ready || contextLost) return;
    document.dispatchEvent(new Event('visibilitychange'));
  }, [isStatic, ready, contextLost]);

  return (
    <div
      ref={hostRef}
      data-testid="island-chain-3d"
      data-islands-3d-ready={ready ? 'true' : 'false'}
      data-islands-static={isStatic ? 'true' : 'false'}
      aria-hidden="true"
      className={`relative w-full h-[156px] sm:h-[200px] rounded-2xl overflow-hidden border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8faf9] dark:bg-[#0f1419] select-none pointer-events-none ${className}`}
    >
      {contextLost && (
        <div
          data-testid="island-chain-fallback"
          className="absolute inset-0 bg-[#f0f4f2] dark:bg-[#141a22]"
        />
      )}
      <canvas
        ref={canvasRef}
        className={`w-full h-full block transition-opacity duration-300 ${
          ready && !contextLost ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
