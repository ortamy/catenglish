import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createRoomEnvironmentTexture,
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  scheduleWebGLFrame,
} from './webglLifecycle';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  analyzeObjectSpatialState,
  ARENA_BOUNDS,
  ARCADE_PROP_CATALOG,
  ArcadeCatState,
  ArcadePlacedObject,
  ArcadePropKind,
  CAT_BOUNDING,
  clampArenaPosition,
  resolveSupportSurfaceY,
  Vec3,
} from '../engine/arcadeSpatialEngine';
import { buildArcadePropInstance, ArcadePropInstance } from './arcadeProps';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import {
  createBookshelfProp,
  createLeafyPlanterProp,
  createSlatCrateProp,
  createStudioBackdropRig,
  type PropHandle,
} from './sharedPropBuilders';
import {
  createCorkBoardTexture,
  createTextureRegistry,
  createWainscotTexture,
  createWoodPlankTexture,
} from './proceduralTextures';
import { CatOutfitId, CatPersonaId } from '../types/learning';

interface ArcadeStageProps {
  objects: ArcadePlacedObject[];
  selectedUid: string | null;
  catState: ArcadeCatState;
  professorAccessories?: boolean;
  catPersona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  tuckUnderMode?: boolean;
  onSelectObject: (uid: string | null) => void;
  onMoveObject: (uid: string, nextPos: Vec3) => void;
  onSpawnObjectAt: (kind: ArcadePropKind, pos: Vec3) => void;
  onDeleteObject: (uid: string) => void;
  onMoveCat?: (nextPos: Vec3) => void;
  onCatTap?: () => void;
  onSpeak?: (text: string) => void;
  className?: string;
}

const DEFAULT_ARCADE_CAM_POS = new THREE.Vector3(3.35, 3.2, 5.35);
const DEFAULT_ARCADE_CAM_TARGET = new THREE.Vector3(-0.38, 0.72, 0);

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export const ArcadeStage: React.FC<ArcadeStageProps> = ({
  objects,
  selectedUid,
  catState,
  professorAccessories = false,
  catPersona = 'classic',
  equippedOutfits = [],
  reducedMotion = false,
  staticSceneMode = false,
  tuckUnderMode = false,
  onSelectObject,
  onMoveObject,
  onSpawnObjectAt,
  onDeleteObject,
  onMoveCat,
  onCatTap,
  onSpeak,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  );
  const [verticalDragMode, setVerticalDragMode] = useState(false);
  const [isPointerDragging, setIsPointerDragging] = useState(false);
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

  const selectedObject = useMemo(
    () => objects.find((o) => o.uid === selectedUid) ?? objects[0] ?? null,
    [objects, selectedUid]
  );

  const spatialAnalysis = useMemo(() => {
    if (!selectedObject) return null;
    return analyzeObjectSpatialState(selectedObject, objects, catState);
  }, [selectedObject, objects, catState]);

  const stateRef = useRef({
    objects,
    selectedUid: selectedObject?.uid ?? null,
    catState,
    professorAccessories,
    catPersona,
    equippedOutfits,
    reducedMotion,
    staticSceneMode,
    tuckUnderMode,
    verticalDragMode,
    onSelectObject,
    onMoveObject,
    onSpawnObjectAt,
    onMoveCat,
    onCatTap,
    cameraResetRequested: false,
    jumpTimer: 0,
  });

  // Sync React props into mutable ref for render loop & pointer handlers without tearing down WebGL
  const syncSceneRef = useRef<(() => void) | null>(null);
  const cameraAndRendererRef = useRef<{
    camera: THREE.PerspectiveCamera;
    domElement: HTMLCanvasElement;
    raycaster: THREE.Raycaster;
  } | null>(null);

  useEffect(() => {
    stateRef.current.objects = objects;
    stateRef.current.selectedUid = selectedObject?.uid ?? null;
    stateRef.current.catState = catState;
    stateRef.current.professorAccessories = professorAccessories;
    stateRef.current.catPersona = catPersona;
    stateRef.current.equippedOutfits = equippedOutfits;
    stateRef.current.reducedMotion = reducedMotion;
    stateRef.current.staticSceneMode = staticSceneMode;
    stateRef.current.tuckUnderMode = tuckUnderMode;
    stateRef.current.verticalDragMode = verticalDragMode;
    stateRef.current.onSelectObject = onSelectObject;
    stateRef.current.onMoveObject = onMoveObject;
    stateRef.current.onSpawnObjectAt = onSpawnObjectAt;
    stateRef.current.onMoveCat = onMoveCat;
    stateRef.current.onCatTap = onCatTap;
    syncSceneRef.current?.();
  }, [
    objects,
    selectedObject?.uid,
    catState,
    professorAccessories,
    catPersona,
    equippedOutfits,
    reducedMotion,
    staticSceneMode,
    tuckUnderMode,
    verticalDragMode,
    onSelectObject,
    onMoveObject,
    onSpawnObjectAt,
    onMoveCat,
    onCatTap,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const safeRenderer = createSafeWebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'default',
      alpha: false,
    });
    if (!safeRenderer) {
      setWebglFallback(true);
      return;
    }
    const renderer: THREE.WebGLRenderer = safeRenderer;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    const bgHex = 0xf4f7f5;
    threeScene.background = new THREE.Color(bgHex);
    threeScene.fog = new THREE.Fog(bgHex, 11, 24);

    const envTex = createRoomEnvironmentTexture(renderer);
    threeScene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.copy(DEFAULT_ARCADE_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.8;
    controls.maxDistance = 8.6;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.copy(DEFAULT_ARCADE_CAM_TARGET);
    controls.update();

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xe7e5e4, 0.95);
    threeScene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(4.2, 6.8, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    threeScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd1fae5, 0.65);
    rimLight.position.set(-4.0, 3.6, -3.8);
    threeScene.add(rimLight);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const texRegistry = createTextureRegistry();
    const studioPropHandles: PropHandle[] = [];
    const studioGeos: THREE.BufferGeometry[] = [];
    const studioMats: THREE.Material[] = [];

    const trackStudioGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      studioGeos.push(g);
      return g;
    };
    const trackStudioMat = <T extends THREE.Material>(m: T): T => {
      studioMats.push(m);
      return m;
    };

    const arenaFloorTex = texRegistry.track(
      createWoodPlankTexture({
        baseHex: '#ebe4d6',
        grainHex: 'rgba(110, 82, 54, 0.08)',
        repeat: [4, 4],
        maxAnisotropy: maxAniso,
      })
    );
    const frameWoodTex = texRegistry.track(
      createWoodPlankTexture({
        baseHex: '#ba895c',
        repeat: [3, 1],
        maxAnisotropy: maxAniso,
      })
    );
    const corkTex = texRegistry.track(
      createCorkBoardTexture({
        repeat: [3, 1],
        maxAnisotropy: maxAniso,
      })
    );
    const wainscotTex = texRegistry.track(
      createWainscotTexture({
        upperHex: '#e7f0eb',
        panelHex: '#d5e5dc',
        trimHex: '#b4cfbf',
        maxAnisotropy: maxAniso,
      })
    );

    // Studio floor + subtle architectural grid for spatial reference
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7f5,
      roughness: 0.95,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    threeScene.add(floor);

    const arenaW = ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX;
    const arenaD = ARENA_BOUNDS.maxZ - ARENA_BOUNDS.minZ;
    const arenaCenterX = (ARENA_BOUNDS.minX + ARENA_BOUNDS.maxX) / 2;
    const arenaCenterZ = (ARENA_BOUNDS.minZ + ARENA_BOUNDS.maxZ) / 2;

    const arenaMat = trackStudioMat(
      new THREE.MeshStandardMaterial({
        map: arenaFloorTex,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    );
    const arenaPad = new THREE.Mesh(
      trackStudioGeo(new THREE.PlaneGeometry(arenaW, arenaD)),
      arenaMat
    );
    arenaPad.rotation.x = -Math.PI / 2;
    arenaPad.position.set(arenaCenterX, 0.003, arenaCenterZ);
    arenaPad.receiveShadow = true;
    threeScene.add(arenaPad);

    // Wood & cork perimeter border beams flush outside ARENA_BOUNDS
    const frameWoodMat = trackStudioMat(
      new THREE.MeshStandardMaterial({
        map: frameWoodTex,
        color: 0xdab48c,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    const corkMat = trackStudioMat(
      new THREE.MeshStandardMaterial({
        map: corkTex,
        roughness: 0.9,
        metalness: 0.0,
      })
    );
    const beamT = 0.14;
    const beamH = 0.042;
    const horizBeamGeo = trackStudioGeo(new THREE.BoxGeometry(arenaW + beamT * 2, beamH, beamT));
    const vertBeamGeo = trackStudioGeo(new THREE.BoxGeometry(beamT, beamH, arenaD));
    const northBeam = new THREE.Mesh(horizBeamGeo, frameWoodMat);
    northBeam.position.set(arenaCenterX, beamH / 2, ARENA_BOUNDS.minZ - beamT / 2);
    northBeam.receiveShadow = true;
    const southBeam = new THREE.Mesh(horizBeamGeo, frameWoodMat);
    southBeam.position.set(arenaCenterX, beamH / 2, ARENA_BOUNDS.maxZ + beamT / 2);
    southBeam.receiveShadow = true;
    const westBeam = new THREE.Mesh(vertBeamGeo, frameWoodMat);
    westBeam.position.set(ARENA_BOUNDS.minX - beamT / 2, beamH / 2, arenaCenterZ);
    westBeam.receiveShadow = true;
    const eastBeam = new THREE.Mesh(vertBeamGeo, frameWoodMat);
    eastBeam.position.set(ARENA_BOUNDS.maxX + beamT / 2, beamH / 2, arenaCenterZ);
    eastBeam.receiveShadow = true;
    const cornerGeo = trackStudioGeo(new THREE.BoxGeometry(beamT + 0.04, beamH + 0.012, beamT + 0.04));
    for (const cx of [ARENA_BOUNDS.minX - beamT / 2, ARENA_BOUNDS.maxX + beamT / 2]) {
      for (const cz of [ARENA_BOUNDS.minZ - beamT / 2, ARENA_BOUNDS.maxZ + beamT / 2]) {
        const cap = new THREE.Mesh(cornerGeo, corkMat);
        cap.position.set(cx, (beamH + 0.012) / 2, cz);
        threeScene.add(cap);
      }
    }
    threeScene.add(northBeam, southBeam, westBeam, eastBeam);

    // Curved rear studio wall + bookshelf, crates, planter & rear workbench outside ARENA_BOUNDS
    const backdropRig = createStudioBackdropRig({
      width: 6.4,
      height: 2.7,
      curved: true,
      wallColor: '#e7f0eb',
      wainscotColor: '#d3e4db',
      trimColor: '#b5885e',
      wainscotMap: wainscotTex,
    });
    backdropRig.group.position.set(0, 0, 0.32);
    studioPropHandles.push(backdropRig);
    threeScene.add(backdropRig.group);

    const studioShelf = createBookshelfProp({
      width: 1.12,
      height: 1.56,
      depth: 0.34,
      woodColor: '#be8a5c',
      backColor: '#8d5e37',
      woodMap: frameWoodTex,
      includeGlobe: true,
      castShadow: !isSoftwareGl,
    });
    studioShelf.group.position.set(-2.55, 0, -3.48);
    studioShelf.group.rotation.y = 0.24;
    studioPropHandles.push(studioShelf);
    threeScene.add(studioShelf.group);

    const bigCrate = createSlatCrateProp({
      width: 0.64,
      height: 0.44,
      depth: 0.52,
      woodColor: '#cca071',
      frameColor: '#9c6e44',
      woodMap: frameWoodTex,
      castShadow: !isSoftwareGl,
    });
    bigCrate.group.position.set(2.42, 0, -3.38);
    bigCrate.group.rotation.y = -0.28;
    studioPropHandles.push(bigCrate);
    threeScene.add(bigCrate.group);

    const smallCrate = createSlatCrateProp({
      width: 0.46,
      height: 0.34,
      depth: 0.4,
      woodColor: '#d6ae82',
      frameColor: '#9c6e44',
      woodMap: frameWoodTex,
      castShadow: false,
    });
    smallCrate.group.position.set(1.76, 0, -3.44);
    smallCrate.group.rotation.y = 0.16;
    studioPropHandles.push(smallCrate);
    threeScene.add(smallCrate.group);

    const studioPlanter = createLeafyPlanterProp({
      scale: 1.0,
      potColor: '#d67f60',
      rimColor: '#e5987b',
      leafColor: '#3f9164',
      leafCount: 12,
      includeStand: true,
      castShadow: false,
    });
    studioPlanter.group.position.set(-3.55, 0, -2.55);
    studioPropHandles.push(studioPlanter);
    threeScene.add(studioPlanter.group);

    // Rear workbench table + pinned corkboard outside ARENA_BOUNDS.minZ (-2.5)
    const benchGroup = new THREE.Group();
    benchGroup.position.set(0.15, 0, -3.62);
    const benchTop = new THREE.Mesh(
      trackStudioGeo(new THREE.BoxGeometry(1.75, 0.08, 0.62)),
      frameWoodMat
    );
    benchTop.position.y = 0.78;
    benchTop.castShadow = !isSoftwareGl;
    benchTop.receiveShadow = true;
    const benchLegGeo = trackStudioGeo(new THREE.BoxGeometry(0.08, 0.76, 0.08));
    for (const bx of [-0.76, 0.76]) {
      for (const bz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(benchLegGeo, frameWoodMat);
        leg.position.set(bx, 0.38, bz);
        benchGroup.add(leg);
      }
    }
    const corkFrame = new THREE.Mesh(
      trackStudioGeo(new THREE.BoxGeometry(1.38, 0.68, 0.05)),
      frameWoodMat
    );
    corkFrame.position.set(0, 1.38, -0.26);
    const corkFace = new THREE.Mesh(
      trackStudioGeo(new THREE.PlaneGeometry(1.26, 0.56)),
      corkMat
    );
    corkFace.position.set(0, 1.38, -0.232);
    benchGroup.add(benchTop, corkFrame, corkFace);
    threeScene.add(benchGroup);

    const gridHelper = new THREE.GridHelper(7, 14, 0x94a3b8, 0xdce7e1);
    gridHelper.position.y = 0.008;
    threeScene.add(gridHelper);

    const arenaOutlineGeo = new THREE.RingGeometry(0.05, 0.05, 4);
    const arenaOutlineMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.45,
    });
    const arenaPts = [
      new THREE.Vector3(ARENA_BOUNDS.minX, 0.014, ARENA_BOUNDS.minZ),
      new THREE.Vector3(ARENA_BOUNDS.maxX, 0.014, ARENA_BOUNDS.minZ),
      new THREE.Vector3(ARENA_BOUNDS.maxX, 0.014, ARENA_BOUNDS.maxZ),
      new THREE.Vector3(ARENA_BOUNDS.minX, 0.014, ARENA_BOUNDS.maxZ),
      new THREE.Vector3(ARENA_BOUNDS.minX, 0.014, ARENA_BOUNDS.minZ),
    ];
    const arenaLineGeo = new THREE.BufferGeometry().setFromPoints(arenaPts);
    const arenaBorderLine = new THREE.Line(arenaLineGeo, arenaOutlineMat);
    threeScene.add(arenaBorderLine);

    const mats = createCatMaterialLibrary(maxAniso);
    const catRig = buildCatRig(mats, 'primary');
    threeScene.add(catRig.root);

    // Dynamic 3D distance tether from Cat to Selected Object
    const tetherPositions = new Float32Array(6);
    const tetherGeo = new THREE.BufferGeometry();
    tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPositions, 3));
    const tetherMat = new THREE.LineDashedMaterial({
      color: 0x059669,
      dashSize: 0.14,
      gapSize: 0.09,
    });
    const tetherLine = new THREE.Line(tetherGeo, tetherMat);
    tetherLine.visible = false;
    threeScene.add(tetherLine);

    const propsRoot = new THREE.Group();
    propsRoot.name = 'ArcadePropsRoot';
    threeScene.add(propsRoot);

    const propInstances = new Map<string, ArcadePropInstance>();
    const raycaster = new THREE.Raycaster();
    cameraAndRendererRef.current = {
      camera,
      domElement: renderer.domElement,
      raycaster,
    };

    const syncPlacedObjects = () => {
      const s = stateRef.current;
      const activeIds = new Set(s.objects.map((o) => o.uid));

      // Remove deleted props
      for (const [uid, inst] of propInstances.entries()) {
        if (!activeIds.has(uid)) {
          propsRoot.remove(inst.root);
          inst.dispose();
          propInstances.delete(uid);
        }
      }

      // Add or update existing props
      for (const item of s.objects) {
        let inst = propInstances.get(item.uid);
        if (!inst) {
          inst = buildArcadePropInstance(item.uid, item.kind, mats);
          propInstances.set(item.uid, inst);
          propsRoot.add(inst.root);
        }
        inst.root.position.set(item.position.x, item.position.y, item.position.z);
        inst.root.rotation.y = item.rotationY;
        inst.setSelected(item.uid === s.selectedUid);
      }

      // Update Cat transform, persona & outfits
      catRig.root.position.set(
        s.catState.position.x,
        s.catState.position.y,
        s.catState.position.z
      );
      catRig.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        sceneProfessorMode: s.professorAccessories,
      });

      // Update Distance Tether Line
      const sel = s.objects.find((o) => o.uid === s.selectedUid);
      if (sel) {
        const meta = ARCADE_PROP_CATALOG[sel.kind];
        const posAttr = tetherGeo.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(
          0,
          s.catState.position.x,
          s.catState.position.y + CAT_BOUNDING.centerHeight,
          s.catState.position.z
        );
        posAttr.setXYZ(
          1,
          sel.position.x,
          sel.position.y + meta.halfExtents.hy,
          sel.position.z
        );
        posAttr.needsUpdate = true;
        tetherLine.computeLineDistances();
        tetherLine.visible = true;
      } else {
        tetherLine.visible = false;
      }
    };

    syncSceneRef.current = () => {
      syncPlacedObjects();
      renderer.render(threeScene, camera);
    };

    syncPlacedObjects();
    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }
    renderer.render(threeScene, camera);

    // Drag & Drop Raycasting State
    let dragTarget:
      | { kind: 'prop'; uid: string; offsetX: number; offsetZ: number; startY: number; startClientY: number }
      | { kind: 'cat'; offsetX: number; offsetZ: number }
      | null = null;
    let pointerDownClientX = 0;
    let pointerDownClientY = 0;
    let lastEmitTime = 0;

    const updateRayFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);
    };

    const findPropUidFromHit = (obj: THREE.Object3D | null): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.arcadeUid === 'string') {
          return cur.userData.arcadeUid;
        }
        cur = cur.parent;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownClientX = e.clientX;
      pointerDownClientY = e.clientY;
      updateRayFromClient(e.clientX, e.clientY);

      const propRoots = Array.from(propInstances.values()).map((p) => p.root);
      const propHits = raycaster.intersectObjects(propRoots, true);

      if (propHits.length > 0) {
        const hitUid = findPropUidFromHit(propHits[0].object);
        const item = stateRef.current.objects.find((o) => o.uid === hitUid);
        if (hitUid && item) {
          controls.enabled = false;
          setIsPointerDragging(true);
          stateRef.current.onSelectObject(hitUid);

          let offsetX = 0;
          let offsetZ = 0;
          if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
            offsetX = item.position.x - _hitPoint.x;
            offsetZ = item.position.z - _hitPoint.z;
          }

          dragTarget = {
            kind: 'prop',
            uid: hitUid,
            offsetX,
            offsetZ,
            startY: item.position.y,
            startClientY: e.clientY,
          };
          renderer.domElement.setPointerCapture?.(e.pointerId);
          return;
        }
      }

      // Check if user grabbed the Cat
      const catHits = raycaster.intersectObject(catRig.root, true);
      if (catHits.length > 0) {
        controls.enabled = false;
        setIsPointerDragging(true);
        let offsetX = 0;
        let offsetZ = 0;
        if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
          offsetX = stateRef.current.catState.position.x - _hitPoint.x;
          offsetZ = stateRef.current.catState.position.z - _hitPoint.z;
        }
        dragTarget = { kind: 'cat', offsetX, offsetZ };
        renderer.domElement.setPointerCapture?.(e.pointerId);
      }
    };

    const computeDraggedPropPosition = (
      e: PointerEvent,
      target: Extract<NonNullable<typeof dragTarget>, { kind: 'prop' }>
    ): Vec3 | null => {
      const s = stateRef.current;
      const item = s.objects.find((o) => o.uid === target.uid);
      if (!item) return null;

      if (e.shiftKey || s.verticalDragMode) {
        const deltaPx = target.startClientY - e.clientY;
        const nextY = target.startY + deltaPx * 0.012;
        return clampArenaPosition({
          x: item.position.x,
          y: nextY,
          z: item.position.z,
        });
      }

      updateRayFromClient(e.clientX, e.clientY);
      if (!raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) return null;

      const rawX = _hitPoint.x + target.offsetX;
      const rawZ = _hitPoint.z + target.offsetZ;
      const clampedXZ = clampArenaPosition({ x: rawX, y: 0, z: rawZ });
      const restY = resolveSupportSurfaceY(
        clampedXZ.x,
        clampedXZ.z,
        target.uid,
        item.kind,
        s.objects,
        s.tuckUnderMode || e.altKey
      );
      return clampArenaPosition({ x: clampedXZ.x, y: restY, z: clampedXZ.z });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragTarget) return;
      const s = stateRef.current;

      if (dragTarget.kind === 'prop') {
        const nextPos = computeDraggedPropPosition(e, dragTarget);
        if (!nextPos) return;

        // Instant visual feedback in Three.js
        const inst = propInstances.get(dragTarget.uid);
        if (inst) {
          inst.root.position.set(nextPos.x, nextPos.y, nextPos.z);
        }

        const now = performance.now();
        if (now - lastEmitTime >= 40) {
          lastEmitTime = now;
          s.onMoveObject(dragTarget.uid, nextPos);
        }
      } else if (dragTarget.kind === 'cat') {
        const distMoved = Math.hypot(
          e.clientX - pointerDownClientX,
          e.clientY - pointerDownClientY
        );
        if (distMoved < 6) return;
        updateRayFromClient(e.clientX, e.clientY);
        if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
          const nextCatPos = clampArenaPosition({
            x: _hitPoint.x + dragTarget.offsetX,
            y: 0,
            z: _hitPoint.z + dragTarget.offsetZ,
          });
          catRig.root.position.set(nextCatPos.x, nextCatPos.y, nextCatPos.z);
          const now = performance.now();
          if (now - lastEmitTime >= 40) {
            lastEmitTime = now;
            s.onMoveCat?.(nextCatPos);
          }
        }
      }
    };

    const finishDrag = (e: PointerEvent) => {
      if (!dragTarget) return;
      const s = stateRef.current;

      if (dragTarget.kind === 'prop') {
        const finalPos = computeDraggedPropPosition(e, dragTarget);
        if (finalPos) {
          s.onMoveObject(dragTarget.uid, finalPos);
        }
      } else if (dragTarget.kind === 'cat') {
        const distMoved = Math.hypot(
          e.clientX - pointerDownClientX,
          e.clientY - pointerDownClientY
        );
        if (distMoved < 6) {
          if (!s.reducedMotion) {
            s.jumpTimer = 0.65;
          }
          s.onCatTap?.();
        } else {
          updateRayFromClient(e.clientX, e.clientY);
          if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
            const finalCatPos = clampArenaPosition({
              x: _hitPoint.x + dragTarget.offsetX,
              y: 0,
              z: _hitPoint.z + dragTarget.offsetZ,
            });
            s.onMoveCat?.(finalCatPos);
          }
        }
      }

      dragTarget = null;
      controls.enabled = true;
      setIsPointerDragging(false);
      if (renderer.domElement.hasPointerCapture?.(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      setWebglFallback(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(threeScene, camera);
    });
    resizeObserver.observe(container);

    let cancelPending: (() => void) | null = null;
    let disposed = false;
    let isDocHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTime = performance.now();
    let elapsed = 0;

    function tick() {
      if (disposed || isDocHidden) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;
      const reduced = s.reducedMotion;

      // Subtle cat idle breath, tail sway, blink, and look toward selected object
      const breath = reduced ? 0 : Math.sin(elapsed * 2.1) * 0.015;
      let hopY = 0;
      if (!reduced && s.jumpTimer > 0) {
        s.jumpTimer = Math.max(0, s.jumpTimer - dt);
        const jp = 1 - s.jumpTimer / 0.65;
        hopY = Math.sin(jp * Math.PI) * 0.28;
      }

      catRig.bodyPivot.position.y = hopY;
      catRig.bodyPivot.scale.set(1 + breath * 0.4, 1 + breath, 1 + breath * 0.4);
      catRig.tailPivot.rotation.y = reduced ? 0.12 : Math.sin(elapsed * 2.4) * 0.25;

      const sel = s.objects.find((o) => o.uid === s.selectedUid);
      let desiredHeadYaw = 0;
      let desiredHeadPitch = 0;
      if (sel) {
        const dx = sel.position.x - s.catState.position.x;
        const dz = sel.position.z - s.catState.position.z;
        const dy = sel.position.y - s.catState.position.y;
        const targetAngle = Math.atan2(dx, dz) - s.catState.rotationY;
        desiredHeadYaw = THREE.MathUtils.clamp(targetAngle * 0.45, -0.55, 0.55);
        desiredHeadPitch = dy > 1.1 ? -0.25 : 0;
      }
      catRig.headGroup.rotation.y = reduced
        ? desiredHeadYaw
        : THREE.MathUtils.damp(catRig.headGroup.rotation.y, desiredHeadYaw, 7, dt);
      catRig.headGroup.rotation.x = reduced
        ? desiredHeadPitch
        : THREE.MathUtils.damp(catRig.headGroup.rotation.x, desiredHeadPitch, 7, dt);

      const blinkCycle = elapsed % 4.3;
      const eyeScaleY = !reduced && blinkCycle > 4.12 ? 0.14 : 1.0;
      catRig.leftEye.scale.y = eyeScaleY;
      catRig.rightEye.scale.y = eyeScaleY;

      // Camera center-on-cat animation
      if (s.cameraResetRequested) {
        const catX = s.catState.position.x;
        const catZ = s.catState.position.z;
        const targetCamX = DEFAULT_ARCADE_CAM_POS.x + catX;
        const targetCamY = DEFAULT_ARCADE_CAM_POS.y;
        const targetCamZ = DEFAULT_ARCADE_CAM_POS.z + catZ;
        const targetLookX = DEFAULT_ARCADE_CAM_TARGET.x + catX;
        const targetLookY = DEFAULT_ARCADE_CAM_TARGET.y;
        const targetLookZ = DEFAULT_ARCADE_CAM_TARGET.z + catZ;
        if (reduced) {
          camera.position.set(targetCamX, targetCamY, targetCamZ);
          controls.target.set(targetLookX, targetLookY, targetLookZ);
          s.cameraResetRequested = false;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookX, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookY, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookZ, 7, dt);
          if (
            Math.hypot(
              camera.position.x - targetCamX,
              camera.position.y - targetCamY,
              camera.position.z - targetCamZ
            ) < 0.03
          ) {
            s.cameraResetRequested = false;
          }
        }
      }

      controls.update();
      renderer.render(threeScene, camera);

      if (!s.staticSceneMode && !isDocHidden) {
        cancelPending = scheduleWebGLFrame(
          renderer,
          isSoftwareGl,
          () => disposed || isDocHidden || Boolean(stateRef.current.staticSceneMode),
          tick,
          85
        );
      }
    }

    const onVisibilityChange = () => {
      isDocHidden = typeof document !== 'undefined' && document.hidden;
      if (isDocHidden) {
        cancelPending?.();
        cancelPending = null;
        dragTarget = null;
        controls.enabled = true;
        setIsPointerDragging(false);
      } else {
        lastTime = performance.now();
        tick();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    tick();

    return () => {
      disposed = true;
      syncSceneRef.current = null;
      cameraAndRendererRef.current = null;
      cancelPending?.();
      cancelPending = null;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      for (const inst of propInstances.values()) {
        inst.dispose();
      }
      propInstances.clear();
      studioPropHandles.forEach((h) => h.dispose());
      studioGeos.forEach((g) => g.dispose());
      studioMats.forEach((m) => m.dispose());
      texRegistry.dispose();
      catRig.dispose();
      mats.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      arenaOutlineGeo.dispose();
      arenaLineGeo.dispose();
      arenaOutlineMat.dispose();
      tetherGeo.dispose();
      tetherMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const handleCanvasDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleCanvasDragLeave = () => {
    setIsDraggingOver(false);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const kindRaw =
      e.dataTransfer.getData('application/x-catenglish-prop') ||
      e.dataTransfer.getData('text/plain');
    if (!kindRaw || !(kindRaw in ARCADE_PROP_CATALOG)) return;

    const kind = kindRaw as ArcadePropKind;
    const ref = cameraAndRendererRef.current;
    let dropPos: Vec3 = { x: 0.9, y: 0, z: 0.75 };

    if (ref) {
      const rect = ref.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ref.raycaster.setFromCamera(_rayNdc, ref.camera);
      if (ref.raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        const clampedXZ = clampArenaPosition({ x: _hitPoint.x, y: 0, z: _hitPoint.z });
        const restY = resolveSupportSurfaceY(
          clampedXZ.x,
          clampedXZ.z,
          '__new__',
          kind,
          objects,
          tuckUnderMode || e.altKey
        );
        dropPos = clampArenaPosition({ x: clampedXZ.x, y: restY, z: clampedXZ.z });
      }
    }

    onSpawnObjectAt(kind, dropPos);
  };

  const handleResetView = () => {
    stateRef.current.cameraResetRequested = true;
  };

  return (
    <div
      data-testid="arcade-3d-stage"
      data-object-count={String(objects.length)}
      data-selected-kind={selectedObject?.kind ?? 'none'}
      data-primary-preposition={spatialAnalysis?.primaryPreposition ?? 'none'}
      data-distance={spatialAnalysis ? spatialAnalysis.distanceFromCat.toFixed(2) : '0.00'}
      data-coords={
        spatialAnalysis
          ? `${spatialAnalysis.coordinates.x.toFixed(2)},${spatialAnalysis.coordinates.y.toFixed(2)},${spatialAnalysis.coordinates.z.toFixed(2)}`
          : '0,0,0'
      }
      onDragOver={handleCanvasDragOver}
      onDragLeave={handleCanvasDragLeave}
      onDrop={handleCanvasDrop}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0 flex flex-col'
          : `relative w-full sm:h-full rounded-2xl border flex flex-col sm:block ${className}`
      } overflow-hidden transition-colors bg-[#f4f7f5] dark:bg-[var(--stage-backdrop)] select-none ${
        isDraggingOver ? 'border-emerald-500 ring-2 ring-emerald-400/50' : 'border-slate-200 dark:border-[var(--border-hairline)]'
      }`}
    >
      {/* Screen-reader live spatial state */}
      <span className="sr-only" aria-live="polite">
        {spatialAnalysis
          ? spatialAnalysis.summarySentence
          : 'Arcade 3D sandbox ready. Drag or add an object to inspect coordinates and prepositions.'}
      </span>

      {/* Unobstructed 3D Viewport Area (fixed aspect height on mobile, full container height on sm+ or fullscreen) */}
      <div className={isFullscreen ? 'relative w-full flex-1 min-h-0' : 'relative w-full h-[240px] sm:h-full shrink-0'}>
        {/* WebGL Canvas Mount or Graceful Fallback */}
        {!webglFallback ? (
          <div
            ref={mountRef}
            className={`w-full h-full ${
              isPointerDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-[var(--surface-subtle)]">
            <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
              3D WebGL context unavailable — coordinate HUD still tracks every object
            </p>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1">
              Use the object palette and position controls to test spatial prepositions.
            </p>
          </div>
        )}

        {/* Drop Target Prompt Overlay when dragging from palette */}
        {isDraggingOver && (
          <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-dashed border-emerald-500 bg-emerald-500/10 flex items-center justify-center">
            <span className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold">
              Drop object into 3D CatStage
            </span>
          </div>
        )}

        {/* Top-Right Compact Stage Controls (Axis Drag Toggle + Reset Cat Origin + Center Cat + Full Screen) */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            data-testid="arcade-axis-toggle"
            onClick={() => setVerticalDragMode((v) => !v)}
            aria-pressed={verticalDragMode}
            title="Switch between Floor XZ drag and Vertical Y lift"
            className={`min-h-[40px] px-2.5 flex items-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              verticalDragMode
                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
            }`}
          >
            {verticalDragMode ? (
              <ArrowUpDown className="w-3.5 h-3.5 text-[#6ED3A7]" />
            ) : (
              <Move className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            )}
            <span>{verticalDragMode ? 'Lift Y' : 'Floor XZ'}</span>
          </button>

          {onMoveCat &&
            (Math.abs(catState.position.x) > 0.05 ||
              Math.abs(catState.position.z) > 0.05) && (
              <button
                type="button"
                onClick={() => onMoveCat({ x: 0, y: 0, z: 0 })}
                aria-label="Reset cat to origin"
                title="Reset cat to (0, 0, 0)"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] shadow-xs transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

          {!webglFallback && (
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Center Cat"
              title="Center Cat"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] shadow-xs transition-colors"
            >
              <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            </button>
          )}

          <button
            type="button"
            data-testid="arcade-fullscreen-btn"
            onClick={() => setIsFullscreen((v) => !v)}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border shadow-xs transition-colors ${
              isFullscreen
                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-[#6ED3A7] hover:bg-slate-800 dark:hover:bg-emerald-500'
                : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Bottom Subtle Interaction Helper */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex justify-center">
          <div className="rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] font-medium text-slate-700 dark:text-[var(--text-secondary)] text-center">
            <span className="sm:hidden">
              Drag objects · Toggle <span className="font-semibold">Lift Y</span> for height · Orbit view
            </span>
            <span className="hidden sm:inline">
              Drag objects in 3D · Hold <span className="font-mono font-semibold">Shift</span> or toggle{' '}
              <span className="font-semibold">Lift Y</span> for height · Drag background to orbit
            </span>
          </div>
        </div>
      </div>

      {/* SPATIAL HUD (Docked cleanly below canvas on mobile <sm; floating Top-Left on sm+; never uses backdrop-blur over WebGL) */}
      <aside
        data-testid="arcade-floating-hud"
        aria-label="Real-time spatial HUD"
        className="w-full border-t border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] sm:border sm:rounded-xl sm:bg-white/95 sm:shadow-sm sm:absolute sm:top-3 sm:left-3 sm:z-10 sm:w-[316px] sm:max-w-[calc(100%-6.5rem)]"
      >
        {/* HUD Header */}
        <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-slate-200/80 dark:border-[var(--border-hairline)]">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Spatial HUD
            </p>
            <p
              data-testid="arcade-hud-object-name"
              className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate"
            >
              {spatialAnalysis
                ? hudCollapsed
                  ? `${spatialAnalysis.objectLabel} · ${spatialAnalysis.primaryPreposition}`
                  : spatialAnalysis.objectLabel
                : 'No object selected'}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {spatialAnalysis && onSpeak && (
              <button
                type="button"
                data-testid="arcade-hud-speak"
                onClick={() => onSpeak(spatialAnalysis.summarySentence)}
                aria-label="Speak live spatial sentence"
                title="Speak sentence"
                className="min-w-[40px] min-h-[40px] lg:min-w-[32px] lg:min-h-[32px] rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 flex items-center justify-center transition-colors"
              >
                <Volume2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
              </button>
            )}
            {selectedObject && (
              <button
                type="button"
                data-testid="arcade-hud-delete"
                onClick={() => onDeleteObject(selectedObject.uid)}
                aria-label={`Remove ${selectedObject.label}`}
                title="Remove selected object"
                className="min-w-[40px] min-h-[40px] lg:min-w-[32px] lg:min-h-[32px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-rose-50 dark:hover:bg-rose-950/55 hover:border-rose-300 text-slate-600 dark:text-[var(--text-muted)] hover:text-rose-700 flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
              </button>
            )}
            <button
              type="button"
              data-testid="arcade-hud-collapse"
              onClick={() => setHudCollapsed((c) => !c)}
              aria-expanded={!hudCollapsed}
              aria-label={hudCollapsed ? 'Expand spatial HUD' : 'Collapse spatial HUD'}
              className="min-w-[40px] min-h-[40px] lg:min-w-[32px] lg:min-h-[32px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] flex items-center justify-center transition-colors"
            >
              {hudCollapsed ? (
                <ChevronDown className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
              ) : (
                <ChevronUp className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* HUD Body */}
        {!hudCollapsed && (
          <div className="p-2.5 sm:p-2.5 space-y-2">
            {spatialAnalysis ? (
              <>
                {/* Real-time Coordinates + Distance from Cat */}
                <div className="grid grid-cols-2 sm:grid-cols-[1.25fr_1fr] gap-1.5">
                  <div className="rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-2.5 py-1.5 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                      Coords (X, Y, Z)
                    </p>
                    <p
                      data-testid="arcade-hud-coords"
                      className="font-mono text-[11px] font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums break-words mt-0.5"
                    >
                      {spatialAnalysis.coordinates.x.toFixed(2)},{' '}
                      {spatialAnalysis.coordinates.y.toFixed(2)},{' '}
                      {spatialAnalysis.coordinates.z.toFixed(2)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-2.5 py-1.5 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                      Cat Distance
                    </p>
                    <p
                      data-testid="arcade-hud-distance"
                      className="font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums mt-0.5"
                    >
                      {spatialAnalysis.distanceFromCat.toFixed(2)} u{' '}
                      <span className="text-[10px] font-normal text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                        (XZ {spatialAnalysis.horizontalDistanceFromCat.toFixed(2)})
                      </span>
                    </p>
                  </div>
                </div>

                {/* Live Prepositional Labels */}
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                    Prepositional Labels
                  </p>
                  <div
                    data-testid="arcade-hud-prepositions"
                    className="flex flex-wrap gap-1.5"
                  >
                    {spatialAnalysis.allLabels.map((rel, idx) => (
                      <span
                        key={`${rel.preposition}-${rel.targetUid ?? rel.targetKind}-${idx}`}
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold tracking-tight border ${
                          idx === 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)]'
                        }`}
                      >
                        {rel.badgeText}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Live Grammatical English Sentence */}
                <p
                  data-testid="arcade-hud-sentence"
                  className="text-xs font-medium text-slate-800 dark:text-[var(--text-primary)] leading-snug pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)]"
                >
                  {spatialAnalysis.summarySentence}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                Drag any 3D object from the palette onto the studio floor to inspect live coordinates, distance from the cat, and prepositional labels.
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
