import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAT_OUTFIT_CATALOG,
  CAT_OUTFIT_SETS,
  CAT_PERSONA_CATALOG,
  CatOutfitSetId,
} from '../engine/catOutfitShopEngine';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import {
  type NewOutfitSetParts,
  updateLegendaryOutfitAnimations,
} from './newOutfitSetsParts';
import {
  type Wave2OutfitSetParts,
  updateWave2OutfitAnimations,
} from './wave2OutfitSetsParts';
import { createSafeWebGLRenderer } from './webglLifecycle';

export interface OutfitThumbnailSpec {
  id: CatOutfitId;
  yaw: number;
  pitch: number;
  roll?: number;
  fitPadding: number;
}

export interface PersonaThumbnailSpec {
  id: CatPersonaId;
  yaw: number;
  pitch: number;
  fitPadding: number;
}

export const OUTFIT_THUMBNAIL_SPECS: Partial<Record<CatOutfitId, OutfitThumbnailSpec>> = {
  'star-crown': { id: 'star-crown', yaw: 0.36, pitch: 0.28, fitPadding: 1.18 },
  'wizard-hat': { id: 'wizard-hat', yaw: 0.44, pitch: 0.18, fitPadding: 1.14 },
  'astro-helmet': { id: 'astro-helmet', yaw: 0.48, pitch: 0.14, fitPadding: 1.14 },
  'bunny-ears': { id: 'bunny-ears', yaw: 0.34, pitch: 0.14, fitPadding: 1.14 },
  beret: { id: 'beret', yaw: -0.45, pitch: 0.26, fitPadding: 1.16 },
  'navy-beret': { id: 'navy-beret', yaw: -0.45, pitch: 0.26, fitPadding: 1.16 },
  'sailor-hat': { id: 'sailor-hat', yaw: 0.38, pitch: 0.2, fitPadding: 1.16 },
  'explorer-hat': { id: 'explorer-hat', yaw: 0.42, pitch: 0.2, fitPadding: 1.15 },
  'detective-cap': { id: 'detective-cap', yaw: 0.48, pitch: 0.2, fitPadding: 1.15 },
  headphones: { id: 'headphones', yaw: 0.56, pitch: 0.18, fitPadding: 1.14 },
  'professor-set': { id: 'professor-set', yaw: 0.28, pitch: 0.14, fitPadding: 1.16 },
  'pilot-goggles': { id: 'pilot-goggles', yaw: 0.42, pitch: 0.22, fitPadding: 1.16 },
  'mint-scarf': { id: 'mint-scarf', yaw: 0.36, pitch: 0.22, fitPadding: 1.16 },
  'dapper-bowtie': { id: 'dapper-bowtie', yaw: 0.24, pitch: 0.14, fitPadding: 1.2 },
  necktie: { id: 'necktie', yaw: 0.3, pitch: 0.16, fitPadding: 1.18 },
  'ruffle-collar': { id: 'ruffle-collar', yaw: 0.34, pitch: 0.26, fitPadding: 1.16 },
  'sailor-scarf': { id: 'sailor-scarf', yaw: 0.42, pitch: 0.22, fitPadding: 1.16 },
  'pastel-cardigan': { id: 'pastel-cardigan', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'scholar-blazer': { id: 'scholar-blazer', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'sailor-jacket': { id: 'sailor-jacket', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'mountain-vest': { id: 'mountain-vest', yaw: 0.42, pitch: 0.16, fitPadding: 1.16 },
  'detective-trench': { id: 'detective-trench', yaw: 0.42, pitch: 0.16, fitPadding: 1.16 },
  'paw-cuffs': { id: 'paw-cuffs', yaw: 0.36, pitch: 0.26, fitPadding: 1.22 },
  'pastel-cuffs': { id: 'pastel-cuffs', yaw: 0.36, pitch: 0.26, fitPadding: 1.22 },
  'superhero-cape': { id: 'superhero-cape', yaw: Math.PI - 0.52, pitch: 0.22, fitPadding: 1.14 },
  'mini-jetpack': { id: 'mini-jetpack', yaw: Math.PI - 0.55, pitch: 0.16, fitPadding: 1.14 },
  'fairy-wings': { id: 'fairy-wings', yaw: Math.PI - 0.48, pitch: 0.18, fitPadding: 1.12 },
  'explorer-pack': { id: 'explorer-pack', yaw: Math.PI - 0.56, pitch: 0.16, fitPadding: 1.14 },
  'roman-crest': { id: 'roman-crest', yaw: 0.54, pitch: 0.16, fitPadding: 1.14 },
  'propeller-beanie': { id: 'propeller-beanie', yaw: 0.42, pitch: 0.22, fitPadding: 1.16 },
  'neon-visor': { id: 'neon-visor', yaw: 0.44, pitch: 0.14, fitPadding: 1.14 },
  'chef-hat': { id: 'chef-hat', yaw: 0.36, pitch: 0.16, fitPadding: 1.14 },
  'monocle-mustache': { id: 'monocle-mustache', yaw: 0.22, pitch: 0.12, fitPadding: 1.16 },
  'star-shades': { id: 'star-shades', yaw: 0.28, pitch: 0.12, fitPadding: 1.16 },
  'detective-loupe': { id: 'detective-loupe', yaw: -0.36, pitch: 0.14, fitPadding: 1.16 },
  'spiked-collar': { id: 'spiked-collar', yaw: 0.36, pitch: 0.22, fitPadding: 1.16 },
  'pearl-necklace': { id: 'pearl-necklace', yaw: 0.3, pitch: 0.22, fitPadding: 1.16 },
  'walkie-strap': { id: 'walkie-strap', yaw: -0.35, pitch: 0.14, fitPadding: 1.14 },
  'rocket-booster': { id: 'rocket-booster', yaw: Math.PI - 0.5, pitch: 0.16, fitPadding: 1.14 },
  'pencil-quiver': { id: 'pencil-quiver', yaw: Math.PI - 0.44, pitch: 0.14, fitPadding: 1.14 },
  'sushi-pillow': { id: 'sushi-pillow', yaw: Math.PI - 0.48, pitch: 0.22, fitPadding: 1.14 },
  'emblem-cape': { id: 'emblem-cape', yaw: Math.PI - 0.36, pitch: 0.18, fitPadding: 1.14 },
  'starlight-beret': { id: 'starlight-beret', yaw: -0.42, pitch: 0.24, fitPadding: 1.16 },
  'prism-scarf': { id: 'prism-scarf', yaw: 0.34, pitch: 0.2, fitPadding: 1.16 },
  'celestial-shades': { id: 'celestial-shades', yaw: 0.28, pitch: 0.12, fitPadding: 1.16 },
  'a1-aurora-crown': { id: 'a1-aurora-crown', yaw: 0.36, pitch: 0.24, fitPadding: 1.16 },
  'a2-celestial-cape': { id: 'a2-celestial-cape', yaw: Math.PI - 0.5, pitch: 0.2, fitPadding: 1.14 },
  'b1-sovereign-coat': { id: 'b1-sovereign-coat', yaw: 0.42, pitch: 0.16, fitPadding: 1.16 },
  // 7 new themed sets
  'barista-beret': { id: 'barista-beret', yaw: -0.42, pitch: 0.24, fitPadding: 1.16 },
  'barista-apron': { id: 'barista-apron', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'barista-whisk': { id: 'barista-whisk', yaw: 0.38, pitch: 0.16, fitPadding: 1.15 },
  'barista-cuffs': { id: 'barista-cuffs', yaw: 0.36, pitch: 0.24, fitPadding: 1.2 },
  'botanist-hat': { id: 'botanist-hat', yaw: 0.44, pitch: 0.24, fitPadding: 1.2 },
  'botanist-jacket': { id: 'botanist-jacket', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'botanist-loupe': { id: 'botanist-loupe', yaw: 0.3, pitch: 0.14, fitPadding: 1.18 },
  'botanist-gloves': { id: 'botanist-gloves', yaw: 0.36, pitch: 0.24, fitPadding: 1.2 },
  'librarian-cardigan': { id: 'librarian-cardigan', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'librarian-glasses': { id: 'librarian-glasses', yaw: 0.26, pitch: 0.12, fitPadding: 1.18 },
  'librarian-tassel-scarf': { id: 'librarian-tassel-scarf', yaw: 0.36, pitch: 0.2, fitPadding: 1.16 },
  'librarian-bookstack': { id: 'librarian-bookstack', yaw: Math.PI - 0.5, pitch: 0.2, fitPadding: 1.15 },
  'courier-cap': { id: 'courier-cap', yaw: 0.46, pitch: 0.2, fitPadding: 1.16 },
  'courier-windbreaker': { id: 'courier-windbreaker', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'courier-satchel': { id: 'courier-satchel', yaw: Math.PI - 0.52, pitch: 0.2, fitPadding: 1.15 },
  'courier-cuffs': { id: 'courier-cuffs', yaw: 0.36, pitch: 0.24, fitPadding: 1.2 },
  'rainy-hood': { id: 'rainy-hood', yaw: 0.44, pitch: 0.16, fitPadding: 1.2 },
  'rainy-slicker': { id: 'rainy-slicker', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'rainy-umbrella': { id: 'rainy-umbrella', yaw: Math.PI - 0.46, pitch: 0.2, fitPadding: 1.14 },
  'rainy-cuffs': { id: 'rainy-cuffs', yaw: 0.36, pitch: 0.24, fitPadding: 1.2 },
  'director-beret': { id: 'director-beret', yaw: 0.44, pitch: 0.24, fitPadding: 1.16 },
  'director-vest': { id: 'director-vest', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'director-clapper': { id: 'director-clapper', yaw: 0.36, pitch: 0.16, fitPadding: 1.15 },
  'director-cuffs': { id: 'director-cuffs', yaw: 0.36, pitch: 0.24, fitPadding: 1.2 },
  'bumblebee-hood': { id: 'bumblebee-hood', yaw: 0.46, pitch: 0.16, fitPadding: 1.24 },
  'bumblebee-sweater': { id: 'bumblebee-sweater', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'bumblebee-collar': { id: 'bumblebee-collar', yaw: 0.34, pitch: 0.22, fitPadding: 1.18 },
  'bumblebee-wings': { id: 'bumblebee-wings', yaw: Math.PI - 0.48, pitch: 0.18, fitPadding: 1.14 },
  // 2 animated legendary sets
  'cinder-helmet': { id: 'cinder-helmet', yaw: 0.44, pitch: 0.16, fitPadding: 1.2 },
  'cinder-cloak': { id: 'cinder-cloak', yaw: Math.PI - 0.45, pitch: 0.18, fitPadding: 1.16 },
  'cinder-armor': { id: 'cinder-armor', yaw: 0.42, pitch: 0.16, fitPadding: 1.16 },
  'cinder-gauntlets': { id: 'cinder-gauntlets', yaw: 0.36, pitch: 0.24, fitPadding: 1.22 },
  'lily-crown': { id: 'lily-crown', yaw: 0.38, pitch: 0.26, fitPadding: 1.18 },
  'lily-shawl': { id: 'lily-shawl', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'lily-bracelet': { id: 'lily-bracelet', yaw: 0.36, pitch: 0.24, fitPadding: 1.22 },
  'lily-ripple': { id: 'lily-ripple', yaw: Math.PI - 0.45, pitch: 0.16, fitPadding: 1.16 },
  // Wave 2 outfits (28 items)
  'cloud-tea-beret': { id: 'cloud-tea-beret', yaw: -0.42, pitch: 0.24, fitPadding: 1.16 },
  'cloud-tea-cardigan': { id: 'cloud-tea-cardigan', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'cloud-tea-teapot-charm': { id: 'cloud-tea-teapot-charm', yaw: 0.32, pitch: 0.2, fitPadding: 1.18 },
  'cloud-tea-steam-tray': { id: 'cloud-tea-steam-tray', yaw: Math.PI - 0.46, pitch: 0.2, fitPadding: 1.16 },
  'origami-crane-crest': { id: 'origami-crane-crest', yaw: 0.4, pitch: 0.24, fitPadding: 1.18 },
  'origami-kimono-wrap': { id: 'origami-kimono-wrap', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'origami-ribbon-cuffs': { id: 'origami-ribbon-cuffs', yaw: 0.36, pitch: 0.24, fitPadding: 1.22 },
  'origami-paper-wings': { id: 'origami-paper-wings', yaw: Math.PI - 0.48, pitch: 0.18, fitPadding: 1.14 },
  'dawn-brass-astrolabe': { id: 'dawn-brass-astrolabe', yaw: -0.34, pitch: 0.14, fitPadding: 1.18 },
  'dawn-star-cloak': { id: 'dawn-star-cloak', yaw: Math.PI - 0.44, pitch: 0.18, fitPadding: 1.16 },
  'dawn-compass-collar': { id: 'dawn-compass-collar', yaw: 0.32, pitch: 0.2, fitPadding: 1.18 },
  'dawn-star-mittens': { id: 'dawn-star-mittens', yaw: 0.36, pitch: 0.24, fitPadding: 1.22 },
  'moss-terrace-cap': { id: 'moss-terrace-cap', yaw: 0.42, pitch: 0.22, fitPadding: 1.16 },
  'moss-terrace-sweater': { id: 'moss-terrace-sweater', yaw: 0.4, pitch: 0.16, fitPadding: 1.16 },
  'moss-terrace-scarf': { id: 'moss-terrace-scarf', yaw: 0.36, pitch: 0.22, fitPadding: 1.16 },
  'moss-terrace-planter': { id: 'moss-terrace-planter', yaw: Math.PI - 0.46, pitch: 0.2, fitPadding: 1.16 },
  'sakura-petal-specs': { id: 'sakura-petal-specs', yaw: 0.28, pitch: 0.12, fitPadding: 1.18 },
  'pearl-cat-mask': { id: 'pearl-cat-mask', yaw: 0.28, pitch: 0.12, fitPadding: 1.18 },
  'amber-tea-monocle': { id: 'amber-tea-monocle', yaw: -0.32, pitch: 0.14, fitPadding: 1.18 },
  'cloud-paw-warmers': { id: 'cloud-paw-warmers', yaw: 0.36, pitch: 0.24, fitPadding: 1.22 },
  'moonstone-bangles': { id: 'moonstone-bangles', yaw: 0.36, pitch: 0.24, fitPadding: 1.22 },
  'matcha-bell-ribbon': { id: 'matcha-bell-ribbon', yaw: 0.32, pitch: 0.22, fitPadding: 1.18 },
  'celadon-jade-amulet': { id: 'celadon-jade-amulet', yaw: 0.32, pitch: 0.22, fitPadding: 1.18 },
  'lavender-shawl-wrap': { id: 'lavender-shawl-wrap', yaw: 0.36, pitch: 0.22, fitPadding: 1.16 },
  'kite-wind-pack': { id: 'kite-wind-pack', yaw: Math.PI - 0.48, pitch: 0.18, fitPadding: 1.16 },
  'lantern-firefly-pack': { id: 'lantern-firefly-pack', yaw: Math.PI - 0.48, pitch: 0.18, fitPadding: 1.16 },
  'waffle-beret': { id: 'waffle-beret', yaw: 0.42, pitch: 0.24, fitPadding: 1.16 },
  'aurora-halos': { id: 'aurora-halos', yaw: 0.38, pitch: 0.24, fitPadding: 1.18 },
};

export const PERSONA_THUMBNAIL_SPECS: Record<CatPersonaId, PersonaThumbnailSpec> = {
  classic: { id: 'classic', yaw: 0.34, pitch: 0.1, fitPadding: 1.08 },
  'pink-teacher': { id: 'pink-teacher', yaw: 0.34, pitch: 0.1, fitPadding: 1.08 },
};

export interface ShopThumbnailSet {
  outfits: Partial<Record<CatOutfitId, string>>;
  personas: Partial<Record<CatPersonaId, string>>;
  sets?: Partial<Record<CatOutfitSetId, string>>;
}

let cachedThumbnails: ShopThumbnailSet | null = null;

const NEW_SET_PAW_CUFF_KEY = {
  'barista-cuffs': 'baristaCuffs',
  'botanist-gloves': 'botanistGloves',
  'courier-cuffs': 'courierCuffs',
  'rainy-cuffs': 'rainyCuffs',
  'director-cuffs': 'directorCuffs',
  'cinder-gauntlets': 'cinderGauntlets',
  'lily-bracelet': 'lilyBracelet',
} as const;
type NewSetPawCuffId = keyof typeof NEW_SET_PAW_CUFF_KEY;
const NEW_SET_PAW_CUFF_IDS = new Set<CatOutfitId>(Object.keys(NEW_SET_PAW_CUFF_KEY) as NewSetPawCuffId[]);

const NEW_SET_PART_KEY: Partial<Record<CatOutfitId, readonly ['head' | 'body', keyof NewOutfitSetParts['head'] | keyof NewOutfitSetParts['body']]>> = {
  'barista-beret': ['head', 'baristaBeret'],
  'barista-apron': ['body', 'baristaApron'],
  'barista-whisk': ['body', 'baristaWhisk'],
  'botanist-hat': ['head', 'botanistHat'],
  'botanist-jacket': ['body', 'botanistJacket'],
  'botanist-loupe': ['head', 'botanistLoupe'],
  'librarian-cardigan': ['body', 'librarianCardigan'],
  'librarian-glasses': ['head', 'librarianGlasses'],
  'librarian-tassel-scarf': ['body', 'librarianScarf'],
  'librarian-bookstack': ['body', 'librarianBookstack'],
  'courier-cap': ['head', 'courierCap'],
  'courier-windbreaker': ['body', 'courierWindbreaker'],
  'courier-satchel': ['body', 'courierSatchel'],
  'rainy-hood': ['head', 'rainyHood'],
  'rainy-slicker': ['body', 'rainySlicker'],
  'rainy-umbrella': ['body', 'rainyUmbrella'],
  'director-beret': ['head', 'directorBeret'],
  'director-vest': ['body', 'directorVest'],
  'director-clapper': ['body', 'directorClapper'],
  'bumblebee-hood': ['head', 'bumblebeeHood'],
  'bumblebee-sweater': ['body', 'bumblebeeSweater'],
  'bumblebee-collar': ['body', 'beeCollar'],
  'bumblebee-wings': ['body', 'beeWings'],
  'cinder-helmet': ['head', 'cinderHelmet'],
  'cinder-cloak': ['body', 'cinderCloak'],
  'cinder-armor': ['body', 'cinderArmor'],
  'lily-crown': ['head', 'lilyCrown'],
  'lily-shawl': ['body', 'lilyShawl'],
  'lily-ripple': ['body', 'lilyRipple'],
};

function resolveNewSetPart(
  parts: NewOutfitSetParts,
  id: CatOutfitId
): THREE.Object3D | undefined {
  const entry = NEW_SET_PART_KEY[id];
  if (!entry) return undefined;
  const [where, key] = entry;
  if (where === 'head') {
    return parts.head[key as keyof NewOutfitSetParts['head']];
  }
  return parts.body[key as keyof NewOutfitSetParts['body']];
}

const WAVE2_PAW_CUFF_KEY = {
  'origami-ribbon-cuffs': 'origamiRibbonCuffs',
  'dawn-star-mittens': 'dawnStarMittens',
  'cloud-paw-warmers': 'cloudPawWarmers',
  'moonstone-bangles': 'moonstoneBangles',
} as const;
type Wave2PawCuffId = keyof typeof WAVE2_PAW_CUFF_KEY;
const WAVE2_PAW_CUFF_IDS = new Set<CatOutfitId>(Object.keys(WAVE2_PAW_CUFF_KEY) as Wave2PawCuffId[]);

const WAVE2_PART_KEY: Partial<
  Record<
    CatOutfitId,
    readonly ['head' | 'body', keyof Wave2OutfitSetParts['head'] | keyof Wave2OutfitSetParts['body']]
  >
> = {
  'cloud-tea-beret': ['head', 'cloudTeaBeret'],
  'origami-crane-crest': ['head', 'origamiCraneCrest'],
  'moss-terrace-cap': ['head', 'mossTerraceCap'],
  'waffle-beret': ['head', 'waffleBeret'],
  'aurora-halos': ['head', 'auroraHalos'],
  'dawn-brass-astrolabe': ['head', 'dawnBrassAstrolabe'],
  'sakura-petal-specs': ['head', 'sakuraPetalSpecs'],
  'pearl-cat-mask': ['head', 'pearlCatMask'],
  'amber-tea-monocle': ['head', 'amberTeaMonocle'],
  'cloud-tea-cardigan': ['body', 'cloudTeaCardigan'],
  'origami-kimono-wrap': ['body', 'origamiKimonoWrap'],
  'moss-terrace-sweater': ['body', 'mossTerraceSweater'],
  'cloud-tea-teapot-charm': ['body', 'cloudTeaTeapotCharm'],
  'dawn-compass-collar': ['body', 'dawnCompassCollar'],
  'moss-terrace-scarf': ['body', 'mossTerraceScarf'],
  'matcha-bell-ribbon': ['body', 'matchaBellRibbon'],
  'celadon-jade-amulet': ['body', 'celadonJadeAmulet'],
  'lavender-shawl-wrap': ['body', 'lavenderShawlWrap'],
  'cloud-tea-steam-tray': ['body', 'cloudTeaSteamTray'],
  'origami-paper-wings': ['body', 'origamiPaperWings'],
  'dawn-star-cloak': ['body', 'dawnStarCloak'],
  'moss-terrace-planter': ['body', 'mossTerracePlanter'],
  'kite-wind-pack': ['body', 'kiteWindPack'],
  'lantern-firefly-pack': ['body', 'lanternFireflyPack'],
};

function resolveWave2Part(
  parts: Wave2OutfitSetParts,
  id: CatOutfitId
): THREE.Object3D | undefined {
  const entry = WAVE2_PART_KEY[id];
  if (!entry) return undefined;
  const [where, key] = entry;
  if (where === 'head') {
    return parts.head[key as keyof Wave2OutfitSetParts['head']];
  }
  return parts.body[key as keyof Wave2OutfitSetParts['body']];
}

export function buildIsolatedOutfitObject(
  id: CatOutfitId,
  mats: ReturnType<typeof createCatMaterialLibrary>
): { object: THREE.Object3D; dispose: () => void } {
  const rig = buildCatRig(mats, 'primary');
  rig.applyAppearance({ persona: 'classic', equippedOutfits: [id] });
  if (id === 'owner-architect') return { object: rig.root, dispose: () => rig.dispose() };
  updateLegendaryOutfitAnimations(rig.newSetParts, 0, false, true);
  updateWave2OutfitAnimations(rig.wave2SetParts, 0, false, true);

  const container = new THREE.Group();

  const attachSleevePair = (leftSleeve: THREE.Group, rightSleeve: THREE.Group) => {
    leftSleeve.visible = true;
    rightSleeve.visible = true;
    leftSleeve.position.set(-0.46, 0.58, 0.11);
    rightSleeve.position.set(0.46, 0.58, 0.11);
    container.add(leftSleeve, rightSleeve);
  };

  if (id === 'professor-set') {
    const glasses = rig.root.getObjectByName('ProfessorGlasses');
    const bowtie = rig.root.getObjectByName('ProfessorBowTie');
    const pointer = rig.root.getObjectByName('ProfessorPointer');
    if (glasses) {
      glasses.visible = true;
      glasses.position.set(0, 0.14, -0.44);
      container.add(glasses);
    }
    if (bowtie) {
      bowtie.visible = true;
      bowtie.position.set(-0.02, -0.09, 0.015);
      bowtie.scale.setScalar(1.32);
      container.add(bowtie);
    }
    if (pointer) {
      pointer.visible = true;
      pointer.position.set(0.25, 0.02, 0.02);
      pointer.rotation.set(0.08, 0, -0.48);
      pointer.scale.setScalar(0.55);
      container.add(pointer);
    }
  } else if (id === 'paw-cuffs' || id === 'pastel-cuffs') {
    const leftCuff =
      id === 'paw-cuffs' ? rig.pawCuffsLeftGroup : rig.pastelCuffsLeftGroup;
    const rightCuff =
      id === 'paw-cuffs' ? rig.pawCuffsRightGroup : rig.pastelCuffsRightGroup;
    leftCuff.visible = true;
    rightCuff.visible = true;
    leftCuff.position.set(-0.18, 0, 0);
    leftCuff.rotation.set(0.18, 0, 0.2);
    rightCuff.position.set(0.18, 0, 0);
    rightCuff.rotation.set(0.18, 0, -0.2);
    container.add(leftCuff, rightCuff);
  } else if (NEW_SET_PAW_CUFF_IDS.has(id)) {
    // New themed cuffs: pair.left/right live on leftArm/rightArm in the full rig;
    // reparent them into the thumbnail container so the pair can be framed standalone.
    const pair = rig.newSetParts.pawCuffs[NEW_SET_PAW_CUFF_KEY[id as NewSetPawCuffId]];
    pair.group.visible = true;
    pair.left.visible = true;
    pair.right.visible = true;
    pair.left.position.set(-0.2, 0, 0);
    pair.left.rotation.set(0.18, 0, 0.2);
    pair.right.position.set(0.2, 0, 0);
    pair.right.rotation.set(0.18, 0, -0.2);
    container.add(pair.left, pair.right);
  } else if (WAVE2_PAW_CUFF_IDS.has(id)) {
    const pair = rig.wave2SetParts.pawCuffs[WAVE2_PAW_CUFF_KEY[id as Wave2PawCuffId]];
    pair.group.visible = true;
    pair.left.visible = true;
    pair.right.visible = true;
    pair.left.position.set(-0.2, 0, 0);
    pair.left.rotation.set(0.18, 0, 0.2);
    pair.right.position.set(0.2, 0, 0);
    pair.right.rotation.set(0.18, 0, -0.2);
    container.add(pair.left, pair.right);
  } else { 
    const groupByOutfit: Partial<Record<CatOutfitId, THREE.Object3D>> = {
      'star-crown': rig.starCrownGroup,
      'wizard-hat': rig.wizardHatGroup,
      'astro-helmet': rig.astroHelmetGroup,
      'bunny-ears': rig.bunnyEarsGroup,
      beret: rig.hatGroup,
      'navy-beret': rig.navyBeretGroup,
      'sailor-hat': rig.sailorHatGroup,
      'explorer-hat': rig.explorerHatGroup,
      'detective-cap': rig.detectiveCapGroup,
      headphones: rig.headphonesGroup,
      'pilot-goggles': rig.pilotGogglesGroup,
      'mint-scarf': rig.scarfGroup,
      'dapper-bowtie': rig.dapperBowTieGroup,
      necktie: rig.necktieGroup,
      'ruffle-collar': rig.ruffleCollarGroup,
      'sailor-scarf': rig.sailorScarfGroup,
      'pastel-cardigan': rig.pastelCardiganGroup,
      'scholar-blazer': rig.scholarBlazerGroup,
      'sailor-jacket': rig.sailorJacketGroup,
      'mountain-vest': rig.mountainVestGroup,
      'detective-trench': rig.detectiveTrenchGroup,
      'superhero-cape': rig.capeGroup,
      'mini-jetpack': rig.jetpackGroup,
      'fairy-wings': rig.wingsGroup,
      'explorer-pack': rig.backpackGroup,
      'roman-crest': rig.romanCrestGroup,
      'propeller-beanie': rig.propellerBeanieGroup,
      'neon-visor': rig.neonVisorGroup,
      'chef-hat': rig.chefHatGroup,
      'monocle-mustache': rig.monocleMustacheGroup,
      'star-shades': rig.starShadesGroup,
      'detective-loupe': rig.detectiveLoupeGroup,
      'spiked-collar': rig.spikedCollarGroup,
      'pearl-necklace': rig.pearlNecklaceGroup,
      'walkie-strap': rig.walkieStrapGroup,
      'rocket-booster': rig.rocketBoosterGroup,
      'pencil-quiver': rig.pencilQuiverGroup,
      'sushi-pillow': rig.sushiPillowGroup,
      'emblem-cape': rig.emblemCapeGroup,
      'starlight-beret': rig.starlightBeretGroup,
      'prism-scarf': rig.prismScarfGroup,
      'celestial-shades': rig.celestialShadesGroup,
      'a1-aurora-crown': rig.a1AuroraCrownGroup,
      'a2-celestial-cape': rig.a2CelestialCapeGroup,
      'b1-sovereign-coat': rig.b1SovereignCoatGroup,
    };
    if (id === 'propeller-beanie') {
      rig.propellerRotor.rotation.y = 0.55;
    }
    const newPart = resolveNewSetPart(rig.newSetParts, id) ?? resolveWave2Part(rig.wave2SetParts, id);
    const part = newPart ?? groupByOutfit[id];
    if (part) {
      part.visible = true;
      container.add(part);
    }
    if (id === 'cloud-tea-cardigan') {
      attachSleevePair(rig.wave2SetParts.sleeves.cloudTeaCardiganSleeveL, rig.wave2SetParts.sleeves.cloudTeaCardiganSleeveR);
    } else if (id === 'origami-kimono-wrap') {
      attachSleevePair(rig.wave2SetParts.sleeves.origamiKimonoSleeveL, rig.wave2SetParts.sleeves.origamiKimonoSleeveR);
    } else if (id === 'moss-terrace-sweater') {
      attachSleevePair(rig.wave2SetParts.sleeves.mossTerraceSweaterSleeveL, rig.wave2SetParts.sleeves.mossTerraceSweaterSleeveR);
    } else if (id === 'barista-apron') {
      attachSleevePair(rig.newSetParts.sleeves.baristaApronSleeveL, rig.newSetParts.sleeves.baristaApronSleeveR);
    } else if (id === 'botanist-jacket') {
      attachSleevePair(rig.newSetParts.sleeves.botanistJacketSleeveL, rig.newSetParts.sleeves.botanistJacketSleeveR);
    } else if (id === 'librarian-cardigan') {
      attachSleevePair(rig.newSetParts.sleeves.librarianCardiganSleeveL, rig.newSetParts.sleeves.librarianCardiganSleeveR);
    } else if (id === 'courier-windbreaker') {
      attachSleevePair(rig.newSetParts.sleeves.courierWindbreakerSleeveL, rig.newSetParts.sleeves.courierWindbreakerSleeveR);
    } else if (id === 'rainy-slicker') {
      attachSleevePair(rig.newSetParts.sleeves.rainySlickerSleeveL, rig.newSetParts.sleeves.rainySlickerSleeveR);
    } else if (id === 'director-vest') {
      attachSleevePair(rig.newSetParts.sleeves.directorVestSleeveL, rig.newSetParts.sleeves.directorVestSleeveR);
    } else if (id === 'bumblebee-sweater') {
      attachSleevePair(rig.newSetParts.sleeves.bumblebeeSweaterSleeveL, rig.newSetParts.sleeves.bumblebeeSweaterSleeveR);
    } else if (id === 'cinder-armor') {
      attachSleevePair(rig.newSetParts.sleeves.cinderArmorSleeveL, rig.newSetParts.sleeves.cinderArmorSleeveR);
    } else if (id === 'lily-shawl') {
      attachSleevePair(rig.newSetParts.sleeves.lilyShawlSleeveL, rig.newSetParts.sleeves.lilyShawlSleeveR);
    } else if (id === 'pastel-cardigan') {
      attachSleevePair(rig.pastelCardiganSleeveL, rig.pastelCardiganSleeveR);
    } else if (id === 'scholar-blazer') {
      attachSleevePair(rig.scholarBlazerSleeveL, rig.scholarBlazerSleeveR);
    } else if (id === 'sailor-jacket') {
      attachSleevePair(rig.sailorJacketSleeveL, rig.sailorJacketSleeveR);
    } else if (id === 'mountain-vest') {
      attachSleevePair(rig.mountainVestSleeveL, rig.mountainVestSleeveR);
    } else if (id === 'detective-trench') {
      attachSleevePair(rig.detectiveTrenchSleeveL, rig.detectiveTrenchSleeveR);
    } else if (id === 'b1-sovereign-coat') {
      attachSleevePair(rig.b1SovereignCoatSleeveL, rig.b1SovereignCoatSleeveR);
    }
  }

  return {
    object: container,
    dispose: () => {
      rig.dispose();
    },
  };
}

function frameAndRenderObject(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  object: THREE.Object3D,
  yaw: number,
  pitch: number,
  fitPadding: number,
  width: number,
  height: number
): string {
  const pivot = new THREE.Group();
  pivot.add(object);
  pivot.updateMatrixWorld(true);

  const rawBox = new THREE.Box3().setFromObject(pivot);
  const rawCenter = new THREE.Vector3();
  rawBox.getCenter(rawCenter);
  object.position.sub(rawCenter);

  const displayWrap = new THREE.Group();
  displayWrap.add(pivot);
  displayWrap.rotation.set(pitch, yaw, 0);
  displayWrap.updateMatrixWorld(true);

  const framedBox = new THREE.Box3().setFromObject(displayWrap);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  framedBox.getSize(size);
  framedBox.getCenter(center);

  // Recenter post-rotation so taller/wider tilted hats stay visually centered
  displayWrap.position.sub(center);

  const fovRad = (camera.fov * Math.PI) / 180;
  const aspect = width / height;
  const halfTan = Math.tan(fovRad / 2);
  const fitHeight = (size.y * fitPadding) / (2 * halfTan);
  const fitWidth = (size.x * fitPadding) / (2 * halfTan * aspect);
  const dist = Math.max(0.65, Math.max(fitHeight, fitWidth) + size.z * 0.52);

  camera.position.set(0, 0, dist);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();

  scene.add(displayWrap);
  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  scene.remove(displayWrap);
  return dataUrl;
}

export function getShopThumbnailSet(): ShopThumbnailSet {
  if (cachedThumbnails) return cachedThumbnails;
  if (typeof document === 'undefined') {
    return { outfits: {}, personas: {} };
  }

  const width = 260;
  const height = 200;
  let renderer: THREE.WebGLRenderer | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTex: THREE.Texture | null = null;
  let mats: ReturnType<typeof createCatMaterialLibrary> | null = null;

  renderer = createSafeWebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'default',
  });
  if (!renderer) {
    return { outfits: {}, personas: {} };
  }

  const result: ShopThumbnailSet = { outfits: {}, personas: {}, sets: {} };

  try {
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.68);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.32);
    keyLight.position.set(3.2, 4.8, 4.5);
    const fillLight = new THREE.DirectionalLight(0xd1fae5, 0.48);
    fillLight.position.set(-3.4, 2.4, 2.8);
    const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.52);
    rimLight.position.set(0.8, 3.6, -4.0);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 30);
    mats = createCatMaterialLibrary(1);

    // 1. Render Persona 3D Portraits (Classic Cat & Pink Teacher Cat)
    for (const personaMeta of CAT_PERSONA_CATALOG) {
      const spec = PERSONA_THUMBNAIL_SPECS[personaMeta.id];
      const rig = buildCatRig(mats, 'primary');
      rig.applyAppearance({ persona: personaMeta.id, equippedOutfits: [] });
      rig.headGroup.rotation.set(0.05, -0.06, personaMeta.id === 'pink-teacher' ? 0.07 : -0.04);
      rig.leftArm.rotation.set(-0.18, 0, 0.25);
      rig.rightArm.rotation.set(-0.42, 0, -0.58);
      rig.tailPivot.rotation.set(0.28, 0.34, 0);

      result.personas[personaMeta.id] = frameAndRenderObject(
        renderer,
        scene,
        camera,
        rig.root,
        spec.yaw,
        spec.pitch,
        spec.fitPadding,
        width,
        height
      );
      rig.dispose();
    }

    // 2. Render Curated Outfit Set Full-Styled Cat Portraits
    for (const setSpec of CAT_OUTFIT_SETS) {
      const rig = buildCatRig(mats, 'primary');
      rig.applyAppearance({ persona: 'classic', equippedOutfits: setSpec.itemIds });
      updateLegendaryOutfitAnimations(rig.newSetParts, 0, false, true);
      updateWave2OutfitAnimations(rig.wave2SetParts, 0, false, true);
      rig.headGroup.rotation.set(0.04, -0.08, -0.03);
      rig.leftArm.rotation.set(-0.18, 0, 0.22);
      rig.rightArm.rotation.set(-0.36, 0, -0.45);
      rig.tailPivot.rotation.set(0.25, 0.32, 0);

      result.sets![setSpec.id] = frameAndRenderObject(
        renderer,
        scene,
        camera,
        rig.root,
        0.38,
        0.1,
        1.1,
        width,
        height
      );
      rig.dispose();
    }

    // 3. Render All Individual Outfit 3D Showcase Models
    for (const item of CAT_OUTFIT_CATALOG) {
      const spec = OUTFIT_THUMBNAIL_SPECS[item.id];
      if (!spec) continue; // public catalog coverage asserted in tests
      const built = buildIsolatedOutfitObject(item.id, mats);
      result.outfits[item.id] = frameAndRenderObject(
        renderer,
        scene,
        camera,
        built.object,
        spec.yaw,
        spec.pitch,
        spec.fitPadding,
        width,
        height
      );
      built.dispose();
    }

    cachedThumbnails = result;
    return result;
  } catch {
    return { outfits: {}, personas: {} };
  } finally {
    mats?.dispose();
    envTex?.dispose();
    pmrem?.dispose();
    if (renderer) {
      renderer.dispose();
    }
  }
}
