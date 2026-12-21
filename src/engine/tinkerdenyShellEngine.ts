import type { LabPreset } from '../data/catLabCatalog';

export type TinkerdenySubMode = 'lab' | 'arcade' | 'puzzles';
export type TinkerdenyLayoutMode = 'immersion' | 'split';

export type TinkerdenyPropId =
  | 'box'
  | 'fence'
  | 'table'
  | 'stairs'
  | 'tunnel'
  | 'cushion'
  | 'bowl'
  | 'bird'
  | 'chair'
  | 'toy-fish'
  | 'clock'
  | 'word-blocks'
  | 'classroom';

/**
 * Maps interactive 3D diorama props in CatStage to their matching verb/physics presets.
 * Clicking a prop cycles smoothly through its associated actions inside Tinkerdeny.
 */
export const PROP_TO_LAB_PRESETS: Record<TinkerdenyPropId, readonly string[]> = {
  box: ['peek-out', 'jump-into', 'jump-out-of', 'in-box'],
  fence: ['jump-over'],
  table: ['on-table', 'do-task'],
  stairs: ['climb-up', 'climb-down'],
  tunnel: ['through-tunnel'],
  cushion: ['knead-paws', 'calm-down'],
  bowl: ['knock-over', 'hear-sound'],
  bird: ['watch-bird'],
  chair: ['move-past'],
  'toy-fish': ['pounce-spring', 'raise-object', 'find-toy', 'look-for'],
  clock: ['clock-time'],
  'word-blocks': ['make-build'],
  classroom: ['classroom'],
};

export const TINKERDENY_PROP_LABELS: Record<TinkerdenyPropId, string> = {
  box: 'Box',
  fence: 'Fence',
  table: 'Counter',
  stairs: 'Stairs',
  tunnel: 'Tunnel',
  cushion: 'Cushion',
  bowl: 'Bowl',
  bird: 'Bird',
  chair: 'Chair',
  'toy-fish': 'Toy Fish',
  clock: 'Clock',
  'word-blocks': 'Blocks',
  classroom: 'Classroom',
};

export function isTinkerdenyPropId(value: string): value is TinkerdenyPropId {
  return Object.prototype.hasOwnProperty.call(PROP_TO_LAB_PRESETS, value);
}

/**
 * Resolve the next verb preset triggered when clicking an interactive 3D prop.
 */
export function resolveNextPresetForProp(
  propId: string,
  currentPresetId: string,
  presets: readonly LabPreset[]
): LabPreset | null {
  if (!isTinkerdenyPropId(propId)) return null;
  const ids = PROP_TO_LAB_PRESETS[propId];
  if (!ids || ids.length === 0) return null;

  const currentIdx = ids.indexOf(currentPresetId);
  const nextId = ids[(currentIdx + 1) % ids.length];
  return (
    presets.find((p) => p.id === nextId) ??
    presets.find((p) => ids.includes(p.id)) ??
    null
  );
}

/**
 * Resolve the initial/primary prop ID associated with a preset (for subtle HUD badges).
 */
export function resolvePrimaryPropForPreset(presetId: string): TinkerdenyPropId | null {
  for (const [propId, ids] of Object.entries(PROP_TO_LAB_PRESETS)) {
    if (ids.includes(presetId)) {
      return propId as TinkerdenyPropId;
    }
  }
  return null;
}

/**
 * Count how many presets belong to each Tinkerdeny Verb Lab category.
 */
export function countLabPresetsByCategory(presets: readonly LabPreset[]): {
  all: number;
  'action-verbs': number;
  'space-vectors': number;
  perspective: number;
  'senses-mind': number;
} {
  const counts = {
    all: presets.length,
    'action-verbs': 0,
    'space-vectors': 0,
    perspective: 0,
    'senses-mind': 0,
  };
  for (const preset of presets) {
    counts[preset.category] += 1;
  }
  return counts;
}
