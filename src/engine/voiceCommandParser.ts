import {
  type CatActorCollider,
  type CatPhysicsBody,
  type CatPhysicsEvents,
  DEFAULT_CAT_RADIUS,
  stepCatPhysics,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import {
  ALL_TOWN_HOTSPOTS,
  getGrandWorldTerrainHeight,
  getLocationPhysicsLayout,
  getLocationSpec,
  TOWN_PROPS,
  type TownLocationId,
  type TownTargetId,
  type Vec3Town,
} from './catTownWorld.ts';
import { getDifficultyDefaultFromTrack, type TalkDifficulty } from './talkWithCatEngine.ts';
import type { AiProviderConfig, UserProgress } from '../types/learning.ts';

export type VoiceActionVerb =
  | 'walk'
  | 'run'
  | 'go'
  | 'jump'
  | 'hop'
  | 'climb'
  | 'stop'
  | 'sit'
  | 'wait'
  | 'stand'
  | 'hide'
  | 'put'
  | 'slide'
  | 'wave'
  | 'sleep'
  | 'visit';

export type VoicePreposition =
  | 'to'
  | 'in'
  | 'inside'
  | 'into'
  | 'on'
  | 'onto'
  | 'on top of'
  | 'over'
  | 'under'
  | 'behind'
  | 'beside'
  | 'next to'
  | 'near'
  | 'between'
  | 'across'
  | 'through'
  | 'down'
  | 'up'
  | 'at'
  | 'around'
  | 'along'
  | 'in front of';

export type VoiceStepMotion =
  | 'navigate'
  | 'jumpOnto'
  | 'jumpOver'
  | 'jumpInto'
  | 'passPortal'
  | 'orbit'
  | 'climbRamp'
  | 'slideRamp'
  | 'hideBehind'
  | 'stop'
  | 'pose'
  | 'pickAndPlace';

export type VoiceTargetKind = 'prop' | 'portal' | 'surface' | 'tree' | 'companion' | 'stop';

export type VoiceLandmarkTarget = TownTargetId | 'tree' | 'companion' | 'stop';

export interface VoiceActionStep {
  id: string;
  verb: VoiceActionVerb;
  preposition: VoicePreposition | null;
  targetId: VoiceLandmarkTarget;
  targetLabel: string;
  targetKind: VoiceTargetKind;
  motion: VoiceStepMotion;
  waypoint: Vec3Town;
  approachPoint?: Vec3Town;
  exitPoint?: Vec3Town;
  orbitWaypoints?: Vec3Town[];
  expectedPortalId?: string;
  expectedSurfaceIds?: string[];
  preferredSurfaceId?: string;
  obstacleRadius?: number;
  stopDistance: number;
  moveSpeed: number;
  requiresJump?: boolean;
  sentence: string;
  formula: string;
  matchedHotspotId?: string;
}

export interface VoiceCommandPlan {
  recognized: boolean;
  source: 'local' | 'ai';
  rawInput: string;
  normalizedSentence: string;
  locationId: TownLocationId;
  steps: VoiceActionStep[];
  coachMessage: string;
  correctionHint?: string;
  mismatchReason?:
    | 'empty'
    | 'stop-only'
    | 'missing-verb'
    | 'missing-preposition'
    | 'missing-target'
    | 'incompatible-preposition'
    | 'target-not-in-location'
    | 'unknown';
  vectorFormula: string;
  suggestedPhrases: string[];
  completedChallengeId?: string;
  voiceRewardId?: string;
  coinReward: number;
  isStopCommand: boolean;
}

export interface VoiceChallengePrompt {
  id: string;
  level: 'A1' | 'A2' | 'B1';
  locationId: TownLocationId;
  prompt: string;
  hint: string;
  rewardCoins: number;
}

export interface VoiceStepRuntimeState {
  stepIndex: number;
  phase: 'approach' | 'traverse' | 'jump' | 'complete';
  orbitIndex: number;
  stepElapsedSec: number;
  jumpIssuedCount: number;
  blockedAccumSec: number;
  passedPortalId: string | null;
  lastStandingSurfaceId: string | null;
}

export interface VoiceExecutionVerification {
  completed: boolean;
  stepsCompleted: number;
  passedPortalIds: string[];
  landedSurfaceIds: string[];
  finalPos: Vec3Town;
  grounded: boolean;
}

interface TargetCatalogInfo {
  id: VoiceLandmarkTarget;
  label: string;
  kind: VoiceTargetKind;
  center: Vec3Town;
  radius: number;
  topSurfaceY: number;
  allowedPreps: VoicePreposition[];
  preferredPreps: VoicePreposition[];
  preferredVerb: VoiceActionVerb;
  surfaceIds?: string[];
  preferredSurfaceId?: string;
  portalId?: string;
  approachPoint: Vec3Town;
  behindPoint?: Vec3Town;
}

const VALID_AI_TARGETS = new Set<VoiceLandmarkTarget>([
  'fountain',
  'plaza-bench',
  'lantern',
  'cafe',
  'cafe-counter',
  'cafe-table',
  'bistro-table',
  'sofa',
  'umbrella',
  'park',
  'bench',
  'tunnel',
  'box',
  'ball',
  'post',
  'postbox',
  'ramp',
  'crate',
  'bus-stop',
  'crosswalk',
  'streetlamp',
  'arch',
  'column',
  'plinth',
  'urn',
  'telescope',
  'dome',
  'star-lantern',
  'parapet',
  'noticeboard',
  'bakery',
  'market-stall',
  'harbor-dock',
  'clocktower',
  'library',
  'lectern',
  'beach',
  'ocean-pier',
  'lighthouse',
  'surfboard',
  'mountain-trail',
  'campfire',
  'waterfall',
  'overlook',
  'tree',
  'companion',
  'stop',
]);

const TARGET_PATTERNS: {
  id: VoiceLandmarkTarget;
  locationHint?: TownLocationId;
  patterns: RegExp[];
}[] = [
  { id: 'companion', patterns: [/\bcompanion(?:\s+cat)?\b/, /\bginger\s+cat\b/, /\bkitten\b/, /\bfriend\s+cat\b/, /\bother\s+cat\b/] },
  { id: 'tree', patterns: [/\btrees?\b/, /\bcypress\b/, /\btrunk\b/] },
  { id: 'lighthouse', patterns: [/\blighthouse\b/, /\bbeacon\b/, /\bbreakwater\b/] },
  { id: 'ocean-pier', patterns: [/\bocean\s*pier\b/, /\blong\s*pier\b/] },
  { id: 'surfboard', patterns: [/\bsurfboard\b/, /\bsurf\b/] },
  { id: 'beach', patterns: [/\bbeach\b/, /\bcove\b/, /\bsand\b/, /\bshore\b/, /\bsea\b/, /\bocean\b/, /\bwaves\b/] },
  { id: 'waterfall', patterns: [/\bwaterfall\b/, /\bcascade\b/, /\bfalls\b/] },
  { id: 'campfire', patterns: [/\bcampfire\b/, /\bfirepit\b/, /\bcamp\b/, /\bfire\b/] },
  { id: 'overlook', patterns: [/\boverlook\b/, /\bsummit\b/, /\bpeak\b/] },
  { id: 'mountain-trail', patterns: [/\bmountain(?:\s*trail)?\b/, /\bstream\s*bridge\b/, /\bpine\s*peaks?\b/, /\btrail\b/, /\bbridge\b/, /\bhill\b/] },
  { id: 'noticeboard', patterns: [/\bnoticeboard\b/, /\bnotice\s*board\b/, /\bbulletin\b/] },
  { id: 'bakery', patterns: [/\bbakery\b/, /\bpatisserie\b/, /\bbread\b/] },
  { id: 'market-stall', patterns: [/\bmarket\s*stall\b/, /\bmarket\b/, /\bstall\b/] },
  { id: 'harbor-dock', patterns: [/\bharbor\b/, /\bharbour\b/, /\bpier\b/, /\bdock\b/, /\bquay\b/, /\bboardwalk\b/] },
  { id: 'clocktower', patterns: [/\bclock\s*tower\b/, /\bclocktower\b/, /\bclock\b/, /\btower\b/] },
  { id: 'library', patterns: [/\blibrary\b/, /\bbooks\b/] },
  { id: 'lectern', patterns: [/\blectern\b/, /\bpodium\b/] },
  { id: 'plaza-bench', locationHint: 'plaza', patterns: [/\bplaza\s*bench\b/, /\bbench\b/, /\bseat\b/] },
  { id: 'fountain', patterns: [/\bfountain\b/, /\bwater\b/, /\bsquare\b/] },
  { id: 'lantern', locationHint: 'plaza', patterns: [/\blantern\b/, /\bplanter\b/] },
  { id: 'sofa', patterns: [/\bsofa\b/, /\bcouch\b/] },
  { id: 'cafe-counter', patterns: [/\bcafe\s*counter\b/, /\bcounter\b/, /\bmenu\b/, /\bespresso\b/, /\blatte\b/, /\bcroissant\b/, /\bpastry\b/, /\border\b/, /\bbarista\b/] },
  { id: 'bistro-table', patterns: [/\bbistro(?:\s*table)?\b/] },
  { id: 'cafe-table', patterns: [/\bcafe\s*table\b/, /\btable\b/, /\bmug\b/, /\btea\b/] },
  { id: 'umbrella', patterns: [/\bumbrella\b/, /\bparasol\b/] },
  { id: 'cafe', patterns: [/\bcafe\b/, /\bkiosk\b/, /\bcoffee\s*shop\b/, /\bpatio\b/] },
  { id: 'bench', patterns: [/\bpark\s*bench\b/, /\bbench\b/, /\bseat\b/] },
  { id: 'tunnel', patterns: [/\bmint\s*tunnel\b/, /\btunnel\b/, /\btube\b/] },
  { id: 'box', patterns: [/\bcardboard\s*box\b/, /\bmint\s*box\b/, /\bbox\b/] },
  { id: 'ball', patterns: [/\bcoral\s*ball\b/, /\bball\b/, /\btoy\b/] },
  { id: 'ramp', patterns: [/\bdelivery\s*ramp\b/, /\bramp\b/, /\bslope\b/] },
  { id: 'crate', patterns: [/\bdelivery\s*crate\b/, /\bcrates?\b/, /\bparcel\b/, /\bdeck\b/] },
  { id: 'postbox', patterns: [/\bpost\s*box\b/, /\bmailbox\b/, /\bletterbox\b/] },
  { id: 'post', patterns: [/\bpost\s*office\b/, /\bpost\b/] },
  { id: 'crosswalk', patterns: [/\bzebra\s*crosswalk\b/, /\bcrosswalk\b/, /\bstripes\b/, /\broad\b/, /\bstreet\b/] },
  { id: 'streetlamp', patterns: [/\bstreet\s*lamp\b/, /\blamp\b/, /\blight\b/] },
  { id: 'bus-stop', patterns: [/\bbus\s*stop\b/, /\bshelter\b/, /\bcanopy\b/] },
  { id: 'arch', patterns: [/\broman\s*arch\b/, /\bstone\s*arch\b/, /\barchway\b/, /\barch\b/] },
  { id: 'column', patterns: [/\bmarble\s*columns?\b/, /\bcolumns?\b/, /\bpillars?\b/] },
  { id: 'plinth', patterns: [/\bstone\s*plinth\b/, /\bstepped\s*plinth\b/, /\bplinth\b/, /\bpedestal\b/, /\bsteps\b/] },
  { id: 'urn', patterns: [/\burn\b/, /\bamphora\b/, /\bvase\b/, /\bpot\b/] },
  { id: 'telescope', patterns: [/\btelescope\b/, /\bscope\b/, /\btripod\b/] },
  { id: 'dome', patterns: [/\bobservatory\s*dome\b/, /\bdome\b/] },
  { id: 'star-lantern', locationHint: 'observatory', patterns: [/\bstar\s*lantern\b/, /\blantern\b/] },
  { id: 'parapet', patterns: [/\bparapet\b/, /\bledge\b/, /\brailing\b/, /\bwall\b/] },
];

const PREPOSITION_ORDER: { prep: VoicePreposition; regex: RegExp }[] = [
  { prep: 'on top of', regex: /\bon\s+top\s+of\b/ },
  { prep: 'next to', regex: /\bnext\s+to\b/ },
  { prep: 'in front of', regex: /\bin\s+front\s+of\b/ },
  { prep: 'through', regex: /\b(?:through|thru)\b/ },
  { prep: 'across', regex: /\bacross\b/ },
  { prep: 'along', regex: /\balong\b/ },
  { prep: 'between', regex: /\bbetween\b/ },
  { prep: 'behind', regex: /\bbehind\b/ },
  { prep: 'under', regex: /\b(?:under|underneath|beneath|below)\b/ },
  { prep: 'beside', regex: /\b(?:beside|by)\b/ },
  { prep: 'near', regex: /\bnear\b/ },
  { prep: 'around', regex: /\baround\b/ },
  { prep: 'over', regex: /\bover\b/ },
  { prep: 'into', regex: /\binto\b/ },
  { prep: 'inside', regex: /\binside\b/ },
  { prep: 'onto', regex: /\bonto\b/ },
  { prep: 'in', regex: /\bin\b/ },
  { prep: 'on', regex: /\bon\b/ },
  { prep: 'down', regex: /\bdown\b/ },
  { prep: 'up', regex: /\bup\b/ },
  { prep: 'at', regex: /\bat\b/ },
  { prep: 'to', regex: /\b(?:to|toward|towards)\b/ },
];

function cleanSpeechText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bplease\b|\bcan you\b|\bcould you\b|\bcat\b(?=\s+(?:walk|run|go|jump|hop|climb|stop|sit|wait|stand|hide))/g, '')
    .replace(/\bthe cat\b/g, '')
    .replace(/\btunnell\b/g, 'tunnel')
    .replace(/\b(?:fountian|foutain)\b/g, 'fountain')
    .replace(/\bbech\b/g, 'bench')
    .replace(/\b(?:coffe|caffee)\b/g, 'cafe')
    .replace(/\bplint\b/g, 'plinth')
    .replace(/\bwalks|walking|walked\b/g, 'walk')
    .replace(/\bruns|running|ran\b/g, 'run')
    .replace(/\bgoes|going\b/g, 'go')
    .replace(/\bjumps|jumping|jumped\b/g, 'jump')
    .replace(/\bhops|hopping|hopped\b/g, 'hop')
    .replace(/\bclimbs|climbing|climbed\b/g, 'climb')
    .replace(/\bstops|stopping|stopped\b/g, 'stop')
    .replace(/\bsits|sitting|sat\b/g, 'sit')
    .replace(/\bstands|standing|stood\b/g, 'stand')
    .replace(/\bwaits|waiting|waited\b/g, 'wait')
    .replace(/\bhides|hiding|hid\b/g, 'hide')
    .replace(/\bslides|sliding|slid\b/g, 'slide')
    .replace(/\bvisits|visiting|visited\b/g, 'visit')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectVerb(clause: string): VoiceActionVerb | null {
  if (/\b(?:stop|halt|freeze|brake)\b/.test(clause)) return 'stop';
  if (/\b(?:put|place|drop|bring|carry)\b/.test(clause)) return 'put';
  if (/\b(?:hide|duck|peek|crouch)\b/.test(clause)) return 'hide';
  if (/\b(?:slide|glide|coast)\b/.test(clause)) return 'slide';
  if (/\b(?:climb|ascend)\b/.test(clause)) return 'climb';
  if (/\bhop\b/.test(clause)) return 'hop';
  if (/\b(?:jump|leap|bounce|vault)\b/.test(clause)) return 'jump';
  if (/\b(?:run|sprint|dash|rush|jog)\b/.test(clause)) return 'run';
  if (/\bgo\b/.test(clause)) return 'go';
  if (/\bstand\b/.test(clause)) return 'stand';
  if (/\b(?:sit|rest|perch|relax)\b/.test(clause)) return 'sit';
  if (/\bwait\b/.test(clause)) return 'wait';
  if (/\b(?:wave|greet|meow)\b/.test(clause)) return 'wave';
  if (/\b(?:sleep|nap|snooze)\b/.test(clause)) return 'sleep';
  if (/\bvisit\b/.test(clause)) return 'visit';
  if (/\b(?:walk|move|head|stroll|explore|come|cross|step)\b/.test(clause)) return 'walk';
  return null;
}

function detectPreposition(clause: string): VoicePreposition | null {
  for (const item of PREPOSITION_ORDER) {
    if (item.regex.test(clause)) {
      return item.prep;
    }
  }
  return null;
}

function detectRawTarget(
  clause: string,
  locationId: TownLocationId
): { targetId: VoiceLandmarkTarget | null; inCurrentLocation: boolean } {
  const loc = getLocationSpec(locationId);
  const layout = getLocationPhysicsLayout(locationId);
  const localPropIds = new Set(loc.props.map((p) => p.id));

  for (const entry of TARGET_PATTERNS) {
    if (!entry.patterns.some((re) => re.test(clause))) continue;

    if (entry.id === 'tree') {
      const hasTree = layout.cylinders.some((c) => c.kind === 'tree');
      return { targetId: 'tree', inCurrentLocation: hasTree };
    }
    if (entry.id === 'companion') {
      const hasCompanion = loc.hotspots.length > 0;
      return { targetId: 'companion', inCurrentLocation: hasCompanion };
    }
    if (entry.id === 'stop') continue;
    if (entry.locationHint && entry.locationHint !== locationId && !localPropIds.has(entry.id)) {
      continue;
    }
    if (localPropIds.has(entry.id)) {
      return { targetId: entry.id, inCurrentLocation: true };
    }
  }

  // Fallback check: did user name a landmark from another location?
  for (const entry of TARGET_PATTERNS) {
    if (entry.id === 'tree' || entry.id === 'companion') continue;
    if (entry.patterns.some((re) => re.test(clause))) {
      return { targetId: entry.id, inCurrentLocation: false };
    }
  }

  return { targetId: null, inCurrentLocation: true };
}

function resolveTargetCatalog(
  targetId: VoiceLandmarkTarget,
  locationId: TownLocationId,
  catPos: Vec3Town,
  companionPositions: Vec3Town[] = []
): TargetCatalogInfo | null {
  const loc = getLocationSpec(locationId);
  const layout = getLocationPhysicsLayout(locationId);

  if (targetId === 'tree') {
    const trees = layout.cylinders.filter((c) => c.kind === 'tree');
    if (trees.length === 0) return null;
    let nearest = trees[0];
    let bestDist = Infinity;
    for (const tr of trees) {
      const d = Math.hypot(tr.x - catPos.x, tr.z - catPos.z);
      if (d < bestDist) {
        bestDist = d;
        nearest = tr;
      }
    }
    const dx = catPos.x - nearest.x;
    const dz = catPos.z - nearest.z;
    const len = Math.hypot(dx, dz) || 1;
    const standDist = nearest.radius + DEFAULT_CAT_RADIUS + 0.45;
    return {
      id: 'tree',
      label: nearest.label,
      kind: 'tree',
      center: { x: nearest.x, y: 0, z: nearest.z },
      radius: nearest.radius,
      topSurfaceY: 0,
      allowedPreps: ['to', 'near', 'beside', 'next to', 'around', 'behind', 'in front of', 'at'],
      preferredPreps: ['to', 'near', 'around'],
      preferredVerb: 'walk',
      approachPoint: {
        x: nearest.x + (dx / len) * standDist,
        y: 0,
        z: nearest.z + (dz / len) * standDist,
      },
      behindPoint: {
        x: nearest.x,
        y: 0,
        z: nearest.z - standDist,
      },
    };
  }

  if (targetId === 'companion') {
    const candidates =
      companionPositions.length > 0
        ? companionPositions
        : loc.hotspots.map((hs) => hs.npcPos);
    if (candidates.length === 0) return null;
    let nearest = candidates[0];
    let bestDist = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(c.x - catPos.x, c.z - catPos.z);
      if (d < bestDist) {
        bestDist = d;
        nearest = c;
      }
    }
    const dx = catPos.x - nearest.x;
    const dz = catPos.z - nearest.z;
    const len = Math.hypot(dx, dz) || 1;
    const standDist = 0.38 + DEFAULT_CAT_RADIUS + 0.42;
    return {
      id: 'companion',
      label: 'Companion Cat',
      kind: 'companion',
      center: { x: nearest.x, y: 0, z: nearest.z },
      radius: 0.42,
      topSurfaceY: 0,
      allowedPreps: ['to', 'near', 'beside', 'next to', 'around', 'behind', 'in front of', 'at'],
      preferredPreps: ['to', 'next to', 'near'],
      preferredVerb: 'walk',
      approachPoint: {
        x: nearest.x + (dx / len) * standDist,
        y: 0,
        z: nearest.z + (dz / len) * standDist,
      },
    };
  }

  const prop = loc.props.find((p) => p.id === targetId);
  if (!prop) return null;

  const baseApproach = {
    x: prop.center.x + prop.approachOffset.x,
    y: 0,
    z: prop.center.z + prop.approachOffset.z,
  };
  const behindPoint = prop.behindOffset
    ? {
        x: prop.center.x + prop.behindOffset.x,
        y: 0,
        z: prop.center.z + prop.behindOffset.z,
      }
    : {
        x: prop.center.x,
        y: 0,
        z: prop.center.z - prop.halfExtents.hz - 0.85,
      };

  if (prop.id === 'arch') {
    return {
      id: 'arch',
      label: prop.label,
      kind: 'portal',
      center: { ...prop.center },
      radius: 1.4,
      topSurfaceY: 0,
      allowedPreps: ['through', 'under', 'between', 'to', 'near', 'in front of', 'beside', 'next to', 'at'],
      preferredPreps: ['through', 'between'],
      preferredVerb: 'walk',
      portalId: 'arch',
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'tunnel') {
    return {
      id: 'tunnel',
      label: prop.label,
      kind: 'portal',
      center: { ...prop.center },
      radius: 1.45,
      topSurfaceY: 0,
      allowedPreps: ['through', 'in', 'into', 'inside', 'to', 'near', 'in front of', 'beside', 'next to'],
      preferredPreps: ['through'],
      preferredVerb: 'run',
      portalId: 'tunnel',
      approachPoint: baseApproach,
    };
  }

  if (prop.id === 'plinth') {
    return {
      id: 'plinth',
      label: prop.label,
      kind: 'surface',
      center: { ...prop.center },
      radius: 1.25,
      topSurfaceY: prop.topSurfaceY,
      allowedPreps: ['onto', 'on', 'on top of', 'to', 'near', 'beside', 'next to', 'around', 'at', 'behind'],
      preferredPreps: ['onto', 'on'],
      preferredVerb: 'jump',
      surfaceIds: ['plinth', 'plinth-step-1'],
      preferredSurfaceId: 'plinth',
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (
    prop.id === 'crate' ||
    prop.id === 'cafe-table' ||
    prop.id === 'cafe-counter' ||
    prop.id === 'bistro-table' ||
    prop.id === 'sofa' ||
    prop.id === 'bench' ||
    prop.id === 'plaza-bench' ||
    prop.id === 'parapet'
  ) {
    const allowed: VoicePreposition[] = ['onto', 'on', 'on top of', 'to', 'near', 'beside', 'next to', 'around', 'at', 'behind', 'in front of'];
    if (prop.id === 'bench' || prop.id === 'plaza-bench' || prop.id === 'crate' || prop.id === 'sofa' || prop.id === 'parapet') {
      allowed.push('over');
    }
    if (prop.id === 'cafe-table' || prop.id === 'bistro-table') {
      allowed.push('under');
    }
    return {
      id: prop.id,
      label: prop.label,
      kind: 'surface',
      center: { ...prop.center },
      radius: Math.max(prop.halfExtents.hx, prop.halfExtents.hz),
      topSurfaceY: prop.topSurfaceY,
      allowedPreps: allowed,
      preferredPreps:
        prop.id === 'sofa'
          ? ['behind', 'on', 'onto']
          : prop.id === 'bench'
            ? ['over', 'onto', 'on']
            : prop.id === 'cafe-counter'
              ? ['to', 'at', 'near']
              : ['onto', 'on'],
      preferredVerb: prop.id === 'sofa' ? 'sit' : prop.id === 'cafe-counter' ? 'walk' : 'jump',
      surfaceIds: [prop.id],
      preferredSurfaceId: prop.id,
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'box') {
    return {
      id: 'box',
      label: prop.label,
      kind: 'surface',
      center: { ...prop.center },
      radius: 0.85,
      topSurfaceY: prop.topSurfaceY,
      allowedPreps: ['in', 'into', 'inside', 'onto', 'on', 'to', 'near', 'beside', 'next to', 'over', 'behind'],
      preferredPreps: ['into', 'in', 'inside'],
      preferredVerb: 'jump',
      surfaceIds: ['box-floor'],
      preferredSurfaceId: 'box-floor',
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'ramp') {
    return {
      id: 'ramp',
      label: prop.label,
      kind: 'surface',
      center: { ...prop.center },
      radius: 1.4,
      topSurfaceY: prop.topSurfaceY,
      allowedPreps: ['up', 'down', 'on', 'onto', 'to', 'near', 'beside', 'next to'],
      preferredPreps: ['up', 'down'],
      preferredVerb: 'climb',
      surfaceIds: ['ramp', 'crate'],
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'umbrella' || prop.id === 'bus-stop') {
    return {
      id: prop.id,
      label: prop.label,
      kind: 'prop',
      center: { ...prop.center },
      radius: prop.id === 'umbrella' ? 0.55 : 1.4,
      topSurfaceY: 0,
      allowedPreps: ['under', 'at', 'to', 'near', 'beside', 'next to', 'behind', 'in front of'],
      preferredPreps: prop.id === 'bus-stop' ? ['at', 'under'] : ['under', 'near'],
      preferredVerb: prop.id === 'bus-stop' ? 'wait' : 'stand',
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'crosswalk') {
    return {
      id: 'crosswalk',
      label: prop.label,
      kind: 'prop',
      center: { ...prop.center },
      radius: 1.8,
      topSurfaceY: 0,
      allowedPreps: ['across', 'over', 'on', 'to', 'near', 'at'],
      preferredPreps: ['across'],
      preferredVerb: 'walk',
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'column') {
    return {
      id: 'column',
      label: prop.label,
      kind: 'prop',
      center: { ...prop.center },
      radius: 0.65,
      topSurfaceY: 0,
      allowedPreps: ['between', 'to', 'near', 'beside', 'next to', 'around', 'behind', 'in front of'],
      preferredPreps: ['between', 'near'],
      preferredVerb: 'stand',
      approachPoint: baseApproach,
      behindPoint,
    };
  }

  if (prop.id === 'harbor-dock' || prop.id === 'ocean-pier' || prop.id === 'mountain-trail') {
    return {
      id: prop.id,
      label: prop.label,
      kind: 'surface',
      center: { ...prop.center },
      radius: Math.max(prop.halfExtents.hx, 2.2),
      topSurfaceY: prop.topSurfaceY,
      allowedPreps: ['onto', 'on', 'across', 'along', 'to', 'near', 'at'],
      preferredPreps: ['across', 'along', 'onto', 'to'],
      preferredVerb: 'walk',
      surfaceIds: [prop.id],
      preferredSurfaceId: prop.id,
      approachPoint: {
        x: prop.center.x + prop.approachOffset.x,
        y: prop.approachOffset.y,
        z: prop.center.z + prop.approachOffset.z,
      },
      behindPoint,
    };
  }

  if (prop.id === 'beach' || prop.id === 'overlook') {
    return {
      id: prop.id,
      label: prop.label,
      kind: prop.id === 'overlook' ? 'surface' : 'prop',
      center: { ...prop.center },
      radius: Math.max(prop.halfExtents.hx, prop.halfExtents.hz),
      topSurfaceY: prop.topSurfaceY,
      allowedPreps: ['to', 'on', 'onto', 'along', 'across', 'near', 'at', 'beside', 'around'],
      preferredPreps: prop.id === 'beach' ? ['to', 'along', 'on'] : ['to', 'onto', 'at'],
      preferredVerb: 'walk',
      surfaceIds: prop.id === 'overlook' ? ['overlook'] : undefined,
      preferredSurfaceId: prop.id === 'overlook' ? 'overlook' : undefined,
      approachPoint: {
        x: prop.center.x + prop.approachOffset.x,
        y: prop.approachOffset.y,
        z: prop.center.z + prop.approachOffset.z,
      },
      behindPoint,
    };
  }

  return {
    id: prop.id,
    label: prop.label,
    kind: 'prop',
    center: { ...prop.center },
    radius: Math.max(prop.halfExtents.hx, prop.halfExtents.hz),
    topSurfaceY: prop.topSurfaceY,
    allowedPreps: ['to', 'near', 'beside', 'next to', 'around', 'behind', 'in front of', 'at'],
    preferredPreps:
      prop.id === 'fountain' || prop.id === 'dome' || prop.id === 'campfire' || prop.id === 'lighthouse'
        ? ['around', 'near', 'to']
        : ['to', 'near', 'beside'],
    preferredVerb: 'walk',
    approachPoint: {
      x: prop.center.x + prop.approachOffset.x,
      y: prop.approachOffset.y || (locationId === 'grand-world' ? getGrandWorldTerrainHeight(prop.center.x + prop.approachOffset.x, prop.center.z + prop.approachOffset.z) : 0),
      z: prop.center.z + prop.approachOffset.z,
    },
    behindPoint,
  };
}

function buildPrepositionHint(
  verb: VoiceActionVerb,
  target: TargetCatalogInfo,
  badPrep: VoicePreposition | null
): string {
  if (target.id === 'plinth') {
    return 'Try: "Jump onto the stone plinth"';
  }
  if (target.id === 'arch') {
    return 'Try: "Walk through the arch"';
  }
  if (target.id === 'tunnel') {
    return 'Try: "Run through the tunnel"';
  }
  if (target.id === 'box') {
    return 'Try: "Jump into the box" or "Put the ball in the box"';
  }
  if (target.id === 'crosswalk') {
    return 'Try: "Walk across the crosswalk"';
  }
  if (target.id === 'ramp') {
    return 'Try: "Climb up the ramp" or "Slide down the ramp"';
  }
  if (target.id === 'umbrella' || target.id === 'bus-stop') {
    return `Try: "Stand under the ${target.label.toLowerCase()}"`;
  }
  const bestPrep = target.preferredPreps[0] ?? 'to';
  const bestVerb =
    target.kind === 'surface' && (bestPrep === 'onto' || bestPrep === 'into' || bestPrep === 'over')
      ? 'Jump'
      : verb === 'go'
        ? 'Walk'
        : verb[0].toUpperCase() + verb.slice(1);
  if (badPrep) {
    return `Cats cannot ${verb} ${badPrep} the ${target.label.toLowerCase()} — try: "${bestVerb} ${bestPrep} the ${target.label.toLowerCase()}"`;
  }
  return `Try: "${bestVerb} ${bestPrep} the ${target.label.toLowerCase()}"`;
}

function splitVoiceClauses(cleaned: string): string[] {
  // Handle "Before A, B" -> [A, B] (do A first? No: "Before jumping onto the plinth, walk through the arch" => walk through arch first, then jump onto plinth)
  const beforeMatch = cleaned.match(/^before\s+(.+?),\s*(.+)$/);
  if (beforeMatch) {
    return [beforeMatch[2].trim(), beforeMatch[1].trim()];
  }
  // Handle "After A, B" => A then B
  const afterMatch = cleaned.match(/^after\s+(.+?),\s*(.+)$/);
  if (afterMatch) {
    return [afterMatch[1].trim(), afterMatch[2].trim()];
  }

  const primarySplit = cleaned
    .split(/\s*(?:,\s*then\s+|\band\s+then\s+|;\s*|\bthen\b|,)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  // Further split on " and " only if the right side starts with a clear action verb
  const finalClauses: string[] = [];
  for (const part of primarySplit) {
    const andParts = part.split(/\s+\band\b\s+/i);
    if (andParts.length > 1) {
      let current = andParts[0].trim();
      for (let i = 1; i < andParts.length; i++) {
        const next = andParts[i].trim();
        if (detectVerb(next)) {
          finalClauses.push(current);
          current = next;
        } else {
          current = `${current} and ${next}`;
        }
      }
      if (current) finalClauses.push(current);
    } else {
      finalClauses.push(part);
    }
  }
  return finalClauses.slice(0, 4);
}

function buildOrbitLoop(center: Vec3Town, radius: number, startPos: Vec3Town): Vec3Town[] {
  const startAngle = Math.atan2(startPos.z - center.z, startPos.x - center.x);
  const points: Vec3Town[] = [];
  const segments = 6;
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + (i / segments) * Math.PI * 2;
    points.push({
      x: Number((center.x + Math.cos(a) * radius).toFixed(2)),
      y: 0,
      z: Number((center.z + Math.sin(a) * radius).toFixed(2)),
    });
  }
  return points;
}

function compileActionStep(params: {
  stepIndex: number;
  verb: VoiceActionVerb;
  preposition: VoicePreposition | null;
  target: TargetCatalogInfo;
  locationId: TownLocationId;
  startPos: Vec3Town;
  rawClause: string;
}): { ok: true; step: VoiceActionStep; endPos: Vec3Town } | { ok: false; reason: VoiceCommandPlan['mismatchReason']; hint: string; message: string } {
  const { stepIndex, verb, target, locationId, startPos, rawClause } = params;
  const preposition = params.preposition ?? (verb === 'visit' ? 'to' : null);
  const locSpec = getLocationSpec(locationId);
  const getLocProp = (id: TownTargetId) =>
    locSpec.props.find((p) => p.id === id) ?? TOWN_PROPS[id];

  // Validate verb <-> preposition <-> target semantics
  if (!preposition) {
    return {
      ok: false,
      reason: 'missing-preposition',
      hint: buildPrepositionHint(verb, target, null),
      message: `Add a preposition before "${target.label.toLowerCase()}".`,
    };
  }

  if (!target.allowedPreps.includes(preposition)) {
    return {
      ok: false,
      reason: 'incompatible-preposition',
      hint: buildPrepositionHint(verb, target, preposition),
      message: `"${verb} ${preposition} the ${target.label.toLowerCase()}" doesn't match the 3D object.`,
    };
  }

  // Reject impossible verb+prep pairings even if target allows the prep
  if ((verb === 'walk' || verb === 'run' || verb === 'go') && (preposition === 'onto' || preposition === 'on top of') && target.topSurfaceY >= 0.45) {
    return {
      ok: false,
      reason: 'incompatible-preposition',
      hint: `Try: "Jump ${preposition} the ${target.label.toLowerCase()}"`,
      message: `The ${target.label.toLowerCase()} is too tall to walk onto — tell your cat to jump!`,
    };
  }

  const speed = verb === 'run' ? 5.3 : verb === 'walk' || verb === 'go' || verb === 'visit' ? 4.4 : 4.2;

  // 1. Ball-in-box special Park / Grand World interaction
  if (
    (locationId === 'park' || locationId === 'grand-world') &&
    (/\bball\b/.test(rawClause) || verb === 'put') &&
    (target.id === 'box' || target.id === 'ball')
  ) {
    const ballProp = getLocProp('ball');
    const boxProp = getLocProp('box');
    const hs = locationId === 'park'
      ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-park-box-ball')
      : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-put-ball`,
        verb: 'put',
        preposition: 'in',
        targetId: 'box',
        targetLabel: 'Mint Cardboard Box',
        targetKind: 'surface',
        motion: 'pickAndPlace',
        approachPoint: { ...ballProp.center, y: 0 },
        waypoint: { x: boxProp.center.x, y: 0.14, z: boxProp.center.z },
        stopDistance: 0.55,
        moveSpeed: 4.5,
        sentence: 'Put the ball in the box.',
        formula: '[Pick Ball] -> [Box Interior]',
        matchedHotspotId: hs?.id,
      },
      endPos: { x: boxProp.center.x - 1.1, y: 0, z: boxProp.center.z + 0.35 },
    };
  }

  // 2. Portal traversal (Roman Stone Arch or Mint Tunnel)
  if (target.kind === 'portal' && (preposition === 'through' || preposition === 'under' || preposition === 'between' || preposition === 'into' || preposition === 'in' || preposition === 'inside')) {
    if (preposition === 'between') {
      const mid = { x: target.center.x, y: 0, z: target.center.z + 0.15 };
      const hsId = locationId === 'grand-world' ? 'hs-grand-arch' : 'hs-ruins-arch';
      const hs = ALL_TOWN_HOTSPOTS.find((h) => h.id === hsId);
      return {
        ok: true,
        step: {
          id: `step-${stepIndex}-portal-between`,
          verb,
          preposition,
          targetId: target.id,
          targetLabel: target.label,
          targetKind: 'portal',
          motion: 'navigate',
          waypoint: mid,
          stopDistance: 0.32,
          moveSpeed: speed,
          sentence: `${verb[0].toUpperCase() + verb.slice(1)} between the arch pillars.`,
          formula: `[${verb.toUpperCase()} BETWEEN] -> [${target.label}]`,
          matchedHotspotId: hs?.id,
        },
        endPos: mid,
      };
    }

    const portalId = target.portalId ?? target.id;
    const isZAxis = portalId === 'arch';
    let approachPoint: Vec3Town;
    let exitPoint: Vec3Town;
    if (isZAxis) {
      const fromSouth = startPos.z >= target.center.z;
      approachPoint = { x: target.center.x, y: 0, z: target.center.z + (fromSouth ? 1.55 : -1.55) };
      exitPoint = { x: target.center.x, y: 0, z: target.center.z + (fromSouth ? -1.65 : 1.65) };
    } else {
      const fromWest = startPos.x <= target.center.x;
      approachPoint = { x: target.center.x + (fromWest ? -2.0 : 2.0), y: 0, z: target.center.z };
      exitPoint = { x: target.center.x + (fromWest ? 2.05 : -2.05), y: 0, z: target.center.z };
    }

    const hsId =
      portalId === 'arch'
        ? locationId === 'grand-world'
          ? 'hs-grand-arch'
          : 'hs-ruins-arch'
        : locationId === 'grand-world'
          ? 'hs-grand-tunnel'
          : 'hs-park-tunnel';
    const hs = ALL_TOWN_HOTSPOTS.find((h) => h.id === hsId);
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-portal-${portalId}`,
        verb,
        preposition,
        targetId: target.id,
        targetLabel: target.label,
        targetKind: 'portal',
        motion: 'passPortal',
        approachPoint,
        waypoint: target.center,
        exitPoint,
        expectedPortalId: portalId,
        stopDistance: 0.42,
        moveSpeed: speed,
        requiresJump: verb === 'jump' || verb === 'hop',
        sentence: `${verb[0].toUpperCase() + verb.slice(1)} ${preposition} the ${target.label.toLowerCase()}.`,
        formula: `[Approach] --(${preposition.toUpperCase()} ${portalId.toUpperCase()})--> [Exit]`,
        matchedHotspotId: hs?.id,
      },
      endPos: exitPoint,
    };
  }

  // 3. Walk around / orbit obstacle
  if (preposition === 'around') {
    const orbitRadius = Math.max(target.radius + DEFAULT_CAT_RADIUS + 0.55, 2.2);
    const orbitWaypoints = buildOrbitLoop(target.center, orbitRadius, startPos);
    const hs =
      target.id === 'fountain'
        ? ALL_TOWN_HOTSPOTS.find(
            (h) => h.id === (locationId === 'grand-world' ? 'hs-grand-fountain' : 'hs-plaza-around')
          )
        : target.id === 'dome'
          ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-obs-dome')
          : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-orbit-${target.id}`,
        verb,
        preposition,
        targetId: target.id,
        targetLabel: target.label,
        targetKind: target.kind,
        motion: 'orbit',
        waypoint: orbitWaypoints[orbitWaypoints.length - 1],
        orbitWaypoints,
        obstacleRadius: target.radius,
        stopDistance: 0.48,
        moveSpeed: speed,
        sentence: `${verb[0].toUpperCase() + verb.slice(1)} around the ${target.label.toLowerCase()}.`,
        formula: `[Orbit AROUND ${target.label}]`,
        matchedHotspotId: hs?.id,
      },
      endPos: orbitWaypoints[orbitWaypoints.length - 1],
    };
  }

  // 4. Ramp climb up / slide down
  if (target.id === 'ramp' && (preposition === 'up' || preposition === 'down' || verb === 'climb' || verb === 'slide')) {
    const isDown = preposition === 'down' || verb === 'slide';
    const ramp = getLocProp('ramp');
    const crate = getLocProp('crate');
    const highPos = { x: ramp.center.x - 1.35, y: 0.95, z: ramp.center.z };
    const lowPos = { x: ramp.center.x + 1.85, y: 0, z: ramp.center.z };
    const hs =
      locationId === 'grand-world'
        ? !isDown
          ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-ramp')
          : undefined
        : ALL_TOWN_HOTSPOTS.find((h) => h.id === (isDown ? 'hs-post-ramp' : 'hs-post-climb'));
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-ramp-${isDown ? 'down' : 'up'}`,
        verb: isDown ? 'slide' : 'climb',
        preposition: isDown ? 'down' : 'up',
        targetId: 'ramp',
        targetLabel: target.label,
        targetKind: 'surface',
        motion: isDown ? 'slideRamp' : 'climbRamp',
        approachPoint: isDown ? { x: highPos.x - 0.55, y: 0.95, z: ramp.center.z } : lowPos,
        waypoint: isDown ? lowPos : { x: crate.center.x, y: 0.95, z: crate.center.z },
        expectedSurfaceIds: isDown ? undefined : ['crate', 'ramp'],
        stopDistance: 0.42,
        moveSpeed: 4.1,
        requiresJump: isDown && startPos.y < 0.5,
        sentence: isDown ? 'Slide down the delivery ramp.' : 'Climb up the delivery ramp.',
        formula: isDown ? '[Crate Top y=0.95] --(SLIDE DOWN)--> [Ground]' : '[Ground] --(CLIMB UP)--> [Crate y=0.95]',
        matchedHotspotId: hs?.id,
      },
      endPos: isDown ? lowPos : crate.center,
    };
  }

  // 5. Jump over obstacle (bench / crate / sofa)
  if ((verb === 'jump' || verb === 'hop') && preposition === 'over') {
    const prop = getLocProp(target.id as TownTargetId);
    const hz = prop?.halfExtents.hz ?? target.radius;
    const fromSouth = startPos.z >= target.center.z;
    const approach = {
      x: target.center.x,
      y: 0,
      z: target.center.z + (fromSouth ? hz + 0.85 : -(hz + 0.85)),
    };
    const farSide = {
      x: target.center.x,
      y: 0,
      z: target.center.z + (fromSouth ? -(hz + 0.95) : hz + 0.95),
    };
    const hs =
      target.id === 'bench'
        ? ALL_TOWN_HOTSPOTS.find(
            (h) => h.id === (locationId === 'grand-world' ? 'hs-grand-park-bench' : 'hs-park-bench')
          )
        : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-over-${target.id}`,
        verb,
        preposition: 'over',
        targetId: target.id,
        targetLabel: target.label,
        targetKind: target.kind,
        motion: 'jumpOver',
        approachPoint: approach,
        waypoint: farSide,
        stopDistance: 0.48,
        moveSpeed: 4.6,
        requiresJump: true,
        sentence: `${verb[0].toUpperCase() + verb.slice(1)} over the ${target.label.toLowerCase()}.`,
        formula: `[Near] --(JUMP OVER ${target.label})--> [Far Side]`,
        matchedHotspotId: hs?.id,
      },
      endPos: farSide,
    };
  }

  // 6. Jump / hop / climb onto / on / into elevated surface or hollow box
  if (
    target.kind === 'surface' &&
    (preposition === 'onto' ||
      preposition === 'on' ||
      preposition === 'on top of' ||
      preposition === 'into' ||
      preposition === 'in' ||
      preposition === 'inside') &&
    target.topSurfaceY > 0
  ) {
    // Compute nearest approach point from startPos toward target edge
    const dx = startPos.x - target.center.x;
    const dz = startPos.z - target.center.z;
    const dist = Math.hypot(dx, dz) || 1;
    const approachDist = target.id === 'plinth' ? 1.85 : target.radius + 0.72;
    const approachPoint = {
      x: target.center.x + (dx / dist) * approachDist,
      y: 0,
      z: target.center.z + (dz / dist) * approachDist,
    };
    const topTarget = {
      x: target.center.x,
      y: target.topSurfaceY,
      z: target.center.z,
    };
    const hsId =
      target.id === 'plinth' && locationId === 'roman-ruins'
        ? 'hs-ruins-plinth'
        : target.id === 'cafe-table' && locationId === 'cafe'
          ? 'hs-cafe-table'
          : undefined;
    const hs = hsId ? ALL_TOWN_HOTSPOTS.find((h) => h.id === hsId) : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-onto-${target.id}`,
        verb,
        preposition,
        targetId: target.id,
        targetLabel: target.label,
        targetKind: 'surface',
        motion: target.id === 'box' ? 'jumpInto' : 'jumpOnto',
        approachPoint,
        waypoint: topTarget,
        expectedSurfaceIds: target.surfaceIds,
        preferredSurfaceId: target.preferredSurfaceId,
        stopDistance: 0.45,
        moveSpeed: 3.8,
        requiresJump: true,
        sentence: `${verb[0].toUpperCase() + verb.slice(1)} ${preposition} the ${target.label.toLowerCase()}.`,
        formula: `[Ground] --(${verb.toUpperCase()} ${preposition.toUpperCase()})--> [${target.label} y=${target.topSurfaceY.toFixed(2)}]`,
        matchedHotspotId: hs?.id,
      },
      endPos: topTarget,
    };
  }

  // 7. Walk across crosswalk
  if (target.id === 'crosswalk' && preposition === 'across') {
    const cw = getLocProp('crosswalk');
    const fromWest = startPos.x <= cw.center.x;
    const approach = { x: cw.center.x + (fromWest ? -2.4 : 2.4), y: 0, z: cw.center.z };
    const exit = { x: cw.center.x + (fromWest ? 2.5 : -2.5), y: 0, z: cw.center.z };
    const hs = locationId === 'bus-stop'
      ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-bus-crosswalk')
      : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-across-crosswalk`,
        verb,
        preposition: 'across',
        targetId: 'crosswalk',
        targetLabel: target.label,
        targetKind: 'prop',
        motion: 'navigate',
        approachPoint: approach,
        waypoint: exit,
        stopDistance: 0.42,
        moveSpeed: speed,
        sentence: 'Walk across the zebra crosswalk.',
        formula: '[West Curb] --(ACROSS)--> [East Curb]',
        matchedHotspotId: hs?.id,
      },
      endPos: exit,
    };
  }

  // 8. Hide behind prop
  if ((verb === 'hide' || preposition === 'behind') && target.behindPoint) {
    const hs =
      target.id === 'sofa'
        ? ALL_TOWN_HOTSPOTS.find(
            (h) => h.id === (locationId === 'grand-world' ? 'hs-grand-cafe' : 'hs-cafe-sofa')
          )
        : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-behind-${target.id}`,
        verb: verb === 'hide' ? 'hide' : verb,
        preposition: 'behind',
        targetId: target.id,
        targetLabel: target.label,
        targetKind: target.kind,
        motion: 'hideBehind',
        waypoint: target.behindPoint,
        stopDistance: 0.42,
        moveSpeed: speed,
        sentence: `${verb === 'hide' ? 'Hide' : verb[0].toUpperCase() + verb.slice(1)} behind the ${target.label.toLowerCase()}.`,
        formula: `[Approach] --> [BEHIND ${target.label}]`,
        matchedHotspotId: hs?.id,
      },
      endPos: target.behindPoint,
    };
  }

  // 9. Under shelter (umbrella / bus-stop / cafe-table)
  if (preposition === 'under') {
    const underPos =
      target.id === 'umbrella'
        ? { x: target.center.x - 0.55, y: 0, z: target.center.z + 0.42 }
        : target.id === 'bus-stop'
          ? { x: target.center.x - 0.35, y: 0, z: target.center.z + 0.35 }
          : target.approachPoint;
    const hs = target.id === 'bus-stop'
      ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-bus-stop')
      : undefined;
    return {
      ok: true,
      step: {
        id: `step-${stepIndex}-under-${target.id}`,
        verb,
        preposition: 'under',
        targetId: target.id,
        targetLabel: target.label,
        targetKind: target.kind,
        motion: 'navigate',
        waypoint: underPos,
        stopDistance: 0.38,
        moveSpeed: speed,
        sentence: `${verb[0].toUpperCase() + verb.slice(1)} under the ${target.label.toLowerCase()}.`,
        formula: `[Walk] --> [UNDER ${target.label}]`,
        matchedHotspotId: hs?.id,
      },
      endPos: underPos,
    };
  }

  // 10. Standard navigation / visit to/near/beside/next to/at/along prop, tree, or companion cat
  const dx = startPos.x - target.center.x;
  const dz = startPos.z - target.center.z;
  const dist = Math.hypot(dx, dz) || 1;
  const safeOffset =
    target.kind === 'tree' || target.kind === 'companion'
      ? target.radius + DEFAULT_CAT_RADIUS + 0.45
      : target.radius + DEFAULT_CAT_RADIUS + 0.52;

  const navX = target.center.x + (dx / dist) * safeOffset;
  const navZ = target.center.z + (dz / dist) * safeOffset;
  const navY =
    locationId === 'grand-world'
      ? target.id === 'lighthouse' || target.id === 'ocean-pier'
        ? target.topSurfaceY
        : getGrandWorldTerrainHeight(navX, navZ)
      : 0;

  const destination =
    target.id === 'bus-stop' ||
    target.id === 'cafe-table' ||
    target.id === 'fountain' ||
    target.id === 'telescope' ||
    target.id === 'lighthouse' ||
    target.id === 'ocean-pier' ||
    target.id === 'beach' ||
    target.id === 'campfire' ||
    target.id === 'overlook' ||
    target.id === 'mountain-trail' ||
    target.id === 'waterfall' ||
    target.id === 'surfboard'
      ? target.approachPoint
      : {
          x: navX,
          y: navY,
          z: navZ,
        };

  let matchedHotspotId: string | undefined;
  if (target.id === 'fountain' && locationId === 'plaza' && (verb === 'sit' || preposition === 'next to' || preposition === 'beside')) {
    matchedHotspotId = 'hs-fountain-sit';
  } else if (target.id === 'bus-stop' && locationId === 'bus-stop') {
    matchedHotspotId = 'hs-bus-stop';
  } else if (target.id === 'telescope' && locationId === 'observatory') {
    matchedHotspotId = 'hs-obs-telescope';
  } else if (locationId === 'grand-world') {
    if (target.id === 'lighthouse' || target.id === 'ocean-pier') matchedHotspotId = 'hs-grand-lighthouse';
    else if (target.id === 'beach' || target.id === 'surfboard') matchedHotspotId = 'hs-grand-beach';
    else if (target.id === 'campfire' || target.id === 'waterfall') matchedHotspotId = 'hs-grand-campfire';
    else if (target.id === 'overlook') matchedHotspotId = 'hs-grand-overlook';
  }

  const isDirectVisit = verb === 'visit' && !params.preposition;
  const sentence = isDirectVisit
    ? `Visit the ${target.label.toLowerCase()}.`
    : `${verb[0].toUpperCase() + verb.slice(1)} ${preposition} the ${target.label.toLowerCase()}.`;

  return {
    ok: true,
    step: {
      id: `step-${stepIndex}-nav-${target.id}`,
      verb,
      preposition,
      targetId: target.id,
      targetLabel: target.label,
      targetKind: target.kind,
      motion: 'navigate',
      waypoint: destination,
      obstacleRadius: target.radius,
      stopDistance: 0.45,
      moveSpeed: speed,
      requiresJump: verb === 'jump' || verb === 'hop',
      sentence,
      formula: isDirectVisit
        ? `[VISIT] --> [${target.label}]`
        : `[${verb.toUpperCase()} ${preposition.toUpperCase()}] --> [${target.label}]`,
      matchedHotspotId,
    },
    endPos: destination,
  };
}

export function parseVoiceCommand(
  rawInput: string,
  context: {
    locationId: TownLocationId;
    catPos: Vec3Town;
    companionPositions?: Vec3Town[];
  }
): VoiceCommandPlan {
  const locSpec = getLocationSpec(context.locationId);
  const cleaned = cleanSpeechText(rawInput);

  if (!cleaned) {
    return {
      recognized: false,
      source: 'local',
      rawInput,
      normalizedSentence: '',
      locationId: context.locationId,
      steps: [],
      coachMessage: `Speak or type a command — for example, "${locSpec.suggestedCommands[0]}".`,
      correctionHint: `Try: "${locSpec.suggestedCommands[0]}"`,
      mismatchReason: 'empty',
      vectorFormula: '[Verb] + [Preposition] + [Landmark]',
      suggestedPhrases: locSpec.suggestedCommands,
      coinReward: 0,
      isStopCommand: false,
    };
  }

  const clauses = splitVoiceClauses(cleaned);
  const steps: VoiceActionStep[] = [];
  let cursorPos: Vec3Town = { ...context.catPos };

  for (let i = 0; i < clauses.length; i++) {
    const clause = clauses[i];
    const verb = detectVerb(clause);

    // Immediate "Stop" imperative (e.g. "stop", "stop right there", "halt")
    if (verb === 'stop' && detectRawTarget(clause, context.locationId).targetId === null) {
      const stopStep: VoiceActionStep = {
        id: `step-${i}-stop`,
        verb: 'stop',
        preposition: null,
        targetId: 'stop',
        targetLabel: 'Current Spot',
        targetKind: 'stop',
        motion: 'stop',
        waypoint: { ...cursorPos },
        stopDistance: 0.1,
        moveSpeed: 0,
        sentence: 'Stop right here.',
        formula: '[BRAKE] -> v = 0',
      };
      steps.push(stopStep);
      return {
        recognized: true,
        source: 'local',
        rawInput,
        normalizedSentence: steps.map((s) => s.sentence).join(' '),
        locationId: context.locationId,
        steps,
        coachMessage: 'Halted cleanly right where you are.',
        vectorFormula: '[STOP] -> Velocity = 0',
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: steps.length === 1,
      };
    }

    const { targetId, inCurrentLocation } = detectRawTarget(clause, context.locationId);
    const prep = detectPreposition(clause);

    if (!verb && !targetId) {
      return {
        recognized: false,
        source: 'local',
        rawInput,
        normalizedSentence: rawInput.trim(),
        locationId: context.locationId,
        steps: [],
        coachMessage: `I didn't catch an action or landmark in "${rawInput.trim()}".`,
        correctionHint: `Try: "${locSpec.suggestedCommands[0]}"`,
        mismatchReason: 'unknown',
        vectorFormula: '[Verb] + [Preposition] + [Landmark]',
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }

    if (!verb) {
      return {
        recognized: false,
        source: 'local',
        rawInput,
        normalizedSentence: rawInput.trim(),
        locationId: context.locationId,
        steps: [],
        coachMessage: 'Start with a clear action verb like walk, run, jump, climb, or stop.',
        correctionHint: `Try: "${locSpec.suggestedCommands[0]}"`,
        mismatchReason: 'missing-verb',
        vectorFormula: '[Verb?] + [Preposition] + [Landmark]',
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }

    if (!targetId) {
      return {
        recognized: false,
        source: 'local',
        rawInput,
        normalizedSentence: rawInput.trim(),
        locationId: context.locationId,
        steps: [],
        coachMessage: `I heard "${verb}", but which landmark in ${locSpec.shortName} should the cat head toward?`,
        correctionHint: `Try: "${locSpec.suggestedCommands[0]}"`,
        mismatchReason: 'missing-target',
        vectorFormula: `[${verb.toUpperCase()}] + [Preposition] + [Landmark?]`,
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }

    if (!inCurrentLocation) {
      return {
        recognized: false,
        source: 'local',
        rawInput,
        normalizedSentence: rawInput.trim(),
        locationId: context.locationId,
        steps: [],
        coachMessage: `That landmark isn't in ${locSpec.shortName}.`,
        correctionHint: `Try: "${locSpec.suggestedCommands[0]}"`,
        mismatchReason: 'target-not-in-location',
        vectorFormula: `[${locSpec.shortName}]`,
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }

    const targetInfo = resolveTargetCatalog(
      targetId,
      context.locationId,
      cursorPos,
      context.companionPositions
    );
    if (!targetInfo) {
      return {
        recognized: false,
        source: 'local',
        rawInput,
        normalizedSentence: rawInput.trim(),
        locationId: context.locationId,
        steps: [],
        coachMessage: `There isn't a ${targetId} in ${locSpec.shortName}.`,
        correctionHint: `Try: "${locSpec.suggestedCommands[0]}"`,
        mismatchReason: 'target-not-in-location',
        vectorFormula: `[${locSpec.shortName}]`,
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }

    const compiled = compileActionStep({
      stepIndex: i,
      verb,
      preposition: prep,
      target: targetInfo,
      locationId: context.locationId,
      startPos: cursorPos,
      rawClause: clause,
    });

    if (!compiled.ok) {
      return {
        recognized: false,
        source: 'local',
        rawInput,
        normalizedSentence: rawInput.trim(),
        locationId: context.locationId,
        steps: [],
        coachMessage: compiled.message,
        correctionHint: compiled.hint,
        mismatchReason: compiled.reason,
        vectorFormula: '[Verb] + [Valid Preposition] + [Landmark]',
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }

    steps.push(compiled.step);
    cursorPos = compiled.endPos;
  }

  const matchedHotspotId = steps.find((s) => s.matchedHotspotId)?.matchedHotspotId;
  const hotspot = matchedHotspotId
    ? ALL_TOWN_HOTSPOTS.find((h) => h.id === matchedHotspotId)
    : undefined;
  const signature = steps.map((s) => `${s.verb}-${s.preposition ?? 'x'}-${s.targetId}`).join('__');

  return {
    recognized: true,
    source: 'local',
    rawInput,
    normalizedSentence: steps.map((s) => s.sentence).join(' '),
    locationId: context.locationId,
    steps,
    coachMessage:
      steps.length > 1
        ? `Executing ${steps.length}-step sequence using live 3D physics.`
        : `Great English! Navigating with "${steps[0].verb} ${steps[0].preposition ?? ''}".`.trim(),
    vectorFormula: steps.map((s) => s.formula).join('  →  '),
    suggestedPhrases: locSpec.suggestedCommands,
    completedChallengeId: matchedHotspotId,
    voiceRewardId: matchedHotspotId ?? `voice:${context.locationId}:${signature}`,
    coinReward: hotspot?.coinReward ?? (steps.length > 1 ? 20 : 10),
    isStopCommand: false,
  };
}

export function buildVoicePlanFromStructuredSteps(params: {
  rawInput: string;
  locationId: TownLocationId;
  catPos: Vec3Town;
  companionPositions?: Vec3Town[];
  structuredSteps: { verb: string; preposition: string; targetId: string }[];
  coachMessage?: string;
}): VoiceCommandPlan {
  const locSpec = getLocationSpec(params.locationId);
  const steps: VoiceActionStep[] = [];
  let cursorPos = { ...params.catPos };

  for (let i = 0; i < params.structuredSteps.length; i++) {
    const rawStep = params.structuredSteps[i];
    const cleanTarget = rawStep.targetId.trim().toLowerCase() as VoiceLandmarkTarget;
    if (!VALID_AI_TARGETS.has(cleanTarget) || cleanTarget === 'stop') {
      continue;
    }
    const targetInfo = resolveTargetCatalog(
      cleanTarget,
      params.locationId,
      cursorPos,
      params.companionPositions
    );
    if (!targetInfo) continue;

    const verb = detectVerb(rawStep.verb.toLowerCase()) ?? targetInfo.preferredVerb;
    const prep = detectPreposition(rawStep.preposition.toLowerCase()) ?? targetInfo.preferredPreps[0] ?? 'to';

    const compiled = compileActionStep({
      stepIndex: i,
      verb,
      preposition: prep,
      target: targetInfo,
      locationId: params.locationId,
      startPos: cursorPos,
      rawClause: `${verb} ${prep} ${cleanTarget}`,
    });

    if (compiled.ok) {
      steps.push(compiled.step);
      cursorPos = compiled.endPos;
    } else {
      return {
        recognized: false,
        source: 'ai',
        rawInput: params.rawInput,
        normalizedSentence: params.rawInput.trim(),
        locationId: params.locationId,
        steps: [],
        coachMessage: compiled.message,
        correctionHint: compiled.hint,
        mismatchReason: compiled.reason,
        vectorFormula: '[Verb] + [Valid Preposition] + [Landmark]',
        suggestedPhrases: locSpec.suggestedCommands,
        coinReward: 0,
        isStopCommand: false,
      };
    }
  }

  if (steps.length === 0) {
    return parseVoiceCommand(params.rawInput, {
      locationId: params.locationId,
      catPos: params.catPos,
      companionPositions: params.companionPositions,
    });
  }

  const matchedHotspotId = steps.find((s) => s.matchedHotspotId)?.matchedHotspotId;
  const hotspot = matchedHotspotId
    ? ALL_TOWN_HOTSPOTS.find((h) => h.id === matchedHotspotId)
    : undefined;
  const signature = steps.map((s) => `${s.verb}-${s.preposition ?? 'x'}-${s.targetId}`).join('__');

  return {
    recognized: true,
    source: 'ai',
    rawInput: params.rawInput,
    normalizedSentence: steps.map((s) => s.sentence).join(' '),
    locationId: params.locationId,
    steps,
    coachMessage:
      params.coachMessage?.trim() ||
      `Understood! Following your ${steps.length}-step physics path.`,
    vectorFormula: steps.map((s) => s.formula).join('  →  '),
    suggestedPhrases: locSpec.suggestedCommands,
    completedChallengeId: matchedHotspotId,
    voiceRewardId: matchedHotspotId ?? `voice:${params.locationId}:${signature}`,
    coinReward: hotspot?.coinReward ?? (steps.length > 1 ? 20 : 10),
    isStopCommand: false,
  };
}

export function createVoiceExecutionState(): VoiceStepRuntimeState {
  return {
    stepIndex: 0,
    phase: 'approach',
    orbitIndex: 0,
    stepElapsedSec: 0,
    jumpIssuedCount: 0,
    blockedAccumSec: 0,
    passedPortalId: null,
    lastStandingSurfaceId: null,
  };
}

/**
 * Pure physics-driven steering controller for Voice Command steps.
 * Drives `stepCatPhysics` so the cat obeys solid colliders, slides around trunks/cats,
 * jumps onto stepped surfaces, and crosses portals cleanly.
 */
export function advanceVoicePlanPhysics(
  body: CatPhysicsBody,
  plan: VoiceCommandPlan,
  runtime: VoiceStepRuntimeState,
  layout: WorldPhysicsLayout,
  options: {
    rawDt: number;
    playbackRate?: 1 | 0.5 | 0.25;
    otherCats?: CatActorCollider[];
    reducedMotion?: boolean;
  }
): {
  events: CatPhysicsEvents;
  completed: boolean;
  activeStep: VoiceActionStep | null;
  desiredYaw: number | null;
  isMoving: boolean;
} {
  const step = plan.steps[runtime.stepIndex] ?? null;
  if (!step || step.motion === 'stop') {
    const events = stepCatPhysics(body, layout, {
      rawDt: options.rawDt,
      playbackRate: options.playbackRate,
      moveDir: { x: 0, z: 0 },
      otherCats: options.otherCats,
      reducedMotion: options.reducedMotion,
    });
    return {
      events,
      completed: true,
      activeStep: step,
      desiredYaw: null,
      isMoving: false,
    };
  }

  const dtScaled = options.reducedMotion ? 0 : options.rawDt * (options.playbackRate ?? 1);
  runtime.stepElapsedSec += dtScaled;

  let targetPt = step.waypoint;
  let jumpRequested = false;

  if (step.motion === 'orbit' && step.orbitWaypoints && step.orbitWaypoints.length > 0) {
    targetPt = step.orbitWaypoints[Math.min(runtime.orbitIndex, step.orbitWaypoints.length - 1)];
    const distOrbit = Math.hypot(targetPt.x - body.pos.x, targetPt.z - body.pos.z);
    if (distOrbit < 0.55 && runtime.orbitIndex < step.orbitWaypoints.length - 1) {
      runtime.orbitIndex += 1;
      targetPt = step.orbitWaypoints[runtime.orbitIndex];
    }
  } else if (step.motion === 'passPortal') {
    if (runtime.phase === 'approach' && step.approachPoint) {
      targetPt = step.approachPoint;
      if (Math.hypot(targetPt.x - body.pos.x, targetPt.z - body.pos.z) < 0.42) {
        runtime.phase = 'traverse';
        targetPt = step.exitPoint ?? step.waypoint;
      }
    } else {
      targetPt = step.exitPoint ?? step.waypoint;
    }
  } else if (step.motion === 'jumpOnto' || step.motion === 'jumpInto') {
    const alreadyOnTarget =
      body.grounded &&
      Boolean(step.expectedSurfaceIds?.includes(body.standingOnSurfaceId ?? '')) &&
      (!step.preferredSurfaceId || body.standingOnSurfaceId === step.preferredSurfaceId);

    if (!alreadyOnTarget) {
      if (runtime.phase === 'approach' && step.approachPoint) {
        targetPt = step.approachPoint;
        const distApproach = Math.hypot(targetPt.x - body.pos.x, targetPt.z - body.pos.z);
        if (distApproach < 0.55 || runtime.blockedAccumSec > 0.16) {
          runtime.phase = 'jump';
          targetPt = step.waypoint;
        }
      } else {
        targetPt = step.waypoint;
        const horizDist = Math.hypot(targetPt.x - body.pos.x, targetPt.z - body.pos.z);
        if (body.grounded && horizDist > 0.25 && runtime.jumpIssuedCount < 4) {
          jumpRequested = true;
          runtime.jumpIssuedCount += 1;
        }
      }
    } else {
      targetPt = { x: body.pos.x, y: body.pos.y, z: body.pos.z };
    }
  } else if (step.motion === 'jumpOver') {
    if (runtime.phase === 'approach' && step.approachPoint) {
      targetPt = step.approachPoint;
      if (Math.hypot(targetPt.x - body.pos.x, targetPt.z - body.pos.z) < 0.42) {
        runtime.phase = 'jump';
        targetPt = step.waypoint;
        if (body.grounded) {
          jumpRequested = true;
          runtime.jumpIssuedCount += 1;
        }
      }
    } else {
      targetPt = step.waypoint;
      if (body.grounded && runtime.jumpIssuedCount === 0) {
        jumpRequested = true;
        runtime.jumpIssuedCount += 1;
      }
    }
  } else if ((step.motion === 'climbRamp' || step.motion === 'slideRamp' || step.motion === 'pickAndPlace') && step.approachPoint) {
    if (runtime.phase === 'approach') {
      targetPt = step.approachPoint;
      if (Math.hypot(targetPt.x - body.pos.x, targetPt.z - body.pos.z) < 0.45) {
        runtime.phase = 'traverse';
        targetPt = step.waypoint;
      }
    } else {
      targetPt = step.waypoint;
    }
  }

  const dx = targetPt.x - body.pos.x;
  const dz = targetPt.z - body.pos.z;
  const dist = Math.hypot(dx, dz);

  let moveDir = { x: 0, z: 0 };
  let desiredYaw: number | null = null;
  let isMoving = false;

  if (dist > 0.12) {
    let dirX = dx / dist;
    let dirZ = dz / dist;

    // Gentle tangential obstacle-avoidance steering when blocked straight-on by a collider or companion cat
    if (runtime.blockedAccumSec > 0.18 && runtime.phase !== 'jump') {
      const sideSign = runtime.stepIndex % 2 === 0 ? 1 : -1;
      const perpX = -dirZ * sideSign;
      const perpZ = dirX * sideSign;
      dirX = dirX * 0.45 + perpX * 0.89;
      dirZ = dirZ * 0.45 + perpZ * 0.89;
    }

    moveDir = { x: dirX, z: dirZ };
    desiredYaw = Math.atan2(dirX, dirZ);
    isMoving = true;
  }

  const prevX = body.pos.x;
  const prevZ = body.pos.z;

  const events = stepCatPhysics(body, layout, {
    rawDt: options.rawDt,
    playbackRate: options.playbackRate,
    moveDir,
    moveSpeed: step.moveSpeed,
    jumpRequested,
    otherCats: options.otherCats,
    reducedMotion: options.reducedMotion,
  });

  if (events.passedThroughPortalId) {
    runtime.passedPortalId = events.passedThroughPortalId;
  }
  if (events.standingOnSurfaceId) {
    runtime.lastStandingSurfaceId = events.standingOnSurfaceId;
  }

  const movedDist = Math.hypot(body.pos.x - prevX, body.pos.z - prevZ);
  if ((events.blockedByColliderId || events.blockedByCatId) && movedDist < 0.015) {
    runtime.blockedAccumSec += dtScaled;
  } else {
    runtime.blockedAccumSec = Math.max(0, runtime.blockedAccumSec - dtScaled * 0.5);
  }

  // Check physical completion criteria for this step
  let stepDone = false;
  if (step.motion === 'jumpOnto' || step.motion === 'jumpInto') {
    const onMatchingSurface =
      events.grounded &&
      Boolean(step.expectedSurfaceIds?.includes(events.standingOnSurfaceId ?? ''));
    const satisfiesPreferred =
      !step.preferredSurfaceId || events.standingOnSurfaceId === step.preferredSurfaceId;
    stepDone = onMatchingSurface && satisfiesPreferred;
  } else if (step.motion === 'passPortal' && step.expectedPortalId) {
    const exitDist = Math.hypot(
      (step.exitPoint?.x ?? step.waypoint.x) - body.pos.x,
      (step.exitPoint?.z ?? step.waypoint.z) - body.pos.z
    );
    stepDone =
      runtime.passedPortalId === step.expectedPortalId &&
      exitDist <= step.stopDistance + 0.35;
  } else if (step.motion === 'orbit' && step.orbitWaypoints) {
    stepDone =
      runtime.orbitIndex >= step.orbitWaypoints.length - 1 &&
      Math.hypot(step.waypoint.x - body.pos.x, step.waypoint.z - body.pos.z) <= step.stopDistance + 0.25;
  } else {
    const distToEnd = Math.hypot(step.waypoint.x - body.pos.x, step.waypoint.z - body.pos.z);
    stepDone =
      (distToEnd <= step.stopDistance && events.grounded && runtime.phase !== 'approach') ||
      (distToEnd <= step.stopDistance && !step.approachPoint && events.grounded) ||
      (runtime.stepElapsedSec > 2.4 && distToEnd <= step.stopDistance + 0.8 && events.grounded) ||
      runtime.stepElapsedSec > 7.0;
  }

  if (stepDone) {
    if (runtime.stepIndex < plan.steps.length - 1) {
      runtime.stepIndex += 1;
      runtime.phase = 'approach';
      runtime.orbitIndex = 0;
      runtime.stepElapsedSec = 0;
      runtime.jumpIssuedCount = 0;
      runtime.blockedAccumSec = 0;
      runtime.passedPortalId = null;
      return {
        events,
        completed: false,
        activeStep: plan.steps[runtime.stepIndex],
        desiredYaw,
        isMoving: true,
      };
    }
    runtime.phase = 'complete';
    return {
      events,
      completed: true,
      activeStep: step,
      desiredYaw,
      isMoving: false,
    };
  }

  return {
    events,
    completed: false,
    activeStep: step,
    desiredYaw,
    isMoving,
  };
}

export function resolveVoiceChallengeLevel(progress: UserProgress): 'A1' | 'A2' | 'B1' {
  const diff: TalkDifficulty =
    progress.talkDifficultyPreference === 'kids' ||
    progress.talkDifficultyPreference === 'easy-a2' ||
    progress.talkDifficultyPreference === 'natural-b1' ||
    progress.talkDifficultyPreference === 'fluent-c1'
      ? progress.talkDifficultyPreference
      : getDifficultyDefaultFromTrack(progress.track);
  if (diff === 'kids') return 'A1';
  if (diff === 'easy-a2') return 'A2';
  return 'B1';
}

const LOCATION_VOICE_CHALLENGES: Record<TownLocationId, VoiceChallengePrompt[]> = {
  'grand-world': [
    {
      id: 'vc-grand-a1',
      level: 'A1',
      locationId: 'grand-world',
      prompt: 'Visit the companion cat',
      hint: 'Speak clearly: "Visit the companion cat" or "Walk to the fountain"',
      rewardCoins: 12,
    },
    {
      id: 'vc-grand-a2',
      level: 'A2',
      locationId: 'grand-world',
      prompt: 'Walk around the fountain',
      hint: 'Practice "around", "behind", "through", or "onto" across the open world.',
      rewardCoins: 16,
    },
    {
      id: 'vc-grand-b1',
      level: 'B1',
      locationId: 'grand-world',
      prompt: 'Walk through the arch, then jump onto the plinth',
      hint: 'Chain portal traversal ("through") with stepped elevation ("onto").',
      rewardCoins: 25,
    },
  ],
  plaza: [
    {
      id: 'vc-plaza-a1',
      level: 'A1',
      locationId: 'plaza',
      prompt: 'Walk to the tree',
      hint: 'Speak clearly: "Walk to the tree" or "Sit next to the fountain"',
      rewardCoins: 12,
    },
    {
      id: 'vc-plaza-a2',
      level: 'A2',
      locationId: 'plaza',
      prompt: 'Walk around the fountain',
      hint: 'Practice orbital prepositions: "Walk around the fountain"',
      rewardCoins: 15,
    },
    {
      id: 'vc-plaza-b1',
      level: 'B1',
      locationId: 'plaza',
      prompt: 'Walk around the fountain, then stop near the tree',
      hint: 'Connect two actions with "then" and spatial prepositions.',
      rewardCoins: 22,
    },
  ],
  cafe: [
    {
      id: 'vc-cafe-a1',
      level: 'A1',
      locationId: 'cafe',
      prompt: 'Walk to the companion cat',
      hint: 'Use "to" or "next to" to visit your cat friend.',
      rewardCoins: 12,
    },
    {
      id: 'vc-cafe-a2',
      level: 'A2',
      locationId: 'cafe',
      prompt: 'Hide behind the sofa',
      hint: 'Speak: "Hide behind the sofa" or "Stand under the umbrella"',
      rewardCoins: 15,
    },
    {
      id: 'vc-cafe-b1',
      level: 'B1',
      locationId: 'cafe',
      prompt: 'Stand under the umbrella, then jump onto the table',
      hint: 'Combine "under" + "onto" in one spoken instruction.',
      rewardCoins: 22,
    },
  ],
  park: [
    {
      id: 'vc-park-a1',
      level: 'A1',
      locationId: 'park',
      prompt: 'Jump into the box',
      hint: 'Speak: "Jump into the box" or "Walk to the bench"',
      rewardCoins: 12,
    },
    {
      id: 'vc-park-a2',
      level: 'A2',
      locationId: 'park',
      prompt: 'Run through the tunnel',
      hint: 'Try: "Run through the tunnel" or "Jump over the bench"',
      rewardCoins: 15,
    },
    {
      id: 'vc-park-b1',
      level: 'B1',
      locationId: 'park',
      prompt: 'Run through the tunnel, then jump into the box',
      hint: 'Chain "through" and "into" in a two-step command.',
      rewardCoins: 24,
    },
  ],
  'post-office': [
    {
      id: 'vc-post-a1',
      level: 'A1',
      locationId: 'post-office',
      prompt: 'Sit next to the postbox',
      hint: 'Speak: "Sit next to the postbox" or "Walk to the tree"',
      rewardCoins: 12,
    },
    {
      id: 'vc-post-a2',
      level: 'A2',
      locationId: 'post-office',
      prompt: 'Climb up the ramp',
      hint: 'Try "Climb up the ramp" or "Jump onto the crate"',
      rewardCoins: 16,
    },
    {
      id: 'vc-post-b1',
      level: 'B1',
      locationId: 'post-office',
      prompt: 'Climb up the ramp, then slide down the ramp',
      hint: 'Combine upward and downward slope prepositions.',
      rewardCoins: 22,
    },
  ],
  'bus-stop': [
    {
      id: 'vc-bus-a1',
      level: 'A1',
      locationId: 'bus-stop',
      prompt: 'Wait at the bus stop',
      hint: 'Speak: "Wait at the bus stop"',
      rewardCoins: 12,
    },
    {
      id: 'vc-bus-a2',
      level: 'A2',
      locationId: 'bus-stop',
      prompt: 'Walk across the crosswalk',
      hint: 'Use "across" to cross from one curb to the other.',
      rewardCoins: 16,
    },
    {
      id: 'vc-bus-b1',
      level: 'B1',
      locationId: 'bus-stop',
      prompt: 'Stand under the bus stop, then walk across the crosswalk',
      hint: 'Combine shelter ("under") with crossing ("across").',
      rewardCoins: 22,
    },
  ],
  'roman-ruins': [
    {
      id: 'vc-ruins-a1',
      level: 'A1',
      locationId: 'roman-ruins',
      prompt: 'Walk to the tree',
      hint: 'Try: "Walk to the tree" or "Sit next to the urn"',
      rewardCoins: 12,
    },
    {
      id: 'vc-ruins-a2',
      level: 'A2',
      locationId: 'roman-ruins',
      prompt: 'Walk through the arch',
      hint: 'Use "through" to pass cleanly between the stone piers.',
      rewardCoins: 18,
    },
    {
      id: 'vc-ruins-b1',
      level: 'B1',
      locationId: 'roman-ruins',
      prompt: 'Walk through the arch, then jump onto the plinth',
      hint: 'Chain portal traversal ("through") with stepped elevation ("onto").',
      rewardCoins: 25,
    },
  ],
  observatory: [
    {
      id: 'vc-obs-a1',
      level: 'A1',
      locationId: 'observatory',
      prompt: 'Stand near the telescope',
      hint: 'Speak: "Stand near the telescope"',
      rewardCoins: 12,
    },
    {
      id: 'vc-obs-a2',
      level: 'A2',
      locationId: 'observatory',
      prompt: 'Walk around the dome',
      hint: 'Use "around" to orbit the observatory dome.',
      rewardCoins: 18,
    },
    {
      id: 'vc-obs-b1',
      level: 'B1',
      locationId: 'observatory',
      prompt: 'Walk around the dome, then stand near the telescope',
      hint: 'Combine orbital movement with precision positioning.',
      rewardCoins: 25,
    },
  ],
};

export function getSuggestedVoiceChallenges(
  locationId: TownLocationId,
  level: 'A1' | 'A2' | 'B1'
): VoiceChallengePrompt[] {
  const list = LOCATION_VOICE_CHALLENGES[locationId] ?? LOCATION_VOICE_CHALLENGES.plaza;
  const activeFirst = list.filter((c) => c.level === level);
  const rest = list.filter((c) => c.level !== level);
  return [...activeFirst, ...rest];
}

function isSafeHttpUrl(urlText: string): boolean {
  try {
    const parsed = new URL(urlText.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function interpretVoiceCommandWithAi(params: {
  rawInput: string;
  locationId: TownLocationId;
  catPos: Vec3Town;
  companionPositions?: Vec3Town[];
  aiConfig?: AiProviderConfig;
  serverGeminiEnabled: boolean;
}): Promise<VoiceCommandPlan> {
  const localPlan = parseVoiceCommand(params.rawInput, {
    locationId: params.locationId,
    catPos: params.catPos,
    companionPositions: params.companionPositions,
  });

  if (localPlan.recognized) {
    return localPlan;
  }

  // Keep crisp deterministic grammar/preposition corrections rather than overriding explicit physics mismatches
  if (
    localPlan.mismatchReason === 'empty' ||
    localPlan.mismatchReason === 'incompatible-preposition' ||
    localPlan.mismatchReason === 'target-not-in-location'
  ) {
    return localPlan;
  }

  const wordCount = params.rawInput.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount < 3) {
    return localPlan;
  }

  const locSpec = getLocationSpec(params.locationId);
  const mode = params.aiConfig?.mode ?? 'free';
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), 9000);

  try {
    if (mode === 'free') {
      if (!params.serverGeminiEnabled) {
        return localPlan;
      }
      const resp = await fetch('/api/cat-town/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller?.signal,
        body: JSON.stringify({
          command: params.rawInput,
          nearbyLandmark: locSpec.title,
          availableTargets: [...locSpec.props.map((p) => p.id), 'tree', 'companion'],
        }),
      });
      if (!resp.ok) return localPlan;
      const data = (await resp.json()) as {
        verb?: string;
        preposition?: string;
        targetId?: string;
        steps?: { verb: string; preposition: string; targetId: string }[];
        coachMessage?: string;
      };
      const structuredSteps =
        Array.isArray(data.steps) && data.steps.length > 0
          ? data.steps
          : data.verb && data.preposition && data.targetId
            ? [{ verb: data.verb, preposition: data.preposition, targetId: data.targetId }]
            : [];
      if (structuredSteps.length === 0) return localPlan;

      return buildVoicePlanFromStructuredSteps({
        rawInput: params.rawInput,
        locationId: params.locationId,
        catPos: params.catPos,
        companionPositions: params.companionPositions,
        structuredSteps,
        coachMessage: data.coachMessage,
      });
    }

    const endpoint =
      mode === 'paid'
        ? params.aiConfig?.paidEndpoint?.trim() ?? ''
        : params.aiConfig?.localBaseUrl?.trim().replace(/\/+$/, '') ?? '';
    if (!isSafeHttpUrl(endpoint)) return localPlan;

    const systemPrompt = [
      `Map the learner English command inside ${locSpec.title} to valid JSON:`,
      `{"steps":[{"verb":"walk|run|jump|hop|climb|sit|wait|stand|hide|slide","preposition":"to|onto|on|through|under|around|near|beside|next to|into|in|over|behind|across|up|down|at|between","targetId":"${[...locSpec.props.map((p) => p.id), 'tree', 'companion'].join('|')}"}],"coachMessage":"short sentence"}`,
    ].join(' ');

    const isOpenAi = mode === 'paid' || endpoint.endsWith('/v1/chat/completions');
    const url = isOpenAi ? endpoint : `${endpoint}/api/chat`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (mode === 'paid' && params.aiConfig?.paidApiKey?.trim()) {
      headers.Authorization = `Bearer ${params.aiConfig.paidApiKey.trim()}`;
    }

    const body = isOpenAi
      ? {
          model:
            mode === 'paid'
              ? params.aiConfig?.paidModel?.trim() || 'gpt-4o-mini'
              : params.aiConfig?.localModel?.trim() || 'llama3.2',
          temperature: 0.2,
          max_tokens: 220,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: params.rawInput },
          ],
        }
      : {
          model: params.aiConfig?.localModel?.trim() || 'llama3.2',
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: params.rawInput },
          ],
        };

    const resp = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller?.signal,
      body: JSON.stringify(body),
    });
    if (!resp.ok) return localPlan;

    const payload = (await resp.json()) as {
      message?: { content?: string };
      choices?: { message?: { content?: string } }[];
    };
    const rawJsonText = payload.message?.content ?? payload.choices?.[0]?.message?.content ?? '';
    const start = rawJsonText.indexOf('{');
    const end = rawJsonText.lastIndexOf('}');
    if (start < 0 || end <= start) return localPlan;
    const parsed = JSON.parse(rawJsonText.slice(start, end + 1)) as {
      steps?: { verb?: string; preposition?: string; targetId?: string }[];
      coachMessage?: string;
    };
    if (!Array.isArray(parsed.steps) || parsed.steps.length === 0) return localPlan;

    const validSteps = parsed.steps
      .filter(
        (s): s is { verb: string; preposition: string; targetId: string } =>
          typeof s?.verb === 'string' &&
          typeof s?.preposition === 'string' &&
          typeof s?.targetId === 'string'
      )
      .slice(0, 3);
    if (validSteps.length === 0) return localPlan;

    return buildVoicePlanFromStructuredSteps({
      rawInput: params.rawInput,
      locationId: params.locationId,
      catPos: params.catPos,
      companionPositions: params.companionPositions,
      structuredSteps: validSteps,
      coachMessage: parsed.coachMessage,
    });
  } catch {
    return localPlan;
  } finally {
    clearTimeout(timer);
  }
}
