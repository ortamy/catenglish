import type { GameModeId } from '../engine/gamesCatalog';
import type { CatOutfitId, CatPersonaId } from '../types/learning';

export type GameModePortraitPropKind =
  | 'compass-island'
  | 'mic-wave'
  | 'social-orbs'
  | 'physics-shapes'
  | 'magnifying-glass'
  | 'letter-cubes'
  | 'clapperboard-spotlight'
  | 'lightning-crest'
  | 'quiz-board';

export interface GameModePortraitSpec {
  modeId: GameModeId;
  persona: CatPersonaId;
  outfits: CatOutfitId[];
  propKind: GameModePortraitPropKind;
  frameClassName: string;
  fallbackIconClassName: string;
  keyLightHex: number;
  fillLightHex: number;
  rimLightHex: number;
  accentHex: number;
  secondaryAccentHex: number;
  baseYaw: number;
  basePitch: number;
  cameraY: number;
  lookAtY: number;
  cameraZ: number;
}

export interface GameModePortraitPose {
  rootYaw: number;
  rootY: number;
  rootPitch: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  leftEarRoll: number;
  rightEarRoll: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  eyeScaleY: number;
  propBob: number;
  propSpin: number;
  propRock: number;
  propPulse: number;
}

export const GAME_MODE_PORTRAIT_SPECS: Record<GameModeId, GameModePortraitSpec> = {
  town: {
    modeId: 'town',
    persona: 'classic',
    outfits: ['explorer-hat', 'sailor-scarf', 'explorer-pack'],
    propKind: 'compass-island',
    frameClassName:
      'bg-gradient-to-br from-emerald-50 via-teal-50/90 to-amber-50/85 dark:bg-none dark:bg-[#161e24] border border-emerald-200/80 dark:border-emerald-500/35 shadow-xs',
    fallbackIconClassName: 'text-emerald-700',
    keyLightHex: 0xfff8eb,
    fillLightHex: 0x99f6e4,
    rimLightHex: 0xfde68a,
    accentHex: 0x10b981,
    secondaryAccentHex: 0xf59e0b,
    baseYaw: 0.24,
    basePitch: 0.04,
    cameraY: 1.34,
    lookAtY: 1.06,
    cameraZ: 2.34,
  },
  talk: {
    modeId: 'talk',
    persona: 'classic',
    outfits: ['headphones', 'mint-scarf'],
    propKind: 'mic-wave',
    frameClassName:
      'bg-gradient-to-br from-sky-50 via-cyan-50/90 to-indigo-50/80 dark:bg-none dark:bg-[#161e24] border border-sky-200/80 dark:border-sky-500/35 shadow-xs',
    fallbackIconClassName: 'text-sky-700',
    keyLightHex: 0xf8fafc,
    fillLightHex: 0x7dd3fc,
    rimLightHex: 0xa5f3fc,
    accentHex: 0x0ea5e9,
    secondaryAccentHex: 0x2dd4bf,
    baseYaw: -0.18,
    basePitch: 0.03,
    cameraY: 1.35,
    lookAtY: 1.08,
    cameraZ: 2.26,
  },
  multiplayer: {
    modeId: 'multiplayer',
    persona: 'classic',
    outfits: ['navy-beret', 'dapper-bowtie', 'pastel-cardigan'],
    propKind: 'social-orbs',
    frameClassName:
      'bg-gradient-to-br from-teal-50 via-emerald-50/85 to-rose-50/75 dark:bg-none dark:bg-[#161e24] border border-teal-200/80 dark:border-teal-500/35 shadow-xs',
    fallbackIconClassName: 'text-teal-700',
    keyLightHex: 0xfffaf5,
    fillLightHex: 0x6ee7b7,
    rimLightHex: 0xfda4af,
    accentHex: 0x14b8a6,
    secondaryAccentHex: 0xfb7185,
    baseYaw: -0.14,
    basePitch: 0.03,
    cameraY: 1.32,
    lookAtY: 1.04,
    cameraZ: 2.32,
  },
  lab: {
    modeId: 'lab',
    persona: 'classic',
    outfits: ['pilot-goggles', 'mountain-vest'],
    propKind: 'physics-shapes',
    frameClassName:
      'bg-gradient-to-br from-amber-50 via-orange-50/85 to-yellow-50/80 dark:bg-none dark:bg-[#161e24] border border-amber-200/80 dark:border-amber-500/35 shadow-xs',
    fallbackIconClassName: 'text-amber-700',
    keyLightHex: 0xfffbeb,
    fillLightHex: 0xfed7aa,
    rimLightHex: 0xfde047,
    accentHex: 0xf59e0b,
    secondaryAccentHex: 0xea580c,
    baseYaw: 0.2,
    basePitch: 0.04,
    cameraY: 1.35,
    lookAtY: 1.07,
    cameraZ: 2.34,
  },
  detective: {
    modeId: 'detective',
    persona: 'classic',
    outfits: ['detective-cap', 'detective-trench'],
    propKind: 'magnifying-glass',
    frameClassName:
      'bg-gradient-to-br from-violet-50 via-indigo-50/90 to-slate-100/80 dark:bg-none dark:bg-[#161e24] border border-violet-200/80 dark:border-violet-500/35 shadow-xs',
    fallbackIconClassName: 'text-violet-700',
    keyLightHex: 0xf8fafc,
    fillLightHex: 0xc4b5fd,
    rimLightHex: 0xa5b4fc,
    accentHex: 0x7c3aed,
    secondaryAccentHex: 0x4f46e5,
    baseYaw: 0.22,
    basePitch: 0.05,
    cameraY: 1.34,
    lookAtY: 1.06,
    cameraZ: 2.32,
  },
  alphabet: {
    modeId: 'alphabet',
    persona: 'pink-teacher',
    outfits: ['pastel-cuffs'],
    propKind: 'letter-cubes',
    frameClassName:
      'bg-gradient-to-br from-rose-50 via-pink-50/85 to-amber-50/65 dark:bg-none dark:bg-[#161e24] border border-rose-200/80 dark:border-rose-500/35 shadow-xs',
    fallbackIconClassName: 'text-rose-600',
    keyLightHex: 0xfff5f7,
    fillLightHex: 0xfbcfe8,
    rimLightHex: 0xfde68a,
    accentHex: 0xf43f5e,
    secondaryAccentHex: 0xfb7185,
    baseYaw: -0.16,
    basePitch: 0.02,
    cameraY: 1.32,
    lookAtY: 1.05,
    cameraZ: 2.3,
  },
  cinema: {
    modeId: 'cinema',
    persona: 'classic',
    outfits: ['beret', 'dapper-bowtie'],
    propKind: 'clapperboard-spotlight',
    frameClassName:
      'bg-gradient-to-br from-amber-50 via-indigo-50/70 to-amber-50/85 dark:bg-none dark:bg-[#161e24] border border-amber-200/80 dark:border-amber-500/35 shadow-xs',
    fallbackIconClassName: 'text-indigo-700',
    keyLightHex: 0xfffbeb,
    fillLightHex: 0xc7d2fe,
    rimLightHex: 0xfbbf24,
    accentHex: 0xf59e0b,
    secondaryAccentHex: 0x4f46e5,
    baseYaw: -0.2,
    basePitch: 0.04,
    cameraY: 1.34,
    lookAtY: 1.07,
    cameraZ: 2.32,
  },
  gambit: {
    modeId: 'gambit',
    persona: 'classic',
    outfits: ['emblem-cape', 'paw-cuffs'],
    propKind: 'lightning-crest',
    frameClassName:
      'bg-gradient-to-br from-amber-50 via-yellow-50/80 to-slate-100/85 dark:bg-none dark:bg-[#161e24] border border-amber-300/80 dark:border-amber-500/40 shadow-xs',
    fallbackIconClassName: 'text-amber-700',
    keyLightHex: 0xfffbeb,
    fillLightHex: 0xfef08a,
    rimLightHex: 0xf59e0b,
    accentHex: 0xd97706,
    secondaryAccentHex: 0xfacc15,
    baseYaw: 0.18,
    basePitch: 0.05,
    cameraY: 1.33,
    lookAtY: 1.05,
    cameraZ: 2.32,
  },
  meowthon: {
    modeId: 'meowthon',
    persona: 'classic',
    outfits: ['mint-scarf', 'navy-beret'],
    propKind: 'quiz-board',
    frameClassName:
      'bg-gradient-to-br from-emerald-50 via-teal-50/85 to-cyan-50/85 dark:bg-none dark:bg-[#161e24] border border-emerald-200/85 dark:border-emerald-500/35 shadow-xs',
    fallbackIconClassName: 'text-emerald-700',
    keyLightHex: 0xf8fafc,
    fillLightHex: 0x99f6e4,
    rimLightHex: 0x67e8f9,
    accentHex: 0x059669,
    secondaryAccentHex: 0x0891b2,
    baseYaw: -0.15,
    basePitch: 0.03,
    cameraY: 1.34,
    lookAtY: 1.06,
    cameraZ: 2.34,
  },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function evaluateGameModePortraitPose(
  modeId: GameModeId,
  elapsedSec: number,
  hoverBoost: number,
  reducedMotion: boolean
): GameModePortraitPose {
  const spec = GAME_MODE_PORTRAIT_SPECS[modeId];
  const t = reducedMotion ? 0 : Math.max(0, elapsedSec);
  const boost = reducedMotion ? 0 : clamp01(hoverBoost);
  const motionScale = 1 + boost * 0.65;

  // Periodic blink pulse every ~4.1s (never sticks closed)
  const blinkCycle = t % 4.1;
  const eyeScaleY =
    !reducedMotion && blinkCycle > 3.92
      ? Math.max(0.14, 1 - Math.sin(((blinkCycle - 3.92) / 0.18) * Math.PI) * 0.86)
      : 1;

  switch (modeId) {
    case 'town': {
      // Explorer navigator: gentle seafaring bob & horizon scan
      const swell = Math.sin(t * 1.9);
      const scan = Math.sin(t * 1.15);
      return {
        rootYaw: spec.baseYaw + scan * 0.11 * motionScale,
        rootY: swell * 0.028 * motionScale,
        rootPitch: Math.cos(t * 1.9) * 0.025 * motionScale,
        headYaw: scan * 0.12 * motionScale,
        headPitch: -0.02 + Math.sin(t * 2.1) * 0.04 * motionScale,
        headRoll: Math.cos(t * 1.5) * 0.05 * motionScale,
        leftEarRoll: 0.28 + Math.sin(t * 2.6) * 0.04 * motionScale,
        rightEarRoll: -0.28 - Math.sin(t * 2.6) * 0.04 * motionScale,
        leftArmX: -0.15 + Math.sin(t * 1.9) * 0.08 * motionScale,
        leftArmZ: 0.22,
        rightArmX: -0.34 - Math.cos(t * 2.1) * 0.1 * motionScale,
        rightArmZ: -0.32 - boost * 0.14,
        eyeScaleY,
        propBob: Math.sin(t * 2.2 + 0.5) * 0.032 * motionScale,
        propSpin: t * (0.9 + boost * 1.4),
        propRock: Math.sin(t * 1.7) * 0.12 * motionScale,
        propPulse: 1 + Math.sin(t * 2.4) * 0.05 * motionScale,
      };
    }
    case 'talk': {
      // Purrchat: expressive listening/speaking head tilts & rhythmic ear perks
      const cadence = Math.sin(t * 2.8);
      const nod = Math.sin(t * 4.2);
      return {
        rootYaw: spec.baseYaw + Math.sin(t * 1.3) * 0.09 * motionScale,
        rootY: Math.abs(Math.sin(t * 2.2)) * 0.018 * motionScale,
        rootPitch: 0.02,
        headYaw: cadence * 0.13 * motionScale,
        headPitch: -0.03 + nod * 0.065 * motionScale,
        headRoll: 0.06 + Math.cos(t * 2.1) * 0.07 * motionScale,
        leftEarRoll: 0.28 + Math.max(0, nod) * 0.08 * motionScale,
        rightEarRoll: -0.28 - Math.max(0, -nod) * 0.08 * motionScale,
        leftArmX: -0.22 + cadence * 0.11 * motionScale,
        leftArmZ: 0.24,
        rightArmX: -0.36 - cadence * 0.12 * motionScale,
        rightArmZ: -0.26,
        eyeScaleY,
        propBob: Math.sin(t * 3.1) * 0.022 * motionScale,
        propSpin: t * 0.45,
        propRock: Math.sin(t * 2.8) * 0.08 * motionScale,
        propPulse: 1 + (0.08 + boost * 0.1) * (0.5 + 0.5 * Math.sin(t * 4.4)),
      };
    }
    case 'multiplayer': {
      // Meowhub: friendly energetic cat waving with playful bounce
      const bounce = Math.abs(Math.sin(t * 3.1));
      const wave = Math.sin(t * 5.2);
      return {
        rootYaw: spec.baseYaw + Math.sin(t * 1.6) * 0.08 * motionScale,
        rootY: bounce * 0.036 * motionScale,
        rootPitch: -0.02,
        headYaw: Math.sin(t * 1.8) * 0.1 * motionScale,
        headPitch: -0.04 + bounce * 0.03,
        headRoll: -0.05 + Math.sin(t * 2.4) * 0.06 * motionScale,
        leftEarRoll: 0.3 + bounce * 0.06 * motionScale,
        rightEarRoll: -0.3 - bounce * 0.06 * motionScale,
        leftArmX: -0.18,
        leftArmZ: 0.26 + Math.sin(t * 2.5) * 0.06 * motionScale,
        rightArmX: -0.68 - wave * 0.14 * motionScale,
        rightArmZ: -0.78 - wave * 0.24 * motionScale - boost * 0.16,
        eyeScaleY,
        propBob: Math.sin(t * 2.8) * 0.036 * motionScale,
        propSpin: t * (1.1 + boost * 0.9),
        propRock: Math.cos(t * 2.2) * 0.1 * motionScale,
        propPulse: 1 + Math.sin(t * 3.2) * 0.08 * motionScale,
      };
    }
    case 'lab': {
      // Tinkerdeny: curious tinkerer leaning subtly while watching floating physics shapes
      const hover = Math.sin(t * 2.0);
      return {
        rootYaw: spec.baseYaw + Math.sin(t * 1.25) * 0.1 * motionScale,
        rootY: hover * 0.02 * motionScale,
        rootPitch: 0.03,
        headYaw: -0.05 + Math.sin(t * 1.7) * 0.14 * motionScale,
        headPitch: -0.06 + Math.cos(t * 2.3) * 0.04 * motionScale,
        headRoll: 0.08 + Math.sin(t * 1.6) * 0.06 * motionScale,
        leftEarRoll: 0.28 + Math.sin(t * 2.9) * 0.05 * motionScale,
        rightEarRoll: -0.28,
        leftArmX: -0.38 + Math.sin(t * 2.1) * 0.09 * motionScale,
        leftArmZ: 0.28,
        rightArmX: -0.45 - Math.cos(t * 2.1) * 0.1 * motionScale,
        rightArmZ: -0.32,
        eyeScaleY,
        propBob: Math.sin(t * 2.6) * 0.042 * motionScale,
        propSpin: t * (1.25 + boost * 1.3),
        propRock: Math.sin(t * 1.9) * 0.18 * motionScale,
        propPulse: 1 + Math.sin(t * 2.8) * 0.06 * motionScale,
      };
    }
    case 'detective': {
      // Sleuthpawy: sharp detective peering and sweeping magnifying glass
      const sweep = Math.sin(t * 1.65);
      return {
        rootYaw: spec.baseYaw + sweep * 0.1 * motionScale,
        rootY: Math.sin(t * 1.8) * 0.015 * motionScale,
        rootPitch: 0.05 + Math.abs(sweep) * 0.02,
        headYaw: sweep * 0.14 * motionScale,
        headPitch: 0.04 + Math.cos(t * 2.2) * 0.035 * motionScale,
        headRoll: -0.06 + sweep * 0.05 * motionScale,
        leftEarRoll: 0.27,
        rightEarRoll: -0.27 - Math.max(0, sweep) * 0.06 * motionScale,
        leftArmX: -0.18,
        leftArmZ: 0.22,
        rightArmX: -0.56 - Math.cos(t * 1.65) * 0.1 * motionScale,
        rightArmZ: -0.22 + sweep * 0.12 * motionScale,
        eyeScaleY,
        propBob: Math.cos(t * 2.0) * 0.026 * motionScale,
        propSpin: sweep * 0.22 * motionScale,
        propRock: sweep * 0.14 * motionScale,
        propPulse: 1 + boost * 0.08,
      };
    }
    case 'alphabet': {
      // Meowbloxy: cheerful young cat with upbeat bounce & playful cubes
      const bounce = Math.abs(Math.sin(t * 3.4));
      return {
        rootYaw: spec.baseYaw + Math.sin(t * 2.1) * 0.11 * motionScale,
        rootY: bounce * 0.04 * motionScale,
        rootPitch: -0.02,
        headYaw: Math.sin(t * 2.2) * 0.11 * motionScale,
        headPitch: -0.04 + Math.sin(t * 3.4) * 0.05 * motionScale,
        headRoll: Math.sin(t * 2.5) * 0.08 * motionScale,
        leftEarRoll: 0.31 + bounce * 0.07 * motionScale,
        rightEarRoll: -0.31 - bounce * 0.07 * motionScale,
        leftArmX: -0.34 - bounce * 0.14 * motionScale,
        leftArmZ: 0.36 + bounce * 0.12 * motionScale,
        rightArmX: -0.34 - bounce * 0.14 * motionScale,
        rightArmZ: -0.36 - bounce * 0.12 * motionScale,
        eyeScaleY,
        propBob: Math.sin(t * 3.0 + 0.4) * 0.044 * motionScale,
        propSpin: t * (0.95 + boost * 1.15),
        propRock: Math.sin(t * 2.7) * 0.18 * motionScale,
        propPulse: 1 + bounce * 0.07 * motionScale,
      };
    }
    case 'cinema': {
      // Meowscreeny: director cat with expressive nod & clapperboard cue
      const beat = Math.sin(t * 2.3);
      const clapPulse = Math.max(0, Math.sin(t * 2.6));
      return {
        rootYaw: spec.baseYaw + Math.sin(t * 1.4) * 0.1 * motionScale,
        rootY: Math.sin(t * 2.0) * 0.02 * motionScale,
        rootPitch: 0.01,
        headYaw: beat * 0.11 * motionScale,
        headPitch: -0.02 + Math.cos(t * 2.6) * 0.05 * motionScale,
        headRoll: 0.05 + Math.sin(t * 1.8) * 0.06 * motionScale,
        leftEarRoll: 0.28 + clapPulse * 0.05 * motionScale,
        rightEarRoll: -0.28 - clapPulse * 0.05 * motionScale,
        leftArmX: -0.26,
        leftArmZ: 0.24,
        rightArmX: -0.44 - clapPulse * 0.16 * motionScale,
        rightArmZ: -0.34,
        eyeScaleY,
        propBob: Math.sin(t * 2.2) * 0.028 * motionScale,
        propSpin: Math.sin(t * 1.2) * 0.18 * motionScale,
        propRock: clapPulse * 0.34 * motionScale,
        propPulse: 1 + clapPulse * 0.06 * motionScale,
      };
    }
    case 'gambit': {
      // Meowclawy: focused fast-reflex cat with crisp kinetic pulse
      const pulse = Math.sin(t * 4.2);
      const lean = Math.sin(t * 2.4);
      return {
        rootYaw: spec.baseYaw + lean * 0.09 * motionScale,
        rootY: Math.abs(pulse) * 0.026 * motionScale,
        rootPitch: 0.06,
        headYaw: lean * 0.08 * motionScale,
        headPitch: 0.02 + pulse * 0.03 * motionScale,
        headRoll: -0.04 + lean * 0.045 * motionScale,
        leftEarRoll: 0.24 + Math.max(0, pulse) * 0.06 * motionScale,
        rightEarRoll: -0.24 - Math.max(0, pulse) * 0.06 * motionScale,
        leftArmX: -0.48 - pulse * 0.09 * motionScale,
        leftArmZ: 0.34,
        rightArmX: -0.52 + pulse * 0.09 * motionScale,
        rightArmZ: -0.34,
        eyeScaleY,
        propBob: Math.sin(t * 4.2) * 0.034 * motionScale,
        propSpin: t * (1.8 + boost * 1.6),
        propRock: pulse * 0.14 * motionScale,
        propPulse: 1 + (0.08 + boost * 0.1) * Math.abs(pulse),
      };
    }
    case 'meowthon': {
      // Meowthon: upbeat quiz host with attentive lean & cheering paw pulse
      const cheer = Math.abs(Math.sin(t * 2.8));
      const sway = Math.sin(t * 1.9);
      return {
        rootYaw: spec.baseYaw + sway * 0.09 * motionScale,
        rootY: cheer * 0.028 * motionScale,
        rootPitch: 0.02,
        headYaw: sway * 0.11 * motionScale,
        headPitch: -0.02 + Math.sin(t * 3.1) * 0.04 * motionScale,
        headRoll: 0.04 + Math.cos(t * 2.1) * 0.05 * motionScale,
        leftEarRoll: 0.27 + cheer * 0.06 * motionScale,
        rightEarRoll: -0.27 - cheer * 0.06 * motionScale,
        leftArmX: -0.34 - cheer * 0.12 * motionScale,
        leftArmZ: 0.3,
        rightArmX: -0.52 - cheer * 0.16 * motionScale,
        rightArmZ: -0.44 - boost * 0.14,
        eyeScaleY,
        propBob: Math.sin(t * 2.4) * 0.028 * motionScale,
        propSpin: t * (0.7 + boost * 1.0),
        propRock: sway * 0.12 * motionScale,
        propPulse: 1 + cheer * 0.08 * motionScale,
      };
    }
  }
}
