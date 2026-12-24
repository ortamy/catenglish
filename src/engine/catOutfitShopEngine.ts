import type {
  CatItemRarity,
  CatItemSource,
  CatOutfitId,
  CatPersonaId,
  ShopUnlockCondition,
  UserProgress,
} from '../types/learning.ts';
import {
  claimUnlockedRewardIdempotent,
  evaluateShopUnlock,
  formatShopUnlockReason,
} from './shopUnlockEngine.ts';
import {
  WAVE2_OUTFIT_CATALOG,
  WAVE2_OUTFIT_SETS,
  WAVE2_SHOP_SET_EXCLUSIVE_ITEM_IDS,
} from './shopWave2OutfitsCatalog.ts';

export interface CatPersonaOption {
  id: CatPersonaId;
  name: string;
  tagline: string;
  ruTagline: string;
  coatColors: [string, string];
  highlights: string[];
}

export type CatOutfitSlot = 'head' | 'face' | 'neck' | 'top' | 'paws' | 'back';

export type CatOutfitSetId =
  | 'pastel-cozy-set'
  | 'scholar-blazer-set'
  | 'harbor-sailor-set'
  | 'mountain-explorer-set'
  | 'detective-trench-set'
  | 'bakery-barista-set'
  | 'botanist-greenhouse-set'
  | 'night-owl-librarian-set'
  | 'retro-courier-set'
  | 'rainy-day-commuter-set'
  | 'cinema-director-set'
  | 'bumblebee-cat-set'
  | 'cinder-knight-set'
  | 'pond-lily-set'
  | 'cloud-tea-scholar-set'
  | 'paper-crane-origami-set'
  | 'dawn-observatory-set'
  | 'moss-terrace-cozy-set';

export type CatOutfitUnlockCondition = ShopUnlockCondition;

export interface CatRarityPaletteMeta {
  id: CatItemRarity;
  order: number;
  labelKey: 'rarity.common' | 'rarity.uncommon' | 'rarity.rare' | 'rarity.mythic' | 'rarity.legendary';
  badgeBgHex: string;
  badgeTextHex: string;
  borderHex: string;
  glowHex: string;
  chestBodyHex: string;
  chestTrimHex: string;
  cardFrameClass: string;
  badgeClass: string;
  duplicateCoins: number;
}

export const RARITY_ORDER: readonly CatItemRarity[] = [
  'common',
  'uncommon',
  'rare',
  'mythic',
  'legendary',
] as const;

export const RARITY_META: Record<CatItemRarity, CatRarityPaletteMeta> = {
  common: {
    id: 'common',
    order: 0,
    labelKey: 'rarity.common',
    badgeBgHex: '#F1F5F9',
    badgeTextHex: '#334155',
    borderHex: '#CBD5E1',
    glowHex: '#94A3B8',
    chestBodyHex: '#D6C4A8',
    chestTrimHex: '#94A3B8',
    cardFrameClass: 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#161e24]',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#222d37] dark:text-slate-100 dark:border-white/15',
    duplicateCoins: 12,
  },
  uncommon: {
    id: 'uncommon',
    order: 1,
    labelKey: 'rarity.uncommon',
    badgeBgHex: '#DCFCE7',
    badgeTextHex: '#065F46',
    borderHex: '#6EE7B7',
    glowHex: '#34D399',
    chestBodyHex: '#A7DFC5',
    chestTrimHex: '#34D399',
    cardFrameClass: 'border-emerald-200/90 dark:border-emerald-500/35 bg-white dark:bg-[#161e24]',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-[#122a24] dark:text-emerald-200 dark:border-emerald-500/45',
    duplicateCoins: 18,
  },
  rare: {
    id: 'rare',
    order: 2,
    labelKey: 'rarity.rare',
    badgeBgHex: '#E0F2FE',
    badgeTextHex: '#0369A1',
    borderHex: '#7DD3FC',
    glowHex: '#38BDF8',
    chestBodyHex: '#A9D6F5',
    chestTrimHex: '#38BDF8',
    cardFrameClass: 'border-sky-300/90 dark:border-sky-500/40 bg-gradient-to-b from-sky-50/45 via-white to-white dark:bg-none dark:bg-[#161e24]',
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-[#122638] dark:text-sky-200 dark:border-sky-500/45',
    duplicateCoins: 26,
  },
  mythic: {
    id: 'mythic',
    order: 3,
    labelKey: 'rarity.mythic',
    badgeBgHex: '#F3E8FF',
    badgeTextHex: '#6B21A8',
    borderHex: '#D8B4FE',
    glowHex: '#C084FC',
    chestBodyHex: '#D8C2F8',
    chestTrimHex: '#C084FC',
    cardFrameClass: 'border-purple-300/90 dark:border-purple-500/40 bg-gradient-to-b from-purple-50/45 via-white to-white dark:bg-none dark:bg-[#161e24]',
    badgeClass:
      'bg-purple-50 text-purple-800 border-purple-200 dark:bg-[#231936] dark:text-purple-200 dark:border-purple-500/45',
    duplicateCoins: 40,
  },
  legendary: {
    id: 'legendary',
    order: 4,
    labelKey: 'rarity.legendary',
    badgeBgHex: '#FEF3C7',
    badgeTextHex: '#92400E',
    borderHex: '#FCD34D',
    glowHex: '#FBBF24',
    chestBodyHex: '#F7DF9C',
    chestTrimHex: '#F59E0B',
    cardFrameClass: 'border-amber-300 dark:border-amber-500/45 bg-gradient-to-b from-amber-50/65 via-white to-white dark:bg-none dark:bg-[#161e24]',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-300 dark:bg-[#2b2112] dark:text-amber-200 dark:border-amber-500/50',
    duplicateCoins: 65,
  },
};

export interface CatOutfitItem {
  id: CatOutfitId;
  name: string;
  ruName?: string;
  esName?: string;
  slot: CatOutfitSlot;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: CatOutfitUnlockCondition;
  price: number;
  description: string;
  ruDescription: string;
  esDescription?: string;
  accentHex: string;
  keepsPinkBowVisible: boolean;
  setId?: CatOutfitSetId;
}

export interface CatOutfitSetSpec {
  id: CatOutfitSetId;
  name: string;
  ruName?: string;
  esName?: string;
  subtitle: string;
  ruSubtitle: string;
  esSubtitle?: string;
  accentHex: string;
  discountPercent: number;
  itemIds: CatOutfitId[];
}

export interface CatOutfitSetQuote {
  set: CatOutfitSetSpec;
  items: CatOutfitItem[];
  ownedIds: CatOutfitId[];
  missingIds: CatOutfitId[];
  purchasableMissingIds: CatOutfitId[];
  blockedMissingIds: CatOutfitId[];
  isBundlePurchasable: boolean;
  fullRetailPrice: number;
  fullBundlePrice: number;
  missingRetailPrice: number;
  missingBundlePrice: number;
  savings: number;
  isFullyOwned: boolean;
  isFullyEquipped: boolean;
}

export const INITIAL_COINS = 60;

export const CAT_PERSONA_CATALOG: CatPersonaOption[] = [
  {
    id: 'classic',
    name: 'Classic Cat',
    tagline: 'Cream-white vinyl cat with navy markings and crisp studio contrast.',
    ruTagline: 'Классический бело-кремовый кот с тёмно-синими пятнышками.',
    coatColors: ['#F4F5F7', '#253248'],
    highlights: ['Classic cream & navy coat', 'Studio mascot posture'],
  },
  {
    id: 'pink-teacher',
    name: 'Pink Teacher Cat',
    tagline:
      'Pastel-pink & cream teacher cat with a signature ear bow, expressive eyelashes, and cheerful teaching moves.',
    ruTagline:
      'Нежно-розовая кошка-учительница с фирменным бантиком на ушке, ресничками и выразительными жестами.',
    coatColors: ['#FDE8EF', '#F472B6'],
    highlights: ['Signature ear bow', 'Expressive eyelashes', 'Animated teacher gestures'],
  },
];

export const CAT_OUTFIT_CATALOG: CatOutfitItem[] = [
  {
    id: 'star-crown',
    name: 'Gold Crown',
    slot: 'head',
    rarity: 'mythic',
    source: 'shop',
    price: 60,
    description: 'Royal five-point gold crown with a jewel peak—leaves Pink Cat’s ear bow visible.',
    ruDescription: 'Королевская золотая корона с самоцветом — не закрывает бантик.',
    accentHex: '#F59E0B',
    keepsPinkBowVisible: true,
  },
  {
    id: 'wizard-hat',
    name: 'Starry Wizard Hat',
    slot: 'head',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description: 'Midnight-indigo wizard hat dusted with golden stars for clever grammar spells.',
    ruDescription: 'Тёмно-синяя шляпа волшебника со звёздами для грамматических открытий.',
    accentHex: '#4338CA',
    keepsPinkBowVisible: true,
  },
  {
    id: 'astro-helmet',
    name: 'Astronaut Helmet',
    slot: 'head',
    rarity: 'mythic',
    source: 'shop',
    price: 65,
    description: 'Clear bubble space visor with white collar trim so eyes and ear bow stay visible.',
    ruDescription: 'Прозрачный космический шлем с белым ободком — лицо и бантик отлично видны.',
    accentHex: '#38BDF8',
    keepsPinkBowVisible: true,
  },
  {
    id: 'bunny-ears',
    name: 'Bunny Ears',
    slot: 'head',
    rarity: 'common',
    source: 'shop',
    price: 30,
    description: 'Tall plush cream-and-pink bunny ears framed neatly between the cat’s ears.',
    ruDescription: 'Мягкие плюшевые заячьи ушки, идеально сидящие между ушками котика.',
    accentHex: '#F9A8D4',
    keepsPinkBowVisible: true,
  },
  {
    id: 'beret',
    name: 'Mint Artist Beret',
    slot: 'head',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Sculpted soft-draped mint felt beret with a fitted plum band, top stem, and studio pin.',
    ruDescription: 'Мягкий скульптурный мятный берет с кантом, хвостиком и значком художника.',
    accentHex: '#73D5A8',
    keepsPinkBowVisible: true,
    setId: 'pastel-cozy-set',
  },
  {
    id: 'navy-beret',
    name: 'Navy Felt Beret',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    description:
      'Tailored midnight-navy wool beret tilted cleanly with a cream inner band and gold crest.',
    ruDescription: 'Классический тёмно-синий фетровый берет с кремовым ободком и золотым значком.',
    accentHex: '#1E3A8A',
    keepsPinkBowVisible: true,
    setId: 'scholar-blazer-set',
  },
  {
    id: 'sailor-hat',
    name: 'Harbor Sailor Cap',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    description:
      'Crisp canvas sailor cap with a rolled brim cuff, navy ribbon band, and brass anchor badge.',
    ruDescription: 'Морская бескозырка с отворотом, синей лентой и латунным якорем.',
    accentHex: '#0284C7',
    keepsPinkBowVisible: true,
    setId: 'harbor-sailor-set',
  },
  {
    id: 'explorer-hat',
    name: 'Highland Explorer Hat',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Structured sage-khaki felt trail hat with a braided leather band and brass compass crest.',
    ruDescription: 'Походная шляпа путешественника с кожаным ремешком и компасом.',
    accentHex: '#B45309',
    keepsPinkBowVisible: true,
    setId: 'mountain-explorer-set',
  },
  {
    id: 'detective-cap',
    name: 'Sleuth Deerstalker Cap',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Checkered tweed detective cap with twin curved visors and tied ear flaps for Meowsleuth cases.',
    ruDescription: 'Твидовая клетчатая кепка сыщика с двумя козырьками и завязками.',
    accentHex: '#78350F',
    keepsPinkBowVisible: true,
    setId: 'detective-trench-set',
  },
  {
    id: 'headphones',
    name: 'Studio Cat Headphones',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Plush cushioned mint earcups, brushed metal sliders, padded headband, and sculpted cat-ear accents.',
    ruDescription: 'Мягкие студийные наушники с плюшевыми амбушюрами и кошачьими ушками.',
    accentHex: '#10B981',
    keepsPinkBowVisible: true,
  },
  {
    id: 'professor-set',
    name: 'Professor Glasses & Bow Tie',
    slot: 'face',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    description: 'Round metal spectacles, bow tie, and classroom pointer stick.',
    ruDescription: 'Круглые очки профессора, бабочка и указка.',
    accentHex: '#1E293B',
    keepsPinkBowVisible: true,
    setId: 'scholar-blazer-set',
  },
  {
    id: 'pilot-goggles',
    name: 'Pilot Goggles',
    slot: 'face',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description: 'Vintage brass & sky-glass aviator goggles worn snugly on the brow.',
    ruDescription: 'Винтажные лётные очки-гогглы с латунной оправой и голубыми линзами.',
    accentHex: '#B45309',
    keepsPinkBowVisible: true,
  },
  {
    id: 'mint-scarf',
    name: 'Cozy Striped Scarf',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description: 'Soft striped knit neck wrap in mint, cream, and coral for breezy walks.',
    ruDescription: 'Тёплый полосатый вязаный шарфик для прогулок по Котограду.',
    accentHex: '#34D399',
    keepsPinkBowVisible: true,
  },
  {
    id: 'dapper-bowtie',
    name: 'Dapper Bow Tie',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description: 'Crisp crimson-rose satin bow tie with a tiny gold collar pin.',
    ruDescription: 'Нарядная алая бабочка с золотой брошью для особого стиля.',
    accentHex: '#E11D48',
    keepsPinkBowVisible: true,
  },
  {
    id: 'necktie',
    name: 'Scholar Striped Necktie',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Crisp white winged shirt collar paired with a silk regimental-striped necktie and Windsor knot.',
    ruDescription: 'Белый воротничок с полосатым шёлковым галстуком в академическом стиле.',
    accentHex: '#1D4ED8',
    keepsPinkBowVisible: true,
    setId: 'scholar-blazer-set',
  },
  {
    id: 'ruffle-collar',
    name: 'Velvet Ruffle Collar',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Pleated pastel scalloped neck ruffle trimmed with velvet piping and a pearl clasp.',
    ruDescription: 'Пышный плиссированный воротничок с бархатной лентой и жемчужной брошью.',
    accentHex: '#F472B6',
    keepsPinkBowVisible: true,
    setId: 'pastel-cozy-set',
  },
  {
    id: 'sailor-scarf',
    name: 'Harbor Neckerchief',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Trimmed navy-and-white maritime sailor collar kerchief tied cleanly at the chest.',
    ruDescription: 'Морской воротник-гюйс с белой окантовкой и аккуратным узлом.',
    accentHex: '#0369A1',
    keepsPinkBowVisible: true,
    setId: 'harbor-sailor-set',
  },
  {
    id: 'pastel-cardigan',
    name: 'Pastel Cozy Cardigan',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description:
      'Tailored sage-mint cable-knit cardigan with cream ribbed placket, patch pockets, wooden buttons, and cozy cuffs.',
    ruDescription: 'Уютный вязаный кардиган пастельно-мятного цвета с деревянными пуговицами и манжетами.',
    accentHex: '#6EE7B7',
    keepsPinkBowVisible: true,
    setId: 'pastel-cozy-set',
  },
  {
    id: 'scholar-blazer',
    name: 'Oxford Scholar Blazer',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 55,
    description:
      'Structured navy wool academy blazer with notched lapels, brass buttons, crest pocket, and tailored sleeves.',
    ruDescription: 'Приталенный тёмно-синий академический блейзер с лацканами, золотыми пуговицами и рукавами.',
    accentHex: '#1E293B',
    keepsPinkBowVisible: true,
    setId: 'scholar-blazer-set',
  },
  {
    id: 'sailor-jacket',
    name: 'Harbor Sailor Jacket',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description:
      'Double-breasted maritime pea coat with crisp cream trim, anchor brass buttons, and striped sleeve cuffs.',
    ruDescription: 'Морской двубортный бушлат с золотыми пуговицами и полосатыми манжетами.',
    accentHex: '#0F172A',
    keepsPinkBowVisible: true,
    setId: 'harbor-sailor-set',
  },
  {
    id: 'mountain-vest',
    name: 'Mountain Explorer Jacket',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description:
      'Warm terracotta-and-slate highland field jacket with bellows chest pockets, collar tabs, and rolled sleeves.',
    ruDescription: 'Горная куртка исследователя с накладными карманами и подвёрнутыми рукавами.',
    accentHex: '#C2410C',
    keepsPinkBowVisible: true,
    setId: 'mountain-explorer-set',
  },
  {
    id: 'detective-trench',
    name: 'Sleuth Trench Coat',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 60,
    description:
      'Classic camel gabardine detective trench coat with storm lapels, belted brass buckle waist, and wrist straps.',
    ruDescription: 'Классический бежевый тренч детектива с поясом, лацканами и латунной пряжкой.',
    accentHex: '#D97706',
    keepsPinkBowVisible: true,
    setId: 'detective-trench-set',
  },
  {
    id: 'paw-cuffs',
    name: 'Tailored Paw Cuffs',
    slot: 'paws',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Symmetrical crisp cream-and-navy folded wrist cuffs accented with polished gold cufflink studs.',
    ruDescription: 'Аккуратные белые манжеты с синей отделкой и золотыми запонками на обеих лапках.',
    accentHex: '#1E3A8A',
    keepsPinkBowVisible: true,
    setId: 'scholar-blazer-set',
  },
  {
    id: 'pastel-cuffs',
    name: 'Plush Pastel Cuffs',
    slot: 'paws',
    rarity: 'uncommon',
    source: 'shop',
    price: 20,
    description:
      'Scalloped mint-and-lavender knit forepaw warmers finished with dainty satin bows and pearls.',
    ruDescription: 'Мягкие пастельные манжеты-напульсники с бантиками и жемчужинами на лапки.',
    accentHex: '#C084FC',
    keepsPinkBowVisible: true,
    setId: 'pastel-cozy-set',
  },
  {
    id: 'superhero-cape',
    name: 'Superhero Cape',
    slot: 'back',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description: 'Flowing crimson-coral hero cape with a gold collar clasp.',
    ruDescription: 'Развевающийся кораллово-алый плащ супергероя с золотой застёжкой.',
    accentHex: '#E11D48',
    keepsPinkBowVisible: true,
  },
  {
    id: 'mini-jetpack',
    name: 'Mini Jetpack',
    slot: 'back',
    rarity: 'mythic',
    source: 'shop',
    price: 55,
    description: 'Twin brushed-silver rocket thrusters with warm booster flames.',
    ruDescription: 'Мини-реактивный ранец с двумя соплами и огоньками ускорителя.',
    accentHex: '#94A3B8',
    keepsPinkBowVisible: true,
  },
  {
    id: 'fairy-wings',
    name: 'Fairy & Dragon Wings',
    slot: 'back',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description: 'Iridescent pastel-mint & violet sculpted wings with golden wing ribs.',
    ruDescription: 'Переливающиеся мятно-лавандовые крылышки с золотым каркасом.',
    accentHex: '#A855F7',
    keepsPinkBowVisible: true,
  },
  {
    id: 'explorer-pack',
    name: 'School Backpack',
    slot: 'back',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description: 'Mint-and-navy school satchel with shoulder straps and brass buckle.',
    ruDescription: 'Школьный рюкзачок с лямками и латунной пряжкой для приключений.',
    accentHex: '#334155',
    keepsPinkBowVisible: true,
    setId: 'mountain-explorer-set',
  },
  {
    id: 'roman-crest',
    name: 'Roman Centurion Crest',
    slot: 'head',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description: 'Polished brass helmet topped with a bold crimson crest, tucked neatly between the ears.',
    ruDescription: 'Латунный римский шлем с пышным алым гребнем между ушками.',
    accentHex: '#DC2626',
    keepsPinkBowVisible: true,
  },
  {
    id: 'propeller-beanie',
    name: 'Propeller Beanie',
    slot: 'head',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description: 'Bright color-blocked cap crowned with a spinning toy propeller.',
    ruDescription: 'Яркая цветная кепка с пропеллером на макушке.',
    accentHex: '#3B82F6',
    keepsPinkBowVisible: true,
  },
  {
    id: 'neon-visor',
    name: 'Neon Gamer Visor',
    slot: 'head',
    rarity: 'mythic',
    source: 'shop',
    price: 50,
    description: 'Glowing cyan-neon cyber visor and cat-ear light strip for arcade nights.',
    ruDescription: 'Неоновый геймерский визор с подсветкой и светящимися кошачьими ушками.',
    accentHex: '#06B6D4',
    keepsPinkBowVisible: true,
  },
  {
    id: 'chef-hat',
    name: 'Chef Soufflé Hat',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description: 'Tall puffy chef toque crowned with a golden baked croissant.',
    ruDescription: 'Высокий поварской колпак с золотистым круассаном наверху.',
    accentHex: '#F8FAFC',
    keepsPinkBowVisible: true,
  },
  {
    id: 'monocle-mustache',
    name: 'Monocle & Mustache',
    slot: 'face',
    rarity: 'rare',
    source: 'shop',
    price: 35,
    description: 'Gold monocle on a dainty chain paired with a dapper handlebar mustache.',
    ruDescription: 'Золотой монокль на цепочке и элегантные закрученные усы.',
    accentHex: '#D97706',
    keepsPinkBowVisible: true,
  },
  {
    id: 'star-shades',
    name: 'Star Shades',
    slot: 'face',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description: 'Playful stylized star-framed sunglasses with rosy tinted lenses.',
    ruDescription: 'Стильные очки в форме звёздочек с розовыми стёклами.',
    accentHex: '#EC4899',
    keepsPinkBowVisible: true,
  },
  {
    id: 'detective-loupe',
    name: 'Detective Magnifier',
    slot: 'face',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description: 'Sleek detective frames with a flip-down brass magnifying loupe.',
    ruDescription: 'Детективные очки с откидной латунной лупой для поиска улик.',
    accentHex: '#0EA5E9',
    keepsPinkBowVisible: true,
    setId: 'detective-trench-set',
  },
  {
    id: 'spiked-collar',
    name: 'Spiked Collar & Tag',
    slot: 'neck',
    rarity: 'uncommon',
    source: 'shop',
    price: 25,
    description: 'Midnight leather collar with silver studs and a golden bone charm.',
    ruDescription: 'Тёмный ошейник с серебристыми шипами и золотым жетоном.',
    accentHex: '#1E293B',
    keepsPinkBowVisible: true,
  },
  {
    id: 'pearl-necklace',
    name: 'Pearl & Crystal Necklace',
    slot: 'neck',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description: 'Lustrous pearl strand centered with a sparkling aqua-crystal pendant.',
    ruDescription: 'Жемчужное ожерелье с сияющей кристальной подвеской.',
    accentHex: '#F472B6',
    keepsPinkBowVisible: true,
  },
  {
    id: 'walkie-strap',
    name: 'Walkie-Talkie Strap',
    slot: 'neck',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description: 'Cross-body explorer strap carrying a mint-and-slate field walkie-talkie.',
    ruDescription: 'Плечевой ремень исследователя с компактной рацией.',
    accentHex: '#10B981',
    keepsPinkBowVisible: true,
    setId: 'mountain-explorer-set',
  },
  {
    id: 'rocket-booster',
    name: 'Tiny Rocket Booster',
    slot: 'back',
    rarity: 'mythic',
    source: 'shop',
    price: 55,
    description: 'Compact crimson-and-white twin rocket thrusters with cyan plasma glow.',
    ruDescription: 'Компактные парные ракетные ускорители с голубым плазменным свечением.',
    accentHex: '#EF4444',
    keepsPinkBowVisible: true,
  },
  {
    id: 'pencil-quiver',
    name: 'Pencil & Book Quiver',
    slot: 'back',
    rarity: 'common',
    source: 'shop',
    price: 45,
    description: 'Scholar back quiver holding a giant yellow #2 pencil and stacked study books.',
    ruDescription: 'Колчан ученика с гигантским карандашом и стопкой учебников.',
    accentHex: '#F59E0B',
    keepsPinkBowVisible: true,
  },
  {
    id: 'sushi-pillow',
    name: 'Sushi Roll Pillow',
    slot: 'back',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description: 'Plush salmon-and-rice sushi cushion strapped cozily onto the back.',
    ruDescription: 'Мягкая плюшевая подушка-суши с лососем и рисом за спиной.',
    accentHex: '#FB7185',
    keepsPinkBowVisible: true,
  },
  {
    id: 'emblem-cape',
    name: 'Mini Cape with Emblem',
    slot: 'back',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description: 'Crisp royal-indigo cropped cape emblazoned with a golden star crest.',
    ruDescription: 'Короткий королевский синий плащ с золотым звёздным гербом.',
    accentHex: '#6366F1',
    keepsPinkBowVisible: true,
  },
  {
    id: 'starlight-beret',
    name: 'Starlight Sky Beret',
    slot: 'head',
    rarity: 'rare',
    source: 'chest',
    price: 0,
    description: 'Pastel sky-blue felt beret crowned with a pearl star brooch from Meowland chests.',
    ruDescription: 'Небесно-голубой берет со звёздной жемчужной брошью из сундуков Котограда.',
    accentHex: '#38BDF8',
    keepsPinkBowVisible: true,
  },
  {
    id: 'prism-scarf',
    name: 'Prism Silk Scarf',
    slot: 'neck',
    rarity: 'mythic',
    source: 'chest',
    price: 0,
    description: 'Pastel orchid silk scarf accented with a glowing prism crest from treasure chests.',
    ruDescription: 'Шёлковый пастельно-лиловый шарф с призматическим кулоном из сундуков.',
    accentHex: '#C084FC',
    keepsPinkBowVisible: true,
  },
  {
    id: 'celestial-shades',
    name: 'Celestial Prism Shades',
    slot: 'face',
    rarity: 'legendary',
    source: 'chest',
    price: 0,
    description: 'Luminous gold-trimmed pastel crystal eyewear crafted for high-tier chest drops.',
    ruDescription: 'Золотистые пастельные очки с сияющими линзами из редких сундуков.',
    accentHex: '#F59E0B',
    keepsPinkBowVisible: true,
  },
  {
    id: 'a1-aurora-crown',
    name: 'A1 Aurora Diadem',
    slot: 'head',
    rarity: 'legendary',
    source: 'milestone',
    unlockCondition: { kind: 'cefr-level', level: 'A1' },
    price: 0,
    description: 'Mint-and-gold laurel diadem awarded exclusively for completing all A1 lessons.',
    ruDescription: 'Мятно-золотая диадема за полное прохождение уровня A1.',
    accentHex: '#10B981',
    keepsPinkBowVisible: true,
  },
  {
    id: 'a2-celestial-cape',
    name: 'A2 Celestial Cloak',
    slot: 'back',
    rarity: 'legendary',
    source: 'milestone',
    unlockCondition: { kind: 'cefr-level', level: 'A2' },
    price: 0,
    description: 'Shimmering periwinkle velvet mantle with gold star clasps for mastering all A2 lessons.',
    ruDescription: 'Сияющий пастельный плащ со звёздной застёжкой за полное прохождение уровня A2.',
    accentHex: '#6366F1',
    keepsPinkBowVisible: true,
  },
  {
    id: 'b1-sovereign-coat',
    name: 'B1 Sovereign Jacket',
    slot: 'top',
    rarity: 'legendary',
    source: 'milestone',
    unlockCondition: { kind: 'cefr-level', level: 'B1' },
    price: 0,
    description: 'Tailored ivory & gold honor academy coat unlocked exclusively by completing all B1 lessons.',
    ruDescription: 'Парадный кремово-золотой жакет за полное прохождение уровня B1.',
    accentHex: '#D97706',
    keepsPinkBowVisible: true,
  },
  // ===== New themed sets (7 sets x 4 pieces, one piece per slot) =====
  // Bakery Barista Set
  {
    id: 'barista-beret',
    name: 'Bakery Barista Beret',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    description:
      'Soft cream baker beret with a fluted corduroy band and a tiny golden-outlined caramel rosette pin.',
    ruDescription: 'Кремовый берет пекаря с ребристым кантом и значком-карамелью.',
    accentHex: '#B48455',
    keepsPinkBowVisible: true,
    setId: 'bakery-barista-set',
  },
  {
    id: 'barista-apron',
    name: 'Cream Bistro Apron',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description:
      'Oat-cream canvas barista apron with a forward cargo pocket, stitched waist ties, and rolled shoulder straps.',
    ruDescription: 'Кремовый холщовый фартук бариста с большим карманом, завязками и мягкими бретелями.',
    accentHex: '#E7D3B0',
    keepsPinkBowVisible: true,
    setId: 'bakery-barista-set',
  },
  {
    id: 'barista-whisk',
    name: 'Balloon Whisk & Cup',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Polished steel balloon whisk tucked beside a mini latte cup on a cross-body baking strap.',
    ruDescription: 'Венчик из блестящей стали и маленькая чашка латте на плечевом ремешке.',
    accentHex: '#C8D3DD',
    keepsPinkBowVisible: true,
    setId: 'bakery-barista-set',
  },
  {
    id: 'barista-cuffs',
    name: 'Baker Folded Cuffs',
    slot: 'paws',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Double-folded butter-cream linen cuffs with tiny cinnamon-button studs on both forepaws.',
    ruDescription: 'Мягкие двойные манжеты цвета топлёного крема с пуговками-корицей.',
    accentHex: '#F5E6CC',
    keepsPinkBowVisible: true,
    setId: 'bakery-barista-set',
  },
  // Botanist Greenhouse Set
  {
    id: 'botanist-hat',
    name: 'Woven Straw Gardener Hat',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Wide woven straw sun hat with a braided olive ribbon, airy crown, and a tiny brass leaf pin.',
    ruDescription: 'Плетёная соломенная шляпа с оливковой лентой, лёгкой тульей и латунным листиком.',
    accentHex: '#D9B77A',
    keepsPinkBowVisible: true,
    setId: 'botanist-greenhouse-set',
  },
  {
    id: 'botanist-jacket',
    name: 'Greenhouse Olive Jacket',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 55,
    description:
      'Olive duck-canvas garden jacket with a moss knit collar, two seed pockets, and rolled sleeves.',
    ruDescription: 'Оливковая садовая куртка из плотного хлопка с моховым воротником и карманами для семян.',
    accentHex: '#6B8E23',
    keepsPinkBowVisible: true,
    setId: 'botanist-greenhouse-set',
  },
  {
    id: 'botanist-loupe',
    name: 'Brass Plant Loupe',
    slot: 'face',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Brass-framed plant loupe hanging on a sage cord, with a crystal lens for inspecting sprouting leaves.',
    ruDescription: 'Лупа в латунной оправе на шнурке цвета шалфея для разглядывания листочков.',
    accentHex: '#B7791F',
    keepsPinkBowVisible: true,
    setId: 'botanist-greenhouse-set',
  },
  {
    id: 'botanist-gloves',
    name: 'Leaf-Green Gardening Gloves',
    slot: 'paws',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Leaf-green canvas gardening gauntlets with darker thumb welts and a stitched seed tag ring.',
    ruDescription: 'Салатовые садовые перчатки с тёмной отделкой по краям и биркой для семян.',
    accentHex: '#4D7C0F',
    keepsPinkBowVisible: true,
    setId: 'botanist-greenhouse-set',
  },
  // Night Owl Librarian Set
  {
    id: 'librarian-cardigan',
    name: 'Night Owl Knit Cardigan',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 55,
    description:
      'Midnight-navy cable-knit cardigan with a lavender ribbed placket, deep patch pockets, and horn buttons.',
    ruDescription: 'Тёмно-синий вязаный кардиган с лавандовой планкой, глубокими карманами и пуговицами.',
    accentHex: '#312E81',
    keepsPinkBowVisible: true,
    setId: 'night-owl-librarian-set',
  },
  {
    id: 'librarian-glasses',
    name: 'Round Reading Spectacles',
    slot: 'face',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Thin gold round reading lenses with lavender-tinted glass and neat librarian chains on the temples.',
    ruDescription: 'Круглые очки-кругляши в тонкой золотой оправе с лавандовыми линзами.',
    accentHex: '#9333EA',
    keepsPinkBowVisible: true,
    setId: 'night-owl-librarian-set',
  },
  {
    id: 'librarian-tassel-scarf',
    name: 'Bookmark Tassel Scarf',
    slot: 'neck',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    description:
      'Velvet bookmark-style neck ribbon in plum with long golden tassel ends and a small embossed owl clasp.',
    ruDescription: 'Лента-закладка цвета сливы с золотыми кисточками и застёжкой-совой.',
    accentHex: '#6B21A8',
    keepsPinkBowVisible: true,
    setId: 'night-owl-librarian-set',
  },
  {
    id: 'librarian-bookstack',
    name: 'Stacks of Books Quiver',
    slot: 'back',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description:
      'Leaning tower of three leather-bound books with gilded spines and a bookmark ribbon strapped to the back.',
    ruDescription: 'Стопка из трёх кожаных книг с золотыми корешками и закладками за спиной.',
    accentHex: '#7C2D12',
    keepsPinkBowVisible: true,
    setId: 'night-owl-librarian-set',
  },
  // Retro Courier Set
  {
    id: 'courier-cap',
    name: 'Retro Courier Cap',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 30,
    description:
      'Sky-blue retro cycling cap with a curved short visor, cream piping, and a tiny winged-post patch.',
    ruDescription: 'Голубая ретро-кепка курьера с коротким козырьком, светлым кантом и нашивкой Почты.',
    accentHex: '#7DD3FC',
    keepsPinkBowVisible: true,
    setId: 'retro-courier-set',
  },
  {
    id: 'courier-windbreaker',
    name: 'Peach Pastel Windbreaker',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description:
      'Pastel peach-and-sky windbreaker with a zip placket, snap collar, reflective stripes, and roomy sleeves.',
    ruDescription: 'Ветровка пастельного персиково-голубого цвета на молнии со светоотражающей полосой.',
    accentHex: '#FDBA74',
    keepsPinkBowVisible: true,
    setId: 'retro-courier-set',
  },
  {
    id: 'courier-satchel',
    name: 'Crossbody Parcel Satchel',
    slot: 'back',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description:
      'Tan canvas mail satchel worn across the shoulder with twin buckles, stitched flap, and an airmail stripe.',
    ruDescription: 'Почтовая сумка цвета охры через плечо с двумя пряжками и авиационной полосой.',
    accentHex: '#C2410C',
    keepsPinkBowVisible: true,
    setId: 'retro-courier-set',
  },
  {
    id: 'courier-cuffs',
    name: 'Retro Couriers Straps',
    slot: 'paws',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Twin ribbed cuff straps in coral and sky with a small buckle loop for high-speed deliveries.',
    ruDescription: 'Парные манжеты-фиксаторы кораллового и небесного цвета с маленькими пряжками.',
    accentHex: '#F87171',
    keepsPinkBowVisible: true,
    setId: 'retro-courier-set',
  },
  // Rainy Day Commuter Set
  {
    id: 'rainy-hood',
    name: 'Raincloud Hood with Ears',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Glossy storm-blue rain hood with plush-lined chin strap and tiny rounded ear pockets that frame the cat’s ears.',
    ruDescription: 'Синий дождевой капюшон с ушками и мягкой подкладкой, не скрывающий кошачьих ушек.',
    accentHex: '#1E40AF',
    keepsPinkBowVisible: true,
    setId: 'rainy-day-commuter-set',
  },
  {
    id: 'rainy-slicker',
    name: 'Storm Commuter Slicker',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description:
      'Mist-blue rain slicker with a wide storm placket, sealed snap pockets, reflective hem, and droplet sheen.',
    ruDescription: 'Дождевик небесно-серого цвета с широкой планкой, кнопками, светящимся кантом и водоотталкивающим блеском.',
    accentHex: '#38BDF8',
    keepsPinkBowVisible: true,
    setId: 'rainy-day-commuter-set',
  },
  {
    id: 'rainy-umbrella',
    name: 'Pocket Umbrella Charm',
    slot: 'back',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Folded lemon-yellow pocket umbrella strapped diagonally across the back with a curved wooden handle.',
    ruDescription: 'Сложенный лимонный зонтик-аксессуар за спиной с изогнутой деревянной ручкой.',
    accentHex: '#FDE047',
    keepsPinkBowVisible: true,
    setId: 'rainy-day-commuter-set',
  },
  {
    id: 'rainy-cuffs',
    name: 'Rubber Rain Cuffs',
    slot: 'paws',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Splash-proof rubber storm cuffs in cool grey with yellow snap tabs and a glittering water-resistant finish.',
    ruDescription: 'Резиновые дождевые манжеты с жёлтыми кнопками и блестящим водостойким покрытием.',
    accentHex: '#64748B',
    keepsPinkBowVisible: true,
    setId: 'rainy-day-commuter-set',
  },
  // Cinema Director Set
  {
    id: 'director-beret',
    name: 'Director Notebook Beret',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Slate-indigo director beret with a crimson band, a small brass clapboard pin, and a jaunty studio tilt.',
    ruDescription: 'Сине-серый берет режиссёра с алым кантом и латунным значком-хлопушкой.',
    accentHex: '#4C1D95',
    keepsPinkBowVisible: true,
    setId: 'cinema-director-set',
  },
  {
    id: 'director-vest',
    name: 'Director Utility Vest',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 55,
    description:
      'Charcoal utility vest with four bellows pockets, brass snap buttons, a slate lining, and rolled shoulder seams.',
    ruDescription: 'Утилитарный жилет режиссёра с четырьмя накладными карманами, латунными кнопками и подкладкой.',
    accentHex: '#1F2937',
    keepsPinkBowVisible: true,
    setId: 'cinema-director-set',
  },
  {
    id: 'director-clapper',
    name: 'Clapperboard & Megaphone',
    slot: 'neck',
    rarity: 'uncommon',
    source: 'shop',
    price: 35,
    description:
      'Black-and-white striped director clapperboard on a crossbody strap with a brass speaker-megaphone charm.',
    ruDescription: 'Хлопушка в чёрно-белую полоску на ремне с латунным рупором-подвеской.',
    accentHex: '#111827',
    keepsPinkBowVisible: true,
    setId: 'cinema-director-set',
  },
  {
    id: 'director-cuffs',
    name: 'Director Cuff Braces',
    slot: 'paws',
    rarity: 'common',
    source: 'shop',
    price: 20,
    description:
      'Crisp white directors cuffs with black clapperboard stripes and gold button studs on both paws.',
    ruDescription: 'Белые манжеты режиссёра с чёрной полосой и золотыми пуговками на обеих лапках.',
    accentHex: '#F8FAFC',
    keepsPinkBowVisible: true,
    setId: 'cinema-director-set',
  },
  // Bumblebee Cat Set
  {
    id: 'bumblebee-hood',
    name: 'Bumblebee Hood with Antennae',
    slot: 'head',
    rarity: 'uncommon',
    source: 'shop',
    price: 40,
    description:
      'Sunny-yellow hood with two springy black-tipped antennae and open ear pockets so the cat’s own ears stay visible.',
    ruDescription: 'Жёлтый капюшон-пчёлка с двумя усиками на пружинках и открытыми ушками котика.',
    accentHex: '#FACC15',
    keepsPinkBowVisible: true,
    setId: 'bumblebee-cat-set',
  },
  {
    id: 'bumblebee-sweater',
    name: 'Bumblebee Striped Sweater',
    slot: 'top',
    rarity: 'rare',
    source: 'shop',
    price: 50,
    description:
      'Soft bee-yellow knit sweater with bold charcoal stripes, ribbed hem, and buzzy little wrist bands.',
    ruDescription: 'Мягкий жёлто-чёрный полосатый свитер с рубчатой резинкой и манжетками.',
    accentHex: '#FDE047',
    keepsPinkBowVisible: true,
    setId: 'bumblebee-cat-set',
  },
  {
    id: 'bumblebee-collar',
    name: 'Fluffy Bumblebee Collar',
    slot: 'neck',
    rarity: 'common',
    source: 'shop',
    price: 25,
    description:
      'Fluffy cotton-white cloud collar with a tiny embroidered honeybee brooch at the throat.',
    ruDescription: 'Пушистый белый воротник-облако с маленькой вышитой пчёлкой у горлышка.',
    accentHex: '#FFFFFF',
    keepsPinkBowVisible: true,
    setId: 'bumblebee-cat-set',
  },
  {
    id: 'bumblebee-wings',
    name: 'Translucent Bee Wings',
    slot: 'back',
    rarity: 'rare',
    source: 'shop',
    price: 45,
    description:
      'Pair of delicate translucent wings with amber veins and soft glow, perched above the tail like a real bumblebee.',
    ruDescription: 'Полупрозрачные крылышки пчёлки с янтарными прожилками и мягким свечением за спиной.',
    accentHex: '#A5F3FC',
    keepsPinkBowVisible: true,
    setId: 'bumblebee-cat-set',
  },
  // ===== Animated Legendary Sets (2 sets x 4 pieces, 4 distinct slots each) =====
  // Cinder Knight Set (Legendary)
  {
    id: 'cinder-helmet',
    name: 'Cinder Knight Helm',
    ruName: 'Шлем огненного рыцаря',
    esName: 'Yelmo de Ceniza',
    slot: 'head',
    rarity: 'legendary',
    source: 'shop',
    price: 75,
    description:
      'Dark forged knight helm with sculpted ear cutouts and a softly glowing ember crest between the ears.',
    ruDescription:
      'Тёмный рыцарский шлем с прорезями под уши и тлеющим огненным гребнем между ушками.',
    esDescription:
      'Yelmo oscuro forjado con aberturas para las orejas y una cresta de brasas encendida.',
    accentHex: '#F97316',
    keepsPinkBowVisible: true,
    setId: 'cinder-knight-set',
  },
  {
    id: 'cinder-cloak',
    name: 'Molten Ember Cloak',
    ruName: 'Плащ с лавой и искрами',
    esName: 'Capa de Lava y Chispas',
    slot: 'back',
    rarity: 'legendary',
    source: 'shop',
    price: 85,
    description:
      'Animated charred mantle streaked with flowing magma veins, bronze clasps, and drifting sparks.',
    ruDescription:
      'Анимированный тёмный плащ с перетекающей лавой, бронзовыми застёжками и взлетающими искрами.',
    esDescription:
      'Capa animada con vetas de lava en movimiento, broches de bronce y chispas flotantes.',
    accentHex: '#EA580C',
    keepsPinkBowVisible: true,
    setId: 'cinder-knight-set',
  },
  {
    id: 'cinder-armor',
    name: 'Magma Plate Armor',
    ruName: 'Тёмная броня с магмой',
    esName: 'Armadura de Magma',
    slot: 'top',
    rarity: 'legendary',
    source: 'shop',
    price: 95,
    description:
      'Obsidian steel cuirass etched with pulsing magma cracks, layered pauldrons, and armored sleeves.',
    ruDescription:
      'Тёмная обсидиановая броня с тлеющими магма-трещинами, наплечниками и бронированными рукавами.',
    esDescription:
      'Coraza de acero obsidiana con grietas de magma, hombreras y mangas acorazadas.',
    accentHex: '#DC2626',
    keepsPinkBowVisible: true,
    setId: 'cinder-knight-set',
  },
  {
    id: 'cinder-gauntlets',
    name: 'Cinder Iron Gauntlets',
    ruName: 'Огненные рукавицы',
    esName: 'Guanteletes de Ceniza',
    slot: 'paws',
    rarity: 'legendary',
    source: 'shop',
    price: 60,
    description:
      'Forged dark-iron paw gauntlets lined with warm ember trim and raised knuckle plates.',
    ruDescription:
      'Кованые тёмные рукавицы на обе лапки с тлеющей окантовкой и защитными пластинами.',
    esDescription:
      'Guanteletes de hierro oscuro para ambas patas con ribete de brasa y placas protectoras.',
    accentHex: '#FB923C',
    keepsPinkBowVisible: true,
    setId: 'cinder-knight-set',
  },
  // Pond Lily Set (Legendary)
  {
    id: 'lily-crown',
    name: 'Lotus & Leaf Crown',
    ruName: 'Венец из лотоса и листьев',
    esName: 'Corona de Loto y Hojas',
    slot: 'head',
    rarity: 'legendary',
    source: 'shop',
    price: 70,
    description:
      'Softly swaying pink lotus blossom framed by notched lily-pad leaves between the ears.',
    ruDescription:
      'Нежно покачивающийся венец из розового лотоса и листочков кувшинки между ушками.',
    esDescription:
      'Corona de flor de loto rosa y hojas de nenúfar que se balancea suavemente entre las orejas.',
    accentHex: '#F472B6',
    keepsPinkBowVisible: true,
    setId: 'pond-lily-set',
  },
  {
    id: 'lily-shawl',
    name: 'Mint Lotus Shawl',
    ruName: 'Мятная накидка кувшинки',
    esName: 'Capa Menta de Loto',
    slot: 'top',
    rarity: 'legendary',
    source: 'shop',
    price: 85,
    description:
      'Mint-turquoise draped cape shawl with a scalloped rose-petal collar, pearl clasp, and flowing sleeves.',
    ruDescription:
      'Мятно-бирюзовая накидка с розовым лепестковым воротником, жемчужиной и лёгкими рукавами.',
    esDescription:
      'Capa menta turquesa con cuello de pétalos rosas, perla luminosa y mangas ligeras.',
    accentHex: '#2DD4BF',
    keepsPinkBowVisible: true,
    setId: 'pond-lily-set',
  },
  {
    id: 'lily-bracelet',
    name: 'Blossom Dew Bracelets',
    ruName: 'Цветочные браслеты',
    esName: 'Brazaletes Florales',
    slot: 'paws',
    rarity: 'legendary',
    source: 'shop',
    price: 55,
    description:
      'Delicate twin wrist cuffs woven with mint vines, pink lotus blooms, and tiny pearl dewdrops.',
    ruDescription:
      'Нежные цветочные браслеты на обе лапки с мятными листиками, лепестками и бусинами-росинками.',
    esDescription:
      'Delicados brazaletes en ambas patas con hojas menta, flores rosas y pequeñas perlas de rocío.',
    accentHex: '#F9A8D4',
    keepsPinkBowVisible: true,
    setId: 'pond-lily-set',
  },
  {
    id: 'lily-ripple',
    name: 'Pond Ripple & Fireflies',
    ruName: 'Рябь пруда и светлячки',
    esName: 'Ondas y Luciérnagas',
    slot: 'back',
    rarity: 'legendary',
    source: 'shop',
    price: 80,
    description:
      'Animated turquoise water ripple rings trailing a mini lily pad and orbiting pond fireflies.',
    ruDescription:
      'Анимированная рябь пруда за спиной с маленьким листом кувшинки и парящими светлячками.',
    esDescription:
      'Ondas turquesa animadas detrás de la espalda con un nenúfar y luciérnagas orbitales.',
    accentHex: '#14B8A6',
    keepsPinkBowVisible: true,
    setId: 'pond-lily-set',
  },
  ...WAVE2_OUTFIT_CATALOG,
];

export const CAT_OUTFIT_SETS: CatOutfitSetSpec[] = [
  {
    id: 'pastel-cozy-set',
    name: 'Pastel Cozy Studio Set',
    subtitle: 'Mint felt beret, cable-knit pastel cardigan, velvet ruffle collar & plush paw cuffs.',
    ruSubtitle: 'Мятный берет, вязаный кардиган, плиссированный воротник и мягкие манжеты.',
    accentHex: '#10B981',
    discountPercent: 20,
    itemIds: ['beret', 'pastel-cardigan', 'ruffle-collar', 'pastel-cuffs'],
  },
  {
    id: 'scholar-blazer-set',
    name: 'Scholar Blazer & Tie Set',
    subtitle: 'Navy felt beret, Oxford blazer, striped necktie, professor spectacles & tailored cuffs.',
    ruSubtitle: 'Синий берет, академический блейзер, полосатый галстук, очки и манжеты.',
    accentHex: '#1E3A8A',
    discountPercent: 20,
    itemIds: ['navy-beret', 'scholar-blazer', 'necktie', 'professor-set', 'paw-cuffs'],
  },
  {
    id: 'harbor-sailor-set',
    name: 'Harbor Sailor Set',
    subtitle: 'Canvas sailor cap, harbor pea coat, knotted neckerchief & tailored wrist cuffs.',
    ruSubtitle: 'Бескозырка, морской бушлат, гюйс и белые манжеты.',
    accentHex: '#0284C7',
    discountPercent: 20,
    itemIds: ['sailor-hat', 'sailor-jacket', 'sailor-scarf', 'paw-cuffs'],
  },
  {
    id: 'mountain-explorer-set',
    name: 'Mountain Explorer Set',
    subtitle: 'Highland trail hat, field jacket, walkie-talkie strap & school backpack.',
    ruSubtitle: 'Походная шляпа, куртка исследователя, рация и рюкзак.',
    accentHex: '#C2410C',
    discountPercent: 20,
    itemIds: ['explorer-hat', 'mountain-vest', 'walkie-strap', 'explorer-pack'],
  },
  {
    id: 'detective-trench-set',
    name: 'Meowsleuth Detective Set',
    subtitle: 'Checkered deerstalker cap, belted trench coat, brass loupe & tailored cuffs.',
    ruSubtitle: 'Твидовая кепка сыщика, тренчкот с поясом, лупа и манжеты.',
    accentHex: '#B45309',
    discountPercent: 20,
    itemIds: ['detective-cap', 'detective-trench', 'detective-loupe', 'paw-cuffs'],
  },
  {
    id: 'bakery-barista-set',
    name: 'Bakery Barista Set',
    subtitle: 'Cream baker beret, cargo-pocket apron, steel whisk & latte strap, butter-cream cuffs.',
    ruSubtitle: 'Кремовый берет пекаря, фартук с карманом, венчик с чашкой и мягкие манжеты.',
    accentHex: '#B48455',
    discountPercent: 20,
    itemIds: ['barista-beret', 'barista-apron', 'barista-whisk', 'barista-cuffs'],
  },
  {
    id: 'botanist-greenhouse-set',
    name: 'Botanist Greenhouse Set',
    subtitle: 'Woven straw sun hat, olive canvas jacket, brass plant loupe & leaf-green gardening gloves.',
    ruSubtitle: 'Соломенная шляпа, оливковая куртка, латунная лупа и садовые перчатки.',
    accentHex: '#6B8E23',
    discountPercent: 20,
    itemIds: ['botanist-hat', 'botanist-jacket', 'botanist-loupe', 'botanist-gloves'],
  },
  {
    id: 'night-owl-librarian-set',
    name: 'Night Owl Librarian Set',
    subtitle: 'Midnight-navy knit cardigan, round gold spectacles, bookmark-tassel scarf & a stack of books.',
    ruSubtitle: 'Тёмно-синий кардиган, круглые очки, шарф-закладка с кисточкой и стопка книг.',
    accentHex: '#6B21A8',
    discountPercent: 20,
    itemIds: ['librarian-cardigan', 'librarian-glasses', 'librarian-tassel-scarf', 'librarian-bookstack'],
  },
  {
    id: 'retro-courier-set',
    name: 'Retro Courier Set',
    subtitle: 'Sky-blue courier cap, peach pastel windbreaker, crossbody parcel satchel & retro cuff straps.',
    ruSubtitle: 'Ретро-кепка курьера, персиковая ветровка, почтовая сумка через плечо и манжеты-фиксаторы.',
    accentHex: '#F59E0B',
    discountPercent: 20,
    itemIds: ['courier-cap', 'courier-windbreaker', 'courier-satchel', 'courier-cuffs'],
  },
  {
    id: 'rainy-day-commuter-set',
    name: 'Rainy Day Commuter Set',
    subtitle: 'Glossy rain hood with ears, storm-blue slicker, folded umbrella charm & rubber rain cuffs.',
    ruSubtitle: 'Капюшон с ушками, плащ-дождевик, зонтик-аксессуар и резиновые манжеты.',
    accentHex: '#38BDF8',
    discountPercent: 20,
    itemIds: ['rainy-hood', 'rainy-slicker', 'rainy-umbrella', 'rainy-cuffs'],
  },
  {
    id: 'cinema-director-set',
    name: 'Cinema Director Set',
    subtitle: 'Indigo director beret, pocketed utility vest, clapperboard strap & crisp white cuffs.',
    ruSubtitle: 'Берет режиссёра, жилет с карманами, хлопушка на ремне и белые манжеты.',
    accentHex: '#4C1D95',
    discountPercent: 20,
    itemIds: ['director-beret', 'director-vest', 'director-clapper', 'director-cuffs'],
  },
  {
    id: 'bumblebee-cat-set',
    name: 'Bumblebee Cat Set',
    subtitle: 'Sunny hood with antennae, striped bee sweater, fluffy white collar & translucent wings.',
    ruSubtitle: 'Жёлтый капюшон с усиками, полосатый свитер, белый пушистый воротник и полупрозрачные крылышки.',
    accentHex: '#FACC15',
    discountPercent: 20,
    itemIds: ['bumblebee-hood', 'bumblebee-sweater', 'bumblebee-collar', 'bumblebee-wings'],
  },
  {
    id: 'cinder-knight-set',
    name: 'Cinder Knight Set',
    ruName: 'Огненный рыцарь',
    esName: 'Caballero de Ceniza',
    subtitle:
      'Ear-slit ember helm, animated lava cloak with sparks, magma-cracked dark armor & forged gauntlets.',
    ruSubtitle:
      'Шлем с прорезями под уши и гребнем, плащ с перетекающей лавой и искрами, броня с магмой и рукавицы.',
    esSubtitle:
      'Yelmo con crestas de brasa, capa animada de lava y chispas, armadura de magma y guanteletes.',
    accentHex: '#F97316',
    discountPercent: 20,
    itemIds: ['cinder-helmet', 'cinder-cloak', 'cinder-armor', 'cinder-gauntlets'],
  },
  {
    id: 'pond-lily-set',
    name: 'Pond Lily Set',
    ruName: 'Кувшинка',
    esName: 'Lirio de Estanque',
    subtitle:
      'Swaying lotus & leaf crown, mint-turquoise shawl with rose collar & pearl, floral bracelets & pond ripple fireflies.',
    ruSubtitle:
      'Венец из лотоса, мятная накидка с розовым воротником и жемчужиной, цветочные браслеты, рябь пруда и светлячки.',
    esSubtitle:
      'Corona de loto, capa menta con collar rosa y perla, brazaletes florales, ondas de agua y luciérnagas.',
    accentHex: '#2DD4BF',
    discountPercent: 20,
    itemIds: ['lily-crown', 'lily-shawl', 'lily-bracelet', 'lily-ripple'],
  },
  ...WAVE2_OUTFIT_SETS,
];

const VALID_OUTFIT_ID_SET = new Set<string>(CAT_OUTFIT_CATALOG.map((o) => o.id));

/**
 * The 9 themed boutique sets added on top of the original 5 curated sets.
 * They are premium cosmetics sold through the shop only: mystery crate rolls,
 * referral gifts and Meowland chest drops must not include them, otherwise the
 * bundle price (and the shop purchase) would be bypassed by free drops.
 */
export const BOUTIQUE_OUTFIT_SET_ITEM_IDS: ReadonlySet<string> = new Set(
  CAT_OUTFIT_SETS.filter((s) =>
    [
      'bakery-barista-set',
      'botanist-greenhouse-set',
      'night-owl-librarian-set',
      'retro-courier-set',
      'rainy-day-commuter-set',
      'cinema-director-set',
      'bumblebee-cat-set',
      'cinder-knight-set',
      'pond-lily-set',
    ].includes(s.id)
  ).flatMap((s) => s.itemIds)
);

export function isBoutiqueOutfitSetItem(id: string): boolean {
  return BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(id);
}

/**
 * Catalog slice eligible for free mystery drops (social crates, referral gifts,
 * Meowland chests). Milestone exclusives, boutique set pieces, and Wave 2 shop-only
 * set items are excluded; everything else (including new Wave 2 chest exclusives)
 * participates in weighted drops.
 */
export const MYSTERY_DROP_ELIGIBLE_CATALOG: ReadonlyArray<CatOutfitItem> = CAT_OUTFIT_CATALOG.filter(
  (item) =>
    item.source !== 'milestone' &&
    !BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(item.id) &&
    !WAVE2_SHOP_SET_EXCLUSIVE_ITEM_IDS.has(item.id)
);

export function isValidCatOutfitId(id: string): id is CatOutfitId {
  return VALID_OUTFIT_ID_SET.has(id);
}

export function shouldShowPinkSignatureBow(
  persona: CatPersonaId,
  equippedOutfits: CatOutfitId[]
): boolean {
  if (persona !== 'pink-teacher') return false;
  for (const id of equippedOutfits) {
    const item = CAT_OUTFIT_CATALOG.find((o) => o.id === id);
    if (item && !item.keepsPinkBowVisible) {
      return false;
    }
  }
  return true;
}

export function resolveEffectiveEquippedOutfits(progress: UserProgress): CatOutfitId[] {
  const set = new Set<CatOutfitId>(
    (progress.equippedOutfitIds ?? []).filter((id) => isValidCatOutfitId(id))
  );
  if (progress.professorAccessories) {
    set.add('professor-set');
  }
  return Array.from(set);
}

export function selectCatPersonaInProgress(
  prev: UserProgress,
  persona: CatPersonaId
): UserProgress {
  if (prev.activeCatPersona === persona) return prev;
  return {
    ...prev,
    activeCatPersona: persona,
  };
}

function resolveOwnedSet(prev: UserProgress): Set<CatOutfitId> {
  const owned = new Set<CatOutfitId>(
    (prev.ownedOutfitIds ?? []).filter((id) => isValidCatOutfitId(id))
  );
  if (prev.professorAccessories) {
    owned.add('professor-set');
  }
  return owned;
}

function equipWithSlotExclusion(
  current: CatOutfitId[],
  targetItem: CatOutfitItem
): CatOutfitId[] {
  // Each slot ('head', 'face', 'neck', 'top', 'paws', 'back') holds at most one active outfit to avoid clipping
  const next = current.filter((id) => {
    if (id === targetItem.id) return false;
    const existing = CAT_OUTFIT_CATALOG.find((o) => o.id === id);
    return existing?.slot !== targetItem.slot;
  });
  next.push(targetItem.id);
  return next;
}

function equipManyWithSlotExclusion(
  current: CatOutfitId[],
  targetItems: CatOutfitItem[]
): CatOutfitId[] {
  let next = [...current];
  for (const item of targetItems) {
    next = equipWithSlotExclusion(next, item);
  }
  return next;
}

export function isOutfitPurchasableWithCoins(item: CatOutfitItem): boolean {
  return item.source === 'shop' && item.price > 0;
}

export function purchaseOutfitInProgress(
  prev: UserProgress,
  outfitId: CatOutfitId
): { nextProgress: UserProgress; purchased: boolean; reason?: string } {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === outfitId);
  if (!item) {
    return { nextProgress: prev, purchased: false, reason: 'Outfit not found.' };
  }

  const owned = resolveOwnedSet(prev);

  if (owned.has(outfitId)) {
    // Already owned — toggle equip instead
    return {
      nextProgress: toggleEquipOutfitInProgress(prev, outfitId),
      purchased: false,
      reason: 'Already owned.',
    };
  }

  if (item.source === 'milestone') {
    const evalRes = evaluateShopUnlock(prev, item.unlockCondition);
    if (!evalRes.unlocked) {
      return {
        nextProgress: prev,
        purchased: false,
        reason: formatShopUnlockReason(item.unlockCondition),
      };
    }

    const claimKey = `milestone-outfit:${outfitId}`;
    const { nextClaimedRewardIds } = claimUnlockedRewardIdempotent(
      prev.claimedRewardIds,
      claimKey
    );
    owned.add(outfitId);
    const nextEquipped = equipWithSlotExclusion(
      resolveEffectiveEquippedOutfits(prev),
      item
    );

    return {
      nextProgress: {
        ...prev,
        ownedOutfitIds: Array.from(owned),
        equippedOutfitIds: nextEquipped,
        professorAccessories: nextEquipped.includes('professor-set'),
        claimedRewardIds: nextClaimedRewardIds,
      },
      purchased: true,
    };
  }

  if (item.source === 'chest' || !isOutfitPurchasableWithCoins(item)) {
    return {
      nextProgress: prev,
      purchased: false,
      reason: 'Unlock from Meowland & milestone treasure chests.',
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < item.price) {
    return {
      nextProgress: prev,
      purchased: false,
      reason: `Need ${item.price - currentCoins} more coins.`,
    };
  }

  owned.add(outfitId);
  const nextEquipped = equipWithSlotExclusion(
    resolveEffectiveEquippedOutfits(prev),
    item
  );

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - item.price,
      ownedOutfitIds: Array.from(owned),
      equippedOutfitIds: nextEquipped,
      professorAccessories: nextEquipped.includes('professor-set'),
    },
    purchased: true,
  };
}

export function grantOwnedOutfitInProgress(
  prev: UserProgress,
  outfitId: CatOutfitId,
  equipNow = false
): { nextProgress: UserProgress; newlyUnlocked: boolean } {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === outfitId);
  if (!item) return { nextProgress: prev, newlyUnlocked: false };
  const owned = resolveOwnedSet(prev);
  const alreadyOwned = owned.has(outfitId);
  owned.add(outfitId);

  const currentEquipped = resolveEffectiveEquippedOutfits(prev);
  const nextEquipped = equipNow
    ? equipWithSlotExclusion(currentEquipped, item)
    : currentEquipped;

  return {
    nextProgress: {
      ...prev,
      ownedOutfitIds: Array.from(owned),
      equippedOutfitIds: nextEquipped,
      professorAccessories: nextEquipped.includes('professor-set'),
    },
    newlyUnlocked: !alreadyOwned,
  };
}

export function toggleEquipOutfitInProgress(
  prev: UserProgress,
  outfitId: CatOutfitId
): UserProgress {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === outfitId);
  if (!item) return prev;

  const owned = resolveOwnedSet(prev);
  if (!owned.has(outfitId)) {
    return prev;
  }

  const currentEquipped = resolveEffectiveEquippedOutfits(prev);
  const isEquipped = currentEquipped.includes(outfitId);
  const nextEquipped = isEquipped
    ? currentEquipped.filter((id) => id !== outfitId)
    : equipWithSlotExclusion(currentEquipped, item);

  return {
    ...prev,
    ownedOutfitIds: Array.from(owned),
    equippedOutfitIds: nextEquipped,
    professorAccessories: nextEquipped.includes('professor-set'),
  };
}

export function previewOutfitWithEquipped(
  equippedOutfits: CatOutfitId[],
  previewOutfitId: CatOutfitId | null
): CatOutfitId[] {
  if (!previewOutfitId) return equippedOutfits;
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === previewOutfitId);
  if (!item) return equippedOutfits;
  return equipWithSlotExclusion(equippedOutfits, item);
}

export function previewOutfitSetWithEquipped(
  equippedOutfits: CatOutfitId[],
  setId: CatOutfitSetId | null
): CatOutfitId[] {
  if (!setId) return equippedOutfits;
  const setSpec = CAT_OUTFIT_SETS.find((s) => s.id === setId);
  if (!setSpec) return equippedOutfits;
  const items = setSpec.itemIds
    .map((id) => CAT_OUTFIT_CATALOG.find((o) => o.id === id))
    .filter((item): item is CatOutfitItem => Boolean(item));
  return equipManyWithSlotExclusion(equippedOutfits, items);
}

export function getOutfitSetQuote(
  progress: UserProgress,
  setId: CatOutfitSetId
): CatOutfitSetQuote | null {
  const set = CAT_OUTFIT_SETS.find((s) => s.id === setId);
  if (!set) return null;

  const items = set.itemIds
    .map((id) => CAT_OUTFIT_CATALOG.find((o) => o.id === id))
    .filter((item): item is CatOutfitItem => Boolean(item));

  const ownedSet = resolveOwnedSet(progress);
  const equippedSet = new Set(resolveEffectiveEquippedOutfits(progress));

  const ownedIds: CatOutfitId[] = [];
  const missingIds: CatOutfitId[] = [];
  const purchasableMissingIds: CatOutfitId[] = [];
  const blockedMissingIds: CatOutfitId[] = [];
  let fullRetailPrice = 0;
  let missingRetailPrice = 0;

  for (const item of items) {
    const purchasable = isOutfitPurchasableWithCoins(item);
    if (purchasable) {
      fullRetailPrice += item.price;
    }
    if (ownedSet.has(item.id)) {
      ownedIds.push(item.id);
    } else {
      missingIds.push(item.id);
      if (purchasable) {
        purchasableMissingIds.push(item.id);
        missingRetailPrice += item.price;
      } else {
        blockedMissingIds.push(item.id);
      }
    }
  }

  const multiplier = Math.max(0.1, 1 - set.discountPercent / 100);
  const fullBundlePrice =
    fullRetailPrice === 0 ? 0 : Math.max(1, Math.round(fullRetailPrice * multiplier));
  const missingBundlePrice =
    purchasableMissingIds.length === 0
      ? 0
      : Math.max(1, Math.round(missingRetailPrice * multiplier));

  return {
    set,
    items,
    ownedIds,
    missingIds,
    purchasableMissingIds,
    blockedMissingIds,
    isBundlePurchasable: purchasableMissingIds.length > 0 && blockedMissingIds.length === 0,
    fullRetailPrice,
    fullBundlePrice,
    missingRetailPrice,
    missingBundlePrice,
    savings: Math.max(0, missingRetailPrice - missingBundlePrice),
    isFullyOwned: missingIds.length === 0,
    isFullyEquipped: items.every((item) => equippedSet.has(item.id)),
  };
}

export function purchaseOutfitSetInProgress(
  prev: UserProgress,
  setId: CatOutfitSetId
): {
  nextProgress: UserProgress;
  purchased: boolean;
  purchasedCount: number;
  coinsSpent: number;
  reason?: string;
} {
  const quote = getOutfitSetQuote(prev, setId);
  if (!quote) {
    return {
      nextProgress: prev,
      purchased: false,
      purchasedCount: 0,
      coinsSpent: 0,
      reason: 'Outfit set not found.',
    };
  }

  if (quote.isFullyOwned) {
    return {
      nextProgress: equipOutfitSetInProgress(prev, setId),
      purchased: false,
      purchasedCount: 0,
      coinsSpent: 0,
      reason: 'Already owned.',
    };
  }

  if (quote.purchasableMissingIds.length === 0 || quote.missingBundlePrice <= 0) {
    return {
      nextProgress: prev,
      purchased: false,
      purchasedCount: 0,
      coinsSpent: 0,
      reason: 'Unlock chest or milestone exclusives via play first.',
    };
  }

  const currentCoins = prev.coins ?? 0;
  if (currentCoins < quote.missingBundlePrice) {
    return {
      nextProgress: prev,
      purchased: false,
      purchasedCount: 0,
      coinsSpent: 0,
      reason: `Need ${quote.missingBundlePrice - currentCoins} more coins.`,
    };
  }

  const owned = resolveOwnedSet(prev);
  const purchasableSet = new Set(quote.purchasableMissingIds);
  for (const id of quote.purchasableMissingIds) {
    owned.add(id);
  }

  const itemsToEquip = quote.items.filter(
    (item) => owned.has(item.id) || purchasableSet.has(item.id)
  );
  const nextEquipped = equipManyWithSlotExclusion(
    resolveEffectiveEquippedOutfits(prev),
    itemsToEquip
  );

  return {
    nextProgress: {
      ...prev,
      coins: currentCoins - quote.missingBundlePrice,
      ownedOutfitIds: Array.from(owned),
      equippedOutfitIds: nextEquipped,
      professorAccessories: nextEquipped.includes('professor-set'),
    },
    purchased: true,
    purchasedCount: quote.purchasableMissingIds.length,
    coinsSpent: quote.missingBundlePrice,
  };
}

export function equipOutfitSetInProgress(
  prev: UserProgress,
  setId: CatOutfitSetId
): UserProgress {
  const quote = getOutfitSetQuote(prev, setId);
  if (!quote || quote.ownedIds.length === 0) return prev;

  const ownedItems = quote.items.filter((item) => quote.ownedIds.includes(item.id));
  const currentEquipped = resolveEffectiveEquippedOutfits(prev);
  const ownedSet = resolveOwnedSet(prev);

  const nextEquipped = quote.isFullyEquipped
    ? currentEquipped.filter((id) => !quote.set.itemIds.includes(id))
    : equipManyWithSlotExclusion(currentEquipped, ownedItems);

  return {
    ...prev,
    ownedOutfitIds: Array.from(ownedSet),
    equippedOutfitIds: nextEquipped,
    professorAccessories: nextEquipped.includes('professor-set'),
  };
}

export function awardCoinsInProgress(
  prev: UserProgress,
  coinsDelta: number
): UserProgress {
  const safeDelta = Math.max(0, Math.round(coinsDelta));
  if (safeDelta <= 0) return prev;
  return {
    ...prev,
    coins: (prev.coins ?? INITIAL_COINS) + safeDelta,
  };
}
