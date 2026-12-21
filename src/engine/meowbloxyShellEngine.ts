import type { SceneSpec } from '../types/learning.ts';

export type MeowbloxySubMode = 'explore' | 'spell' | 'hunt';
export type MeowbloxyLayoutMode = 'immersion' | 'split';

export const MEOWBLOXY_DEFAULT_SCENE: SceneSpec = {
  sceneId: 'word-blocks',
  action: 'inspectClues',
  mood: 'happy',
  accessibleText: 'Bright 3D alphabet cubes scattered around the vinyl cat in the playroom.',
  caption: 'Tap any 3D letter cube to play!',
};

/**
 * Computes the next Sound Hunt streak value after a cube pick attempt.
 */
export function stepHuntStreak(currentStreak: number, accepted: boolean): number {
  if (!accepted) return 0;
  return Math.max(0, Math.floor(currentStreak)) + 1;
}

/**
 * Resolves the next layout mode when toggling between fullscreen playroom and Split view.
 */
export function toggleMeowbloxyLayoutMode(
  current: MeowbloxyLayoutMode
): MeowbloxyLayoutMode {
  return current === 'immersion' ? 'split' : 'immersion';
}

/**
 * Formats the compact top-bar progress counter for Meowbloxy.
 */
export function formatMeowbloxyProgressBadge(
  learnedLettersCount: number,
  totalLetters: number,
  spelledWordsCount: number,
  totalWords: number
): string {
  const safeLetters = Math.max(0, learnedLettersCount);
  const safeWords = Math.max(0, spelledWordsCount);
  return `${safeLetters}/${totalLetters} · ${safeWords}/${totalWords}`;
}
