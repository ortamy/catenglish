import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TownLocationId, TownLocationSpec } from '../engine/catTownWorld';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { buildCatTownEnvironment } from './catTownProps';

let cachedTownThumbnails: Partial<Record<TownLocationId, string>> | null = null;

export function getCatTownThumbnailSet(
  locations: TownLocationSpec[]
): Partial<Record<TownLocationId, string>> {
  if (cachedTownThumbnails) return cachedTownThumbnails;
  if (typeof document === 'undefined') {
    return {};
  }

  const width = 400;
  const height = 240;
  let renderer: THREE.WebGLRenderer | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTex: THREE.Texture | null = null;
  let mats: ReturnType<typeof createCatMaterialLibrary> | null = null;
  let playerRig: ReturnType<typeof buildCatRig> | null = null;
  let npcRig: ReturnType<typeof buildCatRig> | null = null;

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

  const result: Partial<Record<TownLocationId, string>> = {};

  try {
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xcbd5e1, 0.85);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.3);
    key.position.set(8, 12, 9);
    const rim = new THREE.DirectionalLight(0xa7f3d0, 0.45);
    rim.position.set(-7, 6, -8);
    scene.add(hemi, key, rim);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 240);
    mats = createCatMaterialLibrary(1);
    playerRig = buildCatRig(mats, 'primary');
    npcRig = buildCatRig(mats, 'companionA');
    npcRig.root.scale.setScalar(0.84);
    scene.add(playerRig.root, npcRig.root);

    for (const loc of locations) {
      const env = buildCatTownEnvironment(mats, loc.id);
      scene.add(env.root);

      const { mood } = env;
      scene.background = new THREE.Color(mood.skyHex);
      scene.fog = new THREE.Fog(mood.fogHex, mood.fogNear, mood.fogFar);
      scene.environmentIntensity = mood.envIntensity;
      renderer.toneMappingExposure = mood.exposure;

      hemi.color.setHex(mood.hemiSkyHex);
      hemi.groundColor.setHex(mood.hemiGroundHex);
      hemi.intensity = mood.hemiIntensity;
      key.color.setHex(mood.sunHex);
      key.intensity = mood.sunIntensity;
      key.position.set(...mood.sunPosition);

      playerRig.applyAppearance({
        persona: 'classic',
        equippedOutfits: loc.id === 'observatory' ? ['star-crown'] : [],
      });
      playerRig.root.position.set(loc.spawn.position.x, loc.spawn.position.y, loc.spawn.position.z);
      playerRig.root.rotation.y = loc.spawn.yaw;

      const firstHs = loc.hotspots[0];
      if (firstHs) {
        npcRig.root.visible = true;
        npcRig.applyAppearance({
          persona: 'classic',
          equippedOutfits: firstHs.npcOutfits ?? [],
        });
        npcRig.root.position.set(firstHs.npcPos.x, firstHs.npcPos.y, firstHs.npcPos.z);
        npcRig.root.rotation.y = firstHs.npcYaw;
      } else {
        npcRig.root.visible = false;
      }

      const zoomMul = loc.id === 'grand-world' ? 1.42 : 1.18;
      camera.position.set(
        loc.spawn.position.x + loc.cameraOffset.x * zoomMul,
        loc.cameraOffset.y * (loc.id === 'grand-world' ? 1.18 : 1.05),
        loc.spawn.position.z + loc.cameraOffset.z * zoomMul
      );
      camera.lookAt(
        loc.cameraTargetOffset.x,
        loc.cameraTargetOffset.y + 0.1,
        loc.cameraTargetOffset.z - (loc.id === 'grand-world' ? 2.2 : 0.5)
      );
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
      result[loc.id] = renderer.domElement.toDataURL('image/png');

      scene.remove(env.root);
      env.dispose();
    }

    cachedTownThumbnails = result;
    return result;
  } catch {
    return {};
  } finally {
    playerRig?.dispose();
    npcRig?.dispose();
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

import type { SpeakingClubRoomSpec } from '../engine/speakingClubCatalog';
import type { SpeakingClubThemeId } from '../types/multiplayer';
import { buildMeowhubBreakoutEnvironment } from './meowhubProps';

let cachedClubThumbnails: Partial<Record<SpeakingClubThemeId, string>> | null = null;

export function getSpeakingClubThumbnailSet(
  rooms: SpeakingClubRoomSpec[]
): Partial<Record<SpeakingClubThemeId, string>> {
  if (cachedClubThumbnails) return cachedClubThumbnails;
  if (typeof document === 'undefined') {
    return {};
  }

  const width = 400;
  const height = 240;
  let renderer: THREE.WebGLRenderer | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTex: THREE.Texture | null = null;
  let mats: ReturnType<typeof createCatMaterialLibrary> | null = null;
  let hostARig: ReturnType<typeof buildCatRig> | null = null;
  let hostBRig: ReturnType<typeof buildCatRig> | null = null;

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

  const result: Partial<Record<SpeakingClubThemeId, string>> = {};

  try {
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xcbd5e1, 0.85);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.3);
    key.position.set(8, 12, 9);
    const rim = new THREE.DirectionalLight(0xa7f3d0, 0.45);
    rim.position.set(-7, 6, -8);
    scene.add(hemi, key, rim);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    mats = createCatMaterialLibrary(1);
    hostARig = buildCatRig(mats, 'companionA');
    hostBRig = buildCatRig(mats, 'companionB');
    scene.add(hostARig.root, hostBRig.root);

    for (const room of rooms) {
      const env = buildMeowhubBreakoutEnvironment(mats, room.themeId);
      scene.add(env.root);

      const { mood } = env;
      scene.background = new THREE.Color(mood.skyHex);
      scene.fog = new THREE.Fog(mood.fogHex, mood.fogNear, mood.fogFar);
      scene.environmentIntensity = mood.envIntensity;
      renderer.toneMappingExposure = mood.exposure;

      hemi.color.setHex(mood.hemiSkyHex);
      hemi.groundColor.setHex(mood.hemiGroundHex);
      hemi.intensity = mood.hemiIntensity;
      key.color.setHex(mood.sunHex);
      key.intensity = mood.sunIntensity;
      key.position.set(...mood.sunPosition);

      const [hostA, hostB] = room.coHosts;
      hostARig.applyAppearance({
        persona: hostA.catPersona,
        equippedOutfits: hostA.equippedOutfits,
      });
      hostARig.root.position.set(hostA.anchorPos.x, hostA.anchorPos.y, hostA.anchorPos.z);
      hostARig.root.rotation.y = hostA.anchorYaw;

      hostBRig.applyAppearance({
        persona: hostB.catPersona,
        equippedOutfits: hostB.equippedOutfits,
      });
      hostBRig.root.position.set(hostB.anchorPos.x, hostB.anchorPos.y, hostB.anchorPos.z);
      hostBRig.root.rotation.y = hostB.anchorYaw;

      camera.position.set(
        room.spawn.position.x + room.cameraOffset.x * 1.15,
        room.cameraOffset.y * 1.06,
        room.spawn.position.z + room.cameraOffset.z * 1.15
      );
      camera.lookAt(
        room.cameraTargetOffset.x,
        room.cameraTargetOffset.y + 0.15,
        room.cameraTargetOffset.z - 0.65
      );
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
      result[room.themeId] = renderer.domElement.toDataURL('image/png');

      scene.remove(env.root);
      env.dispose();
    }

    cachedClubThumbnails = result;
    return result;
  } catch {
    return {};
  } finally {
    hostARig?.dispose();
    hostBRig?.dispose();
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

