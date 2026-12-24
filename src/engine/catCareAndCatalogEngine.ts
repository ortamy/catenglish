import type {
  CatCareState,
  CatDecorId,
  CatEmoteId,
  CatItemRarity,
  CatItemSource,
  CatStateId,
  CatToyId,
  CatWishId,
  ShopUnlockCondition,
  UserProgress,
} from '../types/learning.ts';
import type {
  MeowlandItemId,
  MeowlandLocalInventoryState,
  MeowlandPlaceableId,
} from './meowlandInventoryEngine.ts';
import { awardActivityProgress, getTodayIso } from './progressEngine.ts';
import {
  claimUnlockedRewardIdempotent,
  evaluateShopUnlock,
  formatShopUnlockReason,
} from './shopUnlockEngine.ts';
import {
  resolveRoomComfortTier,
  type RoomComfortTierResolution,
  WAVE2_DECOR_CATALOG,
  WAVE2_EMOTE_CATALOG,
  WAVE2_STATE_CATALOG,
  WAVE2_TOY_CATALOG,
  WAVE2_WISH_CATALOG,
} from './shopWave2CareCatalog.ts';

export { ROOM_COMFORT_TIERS, resolveRoomComfortTier } from './shopWave2CareCatalog.ts';
export type { RoomComfortTierResolution, RoomComfortTierSpec } from './shopWave2CareCatalog.ts';

export type CatNeedKind = 'eat' | 'drink' | 'sleep';

export type EmoteStageReaction =
  | 'happy'
  | 'celebrate'
  | 'investigate'
  | 'tryon'
  | 'stretch'
  | 'dance'
  | 'sleepy';

export interface CatToySpec {
  id: CatToyId;
  name: string;
  ruName: string;
  esName: string;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: ShopUnlockCondition;
  price: number;
  accentHex: string;
  emoji: string;
  description: string;
  ruDescription: string;
  esDescription: string;
  meowlandItemId?: MeowlandItemId;
  englishCue: string;
  stageReaction: EmoteStageReaction;
}

export interface CatEmoteSpec {
  id: CatEmoteId;
  name: string;
  ruName: string;
  esName: string;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: ShopUnlockCondition;
  price: number;
  accentHex: string;
  emoji: string;
  starter?: boolean;
  description: string;
  ruDescription: string;
  esDescription: string;
  stageReaction: EmoteStageReaction;
  englishCue: string;
}

export interface CatDecorSpec {
  id: CatDecorId;
  name: string;
  ruName: string;
  esName: string;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: ShopUnlockCondition;
  price: number;
  accentHex: string;
  emoji: string;
  comfortBonus: number;
  description: string;
  ruDescription: string;
  esDescription: string;
  meowlandPlaceableId?: MeowlandPlaceableId;
}

export interface CatWishSpec {
  id: CatWishId;
  name: string;
  ruName: string;
  esName: string;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: ShopUnlockCondition;
  price: number;
  accentHex: string;
  emoji: string;
  needKind?: CatNeedKind;
  opensLostToyStory?: boolean;
  description: string;
  ruDescription: string;
  esDescription: string;
  englishCue: string;
  stageReaction: EmoteStageReaction;
}

export interface CatStateSpec {
  id: CatStateId;
  name: string;
  ruName: string;
  esName: string;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: ShopUnlockCondition;
  price: number;
  accentHex: string;
  emoji: string;
  starter?: boolean;
  description: string;
  ruDescription: string;
  esDescription: string;
  englishCue: string;
  stageReaction: EmoteStageReaction;
}

export interface LostToyMicroStory {
  id: string;
  title: string;
  featuredToyId: CatToyId;
  roomSpot: string;
  storyText: string;
  question: string;
  options: [string, string, string];
  correctIndex: number;
  resolutionText: string;
  vocabFocus: string;
}

export const STARTER_EMOTE_ID: CatEmoteId = 'purr-happy';
export const STARTER_STATE_ID: CatStateId = 'state-warm-welcome';
export const MAX_LOST_TOY_STORIES_PER_DAY = 3;
export const LOST_TOY_STORY_REWARD_XP = 10;
export const LOST_TOY_STORY_REWARD_COINS = 10;
export const CARE_COMFORT_BASE = 55;

export const CARE_ACTION_COOLDOWNS_MS: Record<CatNeedKind, number> = {
  eat: 8 * 60_000,
  drink: 6 * 60_000,
  sleep: 12 * 60_000,
};

export const CAT_TOY_CATALOG: readonly CatToySpec[] = [
  {
    id: 'soft-brush',
    name: 'Soft Grooming Brush',
    ruName: 'Мягкая щётка',
    esName: 'Cepillo Suave',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#10B981',
    emoji: '🪮',
    description: 'Mint wooden bristle brush for gentle studio grooming. Syncs directly with your Meowland bag.',
    ruDescription: 'Мягкая мятная щётка для ухода за шёрсткой. Синхронизируется с сумкой Meowland.',
    esDescription: 'Cepillo suave de menta para acicalar a tu gato. Se sincroniza con tu mochila de Meowland.',
    meowlandItemId: 'soft-brush',
    englishCue: 'Brush my fur gently beside the cushion.',
    stageReaction: 'happy',
  },
  {
    id: 'fish-treat',
    name: 'Crispy Salmon Treat',
    ruName: 'Лососёвое лакомство',
    esName: 'Bocado de Salmón',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#F97316',
    emoji: '🐟',
    description: 'Crunchy coral salmon snack that perks up ears right away. Syncs with Meowland.',
    ruDescription: 'Хрустящее лососёвое лакомство, от которого ушки сразу навостряются. Работает и в Meowland.',
    esDescription: 'Bocadito crujiente de salmón que anima a tu gato al instante. Sincronizado con Meowland.',
    meowlandItemId: 'fish-treat',
    englishCue: 'Toss a crunchy salmon treat into the bowl.',
    stageReaction: 'celebrate',
  },
  {
    id: 'yarn-ball',
    name: 'Mint Yarn Ball',
    ruName: 'Мятный клубок пряжи',
    esName: 'Ovillo Menta',
    rarity: 'uncommon',
    source: 'shop',
    price: 20,
    accentHex: '#EC4899',
    emoji: '🧶',
    description: 'Bouncy pastel yarn skein for playful paw batting in the studio and across Meowland.',
    ruDescription: 'Прыгучий клубок пастельной пряжи для весёлых игр дома и в Meowland.',
    esDescription: 'Ovillo de lana pastel para jugar en el estudio y en Meowland.',
    meowlandItemId: 'yarn-ball',
    englishCue: 'Roll the mint yarn ball across the rug.',
    stageReaction: 'dance',
  },
  {
    id: 'espresso-cup',
    name: 'Oat Cortado Cup',
    ruName: 'Чашка овсяного кортадо',
    esName: 'Cortado de Avena',
    rarity: 'uncommon',
    source: 'shop',
    price: 20,
    accentHex: '#D97706',
    emoji: '☕',
    description: 'Warm ceramic café cup for Meowland Harbor & Town Square interactions. Syncs with your bag.',
    ruDescription: 'Тёплая керамическая чашка кортадо для встреч на площади и у пирса Meowland.',
    esDescription: 'Taza cálida de cortado para encuentros en la plaza de Meowland. Sincronizada con tu mochila.',
    meowlandItemId: 'espresso-cup',
    englishCue: 'Serve a warm oat cortado beside the café counter.',
    stageReaction: 'happy',
  },
  {
    id: 'feather-wand',
    name: 'Sky Feather Wand',
    ruName: 'Удочка с пёрышком',
    esName: 'Varita de Plumas',
    rarity: 'uncommon',
    source: 'shop',
    price: 25,
    accentHex: '#38BDF8',
    emoji: '🪶',
    description: 'Springy birch teaser wand with fluttering sky-blue feathers for quick pounce reflexes.',
    ruDescription: 'Упругая палочка-дразнилка с нежно-голубыми пёрышками для быстрых прыжков.',
    esDescription: 'Varita con plumas celestes para entrenar reflejos y saltos suaves.',
    englishCue: 'Leap toward the fluttering feather wand!',
    stageReaction: 'investigate',
  },
  {
    id: 'magnifier',
    name: 'Brass Detective Loupe',
    ruName: 'Латунная лупа сыщика',
    esName: 'Lupa de Latón',
    rarity: 'rare',
    source: 'shop',
    price: 25,
    accentHex: '#8B5CF6',
    emoji: '🔍',
    description: 'Polished brass pocket magnifier for inspecting Meowland clues and word suffixes.',
    ruDescription: 'Полированная латунная лупа для расследования подсказок и суффиксов в Meowland.',
    esDescription: 'Lupa de latón pulido para investigar pistas y sufijos en Meowland.',
    meowlandItemId: 'magnifier',
    englishCue: 'Inspect the subtle word clues through the brass lens!',
    stageReaction: 'investigate',
  },
  {
    id: 'snapshot-camera',
    name: 'Retro Pocket Camera',
    ruName: 'Ретро-камера',
    esName: 'Cámara Retro',
    rarity: 'rare',
    source: 'shop',
    price: 30,
    accentHex: '#3B82F6',
    emoji: '📷',
    description: 'Compact studio viewfinder for posing and snapshots. Shared cleanly with Meowland.',
    ruDescription: 'Компактная ретро-камера для фотосессий и портретов. Открывается и в Meowland.',
    esDescription: 'Cámara retro compacta para poses y fotos. Se desbloquea también en Meowland.',
    meowlandItemId: 'snapshot-camera',
    englishCue: 'Strike a pose right in front of the lens!',
    stageReaction: 'tryon',
  },
  {
    id: 'ribbon-gift',
    name: 'Mint Ribbon Parcel',
    ruName: 'Коробка с мятным бантом',
    esName: 'Regalo con Lazo',
    rarity: 'mythic',
    source: 'shop',
    price: 35,
    accentHex: '#059669',
    emoji: '🎁',
    description: 'Tied keepsake gift box for celebratory spins and Meowland gift exchanges.',
    ruDescription: 'Праздничная коробка с мятным бантом для поздравлений и подарков друзьям в Meowland.',
    esDescription: 'Caja de regalo con lazo menta para celebraciones e intercambios en Meowland.',
    meowlandItemId: 'ribbon-gift',
    englishCue: 'Present a surprise gift parcel beside the lamp.',
    stageReaction: 'celebrate',
  },
  ...WAVE2_TOY_CATALOG,
];

export const CAT_EMOTE_CATALOG: readonly CatEmoteSpec[] = [
  {
    id: 'purr-happy',
    name: 'Warm Purr & Nod',
    ruName: 'Тёплое мурлыканье',
    esName: 'Ronroneo Cálido',
    rarity: 'common',
    source: 'starter',
    price: 0,
    starter: true,
    accentHex: '#10B981',
    emoji: '😊',
    description: 'Cozy ear-perk and joyful bounce — always unlocked as your starter greeting.',
    ruDescription: 'Уютное мурлыканье и радостный кивок — стартовая эмоция, доступная всегда.',
    esDescription: 'Ronroneo cálido y gesto alegre: emoción inicial siempre desbloqueada.',
    stageReaction: 'happy',
    englishCue: 'Feeling cheerful and ready to learn!',
  },
  {
    id: 'celebrate-spin',
    name: 'Victory Hop & Spin',
    ruName: 'Победный прыжок',
    esName: 'Salto de Victoria',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#F59E0B',
    emoji: '🎉',
    description: 'Cheerful double-hop and 360° celebratory twirl with both paws raised.',
    ruDescription: 'Радостный двойной прыжок с разворотом на 360° и поднятыми лапками.',
    esDescription: 'Doble salto alegre y giro de 360° con las patitas arriba.',
    stageReaction: 'celebrate',
    englishCue: 'Hooray! Another mystery solved!',
  },
  {
    id: 'curious-tilt',
    name: 'Detective Head Tilt',
    ruName: 'Любопытный наклон',
    esName: 'Inclinación Curiosa',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#0EA5E9',
    emoji: '🧐',
    description: 'Inquisitive lean and double head-tilt for inspecting hidden vocabulary clues.',
    ruDescription: 'Любопытный наклон головы для внимательного изучения скрытых подсказок.',
    esDescription: 'Inclinación curiosa de cabeza para investigar pistas escondidas.',
    stageReaction: 'investigate',
    englishCue: 'Hmm, let us examine this clue closely.',
  },
  {
    id: 'pounce-play',
    name: 'Runway Pose Twirl',
    ruName: 'Подиумный поворот',
    esName: 'Giro de Pasarela',
    rarity: 'uncommon',
    source: 'shop',
    price: 20,
    accentHex: '#EC4899',
    emoji: '✨',
    description: 'Smooth studio turn-around to admire outfits, hats, and backwear from every angle.',
    ruDescription: 'Плавный подиумный поворот, чтобы показать наряд, шляпу и рюкзак со всех сторон.',
    esDescription: 'Giro elegante de pasarela para lucir tu conjunto desde todos los ángulos.',
    stageReaction: 'tryon',
    englishCue: 'Check out this outfit from every angle!',
  },
  {
    id: 'zen-stretch',
    name: 'Sunny Yoga Stretch',
    ruName: 'Солнечная потягушка',
    esName: 'Estiramiento Solar',
    rarity: 'uncommon',
    source: 'shop',
    price: 25,
    accentHex: '#34D399',
    emoji: '🧘',
    description: 'Slow cozy morning stretch with relaxed tail sway for calm study breaks.',
    ruDescription: 'Спокойная утренняя потягушка с мягким движением хвоста для отдыха между уроками.',
    esDescription: 'Estiramiento relajado con balanceo suave de cola para descansar un momento.',
    stageReaction: 'stretch',
    englishCue: 'Take a deep breath and stretch between lessons.',
  },
  {
    id: 'starry-dance',
    name: 'Starlight Rhythm Dance',
    ruName: 'Звёздный танец',
    esName: 'Baile Estelar',
    rarity: 'rare',
    source: 'shop',
    price: 35,
    accentHex: '#6366F1',
    emoji: '🪩',
    description: 'Playful side-to-side paw groove with upbeat ear bobs and tail swing.',
    ruDescription: 'Весёлый ритмичный танец лапками с игривым покачиванием ушек и хвоста.',
    esDescription: 'Baile alegre de patitas con ritmo y movimiento de orejas.',
    stageReaction: 'dance',
    englishCue: 'Dance along to celebrate a bright streak!',
  },
  ...WAVE2_EMOTE_CATALOG,
];

export const CAT_DECOR_CATALOG: readonly CatDecorSpec[] = [
  {
    id: 'picnic-blanket',
    name: 'Picnic Blanket',
    ruName: 'Плед для пикника',
    esName: 'Manta de Picnic',
    rarity: 'common',
    source: 'shop',
    price: 20,
    accentHex: '#10B981',
    emoji: '🧺',
    comfortBonus: 6,
    description: 'Soft gingham studio rug (+6 comfort). Also unlocks your Meowland Picnic Blanket.',
    ruDescription: 'Мягкий плед в клетку (+6 к уюту). Открывает плед для пикника в Meowland.',
    esDescription: 'Manta suave de picnic (+6 confort). También se desbloquea en Meowland.',
    meowlandPlaceableId: 'picnic-blanket',
  },
  {
    id: 'cozy-cushion',
    name: 'Velvet Cushion',
    ruName: 'Бархатная подушка',
    esName: 'Cojín de Terciopelo',
    rarity: 'uncommon',
    source: 'shop',
    price: 25,
    accentHex: '#F59E0B',
    emoji: '🛋️',
    comfortBonus: 8,
    description: 'Plush tufted nap cushion (+8 comfort). Syncs directly with Meowland placeables.',
    ruDescription: 'Пушистая бархатная подушка для отдыха (+8 к уюту). Синхронизируется с Meowland.',
    esDescription: 'Cojín de terciopelo mullido (+8 confort). Sincronizado con Meowland.',
    meowlandPlaceableId: 'cozy-cushion',
  },
  {
    id: 'message-sign',
    name: 'Chalkboard Sign',
    ruName: 'Меловая табличка',
    esName: 'Pizarra de Madera',
    rarity: 'uncommon',
    source: 'shop',
    price: 25,
    accentHex: '#0EA5E9',
    emoji: '🪧',
    comfortBonus: 6,
    description: 'Warm oak studio motto board (+6 comfort). Unlocks Chalkboard Sign in Meowland.',
    ruDescription: 'Уютная доска заметок (+6 к уюту). Открывает деревянную табличку в Meowland.',
    esDescription: 'Pizarra de madera acogedora (+6 confort). Desbloquea el cartel en Meowland.',
    meowlandPlaceableId: 'message-sign',
  },
  {
    id: 'paper-lantern',
    name: 'Paper Lantern',
    ruName: 'Бумажный фонарик',
    esName: 'Farolillo de Papel',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    accentHex: '#EF4444',
    emoji: '🏮',
    comfortBonus: 9,
    description: 'Warm glowing amber lantern (+9 comfort). Syncs directly with Meowland harbor props.',
    ruDescription: 'Тёплый бумажный фонарик (+9 к уюту). Синхронизируется с фонариком в Meowland.',
    esDescription: 'Farolillo cálido de papel (+9 confort). Se sincroniza con Meowland.',
    meowlandPlaceableId: 'paper-lantern',
  },
  {
    id: 'mini-boombox',
    name: 'Mini Boombox',
    ruName: 'Мини-бумбокс',
    esName: 'Mini Boombox',
    rarity: 'rare',
    source: 'shop',
    price: 40,
    accentHex: '#6366F1',
    emoji: '📻',
    comfortBonus: 10,
    description: 'Lo-fi mint boombox (+10 comfort). Also placeable around Meowland districts.',
    ruDescription: 'Уютный мини-бумбокс (+10 к уюту). Можно расставлять в районах Meowland.',
    esDescription: 'Mini boombox lo-fi (+10 confort). También colocable en Meowland.',
    meowlandPlaceableId: 'mini-boombox',
  },
  {
    id: 'warm-cat-tree',
    name: 'Oak Cat Tower',
    ruName: 'Дубовый домик-когтеточка',
    esName: 'Torre de Roble',
    rarity: 'mythic',
    source: 'shop',
    price: 45,
    accentHex: '#D97706',
    emoji: '🪵',
    comfortBonus: 14,
    description: 'Cozy two-tier oak climbing tower with sisal post (+14 comfort) in the 3D studio.',
    ruDescription: 'Двухъярусная дубовая башня-когтеточка (+14 к уюту) прямо в 3D-студии.',
    esDescription: 'Torre de roble de dos niveles para gatos (+14 confort) en el estudio 3D.',
  },
  ...WAVE2_DECOR_CATALOG,
];

export const CAT_WISH_CATALOG: readonly CatWishSpec[] = [
  {
    id: 'cozy-feast-wish',
    name: 'Golden Salmon Feast Wish',
    ruName: 'Желание лососёвого ужина',
    esName: 'Deseo de Salmón Dorado',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#F97316',
    emoji: '🍽️',
    needKind: 'eat',
    description: 'Unlock a golden feast wish to treat your cat with salmon snacks (+2 XP & happy purr).',
    ruDescription: 'Откройте желание вкусного лососёвого ужина для котика (+2 XP и довольное мурлыканье).',
    esDescription: 'Desbloquea un deseo festivo de salmón dorado para tu gato (+2 XP y ronroneo feliz).',
    englishCue: 'Make a feast wish for a fresh salmon dinner!',
    stageReaction: 'happy',
  },
  {
    id: 'crystal-spring-wish',
    name: 'Sparkling Spring Bowl Wish',
    ruName: 'Желание родниковой воды',
    esName: 'Deseo de Agua Cristalina',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#0EA5E9',
    emoji: '💧',
    needKind: 'drink',
    description: 'Summon cool crystal spring water beside your cat for a refreshing break (+2 XP).',
    ruDescription: 'Поставьте рядом с котиком миску прохладной родниковой воды для свежести (+2 XP).',
    esDescription: 'Invoca un cuenco de agua fresca cristalina para refrescar a tu gato (+2 XP).',
    englishCue: 'Pour shimmering cool water into the porcelain bowl.',
    stageReaction: 'happy',
  },
  {
    id: 'moonlit-nap-wish',
    name: 'Cloud Nine Nap Wish',
    ruName: 'Желание лунного сна',
    esName: 'Deseo de Siesta Lunar',
    rarity: 'uncommon',
    source: 'shop',
    price: 20,
    accentHex: '#8B5CF6',
    emoji: '🌙',
    needKind: 'sleep',
    description: 'Grant a peaceful moonlit power-nap wish with drowsy blinks and room comfort (+2 XP).',
    ruDescription: 'Подарите котику спокойный лунный сон с уютной подушкой (+2 XP).',
    esDescription: 'Concede una siesta lunar tranquila con parpadeos suaves (+2 XP).',
    englishCue: 'Curl up beneath the crescent moon for a quiet nap.',
    stageReaction: 'sleepy',
  },
  {
    id: 'lost-toy-detective-wish',
    name: 'Lost-Toy Mystery Wish',
    ruName: 'Загадка пропавшей игрушки',
    esName: 'Deseo del Juguete Perdido',
    rarity: 'rare',
    source: 'shop',
    price: 25,
    accentHex: '#10B981',
    emoji: '🔍',
    opensLostToyStory: true,
    description: 'Unlock interactive "What Happened?" English lost-toy mysteries (+10 XP & +10 Coins, 3/day).',
    ruDescription: 'Откройте интерактивные английские мини-истории о пропавших игрушках (+10 XP и +10 монет, до 3/день).',
    esDescription: 'Desbloquea mini-historias en inglés de juguetes perdidos (+10 XP y +10 monedas, 3/día).',
    englishCue: 'Follow the English clues to find the missing toy!',
    stageReaction: 'investigate',
  },
  ...WAVE2_WISH_CATALOG,
];

export const CAT_STATE_CATALOG: readonly CatStateSpec[] = [
  {
    id: 'state-warm-welcome',
    name: 'Bright Studio Mood',
    ruName: 'Бодрое настроение',
    esName: 'Ánimo Radiante',
    rarity: 'common',
    source: 'starter',
    price: 0,
    starter: true,
    accentHex: '#10B981',
    emoji: '☀️',
    description: 'Alert, cheerful studio posture ready to greet you at any moment.',
    ruDescription: 'Бодрое и приветливое настроение котика в 3D-студии — открыто сразу.',
    esDescription: 'Postura alegre y atenta lista para saludarte en cualquier momento.',
    englishCue: 'Bright-eyed and ready for today’s English words!',
    stageReaction: 'happy',
  },
  {
    id: 'state-scholarly-focus',
    name: 'Scholarly Focus State',
    ruName: 'Режим исследователя',
    esName: 'Enfoque Estudioso',
    rarity: 'common',
    source: 'shop',
    price: 15,
    accentHex: '#0284C7',
    emoji: '📖',
    description: 'Thoughtful detective concentration pose for puzzling through new grammar clues.',
    ruDescription: 'Сосредоточенный исследовательский настрой для разбора сложных подсказок.',
    esDescription: 'Estado de concentración estudiosa para resolver pistas de gramática.',
    englishCue: 'Focused carefully on every subtle clue.',
    stageReaction: 'investigate',
  },
  {
    id: 'state-sunny-stretch',
    name: 'Sunny Stretch State',
    ruName: 'Солнечный отдых',
    esName: 'Estiramiento bajo el Sol',
    rarity: 'uncommon',
    source: 'shop',
    price: 20,
    accentHex: '#34D399',
    emoji: '🌿',
    description: 'Relaxed sunbeam posture with graceful stretches between practice rounds.',
    ruDescription: 'Расслабленное состояние на солнечной полянке с плавными потягушками.',
    esDescription: 'Estado relajado bajo el sol con estiramientos suaves entre lecciones.',
    englishCue: 'Basking calmly in a warm afternoon sunbeam.',
    stageReaction: 'stretch',
  },
  {
    id: 'state-confetti-joy',
    name: 'Confetti Victory State',
    ruName: 'Праздничный настрой',
    esName: 'Alegría de Victoria',
    rarity: 'uncommon',
    source: 'shop',
    price: 25,
    accentHex: '#F59E0B',
    emoji: '🎊',
    description: 'High-spirit celebration state brimming with upbeat hops and tail curls.',
    ruDescription: 'Праздничное настроение победителя с весёлыми прыжками и энергией.',
    esDescription: 'Estado festivo lleno de saltos alegres y energía de victoria.',
    englishCue: 'Celebrating every milestone with joyful energy!',
    stageReaction: 'celebrate',
  },
  {
    id: 'state-purring-serenity',
    name: 'Moonlit Serenity State',
    ruName: 'Лунное спокойствие',
    esName: 'Serenidad Lunar',
    rarity: 'rare',
    source: 'shop',
    price: 30,
    accentHex: '#6366F1',
    emoji: '✨',
    description: 'Quiet evening calm with slow rhythmic blinks and gentle studio aura.',
    ruDescription: 'Уютное вечернее спокойствие с мягким сиянием и плавным ритмом.',
    esDescription: 'Calma nocturna serena con parpadeos lentos y ambiente acogedor.',
    englishCue: 'Drifting into calm, cozy evening serenity.',
    stageReaction: 'sleepy',
  },
  ...WAVE2_STATE_CATALOG,
];

export const LOST_TOY_MICRO_STORIES: readonly LostToyMicroStory[] = [
  {
    id: 'story-yarn-cushion',
    title: 'Where Did the Yarn Roll?',
    featuredToyId: 'yarn-ball',
    roomSpot: 'Velvet Cushion',
    storyText:
      'Your cat batted the mint yarn ball across the room. Now only a curly pink thread peeks out from underneath the soft Velvet Cushion!',
    question: 'Where is the missing yarn ball hiding?',
    options: [
      'Under the velvet cushion',
      'On top of the bookshelf',
      'Outside in the rain',
    ],
    correctIndex: 0,
    resolutionText: 'Found it! Pulling the yarn out from under the cushion made your cat purr.',
    vocabFocus: 'under · cushion · peek',
  },
  {
    id: 'story-brush-lantern',
    title: 'The Grooming Brush Mystery',
    featuredToyId: 'soft-brush',
    roomSpot: 'Paper Lantern',
    storyText:
      'Morning light warmed the studio. Your cat remembers brushing right beside the glowing amber Paper Lantern before taking a nap.',
    question: 'Which preposition best completes: "The brush is resting ___ the glowing lantern"?',
    options: ['beside', 'between', 'through'],
    correctIndex: 0,
    resolutionText: 'Right beside the warm lantern! The wooden bristles are dry and ready.',
    vocabFocus: 'beside · glowing · rest',
  },
  {
    id: 'story-camera-boombox',
    title: 'Footprints Behind the Music',
    featuredToyId: 'snapshot-camera',
    roomSpot: 'Mini Boombox',
    storyText:
      'A tiny lens cap sits next to the lo-fi speaker. You hear a soft click coming from just behind the Mini Boombox.',
    question: 'What did your cat accidentally hide behind the Mini Boombox?',
    options: ['The retro camera', 'A ceramic teacup', 'A woolly mitten'],
    correctIndex: 0,
    resolutionText: 'Click! You rescued the pocket camera from behind the speaker.',
    vocabFocus: 'behind · lens · rescue',
  },
  {
    id: 'story-treat-bowl',
    title: 'The Empty Salmon Clue',
    featuredToyId: 'fish-treat',
    roomSpot: 'Blanket Corner',
    storyText:
      'Someone left crispy salmon crumbs in a neat trail from the kitchen mat across the Picnic Blanket.',
    question: 'What does "a neat trail of crumbs" mean in this story?',
    options: [
      'A clear line of tiny food pieces',
      'A loud thunderstorm outside',
      'A locked wooden suitcase',
    ],
    correctIndex: 0,
    resolutionText: 'Aha! Following the crumbs led straight to the last salmon treat.',
    vocabFocus: 'trail · crumbs · follow',
  },
  {
    id: 'story-feather-tower',
    title: 'High Up on the Oak Tower',
    featuredToyId: 'feather-wand',
    roomSpot: 'Oak Cat Tower',
    storyText:
      'After an energetic pounce session, the sky-blue feather wand ended up perched on the top shelf of the Oak Cat Tower.',
    question: 'Which word describes the feather wand sitting high up safely?',
    options: ['perched', 'buried', 'melted'],
    correctIndex: 0,
    resolutionText: 'Nice catch! Your cat reached up and gently nudged the feather wand down.',
    vocabFocus: 'perched · energetic · shelf',
  },
  {
    id: 'story-gift-sign',
    title: 'A Note on the Chalkboard',
    featuredToyId: 'ribbon-gift',
    roomSpot: 'Chalkboard Sign',
    storyText:
      'A neatly tied Mint Ribbon Parcel was tucked right in front of the Chalkboard Sign with a tiny paw print on the tag.',
    question: 'If the gift is "tucked in front of" the sign, where should you look first?',
    options: [
      'Directly ahead of the chalkboard',
      'Deep inside a basement drawer',
      'Behind the garden fence',
    ],
    correctIndex: 0,
    resolutionText: 'Spot on! Tucked right in front of the board with a cheerful mint bow.',
    vocabFocus: 'tucked · in front of · tag',
  },
  {
    id: 'story-sleepy-nap',
    title: 'The Quiet Afternoon Yawn',
    featuredToyId: 'yarn-ball',
    roomSpot: 'Warm Rug',
    storyText:
      'Because your cat chased yarn for ten straight minutes, its eyelids grew heavy and it curled into a cozy ball on the rug.',
    question: 'Why did the cat curl up on the rug?',
    options: [
      'It felt sleepy after energetic play',
      'It wanted to climb a pine tree',
      'It heard a loud brass trumpet',
    ],
    correctIndex: 0,
    resolutionText: 'A peaceful cat nap restores energy before your next English round!',
    vocabFocus: 'energetic · drowsy · curl up',
  },
  {
    id: 'story-water-sparkle',
    title: 'Fresh Water Reflection',
    featuredToyId: 'snapshot-camera',
    roomSpot: 'Porcelain Bowl',
    storyText:
      'Cool water rippled in the porcelain bowl as your cat leaned close to inspect its own whiskers in the reflection.',
    question: 'What did your cat notice on the surface of the water bowl?',
    options: [
      'Its own reflection and ripples',
      'A pile of heavy snow',
      'A stack of history books',
    ],
    correctIndex: 0,
    resolutionText: 'Refreshingly cool! Your cat gave a grateful chirp after sipping.',
    vocabFocus: 'ripple · reflection · sip',
  },
];

const VALID_TOY_IDS = new Set<string>(CAT_TOY_CATALOG.map((item) => item.id));
const VALID_EMOTE_IDS = new Set<string>(CAT_EMOTE_CATALOG.map((item) => item.id));
const VALID_DECOR_IDS = new Set<string>(CAT_DECOR_CATALOG.map((item) => item.id));
const VALID_WISH_IDS = new Set<string>(CAT_WISH_CATALOG.map((item) => item.id));
const VALID_STATE_IDS = new Set<string>(CAT_STATE_CATALOG.map((item) => item.id));
const VALID_STORY_IDS = new Set<string>(LOST_TOY_MICRO_STORIES.map((story) => story.id));

export function isValidCatToyId(id: unknown): id is CatToyId {
  return typeof id === 'string' && VALID_TOY_IDS.has(id);
}

export function isValidCatEmoteId(id: unknown): id is CatEmoteId {
  return typeof id === 'string' && VALID_EMOTE_IDS.has(id);
}

export function isValidCatDecorId(id: unknown): id is CatDecorId {
  return typeof id === 'string' && VALID_DECOR_IDS.has(id);
}

export function isValidCatWishId(id: unknown): id is CatWishId {
  return typeof id === 'string' && VALID_WISH_IDS.has(id);
}

export function isValidCatStateId(id: unknown): id is CatStateId {
  return typeof id === 'string' && VALID_STATE_IDS.has(id);
}

export function createInitialCatCareState(): CatCareState {
  return {
    lastFedAtMs: null,
    lastWateredAtMs: null,
    lastSleptAtMs: null,
    storyDateIso: null,
    storiesSolvedToday: 0,
    solvedStoryIds: [],
    activeStoryId: LOST_TOY_MICRO_STORIES[0].id,
    totalCareActions: 0,
  };
}

export function sanitizeCatCareState(
  raw: Partial<CatCareState> | null | undefined,
  todayIso = getTodayIso()
): CatCareState {
  const base = createInitialCatCareState();
  if (!raw || typeof raw !== 'object') return base;

  const sanitizeTs = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null;

  const storyDateIso =
    typeof raw.storyDateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.storyDateIso)
      ? raw.storyDateIso
      : null;
  const sameDay = storyDateIso === todayIso;
  const storiesSolvedToday = sameDay
    ? Math.max(0, Math.min(MAX_LOST_TOY_STORIES_PER_DAY, Math.round(raw.storiesSolvedToday ?? 0)))
    : 0;

  const solvedStoryIds = Array.isArray(raw.solvedStoryIds)
    ? Array.from(
        new Set(raw.solvedStoryIds.filter((id): id is string => typeof id === 'string' && VALID_STORY_IDS.has(id)))
      )
    : [];

  const activeStoryId =
    typeof raw.activeStoryId === 'string' && VALID_STORY_IDS.has(raw.activeStoryId)
      ? raw.activeStoryId
      : base.activeStoryId;

  return {
    lastFedAtMs: sanitizeTs(raw.lastFedAtMs),
    lastWateredAtMs: sanitizeTs(raw.lastWateredAtMs),
    lastSleptAtMs: sanitizeTs(raw.lastSleptAtMs),
    storyDateIso,
    storiesSolvedToday,
    solvedStoryIds,
    activeStoryId,
    totalCareActions:
      typeof raw.totalCareActions === 'number' && Number.isFinite(raw.totalCareActions) && raw.totalCareActions >= 0
        ? Math.round(raw.totalCareActions)
        : 0,
  };
}

export function mergeCatCareStates(
  aRaw: Partial<CatCareState> | null | undefined,
  bRaw: Partial<CatCareState> | null | undefined,
  todayIso = getTodayIso()
): CatCareState {
  const a = sanitizeCatCareState(aRaw, todayIso);
  const b = sanitizeCatCareState(bRaw, todayIso);

  const maxTs = (x: number | null, y: number | null): number | null => {
    if (x === null) return y;
    if (y === null) return x;
    return Math.max(x, y);
  };

  let storyDateIso: string | null = null;
  if (a.storyDateIso && b.storyDateIso) {
    storyDateIso = a.storyDateIso >= b.storyDateIso ? a.storyDateIso : b.storyDateIso;
  } else {
    storyDateIso = a.storyDateIso ?? b.storyDateIso;
  }

  let storiesSolvedToday = 0;
  if (storyDateIso === todayIso) {
    storiesSolvedToday = Math.max(
      a.storyDateIso === todayIso ? a.storiesSolvedToday : 0,
      b.storyDateIso === todayIso ? b.storiesSolvedToday : 0
    );
  }

  const solvedStoryIds = Array.from(new Set([...a.solvedStoryIds, ...b.solvedStoryIds]));

  return {
    lastFedAtMs: maxTs(a.lastFedAtMs, b.lastFedAtMs),
    lastWateredAtMs: maxTs(a.lastWateredAtMs, b.lastWateredAtMs),
    lastSleptAtMs: maxTs(a.lastSleptAtMs, b.lastSleptAtMs),
    storyDateIso,
    storiesSolvedToday: Math.min(MAX_LOST_TOY_STORIES_PER_DAY, storiesSolvedToday),
    solvedStoryIds,
    activeStoryId: a.activeStoryId ?? b.activeStoryId ?? LOST_TOY_MICRO_STORIES[0].id,
    totalCareActions: Math.max(a.totalCareActions, b.totalCareActions),
  };
}

export function resolveOwnedToyIds(progress: Pick<UserProgress, 'ownedToyIds'>): CatToyId[] {
  return Array.from(
    new Set((progress.ownedToyIds ?? []).filter((id): id is CatToyId => isValidCatToyId(id)))
  );
}

export function resolveOwnedEmoteIds(progress: Pick<UserProgress, 'ownedEmoteIds'>): CatEmoteId[] {
  const list = (progress.ownedEmoteIds ?? []).filter((id): id is CatEmoteId =>
    isValidCatEmoteId(id)
  );
  return Array.from(new Set<CatEmoteId>([STARTER_EMOTE_ID, ...list]));
}

export function resolveOwnedDecorIds(progress: Pick<UserProgress, 'ownedDecorIds'>): CatDecorId[] {
  return Array.from(
    new Set((progress.ownedDecorIds ?? []).filter((id): id is CatDecorId => isValidCatDecorId(id)))
  );
}

export function resolveEquippedDecorIds(
  progress: Pick<UserProgress, 'ownedDecorIds' | 'equippedDecorIds'>
): CatDecorId[] {
  const owned = new Set(resolveOwnedDecorIds(progress));
  return Array.from(
    new Set(
      (progress.equippedDecorIds ?? []).filter(
        (id): id is CatDecorId => isValidCatDecorId(id) && owned.has(id)
      )
    )
  );
}

export function resolveOwnedWishIds(progress: Pick<UserProgress, 'ownedWishIds'>): CatWishId[] {
  return Array.from(
    new Set((progress.ownedWishIds ?? []).filter((id): id is CatWishId => isValidCatWishId(id)))
  );
}

export function resolveOwnedStateIds(progress: Pick<UserProgress, 'ownedStateIds'>): CatStateId[] {
  const list = (progress.ownedStateIds ?? []).filter((id): id is CatStateId =>
    isValidCatStateId(id)
  );
  return Array.from(new Set<CatStateId>([STARTER_STATE_ID, ...list]));
}

export function purchaseOrToggleWishInProgress(
  prev: UserProgress,
  wishId: CatWishId
): { nextProgress: UserProgress; purchased: boolean; activated: boolean; reason?: string } {
  const spec = CAT_WISH_CATALOG.find((w) => w.id === wishId);
  if (!spec) {
    return { nextProgress: prev, purchased: false, activated: false, reason: 'Wish not found.' };
  }

  const owned = resolveOwnedWishIds(prev);
  if (owned.includes(wishId)) {
    const nextActive = prev.activeWishId === wishId ? null : wishId;
    return {
      nextProgress: {
        ...prev,
        ownedWishIds: owned,
        activeWishId: nextActive,
      },
      purchased: false,
      activated: nextActive === wishId,
    };
  }

  if (spec.source === 'chest') {
    return {
      nextProgress: prev,
      purchased: false,
      activated: false,
      reason: 'Unlock from Meowland & milestone treasure chests.',
    };
  }

  if (spec.source === 'milestone' || spec.source === 'quest') {
    const evalRes = evaluateShopUnlock(prev, spec.unlockCondition);
    if (!evalRes.unlocked) {
      return {
        nextProgress: prev,
        purchased: false,
        activated: false,
        reason: formatShopUnlockReason(spec.unlockCondition),
      };
    }
    const { nextClaimedRewardIds } = claimUnlockedRewardIdempotent(
      prev.claimedRewardIds,
      `shop-unlock:wish:${wishId}`
    );
    return {
      nextProgress: {
        ...prev,
        ownedWishIds: [...owned, wishId],
        activeWishId: wishId,
        claimedRewardIds: nextClaimedRewardIds,
      },
      purchased: true,
      activated: true,
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < spec.price) {
    return {
      nextProgress: prev,
      purchased: false,
      activated: false,
      reason: `Need ${spec.price - currentCoins} more coins.`,
    };
  }

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - spec.price,
      ownedWishIds: [...owned, wishId],
      activeWishId: wishId,
    },
    purchased: true,
    activated: true,
  };
}

export function purchaseOrToggleStateInProgress(
  prev: UserProgress,
  stateId: CatStateId
): { nextProgress: UserProgress; purchased: boolean; activated: boolean; reason?: string } {
  const spec = CAT_STATE_CATALOG.find((s) => s.id === stateId);
  if (!spec) {
    return { nextProgress: prev, purchased: false, activated: false, reason: 'State not found.' };
  }

  const owned = resolveOwnedStateIds(prev);
  if (owned.includes(stateId)) {
    return {
      nextProgress: {
        ...prev,
        ownedStateIds: owned,
        activeStateId: stateId,
      },
      purchased: false,
      activated: true,
    };
  }

  if (spec.source === 'chest') {
    return {
      nextProgress: prev,
      purchased: false,
      activated: false,
      reason: 'Unlock from Meowland & milestone treasure chests.',
    };
  }

  if (spec.source === 'milestone' || spec.source === 'quest') {
    const evalRes = evaluateShopUnlock(prev, spec.unlockCondition);
    if (!evalRes.unlocked) {
      return {
        nextProgress: prev,
        purchased: false,
        activated: false,
        reason: formatShopUnlockReason(spec.unlockCondition),
      };
    }
    const { nextClaimedRewardIds } = claimUnlockedRewardIdempotent(
      prev.claimedRewardIds,
      `shop-unlock:state:${stateId}`
    );
    return {
      nextProgress: {
        ...prev,
        ownedStateIds: [...owned, stateId],
        activeStateId: stateId,
        claimedRewardIds: nextClaimedRewardIds,
      },
      purchased: true,
      activated: true,
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < spec.price) {
    return {
      nextProgress: prev,
      purchased: false,
      activated: false,
      reason: `Need ${spec.price - currentCoins} more coins.`,
    };
  }

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - spec.price,
      ownedStateIds: [...owned, stateId],
      activeStateId: stateId,
    },
    purchased: true,
    activated: true,
  };
}

export function purchaseOrToggleToyInProgress(
  prev: UserProgress,
  toyId: CatToyId
): { nextProgress: UserProgress; purchased: boolean; equipped: boolean; reason?: string } {
  const spec = CAT_TOY_CATALOG.find((t) => t.id === toyId);
  if (!spec) {
    return { nextProgress: prev, purchased: false, equipped: false, reason: 'Toy not found.' };
  }

  const owned = resolveOwnedToyIds(prev);
  if (owned.includes(toyId)) {
    const nextActive = prev.activeToyId === toyId ? null : toyId;
    return {
      nextProgress: {
        ...prev,
        ownedToyIds: owned,
        activeToyId: nextActive,
      },
      purchased: false,
      equipped: nextActive === toyId,
    };
  }

  if (spec.source === 'chest') {
    return {
      nextProgress: prev,
      purchased: false,
      equipped: false,
      reason: 'Unlock from Meowland & milestone treasure chests.',
    };
  }

  if (spec.source === 'milestone' || spec.source === 'quest') {
    const evalRes = evaluateShopUnlock(prev, spec.unlockCondition);
    if (!evalRes.unlocked) {
      return {
        nextProgress: prev,
        purchased: false,
        equipped: false,
        reason: formatShopUnlockReason(spec.unlockCondition),
      };
    }
    const { nextClaimedRewardIds } = claimUnlockedRewardIdempotent(
      prev.claimedRewardIds,
      `shop-unlock:toy:${toyId}`
    );
    return {
      nextProgress: {
        ...prev,
        ownedToyIds: [...owned, toyId],
        activeToyId: toyId,
        claimedRewardIds: nextClaimedRewardIds,
      },
      purchased: true,
      equipped: true,
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < spec.price) {
    return {
      nextProgress: prev,
      purchased: false,
      equipped: false,
      reason: `Need ${spec.price - currentCoins} more coins.`,
    };
  }

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - spec.price,
      ownedToyIds: [...owned, toyId],
      activeToyId: toyId,
    },
    purchased: true,
    equipped: true,
  };
}

export function purchaseEmoteInProgress(
  prev: UserProgress,
  emoteId: CatEmoteId
): { nextProgress: UserProgress; purchased: boolean; reason?: string } {
  const spec = CAT_EMOTE_CATALOG.find((e) => e.id === emoteId);
  if (!spec) {
    return { nextProgress: prev, purchased: false, reason: 'Emote not found.' };
  }

  const owned = resolveOwnedEmoteIds(prev);
  if (owned.includes(emoteId)) {
    return {
      nextProgress: { ...prev, ownedEmoteIds: owned },
      purchased: false,
      reason: 'Already unlocked.',
    };
  }

  if (spec.source === 'chest') {
    return {
      nextProgress: prev,
      purchased: false,
      reason: 'Unlock from Meowland & milestone treasure chests.',
    };
  }

  if (spec.source === 'milestone' || spec.source === 'quest') {
    const evalRes = evaluateShopUnlock(prev, spec.unlockCondition);
    if (!evalRes.unlocked) {
      return {
        nextProgress: prev,
        purchased: false,
        reason: formatShopUnlockReason(spec.unlockCondition),
      };
    }
    const { nextClaimedRewardIds } = claimUnlockedRewardIdempotent(
      prev.claimedRewardIds,
      `shop-unlock:emote:${emoteId}`
    );
    return {
      nextProgress: {
        ...prev,
        ownedEmoteIds: [...owned, emoteId],
        claimedRewardIds: nextClaimedRewardIds,
      },
      purchased: true,
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < spec.price) {
    return {
      nextProgress: prev,
      purchased: false,
      reason: `Need ${spec.price - currentCoins} more coins.`,
    };
  }

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - spec.price,
      ownedEmoteIds: [...owned, emoteId],
    },
    purchased: true,
  };
}

export function purchaseOrToggleDecorInProgress(
  prev: UserProgress,
  decorId: CatDecorId
): { nextProgress: UserProgress; purchased: boolean; equipped: boolean; reason?: string } {
  const spec = CAT_DECOR_CATALOG.find((d) => d.id === decorId);
  if (!spec) {
    return { nextProgress: prev, purchased: false, equipped: false, reason: 'Decor not found.' };
  }

  const owned = resolveOwnedDecorIds(prev);
  const equipped = resolveEquippedDecorIds(prev);

  if (owned.includes(decorId)) {
    const currentlyEquipped = equipped.includes(decorId);
    const nextEquipped = currentlyEquipped
      ? equipped.filter((id) => id !== decorId)
      : [...equipped, decorId];
    return {
      nextProgress: {
        ...prev,
        ownedDecorIds: owned,
        equippedDecorIds: nextEquipped,
      },
      purchased: false,
      equipped: !currentlyEquipped,
    };
  }

  if (spec.source === 'chest') {
    return {
      nextProgress: prev,
      purchased: false,
      equipped: false,
      reason: 'Unlock from Meowland & milestone treasure chests.',
    };
  }

  if (spec.source === 'milestone' || spec.source === 'quest') {
    const evalRes = evaluateShopUnlock(prev, spec.unlockCondition);
    if (!evalRes.unlocked) {
      return {
        nextProgress: prev,
        purchased: false,
        equipped: false,
        reason: formatShopUnlockReason(spec.unlockCondition),
      };
    }
    const { nextClaimedRewardIds } = claimUnlockedRewardIdempotent(
      prev.claimedRewardIds,
      `shop-unlock:decor:${decorId}`
    );
    return {
      nextProgress: {
        ...prev,
        ownedDecorIds: [...owned, decorId],
        equippedDecorIds: [...equipped, decorId],
        claimedRewardIds: nextClaimedRewardIds,
      },
      purchased: true,
      equipped: true,
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < spec.price) {
    return {
      nextProgress: prev,
      purchased: false,
      equipped: false,
      reason: `Need ${spec.price - currentCoins} more coins.`,
    };
  }

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - spec.price,
      ownedDecorIds: [...owned, decorId],
      equippedDecorIds: [...equipped, decorId],
    },
    purchased: true,
    equipped: true,
  };
}

export function computeRoomComfortScore(
  progress: Pick<UserProgress, 'ownedDecorIds' | 'equippedDecorIds'>
): number {
  const equipped = resolveEquippedDecorIds(progress);
  const bonus = equipped.reduce((sum, id) => {
    const spec = CAT_DECOR_CATALOG.find((d) => d.id === id);
    return sum + (spec?.comfortBonus ?? 0);
  }, 0);
  return CARE_COMFORT_BASE + bonus;
}

export function computeCareStatus(
  progress: Pick<UserProgress, 'catCare' | 'ownedDecorIds' | 'equippedDecorIds'>,
  nowMs = Date.now(),
  todayIso = getTodayIso()
): {
  care: CatCareState;
  comfortScore: number;
  comfortTier: RoomComfortTierResolution;
  eatReady: boolean;
  eatCooldownRemainingMs: number;
  drinkReady: boolean;
  drinkCooldownRemainingMs: number;
  sleepReady: boolean;
  sleepCooldownRemainingMs: number;
  storiesRemainingToday: number;
} {
  const care = sanitizeCatCareState(progress.catCare, todayIso);
  const remaining = (lastTs: number | null, cooldownMs: number) =>
    lastTs === null ? 0 : Math.max(0, lastTs + cooldownMs - nowMs);

  const eatCooldownRemainingMs = remaining(care.lastFedAtMs, CARE_ACTION_COOLDOWNS_MS.eat);
  const drinkCooldownRemainingMs = remaining(care.lastWateredAtMs, CARE_ACTION_COOLDOWNS_MS.drink);
  const sleepCooldownRemainingMs = remaining(care.lastSleptAtMs, CARE_ACTION_COOLDOWNS_MS.sleep);
  const comfortScore = computeRoomComfortScore(progress);

  return {
    care,
    comfortScore,
    comfortTier: resolveRoomComfortTier(comfortScore),
    eatReady: eatCooldownRemainingMs === 0,
    eatCooldownRemainingMs,
    drinkReady: drinkCooldownRemainingMs === 0,
    drinkCooldownRemainingMs,
    sleepReady: sleepCooldownRemainingMs === 0,
    sleepCooldownRemainingMs,
    storiesRemainingToday: Math.max(0, MAX_LOST_TOY_STORIES_PER_DAY - care.storiesSolvedToday),
  };
}

export function performCatCareNeedInProgress(
  prev: UserProgress,
  needKind: CatNeedKind,
  nowMs = Date.now(),
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  performed: boolean;
  cooldownRemainingMs: number;
  awardedXp: number;
  comfortScore: number;
} {
  const status = computeCareStatus(prev, nowMs, todayIso);
  const cooldownRemainingMs =
    needKind === 'eat'
      ? status.eatCooldownRemainingMs
      : needKind === 'drink'
        ? status.drinkCooldownRemainingMs
        : status.sleepCooldownRemainingMs;

  if (cooldownRemainingMs > 0) {
    return {
      nextProgress: prev,
      performed: false,
      cooldownRemainingMs,
      awardedXp: 0,
      comfortScore: status.comfortScore,
    };
  }

  const nextCare: CatCareState = {
    ...status.care,
    lastFedAtMs: needKind === 'eat' ? nowMs : status.care.lastFedAtMs,
    lastWateredAtMs: needKind === 'drink' ? nowMs : status.care.lastWateredAtMs,
    lastSleptAtMs: needKind === 'sleep' ? nowMs : status.care.lastSleptAtMs,
    totalCareActions: status.care.totalCareActions + 1,
  };

  // Free gentle care loop: +2 XP only (0 coins) so care is always welcoming without coin farming
  const awardedXp = 2;
  const { nextProgress } = awardActivityProgress(
    {
      ...prev,
      catCare: nextCare,
    },
    {
      xpReward: awardedXp,
      coinReward: 0,
      category: 'vocabulary',
      todayIso,
    }
  );

  return {
    nextProgress,
    performed: true,
    cooldownRemainingMs: 0,
    awardedXp,
    comfortScore: status.comfortScore,
  };
}

export function pickNextLostToyStory(care: CatCareState): LostToyMicroStory {
  if (care.activeStoryId) {
    const active = LOST_TOY_MICRO_STORIES.find((s) => s.id === care.activeStoryId);
    if (active) return active;
  }
  const unsolved = LOST_TOY_MICRO_STORIES.find((s) => !care.solvedStoryIds.includes(s.id));
  return unsolved ?? LOST_TOY_MICRO_STORIES[care.totalCareActions % LOST_TOY_MICRO_STORIES.length];
}

export function resolveLostToyMicroStoryInProgress(
  prev: UserProgress,
  storyId: string,
  selectedOptionIndex: number,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  correct: boolean;
  rewardClaimed: boolean;
  dailyCapReached: boolean;
  awardedXp: number;
  awardedCoins: number;
  nextStory: LostToyMicroStory;
} {
  const story =
    LOST_TOY_MICRO_STORIES.find((s) => s.id === storyId) ?? LOST_TOY_MICRO_STORIES[0];
  const care = sanitizeCatCareState(prev.catCare, todayIso);
  const correct = selectedOptionIndex === story.correctIndex;
  const dailyCapReached = care.storiesSolvedToday >= MAX_LOST_TOY_STORIES_PER_DAY;

  if (!correct) {
    return {
      nextProgress: prev,
      correct: false,
      rewardClaimed: false,
      dailyCapReached,
      awardedXp: 0,
      awardedCoins: 0,
      nextStory: story,
    };
  }

  const nextSolvedIds = Array.from(new Set([...care.solvedStoryIds, story.id]));
  const currentIdx = LOST_TOY_MICRO_STORIES.findIndex((s) => s.id === story.id);
  const nextStory =
    LOST_TOY_MICRO_STORIES.find((s) => !nextSolvedIds.includes(s.id)) ??
    LOST_TOY_MICRO_STORIES[(Math.max(0, currentIdx) + 1) % LOST_TOY_MICRO_STORIES.length];

  const canReward = !dailyCapReached;
  const awardedXp = canReward ? LOST_TOY_STORY_REWARD_XP : 0;
  const awardedCoins = canReward ? LOST_TOY_STORY_REWARD_COINS : 0;

  const nextCare: CatCareState = {
    ...care,
    storyDateIso: todayIso,
    storiesSolvedToday: canReward ? care.storiesSolvedToday + 1 : care.storiesSolvedToday,
    solvedStoryIds: nextSolvedIds,
    activeStoryId: nextStory.id,
  };

  const nextProgress = canReward
    ? awardActivityProgress(
        {
          ...prev,
          catCare: nextCare,
        },
        {
          xpReward: awardedXp,
          coinReward: awardedCoins,
          category: 'vocabulary',
          todayIso,
        }
      ).nextProgress
    : {
        ...prev,
        catCare: nextCare,
      };

  return {
    nextProgress,
    correct: true,
    rewardClaimed: canReward,
    dailyCapReached: nextCare.storiesSolvedToday >= MAX_LOST_TOY_STORIES_PER_DAY,
    awardedXp,
    awardedCoins,
    nextStory,
  };
}

/**
 * Unified Meowland <-> Shop Bridge (in-place state reconciliation helpers)
 */
export function syncShopInventoryToMeowlandState(
  localInv: MeowlandLocalInventoryState,
  progress: Pick<UserProgress, 'ownedToyIds' | 'ownedDecorIds'>
): MeowlandLocalInventoryState {
  const ownedToys = resolveOwnedToyIds(progress);
  const ownedDecor = resolveOwnedDecorIds(progress);

  let changed = false;
  const nextCounts = { ...localInv.ownedItemCounts };
  for (const toyId of ownedToys) {
    const spec = CAT_TOY_CATALOG.find((t) => t.id === toyId);
    const itemId = spec?.meowlandItemId;
    if (itemId && (nextCounts[itemId] ?? 0) < 1) {
      nextCounts[itemId] = 1;
      changed = true;
    }
  }

  const nextPlaceables = [...localInv.ownedPlaceables];
  for (const decorId of ownedDecor) {
    const spec = CAT_DECOR_CATALOG.find((d) => d.id === decorId);
    const placeableId = spec?.meowlandPlaceableId;
    if (placeableId && !nextPlaceables.includes(placeableId)) {
      nextPlaceables.push(placeableId);
      changed = true;
    }
  }

  if (!changed) return localInv;
  return {
    ...localInv,
    ownedItemCounts: nextCounts,
    ownedPlaceables: nextPlaceables,
  };
}

export function grantMeowlandUnlockInProgress(
  prev: UserProgress,
  unlocked: { itemId?: MeowlandItemId; placeableId?: MeowlandPlaceableId }
): UserProgress {
  let nextOwnedToys = resolveOwnedToyIds(prev);
  let nextOwnedDecor = resolveOwnedDecorIds(prev);
  let changed = false;

  if (unlocked.itemId) {
    const toySpec = CAT_TOY_CATALOG.find((t) => t.meowlandItemId === unlocked.itemId);
    if (toySpec && !nextOwnedToys.includes(toySpec.id)) {
      nextOwnedToys = [...nextOwnedToys, toySpec.id];
      changed = true;
    }
  }

  if (unlocked.placeableId) {
    const decorSpec = CAT_DECOR_CATALOG.find((d) => d.meowlandPlaceableId === unlocked.placeableId);
    if (decorSpec && !nextOwnedDecor.includes(decorSpec.id)) {
      nextOwnedDecor = [...nextOwnedDecor, decorSpec.id];
      changed = true;
    }
  }

  if (!changed) return prev;
  return {
    ...prev,
    ownedToyIds: nextOwnedToys,
    ownedDecorIds: nextOwnedDecor,
  };
}
