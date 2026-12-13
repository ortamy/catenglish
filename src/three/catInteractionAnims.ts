import type { MeowlandItemId } from '../engine/meowlandInventoryEngine.ts';
import type { SocialInteractionEvent } from '../types/multiplayer.ts';

export type SocialAnimRole = 'actor' | 'target';

export interface ActiveSocialAnim {
  eventId: string;
  itemId: MeowlandItemId | null;
  role: SocialAnimRole;
  partnerX: number;
  partnerZ: number;
  startedAtMs: number;
  durationMs: number;
}

export interface SocialPoseResult {
  active: boolean;
  bodyOffsetY: number;
  bodyTiltX: number;
  headRotX: number;
  headRotZ: number;
  leftArmRotX: number;
  leftArmRotZ: number;
  rightArmRotX: number;
  rightArmRotZ: number;
  tailRotY: number;
  eyeScaleY: number;
  earWiggleZ: number;
  partnerYaw: number | null;
}

export interface CatJointTargets {
  bodyPivot: { position: { y: number }; rotation: { x: number } };
  headGroup: { rotation: { x: number; z: number } };
  leftArm: { rotation: { x: number; z: number } };
  rightArm: { rotation: { x: number; z: number } };
  leftEye: { scale: { y: number } };
  rightEye: { scale: { y: number } };
  leftEar: { rotation: { z: number } };
  rightEar: { rotation: { z: number } };
  tailPivot: { rotation: { y: number } };
}

export function getSocialAnimDurationMs(itemId: MeowlandItemId | null): number {
  switch (itemId) {
    case 'fish-treat':
    case 'espresso-cup':
    case 'yarn-ball':
      return 2100;
    case 'soft-brush':
    case 'ribbon-gift':
      return 2200;
    case 'snapshot-camera':
    case 'magnifier':
      return 1950;
    default:
      return 1750;
  }
}

export function createSocialAnimRecord(
  fx: SocialInteractionEvent,
  role: SocialAnimRole,
  partnerPos: { x: number; z: number },
  nowMs: number
): ActiveSocialAnim {
  return {
    eventId: fx.id,
    itemId: fx.itemId,
    role,
    partnerX: partnerPos.x,
    partnerZ: partnerPos.z,
    startedAtMs: nowMs,
    durationMs: getSocialAnimDurationMs(fx.itemId),
  };
}

export function isSocialAnimActive(anim: ActiveSocialAnim | null | undefined, nowMs: number): boolean {
  if (!anim) return false;
  const age = nowMs - anim.startedAtMs;
  return age >= 0 && age < anim.durationMs;
}

const NEUTRAL_POSE: SocialPoseResult = {
  active: false,
  bodyOffsetY: 0,
  bodyTiltX: 0,
  headRotX: 0,
  headRotZ: 0,
  leftArmRotX: 0,
  leftArmRotZ: 0,
  rightArmRotX: 0,
  rightArmRotZ: 0,
  tailRotY: 0,
  eyeScaleY: 1,
  earWiggleZ: 0,
  partnerYaw: null,
};

/**
 * Evaluates a synchronized, readable 3D cat-to-cat interaction pose for both
 * giver (`role: 'actor'`) and receiver (`role: 'target'`) across every
 * Meowland item (or `null` high-paw greeting).
 */
export function evaluateSocialPose(
  anim: ActiveSocialAnim | null | undefined,
  selfPos: { x: number; z: number },
  nowMs: number,
  reducedMotion = false
): SocialPoseResult {
  if (reducedMotion || !isSocialAnimActive(anim, nowMs) || !anim) {
    return NEUTRAL_POSE;
  }

  const t = Math.min(1, Math.max(0, (nowMs - anim.startedAtMs) / anim.durationMs));
  // Smooth ease-in / ease-out envelope so limbs return cleanly near ends
  const envelope = Math.sin(t * Math.PI);
  const dx = anim.partnerX - selfPos.x;
  const dz = anim.partnerZ - selfPos.z;
  const partnerYaw = Math.hypot(dx, dz) > 0.04 ? Math.atan2(dx, dz) : null;

  if (anim.itemId === 'fish-treat') {
    if (anim.role === 'actor') {
      return {
        active: true,
        bodyOffsetY: 0.02 * envelope,
        bodyTiltX: 0.14 * envelope,
        headRotX: 0.12 * Math.sin(t * Math.PI * 2),
        headRotZ: 0,
        leftArmRotX: 0,
        leftArmRotZ: 0,
        rightArmRotX: -1.06 * envelope,
        rightArmRotZ: 0.24 * envelope,
        tailRotY: Math.sin(t * Math.PI * 6) * 0.3,
        eyeScaleY: 1,
        earWiggleZ: 0.04 * Math.sin(t * Math.PI * 4),
        partnerYaw,
      };
    }
    const nibble = Math.max(0, Math.sin(t * Math.PI * 6));
    return {
      active: true,
      bodyOffsetY: Math.abs(Math.sin(t * Math.PI * 4)) * 0.065 * envelope,
      bodyTiltX: 0.1 * envelope,
      headRotX: (0.28 + nibble * 0.18) * envelope,
      headRotZ: Math.sin(t * Math.PI * 4) * 0.08 * envelope,
      leftArmRotX: -0.35 * envelope,
      leftArmRotZ: 0.12 * envelope,
      rightArmRotX: -0.35 * envelope,
      rightArmRotZ: -0.12 * envelope,
      tailRotY: Math.sin(t * Math.PI * 10) * 0.42,
      eyeScaleY: t > 0.2 && t < 0.85 ? 0.55 : 1,
      earWiggleZ: Math.sin(t * Math.PI * 8) * 0.1,
      partnerYaw,
    };
  }

  if (anim.itemId === 'espresso-cup') {
    if (anim.role === 'actor') {
      return {
        active: true,
        bodyOffsetY: 0.015 * envelope,
        bodyTiltX: 0.1 * envelope,
        headRotX: 0.14 * Math.sin(t * Math.PI * 2),
        headRotZ: 0.06 * envelope,
        leftArmRotX: 0,
        leftArmRotZ: 0,
        rightArmRotX: -0.96 * envelope,
        rightArmRotZ: 0.15 * envelope,
        tailRotY: Math.sin(t * Math.PI * 5) * 0.28,
        eyeScaleY: 1,
        earWiggleZ: 0.04 * envelope,
        partnerYaw,
      };
    }
    const sip = Math.max(0, Math.sin(t * Math.PI * 4));
    return {
      active: true,
      bodyOffsetY: 0.025 * Math.sin(t * Math.PI * 2) * envelope,
      bodyTiltX: 0.05 * envelope,
      headRotX: (-0.12 + sip * 0.22) * envelope,
      headRotZ: 0,
      leftArmRotX: -0.25 * envelope,
      leftArmRotZ: 0,
      rightArmRotX: -0.82 * envelope,
      rightArmRotZ: -0.18 * envelope,
      tailRotY: Math.sin(t * Math.PI * 6) * 0.34,
      eyeScaleY: t > 0.3 && t < 0.8 ? 0.48 : 1,
      earWiggleZ: Math.sin(t * Math.PI * 4) * 0.06,
      partnerYaw,
    };
  }

  if (anim.itemId === 'soft-brush') {
    if (anim.role === 'actor') {
      const sweep = Math.sin(t * Math.PI * 6);
      return {
        active: true,
        bodyOffsetY: 0.02 * Math.abs(sweep) * envelope,
        bodyTiltX: 0.12 * envelope,
        headRotX: 0.06 * envelope,
        headRotZ: sweep * 0.08 * envelope,
        leftArmRotX: -0.24 * envelope,
        leftArmRotZ: 0,
        rightArmRotX: -0.94 * envelope,
        rightArmRotZ: (0.28 + sweep * 0.44) * envelope,
        tailRotY: Math.sin(t * Math.PI * 5) * 0.25,
        eyeScaleY: 1,
        earWiggleZ: 0.04 * envelope,
        partnerYaw,
      };
    }
    // Receiver blissfully leans into brush strokes with half-closed purring eyes
    return {
      active: true,
      bodyOffsetY: -0.025 * envelope,
      bodyTiltX: -0.06 * envelope,
      headRotX: -0.06 * envelope,
      headRotZ: Math.sin(t * Math.PI * 4) * 0.22 * envelope,
      leftArmRotX: 0,
      leftArmRotZ: 0,
      rightArmRotX: 0,
      rightArmRotZ: 0,
      tailRotY: Math.sin(t * Math.PI * 4) * 0.34,
      eyeScaleY: t > 0.12 && t < 0.9 ? 0.32 : 1,
      earWiggleZ: Math.sin(t * Math.PI * 4) * 0.08,
      partnerYaw,
    };
  }

  if (anim.itemId === 'yarn-ball') {
    if (anim.role === 'actor') {
      // Windup (t<0.32) -> throw arc (0.32..0.75) -> playful cheer
      const throwPhase = t < 0.32 ? t / 0.32 : t < 0.72 ? (t - 0.32) / 0.4 : 1;
      const rightArmX =
        t < 0.32
          ? 0.42 * throwPhase
          : t < 0.72
            ? 0.42 - 1.68 * throwPhase
            : -1.26 * (1 - (t - 0.72) / 0.28);
      return {
        active: true,
        bodyOffsetY: t >= 0.32 && t <= 0.72 ? 0.07 * Math.sin(throwPhase * Math.PI) : 0,
        bodyTiltX: t < 0.32 ? -0.08 : 0.12 * envelope,
        headRotX: -0.08 * envelope,
        headRotZ: 0,
        leftArmRotX: -0.35 * envelope,
        leftArmRotZ: -0.25 * envelope,
        rightArmRotX: rightArmX,
        rightArmRotZ: 0.22 * envelope,
        tailRotY: Math.sin(t * Math.PI * 8) * 0.36,
        eyeScaleY: 1,
        earWiggleZ: 0.06 * envelope,
        partnerYaw,
      };
    }
    // Receiver crouches slightly then hops & bats playfully to catch yarn
    const catchPulse = t >= 0.34 && t <= 0.84 ? Math.sin(((t - 0.34) / 0.5) * Math.PI) : 0;
    const bat = Math.sin(t * Math.PI * 8);
    return {
      active: true,
      bodyOffsetY: t < 0.34 ? -0.04 : catchPulse * 0.24,
      bodyTiltX: t < 0.34 ? 0.12 : -0.06 * catchPulse,
      headRotX: -0.14 * envelope,
      headRotZ: bat * 0.1 * envelope,
      leftArmRotX: (-0.88 + bat * 0.3) * envelope,
      leftArmRotZ: -0.35 * catchPulse,
      rightArmRotX: (-0.88 - bat * 0.3) * envelope,
      rightArmRotZ: 0.35 * catchPulse,
      tailRotY: Math.sin(t * Math.PI * 10) * 0.44,
      eyeScaleY: 1,
      earWiggleZ: 0.1 * catchPulse,
      partnerYaw,
    };
  }

  if (anim.itemId === 'magnifier') {
    if (anim.role === 'actor') {
      return {
        active: true,
        bodyOffsetY: 0,
        bodyTiltX: 0.1 * envelope,
        headRotX: 0.08 * envelope,
        headRotZ: 0.2 * envelope,
        leftArmRotX: 0,
        leftArmRotZ: 0,
        rightArmRotX: -1.18 * envelope,
        rightArmRotZ: -0.22 * envelope,
        tailRotY: Math.sin(t * Math.PI * 4) * 0.24,
        eyeScaleY: 1,
        earWiggleZ: 0.05 * envelope,
        partnerYaw,
      };
    }
    return {
      active: true,
      bodyOffsetY: 0.03 * Math.abs(Math.sin(t * Math.PI * 2)),
      bodyTiltX: 0,
      headRotX: Math.sin(t * Math.PI * 4) * 0.15 * envelope,
      headRotZ: -0.26 * envelope,
      leftArmRotX: 0,
      leftArmRotZ: 0,
      rightArmRotX: -0.3 * envelope,
      rightArmRotZ: 0.2 * envelope,
      tailRotY: Math.sin(t * Math.PI * 5) * 0.3,
      eyeScaleY: 1,
      earWiggleZ: 0.09 * envelope,
      partnerYaw,
    };
  }

  if (anim.itemId === 'snapshot-camera') {
    if (anim.role === 'actor') {
      return {
        active: true,
        bodyOffsetY: 0,
        bodyTiltX: 0.06 * envelope,
        headRotX: 0.05 * envelope,
        headRotZ: 0.06 * envelope,
        leftArmRotX: -0.96 * envelope,
        leftArmRotZ: 0.2 * envelope,
        rightArmRotX: -1.14 * envelope,
        rightArmRotZ: -0.2 * envelope,
        tailRotY: Math.sin(t * Math.PI * 4) * 0.22,
        eyeScaleY: t > 0.42 && t < 0.56 ? 0.2 : 1,
        earWiggleZ: 0.05 * envelope,
        partnerYaw,
      };
    }
    const poseHop = t >= 0.35 && t <= 0.7 ? Math.sin(((t - 0.35) / 0.35) * Math.PI) * 0.18 : 0;
    return {
      active: true,
      bodyOffsetY: poseHop,
      bodyTiltX: 0,
      headRotX: -0.06 * envelope,
      headRotZ: -0.18 * envelope,
      leftArmRotX: -0.32 * envelope,
      leftArmRotZ: -0.26 * envelope,
      rightArmRotX: -0.58 * envelope,
      rightArmRotZ: (1.12 + Math.sin(t * Math.PI * 6) * 0.18) * envelope,
      tailRotY: Math.sin(t * Math.PI * 6) * 0.35,
      eyeScaleY: 1,
      earWiggleZ: 0.08 * envelope,
      partnerYaw,
    };
  }

  if (anim.itemId === 'ribbon-gift') {
    if (anim.role === 'actor') {
      return {
        active: true,
        bodyOffsetY: 0,
        bodyTiltX: 0.14 * envelope,
        headRotX: 0.26 * envelope,
        headRotZ: 0,
        leftArmRotX: -0.9 * envelope,
        leftArmRotZ: 0.24 * envelope,
        rightArmRotX: -0.9 * envelope,
        rightArmRotZ: -0.24 * envelope,
        tailRotY: Math.sin(t * Math.PI * 5) * 0.3,
        eyeScaleY: 1,
        earWiggleZ: 0.04 * envelope,
        partnerYaw,
      };
    }
    const thankHop = Math.abs(Math.sin(t * Math.PI * 3)) * 0.14 * envelope;
    return {
      active: true,
      bodyOffsetY: thankHop,
      bodyTiltX: 0.06 * envelope,
      headRotX: 0.18 * Math.sin(t * Math.PI * 4) * envelope,
      headRotZ: Math.sin(t * Math.PI * 2) * 0.1 * envelope,
      leftArmRotX: -0.72 * envelope,
      leftArmRotZ: 0.16 * envelope,
      rightArmRotX: -0.72 * envelope,
      rightArmRotZ: -0.16 * envelope,
      tailRotY: Math.sin(t * Math.PI * 10) * 0.42,
      eyeScaleY: t > 0.25 && t < 0.8 ? 0.52 : 1,
      earWiggleZ: 0.1 * envelope,
      partnerYaw,
    };
  }

  // Fallback (`null`): Synchronized cheerful high-paw greeting
  const wave = Math.sin(t * Math.PI * 6) * 0.24;
  return {
    active: true,
    bodyOffsetY: Math.abs(Math.sin(t * Math.PI * 2)) * 0.1 * envelope,
    bodyTiltX: 0.04 * envelope,
    headRotX: -0.06 * envelope,
    headRotZ: 0.1 * envelope * (anim.role === 'actor' ? 1 : -1),
    leftArmRotX: 0,
    leftArmRotZ: 0,
    rightArmRotX: -0.62 * envelope,
    rightArmRotZ: (1.06 + wave) * envelope,
    tailRotY: Math.sin(t * Math.PI * 6) * 0.36,
    eyeScaleY: 1,
    earWiggleZ: 0.06 * envelope,
    partnerYaw,
  };
}

/** Applies a solved social interaction pose to any CatRig joint hierarchy cleanly. */
export function applySocialPoseToRig(rig: CatJointTargets, pose: SocialPoseResult): void {
  rig.bodyPivot.position.y = pose.bodyOffsetY;
  rig.bodyPivot.rotation.x = pose.bodyTiltX;
  rig.headGroup.rotation.x = pose.headRotX;
  rig.headGroup.rotation.z = pose.headRotZ;
  rig.leftArm.rotation.x = pose.leftArmRotX;
  rig.leftArm.rotation.z = pose.leftArmRotZ;
  rig.rightArm.rotation.x = pose.rightArmRotX;
  rig.rightArm.rotation.z = pose.rightArmRotZ;
  rig.tailPivot.rotation.y = pose.tailRotY;
  rig.leftEye.scale.y = pose.eyeScaleY;
  rig.rightEye.scale.y = pose.eyeScaleY;
  rig.leftEar.rotation.z = pose.earWiggleZ;
  rig.rightEar.rotation.z = -pose.earWiggleZ;
}
