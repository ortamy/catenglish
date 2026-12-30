import type { AgeTrack, ArchipelagoIslandId, UserProgress } from '../types/learning.ts';
import type { Vec3Town } from './catTownWorld.ts';
import { isKidsRestrictedTrack } from './dashboardBannerEngine.ts';
import { getArchipelagoIslandSpec } from './meowlandArchipelagoEngine.ts';
import type { UiLocale } from '../i18n/types.ts';

export type MeowlandCompactMenuId = 'brand' | 'explore' | 'learn' | 'social';

export interface MeowlandSocialSafeguardPolicy {
  isKidsSafe: boolean;
  allowFreeTextRoomChat: boolean;
  allowPresetGreetings: boolean;
  allowNpcTalk: boolean;
  allowFriendRoomSharing: boolean;
  badgeLabel: string;
  noticeText: string;
}

export interface MeowlandCompactHudCopy {
  menu: string;
  explore: string;
  learn: string;
  social: string;
  map: string;
  islands: string;
  trinkets: string;
  compass: string;
  quests: string;
  tasks: string;
  coach: string;
  deck: string;
  npcs: string;
  friends: string;
  meow: string;
  bag: string;
  games: string;
  profile: string;
  shop: string;
  settings: string;
  dpad: string;
  minimal: string;
  standard: string;
  sail: string;
  returnPort: string;
  chart: string;
  exit: string;
  safeBadge: string;
  safeNotice: string;
  pierHint: string;
}

const COMPACT_HUD_COPY: Record<'en' | 'ru' | 'es', MeowlandCompactHudCopy> = {
  en: {
    menu: 'Menu',
    explore: 'Explore',
    learn: 'Learn',
    social: 'Social',
    map: 'Map',
    islands: 'Islands',
    trinkets: 'Trinkets',
    compass: 'Compass',
    quests: 'Quests',
    tasks: 'Tasks',
    coach: 'Coach',
    deck: 'Deck',
    npcs: 'NPCs',
    friends: 'Friends',
    meow: 'Meow',
    bag: 'Bag',
    games: 'Games',
    profile: 'Profile',
    shop: 'Shop',
    settings: 'Settings',
    dpad: 'Controls',
    minimal: 'Minimal',
    standard: 'Full',
    sail: 'Sail',
    returnPort: 'Return',
    chart: 'Chart',
    exit: 'Exit',
    safeBadge: 'Safe',
    safeNotice: 'Safe mode is on for kids: chat uses preset English phrases and NPCs stay open.',
    pierHint: 'Harbor transport',
  },
  ru: {
    menu: 'Меню',
    explore: 'Мир',
    learn: 'Учёба',
    social: 'Чат',
    map: 'Карта',
    islands: 'Острова',
    trinkets: 'Находки',
    compass: 'Компас',
    quests: 'Квесты',
    tasks: 'Задания',
    coach: 'Тренер',
    deck: 'Слова',
    npcs: 'Коты',
    friends: 'Друзья',
    meow: 'Мяу',
    bag: 'Сумка',
    games: 'Игры',
    profile: 'Профиль',
    shop: 'Магазин',
    settings: 'Опции',
    dpad: 'Кнопки',
    minimal: 'Чистый',
    standard: 'Полный',
    sail: 'Плыть',
    returnPort: 'Порт',
    chart: 'Курс',
    exit: 'Выход',
    safeBadge: 'Защита',
    safeNotice: 'Детский режим: в чате доступны только готовые английские фразы и общение с NPC.',
    pierHint: 'Пристань',
  },
  es: {
    menu: 'Menú',
    explore: 'Explora',
    learn: 'Aprende',
    social: 'Social',
    map: 'Mapa',
    islands: 'Islas',
    trinkets: 'Objetos',
    compass: 'Brújula',
    quests: 'Misiones',
    tasks: 'Tareas',
    coach: 'Guía',
    deck: 'Mazo',
    npcs: 'NPCs',
    friends: 'Amigos',
    meow: 'Miau',
    bag: 'Bolsa',
    games: 'Juegos',
    profile: 'Perfil',
    shop: 'Tienda',
    settings: 'Ajustes',
    dpad: 'Control',
    minimal: 'Simple',
    standard: 'Todo',
    sail: 'Zarpar',
    returnPort: 'Volver',
    chart: 'Carta',
    exit: 'Salir',
    safeBadge: 'Seguro',
    safeNotice: 'Modo seguro infantil: el chat usa frases en inglés listas y los NPCs siguen abiertos.',
    pierHint: 'Transporte del muelle',
  },
};

export function getMeowlandCompactCopy(locale: UiLocale): MeowlandCompactHudCopy {
  if (locale === 'ru') return COMPACT_HUD_COPY.ru;
  if (locale === 'es') return COMPACT_HUD_COPY.es;
  return COMPACT_HUD_COPY.en;
}

/**
 * Toggles a compact HUD menu popover so at most one menu is open at a time.
 */
export function resolveHudMenuToggle(
  current: MeowlandCompactMenuId | null,
  target: MeowlandCompactMenuId
): MeowlandCompactMenuId | null {
  return current === target ? null : target;
}

/**
 * Resolves age-appropriate Social menu safeguards by reusing the canonical
 * `isKidsRestrictedTrack()` rule.
 */
export function getSocialSafeguardPolicy(
  progress: Pick<UserProgress, 'track' | 'learnerFor'>,
  locale: UiLocale = 'en'
): MeowlandSocialSafeguardPolicy {
  const track: AgeTrack = progress.track ?? 'adults';
  const isKidsSafe = isKidsRestrictedTrack({ track, learnerFor: progress.learnerFor });
  const copy = getMeowlandCompactCopy(locale);

  if (isKidsSafe) {
    return {
      isKidsSafe: true,
      allowFreeTextRoomChat: false,
      allowPresetGreetings: true,
      allowNpcTalk: true,
      allowFriendRoomSharing: true,
      badgeLabel: copy.safeBadge,
      noticeText: copy.safeNotice,
    };
  }

  return {
    isKidsSafe: false,
    allowFreeTextRoomChat: true,
    allowPresetGreetings: true,
    allowNpcTalk: true,
    allowFriendRoomSharing: true,
    badgeLabel: '',
    noticeText: '',
  };
}

export interface NearHarborInput {
  catPos: Vec3Town;
  activeIslandId: ArchipelagoIslandId;
  isVoyaging: boolean;
  seaHudMode: 'docked' | 'explore' | 'autopilot' | 'combat' | 'trade';
}

/**
 * Contextual transport visibility: shows floating ship/anchor controls ONLY
 * when the player is near a pier/harbor dock, near an island landing jetty,
 * or actively aboard / voyaging on the ferry.
 */
export function isNearHarborOrPier(input: NearHarborInput): boolean {
  if (input.isVoyaging || input.seaHudMode !== 'docked') return true;

  const { catPos, activeIslandId } = input;
  if (activeIslandId !== 'lighthouse-port') {
    const island = getArchipelagoIslandSpec(activeIslandId);
    const distToDock = Math.hypot(
      catPos.x - island.boatDockPos.x,
      catPos.z - island.boatDockPos.z
    );
    const onLandingJetty =
      Math.abs(catPos.x - island.center.x) <= 10.5 &&
      catPos.z <= island.pierEndZ + 5.5 &&
      catPos.z >= island.pierStartZ - 3.0;
    return distToDock <= 15.0 || onLandingJetty;
  }

  // Mainland Lighthouse Port + Ocean Pier + Cove ferry jetty
  const hub = getArchipelagoIslandSpec('lighthouse-port');
  const distToHubDock = Math.hypot(
    catPos.x - hub.boatDockPos.x,
    catPos.z - hub.boatDockPos.z
  );
  const onOceanPierApproach =
    catPos.x >= -29.0 && catPos.x <= -10.0 && catPos.z >= 25.0 && catPos.z <= 49.0;
  return distToHubDock <= 16.5 || onOceanPierApproach;
}
