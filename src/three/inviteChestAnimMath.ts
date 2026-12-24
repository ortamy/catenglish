/**
 * Pure, allocation-free animation evaluator for the Invite & Earn 3D cat + chest banner.
 * Seamless 4.5s loop at 30fps target:
 *   0.00..0.26: Cat lifts chest smoothly with both paws from torso level to peak height.
 *   0.26..0.68: Lid hinges open, soft glow blooms, 5 stylized coins arc out and return inside.
 *   0.68..0.94: Lid closes gently, glow fades, cat lowers chest back to torso level.
 *   0.94..1.00: Calm settle matching t = 0 exactly.
 */

export const INVITE_CHEST_LOOP_SECONDS = 4.5;
export const INVITE_CHEST_TARGET_FPS = 30;
export const INVITE_CHEST_COIN_COUNT = 5;
export const INVITE_CHEST_STATIC_PHASE = 0.48;
export const INVITE_CHEST_BG_HEX = '#161e24';

export interface InviteChestCoinState {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  opacity: number;
}

export interface InviteChestFrameState {
  chestY: number;
  chestZ: number;
  chestTiltX: number;
  lidOpenRad: number;
  glowIntensity: number;
  bodyBobY: number;
  bodyLeanX: number;
  headPitch: number;
  headYaw: number;
  leftArmRotX: number;
  leftArmRotZ: number;
  rightArmRotX: number;
  rightArmRotZ: number;
  earPerk: number;
  tailSwayY: number;
  eyeScaleY: number;
  coins: InviteChestCoinState[];
}

interface CoinArcSpec {
  startDelay: number;
  duration: number;
  spreadX: number;
  apexY: number;
  spreadZ: number;
  spinTurns: number;
  tiltZ: number;
}

const COIN_ARC_SPECS: readonly CoinArcSpec[] = [
  { startDelay: 0.30, duration: 0.34, spreadX: -0.44, apexY: 0.56, spreadZ: 0.24, spinTurns: 1.5, tiltZ: 0.28 },
  { startDelay: 0.33, duration: 0.32, spreadX: -0.22, apexY: 0.68, spreadZ: 0.32, spinTurns: 2.0, tiltZ: 0.14 },
  { startDelay: 0.35, duration: 0.33, spreadX: 0.0, apexY: 0.76, spreadZ: 0.30, spinTurns: 1.75, tiltZ: -0.05 },
  { startDelay: 0.37, duration: 0.32, spreadX: 0.23, apexY: 0.66, spreadZ: 0.30, spinTurns: 2.0, tiltZ: -0.16 },
  { startDelay: 0.40, duration: 0.30, spreadX: 0.43, apexY: 0.53, spreadZ: 0.22, spinTurns: 1.5, tiltZ: -0.28 },
];

export function createInviteChestFrameState(): InviteChestFrameState {
  const coins: InviteChestCoinState[] = [];
  for (let i = 0; i < INVITE_CHEST_COIN_COUNT; i++) {
    coins.push({
      x: 0,
      y: 0,
      z: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      scale: 0,
      opacity: 0,
    });
  }
  return {
    chestY: 0.44,
    chestZ: 0.56,
    chestTiltX: 0,
    lidOpenRad: 0,
    glowIntensity: 0,
    bodyBobY: 0,
    bodyLeanX: 0,
    headPitch: 0,
    headYaw: 0,
    leftArmRotX: -1.02,
    leftArmRotZ: 0.38,
    rightArmRotX: -1.02,
    rightArmRotZ: -0.38,
    earPerk: 0,
    tailSwayY: 0,
    eyeScaleY: 1,
    coins,
  };
}

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a single frame of the seamless loop directly into `out` (zero allocations).
 */
export function evaluateInviteChestFrame(
  rawPhase01: number,
  reducedMotion: boolean,
  out: InviteChestFrameState
): InviteChestFrameState {
  const p = reducedMotion
    ? INVITE_CHEST_STATIC_PHASE
    : ((rawPhase01 % 1) + 1) % 1;

  // 1) Lift envelope: smoothly up (0.04..0.28), hold high (0.28..0.72), lower back (0.72..0.94)
  const liftUp = smoothstep(0.04, 0.28, p);
  const lowerDown = smoothstep(0.72, 0.94, p);
  const lift = clamp01(liftUp - lowerDown);

  // 2) Lid envelope: opens slightly after peak lift, closes cleanly before lowering
  const lidOpen = smoothstep(0.24, 0.36, p);
  const lidClose = smoothstep(0.66, 0.78, p);
  const lid = clamp01(lidOpen - lidClose);

  // 3) Soft inner glow follows lid opening gently (never harsh flashing)
  const glow = lid * (0.85 + 0.15 * Math.sin(p * Math.PI * 2 * 2));

  // Chest placement in cat bodyPivot local space (held cleanly between both paws)
  out.chestY = 0.44 + lift * 0.28;
  out.chestZ = 0.57 + lift * 0.05;
  out.chestTiltX = -0.04 - lift * 0.08 + lid * 0.06;
  out.lidOpenRad = -lid * 1.28; // Opens backward around rear hinge (~73 degrees)
  out.glowIntensity = glow;

  // Cat posture synced to chest lift
  const breathe = Math.sin(p * Math.PI * 2) * 0.015;
  out.bodyBobY = breathe + lift * 0.04;
  out.bodyLeanX = -lift * 0.06;
  out.headPitch = 0.08 - lift * 0.15;
  out.headYaw = Math.sin(p * Math.PI * 2) * 0.06;

  // Both paws cradle and lift the sides of the chest
  out.leftArmRotX = -0.96 - lift * 0.48;
  out.rightArmRotX = -0.96 - lift * 0.48;
  out.leftArmRotZ = 0.44 - lift * 0.08;
  out.rightArmRotZ = -0.44 + lift * 0.08;

  out.earPerk = lift * 0.14;
  out.tailSwayY = Math.sin(p * Math.PI * 2) * 0.24;

  // Gentle natural blink right after lowering (0.89..0.95)
  const blinkEnv =
    p >= 0.89 && p <= 0.95
      ? Math.sin(((p - 0.89) / 0.06) * Math.PI)
      : 0;
  out.eyeScaleY = 1 - blinkEnv * 0.88;

  // 4) Stylized coins arc gracefully upward and fan out, then return neatly inside the chest
  for (let i = 0; i < INVITE_CHEST_COIN_COUNT; i++) {
    const spec = COIN_ARC_SPECS[i];
    const coin = out.coins[i];
    const u = (p - spec.startDelay) / spec.duration;
    if (u <= 0 || u >= 1) {
      coin.x = 0;
      coin.y = 0.02;
      coin.z = 0;
      coin.rotX = 0;
      coin.rotY = 0;
      coin.rotZ = 0;
      coin.scale = 0.001;
      coin.opacity = 0;
      continue;
    }

    // Symmetric smooth arc: rises smoothly (0 -> 0.5), returns inside chest (0.5 -> 1)
    const arc = Math.sin(u * Math.PI);
    const outEase = Math.sin(u * Math.PI);
    const scaleEnv = smoothstep(0.0, 0.12, u) * (1 - smoothstep(0.86, 1.0, u));

    coin.x = spec.spreadX * outEase;
    coin.y = 0.04 + spec.apexY * arc;
    coin.z = spec.spreadZ * outEase * 0.65;
    coin.rotX = 0.25 * Math.cos(u * Math.PI * 2);
    coin.rotY = u * Math.PI * 2 * spec.spinTurns + i * 0.45;
    coin.rotZ = spec.tiltZ * outEase;
    coin.scale = 0.35 + 0.65 * scaleEnv;
    coin.opacity = scaleEnv;
  }

  return out;
}
