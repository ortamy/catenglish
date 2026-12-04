import type { CatOutfitId, CatPersonaId, UserProgress } from '../types/learning.ts';

export interface CatPersonaOption {
  id: CatPersonaId;
  name: string;
  tagline: string;
  ruTagline: string;
  coatColors: [string, string];
  highlights: string[];
}

export type CatOutfitSlot = 'head' | 'face' | 'neck' | 'back';

export interface CatOutfitItem {
  id: CatOutfitId;
  name: string;
  slot: CatOutfitSlot;
  price: number;
  description: string;
  ruDescription: string;
  accentHex: string;
  keepsPinkBowVisible: boolean;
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
    price: 25,
    description: 'Jaunty mint beret tilted to the right with a plum rim and coral pom-pom.',
    ruDescription: 'Мятный берет художника с коралловым помпоном.',
    accentHex: '#73D5A8',
    keepsPinkBowVisible: true,
  },
  {
    id: 'headphones',
    name: 'Studio Headphones',
    slot: 'head',
    price: 35,
    description: 'Mint cushioned earcups for rhythm and listening missions.',
    ruDescription: 'Мятные студийные наушники для уроков аудирования.',
    accentHex: '#10B981',
    keepsPinkBowVisible: true,
  },
  {
    id: 'professor-set',
    name: 'Professor Glasses & Bow Tie',
    slot: 'face',
    price: 30,
    description: 'Round metal spectacles, bow tie, and classroom pointer stick.',
    ruDescription: 'Круглые очки профессора, бабочка и указка.',
    accentHex: '#1E293B',
    keepsPinkBowVisible: true,
  },
  {
    id: 'pilot-goggles',
    name: 'Pilot Goggles',
    slot: 'face',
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
    price: 20,
    description: 'Crisp crimson-rose satin bow tie with a tiny gold collar pin.',
    ruDescription: 'Нарядная алая бабочка с золотой брошью для особого стиля.',
    accentHex: '#E11D48',
    keepsPinkBowVisible: true,
  },
  {
    id: 'superhero-cape',
    name: 'Superhero Cape',
    slot: 'back',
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
    price: 40,
    description: 'Mint-and-navy school satchel with shoulder straps and brass buckle.',
    ruDescription: 'Школьный рюкзачок с лямками и латунной пряжкой для приключений.',
    accentHex: '#334155',
    keepsPinkBowVisible: true,
  },
  {
    id: 'roman-crest',
    name: 'Roman Centurion Crest',
    slot: 'head',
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
    price: 40,
    description: 'Sleek detective frames with a flip-down brass magnifying loupe.',
    ruDescription: 'Детективные очки с откидной латунной лупой для поиска улик.',
    accentHex: '#0EA5E9',
    keepsPinkBowVisible: true,
  },
  {
    id: 'spiked-collar',
    name: 'Spiked Collar & Tag',
    slot: 'neck',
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
    price: 35,
    description: 'Cross-body explorer strap carrying a mint-and-slate field walkie-talkie.',
    ruDescription: 'Плечевой ремень исследователя с компактной рацией.',
    accentHex: '#10B981',
    keepsPinkBowVisible: true,
  },
  {
    id: 'rocket-booster',
    name: 'Tiny Rocket Booster',
    slot: 'back',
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
    price: 45,
    description: 'Crisp royal-indigo cropped cape emblazoned with a golden star crest.',
    ruDescription: 'Короткий королевский синий плащ с золотым звёздным гербом.',
    accentHex: '#6366F1',
    keepsPinkBowVisible: true,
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

export function purchaseOutfitInProgress(
  prev: UserProgress,
  outfitId: CatOutfitId
): { nextProgress: UserProgress; purchased: boolean; reason?: string } {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === outfitId);
  if (!item) {
    return { nextProgress: prev, purchased: false, reason: 'Outfit not found.' };
  }

  const owned = new Set<CatOutfitId>(
    (prev.ownedOutfitIds ?? []).filter((id) => isValidCatOutfitId(id))
  );
  if (prev.professorAccessories) {
    owned.add('professor-set');
  }

  if (owned.has(outfitId)) {
    // Already owned — toggle equip instead
    return {
      nextProgress: toggleEquipOutfitInProgress(prev, outfitId),
      purchased: false,
      reason: 'Already owned.',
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

function equipWithSlotExclusion(
  current: CatOutfitId[],
  targetItem: CatOutfitItem
): CatOutfitId[] {
  // Each slot ('head', 'face', 'neck', 'back') holds at most one active outfit to avoid clipping
  const next = current.filter((id) => {
    if (id === targetItem.id) return false;
    const existing = CAT_OUTFIT_CATALOG.find((o) => o.id === id);
    return existing?.slot !== targetItem.slot;
  });
  next.push(targetItem.id);
  return next;
}

export function toggleEquipOutfitInProgress(
  prev: UserProgress,
  outfitId: CatOutfitId
): UserProgress {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === outfitId);
  if (!item) return prev;

  const owned = new Set<CatOutfitId>(prev.ownedOutfitIds ?? []);
  if (prev.professorAccessories) {
    owned.add('professor-set');
  }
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
