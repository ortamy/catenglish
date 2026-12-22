import type { LocalizedCopy } from './dictionary.ts';
import type { CefrLevel } from './learning.ts';

export type VerbClusterDomain = 'visual' | 'auditory' | 'locomotion';

export type VerbAxisId =
  | 'distance'
  | 'duration'
  | 'intention'
  | 'effort'
  | 'signalSource';

export type AttentionPhase = 'peripheral' | 'directed' | 'sustained';

export type CinemaAspectRatio = '2.35:1' | '2.39:1';

export type CinemaCameraMovement = 'drift' | 'halt-snap' | 'locked-pan';

export type CognitiveMarkerKind = 'glint' | 'reticle' | 'time-bar';

export type SightBeatLinkId = 'see' | 'look-at' | 'watch';

export interface VerbAxisProfile {
  /** Normalized 0..1: 0 = close/immediate, 1 = far/remote. */
  distance: number;
  /** Normalized 0..1: 0 = instant flash, 1 = prolonged hold. */
  duration: number;
  /** Normalized 0..1: 0 = involuntary, 1 = deliberate. */
  intention: number;
  /** Normalized 0..1: 0 = effortless, 1 = high effort / stealth. */
  effort: number;
  /** Normalized 0..1: 0 = external stimulus, 1 = agent-driven focus. */
  signalSource: number;
}

export interface CinemaBeatDirective {
  camera: {
    movement: CinemaCameraMovement;
    fovDeltaDeg: number;
    rackFocus: number;
  };
  optics: {
    aspectRatio: CinemaAspectRatio;
    subjectSoftness: number;
    bgBlur: number;
    zoom: number;
  };
  hallLighting: {
    roomDimFactor: number;
    maskTighten: number;
    beamIntensity: number;
    accentHex: string;
  };
  sound: {
    bed: string;
    triggerCue: string;
    attenuationDb: number;
  };
  cognitiveMarker: {
    phase: AttentionPhase;
    markerKind: CognitiveMarkerKind;
    label: string;
  };
}

export interface VerbClusterNode {
  id: string;
  verb: string;
  cefr: CefrLevel;
  phase: AttentionPhase;
  durationSec: number;
  axes: VerbAxisProfile;
  caption: LocalizedCopy;
  physicalCue: LocalizedCopy;
  /** Target learning sentence kept strictly in English across all UI locales. */
  exampleEn: string;
  directive: CinemaBeatDirective;
  dictionaryEntryId?: string;
  sightBeatId?: SightBeatLinkId;
}

export interface VerbClusterSpec {
  id: string;
  domain: VerbClusterDomain;
  title: LocalizedCopy;
  summary: LocalizedCopy;
  nodes: readonly VerbClusterNode[];
  /** String IDs referencing src/data/curriculumIndex.ts without static curriculum imports. */
  lessonIds: readonly string[];
  tags: readonly string[];
}

export interface ScenePresetBeatV1 {
  nodeId: string;
  verb: string;
  durationSec: number;
  directive: CinemaBeatDirective;
}

export interface ScenePresetExportV1 {
  schemaVersion: 1;
  clusterId: string;
  aspectRatio: CinemaAspectRatio;
  generatedFromAxes: boolean;
  beats: ScenePresetBeatV1[];
}

export type SemanticGraphEdgeRelation = 'intensifies' | 'directs' | 'sustains';

export interface ExternalSemanticGraphNode {
  id: string;
  label: string;
  group: string;
  weights: VerbAxisProfile;
}

export interface ExternalSemanticGraphEdge {
  source: string;
  target: string;
  relation: SemanticGraphEdgeRelation;
  delta: number;
}

/**
 * Minimal adapter contract for future integration with external semantic graphs
 * and corpus tools (e.g. alephy) without coupling core atlas data to third-party schemas.
 */
export interface ExternalSemanticGraph {
  nodes: ExternalSemanticGraphNode[];
  edges: ExternalSemanticGraphEdge[];
}
