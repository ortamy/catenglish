import { createEatFishSample, createEatFishPoseRenderer, sampleEatFishDoubleTake, isFirstLessonFishDoubleTake } from './eatFishDoubleTake';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../context/I18nContext';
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
  advanceFixedTimestep,
  createFixedTimestepState,
  resetFixedTimestepAccumulator,
  setFixedTimestepScale,
} from './fixedTimestep';
import { Cat, Crosshair, Gauge, Maximize2, Minimize2, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  computeSlowMoTelemetry,
  getSlowMoBoundaryMeta,
  SlowMoPhysicsTelemetry,
  SlowMoPlaybackRate,
  SlowMoSpeedPreset,
} from '../engine/slowMoPhysicsEngine';
import {
  buildWordAssemblyPlan,
  evaluateWordAssemblyTimeline,
  WordAssemblyBlockInput,
  WordAssemblyDeliveryStyle,
  WordAssemblyFramePose,
  WordAssemblyMode,
  WordAssemblyPlan,
} from '../engine/wordAssemblyEngine';
import { CatDecorId, CatItemRarity, CatOutfitId, CatPersonaId, CatToyId, SceneSpec } from '../types/learning';
import { CAT_OUTFIT_CATALOG, RARITY_META } from '../engine/catOutfitShopEngine';
import { computeTiredPosture, shouldShowLowBatteryIndicator } from './catEnergyState';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { buildDioramaProps } from './dioramaProps';
import { updateLegendaryOutfitAnimations } from './newOutfitSetsParts';
import { updateWave2OutfitAnimations } from './wave2OutfitSetsParts';
import { formatSceneStageLabel } from './sceneLabels';
import {
  ActionEndpoints,
  resolveCompanionPoses,
  resolveStageMotion,
  StagePhysicsOverride,
} from './sceneMotion';
import { buildShopPropsStage } from './shopPropsStage';
import { createWordAssemblyStage } from './wordAssemblyStage';

export type { StagePhysicsOverride };

export interface StageWordAssemblyConfig {
  seed: string;
  mode: WordAssemblyMode;
  blocks: WordAssemblyBlockInput[];
  collectedIds: string[];
  deliveryStyle?: WordAssemblyDeliveryStyle;
  slotCount?: number;
  fullSequenceNonce?: number;
  onSelectBlock?: (blockId: string) => void;
  onAssembleAll?: () => void;
  onReset?: () => void;
}

export interface StageThinkingBubbleConfig {
  active: boolean;
  speaker: 'primary' | 'companion';
  label?: string;
}

export type StageCameraAngle = 'front' | 'back' | 'left' | 'right' | 'wide' | 'closeup';
export type StageReactionType =
  | 'happy'
  | 'oops'
  | 'pet'
  | 'gasp'
  | 'investigate'
  | 'celebrate'
  | 'thinking'
  | 'tryon'
  | 'stretch'
  | 'sleepy'
  | 'dance';

interface CatStageProps {
  scene: SceneSpec;
  professorAccessories?: boolean;
  catPersona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  ownerAuraId?:import("../types/cryptoStore").CryptoItemId|null;
  activeToyId?: CatToyId | null;
  equippedDecorIds?: CatDecorId[];
  reactionNonce?: number;
  reactionType?: StageReactionType;
  replayNonce?: number;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  preferStatic3DFrame?: boolean;
  deferUntilViewport?: boolean;
  hideActionLabel?: boolean;
  hideTopLabel?: boolean;
  hideBottomCaption?: boolean;
  hideSlowMo?: boolean;
  playbackRate?: SlowMoPlaybackRate;
  slowMoActive?: boolean;
  physicsOverride?: StagePhysicsOverride;
  wordAssembly?: StageWordAssemblyConfig;
  showVoiceControl?: boolean;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
  onMeow?: () => void;
  thinkingBubble?: StageThinkingBubbleConfig | null;
  onTelemetrySample?: (telemetry: SlowMoPhysicsTelemetry) => void;
  onToggleSlowMo?: () => void;
  onChangePlaybackRate?: (rate: SlowMoPlaybackRate) => void;
  onReplay?: () => void;
  onCatTap?: () => void;
  onPropTap?: (propId: string) => void;
  cameraAngle?: StageCameraAngle;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  fullscreenTestId?: string;
  frameless?: boolean;
  fallbackImageSrc?: string;
  groundedInitialFrame?: boolean;
  hideStatusDecor?: boolean;
  staticPreviewProgress?: number;
  className?: string;
}

const _pointer = new THREE.Vector2();
const _targetCatPos = new THREE.Vector3();
const _velPrevPos = new THREE.Vector3();
const _velNextPos = new THREE.Vector3();
const _velDelta = new THREE.Vector3();
const _velDir = new THREE.Vector3();
const _arrowUp = new THREE.Vector3(0, 1, 0);
const _arrowQuat = new THREE.Quaternion();
const _trailSamplePos = new THREE.Vector3();
const _trailStartPos = new THREE.Vector3();
const _trailMidPos = new THREE.Vector3();
const _trailEndPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _desiredOffset = new THREE.Vector3();
const _thinkingWorldPos = new THREE.Vector3();
const _trailDummy = new THREE.Object3D();
const TRAIL_BEAD_COUNT = 16;

function computeDesiredCamPos(
  motion: ReturnType<typeof resolveStageMotion>,
  cameraAngle: StageCameraAngle | undefined,
  out: THREE.Vector3
): THREE.Vector3 {
  if (!cameraAngle || cameraAngle === 'front') {
    return out.copy(motion.camPos);
  }
  const rawDx = motion.camPos.x - motion.camTarget.x;
  const rawDz = motion.camPos.z - motion.camTarget.z;
  const rawDy = motion.camPos.y - motion.camTarget.y;

  if (cameraAngle === 'back') {
    const dx = rawDx * 1.24;
    const dz = rawDz * 1.24;
    const rotAngle = Math.PI * 0.86;
    const cosA = Math.cos(rotAngle);
    const sinA = Math.sin(rotAngle);
    return out.set(
      motion.camTarget.x + dx * cosA - dz * sinA,
      motion.camPos.y + 0.16,
      motion.camTarget.z + dx * sinA + dz * cosA
    );
  }
  if (cameraAngle === 'left' || cameraAngle === 'right') {
    const rotAngle = cameraAngle === 'left' ? -Math.PI * 0.34 : Math.PI * 0.34;
    const cosA = Math.cos(rotAngle);
    const sinA = Math.sin(rotAngle);
    const scaleXZ = 1.04;
    return out.set(
      motion.camTarget.x + (rawDx * cosA - rawDz * sinA) * scaleXZ,
      motion.camPos.y - 0.06,
      motion.camTarget.z + (rawDx * sinA + rawDz * cosA) * scaleXZ
    );
  }
  if (cameraAngle === 'wide') {
    return out.set(
      motion.camTarget.x + rawDx * 1.28,
      motion.camTarget.y + rawDy * 1.18 + 0.22,
      motion.camTarget.z + rawDz * 1.28
    );
  }
  // closeup: pull closer while staying safely inside OrbitControls minDistance (2.4m)
  const dist = Math.hypot(rawDx, rawDy, rawDz);
  const scale = dist > 0.1 ? Math.max(2.55 / dist, 0.72) : 0.72;
  return out.set(
    motion.camTarget.x + rawDx * scale,
    motion.camTarget.y + rawDy * Math.max(0.7, scale) + 0.04,
    motion.camTarget.z + rawDz * scale
  );
}

export const CatStage: React.FC<CatStageProps> = ({
  scene: sceneSpec,
  professorAccessories = false,
  catPersona = 'classic',
  equippedOutfits = [],
  ownerAuraId=null,
  activeToyId = null,
  equippedDecorIds = [],
  reactionNonce = 0,
  reactionType = 'happy',
  replayNonce = 0,
  reducedMotion = false,
  staticSceneMode = false,
  preferStatic3DFrame = false,
  deferUntilViewport = false,
  hideActionLabel = false,
  hideTopLabel = false,
  hideBottomCaption = false,
  hideSlowMo = false,
  playbackRate: controlledRate,
  slowMoActive: controlledSlowMoActive,
  physicsOverride,
  wordAssembly,
  showVoiceControl = false,
  voiceEnabled = true,
  onToggleVoice,
  onMeow,
  thinkingBubble = null,
  onTelemetrySample,
  onToggleSlowMo,
  onChangePlaybackRate,
  onReplay,
  onCatTap,
  onPropTap,
  cameraAngle = 'front',
  isFullscreen: controlledFullscreen,
  onToggleFullscreen,
  fullscreenTestId,
  frameless = false,
  fallbackImageSrc,
  groundedInitialFrame = false,
  hideStatusDecor = false,
  staticPreviewProgress,
  className = '',
}) => {
  const { t } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const thinkingBubbleRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [rendererAttempt, setRendererAttempt] = useState(0);
  const retryRenderer = () => {
    resetSoftwareWebGLCache();
    setRendererAttempt((attempt) => attempt + 1);
  };
  const [viewportReady, setViewportReady] = useState(!deferUntilViewport);
  const [localFullscreen, setLocalFullscreen] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const forceRenderFrameRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const effectiveReducedMotion = Boolean(
    reducedMotion || osReducedMotion || staticSceneMode
  );
  const effectiveStaticMode = Boolean(staticSceneMode || osReducedMotion || (preferStatic3DFrame && reducedMotion));

  const isControlledFullscreen = typeof onToggleFullscreen === 'function';
  const effectiveFullscreen = isControlledFullscreen
    ? Boolean(controlledFullscreen)
    : localFullscreen;

  useEffect(() => {
    if (isControlledFullscreen || !localFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLocalFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isControlledFullscreen, localFullscreen]);

  const wordPlan = useMemo(() => {
    if (!wordAssembly || wordAssembly.blocks.length === 0) return null;
    return buildWordAssemblyPlan(wordAssembly.blocks, wordAssembly.mode, wordAssembly.seed, {
      deliveryStyle: wordAssembly.deliveryStyle,
      slotCount: wordAssembly.slotCount,
    });
  }, [wordAssembly]);

  const collectedIds = wordAssembly?.collectedIds ?? [];
  const fullSeqNonce = wordAssembly?.fullSequenceNonce ?? 0;

  const [hoveredCubeInfo, setHoveredCubeInfo] = useState<{
    id: string;
    text: string;
    x: number;
    y: number;
    z: number;
    dist: number;
  } | null>(null);

  const [localSlowMoActive, setLocalSlowMoActive] = useState(false);
  const [localSlowMoSpeed, setLocalSlowMoSpeed] = useState<SlowMoSpeedPreset>(0.5);
  const [isPaused, setIsPaused] = useState(false);
  const [telemetry, setTelemetry] = useState<SlowMoPhysicsTelemetry>(() => {
    const m = resolveStageMotion(sceneSpec, physicsOverride, wordPlan, collectedIds, true);
    const p0 = new THREE.Vector3();
    m.catAtProgress(0, p0);
    return computeSlowMoTelemetry({
      spec: sceneSpec,
      progress: reducedMotion ? 1 : 0,
      durationSec: m.duration,
      currentPos: { x: p0.x, y: p0.y, z: p0.z },
      velocityVec: { x: 0, y: 0, z: 0 },
    });
  });

  const isControlled = onToggleSlowMo !== undefined || onChangePlaybackRate !== undefined;
  const isSlowMo = isControlled
    ? Boolean(controlledSlowMoActive ?? (controlledRate !== undefined && controlledRate < 1))
    : localSlowMoActive;
  const effectiveRate: SlowMoPlaybackRate = isControlled
    ? controlledRate ?? (isSlowMo ? 0.5 : 1)
    : isSlowMo
      ? localSlowMoSpeed
      : 1;

  const stateRef = useRef({
    sceneSpec,
    professorAccessories,
    catPersona,
    equippedOutfits,
    ownerAuraId,
    activeToyId,
    equippedDecorIds,
    reducedMotion: effectiveReducedMotion,
    playbackRate: effectiveRate,
    slowMoActive: isSlowMo,
    paused: isPaused,
    physicsOverride,
    wordPlan,
    collectedIds,
    singleStepMode: true,
    hoveredBlockId: null as string | null,
    onWordBlockSelect: wordAssembly?.onSelectBlock,
    onTelemetrySample,
    onCatTap,
    onPropTap,
    cameraResetRequested: false,
    transitionActive: true,
    actionTimer: effectiveReducedMotion ? 99 : 0,
    jumpTimer: 0,
    oopsTimer: 0,
    gaspTimer: 0,
    investigateTimer: 0,
    celebrateTimer: 0,
    thinkingTimer: 0,
    tryonTimer: 0,
    stretchTimer: 0,
    sleepyTimer: 0,
    danceTimer: 0,
    lastReactionNonce: reactionNonce,
    lastReplayNonce: replayNonce,
    lastFullSeqNonce: fullSeqNonce,
    lastCollectedKey: collectedIds.join('|'),
    lastCollectedCount: collectedIds.length,
    lastWordSeed: wordAssembly?.seed ?? '',
    lastSceneKey: '',
    lastOverrideKey: '',
    lastAppearanceKey: '',
    lastShopPropsKey: '',
    cameraAngle,
    lastCameraAngle: cameraAngle,
    lastHudPushMs: 0,
    lastHudBoundaryKey: '',
    thinkingBubble,
  });

  // Update mutable ref immediately on every SceneSpec / replay / slow-mo / wordAssembly / physicsOverride change
  // Rapid switching cancels obsolete animations by resetting actionTimer to 0 (or final state if reducedMotion)
  useEffect(() => {
    const sceneKey = JSON.stringify({
      sceneId: sceneSpec.sceneId,
      action: sceneSpec.action,
      mood: sceneSpec.mood,
      boxSize: sceneSpec.boxSize,
      characterCount: sceneSpec.characterCount,
      highlight: sceneSpec.highlight,
      timeDisplay: sceneSpec.timeDisplay,
      wordBlocksLabels: sceneSpec.wordBlocksLabels,
      clauseLabels: sceneSpec.clauseLabels,
      showToyItem: sceneSpec.showToyItem,
      showHeadphones: sceneSpec.showHeadphones,
      showBird: sceneSpec.showBird,
      showFallenBowl: sceneSpec.showFallenBowl,
      propItem: sceneSpec.propItem,
      propCount: sceneSpec.propCount,
      secondaryProp: sceneSpec.secondaryProp,
      secondaryPropCount: sceneSpec.secondaryPropCount,
      stageTheme: sceneSpec.stageTheme,
      gagEffect: sceneSpec.gagEffect,
    });
    const overrideKey = JSON.stringify(physicsOverride ?? null);
    const nextCollectedKey = collectedIds.join('|');
    const nextWordSeed = wordAssembly?.seed ?? '';

    const changed = stateRef.current.lastSceneKey !== sceneKey;
    const replayed = stateRef.current.lastReplayNonce !== replayNonce;
    const slowMoChanged = stateRef.current.slowMoActive !== isSlowMo;
    const overrideChanged = stateRef.current.lastOverrideKey !== overrideKey;
    const fullSeqTriggered = stateRef.current.lastFullSeqNonce !== fullSeqNonce;
    const wordSeedChanged = stateRef.current.lastWordSeed !== nextWordSeed;
    const collectedChanged = stateRef.current.lastCollectedKey !== nextCollectedKey;
    const prevCollectedLen = stateRef.current.lastCollectedCount;

    stateRef.current.sceneSpec = sceneSpec;
    stateRef.current.professorAccessories = professorAccessories;
    stateRef.current.catPersona = catPersona;
    stateRef.current.equippedOutfits = equippedOutfits;
    stateRef.current.ownerAuraId=ownerAuraId;
    stateRef.current.activeToyId = activeToyId;
    stateRef.current.equippedDecorIds = equippedDecorIds;
    stateRef.current.reducedMotion = effectiveReducedMotion;
    stateRef.current.playbackRate = effectiveRate;
    stateRef.current.slowMoActive = isSlowMo;
    stateRef.current.paused = isPaused;
    stateRef.current.physicsOverride = physicsOverride;
    stateRef.current.wordPlan = wordPlan;
    stateRef.current.collectedIds = collectedIds;
    stateRef.current.onWordBlockSelect = wordAssembly?.onSelectBlock;
    stateRef.current.onTelemetrySample = onTelemetrySample;
    stateRef.current.onCatTap = onCatTap;
    stateRef.current.onPropTap = onPropTap;
    stateRef.current.cameraAngle = cameraAngle;
    stateRef.current.thinkingBubble = thinkingBubble;

    const nextAppearanceKey = `${catPersona}|${Boolean(professorAccessories)}|${equippedOutfits.join(',')}|${ownerAuraId??''}`;
    if (stateRef.current.lastAppearanceKey !== nextAppearanceKey) {
      stateRef.current.lastAppearanceKey = nextAppearanceKey;
      forceRenderFrameRef.current?.();
    }

    const nextShopPropsKey = `${activeToyId ?? ''}|${equippedDecorIds.join(',')}`;
    if (stateRef.current.lastShopPropsKey !== nextShopPropsKey) {
      stateRef.current.lastShopPropsKey = nextShopPropsKey;
      forceRenderFrameRef.current?.();
    }

    if (stateRef.current.lastCameraAngle !== cameraAngle) {
      stateRef.current.lastCameraAngle = cameraAngle;
      stateRef.current.transitionActive = true;
      forceRenderFrameRef.current?.();
    }

    if (!wordPlan && stateRef.current.hoveredBlockId !== null) {
      stateRef.current.hoveredBlockId = null;
      setHoveredCubeInfo(null);
    }

    if (wordSeedChanged) {
      stateRef.current.lastWordSeed = nextWordSeed;
      stateRef.current.hoveredBlockId = null;
      setHoveredCubeInfo(null);
      stateRef.current.transitionActive = true;
    }

    if (fullSeqTriggered) {
      stateRef.current.lastFullSeqNonce = fullSeqNonce;
      stateRef.current.lastCollectedKey = nextCollectedKey;
      stateRef.current.lastCollectedCount = collectedIds.length;
      stateRef.current.singleStepMode = false;
      stateRef.current.actionTimer = reducedMotion ? 99 : 0;
      stateRef.current.paused = false;
      setIsPaused(false);
      forceRenderFrameRef.current?.();
    } else if (collectedChanged && wordPlan) {
      stateRef.current.lastCollectedKey = nextCollectedKey;
      stateRef.current.lastCollectedCount = collectedIds.length;
      stateRef.current.singleStepMode = true;
      const shouldAnimateExplore =
        wordPlan.mode === 'alphabet-explore' && collectedIds.length > 0;
      if ((collectedIds.length > prevCollectedLen || shouldAnimateExplore) && !reducedMotion) {
        // Animate just the newly picked block from scattered spot -> slot (or bounce in explore mode)
        stateRef.current.actionTimer = 0;
      } else {
        // Undoing / clearing returns cube(s) cleanly without re-running old pickups
        stateRef.current.actionTimer = 99;
      }
      stateRef.current.paused = false;
      setIsPaused(false);
      forceRenderFrameRef.current?.();
    }

    if (changed || replayed) {
      stateRef.current.lastSceneKey = sceneKey;
      stateRef.current.lastOverrideKey = overrideKey;
      stateRef.current.lastReplayNonce = replayNonce;
      stateRef.current.transitionActive = true;
      if (replayed && wordPlan && collectedIds.length > 0) {
        stateRef.current.singleStepMode = false;
      }
      stateRef.current.actionTimer = reducedMotion ? 99 : 0;
      stateRef.current.paused = false;
      setIsPaused(false);
      forceRenderFrameRef.current?.();
    } else if (overrideChanged) {
      stateRef.current.lastOverrideKey = overrideKey;
      forceRenderFrameRef.current?.();
    } else if (slowMoChanged) {
      if (isSlowMo && !reducedMotion && stateRef.current.actionTimer > 0) {
        if (wordPlan && collectedIds.length > 0) {
          stateRef.current.singleStepMode = false;
        }
        const m = resolveStageMotion(
          sceneSpec,
          physicsOverride,
          wordPlan,
          collectedIds,
          stateRef.current.singleStepMode
        );
        if (stateRef.current.actionTimer >= m.duration * 0.96) {
          stateRef.current.actionTimer = 0;
          stateRef.current.paused = false;
          setIsPaused(false);
        }
      }
      stateRef.current.lastHudPushMs = 0;
      forceRenderFrameRef.current?.();
    }

    if (reactionNonce !== stateRef.current.lastReactionNonce) {
      stateRef.current.lastReactionNonce = reactionNonce;
      if (!reducedMotion) {
        if (reactionType === 'oops') {
          stateRef.current.oopsTimer = 0.65;
        } else if (reactionType === 'gasp') {
          stateRef.current.gaspTimer = 0.62;
        } else if (reactionType === 'investigate') {
          stateRef.current.investigateTimer = 0.85;
        } else if (reactionType === 'celebrate') {
          stateRef.current.celebrateTimer = 0.95;
        } else if (reactionType === 'thinking') {
          stateRef.current.thinkingTimer = 1.1;
        } else if (reactionType === 'tryon') {
          stateRef.current.tryonTimer = 1.05;
        } else if (reactionType === 'stretch') {
          stateRef.current.stretchTimer = 1.25;
        } else if (reactionType === 'sleepy') {
          stateRef.current.sleepyTimer = 1.45;
        } else if (reactionType === 'dance') {
          stateRef.current.danceTimer = 1.5;
        } else {
          stateRef.current.jumpTimer = 0.72;
        }
      }
    }
  }, [
    sceneSpec,
    professorAccessories,
    catPersona,
    equippedOutfits,
    ownerAuraId,
    activeToyId,
    equippedDecorIds,
    reactionNonce,
    reactionType,
    replayNonce,
    effectiveReducedMotion,
    effectiveRate,
    isSlowMo,
    isPaused,
    physicsOverride,
    wordPlan,
    wordAssembly?.seed,
    wordAssembly?.onSelectBlock,
    collectedIds,
    fullSeqNonce,
    onTelemetrySample,
    onCatTap,
    cameraAngle,
  ]);

  useEffect(() => {
    if (!deferUntilViewport || viewportReady) return;
    const el = mountRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setViewportReady(true);
      return;
    }
    const rect = el.getBoundingClientRect();
    const viewH = window.innerHeight || 900;
    if (rect.top <= viewH + 240 && rect.bottom >= -240) {
      setViewportReady(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          setViewportReady(true);
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [deferUntilViewport, viewportReady]);

  useEffect(() => {
    if (!viewportReady) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const safeRenderer = createSafeWebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'default',
      alpha: frameless,
    });
    if (!safeRenderer) {
      setWebglFallback(true);
      return;
    }
    const renderer: THREE.WebGLRenderer = safeRenderer;
    setWebglFallback(false);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (frameless) {
      renderer.setClearColor(0x000000, 0);
    }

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
    threeScene.background = frameless ? null : new THREE.Color(bgHex);
    threeScene.fog = frameless ? null : new THREE.Fog(bgHex, 10, 22);

    const envTex = createRoomEnvironmentTexture(renderer);
    threeScene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    const initMotion = resolveStageMotion(
      stateRef.current.sceneSpec,
      stateRef.current.physicsOverride,
      stateRef.current.wordPlan,
      stateRef.current.collectedIds,
      stateRef.current.singleStepMode
    );
    camera.position.copy(initMotion.camPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.4;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.copy(initMotion.camTarget);
    controls.update();

    const onControlStart = () => {
      stateRef.current.transitionActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xe7e5e4, 0.74);
    threeScene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.36);
    keyLight.position.set(3.8, 6.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    threeScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd1fae5, 0.54);
    rimLight.position.set(-4.0, 3.5, -3.5);
    threeScene.add(rimLight);

    // Warm floor-lamp ambient fill active only in 'cozy-lounge' (no extra shadows)
    const loungeLampLight = new THREE.PointLight(0xffdca8, 0, 9, 1.6);
    loungeLampLight.position.set(-1.55, 1.95, -0.32);
    threeScene.add(loungeLampLight);

    const studioBgColor = new THREE.Color(0xf4f7f5);
    const loungeBgColor = new THREE.Color(0xf6efe4);

    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7f5,
      roughness: 0.95,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.visible = !frameless;
    threeScene.add(floor);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const mats = createCatMaterialLibrary(maxAniso);
    const eatFishSample = createEatFishSample();
    let fishPoseActive = false;
    const applyEatFishPose = createEatFishPoseRenderer();
    const primaryCat = buildCatRig(mats, 'primary');
    const companionA = buildCatRig(mats, 'companionA');
    const companionB = buildCatRig(mats, 'companionB');
    const diorama = buildDioramaProps(mats);
    diorama.backdrops.root.visible = !frameless;

    // Pre-allocated pooled aura sparkles for Rare / Mythic / Legendary equipped outfits
    const AURA_PARTICLE_COUNT = 8;
    const rarityAuraGroup = new THREE.Group();
    rarityAuraGroup.name = 'RarityOutfitAura';
    rarityAuraGroup.visible = false;
    const raritySparkGeo = new THREE.OctahedronGeometry(0.052, 0);
    const raritySparkMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 0.9,
    });
    const raritySparkMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < AURA_PARTICLE_COUNT; i++) {
      const m = new THREE.Mesh(raritySparkGeo, raritySparkMat);
      m.castShadow = false;
      m.receiveShadow = false;
      rarityAuraGroup.add(m);
      raritySparkMeshes.push(m);
    }
    primaryCat.root.add(rarityAuraGroup);
    let activeAuraTier: CatItemRarity | null = null;
    const resolveHighestAuraRarity = (outfits?: CatOutfitId[]): CatItemRarity | null => {
      if (!outfits || outfits.length === 0) return null;
      let best: CatItemRarity | null = null;
      let bestOrder = 1; // Only rare (2), mythic (3), legendary (4) emit sparkles
      for (let i = 0; i < outfits.length; i++) {
        const id = outfits[i];
        const item = CAT_OUTFIT_CATALOG.find((entry) => entry.id === id);
        if (!item) continue;
        const order = RARITY_META[item.rarity].order;
        if (order > bestOrder) {
          bestOrder = order;
          best = item.rarity;
        }
      }
      return best;
    };

    // Pre-allocated Slow-Mo Physics Live Velocity Arrow & Trajectory Breadcrumbs
    const velocityGroup = new THREE.Group();
    velocityGroup.name = 'SlowMoVelocityArrow';
    velocityGroup.visible = false;

    const velShaftGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 10);
    velShaftGeo.translate(0, 0.5, 0);
    const velShaft = new THREE.Mesh(velShaftGeo, mats.velocityVectorMat);

    const velConeGeo = new THREE.ConeGeometry(0.072, 0.19, 12);
    const velCone = new THREE.Mesh(velConeGeo, mats.velocityVectorMat);

    const velBaseGeo = new THREE.TorusGeometry(0.11, 0.015, 8, 22);
    const velBaseRing = new THREE.Mesh(velBaseGeo, mats.velocityVectorMat);
    velBaseRing.rotation.x = Math.PI / 2;

    velocityGroup.add(velShaft, velCone, velBaseRing);

    const trailBeadGeo = new THREE.SphereGeometry(0.042, 10, 8);
    const trailMesh = new THREE.InstancedMesh(
      trailBeadGeo,
      mats.trailBeadMat,
      TRAIL_BEAD_COUNT
    );
    trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    trailMesh.visible = false;
    trailMesh.frustumCulled = false;

    // Pre-allocated Physics Puzzle 3D Target Landing Marker (zero-allocation in tick)
    const targetMarkerGroup = new THREE.Group();
    targetMarkerGroup.name = 'PhysicsPuzzleTargetMarker';
    targetMarkerGroup.visible = false;

    const targetMarkerRingGeo = new THREE.RingGeometry(0.24, 0.34, 28);
    const targetMarkerRingMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    });
    const targetMarkerRingMesh = new THREE.Mesh(targetMarkerRingGeo, targetMarkerRingMat);
    targetMarkerRingMesh.rotation.x = -Math.PI / 2;

    const targetMarkerFillGeo = new THREE.CircleGeometry(0.23, 24);
    const targetMarkerFillMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const targetMarkerFillMesh = new THREE.Mesh(targetMarkerFillGeo, targetMarkerFillMat);
    targetMarkerFillMesh.rotation.x = -Math.PI / 2;
    targetMarkerFillMesh.position.y = -0.005;

    const targetMarkerBeaconGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.5, 10);
    const targetMarkerBeaconMesh = new THREE.Mesh(targetMarkerBeaconGeo, targetMarkerRingMat);
    targetMarkerBeaconMesh.position.y = 0.25;

    targetMarkerGroup.add(targetMarkerRingMesh, targetMarkerFillMesh, targetMarkerBeaconMesh);
    let lastTargetStatus: 'target' | 'hit' | 'miss' | null = null;

    const wordAssemblyStage = createWordAssemblyStage(
      maxAniso,
      mats.contactShadowMat,
      isSoftwareGl
    );
    const shopPropsStage = buildShopPropsStage(mats);

    companionA.root.visible = false;
    companionB.root.visible = false;

    threeScene.add(
      diorama.root,
      shopPropsStage.root,
      wordAssemblyStage.root,
      primaryCat.root,
      companionA.root,
      companionB.root,
      velocityGroup,
      trailMesh,
      targetMarkerGroup
    );

    if (stateRef.current.wordPlan) {
      diorama.root.visible = false;
      shopPropsStage.applyState(null, undefined, false);
      wordAssemblyStage.root.visible = true;
      wordAssemblyStage.rebuild(stateRef.current.wordPlan);
    } else {
      diorama.root.visible = true;
      wordAssemblyStage.root.visible = false;
      diorama.applySceneSpec(stateRef.current.sceneSpec);
      diorama.setSlowMoInspection(stateRef.current.slowMoActive, stateRef.current.sceneSpec);
      shopPropsStage.applyState(
        stateRef.current.activeToyId,
        stateRef.current.equippedDecorIds,
        stateRef.current.sceneSpec.sceneId === 'studio-neutral'
      );
    }

    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }
    renderer.render(threeScene, camera);

    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    let lastHoverCheckMs = 0;

    const updatePointerCoords = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const plan = stateRef.current.wordPlan;
      if (!plan || !wordAssemblyStage.root.visible) {
        if (stateRef.current.hoveredBlockId !== null) {
          stateRef.current.hoveredBlockId = null;
          setHoveredCubeInfo(null);
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheckMs < 48) return;
      lastHoverCheckMs = now;

      updatePointerCoords(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(wordAssemblyStage.getHitMeshes(), false);
      const hitBlockId = (hits[0]?.object.userData.blockId as string | undefined) ?? null;

      if (hitBlockId !== stateRef.current.hoveredBlockId) {
        stateRef.current.hoveredBlockId = hitBlockId;
        renderer.domElement.style.cursor = hitBlockId ? 'pointer' : 'grab';
        if (hitBlockId) {
          const found = plan.blocks.find((b) => b.id === hitBlockId);
          if (found) {
            const catPos = primaryCat.root.position;
            const dist = Math.hypot(
              found.scatterPos.x - catPos.x,
              found.scatterPos.y - catPos.y,
              found.scatterPos.z - catPos.z
            );
            setHoveredCubeInfo({
              id: found.id,
              text: found.text,
              x: found.scatterPos.x,
              y: found.scatterPos.y,
              z: found.scatterPos.z,
              dist: Number(dist.toFixed(2)),
            });
          }
        } else {
          setHoveredCubeInfo(null);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      updatePointerCoords(e);
      raycaster.setFromCamera(_pointer, camera);

      if (stateRef.current.wordPlan && wordAssemblyStage.root.visible) {
        const blockHits = raycaster.intersectObjects(wordAssemblyStage.getHitMeshes(), false);
        const blockId = blockHits[0]?.object.userData.blockId as string | undefined;
        if (blockId) {
          stateRef.current.onWordBlockSelect?.(blockId);
          return;
        }
      }

      const hits = raycaster.intersectObject(primaryCat.root, true);
      if (hits.length > 0) {
        if (!stateRef.current.reducedMotion) {
          stateRef.current.jumpTimer = 0.65;
        }
        stateRef.current.onCatTap?.();
        return;
      }

      if (stateRef.current.onPropTap && diorama.root.visible) {
        const interactiveProps: Array<{ id: string; group: THREE.Object3D }> = [
          { id: 'toy-fish', group: diorama.toyFishGroup },
          { id: 'bird', group: diorama.birdPerchGroup },
          { id: 'bowl', group: diorama.fallenBowlGroup },
          { id: 'box', group: diorama.boxGroup },
          { id: 'fence', group: diorama.fenceGroup },
          { id: 'stairs', group: diorama.stairsGroup },
          { id: 'tunnel', group: diorama.tunnelGroup },
          { id: 'cushion', group: diorama.cushionStoolGroup },
          { id: 'table', group: diorama.tableGroup },
          { id: 'chair', group: diorama.rugChairGroup },
          { id: 'clock', group: diorama.calendarClockGroup },
          { id: 'word-blocks', group: diorama.wordBlocksGroup },
          { id: 'classroom', group: diorama.classroomGroup },
        ];
        for (const prop of interactiveProps) {
          if (!prop.group.visible) continue;
          const propHits = raycaster.intersectObject(prop.group, true);
          if (propHits.length > 0) {
            stateRef.current.onPropTap(prop.id);
            return;
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      pauseLoop();
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglFallback(false);
      resumeLoop();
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

    let cancelPendingFrame: (() => void) | null = null;
    let isLoopActive = false;
    let disposed = false;
    let isInViewport = true;
    let isDocHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTime = performance.now();
    let elapsed = 0;

    const pauseLoop = () => {
      isLoopActive = false;
      cancelPendingFrame?.();
      cancelPendingFrame = null;
    };

    const resumeLoop = () => {
      if (disposed || contextLost || !isInViewport || isDocHidden || isLoopActive) return;
      if (effectiveStaticMode) {
        forceRenderFrameRef.current?.();
        return;
      }
      lastTime = performance.now();
      tick();
    };

    const viewportObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              if (visible === isInViewport) return;
              isInViewport = visible;
              if (!visible) {
                pauseLoop();
              } else {
                resumeLoop();
              }
            },
            { rootMargin: '80px' }
          )
        : null;
    viewportObserver?.observe(container);

    const timestepState = createFixedTimestepState(1);

    const onVisibilityChange = () => {
      isDocHidden = typeof document !== 'undefined' ? document.hidden : false;
      resetFixedTimestepAccumulator(timestepState);
      if (isDocHidden) {
        pauseLoop();
      } else {
        resumeLoop();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    function updateTargetMarkerVisual(nowMs: number) {
      const marker = stateRef.current.physicsOverride?.targetMarker;
      if (!marker) {
        targetMarkerGroup.visible = false;
        return;
      }
      targetMarkerGroup.visible = true;
      targetMarkerGroup.position.set(marker.x, marker.y, marker.z);
      const pulse = stateRef.current.reducedMotion
        ? 1
        : 1 + Math.sin(nowMs * 0.0045) * 0.08;
      targetMarkerGroup.scale.set(pulse, 1, pulse);

      if (lastTargetStatus !== marker.status) {
        lastTargetStatus = marker.status;
        if (marker.status === 'hit') {
          targetMarkerRingMat.color.setHex(0x059669);
          targetMarkerFillMat.color.setHex(0x6ee7b7);
          targetMarkerFillMat.opacity = 0.45;
        } else if (marker.status === 'miss') {
          targetMarkerRingMat.color.setHex(0xe11d48);
          targetMarkerFillMat.color.setHex(0xfda4af);
          targetMarkerFillMat.opacity = 0.42;
        } else {
          targetMarkerRingMat.color.setHex(0xd97706);
          targetMarkerFillMat.color.setHex(0xfde68a);
          targetMarkerFillMat.opacity = 0.36;
        }
      }
    }

    function updateSlowMoVisuals(
      spec: SceneSpec,
      motion: ActionEndpoints,
      p: number,
      nowMs: number,
      forceHud = false
    ) {
      const s = stateRef.current;
      diorama.setSlowMoInspection(s.slowMoActive, spec);
      updateTargetMarkerVisual(nowMs);

      const showTrajectory = s.slowMoActive || Boolean(s.physicsOverride?.showTrajectoryPreview);
      const wantsTelemetry = s.slowMoActive || Boolean(s.onTelemetrySample);

      if (!showTrajectory && !wantsTelemetry) {
        velocityGroup.visible = false;
        trailMesh.visible = false;
        return;
      }

      // Compute analytical tangent velocity along motion curve (scale-invariant & jitter-free)
      const eps = 0.015;
      const p0 = Math.max(0, p - eps);
      const p1 = Math.min(1, p + eps);
      const dp = Math.max(0.001, p1 - p0);
      motion.catAtProgress(p0, _velPrevPos);
      motion.catAtProgress(p1, _velNextPos);

      const safeDuration = Math.max(0.1, motion.duration);
      const isSettled = p >= 0.995 || s.reducedMotion;
      if (isSettled) {
        _velDelta.set(0, 0, 0);
      } else {
        _velDelta
          .subVectors(_velNextPos, _velPrevPos)
          .divideScalar(dp * safeDuration);
      }

      if (s.slowMoActive) {
        const speed = _velDelta.length();
        if (speed >= 0.08) {
          velocityGroup.visible = true;
          velocityGroup.position.set(
            _targetCatPos.x,
            _targetCatPos.y + 1.24 * primaryCat.root.scale.y,
            _targetCatPos.z
          );
          _velDir.copy(_velDelta).divideScalar(speed);
          _arrowQuat.setFromUnitVectors(_arrowUp, _velDir);
          velocityGroup.quaternion.copy(_arrowQuat);
          const arrowLen = THREE.MathUtils.clamp(speed * 0.34, 0.28, 0.82);
          velShaft.scale.set(1, arrowLen, 1);
          velCone.position.set(0, arrowLen + 0.08, 0);
        } else {
          velocityGroup.visible = false;
        }
      } else {
        velocityGroup.visible = false;
      }

      if (showTrajectory) {
        // Check spatial path span so stationary poses don't clutter with stacked beads
        motion.catAtProgress(0, _trailStartPos);
        motion.catAtProgress(0.5, _trailMidPos);
        motion.catAtProgress(1, _trailEndPos);
        const pathSpan =
          _trailStartPos.distanceTo(_trailMidPos) + _trailMidPos.distanceTo(_trailEndPos);

        if (pathSpan > 0.16) {
          trailMesh.visible = true;
          for (let i = 0; i < TRAIL_BEAD_COUNT; i++) {
            const t = i / (TRAIL_BEAD_COUNT - 1);
            motion.catAtProgress(t, _trailSamplePos);
            _trailDummy.position.set(
              _trailSamplePos.x,
              _trailSamplePos.y + 0.18,
              _trailSamplePos.z
            );
            const beadScale = s.slowMoActive ? (t <= p + 0.02 ? 1.0 : 0.48) : 0.72;
            _trailDummy.scale.setScalar(beadScale);
            _trailDummy.updateMatrix();
            trailMesh.setMatrixAt(i, _trailDummy.matrix);
          }
          trailMesh.instanceMatrix.needsUpdate = true;
        } else {
          trailMesh.visible = false;
        }
      } else {
        trailMesh.visible = false;
      }

      if (wantsTelemetry) {
        // Throttled telemetry push (<= 11Hz or immediate on boundary change / forceHud)
        const nextTelemetry = computeSlowMoTelemetry({
          spec,
          progress: p,
          durationSec: safeDuration,
          currentPos: {
            x: _targetCatPos.x,
            y: _targetCatPos.y,
            z: _targetCatPos.z,
          },
          velocityVec: {
            x: _velDelta.x,
            y: _velDelta.y,
            z: _velDelta.z,
          },
        });
        const boundaryKey = `${nextTelemetry.boundaryState}:${nextTelemetry.phaseLabel}:${Math.round(p * 20)}`;
        if (
          forceHud ||
          nowMs - s.lastHudPushMs >= 90 ||
          s.lastHudBoundaryKey !== boundaryKey
        ) {
          s.lastHudPushMs = nowMs;
          s.lastHudBoundaryKey = boundaryKey;
          setTelemetry(nextTelemetry);
          s.onTelemetrySample?.(nextTelemetry);
        }
      }
    }

    function tick() {
      if (disposed || contextLost || !isInViewport || isDocHidden) return;
      const now = performance.now();
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const safeScale = s.playbackRate === 0.5 || s.playbackRate === 0.25 ? s.playbackRate : 1;
      setFixedTimestepScale(timestepState, safeScale);

      let dt = 0;
      if (!s.paused) {
        const stepResult = advanceFixedTimestep(timestepState, rawDt, (fixedDt) => {
          elapsed += fixedDt;
        });
        dt = stepResult.scaledStepDt > 0 ? stepResult.scaledStepDt : stepResult.clampedFrameDt * safeScale;
        if (stepResult.steps === 0) {
          elapsed += dt;
        }
      }

      const spec = s.sceneSpec;
      const activeWordPlan = s.wordPlan;
      const motion = resolveStageMotion(
        spec,
        s.physicsOverride,
        activeWordPlan,
        s.collectedIds,
        s.singleStepMode
      );
      const reduced = s.reducedMotion;

      if (reduced) {
        s.actionTimer = motion.duration;
      } else if (!s.paused) {
        s.actionTimer = Math.min(motion.duration, s.actionTimer + dt);
      }
      const p = motion.duration > 0 ? Math.min(1, s.actionTimer / motion.duration) : 1;

      let assemblyPose: WordAssemblyFramePose | null = null;
      const isCozyLounge = !activeWordPlan && spec.sceneId === 'cozy-lounge';
      loungeLampLight.intensity = isCozyLounge ? 1.45 : 0;
      if (frameless) {
        threeScene.background = null;
        threeScene.fog = null;
        floor.visible = false;
      } else {
        const activeBg = isCozyLounge ? loungeBgColor : studioBgColor;
        threeScene.background = activeBg;
        if (threeScene.fog instanceof THREE.Fog) {
          threeScene.fog.color.copy(activeBg);
        }
        floor.visible = true;
        floorMat.color.copy(activeBg);
      }

      if (activeWordPlan) {
        diorama.root.visible = false;
        wordAssemblyStage.root.visible = true;
        wordAssemblyStage.rebuild(activeWordPlan);
        assemblyPose = evaluateWordAssemblyTimeline({
          plan: activeWordPlan,
          collectedIds: s.collectedIds,
          progress: p,
          singleStepMode: s.singleStepMode,
        });
        wordAssemblyStage.applyPose(assemblyPose, s.hoveredBlockId, elapsed, reduced);
      } else {
        wordAssemblyStage.root.visible = false;
        diorama.root.visible = true;
        diorama.applySceneSpec(spec);
        diorama.backdrops.root.visible = !frameless;
        diorama.tickAnimation(elapsed, reduced, spec);
      }

      const catPose = motion.catAtProgress(p, _targetCatPos);

      const fishPose = !activeWordPlan && isFirstLessonFishDoubleTake(spec);
      if (reduced || s.paused || fishPose) {
        primaryCat.root.position.copy(_targetCatPos);
        primaryCat.root.rotation.y = catPose.rotY;
        primaryCat.root.scale.setScalar(catPose.scale);
      } else {
        primaryCat.root.position.x = THREE.MathUtils.damp(primaryCat.root.position.x, _targetCatPos.x, 12, dt);
        primaryCat.root.position.y = THREE.MathUtils.damp(primaryCat.root.position.y, _targetCatPos.y, 12, dt);
        primaryCat.root.position.z = THREE.MathUtils.damp(primaryCat.root.position.z, _targetCatPos.z, 12, dt);
        primaryCat.root.rotation.y = THREE.MathUtils.damp(primaryCat.root.rotation.y, catPose.rotY, 12, dt);
        const sc = THREE.MathUtils.damp(primaryCat.root.scale.x, catPose.scale, 10, dt);
        primaryCat.root.scale.setScalar(sc);
      }

      const telemetrySpec: SceneSpec = activeWordPlan
        ? { ...spec, sceneId: 'word-blocks', action: 'inspectClues' }
        : spec;
      updateSlowMoVisuals(telemetrySpec, motion, p, now);

      // Accessories, persona fur & expressions on primary cat
      primaryCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        ownerAuraId:s.ownerAuraId,
        sceneProfessorMode: Boolean(spec.professorMode || s.professorAccessories),
        sceneHat: !activeWordPlan && spec.propItem === 'hat',
        sceneHeadphones: Boolean(spec.showHeadphones),
      });
      const isBrushingWithPaw =
        !activeWordPlan &&
        spec.propItem === 'brush' &&
        (spec.action === 'brushCat' ||
          (spec.sceneId === 'two-cats-exchange' && spec.action === 'giveObject'));
      primaryCat.pawBrushGroup.visible = isBrushingWithPaw;
      companionA.hatGroup.visible = false;

      // Rare / Mythic / Legendary animated outfit aura (zero per-frame allocations)
      const nextAuraTier = activeWordPlan ? null : resolveHighestAuraRarity(s.equippedOutfits);
      if (nextAuraTier !== activeAuraTier) {
        activeAuraTier = nextAuraTier;
        if (nextAuraTier) {
          const glowHex = RARITY_META[nextAuraTier].glowHex;
          raritySparkMat.color.set(glowHex);
          raritySparkMat.emissive.set(glowHex);
          raritySparkMat.emissiveIntensity =
            nextAuraTier === 'legendary' ? 1.05 : nextAuraTier === 'mythic' ? 0.88 : 0.68;
          rarityAuraGroup.visible = true;
        } else {
          rarityAuraGroup.visible = false;
        }
      }
      if (rarityAuraGroup.visible && nextAuraTier) {
        const radius =
          nextAuraTier === 'legendary' ? 1.05 : nextAuraTier === 'mythic' ? 0.96 : 0.88;
        const speed =
          reduced ? 0 : nextAuraTier === 'legendary' ? 1.15 : nextAuraTier === 'mythic' ? 0.95 : 0.72;
        const baseY = 0.82;
        const step = (Math.PI * 2) / AURA_PARTICLE_COUNT;
        const count = nextAuraTier === 'rare' ? 6 : AURA_PARTICLE_COUNT;
        for (let i = 0; i < AURA_PARTICLE_COUNT; i++) {
          const m = raritySparkMeshes[i];
          if (i >= count) {
            m.visible = false;
            continue;
          }
          m.visible = true;
          const angle = i * step + elapsed * speed;
          const bob = reduced ? 0 : Math.sin(elapsed * 2.2 + i * 1.1) * 0.14;
          const scalePulse = reduced
            ? 0.82
            : 0.72 + Math.abs(Math.sin(elapsed * 2.8 + i * 0.9)) * 0.55;
          m.position.set(
            Math.cos(angle) * radius,
            baseY + (i % 2 === 0 ? 0.12 : -0.08) + bob,
            Math.sin(angle) * radius
          );
          m.scale.setScalar(
            nextAuraTier === 'legendary' ? scalePulse * 1.18 : scalePulse
          );
          if (!reduced) {
            m.rotation.y = elapsed * 2.0 + i;
            m.rotation.x = elapsed * 1.3 + i * 0.5;
          }
        }
      }

      // Companion cats visibility & positions (hidden in Word Assembly focus arena)
      const count = activeWordPlan ? 1 : spec.characterCount ?? 1;
      const companions = resolveCompanionPoses(spec, activeWordPlan);
      companionA.root.visible = companions.companionA.visible;
      companionB.root.visible = companions.companionB.visible;
      if (companions.companionA.visible) {
        companionA.root.position.set(
          companions.companionA.x,
          companions.companionA.y,
          companions.companionA.z
        );
        companionA.root.rotation.y = companions.companionA.rotY;
        companionA.root.scale.setScalar(companions.companionA.scale);
        if (companions.companionA.sleepyBored) {
          const sleepyNod =
            spec.action === 'lookBored' && !reduced ? Math.sin(elapsed * 1.6) * 0.09 : 0;
          companionA.bodyPivot.position.y = 0;
          companionA.bodyPivot.scale.set(1, 1, 1);
          companionA.headGroup.rotation.set(0.36 + sleepyNod, 0, -0.08);
          companionA.leftEye.scale.y = 0.26;
          companionA.rightEye.scale.y = 0.26;
          companionA.leftArm.rotation.set(0, 0, -0.1);
          companionA.rightArm.rotation.set(0, 0, 0.1);
          companionA.tailPivot.rotation.y = 0;
        } else if (companions.companionA.isBrushTarget) {
          const purrBob = reduced ? 0 : Math.sin(elapsed * 6.4) * 0.014;
          const nuzzle = reduced ? -0.14 : -0.16 + Math.sin(elapsed * 5.2) * 0.07;
          companionA.bodyPivot.position.y = purrBob;
          companionA.bodyPivot.scale.set(1, 1, 1);
          companionA.headGroup.rotation.set(0.14, 0, nuzzle);
          companionA.leftEye.scale.y = 0.24;
          companionA.rightEye.scale.y = 0.24;
          companionA.leftArm.rotation.set(0, 0, -0.1);
          companionA.rightArm.rotation.set(0, 0, 0.1);
          companionA.tailPivot.rotation.y = 0;
        } else if (isCozyLounge) {
          const compBreath = reduced ? 0 : Math.sin(elapsed * 2.1 + 1.2) * 0.015;
          const compBlink = !reduced && (elapsed + 1.9) % 4.6 > 4.42;
          const isCalmLounge = spec.action === 'calmDown' || spec.action === 'sleep';
          const compSpeaking = spec.action === 'listenTo';

          companionA.bodyPivot.position.y = 0;
          companionA.bodyPivot.scale.set(1 + compBreath * 0.3, 1 + compBreath, 1 + compBreath * 0.3);
          companionA.tailPivot.rotation.y = reduced
            ? -0.1
            : Math.sin(elapsed * (isCalmLounge ? 1.1 : 2.1)) * (isCalmLounge ? 0.12 : 0.24);

          if (isCalmLounge) {
            companionA.headGroup.rotation.set(
              0.12 + (reduced ? 0 : Math.sin(elapsed * 1.4) * 0.03),
              0.12,
              0.06
            );
            companionA.leftEye.scale.y = 0.52;
            companionA.rightEye.scale.y = 0.52;
            companionA.leftArm.rotation.set(-0.14, 0, -0.12);
            companionA.rightArm.rotation.set(-0.14, 0, 0.12);
          } else if (compSpeaking) {
            const talkWave = reduced ? 0 : Math.sin(elapsed * 4.8) * 0.14;
            const talkNod = reduced ? 0 : Math.sin(elapsed * 5.2) * 0.05;
            companionA.headGroup.rotation.set(-0.04 + talkNod, 0.16, -0.06);
            companionA.leftEye.scale.y = compBlink ? 0.12 : 1.0;
            companionA.rightEye.scale.y = compBlink ? 0.12 : 1.0;
            companionA.leftArm.rotation.set(-0.56 + talkWave, 0, -0.36);
            companionA.rightArm.rotation.set(-0.16, 0, 0.14);
          } else {
            const listenNod = reduced ? 0 : Math.sin(elapsed * 2.8) * 0.045;
            companionA.headGroup.rotation.set(0.02 + listenNod, 0.18, 0.09);
            companionA.leftEye.scale.y = compBlink ? 0.12 : 1.0;
            companionA.rightEye.scale.y = compBlink ? 0.12 : 1.0;
            companionA.leftArm.rotation.set(-0.22, 0, -0.18);
            companionA.rightArm.rotation.set(-0.14, 0, 0.12);
          }
        } else if (spec.action === 'compareBig') {
          companionA.bodyPivot.position.y = 0;
          companionA.bodyPivot.scale.set(1, 1, 1);
          companionA.headGroup.rotation.set(0.06, 0, 0);
          companionA.leftEye.scale.y = 1.0;
          companionA.rightEye.scale.y = 1.0;
          companionA.leftArm.rotation.set(0, 0, -0.1);
          companionA.rightArm.rotation.set(0, 0, 0.1);
          companionA.tailPivot.rotation.y = 0;
        } else if (spec.sceneId === 'classroom-lecture') {
          companionA.bodyPivot.position.y = 0;
          companionA.bodyPivot.scale.set(1, 1, 1);
          companionA.headGroup.rotation.set(0.1, 0, 0);
          companionA.leftEye.scale.y = 1.0;
          companionA.rightEye.scale.y = 1.0;
          companionA.leftArm.rotation.set(0, 0, -0.1);
          companionA.rightArm.rotation.set(0, 0, 0.1);
          companionA.tailPivot.rotation.y = 0;
        } else {
          companionA.bodyPivot.position.y = 0;
          companionA.bodyPivot.scale.set(1, 1, 1);
          companionA.headGroup.rotation.set(0, 0, 0);
          companionA.leftEye.scale.y = 1.0;
          companionA.rightEye.scale.y = 1.0;
          companionA.leftArm.rotation.set(0, 0, -0.1);
          companionA.rightArm.rotation.set(0, 0, 0.1);
          companionA.tailPivot.rotation.y = 0;
        }
      }
      if (companions.companionB.visible) {
        companionB.root.position.set(
          companions.companionB.x,
          companions.companionB.y,
          companions.companionB.z
        );
        companionB.root.rotation.y = companions.companionB.rotY;
        companionB.root.scale.setScalar(companions.companionB.scale);
      }

      // Subject highlight floor rings
      const hl = activeWordPlan ? 'none' : spec.highlight ?? 'none';
      primaryCat.highlightRing.visible =
        hl === 'speaker' || hl === 'group' || (hl === 'requester' && spec.action === 'giveObject');
      companionA.highlightRing.visible =
        hl === 'listener' || hl === 'friend-cat' || hl === 'group';
      companionB.highlightRing.visible =
        count >= 3 && (hl === 'friend-cat' || hl === 'group');

      // Shared Toy Fish vs. Prop Exchange animations
      const isTwoCatTransfer =
        spec.sceneId === 'two-cats-exchange' &&
        (spec.action === 'giveObject' || spec.action === 'receiveObject');
      const carriedPropKey =
        isTwoCatTransfer &&
        spec.propItem &&
        spec.propItem !== 'brush' &&
        spec.propItem !== 'fish' &&
        spec.propItem !== 'hat' &&
        spec.propItem !== 'window'
          ? spec.propItem
          : null;
      const carriedPropGroup = carriedPropKey ? diorama.propItems.items[carriedPropKey] : undefined;

      const isEmptyFishMeal =
        spec.sceneId === 'fish-meal' &&
        (spec.propItem === 'milk' ||
          spec.propItem === 'treat' ||
          /\b(empty|missing|no fish|finished|clean .* plate)\b/i.test(
            `${spec.accessibleText} ${spec.caption}`
          ));
      const showToy =
        !activeWordPlan &&
        !carriedPropGroup &&
        !isBrushingWithPaw &&
        ((spec.sceneId === 'toy-back' && spec.showToyItem !== false) ||
          isTwoCatTransfer ||
          spec.sceneId === 'requester-path' ||
          spec.sceneId === 'passive-stage' ||
          (spec.sceneId === 'fish-meal' && !isEmptyFishMeal) ||
          (Boolean(spec.showToyItem) && !spec.propItem));
      diorama.toyFishGroup.visible = showToy;

      if (carriedPropGroup && !activeWordPlan) {
        const e = THREE.MathUtils.smoothstep(p, 0, 1);
        const x =
          spec.action === 'giveObject'
            ? THREE.MathUtils.lerp(-0.42, 0.42, e)
            : THREE.MathUtils.lerp(0.42, -0.42, e);
        const arcY = 0.56 + Math.sin(e * Math.PI) * 0.42;
        carriedPropGroup.visible = true;
        carriedPropGroup.position.set(x, arcY, 0.14);
        carriedPropGroup.rotation.set(0, 0.25, Math.sin(e * Math.PI) * 0.2);
      }

      if (showToy) {
        if (spec.sceneId === 'passive-stage') {
          if (spec.action === 'focusReceiver') {
            diorama.toyFishGroup.position.set(0.45, 0.56, 0.05);
            diorama.toyFishGroup.rotation.set(0, elapsed * (reduced ? 0 : 0.7), 0);
            diorama.toyFishGroup.scale.setScalar(1.1);
          } else {
            diorama.toyFishGroup.position.set(0.05, 0.22, 0.22);
            diorama.toyFishGroup.rotation.set(0, 0.25, 0);
            diorama.toyFishGroup.scale.setScalar(0.95);
          }
        } else if (spec.sceneId === 'fish-meal') {
          diorama.toyFishGroup.position.set(0.68, 0.25, 0.45);
          diorama.toyFishGroup.rotation.set(0, 0.4, 0);
          diorama.toyFishGroup.scale.setScalar(0.95);
        } else if (spec.action === 'searchFor') {
          // Toy fish mischievously stuck on primary cat's back!
          const backX = primaryCat.root.position.x - Math.sin(primaryCat.root.rotation.y) * 0.44;
          const backZ = primaryCat.root.position.z - Math.cos(primaryCat.root.rotation.y) * 0.44;
          diorama.toyFishGroup.position.set(backX, primaryCat.root.position.y + 0.72, backZ);
          diorama.toyFishGroup.rotation.set(0.15, primaryCat.root.rotation.y, 0);
          diorama.toyFishGroup.scale.setScalar(0.9);
        } else if (spec.action === 'raiseObject') {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const liftY = THREE.MathUtils.lerp(0.24, 1.16, e);
          diorama.toyFishGroup.position.set(0.32, liftY, 0.36);
          diorama.toyFishGroup.rotation.set(0, 0.35, 0.14 * e);
          diorama.toyFishGroup.scale.setScalar(1.0);
        } else if (spec.action === 'pounceSpring') {
          diorama.toyFishGroup.position.set(0.75, 0.22, 0.28);
          diorama.toyFishGroup.rotation.set(0, 0.4, 0);
          diorama.toyFishGroup.scale.setScalar(1.0);
        } else if (spec.action === 'discover') {
          diorama.toyFishGroup.position.set(0, 0.28, 0.85);
          diorama.toyFishGroup.rotation.set(0, elapsed * (reduced ? 0 : 1.2), 0);
          diorama.toyFishGroup.scale.setScalar(1.0);
        } else if (spec.sceneId === 'requester-path') {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x =
            spec.action === 'giveObject'
              ? THREE.MathUtils.lerp(0.95, -0.75, e)
              : THREE.MathUtils.lerp(-0.75, 1.15, e);
          diorama.toyFishGroup.position.set(x, 0.52, 0.15);
          diorama.toyFishGroup.rotation.set(0, 0, 0);
          diorama.toyFishGroup.scale.setScalar(0.9);
        } else if (spec.action === 'giveObject' || spec.action === 'receiveObject') {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x =
            spec.action === 'giveObject'
              ? THREE.MathUtils.lerp(-0.42, 0.42, e)
              : THREE.MathUtils.lerp(0.42, -0.42, e);
          const arcY = 0.62 + Math.sin(e * Math.PI) * 0.42;
          diorama.toyFishGroup.position.set(x, arcY, 0.14);
          diorama.toyFishGroup.rotation.set(0, 0.2, Math.sin(e * Math.PI) * 0.25);
          diorama.toyFishGroup.scale.setScalar(0.92);
        } else {
          // Neutral toy-back / pronoun 'it' spotlight
          diorama.toyFishGroup.position.set(0.75, 0.22, 0.45);
          diorama.toyFishGroup.rotation.set(0, 0.35, 0);
          diorama.toyFishGroup.scale.setScalar(1.0);
        }
      }

      // Vector indicator gentle vertical bob (zero-allocation)
      if (diorama.vectorArrowGroup.visible && !reduced) {
        const baseY = (diorama.vectorArrowGroup.userData.baseY as number | undefined) ?? 0;
        diorama.vectorArrowGroup.position.y = baseY + Math.sin(elapsed * 3.4) * 0.035;
      }

      // Bird subtle idle flap when present
      if (diorama.birdPerchGroup.visible && !reduced) {
        diorama.birdWingL.rotation.x = Math.sin(elapsed * 6.5) * 0.28;
        diorama.birdWingR.rotation.x = -Math.sin(elapsed * 6.5) * 0.28;
        diorama.birdHead.rotation.y = Math.sin(elapsed * 2.2) * 0.18;
      }

      // Studio decor & active toy props (shown in neutral studio mode)
      shopPropsStage.applyState(
        s.activeToyId,
        s.equippedDecorIds,
        !activeWordPlan && spec.sceneId === 'studio-neutral'
      );
      shopPropsStage.tick(elapsed, reduced);

      // Camera transition
      if (s.cameraResetRequested || s.transitionActive) {
        computeDesiredCamPos(motion, s.cameraAngle, _desiredCamPos);

        if (reduced || isSoftwareGl) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(motion.camTarget);
          s.transitionActive = false;
          s.cameraResetRequested = false;
        } else {
          controls.target.x = THREE.MathUtils.damp(controls.target.x, motion.camTarget.x, 6, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, motion.camTarget.y, 6, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, motion.camTarget.z, 6, dt);

          // Orbit cleanly around target in polar coordinates so front <-> back never cuts through the cat
          _camOffset.subVectors(camera.position, controls.target);
          _desiredOffset.subVectors(_desiredCamPos, motion.camTarget);
          const curR = Math.hypot(_camOffset.x, _camOffset.z);
          const desR = Math.hypot(_desiredOffset.x, _desiredOffset.z);
          if (curR > 0.05 && desR > 0.05) {
            const curAngle = Math.atan2(_camOffset.x, _camOffset.z);
            const desAngle = Math.atan2(_desiredOffset.x, _desiredOffset.z);
            let angleDiff = desAngle - curAngle;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            const nextAngle = curAngle + angleDiff * (1 - Math.exp(-7 * dt));
            const nextR = THREE.MathUtils.damp(curR, desR, 7, dt);
            const nextY = THREE.MathUtils.damp(_camOffset.y, _desiredOffset.y, 7, dt);
            camera.position.set(
              controls.target.x + Math.sin(nextAngle) * nextR,
              controls.target.y + nextY,
              controls.target.z + Math.cos(nextAngle) * nextR
            );
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 7, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 7, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 7, dt);
          }

          if (
            camera.position.distanceTo(_desiredCamPos) < 0.03 &&
            controls.target.distanceTo(motion.camTarget) < 0.02
          ) {
            s.transitionActive = false;
            s.cameraResetRequested = false;
          }
        }
      }

      // Expressive kinematics (breathing, hop, gasp, investigate, headshake, mood, blink, listen bob, comic squash/wiggle)
      const breath = reduced ? 0 : Math.sin(elapsed * 2.2) * 0.016;
      let hopY = 0;
      if (!reduced && s.jumpTimer > 0) {
        s.jumpTimer = Math.max(0, s.jumpTimer - dt);
        const jp = 1 - s.jumpTimer / 0.72;
        hopY = Math.sin(jp * Math.PI) * 0.3;
      }
      let gaspHop = 0;
      let gaspPitch = 0;
      if (!reduced && s.gaspTimer > 0) {
        s.gaspTimer = Math.max(0, s.gaspTimer - dt);
        const gp = 1 - s.gaspTimer / 0.62;
        gaspHop = Math.sin(gp * Math.PI) * 0.16;
        gaspPitch = -Math.sin(gp * Math.PI) * 0.14;
      }
      let investigateLean = 0;
      let investigateRoll = 0;
      if (!reduced && s.investigateTimer > 0) {
        s.investigateTimer = Math.max(0, s.investigateTimer - dt);
        const ip = 1 - s.investigateTimer / 0.85;
        const env = Math.sin(ip * Math.PI);
        investigateLean = env * 0.14;
        investigateRoll = Math.sin(ip * Math.PI * 2) * 0.16;
      }
      let headShakeZ = 0;
      if (!reduced && s.oopsTimer > 0) {
        s.oopsTimer = Math.max(0, s.oopsTimer - dt);
        headShakeZ = Math.sin(s.oopsTimer * 24) * 0.14;
      }
      let celebrateHop = 0;
      let celebrateSpinY = 0;
      let celebrateActive = false;
      if (!reduced && s.celebrateTimer > 0) {
        s.celebrateTimer = Math.max(0, s.celebrateTimer - dt);
        const cp = 1 - s.celebrateTimer / 0.95;
        celebrateHop = Math.abs(Math.sin(cp * Math.PI * 2)) * 0.32;
        celebrateSpinY = cp * Math.PI * 2;
        celebrateActive = true;
      }
      let thinkingFactor = 0;
      if (!reduced && s.thinkingTimer > 0) {
        s.thinkingTimer = Math.max(0, s.thinkingTimer - dt);
        const tp = 1 - s.thinkingTimer / 1.1;
        thinkingFactor = Math.sin(tp * Math.PI);
      }
      let tryonHop = 0;
      let tryonSpinY = 0;
      let tryonActive = false;
      if (!reduced && s.tryonTimer > 0) {
        s.tryonTimer = Math.max(0, s.tryonTimer - dt);
        const trp = 1 - s.tryonTimer / 1.05;
        const smoothTp = trp * trp * (3 - 2 * trp);
        tryonHop = Math.sin(trp * Math.PI) * 0.14;
        tryonSpinY = smoothTp * Math.PI * 2;
        tryonActive = true;
      }
      let stretchFactor = 0;
      if (!reduced && s.stretchTimer > 0) {
        s.stretchTimer = Math.max(0, s.stretchTimer - dt);
        const sp = 1 - s.stretchTimer / 1.25;
        stretchFactor = Math.sin(sp * Math.PI);
      }
      let sleepyFactor = 0;
      if (!reduced && s.sleepyTimer > 0) {
        s.sleepyTimer = Math.max(0, s.sleepyTimer - dt);
        const slp = 1 - s.sleepyTimer / 1.45;
        sleepyFactor = Math.sin(slp * Math.PI);
      }
      let danceSway = 0;
      let danceBounce = 0;
      let danceActive = false;
      if (!reduced && s.danceTimer > 0) {
        s.danceTimer = Math.max(0, s.danceTimer - dt);
        const dp = 1 - s.danceTimer / 1.5;
        const env = Math.sin(dp * Math.PI);
        danceSway = Math.sin(dp * Math.PI * 4) * 0.24 * env;
        danceBounce = Math.abs(Math.sin(dp * Math.PI * 4)) * 0.12 * env;
        danceActive = true;
      }

      const isStretch = spec.action === 'stretchBow' || stretchFactor > 0.05;
      const isCrouched = spec.action === 'pounceSpring' && p < 0.36;
      const isSqueezeImpact = spec.action === 'squeezeFail' && p > 0.18 && p < 0.72;
      const squeezeAmt = isSqueezeImpact ? Math.sin(((p - 0.18) / 0.54) * Math.PI) : 0;
      const tiredPose = activeWordPlan ? computeTiredPosture({ ...spec, action: 'idle', mood: 'idle' }, 0) : computeTiredPosture(spec, p);
      const showLowBattery = !hideStatusDecor && !activeWordPlan && shouldShowLowBatteryIndicator(spec);

      const targetBodyPitch = isStretch
        ? 0.34 * Math.max(stretchFactor, Math.sin(Math.min(1, p * 1.15) * Math.PI))
        : isCrouched
          ? 0.24
          : tiredPose.bodyPitchX + gaspPitch + investigateLean - thinkingFactor * 0.08 + sleepyFactor * 0.12;
      primaryCat.bodyPivot.position.y =
        hopY + gaspHop + celebrateHop + tryonHop + danceBounce + (isCrouched ? -0.07 : tiredPose.bodyDropY) - sleepyFactor * 0.05;
      primaryCat.bodyPivot.rotation.y = reduced
        ? 0
        : celebrateActive
          ? celebrateSpinY
          : tryonActive
            ? tryonSpinY
            : danceActive
              ? danceSway
              : 0;
      primaryCat.bodyPivot.rotation.x = reduced
        ? targetBodyPitch
        : THREE.MathUtils.damp(primaryCat.bodyPivot.rotation.x, targetBodyPitch, 9, dt);
      primaryCat.bodyPivot.scale.set(
        1 + breath * 0.4 + squeezeAmt * 0.12 + tiredPose.factor * 0.05,
        1 + breath - (isCrouched ? 0.11 : 0) - squeezeAmt * 0.09 - tiredPose.bodySquashY - sleepyFactor * 0.05,
        1 + breath * 0.4 + (isStretch ? 0.14 : 0) + tiredPose.factor * 0.04
      );

      // Overhead anime low-battery indicator positioned cleanly above ears, hats, and tall costumes
      primaryCat.lowBatteryGroup.visible = showLowBattery;
      companionA.lowBatteryGroup.visible = false;
      companionB.lowBatteryGroup.visible = false;
      if (showLowBattery) {
        const hasVeryTallHeadgear =
          primaryCat.wizardHatGroup.visible ||
          primaryCat.bunnyEarsGroup.visible ||
          primaryCat.chefHatGroup.visible;
        const hasTallHeadgear =
          primaryCat.hatGroup.visible ||
          primaryCat.headphonesGroup.visible ||
          primaryCat.starCrownGroup.visible ||
          primaryCat.astroHelmetGroup.visible ||
          primaryCat.romanCrestGroup.visible ||
          primaryCat.propellerBeanieGroup.visible ||
          primaryCat.neonVisorGroup.visible;
        const baseClearY = hasVeryTallHeadgear ? 2.34 : hasTallHeadgear ? 2.14 : 1.94;
        const floatBob = reduced ? 0 : Math.sin(elapsed * 2.5) * 0.032;
        primaryCat.lowBatteryGroup.position.set(0, baseClearY + floatBob + tiredPose.bodyDropY * 0.35, 0);
        primaryCat.lowBatteryGroup.lookAt(camera.position);
        mats.lowBatteryBarMat.opacity = reduced
          ? 0.92
          : 0.35 + 0.62 * (0.5 + 0.5 * Math.sin(elapsed * 4.4));
      }

      const tailSpeed =
        spec.action === 'pounceSpring' && p < 0.36
          ? 18.0
          : celebrateActive || tryonActive
            ? 9.4
            : tiredPose.factor > 0.05
              ? tiredPose.tailSpeed
              : spec.action === 'eatFish' || spec.mood === 'happy' || s.jumpTimer > 0
                ? 6.4
                : 2.0;
      primaryCat.tailPivot.rotation.y = reduced ? 0.12 : Math.sin(elapsed * tailSpeed) * (0.28 - tiredPose.factor * 0.12);
      primaryCat.tailPivot.rotation.x =
        isStretch ? 0.35 : spec.action === 'noticeSound' || spec.sceneId === 'fallen-bowl' ? 0.52 : -0.18 * tiredPose.factor;

      const eatBob =
        spec.action === 'eatFish' && !reduced ? Math.sin(elapsed * 8.2) * 0.12 : 0;
      const listenBob = spec.action === 'listenTo' && !reduced ? Math.sin(elapsed * 4.5) * 0.09 : 0;
      const tiredNod =
        tiredPose.factor > 0.4 && !reduced ? Math.sin(elapsed * 1.45) * 0.038 * tiredPose.factor : 0;
      const targetHeadPitch =
        (catPose.pitch ??
          (tiredPose.factor > 0.01
            ? tiredPose.headPitchX + tiredNod
            : spec.mood === 'bored'
              ? 0.24
              : spec.mood === 'curious'
                ? -0.05
                : listenBob)) +
        eatBob -
        thinkingFactor * 0.09;
      const doubleTakeRoll =
        !reduced && (spec.gagEffect === 'doubleTake' || (spec.mood === 'surprised' && spec.propItem === 'mouse'))
          ? Math.sin(elapsed * 5.6) * 0.16
          : 0;
      const targetHeadRoll =
        (tiredPose.factor > 0.25 && spec.action === 'calmDown'
          ? (catPose.roll ?? 0) + tiredPose.headRollZ
          : catPose.roll ??
            (spec.action === 'lookHungry'
              ? 0.2
              : spec.mood === 'curious'
                ? 0.15
                : spec.mood === 'sleepy' || spec.mood === 'bored'
                  ? -0.08
                  : headShakeZ ||
                    doubleTakeRoll ||
                    (spec.action === 'listenTo' && !reduced ? Math.sin(elapsed * 2.2) * 0.08 : 0))) +
        investigateRoll +
        thinkingFactor * 0.24;

      primaryCat.headGroup.rotation.x = reduced
        ? targetHeadPitch
        : THREE.MathUtils.damp(primaryCat.headGroup.rotation.x, targetHeadPitch, 8, dt);
      primaryCat.headGroup.rotation.z = reduced
        ? targetHeadRoll
        : THREE.MathUtils.damp(primaryCat.headGroup.rotation.z, targetHeadRoll, 9, dt);

      const isPinkTeacher = s.catPersona === 'pink-teacher';
      const isTeaching = spec.action === 'lecture' || spec.mood === 'teaching';
      const isWalkingMotion =
        !activeWordPlan &&
        p < 0.96 &&
        (spec.action === 'moveThrough' ||
          spec.action === 'moveAcross' ||
          spec.action === 'movePast' ||
          spec.action === 'runFast' ||
          spec.action === 'runShop' ||
          spec.action === 'climbUp' ||
          spec.action === 'climbDown');
      const isTeacherCelebrating =
        (isPinkTeacher &&
          tiredPose.factor < 0.1 &&
          (s.jumpTimer > 0 || spec.action === 'smileHappy')) ||
        celebrateActive;

      let targetRightArmZ = celebrateActive
        ? 1.02 + (reduced ? 0 : Math.sin(elapsed * 8.4) * 0.16)
        : danceActive
          ? 0.85 + Math.sin(elapsed * 11) * 0.35
          : tryonActive
            ? 0.48
            : thinkingFactor > 0.05
              ? 0.24
              : isTeaching
                ? (isPinkTeacher ? 0.78 + (reduced ? 0 : Math.sin(elapsed * 3.1) * 0.14) : 0.65 + (reduced ? 0 : Math.sin(elapsed * 2.6) * 0.08))
                : isTeacherCelebrating
                  ? 0.95 + (reduced ? 0 : Math.sin(elapsed * 7.2) * 0.16)
                  : tiredPose.armRelaxZ;
      let targetRightArmX = celebrateActive
        ? -0.92
        : danceActive
          ? -0.75 + Math.cos(elapsed * 11) * 0.28
          : tryonActive
            ? -0.35
            : thinkingFactor > 0.05
              ? -1.04 * thinkingFactor
              : isTeaching
                ? (isPinkTeacher ? -0.68 : -0.55)
                : isTeacherCelebrating
                  ? -0.82
                  : tiredPose.armRelaxX;
      let targetLeftArmZ = celebrateActive
        ? -1.02 - (reduced ? 0 : Math.sin(elapsed * 8.4) * 0.16)
        : danceActive
          ? -0.85 + Math.sin(elapsed * 11) * 0.35
          : tryonActive
            ? -0.48
            : s.jumpTimer > 0
              ? -0.85
              : isTeacherCelebrating
                ? -0.95 - (reduced ? 0 : Math.sin(elapsed * 7.2) * 0.16)
                : isPinkTeacher && isTeaching && !reduced
                  ? -0.22 - Math.sin(elapsed * 2.4) * 0.06
                  : -tiredPose.armRelaxZ;
      let targetLeftArmX = celebrateActive
        ? -0.92
        : danceActive
          ? -0.75 - Math.cos(elapsed * 11) * 0.28
          : tryonActive
            ? -0.35
            : isTeacherCelebrating
              ? -0.82
              : tiredPose.armRelaxX;

      if (assemblyPose && assemblyPose.catArmReach > 0.02) {
        targetLeftArmX = -1.05 * assemblyPose.catArmReach;
        targetRightArmX = -1.05 * assemblyPose.catArmReach;
        targetLeftArmZ = -0.22 * assemblyPose.catArmReach;
        targetRightArmZ = 0.22 * assemblyPose.catArmReach;
      } else if (isPinkTeacher && isWalkingMotion && !reduced && tiredPose.factor < 0.1) {
        const stride = Math.sin(elapsed * 11.5);
        targetLeftArmX = stride * 0.48;
        targetRightArmX = -stride * 0.48;
        targetLeftArmZ = -0.14;
        targetRightArmZ = 0.14;
      } else if (isBrushingWithPaw) {
        const stroke = reduced ? 0.18 : Math.sin(elapsed * 5.2);
        targetRightArmX = -1.04 + stroke * 0.22;
        targetRightArmZ = 0.48 + (reduced ? 0.08 : Math.cos(elapsed * 5.2) * 0.16);
      } else if (spec.action === 'raiseObject') {
        const lift = THREE.MathUtils.smoothstep(p, 0, 1);
        targetRightArmZ = 0.85 * lift;
        targetRightArmX = -1.25 * lift;
      } else if (spec.action === 'waveHello' && !danceActive && !isStretch && !tryonActive && !celebrateActive) {
        targetRightArmZ = 1.05 + (reduced ? 0 : Math.sin(elapsed * 6.5) * 0.24);
        targetRightArmX = -0.55;
      } else if (isStretch) {
        targetRightArmX = -1.08;
        targetLeftArmX = -1.08;
      } else if (spec.action === 'pounceSpring' && p >= 0.36) {
        targetRightArmX = -0.95;
        targetLeftArmX = -0.95;
        targetRightArmZ = 0.25;
        targetLeftArmZ = -0.25;
      } else if (spec.action === 'kneadPaws') {
        const phase = reduced ? 0.4 : Math.sin(elapsed * 6.0);
        targetLeftArmX = -0.45 - Math.max(0, phase) * 0.42;
        targetRightArmX = -0.45 - Math.max(0, -phase) * 0.42;
      } else if (spec.action === 'knockOver') {
        const swipe = Math.sin(Math.min(1, p * 1.5) * Math.PI);
        targetRightArmZ = 0.95 * swipe;
        targetRightArmX = -0.82 * swipe;
      } else if (spec.action === 'lookHungry') {
        const plead = reduced ? 0.08 : Math.sin(elapsed * 3.4) * 0.12;
        targetRightArmX = -0.78 + plead;
        targetRightArmZ = 0.18;
      } else if (spec.action === 'makeBuild' || spec.action === 'doTask') {
        const isDishScrub = spec.propItem === 'dish' || spec.secondaryProp === 'soap';
        if (isDishScrub) {
          const scrub = reduced ? 0.22 : Math.sin(elapsed * 7.2) * 0.28;
          targetLeftArmX = -0.78 + scrub;
          targetRightArmX = -0.78 - scrub;
          targetLeftArmZ = -0.18 - (reduced ? 0 : Math.cos(elapsed * 7.2) * 0.12);
          targetRightArmZ = 0.18 + (reduced ? 0 : Math.cos(elapsed * 7.2) * 0.12);
        } else {
          const work = reduced ? 0.2 : Math.sin(elapsed * 5.0) * 0.26;
          targetLeftArmX = -0.52 + work;
          targetRightArmX = -0.52 - work;
        }
      } else if (spec.action === 'tellListener') {
        targetRightArmZ = 0.55;
        targetRightArmX = -0.75;
      } else if (isCozyLounge && tiredPose.factor < 0.1) {
        if (spec.action === 'speakTo') {
          const speakGest = reduced ? 0 : Math.sin(elapsed * 4.6) * 0.14;
          targetRightArmX = -0.56 + speakGest;
          targetRightArmZ = 0.42;
          targetLeftArmX = -0.18;
          targetLeftArmZ = -0.14;
        } else if (spec.action === 'listenTo') {
          targetRightArmX = -0.18;
          targetLeftArmX = -0.18;
        }
      }

      primaryCat.rightArm.rotation.z = THREE.MathUtils.damp(primaryCat.rightArm.rotation.z, targetRightArmZ, 8, dt);
      primaryCat.rightArm.rotation.x = THREE.MathUtils.damp(primaryCat.rightArm.rotation.x, targetRightArmX, 8, dt);
      primaryCat.leftArm.rotation.z = THREE.MathUtils.damp(primaryCat.leftArm.rotation.z, targetLeftArmZ, 9, dt);
      primaryCat.leftArm.rotation.x = THREE.MathUtils.damp(primaryCat.leftArm.rotation.x, targetLeftArmX, 9, dt);

      // Dynamic subtle flutter on wings & superhero cape when moving or jumping
      if (primaryCat.wingsGroup.visible && !reduced) {
        const flapFreq = isWalkingMotion || s.jumpTimer > 0 ? 10.5 : 3.2;
        const flapAmp = isWalkingMotion || s.jumpTimer > 0 ? 0.14 : 0.04;
        primaryCat.wingsGroup.children.forEach((wing, idx) => {
          const sign = idx === 0 ? -1 : 1;
          wing.rotation.y =
            (sign === 1 ? -0.48 : Math.PI + 0.48) + sign * Math.sin(elapsed * flapFreq) * flapAmp;
        });
      }
      if (primaryCat.capeGroup.visible && !reduced) {
        const capeBillow = isWalkingMotion || s.jumpTimer > 0 ? Math.sin(elapsed * 9.0) * 0.09 + 0.16 : Math.sin(elapsed * 2.2) * 0.03;
        primaryCat.capeGroup.rotation.x = capeBillow;
      }
      if (primaryCat.emblemCapeGroup.visible && !reduced) {
        const capeBillow = isWalkingMotion || s.jumpTimer > 0 ? Math.sin(elapsed * 9.0) * 0.08 + 0.14 : Math.sin(elapsed * 2.2) * 0.025;
        primaryCat.emblemCapeGroup.rotation.x = capeBillow;
      }
      if (primaryCat.propellerBeanieGroup.visible && !reduced) {
        const spinRate = isWalkingMotion || s.jumpTimer > 0 ? 11.0 : 4.2;
        primaryCat.propellerRotor.rotation.y += dt * spinRate;
      }
      updateLegendaryOutfitAnimations(
        primaryCat.newSetParts,
        elapsed,
        isWalkingMotion || s.jumpTimer > 0,
        reduced
      );
      updateWave2OutfitAnimations(
        primaryCat.wave2SetParts,
        elapsed,
        isWalkingMotion || s.jumpTimer > 0,
        reduced
      );
      primaryCat.updateOwnerArchitectMotion(elapsed, dt, isWalkingMotion || s.jumpTimer > 0, reduced);

      const blinkCycle = elapsed % 4.2;
      const isBlinking = !reduced && blinkCycle > 4.02;
      const eyeScaleY =
        s.gaspTimer > 0 && !reduced
          ? 1.38
          : sleepyFactor > 0.18
            ? Math.max(0.24, 1 - sleepyFactor * 0.72)
            : tiredPose.factor > 0.05
              ? tiredPose.eyeScaleY
            : spec.mood === 'bored'
              ? 0.3
              : spec.action === 'eatFish'
                ? 0.42
                : isSqueezeImpact || spec.action === 'noticeSound' || spec.mood === 'surprised'
                  ? 1.32
                  : spec.action === 'searchFor'
                    ? 0.74
                    : isBlinking
                      ? 0.12
                      : 1.0;
      primaryCat.leftEye.scale.y = eyeScaleY;
      primaryCat.rightEye.scale.y = eyeScaleY;

      const baseEarAngle =
        tiredPose.factor > 0.05
          ? tiredPose.earDroopAngle
          : isSqueezeImpact
            ? 0.68
            : spec.action === 'lookHungry'
              ? 0.54
              : spec.action === 'noticeSound'
                ? 0.14
                : isPinkTeacher && (isTeaching || s.jumpTimer > 0)
                  ? 0.22
                  : 0.28;
      const earWiggle = reduced
        ? 0
        : Math.sin(elapsed * (spec.action === 'eatFish' ? 7.2 : isPinkTeacher ? 4.1 : 3.1)) *
          (spec.action === 'eatFish' ? 0.08 : (isPinkTeacher ? 0.055 : 0.04) * (1 - tiredPose.factor * 0.6));
      primaryCat.leftEar.rotation.z = baseEarAngle + earWiggle;
      primaryCat.rightEar.rotation.z = -baseEarAngle - earWiggle;

      if (fishPose) {
        applyEatFishPose(primaryCat, diorama.toyFishGroup, sampleEatFishDoubleTake(p, reduced, eatFishSample));
      }
      fishPoseActive = fishPose;
      controls.update();
      renderer.render(threeScene, camera);

      const bubbleEl = thinkingBubbleRef.current;
      if (bubbleEl && container) {
        const tb = s.thinkingBubble;
        if (tb && tb.active && !s.wordPlan) {
          const targetRig =
            tb.speaker === 'companion' && companionA.root.visible ? companionA : primaryCat;
          const headHeight =
            targetRig === primaryCat &&
            (primaryCat.wizardHatGroup.visible ||
              primaryCat.bunnyEarsGroup.visible ||
              primaryCat.chefHatGroup.visible)
              ? 2.25
              : 1.9;
          _thinkingWorldPos.set(
            targetRig.root.position.x,
            targetRig.root.position.y + headHeight * targetRig.root.scale.y,
            targetRig.root.position.z
          );
          _thinkingWorldPos.project(camera);
          const cw = container.clientWidth;
          const ch = container.clientHeight;
          const rawX = (_thinkingWorldPos.x * 0.5 + 0.5) * cw;
          const rawY = (-_thinkingWorldPos.y * 0.5 + 0.5) * ch;
          const px = Math.max(46, Math.min(cw - 46, rawX));
          const py = Math.max(58, Math.min(ch - 52, rawY));
          bubbleEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
          bubbleEl.style.opacity = '1';
        } else {
          bubbleEl.style.opacity = '0';
        }
      }

      if (!disposed && !contextLost && isInViewport && !isDocHidden && !effectiveStaticMode) {
        isLoopActive = true;
        cancelPendingFrame = scheduleWebGLFrame(
          renderer,
          isSoftwareGl,
          () => disposed || contextLost || !isInViewport || isDocHidden || effectiveStaticMode,
          tick,
          85
        );
      } else {
        isLoopActive = false;
      }
    }

    forceRenderFrameRef.current = () => {
      if (disposed || contextLost) return;
      const s = stateRef.current;
      const spec = s.sceneSpec;
      const activeWordPlan = s.wordPlan;
      const motion = resolveStageMotion(
        spec,
        s.physicsOverride,
        activeWordPlan,
        s.collectedIds,
        s.singleStepMode
      );
      const isForcedLounge = !activeWordPlan && spec.sceneId === 'cozy-lounge';
      loungeLampLight.intensity = isForcedLounge ? 1.45 : 0;
      if (frameless) {
        threeScene.background = null;
        threeScene.fog = null;
        floor.visible = false;
      } else {
        const forcedBg = isForcedLounge ? loungeBgColor : studioBgColor;
        threeScene.background = forcedBg;
        if (threeScene.fog instanceof THREE.Fog) {
          threeScene.fog.color.copy(forcedBg);
        }
        floor.visible = true;
        floorMat.color.copy(forcedBg);
      }

      if (activeWordPlan) {
        diorama.root.visible = false;
        shopPropsStage.applyState(null, undefined, false);
        wordAssemblyStage.root.visible = true;
        wordAssemblyStage.rebuild(activeWordPlan);
      } else {
        wordAssemblyStage.root.visible = false;
        diorama.root.visible = true;
        diorama.applySceneSpec(spec);
        diorama.backdrops.root.visible = !frameless;
        diorama.tickAnimation(elapsed, s.reducedMotion, spec);
        shopPropsStage.applyState(
          s.activeToyId,
          s.equippedDecorIds,
          spec.sceneId === 'studio-neutral'
        );
        shopPropsStage.tick(elapsed, s.reducedMotion);
      }
      const p = effectiveStaticMode && staticPreviewProgress !== undefined
        ? THREE.MathUtils.clamp(staticPreviewProgress, 0, 1)
        : s.reducedMotion
        ? 1
        : motion.duration > 0
          ? Math.min(1, s.actionTimer / motion.duration)
          : 1;
      if (activeWordPlan) {
        const poseAssembly = evaluateWordAssemblyTimeline({
          plan: activeWordPlan,
          collectedIds: s.collectedIds,
          progress: p,
          singleStepMode: s.singleStepMode,
        });
        wordAssemblyStage.applyPose(poseAssembly, s.hoveredBlockId, elapsed, s.reducedMotion);
      }
      const pose = motion.catAtProgress(p, _targetCatPos);
      primaryCat.root.position.copy(_targetCatPos);
      primaryCat.root.rotation.y = pose.rotY;
      primaryCat.root.scale.setScalar(pose.scale);
      const telemetrySpec: SceneSpec = activeWordPlan
        ? { ...spec, sceneId: 'word-blocks', action: 'inspectClues' }
        : spec;
      updateSlowMoVisuals(telemetrySpec, motion, p, performance.now(), true);
      // Sync companions, rings, accessories, and toys immediately so software-WebGL frames never lag behind
      const count = activeWordPlan ? 1 : spec.characterCount ?? 1;
      primaryCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        ownerAuraId:s.ownerAuraId,
        sceneProfessorMode: Boolean(spec.professorMode || s.professorAccessories),
        sceneHat: !activeWordPlan && spec.propItem === 'hat',
        sceneHeadphones: Boolean(spec.showHeadphones),
      });
      const isBrushingWithPaw =
        !activeWordPlan &&
        spec.propItem === 'brush' &&
        (spec.action === 'brushCat' ||
          (spec.sceneId === 'two-cats-exchange' && spec.action === 'giveObject'));
      primaryCat.pawBrushGroup.visible = isBrushingWithPaw;
      companionA.hatGroup.visible = false;
      const forceFishPose = !activeWordPlan && isFirstLessonFishDoubleTake(spec);
      if (fishPoseActive && !forceFishPose) {
        // Static/paused transition out of the opt-in shot: don't retain the
        // bowed/eating expression on a different lesson scene.
        primaryCat.bodyPivot.rotation.set(0, 0, 0);
        primaryCat.headGroup.rotation.set(pose.pitch ?? 0, 0, pose.roll ?? 0);
        primaryCat.leftEye.scale.y = primaryCat.rightEye.scale.y = 1;
        primaryCat.leftEar.rotation.z = .28;
        primaryCat.rightEar.rotation.z = -.28;
        primaryCat.leftArm.rotation.set(0, 0, -.1);
        primaryCat.rightArm.rotation.set(0, 0, .1);
        primaryCat.tailPivot.rotation.set(0, 0, 0);
      }
      fishPoseActive = forceFishPose;
      const forcedTired = activeWordPlan
        ? computeTiredPosture({ ...spec, action: 'idle', mood: 'idle' }, 0)
        : computeTiredPosture(spec, p);
      const forcedLowBattery = !hideStatusDecor && !activeWordPlan && shouldShowLowBatteryIndicator(spec);
      primaryCat.bodyPivot.position.y = forcedTired.bodyDropY;
      primaryCat.bodyPivot.rotation.x = forcedTired.bodyPitchX;
      primaryCat.bodyPivot.scale.set(
        1 + forcedTired.factor * 0.05,
        1 - forcedTired.bodySquashY,
        1 + forcedTired.factor * 0.04
      );
      if (forcedTired.factor > 0.01) {
        primaryCat.headGroup.rotation.x = forcedTired.headPitchX;
        primaryCat.headGroup.rotation.z = forcedTired.headRollZ;
        primaryCat.leftEye.scale.y = forcedTired.eyeScaleY;
        primaryCat.rightEye.scale.y = forcedTired.eyeScaleY;
        primaryCat.leftEar.rotation.z = forcedTired.earDroopAngle;
        primaryCat.rightEar.rotation.z = -forcedTired.earDroopAngle;
      }
      primaryCat.lowBatteryGroup.visible = forcedLowBattery;
      companionA.lowBatteryGroup.visible = false;
      companionB.lowBatteryGroup.visible = false;
      if (forcedLowBattery) {
        const hasVeryTallHeadgear =
          primaryCat.wizardHatGroup.visible ||
          primaryCat.bunnyEarsGroup.visible ||
          primaryCat.chefHatGroup.visible;
        const hasTallHeadgear =
          primaryCat.hatGroup.visible ||
          primaryCat.headphonesGroup.visible ||
          primaryCat.starCrownGroup.visible ||
          primaryCat.astroHelmetGroup.visible ||
          primaryCat.romanCrestGroup.visible ||
          primaryCat.propellerBeanieGroup.visible ||
          primaryCat.neonVisorGroup.visible;
        primaryCat.lowBatteryGroup.position.set(
          0,
          (hasVeryTallHeadgear ? 2.34 : hasTallHeadgear ? 2.14 : 1.94) +
            forcedTired.bodyDropY * 0.35,
          0
        );
        primaryCat.lowBatteryGroup.lookAt(motion.camPos);
      }
      const companions = resolveCompanionPoses(spec, activeWordPlan);
      companionA.root.visible = companions.companionA.visible;
      companionB.root.visible = companions.companionB.visible;
      if (companions.companionA.visible) {
        companionA.root.position.set(
          companions.companionA.x,
          companions.companionA.y,
          companions.companionA.z
        );
        companionA.root.rotation.y = companions.companionA.rotY;
        companionA.root.scale.setScalar(companions.companionA.scale);
        if (isForcedLounge) {
          const isCalmLounge = spec.action === 'calmDown' || spec.action === 'sleep';
          companionA.headGroup.rotation.set(
            isCalmLounge ? 0.12 : 0.02,
            0.16,
            isCalmLounge ? 0.06 : 0.08
          );
          companionA.leftEye.scale.y = isCalmLounge ? 0.52 : 1.0;
          companionA.rightEye.scale.y = isCalmLounge ? 0.52 : 1.0;
          companionA.leftArm.rotation.set(spec.action === 'listenTo' ? -0.52 : -0.2, 0, -0.2);
          companionA.rightArm.rotation.set(-0.14, 0, 0.12);
        }
      }
      if (companions.companionB.visible) {
        companionB.root.position.set(
          companions.companionB.x,
          companions.companionB.y,
          companions.companionB.z
        );
        companionB.root.rotation.y = companions.companionB.rotY;
        companionB.root.scale.setScalar(companions.companionB.scale);
      }
      const hl = activeWordPlan ? 'none' : spec.highlight ?? 'none';
      primaryCat.highlightRing.visible =
        hl === 'speaker' || hl === 'group' || (hl === 'requester' && spec.action === 'giveObject');
      companionA.highlightRing.visible =
        hl === 'listener' || hl === 'friend-cat' || hl === 'group';
      companionB.highlightRing.visible =
        count >= 3 && (hl === 'friend-cat' || hl === 'group');
      const isTwoCatTransfer =
        spec.sceneId === 'two-cats-exchange' &&
        (spec.action === 'giveObject' || spec.action === 'receiveObject');
      const hasCarriedProp =
        isTwoCatTransfer &&
        spec.propItem &&
        spec.propItem !== 'brush' &&
        spec.propItem !== 'fish' &&
        spec.propItem !== 'hat' &&
        spec.propItem !== 'window';
      const isEmptyFishMeal =
        spec.sceneId === 'fish-meal' &&
        (spec.propItem === 'milk' ||
          spec.propItem === 'treat' ||
          /\b(empty|missing|no fish|finished|clean .* plate)\b/i.test(
            `${spec.accessibleText} ${spec.caption}`
          ));
      diorama.toyFishGroup.visible =
        !activeWordPlan &&
        !hasCarriedProp &&
        !isBrushingWithPaw &&
        ((spec.sceneId === 'toy-back' && spec.showToyItem !== false) ||
          isTwoCatTransfer ||
          spec.sceneId === 'requester-path' ||
          spec.sceneId === 'passive-stage' ||
          (spec.sceneId === 'fish-meal' && !isEmptyFishMeal) ||
          (Boolean(spec.showToyItem) && !spec.propItem));
      // Static learning previews use the same anchored prop transforms as the live loop.
      if (forceFishPose) {
        applyEatFishPose(primaryCat, diorama.toyFishGroup, sampleEatFishDoubleTake(p, s.reducedMotion, eatFishSample));
      } else if (groundedInitialFrame && spec.sceneId === 'fish-meal' && diorama.toyFishGroup.visible) {
        diorama.toyFishGroup.position.set(0.68, 0.25, 0.45);
        diorama.toyFishGroup.rotation.set(0, 0.4, 0);
        diorama.toyFishGroup.scale.setScalar(0.95);
        if (spec.action === 'eatFish') {
          primaryCat.headGroup.rotation.x = pose.pitch ?? 0.14;
          primaryCat.leftEye.scale.y = 0.42;
          primaryCat.rightEye.scale.y = 0.42;
        }
      }
      if (groundedInitialFrame && hasCarriedProp && spec.propItem) {
        const item = diorama.propItems.items[spec.propItem];
        if (item) {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = spec.action === 'giveObject' ? THREE.MathUtils.lerp(-0.42, 0.42, e) : THREE.MathUtils.lerp(0.42, -0.42, e);
          item.visible = true;
          item.position.set(x, 0.56 + Math.sin(e * Math.PI) * 0.42, 0.14);
          item.rotation.set(0, 0.25, Math.sin(e * Math.PI) * 0.2);
        }
      }
      const desiredCam = computeDesiredCamPos(motion, s.cameraAngle, _desiredCamPos);
      if (isSoftwareGl || s.reducedMotion) {
        camera.position.copy(desiredCam);
        controls.target.copy(motion.camTarget);
        s.transitionActive = false;
        s.cameraResetRequested = false;
      } else if (!s.transitionActive) {
        camera.position.copy(desiredCam);
        controls.target.copy(motion.camTarget);
      }
      controls.update();
      renderer.render(threeScene, camera);

      const bubbleEl = thinkingBubbleRef.current;
      if (bubbleEl && container) {
        const tb = s.thinkingBubble;
        if (tb && tb.active && !s.wordPlan) {
          const targetRig =
            tb.speaker === 'companion' && companionA.root.visible ? companionA : primaryCat;
          const headHeight =
            targetRig === primaryCat &&
            (primaryCat.wizardHatGroup.visible ||
              primaryCat.bunnyEarsGroup.visible ||
              primaryCat.chefHatGroup.visible)
              ? 2.25
              : 1.9;
          _thinkingWorldPos.set(
            targetRig.root.position.x,
            targetRig.root.position.y + headHeight * targetRig.root.scale.y,
            targetRig.root.position.z
          );
          _thinkingWorldPos.project(camera);
          const cw = container.clientWidth;
          const ch = container.clientHeight;
          const rawX = (_thinkingWorldPos.x * 0.5 + 0.5) * cw;
          const rawY = (-_thinkingWorldPos.y * 0.5 + 0.5) * ch;
          const px = Math.max(46, Math.min(cw - 46, rawX));
          const py = Math.max(58, Math.min(ch - 52, rawY));
          bubbleEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
          bubbleEl.style.opacity = '1';
        } else {
          bubbleEl.style.opacity = '0';
        }
      }
    };

    if (effectiveStaticMode || groundedInitialFrame) forceRenderFrameRef.current?.();
    if (!effectiveStaticMode) tick();

    return () => {
      disposed = true;
      isLoopActive = false;
      forceRenderFrameRef.current = null;
      cancelPendingFrame?.();
      cancelPendingFrame = null;
      viewportObserver?.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      primaryCat.dispose();
      raritySparkGeo.dispose();
      raritySparkMat.dispose();
      companionA.dispose();
      companionB.dispose();
      diorama.dispose();
      shopPropsStage.dispose();
      wordAssemblyStage.dispose();
      velShaftGeo.dispose();
      velConeGeo.dispose();
      velBaseGeo.dispose();
      trailBeadGeo.dispose();
      targetMarkerRingGeo.dispose();
      targetMarkerFillGeo.dispose();
      targetMarkerBeaconGeo.dispose();
      targetMarkerRingMat.dispose();
      targetMarkerFillMat.dispose();
      mats.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [effectiveStaticMode, viewportReady, frameless, rendererAttempt, groundedInitialFrame, staticPreviewProgress, hideStatusDecor]);

  const handleResetView = () => {
    stateRef.current.cameraResetRequested = true;
    stateRef.current.transitionActive = true;
  };

  const handleToggleSlowMoClick = () => {
    if (isControlled) {
      onToggleSlowMo?.();
      if (!onToggleSlowMo && onChangePlaybackRate) {
        onChangePlaybackRate(isSlowMo ? 1 : 0.5);
      }
    } else {
      setLocalSlowMoActive((prev) => !prev);
    }
  };

  const handleSelectSlowMoSpeed = (speed: SlowMoSpeedPreset) => {
    if (isControlled) {
      onChangePlaybackRate?.(speed);
    } else {
      setLocalSlowMoActive(true);
      setLocalSlowMoSpeed(speed);
    }
  };

  const handleTogglePause = () => {
    const motion = resolveStageMotion(
      sceneSpec,
      stateRef.current.physicsOverride,
      stateRef.current.wordPlan,
      stateRef.current.collectedIds,
      stateRef.current.singleStepMode
    );
    if (isPaused) {
      if (stateRef.current.actionTimer >= motion.duration * 0.99) {
        stateRef.current.actionTimer = 0;
      }
      stateRef.current.paused = false;
      setIsPaused(false);
    } else {
      stateRef.current.paused = true;
      setIsPaused(true);
    }
    forceRenderFrameRef.current?.();
  };

  const handleScrubPercent = (percent: number) => {
    const motion = resolveStageMotion(
      sceneSpec,
      stateRef.current.physicsOverride,
      stateRef.current.wordPlan,
      stateRef.current.collectedIds,
      stateRef.current.singleStepMode
    );
    const clampedP = Math.max(0, Math.min(1, percent / 100));
    stateRef.current.actionTimer = clampedP * motion.duration;
    stateRef.current.paused = true;
    setIsPaused(true);
    forceRenderFrameRef.current?.();
  };

  const boundaryMeta = getSlowMoBoundaryMeta(
    wordPlan ? { ...sceneSpec, sceneId: 'word-blocks', action: 'inspectClues' } : sceneSpec
  );

  return (
    <div
      data-testid="cat-3d-stage"
      data-scene-id={sceneSpec.sceneId}
      data-action={sceneSpec.action}
      data-mood={sceneSpec.mood}
      data-reduced-motion={effectiveReducedMotion ? 'true' : 'false'}
      data-slowmo-active={isSlowMo ? 'true' : 'false'}
      data-playback-rate={String(effectiveRate)}
      data-word-assembly={wordPlan ? 'active' : 'off'}
      data-word-assembly-collected={wordPlan ? String(collectedIds.length) : undefined}
      data-word-assembly-total={wordPlan ? String(wordPlan.blocks.length) : undefined}
      className={`${
        !isControlledFullscreen && localFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0 bg-[#f4f7f5] dark:bg-[var(--stage-backdrop)]'
          : frameless
            ? `relative w-full h-full rounded-none border-0 bg-transparent ${className}`
            : `relative w-full h-full rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f4f7f5] dark:bg-[var(--stage-backdrop)] ${className}`
      } overflow-hidden select-none`}
    >
      {/* Screen-reader live scene description */}
      <span className="sr-only" aria-live="polite">
        {hideActionLabel
          ? sceneSpec.caption || formatSceneStageLabel(sceneSpec, true)
          : sceneSpec.accessibleText}
      </span>

      {/* Keep the mounted canvas alive on context loss so WebGL can restore it. */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" aria-hidden={webglFallback} />
      {webglFallback && (fallbackImageSrc ? (
        <div className="absolute inset-0 z-10 bg-[#f4f7f5] flex items-center justify-center">
          <img src={fallbackImageSrc} alt={sceneSpec.accessibleText} className="w-full h-full object-contain" />
        </div>
      ) : frameless ? (
        <div
          data-testid="cat-3d-frameless-fallback"
          role="img"
          aria-label={sceneSpec.accessibleText}
          className="absolute inset-0 bg-transparent"
        />
      ) : (
        <div className="absolute inset-0 z-10 bg-white dark:bg-[var(--surface-card)] flex flex-col items-center justify-center gap-3 p-5 text-center" role="status">
          <Cat className="h-9 w-9 text-emerald-600" aria-hidden="true" />
          <p className="text-sm font-semibold">{sceneSpec.accessibleText}</p>
          <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">{t('stage.lessonFallback')}</p>
          <button type="button" onClick={retryRenderer} className="min-h-11 px-4 rounded-xl border border-emerald-500 font-semibold text-emerald-700 dark:text-emerald-300">{t('stage.retry3d')}</button>
        </div>
      ))}

      {/* 3D-Projected Floating Thinking / Typing Bubble above active cat */}
      {!frameless && !webglFallback && !effectiveStaticMode && (
        <div
          ref={thinkingBubbleRef}
          data-testid="stage-thinking-bubble"
          aria-hidden={!thinkingBubble?.active}
          style={{ opacity: thinkingBubble?.active ? 1 : 0 }}
          className="pointer-events-none absolute top-0 left-0 z-10 transition-opacity duration-200"
        >
          <div className="relative flex items-center gap-1 rounded-2xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-1.5 shadow-md">
            <span
              className={`w-1.5 h-1.5 rounded-full bg-emerald-600 ${
                reducedMotion ? '' : 'catenglish-dot-1'
              }`}
            />
            <span
              className={`w-1.5 h-1.5 rounded-full bg-emerald-600 ${
                reducedMotion ? '' : 'catenglish-dot-2'
              }`}
            />
            <span
              className={`w-1.5 h-1.5 rounded-full bg-emerald-600 ${
                reducedMotion ? '' : 'catenglish-dot-3'
              }`}
            />
            <span
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-white dark:bg-[var(--surface-card)] border-r border-b border-slate-200 dark:border-[var(--border-hairline)]"
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      {/* Top Header Overlay: Scene Label + Voice / Meow / Slow-Mo Physics / Replay / Center Cat / Full Screen */}
      {!frameless && (
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
        {!hideTopLabel ? (
          <div className="inline-flex items-center rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] px-2.5 py-1.5 border border-slate-200 dark:border-[var(--border-hairline)] min-w-0">
            <span className="text-[11px] font-semibold tracking-tight text-slate-900 dark:text-[var(--text-primary)] truncate">
              {wordPlan?.mode === 'alphabet-explore'
                ? 'ABC Cubes · Tap a Letter'
                : wordPlan?.mode === 'alphabet-spell'
                  ? wordPlan.deliveryStyle === 'push'
                    ? 'Word Slots · Push & Slide'
                    : 'Word Slots · Carry & Leap'
                  : formatSceneStageLabel(sceneSpec, hideActionLabel)}
            </span>
          </div>
        ) : (
          <span />
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 shrink-0 max-w-full">
          {showVoiceControl && onToggleVoice && (
            <button
              type="button"
              data-testid="stage-voice-toggle"
              onClick={onToggleVoice}
              aria-pressed={voiceEnabled}
              aria-label={voiceEnabled ? 'Mute cat English voice' : 'Turn cat English voice on'}
              title={voiceEnabled ? 'Voice On' : 'Voice Off'}
              className={`min-w-[36px] min-h-[36px] px-2 flex items-center justify-center gap-1 rounded-lg border shadow-xs transition-colors text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                voiceEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                  : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
              }`}
            >
              {voiceEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)] shrink-0" />
              )}
              <span className="hidden sm:inline">
                {voiceEnabled ? 'Voice On' : 'Muted'}
              </span>
            </button>
          )}
          {showVoiceControl && onMeow && (
            <button
              type="button"
              data-testid="stage-meow-btn"
              onClick={onMeow}
              aria-label="Play cat meow"
              title="Meow"
              className="min-w-[36px] min-h-[36px] px-2 flex items-center justify-center gap-1 rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] shadow-xs transition-colors text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">Meow</span>
            </button>
          )}
          {!effectiveStaticMode && !hideSlowMo && (
            <button
              type="button"
              data-testid="stage-slowmo-toggle"
              onClick={handleToggleSlowMoClick}
              aria-pressed={isSlowMo}
              aria-label={
                isSlowMo
                  ? `Disable Slow-Mo Physics mode (${effectiveRate}x active)`
                  : 'Enable Slow-Mo Physics mode to inspect vectors and boundaries'
              }
              title="Slow-Mo Physics mode"
              className={`min-w-[36px] min-h-[36px] px-2.5 flex items-center justify-center gap-1 rounded-lg border shadow-xs transition-colors text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                isSlowMo
                  ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                  : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
              }`}
            >
              <Gauge className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">
                {isSlowMo ? `${effectiveRate}x` : 'Slow-Mo'}
              </span>
            </button>
          )}
          {onReplay && !effectiveStaticMode && (
            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay cat scene animation"
              title="Replay scene"
              className="min-w-[36px] min-h-[36px] px-2 flex items-center justify-center gap-1 rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] shadow-xs transition-colors text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Play className="w-3.5 h-3.5 fill-current text-emerald-700 dark:text-emerald-400" />
              <span className="hidden sm:inline">Replay</span>
            </button>
          )}
          {!webglFallback && !effectiveStaticMode && (
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Center Cat"
              title="Center Cat"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            </button>
          )}
          <button
            type="button"
            data-testid={fullscreenTestId ?? 'stage-fullscreen-toggle'}
            onClick={() => {
              if (onToggleFullscreen) {
                onToggleFullscreen();
              } else {
                setLocalFullscreen((v) => !v);
              }
            }}
            aria-pressed={effectiveFullscreen}
            aria-label={effectiveFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            title={effectiveFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
              effectiveFullscreen
                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-[#6ED3A7] hover:bg-slate-800 dark:hover:bg-emerald-500'
                : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
            }`}
          >
            {effectiveFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
      )}

      {/* Bottom Interactive Caption, Word Assembly Bar & Unified Non-Intrusive Slow-Mo Physics Telemetry Strip */}
      {!frameless && !webglFallback && !effectiveStaticMode && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex flex-col items-center gap-1.5">
          {!isSlowMo && wordPlan && (() => {
            const targetCount =
              wordPlan.slots.length > 0 ? wordPlan.slots.length : wordPlan.blocks.length;
            return (
              <div
                data-testid="word-assembly-stage-bar"
                className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-1.5 shadow-xs max-w-xl w-full"
              >
                <div className="min-w-0 flex-1 text-left">
                  {hoveredCubeInfo ? (
                    <p className="text-[11px] sm:text-xs font-medium text-slate-800 dark:text-[var(--text-primary)] truncate tabular-nums">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">“{hoveredCubeInfo.text}”</span>{' '}
                      ({hoveredCubeInfo.x.toFixed(1)}, {hoveredCubeInfo.y.toFixed(1)},{' '}
                      {hoveredCubeInfo.z.toFixed(1)}) · {hoveredCubeInfo.dist.toFixed(2)}m from cat
                    </p>
                  ) : wordPlan.mode === 'alphabet-explore' ? (
                    <p className="text-[11px] sm:text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)] truncate">
                      Tap any 3D cube to bounce &amp; hear it!
                    </p>
                  ) : (
                    <p className="text-[11px] sm:text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)] truncate">
                      {collectedIds.length >= targetCount
                        ? `Assembled (${collectedIds.length}/${targetCount}) · Tap Replay or Scatter`
                        : `Tap a 3D cube to collect (${collectedIds.length}/${targetCount} slots)`}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {wordAssembly?.onAssembleAll &&
                    wordPlan.mode !== 'alphabet-explore' &&
                    collectedIds.length < targetCount && (
                      <button
                        type="button"
                        data-testid="stage-assemble-all"
                        onClick={wordAssembly.onAssembleAll}
                        className="min-h-[28px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        Assemble
                      </button>
                    )}
                  {wordAssembly?.onReset && collectedIds.length > 0 && (
                    <button
                      type="button"
                      data-testid="stage-reset-assembly"
                      onClick={wordAssembly.onReset}
                      className="min-h-[28px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {wordPlan.mode === 'alphabet-explore' ? 'Reset' : 'Scatter'}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {!hideBottomCaption && !isSlowMo && !wordPlan && sceneSpec.caption && (
            <div className="rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-1.5 shadow-xs max-w-md text-center">
              <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-[var(--text-primary)]">
                {sceneSpec.caption}
              </p>
            </div>
          )}

          {isSlowMo && (
            <div
              data-testid="slowmo-physics-hud"
              className="pointer-events-auto w-full max-w-xl rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-xs space-y-1"
            >
              {sceneSpec.caption && (
                <div className="hidden sm:flex items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-[var(--border-subtle)]">
                  <p className="text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] truncate">
                    {sceneSpec.caption}
                  </p>
                  <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    {boundaryMeta.zoneLabel}
                  </span>
                </div>
              )}

              {/* Row 1: Speed presets, Pause/Play, Scrub Timeline, Active Boundary Badge */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div
                  className="inline-flex rounded-lg bg-slate-100 dark:bg-[var(--surface-muted)] p-0.5 shrink-0"
                  role="group"
                  aria-label="Slow-mo playback speed"
                >
                  {([0.5, 0.25] as const).map((rateOption) => {
                    const active = effectiveRate === rateOption;
                    return (
                      <button
                        key={rateOption}
                        type="button"
                        data-testid={`slowmo-speed-${rateOption}`}
                        onClick={() => handleSelectSlowMoSpeed(rateOption)}
                        aria-pressed={active}
                        className={`px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold tabular-nums transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {rateOption}x
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="slowmo-play-pause"
                  onClick={handleTogglePause}
                  aria-label={isPaused ? 'Resume slow-mo animation' : 'Pause slow-mo animation'}
                  className="min-w-[26px] min-h-[26px] px-1.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  {isPaused ? (
                    <Play className="w-3 h-3 fill-current text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Pause className="w-3 h-3 text-slate-700 dark:text-[var(--text-secondary)]" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={telemetry.progressPercent}
                  onChange={(e) => handleScrubPercent(Number(e.target.value))}
                  aria-label="Inspect transition timeline"
                  data-testid="slowmo-timeline-scrubber"
                  className="flex-1 min-w-[60px] h-1.5 accent-emerald-600 cursor-pointer"
                />

                <span
                  data-testid="slowmo-boundary-badge"
                  className="shrink-0 rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-900 dark:text-emerald-300 tabular-nums"
                >
                  {telemetry.boundaryBadge}
                </span>
              </div>

              {/* Row 2: Transition Chain + Real-Time Position & Vector Readout */}
              <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-600 dark:text-[var(--text-muted)] tabular-nums min-w-0">
                <span className="font-medium text-slate-800 dark:text-[var(--text-primary)] truncate">
                  {telemetry.phaseLabel}
                  <span className="hidden sm:inline text-slate-400 dark:text-[var(--text-subtle)]"> · </span>
                  <span className="hidden sm:inline text-slate-600 dark:text-[var(--text-muted)]">
                    {telemetry.transitionTrail}
                  </span>
                </span>
                <span className="shrink-0 text-sky-700 dark:text-sky-400 font-semibold">
                  v={telemetry.velocity.speed.toFixed(2)}m/s
                  <span className="hidden sm:inline text-slate-500 dark:text-[var(--text-muted)] font-normal">
                    {' '}
                    · ({telemetry.position.x.toFixed(1)}, {telemetry.position.y.toFixed(1)},{' '}
                    {telemetry.position.z.toFixed(1)})
                  </span>
                </span>
              </div>

              <p className="hidden lg:block text-[10px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                {boundaryMeta.zoneLabel}: {boundaryMeta.keyBoundsLabel} ·{' '}
                {telemetry.vectorDirectionLabel}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
