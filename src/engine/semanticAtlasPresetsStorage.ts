import type { ScenePresetExportV1 } from '../types/semanticAtlas.ts';
import { validateScenePresetJson } from './semanticAtlasEngine.ts';

export const ATLAS_PRESETS_STORAGE_KEY = 'catenglish_atlas_presets_v1';
const MAX_SAVED_ATLAS_PRESETS = 20;

export interface AtlasStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export interface SavedAtlasPreset {
  id: string;
  name: string;
  clusterId: string;
  savedAtIso: string;
  preset: ScenePresetExportV1;
}

interface SavedAtlasEnvelopeV1 {
  version: 1;
  items: SavedAtlasPreset[];
}

export type AtlasStorageErrorCode =
  | 'empty-name'
  | 'serialize-failed'
  | 'invalid-preset'
  | 'storage-unavailable'
  | 'persist-failed';

export type SaveAtlasPresetResult =
  | { ok: true; entry: SavedAtlasPreset; entries: SavedAtlasPreset[] }
  | {
      ok: false;
      errorCode: AtlasStorageErrorCode;
      error: string;
      entries: SavedAtlasPreset[];
    };

function resolveStorage(explicit?: AtlasStorageLike | null): AtlasStorageLike | null {
  if (explicit) return explicit;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Loads saved user presets from `catenglish_atlas_presets_v1` with fail-closed validation.
 * Any malformed envelope or invalid individual preset is safely skipped.
 */
export function loadSavedAtlasPresets(storageArg?: AtlasStorageLike | null): SavedAtlasPreset[] {
  const storage = resolveStorage(storageArg);
  if (!storage) return [];

  let raw: string | null = null;
  try {
    raw = storage.getItem(ATLAS_PRESETS_STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw || raw.trim().length === 0) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!isPlainObject(parsed) || parsed.version !== 1 || !Array.isArray(parsed.items)) {
    return [];
  }

  const valid: SavedAtlasPreset[] = [];
  for (const item of parsed.items) {
    if (!isPlainObject(item)) continue;
    if (
      typeof item.id !== 'string' ||
      item.id.trim().length === 0 ||
      typeof item.name !== 'string' ||
      item.name.trim().length === 0 ||
      typeof item.savedAtIso !== 'string'
    ) {
      continue;
    }
    let presetJson: string;
    try {
      presetJson = JSON.stringify(item.preset);
    } catch {
      continue;
    }
    const validation = validateScenePresetJson(presetJson);
    if (!validation.ok) continue;

    valid.push({
      id: item.id.trim(),
      name: item.name.trim().slice(0, 60),
      clusterId: validation.preset.clusterId,
      savedAtIso: item.savedAtIso,
      preset: validation.preset,
    });
    if (valid.length >= MAX_SAVED_ATLAS_PRESETS) break;
  }

  return valid;
}

function writeSavedAtlasPresets(
  entries: SavedAtlasPreset[],
  storage: AtlasStorageLike
): boolean {
  const envelope: SavedAtlasEnvelopeV1 = {
    version: 1,
    items: entries.slice(0, MAX_SAVED_ATLAS_PRESETS),
  };
  try {
    storage.setItem(ATLAS_PRESETS_STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function saveAtlasPreset(
  name: string,
  presetCandidate: unknown,
  storageArg?: AtlasStorageLike | null
): SaveAtlasPresetResult {
  const current = loadSavedAtlasPresets(storageArg);
  const storage = resolveStorage(storageArg);
  const cleanName = name.trim().slice(0, 60);

  if (!cleanName) {
    return {
      ok: false,
      errorCode: 'empty-name',
      error: 'Preset name must be non-empty.',
      entries: current,
    };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(presetCandidate);
  } catch {
    return {
      ok: false,
      errorCode: 'serialize-failed',
      error: 'Preset could not be serialized.',
      entries: current,
    };
  }

  const validation = validateScenePresetJson(serialized);
  if (!validation.ok) {
    return {
      ok: false,
      errorCode: 'invalid-preset',
      error: validation.error,
      entries: current,
    };
  }

  if (!storage) {
    return {
      ok: false,
      errorCode: 'storage-unavailable',
      error: 'Browser storage is unavailable.',
      entries: current,
    };
  }

  const nowIso = new Date().toISOString();
  const entry: SavedAtlasPreset = {
    id: `atlas-${validation.preset.clusterId}-${Date.now().toString(36)}`,
    name: cleanName,
    clusterId: validation.preset.clusterId,
    savedAtIso: nowIso,
    preset: validation.preset,
  };

  const next = [entry, ...current].slice(0, MAX_SAVED_ATLAS_PRESETS);
  if (!writeSavedAtlasPresets(next, storage)) {
    return {
      ok: false,
      errorCode: 'persist-failed',
      error: 'Failed to persist preset in localStorage.',
      entries: current,
    };
  }

  return { ok: true, entry, entries: next };
}

export function deleteAtlasPreset(
  id: string,
  storageArg?: AtlasStorageLike | null
): SavedAtlasPreset[] {
  const current = loadSavedAtlasPresets(storageArg);
  const storage = resolveStorage(storageArg);
  const next = current.filter((item) => item.id !== id);
  if (storage && next.length !== current.length) {
    writeSavedAtlasPresets(next, storage);
  }
  return next;
}
