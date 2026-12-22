import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VERB_CLUSTERS } from '../data/verbClusters.ts';
import {
  buildScenePreset,
  deriveDirectiveFromAxes,
  fromExternalSemanticGraph,
  getVerbClusterById,
  getVerbClusterByLessonId,
  projectPresetToSightBeatMeta,
  renderPromptSheet,
  renderStoryboardMarkdown,
  toExternalSemanticGraph,
  validateScenePresetJson,
} from './semanticAtlasEngine.ts';
import {
  ATLAS_PRESETS_STORAGE_KEY,
  deleteAtlasPreset,
  loadSavedAtlasPresets,
  saveAtlasPreset,
  type AtlasStorageLike,
} from './semanticAtlasPresetsStorage.ts';
import { CURRICULUM_LESSON_SUMMARIES } from '../data/curriculumIndex.ts';

function getSightCluster() {
  const cluster = getVerbClusterById('sight');
  assert.ok(cluster, 'Expected "sight" cluster to exist');
  return cluster;
}

test('deriveDirectiveFromAxes is deterministic and rounds floats to 3 decimals', () => {
  const axes = {
    distance: 0.3333333,
    duration: 0.6666666,
    intention: 0.9123456,
    effort: 0.456789,
    signalSource: 0.789123,
  };
  const a = deriveDirectiveFromAxes(axes, 'visual', '2.35:1');
  const b = deriveDirectiveFromAxes(axes, 'visual', '2.35:1');

  assert.deepEqual(a, b);
  assert.equal(a.optics.aspectRatio, '2.35:1');

  for (const val of [
    a.camera.fovDeltaDeg,
    a.camera.rackFocus,
    a.optics.subjectSoftness,
    a.optics.bgBlur,
    a.optics.zoom,
    a.hallLighting.roomDimFactor,
    a.hallLighting.maskTighten,
    a.hallLighting.beamIntensity,
    a.sound.attenuationDb,
  ]) {
    assert.ok(Number.isFinite(val), `Expected finite directive number, got ${val}`);
    const scaled = val * 1000;
    assert.ok(
      Math.abs(scaled - Math.round(scaled)) < 1e-9,
      `Expected value rounded to 3 decimals, got ${val}`
    );
  }
});

test('buildScenePreset and renderStoryboardMarkdown are deterministic with required sections', () => {
  const sight = getSightCluster();
  const presetA = buildScenePreset(sight);
  const presetB = buildScenePreset(sight);
  assert.deepEqual(presetA, presetB);
  assert.equal(presetA.schemaVersion, 1);
  assert.equal(presetA.beats.length, 3);
  assert.equal(presetA.generatedFromAxes, false);

  const mdA = renderStoryboardMarkdown(presetA, sight, 'en');
  const mdB = renderStoryboardMarkdown(presetB, sight, 'en');
  assert.equal(mdA, mdB);

  const requiredSections = [
    '### Verb & Phase',
    '### Axes',
    '### Camera',
    '### Optics',
    '### Hall Lighting & Mask',
    '### Sound',
    '### Cognitive Marker',
    '### Example (EN)',
  ];
  for (const heading of requiredSections) {
    assert.ok(mdA.includes(heading), `Missing required Markdown section: ${heading}`);
  }
  assert.ok(mdA.includes('As the cat walked down the street, he saw a sparrow on the awning.'));

  const prompts = renderPromptSheet(presetA);
  assert.equal(prompts.split('\n').length, 3);
  assert.ok(prompts.includes('[1] SEE'));
  assert.ok(prompts.includes('[2] LOOK AT'));
  assert.ok(prompts.includes('[3] WATCH'));

  // generatedFromAxes override keeps deterministic output and switches aspectRatio
  const derivedPreset = buildScenePreset(sight, {
    aspectRatio: '2.35:1',
    generatedFromAxes: true,
    byNodeId: { 'sight-watch': { durationSec: 8.5, roomDimFactor: 0.25 } },
  });
  assert.equal(derivedPreset.aspectRatio, '2.35:1');
  assert.equal(derivedPreset.generatedFromAxes, true);
  assert.equal(derivedPreset.beats[2].durationSec, 8.5);
  assert.equal(derivedPreset.beats[2].directive.hallLighting.roomDimFactor, 0.25);
});

test('validateScenePresetJson round-trips valid presets and fails closed on invalid input', () => {
  for (const cluster of VERB_CLUSTERS) {
    const preset = buildScenePreset(cluster);
    const json = JSON.stringify(preset);
    const res = validateScenePresetJson(json);
    assert.equal(res.ok, true, `Expected cluster "${cluster.id}" JSON to validate`);
    if (res.ok) {
      assert.deepEqual(res.preset, preset);
    }
  }

  // Malformed JSON
  assert.equal(validateScenePresetJson('{broken json').ok, false);
  assert.equal(validateScenePresetJson('').ok, false);

  // Wrong schemaVersion
  const sight = getSightCluster();
  const base = buildScenePreset(sight);
  assert.equal(
    validateScenePresetJson(JSON.stringify({ ...base, schemaVersion: 2 })).ok,
    false
  );

  // Empty beats
  assert.equal(validateScenePresetJson(JSON.stringify({ ...base, beats: [] })).ok, false);

  // Invalid aspect ratio
  assert.equal(
    validateScenePresetJson(JSON.stringify({ ...base, aspectRatio: '16:9' })).ok,
    false
  );

  // Non-finite numeric strings / NaN / Infinity coerced as null in JSON or invalid literal
  assert.equal(
    validateScenePresetJson(JSON.stringify(base).replace('"durationSec":4.2', '"durationSec":NaN'))
      .ok,
    false
  );
  assert.equal(
    validateScenePresetJson(
      JSON.stringify(base).replace('"durationSec":4.2', '"durationSec":Infinity')
    ).ok,
    false
  );

  // Out-of-bounds values
  const badDuration = structuredClone(base);
  badDuration.beats[0].durationSec = 0;
  assert.equal(validateScenePresetJson(JSON.stringify(badDuration)).ok, false);

  const badDim = structuredClone(base);
  badDim.beats[0].directive.hallLighting.roomDimFactor = 1.4;
  assert.equal(validateScenePresetJson(JSON.stringify(badDim)).ok, false);

  const badRack = structuredClone(base);
  badRack.beats[0].directive.camera.rackFocus = -0.1;
  assert.equal(validateScenePresetJson(JSON.stringify(badRack)).ok, false);

  const badBlur = structuredClone(base);
  badBlur.beats[0].directive.optics.bgBlur = 1.01;
  assert.equal(validateScenePresetJson(JSON.stringify(badBlur)).ok, false);

  const badMovement = structuredClone(base) as unknown as Record<string, unknown>;
  (badMovement.beats as Array<Record<string, unknown>>)[0].directive = {
    ...base.beats[0].directive,
    camera: { ...base.beats[0].directive.camera, movement: 'teleport' },
  };
  assert.equal(validateScenePresetJson(JSON.stringify(badMovement)).ok, false);
});

test('sight cluster maps cleanly to SightBeatId metadata and external semantic graph', () => {
  const sight = getSightCluster();
  const mapped = sight.nodes.map((node) => projectPresetToSightBeatMeta(node));

  assert.deepEqual(
    mapped.map((m) => m?.id),
    ['see', 'look-at', 'watch']
  );
  assert.deepEqual(
    mapped.map((m) => m?.order),
    [1, 2, 3]
  );
  assert.equal(mapped[0]?.verb, 'see');
  assert.equal(mapped[1]?.verb, 'look at');
  assert.equal(mapped[2]?.verb, 'watch');

  // Non-sight cluster returns null projection
  const hearing = getVerbClusterById('hearing');
  assert.ok(hearing);
  assert.equal(projectPresetToSightBeatMeta(hearing.nodes[0]), null);

  // ExternalSemanticGraph adapter shape
  const graph = toExternalSemanticGraph(sight);
  assert.equal(graph.nodes.length, 3);
  assert.equal(graph.edges.length, 2);
  assert.equal(graph.edges[0].relation, 'directs');
  assert.equal(graph.edges[1].relation, 'sustains');
  assert.ok(graph.edges[0].delta > 0);

  // Lesson lookup helpers
  assert.ok(VERB_CLUSTERS.length >= 7);
  assert.equal(getVerbClusterByLessonId('see-watch')?.id, 'sight');
  assert.equal(getVerbClusterByLessonId('see-watch-notice-stare')?.id, 'sight');
  assert.equal(getVerbClusterByLessonId('hear-listen')?.id, 'hearing');
  assert.equal(getVerbClusterByLessonId('hear-overhear-eavesdrop')?.id, 'hearing');
  assert.equal(getVerbClusterByLessonId('position-and-movement')?.id, 'movement');
  assert.equal(getVerbClusterByLessonId('say-tell')?.id, 'speech');
  assert.equal(getVerbClusterByLessonId('remember-remind')?.id, 'memory');
  assert.equal(getVerbClusterByLessonId('borrow-lend')?.id, 'transfer');
  assert.equal(getVerbClusterByLessonId('look-for-find')?.id, 'discovery');
  assert.equal(getVerbClusterByLessonId('unknown-lesson'), undefined);
});

test('fromExternalSemanticGraph converts valid graphs, clamps weights, and fails closed', () => {
  const hearing = getVerbClusterById('hearing');
  assert.ok(hearing);
  const exportedGraph = toExternalSemanticGraph(hearing);
  const imported = fromExternalSemanticGraph(exportedGraph, {
    clusterId: 'alephy-hearing-test',
    aspectRatio: '2.35:1',
  });
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.cluster.id, 'alephy-hearing-test');
    assert.equal(imported.cluster.domain, 'auditory');
    assert.equal(imported.cluster.nodes.length, 3);
    assert.equal(imported.cluster.nodes[0].verb, 'hear');
    assert.equal(imported.cluster.nodes[0].directive.optics.aspectRatio, '2.35:1');
  }

  // Out-of-range weights are clamped cleanly to [0, 1]
  const clamped = fromExternalSemanticGraph({
    nodes: [
      {
        id: 'ext-1',
        label: 'peek',
        group: 'visual',
        weights: {
          distance: -0.5,
          duration: 1.8,
          intention: 0.9,
          effort: Number.NaN,
          signalSource: 0.7,
        },
      },
    ],
    edges: [],
  });
  assert.equal(clamped.ok, true);
  if (clamped.ok) {
    assert.equal(clamped.cluster.nodes[0].axes.distance, 0);
    assert.equal(clamped.cluster.nodes[0].axes.duration, 1);
    assert.equal(clamped.cluster.nodes[0].axes.effort, 0);
  }

  // Empty graph fails closed
  assert.equal(fromExternalSemanticGraph({ nodes: [], edges: [] }).ok, false);
});

test('semanticAtlasPresetsStorage validates fail-closed under catenglish_atlas_presets_v1', () => {
  const backing = new Map<string, string>();
  const memoryStorage: AtlasStorageLike = {
    getItem: (k) => backing.get(k) ?? null,
    setItem: (k, v) => {
      backing.set(k, v);
    },
  };

  const sight = getSightCluster();
  const preset = buildScenePreset(sight, { aspectRatio: '2.35:1' });

  // Corrupted JSON returns empty list
  backing.set(ATLAS_PRESETS_STORAGE_KEY, '{not-json');
  assert.deepEqual(loadSavedAtlasPresets(memoryStorage), []);

  // Rejects invalid preset payload
  const badSave = saveAtlasPreset('Bad', { schemaVersion: 99 }, memoryStorage);
  assert.equal(badSave.ok, false);

  // Saves valid preset
  const okSave = saveAtlasPreset('Tight Sight', preset, memoryStorage);
  assert.equal(okSave.ok, true);
  if (okSave.ok) {
    const loaded = loadSavedAtlasPresets(memoryStorage);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].name, 'Tight Sight');
    assert.equal(loaded[0].preset.aspectRatio, '2.35:1');

    // Delete removes cleanly
    const afterDelete = deleteAtlasPreset(okSave.entry.id, memoryStorage);
    assert.equal(afterDelete.length, 0);
    assert.equal(loadSavedAtlasPresets(memoryStorage).length, 0);
  }
});

test('all VERB_CLUSTERS lessonIds (including Wave 2 movement cluster bindings) exist in CURRICULUM_LESSON_SUMMARIES', () => {
  const summaryIds = new Set(CURRICULUM_LESSON_SUMMARIES.map((s) => s.id));
  for (const cluster of VERB_CLUSTERS) {
    assert.ok(cluster.lessonIds.length >= 1, `Cluster ${cluster.id} must bind at least 1 lesson`);
    for (const lessonId of cluster.lessonIds) {
      assert.ok(
        summaryIds.has(lessonId),
        `Cluster ${cluster.id} references unknown lessonId "${lessonId}"`
      );
      assert.equal(
        getVerbClusterByLessonId(lessonId)?.id,
        cluster.id,
        `getVerbClusterByLessonId("${lessonId}") should map back to "${cluster.id}"`
      );
    }
  }

  const movement = getVerbClusterById('movement');
  assert.ok(movement);
  assert.ok(movement.lessonIds.length >= 8, `Expected movement cluster to bind >= 8 lessons, got ${movement.lessonIds.length}`);
  assert.ok(movement.lessonIds.includes('go-come-direction'));
  assert.ok(movement.lessonIds.includes('b2-wonder-vs-wander'));
});

