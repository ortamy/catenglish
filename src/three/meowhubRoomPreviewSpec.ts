import type { SpeakingClubThemeId } from '../types/multiplayer.ts';

export interface PreviewHostPose {
  yawOffset: number;
  bodyY: number;
  bodyPitch: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  leftEarRoll: number;
  rightEarRoll: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  tailYaw: number;
  eyeScaleY: number;
}

export interface MeowhubRoomPreviewFrame {
  hostA: PreviewHostPose;
  hostB: PreviewHostPose;
  cameraDriftX: number;
  cameraDriftY: number;
  cameraDriftZ: number;
  targetDriftX: number;
  targetDriftY: number;
  envElapsedSec: number;
}

export interface MeowhubRoomPreviewMotionProfile {
  themeId: SpeakingClubThemeId;
  hostTempo: number;
  cameraOrbitAmpX: number;
  cameraOrbitAmpY: number;
  cameraOrbitAmpZ: number;
  conversationStyle:
    | 'lounge-chat'
    | 'stargaze-wonder'
    | 'cafe-cheer'
    | 'departure-wave'
    | 'jazz-groove'
    | 'zen-breathe'
    | 'market-haggle'
    | 'loft-sprint'
    | 'editorial-debate'
    | 'oxford-argument'
    | 'scholar-archive'
    | 'boardroom-diplomacy'
    | 'vinyl-groove'
    | 'ferry-horizon';
}

export const MEOWHUB_ROOM_PREVIEW_PROFILES: Record<
  SpeakingClubThemeId,
  MeowhubRoomPreviewMotionProfile
> = {
  'cozy-real-estate-lounge': {
    themeId: 'cozy-real-estate-lounge',
    hostTempo: 1.55,
    cameraOrbitAmpX: 0.28,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.14,
    conversationStyle: 'lounge-chat',
  },
  'starlight-observatory': {
    themeId: 'starlight-observatory',
    hostTempo: 1.35,
    cameraOrbitAmpX: 0.34,
    cameraOrbitAmpY: 0.1,
    cameraOrbitAmpZ: 0.16,
    conversationStyle: 'stargaze-wonder',
  },
  'cozy-cat-cafe': {
    themeId: 'cozy-cat-cafe',
    hostTempo: 1.9,
    cameraOrbitAmpX: 0.26,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.14,
    conversationStyle: 'cafe-cheer',
  },
  'sunset-departure-gate': {
    themeId: 'sunset-departure-gate',
    hostTempo: 1.8,
    cameraOrbitAmpX: 0.32,
    cameraOrbitAmpY: 0.09,
    cameraOrbitAmpZ: 0.16,
    conversationStyle: 'departure-wave',
  },
  'midnight-jazz-rooftop': {
    themeId: 'midnight-jazz-rooftop',
    hostTempo: 2.35,
    cameraOrbitAmpX: 0.3,
    cameraOrbitAmpY: 0.09,
    cameraOrbitAmpZ: 0.15,
    conversationStyle: 'jazz-groove',
  },
  'emerald-botanical-deck': {
    themeId: 'emerald-botanical-deck',
    hostTempo: 1.25,
    cameraOrbitAmpX: 0.25,
    cameraOrbitAmpY: 0.07,
    cameraOrbitAmpZ: 0.13,
    conversationStyle: 'zen-breathe',
  },
  'lantern-night-market': {
    themeId: 'lantern-night-market',
    hostTempo: 2.05,
    cameraOrbitAmpX: 0.31,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.15,
    conversationStyle: 'market-haggle',
  },
  'startup-loft': {
    themeId: 'startup-loft',
    hostTempo: 1.95,
    cameraOrbitAmpX: 0.29,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.14,
    conversationStyle: 'loft-sprint',
  },
  'midnight-press-salon': {
    themeId: 'midnight-press-salon',
    hostTempo: 1.65,
    cameraOrbitAmpX: 0.28,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.14,
    conversationStyle: 'editorial-debate',
  },
  'velvet-debate-amphitheater': {
    themeId: 'velvet-debate-amphitheater',
    hostTempo: 1.75,
    cameraOrbitAmpX: 0.3,
    cameraOrbitAmpY: 0.09,
    cameraOrbitAmpZ: 0.15,
    conversationStyle: 'oxford-argument',
  },
  'sunken-archive-vault': {
    themeId: 'sunken-archive-vault',
    hostTempo: 1.32,
    cameraOrbitAmpX: 0.26,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.14,
    conversationStyle: 'scholar-archive',
  },
  'glass-boardroom-terrace': {
    themeId: 'glass-boardroom-terrace',
    hostTempo: 1.5,
    cameraOrbitAmpX: 0.27,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.14,
    conversationStyle: 'boardroom-diplomacy',
  },
  'vintage-vinyl-booth': {
    themeId: 'vintage-vinyl-booth',
    hostTempo: 2.15,
    cameraOrbitAmpX: 0.29,
    cameraOrbitAmpY: 0.08,
    cameraOrbitAmpZ: 0.15,
    conversationStyle: 'vinyl-groove',
  },
  'harbor-ferry-deck': {
    themeId: 'harbor-ferry-deck',
    hostTempo: 1.48,
    cameraOrbitAmpX: 0.32,
    cameraOrbitAmpY: 0.09,
    cameraOrbitAmpZ: 0.15,
    conversationStyle: 'ferry-horizon',
  },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function evaluateBlink(t: number, offset: number, reducedMotion: boolean): number {
  if (reducedMotion) return 1;
  const cycle = (t + offset) % 4.3;
  if (cycle <= 4.12) return 1;
  const p = (cycle - 4.12) / 0.18;
  return Math.max(0.14, 1 - Math.sin(p * Math.PI) * 0.86);
}

export function evaluateMeowhubRoomPreviewFrame(
  themeId: SpeakingClubThemeId,
  elapsedSec: number,
  hoverBoost: number,
  reducedMotion: boolean
): MeowhubRoomPreviewFrame {
  const profile =
    MEOWHUB_ROOM_PREVIEW_PROFILES[themeId] ??
    MEOWHUB_ROOM_PREVIEW_PROFILES['cozy-real-estate-lounge'];
  const t = reducedMotion ? 0 : Math.max(0, elapsedSec);
  const boost = reducedMotion ? 0 : clamp01(hoverBoost);
  const amp = reducedMotion ? 0 : 1 + boost * 0.6;
  const w = t * profile.hostTempo;

  // Alternating conversational turn-taking between Host A (speaker/listener) and Host B
  const turnWave = Math.sin(w * 0.65);
  const turnA = reducedMotion ? 0.5 : 0.5 + 0.5 * turnWave;
  const turnB = reducedMotion ? 0.5 : 0.5 - 0.5 * turnWave;

  const nodA = Math.sin(w * 2.1);
  const nodB = Math.sin(w * 2.1 + 1.4);
  const bounceA = Math.abs(Math.sin(w * 1.45));
  const bounceB = Math.abs(Math.sin(w * 1.45 + 0.85));

  let hostA: PreviewHostPose = {
    yawOffset: Math.sin(w * 0.7) * 0.1 * amp,
    bodyY: bounceA * 0.028 * amp,
    bodyPitch: Math.sin(w * 0.9) * 0.02 * amp,
    headYaw: 0.14 + Math.sin(w * 1.1) * 0.14 * amp,
    headPitch: (-0.03 + nodA * 0.065 * (0.5 + turnA * 0.7)) * amp,
    headRoll: Math.cos(w * 0.95) * 0.055 * amp,
    leftEarRoll: 0.28 + Math.max(0, nodA) * 0.05 * amp,
    rightEarRoll: -0.28 - Math.max(0, nodA) * 0.05 * amp,
    leftArmX: -0.18 - turnA * 0.16 * amp,
    leftArmZ: 0.24 + turnA * 0.08 * amp,
    rightArmX: -0.28 - Math.sin(w * 2.2) * 0.15 * turnA * amp,
    rightArmZ: -0.34 - turnA * 0.22 * amp,
    tailYaw: Math.sin(w * 1.6) * 0.24,
    eyeScaleY: evaluateBlink(t, 0.4, reducedMotion),
  };

  let hostB: PreviewHostPose = {
    yawOffset: -Math.sin(w * 0.7 + 0.5) * 0.1 * amp,
    bodyY: bounceB * 0.026 * amp,
    bodyPitch: Math.cos(w * 0.85) * 0.02 * amp,
    headYaw: -0.14 + Math.cos(w * 1.05) * 0.14 * amp,
    headPitch: (-0.02 + nodB * 0.06 * (0.5 + turnB * 0.7)) * amp,
    headRoll: -Math.cos(w * 0.95) * 0.055 * amp,
    leftEarRoll: 0.28 + Math.max(0, nodB) * 0.05 * amp,
    rightEarRoll: -0.28 - Math.max(0, nodB) * 0.05 * amp,
    leftArmX: -0.28 - Math.sin(w * 2.1 + 1.1) * 0.15 * turnB * amp,
    leftArmZ: 0.34 + turnB * 0.22 * amp,
    rightArmX: -0.18 - turnB * 0.14 * amp,
    rightArmZ: -0.24 - turnB * 0.08 * amp,
    tailYaw: Math.sin(w * 1.55 + 1.2) * 0.24,
    eyeScaleY: evaluateBlink(t, 2.2, reducedMotion),
  };

  switch (profile.conversationStyle) {
    case 'stargaze-wonder': {
      // Looking up intermittently toward the telescope & twinkling dome
      const gazeLift = reducedMotion ? -0.1 : -0.12 - Math.max(0, Math.sin(w * 0.8)) * 0.08 * amp;
      hostA = {
        ...hostA,
        headPitch: gazeLift + nodA * 0.04 * amp,
        rightArmX: -0.48 - turnA * 0.18 * amp,
        rightArmZ: -0.44 - boost * 0.15,
      };
      hostB = {
        ...hostB,
        headPitch: gazeLift * 0.85 + nodB * 0.04 * amp,
        leftArmX: -0.4 - turnB * 0.16 * amp,
      };
      break;
    }
    case 'jazz-groove': {
      // Bouncier rhythmic groove synced to rooftop string lights
      const grooveA = Math.sin(w * 2.0);
      const grooveB = Math.cos(w * 2.0);
      hostA = {
        ...hostA,
        bodyY: Math.abs(grooveA) * 0.05 * amp,
        headRoll: grooveA * 0.09 * amp,
        leftArmZ: 0.35 + Math.abs(grooveA) * 0.25 * amp,
        rightArmZ: -0.45 - Math.abs(grooveA) * 0.25 * amp,
      };
      hostB = {
        ...hostB,
        bodyY: Math.abs(grooveB) * 0.05 * amp,
        headRoll: -grooveB * 0.09 * amp,
        leftArmZ: 0.45 + Math.abs(grooveB) * 0.25 * amp,
        rightArmZ: -0.35 - Math.abs(grooveB) * 0.25 * amp,
      };
      break;
    }
    case 'departure-wave': {
      // Friendly welcoming wave at the boarding gate
      const wave = Math.sin(w * 2.6);
      hostA = {
        ...hostA,
        rightArmX: -0.58 - wave * 0.18 * amp,
        rightArmZ: -0.68 - wave * 0.24 * amp,
      };
      break;
    }
    case 'zen-breathe': {
      // Slow calm breathing sway on the botanical conservatory deck
      const breath = Math.sin(w * 0.9);
      hostA = {
        ...hostA,
        bodyY: breath * 0.018 * amp,
        headRoll: Math.sin(w * 0.6) * 0.04 * amp,
      };
      hostB = {
        ...hostB,
        bodyY: -breath * 0.018 * amp,
        headRoll: -Math.sin(w * 0.6) * 0.04 * amp,
      };
      break;
    }
    case 'market-haggle': {
      // Animated bargain comparison gestures between both market stalls
      hostA = {
        ...hostA,
        leftArmX: -0.42 - Math.sin(w * 2.3) * 0.16 * turnA * amp,
        rightArmX: -0.38 + Math.cos(w * 2.3) * 0.14 * turnA * amp,
      };
      hostB = {
        ...hostB,
        leftArmX: -0.38 + Math.cos(w * 2.3) * 0.14 * turnB * amp,
        rightArmX: -0.42 - Math.sin(w * 2.3) * 0.16 * turnB * amp,
      };
      break;
    }
    case 'editorial-debate':
    case 'oxford-argument':
    case 'boardroom-diplomacy': {
      // Measured rhetorical hand gestures alternating cleanly between opposing hosts
      hostA = {
        ...hostA,
        rightArmX: -0.34 - turnA * 0.22 * amp,
        rightArmZ: -0.32 - Math.max(0, Math.sin(w * 1.9)) * 0.22 * turnA * amp,
        headPitch: -0.02 + nodA * 0.05 * amp,
      };
      hostB = {
        ...hostB,
        leftArmX: -0.34 - turnB * 0.22 * amp,
        leftArmZ: 0.32 + Math.max(0, Math.cos(w * 1.9)) * 0.22 * turnB * amp,
        headPitch: -0.02 + nodB * 0.05 * amp,
      };
      break;
    }
    case 'scholar-archive': {
      // Leaning slightly inward over folio texts with thoughtful nods
      const lean = Math.sin(w * 0.85) * 0.03 * amp;
      hostA = {
        ...hostA,
        bodyPitch: lean,
        headPitch: 0.05 + nodA * 0.04 * amp,
      };
      hostB = {
        ...hostB,
        bodyPitch: -lean,
        headPitch: 0.04 + nodB * 0.04 * amp,
      };
      break;
    }
    case 'vinyl-groove': {
      // Upbeat radio-booth head-nod synced to spinning turntables
      const bob = Math.abs(Math.sin(w * 2.1));
      hostA = {
        ...hostA,
        bodyY: bob * 0.042 * amp,
        headRoll: Math.sin(w * 1.8) * 0.08 * amp,
      };
      hostB = {
        ...hostB,
        bodyY: Math.abs(Math.cos(w * 2.1)) * 0.04 * amp,
        headRoll: -Math.sin(w * 1.8) * 0.08 * amp,
      };
      break;
    }
    case 'ferry-horizon': {
      // Gentle sea-swell balance sway and scanning the horizon
      const swell = Math.sin(w * 0.75);
      hostA = {
        ...hostA,
        bodyY: swell * 0.02 * amp,
        headYaw: 0.16 + Math.sin(w * 0.6) * 0.22 * amp,
      };
      hostB = {
        ...hostB,
        bodyY: -swell * 0.02 * amp,
        headYaw: -0.16 + Math.cos(w * 0.6) * 0.22 * amp,
      };
      break;
    }
    case 'loft-sprint':
    case 'cafe-cheer':
    case 'lounge-chat':
    default:
      break;
  }

  // Subtle camera orbit / breathing drift (amplified softly on card hover)
  const camAmp = reducedMotion ? 0 : 1 + boost * 0.55;
  const cameraDriftX = Math.sin(t * 0.42) * profile.cameraOrbitAmpX * camAmp;
  const cameraDriftY = Math.sin(t * 0.68 + 0.6) * profile.cameraOrbitAmpY * camAmp;
  const cameraDriftZ = Math.cos(t * 0.48) * profile.cameraOrbitAmpZ * camAmp - boost * 0.28;
  const targetDriftX = Math.sin(t * 0.35) * 0.12 * camAmp;
  const targetDriftY = Math.cos(t * 0.55) * 0.04 * camAmp;

  return {
    hostA,
    hostB,
    cameraDriftX,
    cameraDriftY,
    cameraDriftZ,
    targetDriftX,
    targetDriftY,
    envElapsedSec: reducedMotion ? 0 : t * (1 + boost * 0.35),
  };
}
