import type { GameModeId } from '../engine/gamesCatalog';

export interface GameTeaserClip {
  id: string;
  label: Readonly<Record<'en' | 'ru' | 'es', string>>;
  poster: string;
  webm: string;
  mp4: string;
}

export function nextTeaserIndex(index: number, direction: -1 | 1, count: number): number {
  return count > 0 ? ((index + direction) % count + count) % count : 0;
}

function meowlandClip(id: string, label: GameTeaserClip['label']): GameTeaserClip {
  const prefix = '/assets/game-teasers/meowland-' + id;
  return { id, label, poster: prefix + '.webp', webm: prefix + '.webm', mp4: prefix + '.mp4' };
}

/** Register only clips captured from the existing shipped game; other modes
 * keep their current media until they have real recordings of their own. */
export const GAME_TEASERS: Partial<Record<GameModeId, readonly GameTeaserClip[]>> = {
  town: [
    meowlandClip('city', { en: 'Explore Fountain Plaza', ru: 'Исследуй городскую площадь', es: 'Explora la plaza' }),
    meowlandClip('sail', { en: 'Sail through the harbor', ru: 'Отправляйся в плавание', es: 'Navega por el puerto' }),
    meowlandClip('island', { en: 'Discover Lantern Village', ru: 'Открой деревню фонарей', es: 'Descubre la aldea de faroles' }),
    meowlandClip('quest', { en: 'Solve an English challenge', ru: 'Реши задание на английском', es: 'Resuelve un reto de inglés' }),
  ],
};
