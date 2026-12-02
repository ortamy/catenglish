import { CatAction, SceneId, SceneSpec } from '../types/learning';

export type SlowMoPlaybackRate = 1 | 0.5 | 0.25;
export type SlowMoSpeedPreset = 0.5 | 0.25;

export type SlowMoBoundaryState =
  | 'outside'
  | 'approaching'
  | 'threshold'
  | 'inside'
  | 'on-surface'
  | 'under-clearance'
  | 'above-plane'
  | 'elevated'
  | 'across-axis'
  | 'past-landmark'
  | 'clause-link'
  | 'anchored';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface SlowMoBoundaryMeta {
  sceneId: SceneId;
  zoneLabel: string;
  boundaryTitle: string;
  keyBoundsLabel: string;
  thresholdHint: string;
}

export interface SlowMoPhysicsTelemetry {
  progress: number;
  progressPercent: number;
  elapsedSec: number;
  durationSec: number;
  phaseLabel: string;
  boundaryState: SlowMoBoundaryState;
  boundaryBadge: string;
  transitionTrail: string;
  position: Vec3Tuple;
  velocity: {
    vx: number;
    vy: number;
    vz: number;
    speed: number;
  };
  vectorDirectionLabel: string;
  zoneLabel: string;
  boundaryTitle: string;
  keyBoundsLabel: string;
}

export function cycleSlowMoPlaybackRate(current: SlowMoPlaybackRate): SlowMoPlaybackRate {
  if (current === 1) return 0.5;
  if (current === 0.5) return 0.25;
  return 1;
}

export function toggleSlowMoSpeedPreset(current: SlowMoSpeedPreset): SlowMoSpeedPreset {
  return current === 0.5 ? 0.25 : 0.5;
}

export function formatPlaybackRateLabel(rate: SlowMoPlaybackRate): string {
  if (rate === 0.25) return '0.25x';
  if (rate === 0.5) return '0.5x';
  return '1x';
}

export function getSlowMoBoundaryMeta(spec: SceneSpec): SlowMoBoundaryMeta {
  switch (spec.sceneId) {
    case 'box-place':
    case 'tiny-vs-fit-box': {
      const scaleLabel =
        spec.boxSize === 'tiny'
          ? 'Compact Volume (0.85 × 0.48 m)'
          : spec.boxSize === 'adequate'
            ? 'Wide Volume (1.85 × 0.78 m)'
            : 'Containment Box (1.52 × 0.78 m)';
      return {
        sceneId: spec.sceneId,
        zoneLabel: '3D Volume & Rim',
        boundaryTitle: 'Box Wall & Top Opening Plane',
        keyBoundsLabel: scaleLabel,
        thresholdHint: 'Crossing top rim y = 0.78 m enters or exits enclosed interior.',
      };
    }
    case 'table-counter':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Surface & Clearance',
        boundaryTitle: 'Tabletop Plane & Underside Zone',
        keyBoundsLabel: 'Surface y = 1.05 m · Clearance y < 0.91 m',
        thresholdHint: 'Supports contact on top plane or shelter beneath deck.',
      };
    case 'doorway':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Portal Point',
        boundaryTitle: 'Doorway Jamb Threshold',
        keyBoundsLabel: 'Point Anchor at x = 0.68 m',
        thresholdHint: 'Marks exact threshold location next to the entrance.',
      };
    case 'tunnel-path':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Tube & Portals',
        boundaryTitle: 'Entry Ring · Axis · Exit Ring',
        keyBoundsLabel: 'Entry x = -1.06 m · Exit x = +1.06 m · Arch H = 1.82 m',
        thresholdHint: 'Linear path passes cleanly inside enclosed tunnel cylinder.',
      };
    case 'stairs':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Stepped Elevation',
        boundaryTitle: '4-Riser Staircase Envelope',
        keyBoundsLabel: 'y = 0.26 m → 1.04 m',
        thresholdHint: 'Stepped diagonal vector gains or drops vertical height.',
      };
    case 'fence':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Vertical Hurdle',
        boundaryTitle: 'Fence Crossing Plane (z = 0)',
        keyBoundsLabel: 'Fence Top y = 0.74 m · Peak Arc y = 1.48 m',
        thresholdHint: 'Parabolic arc clears vertical barrier plane without contact.',
      };
    case 'sofa':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Surface vs. Under',
        boundaryTitle: 'Sofa Cushion & Underside Clearance',
        keyBoundsLabel: 'Under y < 0.58 m · Seat y = 0.88 m',
        thresholdHint: 'Separates underside shelter space from upper seat plane.',
      };
    case 'rug-chair':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Surface & Flank',
        boundaryTitle: 'Rug Perimeter & Chair Flank Line',
        keyBoundsLabel: 'Rug r = 1.38 m · Chair Flank x = +0.95 m',
        thresholdHint: 'Traces horizontal sweep across surface or past landmark.',
      };
    case 'requester-path':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Speaker Origin Vector',
        boundaryTitle: 'Here Pad ↔ Far Crate Corridor',
        keyBoundsLabel: 'Here x = -1.15 m · There x = +1.25 m',
        thresholdHint: 'Directional transfer flips toward or away from speaker anchor.',
      };
    case 'passive-stage':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Focus Plinth',
        boundaryTitle: 'Spotlight Receiver Zone',
        keyBoundsLabel: 'Plinth x = +0.45 m · y = 0.38 m',
        thresholdHint: 'Shifts camera & spatial emphasis between actor and receiver.',
      };
    case 'clause-bridge':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Linked Zones',
        boundaryTitle: 'Cause Plinth ↔ Bridge ↔ Result Plinth',
        keyBoundsLabel: 'Left x = -0.98 m · Right x = +0.98 m',
        thresholdHint: 'Maps structural weight and directional flow across two zones.',
      };
    case 'bird-perch':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Sightline Vector',
        boundaryTitle: 'Cat Gaze ↔ Elevated Perch',
        keyBoundsLabel: 'Perch y = 1.73 m at (1.12, -0.35)',
        thresholdHint: 'Directed upward gaze locks onto elevated moving target.',
      };
    case 'cozy-lounge':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Lounge Sofas',
        boundaryTitle: 'Dual Conversational Sofa Seats & Coffee Table',
        keyBoundsLabel: 'Sofas y = 0.50 m · Table y = 0.35 m',
        thresholdHint: 'Supports both cats seated opposite each other in calm dialogue.',
      };
    case 'cushion-stool':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Rest & Rise Zone',
        boundaryTitle: 'Floor Cushion & Elevated Stool',
        keyBoundsLabel: 'Cushion y = 0.28 m · Stool y = 0.68 m',
        thresholdHint: 'Contrasts low rest surface with elevated perch height.',
      };
    case 'calendar-clock':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Time Anchor',
        boundaryTitle: 'Calendar / Clock Reference Frame',
        keyBoundsLabel: 'Stand x = +0.75 m',
        thresholdHint: 'Maps point, surface, and container metaphors onto time.',
      };
    case 'word-blocks':
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Scatter Field ↔ Rail',
        boundaryTitle: '3D Block Scatter Arena & Assembly Slots',
        keyBoundsLabel: 'Scattered Heights y = 0.21–0.77 m · Rail z = -0.88 m',
        thresholdHint: 'Cat picks up scattered cubes and locks each into the assembly rail.',
      };
    default:
      return {
        sceneId: spec.sceneId,
        zoneLabel: 'Stage Frame',
        boundaryTitle: 'Spatial Reference Grid',
        keyBoundsLabel: 'Stage Origin (0, 0, 0)',
        thresholdHint: 'Tracks cat position, heading, and velocity vector.',
      };
  }
}

export function classifyVelocityDirection(
  vx: number,
  vy: number,
  vz: number,
  speed: number
): string {
  if (speed < 0.08) return 'Anchored (0.0 m/s)';
  const parts: string[] = [];
  if (Math.abs(vy) >= 0.35) {
    parts.push(vy > 0 ? 'Ascending (+Y)' : 'Descending (-Y)');
  }
  if (Math.abs(vx) >= Math.abs(vz) && Math.abs(vx) >= 0.25) {
    parts.push(vx > 0 ? 'Rightward (+X)' : 'Leftward (-X)');
  } else if (Math.abs(vz) > Math.abs(vx) && Math.abs(vz) >= 0.25) {
    parts.push(vz > 0 ? 'Forward (+Z)' : 'Depthward (-Z)');
  }
  return parts.length > 0 ? parts.join(' · ') : 'Micro-shift';
}

function classifyBoundaryAndPhase(
  spec: SceneSpec,
  progress: number,
  pos: Vec3Tuple,
  vel: { vx: number; vy: number; vz: number; speed: number }
): {
  phaseLabel: string;
  boundaryState: SlowMoBoundaryState;
  boundaryBadge: string;
  transitionTrail: string;
} {
  const { action, sceneId } = spec;
  const p = Math.max(0, Math.min(1, progress));

  switch (action as CatAction) {
    case 'jumpInto': {
      const trail = 'Outside → Rim Threshold → Inside';
      if (p >= 0.88 || (Math.abs(pos.x) < 0.55 && pos.y < 0.48)) {
        return {
          phaseLabel: 'Inside Container',
          boundaryState: 'inside',
          boundaryBadge: 'Inside Box',
          transitionTrail: trail,
        };
      }
      if (pos.y >= 0.72 || pos.x >= -0.78) {
        return {
          phaseLabel: 'Crossing Rim',
          boundaryState: 'threshold',
          boundaryBadge: 'Rim Threshold',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Launch Approach',
        boundaryState: 'approaching',
        boundaryBadge: 'Outside Box',
        transitionTrail: trail,
      };
    }

    case 'jumpOutOf': {
      const trail = 'Inside → Rim Threshold → Outside';
      if (p <= 0.14 || (Math.abs(pos.x) < 0.55 && pos.y < 0.45 && p < 0.35)) {
        return {
          phaseLabel: 'Inside Container',
          boundaryState: 'inside',
          boundaryBadge: 'Inside Box',
          transitionTrail: trail,
        };
      }
      if (pos.y >= 0.68 || pos.x > -0.78) {
        return {
          phaseLabel: 'Clearing Rim',
          boundaryState: 'threshold',
          boundaryBadge: 'Rim Threshold',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Cleared Outside',
        boundaryState: 'outside',
        boundaryBadge: 'Outside Box',
        transitionTrail: trail,
      };
    }

    case 'sitInside':
    case 'fitComfortably':
    case 'peekOut':
      return {
        phaseLabel: action === 'peekOut' ? 'Peeking Above Rim' : 'Contained Inside',
        boundaryState: 'inside',
        boundaryBadge: 'Inside Volume',
        transitionTrail: 'Enclosed Boundary (In)',
      };

    case 'squeezeFail':
      return {
        phaseLabel: p > 0.25 && p < 0.75 ? 'Wall Contact' : 'Blocked Outside',
        boundaryState: 'outside',
        boundaryBadge: 'Volume Too Small',
        transitionTrail: 'Approach → Boundary Block',
      };

    case 'jumpOver': {
      const trail = 'Behind Fence → Hurdle Plane → Beyond';
      if (pos.z < -0.35) {
        return {
          phaseLabel: 'Approaching Fence',
          boundaryState: 'approaching',
          boundaryBadge: 'Pre-Barrier',
          transitionTrail: trail,
        };
      }
      if (Math.abs(pos.z) <= 0.35) {
        return {
          phaseLabel: 'Clearing Hurdle Plane',
          boundaryState: 'threshold',
          boundaryBadge: `Peak y=${pos.y.toFixed(2)}m`,
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Cleared Beyond',
        boundaryState: 'outside',
        boundaryBadge: 'Past Barrier',
        transitionTrail: trail,
      };
    }

    case 'moveThrough': {
      const trail = 'Entry Ring → Tube Axis → Exit Ring';
      if (pos.x < -1.05) {
        return {
          phaseLabel: 'At Entry Portal',
          boundaryState: 'approaching',
          boundaryBadge: 'Entry Ring',
          transitionTrail: trail,
        };
      }
      if (pos.x <= 1.05) {
        return {
          phaseLabel: 'Inside Tunnel Axis',
          boundaryState: 'inside',
          boundaryBadge: 'Inside Tube',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Cleared Exit Portal',
        boundaryState: 'outside',
        boundaryBadge: 'Exit Ring',
        transitionTrail: trail,
      };
    }

    case 'climbUp': {
      const trail = 'Ground → Risers 1–3 → Summit';
      if (pos.y < 0.22) {
        return {
          phaseLabel: 'Base Approach',
          boundaryState: 'approaching',
          boundaryBadge: 'Ground Level',
          transitionTrail: trail,
        };
      }
      if (pos.y < 0.92 && p < 0.92) {
        return {
          phaseLabel: 'Climbing Risers',
          boundaryState: 'elevated',
          boundaryBadge: `Climbing y=${pos.y.toFixed(2)}m`,
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Top Step Reached',
        boundaryState: 'on-surface',
        boundaryBadge: 'Top Platform',
        transitionTrail: trail,
      };
    }

    case 'climbDown': {
      const trail = 'Summit → Risers 3–1 → Ground';
      if (pos.y > 0.92) {
        return {
          phaseLabel: 'At Summit Edge',
          boundaryState: 'elevated',
          boundaryBadge: 'Top Platform',
          transitionTrail: trail,
        };
      }
      if (pos.y > 0.14 && p < 0.92) {
        return {
          phaseLabel: 'Stepping Down',
          boundaryState: 'elevated',
          boundaryBadge: `Descent y=${pos.y.toFixed(2)}m`,
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Ground Reached',
        boundaryState: 'on-surface',
        boundaryBadge: 'Ground Level',
        transitionTrail: trail,
      };
    }

    case 'jumpOff': {
      const trail = 'Surface Edge → Drop Arc → Floor';
      if (p < 0.16) {
        return {
          phaseLabel: 'On Table Surface',
          boundaryState: 'on-surface',
          boundaryBadge: 'Top Plane',
          transitionTrail: trail,
        };
      }
      if (p < 0.88) {
        return {
          phaseLabel: 'Leaving Surface',
          boundaryState: 'threshold',
          boundaryBadge: `Drop y=${pos.y.toFixed(2)}m`,
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Floor Contact',
        boundaryState: 'outside',
        boundaryBadge: 'Off Surface',
        transitionTrail: trail,
      };
    }

    case 'sitOn':
      return {
        phaseLabel: 'Resting on Plane',
        boundaryState: 'on-surface',
        boundaryBadge: sceneId === 'sofa' ? 'Sofa Seat' : 'Tabletop Plane',
        transitionTrail: 'Surface Support Contact (On)',
      };

    case 'hoverAbove':
      return {
        phaseLabel: 'Hovering Above Plane',
        boundaryState: 'above-plane',
        boundaryBadge: `Clearance y=${pos.y.toFixed(2)}m`,
        transitionTrail: 'Non-Contact Elevation (Above)',
      };

    case 'hideUnder':
      return {
        phaseLabel: 'Under Clearance Plane',
        boundaryState: 'under-clearance',
        boundaryBadge: sceneId === 'sofa' ? 'Under Sofa (<0.58m)' : 'Under Table (<0.91m)',
        transitionTrail: 'Lower Clearance Volume (Under)',
      };

    case 'moveAcross': {
      const trail = 'West Edge → Center Span → East Edge';
      if (Math.abs(pos.x) > 0.85) {
        return {
          phaseLabel: pos.x < 0 ? 'Entering Rug Edge' : 'Cleared Rug Edge',
          boundaryState: 'threshold',
          boundaryBadge: pos.x < 0 ? 'Entry Rim' : 'Exit Rim',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Crossing Surface Span',
        boundaryState: 'across-axis',
        boundaryBadge: 'Across Surface',
        transitionTrail: trail,
      };
    }

    case 'movePast': {
      const trail = 'Behind Landmark → Flank Plane → Ahead';
      if (pos.z < -0.55) {
        return {
          phaseLabel: 'Behind Chair',
          boundaryState: 'approaching',
          boundaryBadge: 'Back Quadrant',
          transitionTrail: trail,
        };
      }
      if (pos.z <= 0.15) {
        return {
          phaseLabel: 'Passing Flank',
          boundaryState: 'threshold',
          boundaryBadge: 'Beside Landmark',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Past Landmark',
        boundaryState: 'past-landmark',
        boundaryBadge: 'Cleared Ahead',
        transitionTrail: trail,
      };
    }

    case 'linkCauseEffect':
    case 'invertClauses':
    case 'correlateRise': {
      const trail =
        action === 'invertClauses'
          ? 'Result Plinth → Front Spotlight'
          : action === 'correlateRise'
            ? 'Low Left → Rising Bridge → High Right'
            : 'Condition Plinth → Bridge → Result Plinth';
      if (p < 0.25) {
        return {
          phaseLabel: action === 'invertClauses' ? 'Trailing Clause' : 'Origin Clause',
          boundaryState: 'clause-link',
          boundaryBadge: action === 'invertClauses' ? 'Right Plinth' : 'Left Plinth',
          transitionTrail: trail,
        };
      }
      if (p < 0.78) {
        return {
          phaseLabel:
            action === 'invertClauses' ? 'Fronting Jump' : 'Crossing Bridge',
          boundaryState: 'threshold',
          boundaryBadge: 'Bridge Transfer',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel:
          action === 'invertClauses'
            ? 'Fronted Focus'
            : action === 'correlateRise'
              ? 'Elevated Match'
              : 'Outcome Reached',
        boundaryState: 'clause-link',
        boundaryBadge: action === 'invertClauses' ? 'Front Focus' : 'Right Plinth',
        transitionTrail: trail,
      };
    }

    case 'pounceSpring': {
      const trail = 'Coiled Crouch → Spring Arc → Target';
      if (p < 0.36) {
        return {
          phaseLabel: 'Potential Coil',
          boundaryState: 'anchored',
          boundaryBadge: 'Crouched Ready',
          transitionTrail: trail,
        };
      }
      if (p < 0.9) {
        return {
          phaseLabel: 'Airborne Pounce',
          boundaryState: 'threshold',
          boundaryBadge: `Arc y=${pos.y.toFixed(2)}m`,
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Target Contact',
        boundaryState: 'on-surface',
        boundaryBadge: 'Landed on Toy',
        transitionTrail: trail,
      };
    }

    case 'riseSelf':
    case 'raiseObject': {
      const trail = 'Base Height → Vertical Lift → Peak';
      if (p < 0.2) {
        return {
          phaseLabel: 'Base Level',
          boundaryState: 'anchored',
          boundaryBadge: 'Start Height',
          transitionTrail: trail,
        };
      }
      if (p < 0.92) {
        return {
          phaseLabel: action === 'riseSelf' ? 'Rising Upward' : 'Lifting Object',
          boundaryState: 'elevated',
          boundaryBadge: '+Y Vector',
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Peak Elevation',
        boundaryState: 'elevated',
        boundaryBadge: 'Target Height',
        transitionTrail: trail,
      };
    }

    case 'giveObject':
    case 'receiveObject': {
      const trail =
        action === 'giveObject'
          ? 'Origin → Outward Transfer → Receiver'
          : 'Source → Inward Transfer → Here';
      return {
        phaseLabel:
          p < 0.2 ? 'Release Point' : p < 0.85 ? 'Transfer Vector' : 'Received',
        boundaryState: p >= 0.85 ? 'anchored' : 'threshold',
        boundaryBadge: action === 'giveObject' ? 'Outward Flow' : 'Inward Flow',
        transitionTrail: trail,
      };
    }

    case 'sitBehind':
      return {
        phaseLabel: 'Behind Landmark',
        boundaryState: 'outside',
        boundaryBadge: `Depth z=${pos.z.toFixed(2)}m`,
        transitionTrail: 'Rear Zone (Behind)',
      };

    case 'sitInFront':
      return {
        phaseLabel: 'In Front of Landmark',
        boundaryState: 'outside',
        boundaryBadge: `Front z=${pos.z.toFixed(2)}m`,
        transitionTrail: 'Foreground Zone (In Front)',
      };

    case 'sitBetween':
      return {
        phaseLabel: 'Between Flanking Anchors',
        boundaryState: 'inside',
        boundaryBadge: 'Center Corridor',
        transitionTrail: 'Left Anchor ↔ Cat ↔ Right Anchor',
      };

    case 'waitBeside':
      return {
        phaseLabel: 'Anchored Beside Landmark',
        boundaryState: 'anchored',
        boundaryBadge: 'Proximity Point',
        transitionTrail: 'Boundary Proximity Anchor',
      };

    case 'inspectClues': {
      const trail = 'Scatter Field → Pickup → Assembly Slot';
      if (p < 0.44) {
        return {
          phaseLabel: vel.speed > 0.12 ? 'Moving to Cube' : 'Scatter Field Ready',
          boundaryState: vel.speed > 0.12 ? 'approaching' : 'anchored',
          boundaryBadge: vel.speed > 0.12 ? 'Approaching Block' : 'Tap 3D Cube',
          transitionTrail: trail,
        };
      }
      if (p < 0.9) {
        return {
          phaseLabel: 'Delivering to Slot',
          boundaryState: 'threshold',
          boundaryBadge: `Arc y=${pos.y.toFixed(2)}m`,
          transitionTrail: trail,
        };
      }
      return {
        phaseLabel: 'Slot Locked',
        boundaryState: 'inside',
        boundaryBadge: 'Assembly Rail',
        transitionTrail: trail,
      };
    }

    default: {
      const moving = vel.speed > 0.12 && p < 0.98;
      return {
        phaseLabel: moving ? 'Active Vector Motion' : 'Spatial Anchor Ready',
        boundaryState: moving ? 'threshold' : 'anchored',
        boundaryBadge: moving ? `${vel.speed.toFixed(2)} m/s` : 'Stable Pose',
        transitionTrail: moving ? 'Start → Vector Motion → Target' : 'Stage Reference Anchor',
      };
    }
  }
}

export function computeSlowMoTelemetry(params: {
  spec: SceneSpec;
  progress: number;
  durationSec: number;
  currentPos: Vec3Tuple;
  velocityVec: Vec3Tuple;
}): SlowMoPhysicsTelemetry {
  const { spec, progress, durationSec, currentPos, velocityVec } = params;
  const clampedP = Math.max(0, Math.min(1, progress));
  const safeDuration = Math.max(0.01, durationSec);
  const meta = getSlowMoBoundaryMeta(spec);

  const speed = Math.hypot(velocityVec.x, velocityVec.y, velocityVec.z);
  const vel = {
    vx: Number(velocityVec.x.toFixed(2)),
    vy: Number(velocityVec.y.toFixed(2)),
    vz: Number(velocityVec.z.toFixed(2)),
    speed: Number(speed.toFixed(2)),
  };

  const pos = {
    x: Number(currentPos.x.toFixed(2)),
    y: Number(currentPos.y.toFixed(2)),
    z: Number(currentPos.z.toFixed(2)),
  };

  const classified = classifyBoundaryAndPhase(spec, clampedP, pos, vel);
  const vectorDirectionLabel = classifyVelocityDirection(
    vel.vx,
    vel.vy,
    vel.vz,
    vel.speed
  );

  return {
    progress: clampedP,
    progressPercent: Math.round(clampedP * 100),
    elapsedSec: Number((clampedP * safeDuration).toFixed(2)),
    durationSec: Number(safeDuration.toFixed(2)),
    phaseLabel: classified.phaseLabel,
    boundaryState: classified.boundaryState,
    boundaryBadge: classified.boundaryBadge,
    transitionTrail: classified.transitionTrail,
    position: pos,
    velocity: vel,
    vectorDirectionLabel,
    zoneLabel: meta.zoneLabel,
    boundaryTitle: meta.boundaryTitle,
    keyBoundsLabel: meta.keyBoundsLabel,
  };
}
