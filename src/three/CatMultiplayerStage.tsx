import {OWNER_ARCHITECT_ID} from '../engine/ownerArchitect';
import {RoomJailCages} from './RoomJailCages';
import {isJailed,visibleRoomOutfits} from '../engine/roomModerationClient';
import {VerifiedAdminBadge} from '../components/RoomModerationPanel';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Cat, Crosshair, Maximize2, Minimize2 } from 'lucide-react';
import {
  CatActorCollider,
  CatPhysicsBody,
  createCatPhysicsBody,
  resolveCatWorldCollisions,
  resolveSupportSurface,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import {
  clampToLocationBounds,
  getLocationPhysicsLayout,
  getLocationSpec,
  TownLocationId,
  Vec3Town,
} from '../engine/catTownWorld';
import {
  formatPlayerDisplayName,
  isPlayerWithinGatherRadius,
} from '../engine/multiplayerEngine';
import {
  clampToBreakoutBounds,
  getBreakoutPhysicsLayout,
  getSpeakingClubRoomByTheme,
} from '../engine/speakingClubCatalog';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import {
  AiCoHostPersona,
  MultiplayerActionState,
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  SpeakingClubThemeId,
} from '../types/multiplayer';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, CatRig, CatVariant } from './catModel';
import { buildCatTownEnvironment } from './catTownProps';
import { buildMeowhubBreakoutEnvironment } from './meowhubProps';
import { createSafeWebGLRenderer, detectSoftwareWebGL } from './webglLifecycle';

interface ChatBubbleSnapshot {
  text: string;
  expiresAt: number;
}

interface CatMultiplayerStageProps {
  locationId: TownLocationId;
  themeId?: SpeakingClubThemeId;
  selfPlayerId: string;
  selfPersona: CatPersonaId;
  selfOutfits: CatOutfitId[];
  selfProfessorAccessories: boolean;
  players: MultiplayerPlayerState[];
  mutedPlayerIds: string[];
  chatBubblesByPlayer: Record<string, ChatBubbleSnapshot>;
  gatherSpot: MultiplayerGatherSpot | null;
  gatherArrived: boolean;
  localEmoteRequest: { emote: MultiplayerActionState; nonce: number } | null;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  onEmitMove: (pos: Vec3Town, yaw: number, action: MultiplayerActionState) => void;
  onReachGatherSpot?: (pos: Vec3Town) => void;
  onCatTap?: () => void;
  onCoHostTap?: (host: AiCoHostPersona) => void;
  className?: string;
}


function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _projVec = new THREE.Vector3();

interface RemoteRigSlot {
  playerId: string;
  rig: CatRig;
  shadow: THREE.Mesh;
  appearanceKey: string;
  architectRig:boolean;
  currentPos: Vec3Town;
  targetPos: Vec3Town;
  currentYaw: number;
  targetYaw: number;
  action: MultiplayerActionState;
  emoteUntilMs: number;
  walkPhase: number;
}

interface AiHostRigSlot {
  host: AiCoHostPersona;
  rig: CatRig;
  shadow: THREE.Mesh;
}

function applyRigPose(
  rig: CatRig,
  action: MultiplayerActionState,
  phase: number,
  t: number
): void {
  rig.bodyPivot.position.set(0, 0, 0);
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.tailPivot.rotation.set(0.32, Math.sin(t * 2.2) * 0.16, 0);

  if (action === 'walk') {
    const bob = Math.abs(Math.sin(phase * 2)) * 0.065;
    rig.bodyPivot.position.y = bob;
    rig.bodyPivot.rotation.z = Math.sin(phase) * 0.06;
    rig.leftArm.rotation.x = Math.sin(phase) * 0.45;
    rig.rightArm.rotation.x = -Math.sin(phase) * 0.45;
    rig.tailPivot.rotation.y = Math.sin(phase * 1.4) * 0.28;
  } else if (action === 'wave') {
    rig.rightArm.rotation.z = -1.9 + Math.sin(t * 9.5) * 0.45;
    rig.headGroup.rotation.z = Math.sin(t * 4) * 0.08;
  } else if (action === 'sit') {
    rig.bodyPivot.position.y = -0.11;
    rig.bodyPivot.rotation.x = -0.09;
    rig.headGroup.rotation.x = 0.06;
  } else if (action === 'dance') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(t * 7.5)) * 0.14;
    rig.bodyPivot.rotation.y = Math.sin(t * 3.8) * 0.35;
    rig.leftArm.rotation.z = 0.8 + Math.sin(t * 7.5) * 0.5;
    rig.rightArm.rotation.z = -0.8 - Math.sin(t * 7.5) * 0.5;
  } else if (action === 'meow') {
    rig.headGroup.rotation.x = -0.14 + Math.sin(t * 10) * 0.06;
    rig.bodyPivot.position.y = Math.abs(Math.sin(t * 6)) * 0.05;
  } else {
    rig.bodyPivot.position.y = Math.sin(t * 2.1) * 0.015;
  }
}

export const CatMultiplayerStage: React.FC<CatMultiplayerStageProps> = ({
  locationId,
  themeId,
  selfPlayerId,
  selfPersona,
  selfOutfits,
  selfProfessorAccessories,
  players,
  mutedPlayerIds,
  chatBubblesByPlayer,
  gatherSpot,
  gatherArrived,
  localEmoteRequest,
  reducedMotion = false,
  staticSceneMode = false,
  touchVectorRef,
  onEmitMove,
  onReachGatherSpot,
  onCatTap,
  onCoHostTap,
  className = '',
}) => {
  const clubSpec = themeId ? getSpeakingClubRoomByTheme(themeId) : null;
  const locSpec = getLocationSpec(locationId);
  const spawnSpec = clubSpec ? clubSpec.spawn : locSpec.spawn;
  const camOffset = clubSpec ? clubSpec.cameraOffset : locSpec.cameraOffset;
  const camTargetOffset = clubSpec ? clubSpec.cameraTargetOffset : locSpec.cameraTargetOffset;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [webglFallback, setWebglFallback] = useState(false);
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

  const stateRef = useRef({
    locationId,
    themeId,
    selfPlayerId,
    selfPersona,
    selfOutfits,
    selfProfessorAccessories,
    players,
    mutedPlayerIds,
    chatBubblesByPlayer,
    gatherSpot,
    gatherArrived,
    reducedMotion,
    touchVectorRef,
    onEmitMove,
    onReachGatherSpot,
    onCatTap,
    onCoHostTap,
    physicsBody: createCatPhysicsBody(spawnSpec.position) as CatPhysicsBody,
    catPos: { ...spawnSpec.position } as Vec3Town,
    catYaw: spawnSpec.yaw,
    jumpQueued: false,
    walkCycle: 0,
    localAction: 'idle' as MultiplayerActionState,
    emoteUntilMs: 0,
    lastEmoteNonce: 0,
    lastEmitMs: 0,
    lastEmittedAction: 'idle' as MultiplayerActionState,
    lastEmittedPos: { ...spawnSpec.position } as Vec3Town,
    lastGatherReportRound: '',
    lastGatherEmitMs: 0,
    keys: new Set<string>(),
    clickTarget: null as Vec3Town | null,
    cameraResetRequested: false,
    syncPlayersNow: null as (() => void) | null,
    syncSelfAppearanceNow: null as (() => void) | null,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.locationId = locationId;
    s.themeId = themeId;
    if(s.selfPlayerId!==selfPlayerId){
      const authoritative=players.find(p=>p.playerId===selfPlayerId);
      if(authoritative&&/^mp_[a-f0-9]{36}$/.test(selfPlayerId)){
        s.physicsBody=createCatPhysicsBody(authoritative.pos);s.catPos={...authoritative.pos};s.catYaw=authoritative.yaw;s.clickTarget=null;s.jumpQueued=false;
      }
    }
    s.selfPlayerId = selfPlayerId;
    s.selfPersona = selfPersona;
    s.selfOutfits = selfOutfits;
    s.selfProfessorAccessories = selfProfessorAccessories;
    s.players = players;
    s.mutedPlayerIds = mutedPlayerIds;
    s.chatBubblesByPlayer = chatBubblesByPlayer;
    s.gatherSpot = gatherSpot;
    s.gatherArrived = gatherArrived;
    s.reducedMotion = reducedMotion;
    s.touchVectorRef = touchVectorRef;
    s.onEmitMove = onEmitMove;
    s.onReachGatherSpot = onReachGatherSpot;
    s.onCatTap = onCatTap;
    s.onCoHostTap = onCoHostTap;

    if (localEmoteRequest && localEmoteRequest.nonce !== s.lastEmoteNonce) {
      s.lastEmoteNonce = localEmoteRequest.nonce;
      s.localAction = localEmoteRequest.emote;
      if (localEmoteRequest.emote === 'jump' && !reducedMotion) {
        s.jumpQueued = true;
      } else {
        s.emoteUntilMs = performance.now() + 2200;
      }
    }

    s.syncSelfAppearanceNow?.();
    s.syncPlayersNow?.();
  }, [
    locationId,
    themeId,
    selfPlayerId,
    selfPersona,
    selfOutfits,
    selfProfessorAccessories,
    players,
    mutedPlayerIds,
    chatBubblesByPlayer,
    gatherSpot,
    gatherArrived,
    localEmoteRequest,
    reducedMotion,
    touchVectorRef,
    onEmitMove,
    onReachGatherSpot,
    onCatTap,
    onCoHostTap,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const activeClub = themeId ? getSpeakingClubRoomByTheme(themeId) : null;
    const spec = getLocationSpec(locationId);
    const activeSpawn = activeClub ? activeClub.spawn : spec.spawn;
    const activeCamOffset = activeClub ? activeClub.cameraOffset : spec.cameraOffset;
    const activeCamTarget = activeClub ? activeClub.cameraTargetOffset : spec.cameraTargetOffset;

    const physicsLayout = themeId
      ? getBreakoutPhysicsLayout(themeId)
      : getLocationPhysicsLayout(locationId);

    const selfServerState = stateRef.current.players.find(
      (p) => p.playerId === stateRef.current.selfPlayerId
    );
    const initialPos = selfServerState
      ? { ...selfServerState.pos }
      : { ...activeSpawn.position };

    stateRef.current.physicsBody = createCatPhysicsBody(initialPos);
    stateRef.current.catPos = initialPos;
    stateRef.current.catYaw = selfServerState?.yaw ?? activeSpawn.yaw;
    stateRef.current.jumpQueued = false;
    stateRef.current.clickTarget = null;
    stateRef.current.localAction = 'idle';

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

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const mats = createCatMaterialLibrary(maxAniso);
    const roomEnvObj = themeId
      ? buildMeowhubBreakoutEnvironment(mats, themeId, maxAniso)
      : buildCatTownEnvironment(mats, locationId);
    const { mood } = roomEnvObj;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mood.exposure;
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
    threeScene.background = new THREE.Color(mood.skyHex);
    threeScene.fog = new THREE.Fog(mood.fogHex, mood.fogNear, mood.fogFar);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    threeScene.environment = envTex;
    threeScene.environmentIntensity = mood.envIntensity;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 75);
    camera.position.set(
      stateRef.current.catPos.x + activeCamOffset.x,
      activeCamOffset.y,
      stateRef.current.catPos.z + activeCamOffset.z
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.5;
    controls.maxDistance = 19;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.target.set(
      stateRef.current.catPos.x + activeCamTarget.x,
      activeCamTarget.y,
      stateRef.current.catPos.z + activeCamTarget.z
    );
    controls.update();

    const hemiLight = new THREE.HemisphereLight(
      mood.hemiSkyHex,
      mood.hemiGroundHex,
      mood.hemiIntensity
    );
    threeScene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(mood.sunHex, mood.sunIntensity);
    sunLight.position.set(...mood.sunPosition);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1.5;
      sunLight.shadow.camera.far = 36;
      sunLight.shadow.camera.left = -12;
      sunLight.shadow.camera.right = 12;
      sunLight.shadow.camera.top = 12;
      sunLight.shadow.camera.bottom = -12;
      sunLight.shadow.bias = -0.0005;
    }
    threeScene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xa7f3d0, 0.36);
    rimLight.position.set(-9, 6, -9);
    threeScene.add(rimLight);
    threeScene.add(roomEnvObj.root);

    // Local Player Cat + contact shadow
    const playerCat = buildCatRig(mats, 'primary');
    playerCat.root.position.set(
      stateRef.current.catPos.x,
      stateRef.current.catPos.y,
      stateRef.current.catPos.z
    );
    playerCat.root.rotation.y = stateRef.current.catYaw;

    const contactShadowGeo = new THREE.CircleGeometry(0.46, 20);
    const contactShadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(
      stateRef.current.catPos.x,
      0.018,
      stateRef.current.catPos.z
    );
    threeScene.add(playerCat.root, contactShadow);

    // Build 2 AI Co-Host Cat avatars if inside a Speaking Club room
    const aiHostSlots: AiHostRigSlot[] = [];
    if (activeClub) {
      for (const host of activeClub.coHosts) {
        const rig = buildCatRig(mats, host.variant);
        rig.applyAppearance({
          persona: host.catPersona,
          equippedOutfits: host.equippedOutfits,
        });
        rig.root.position.set(host.anchorPos.x, host.anchorPos.y, host.anchorPos.z);
        rig.root.rotation.y = host.anchorYaw;
        const shadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.set(host.anchorPos.x, 0.018, host.anchorPos.z);
        threeScene.add(rig.root, shadow);
        aiHostSlots.push({ host, rig, shadow });
      }
    }

    // Gather Target Beacon Ring
    const beaconGroup = new THREE.Group();
    const beaconRingGeo = new THREE.RingGeometry(1.5, 1.85, 40);
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.04;
    const beaconCoreGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.4, 16);
    const beaconCoreMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.45,
    });
    const beaconCore = new THREE.Mesh(beaconCoreGeo, beaconCoreMat);
    beaconCore.position.y = 0.7;
    beaconGroup.add(beaconRing, beaconCore);
    beaconGroup.visible = false;
    threeScene.add(beaconGroup);

    // Remote Player Rigs Map
    const remoteSlots = new Map<string, RemoteRigSlot>();
    const jailCages=new RoomJailCages(threeScene);
    const variants: CatVariant[] = ['primary', 'companionA', 'companionB'];

    const syncSelfAppearance = () => {
      const s = stateRef.current;
      playerCat.applyAppearance({
        persona: s.selfPersona,
        equippedOutfits: s.selfOutfits,
        sceneProfessorMode: s.selfProfessorAccessories,
      });
    };
    stateRef.current.syncSelfAppearanceNow = syncSelfAppearance;
    syncSelfAppearance();

    const syncRemotePlayers = () => {
      const s = stateRef.current;
      const activeRemoteIds = new Set<string>();

      for (const p of s.players) {
        if (p.playerId === s.selfPlayerId) continue;
        activeRemoteIds.add(p.playerId);

        const verifiedOutfits=visibleRoomOutfits(p);
        const architectRig=verifiedOutfits.includes(OWNER_ARCHITECT_ID);
        const appKey = `${p.catPersona}|${p.professorAccessories ? '1' : '0'}|${verifiedOutfits.join(',')}`;
        let slot = remoteSlots.get(p.playerId);
        if(slot&&slot.architectRig!==architectRig){threeScene.remove(slot.rig.root,slot.shadow);slot.rig.dispose();remoteSlots.delete(p.playerId);slot=undefined;}

        if (!slot) {
          const hash = p.playerId
            .split('')
            .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          const variant =
            architectRig || p.catPersona === 'pink-teacher' ? 'primary' : variants[hash % variants.length];
          const rig = buildCatRig(mats, variant);
          rig.applyAppearance({
            persona: p.catPersona,
            equippedOutfits: verifiedOutfits,
            sceneProfessorMode: p.professorAccessories,
          });
          rig.root.position.set(p.pos.x, p.pos.y, p.pos.z);
          rig.root.rotation.y = p.yaw;

          const shadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.set(p.pos.x, 0.018, p.pos.z);

          threeScene.add(rig.root, shadow);
          slot = {
            playerId: p.playerId,
            rig,
            shadow,
            appearanceKey: appKey,
            architectRig,
            currentPos: { ...p.pos },
            targetPos: { ...p.pos },
            currentYaw: p.yaw,
            targetYaw: p.yaw,
            action: p.action,
            emoteUntilMs: p.emoteUntilMs,
            walkPhase: 0,
          };
          remoteSlots.set(p.playerId, slot);
        } else {
          slot.targetPos = { ...p.pos };
          if(isJailed(p))slot.currentPos={...p.pos};
          slot.targetYaw = p.yaw;
          slot.action = p.action;
          slot.emoteUntilMs = p.emoteUntilMs;
          if (slot.appearanceKey !== appKey) {
            slot.appearanceKey = appKey;
            slot.rig.applyAppearance({
              persona: p.catPersona,
              equippedOutfits: verifiedOutfits,
              sceneProfessorMode: p.professorAccessories,
            });
          }
        }
      }

      for (const [pid, slot] of remoteSlots.entries()) {
        if (!activeRemoteIds.has(pid)) {
          threeScene.remove(slot.rig.root, slot.shadow);
          slot.rig.dispose();
          remoteSlots.delete(pid);
        }
      }
    };

    stateRef.current.syncPlayersNow = syncRemotePlayers;
    syncRemotePlayers();

    // Include both remote humans and AI Co-Host cats in actor collider pool (zero clipping!)
    const remoteColliderPool: CatActorCollider[] = [];
    const syncRemoteColliderPool = () => {
      let i = 0;
      for (const slot of remoteSlots.values()) {
        if (i < remoteColliderPool.length) {
          remoteColliderPool[i].id = slot.playerId;
          remoteColliderPool[i].x = slot.currentPos.x;
          remoteColliderPool[i].y = slot.currentPos.y;
          remoteColliderPool[i].z = slot.currentPos.z;
        } else {
          remoteColliderPool.push({
            id: slot.playerId,
            label: 'Friend Cat',
            x: slot.currentPos.x,
            y: slot.currentPos.y,
            z: slot.currentPos.z,
            radius: 0.4,
            height: 1.5,
          });
        }
        i += 1;
      }
      for (const aiSlot of aiHostSlots) {
        if (i < remoteColliderPool.length) {
          remoteColliderPool[i].id = aiSlot.host.id;
          remoteColliderPool[i].x = aiSlot.host.anchorPos.x;
          remoteColliderPool[i].y = aiSlot.host.anchorPos.y;
          remoteColliderPool[i].z = aiSlot.host.anchorPos.z;
        } else {
          remoteColliderPool.push({
            id: aiSlot.host.id,
            label: aiSlot.host.name,
            x: aiSlot.host.anchorPos.x,
            y: aiSlot.host.anchorPos.y,
            z: aiSlot.host.anchorPos.z,
            radius: 0.42,
            height: 1.5,
          });
        }
        i += 1;
      }
      remoteColliderPool.length = i;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if(isJailed(stateRef.current.players.find(p=>p.playerId===stateRef.current.selfPlayerId)))return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)
      ) {
        if (key === ' ') {
          e.preventDefault();
          const st = stateRef.current;
          if (!st.reducedMotion) {
            st.jumpQueued = true;
            st.localAction = 'jump';
          }
        } else {
          stateRef.current.keys.add(key);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys.delete(e.key.toLowerCase());
    };
    const onWindowBlur = () => {
      stateRef.current.keys.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if(isJailed(stateRef.current.players.find(p=>p.playerId===stateRef.current.selfPlayerId)))return;
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if(isJailed(stateRef.current.players.find(p=>p.playerId===stateRef.current.selfPlayerId)))return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);

      const catHits = raycaster.intersectObject(playerCat.root, true);
      if (catHits.length > 0) {
        const st = stateRef.current;
        if (st.physicsBody.grounded && !st.reducedMotion) {
          st.physicsBody.velY = 4.9;
          st.physicsBody.grounded = false;
        }
        st.onCatTap?.();
        return;
      }

      for (const aiSlot of aiHostSlots) {
        if (raycaster.intersectObject(aiSlot.rig.root, true).length > 0) {
          stateRef.current.onCoHostTap?.(aiSlot.host);
          return;
        }
      }

      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        syncRemoteColliderPool();
        const clamped = themeId
          ? clampToBreakoutBounds({ x: _hitPoint.x, y: 0, z: _hitPoint.z }, themeId)
          : clampToLocationBounds({ x: _hitPoint.x, y: 0, z: _hitPoint.z }, locationId);
        const resolved = resolveCatWorldCollisions(clamped, physicsLayout, {
          otherCats: remoteColliderPool,
        });
        const safe = { x: resolved.x, y: resolved.y, z: resolved.z };
        stateRef.current.clickTarget = safe;
        roomEnvObj.setTrajectoryPath([{ ...stateRef.current.catPos }, safe], safe);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 75);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateProjectedLabel(
      playerId: string,
      worldPos: Vec3Town,
      viewW: number,
      viewH: number
    ) {
      const el = overlayRefs.current.get(playerId);
      if (!el) return;
      _projVec.set(worldPos.x, worldPos.y + 1.58, worldPos.z);
      _projVec.project(camera);
      if (_projVec.z > 1 || _projVec.z < -1) {
        el.style.opacity = '0';
        return;
      }
      const px = (_projVec.x * 0.5 + 0.5) * viewW;
      const py = (-_projVec.y * 0.5 + 0.5) * viewH;
      if (px < -40 || px > viewW + 40 || py < -30 || py > viewH + 30) {
        el.style.opacity = '0';
        return;
      }
      el.style.opacity = '1';
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }

    const moveDirVec = { x: 0, z: 0 };

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const wallNow = Date.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;
      const serverSelf=s.players.find(p=>p.playerId===s.selfPlayerId);
      const jailed=isJailed(serverSelf,wallNow);
      if(jailed&&serverSelf){
        s.keys.clear();s.clickTarget=null;s.jumpQueued=false;s.localAction='idle';s.emoteUntilMs=0;
        s.physicsBody.pos.x=serverSelf.pos.x;s.physicsBody.pos.y=serverSelf.pos.y;s.physicsBody.pos.z=serverSelf.pos.z;
        s.physicsBody.velY=0;s.physicsBody.grounded=true;s.physicsBody.jumpBuffered=false;s.catYaw=serverSelf.yaw;
      }
      syncRemoteColliderPool();

      let inputX = 0;
      let inputZ = 0;
      if (s.keys.has('w') || s.keys.has('arrowup')) inputZ -= 1;
      if (s.keys.has('s') || s.keys.has('arrowdown')) inputZ += 1;
      if (s.keys.has('a') || s.keys.has('arrowleft')) inputX -= 1;
      if (s.keys.has('d') || s.keys.has('arrowright')) inputX += 1;

      const touchVec = s.touchVectorRef?.current;
      if (touchVec && (Math.abs(touchVec.x) > 0.05 || Math.abs(touchVec.z) > 0.05)) {
        inputX += touchVec.x;
        inputZ += touchVec.z;
      }

      if(jailed){inputX=0;inputZ=0;}
      if (inputX !== 0 || inputZ !== 0) {
        s.clickTarget = null;
        if (s.localAction === 'sit' || s.localAction === 'dance' || s.localAction === 'wave') {
          s.localAction = 'walk';
          s.emoteUntilMs = 0;
        }
      }

      let isMoving = false;
      const moveSpeed = 3.7;
      const jumpReq = s.jumpQueued;
      s.jumpQueued = false;

      if (jailed) { /* exact server anchor, no collision or gravity integration */ } else if (inputX !== 0 || inputZ !== 0) {
        const len = Math.hypot(inputX, inputZ) || 1;
        const nx = inputX / len;
        const nz = inputZ / len;
        moveDirVec.x = nx;
        moveDirVec.z = nz;
        stepCatPhysics(s.physicsBody, physicsLayout, {
          rawDt: dt,
          moveDir: moveDirVec,
          moveSpeed,
          jumpRequested: jumpReq,
          otherCats: remoteColliderPool,
          reducedMotion: s.reducedMotion,
        });
        const targetYaw = Math.atan2(nx, nz);
        s.catYaw += shortestAngleDiff(s.catYaw, targetYaw) * Math.min(1, dt * 12);
        isMoving = true;
      } else if (s.clickTarget) {
        const dx = s.clickTarget.x - s.catPos.x;
        const dz = s.clickTarget.z - s.catPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.16) {
          s.clickTarget = null;
          roomEnvObj.setTrajectoryPath([], null);
          moveDirVec.x = 0;
          moveDirVec.z = 0;
          stepCatPhysics(s.physicsBody, physicsLayout, {
            rawDt: dt,
            moveDir: moveDirVec,
            jumpRequested: jumpReq,
            otherCats: remoteColliderPool,
            reducedMotion: s.reducedMotion,
          });
        } else {
          const prevX = s.physicsBody.pos.x;
          const prevZ = s.physicsBody.pos.z;
          const nx = dx / dist;
          const nz = dz / dist;
          moveDirVec.x = nx;
          moveDirVec.z = nz;
          const physRes = stepCatPhysics(s.physicsBody, physicsLayout, {
            rawDt: dt,
            moveDir: moveDirVec,
            moveSpeed,
            jumpRequested: jumpReq,
            otherCats: remoteColliderPool,
            reducedMotion: s.reducedMotion,
          });
          const targetYaw = Math.atan2(nx, nz);
          s.catYaw += shortestAngleDiff(s.catYaw, targetYaw) * Math.min(1, dt * 12);
          isMoving = true;
          if (
            (physRes.blockedByColliderId || physRes.blockedByCatId) &&
            Math.hypot(s.physicsBody.pos.x - prevX, s.physicsBody.pos.z - prevZ) < 0.004
          ) {
            s.clickTarget = null;
            roomEnvObj.setTrajectoryPath([], null);
          }
        }
      } else {
        moveDirVec.x = 0;
        moveDirVec.z = 0;
        stepCatPhysics(s.physicsBody, physicsLayout, {
          rawDt: dt,
          moveDir: moveDirVec,
          jumpRequested: jumpReq,
          otherCats: remoteColliderPool,
          reducedMotion: s.reducedMotion,
        });
      }

      s.catPos.x = s.physicsBody.pos.x;
      s.catPos.y = s.physicsBody.pos.y;
      s.catPos.z = s.physicsBody.pos.z;

      let currentAction: MultiplayerActionState = s.localAction;
      if (!s.physicsBody.grounded) {
        currentAction = 'jump';
      } else if (isMoving) {
        currentAction = 'walk';
      } else if (now < s.emoteUntilMs) {
        currentAction = s.localAction;
      } else if (s.localAction !== 'sit') {
        currentAction = 'idle';
        s.localAction = 'idle';
      }

      if (isMoving) {
        s.walkCycle += dt * 11;
      }

      playerCat.root.position.set(s.catPos.x, s.catPos.y, s.catPos.z);
      if(jailed){
        const coord=[s.catPos.x,s.catPos.y,s.catPos.z].map(v=>v.toFixed(2)).join(',');
        if(container.dataset.localJailAnchor!==coord)container.dataset.localJailAnchor=coord;
      } else if(container.dataset.localJailAnchor)delete container.dataset.localJailAnchor;
      playerCat.root.rotation.y = s.catYaw;
      const supportY = resolveSupportSurface(s.catPos, physicsLayout).y;
      contactShadow.position.set(s.catPos.x, Math.max(0.018, supportY + 0.018), s.catPos.z);
      const lift = Math.max(0, s.catPos.y - supportY);
      contactShadow.scale.setScalar(Math.max(0.55, 1 - lift * 0.28));
      applyRigPose(playerCat, currentAction, s.walkCycle, elapsed);
      playerCat.updateOwnerArchitectMotion(elapsed,dt,isMoving,s.reducedMotion);

      // Animate AI Co-Host cats (gentle idle / wave when speaking)
      for (let idx = 0; idx < aiHostSlots.length; idx++) {
        const aiSlot = aiHostSlots[idx];
        const bubble = s.chatBubblesByPlayer[aiSlot.host.id];
        const isSpeaking = Boolean(bubble && bubble.expiresAt > wallNow);
        const targetYaw = isSpeaking
          ? Math.atan2(
              s.catPos.x - aiSlot.host.anchorPos.x,
              s.catPos.z - aiSlot.host.anchorPos.z
            )
          : aiSlot.host.anchorYaw;
        aiSlot.rig.root.rotation.y +=
          shortestAngleDiff(aiSlot.rig.root.rotation.y, targetYaw) * Math.min(1, dt * 6);
        applyRigPose(
          aiSlot.rig,
          isSpeaking ? (idx === 0 ? 'wave' : 'meow') : 'idle',
          0,
          elapsed + idx * 1.3
        );
      }

      if (s.cameraResetRequested) {
        s.cameraResetRequested = false;
        controls.target.set(
          s.catPos.x + activeCamTarget.x,
          activeCamTarget.y,
          s.catPos.z + activeCamTarget.z
        );
        camera.position.set(
          s.catPos.x + activeCamOffset.x,
          activeCamOffset.y,
          s.catPos.z + activeCamOffset.z
        );
      }
      controls.update();

      const distSinceEmit = Math.hypot(
        s.catPos.x - s.lastEmittedPos.x,
        s.catPos.z - s.lastEmittedPos.z
      );
      const yChanged = Math.abs(s.catPos.y - s.lastEmittedPos.y) > 0.05;
      const actionChanged = currentAction !== s.lastEmittedAction;
      if (!jailed && (
        (now - s.lastEmitMs >= 60 && (distSinceEmit > 0.03 || yChanged || actionChanged)) ||
        (actionChanged && currentAction === 'idle')
      )) {
        s.lastEmitMs = now;
        s.lastEmittedPos = { ...s.catPos };
        s.lastEmittedAction = currentAction;
        s.onEmitMove({ ...s.catPos }, s.catYaw, currentAction);
      }

      if (!jailed && s.gatherSpot && s.gatherSpot.locationId === locationId) {
        beaconGroup.visible = true;
        beaconGroup.position.set(s.gatherSpot.targetPos.x, 0, s.gatherSpot.targetPos.z);
        const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
        beaconRing.scale.setScalar(pulse);
        beaconRingMat.color.setHex(s.gatherArrived ? 0xf59e0b : 0x10b981);
        beaconCoreMat.color.setHex(s.gatherArrived ? 0xfbbf24 : 0x34d399);

        if (
          !s.gatherArrived &&
          now - s.lastGatherEmitMs >= 260 &&
          isPlayerWithinGatherRadius(s.catPos, s.gatherSpot.targetPos, s.gatherSpot.radius)
        ) {
          s.lastGatherEmitMs = now;
          if (
            Math.hypot(s.catPos.x - s.lastEmittedPos.x, s.catPos.z - s.lastEmittedPos.z) > 0.02
          ) {
            s.lastEmitMs = now;
            s.lastEmittedPos = { ...s.catPos };
            s.lastEmittedAction = currentAction;
            s.onEmitMove({ ...s.catPos }, s.catYaw, currentAction);
          }
          s.onReachGatherSpot?.({ ...s.catPos });
        }
      } else {
        beaconGroup.visible = false;
      }

      const lerpAlpha = s.reducedMotion ? 1 : Math.min(1, dt * 11);
      for (const slot of remoteSlots.values()) {
        const dx = slot.targetPos.x - slot.currentPos.x;
        const dz = slot.targetPos.z - slot.currentPos.z;
        const movingRemote = Math.hypot(dx, dz) > 0.04;

        slot.currentPos.x += dx * lerpAlpha;
        slot.currentPos.y += (slot.targetPos.y - slot.currentPos.y) * lerpAlpha;
        slot.currentPos.z += dz * lerpAlpha;
        slot.currentYaw += shortestAngleDiff(slot.currentYaw, slot.targetYaw) * lerpAlpha;

        if (movingRemote) {
          slot.walkPhase += dt * 11;
        }
        slot.rig.root.position.set(slot.currentPos.x, slot.currentPos.y, slot.currentPos.z);
        slot.rig.root.rotation.y = slot.currentYaw;
        slot.shadow.position.set(slot.currentPos.x, 0.018, slot.currentPos.z);
        const rLift = Math.max(0, slot.currentPos.y);
        slot.shadow.scale.setScalar(Math.max(0.55, 1 - rLift * 0.28));

        const rAction: MultiplayerActionState = movingRemote ? 'walk' : slot.action;
        applyRigPose(slot.rig, rAction, slot.walkPhase, elapsed);
        slot.rig.updateOwnerArchitectMotion(elapsed,dt,movingRemote,s.reducedMotion);
      }

      jailCages.sync(s.players,null,wallNow,now,s.reducedMotion);
      roomEnvObj.updateIdle(elapsed, s.reducedMotion);
      renderer.render(threeScene, camera);

      const viewW = container.clientWidth || width;
      const viewH = container.clientHeight || height;
      updateProjectedLabel(s.selfPlayerId, s.catPos, viewW, viewH);
      for (const slot of remoteSlots.values()) {
        updateProjectedLabel(slot.playerId, slot.currentPos, viewW, viewH);
      }
      for (const aiSlot of aiHostSlots) {
        updateProjectedLabel(aiSlot.host.id, aiSlot.host.anchorPos, viewW, viewH);
      }

      if (disposed || document.hidden) return;
      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    };

    const onVisibilityChange = () => {
      if (disposed) return;
      if (document.hidden) {
        if (isSoftwareGl) {
          window.clearTimeout(frameId);
        } else {
          cancelAnimationFrame(frameId);
        }
        stateRef.current.keys.clear();
      } else {
        lastTime = performance.now();
        if (isSoftwareGl) {
          frameId = window.setTimeout(animate, 20);
        } else {
          frameId = requestAnimationFrame(animate);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (staticSceneMode) {
      renderer.render(threeScene, camera);
    } else if (isSoftwareGl) {
      frameId = window.setTimeout(animate, 20);
    } else {
      frameId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      stateRef.current.syncPlayersNow = null;
      stateRef.current.syncSelfAppearanceNow = null;
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      playerCat.dispose();
      for (const aiSlot of aiHostSlots) {
        aiSlot.rig.dispose();
      }
      for (const slot of remoteSlots.values()) {
        slot.rig.dispose();
      }
      remoteSlots.clear();
      jailCages.dispose();
      contactShadowGeo.dispose();
      beaconRingGeo.dispose();
      beaconRingMat.dispose();
      beaconCoreGeo.dispose();
      beaconCoreMat.dispose();
      roomEnvObj.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [locationId, themeId]);

  const mutedSet = new Set(mutedPlayerIds);
  const nowMs = Date.now();
  const roomTitle = clubSpec ? clubSpec.title : locSpec.title;

  return (
    <div
      data-testid="multiplayer-canvas-wrap"
      data-player-count={players.length + (clubSpec ? clubSpec.coHosts.length : 0)}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0'
          : `relative w-full h-full rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${className}`
      } overflow-hidden bg-slate-100 dark:bg-[var(--stage-backdrop)] select-none`}
    >
      {webglFallback || staticSceneMode ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-50 dark:from-emerald-950/50 to-slate-100 dark:to-[var(--surface-muted)]">
          <Cat className="w-10 h-10 text-emerald-600 mb-2" />
          <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{roomTitle}</p>
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1">
            {players.length} learners + {clubSpec ? clubSpec.coHosts.length : 0} AI co-hosts in this room.
          </p>
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full" />
      )}

      {/* Floating 2D projected player & AI co-host badges + chat bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {players.map((p) => {
          const isSelf = p.playerId === selfPlayerId;
          const displayName = formatPlayerDisplayName(p, players);
          const bubble = !mutedSet.has(p.playerId) ? chatBubblesByPlayer[p.playerId] : undefined;
          const showBubble = bubble && bubble.expiresAt > nowMs;

          return (
            <div
              key={p.playerId}
              ref={(el) => {
                if (el) {
                  overlayRefs.current.set(p.playerId, el);
                } else {
                  overlayRefs.current.delete(p.playerId);
                }
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className="absolute will-change-transform flex flex-col items-center gap-1"
            >
              {showBubble && (
                <div className="max-w-[190px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-emerald-200 dark:border-emerald-800/70 shadow-md px-2.5 py-1 text-[11px] font-medium text-slate-900 dark:text-[var(--text-primary)] leading-snug text-center break-words">
                  {bubble.text}
                </div>
              )}
              <div
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold shadow-xs border whitespace-nowrap flex items-center gap-1 ${
                  isSelf
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : p.catPersona === 'pink-teacher'
                      ? 'bg-pink-50 dark:bg-[#2a1925] text-pink-900 dark:text-pink-200 border-pink-300 dark:border-pink-500/45'
                      : 'bg-white/95 dark:bg-[var(--stage-control-bg)] text-slate-900 dark:text-[var(--text-primary)] border-slate-200 dark:border-[var(--border-hairline)]'
                }`}
              >
                <span>{displayName}</span><VerifiedAdminBadge player={p}/>
                {isSelf && <span className="opacity-85">(You)</span>}
              </div>
            </div>
          );
        })}

        {clubSpec?.coHosts.map((host) => {
          const bubble = chatBubblesByPlayer[host.id];
          const showBubble = bubble && bubble.expiresAt > nowMs;
          return (
            <div
              key={host.id}
              ref={(el) => {
                if (el) {
                  overlayRefs.current.set(host.id, el);
                } else {
                  overlayRefs.current.delete(host.id);
                }
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className="absolute will-change-transform flex flex-col items-center gap-1"
            >
              {showBubble && (
                <div className="max-w-[205px] rounded-xl bg-amber-50/95 dark:bg-[#241e13] border border-amber-300 dark:border-amber-600/50 shadow-md px-2.5 py-1 text-[11px] font-medium text-slate-900 dark:text-[var(--text-primary)] leading-snug text-center break-words">
                  {bubble.text}
                </div>
              )}
              <div className="px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs border whitespace-nowrap flex items-center gap-1 bg-amber-100/95 dark:bg-[#2b2112] text-amber-950 dark:text-amber-200 border-amber-300 dark:border-amber-600/50">
                <span>{host.name}</span>
                <span className="opacity-80">· {host.roleLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Top-Right Compact Stage Controls (Center Cat + Full Screen) */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        {!webglFallback && (
          <button
            type="button"
            onClick={() => {
              stateRef.current.cameraResetRequested = true;
            }}
            aria-label="Center Cat"
            title="Center Cat"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] border border-slate-200 dark:border-[var(--border-hairline)] shadow-xs flex items-center justify-center text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] transition-colors"
          >
            <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </button>
        )}
        <button
          type="button"
          data-testid="meowhub-fullscreen-btn"
          onClick={() => setIsFullscreen((v) => !v)}
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          className={`min-w-[40px] min-h-[40px] rounded-xl border shadow-xs flex items-center justify-center transition-colors ${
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
    </div>
  );
};
