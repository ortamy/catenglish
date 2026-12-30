import {OWNER_ARCHITECT_ID} from '../engine/ownerArchitect';
import {RoomJailCages} from './RoomJailCages';
import {isJailed,visibleRoomOutfits} from '../engine/roomModerationClient';
import {VerifiedAdminBadge} from '../components/RoomModerationPanel';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createRoomEnvironmentTexture,
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  resetSoftwareWebGLCache,
  scheduleWebGLFrame,
} from './webglLifecycle';
import {
  Anchor,
  Cat,
  Crosshair,
  Footprints,
  Maximize2,
  Minimize2,
  MoreVertical,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  CatActorCollider,
  CatPhysicsBody,
  CatPhysicsEvents,
  createCatPhysicsBody,
  mergeDynamicLayoutColliders,
  resolveCatWorldCollisions,
  resolveSupportSurface,
  stepCatPhysics,
  type WorldPhysicsLayout,
} from '../engine/catPhysicsEngine';
import {
  BOAT_BOARDING_RADIUS,
  BOAT_HOP_ARC_HEIGHT,
  BOAT_HOP_DURATION_SEC,
  type BoatControlState,
  type BoatHopRuntime,
  computeBoatSeatWorldPose,
  computeNearestSafeAnchor,
  createRecoveryWatchdogRuntime,
  evaluateParabolicHop,
  findSafeDismountPoint,
  isCatStateInvalid,
  isFiniteVec3,
  stepTerrainRecoveryWatchdog,
  TERRAIN_CLAMP_EPSILON,
  TERRAIN_UNDER_TOLERANCE,
} from '../engine/catBoatAndRecovery';
import type { MeowlandQualityTier } from '../engine/meowlandQualityEngine';
import type { IslandPuzzleSpec } from '../engine/meowlandPuzzlesEngine';
import { resolveLostCompassSpatialEvent, type LostCompassQuestState, type LostCompassStepId, type LostCompassStageEvent } from '../engine/lostCompassQuestEngine';
export type { LostCompassStageEvent } from '../engine/lostCompassQuestEngine';
import {
  computeSpatialMix,
  playSpatialBoatSplash,
  playSpatialChestOpenChime,
  stopSpatialBoatEnginePurr,
  updateSpatialBoatEnginePurr,
} from '../audio/soundEffects';
import { ParsedCatTownCommand } from '../engine/catTownParser';
import {
  advanceVoicePlanPhysics,
  createVoiceExecutionState,
  VoiceActionStep,
  VoiceCommandPlan,
  VoiceExecutionVerification,
  VoiceStepRuntimeState,
} from '../engine/voiceCommandParser';
import {
  evaluateSmoothJumpOverPose,
  evaluateSmoothRampLoopPose,
} from '../engine/catNpcLoops';
import {
  clampToLocationBounds,
  findNearestLocationHotspot,
  getGrandWorldTerrainHeight,
  getLocationPhysicsLayout,
  getLocationSpec,
  getMeowlandChestSpawn,
  GRAND_WORLD_WATER_LEVEL,
  MEOWLAND_CHEST_SPAWNS,
  TOWN_PROPS,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import { isPlayerWithinGatherRadius } from '../engine/multiplayerEngine';
import { useI18n } from '../context/I18nContext';
import { SlowMoPlaybackRate } from '../engine/slowMoPhysicsEngine';
import { CatOutfitId, CatPersonaId, OpenSeaProgressState } from '../types/learning';
import {
  getBottleQuestById,
  generateOpenSeaPickups,
  OPEN_SEA_BOAT_DEFAULT_POS,
  stepFreeSailBoat,
  getActiveWeatherZone,
  type FreeSailBoatBody,
  type OpenSeaActiveEvent,
} from '../engine/openSeaEngine';
import { createOpenSeaLayer, type OpenSeaInteractiveKind } from './openSeaProps';
import { evaluatePiratePosition } from '../engine/openSeaEngine';
import { SEA_PIRATES, SEA_WHIRLPOOLS } from '../data/openSeaConfig';
import {
  buildPlacedPropColliders,
  findNearestInteractableCat,
  MEOWLAND_WORLD_PICKUPS,
  type InteractableCatTarget,
  type MeowlandItemId,
} from '../engine/meowlandInventoryEngine';
import {
  type ArchipelagoBoatTrajectory,
  type ArchipelagoIslandId,
  clampToArchipelagoIslandBounds,
  createArchipelagoBoatTrajectory,
  evaluateBoatVoyageFrame,
  getArchipelagoIslandPhysicsLayout,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
} from '../engine/meowlandArchipelagoEngine';
import {
  evaluateIslandNpcGesture,
  getIslandNpcLivingProfile,
  type IslandNpcGestureSample,
  type IslandNpcLivingAction,
} from '../engine/archipelagoLivingEngine';
import { findNearestUnfoundTrinket } from '../engine/meowlandScavengerEngine';
import {
  MultiplayerActionState,
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  type PlacedWorldProp,
  type SocialInteractionEvent,
} from '../types/multiplayer';
import {
  applySocialPoseToRig,
  createSocialAnimRecord,
  evaluateSocialPose,
  type ActiveSocialAnim,
} from './catInteractionAnims';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, CatRig } from './catModel';
import { buildCatTownEnvironment } from './catTownProps';
import { updateLegendaryOutfitAnimations } from './newOutfitSetsParts';
import { updateWave2OutfitAnimations } from './wave2OutfitSetsParts';
import {
  createHeldItemAttachment,
  createMeowlandDynamicLayer,
  type HeldItemAttachment,
  type MeowlandDynamicLayer,
} from './meowlandDynamicProps';
import {
  attachNpcModularOutfits,
  createNpcOutfitAssetPool,
  resolveNpcModularPreset,
  type AttachedNpcModularOutfit,
} from './npcModularOutfits';

export interface CatTownStageSample {
  pos: Vec3Town;
  yaw: number;
  locationId: TownLocationId;
  nearbyHotspotId: string | null;
  physics: CatPhysicsEvents;
  companionPositions?: Vec3Town[];
}

interface CatTownStageProps {
  locationId: TownLocationId;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  ownerAuraId?:import("../types/cryptoStore").CryptoItemId|null;
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  playbackRate?: SlowMoPlaybackRate;
  activeHotspotId: string | null;
  commandRequest: { command: ParsedCatTownCommand; nonce: number } | null;
  voiceCommandRequest?: { plan: VoiceCommandPlan; nonce: number } | null;
  curiousTiltNonce?: number;
  jumpNonce?: number;
  resetNonce?: number;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onExitWorld?: () => void;
  focusDestination?: { pos: Vec3Town; yaw?: number; nonce: number } | null;
  remotePlayers?: MultiplayerPlayerState[];
  selfModeration?: MultiplayerPlayerState;
  chatBubblesByPlayer?: Record<
    string,
    { text: string; kind: 'chat' | 'emote' | 'system'; expiresAt: number }
  >;
  gatherSpot?: MultiplayerGatherSpot | null;
  gatherArrived?: boolean;
  onReachGatherSpot?: (pos: Vec3Town) => void;
  onEmitMultiplayerMove?: (
    pos: Vec3Town,
    yaw: number,
    action: MultiplayerActionState
  ) => void;
  onSelectHotspot: (hotspot: TownHotspot) => void;
  onPropClick?: (targetId: TownTargetId) => void;
  onSampleState?: (sample: CatTownStageSample) => void;
  onPhysicsEvent?: (events: CatPhysicsEvents) => void;
  onCommandComplete?: (command: ParsedCatTownCommand) => void;
  onVoiceStepProgress?: (stepIndex: number, step: VoiceActionStep) => void;
  onVoicePlanComplete?: (
    plan: VoiceCommandPlan,
    verification: VoiceExecutionVerification
  ) => void;
  onCatTap?: () => void;
  onNpcInteract?: (hotspot: TownHotspot) => void;
  equippedItemId?: MeowlandItemId | null;
  pickupCooldownUntil?: Record<string, number>;
  placedProps?: PlacedWorldProp[];
  recentSocialFx?: SocialInteractionEvent[];
  localPlayerId?: string;
  onCollectPickup?: (pickupId: string) => void;
  foundTrinketIds?: string[];
  highlightTrinketId?: string | null;
  celebrationFxRequest?: { pos: Vec3Town; nonce: number } | null;
  onCollectTrinket?: (trinketId: string) => void;
  onInteractRequested?: (target: InteractableCatTarget | null) => void;
  onInteractTargetChange?: (target: InteractableCatTarget | null) => void;
  activeIslandId?: ArchipelagoIslandId;
  voyageRequest?: { fromId: ArchipelagoIslandId; toId: ArchipelagoIslandId; nonce: number } | null;
  litBeaconIslandIds?: ArchipelagoIslandId[];
  onVoyageComplete?: (destId: ArchipelagoIslandId) => void;
  onArchipelagoBeaconClick?: (islandId: ArchipelagoIslandId) => void;
  onArchipelagoFerryClick?: () => void;
  openedChestIds?: string[];
  onOpenChest?: (chestId: string) => void;
  completedTrialIds?: string[];
  onOpenTrial?: (trialId: string) => void;
  helmMode?: 'land' | 'autopilot' | 'free-sail' | 'paused-event';
  openSeaState?: OpenSeaProgressState;
  onOpenSeaBoatSample?: (sample: {
    x: number;
    z: number;
    yaw: number;
    exploredCellKey: string;
    activeWeatherId: string | null;
    nearEvent: OpenSeaActiveEvent | null;
  }) => void;
  onOpenSeaAutoTrigger?: (evt: { kind: 'pirate' | 'whirlpool' | 'mine' | 'flotsam'; id: string }) => void;
  onOpenSeaObjectClick?: (evt: OpenSeaActiveEvent) => void;
  onRequestBoardBoat?: () => void;
  onRequestExitBoat?: () => void;
  lostCompassSteps?: ReadonlyArray<string>;
  lostCompassState?: LostCompassQuestState;
  onLostCompassEvent?: (evt: LostCompassStageEvent) => void;
  solvedIslandPuzzleIds?: string[];
  onSolveIslandPuzzle?: (puzzle: IslandPuzzleSpec) => void;
  onTrapHit?: (trapId: string) => void;
  qualityTier?: MeowlandQualityTier;
  soundEnabled?: boolean;
  inputLocked?: boolean;
  className?: string;
}

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _targetSkyColor = new THREE.Color();
const _targetFogColor = new THREE.Color();
const _targetHemiColor = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _seatPose = { x: 0, y: 0, z: 0, yaw: 0, pitchRad: 0, rollRad: 0 };
const _hopPose = { x: 0, y: 0, z: 0, yaw: 0, scaleXZ: 1, scaleY: 1 };
const _spatialTmp = { pan: 0, gainScale: 1, distance: 0 };

function applyFriendRigPose(
  rig: CatRig,
  action: MultiplayerActionState,
  walkPhase: number,
  elapsed: number,
  isPink: boolean
) {
  if (action === 'walk') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * (isPink ? 0.08 : 0.065);
    rig.leftArm.rotation.x = Math.sin(walkPhase) * 0.45;
    rig.rightArm.rotation.x = -Math.sin(walkPhase) * 0.45;
    rig.rightArm.rotation.z = 0;
    rig.leftArm.rotation.z = 0;
    rig.tailPivot.rotation.y = Math.sin(walkPhase * 0.75) * 0.34;
    rig.headGroup.rotation.z = 0;
    return;
  }
  if (action === 'wave') {
    rig.bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.015;
    rig.rightArm.rotation.z = 1.05 + Math.sin(elapsed * 7) * 0.25;
    rig.rightArm.rotation.x = -0.45;
    rig.leftArm.rotation.x = 0;
    rig.leftArm.rotation.z = 0;
    rig.tailPivot.rotation.y = Math.sin(elapsed * 3.1) * 0.28;
    return;
  }
  if (action === 'dance') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8.5)) * 0.09;
    rig.leftArm.rotation.z = -0.65 + Math.sin(elapsed * 8.5) * 0.3;
    rig.rightArm.rotation.z = 0.65 - Math.sin(elapsed * 8.5) * 0.3;
    rig.headGroup.rotation.z = Math.sin(elapsed * 4.2) * 0.16;
    rig.tailPivot.rotation.y = Math.sin(elapsed * 6.5) * 0.4;
    return;
  }
  if (action === 'meow') {
    rig.bodyPivot.position.y = Math.sin(elapsed * 4.5) * 0.025;
    rig.headGroup.rotation.x = -0.14;
    rig.rightArm.rotation.z = 0.55;
    rig.tailPivot.rotation.y = Math.sin(elapsed * 5) * 0.32;
    return;
  }
  rig.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.015;
  rig.headGroup.rotation.x = 0;
  rig.headGroup.rotation.z = 0;
  rig.leftArm.rotation.x = 0;
  rig.leftArm.rotation.z = 0;
  rig.rightArm.rotation.x = 0;
  rig.rightArm.rotation.z = 0;
  rig.tailPivot.rotation.y = Math.sin(elapsed * 2.1) * 0.2;
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export const CatTownStage: React.FC<CatTownStageProps> = ({
  locationId,
  catPersona,
  equippedOutfits,
  ownerAuraId=null,
  professorAccessories = false,
  reducedMotion = false,
  staticSceneMode = false,
  playbackRate = 1,
  activeHotspotId,
  commandRequest,
  voiceCommandRequest = null,
  curiousTiltNonce = 0,
  jumpNonce = 0,
  resetNonce = 0,
  touchVectorRef,
  isFullscreen = false,
  onToggleFullscreen,
  onExitWorld,
  focusDestination = null,
  remotePlayers = [],
  selfModeration,
  chatBubblesByPlayer = {},
  gatherSpot = null,
  gatherArrived = false,
  onReachGatherSpot,
  onEmitMultiplayerMove,
  onSelectHotspot,
  onPropClick,
  onSampleState,
  onPhysicsEvent,
  onCommandComplete,
  onVoiceStepProgress,
  onVoicePlanComplete,
  onCatTap,
  onNpcInteract,
  equippedItemId = null,
  pickupCooldownUntil = {},
  placedProps = [],
  recentSocialFx = [],
  localPlayerId,
  onCollectPickup,
  foundTrinketIds = [],
  highlightTrinketId = null,
  celebrationFxRequest = null,
  onCollectTrinket,
  onInteractRequested,
  onInteractTargetChange,
  activeIslandId = 'lighthouse-port',
  voyageRequest = null,
  litBeaconIslandIds = [],
  onVoyageComplete,
  onArchipelagoBeaconClick,
  onArchipelagoFerryClick,
  openedChestIds = [],
  onOpenChest,
  completedTrialIds = [],
  onOpenTrial,
  helmMode = 'land',
  openSeaState,
  onOpenSeaBoatSample,
  onOpenSeaAutoTrigger,
  onOpenSeaObjectClick,
  onRequestBoardBoat,
  onRequestExitBoat,
  lostCompassState,
  onLostCompassEvent,
  soundEnabled = true,
  inputLocked = false,
  className = '',
}) => {
  const { t } = useI18n();
  const locSpec = getLocationSpec(locationId);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const friendOverlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [webglFallback, setWebglFallback] = useState(false);
  const [rendererAttempt, setRendererAttempt] = useState(0);
  const retryRenderer = () => {
    resetSoftwareWebGLCache();
    setRendererAttempt((attempt) => attempt + 1);
  };
  const [camMenuOpen, setCamMenuOpen] = useState(false);
  const camMenuRef = useRef<HTMLDivElement | null>(null);
  const [hudCoords, setHudCoords] = useState<Vec3Town>(locSpec.spawn.position);

  useEffect(() => {
    if (!camMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCamMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (camMenuRef.current && target && !camMenuRef.current.contains(target)) {
        setCamMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [camMenuOpen]);
  const [hudNearHotspot, setHudNearHotspot] = useState<string | null>(null);
  const [boatPrompt, setBoatPrompt] = useState<'board' | 'exit' | null>(null);
  const [hudPhysics, setHudPhysics] = useState<{
    grounded: boolean;
    surfaceId: string | null;
    surfaceLabel: string | null;
    portalId: string | null;
  }>({
    grounded: true,
    surfaceId: null,
    surfaceLabel: null,
    portalId: null,
  });

  const stateRef = useRef({
    locationId,
    catPersona,
    equippedOutfits,
    ownerAuraId,
    professorAccessories,
    reducedMotion,
    staticSceneMode,
    playbackRate,
    activeHotspotId,
    physicsBody: createCatPhysicsBody(
      locationId === 'grand-world' && activeIslandId !== 'lighthouse-port'
        ? getArchipelagoIslandSpec(activeIslandId).spawnPos
        : locSpec.spawn.position
    ) as CatPhysicsBody,
    catPos: {
      ...(locationId === 'grand-world' && activeIslandId !== 'lighthouse-port'
        ? getArchipelagoIslandSpec(activeIslandId).spawnPos
        : locSpec.spawn.position),
    } as Vec3Town,
    catYaw: locSpec.spawn.yaw,
    jumpQueued: false,
    walkCycle: 0,
    keys: new Set<string>(),
    clickTarget: null as Vec3Town | null,
    scriptedCommand: null as ParsedCatTownCommand | null,
    scriptedTimer: 0,
    scriptedCompleted: false,
    voicePlan: null as VoiceCommandPlan | null,
    voiceRuntime: null as VoiceStepRuntimeState | null,
    voiceVerification: null as {
      passedPortalIds: Set<string>;
      landedSurfaceIds: Set<string>;
      lastStepIndex: number;
    } | null,
    curiousTiltUntil: 0,
    ballInBox: false,
    cameraResetRequested: false,
    cameraFocusTarget: null as Vec3Town | null,
    lastCommandNonce: 0,
    lastVoiceNonce: 0,
    lastCuriousTiltNonce: 0,
    lastJumpNonce: 0,
    lastResetNonce: 0,
    lastFocusDestNonce: 0,
    lastSampleMs: 0,
    lastSampleHotspot: null as string | null,
    lastPassedPortalId: null as string | null,
    lastMoveEmitMs: 0,
    lastEmittedPos: { ...locSpec.spawn.position } as Vec3Town,
    lastEmittedAction: 'idle' as MultiplayerActionState,
    lastGatherEmitMs: 0,
    remotePlayers,
    selfModeration,
    chatBubblesByPlayer,
    gatherSpot,
    gatherArrived,
    onReachGatherSpot,
    onEmitMultiplayerMove,
    touchVectorRef,
    onSelectHotspot,
    onPropClick,
    onSampleState,
    onPhysicsEvent,
    onCommandComplete,
    onVoiceStepProgress,
    onVoicePlanComplete,
    onCatTap,
    onNpcInteract,
    equippedItemId,
    pickupCooldownUntil,
    placedProps,
    recentSocialFx,
    localPlayerId,
    activeSocialAnim: null as ActiveSocialAnim | null,
    onCollectPickup,
    foundTrinketIds,
    highlightTrinketId,
    celebrationFxRequest,
    lastCelebrationNonce: 0,
    onCollectTrinket,
    onInteractRequested,
    onInteractTargetChange,
    lastNearInteractTargetId: null as string | null,
    currentNearInteractTarget: null as InteractableCatTarget | null,
    activeIslandId: activeIslandId as ArchipelagoIslandId,
    litBeaconIslandIds: litBeaconIslandIds as ArchipelagoIslandId[],
    lastVoyageNonce: 0,
    activeVoyage: null as { trajectory: ArchipelagoBoatTrajectory; elapsedSec: number } | null,
    onVoyageComplete,
    onArchipelagoBeaconClick,
    onArchipelagoFerryClick,
    openedChestIds,
    onOpenChest,
    completedTrialIds,
    onOpenTrial,
    helmMode,
    openSeaState,
    onOpenSeaBoatSample,
    onOpenSeaAutoTrigger,
    onOpenSeaObjectClick,
    onRequestBoardBoat,
    onRequestExitBoat,
    lostCompassState,
    onLostCompassEvent,
    soundEnabled,
    inputLocked,
    freeSailBody: {
      x: openSeaState?.lastBoatPos?.x ?? OPEN_SEA_BOAT_DEFAULT_POS.x,
      z: openSeaState?.lastBoatPos?.z ?? OPEN_SEA_BOAT_DEFAULT_POS.z,
      yaw: openSeaState?.lastBoatPos?.yaw ?? OPEN_SEA_BOAT_DEFAULT_POS.yaw,
      speed: 0,
    } as FreeSailBoatBody,
    lastHelmMode: helmMode,
    boatState: (helmMode === 'free-sail' || helmMode === 'paused-event'
      ? 'piloting'
      : 'on_foot') as BoatControlState,
    boatHopRuntime: null as BoatHopRuntime | null,
    lastBoatPrompt: null as 'board' | 'exit' | null,
    lastCameraBoatMode: (helmMode === 'free-sail' || helmMode === 'paused-event'
      ? 'boat'
      : 'foot') as 'foot' | 'boat',
    watchdogRuntime: createRecoveryWatchdogRuntime(),
    triggerBoatToggleNow: null as (() => void) | null,
    lastSeaSampleMs: 0,
    lastAutoTriggerMs: 0,
    recentTriggeredChestAt: new Map<string, number>(),
    syncAppearanceNow: null as (() => void) | null,
    syncRemotePlayersNow: null as (() => void) | null,
    syncMeowlandDynamicNow: null as (() => void) | null,
    refreshRenderModeNow: null as (() => void) | null,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.locationId = locationId;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.ownerAuraId=ownerAuraId;
    s.professorAccessories = professorAccessories;
    s.reducedMotion = reducedMotion;
    if (reducedMotion) {
      s.jumpQueued = false;
      s.physicsBody.jumpBuffered = false;
    }
    s.staticSceneMode = staticSceneMode;
    s.playbackRate = playbackRate;
    s.activeHotspotId = activeHotspotId;
    s.touchVectorRef = touchVectorRef;
    s.remotePlayers = remotePlayers;
    s.selfModeration=selfModeration;
    s.chatBubblesByPlayer = chatBubblesByPlayer;
    s.gatherSpot = gatherSpot;
    s.gatherArrived = gatherArrived;
    s.onReachGatherSpot = onReachGatherSpot;
    s.onEmitMultiplayerMove = onEmitMultiplayerMove;
    s.onSelectHotspot = onSelectHotspot;
    s.onPropClick = onPropClick;
    s.onSampleState = onSampleState;
    s.onPhysicsEvent = onPhysicsEvent;
    s.onCommandComplete = onCommandComplete;
    s.onVoiceStepProgress = onVoiceStepProgress;
    s.onVoicePlanComplete = onVoicePlanComplete;
    s.onCatTap = onCatTap;
    s.onNpcInteract = onNpcInteract;
    s.equippedItemId = equippedItemId;
    s.pickupCooldownUntil = pickupCooldownUntil;
    s.placedProps = placedProps;
    s.recentSocialFx = recentSocialFx;
    s.localPlayerId = localPlayerId;
    s.onCollectPickup = onCollectPickup;
    s.foundTrinketIds = foundTrinketIds;
    s.highlightTrinketId = highlightTrinketId;
    s.celebrationFxRequest = celebrationFxRequest;
    s.onCollectTrinket = onCollectTrinket;
    s.onInteractRequested = onInteractRequested;
    s.onInteractTargetChange = onInteractTargetChange;
    s.litBeaconIslandIds = litBeaconIslandIds;
    s.onVoyageComplete = onVoyageComplete;
    s.onArchipelagoBeaconClick = onArchipelagoBeaconClick;
    s.onArchipelagoFerryClick = onArchipelagoFerryClick;
    s.openedChestIds = openedChestIds;
    s.onOpenChest = onOpenChest;
    s.completedTrialIds = completedTrialIds;
    s.onOpenTrial = onOpenTrial;
    s.helmMode = helmMode;
    s.openSeaState = openSeaState;
    s.onOpenSeaBoatSample = onOpenSeaBoatSample;
    s.onOpenSeaAutoTrigger = onOpenSeaAutoTrigger;
    s.onOpenSeaObjectClick = onOpenSeaObjectClick;
    s.onRequestBoardBoat = onRequestBoardBoat;
    s.onRequestExitBoat = onRequestExitBoat;
    s.lostCompassState = lostCompassState;
    s.onLostCompassEvent = onLostCompassEvent;
    s.soundEnabled = soundEnabled;
    s.inputLocked = inputLocked;
    if (inputLocked) {
      s.keys.clear();
      s.jumpQueued = false;
      s.physicsBody.jumpBuffered = false;
      s.clickTarget = null;
    }
    if(isJailed(s.selfModeration)){
      s.keys.clear();s.clickTarget=null;s.jumpQueued=false;s.physicsBody.jumpBuffered=false;
      s.scriptedCommand=null;s.voicePlan=null;s.voiceRuntime=null;s.voiceVerification=null;s.activeVoyage=null;s.boatHopRuntime=null;s.boatState='on_foot';s.activeSocialAnim=null;
      s.lastCommandNonce=commandRequest?.nonce??s.lastCommandNonce;s.lastVoiceNonce=voiceCommandRequest?.nonce??s.lastVoiceNonce;
      s.lastJumpNonce=jumpNonce;s.lastResetNonce=resetNonce;s.lastFocusDestNonce=focusDestination?.nonce??s.lastFocusDestNonce;s.lastVoyageNonce=voyageRequest?.nonce??s.lastVoyageNonce;
      s.syncAppearanceNow?.();s.syncRemotePlayersNow?.();s.syncMeowlandDynamicNow?.();s.refreshRenderModeNow?.();
      return;
    }
    if (helmMode === 'free-sail' && s.lastHelmMode !== 'free-sail') {
      if (s.activeVoyage) {
        // Take Helm mid-voyage: inherit current boat position cleanly
        const bf = evaluateBoatVoyageFrame(
          s.activeVoyage.trajectory,
          s.activeVoyage.elapsedSec,
          true
        );
        s.freeSailBody = {
          x: bf.boatPos.x,
          z: bf.boatPos.z,
          yaw: bf.boatYaw,
          speed: 0,
        };
        s.activeVoyage = null;
      } else if (
        s.lastHelmMode === 'land' &&
        s.boatState !== 'piloting' &&
        s.boatState !== 'boarding'
      ) {
        const dockSpec = getArchipelagoIslandSpec(s.activeIslandId);
        const startX =
          s.activeIslandId === 'lighthouse-port'
            ? (openSeaState?.lastBoatPos?.x ?? OPEN_SEA_BOAT_DEFAULT_POS.x)
            : dockSpec.boatDockPos.x;
        const startZ =
          s.activeIslandId === 'lighthouse-port'
            ? (openSeaState?.lastBoatPos?.z ?? OPEN_SEA_BOAT_DEFAULT_POS.z)
            : dockSpec.boatDockPos.z + 6;
        s.freeSailBody = {
          x: startX,
          z: startZ,
          yaw: dockSpec.boatDockYaw,
          speed: 0,
        };
      }
      if (s.boatState !== 'boarding') {
        s.boatState = 'piloting';
        s.boatHopRuntime = null;
      }
    } else if (helmMode === 'land' && s.lastHelmMode !== 'land') {
      if (s.boatState === 'piloting') {
        s.boatState = 'on_foot';
        s.boatHopRuntime = null;
      }
    }
    s.lastHelmMode = helmMode;
    if (!s.activeVoyage && activeIslandId) {
      s.activeIslandId = activeIslandId;
    }

    if (voyageRequest && voyageRequest.nonce !== s.lastVoyageNonce) {
      s.lastVoyageNonce = voyageRequest.nonce;
      s.scriptedCommand = null;
      s.voicePlan = null;
      s.voiceRuntime = null;
      s.voiceVerification = null;
      s.clickTarget = null;
      s.jumpQueued = false;
      const trajectory = createArchipelagoBoatTrajectory(voyageRequest.fromId, voyageRequest.toId);
      if (reducedMotion) {
        s.activeVoyage = null;
        s.activeIslandId = voyageRequest.toId;
        const destSpec = getArchipelagoIslandSpec(voyageRequest.toId);
        s.physicsBody = createCatPhysicsBody(destSpec.spawnPos);
        s.catPos = { ...destSpec.spawnPos };
        s.catYaw = 0;
        s.cameraFocusTarget = { ...destSpec.spawnPos };
        onVoyageComplete?.(voyageRequest.toId);
      } else {
        s.activeVoyage = { trajectory, elapsedSec: 0 };
      }
    }

    if (focusDestination && focusDestination.nonce !== s.lastFocusDestNonce) {
      s.lastFocusDestNonce = focusDestination.nonce;
      let onOffshoreDest = false;
      if (locationId === 'grand-world' && !s.activeVoyage && s.activeIslandId !== 'lighthouse-port') {
        const islandSpec = getArchipelagoIslandSpec(s.activeIslandId);
        const targetingCurrentIsland =
          Math.hypot(
            focusDestination.pos.x - islandSpec.center.x,
            focusDestination.pos.z - islandSpec.center.z
          ) <=
          islandSpec.radius + 10;
        if (targetingCurrentIsland) {
          onOffshoreDest = true;
        } else {
          s.activeIslandId = 'lighthouse-port';
        }
      }
      const baseLayout = onOffshoreDest
        ? getArchipelagoIslandPhysicsLayout(s.activeIslandId, { lostCompassGateOpen: s.lostCompassState?.completedSteps.includes('push') })
        : getLocationPhysicsLayout(locationId);
      const layout =
        locationId === 'grand-world' && !onOffshoreDest && placedProps.length > 0
          ? mergeDynamicLayoutColliders(baseLayout, buildPlacedPropColliders(placedProps))
          : baseLayout;
      const clamped = onOffshoreDest
        ? clampToArchipelagoIslandBounds(focusDestination.pos, s.activeIslandId)
        : clampToLocationBounds(focusDestination.pos, locationId);
      const safe = resolveCatWorldCollisions(clamped, layout);
      s.scriptedCommand = null;
      s.voicePlan = null;
      s.voiceRuntime = null;
      s.voiceVerification = null;
      s.clickTarget = null;
      s.jumpQueued = false;
      const destPos = { x: safe.x, y: safe.y, z: safe.z };
      s.physicsBody = createCatPhysicsBody(destPos);
      s.catPos = { ...destPos };
      if (focusDestination.yaw !== undefined) {
        s.catYaw = focusDestination.yaw;
      }
      s.cameraFocusTarget = { ...destPos };
    }

    if (commandRequest && commandRequest.nonce !== s.lastCommandNonce) {
      s.lastCommandNonce = commandRequest.nonce;
      s.clickTarget = null;
      s.jumpQueued = false;
      s.voicePlan = null;
      s.voiceRuntime = null;
      s.voiceVerification = null;
      s.scriptedCommand = commandRequest.command;
      s.scriptedTimer = reducedMotion ? commandRequest.command.durationSec : 0;
      s.scriptedCompleted = false;
      if (commandRequest.command.motionKind === 'pickAndPlaceBall') {
        s.ballInBox = false;
      }
      s.cameraFocusTarget = null;
    }

    if (voiceCommandRequest && voiceCommandRequest.nonce !== s.lastVoiceNonce) {
      s.lastVoiceNonce = voiceCommandRequest.nonce;
      s.clickTarget = null;
      s.scriptedCommand = null;
      s.jumpQueued = false;
      const plan = voiceCommandRequest.plan;
      if (plan.isStopCommand || !plan.recognized || plan.steps.length === 0) {
        s.voicePlan = null;
        s.voiceRuntime = null;
        s.voiceVerification = null;
        if (plan.isStopCommand) {
          onVoicePlanComplete?.(plan, {
            completed: true,
            stepsCompleted: 1,
            passedPortalIds: [],
            landedSurfaceIds: s.physicsBody.standingOnSurfaceId
              ? [s.physicsBody.standingOnSurfaceId]
              : [],
            finalPos: { ...s.catPos },
            grounded: s.physicsBody.grounded,
          });
        }
      } else {
        s.voicePlan = plan;
        s.voiceRuntime = createVoiceExecutionState();
        s.voiceVerification = {
          passedPortalIds: new Set<string>(),
          landedSurfaceIds: new Set<string>(),
          lastStepIndex: 0,
        };
        if (plan.steps[0]) {
          onVoiceStepProgress?.(0, plan.steps[0]);
        }
      }
      s.cameraFocusTarget = null;
    }

    if (curiousTiltNonce !== s.lastCuriousTiltNonce) {
      s.lastCuriousTiltNonce = curiousTiltNonce;
      s.curiousTiltUntil = performance.now() + 1450;
    }

    if (jumpNonce !== s.lastJumpNonce) {
      s.lastJumpNonce = jumpNonce;
      if (!reducedMotion) {
        s.scriptedCommand = null;
        s.voicePlan = null;
        s.voiceRuntime = null;
        s.voiceVerification = null;
        s.jumpQueued = true;
      }
    }

    if (resetNonce !== s.lastResetNonce) {
      s.lastResetNonce = resetNonce;
      const spec = getLocationSpec(locationId);
      s.scriptedCommand = null;
      s.voicePlan = null;
      s.voiceRuntime = null;
      s.voiceVerification = null;
      s.clickTarget = null;
      s.jumpQueued = false;
      const spawnPos =
        locationId === 'grand-world' && s.activeIslandId !== 'lighthouse-port'
          ? getArchipelagoIslandSpec(s.activeIslandId).spawnPos
          : spec.spawn.position;
      s.physicsBody = createCatPhysicsBody(spawnPos);
      s.catPos = { ...spawnPos };
      s.catYaw =
        locationId === 'grand-world' && s.activeIslandId !== 'lighthouse-port'
          ? 0
          : spec.spawn.yaw;
      s.ballInBox = false;
      s.lastPassedPortalId = null;
      s.cameraFocusTarget = { ...spawnPos };
    }

    s.syncAppearanceNow?.();
    s.syncRemotePlayersNow?.();
    s.syncMeowlandDynamicNow?.();
  }, [
    locationId,
    catPersona,
    equippedOutfits,
    ownerAuraId,
    professorAccessories,
    reducedMotion,
    staticSceneMode,
    playbackRate,
    activeHotspotId,
    focusDestination,
    remotePlayers,
    selfModeration,
    chatBubblesByPlayer,
    gatherSpot,
    gatherArrived,
    onReachGatherSpot,
    onEmitMultiplayerMove,
    commandRequest,
    voiceCommandRequest,
    curiousTiltNonce,
    jumpNonce,
    resetNonce,
    touchVectorRef,
    onSelectHotspot,
    onPropClick,
    onSampleState,
    onPhysicsEvent,
    onCommandComplete,
    onVoiceStepProgress,
    onVoicePlanComplete,
    onCatTap,
    onNpcInteract,
    equippedItemId,
    pickupCooldownUntil,
    placedProps,
    recentSocialFx,
    localPlayerId,
    onCollectPickup,
    foundTrinketIds,
    highlightTrinketId,
    celebrationFxRequest,
    onCollectTrinket,
    onInteractRequested,
    onInteractTargetChange,
    activeIslandId,
    voyageRequest,
    litBeaconIslandIds,
    onVoyageComplete,
    onArchipelagoBeaconClick,
    onArchipelagoFerryClick,
    completedTrialIds,
    onOpenTrial,
    helmMode,
    openSeaState,
    onOpenSeaBoatSample,
    onOpenSeaAutoTrigger,
    onOpenSeaObjectClick,
    onRequestBoardBoat,
    onRequestExitBoat,
    lostCompassState,
    onLostCompassEvent,
    soundEnabled,
    inputLocked,
  ]);

  // Keep the scene and its player position alive while changing the render
  // preference; do not rebuild WebGL or silently leave the loop stopped.
  useEffect(() => {
    stateRef.current.refreshRenderModeNow?.();
  }, [staticSceneMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const spec = getLocationSpec(locationId);
    const basePhysicsLayout = getLocationPhysicsLayout(locationId);
    let activePhysicsLayout: WorldPhysicsLayout =
      locationId === 'grand-world' && stateRef.current.placedProps.length > 0
        ? mergeDynamicLayoutColliders(
            basePhysicsLayout,
            buildPlacedPropColliders(stateRef.current.placedProps)
          )
        : basePhysicsLayout;
    const initialSpawn =
      locationId === 'grand-world' && stateRef.current.activeIslandId !== 'lighthouse-port'
        ? getArchipelagoIslandSpec(stateRef.current.activeIslandId).spawnPos
        : spec.spawn.position;
    stateRef.current.physicsBody = createCatPhysicsBody(initialSpawn);
    stateRef.current.catPos = { ...initialSpawn };
    stateRef.current.catYaw = spec.spawn.yaw;
    stateRef.current.jumpQueued = false;
    stateRef.current.scriptedCommand = null;
    stateRef.current.voicePlan = null;
    stateRef.current.voiceRuntime = null;
    stateRef.current.voiceVerification = null;
    stateRef.current.clickTarget = null;
    stateRef.current.ballInBox = false;
    stateRef.current.lastPassedPortalId = null;
    stateRef.current.boatState =
      stateRef.current.helmMode === 'free-sail' || stateRef.current.helmMode === 'paused-event'
        ? 'piloting'
        : 'on_foot';
    stateRef.current.boatHopRuntime = null;
    stateRef.current.watchdogRuntime.invalidSec = 0;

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
    setWebglFallback(false);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const mats = createCatMaterialLibrary(maxAniso);
    const townEnv = buildCatTownEnvironment(mats, locationId);
    const { mood } = townEnv;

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
    const openSeaLayer =
      locationId === 'grand-world' ? createOpenSeaLayer(threeScene) : null;

    const envTex = createRoomEnvironmentTexture(renderer);
    threeScene.environment = envTex;
    threeScene.environmentIntensity = mood.envIntensity;

    const camera = new THREE.PerspectiveCamera(
      42,
      width / height,
      0.1,
      locationId === 'grand-world' ? 840 : 110
    );
    camera.position.set(
      spec.spawn.position.x + spec.cameraOffset.x,
      spec.spawn.position.y + spec.cameraOffset.y,
      spec.spawn.position.z + spec.cameraOffset.z
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = locationId === 'grand-world' ? 44 : 18;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.target.set(
      spec.spawn.position.x + spec.cameraTargetOffset.x,
      spec.spawn.position.y + spec.cameraTargetOffset.y,
      spec.spawn.position.z + spec.cameraTargetOffset.z
    );
    controls.update();

    // Immediately yield to user drag/touch/zoom — never fight or spring back
    const onControlsStart = () => {
      stateRef.current.cameraResetRequested = false;
      stateRef.current.cameraFocusTarget = null;
    };
    controls.addEventListener('start', onControlsStart);

    // Zero-allocation camera-relative spatial mix helper (uses matrixWorld X-column right vector)
    const sampleSpatialAt = (
      x: number,
      y: number,
      z: number,
      refDist = 5.5,
      maxDist = 48
    ) => {
      const m = camera.matrixWorld.elements;
      return computeSpatialMix(
        x,
        y,
        z,
        camera.position.x,
        camera.position.y,
        camera.position.z,
        m[0],
        m[2],
        refDist,
        maxDist,
        _spatialTmp
      );
    };

    const hemiLight = new THREE.HemisphereLight(
      mood.hemiSkyHex,
      mood.hemiGroundHex,
      mood.hemiIntensity
    );
    threeScene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(mood.sunHex, mood.sunIntensity);
    sunLight.position.set(
      spec.spawn.position.x + mood.sunPosition[0],
      spec.spawn.position.y + mood.sunPosition[1],
      spec.spawn.position.z + mood.sunPosition[2]
    );
    sunLight.target.position.set(
      spec.spawn.position.x,
      spec.spawn.position.y,
      spec.spawn.position.z
    );
    if (!isSoftwareGl) {
      const shadowSpan = locationId === 'grand-world' ? 28 : 12;
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1.5;
      sunLight.shadow.camera.far = locationId === 'grand-world' ? 96 : 36;
      sunLight.shadow.camera.left = -shadowSpan;
      sunLight.shadow.camera.right = shadowSpan;
      sunLight.shadow.camera.top = shadowSpan;
      sunLight.shadow.camera.bottom = -shadowSpan;
      sunLight.shadow.bias = -0.0005;
    }
    threeScene.add(sunLight, sunLight.target);

    const rimLight = new THREE.DirectionalLight(
      locationId === 'observatory' ? 0x818cf8 : 0xa7f3d0,
      0.38
    );
    rimLight.position.set(-9, 6, -9);
    threeScene.add(rimLight);

    // Night / twilight local warm glow lights (max 2 unshadowed PointLights)
    if (locationId === 'bus-stop') {
      const lampLight1 = new THREE.PointLight(0xfde68a, 3.2, 11, 1.6);
      lampLight1.position.set(-2.7, 2.75, -1.4);
      const lampLight2 = new THREE.PointLight(0xfde68a, 2.4, 10, 1.6);
      lampLight2.position.set(0, 1.95, -2.0);
      threeScene.add(lampLight1, lampLight2);
    } else if (locationId === 'observatory') {
      const lanternLight = new THREE.PointLight(0xfbbf24, 3.0, 10, 1.5);
      lanternLight.position.set(-2.9, 1.25, 1.6);
      threeScene.add(lanternLight);
    }

    threeScene.add(townEnv.root);

    // Player Cat Rig + held-item attachment + soft contact shadow disc
    const playerCat = buildCatRig(mats, 'primary');
    const playerHeldItem = createHeldItemAttachment();
    playerCat.rightArm.add(playerHeldItem.group);
    playerCat.root.position.set(
      spec.spawn.position.x,
      spec.spawn.position.y,
      spec.spawn.position.z
    );
    playerCat.root.rotation.y = spec.spawn.yaw;

    const contactShadowGeo = new THREE.CircleGeometry(0.46, 20);
    const contactShadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(
      spec.spawn.position.x,
      spec.spawn.position.y + 0.018,
      spec.spawn.position.z
    );

    // Shared modular NPC outfit pool (reused geometries/materials across all NPCs & companions)
    const npcOutfitPool = createNpcOutfitAssetPool();

    // Companion NPC cats: all hotspots in Grand Open World (16), 2 in standalone locations
    interface StageNpcSlot {
      rig: CatRig;
      hs: TownHotspot;
      phaseOffset: number;
      loopElapsed: number;
      greetCooldownUntil: number;
      waveUntil: number;
      activeSocialAnim: ActiveSocialAnim | null;
      modularOutfit?: AttachedNpcModularOutfit;
      livingAction?: IslandNpcLivingAction;
    }
    const npcLimit = locationId === 'grand-world' ? spec.hotspots.length : 2;
    const npcSlots: StageNpcSlot[] = spec.hotspots.slice(0, npcLimit).map((hs, idx) => {
      const rig = buildCatRig(mats, hs.npcVariant);
      rig.root.scale.setScalar(hs.npcVariant === 'companionA' ? 0.84 : 0.82);
      const preset = resolveNpcModularPreset({
        id: hs.id,
        name: hs.npcName,
        roleTitle: hs.title,
        existingOutfits: hs.npcOutfits,
      });
      rig.applyAppearance({
        persona: 'classic',
        equippedOutfits: preset.stripLegacyHeroOutfits ? [] : (hs.npcOutfits ?? []),
      });
      const modularOutfit = attachNpcModularOutfits(rig, preset, npcOutfitPool);
      rig.root.position.set(hs.npcPos.x, hs.npcPos.y, hs.npcPos.z);
      rig.root.rotation.y = hs.npcYaw;
      threeScene.add(rig.root);
      return {
        rig,
        hs,
        phaseOffset: idx * 1.35,
        loopElapsed: idx * 0.9,
        greetCooldownUntil: 0,
        waveUntil: 0,
        activeSocialAnim: null as ActiveSocialAnim | null,
        modularOutfit,
      };
    });

    threeScene.add(playerCat.root, contactShadow);

    // Gather Beacon Ring for Grand Open World friend meetup challenges
    const beaconGroup = new THREE.Group();
    const beaconRingGeo = new THREE.RingGeometry(1.75, 2.25, 36);
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.03;
    const beaconCoreGeo = new THREE.CircleGeometry(0.55, 24);
    const beaconCoreMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const beaconCore = new THREE.Mesh(beaconCoreGeo, beaconCoreMat);
    beaconCore.rotation.x = -Math.PI / 2;
    beaconCore.position.y = 0.025;
    beaconGroup.add(beaconRing, beaconCore);
    beaconGroup.visible = false;
    threeScene.add(beaconGroup);

    // Remote Multiplayer Friend Cats Pool
    interface RemoteFriendSlot {
      playerId: string;
      nickname: string;
      rig: CatRig;
      heldAttachment: HeldItemAttachment;
      shadow: THREE.Mesh;
      targetPos: Vec3Town;
      currentPos: Vec3Town;
      targetYaw: number;
      currentYaw: number;
      action: MultiplayerActionState;
      walkPhase: number;
      persona: CatPersonaId;
      outfitsKey: string;
      architectRig:boolean;
      professorAccessories: boolean;
      equippedItemId: MeowlandItemId | null;
      socialWaveUntil: number;
      activeSocialAnim: ActiveSocialAnim | null;
    }
    const remoteSlots = new Map<string, RemoteFriendSlot>();
    const jailCages=new RoomJailCages(threeScene);

    // Dynamic Meowland Layer (pickups, placed props, 3D interaction FX bursts & exchanges)
    const dynamicLayer: MeowlandDynamicLayer | null =
      locationId === 'grand-world' ? createMeowlandDynamicLayer(threeScene) : null;
    const seenSocialFxIds = new Set<string>();

    // Pre-allocated collider pools (zero per-frame allocations)
    const npcColliderPool: CatActorCollider[] = npcSlots.map((slot, idx) => ({
      id: `npc-${slot.hs.id}-${idx}`,
      label: slot.hs.npcVariant === 'companionA' ? 'Ginger Companion Cat' : 'Companion Kitten',
      x: slot.hs.npcPos.x,
      y: slot.hs.npcPos.y,
      z: slot.hs.npcPos.z,
      radius: 0.38,
      height: 1.4,
    }));
    const playerColliderProxy: CatActorCollider = {
      id: 'player-self',
      label: 'Player Cat',
      x: spec.spawn.position.x,
      y: spec.spawn.position.y,
      z: spec.spawn.position.z,
      radius: 0.38,
      height: 1.4,
    };
    const remoteColliderPool: CatActorCollider[] = [];
    const islandNpcSlots: StageNpcSlot[] = [];
    const islandNpcColliderPool: CatActorCollider[] = [];
    const islandNpcPeerPools: CatActorCollider[][] = [];
    let currentMountedNpcIslandId: ArchipelagoIslandId = 'lighthouse-port';
    const allOtherCatsPool: CatActorCollider[] = [...npcColliderPool];
    const npcSlotPeerPools: CatActorCollider[][] = npcSlots.map((_, selfIdx) => [
      playerColliderProxy,
      ...npcColliderPool.filter((__, peerIdx) => peerIdx !== selfIdx),
    ]);

    const rebuildAllOtherCatsPool = () => {
      allOtherCatsPool.length = 0;
      allOtherCatsPool.push(...npcColliderPool, ...islandNpcColliderPool, ...remoteColliderPool);
      for (let i = 0; i < npcSlots.length; i++) {
        npcSlotPeerPools[i].length = 0;
        npcSlotPeerPools[i].push(playerColliderProxy);
        for (let j = 0; j < npcColliderPool.length; j++) {
          if (j !== i) npcSlotPeerPools[i].push(npcColliderPool[j]);
        }
        npcSlotPeerPools[i].push(...remoteColliderPool);
      }
      for (let i = 0; i < islandNpcSlots.length; i++) {
        islandNpcPeerPools[i].length = 0;
        islandNpcPeerPools[i].push(playerColliderProxy);
        for (let j = 0; j < islandNpcColliderPool.length; j++) {
          if (j !== i) islandNpcPeerPools[i].push(islandNpcColliderPool[j]);
        }
        islandNpcPeerPools[i].push(...remoteColliderPool);
      }
    };

    const syncIslandNpcsForMountedIsland = (mountedId: ArchipelagoIslandId) => {
      if (mountedId === currentMountedNpcIslandId) return;
      for (const slot of islandNpcSlots) {
        slot.modularOutfit?.detach();
        threeScene.remove(slot.rig.root);
        slot.rig.dispose();
      }
      islandNpcSlots.length = 0;
      islandNpcColliderPool.length = 0;
      islandNpcPeerPools.length = 0;
      currentMountedNpcIslandId = mountedId;

      if (mountedId !== 'lighthouse-port') {
        const islandSpec = getArchipelagoIslandSpec(mountedId);
        for (let i = 0; i < islandSpec.npcs.length; i++) {
          const npc = islandSpec.npcs[i];
          const living = getIslandNpcLivingProfile(mountedId, npc, i);
          const npcY = getArchipelagoIslandTerrainHeight(mountedId, npc.x, npc.z);
          const npcPos: Vec3Town = { x: npc.x, y: npcY, z: npc.z };
          const hs: TownHotspot = {
            id: npc.hotspotId,
            locationId: 'grand-world',
            landmarkId: 'grand-world',
            targetId: 'bench',
            title: `${npc.name} (${npc.roleTitle})`,
            verbTag: 'greet',
            prepositionTag: 'on',
            sentence: npc.sentence,
            greetingLine: npc.sentence,
            physicsCue: `${npc.roleTitle} at ${islandSpec.name} (${islandSpec.tierLabel}).`,
            ruPhysicsCue: `${npc.roleTitle} — ${islandSpec.name} (${islandSpec.tierLabel}).`,
            vectorFormula: `${islandSpec.name} · ${npc.roleTitle}`,
            tryCommand: `Walk to ${npc.name}`,
            coinReward: 15,
            markerPos: { x: npc.x, y: npcY + 0.1, z: npc.z },
            npcPos,
            npcYaw: npc.yaw,
            npcVariant: npc.variant,
            npcName: npc.name,
            npcOutfits: npc.outfits,
            npcAction: 'idle',
            patrolWaypoints: living.waypoints,
          };
          const rig = buildCatRig(mats, npc.variant);
          rig.root.scale.setScalar(npc.variant === 'companionA' ? 0.84 : 0.82);
          rig.root.userData.isNpc = true;
          const preset = resolveNpcModularPreset({
            id: npc.id,
            name: npc.name,
            roleTitle: npc.roleTitle,
            existingOutfits: npc.outfits,
          });
          rig.applyAppearance({
            persona: 'classic',
            equippedOutfits: preset.stripLegacyHeroOutfits ? [] : npc.outfits,
          });
          const modularOutfit = attachNpcModularOutfits(rig, preset, npcOutfitPool);
          rig.root.position.set(npcPos.x, npcPos.y, npcPos.z);
          rig.root.rotation.y = npc.yaw;
          threeScene.add(rig.root);
          islandNpcSlots.push({
            rig,
            hs,
            phaseOffset: i * 1.45 + 0.4,
            loopElapsed: i * 0.7,
            greetCooldownUntil: 0,
            waveUntil: 0,
            activeSocialAnim: null,
            modularOutfit,
            livingAction: living.action,
          });
          islandNpcColliderPool.push({
            id: `island-npc-${npc.id}`,
            label: npc.name,
            x: npcPos.x,
            y: npcPos.y,
            z: npcPos.z,
            radius: 0.38,
            height: 1.4,
          });
          islandNpcPeerPools.push([]);
        }
      }
      rebuildAllOtherCatsPool();
    };

    let lastCompassVisualKey: string | null = null;
    const syncMeowlandDynamic = () => {
      const s = stateRef.current;
      playerHeldItem.setEquippedItem(s.equippedItemId ?? null);
      if (locationId === 'grand-world') {
        if (s.lostCompassState) {
          const q = s.lostCompassState;
          const key = `${q.phase}:${q.litStoneCount}:${q.completedSteps.join(',')}`;
          if (key !== lastCompassVisualKey) {
            lastCompassVisualKey = key;
            townEnv.setLostCompassQuestState(q);
          }
        }
        if (!s.activeVoyage) {
          const lodRes = townEnv.syncArchipelagoLod(s.activeIslandId, null, 1);
          if (lodRes.changed) {
            syncIslandNpcsForMountedIsland(lodRes.mountedIslandId);
          }
        }
        townEnv.setLitArchipelagoBeacons(s.litBeaconIslandIds ?? []);
        townEnv.setCompletedTrials(s.completedTrialIds ?? []);
        if (s.activeIslandId !== 'lighthouse-port') {
          activePhysicsLayout = getArchipelagoIslandPhysicsLayout(s.activeIslandId, { lostCompassGateOpen: s.lostCompassState?.completedSteps.includes('push') });
        } else {
          const placedList = s.placedProps ?? [];
          activePhysicsLayout =
            placedList.length > 0
              ? mergeDynamicLayoutColliders(basePhysicsLayout, buildPlacedPropColliders(placedList))
              : basePhysicsLayout;
        }
      }
      if (!dynamicLayer) return;
      dynamicLayer.syncPickupCooldowns(s.pickupCooldownUntil ?? {}, Date.now());
      dynamicLayer.syncScavengerTrinkets(s.foundTrinketIds ?? [], s.highlightTrinketId ?? null);
      dynamicLayer.syncChests(s.openedChestIds ?? []);
      dynamicLayer.syncTrials(s.completedTrialIds ?? []);
      dynamicLayer.syncPlacedProps(s.placedProps ?? []);
      const perfNow = performance.now();
      if (s.celebrationFxRequest && s.celebrationFxRequest.nonce !== s.lastCelebrationNonce) {
        s.lastCelebrationNonce = s.celebrationFxRequest.nonce;
        dynamicLayer.spawnCelebrationBurst(s.celebrationFxRequest.pos, perfNow);
      }
      for (const fx of s.recentSocialFx ?? []) {
        if (!seenSocialFxIds.has(fx.id)) {
          seenSocialFxIds.add(fx.id);

          const actorSlot = remoteSlots.get(fx.actorId);
          const targetSlot = remoteSlots.get(fx.targetId);
          let npcTargetSlot: StageNpcSlot | null = null;
          for (let i = 0; i < npcSlots.length; i++) {
            const slot = npcSlots[i];
            if (
              `npc:${slot.hs.id}:${i}` === fx.targetId ||
              fx.targetId.startsWith(`npc:${slot.hs.id}:`)
            ) {
              npcTargetSlot = slot;
              break;
            }
          }
          if (!npcTargetSlot) {
            for (let i = 0; i < islandNpcSlots.length; i++) {
              const slot = islandNpcSlots[i];
              if (
                `npc:${slot.hs.id}:${i}` === fx.targetId ||
                fx.targetId.startsWith(`npc:${slot.hs.id}:`)
              ) {
                npcTargetSlot = slot;
                break;
              }
            }
          }

          const isLocalActor =
            (Boolean(s.localPlayerId) && fx.actorId === s.localPlayerId) ||
            fx.actorId.startsWith('local_') ||
            (!actorSlot && !fx.actorId.startsWith('gw_'));
          const isLocalTarget = Boolean(s.localPlayerId && fx.targetId === s.localPlayerId);

          const actorPos: Vec3Town = isLocalActor
            ? { x: s.catPos.x, y: s.catPos.y, z: s.catPos.z }
            : actorSlot
              ? { ...actorSlot.currentPos }
              : fx.pos;

          const targetPos: Vec3Town = isLocalTarget
            ? { x: s.catPos.x, y: s.catPos.y, z: s.catPos.z }
            : npcTargetSlot
              ? {
                  x: npcTargetSlot.rig.root.position.x,
                  y: npcTargetSlot.rig.root.position.y,
                  z: npcTargetSlot.rig.root.position.z,
                }
              : targetSlot
                ? { ...targetSlot.currentPos }
                : fx.pos;

          dynamicLayer.spawnSocialBurst(targetPos, fx.fxKind, perfNow);
          dynamicLayer.spawnSocialExchange(actorPos, targetPos, fx.itemId, perfNow);

          if (isLocalActor) {
            s.activeSocialAnim = createSocialAnimRecord(fx, 'actor', targetPos, perfNow);
          } else if (isLocalTarget) {
            s.activeSocialAnim = createSocialAnimRecord(fx, 'target', actorPos, perfNow);
          }

          if (npcTargetSlot) {
            npcTargetSlot.activeSocialAnim = createSocialAnimRecord(fx, 'target', actorPos, perfNow);
          }
          if (actorSlot) {
            actorSlot.socialWaveUntil = perfNow + 1800;
            actorSlot.activeSocialAnim = createSocialAnimRecord(fx, 'actor', targetPos, perfNow);
          }
          if (targetSlot) {
            targetSlot.socialWaveUntil = perfNow + 1800;
            targetSlot.activeSocialAnim = createSocialAnimRecord(fx, 'target', actorPos, perfNow);
          }
        }
      }
    };
    stateRef.current.syncMeowlandDynamicNow = syncMeowlandDynamic;

    const applyPlayerAppearance = () => {
      const s = stateRef.current;
      playerCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        ownerAuraId:s.ownerAuraId,
        sceneProfessorMode: s.professorAccessories,
      });
      playerHeldItem.setEquippedItem(s.equippedItemId ?? null);
      townEnv.setActiveHotspot(s.activeHotspotId);
    };
    stateRef.current.syncAppearanceNow = applyPlayerAppearance;
    applyPlayerAppearance();
    syncMeowlandDynamic();

    const syncRemotePlayers = () => {
      const incoming = stateRef.current.remotePlayers;
      const incomingIds = new Set(incoming.map((p) => p.playerId));

      for (const [pid, slot] of remoteSlots.entries()) {
        if (!incomingIds.has(pid)) {
          threeScene.remove(slot.rig.root, slot.shadow);
          slot.heldAttachment.dispose();
          slot.rig.dispose();
          remoteSlots.delete(pid);
        }
      }

      for (const p of incoming) {
        const verifiedOutfits=visibleRoomOutfits(p);
        const architectRig=verifiedOutfits.includes(OWNER_ARCHITECT_ID);
        const outfitsKey = verifiedOutfits.join(',');
        const itemId = p.equippedItemId ?? null;
        let existing = remoteSlots.get(p.playerId);
        if(existing&&existing.architectRig!==architectRig){threeScene.remove(existing.rig.root,existing.shadow);existing.heldAttachment.dispose();existing.rig.dispose();remoteSlots.delete(p.playerId);existing=undefined;}
        if (!existing) {
          const rig = buildCatRig(mats, architectRig?'primary':'companionB');
          rig.root.scale.setScalar(0.92);
          rig.applyAppearance({
            persona: p.catPersona,
            equippedOutfits: verifiedOutfits,
            sceneProfessorMode: p.professorAccessories,
          });
          const heldAttachment = createHeldItemAttachment();
          heldAttachment.setEquippedItem(itemId);
          rig.rightArm.add(heldAttachment.group);
          rig.root.position.set(p.pos.x, p.pos.y, p.pos.z);
          rig.root.rotation.y = p.yaw;
          const shadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.set(p.pos.x, 0.018, p.pos.z);
          threeScene.add(rig.root, shadow);
          remoteSlots.set(p.playerId, {
            playerId: p.playerId,
            nickname: p.nickname,
            rig,
            heldAttachment,
            shadow,
            targetPos: { ...p.pos },
            currentPos: { ...p.pos },
            targetYaw: p.yaw,
            currentYaw: p.yaw,
            action: p.action,
            walkPhase: 0,
            persona: p.catPersona,
            outfitsKey,
            architectRig,
            professorAccessories: p.professorAccessories,
            equippedItemId: itemId,
            socialWaveUntil: 0,
            activeSocialAnim: null,
          });
        } else {
          existing.nickname = p.nickname;
          existing.targetPos.x = p.pos.x;
          existing.targetPos.y = p.pos.y;
          existing.targetPos.z = p.pos.z;
          if(isJailed(p)){existing.currentPos.x=p.pos.x;existing.currentPos.y=p.pos.y;existing.currentPos.z=p.pos.z;existing.action='idle';existing.activeSocialAnim=null;}
          existing.targetYaw = p.yaw;
          existing.action = isJailed(p)?'idle':p.action;
          if (existing.equippedItemId !== itemId) {
            existing.equippedItemId = itemId;
            existing.heldAttachment.setEquippedItem(itemId);
          }
          if (
            existing.persona !== p.catPersona ||
            existing.outfitsKey !== outfitsKey ||
            existing.professorAccessories !== p.professorAccessories
          ) {
            existing.persona = p.catPersona;
            existing.outfitsKey = outfitsKey;
            existing.professorAccessories = p.professorAccessories;
            existing.rig.applyAppearance({
              persona: p.catPersona,
              equippedOutfits: verifiedOutfits,
              sceneProfessorMode: p.professorAccessories,
            });
          }
        }
      }

      remoteColliderPool.length = 0;
      for (const slot of remoteSlots.values()) {
        remoteColliderPool.push({
          id: `friend-${slot.playerId}`,
          label: 'Friend Cat',
          x: slot.currentPos.x,
          y: slot.currentPos.y,
          z: slot.currentPos.z,
          radius: 0.36,
          height: 1.4,
        });
      }
      rebuildAllOtherCatsPool();
    };
    stateRef.current.syncRemotePlayersNow = syncRemotePlayers;
    syncRemotePlayers();

    let lastLostCompassActionKey: string | null = null;
    let revealElapsed = 0;

    const compassInputAllowed = () => {
      const st = stateRef.current;
      return locationId === 'grand-world' && st.activeIslandId === 'compass-atoll'
        && st.boatState === 'on_foot' && st.helmMode === 'land' && !st.activeVoyage
        && !st.inputLocked && !isJailed(st.selfModeration) && st.physicsBody.grounded;
    };
    const emitCompassAction = (action: LostCompassStageEvent) => {
      const st = stateRef.current;
      if (!st.lostCompassState || !st.onLostCompassEvent || !compassInputAllowed()) return false;
      // Parent owns quest state; avoid replaying callbacks while React has not yet
      // delivered the next state, including repeated taps and animation frames.
      const key = `${st.lostCompassState.phase}:${st.lostCompassState.litStoneCount}:${action.type}`;
      if (lastLostCompassActionKey === key) return false;
      lastLostCompassActionKey = key;
      st.onLostCompassEvent(action);
      return true;
    };
    const tryCompassAction = (requestedStep?: LostCompassStepId) => {
      const st = stateRef.current;
      if (!compassInputAllowed() || !st.lostCompassState || !st.onLostCompassEvent) return false;
      const center = getArchipelagoIslandSpec('compass-atoll').center;
      const action = resolveLostCompassSpatialEvent(
        st.lostCompassState, st.catPos, center,
        (x, z) => getArchipelagoIslandTerrainHeight('compass-atoll', x, z),
        requestedStep
      );
      return action ? emitCompassAction(action) : false;
    };

    // Keyboard Controls (WASD / Arrow keys / Spacebar jump / [E] social interact; release on window blur)
    const onKeyDown = (e: KeyboardEvent) => {
      if (isJailed(stateRef.current.selfModeration)||stateRef.current.inputLocked || stateRef.current.helmMode === 'paused-event') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const key = e.key.toLowerCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
          (e.target as HTMLElement | null)?.isContentEditable ||
          (tag === 'BUTTON' && (key === ' ' || key.startsWith('arrow')))) return;
      if (key === 'e') {
        const st = stateRef.current;
        if (locationId === 'grand-world' && !st.activeVoyage) {
          if (
            st.boatState === 'piloting' ||
            st.helmMode === 'free-sail' ||
            (!st.currentNearInteractTarget && st.lastBoatPrompt === 'board')
          ) {
            e.preventDefault();
            st.triggerBoatToggleNow?.();
            return;
          }
        }
        if (tryCompassAction()) { e.preventDefault(); return; }
        if (st.currentNearInteractTarget && st.onInteractRequested) {
          e.preventDefault();
          st.onInteractRequested(st.currentNearInteractTarget);
        }
        return;
      }
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)
      ) {
        if (key === ' ') {
          e.preventDefault();
          const st = stateRef.current;
          if (!st.reducedMotion) {
            st.scriptedCommand = null;
            st.voicePlan = null;
            st.voiceRuntime = null;
            st.voiceVerification = null;
            st.jumpQueued = true;
          }
        } else {
          e.preventDefault();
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

    // Pointer Interaction: Click Cat, Click Hotspot, Click Prop, or Click Ground to Walk
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (isJailed(stateRef.current.selfModeration)||stateRef.current.inputLocked || stateRef.current.helmMode === 'paused-event') return;
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isJailed(stateRef.current.selfModeration)||stateRef.current.inputLocked || stateRef.current.helmMode === 'paused-event') return;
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

      for (const slot of npcSlots) {
        const npcHits = raycaster.intersectObject(slot.rig.root, true);
        if (npcHits.length > 0) {
          const nowMs = performance.now();
          slot.waveUntil = nowMs + 1800;
          slot.greetCooldownUntil = nowMs + 6000;
          stateRef.current.onSelectHotspot(slot.hs);
          stateRef.current.onNpcInteract?.(slot.hs);
          return;
        }
      }

      for (const slot of islandNpcSlots) {
        const npcHits = raycaster.intersectObject(slot.rig.root, true);
        if (npcHits.length > 0) {
          const nowMs = performance.now();
          slot.waveUntil = nowMs + 1800;
          slot.greetCooldownUntil = nowMs + 6000;
          stateRef.current.onSelectHotspot(slot.hs);
          stateRef.current.onNpcInteract?.(slot.hs);
          return;
        }
      }

      if (dynamicLayer) {
        const trinketHits = raycaster.intersectObjects(dynamicLayer.trinketHitMeshes, false);
        if (trinketHits.length > 0) {
          const trinketId = trinketHits[0].object.userData.trinketId as string | undefined;
          if (
            trinketId &&
            !(stateRef.current.foundTrinketIds ?? []).includes(trinketId)
          ) {
            stateRef.current.onCollectTrinket?.(trinketId);
            return;
          }
        }

        const pickupHits = raycaster.intersectObjects(dynamicLayer.pickupHitMeshes, false);
        if (pickupHits.length > 0) {
          const pickupId = pickupHits[0].object.userData.pickupId as string | undefined;
          if (pickupId) {
            const nowWall = Date.now();
            const readyAt = stateRef.current.pickupCooldownUntil?.[pickupId] ?? 0;
            if (nowWall >= readyAt) {
              stateRef.current.onCollectPickup?.(pickupId);
              return;
            }
          }
        }

        const chestHits = raycaster.intersectObjects(dynamicLayer.chestHitMeshes, false);
        if (chestHits.length > 0) {
          const chestId = chestHits[0].object.userData.chestId as string | undefined;
          if (chestId && !(stateRef.current.openedChestIds ?? []).includes(chestId)) {
            const nowPerf = performance.now();
            const spawn = getMeowlandChestSpawn(chestId);
            dynamicLayer.triggerChestOpenAnimation(chestId, nowPerf);
            if (spawn) {
              dynamicLayer.spawnCelebrationBurst(spawn.pos, nowPerf);
              playSpatialChestOpenChime(
                stateRef.current.soundEnabled,
                spawn.kind === 'rare' ? 'rare' : 'common',
                sampleSpatialAt(spawn.pos.x, spawn.pos.y + 0.5, spawn.pos.z, 6, 46)
              );
            }
            stateRef.current.recentTriggeredChestAt.set(chestId, nowPerf);
            stateRef.current.onOpenChest?.(chestId);
            return;
          }
        }

        if (
          stateRef.current.activeIslandId === 'lighthouse-port' &&
          dynamicLayer.trialHitMeshes.length > 0
        ) {
          const trialHits = raycaster.intersectObjects(dynamicLayer.trialHitMeshes, false);
          if (trialHits.length > 0) {
            const trialId = trialHits[0].object.userData.trialId as string | undefined;
            if (trialId && stateRef.current.onOpenTrial) {
              stateRef.current.onOpenTrial(trialId);
              return;
            }
          }
        }
      }

      if (locationId === 'grand-world' && townEnv.archipelagoFerryHitMeshes.length > 0) {
        const ferryHits = raycaster.intersectObjects(townEnv.archipelagoFerryHitMeshes, false);
        if (ferryHits.length > 0) {
          stateRef.current.onArchipelagoFerryClick?.();
          return;
        }
      }

      if (openSeaLayer && openSeaLayer.interactiveMeshes.length > 0) {
        const seaHits = raycaster.intersectObjects(openSeaLayer.interactiveMeshes, false);
        if (seaHits.length > 0) {
          const ud = seaHits[0].object.userData as {
            openSeaKind?: OpenSeaInteractiveKind;
            openSeaId?: string;
          };
          if (ud.openSeaKind && ud.openSeaId && stateRef.current.onOpenSeaObjectClick) {
            if (ud.openSeaKind === 'pickup') {
              const pickup = generateOpenSeaPickups().find((p) => p.id === ud.openSeaId);
              if (pickup?.kind === 'bottle' && pickup.bottleQuestId) {
                const q = getBottleQuestById(pickup.bottleQuestId);
                if (q) {
                  stateRef.current.onOpenSeaObjectClick({
                    kind: 'bottle',
                    pickupId: pickup.id,
                    questId: q.id,
                  });
                  return;
                }
              }
            } else if (ud.openSeaKind === 'rematch') {
              stateRef.current.onOpenSeaObjectClick({
                kind: 'rematch',
                markerId: ud.openSeaId,
              });
              return;
            } else if (
              ud.openSeaKind === 'merchant' ||
              ud.openSeaKind === 'pirate' ||
              ud.openSeaKind === 'derelict' ||
              ud.openSeaKind === 'micro-island'
            ) {
              stateRef.current.onOpenSeaObjectClick({
                kind: ud.openSeaKind,
                id: ud.openSeaId,
              });
              return;
            }
          }
        }
      }

      const archHitMeshes =
        locationId === 'grand-world' ? townEnv.getArchipelagoHitMeshes() : null;
      if (archHitMeshes && compassInputAllowed()) {
        const hits = raycaster.intersectObjects(archHitMeshes.lostCompassHitMeshes, false);
        const step = hits[0]?.object.userData.lostCompassStep;
        if ((step === 'follow' || step === 'push' || step === 'open') && tryCompassAction(step)) return;
      }
      if (archHitMeshes && archHitMeshes.trialHitMeshes.length > 0) {
        const trialHits = raycaster.intersectObjects(archHitMeshes.trialHitMeshes, false);
        if (trialHits.length > 0) {
          const trialId = trialHits[0].object.userData.trialId as string | undefined;
          if (trialId && stateRef.current.onOpenTrial) {
            stateRef.current.onOpenTrial(trialId);
            return;
          }
        }
      }
      if (archHitMeshes && archHitMeshes.beaconHitMeshes.length > 0) {
        const beaconHits = raycaster.intersectObjects(archHitMeshes.beaconHitMeshes, false);
        if (beaconHits.length > 0) {
          const islandId = beaconHits[0].object.userData.archipelagoIslandId as
            | ArchipelagoIslandId
            | undefined;
          if (islandId) {
            stateRef.current.onArchipelagoBeaconClick?.(islandId);
            return;
          }
        }
      }

      const hsHits = raycaster.intersectObjects(townEnv.hotspotHitMeshes, false);
      if (hsHits.length > 0) {
        const hsId = hsHits[0].object.userData.hotspotId as string | undefined;
        const found = spec.hotspots.find((h) => h.id === hsId);
        if (found) {
          stateRef.current.onSelectHotspot(found);
          return;
        }
      }

      const terrainHitSet = new Set(townEnv.terrainHitMeshes);
      const propHits = raycaster.intersectObjects(townEnv.clickablePropMeshes, false);
      const nonWalkablePropHit = propHits.find((hit) => !terrainHitSet.has(hit.object));
      if (nonWalkablePropHit) {
        const targetId = nonWalkablePropHit.object.userData.townTargetId as TownTargetId | undefined;
        if (targetId) {
          stateRef.current.onPropClick?.(targetId);
          return;
        }
      }

      if (stateRef.current.activeVoyage) return;

      const curIsland = stateRef.current.activeIslandId;
      const onOffshoreIsland =
        locationId === 'grand-world' && curIsland !== 'lighthouse-port';
      const activeWalkMeshes =
        onOffshoreIsland && archHitMeshes && archHitMeshes.terrainHitMeshes.length > 0
          ? archHitMeshes.terrainHitMeshes
          : townEnv.terrainHitMeshes;
      const terrainHits =
        activeWalkMeshes.length > 0
          ? raycaster.intersectObjects(activeWalkMeshes, false)
          : [];
      const hasWalkHit =
        terrainHits.length > 0
          ? (_hitPoint.copy(terrainHits[0].point), true)
          : raycaster.ray.intersectPlane(_groundPlane, _hitPoint) !== null;

      if (hasWalkHit) {
        const terrainY = onOffshoreIsland
          ? Math.max(_hitPoint.y, getArchipelagoIslandTerrainHeight(curIsland, _hitPoint.x, _hitPoint.z))
          : locationId === 'grand-world'
            ? Math.max(_hitPoint.y, getGrandWorldTerrainHeight(_hitPoint.x, _hitPoint.z))
            : 0;
        const clamped = onOffshoreIsland
          ? clampToArchipelagoIslandBounds({ x: _hitPoint.x, y: terrainY, z: _hitPoint.z }, curIsland)
          : clampToLocationBounds({ x: _hitPoint.x, y: terrainY, z: _hitPoint.z }, locationId);
        const resolved = resolveCatWorldCollisions(clamped, activePhysicsLayout, {
          otherCats: allOtherCatsPool,
        });
        const support = resolveSupportSurface(resolved, activePhysicsLayout);
        const safe = {
          x: resolved.x,
          y: Math.max(resolved.y, support.y),
          z: resolved.z,
        };
        stateRef.current.scriptedCommand = null;
        stateRef.current.voicePlan = null;
        stateRef.current.voiceRuntime = null;
        stateRef.current.voiceVerification = null;
        stateRef.current.clickTarget = safe;
        townEnv.setTrajectoryPath([{ ...stateRef.current.catPos }, safe], safe);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelPending?.();
      cancelPending = null;
      stateRef.current.keys.clear();
      stateRef.current.jumpQueued = false;
      stateRef.current.physicsBody.jumpBuffered = false;
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglFallback(false);
      refreshRenderMode();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || contextLost) return;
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
    let pausedForHidden = typeof document !== 'undefined' ? document.hidden : false;
    let pausedForOffscreen = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function evaluateScriptedCommandPose(
      cmd: ParsedCatTownCommand,
      tNorm: number
    ): { pos: Vec3Town; yaw: number; ballPos: Vec3Town | null } {
      const pts = cmd.waypoints;
      if (pts.length === 0) {
        return { pos: { ...spec.spawn.position }, yaw: spec.spawn.yaw, ballPos: null };
      }
      if (pts.length === 1) {
        return { pos: { ...pts[0] }, yaw: cmd.endYaw, ballPos: null };
      }

      const segCount = pts.length - 1;
      const scaled = Math.min(segCount - 0.0001, Math.max(0, tNorm * segCount));
      const segIdx = Math.floor(scaled);
      const segT = scaled - segIdx;
      const a = pts[segIdx];
      const b = pts[segIdx + 1];

      const x = THREE.MathUtils.lerp(a.x, b.x, segT);
      const z = THREE.MathUtils.lerp(a.z, b.z, segT);
      let y = THREE.MathUtils.lerp(a.y, b.y, segT);

      if (cmd.motionKind === 'jumpArc' && segIdx === segCount - 1) {
        y += Math.sin(segT * Math.PI) * cmd.arcHeight;
      } else if (cmd.motionKind === 'jumpOnto' && segIdx === segCount - 1) {
        y += Math.sin(segT * Math.PI) * 0.62;
      }

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const yaw =
        tNorm >= 0.98
          ? cmd.endYaw
          : Math.hypot(dx, dz) > 0.05
            ? Math.atan2(dx, dz)
            : cmd.endYaw;

      let ballPos: Vec3Town | null = null;
      if (
        cmd.motionKind === 'pickAndPlaceBall' &&
        (locationId === 'park' || locationId === 'grand-world')
      ) {
        const ballCenter = spec.props.find((p) => p.id === 'ball')?.center ?? TOWN_PROPS.ball.center;
        const boxCenter = spec.props.find((p) => p.id === 'box')?.center ?? TOWN_PROPS.box.center;
        if (segIdx === 0) {
          ballPos = { ...ballCenter, y: 0 };
        } else if (segIdx === 1 || (segIdx === 2 && segT < 0.7)) {
          ballPos = {
            x: x + Math.sin(yaw) * 0.45,
            y: y + 0.16,
            z: z + Math.cos(yaw) * 0.45,
          };
        } else {
          const dropT = segIdx === 2 ? (segT - 0.7) / 0.3 : 1;
          ballPos = {
            x: THREE.MathUtils.lerp(x + Math.sin(yaw) * 0.45, boxCenter.x, dropT),
            y: Math.sin(dropT * Math.PI) * 0.55 + THREE.MathUtils.lerp(0.25, 0.08, dropT),
            z: THREE.MathUtils.lerp(z + Math.cos(yaw) * 0.45, boxCenter.z, dropT),
          };
        }
      }

      return { pos: { x, y, z }, yaw, ballPos };
    }

    const npcProbePos = { x: 0, y: 0, z: 0 };
    const activeBenchCenter =
      spec.props.find((p) => p.id === 'bench')?.center ?? TOWN_PROPS.bench.center;
    const rampProp = spec.props.find((p) => p.id === 'ramp');
    const activeRampSlope = rampProp?.rampSlope
      ? {
          ...rampProp.rampSlope,
          centerZ: rampProp.center.z,
        }
      : {
          highX: (TOWN_PROPS.ramp.center.x ?? 0) - 0.85,
          lowX: (TOWN_PROPS.ramp.center.x ?? 0) + 1.05,
          highY: 0.92,
          lowY: 0,
          centerZ: TOWN_PROPS.ramp.center.z,
        };

    const islandNpcGestureScratch: IslandNpcGestureSample = {
      headPitch: 0,
      headRoll: 0,
      leftArmX: 0,
      rightArmX: 0,
      rightArmZ: 0,
      bodyBobY: 0,
      tailYaw: 0,
    };

    function animateNpcSlot(
      slot: StageNpcSlot,
      peerPool: CatActorCollider[],
      dt: number,
      t: number,
      nowMs: number,
      reduced: boolean,
      playerPos: Vec3Town
    ) {
      const { rig, hs, phaseOffset, waveUntil } = slot;
      rig.root.visible = true;

      // Priority: active bidirectional cat-to-cat item interaction pose (freezes patrol cleanly)
      const socialPose = evaluateSocialPose(
        slot.activeSocialAnim,
        rig.root.position,
        nowMs,
        reduced
      );
      if (socialPose.active) {
        if (socialPose.partnerYaw !== null) {
          rig.root.rotation.y +=
            shortestAngleDiff(rig.root.rotation.y, socialPose.partnerYaw) * Math.min(1, dt * 12);
        }
        applySocialPoseToRig(rig, socialPose);
        return;
      }

      // Reset social-only joint overrides before running normal NPC locomotion/idle
      rig.bodyPivot.rotation.x = 0;
      rig.leftEye.scale.y = 1;
      rig.rightEye.scale.y = 1;
      rig.leftEar.rotation.z = 0;
      rig.rightEar.rotation.z = 0;
      rig.headGroup.rotation.x = 0;
      rig.headGroup.rotation.z = 0;
      rig.leftArm.rotation.z = 0;

      const isWaving = nowMs < waveUntil && !reduced;

      const distToPlayer = Math.hypot(
        playerPos.x - rig.root.position.x,
        playerPos.z - rig.root.position.z
      );
      const isFarInGrandWorld = locationId === 'grand-world' && distToPlayer > 26;
      const isMidAirJump = hs.npcAction === 'jumpOver' && rig.root.position.y > 0.16;
      const shouldYieldToPlayer = !reduced && !isMidAirJump && distToPlayer < 1.38;

      if (!reduced && !shouldYieldToPlayer) {
        slot.loopElapsed += dt;
      }
      const lt = reduced ? 0.5 : slot.loopElapsed;

      if (hs.patrolWaypoints && hs.patrolWaypoints.length >= 2) {
        const pts = hs.patrolWaypoints;
        const count = pts.length;
        const progress = reduced ? 0 : ((lt * 0.22 + phaseOffset * 0.17) % count + count) % count;
        const segIdx = Math.floor(progress);
        const segT = progress - segIdx;
        const a = pts[segIdx];
        const b = pts[(segIdx + 1) % count];
        npcProbePos.x = THREE.MathUtils.lerp(a.x, b.x, segT);
        npcProbePos.y = THREE.MathUtils.lerp(a.y, b.y, segT);
        npcProbePos.z = THREE.MathUtils.lerp(a.z, b.z, segT);
        if (isFarInGrandWorld) {
          rig.root.position.set(npcProbePos.x, npcProbePos.y, npcProbePos.z);
        } else {
          const safe = resolveCatWorldCollisions(npcProbePos, activePhysicsLayout, {
            catRadius: 0.38,
            otherCats: peerPool,
          });
          rig.root.position.set(safe.x, Math.max(npcProbePos.y, safe.y), safe.z);
        }
        if (shouldYieldToPlayer) {
          const lookYaw = Math.atan2(
            playerPos.x - rig.root.position.x,
            playerPos.z - rig.root.position.z
          );
          rig.root.rotation.y += shortestAngleDiff(rig.root.rotation.y, lookYaw) * Math.min(1, dt * 7);
        } else {
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          if (Math.hypot(dx, dz) > 0.04) {
            rig.root.rotation.y = Math.atan2(dx, dz);
          }
        }
        const stride = reduced || shouldYieldToPlayer ? 0 : lt * 7.2 + phaseOffset;
        rig.leftArm.rotation.x = Math.sin(stride) * 0.36;
        rig.rightArm.rotation.x = isWaving ? -0.45 : -Math.sin(stride) * 0.36;
        rig.rightArm.rotation.z = isWaving ? 0.95 + Math.sin(t * 7) * 0.2 : 0;
        rig.bodyPivot.position.y = reduced || shouldYieldToPlayer ? 0 : Math.abs(Math.sin(stride)) * 0.045;
        rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1 + phaseOffset) * 0.26;
        if (slot.livingAction && !reduced && !isWaving) {
          evaluateIslandNpcGesture(slot.livingAction, t, phaseOffset, reduced, islandNpcGestureScratch);
          rig.headGroup.rotation.x = islandNpcGestureScratch.headPitch;
          rig.headGroup.rotation.z = islandNpcGestureScratch.headRoll;
          if (shouldYieldToPlayer) {
            rig.leftArm.rotation.x = islandNpcGestureScratch.leftArmX;
            rig.rightArm.rotation.x = islandNpcGestureScratch.rightArmX;
            rig.rightArm.rotation.z = islandNpcGestureScratch.rightArmZ;
            rig.bodyPivot.position.y = islandNpcGestureScratch.bodyBobY;
            rig.tailPivot.rotation.y = islandNpcGestureScratch.tailYaw;
          }
        }
        return;
      }

      if (hs.npcAction === 'jumpOver') {
        const pose = evaluateSmoothJumpOverPose(activeBenchCenter, lt);
        if (pose.isAirborne || isFarInGrandWorld) {
          rig.root.position.set(pose.x, pose.y, pose.z);
        } else {
          npcProbePos.x = pose.x;
          npcProbePos.y = pose.y;
          npcProbePos.z = pose.z;
          const safe = resolveCatWorldCollisions(npcProbePos, activePhysicsLayout, {
            catRadius: 0.36,
            otherCats: peerPool,
          });
          rig.root.position.set(safe.x, pose.y, safe.z);
        }
        rig.root.rotation.y = pose.yaw;
        const stride = pose.isWalking && !shouldYieldToPlayer ? lt * pose.strideSpeed : 0;
        rig.leftArm.rotation.x = Math.sin(stride) * 0.38;
        rig.rightArm.rotation.x = isWaving ? -0.45 : -Math.sin(stride) * 0.38;
        rig.rightArm.rotation.z = isWaving ? 1.0 + Math.sin(t * 7) * 0.22 : 0;
        rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1 + phaseOffset) * 0.26;
        rig.bodyPivot.position.y = pose.isWalking ? Math.abs(Math.sin(stride)) * 0.045 : 0;
        return;
      } else if (hs.npcAction === 'moveThrough') {
        const pingPong = reduced ? 0.5 : Math.sin(lt * 1.2) * 0.5 + 0.5;
        npcProbePos.x = THREE.MathUtils.lerp(hs.npcPos.x - 1.65, hs.npcPos.x + 1.65, pingPong);
        npcProbePos.y = hs.npcPos.y;
        npcProbePos.z = hs.npcPos.z;
        if (isFarInGrandWorld) {
          rig.root.position.set(npcProbePos.x, npcProbePos.y, npcProbePos.z);
        } else {
          const safe = resolveCatWorldCollisions(npcProbePos, activePhysicsLayout, {
            catRadius: 0.36,
            otherCats: peerPool,
          });
          rig.root.position.set(safe.x, Math.max(npcProbePos.y, safe.y), safe.z);
        }
        rig.root.rotation.y = Math.cos(lt * 1.2) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (hs.npcAction === 'slideDown') {
        const pose = evaluateSmoothRampLoopPose(activeRampSlope, lt);
        if (pose.y > 0.12 || isFarInGrandWorld) {
          rig.root.position.set(pose.x, pose.y, pose.z);
        } else {
          npcProbePos.x = pose.x;
          npcProbePos.y = pose.y;
          npcProbePos.z = pose.z;
          const safe = resolveCatWorldCollisions(npcProbePos, activePhysicsLayout, {
            catRadius: 0.36,
            otherCats: peerPool,
          });
          rig.root.position.set(safe.x, pose.y, safe.z);
        }
        rig.root.rotation.y = pose.yaw;
        const stride = pose.isWalking && !shouldYieldToPlayer ? lt * pose.strideSpeed : 0;
        rig.leftArm.rotation.x = pose.isSliding ? -0.3 : Math.sin(stride) * 0.34;
        rig.rightArm.rotation.x = isWaving ? -0.45 : pose.isSliding ? -0.3 : -Math.sin(stride) * 0.34;
        rig.rightArm.rotation.z = isWaving ? 1.0 + Math.sin(t * 7) * 0.22 : 0;
        rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1 + phaseOffset) * 0.26;
        rig.bodyPivot.position.y = pose.isWalking ? Math.abs(Math.sin(stride)) * 0.04 : 0;
        return;
      } else if (hs.npcAction === 'sitBehind') {
        const peekX = reduced ? 0 : Math.sin(lt * 1.9) * 0.25;
        rig.root.position.set(hs.npcPos.x + peekX, hs.npcPos.y, hs.npcPos.z);
        rig.root.rotation.y = hs.npcYaw;
      } else {
        rig.root.position.set(hs.npcPos.x, hs.npcPos.y, hs.npcPos.z);
        rig.root.rotation.y = hs.npcYaw;
      }
      if (slot.livingAction && !isWaving) {
        evaluateIslandNpcGesture(slot.livingAction, t, phaseOffset, reduced, islandNpcGestureScratch);
        rig.headGroup.rotation.x = islandNpcGestureScratch.headPitch;
        rig.headGroup.rotation.z = islandNpcGestureScratch.headRoll;
        rig.leftArm.rotation.x = islandNpcGestureScratch.leftArmX;
        rig.rightArm.rotation.x = islandNpcGestureScratch.rightArmX;
        rig.rightArm.rotation.z = islandNpcGestureScratch.rightArmZ;
        rig.tailPivot.rotation.y = islandNpcGestureScratch.tailYaw;
        rig.bodyPivot.position.y = islandNpcGestureScratch.bodyBobY;
        return;
      }
      rig.leftArm.rotation.x = 0;
      rig.rightArm.rotation.z = isWaving ? 1.0 + Math.sin(t * 7) * 0.22 : 0;
      rig.rightArm.rotation.x = isWaving ? -0.45 : 0;
      rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1 + phaseOffset) * 0.26;
      rig.bodyPivot.position.y = reduced ? 0 : Math.sin(t * 2.5 + phaseOffset) * 0.015;
    }

    const moveVec = { x: 0, z: 0 };
    let camAnchorX = initialSpawn.x;
    let camAnchorY = initialSpawn.y;
    let camAnchorZ = initialSpawn.z;

    const sampleCurrentTerrainHeight = (x: number, z: number): number => {
      if (locationId !== 'grand-world') return 0;
      const st = stateRef.current;
      return st.activeIslandId !== 'lighthouse-port'
        ? getArchipelagoIslandTerrainHeight(st.activeIslandId, x, z)
        : getGrandWorldTerrainHeight(x, z);
    };

    const getCurrentDockSafeAnchor = (): Vec3Town => {
      if (locationId !== 'grand-world') return { ...spec.spawn.position };
      const st = stateRef.current;
      const dockSpec = getArchipelagoIslandSpec(st.activeIslandId);
      const safeX = dockSpec.spawnPos.x;
      const safeZ = dockSpec.spawnPos.z;
      const safeTy = sampleCurrentTerrainHeight(safeX, safeZ);
      return {
        x: safeX,
        y: Math.max(dockSpec.spawnPos.y, Number.isFinite(safeTy) ? safeTy + TERRAIN_CLAMP_EPSILON : 0.25),
        z: safeZ,
      };
    };

    const isDismountSpotBlocked = (x: number, z: number, y: number): boolean => {
      for (let i = 0; i < activePhysicsLayout.boxes.length; i++) {
        const b = activePhysicsLayout.boxes[i];
        if (
          x > b.minX - 0.4 &&
          x < b.maxX + 0.4 &&
          z > b.minZ - 0.4 &&
          z < b.maxZ + 0.4 &&
          y < b.maxY - 0.08 &&
          y + 1.4 > b.minY
        ) {
          return true;
        }
      }
      for (let i = 0; i < activePhysicsLayout.cylinders.length; i++) {
        const c = activePhysicsLayout.cylinders[i];
        if (y < c.maxY - 0.08 && y + 1.4 > c.minY) {
          const dx = x - c.x;
          const dz = z - c.z;
          const r = c.radius + 0.4;
          if (dx * dx + dz * dz < r * r) return true;
        }
      }
      return false;
    };

    const getDockedBoatCenter = (dockSpec: ReturnType<typeof getArchipelagoIslandSpec>): Vec3Town => ({
      x: dockSpec.boatDockPos.x,
      y: dockSpec.boatDockPos.y,
      z: dockSpec.boatDockPos.z,
    });

    const triggerBoatToggle = () => {
      const st = stateRef.current;
      if (isJailed(st.selfModeration)||locationId !== 'grand-world' || st.activeVoyage || st.inputLocked) return;
      if (st.boatState === 'boarding' || st.boatState === 'dismounting') return;

      const dockSpec = getArchipelagoIslandSpec(st.activeIslandId);
      if (st.boatState === 'on_foot' && st.helmMode === 'land') {
        const boatCenter = getDockedBoatCenter(dockSpec);
        const dist = Math.hypot(st.catPos.x - boatCenter.x, st.catPos.z - boatCenter.z);
        if (dist > BOAT_BOARDING_RADIUS) return;

        st.keys.clear();
        st.clickTarget = null;
        st.scriptedCommand = null;
        st.voicePlan = null;
        st.voiceRuntime = null;
        st.voiceVerification = null;
        st.jumpQueued = false;
        st.physicsBody.jumpBuffered = false;
        st.freeSailBody = {
          x: boatCenter.x,
          z: boatCenter.z,
          yaw: dockSpec.boatDockYaw,
          speed: 0,
        };
        computeBoatSeatWorldPose(
          boatCenter.x,
          boatCenter.y,
          boatCenter.z,
          dockSpec.boatDockYaw,
          0,
          0,
          _seatPose
        );
        st.boatState = 'boarding';
        st.boatHopRuntime = {
          mode: 'boarding',
          elapsedSec: 0,
          durationSec: st.reducedMotion ? 0.01 : BOAT_HOP_DURATION_SEC,
          arcHeight: st.reducedMotion ? 0 : BOAT_HOP_ARC_HEIGHT,
          from: { ...st.catPos },
          to: { x: _seatPose.x, y: _seatPose.y, z: _seatPose.z },
          fromYaw: st.catYaw,
          toYaw: dockSpec.boatDockYaw,
        };
        st.lastBoatPrompt = null;
        setBoatPrompt(null);
        return;
      }

      if (st.boatState === 'piloting' || st.helmMode === 'free-sail') {
        const dockAnchor = getCurrentDockSafeAnchor();
        const safeTarget = findSafeDismountPoint(
          st.freeSailBody.x,
          st.freeSailBody.z,
          st.freeSailBody.yaw,
          dockAnchor,
          sampleCurrentTerrainHeight,
          isDismountSpotBlocked,
          0
        );
        st.keys.clear();
        st.clickTarget = null;
        st.jumpQueued = false;
        st.physicsBody.jumpBuffered = false;
        st.freeSailBody.speed = 0;
        st.boatState = 'dismounting';
        st.boatHopRuntime = {
          mode: 'dismounting',
          elapsedSec: 0,
          durationSec: st.reducedMotion ? 0.01 : BOAT_HOP_DURATION_SEC,
          arcHeight: st.reducedMotion ? 0 : BOAT_HOP_ARC_HEIGHT,
          from: { ...st.catPos },
          to: safeTarget,
          fromYaw: st.catYaw,
          toYaw: Math.atan2(safeTarget.x - st.catPos.x, safeTarget.z - st.catPos.z),
        };
        st.lastBoatPrompt = null;
        setBoatPrompt(null);
      }
    };
    stateRef.current.triggerBoatToggleNow = triggerBoatToggle;

    function tick() {
      if (disposed || contextLost || pausedForHidden || pausedForOffscreen) return;
      const now = performance.now();
      const s = stateRef.current;
      const jailed=isJailed(s.selfModeration);
      const rawDt = Math.min(isSoftwareGl ? 0.1 : 0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dt = rawDt * (s.reducedMotion ? 1 : s.playbackRate);
      elapsed += dt;

      const prevCatX = s.catPos.x;
      const prevCatZ = s.catPos.z;
      let isMoving = false;

      // Keep player & remote friend colliders updated before NPC yield/collision resolution
      playerColliderProxy.x = s.catPos.x;
      playerColliderProxy.y = s.catPos.y;
      playerColliderProxy.z = s.catPos.z;
      let rIdx = 0;
      for (const rSlot of remoteSlots.values()) {
        if (remoteColliderPool[rIdx]) {
          remoteColliderPool[rIdx].x = rSlot.currentPos.x;
          remoteColliderPool[rIdx].y = rSlot.currentPos.y;
          remoteColliderPool[rIdx].z = rSlot.currentPos.z;
        }
        rIdx += 1;
      }

      // Update NPC rigs first so player collision sees exact live companion positions
      npcSlots.forEach((slot, idx) => {
        animateNpcSlot(slot, npcSlotPeerPools[idx] ?? [], dt, elapsed, now, s.reducedMotion, s.catPos);
        npcColliderPool[idx].x = slot.rig.root.position.x;
        npcColliderPool[idx].y = slot.rig.root.position.y;
        npcColliderPool[idx].z = slot.rig.root.position.z;
      });
      islandNpcSlots.forEach((slot, idx) => {
        animateNpcSlot(slot, islandNpcPeerPools[idx] ?? [], dt, elapsed, now, s.reducedMotion, s.catPos);
        islandNpcColliderPool[idx].x = slot.rig.root.position.x;
        islandNpcColliderPool[idx].y = slot.rig.root.position.y;
        islandNpcColliderPool[idx].z = slot.rig.root.position.z;
      });

      // Gather manual WASD / Arrow / Touch input
      let moveX = s.inputLocked ? 0 : s.touchVectorRef?.current.x ?? 0;
      let moveZ = s.inputLocked ? 0 : s.touchVectorRef?.current.z ?? 0;
      if (s.keys.has('w') || s.keys.has('arrowup')) moveZ -= 1;
      if (s.keys.has('s') || s.keys.has('arrowdown')) moveZ += 1;
      if (s.keys.has('a') || s.keys.has('arrowleft')) moveX -= 1;
      if (s.keys.has('d') || s.keys.has('arrowright')) moveX += 1;

      const hasManualInput = Math.hypot(moveX, moveZ) > 0.05;
      let latestPhysics: CatPhysicsEvents = {
        grounded: s.physicsBody.grounded,
        airborne: !s.physicsBody.grounded,
        standingOnSurfaceId: s.physicsBody.standingOnSurfaceId,
        standingOnLabel: s.physicsBody.standingOnLabel,
        justLanded: false,
        passedThroughPortalId: null,
        passedThroughPortalLabel: null,
        blockedByColliderId: null,
        blockedByLabel: null,
        blockedByCatId: null,
        hitBounds: false,
      };

      let boatVisualPitch = 0;
      let boatVisualRoll = 0;
      let catHopScaleXZ = 1;
      let catHopScaleY = 1;

      if(jailed&&s.selfModeration){
        const anchor=s.selfModeration.pos;
        s.keys.clear();s.clickTarget=null;s.jumpQueued=false;s.physicsBody.jumpBuffered=false;
        s.scriptedCommand=null;s.voicePlan=null;s.voiceRuntime=null;s.voiceVerification=null;s.activeVoyage=null;s.boatHopRuntime=null;s.boatState='on_foot';s.activeSocialAnim=null;
        s.catPos.x=anchor.x;s.catPos.y=anchor.y;s.catPos.z=anchor.z;
        s.physicsBody.pos.x=anchor.x;s.physicsBody.pos.y=anchor.y;s.physicsBody.pos.z=anchor.z;s.physicsBody.velY=0;s.physicsBody.grounded=true;
        s.catYaw=s.selfModeration.yaw;latestPhysics.grounded=true;latestPhysics.airborne=false;
      } else if (locationId === 'grand-world' && s.boatState === 'boarding' && s.boatHopRuntime) {
        const hop = s.boatHopRuntime;
        hop.elapsedSec += rawDt;
        const tNorm = Math.min(1, hop.elapsedSec / Math.max(0.01, hop.durationSec));
        const dockSpec = getArchipelagoIslandSpec(s.activeIslandId);
        const boatBob = s.reducedMotion ? 0 : Math.sin(elapsed * 1.55) * 0.045;
        const boatRoll = s.reducedMotion ? 0 : Math.sin(elapsed * 1.2) * 0.03;
        const boatY = dockSpec.boatDockPos.y + boatBob;
        computeBoatSeatWorldPose(
          s.freeSailBody.x,
          boatY,
          s.freeSailBody.z,
          s.freeSailBody.yaw,
          boatRoll,
          0,
          _seatPose
        );
        hop.to.x = _seatPose.x;
        hop.to.y = _seatPose.y;
        hop.to.z = _seatPose.z;
        townEnv.setArchipelagoFerryPose(
          {
            x: s.freeSailBody.x,
            y: boatY,
            z: s.freeSailBody.z,
            yaw: s.freeSailBody.yaw,
            rollRad: boatRoll,
            pitchRad: 0,
            wakeActive: false,
          },
          elapsed,
          s.reducedMotion
        );
        evaluateParabolicHop(hop.from, hop.to, hop.fromYaw, hop.toYaw, tNorm, hop.arcHeight, _hopPose);
        s.catPos.x = _hopPose.x;
        s.catPos.y = _hopPose.y;
        s.catPos.z = _hopPose.z;
        s.physicsBody.pos.x = _hopPose.x;
        s.physicsBody.pos.y = _hopPose.y;
        s.physicsBody.pos.z = _hopPose.z;
        s.physicsBody.velY = 0;
        s.catYaw = _hopPose.yaw;
        catHopScaleXZ = _hopPose.scaleXZ;
        catHopScaleY = _hopPose.scaleY;
        isMoving = false;
        latestPhysics.grounded = false;
        latestPhysics.airborne = true;

        if (tNorm >= 1) {
          s.boatHopRuntime = null;
          s.boatState = 'piloting';
          playSpatialBoatSplash(
            s.soundEnabled,
            0.6,
            0,
            sampleSpatialAt(s.freeSailBody.x, boatY, s.freeSailBody.z, 5.5, 48),
            true
          );
          s.onRequestBoardBoat?.();
        }
      } else if (locationId === 'grand-world' && s.boatState === 'dismounting' && s.boatHopRuntime) {
        const hop = s.boatHopRuntime;
        hop.elapsedSec += rawDt;
        const tNorm = Math.min(1, hop.elapsedSec / Math.max(0.01, hop.durationSec));
        const boatBob = s.reducedMotion ? 0 : Math.sin(elapsed * 1.45) * 0.04;
        townEnv.setArchipelagoFerryPose(
          {
            x: s.freeSailBody.x,
            y: -0.18 + boatBob,
            z: s.freeSailBody.z,
            yaw: s.freeSailBody.yaw,
            rollRad: 0,
            pitchRad: 0,
            wakeActive: false,
          },
          elapsed,
          s.reducedMotion
        );
        evaluateParabolicHop(hop.from, hop.to, hop.fromYaw, hop.toYaw, tNorm, hop.arcHeight, _hopPose);
        s.catPos.x = _hopPose.x;
        s.catPos.y = _hopPose.y;
        s.catPos.z = _hopPose.z;
        s.physicsBody.pos.x = _hopPose.x;
        s.physicsBody.pos.y = _hopPose.y;
        s.physicsBody.pos.z = _hopPose.z;
        s.physicsBody.velY = 0;
        s.catYaw = _hopPose.yaw;
        catHopScaleXZ = _hopPose.scaleXZ;
        catHopScaleY = _hopPose.scaleY;
        isMoving = false;
        latestPhysics.grounded = false;
        latestPhysics.airborne = true;

        if (tNorm >= 1) {
          const landPos = { ...hop.to };
          s.boatHopRuntime = null;
          s.boatState = 'on_foot';
          s.physicsBody = createCatPhysicsBody(landPos);
          s.catPos = landPos;
          s.onRequestExitBoat?.();
        }
      } else if (
        locationId === 'grand-world' &&
        (s.helmMode === 'free-sail' || s.boatState === 'piloting') &&
        s.helmMode !== 'paused-event' &&
        s.openSeaState
      ) {
        s.boatState = 'piloting';
        const throttle = -moveZ;
        const steer = -moveX;
        const step = stepFreeSailBoat(
          s.freeSailBody,
          { throttle, steer },
          rawDt,
          {
            elapsedSec: elapsed,
            openSea: s.openSeaState,
            reducedMotion: s.reducedMotion,
          }
        );
        s.freeSailBody = step.body;
        const boatBob = s.reducedMotion ? 0 : Math.sin(elapsed * 2.1) * 0.08;
        const boatRoll = s.reducedMotion
          ? 0
          : Math.sin(elapsed * 1.5) * 0.04 + steer * 0.06;
        const boatPitch = s.reducedMotion ? 0 : Math.cos(elapsed * 1.7) * 0.025;
        const boatY = -0.18 + boatBob;
        boatVisualPitch = boatPitch;
        boatVisualRoll = boatRoll;
        townEnv.setArchipelagoFerryPose(
          {
            x: step.body.x,
            y: boatY,
            z: step.body.z,
            yaw: step.body.yaw,
            rollRad: boatRoll,
            pitchRad: boatPitch,
            wakeActive: Math.abs(step.body.speed) > 1.2,
          },
          elapsed,
          s.reducedMotion
        );
        // Lock cat transform strictly to boat local seat anchor (ignores gravity/terrain push)
        computeBoatSeatWorldPose(
          step.body.x,
          boatY,
          step.body.z,
          step.body.yaw,
          boatRoll,
          boatPitch,
          _seatPose
        );
        s.catPos.x = _seatPose.x;
        s.catPos.y = _seatPose.y;
        s.catPos.z = _seatPose.z;
        s.physicsBody.pos.x = _seatPose.x;
        s.physicsBody.pos.y = _seatPose.y;
        s.physicsBody.pos.z = _seatPose.z;
        s.physicsBody.velY = 0;
        s.physicsBody.grounded = true;
        s.catYaw = _seatPose.yaw;
        isMoving = false;
        latestPhysics.grounded = true;
        latestPhysics.airborne = false;
        latestPhysics.standingOnSurfaceId = 'boat-deck';
        latestPhysics.standingOnLabel = 'Boat Deck';

        // Spatial boat engine purr + dual-layer water splash scaled by hull speed and steering
        const boatSpeedRatio = Math.min(1.25, Math.abs(step.body.speed) / 8.5);
        const boatSpatial = sampleSpatialAt(step.body.x, boatY, step.body.z, 6.5, 52);
        updateSpatialBoatEnginePurr(
          s.soundEnabled,
          !s.inputLocked,
          boatSpeedRatio,
          Math.abs(throttle),
          boatSpatial
        );
        playSpatialBoatSplash(
          s.soundEnabled,
          boatSpeedRatio,
          Math.abs(steer),
          boatSpatial
        );

        // Auto-trigger combat / whirlpool / mine (throttled so modal won't re-spam)
        if (now - s.lastAutoTriggerMs > 1800) {
          if (step.nearbyAggroPirateId) {
            s.lastAutoTriggerMs = now;
            s.onOpenSeaAutoTrigger?.({ kind: 'pirate', id: step.nearbyAggroPirateId });
          } else if (step.hitWhirlpoolId) {
            s.lastAutoTriggerMs = now;
            s.onOpenSeaAutoTrigger?.({ kind: 'whirlpool', id: step.hitWhirlpoolId });
          } else if (step.hitMineId) {
            s.lastAutoTriggerMs = now;
            s.onOpenSeaAutoTrigger?.({ kind: 'mine', id: step.hitMineId });
          } else if (step.nearPickupId && step.nearPickupId.startsWith('pickup-flotsam-')) {
            s.lastAutoTriggerMs = now;
            s.onOpenSeaAutoTrigger?.({ kind: 'flotsam', id: step.nearPickupId });
          }
        }

        // Emit periodic sample for HUD / compass / fog-of-war persistence
        if (now - s.lastSeaSampleMs > 240) {
          s.lastSeaSampleMs = now;
          let nearEvent: OpenSeaActiveEvent | null = null;
          if (step.nearMerchantId) {
            nearEvent = { kind: 'merchant', id: step.nearMerchantId };
          } else if (step.nearDerelictId) {
            nearEvent = { kind: 'derelict', id: step.nearDerelictId };
          } else if (step.nearMicroIslandId) {
            nearEvent = { kind: 'micro-island', id: step.nearMicroIslandId };
          } else if (step.nearRematchId) {
            nearEvent = { kind: 'rematch', markerId: step.nearRematchId };
          } else if (step.nearPickupId) {
            const p = generateOpenSeaPickups().find((it) => it.id === step.nearPickupId);
            if (p?.kind === 'bottle' && p.bottleQuestId) {
              nearEvent = { kind: 'bottle', pickupId: p.id, questId: p.bottleQuestId };
            }
          }
          s.onOpenSeaBoatSample?.({
            x: step.body.x,
            z: step.body.z,
            yaw: step.body.yaw,
            exploredCellKey: step.exploredCellKey,
            activeWeatherId: step.activeWeather?.id ?? null,
            nearEvent,
          });
        }
      } else if (locationId === 'grand-world' && s.helmMode === 'paused-event') {
        const boatBob = s.reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.05;
        const boatY = -0.18 + boatBob;
        townEnv.setArchipelagoFerryPose(
          {
            x: s.freeSailBody.x,
            y: boatY,
            z: s.freeSailBody.z,
            yaw: s.freeSailBody.yaw,
            rollRad: 0,
            pitchRad: 0,
            wakeActive: false,
          },
          elapsed,
          s.reducedMotion
        );
        computeBoatSeatWorldPose(
          s.freeSailBody.x,
          boatY,
          s.freeSailBody.z,
          s.freeSailBody.yaw,
          0,
          0,
          _seatPose
        );
        s.catPos.x = _seatPose.x;
        s.catPos.y = _seatPose.y;
        s.catPos.z = _seatPose.z;
        s.catYaw = _seatPose.yaw;
      } else if (locationId === 'grand-world' && s.activeVoyage) {
        s.activeVoyage.elapsedSec += rawDt;
        const boatFrame = evaluateBoatVoyageFrame(
          s.activeVoyage.trajectory,
          s.activeVoyage.elapsedSec,
          s.reducedMotion
        );
        s.freeSailBody.x = boatFrame.boatPos.x;
        s.freeSailBody.z = boatFrame.boatPos.z;
        s.freeSailBody.yaw = boatFrame.boatYaw;
        townEnv.setArchipelagoFerryPose(
          {
            x: boatFrame.boatPos.x,
            y: boatFrame.boatPos.y,
            z: boatFrame.boatPos.z,
            yaw: boatFrame.boatYaw,
            rollRad: boatFrame.rollRad,
            pitchRad: boatFrame.pitchRad,
            wakeActive: boatFrame.wakeActive,
          },
          elapsed,
          s.reducedMotion
        );
        if (boatFrame.wakeActive) {
          const voyageSpatial = sampleSpatialAt(
            boatFrame.boatPos.x,
            boatFrame.boatPos.y,
            boatFrame.boatPos.z,
            7,
            56
          );
          updateSpatialBoatEnginePurr(s.soundEnabled, true, 0.78, 0.65, voyageSpatial);
          playSpatialBoatSplash(s.soundEnabled, 0.78, 0.2, voyageSpatial);
        } else {
          updateSpatialBoatEnginePurr(
            s.soundEnabled,
            true,
            0.12,
            0,
            sampleSpatialAt(boatFrame.boatPos.x, boatFrame.boatPos.y, boatFrame.boatPos.z, 7, 56)
          );
        }
        // Pause autopilot automatically if encountering an active pirate or whirlpool
        if (s.openSeaState && now - s.lastAutoTriggerMs > 2600) {
          const clearedSet = new Set(s.openSeaState.clearedEncounterIds);
          let autoTriggered = false;
          for (const pirate of SEA_PIRATES) {
            if (clearedSet.has(pirate.id)) continue;
            const pPos = evaluatePiratePosition(pirate, elapsed);
            if (
              Math.hypot(boatFrame.boatPos.x - pPos.x, boatFrame.boatPos.z - pPos.z) <=
              pirate.aggroRadius
            ) {
              s.lastAutoTriggerMs = now;
              s.onOpenSeaAutoTrigger?.({ kind: 'pirate', id: pirate.id });
              autoTriggered = true;
              break;
            }
          }
          if (!autoTriggered) {
            for (const wp of SEA_WHIRLPOOLS) {
              if (
                Math.hypot(boatFrame.boatPos.x - wp.pos.x, boatFrame.boatPos.z - wp.pos.z) <=
                wp.innerRadius + 3.4
              ) {
                s.lastAutoTriggerMs = now;
                s.onOpenSeaAutoTrigger?.({ kind: 'whirlpool', id: wp.id });
                break;
              }
            }
          }
        }
        const lodRes = townEnv.syncArchipelagoLod(
          s.activeVoyage.trajectory.fromId,
          s.activeVoyage.trajectory.toId,
          boatFrame.tNorm
        );
        if (lodRes.changed) {
          syncIslandNpcsForMountedIsland(lodRes.mountedIslandId);
          townEnv.setLitArchipelagoBeacons(s.litBeaconIslandIds ?? []);
        }
        s.catPos.x = boatFrame.catPos.x;
        s.catPos.y = boatFrame.catPos.y;
        s.catPos.z = boatFrame.catPos.z;
        s.physicsBody.pos.x = boatFrame.catPos.x;
        s.physicsBody.pos.y = boatFrame.catPos.y;
        s.physicsBody.pos.z = boatFrame.catPos.z;
        s.catYaw = boatFrame.catYaw;
        isMoving = boatFrame.phase === 'boarding' || boatFrame.phase === 'arriving';

        if (boatFrame.complete) {
          const destId = s.activeVoyage.trajectory.toId;
          s.activeVoyage = null;
          s.activeIslandId = destId;
          s.physicsBody = createCatPhysicsBody(boatFrame.catPos);
          s.catPos = { ...boatFrame.catPos };
          s.cameraFocusTarget = { ...boatFrame.catPos };
          syncMeowlandDynamic();
          s.onVoyageComplete?.(destId);
        }
      } else if (hasManualInput) {
        s.scriptedCommand = null;
        s.voicePlan = null;
        s.voiceRuntime = null;
        s.voiceVerification = null;
        s.clickTarget = null;
        townEnv.setTrajectoryPath([], null);
        moveVec.x = moveX;
        moveVec.z = moveZ;
        const jumpReq = s.jumpQueued;
        s.jumpQueued = false;

        latestPhysics = stepCatPhysics(s.physicsBody, activePhysicsLayout, {
          rawDt,
          playbackRate: s.reducedMotion ? 1 : s.playbackRate,
          moveDir: moveVec,
          moveSpeed: 4.6,
          jumpRequested: jumpReq,
          otherCats: allOtherCatsPool,
          reducedMotion: false,
        });

        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;

        const desiredYaw = Math.atan2(moveX, moveZ);
        s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * (s.reducedMotion ? 1 : Math.min(1, 12 * dt));
        isMoving = true;
      } else if (s.voicePlan && s.voiceRuntime) {
        // Real Fixed-Step Physics Voice Command Controller (slides around colliders, climbs plinths, crosses portals)
        const activePlan = s.voicePlan;
        const runtime = s.voiceRuntime;
        const verif = s.voiceVerification ?? {
          passedPortalIds: new Set<string>(),
          landedSurfaceIds: new Set<string>(),
          lastStepIndex: 0,
        };
        s.voiceVerification = verif;
        s.jumpQueued = false;

        const pts: Vec3Town[] = [{ ...s.catPos }];
        activePlan.steps.forEach((st) => {
          if (st.approachPoint) pts.push(st.approachPoint);
          if (st.orbitWaypoints && st.orbitWaypoints.length > 0) {
            pts.push(...st.orbitWaypoints);
          } else if (st.exitPoint) {
            pts.push(st.waypoint, st.exitPoint);
          } else {
            pts.push(st.waypoint);
          }
        });
        townEnv.setTrajectoryPath(pts, pts[pts.length - 1] ?? null);

        let stepRes = advanceVoicePlanPhysics(s.physicsBody, activePlan, runtime, activePhysicsLayout, {
          rawDt: s.reducedMotion ? 1 / 60 : rawDt,
          playbackRate: s.reducedMotion ? 1 : s.playbackRate,
          otherCats: allOtherCatsPool,
          reducedMotion: false,
        });

        if (s.reducedMotion) {
          // Step cleanly through deterministic physics so reducedMotion respects all solid walls & portals
          let safety = 0;
          while (!stepRes.completed && safety < 420) {
            if (stepRes.events.passedThroughPortalId) {
              verif.passedPortalIds.add(stepRes.events.passedThroughPortalId);
            }
            if (stepRes.events.grounded && stepRes.events.standingOnSurfaceId) {
              verif.landedSurfaceIds.add(stepRes.events.standingOnSurfaceId);
            }
            stepRes = advanceVoicePlanPhysics(s.physicsBody, activePlan, runtime, activePhysicsLayout, {
              rawDt: 1 / 60,
              playbackRate: 1,
              otherCats: allOtherCatsPool,
              reducedMotion: false,
            });
            safety += 1;
          }
        }

        latestPhysics = stepRes.events;
        if (latestPhysics.passedThroughPortalId) {
          verif.passedPortalIds.add(latestPhysics.passedThroughPortalId);
        }
        if (latestPhysics.grounded && latestPhysics.standingOnSurfaceId) {
          verif.landedSurfaceIds.add(latestPhysics.standingOnSurfaceId);
        }

        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;

        if (stepRes.desiredYaw !== null) {
          if (s.reducedMotion) {
            s.catYaw = stepRes.desiredYaw;
          } else {
            s.catYaw += shortestAngleDiff(s.catYaw, stepRes.desiredYaw) * Math.min(1, 13 * dt);
          }
        }
        isMoving = stepRes.isMoving && !s.reducedMotion;

        if (runtime.stepIndex !== verif.lastStepIndex && activePlan.steps[runtime.stepIndex]) {
          verif.lastStepIndex = runtime.stepIndex;
          s.onVoiceStepProgress?.(runtime.stepIndex, activePlan.steps[runtime.stepIndex]);
        }

        if (stepRes.completed) {
          s.voicePlan = null;
          s.voiceRuntime = null;
          s.voiceVerification = null;
          townEnv.setTrajectoryPath([], null);
          s.onVoicePlanComplete?.(activePlan, {
            completed: true,
            stepsCompleted: activePlan.steps.length,
            passedPortalIds: Array.from(verif.passedPortalIds),
            landedSurfaceIds: Array.from(verif.landedSurfaceIds),
            finalPos: { ...s.catPos },
            grounded: s.physicsBody.grounded,
          });
        }
      } else if (s.scriptedCommand) {
        // Scripted Natural-Language Command Trajectory Playback (scaled by playbackRate)
        const cmd = s.scriptedCommand;
        s.jumpQueued = false;
        if (s.reducedMotion) {
          s.scriptedTimer = cmd.durationSec;
        } else {
          s.scriptedTimer = Math.min(cmd.durationSec, s.scriptedTimer + dt);
        }
        const tNorm = cmd.durationSec > 0 ? Math.min(1, s.scriptedTimer / cmd.durationSec) : 1;
        const pose = evaluateScriptedCommandPose(cmd, tNorm);
        const safePose = resolveCatWorldCollisions(pose.pos, activePhysicsLayout, {
          otherCats: allOtherCatsPool,
        });
        s.catPos.x = safePose.x;
        s.catPos.y = safePose.y;
        s.catPos.z = safePose.z;
        s.physicsBody.pos.x = safePose.x;
        s.physicsBody.pos.y = safePose.y;
        s.physicsBody.pos.z = safePose.z;
        s.physicsBody.velY = 0;
        const sup = resolveSupportSurface(s.physicsBody.pos, activePhysicsLayout);
        const groundedScripted = safePose.y <= sup.y + 0.05;
        s.physicsBody.grounded = groundedScripted;
        s.physicsBody.standingOnSurfaceId = groundedScripted ? sup.surfaceId : null;
        s.physicsBody.standingOnLabel = groundedScripted ? sup.surfaceLabel : null;
        latestPhysics.grounded = groundedScripted;
        latestPhysics.airborne = !groundedScripted;
        latestPhysics.standingOnSurfaceId = s.physicsBody.standingOnSurfaceId;
        latestPhysics.standingOnLabel = s.physicsBody.standingOnLabel;

        s.catYaw += shortestAngleDiff(s.catYaw, pose.yaw) * Math.min(1, 14 * dt);
        isMoving = tNorm < 0.99;

        townEnv.setTrajectoryPath(
          cmd.waypoints,
          cmd.waypoints[cmd.waypoints.length - 1]
        );

        if (pose.ballPos) {
          townEnv.setBallPosition(pose.ballPos);
          if (tNorm >= 0.99) {
            s.ballInBox = true;
          }
        }

        if (tNorm >= 1 && !s.scriptedCompleted) {
          s.scriptedCompleted = true;
          s.onCommandComplete?.(cmd);
        }
      } else if (s.clickTarget) {
        // Click-to-move resolved cleanly through fixed-step obstacle sliding
        const dx = s.clickTarget.x - s.catPos.x;
        const dz = s.clickTarget.z - s.catPos.z;
        const dist = Math.hypot(dx, dz);
        const jumpReq = s.jumpQueued;
        s.jumpQueued = false;

        if (dist < 0.16) {
          s.clickTarget = null;
          townEnv.setTrajectoryPath([], null);
          moveVec.x = 0;
          moveVec.z = 0;
          latestPhysics = stepCatPhysics(s.physicsBody, activePhysicsLayout, {
            rawDt,
            playbackRate: s.reducedMotion ? 1 : s.playbackRate,
            moveDir: moveVec,
            jumpRequested: jumpReq,
            otherCats: allOtherCatsPool,
            reducedMotion: false,
          });
        } else {
          // Reduced motion disables decorative sweeps, not world collision.
          // A pointer destination is never teleported through a wall.
          moveVec.x = dx / dist;
          moveVec.z = dz / dist;
          latestPhysics = stepCatPhysics(s.physicsBody, activePhysicsLayout, {
            rawDt,
            playbackRate: s.reducedMotion ? 1 : s.playbackRate,
            moveDir: moveVec,
            moveSpeed: 4.4,
            jumpRequested: jumpReq,
            otherCats: allOtherCatsPool,
            reducedMotion: false,
          });
          const desiredYaw = Math.atan2(dx, dz);
          s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * (s.reducedMotion ? 1 : Math.min(1, 12 * dt));
          isMoving = true;

          // Clear target if blocked against an obstacle close to target
          if (
            (latestPhysics.blockedByColliderId || latestPhysics.blockedByCatId) &&
            Math.hypot(s.physicsBody.pos.x - prevCatX, s.physicsBody.pos.z - prevCatZ) < 0.004
          ) {
            s.clickTarget = null;
            townEnv.setTrajectoryPath([], null);
          }
        }

        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;
      } else {
        // Stationary physics tick (handles gravity, jump arcs, landing, and NPC push-out)
        moveVec.x = 0;
        moveVec.z = 0;
        const jumpReq = s.jumpQueued;
        s.jumpQueued = false;

        latestPhysics = stepCatPhysics(s.physicsBody, activePhysicsLayout, {
          rawDt,
          playbackRate: s.reducedMotion ? 1 : s.playbackRate,
          moveDir: moveVec,
          jumpRequested: jumpReq,
          otherCats: allOtherCatsPool,
          reducedMotion: false,
        });
        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;
      }

      // Emit discrete physics events immediately (landing, portal traversal, NPC collision)
      if (latestPhysics.passedThroughPortalId) {
        s.lastPassedPortalId = latestPhysics.passedThroughPortalId;
      }
      if (
        latestPhysics.justLanded ||
        latestPhysics.passedThroughPortalId ||
        latestPhysics.blockedByCatId
      ) {
        s.onPhysicsEvent?.(latestPhysics);
      }

      // Park Coral Ball resting position when not mid-command
      if (
        (locationId === 'park' || locationId === 'grand-world') &&
        (!s.scriptedCommand || s.scriptedCommand.motionKind !== 'pickAndPlaceBall')
      ) {
        const localBox = spec.props.find((p) => p.id === 'box') ?? TOWN_PROPS.box;
        const localBall = spec.props.find((p) => p.id === 'ball') ?? TOWN_PROPS.ball;
        if (s.ballInBox) {
          townEnv.setBallPosition({
            x: localBox.center.x,
            y: 0.08,
            z: localBox.center.z,
          });
        } else {
          townEnv.setBallPosition({ ...localBall.center, y: 0 });
        }
      }

      // Cat & Terrain Clamping + >0.5s Failsafe Recovery Watchdog
      const isSeatedOrInBoat =
        locationId === 'grand-world' &&
        (s.boatState === 'boarding' ||
          s.boatState === 'piloting' ||
          s.boatState === 'dismounting' ||
          Boolean(s.activeVoyage) ||
          s.helmMode === 'free-sail' ||
          s.helmMode === 'paused-event');

      if (jailed) { /* server anchor must not be moved by terrain watchdog */ } else if (!isSeatedOrInBoat) {
        const terrainY = isFiniteVec3(s.catPos)
          ? sampleCurrentTerrainHeight(s.catPos.x, s.catPos.z)
          : NaN;
        const invalid = isCatStateInvalid(
          s.catPos,
          activePhysicsLayout.bounds,
          sampleCurrentTerrainHeight
        );
        if (Number.isFinite(terrainY) && !invalid) {
          const minY = terrainY + TERRAIN_CLAMP_EPSILON;
          if (s.catPos.y < minY && s.catPos.y >= minY - TERRAIN_UNDER_TOLERANCE) {
            s.catPos.y = minY;
            s.physicsBody.pos.y = minY;
            if (s.physicsBody.velY < 0) s.physicsBody.velY = 0;
          }
        }
        if (stepTerrainRecoveryWatchdog(s.watchdogRuntime, false, invalid, rawDt)) {
          const dockAnchor = getCurrentDockSafeAnchor();
          const spawnAnchor =
            locationId === 'grand-world' && s.activeIslandId !== 'lighthouse-port'
              ? getArchipelagoIslandSpec(s.activeIslandId).spawnPos
              : spec.spawn.position;
          const safeAnchor = computeNearestSafeAnchor(
            s.catPos,
            [spawnAnchor, dockAnchor],
            spawnAnchor
          );
          const safeTy = sampleCurrentTerrainHeight(safeAnchor.x, safeAnchor.z);
          if (Number.isFinite(safeTy)) {
            safeAnchor.y = Math.max(safeAnchor.y, safeTy + TERRAIN_CLAMP_EPSILON);
          }
          s.physicsBody = createCatPhysicsBody(safeAnchor);
          s.catPos = { ...safeAnchor };
          s.clickTarget = null;
          s.scriptedCommand = null;
          s.voicePlan = null;
          s.voiceRuntime = null;
          s.voiceVerification = null;
          s.jumpQueued = false;
          s.cameraFocusTarget = { ...safeAnchor };
          s.cameraResetRequested = true;
        }
      } else {
        stepTerrainRecoveryWatchdog(s.watchdogRuntime, true, false, rawDt);
        if (
          !Number.isFinite(s.catPos.x) ||
          !Number.isFinite(s.catPos.y) ||
          !Number.isFinite(s.catPos.z)
        ) {
          const fallback = getCurrentDockSafeAnchor();
          s.catPos = { ...fallback };
          s.physicsBody = createCatPhysicsBody(fallback);
          s.boatState = 'on_foot';
          s.boatHopRuntime = null;
        }
      }

      if (compassInputAllowed() && s.lostCompassState) {
        if (s.lostCompassState.phase === 'REWARD_REVEAL') {
          revealElapsed += rawDt;
          if (revealElapsed >= (s.reducedMotion ? 0.1 : 1.2)) emitCompassAction({ type: 'finish-reveal' });
        } else {
          revealElapsed = 0;
          tryCompassAction();
        }
      } else {
        revealElapsed = 0;
        lastLostCompassActionKey = null;
      }

      // Silence continuous boat engine purr whenever player is on foot or paused in event modal
      const boatEngineActive =
        locationId === 'grand-world' &&
        s.helmMode !== 'paused-event' &&
        !s.inputLocked &&
        (s.boatState === 'piloting' || s.helmMode === 'free-sail' || Boolean(s.activeVoyage));
      if (!boatEngineActive) {
        stopSpatialBoatEnginePurr();
      }

      // Track mode transitions without resetting the user's chosen orbit yaw/pitch/distance
      const desiredCamMode: 'foot' | 'boat' =
        s.boatState === 'piloting' || s.helmMode === 'free-sail' ? 'boat' : 'foot';
      if (desiredCamMode !== s.lastCameraBoatMode) {
        s.lastCameraBoatMode = desiredCamMode;
      }

      // Apply Player Cat transform + lively gait/idle/social-interaction kinematics + contact shadow
      playerCat.root.position.set(s.catPos.x, s.catPos.y, s.catPos.z);
      playerCat.root.scale.set(catHopScaleXZ, catHopScaleY, catHopScaleXZ);
      const floorSupportY = isSeatedOrInBoat
        ? s.catPos.y - 0.02
        : resolveSupportSurface(s.catPos, activePhysicsLayout).y;
      contactShadow.visible = s.boatState !== 'piloting' && s.helmMode !== 'free-sail';
      contactShadow.position.set(s.catPos.x, floorSupportY + 0.018, s.catPos.z);
      const heightAboveFloor = Math.max(0, s.catPos.y - contactShadow.position.y);
      contactShadow.scale.setScalar(Math.max(0.5, 1 - heightAboveFloor * 0.25));

      const isPinkTeacher = s.catPersona === 'pink-teacher';
      const playerSocialPose =
        !isMoving && !isSeatedOrInBoat
          ? evaluateSocialPose(s.activeSocialAnim, s.catPos, now, s.reducedMotion)
          : null;

      if (playerSocialPose?.active && playerSocialPose.partnerYaw !== null && !s.reducedMotion) {
        s.catYaw += shortestAngleDiff(s.catYaw, playerSocialPose.partnerYaw) * Math.min(1, 14 * dt);
      }
      if (s.boatState === 'piloting' || s.helmMode === 'free-sail') {
        playerCat.root.rotation.order = 'YXZ';
        playerCat.root.rotation.set(boatVisualPitch * 0.65, s.catYaw, boatVisualRoll * 0.65);
      } else {
        playerCat.root.rotation.set(0, s.catYaw, 0);
      }

      if (isMoving && !s.reducedMotion) {
        s.activeSocialAnim = null;
        const groundAtCat = locationId === 'grand-world' ? getGrandWorldTerrainHeight(s.catPos.x, s.catPos.z) : 0;
        const isCatSwimming = locationId === 'grand-world' && !isSeatedOrInBoat && groundAtCat < GRAND_WORLD_WATER_LEVEL - 0.18;
        s.walkCycle += dt * (isCatSwimming ? 7.2 : s.scriptedCommand?.verb === 'run' ? 13 : isPinkTeacher ? 10.4 : 9.5);
        playerCat.bodyPivot.position.y = isCatSwimming
          ? Math.sin(s.walkCycle * 0.75) * 0.045
          : Math.abs(Math.sin(s.walkCycle)) * (isPinkTeacher ? 0.08 : 0.065);
        playerCat.bodyPivot.rotation.x = isCatSwimming ? 0.34 : 0;
        playerCat.leftArm.rotation.x = Math.sin(s.walkCycle) * (isCatSwimming ? 0.85 : isPinkTeacher ? 0.54 : 0.45);
        playerCat.rightArm.rotation.x = -Math.sin(s.walkCycle) * (isCatSwimming ? 0.85 : isPinkTeacher ? 0.54 : 0.45);
        playerCat.tailPivot.rotation.y = Math.sin(s.walkCycle * 0.8) * (isCatSwimming ? 0.48 : 0.34);
        playerCat.headGroup.rotation.z = isPinkTeacher ? Math.sin(s.walkCycle * 0.5) * 0.055 : 0;
        playerCat.leftEar.rotation.z = 0;
        playerCat.rightEar.rotation.z = 0;
        playerCat.leftEye.scale.y = 1;
        playerCat.rightEye.scale.y = 1;
      } else if (playerSocialPose?.active) {
        playerCat.lowBatteryGroup.visible = false;
        applySocialPoseToRig(playerCat, playerSocialPose);
      } else {
        const isNap = s.scriptedCommand?.motionKind === 'sleepNap' && s.scriptedCompleted;
        const isWave = s.scriptedCommand?.motionKind === 'waveMeow' && s.scriptedCompleted;
        playerCat.lowBatteryGroup.visible = isNap;
        playerCat.bodyPivot.rotation.x = THREE.MathUtils.damp(playerCat.bodyPivot.rotation.x, 0, 10, dt);
        playerCat.leftEar.rotation.z = THREE.MathUtils.damp(playerCat.leftEar.rotation.z, 0, 10, dt);
        playerCat.rightEar.rotation.z = THREE.MathUtils.damp(playerCat.rightEar.rotation.z, 0, 10, dt);
        if (isNap) {
          const hasVeryTallHeadgear =
            playerCat.wizardHatGroup.visible || playerCat.bunnyEarsGroup.visible;
          const hasTallHeadgear =
            playerCat.hatGroup.visible ||
            playerCat.headphonesGroup.visible ||
            playerCat.starCrownGroup.visible ||
            playerCat.astroHelmetGroup.visible;
          playerCat.lowBatteryGroup.position.set(
            0,
            hasVeryTallHeadgear ? 2.34 : hasTallHeadgear ? 2.14 : 1.98,
            0
          );
          playerCat.lowBatteryGroup.lookAt(camera.position);
          playerCat.bodyPivot.position.y = -0.09;
          playerCat.headGroup.rotation.x = 0.28;
          playerCat.headGroup.rotation.z = 0;
          playerCat.leftEye.scale.y = 0.25;
          playerCat.rightEye.scale.y = 0.25;
        } else {
          const isCuriousTilt = now < s.curiousTiltUntil && !s.reducedMotion;
          playerCat.bodyPivot.position.y = s.reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.015;
          playerCat.headGroup.rotation.x = THREE.MathUtils.damp(
            playerCat.headGroup.rotation.x,
            isCuriousTilt ? -0.09 : 0,
            10,
            dt
          );
          const idleHeadRoll = isCuriousTilt
            ? 0.32
            : isPinkTeacher && !s.reducedMotion
              ? Math.sin(elapsed * 1.9) * 0.035
              : 0;
          playerCat.headGroup.rotation.z = THREE.MathUtils.damp(
            playerCat.headGroup.rotation.z,
            idleHeadRoll,
            10,
            dt
          );
          playerCat.leftEye.scale.y = !s.reducedMotion && elapsed % 4.3 > 4.14 ? 0.15 : 1;
          playerCat.rightEye.scale.y = playerCat.leftEye.scale.y;
        }

        if (isWave && !s.reducedMotion) {
          playerCat.rightArm.rotation.z = 1.05 + Math.sin(elapsed * 6.5) * 0.24;
          playerCat.rightArm.rotation.x = -0.5;
          playerCat.leftArm.rotation.z = isPinkTeacher ? -0.68 : 0;
        } else {
          playerCat.rightArm.rotation.z = THREE.MathUtils.damp(playerCat.rightArm.rotation.z, 0, 10, dt);
          playerCat.rightArm.rotation.x = THREE.MathUtils.damp(playerCat.rightArm.rotation.x, 0, 10, dt);
          playerCat.leftArm.rotation.z = THREE.MathUtils.damp(playerCat.leftArm.rotation.z, 0, 10, dt);
        }
        playerCat.leftArm.rotation.x = THREE.MathUtils.damp(playerCat.leftArm.rotation.x, 0, 10, dt);
        playerCat.tailPivot.rotation.y = s.reducedMotion ? 0.1 : Math.sin(elapsed * 2.3) * 0.22;
      }

      if (playerCat.wingsGroup.visible && !s.reducedMotion) {
        const flapFreq = isMoving || !latestPhysics.grounded ? 10.5 : 3.2;
        const flapAmp = isMoving || !latestPhysics.grounded ? 0.14 : 0.04;
        playerCat.wingsGroup.children.forEach((wing, idx) => {
          const sign = idx === 0 ? -1 : 1;
          wing.rotation.y =
            (sign === 1 ? -0.48 : Math.PI + 0.48) + sign * Math.sin(elapsed * flapFreq) * flapAmp;
        });
      }
      if (playerCat.capeGroup.visible && !s.reducedMotion) {
        playerCat.capeGroup.rotation.x =
          isMoving || !latestPhysics.grounded
            ? 0.16 + Math.sin(elapsed * 9.0) * 0.09
            : Math.sin(elapsed * 2.2) * 0.03;
      }
      if (playerCat.a2CelestialCapeGroup.visible && !s.reducedMotion) {
        playerCat.a2CelestialCapeGroup.rotation.x =
          isMoving || !latestPhysics.grounded
            ? 0.16 + Math.sin(elapsed * 9.0) * 0.09
            : Math.sin(elapsed * 2.2) * 0.03;
      }
      updateLegendaryOutfitAnimations(
        playerCat.newSetParts,
        elapsed,
        isMoving || !latestPhysics.grounded,
        s.reducedMotion
      );
      updateWave2OutfitAnimations(
        playerCat.wave2SetParts,
        elapsed,
        isMoving || !latestPhysics.grounded,
        s.reducedMotion
      );
      playerCat.updateOwnerArchitectMotion(elapsed, dt, isMoving || !latestPhysics.grounded, s.reducedMotion || s.staticSceneMode);

      townEnv.updateIdle(elapsed, s.reducedMotion);
      dynamicLayer?.update(elapsed, now, s.reducedMotion || s.staticSceneMode);

      if (locationId === 'grand-world') {
        openSeaLayer?.update(elapsed, s.openSeaState, s.reducedMotion || s.staticSceneMode, {
          x: camera.position.x,
          z: camera.position.z,
        });
        if (
          !s.activeVoyage &&
          s.boatState === 'on_foot' &&
          s.helmMode !== 'free-sail' &&
          s.helmMode !== 'paused-event'
        ) {
          const dockSpec = getArchipelagoIslandSpec(s.activeIslandId);
          const dockBob = s.reducedMotion ? 0 : Math.sin(elapsed * 1.55) * 0.045;
          const dockRoll = s.reducedMotion ? 0 : Math.sin(elapsed * 1.2) * 0.03;
          townEnv.setArchipelagoFerryPose(
            {
              x: dockSpec.boatDockPos.x,
              y: dockSpec.boatDockPos.y + dockBob,
              z: dockSpec.boatDockPos.z,
              yaw: dockSpec.boatDockYaw,
              rollRad: dockRoll,
              pitchRad: 0,
              wakeActive: false,
            },
            elapsed,
            s.reducedMotion
          );
        }

        const activeWeather =
          s.helmMode === 'free-sail' || s.helmMode === 'paused-event' || s.activeVoyage
            ? getActiveWeatherZone(s.catPos.x, s.catPos.z)
            : null;
        const moodTargetId = s.activeVoyage
          ? s.activeVoyage.trajectory.toId
          : s.activeIslandId;
        const moodSpec = getArchipelagoIslandSpec(moodTargetId);
        const lerpAlpha = s.reducedMotion ? 1 : Math.min(1, rawDt * 2.2);
        _targetSkyColor.setHex(
          activeWeather ? activeWeather.fogHex : moodSpec.lightingMood.skyHex
        );
        _targetFogColor.setHex(
          activeWeather ? activeWeather.fogHex : moodSpec.lightingMood.fogHex
        );
        _targetHemiColor.setHex(moodSpec.lightingMood.ambientHex);
        _targetSunColor.setHex(moodSpec.lightingMood.sunHex);
        if (threeScene.background instanceof THREE.Color) {
          threeScene.background.lerp(_targetSkyColor, lerpAlpha);
        }
        if (threeScene.fog instanceof THREE.Fog) {
          threeScene.fog.color.lerp(_targetFogColor, lerpAlpha);
          const targetNear = activeWeather ? activeWeather.fogNear : mood.fogNear;
          const targetFar = activeWeather ? activeWeather.fogFar : mood.fogFar;
          threeScene.fog.near = THREE.MathUtils.lerp(threeScene.fog.near, targetNear, lerpAlpha);
          threeScene.fog.far = THREE.MathUtils.lerp(threeScene.fog.far, targetFar, lerpAlpha);
        }
        hemiLight.color.lerp(_targetHemiColor, lerpAlpha);
        sunLight.color.lerp(_targetSunColor, lerpAlpha);

        sunLight.target.position.set(s.catPos.x, s.catPos.y, s.catPos.z);
        sunLight.position.set(
          s.catPos.x + mood.sunPosition[0],
          s.catPos.y + mood.sunPosition[1],
          s.catPos.z + mood.sunPosition[2]
        );
        sunLight.target.updateMatrixWorld();
      }

      // Free-Orbit Camera Follow (matches cat camera rig on both foot and boat):
      // - Preserves persistent user yaw/pitch/distance across boat turns, stops, and wave bobbing.
      // - Only explicit cameraResetRequested restores default spec.cameraOffset.
      // - Boat follow uses a calm waterline anchor (y=0.35) so waves never induce camera nausea.
      const isBoatCameraMode =
        locationId === 'grand-world' &&
        (s.boatState === 'piloting' ||
          s.helmMode === 'free-sail' ||
          s.helmMode === 'paused-event' ||
          Boolean(s.activeVoyage));
      const followTargetX = isBoatCameraMode ? s.freeSailBody.x : s.catPos.x;
      const followTargetY = isBoatCameraMode ? 0.35 : floorSupportY;
      const followTargetZ = isBoatCameraMode ? s.freeSailBody.z : s.catPos.z;

      if (s.cameraResetRequested || s.cameraFocusTarget) {
        const focus = s.cameraFocusTarget ?? (isBoatCameraMode
          ? { x: s.freeSailBody.x, y: 0.35, z: s.freeSailBody.z }
          : s.catPos);
        const desiredTargetX = focus.x + spec.cameraTargetOffset.x * 0.3;
        const desiredTargetY = focus.y + 0.85;
        const desiredTargetZ = focus.z - 0.5;
        // Preserve user's current orbit offset for focus moves; only reset button restores spec.cameraOffset
        const curOffX = camera.position.x - controls.target.x;
        const curOffY = camera.position.y - controls.target.y;
        const curOffZ = camera.position.z - controls.target.z;
        const desiredCamX = s.cameraResetRequested
          ? focus.x + spec.cameraOffset.x
          : desiredTargetX + curOffX;
        const desiredCamY = s.cameraResetRequested
          ? focus.y + spec.cameraOffset.y
          : desiredTargetY + curOffY;
        const desiredCamZ = s.cameraResetRequested
          ? focus.z + spec.cameraOffset.z
          : desiredTargetZ + curOffZ;
        camAnchorX = focus.x;
        camAnchorY = focus.y;
        camAnchorZ = focus.z;

        if (s.reducedMotion) {
          controls.target.set(desiredTargetX, desiredTargetY, desiredTargetZ);
          camera.position.set(desiredCamX, desiredCamY, desiredCamZ);
          s.cameraResetRequested = false;
          s.cameraFocusTarget = null;
        } else {
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetX, 7, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetY, 7, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetZ, 7, rawDt);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamX, 7, rawDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamY, 7, rawDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 7, rawDt);
          if (Math.hypot(camera.position.x - desiredCamX, camera.position.z - desiredCamZ) < 0.08) {
            s.cameraResetRequested = false;
            s.cameraFocusTarget = null;
          }
        }
      } else {
        const prevAnchorX = camAnchorX;
        const prevAnchorY = camAnchorY;
        const prevAnchorZ = camAnchorZ;
        const followLambdaXZ = isBoatCameraMode ? 7.5 : 18;
        const followLambdaY = isBoatCameraMode ? 6 : 8;
        const nextAnchorX = s.reducedMotion
          ? followTargetX
          : THREE.MathUtils.damp(camAnchorX, followTargetX, followLambdaXZ, rawDt);
        const nextAnchorY = s.reducedMotion
          ? followTargetY
          : THREE.MathUtils.damp(camAnchorY, followTargetY, followLambdaY, rawDt);
        const nextAnchorZ = s.reducedMotion
          ? followTargetZ
          : THREE.MathUtils.damp(camAnchorZ, followTargetZ, followLambdaXZ, rawDt);
        camAnchorX = nextAnchorX;
        camAnchorY = nextAnchorY;
        camAnchorZ = nextAnchorZ;
        const dX = nextAnchorX - prevAnchorX;
        const dY = nextAnchorY - prevAnchorY;
        const dZ = nextAnchorZ - prevAnchorZ;
        if (Math.abs(dX) > 0.0001 || Math.abs(dY) > 0.0001 || Math.abs(dZ) > 0.0001) {
          controls.target.x += dX;
          controls.target.y += dY;
          controls.target.z += dZ;
          camera.position.x += dX;
          camera.position.y += dY;
          camera.position.z += dZ;
        }
      }

      // Throttled HUD + callback telemetry (<= 8Hz) & proximity NPC greeting / pickup / cat interact
      if (now - s.lastSampleMs >= 130) {
        s.lastSampleMs = now;
        const nowWallMs = Date.now();

        if (!jailed && dynamicLayer && s.onCollectPickup) {
          dynamicLayer.syncPickupCooldowns(s.pickupCooldownUntil ?? {}, nowWallMs);
          for (const node of MEOWLAND_WORLD_PICKUPS) {
            const readyAt = s.pickupCooldownUntil?.[node.id] ?? 0;
            if (nowWallMs >= readyAt) {
              const dPick = Math.hypot(s.catPos.x - node.pos.x, s.catPos.z - node.pos.z);
              if (dPick <= 1.32) {
                s.onCollectPickup(node.id);
                break;
              }
            }
          }
        }

        if (dynamicLayer && locationId === 'grand-world') {
          dynamicLayer.syncScavengerTrinkets(s.foundTrinketIds ?? [], s.highlightTrinketId ?? null);
          dynamicLayer.syncChests(s.openedChestIds ?? []);
          dynamicLayer.syncTrials(s.completedTrialIds ?? []);
          townEnv.setCompletedTrials(s.completedTrialIds ?? []);
          if (!jailed && s.onCollectTrinket) {
            const nearTrinket = findNearestUnfoundTrinket(
              s.catPos,
              s.foundTrinketIds ?? [],
              1.48
            );
            if (nearTrinket) {
              s.onCollectTrinket(nearTrinket.id);
            }
          }
          if (!jailed && s.onOpenChest && !s.activeVoyage && s.activeIslandId === 'lighthouse-port') {
            const openedSet = new Set(s.openedChestIds ?? []);
            for (const chest of MEOWLAND_CHEST_SPAWNS) {
              if (openedSet.has(chest.id)) continue;
              const lastAttempt = s.recentTriggeredChestAt.get(chest.id) ?? 0;
              if (now - lastAttempt < 1200) continue;
              const dChest = Math.hypot(s.catPos.x - chest.pos.x, s.catPos.z - chest.pos.z);
              if (dChest <= 1.65) {
                s.recentTriggeredChestAt.set(chest.id, now);
                dynamicLayer.triggerChestOpenAnimation(chest.id, now);
                dynamicLayer.spawnCelebrationBurst(chest.pos, now);
                playSpatialChestOpenChime(
                  s.soundEnabled,
                  chest.kind === 'rare' ? 'rare' : 'common',
                  sampleSpatialAt(chest.pos.x, chest.pos.y + 0.5, chest.pos.z, 6, 46)
                );
                s.onOpenChest(chest.id);
                break;
              }
            }
          }
        }

        const npcTargets: InteractableCatTarget[] = [
          ...npcSlots.map((slot, idx) => ({
            id: `npc:${slot.hs.id}:${idx}`,
            name:
              slot.hs.npcName ??
              (slot.hs.npcVariant === 'companionA' ? 'Ginger Buddy' : 'Mochi Cat'),
            kind: 'npc' as const,
            pos: {
              x: slot.rig.root.position.x,
              y: slot.rig.root.position.y,
              z: slot.rig.root.position.z,
            },
            hotspotId: slot.hs.id,
          })),
          ...islandNpcSlots.map((slot, idx) => ({
            id: `npc:${slot.hs.id}:${idx}`,
            name: slot.hs.npcName ?? 'Island Cat',
            kind: 'npc' as const,
            pos: {
              x: slot.rig.root.position.x,
              y: slot.rig.root.position.y,
              z: slot.rig.root.position.z,
            },
            hotspotId: slot.hs.id,
          })),
        ];
        const friendTargets: InteractableCatTarget[] = [];
        for (const rSlot of remoteSlots.values()) {
          friendTargets.push({
            id: rSlot.playerId,
            name: rSlot.nickname,
            kind: 'friend',
            pos: { ...rSlot.currentPos },
          });
        }
        const nearInteract = findNearestInteractableCat(s.catPos, npcTargets, friendTargets, 2.75);
        const nearTarget = jailed?null:nearInteract?.target ?? null;
        s.currentNearInteractTarget = nearTarget;
        const nearTargetId = nearTarget?.id ?? null;
        if (nearTargetId !== s.lastNearInteractTargetId) {
          s.lastNearInteractTargetId = nearTargetId;
          s.onInteractTargetChange?.(nearTarget);
        }

        let greetedNpc = false;
        for (const slot of npcSlots) {
          const dNpc = Math.hypot(
            s.catPos.x - slot.rig.root.position.x,
            s.catPos.z - slot.rig.root.position.z
          );
          if (dNpc < 1.68 && now >= slot.greetCooldownUntil) {
            slot.greetCooldownUntil = now + 7500;
            slot.waveUntil = now + 1800;
            s.onNpcInteract?.(slot.hs);
            greetedNpc = true;
            break;
          }
        }
        if (!greetedNpc) {
          for (const slot of islandNpcSlots) {
            const dNpc = Math.hypot(
              s.catPos.x - slot.rig.root.position.x,
              s.catPos.z - slot.rig.root.position.z
            );
            if (dNpc < 1.68 && now >= slot.greetCooldownUntil) {
              slot.greetCooldownUntil = now + 7500;
              slot.waveUntil = now + 1800;
              s.onNpcInteract?.(slot.hs);
              break;
            }
          }
        }
        // Boat proximity boarding / exit prompt
        let nextBoatPrompt: 'board' | 'exit' | null = null;
        if (locationId === 'grand-world' && !s.activeVoyage && !s.inputLocked && s.helmMode !== 'paused-event') {
          if (s.boatState === 'piloting' || s.helmMode === 'free-sail') {
            nextBoatPrompt = 'exit';
          } else if (s.boatState === 'on_foot' && s.helmMode === 'land') {
            const dockSpec = getArchipelagoIslandSpec(s.activeIslandId);
            const distToBoat = Math.hypot(
              s.catPos.x - dockSpec.boatDockPos.x,
              s.catPos.z - dockSpec.boatDockPos.z
            );
            if (distToBoat <= BOAT_BOARDING_RADIUS) {
              nextBoatPrompt = 'board';
            }
          }
        }
        if (nextBoatPrompt !== s.lastBoatPrompt) {
          s.lastBoatPrompt = nextBoatPrompt;
          setBoatPrompt(nextBoatPrompt);
        }

        const nearHs = findNearestLocationHotspot(s.catPos, locationId, 2.2)?.hotspot.id ?? null;
        if (nearHs !== s.lastSampleHotspot) {
          s.lastSampleHotspot = nearHs;
          setHudNearHotspot(nearHs);
        }
        setHudCoords({
          x: Number(s.catPos.x.toFixed(2)),
          y: Number(s.catPos.y.toFixed(2)),
          z: Number(s.catPos.z.toFixed(2)),
        });
        setHudPhysics({
          grounded: latestPhysics.grounded,
          surfaceId: latestPhysics.standingOnSurfaceId,
          surfaceLabel: latestPhysics.standingOnLabel,
          portalId: s.lastPassedPortalId,
        });
        s.onSampleState?.({
          pos: { ...s.catPos },
          yaw: s.catYaw,
          locationId,
          nearbyHotspotId: nearHs,
          physics: latestPhysics,
          companionPositions: [
            ...npcColliderPool.map((npc) => ({
              x: npc.x,
              y: npc.y,
              z: npc.z,
            })),
            ...islandNpcColliderPool.map((npc) => ({
              x: npc.x,
              y: npc.y,
              z: npc.z,
            })),
          ],
        });
      }

      // Animate remote friend cats + gather beacon + multiplayer move sync
      const friendLerpAlpha = s.reducedMotion ? 1 : Math.min(1, dt * 11);
      for (const rSlot of remoteSlots.values()) {
        const dx = rSlot.targetPos.x - rSlot.currentPos.x;
        const dz = rSlot.targetPos.z - rSlot.currentPos.z;
        const movingRemote = Math.hypot(dx, dz) > 0.04;
        rSlot.currentPos.x += dx * friendLerpAlpha;
        rSlot.currentPos.y += (rSlot.targetPos.y - rSlot.currentPos.y) * friendLerpAlpha;
        rSlot.currentPos.z += dz * friendLerpAlpha;
        if (movingRemote) {
          rSlot.walkPhase += dt * 10.5;
        }
        const rSocialPose = !movingRemote
          ? evaluateSocialPose(rSlot.activeSocialAnim, rSlot.currentPos, now, s.reducedMotion)
          : null;
        const desiredRemoteYaw =
          rSocialPose?.active && rSocialPose.partnerYaw !== null
            ? rSocialPose.partnerYaw
            : rSlot.targetYaw;
        rSlot.currentYaw += shortestAngleDiff(rSlot.currentYaw, desiredRemoteYaw) * friendLerpAlpha;
        rSlot.rig.root.position.set(rSlot.currentPos.x, rSlot.currentPos.y, rSlot.currentPos.z);
        rSlot.rig.root.rotation.y = rSlot.currentYaw;
        const rFloorY = resolveSupportSurface(rSlot.currentPos, activePhysicsLayout).y;
        rSlot.shadow.position.set(rSlot.currentPos.x, rFloorY + 0.018, rSlot.currentPos.z);
        if (rSocialPose?.active) {
          applySocialPoseToRig(rSlot.rig, rSocialPose);
        } else {
          rSlot.rig.bodyPivot.rotation.x = 0;
          rSlot.rig.leftEye.scale.y = 1;
          rSlot.rig.rightEye.scale.y = 1;
          rSlot.rig.leftEar.rotation.z = 0;
          rSlot.rig.rightEar.rotation.z = 0;
          const effectiveAction =
            movingRemote
              ? 'walk'
              : now < rSlot.socialWaveUntil
                ? 'wave'
                : rSlot.action;
          applyFriendRigPose(
            rSlot.rig,
            effectiveAction,
            rSlot.walkPhase,
            elapsed,
            rSlot.persona === 'pink-teacher'
          );
        }
      }

      for(const rSlot of remoteSlots.values())rSlot.rig.updateOwnerArchitectMotion(elapsed,dt,rSlot.action==='walk',s.reducedMotion||s.staticSceneMode);

      const currentMpAction: MultiplayerActionState = !latestPhysics.grounded
        ? 'jump'
        : isMoving
          ? 'walk'
          : 'idle';
      const movedSinceEmit = Math.hypot(
        s.catPos.x - s.lastEmittedPos.x,
        s.catPos.z - s.lastEmittedPos.z
      );
      if (
        !jailed && s.onEmitMultiplayerMove &&
        ((now - s.lastMoveEmitMs >= 60 &&
          (movedSinceEmit > 0.04 ||
            Math.abs(s.catPos.y - s.lastEmittedPos.y) > 0.05 ||
            currentMpAction !== s.lastEmittedAction)) ||
          (currentMpAction === 'idle' && s.lastEmittedAction !== 'idle'))
      ) {
        s.lastMoveEmitMs = now;
        s.lastEmittedPos = { ...s.catPos };
        s.lastEmittedAction = currentMpAction;
        s.onEmitMultiplayerMove({ ...s.catPos }, s.catYaw, currentMpAction);
      }

      if (!jailed && s.gatherSpot && s.gatherSpot.locationId === locationId) {
        const beaconY =
          locationId === 'grand-world'
            ? s.activeIslandId !== 'lighthouse-port'
              ? getArchipelagoIslandTerrainHeight(
                  s.activeIslandId,
                  s.gatherSpot.targetPos.x,
                  s.gatherSpot.targetPos.z
                )
              : getGrandWorldTerrainHeight(s.gatherSpot.targetPos.x, s.gatherSpot.targetPos.z)
            : s.gatherSpot.targetPos.y ?? 0;
        beaconGroup.visible = true;
        beaconGroup.position.set(s.gatherSpot.targetPos.x, beaconY, s.gatherSpot.targetPos.z);
        const pulse = s.reducedMotion ? 1 : 1 + Math.sin(elapsed * 4.2) * 0.08;
        beaconRing.scale.setScalar(pulse);
        const isClueBeacon = s.gatherSpot.id.startsWith('clue-');
        beaconRingMat.color.setHex(
          s.gatherArrived ? 0xf59e0b : isClueBeacon ? 0x8b5cf6 : 0x10b981
        );
        beaconCoreMat.color.setHex(
          s.gatherArrived ? 0xfbbf24 : isClueBeacon ? 0xa78bfa : 0x34d399
        );
        if (
          !s.gatherArrived &&
          now - s.lastGatherEmitMs >= 260 &&
          isPlayerWithinGatherRadius(s.catPos, s.gatherSpot.targetPos, s.gatherSpot.radius)
        ) {
          s.lastGatherEmitMs = now;
          s.onReachGatherSpot?.({ ...s.catPos });
        }
      } else {
        beaconGroup.visible = false;
      }

      controls.enabled = !s.inputLocked && s.helmMode !== 'paused-event';
      controls.enableDamping = !isSoftwareGl && !s.reducedMotion;
      controls.update();

      // Prevent camera from clipping underwater, underground, or inverting
      if (
        Number.isFinite(camera.position.x) &&
        Number.isFinite(camera.position.y) &&
        Number.isFinite(camera.position.z)
      ) {
        const camGroundY = sampleCurrentTerrainHeight(camera.position.x, camera.position.z);
        const minCamY = Math.max(0.55, Number.isFinite(camGroundY) ? camGroundY + 0.58 : 0.55);
        if (camera.position.y < minCamY) {
          camera.position.y = minCamY;
        }
      }
      jailCages.sync(s.remotePlayers,s.selfModeration,Date.now(),now,s.reducedMotion);
      renderer.render(threeScene, camera);

      if (remoteSlots.size > 0) {
        const viewW = container?.clientWidth || width;
        const viewH = container?.clientHeight || height;
        for (const rSlot of remoteSlots.values()) {
          const el = friendOverlayRefs.current.get(rSlot.playerId);
          if (!el) continue;
          _projVec.set(rSlot.currentPos.x, rSlot.currentPos.y + 1.56, rSlot.currentPos.z);
          _projVec.project(camera);
          if (_projVec.z > 1 || _projVec.z < -1) {
            el.style.opacity = '0';
            continue;
          }
          const px = (_projVec.x * 0.5 + 0.5) * viewW;
          const py = (-_projVec.y * 0.5 + 0.5) * viewH;
          if (px < -40 || px > viewW + 40 || py < -30 || py > viewH + 30) {
            el.style.opacity = '0';
            continue;
          }
          el.style.opacity = '1';
          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }

      if (!contextLost && !pausedForHidden && !pausedForOffscreen && !stateRef.current.staticSceneMode) {
        cancelPending = scheduleWebGLFrame(
          renderer,
          isSoftwareGl,
          () => disposed || contextLost || pausedForHidden || pausedForOffscreen || stateRef.current.staticSceneMode,
          tick,
          80
        );
      }
    }

    function refreshRenderMode() {
      cancelPending?.();
      cancelPending = null;
      if (disposed || contextLost || pausedForHidden || pausedForOffscreen ||
          stateRef.current.staticSceneMode) {
        stateRef.current.keys.clear();
        stateRef.current.jumpQueued = false;
        stateRef.current.physicsBody.jumpBuffered = false;
        stopSpatialBoatEnginePurr();
        if (!disposed && !contextLost && !pausedForHidden && !pausedForOffscreen) {
          renderer.render(threeScene, camera);
        }
        return;
      }
      // Restart precisely one chain; discard time spent paused.
      lastTime = performance.now();
      tick();
    }
    stateRef.current.refreshRenderModeNow = refreshRenderMode;
    const onVisibilityChange = () => {
      const hidden = typeof document !== 'undefined' && document.hidden;
      if (hidden === pausedForHidden) return;
      pausedForHidden = hidden;
      refreshRenderMode();
    };
    const intersectionObserver = typeof IntersectionObserver === 'undefined' ? null :
      new IntersectionObserver(([entry]) => {
        if (!entry) return;
        const offscreen = !entry.isIntersecting;
        if (offscreen === pausedForOffscreen) return;
        pausedForOffscreen = offscreen;
        refreshRenderMode();
      });
    intersectionObserver?.observe(container);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    tick();

    return () => {
      disposed = true;
      stateRef.current.syncAppearanceNow = null;
      stateRef.current.syncRemotePlayersNow = null;
      stateRef.current.syncMeowlandDynamicNow = null;
      stateRef.current.refreshRenderModeNow = null;
      stateRef.current.triggerBoatToggleNow = null;
      stopSpatialBoatEnginePurr();
      intersectionObserver?.disconnect();
      cancelPending?.();
      cancelPending = null;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      contactShadowGeo.dispose();
      beaconRingGeo.dispose();
      beaconRingMat.dispose();
      beaconCoreGeo.dispose();
      beaconCoreMat.dispose();
      for (const rSlot of remoteSlots.values()) {
        rSlot.heldAttachment.dispose();
        rSlot.rig.dispose();
      }
      remoteSlots.clear();
      jailCages.dispose();
      playerHeldItem.dispose();
      playerCat.dispose();
      npcSlots.forEach((n) => {
        n.modularOutfit?.detach();
        n.rig.dispose();
      });
      islandNpcSlots.forEach((n) => {
        n.modularOutfit?.detach();
        n.rig.dispose();
      });
      islandNpcSlots.length = 0;
      npcOutfitPool.dispose();
      dynamicLayer?.dispose();
      openSeaLayer?.dispose();
      townEnv.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [locationId, rendererAttempt]);

  const isDarkAtmosphere = locSpec.atmosphere !== 'day';

  return (
    <div
      data-testid="cat-town-stage"
      data-location={locationId}
      data-archipelago-island={activeIslandId}
      data-landmark={locationId}
      data-player-coords={`${hudCoords.x.toFixed(2)},${hudCoords.y.toFixed(2)},${hudCoords.z.toFixed(2)}`}
      data-active-hotspot={activeHotspotId ?? hudNearHotspot ?? 'none'}
      data-persona={catPersona}
      data-grounded={hudPhysics.grounded ? 'true' : 'false'}
      data-surface={hudPhysics.surfaceId ?? 'ground'}
      data-portal-passed={hudPhysics.portalId ?? 'none'}
      className={`relative w-full h-full overflow-hidden ${
        isFullscreen ? 'rounded-none border-0' : 'rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)]'
      } ${isDarkAtmosphere ? 'bg-slate-950' : 'bg-[#eef5f1] dark:bg-[var(--stage-backdrop)]'} ${className}`}
    >
      {/* Preserve the lost canvas for the browser's context-restored event. */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" aria-hidden={webglFallback} />
      {webglFallback && (
        <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center gap-3 p-8 text-center bg-[var(--surface-canvas)]" role="status">
          <Cat className="w-10 h-10 text-emerald-600" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
            {t('stage.worldFallbackTitle', { world: locSpec.title })}
          </p>
          <p className="max-w-sm text-sm text-slate-600 dark:text-[var(--text-muted)]">
            {t('stage.worldFallbackBody')}
          </p>
          <button type="button" onClick={retryRenderer} className="min-h-11 px-4 rounded-xl border border-emerald-500 font-semibold text-emerald-700 dark:text-emerald-300">{t('stage.retry3d')}</button>
        </div>
      )}

      {/* Projected 2D Friend Cat Nametags & Chat Bubbles */}
      {remotePlayers.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
          {remotePlayers.map((rp) => {
            const bubble = chatBubblesByPlayer[rp.playerId];
            const showBubble = bubble && bubble.expiresAt > Date.now();
            return (
              <div
                key={rp.playerId}
                ref={(el) => {
                  if (el) {
                    friendOverlayRefs.current.set(rp.playerId, el);
                  } else {
                    friendOverlayRefs.current.delete(rp.playerId);
                  }
                }}
                style={{ opacity: 0, left: 0, top: 0 }}
                className="absolute will-change-transform flex flex-col items-center gap-1"
              >
                {showBubble && (
                  <div className="max-w-[180px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-emerald-200 dark:border-emerald-800/70 shadow-sm px-2.5 py-1 text-[11px] font-medium text-slate-900 dark:text-[var(--text-primary)] leading-snug text-center break-words">
                    {bubble.text}
                  </div>
                )}
                <div
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold shadow-xs border whitespace-nowrap ${
                    rp.catPersona === 'pink-teacher'
                      ? 'bg-pink-50 dark:bg-[#2a1925] text-pink-900 dark:text-pink-200 border-pink-300 dark:border-pink-500/45'
                      : 'bg-white/95 dark:bg-[var(--stage-control-bg)] text-slate-900 dark:text-[var(--text-primary)] border-slate-200 dark:border-[var(--border-hairline)]'
                  }`}
                >
                  {rp.nickname}<VerifiedAdminBadge player={rp}/>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Compact Top-Left Location & Physics Readout (hidden in fullscreen or active open-sea sailing so HUD stays single-source) */}
      {!isFullscreen && helmMode === 'land' && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-164px)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--stage-control-bg)] px-2.5 sm:px-3 py-1.5 shadow-xs flex items-center gap-2 text-xs">
          <span className="font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">{locSpec.shortName}</span>
          <span className="text-slate-300 hidden lg:inline" aria-hidden="true">·</span>
          <span className="hidden lg:inline font-mono text-[11px] text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
            ({hudCoords.x.toFixed(1)}, {hudCoords.y.toFixed(1)}, {hudCoords.z.toFixed(1)})
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
            {!hudPhysics.grounded
              ? 'Airborne'
              : hudPhysics.surfaceLabel
                ? `On ${hudPhysics.surfaceLabel}`
                : 'Grounded'}
          </span>
        </div>
      )}

      {/* Compact Top-Right Camera, Full Screen & Exit Controls (≤ 4 icons on lg+, ≤ 2 on <lg via Menu popover) */}
      <div
        ref={camMenuRef}
        className="absolute top-3 right-3 z-20 flex items-center gap-1.5"
      >
        <div
          className={
            camMenuOpen
              ? 'absolute top-[calc(100%+6px)] right-0 z-30 flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--stage-control-bg)] p-1.5 shadow-lg lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
              : 'hidden lg:flex lg:items-center lg:gap-1.5'
          }
        >
          <button
            type="button"
            data-testid="town-recenter-cat"
            onClick={() => {
              stateRef.current.cameraResetRequested = true;
              setCamMenuOpen(false);
            }}
            title="Center Cat"
            aria-label="Center Cat"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center shadow-xs transition-colors"
          >
            <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </button>
          <button
            type="button"
            data-testid="town-reset-spawn"
            onClick={() => {
              stateRef.current.scriptedCommand = null;
              stateRef.current.voicePlan = null;
              stateRef.current.voiceRuntime = null;
              stateRef.current.voiceVerification = null;
              stateRef.current.clickTarget = null;
              stateRef.current.jumpQueued = false;
              const resetSpawn =
                locationId === 'grand-world' && stateRef.current.activeIslandId !== 'lighthouse-port'
                  ? getArchipelagoIslandSpec(stateRef.current.activeIslandId).spawnPos
                  : locSpec.spawn.position;
              stateRef.current.physicsBody = createCatPhysicsBody(resetSpawn);
              stateRef.current.catPos = { ...resetSpawn };
              stateRef.current.catYaw =
                locationId === 'grand-world' && stateRef.current.activeIslandId !== 'lighthouse-port'
                  ? 0
                  : locSpec.spawn.yaw;
              stateRef.current.ballInBox = false;
              stateRef.current.lastPassedPortalId = null;
              stateRef.current.cameraFocusTarget = { ...resetSpawn };
              setCamMenuOpen(false);
            }}
            title="Reset cat & view"
            aria-label="Reset cat and view"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] flex items-center justify-center shadow-xs transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              data-testid="town-fullscreen-btn"
              onClick={() => {
                setCamMenuOpen(false);
                onToggleFullscreen();
              }}
              aria-label={isFullscreen ? 'Minimize to windowed view' : 'Full Screen'}
              title={isFullscreen ? 'Minimize to windowed view' : 'Full Screen'}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] flex items-center justify-center shadow-xs transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>

        <button
          type="button"
          data-testid="town-cam-menu-toggle"
          onClick={() => setCamMenuOpen((v) => !v)}
          aria-expanded={camMenuOpen}
          aria-label="Camera controls"
          title="Camera controls"
          className={`lg:hidden min-w-[40px] min-h-[40px] rounded-xl border inline-flex items-center justify-center shadow-xs transition-colors ${
            camMenuOpen
              ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
              : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white'
          }`}
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {isFullscreen && onExitWorld && (
          <button
            type="button"
            data-testid="town-exit-fullscreen-btn"
            onClick={onExitWorld}
            aria-label={t('common.exit')}
            title={t('common.exit')}
            className="min-h-[40px] px-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-[#6ED3A7] text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 shadow-xs transition-colors"
          >
            <X className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t('common.exit')}</span>
          </button>
        )}
      </div>

      {/* Proximity Boat Boarding / Exit Prompt */}
      {locationId === 'grand-world' && boatPrompt && !inputLocked && helmMode !== 'paused-event' && (
        <button
          type="button"
          data-testid="town-boat-prompt"
          onClick={() => stateRef.current.triggerBoatToggleNow?.()}
          className={`absolute ${isFullscreen ? 'bottom-[calc(var(--hud-dock-h,96px)+12px)]' : 'bottom-14'} left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 rounded-xl border border-emerald-300 dark:border-emerald-500/50 bg-white/95 dark:bg-[var(--stage-control-bg)] px-3.5 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 shadow-md hover:bg-emerald-50 dark:hover:bg-emerald-950/60 whitespace-nowrap shrink-0 transition-colors`}
        >
          {boatPrompt === 'board' ? (
            <>
              <Anchor className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Press E to board</span>
            </>
          ) : (
            <>
              <Footprints className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Press E to exit</span>
            </>
          )}
        </button>
      )}

      {/* Bottom Controls Hint (hidden in fullscreen and active sailing so bottom dock has zero overlap) */}
      {!isFullscreen && helmMode === 'land' && (
        <div className="pointer-events-none hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-10 rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-[var(--text-muted)] shadow-xs whitespace-nowrap">
          WASD / Arrow keys to move · Space to jump · E near boat · Click ground to walk
        </div>
      )}
    </div>
  );
};
