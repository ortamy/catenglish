import type { AgeTrack } from '../types/learning';
import type { GameModeId, GameModeSpec } from './gamesCatalog';

/**
 * The 3 core kid-friendly games shown by default on the Kids Home screen
 * and simplified Games Hub: Meowbloxy, Meowland, and Meowchat.
 */
export const KIDS_CORE_GAME_IDS: readonly GameModeId[] = ['alphabet', 'town', 'talk'];

export interface KidsGameDisplayCopy {
  title: string;
  taglineEn: string;
  taglineRu: string;
  taglineEs: string;
}

const KIDS_GAME_COPY: Partial<Record<GameModeId, KidsGameDisplayCopy>> = {
  alphabet: {
    title: 'Meowbloxy',
    taglineEn: 'ABC blocks & first words!',
    taglineRu: 'Кубики ABC и первые слова!',
    taglineEs: '¡Bloques ABC y palabras!',
  },
  town: {
    title: 'Meowland',
    taglineEn: 'Walk & play with the cat!',
    taglineRu: 'Гуляй и играй с котом!',
    taglineEs: '¡Camina y juega con el gato!',
  },
  talk: {
    title: 'Meowchat',
    taglineEn: 'Say hi to the cat!',
    taglineRu: 'Поговори с котом!',
    taglineEs: '¡Saluda al gato!',
  },
};

export function isKidsHubMode(track: AgeTrack): boolean {
  return track === 'kids';
}

export function getKidsGameCopy(
  modeId: GameModeId,
  locale: 'en' | 'ru' | 'es' = 'en'
): { title: string; tagline: string } | null {
  const entry = KIDS_GAME_COPY[modeId];
  if (!entry) return null;
  const tagline =
    locale === 'ru' ? entry.taglineRu : locale === 'es' ? entry.taglineEs : entry.taglineEn;
  return { title: entry.title, tagline };
}

/**
 * Filters and orders the Games Hub list for young learners.
 * When `showAll` is false, returns only Meowbloxy, Meowland, and Meowchat
 * in that exact order.
 */
export function filterGameModesForKids(
  modes: GameModeSpec[],
  showAll: boolean
): GameModeSpec[] {
  if (showAll) return modes;
  const byId = new Map<GameModeId, GameModeSpec>();
  for (const mode of modes) {
    byId.set(mode.id, mode);
  }
  const result: GameModeSpec[] = [];
  for (const id of KIDS_CORE_GAME_IDS) {
    const found = byId.get(id);
    if (found) result.push(found);
  }
  return result.length > 0 ? result : modes;
}
