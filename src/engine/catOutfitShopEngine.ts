import type {
  CatItemRarity,
  CatItemSource,
  CatOutfitId,
  CatPersonaId,
  UserProgress,
} from '../types/learning.ts';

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
  | 'detective-trench-set';

export interface CatOutfitUnlockCondition {
  kind: 'cefr-level';
  level: 'A1' | 'A2' | 'B1';
}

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
    cardFrameClass: 'border-slate-200 dark:border-slate-700',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700',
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
    cardFrameClass: 'border-emerald-200/90 dark:border-emerald-800/70',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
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
    cardFrameClass: 'border-sky-300/90 dark:border-sky-700/80 bg-gradient-to-b from-sky-50/45 via-white to-white dark:from-sky-950/20 dark:via-[var(--surface-card)] dark:to-[var(--surface-card)]',
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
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
    cardFrameClass: 'border-purple-300/90 dark:border-purple-700/80 bg-gradient-to-b from-purple-50/45 via-white to-white dark:from-purple-950/20 dark:via-[var(--surface-card)] dark:to-[var(--surface-card)]',
    badgeClass:
      'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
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
    cardFrameClass: 'border-amber-300 dark:border-amber-600/80 bg-gradient-to-b from-amber-50/65 via-white to-white dark:from-amber-950/25 dark:via-[var(--surface-card)] dark:to-[var(--surface-card)]',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700',
    duplicateCoins: 65,
  },
};

export interface CatOutfitItem {
  id: CatOutfitId;
  name: string;
  slot: CatOutfitSlot;
  rarity: CatItemRarity;
  source: CatItemSource;
  unlockCondition?: CatOutfitUnlockCondition;
  price: number;
  description: string;
  ruDescription: string;
  accentHex: string;
  keepsPinkBowVisible: boolean;
  setId?: CatOutfitSetId;
}

export interface CatOutfitSetSpec {
  id: CatOutfitSetId;
  name: string;
  subtitle: string;
  ruSubtitle: string;
  accentHex: string;
  discountPercent: number;
  itemIds: CatOutfitId[];
}

export interface CatOutfitSetQuote {
  set: CatOutfitSetSpec;
  items: CatOutfitItem[];
  ownedIds: CatOutfitId[];
  missingIds: CatOutfitId[];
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
    price: 45,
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
    price: 30,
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
    price: 30,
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
];

const VALID_OUTFIT_ID_SET = new Set<string>(CAT_OUTFIT_CATALOG.map((o) => o.id));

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
    const req = item.unlockCondition?.level ?? 'A1';
    return {
      nextProgress: prev,
      purchased: false,
      reason: `Complete ${req} to unlock.`,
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
  let fullRetailPrice = 0;
  let missingRetailPrice = 0;

  for (const item of items) {
    fullRetailPrice += item.price;
    if (ownedSet.has(item.id)) {
      ownedIds.push(item.id);
    } else {
      missingIds.push(item.id);
      missingRetailPrice += item.price;
    }
  }

  const multiplier = Math.max(0.1, 1 - set.discountPercent / 100);
  const fullBundlePrice = Math.max(1, Math.round(fullRetailPrice * multiplier));
  const missingBundlePrice =
    missingIds.length === 0
      ? 0
      : Math.max(1, Math.round(missingRetailPrice * multiplier));

  return {
    set,
    items,
    ownedIds,
    missingIds,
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
  for (const id of quote.set.itemIds) {
    owned.add(id);
  }

  const nextEquipped = equipManyWithSlotExclusion(
    resolveEffectiveEquippedOutfits(prev),
    quote.items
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
    purchasedCount: quote.missingIds.length,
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
