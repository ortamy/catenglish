import { Vec3Tuple } from './slowMoPhysicsEngine';

export type WordAssemblyBlockKind = 'prefix' | 'root' | 'suffix' | 'word' | 'letter';
export type WordAssemblyMode = 'morpheme' | 'sentence' | 'alphabet-explore' | 'alphabet-spell';
export type WordAssemblyDeliveryStyle = 'carry' | 'push';

export interface WordAssemblyBlockInput {
  id: string;
  text: string;
  kind: WordAssemblyBlockKind;
  meaning?: string;
  subText?: string;
  colorIndex?: number;
  sticker?: string;
  rimTab?: 'prefix-right' | 'suffix-left' | 'root-flat';
}

export interface WordAssemblyBlockLayout {
  id: string;
  text: string;
  kind: WordAssemblyBlockKind;
  meaning?: string;
  subText?: string;
  colorIndex?: number;
  sticker?: string;
  rimTab?: 'prefix-right' | 'suffix-left' | 'root-flat';
  scatterPos: Vec3Tuple;
  pedestalHeight: number;
  cubeSize: { w: number; h: number; d: number };
}

export interface WordAssemblySlotLayout {
  slotIndex: number;
  pos: Vec3Tuple;
  width: number;
}

export interface WordAssemblyPlan {
  mode: WordAssemblyMode;
  deliveryStyle: WordAssemblyDeliveryStyle;
  blocks: WordAssemblyBlockLayout[];
  slots: WordAssemblySlotLayout[];
  railWidth: number;
  railCenterZ: number;
  railTopY: number;
  camPos: Vec3Tuple;
  camTarget: Vec3Tuple;
}

export interface WordAssemblyCubePose {
  id: string;
  state: 'scattered' | 'carrying' | 'pushing' | 'snapping' | 'celebrating' | 'assembled';
  pos: Vec3Tuple;
  rotY: number;
  rotX?: number;
  rotZ?: number;
  scale: number;
  slotIndex: number | null;
}

export interface WordAssemblyFramePose {
  catPos: Vec3Tuple;
  catRotY: number;
  catPitch: number;
  catRoll: number;
  catArmReach: number;
  phaseLabel: string;
  boundaryBadge: string;
  activeBlockId: string | null;
  activeSlotIndex: number | null;
  isComplete: boolean;
  cubes: Record<string, WordAssemblyCubePose>;
}

const RAIL_CENTER_Z = -0.88;
const RAIL_TOP_Y = 0.30;
const CUBE_H = 0.42;
const CUBE_D = 0.42;
const IDLE_CAT_POS: Vec3Tuple = { x: 0, y: 0, z: 0.08 };

// Distinct 3D spatial scatter anchors around the cat at varied coordinates & pedestal heights
const SCATTER_ANCHORS: { x: number; z: number; pedestalHeight: number }[] = [
  { x: -1.16, z: 0.44, pedestalHeight: 0.0 },
  { x: 1.14, z: 0.36, pedestalHeight: 0.38 },
  { x: 0.08, z: 1.14, pedestalHeight: 0.16 },
  { x: -1.32, z: -0.14, pedestalHeight: 0.56 },
  { x: 1.32, z: -0.12, pedestalHeight: 0.52 },
  { x: -0.80, z: 1.02, pedestalHeight: 0.28 },
  { x: 0.88, z: 1.00, pedestalHeight: 0.0 },
  { x: 1.48, z: 0.68, pedestalHeight: 0.42 },
];

// Open-floor cheerful nursery arc in front of the cat for Kids Alphabet Explore (zero occlusion)
const ALPHABET_EXPLORE_ANCHORS: { x: number; z: number; pedestalHeight: number }[] = [
  { x: -1.34, z: 0.08, pedestalHeight: 0.16 },
  { x: -0.78, z: 0.86, pedestalHeight: 0.0 },
  { x: 0.02, z: 1.02, pedestalHeight: 0.0 },
  { x: 0.82, z: 0.86, pedestalHeight: 0.0 },
  { x: 1.34, z: 0.08, pedestalHeight: 0.16 },
  { x: 0.0, z: 0.34, pedestalHeight: 0.30 },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function computeCubeWidth(text: string, kind?: WordAssemblyBlockKind): number {
  if (kind === 'letter') return 0.54;
  const cleanLen = Math.max(2, text.trim().length);
  return Number(clamp(0.44 + cleanLen * 0.052, 0.52, 1.08).toFixed(3));
}

export function buildWordAssemblyPlan(
  inputs: WordAssemblyBlockInput[],
  mode: WordAssemblyMode,
  seed = 'word-assembly',
  options?: {
    deliveryStyle?: WordAssemblyDeliveryStyle;
    slotCount?: number;
  }
): WordAssemblyPlan {
  const safeInputs =
    inputs.length > 0
      ? inputs
      : [{ id: 'fallback-0', text: 'cat', kind: 'word' as const }];

  const isAlphabetExplore = mode === 'alphabet-explore';
  const deliveryStyle: WordAssemblyDeliveryStyle = options?.deliveryStyle ?? 'carry';
  const anchorPool = isAlphabetExplore ? ALPHABET_EXPLORE_ANCHORS : SCATTER_ANCHORS;

  const baseHash = hashString(seed);
  const anchorOrder = [...anchorPool.keys()];
  // Deterministic Fisher-Yates shuffle over the well-spaced anchors while keeping varied heights in the front 3
  for (let i = anchorOrder.length - 1; i > 0; i--) {
    const j = hashString(`${seed}:slot:${i}`) % (i + 1);
    const tmp = anchorOrder[i];
    anchorOrder[i] = anchorOrder[j];
    anchorOrder[j] = tmp;
  }
  // Ensure the first 3 blocks (typical morpheme case) always span distinct heights (low, mid, high)
  if (!isAlphabetExplore && safeInputs.length <= 3) {
    anchorOrder[0] = baseHash % 2 === 0 ? 0 : 6; // floor (0.0m)
    anchorOrder[1] = baseHash % 2 === 0 ? 1 : 3; // elevated (0.38m or 0.56m)
    anchorOrder[2] = baseHash % 2 === 0 ? 2 : 5; // low/mid step (0.16m or 0.28m)
  }

  let maxCubeWidth = 0.56;
  const cubeH = safeInputs[0]?.kind === 'letter' ? 0.50 : CUBE_H;
  const cubeD = safeInputs[0]?.kind === 'letter' ? 0.50 : CUBE_D;

  const blocks: WordAssemblyBlockLayout[] = safeInputs.map((item, idx) => {
    const w = computeCubeWidth(item.text, item.kind);
    if (w > maxCubeWidth) maxCubeWidth = w;

    const anchorIdx = isAlphabetExplore
      ? idx % anchorPool.length
      : anchorOrder[idx % anchorOrder.length];
    const ringTier = Math.floor(idx / anchorPool.length);
    const anchor = anchorPool[anchorIdx];

    const jitterSeed = hashString(`${seed}:${item.id}:${idx}`);
    const jitterScale = isAlphabetExplore ? 0.06 : 0.14;
    const jx = (((jitterSeed % 100) / 100) - 0.5) * jitterScale;
    const jz = ((((jitterSeed >> 7) % 100) / 100) - 0.5) * (isAlphabetExplore ? 0.06 : 0.12);

    const x = Number(clamp(anchor.x * (1 + ringTier * 0.22) + jx, -1.75, 1.75).toFixed(3));
    const z = Number(
      clamp(anchor.z + ringTier * 0.36 + jz, isAlphabetExplore ? -0.95 : -0.22, 1.38).toFixed(3)
    );
    const pedestalHeight = Number(anchor.pedestalHeight.toFixed(3));
    const blockH = item.kind === 'letter' ? 0.50 : CUBE_H;
    const blockD = item.kind === 'letter' ? 0.50 : CUBE_D;
    const centerY = Number((pedestalHeight + blockH / 2).toFixed(3));

    return {
      id: item.id,
      text: item.text,
      kind: item.kind,
      meaning: item.meaning,
      subText: item.subText,
      colorIndex: item.colorIndex,
      sticker: item.sticker,
      rimTab: item.rimTab,
      scatterPos: { x, y: centerY, z },
      pedestalHeight,
      cubeSize: { w, h: blockH, d: blockD },
    };
  });

  const resolvedSlotCount = isAlphabetExplore
    ? 0
    : options?.slotCount !== undefined
      ? Math.max(0, options.slotCount)
      : safeInputs.length;

  const slotStride = Number(clamp(maxCubeWidth + 0.08, 0.62, 1.14).toFixed(3));
  const totalSlotsWidth = resolvedSlotCount * slotStride;
  const startX = -((resolvedSlotCount - 1) * slotStride) / 2;

  const slots: WordAssemblySlotLayout[] = Array.from(
    { length: resolvedSlotCount },
    (_, slotIndex) => ({
      slotIndex,
      pos: {
        x: Number((startX + slotIndex * slotStride).toFixed(3)),
        y: Number((RAIL_TOP_Y + cubeH / 2).toFixed(3)),
        z: RAIL_CENTER_Z,
      },
      width: slotStride - 0.06,
    })
  );

  const railWidth =
    resolvedSlotCount > 0
      ? Number(Math.max(1.8, totalSlotsWidth + 0.32).toFixed(3))
      : 0;
  const wideSpan = safeInputs.length >= 4 || railWidth > 2.8;

  return {
    mode,
    deliveryStyle,
    blocks,
    slots,
    railWidth,
    railCenterZ: RAIL_CENTER_Z,
    railTopY: RAIL_TOP_Y,
    camPos: isAlphabetExplore
      ? { x: 0.38, y: 2.35, z: 4.45 }
      : wideSpan
        ? { x: 0.32, y: 2.55, z: 5.05 }
        : { x: 0.48, y: 2.28, z: 4.55 },
    camTarget: isAlphabetExplore
      ? { x: 0, y: 0.58, z: 0.1 }
      : { x: 0, y: 0.62, z: 0.02 },
  };
}

function getCatWaitPosForSlot(slot: WordAssemblySlotLayout | undefined): Vec3Tuple {
  if (!slot) return IDLE_CAT_POS;
  return {
    x: Number(clamp(slot.pos.x * 0.45, -0.7, 0.7).toFixed(3)),
    y: 0,
    z: -0.08,
  };
}

function evaluateExploreCubeStep(params: {
  plan: WordAssemblyPlan;
  activeBlock: WordAssemblyBlockLayout;
  stepProgress: number;
}): WordAssemblyFramePose {
  const { plan, activeBlock, stepProgress } = params;
  const p = clamp(stepProgress, 0, 1);

  const cubes: Record<string, WordAssemblyCubePose> = {};
  for (const b of plan.blocks) {
    cubes[b.id] = {
      id: b.id,
      state: 'scattered',
      pos: { ...b.scatterPos },
      rotY: 0,
      rotX: 0,
      rotZ: 0,
      scale: 1,
      slotIndex: null,
    };
  }

  const startPos: Vec3Tuple = { x: 0, y: 0, z: -0.52 };
  const dx = activeBlock.scatterPos.x - startPos.x;
  const dz = activeBlock.scatterPos.z - startPos.z;
  const yawToBlock = Math.atan2(dx, dz);
  const standX = lerp(startPos.x, activeBlock.scatterPos.x, 0.56);
  const standZ = lerp(startPos.z, activeBlock.scatterPos.z, 0.56);
  const standY = Math.max(0, activeBlock.pedestalHeight * 0.25);

  let catPos: Vec3Tuple = { ...startPos };
  let catRotY = yawToBlock;
  let catPitch = 0;
  let catRoll = 0;
  let catArmReach = 0;
  let phaseLabel = 'Trotting to Letter';
  const boundaryBadge = `Letter ${activeBlock.text}`;

  if (p < 0.42) {
    const t = smoothstep(p / 0.42);
    const hop = Math.sin(t * Math.PI) * 0.2 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.04;
    catPos = {
      x: lerp(startPos.x, standX, t),
      y: lerp(startPos.y, standY, t) + hop,
      z: lerp(startPos.z, standZ, t),
    };
    catRotY = lerpAngle(0.14, yawToBlock, Math.min(1, t * 2.2));
    catPitch = -0.08 * Math.sin(t * Math.PI);
    catArmReach = smoothstep(Math.max(0, (p - 0.22) / 0.2));
    phaseLabel = `Running to "${activeBlock.text}"`;
  } else if (p < 0.84) {
    const t = smoothstep((p - 0.42) / 0.42);
    const bounce = Math.sin(t * Math.PI);
    catPos = {
      x: standX,
      y: standY + bounce * 0.16,
      z: standZ,
    };
    catRotY = lerpAngle(yawToBlock, 0.14, t * 0.65);
    catPitch = -0.08 * bounce;
    catRoll = Math.sin(t * Math.PI * 2) * 0.06;
    catArmReach = 0.85 * Math.sin(t * Math.PI);
    phaseLabel = `Sounding "${activeBlock.text}"`;

    cubes[activeBlock.id] = {
      id: activeBlock.id,
      state: 'celebrating',
      pos: {
        x: activeBlock.scatterPos.x,
        y: activeBlock.scatterPos.y + bounce * 0.32,
        z: activeBlock.scatterPos.z,
      },
      rotY: t * Math.PI * 2,
      rotX: Math.sin(t * Math.PI) * 0.16,
      rotZ: Math.sin(t * Math.PI * 2) * 0.08,
      scale: 1 + bounce * 0.16,
      slotIndex: null,
    };
  } else {
    const t = smoothstep((p - 0.84) / 0.16);
    const settle = Math.sin(t * Math.PI) * 0.05;
    catPos = {
      x: standX,
      y: standY + settle * 1.4,
      z: standZ,
    };
    catRotY = 0.16;
    catRoll = 0;
    catArmReach = 0.25 * (1 - t);
    phaseLabel = `Letter "${activeBlock.text}" Ready`;

    cubes[activeBlock.id] = {
      id: activeBlock.id,
      state: 'celebrating',
      pos: {
        x: activeBlock.scatterPos.x,
        y: activeBlock.scatterPos.y + settle,
        z: activeBlock.scatterPos.z,
      },
      rotY: 0,
      rotX: 0,
      rotZ: 0,
      scale: 1.06,
      slotIndex: null,
    };
  }

  return {
    catPos,
    catRotY,
    catPitch,
    catRoll,
    catArmReach,
    phaseLabel,
    boundaryBadge,
    activeBlockId: activeBlock.id,
    activeSlotIndex: null,
    isComplete: p >= 0.84,
    cubes,
  };
}

export function evaluateWordAssemblyStep(params: {
  plan: WordAssemblyPlan;
  collectedIds: string[];
  stepIndex: number;
  stepProgress: number;
}): WordAssemblyFramePose {
  const { plan, collectedIds, stepIndex, stepProgress } = params;
  const p = clamp(stepProgress, 0, 1);

  if (plan.mode === 'alphabet-explore') {
    const activeId = collectedIds[collectedIds.length - 1];
    const activeBlock = activeId ? plan.blocks.find((b) => b.id === activeId) : undefined;
    if (activeBlock) {
      return evaluateExploreCubeStep({ plan, activeBlock, stepProgress: p });
    }
  }

  const cubes: Record<string, WordAssemblyCubePose> = {};
  for (const b of plan.blocks) {
    cubes[b.id] = {
      id: b.id,
      state: 'scattered',
      pos: { ...b.scatterPos },
      rotY: 0,
      rotX: 0,
      rotZ: 0,
      scale: 1,
      slotIndex: null,
    };
  }

  // Place already-collected blocks before stepIndex cleanly in their slots
  const safeStepIdx = clamp(stepIndex, 0, Math.max(0, collectedIds.length - 1));
  for (let i = 0; i < safeStepIdx && i < collectedIds.length; i++) {
    const id = collectedIds[i];
    const slot = plan.slots[i];
    if (cubes[id] && slot) {
      cubes[id] = {
        id,
        state: 'assembled',
        pos: { ...slot.pos },
        rotY: 0,
        rotX: 0,
        rotZ: 0,
        scale: 1,
        slotIndex: i,
      };
    }
  }

  // If no blocks have been collected yet, cat stands attentively looking at the scattered field
  if (collectedIds.length === 0) {
    const idlePos: Vec3Tuple =
      plan.mode === 'alphabet-explore' ? { x: 0, y: 0, z: -0.52 } : { ...IDLE_CAT_POS };
    const firstBlock = plan.blocks[0];
    const lookAngle = firstBlock
      ? Math.atan2(firstBlock.scatterPos.x - idlePos.x, firstBlock.scatterPos.z - idlePos.z)
      : 0.14;
    return {
      catPos: idlePos,
      catRotY: lookAngle * 0.35,
      catPitch: 0,
      catRoll: 0,
      catArmReach: 0,
      phaseLabel: 'Ready to Collect',
      boundaryBadge: 'Scatter Field',
      activeBlockId: null,
      activeSlotIndex: null,
      isComplete: false,
      cubes,
    };
  }

  const activeId = collectedIds[safeStepIdx];
  const activeBlock = plan.blocks.find((b) => b.id === activeId);
  const targetSlot = plan.slots[safeStepIdx];

  if (!activeBlock || !targetSlot) {
    return {
      catPos: { ...IDLE_CAT_POS },
      catRotY: 0.1,
      catPitch: 0,
      catRoll: 0,
      catArmReach: 0,
      phaseLabel: 'Assembled',
      boundaryBadge: 'Rail Complete',
      activeBlockId: null,
      activeSlotIndex: null,
      isComplete: plan.slots.length > 0 && collectedIds.length >= plan.slots.length,
      cubes,
    };
  }

  const prevSlot = safeStepIdx > 0 ? plan.slots[safeStepIdx - 1] : undefined;
  const startCatPos = safeStepIdx === 0 ? IDLE_CAT_POS : getCatWaitPosForSlot(prevSlot);
  const endCatPos = getCatWaitPosForSlot(targetSlot);

  const dxToBlock = activeBlock.scatterPos.x - startCatPos.x;
  const dzToBlock = activeBlock.scatterPos.z - startCatPos.z;
  const yawToBlock = Math.atan2(dxToBlock, dzToBlock);

  const dxToSlot = targetSlot.pos.x - activeBlock.scatterPos.x;
  const dzToSlot = targetSlot.pos.z - activeBlock.scatterPos.z;
  const distToSlot = Math.max(0.01, Math.hypot(dxToSlot, dzToSlot));
  const yawToSlot = Math.atan2(dxToSlot, dzToSlot);

  const targetCountForComplete =
    plan.slots.length > 0 ? plan.slots.length : plan.blocks.length;
  const isFinalBlock =
    collectedIds.length >= targetCountForComplete &&
    safeStepIdx === collectedIds.length - 1;

  // Push-delivery physics: cat runs behind the cube, leans forward, and slides/pushes it into the slot!
  if (plan.deliveryStyle === 'push') {
    const dirX = dxToSlot / distToSlot;
    const dirZ = dzToSlot / distToSlot;
    const behindX = clamp(activeBlock.scatterPos.x - dirX * 0.44, -1.85, 1.85);
    const behindZ = clamp(activeBlock.scatterPos.z - dirZ * 0.44, -0.3, 1.55);
    const pushEndCatX = clamp(targetSlot.pos.x - dirX * 0.36, -1.5, 1.5);
    const pushEndCatZ = clamp(targetSlot.pos.z - dirZ * 0.44, -0.5, 1.2);
    const floorSlideY = activeBlock.cubeSize.h / 2;

    let catPos: Vec3Tuple = { ...startCatPos };
    let catRotY = yawToBlock;
    let catPitch = 0;
    let catRoll = 0;
    let catArmReach = 0;
    let phaseLabel = 'Getting Behind Cube';
    let boundaryBadge = `Target: ${activeBlock.text}`;

    if (p < 0.36) {
      const t = smoothstep(p / 0.36);
      const hop = Math.sin(t * Math.PI) * 0.2 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.04;
      catPos = {
        x: lerp(startCatPos.x, behindX, t),
        y: hop,
        z: lerp(startCatPos.z, behindZ, t),
      };
      catRotY = lerpAngle(0.15, yawToSlot, t);
      catPitch = -0.05;
      catArmReach = smoothstep(Math.max(0, (p - 0.18) / 0.18));
      phaseLabel = 'Lining Up Push';
      boundaryBadge = `Push "${activeBlock.text}"`;
    } else if (p < 0.86) {
      const t = smoothstep((p - 0.36) / 0.5);
      const slideT = smoothstep(Math.min(1, t / 0.82));
      const liftToRailT = smoothstep(Math.max(0, (t - 0.72) / 0.28));
      const stride = Math.abs(Math.sin(t * Math.PI * 3)) * 0.05;

      catPos = {
        x: lerp(behindX, pushEndCatX, t),
        y: stride,
        z: lerp(behindZ, pushEndCatZ, t),
      };
      catRotY = yawToSlot;
      catPitch = 0.22;
      catRoll = Math.sin(t * Math.PI * 4) * 0.06;
      catArmReach = 0.94;
      phaseLabel = 'Pushing Cube to Slot';
      boundaryBadge = `Slot ${safeStepIdx + 1}/${plan.slots.length}`;

      const preRailY = lerp(activeBlock.scatterPos.y, floorSlideY, Math.min(1, t * 3.5));
      const railHop = Math.sin(liftToRailT * Math.PI) * 0.18;
      const cubeY = lerp(preRailY, targetSlot.pos.y, liftToRailT) + railHop;

      cubes[activeBlock.id] = {
        id: activeBlock.id,
        state: 'pushing',
        pos: {
          x: lerp(activeBlock.scatterPos.x, targetSlot.pos.x, slideT),
          y: cubeY,
          z: lerp(activeBlock.scatterPos.z, targetSlot.pos.z, slideT),
        },
        rotY: Math.sin(t * Math.PI * 3) * 0.08,
        rotX: -Math.sin(t * Math.PI) * 0.16 * (1 - liftToRailT),
        rotZ: Math.sin(t * Math.PI * 4) * 0.07 * (1 - liftToRailT),
        scale: 1.04,
        slotIndex: safeStepIdx,
      };
    } else {
      const t = smoothstep((p - 0.86) / 0.14);
      const slotSettle = Math.sin(t * Math.PI) * 0.06;
      const finalCelebrateHop = isFinalBlock ? Math.sin(t * Math.PI) * 0.28 : 0;

      catPos = {
        x: lerp(pushEndCatX, endCatPos.x, t),
        y: finalCelebrateHop,
        z: lerp(pushEndCatZ, endCatPos.z, t),
      };
      catRotY = lerpAngle(yawToSlot, 0.12, t);
      catRoll = isFinalBlock ? Math.sin(t * Math.PI * 2) * 0.09 : 0;
      catArmReach = 0;
      phaseLabel = isFinalBlock ? 'Word Assembled' : 'Locked in Slot';
      boundaryBadge = isFinalBlock
        ? `Complete (${plan.slots.length}/${plan.slots.length})`
        : `Slot ${safeStepIdx + 1} Locked`;

      cubes[activeBlock.id] = {
        id: activeBlock.id,
        state: 'assembled',
        pos: {
          x: targetSlot.pos.x,
          y: targetSlot.pos.y + slotSettle,
          z: targetSlot.pos.z,
        },
        rotY: 0,
        rotX: 0,
        rotZ: 0,
        scale: 1 + Math.sin(t * Math.PI) * 0.06,
        slotIndex: safeStepIdx,
      };
    }

    return {
      catPos,
      catRotY,
      catPitch,
      catRoll,
      catArmReach,
      phaseLabel,
      boundaryBadge,
      activeBlockId: activeBlock.id,
      activeSlotIndex: safeStepIdx,
      isComplete: isFinalBlock && p >= 0.94,
      cubes,
    };
  }

  const pickupCatStandY = Math.max(0, activeBlock.scatterPos.y - 0.36);

  let catPos: Vec3Tuple = { ...startCatPos };
  let catRotY = yawToBlock;
  let catPitch = 0;
  let catRoll = 0;
  let catArmReach = 0;
  let phaseLabel = 'Approaching Cube';
  let boundaryBadge = `Target: ${activeBlock.text}`;

  if (p < 0.44) {
    // Phase 1: Turn, run & leap toward the scattered cube's coordinates/height
    const t = smoothstep(p / 0.44);
    const hopHeight = activeBlock.pedestalHeight * 0.55 + 0.24;
    const stride = Math.sin(t * Math.PI) * hopHeight + Math.abs(Math.sin(t * Math.PI * 2)) * 0.05;
    catPos = {
      x: lerp(startCatPos.x, activeBlock.scatterPos.x * 0.86, t),
      y: lerp(startCatPos.y, pickupCatStandY, t) + stride,
      z: lerp(startCatPos.z, activeBlock.scatterPos.z * 0.86, t),
    };
    catRotY = lerpAngle(0.15, yawToBlock, Math.min(1, t * 2.4));
    catPitch = -0.08 * Math.sin(t * Math.PI);
    catArmReach = smoothstep(Math.max(0, (p - 0.24) / 0.2));
    phaseLabel = activeBlock.pedestalHeight > 0.25 ? 'Leaping to Cube' : 'Moving to Cube';
    boundaryBadge = `Picking "${activeBlock.text}"`;
  } else if (p < 0.54) {
    // Phase 2: Pickup contact & lift
    const t = smoothstep((p - 0.44) / 0.1);
    catPos = {
      x: activeBlock.scatterPos.x * 0.86,
      y: lerp(pickupCatStandY, pickupCatStandY * 0.6, t),
      z: activeBlock.scatterPos.z * 0.86,
    };
    catRotY = lerpAngle(yawToBlock, yawToSlot, t * 0.5);
    catPitch = -0.1;
    catArmReach = 1.0;
    phaseLabel = 'Picked Up Cube';
    boundaryBadge = `Carrying "${activeBlock.text}"`;

    cubes[activeBlock.id] = {
      id: activeBlock.id,
      state: 'carrying',
      pos: {
        x: lerp(activeBlock.scatterPos.x, catPos.x + Math.sin(catRotY) * 0.24, t),
        y: lerp(activeBlock.scatterPos.y, catPos.y + 0.72, t),
        z: lerp(activeBlock.scatterPos.z, catPos.z + Math.cos(catRotY) * 0.24, t),
      },
      rotY: catRotY * 0.35,
      scale: 1.06,
      slotIndex: safeStepIdx,
    };
  } else if (p < 0.9) {
    // Phase 3: Launch/deliver cube along a clear parabolic arc into the assembly slot
    const t = smoothstep((p - 0.54) / 0.36);
    const catBounce = Math.sin(t * Math.PI) * 0.14;
    catPos = {
      x: lerp(activeBlock.scatterPos.x * 0.86, endCatPos.x, t),
      y: lerp(pickupCatStandY * 0.6, endCatPos.y, t) + catBounce,
      z: lerp(activeBlock.scatterPos.z * 0.86, endCatPos.z, t),
    };
    catRotY = lerpAngle(yawToSlot, Math.atan2(targetSlot.pos.x - endCatPos.x, targetSlot.pos.z - endCatPos.z), t);
    catPitch = -0.06;
    catArmReach = 1 - t * 0.85;
    phaseLabel = 'Delivering to Slot';
    boundaryBadge = `Slot ${safeStepIdx + 1}/${plan.slots.length}`;

    const arcPeak = Math.max(activeBlock.scatterPos.y + 0.45, targetSlot.pos.y + 0.58);
    const arcY = lerp(pickupCatStandY + 0.72, targetSlot.pos.y, t) + Math.sin(t * Math.PI) * (arcPeak - targetSlot.pos.y);

    cubes[activeBlock.id] = {
      id: activeBlock.id,
      state: 'snapping',
      pos: {
        x: lerp(activeBlock.scatterPos.x * 0.86, targetSlot.pos.x, t),
        y: arcY,
        z: lerp(activeBlock.scatterPos.z * 0.86, targetSlot.pos.z, t),
      },
      rotY: (1 - t) * 0.4,
      scale: lerp(1.06, 1.0, t),
      slotIndex: safeStepIdx,
    };
  } else {
    // Phase 4: Snap settle + optional final word completion celebration hop
    const t = smoothstep((p - 0.9) / 0.1);
    const slotSettle = Math.sin(t * Math.PI) * 0.05;
    const finalCelebrateHop = isFinalBlock ? Math.sin(t * Math.PI) * 0.24 : 0;

    catPos = {
      x: endCatPos.x,
      y: endCatPos.y + finalCelebrateHop,
      z: endCatPos.z,
    };
    catRotY = isFinalBlock ? lerpAngle(catRotY, 0.1, t) : 0.12;
    catRoll = isFinalBlock ? Math.sin(t * Math.PI * 2) * 0.08 : 0;
    catArmReach = 0;
    phaseLabel = isFinalBlock ? 'Word Assembled' : 'Locked in Slot';
    boundaryBadge = isFinalBlock
      ? `Complete (${plan.slots.length}/${plan.slots.length})`
      : `Slot ${safeStepIdx + 1} Locked`;

    cubes[activeBlock.id] = {
      id: activeBlock.id,
      state: 'assembled',
      pos: {
        x: targetSlot.pos.x,
        y: targetSlot.pos.y + slotSettle,
        z: targetSlot.pos.z,
      },
      rotY: 0,
      scale: 1 + Math.sin(t * Math.PI) * 0.05,
      slotIndex: safeStepIdx,
    };
  }

  return {
    catPos,
    catRotY,
    catPitch,
    catRoll,
    catArmReach,
    phaseLabel,
    boundaryBadge,
    activeBlockId: activeBlock.id,
    activeSlotIndex: safeStepIdx,
    isComplete: isFinalBlock && p >= 0.95,
    cubes,
  };
}

export function evaluateWordAssemblyTimeline(params: {
  plan: WordAssemblyPlan;
  collectedIds: string[];
  progress: number;
  singleStepMode?: boolean;
}): WordAssemblyFramePose {
  const { plan, collectedIds, progress, singleStepMode = false } = params;
  const p = clamp(progress, 0, 1);

  if (collectedIds.length === 0) {
    return evaluateWordAssemblyStep({
      plan,
      collectedIds,
      stepIndex: 0,
      stepProgress: 1,
    });
  }

  if (singleStepMode || plan.mode === 'alphabet-explore') {
    return evaluateWordAssemblyStep({
      plan,
      collectedIds,
      stepIndex: collectedIds.length - 1,
      stepProgress: p,
    });
  }

  const totalSteps = collectedIds.length;
  const scaled = p * totalSteps;
  const stepIndex = Math.min(totalSteps - 1, Math.floor(scaled));
  const localProgress = p >= 1 ? 1 : scaled - stepIndex;

  return evaluateWordAssemblyStep({
    plan,
    collectedIds,
    stepIndex,
    stepProgress: localProgress,
  });
}
