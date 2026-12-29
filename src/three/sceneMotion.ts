import { EAT_FISH_DURATION, EAT_FISH_CAT_BASE_POS, EAT_FISH_CAT_SCALE, EAT_FISH_YAW, isFirstLessonFishDoubleTake } from './eatFishDoubleTake';
import * as THREE from 'three';
import {
  evaluateWordAssemblyTimeline,
  WordAssemblyPlan,
} from '../engine/wordAssemblyEngine';
import { CatAction, SceneSpec } from '../types/learning';
import { getSafeSceneIdleAnchor, resolveCatSolidCollision } from './propCollisionEngine';

export interface StagePhysicsOverride {
  arcPeakY?: number;
  reachScale?: number;
  catScaleOverride?: number;
  targetMarker?: {
    x: number;
    y: number;
    z: number;
    status: 'target' | 'hit' | 'miss';
  };
  showTrajectoryPreview?: boolean;
}

export interface ActionEndpoints {
  duration: number;
  camPos: THREE.Vector3;
  camTarget: THREE.Vector3;
  catAtProgress: (
    p: number,
    outPos: THREE.Vector3
  ) => {
    rotY: number;
    scale: number;
    pitch?: number;
    roll?: number;
  };
}

export interface CompanionPoseResult {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  isBrushTarget?: boolean;
  sleepyBored?: boolean;
}

export const DEFAULT_CAM_POS = new THREE.Vector3(2.3, 2.15, 3.65);
export const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 0.85, 0);

function getRawActionMotion(
  spec: SceneSpec,
  physicsOverride?: StagePhysicsOverride
): ActionEndpoints {
  const { action, sceneId } = spec;
  const count = spec.characterCount ?? 1;

  if (action === 'compareBig') {
    return {
      duration: 0.9,
      camPos: new THREE.Vector3(0.4, 2.15, 4.65),
      camTarget: new THREE.Vector3(0, 0.9, 0),
      catAtProgress: (_p, out) => {
        out.set(-0.78, 0, 0.14);
        return { rotY: 0.62, scale: 0.78, pitch: -0.18 };
      },
    };
  }

  if (sceneId === 'cozy-lounge') {
    return {
      duration: 1.0,
      camPos: new THREE.Vector3(0.06, 2.24, 5.55),
      camTarget: new THREE.Vector3(0, 0.98, -0.22),
      catAtProgress: (p, out) => {
        if (action === 'calmDown') {
          const settle = p < 0.36 ? Math.sin(p * 28) * 0.03 * (1 - p / 0.36) : 0;
          out.set(-1.12 + settle, 0.5, 0.29);
          return { rotY: 0.72, scale: 0.8, roll: settle * 0.8 };
        }
        if (action === 'sleep') {
          out.set(-1.12, 0.5, 0.29);
          return { rotY: 0.68, scale: 0.8, pitch: 0.14 };
        }
        if (action === 'speakTo' || action === 'tellListener') {
          const lean = Math.sin(p * Math.PI) * 0.025;
          out.set(-1.12 + lean, 0.5, 0.29 + lean * 0.6);
          return { rotY: 0.75, scale: 0.8, pitch: -0.05 };
        }
        if (action === 'listenTo') {
          out.set(-1.12, 0.5, 0.29);
          return { rotY: 0.76, scale: 0.8, roll: 0.06 };
        }
        out.set(-1.12, 0.5, 0.29);
        return { rotY: 0.72, scale: 0.8 };
      },
    };
  }

  // Multi-cat framing pulls back slightly so all cats fit crisply inside the frame
  if (count >= 2 && sceneId !== 'classroom-lecture') {
    const camPos =
      count === 3
        ? new THREE.Vector3(0.4, 2.35, 5.1)
        : new THREE.Vector3(0.4, 2.2, 4.45);
    const camTarget = new THREE.Vector3(0, 0.82, 0);
    return {
      duration: 1.05,
      camPos,
      camTarget,
      catAtProgress: (p, out) => {
        if (action === 'giveObject') {
          out.set(-0.92, 0, 0.05);
          return { rotY: Math.PI / 2 - 0.12, scale: 0.94 };
        }
        if (action === 'receiveObject') {
          out.set(-0.92, 0, 0.05);
          return { rotY: Math.PI / 2 - 0.12, scale: 0.94 };
        }
        if (action === 'brushCat') {
          const lean = Math.sin(p * Math.PI) * 0.07;
          out.set(-0.58 + lean, 0, 0.12);
          return { rotY: 0.56, scale: 0.96, pitch: 0.06 };
        }
        if (action === 'recoverRest') {
          out.set(-0.78, 0, 0.1);
          return { rotY: Math.PI / 2 - 0.25, scale: 0.96, pitch: 0.08 };
        }
        if (action === 'calmDown') {
          const jitter = p < 0.45 ? Math.sin(p * 32) * 0.06 * (1 - p / 0.45) : 0;
          out.set(-0.78 + jitter, 0, 0.08);
          return { rotY: 0.35, scale: 0.94 };
        }
        if (
          action === 'speakTo' ||
          action === 'whisperTo' ||
          action === 'sayWords' ||
          action === 'tellListener'
        ) {
          const lean = Math.sin(p * Math.PI) * (action === 'tellListener' ? 0.18 : 0.1);
          out.set(-0.88 + lean, 0, 0.08);
          return {
            rotY: action === 'sayWords' ? 0.42 : Math.PI / 2 - 0.18,
            scale: 0.94,
            pitch: action === 'sayWords' ? -0.14 : -0.06,
          };
        }
        if (action === 'remindTrigger') {
          const hop = Math.sin(Math.min(1, p * 1.5) * Math.PI) * 0.22;
          out.set(-0.88, hop, 0.08);
          return { rotY: Math.PI / 2 - 0.25, scale: 0.94, roll: 0.1 };
        }
        if (action === 'sitBetween') {
          out.set(0, sceneId === 'clause-bridge' ? 0.34 : 0, 0.08);
          return { rotY: 0.08, scale: 0.92 };
        }
        if (action === 'waitBeside') {
          out.set(-1.12, 0, 0.08);
          return { rotY: 0.28, scale: 0.88 };
        }
        const safe = getSafeSceneIdleAnchor(spec);
        out.set(
          sceneId === 'studio-neutral' || sceneId === 'two-cats-exchange'
            ? count === 3
              ? -1.05
              : -0.78
            : safe.x,
          sceneId === 'studio-neutral' || sceneId === 'two-cats-exchange' ? 0 : safe.y,
          sceneId === 'studio-neutral' || sceneId === 'two-cats-exchange' ? 0.08 : safe.z
        );
        return { rotY: 0.22, scale: 0.92 };
      },
    };
  }

  switch (action as CatAction) {
    case 'sitInside':
      return {
        duration: 0.75,
        camPos: new THREE.Vector3(2.35, 2.25, 3.35),
        camTarget: new THREE.Vector3(0, 0.72, 0),
        catAtProgress: (_p, out) => {
          if (spec.boxSize === 'tiny') {
            out.set(-1.05, 0, 0.12);
            return { rotY: 0.55, scale: 0.96 };
          }
          out.set(0, 0.08, 0.02);
          return { rotY: 0.08, scale: 0.96 };
        },
      };

    case 'jumpInto': {
      const peakArc = physicsOverride?.arcPeakY ?? 1.12;
      const blockedByRim = peakArc < 0.78;
      const overshoots = peakArc > 1.38;
      return {
        duration: 1.05,
        camPos: new THREE.Vector3(2.35, 2.35, 3.85),
        camTarget: new THREE.Vector3(-0.2, 0.78, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          if (blockedByRim) {
            const x =
              e < 0.52
                ? THREE.MathUtils.lerp(-1.45, -1.18, e / 0.52)
                : THREE.MathUtils.lerp(-1.18, -1.28, (e - 0.52) / 0.48);
            const y = Math.sin(e * Math.PI) * peakArc;
            out.set(x, y, 0.02);
            return { rotY: THREE.MathUtils.lerp(Math.PI / 2, 0.5, e), scale: 0.95 };
          }
          if (overshoots) {
            const hEase = THREE.MathUtils.smoothstep(e, 0.18, 0.84);
            const x = THREE.MathUtils.lerp(-1.45, 1.32, hEase);
            const y = Math.pow(Math.sin(e * Math.PI), 0.45) * peakArc;
            out.set(x, y, 0.02);
            return { rotY: THREE.MathUtils.lerp(Math.PI / 2, 0.1, e), scale: 0.95 };
          }
          const hEase = THREE.MathUtils.smoothstep(e, 0.24, 0.62);
          const x = THREE.MathUtils.lerp(-1.45, 0, hEase);
          const arc = Math.pow(Math.sin(e * Math.PI), 0.45) * peakArc;
          const y = THREE.MathUtils.lerp(0, 0.08, e) + arc;
          out.set(x, y, 0.02);
          return { rotY: THREE.MathUtils.lerp(Math.PI / 2, 0.1, e), scale: 0.95 };
        },
      };
    }

    case 'jumpOutOf':
      return {
        duration: 1.05,
        camPos: new THREE.Vector3(2.35, 2.35, 3.9),
        camTarget: new THREE.Vector3(-0.25, 0.76, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const hEase = THREE.MathUtils.smoothstep(e, 0.28, 0.82);
          const x = THREE.MathUtils.lerp(0, -1.45, hEase);
          const arc = Math.pow(Math.sin(e * Math.PI), 0.45) * 1.15;
          const y = THREE.MathUtils.lerp(0.08, 0, e) + arc;
          out.set(x, y, 0.06);
          return { rotY: THREE.MathUtils.lerp(0.1, -Math.PI / 3, e), scale: 0.95 };
        },
      };

    case 'sitOn':
      if (sceneId === 'sofa') {
        return {
          duration: 0.75,
          camPos: new THREE.Vector3(2.1, 2.2, 3.9),
          camTarget: new THREE.Vector3(0, 0.95, 0),
          catAtProgress: (_p, out) => {
            out.set(-0.25, 0.88, 0.08);
            return { rotY: 0.12, scale: 0.88 };
          },
        };
      }
      if (sceneId === 'cushion-stool') {
        return {
          duration: 0.75,
          camPos: new THREE.Vector3(2.15, 2.2, 3.9),
          camTarget: new THREE.Vector3(0.4, 0.88, 0),
          catAtProgress: (_p, out) => {
            out.set(0.95, 0.74, -0.08);
            return { rotY: -0.18, scale: 0.88 };
          },
        };
      }
      return {
        duration: 0.75,
        camPos: new THREE.Vector3(2.45, 2.55, 3.65),
        camTarget: new THREE.Vector3(0, 1.15, 0),
        catAtProgress: (_p, out) => {
          out.set(0, 1.05, 0.04);
          return { rotY: 0.14, scale: 0.96 };
        },
      };

    case 'jumpOff': {
      const reach = physicsOverride?.reachScale ?? 1;
      const staysOnTable = reach < 0.85;
      return {
        duration: 1.05,
        camPos: new THREE.Vector3(2.55, 2.35, 4.15),
        camTarget: new THREE.Vector3(0.35, 0.85, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          if (staysOnTable) {
            const x = THREE.MathUtils.lerp(0.1, 0.1 + 0.65 * reach, e);
            const y = 1.05 + Math.sin(e * Math.PI) * (0.24 + 0.18 * reach);
            out.set(x, y, 0.15);
            return { rotY: THREE.MathUtils.lerp(0.3, 0.18, e), scale: 0.95 };
          }
          const x = THREE.MathUtils.lerp(0.25, 0.25 + 1.23 * reach, e);
          const y =
            1.05 * (1 - Math.pow(e, 2.8)) +
            Math.sin(e * Math.PI) * (0.62 + 0.2 * reach);
          out.set(x, y, 0.15);
          return { rotY: THREE.MathUtils.lerp(0.3, 0.15, e), scale: 0.95 };
        },
      };
    }

    case 'moveThrough':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(2.55, 2.05, 4.75),
        camTarget: new THREE.Vector3(0.05, 0.85, -0.05),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(-1.55, 1.45, e);
          const bounce = Math.abs(Math.sin(e * Math.PI * 3)) * 0.08;
          out.set(x, bounce, -0.05);
          return { rotY: Math.PI / 2 - 0.15, scale: 0.78 };
        },
      };

    case 'climbUp':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(2.15, 2.45, 4.35),
        camTarget: new THREE.Vector3(0, 0.92, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(-1.68, 0.9, e);
          const step0 = THREE.MathUtils.smoothstep(x, -1.68, -1.42) * 0.26;
          const step1 = THREE.MathUtils.smoothstep(x, -1.06, -0.82) * 0.26;
          const step2 = THREE.MathUtils.smoothstep(x, -0.46, -0.22) * 0.26;
          const step3 = THREE.MathUtils.smoothstep(x, 0.14, 0.38) * 0.26;
          const supportY = step0 + step1 + step2 + step3;
          const hop = Math.abs(Math.sin(e * Math.PI * 4)) * 0.08;
          out.set(x, supportY + hop, 0.06);
          return { rotY: Math.PI / 2 - 0.25, scale: 0.88 };
        },
      };

    case 'climbDown':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(2.15, 2.45, 4.35),
        camTarget: new THREE.Vector3(0, 0.92, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(0.9, -1.68, e);
          const step0 = THREE.MathUtils.smoothstep(x, -1.68, -1.42) * 0.26;
          const step1 = THREE.MathUtils.smoothstep(x, -1.06, -0.82) * 0.26;
          const step2 = THREE.MathUtils.smoothstep(x, -0.46, -0.22) * 0.26;
          const step3 = THREE.MathUtils.smoothstep(x, 0.14, 0.38) * 0.26;
          const supportY = step0 + step1 + step2 + step3;
          const hop = Math.abs(Math.sin(e * Math.PI * 4)) * 0.07;
          out.set(x, supportY + hop, 0.06);
          return { rotY: -Math.PI / 2 + 0.25, scale: 0.88 };
        },
      };

    case 'jumpOver': {
      const peakArc = physicsOverride?.arcPeakY ?? 1.48;
      const blockedByFence = peakArc < 0.78;
      return {
        duration: 1.15,
        camPos: new THREE.Vector3(2.25, 2.28, 4.65),
        camTarget: new THREE.Vector3(0.12, 0.98, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          if (blockedByFence) {
            const x = THREE.MathUtils.lerp(-0.45, -0.1, e);
            const z =
              e < 0.55
                ? THREE.MathUtils.lerp(-1.15, -0.46, e / 0.55)
                : THREE.MathUtils.lerp(-0.46, -0.72, (e - 0.55) / 0.45);
            const y = Math.sin(e * Math.PI) * peakArc;
            out.set(x, y, z);
            return { rotY: 0.2, scale: 0.92 };
          }
          const x = THREE.MathUtils.lerp(-0.45, 0.45, e);
          const z = THREE.MathUtils.lerp(-1.15, 1.15, e);
          const y = Math.sin(e * Math.PI) * peakArc;
          out.set(x, y, z);
          return { rotY: 0.2, scale: 0.92 };
        },
      };
    }

    case 'hideUnder': {
      const customScale = physicsOverride?.catScaleOverride;
      const resolvedScale = customScale ?? (sceneId === 'sofa' ? 0.31 : 0.48);
      const blockedTooTall = customScale !== undefined && customScale > 0.52;
      return {
        duration: 0.8,
        camPos:
          sceneId === 'sofa'
            ? new THREE.Vector3(1.55, 0.92, 3.65)
            : new THREE.Vector3(1.85, 1.26, 3.85),
        camTarget: new THREE.Vector3(0, sceneId === 'sofa' ? 0.48 : 0.52, 0),
        catAtProgress: (_p, out) => {
          out.set(
            0,
            0,
            blockedTooTall ? 0.86 : sceneId === 'sofa' ? 0.14 : 0.08
          );
          return {
            rotY: 0.06,
            scale: resolvedScale,
            pitch: blockedTooTall ? -0.05 : sceneId === 'sofa' ? 0.14 : 0.08,
          };
        },
      };
    }

    case 'hoverAbove':
      return {
        duration: 1.0,
        camPos: new THREE.Vector3(2.35, 2.35, 4.15),
        camTarget: new THREE.Vector3(0, 1.12, 0),
        catAtProgress: (p, out) => {
          const baseY = sceneId === 'table-counter' ? 1.84 : 1.48;
          const hover = Math.sin(p * Math.PI * 2) * 0.05;
          out.set(0, baseY + hover, 0.06);
          return { rotY: 0.12, scale: 0.92, pitch: -0.06 };
        },
      };

    case 'sitBehind':
      return {
        duration: 0.8,
        camPos: new THREE.Vector3(2.15, 1.65, 4.15),
        camTarget: new THREE.Vector3(0.05, 0.72, -0.35),
        catAtProgress: (_p, out) => {
          out.set(0.28, 0, sceneId === 'sofa' ? -1.18 : -1.36);
          return { rotY: 0.1, scale: 0.98 };
        },
      };

    case 'sitInFront':
      return {
        duration: 0.8,
        camPos: new THREE.Vector3(1.65, 2.05, 4.35),
        camTarget: new THREE.Vector3(0, 0.76, 0.35),
        catAtProgress: (_p, out) => {
          out.set(0.08, 0, sceneId === 'sofa' ? 1.14 : 1.36);
          return { rotY: 0.14, scale: 0.96 };
        },
      };

    case 'sitBetween':
      return {
        duration: 0.8,
        camPos: new THREE.Vector3(1.4, 2.15, 4.45),
        camTarget: new THREE.Vector3(0, 0.78, 0),
        catAtProgress: (_p, out) => {
          out.set(0, sceneId === 'clause-bridge' ? 0.34 : 0, 0.08);
          return { rotY: 0.1, scale: 0.92 };
        },
      };

    case 'moveAcross':
      return {
        duration: 1.2,
        camPos: new THREE.Vector3(1.9, 2.35, 4.25),
        camTarget: new THREE.Vector3(0, 0.65, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(-1.18, 1.18, e);
          const step = Math.abs(Math.sin(e * Math.PI * 3)) * 0.06;
          out.set(x, step, 0.25);
          return { rotY: Math.PI / 2 - 0.18, scale: 0.92 };
        },
      };

    case 'movePast':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(2.55, 2.25, 4.15),
        camTarget: new THREE.Vector3(0.35, 0.72, -0.15),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const z = THREE.MathUtils.lerp(-1.35, 1.15, e);
          const step = Math.abs(Math.sin(e * Math.PI * 3)) * 0.06;
          out.set(0.95, step, z);
          return { rotY: 0.12, scale: 0.92 };
        },
      };

    case 'waitBeside':
      if (sceneId === 'box-place' || sceneId === 'table-counter') {
        return {
          duration: 0.75,
          camPos:
            sceneId === 'table-counter'
              ? new THREE.Vector3(0.45, 2.28, 5.15)
              : new THREE.Vector3(1.05, 2.08, 4.4),
          camTarget:
            sceneId === 'table-counter'
              ? new THREE.Vector3(-0.52, 0.88, 0.05)
              : new THREE.Vector3(-0.38, 0.72, 0),
          catAtProgress: (_p, out) => {
            out.set(sceneId === 'table-counter' ? -1.52 : -1.42, 0, 0.14);
            return { rotY: sceneId === 'table-counter' ? 0.34 : 0.28, scale: 0.94 };
          },
        };
      }
      if (sceneId === 'tunnel-path') {
        return {
          duration: 0.75,
          camPos: new THREE.Vector3(2.55, 2.05, 4.75),
          camTarget: new THREE.Vector3(0.05, 0.85, -0.05),
          catAtProgress: (_p, out) => {
            out.set(-1.54, 0, 0.08);
            return { rotY: 0.42, scale: 0.88 };
          },
        };
      }
      if (sceneId === 'sofa') {
        return {
          duration: 0.75,
          camPos: new THREE.Vector3(1.65, 2.1, 4.45),
          camTarget: new THREE.Vector3(-0.22, 0.78, -0.05),
          catAtProgress: (_p, out) => {
            out.set(-1.68, 0, 0.35);
            return { rotY: 0.42, scale: 0.94 };
          },
        };
      }
      return {
        duration: 0.75,
        camPos:
          sceneId === 'calendar-clock'
            ? new THREE.Vector3(1.65, 2.0, 4.15)
            : new THREE.Vector3(2.15, 2.05, 4.0),
        camTarget: new THREE.Vector3(0.15, 0.95, 0),
        catAtProgress: (_p, out) => {
          const safe = getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.25, scale: 0.96 };
        },
      };

    case 'eatFish':
      if (isFirstLessonFishDoubleTake(spec)) {
        return {
          duration: EAT_FISH_DURATION,
          camPos: new THREE.Vector3(1.85, 2.08, 4.25),
          camTarget: new THREE.Vector3(.22, .78, .25),
          catAtProgress: (_p, out) => {
            out.set(EAT_FISH_CAT_BASE_POS.x, EAT_FISH_CAT_BASE_POS.y, EAT_FISH_CAT_BASE_POS.z);
            return { rotY: EAT_FISH_YAW, scale: EAT_FISH_CAT_SCALE, pitch: .22 };
          },
        };
      }
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(2.15, 2.05, 3.65),
        camTarget: new THREE.Vector3(0.15, 0.75, 0.1),
        catAtProgress: (_p, out) => {
          out.set(-0.22, 0, 0.15);
          return { rotY: 0.65, scale: 0.98, pitch: 0.14 };
        },
      };

    case 'lookHungry':
      return {
        duration: 0.85,
        camPos: new THREE.Vector3(2.1, 2.0, 3.65),
        camTarget: new THREE.Vector3(0.12, 0.78, 0.1),
        catAtProgress: (_p, out) => {
          const safe =
            sceneId === 'fish-meal' || sceneId === 'studio-neutral'
              ? { x: -0.35, y: 0, z: 0.15 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.55, scale: 0.96, pitch: 0.12, roll: 0.12 };
        },
      };

    case 'sleep':
      return {
        duration: 0.85,
        camPos: new THREE.Vector3(1.9, 1.85, 3.2),
        camTarget: new THREE.Vector3(0, 0.75, 0),
        catAtProgress: (_p, out) => {
          const safe =
            sceneId === 'studio-neutral'
              ? { x: 0, y: 0, z: 0.05 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: -0.15, scale: 1.02, pitch: 0.22 };
        },
      };

    case 'searchFor':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(1.85, 2.0, 3.55),
        camTarget: new THREE.Vector3(0, 0.82, 0),
        catAtProgress: (p, out) => {
          const safe =
            sceneId === 'studio-neutral' || sceneId === 'toy-back'
              ? { x: 0, y: 0, z: 0.08 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          const sweep = Math.sin(p * Math.PI * 2) * 0.72;
          return { rotY: sweep, scale: 1.0, roll: 0.1 };
        },
      };

    case 'discover':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(1.85, 1.95, 3.45),
        camTarget: new THREE.Vector3(0, 0.82, 0.1),
        catAtProgress: (p, out) => {
          const hop = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.26;
          const safe =
            sceneId === 'studio-neutral' || sceneId === 'toy-back'
              ? { x: 0, y: 0, z: 0.08 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y + hop, safe.z);
          return { rotY: 0.12, scale: 1.02 };
        },
      };

    case 'listenTo':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(1.75, 1.9, 3.25),
        camTarget: new THREE.Vector3(0, 0.86, 0),
        catAtProgress: (_p, out) => {
          const safe =
            sceneId === 'studio-neutral' || sceneId === 'headphones-music'
              ? { x: 0, y: 0, z: 0.06 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.1, scale: 1.04 };
        },
      };

    case 'noticeSound':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(2.15, 2.0, 3.85),
        camTarget: new THREE.Vector3(0.25, 0.78, 0.08),
        catAtProgress: (p, out) => {
          const hop = Math.sin(Math.min(1, p * 1.6) * Math.PI) * 0.18;
          out.set(-0.38, hop, 0.12);
          return { rotY: 0.82, scale: 0.98, roll: 0.14 };
        },
      };

    case 'watchBird':
    case 'noticeBird':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(2.2, 2.15, 4.15),
        camTarget: new THREE.Vector3(0.25, 1.05, -0.05),
        catAtProgress: (_p, out) => {
          out.set(-0.55, 0, 0.18);
          return {
            rotY: 0.85,
            scale: 0.96,
            pitch: action === 'watchBird' ? -0.34 : -0.18,
          };
        },
      };

    case 'lecture':
    case 'lookBored':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(1.75, 2.25, 4.6),
        camTarget: new THREE.Vector3(0.2, 1.12, -0.1),
        catAtProgress: (_p, out) => {
          out.set(-0.78, 0.22, 0.22);
          return { rotY: 0.34, scale: 0.95 };
        },
      };

    case 'squeezeFail':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(2.05, 2.05, 3.45),
        camTarget: new THREE.Vector3(0, 0.72, 0),
        catAtProgress: (p, out) => {
          const push = Math.sin(Math.min(1, p * 1.5) * Math.PI) * 0.1;
          out.set(-0.98 + push, 0, 0.22);
          return { rotY: 0.75, scale: 1.02, pitch: 0.14 };
        },
      };

    case 'fitComfortably':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(2.25, 2.25, 3.65),
        camTarget: new THREE.Vector3(0, 0.75, 0),
        catAtProgress: (_p, out) => {
          out.set(0, 0.08, 0.02);
          return { rotY: 0.12, scale: 0.94 };
        },
      };

    case 'inspectClues':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(1.55, 2.05, 4.1),
        camTarget: new THREE.Vector3(0.15, 0.88, 0),
        catAtProgress: (p, out) => {
          const lean = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.08;
          out.set(-0.68 + lean, 0, 0.18);
          return { rotY: 0.45, scale: 0.94, roll: 0.1 };
        },
      };

    case 'runShop':
      return {
        duration: 0.85,
        camPos: new THREE.Vector3(1.65, 2.15, 4.1),
        camTarget: new THREE.Vector3(0.05, 0.92, 0.15),
        catAtProgress: (_p, out) => {
          out.set(-0.15, 0, -0.58);
          return { rotY: 0.06, scale: 0.98 };
        },
      };

    case 'runFast':
      return {
        duration: 1.05,
        camPos: new THREE.Vector3(1.85, 2.15, 4.35),
        camTarget: new THREE.Vector3(0, 0.72, 0),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(-1.25, 1.15, e);
          const bounce = Math.abs(Math.sin(e * Math.PI * 5)) * 0.11;
          out.set(x, bounce, 0.22);
          return { rotY: Math.PI / 2 - 0.15, scale: 0.92, pitch: 0.16 };
        },
      };

    case 'calmDown':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(2.1, 2.08, 3.72),
        camTarget: new THREE.Vector3(0, sceneId === 'sofa' ? 1.15 : 0.88, 0),
        catAtProgress: (p, out) => {
          const settle = p < 0.36 ? Math.sin(p * 30) * 0.06 * (1 - p / 0.36) : 0;
          if (sceneId === 'sofa') {
            out.set(-0.22 + settle, 0.88, 0.08);
            return { rotY: 0.14, scale: 0.88, roll: settle * 1.1 };
          }
          if (sceneId === 'cushion-stool') {
            out.set(-0.28 + settle, 0.28, 0.08);
            return { rotY: 0.16, scale: 0.92, roll: settle * 1.1 };
          }
          const safe = getSafeSceneIdleAnchor(spec);
          out.set(safe.x + settle, safe.y, safe.z);
          return { rotY: 0.12, scale: 0.96, roll: settle * 1.1 };
        },
      };

    case 'brushCat':
      return {
        duration: 0.95,
        camPos:
          sceneId === 'table-counter'
            ? new THREE.Vector3(0.45, 2.28, 5.15)
            : new THREE.Vector3(1.85, 2.15, 4.45),
        camTarget:
          sceneId === 'table-counter'
            ? new THREE.Vector3(-0.52, 0.88, 0.05)
            : new THREE.Vector3(-0.2, 0.85, 0.05),
        catAtProgress: (p, out) => {
          const lean = Math.sin(p * Math.PI) * 0.06;
          if (sceneId === 'table-counter') {
            out.set(-1.52 + lean, 0, 0.24);
            return { rotY: 0.36, scale: 0.94, pitch: 0.05 };
          }
          const safe =
            sceneId === 'studio-neutral'
              ? { x: -0.2, y: 0, z: 0.12 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x + lean, safe.y, safe.z);
          return { rotY: 0.25, scale: 0.96, pitch: 0.05 };
        },
      };

    case 'recoverRest':
      return {
        duration: 0.85,
        camPos: new THREE.Vector3(2.1, 2.0, 3.85),
        camTarget: new THREE.Vector3(0.05, 0.75, 0),
        catAtProgress: (_p, out) => {
          if (sceneId === 'cushion-stool') {
            out.set(-0.28, 0.28, 0.08);
            return { rotY: 0.18, scale: 0.92, pitch: 0.14 };
          }
          const safe = getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.12, scale: 0.96, pitch: 0.1 };
        },
      };

    case 'focusAgent':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(1.85, 2.15, 4.1),
        camTarget: new THREE.Vector3(0.05, 0.78, 0),
        catAtProgress: (p, out) => {
          const hop = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.14;
          out.set(-0.76, hop, 0.24);
          return { rotY: 0.55, scale: 0.92 };
        },
      };

    case 'focusReceiver':
      return {
        duration: 0.9,
        camPos: new THREE.Vector3(1.95, 2.2, 4.15),
        camTarget: new THREE.Vector3(0.2, 0.78, 0),
        catAtProgress: (_p, out) => {
          out.set(-0.88, 0, 0.24);
          return { rotY: 0.92, scale: 0.88 };
        },
      };

    case 'linkCauseEffect':
      return {
        duration: 1.0,
        camPos: new THREE.Vector3(0.75, 2.45, 5.25),
        camTarget: new THREE.Vector3(0, 0.98, -0.15),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(-0.95, 0.95, e);
          const y = THREE.MathUtils.lerp(0.38, 0.52, e) + Math.sin(e * Math.PI) * 0.18;
          out.set(x, y, 0.08);
          return { rotY: THREE.MathUtils.lerp(Math.PI / 2 - 0.15, 0.2, e), scale: 0.86 };
        },
      };

    case 'invertClauses':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(0.75, 2.45, 5.25),
        camTarget: new THREE.Vector3(0, 0.98, -0.15),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(0.95, -0.98, e);
          const z = THREE.MathUtils.lerp(-0.08, 0.28, e);
          const hop = Math.sin(e * Math.PI) * 0.42;
          const y = THREE.MathUtils.lerp(0.52, 0.44, e) + hop;
          out.set(x, y, z);
          return { rotY: THREE.MathUtils.lerp(-0.3, 0.28, e), scale: 0.88 };
        },
      };

    case 'correlateRise':
      return {
        duration: 1.05,
        camPos: new THREE.Vector3(0.75, 2.5, 5.45),
        camTarget: new THREE.Vector3(0.02, 0.96, -0.15),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const x = THREE.MathUtils.lerp(-0.95, 0.98, e);
          const y = THREE.MathUtils.lerp(0.38, 0.68, e) + Math.sin(e * Math.PI) * 0.16;
          out.set(x, y, 0.08);
          return { rotY: THREE.MathUtils.lerp(0.45, -0.22, e), scale: 0.86, pitch: -0.14 };
        },
      };

    case 'stretchBow':
      return {
        duration: 1.15,
        camPos: new THREE.Vector3(2.1, 1.85, 3.55),
        camTarget: new THREE.Vector3(0.1, 0.72, 0.05),
        catAtProgress: (p, out) => {
          const stretch = Math.sin(Math.min(1, p * 1.15) * Math.PI);
          out.set(-0.15 + stretch * 0.12, 0, 0.08);
          return { rotY: 0.48, scale: 1.0, pitch: -0.22 };
        },
      };

    case 'pounceSpring':
      return {
        duration: 1.15,
        camPos: new THREE.Vector3(1.95, 2.05, 4.0),
        camTarget: new THREE.Vector3(0.1, 0.78, 0.1),
        catAtProgress: (p, out) => {
          if (p < 0.36) {
            const crouch = Math.sin((p / 0.36) * Math.PI * 3) * 0.04;
            out.set(-0.88, 0, 0.18 + crouch);
            return { rotY: Math.PI / 2 - 0.12, scale: 0.96, pitch: -0.16 };
          }
          const e = THREE.MathUtils.smoothstep((p - 0.36) / 0.64, 0, 1);
          const x = THREE.MathUtils.lerp(-0.88, 0.45, e);
          const arc = Math.sin(e * Math.PI) * 0.78;
          out.set(x, arc, 0.28);
          return { rotY: Math.PI / 2 - 0.18, scale: 0.96, pitch: 0.12 };
        },
      };

    case 'kneadPaws':
      return {
        duration: 1.1,
        camPos: new THREE.Vector3(1.9, 1.85, 3.45),
        camTarget: new THREE.Vector3(-0.1, 0.72, 0.05),
        catAtProgress: (_p, out) => {
          out.set(
            sceneId === 'cushion-stool' ? -0.28 : 0,
            sceneId === 'cushion-stool' ? 0.28 : 0,
            0.08
          );
          return { rotY: 0.18, scale: 0.96, pitch: 0.12 };
        },
      };

    case 'knockOver':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(2.15, 2.05, 3.9),
        camTarget: new THREE.Vector3(0.25, 0.78, 0.08),
        catAtProgress: (p, out) => {
          const lean = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.16;
          out.set(-0.18 + lean, 0, 0.22);
          return { rotY: 0.88, scale: 0.98, roll: -0.12 };
        },
      };

    case 'peekOut':
      return {
        duration: 1.05,
        camPos: new THREE.Vector3(2.2, 2.1, 3.5),
        camTarget: new THREE.Vector3(0.08, 0.85, 0.05),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const y = THREE.MathUtils.lerp(0.02, 0.24, e);
          out.set(0.05, y, 0.14);
          return { rotY: 0.24, scale: 0.94, roll: 0.2 };
        },
      };

    case 'sayWords':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(1.85, 2.0, 3.5),
        camTarget: new THREE.Vector3(0.08, 0.92, 0.05),
        catAtProgress: (p, out) => {
          const bob = Math.sin(p * Math.PI) * 0.08;
          const safe =
            sceneId === 'studio-neutral' || sceneId === 'two-cats-exchange'
              ? { x: -0.18, y: 0, z: 0.12 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y + bob, safe.z);
          return { rotY: 0.35, scale: 0.98, pitch: -0.15 };
        },
      };

    case 'tellListener':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(0.4, 2.2, 4.45),
        camTarget: new THREE.Vector3(0, 0.82, 0),
        catAtProgress: (p, out) => {
          const lean = Math.sin(p * Math.PI) * 0.16;
          out.set(-0.88 + lean, 0, 0.08);
          return { rotY: Math.PI / 2 - 0.16, scale: 0.94, pitch: -0.06 };
        },
      };

    case 'doTask':
      return {
        duration: 1.0,
        camPos: new THREE.Vector3(2.2, 2.15, 3.75),
        camTarget: new THREE.Vector3(0.05, 0.92, 0.05),
        catAtProgress: (_p, out) => {
          if (sceneId === 'table-counter') {
            out.set(-1.52, 0, 0.22);
            return { rotY: 0.45, scale: 0.94, pitch: 0.08 };
          }
          const safe =
            sceneId === 'studio-neutral'
              ? { x: -0.25, y: 0, z: 0.12 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.22, scale: 0.96, pitch: 0.06 };
        },
      };

    case 'makeBuild':
      return {
        duration: 1.1,
        camPos: new THREE.Vector3(1.95, 2.15, 3.9),
        camTarget: new THREE.Vector3(0.1, 0.92, 0),
        catAtProgress: (p, out) => {
          const hop = Math.abs(Math.sin(p * Math.PI * 2)) * 0.07;
          const safe =
            sceneId === 'studio-neutral' || sceneId === 'word-blocks'
              ? { x: -0.55, y: 0, z: 0.18 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y + hop, safe.z);
          return { rotY: 0.65, scale: 0.96, pitch: -0.08 };
        },
      };

    case 'riseSelf':
      return {
        duration: 1.25,
        camPos: new THREE.Vector3(2.1, 2.2, 3.85),
        camTarget: new THREE.Vector3(0, 1.02, 0.05),
        catAtProgress: (p, out) => {
          const e = THREE.MathUtils.smoothstep(p, 0, 1);
          const safe =
            sceneId === 'studio-neutral'
              ? { x: 0, y: 0, z: 0.06 }
              : getSafeSceneIdleAnchor(spec);
          const y = THREE.MathUtils.lerp(safe.y + 0.02, safe.y + 0.58, e);
          out.set(safe.x, y, safe.z);
          return { rotY: 0.12, scale: 0.96, pitch: -0.14 };
        },
      };

    case 'raiseObject':
      return {
        duration: 1.15,
        camPos: new THREE.Vector3(2.0, 2.1, 3.75),
        camTarget: new THREE.Vector3(0.08, 0.95, 0.08),
        catAtProgress: (_p, out) => {
          const safe =
            sceneId === 'studio-neutral' || sceneId === 'toy-back'
              ? { x: -0.28, y: 0, z: 0.15 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.46, scale: 0.98, pitch: -0.1 };
        },
      };

    case 'remindTrigger':
      return {
        duration: 1.0,
        camPos: new THREE.Vector3(1.7, 2.05, 4.15),
        camTarget: new THREE.Vector3(0.15, 0.95, 0),
        catAtProgress: (p, out) => {
          const hop = Math.sin(Math.min(1, p * 1.5) * Math.PI) * 0.24;
          out.set(-0.52, hop, 0.15);
          return { rotY: 0.35, scale: 0.98, roll: 0.12 };
        },
      };

    case 'waveHello':
      return {
        duration: 0.95,
        camPos: new THREE.Vector3(2.05, 2.1, 3.9),
        camTarget: new THREE.Vector3(0, 0.96, 0),
        catAtProgress: (_p, out) => {
          const safe =
            sceneId === 'studio-neutral'
              ? { x: 0, y: 0, z: 0.08 }
              : getSafeSceneIdleAnchor(spec);
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.12, scale: 1.0 };
        },
      };

    case 'smileHappy':
    case 'idle':
    default: {
      if (sceneId === 'calendar-clock') {
        return {
          duration: 0.75,
          camPos: new THREE.Vector3(1.65, 2.0, 4.15),
          camTarget: new THREE.Vector3(0.15, 0.95, 0),
          catAtProgress: (_p, out) => {
            out.set(-0.52, 0, 0.15);
            return { rotY: 0.25, scale: 0.96 };
          },
        };
      }
      if (sceneId === 'toy-back') {
        return {
          duration: 0.75,
          camPos: new THREE.Vector3(2.1, 2.0, 3.55),
          camTarget: new THREE.Vector3(0, 0.82, 0),
          catAtProgress: (_p, out) => {
            out.set(0, 0, 0.12);
            return { rotY: 0.15, scale: 0.96 };
          },
        };
      }
      const safe = getSafeSceneIdleAnchor(spec);
      return {
        duration: 0.75,
        camPos:
          sceneId === 'shop-counter'
            ? new THREE.Vector3(1.65, 2.15, 4.1)
            : sceneId === 'sofa'
              ? new THREE.Vector3(1.65, 2.1, 4.45)
              : DEFAULT_CAM_POS,
        camTarget:
          sceneId === 'shop-counter'
            ? new THREE.Vector3(0.05, 0.92, 0.15)
            : DEFAULT_CAM_TARGET,
        catAtProgress: (_p, out) => {
          out.set(safe.x, safe.y, safe.z);
          return { rotY: 0.1, scale: sceneId === 'studio-neutral' ? 1.0 : 0.96 };
        },
      };
    }
  }
}

export function getActionMotion(
  spec: SceneSpec,
  physicsOverride?: StagePhysicsOverride
): ActionEndpoints {
  const raw = getRawActionMotion(spec, physicsOverride);
  const isCrouched = spec.action === 'hideUnder';
  return {
    duration: raw.duration,
    camPos: raw.camPos,
    camTarget: raw.camTarget,
    catAtProgress: (p, out) => {
      const pose = raw.catAtProgress(p, out);
      const resolved = resolveCatSolidCollision(spec, out, pose.scale, { isCrouched });
      out.set(resolved.x, resolved.y, resolved.z);
      return pose;
    },
  };
}

export function resolveStageMotion(
  spec: SceneSpec,
  physicsOverride: StagePhysicsOverride | undefined,
  wordPlan: WordAssemblyPlan | null,
  collectedIds: string[],
  singleStepMode: boolean
): ActionEndpoints {
  if (!wordPlan) {
    return getActionMotion(spec, physicsOverride);
  }

  const duration =
    collectedIds.length === 0
      ? 0.75
      : wordPlan.mode === 'alphabet-explore'
        ? 1.05
        : singleStepMode
          ? wordPlan.deliveryStyle === 'push'
            ? 1.24
            : 1.12
          : Math.max(
              1.05,
              collectedIds.length * (wordPlan.deliveryStyle === 'push' ? 1.18 : 1.08)
            );

  return {
    duration,
    camPos: new THREE.Vector3(wordPlan.camPos.x, wordPlan.camPos.y, wordPlan.camPos.z),
    camTarget: new THREE.Vector3(
      wordPlan.camTarget.x,
      wordPlan.camTarget.y,
      wordPlan.camTarget.z
    ),
    catAtProgress: (p, out) => {
      const pose = evaluateWordAssemblyTimeline({
        plan: wordPlan,
        collectedIds,
        progress: p,
        singleStepMode,
      });
      out.set(pose.catPos.x, pose.catPos.y, pose.catPos.z);
      return {
        rotY: pose.catRotY,
        scale: 0.94,
        pitch: pose.catPitch,
        roll: pose.catRoll,
      };
    },
  };
}

export function resolveCompanionPoses(
  spec: SceneSpec,
  activeWordPlan: WordAssemblyPlan | null = null
): {
  companionA: CompanionPoseResult;
  companionB: CompanionPoseResult;
} {
  const count = activeWordPlan ? 1 : spec.characterCount ?? 1;
  if (activeWordPlan || count < 2) {
    return {
      companionA: { visible: false, x: 0.85, y: 0, z: 0.08, rotY: -0.22, scale: 0.86 },
      companionB: { visible: false, x: 1.18, y: 0, z: -0.05, rotY: -0.35, scale: 0.84 },
    };
  }

  if (spec.action === 'compareBig') {
    const pos = resolveCatSolidCollision(spec, { x: 0.48, y: 0, z: -0.04 }, 1.36);
    return {
      companionA: {
        visible: true,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        rotY: -0.34,
        scale: 1.36,
      },
      companionB: { visible: false, x: 1.18, y: 0, z: -0.05, rotY: -0.35, scale: 0.84 },
    };
  }

  if (spec.sceneId === 'cozy-lounge') {
    const pos = resolveCatSolidCollision(spec, { x: 1.12, y: 0.5, z: 0.29 }, 0.78);
    return {
      companionA: {
        visible: true,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        rotY: -0.72,
        scale: 0.78,
      },
      companionB: { visible: false, x: 1.18, y: 0, z: -0.05, rotY: -0.35, scale: 0.84 },
    };
  }

  if (spec.sceneId === 'classroom-lecture') {
    const pos = resolveCatSolidCollision(spec, { x: 0.68, y: 0, z: 0.72 }, 0.76);
    return {
      companionA: {
        visible: true,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        rotY: -Math.PI * 0.72,
        scale: 0.76,
        sleepyBored: spec.action === 'lookBored',
      },
      companionB: { visible: false, x: 1.18, y: 0, z: -0.05, rotY: -0.35, scale: 0.84 },
    };
  }

  if (spec.action === 'sitBetween' && count >= 3) {
    const baseY = spec.sceneId === 'clause-bridge' ? 0.38 : 0;
    const baseRightY = spec.sceneId === 'clause-bridge' ? 0.52 : 0;
    const posA = resolveCatSolidCollision(
      spec,
      { x: spec.sceneId === 'clause-bridge' ? -0.98 : -1.26, y: baseY, z: 0.08 },
      0.86
    );
    const posB = resolveCatSolidCollision(
      spec,
      { x: spec.sceneId === 'clause-bridge' ? 0.98 : 1.26, y: baseRightY, z: 0.08 },
      0.86
    );
    return {
      companionA: {
        visible: true,
        x: posA.x,
        y: posA.y,
        z: posA.z,
        rotY: 0.42,
        scale: 0.86,
      },
      companionB: {
        visible: true,
        x: posB.x,
        y: posB.y,
        z: posB.z,
        rotY: -0.42,
        scale: 0.86,
      },
    };
  }

  const isBrushTarget =
    spec.action === 'brushCat' ||
    (spec.sceneId === 'two-cats-exchange' && spec.action === 'recoverRest');
  const scaleA = isBrushTarget ? 0.68 : 0.86;
  const rawAX = count === 3 ? 0.12 : isBrushTarget ? 0.52 : 0.85;
  const rawAZ = isBrushTarget ? 0.14 : 0.08;
  const posA = resolveCatSolidCollision(spec, { x: rawAX, y: 0, z: rawAZ }, scaleA);

  const facingLeft =
    spec.action === 'giveObject' ||
    spec.action === 'receiveObject' ||
    spec.action === 'sayWords' ||
    spec.action === 'tellListener' ||
    spec.action === 'remindTrigger' ||
    spec.action === 'speakTo' ||
    spec.action === 'whisperTo';

  const rotYA = facingLeft
    ? -Math.PI / 2 + 0.16
    : isBrushTarget
      ? -0.38
      : -0.22;

  let companionB: CompanionPoseResult = {
    visible: false,
    x: 1.18,
    y: 0,
    z: -0.05,
    rotY: -0.35,
    scale: 0.84,
  };
  if (count >= 3) {
    const posB = resolveCatSolidCollision(spec, { x: 1.18, y: 0, z: -0.05 }, 0.84);
    companionB = {
      visible: true,
      x: posB.x,
      y: posB.y,
      z: posB.z,
      rotY: -0.35,
      scale: 0.84,
    };
  }

  return {
    companionA: {
      visible: true,
      x: posA.x,
      y: posA.y,
      z: posA.z,
      rotY: rotYA,
      scale: scaleA,
      isBrushTarget,
    },
    companionB,
  };
}
