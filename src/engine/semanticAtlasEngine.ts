import {
  getVerbClusterById as findVerbClusterById,
  getVerbClusterByLessonId as findVerbClusterByLessonId,
} from '../data/verbClusters.ts';
import type { UiLocale } from '../i18n/types.ts';
import { pickLocalizedCopy } from '../types/dictionary.ts';
import type {
  AttentionPhase,
  CinemaAspectRatio,
  CinemaBeatDirective,
  CinemaCameraMovement,
  CognitiveMarkerKind,
  ExternalSemanticGraph,
  ExternalSemanticGraphEdge,
  ScenePresetBeatV1,
  ScenePresetExportV1,
  SemanticGraphEdgeRelation,
  SightBeatLinkId,
  VerbAxisProfile,
  VerbClusterDomain,
  VerbClusterNode,
  VerbClusterSpec,
} from '../types/semanticAtlas.ts';

export const DOMAIN_ACCENT_HEX: Record<VerbClusterDomain, string> = {
  visual: '#059669',
  auditory: '#0369a1',
  locomotion: '#b45309',
};

const VALID_ASPECT_RATIOS: ReadonlySet<string> = new Set<CinemaAspectRatio>([
  '2.35:1',
  '2.39:1',
]);

const VALID_MOVEMENTS: ReadonlySet<string> = new Set<CinemaCameraMovement>([
  'drift',
  'halt-snap',
  'locked-pan',
]);

const VALID_PHASES: ReadonlySet<string> = new Set<AttentionPhase>([
  'peripheral',
  'directed',
  'sustained',
]);

const VALID_MARKER_KINDS: ReadonlySet<string> = new Set<CognitiveMarkerKind>([
  'glint',
  'reticle',
  'time-bar',
]);

const SIGHT_BEAT_ORDER: Record<SightBeatLinkId, 1 | 2 | 3> = {
  see: 1,
  'look-at': 2,
  watch: 3,
};

export interface ScenePresetBeatOverride {
  durationSec?: number;
  aspectRatio?: CinemaAspectRatio;
  roomDimFactor?: number;
  rackFocus?: number;
  maskTighten?: number;
  beamIntensity?: number;
  zoom?: number;
  bgBlur?: number;
  subjectSoftness?: number;
}

export interface ScenePresetOverrides {
  aspectRatio?: CinemaAspectRatio;
  generatedFromAxes?: boolean;
  roomDimFactor?: number;
  rackFocus?: number;
  byNodeId?: Record<string, ScenePresetBeatOverride | undefined>;
}

export type ScenePresetValidationResult =
  | { ok: true; preset: ScenePresetExportV1 }
  | { ok: false; error: string };

export interface ProjectedSightBeatMeta {
  id: SightBeatLinkId;
  order: 1 | 2 | 3;
  verb: string;
  captionMarker: string;
  tagline: string;
  durationSec: number;
  matrix: {
    headAndStride: string;
    whiskersAndNose: string;
    eyes: string;
    cameraCue: string;
  };
}

function round3(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function sanitizeAxes(axes: VerbAxisProfile): VerbAxisProfile {
  return {
    distance: round3(clamp01(axes.distance)),
    duration: round3(clamp01(axes.duration)),
    intention: round3(clamp01(axes.intention)),
    effort: round3(clamp01(axes.effort)),
    signalSource: round3(clamp01(axes.signalSource)),
  };
}

function inferPhaseFromAxes(axes: VerbAxisProfile): AttentionPhase {
  if (axes.intention < 0.35 && axes.duration < 0.55) {
    return 'peripheral';
  }
  if (axes.duration >= 0.72) {
    return 'sustained';
  }
  return 'directed';
}

function inferMovement(phase: AttentionPhase, domain: VerbClusterDomain): CinemaCameraMovement {
  if (phase === 'peripheral') return 'drift';
  if (phase === 'directed') {
    return domain === 'locomotion' ? 'locked-pan' : 'halt-snap';
  }
  return 'locked-pan';
}

function inferMarkerKind(phase: AttentionPhase): CognitiveMarkerKind {
  if (phase === 'peripheral') return 'glint';
  if (phase === 'directed') return 'reticle';
  return 'time-bar';
}

function buildDomainSoundCue(
  domain: VerbClusterDomain,
  phase: AttentionPhase
): { bed: string; triggerCue: string } {
  if (domain === 'auditory') {
    if (phase === 'peripheral') {
      return {
        bed: 'Diffuse ambient air and distant room murmur',
        triggerCue: 'Brief off-axis chime',
      };
    }
    if (phase === 'directed') {
      return {
        bed: 'Noise floor trimmed; target channel centered',
        triggerCue: 'Focused acoustic motif brought forward',
      };
    }
    return {
      bed: 'Narrow bandpass isolating subtle target signal',
      triggerCue: 'Suppressed room creak micro-cue',
    };
  }
  if (domain === 'locomotion') {
    if (phase === 'peripheral') {
      return {
        bed: 'Open daylight exterior breeze',
        triggerCue: 'Even soft paw steps',
      };
    }
    if (phase === 'directed') {
      return {
        bed: 'Tight interior echo framing stride rhythm',
        triggerCue: 'Turn-and-step tempo cue',
      };
    }
    return {
      bed: 'Deep hush with floor noise gated down',
      triggerCue: 'Whispered paw slide',
    };
  }
  if (phase === 'peripheral') {
    return {
      bed: 'Soft street ambience and distant chatter',
      triggerCue: 'Subtle ear-flick brush',
    };
  }
  if (phase === 'directed') {
    return {
      bed: 'Ambient street bed slightly recessed',
      triggerCue: 'Crisp single lock-on chirp',
    };
  }
  return {
    bed: 'Low warm purr pulse with muted traffic',
    triggerCue: 'Soft motion-tracking flutter',
  };
}

/**
 * Deterministically derives a full CinemaBeatDirective from normalized 0..1 semantic axes.
 * All numeric outputs are rounded to 3 decimal places to prevent floating-point drift.
 */
export function deriveDirectiveFromAxes(
  axes: VerbAxisProfile,
  domain: VerbClusterDomain,
  aspectRatio: CinemaAspectRatio = '2.39:1'
): CinemaBeatDirective {
  const safe = sanitizeAxes(axes);
  const phase = inferPhaseFromAxes(safe);
  const movement = inferMovement(phase, domain);
  const markerKind = inferMarkerKind(phase);
  const soundMeta = buildDomainSoundCue(domain, phase);

  const fovDeltaDeg = round3(-6 * (safe.intention * 0.55 + safe.duration * 0.45));
  const rackFocus = round3(clamp01(safe.intention * 0.68 + safe.effort * 0.24));
  const subjectSoftness = round3(clamp01(0.68 - safe.intention * 0.72));
  const bgBlur = round3(clamp01(safe.intention * 0.5 + safe.effort * 0.28));
  const zoom = round3(1 + safe.intention * 0.052 + safe.duration * 0.032);

  const roomDimFactor = round3(clamp01(safe.duration * 0.14 + safe.effort * 0.09));
  const maskTighten = round3(clamp01(safe.duration * 0.42 + safe.effort * 0.26));
  const beamIntensity = round3(
    Math.max(0.8, Math.min(1.45, 0.96 + safe.intention * 0.34 + safe.signalSource * 0.12 - safe.effort * 0.12))
  );
  const attenuationDb = round3(-12 * clamp01(safe.duration * 0.55 + safe.effort * 0.45));

  const labelByPhase: Record<AttentionPhase, string> = {
    peripheral: `${domain} · peripheral reception`,
    directed: `${domain} · aimed focus`,
    sustained: `${domain} · continuous hold`,
  };

  return {
    camera: {
      movement,
      fovDeltaDeg,
      rackFocus,
    },
    optics: {
      aspectRatio,
      subjectSoftness,
      bgBlur,
      zoom,
    },
    hallLighting: {
      roomDimFactor,
      maskTighten,
      beamIntensity,
      accentHex: DOMAIN_ACCENT_HEX[domain],
    },
    sound: {
      bed: soundMeta.bed,
      triggerCue: soundMeta.triggerCue,
      attenuationDb,
    },
    cognitiveMarker: {
      phase,
      markerKind,
      label: labelByPhase[phase],
    },
  };
}

function cloneAndRoundDirective(
  directive: CinemaBeatDirective,
  aspectRatio: CinemaAspectRatio,
  nodeOverride?: ScenePresetBeatOverride,
  globalOverride?: ScenePresetOverrides
): CinemaBeatDirective {
  const roomDim =
    nodeOverride?.roomDimFactor ??
    globalOverride?.roomDimFactor ??
    directive.hallLighting.roomDimFactor;
  const rackFocus =
    nodeOverride?.rackFocus ?? globalOverride?.rackFocus ?? directive.camera.rackFocus;
  const maskTighten = nodeOverride?.maskTighten ?? directive.hallLighting.maskTighten;
  const beamIntensity = nodeOverride?.beamIntensity ?? directive.hallLighting.beamIntensity;
  const zoom = nodeOverride?.zoom ?? directive.optics.zoom;
  const bgBlur = nodeOverride?.bgBlur ?? directive.optics.bgBlur;
  const subjectSoftness = nodeOverride?.subjectSoftness ?? directive.optics.subjectSoftness;

  return {
    camera: {
      movement: directive.camera.movement,
      fovDeltaDeg: round3(directive.camera.fovDeltaDeg),
      rackFocus: round3(clamp01(rackFocus)),
    },
    optics: {
      aspectRatio: nodeOverride?.aspectRatio ?? aspectRatio,
      subjectSoftness: round3(clamp01(subjectSoftness)),
      bgBlur: round3(clamp01(bgBlur)),
      zoom: round3(Math.max(0.5, zoom)),
    },
    hallLighting: {
      roomDimFactor: round3(clamp01(roomDim)),
      maskTighten: round3(clamp01(maskTighten)),
      beamIntensity: round3(Math.max(0, beamIntensity)),
      accentHex: directive.hallLighting.accentHex,
    },
    sound: {
      bed: directive.sound.bed,
      triggerCue: directive.sound.triggerCue,
      attenuationDb: round3(directive.sound.attenuationDb),
    },
    cognitiveMarker: {
      phase: directive.cognitiveMarker.phase,
      markerKind: directive.cognitiveMarker.markerKind,
      label: directive.cognitiveMarker.label,
    },
  };
}

/**
 * Builds a deterministic ScenePresetExportV1 payload from a VerbClusterSpec.
 */
export function buildScenePreset(
  cluster: VerbClusterSpec,
  overrides?: ScenePresetOverrides
): ScenePresetExportV1 {
  if (!cluster.nodes || cluster.nodes.length === 0) {
    throw new Error(`Verb cluster "${cluster.id}" must contain at least one beat.`);
  }

  const aspectRatio: CinemaAspectRatio =
    overrides?.aspectRatio ?? cluster.nodes[0].directive.optics.aspectRatio;
  const generatedFromAxes = Boolean(overrides?.generatedFromAxes);

  const beats: ScenePresetBeatV1[] = cluster.nodes.map((node) => {
    const nodeOverride = overrides?.byNodeId?.[node.id];
    const baseDirective = generatedFromAxes
      ? deriveDirectiveFromAxes(node.axes, cluster.domain, aspectRatio)
      : node.directive;

    const rawDuration = nodeOverride?.durationSec ?? node.durationSec;
    const durationSec = round3(Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 1);

    return {
      nodeId: node.id,
      verb: node.verb,
      durationSec,
      directive: cloneAndRoundDirective(baseDirective, aspectRatio, nodeOverride, overrides),
    };
  });

  if (beats.length === 0) {
    throw new Error(`Scene preset for cluster "${cluster.id}" has zero beats.`);
  }

  return {
    schemaVersion: 1,
    clusterId: cluster.id,
    aspectRatio,
    generatedFromAxes,
    beats,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isUnitNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 1;
}

function validateBeat(rawBeat: unknown, index: number): ScenePresetBeatV1 | string {
  const prefix = `beats[${index}]`;
  if (!isPlainObject(rawBeat)) return `${prefix} must be an object.`;
  if (!isNonEmptyString(rawBeat.nodeId)) return `${prefix}.nodeId must be a non-empty string.`;
  if (!isNonEmptyString(rawBeat.verb)) return `${prefix}.verb must be a non-empty string.`;
  if (!isFiniteNumber(rawBeat.durationSec) || rawBeat.durationSec <= 0) {
    return `${prefix}.durationSec must be a finite number > 0.`;
  }

  const d = rawBeat.directive;
  if (!isPlainObject(d)) return `${prefix}.directive must be an object.`;

  const camera = d.camera;
  if (!isPlainObject(camera)) return `${prefix}.directive.camera must be an object.`;
  if (typeof camera.movement !== 'string' || !VALID_MOVEMENTS.has(camera.movement)) {
    return `${prefix}.directive.camera.movement is invalid.`;
  }
  if (!isFiniteNumber(camera.fovDeltaDeg)) {
    return `${prefix}.directive.camera.fovDeltaDeg must be a finite number.`;
  }
  if (!isUnitNumber(camera.rackFocus)) {
    return `${prefix}.directive.camera.rackFocus must be within 0..1.`;
  }

  const optics = d.optics;
  if (!isPlainObject(optics)) return `${prefix}.directive.optics must be an object.`;
  if (typeof optics.aspectRatio !== 'string' || !VALID_ASPECT_RATIOS.has(optics.aspectRatio)) {
    return `${prefix}.directive.optics.aspectRatio must be "2.35:1" or "2.39:1".`;
  }
  if (!isUnitNumber(optics.subjectSoftness)) {
    return `${prefix}.directive.optics.subjectSoftness must be within 0..1.`;
  }
  if (!isUnitNumber(optics.bgBlur)) {
    return `${prefix}.directive.optics.bgBlur must be within 0..1.`;
  }
  if (!isFiniteNumber(optics.zoom) || optics.zoom <= 0) {
    return `${prefix}.directive.optics.zoom must be a finite number > 0.`;
  }

  const hall = d.hallLighting;
  if (!isPlainObject(hall)) return `${prefix}.directive.hallLighting must be an object.`;
  if (!isUnitNumber(hall.roomDimFactor)) {
    return `${prefix}.directive.hallLighting.roomDimFactor must be within 0..1.`;
  }
  if (!isUnitNumber(hall.maskTighten)) {
    return `${prefix}.directive.hallLighting.maskTighten must be within 0..1.`;
  }
  if (!isFiniteNumber(hall.beamIntensity) || hall.beamIntensity < 0) {
    return `${prefix}.directive.hallLighting.beamIntensity must be a finite number >= 0.`;
  }
  if (!isNonEmptyString(hall.accentHex)) {
    return `${prefix}.directive.hallLighting.accentHex must be a non-empty string.`;
  }

  const sound = d.sound;
  if (!isPlainObject(sound)) return `${prefix}.directive.sound must be an object.`;
  if (!isNonEmptyString(sound.bed)) {
    return `${prefix}.directive.sound.bed must be a non-empty string.`;
  }
  if (!isNonEmptyString(sound.triggerCue)) {
    return `${prefix}.directive.sound.triggerCue must be a non-empty string.`;
  }
  if (!isFiniteNumber(sound.attenuationDb)) {
    return `${prefix}.directive.sound.attenuationDb must be a finite number.`;
  }

  const marker = d.cognitiveMarker;
  if (!isPlainObject(marker)) return `${prefix}.directive.cognitiveMarker must be an object.`;
  if (typeof marker.phase !== 'string' || !VALID_PHASES.has(marker.phase)) {
    return `${prefix}.directive.cognitiveMarker.phase is invalid.`;
  }
  if (typeof marker.markerKind !== 'string' || !VALID_MARKER_KINDS.has(marker.markerKind)) {
    return `${prefix}.directive.cognitiveMarker.markerKind is invalid.`;
  }
  if (!isNonEmptyString(marker.label)) {
    return `${prefix}.directive.cognitiveMarker.label must be a non-empty string.`;
  }

  return {
    nodeId: rawBeat.nodeId.trim(),
    verb: rawBeat.verb.trim(),
    durationSec: round3(rawBeat.durationSec),
    directive: {
      camera: {
        movement: camera.movement as CinemaCameraMovement,
        fovDeltaDeg: round3(camera.fovDeltaDeg),
        rackFocus: round3(camera.rackFocus),
      },
      optics: {
        aspectRatio: optics.aspectRatio as CinemaAspectRatio,
        subjectSoftness: round3(optics.subjectSoftness),
        bgBlur: round3(optics.bgBlur),
        zoom: round3(optics.zoom),
      },
      hallLighting: {
        roomDimFactor: round3(hall.roomDimFactor),
        maskTighten: round3(hall.maskTighten),
        beamIntensity: round3(hall.beamIntensity),
        accentHex: hall.accentHex.trim(),
      },
      sound: {
        bed: sound.bed.trim(),
        triggerCue: sound.triggerCue.trim(),
        attenuationDb: round3(sound.attenuationDb),
      },
      cognitiveMarker: {
        phase: marker.phase as AttentionPhase,
        markerKind: marker.markerKind as CognitiveMarkerKind,
        label: marker.label.trim(),
      },
    },
  };
}

/**
 * Strict fail-closed parser & validator for ScenePresetExportV1 JSON payloads.
 */
export function validateScenePresetJson(raw: string): ScenePresetValidationResult {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, error: 'Preset JSON must be a non-empty string.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Preset root must be a JSON object.' };
  }

  if (parsed.schemaVersion !== 1) {
    return { ok: false, error: 'Unsupported schemaVersion. Expected 1.' };
  }

  if (!isNonEmptyString(parsed.clusterId)) {
    return { ok: false, error: 'clusterId must be a non-empty string.' };
  }

  if (typeof parsed.aspectRatio !== 'string' || !VALID_ASPECT_RATIOS.has(parsed.aspectRatio)) {
    return { ok: false, error: 'aspectRatio must be "2.35:1" or "2.39:1".' };
  }

  if (typeof parsed.generatedFromAxes !== 'boolean') {
    return { ok: false, error: 'generatedFromAxes must be a boolean.' };
  }

  if (!Array.isArray(parsed.beats) || parsed.beats.length === 0) {
    return { ok: false, error: 'beats must be a non-empty array.' };
  }

  const beats: ScenePresetBeatV1[] = [];
  for (let i = 0; i < parsed.beats.length; i++) {
    const validated = validateBeat(parsed.beats[i], i);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    beats.push(validated);
  }

  return {
    ok: true,
    preset: {
      schemaVersion: 1,
      clusterId: parsed.clusterId.trim(),
      aspectRatio: parsed.aspectRatio as CinemaAspectRatio,
      generatedFromAxes: parsed.generatedFromAxes,
      beats,
    },
  };
}

function fmtNum(val: number): string {
  return round3(val).toFixed(3);
}

/**
 * Renders a deterministic Markdown storyboard document with fixed sections for every beat.
 */
export function renderStoryboardMarkdown(
  preset: ScenePresetExportV1,
  cluster: VerbClusterSpec,
  locale: UiLocale = 'en'
): string {
  const title = pickLocalizedCopy(cluster.title, locale);
  const summary = pickLocalizedCopy(cluster.summary, locale);
  const lines: string[] = [
    `# ${title}`,
    '',
    `> ${summary}`,
    '',
    `- **Cluster ID**: \`${preset.clusterId}\``,
    `- **Domain**: \`${cluster.domain}\``,
    `- **Aspect Ratio**: \`${preset.aspectRatio}\``,
    `- **Schema Version**: \`${preset.schemaVersion}\``,
    `- **Generated From Axes**: \`${preset.generatedFromAxes}\``,
    `- **Total Beats**: ${preset.beats.length}`,
  ];

  preset.beats.forEach((beat, idx) => {
    const node = cluster.nodes.find((n) => n.id === beat.nodeId);
    const axes = node
      ? sanitizeAxes(node.axes)
      : { distance: 0, duration: 0, intention: 0, effort: 0, signalSource: 0 };
    const caption = node ? pickLocalizedCopy(node.caption, locale) : '';
    const exampleEn = node?.exampleEn ?? beat.verb;
    const d = beat.directive;

    lines.push(
      '',
      `## Beat ${idx + 1}: ${beat.verb} (${beat.durationSec.toFixed(1)}s)`,
      '',
      '### Verb & Phase',
      `- Verb: \`${beat.verb}\``,
      `- Phase: \`${d.cognitiveMarker.phase}\``,
      ...(caption ? [`- Note: ${caption}`] : []),
      '',
      '### Axes',
      `- distance: ${fmtNum(axes.distance)}`,
      `- duration: ${fmtNum(axes.duration)}`,
      `- intention: ${fmtNum(axes.intention)}`,
      `- effort: ${fmtNum(axes.effort)}`,
      `- signalSource: ${fmtNum(axes.signalSource)}`,
      '',
      '### Camera',
      `- movement: \`${d.camera.movement}\``,
      `- fovDeltaDeg: ${fmtNum(d.camera.fovDeltaDeg)}`,
      `- rackFocus: ${fmtNum(d.camera.rackFocus)}`,
      '',
      '### Optics',
      `- aspectRatio: \`${d.optics.aspectRatio}\``,
      `- subjectSoftness: ${fmtNum(d.optics.subjectSoftness)}`,
      `- bgBlur: ${fmtNum(d.optics.bgBlur)}`,
      `- zoom: ${fmtNum(d.optics.zoom)}`,
      '',
      '### Hall Lighting & Mask',
      `- roomDimFactor: ${fmtNum(d.hallLighting.roomDimFactor)}`,
      `- maskTighten: ${fmtNum(d.hallLighting.maskTighten)}`,
      `- beamIntensity: ${fmtNum(d.hallLighting.beamIntensity)}`,
      `- accentHex: \`${d.hallLighting.accentHex}\``,
      '',
      '### Sound',
      `- bed: ${d.sound.bed}`,
      `- triggerCue: ${d.sound.triggerCue}`,
      `- attenuationDb: ${fmtNum(d.sound.attenuationDb)}`,
      '',
      '### Cognitive Marker',
      `- markerKind: \`${d.cognitiveMarker.markerKind}\``,
      `- label: ${d.cognitiveMarker.label}`,
      '',
      '### Example (EN)',
      `> ${exampleEn}`
    );
  });

  return lines.join('\n') + '\n';
}

/**
 * Generates a compact per-beat prompt sheet suitable for storyboard/video tools.
 */
export function renderPromptSheet(preset: ScenePresetExportV1): string {
  const lines = preset.beats.map((beat, idx) => {
    const d = beat.directive;
    return [
      `[${idx + 1}] ${beat.verb.toUpperCase()} (${beat.durationSec.toFixed(1)}s, ${preset.aspectRatio})`,
      `phase=${d.cognitiveMarker.phase}/${d.cognitiveMarker.markerKind}`,
      `cam=${d.camera.movement} fov=${fmtNum(d.camera.fovDeltaDeg)} rack=${fmtNum(d.camera.rackFocus)}`,
      `optics=soft:${fmtNum(d.optics.subjectSoftness)} blur:${fmtNum(d.optics.bgBlur)} zoom:${fmtNum(d.optics.zoom)}`,
      `hall=dim:${fmtNum(d.hallLighting.roomDimFactor)} mask:${fmtNum(d.hallLighting.maskTighten)} beam:${fmtNum(d.hallLighting.beamIntensity)} accent:${d.hallLighting.accentHex}`,
      `sound="${d.sound.triggerCue}" (${fmtNum(d.sound.attenuationDb)}dB)`,
    ].join(' | ');
  });

  return lines.join('\n');
}

function resolveEdgeRelation(
  from: VerbClusterNode,
  to: VerbClusterNode
): SemanticGraphEdgeRelation {
  if (from.phase === 'peripheral' && to.phase === 'directed') return 'directs';
  if (to.phase === 'sustained') return 'sustains';
  return 'intensifies';
}

/**
 * Projects a VerbClusterSpec into ExternalSemanticGraph for future alephy/corpus integration.
 */
export function toExternalSemanticGraph(cluster: VerbClusterSpec): ExternalSemanticGraph {
  const nodes = cluster.nodes.map((node) => ({
    id: node.id,
    label: node.verb,
    group: cluster.domain,
    weights: sanitizeAxes(node.axes),
  }));

  const edges: ExternalSemanticGraphEdge[] = [];
  for (let i = 0; i < cluster.nodes.length - 1; i++) {
    const from = cluster.nodes[i];
    const to = cluster.nodes[i + 1];
    const delta = round3(
      (to.axes.intention - from.axes.intention +
        (to.axes.duration - from.axes.duration) +
        (to.axes.effort - from.axes.effort)) /
        3
    );
    edges.push({
      source: from.id,
      target: to.id,
      relation: resolveEdgeRelation(from, to),
      delta,
    });
  }

  return { nodes, edges };
}

export interface ExternalSemanticGraphImportOptions {
  clusterId?: string;
  title?: string;
  summary?: string;
  aspectRatio?: CinemaAspectRatio;
}

function resolveDomainFromGroup(group: string): VerbClusterDomain {
  const clean = group.trim().toLowerCase();
  if (clean === 'auditory' || clean === 'hearing' || clean === 'audio') return 'auditory';
  if (clean === 'locomotion' || clean === 'movement' || clean === 'motion') return 'locomotion';
  return 'visual';
}

/**
 * Safe fail-closed adapter converting an ExternalSemanticGraph (e.g. future alephy import)
 * into a deterministic VerbClusterSpec with clamped 0..1 axes and derived cinema directives.
 */
export function fromExternalSemanticGraph(
  graph: ExternalSemanticGraph,
  options?: ExternalSemanticGraphImportOptions
): { ok: true; cluster: VerbClusterSpec } | { ok: false; error: string } {
  if (!isPlainObject(graph) || !Array.isArray(graph.nodes) || graph.nodes.length === 0) {
    return { ok: false, error: 'External graph must contain a non-empty nodes array.' };
  }

  const firstGroup = typeof graph.nodes[0]?.group === 'string' ? graph.nodes[0].group : 'visual';
  const domain = resolveDomainFromGroup(firstGroup);
  const aspectRatio: CinemaAspectRatio =
    options?.aspectRatio && VALID_ASPECT_RATIOS.has(options.aspectRatio)
      ? options.aspectRatio
      : '2.39:1';

  const nodes: VerbClusterNode[] = [];
  for (let i = 0; i < graph.nodes.length; i++) {
    const rawNode = graph.nodes[i];
    if (!isPlainObject(rawNode) || !isNonEmptyString(rawNode.id) || !isNonEmptyString(rawNode.label)) {
      return { ok: false, error: `graph.nodes[${i}] must include non-empty id and label.` };
    }
    const rawWeights = rawNode.weights;
    if (!isPlainObject(rawWeights)) {
      return { ok: false, error: `graph.nodes[${i}].weights must be an object.` };
    }

    const safeAxes = sanitizeAxes({
      distance: Number(rawWeights.distance),
      duration: Number(rawWeights.duration),
      intention: Number(rawWeights.intention),
      effort: Number(rawWeights.effort),
      signalSource: Number(rawWeights.signalSource),
    });

    const nodeDomain =
      typeof rawNode.group === 'string' && rawNode.group.trim().length > 0
        ? resolveDomainFromGroup(rawNode.group)
        : domain;
    const directive = deriveDirectiveFromAxes(safeAxes, nodeDomain, aspectRatio);
    const phase = directive.cognitiveMarker.phase;
    const durationSec = round3(Math.max(2.5, Math.min(10, 3.2 + safeAxes.duration * 4.5)));
    const verb = rawNode.label.trim();

    nodes.push({
      id: rawNode.id.trim(),
      verb,
      cefr: safeAxes.effort >= 0.75 ? 'B2' : safeAxes.intention >= 0.5 ? 'A2' : 'A1',
      phase,
      durationSec,
      axes: safeAxes,
      caption: {
        en: `Imported semantic node for "${verb}" (${phase}).`,
        ru: `Импортированный семантический узел «${verb}» (${phase}).`,
        es: `Nodo semántico importado para "${verb}" (${phase}).`,
      },
      physicalCue: {
        en: `Derived ${nodeDomain} cue (${directive.camera.movement}).`,
        ru: `Сформированный сигнал (${directive.camera.movement}).`,
        es: `Señal derivada (${directive.camera.movement}).`,
      },
      exampleEn: `In context, observe how "${verb}" frames attention.`,
      directive,
    });
  }

  const clusterId = (options?.clusterId?.trim() || `external-${domain}`).toLowerCase();
  const labelPreview = nodes.map((n) => n.verb).join(' / ');
  const titleText = options?.title?.trim() || `External Cluster: ${labelPreview}`;
  const summaryText =
    options?.summary?.trim() ||
    `Imported ${nodes.length} semantic nodes into the ${domain} domain.`;

  return {
    ok: true,
    cluster: {
      id: clusterId,
      domain,
      title: { en: titleText, ru: titleText, es: titleText },
      summary: { en: summaryText, ru: summaryText, es: summaryText },
      nodes,
      lessonIds: [],
      tags: ['external', domain],
    },
  };
}

/**
 * Maps a sight-cluster VerbClusterNode to SightBeat-compatible metadata without importing Three.js.
 */
export function projectPresetToSightBeatMeta(
  node: VerbClusterNode
): ProjectedSightBeatMeta | null {
  if (!node.sightBeatId) return null;
  const order = SIGHT_BEAT_ORDER[node.sightBeatId];
  const d = node.directive;

  const matrixByBeat: Record<SightBeatLinkId, ProjectedSightBeatMeta['matrix']> = {
    see: {
      headAndStride: 'Steady forward walk',
      whiskersAndNose: 'Pointed straight ahead',
      eyes: 'Neutral lids, gaze forward',
      cameraCue: `Softness ${fmtNum(d.optics.subjectSoftness)} · beam ${fmtNum(d.hallLighting.beamIntensity)} · glint`,
    },
    'look-at': {
      headAndStride: 'Walk stops; quick head snap',
      whiskersAndNose: 'Swing to aim at bird; fan forward',
      eyes: 'Lids widen, irises snap, pupils dilate',
      cameraCue: `Rack focus ${fmtNum(d.camera.rackFocus)} · zoom ${fmtNum(d.optics.zoom)} · reticle`,
    },
    watch: {
      headAndStride: 'Still body; smooth head arc',
      whiskersAndNose: 'Forward-angled; micro-tracking',
      eyes: 'Unblinking, smooth pursuit',
      cameraCue: `Dim ${fmtNum(d.hallLighting.roomDimFactor)} · mask ${fmtNum(d.hallLighting.maskTighten)} · time-bar`,
    },
  };

  return {
    id: node.sightBeatId,
    order,
    verb: node.verb,
    captionMarker: d.cognitiveMarker.label,
    tagline: node.caption.en,
    durationSec: round3(node.durationSec),
    matrix: matrixByBeat[node.sightBeatId],
  };
}

export function getVerbClusterById(id: string): VerbClusterSpec | undefined {
  return findVerbClusterById(id);
}

export function getVerbClusterByLessonId(lessonId: string): VerbClusterSpec | undefined {
  return findVerbClusterByLessonId(lessonId);
}
