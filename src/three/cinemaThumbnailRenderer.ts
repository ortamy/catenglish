import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CinemaShow } from '../engine/catCinemaEngine';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { buildDioramaProps } from './dioramaProps';
import { getActionMotion, resolveCompanionPoses } from './sceneMotion';

let cachedCinemaThumbnails: Record<string, string> | null = null;

export function getCinemaThumbnailSet(shows: CinemaShow[]): Record<string, string> {
  if (cachedCinemaThumbnails) return cachedCinemaThumbnails;
  if (typeof document === 'undefined') {
    return {};
  }

  const width = 360;
  const height = 225;
  let renderer: THREE.WebGLRenderer | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTex: THREE.Texture | null = null;
  let mats: ReturnType<typeof createCatMaterialLibrary> | null = null;
  let props: ReturnType<typeof buildDioramaProps> | null = null;
  let primaryRig: ReturnType<typeof buildCatRig> | null = null;
  let friendRig: ReturnType<typeof buildCatRig> | null = null;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return {};
  }

  const result: Record<string, string> = {};

  try {
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xf1f5f9, 1.05);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.6);
    key.position.set(3.4, 5.2, 4.4);
    const fill = new THREE.DirectionalLight(0xd1fae5, 0.7);
    fill.position.set(-3.2, 2.5, 2.6);
    scene.add(hemi, key, fill);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 36),
      new THREE.MeshStandardMaterial({ color: 0xeaf1ed, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    scene.add(floor);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 35);
    mats = createCatMaterialLibrary(1);
    props = buildDioramaProps(mats);
    primaryRig = buildCatRig(mats, 'primary');
    friendRig = buildCatRig(mats, 'companionA');
    scene.add(props.root, primaryRig.root, friendRig.root);

    const pos = new THREE.Vector3();

    for (const show of shows) {
      const spec = show.thumbnailScene;
      scene.background = new THREE.Color(
        spec.sceneId === 'cozy-lounge' ? 0xf3eadc : 0xf4f7f5
      );

      props.applySceneSpec(spec);
      primaryRig.applyAppearance({
        persona: show.thumbnailPersona ?? 'classic',
        equippedOutfits: show.thumbnailOutfits ?? [],
        sceneProfessorMode: spec.professorMode,
        sceneHeadphones: spec.showHeadphones,
      });

      const motion = getActionMotion(spec);
      const pose = motion.catAtProgress(0.85, pos);
      primaryRig.root.position.copy(pos);
      primaryRig.root.rotation.set(pose.pitch ?? 0, pose.rotY, pose.roll ?? 0);
      primaryRig.root.scale.setScalar(pose.scale);

      const companions = resolveCompanionPoses(spec);
      if (companions.companionA.visible) {
        friendRig.root.visible = true;
        friendRig.root.position.set(
          companions.companionA.x,
          companions.companionA.y,
          companions.companionA.z
        );
        friendRig.root.rotation.set(0, companions.companionA.rotY, 0);
        friendRig.root.scale.setScalar(companions.companionA.scale);
      } else {
        friendRig.root.visible = false;
      }

      camera.position.copy(motion.camPos);
      camera.lookAt(motion.camTarget);
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
      result[show.id] = renderer.domElement.toDataURL('image/png');
    }

    floor.geometry.dispose();
    (floor.material as THREE.Material).dispose();
    cachedCinemaThumbnails = result;
    return result;
  } catch {
    return {};
  } finally {
    primaryRig?.dispose();
    friendRig?.dispose();
    props?.dispose();
    mats?.dispose();
    envTex?.dispose();
    pmrem?.dispose();
    if (renderer) {
      const gl = renderer.getContext();
      renderer.dispose();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }
}
