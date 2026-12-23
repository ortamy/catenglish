export const FINAL_CTA_SKETCH_TIMELINE = {
  enterSec: 0.95,
  lookSec: 0.55,
  nudgeCount: 3,
  nudgeSingleSec: 0.55,
  get nudgeTotalSec(): number {
    return this.nudgeCount * this.nudgeSingleSec;
  },
  turnBackSec: 0.3,
  exitSec: 0.9,
  pauseSec: 4.8,
  get activeSec(): number {
    return (
      this.enterSec +
      this.lookSec +
      this.nudgeTotalSec +
      this.turnBackSec +
      this.exitSec
    );
  },
  get totalCycleSec(): number {
    return this.activeSec + this.pauseSec;
  },
} as const;

export type FinalCtaSketchPhase =
  | 'enter'
  | 'look'
  | 'nudge'
  | 'turnBack'
  | 'exit'
  | 'pause'
  | 'static';

export interface FinalCtaSketchLayoutParams {
  fovDeg: number;
  aspect: number;
  cameraZ: number;
  hostWidthPx: number;
  hostHeightPx: number;
  buttonLeftPx: number;
  buttonTopPx: number;
  buttonHeightPx: number;
}

export interface FinalCtaSketchLayout {
  halfW: number;
  halfH: number;
  catScale: number;
  offscreenLeftX: number;
  stopX: number;
  floorY: number;
  isNarrow: boolean;
  lookAtButtonPitch: number;
  pawReachPitch: number;
}

export interface FinalCtaSketchPose {
  visible: boolean;
  phase: FinalCtaSketchPhase;
  x: number;
  y: number;
  yaw: number;
  bodyTiltX: number;
  bodyRollZ: number;
  headYaw: number;
  headPitch: number;
  headRollZ: number;
  leftArmRotX: number;
  leftArmRotZ: number;
  rightArmRotX: number;
  rightArmRotZ: number;
  tailRotX: number;
  tailRotY: number;
  earWiggleZ: number;
  eyeScaleY: number;
  buttonNudgePxX: number;
  buttonNudgePxY: number;
  buttonNudgeRotDeg: number;
  shadowOpacity: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const k = 1 - clamp01(t);
  return 1 - k * k * k;
}

function easeInQuad(t: number): number {
  const k = clamp01(t);
  return k * k;
}

function easeInOutCubic(t: number): number {
  const k = clamp01(t);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes exact frustum-clamped stop & off-screen wrap coordinates so the
 * closeup cat runs in from completely beyond the left viewport edge and stops
 * right beside / below-left of the real CTA button across both 1440px and 390px.
 */
export function computeFinalCtaSketchLayout(
  params: FinalCtaSketchLayoutParams
): FinalCtaSketchLayout {
  const safeAspect = Math.max(0.5, params.aspect || 1.6);
  const safeW = Math.max(240, params.hostWidthPx || 390);
  const safeH = Math.max(160, params.hostHeightPx || 240);
  const isNarrow = safeW < 640;

  const fovRad = (params.fovDeg * Math.PI) / 180;
  const halfH = Math.tan(fovRad / 2) * Math.max(1.5, params.cameraZ);
  const halfW = halfH * safeAspect;

  const catScale = isNarrow ? 0.94 : 1.12;
  const floorY = isNarrow ? -0.32 : -0.14;

  // Cat width + tail extends ~1.15 units; keep spawn strictly beyond left frustum edge
  const offscreenLeftX = -halfW - 1.55 * catScale;

  // Button left edge converted to world X at z = 0
  const buttonLeftNorm = clamp01(params.buttonLeftPx / safeW);
  const btnLeftWorldX = (buttonLeftNorm - 0.5) * 2 * halfW;

  // On desktop stop cleanly left of the button; on narrow screens clamp inside safe frame
  const desiredStopX = isNarrow
    ? btnLeftWorldX - 0.42 * catScale
    : btnLeftWorldX - 0.62 * catScale;
  const minSafeX = -halfW + 0.88 * catScale;
  const stopX = Math.max(minSafeX, desiredStopX);

  const btnCenterYNorm = clamp01(
    (params.buttonTopPx + params.buttonHeightPx * 0.5) / safeH
  );
  // Higher button (smaller norm Y) makes cat tilt head & paw upward slightly more
  const upwardBias = clamp01(0.62 - btnCenterYNorm);
  const lookAtButtonPitch = isNarrow ? -0.2 - upwardBias * 0.14 : -0.06 - upwardBias * 0.12;
  const pawReachPitch = isNarrow ? -1.48 : -1.32;

  return {
    halfW,
    halfH,
    catScale,
    offscreenLeftX,
    stopX,
    floorY,
    isNarrow,
    lookAtButtonPitch,
    pawReachPitch,
  };
}

/**
 * Evaluates the closeup CTA sketch pose at `cycleTimeSec` inside
 * `[0, totalCycleSec)`. When `staticPose` is true (reduced-motion / static mode),
 * returns a crisp paused 3D pose with the cat stopped beside the button looking
 * directly at it with paw poised cleanly and zero button jitter.
 */
export function evaluateFinalCtaSketch(
  cycleTimeSec: number,
  layout: FinalCtaSketchLayout,
  staticPose = false
): FinalCtaSketchPose {
  const TL = FINAL_CTA_SKETCH_TIMELINE;
  const facingRightYaw = Math.PI / 2;
  const threeQuarterBtnYaw = 0.88;
  const facingLeftYaw = -Math.PI / 2;

  if (staticPose) {
    return {
      visible: true,
      phase: 'static',
      x: layout.stopX,
      y: layout.floorY,
      yaw: threeQuarterBtnYaw,
      bodyTiltX: 0.06,
      bodyRollZ: 0,
      headYaw: 0.28,
      headPitch: layout.lookAtButtonPitch,
      headRollZ: -0.05,
      leftArmRotX: -0.18,
      leftArmRotZ: 0.08,
      rightArmRotX: layout.pawReachPitch * 0.84,
      rightArmRotZ: 0.2,
      tailRotX: 0.12,
      tailRotY: 0.24,
      earWiggleZ: 0.05,
      eyeScaleY: 1,
      buttonNudgePxX: 0,
      buttonNudgePxY: 0,
      buttonNudgeRotDeg: 0,
      shadowOpacity: 1,
    };
  }

  const total = TL.totalCycleSec;
  const tCycle = ((cycleTimeSec % total) + total) % total;

  // 1. Run in from off-screen left to stopX beside the CTA button
  if (tCycle < TL.enterSec) {
    const u = clamp01(tCycle / TL.enterSec);
    const move = easeOutCubic(u);
    const strideFreq = tCycle * 16.5;
    const damp = 1 - easeInQuad(Math.max(0, (u - 0.72) / 0.28));
    const stride = Math.sin(strideFreq) * damp;
    const gallopHop = Math.abs(Math.sin(strideFreq)) * 0.075 * damp;

    return {
      visible: true,
      phase: 'enter',
      x: lerp(layout.offscreenLeftX, layout.stopX, move),
      y: layout.floorY + gallopHop,
      yaw: lerp(facingRightYaw, facingRightYaw - 0.24, Math.max(0, (u - 0.7) / 0.3)),
      bodyTiltX: lerp(0.18, 0.05, Math.max(0, (u - 0.65) / 0.35)),
      bodyRollZ: stride * 0.04,
      headYaw: lerp(0, 0.12, Math.max(0, (u - 0.65) / 0.35)),
      headPitch: lerp(-0.04, layout.lookAtButtonPitch * 0.5, u),
      headRollZ: 0,
      leftArmRotX: stride * 0.68,
      leftArmRotZ: 0.06,
      rightArmRotX: -stride * 0.68,
      rightArmRotZ: -0.06,
      tailRotX: 0.25,
      tailRotY: Math.sin(strideFreq * 0.6) * 0.34,
      earWiggleZ: Math.sin(strideFreq) * 0.06 * damp,
      eyeScaleY: 1,
      buttonNudgePxX: 0,
      buttonNudgePxY: 0,
      buttonNudgeRotDeg: 0,
      shadowOpacity: clamp01((move - 0.05) * 4),
    };
  }

  // 2. Stop, turn head & eyes directly onto the CTA button
  const afterEnter = tCycle - TL.enterSec;
  if (afterEnter < TL.lookSec) {
    const u = clamp01(afterEnter / TL.lookSec);
    const turn = easeInOutCubic(u);
    const perk = Math.sin(u * Math.PI);

    return {
      visible: true,
      phase: 'look',
      x: layout.stopX,
      y: layout.floorY + perk * 0.02,
      yaw: lerp(facingRightYaw - 0.24, threeQuarterBtnYaw, turn),
      bodyTiltX: lerp(0.05, 0.04, turn),
      bodyRollZ: -0.03 * turn,
      headYaw: lerp(0.12, 0.3, turn),
      headPitch: lerp(layout.lookAtButtonPitch * 0.5, layout.lookAtButtonPitch, turn),
      headRollZ: -0.07 * turn,
      leftArmRotX: lerp(0, -0.16, turn),
      leftArmRotZ: 0.08,
      rightArmRotX: lerp(0, -0.45, turn),
      rightArmRotZ: lerp(-0.06, 0.14, turn),
      tailRotX: 0.14,
      tailRotY: Math.sin(afterEnter * 5.2) * 0.24,
      earWiggleZ: 0.08 * perk,
      eyeScaleY: u > 0.55 && u < 0.78 ? 0.35 : 1,
      buttonNudgePxX: 0,
      buttonNudgePxY: 0,
      buttonNudgeRotDeg: 0,
      shadowOpacity: 1,
    };
  }

  // 3. Playfully paw / tug the button 3 times synchronously with button spring
  const afterLook = afterEnter - TL.lookSec;
  if (afterLook < TL.nudgeTotalSec) {
    const nudgeIdx = Math.min(
      TL.nudgeCount - 1,
      Math.floor(afterLook / TL.nudgeSingleSec)
    );
    const u = clamp01(
      (afterLook - nudgeIdx * TL.nudgeSingleSec) / TL.nudgeSingleSec
    );

    // Paw rises fast to contact button around u = 0.36 then retracts cleanly
    const strikeEnvelope =
      u < 0.74
        ? Math.pow(Math.sin((u / 0.74) * Math.PI), 1.3)
        : 0;

    // Button reacts right at paw impact (u >= 0.32) with damped horizontal + tilt spring
    let spring = 0;
    if (u >= 0.32) {
      const dtImpact = (u - 0.32) / 0.68;
      spring = Math.exp(-5.4 * dtImpact) * Math.sin(dtImpact * Math.PI * 3.1);
    }
    const amplitudeScale = nudgeIdx === 1 ? 1.08 : nudgeIdx === 2 ? 0.94 : 1;

    return {
      visible: true,
      phase: 'nudge',
      x: layout.stopX + strikeEnvelope * 0.045,
      y: layout.floorY + strikeEnvelope * 0.025,
      yaw: threeQuarterBtnYaw + strikeEnvelope * 0.08,
      bodyTiltX: 0.04 + strikeEnvelope * 0.1,
      bodyRollZ: -0.04 - strikeEnvelope * 0.04,
      headYaw: 0.3 + strikeEnvelope * 0.05,
      headPitch: layout.lookAtButtonPitch - strikeEnvelope * 0.04,
      headRollZ: -0.06 + Math.sin(u * Math.PI) * 0.04,
      leftArmRotX: -0.22 - strikeEnvelope * 0.18,
      leftArmRotZ: 0.1,
      rightArmRotX: lerp(-0.48, layout.pawReachPitch, strikeEnvelope),
      rightArmRotZ: lerp(0.14, 0.28, strikeEnvelope),
      tailRotX: 0.16,
      tailRotY: Math.sin(afterLook * 9.5) * 0.34,
      earWiggleZ: strikeEnvelope * 0.09,
      eyeScaleY: 1,
      buttonNudgePxX: spring * 8.5 * amplitudeScale,
      buttonNudgePxY: -Math.abs(spring) * 1.6 * amplitudeScale,
      buttonNudgeRotDeg: spring * 1.85 * amplitudeScale,
      shadowOpacity: 1,
    };
  }

  // 4. Crisp turn-around anticipation hop before sprinting off-screen
  const afterNudge = afterLook - TL.nudgeTotalSec;
  if (afterNudge < TL.turnBackSec) {
    const u = clamp01(afterNudge / TL.turnBackSec);
    const spin = easeInOutCubic(u);
    const hop = Math.sin(u * Math.PI) * 0.11;

    return {
      visible: true,
      phase: 'turnBack',
      x: layout.stopX - spin * 0.18,
      y: layout.floorY + hop,
      yaw: lerp(threeQuarterBtnYaw, facingLeftYaw, spin),
      bodyTiltX: lerp(0.06, 0.2, spin),
      bodyRollZ: Math.sin(u * Math.PI) * 0.1,
      headYaw: lerp(0.3, 0, spin),
      headPitch: lerp(layout.lookAtButtonPitch, -0.05, spin),
      headRollZ: 0,
      leftArmRotX: lerp(-0.22, 0.38, spin),
      leftArmRotZ: lerp(0.1, 0.06, spin),
      rightArmRotX: lerp(-0.48, -0.38, spin),
      rightArmRotZ: lerp(0.14, -0.06, spin),
      tailRotX: 0.28,
      tailRotY: Math.sin(u * Math.PI * 2) * 0.3,
      earWiggleZ: -0.08 * Math.sin(u * Math.PI),
      eyeScaleY: 1,
      buttonNudgePxX: 0,
      buttonNudgePxY: 0,
      buttonNudgeRotDeg: 0,
      shadowOpacity: 1,
    };
  }

  // 5. Bolt swiftly back out past left frame edge
  const afterTurn = afterNudge - TL.turnBackSec;
  if (afterTurn < TL.exitSec) {
    const u = clamp01(afterTurn / TL.exitSec);
    const dash = easeInQuad(u);
    const strideFreq = afterTurn * 20;
    const stride = Math.sin(strideFreq);

    return {
      visible: true,
      phase: 'exit',
      x: lerp(layout.stopX - 0.18, layout.offscreenLeftX, dash),
      y: layout.floorY + Math.abs(Math.sin(strideFreq)) * 0.085,
      yaw: facingLeftYaw,
      bodyTiltX: 0.22,
      bodyRollZ: stride * 0.05,
      headYaw: 0,
      headPitch: -0.04,
      headRollZ: 0,
      leftArmRotX: stride * 0.76,
      leftArmRotZ: 0.06,
      rightArmRotX: -stride * 0.76,
      rightArmRotZ: -0.06,
      tailRotX: 0.32,
      tailRotY: Math.sin(strideFreq * 0.7) * 0.4,
      earWiggleZ: Math.sin(strideFreq) * 0.07,
      eyeScaleY: 1,
      buttonNudgePxX: 0,
      buttonNudgePxY: 0,
      buttonNudgeRotDeg: 0,
      shadowOpacity: clamp01((1 - dash) * 4),
    };
  }

  // 6. Calm pause off-screen before the next cycle
  return {
    visible: false,
    phase: 'pause',
    x: layout.offscreenLeftX,
    y: layout.floorY,
    yaw: facingRightYaw,
    bodyTiltX: 0,
    bodyRollZ: 0,
    headYaw: 0,
    headPitch: 0,
    headRollZ: 0,
    leftArmRotX: 0,
    leftArmRotZ: 0,
    rightArmRotX: 0,
    rightArmRotZ: 0,
    tailRotX: 0,
    tailRotY: 0,
    earWiggleZ: 0,
    eyeScaleY: 1,
    buttonNudgePxX: 0,
    buttonNudgePxY: 0,
    buttonNudgeRotDeg: 0,
    shadowOpacity: 0,
  };
}
