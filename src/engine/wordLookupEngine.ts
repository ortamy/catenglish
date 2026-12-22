import { VOCAB_CARD_SUMMARIES } from '../data/vocabCardIndex';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import {
  CuratedWordSpec,
  IRREGULAR_MORPH_LEMMAS,
  PHRASE_DICTIONARY,
  SINGLE_WORD_DICTIONARY,
  WORD_GLOSSARY_RU,
} from '../data/wordDictionaryData';
import { AgeTrack, CefrLevel, VocabCardEntry } from '../types/learning';

export interface WordLookupEntry {
  word: string;
  lemma: string;
  level: CefrLevel;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  kidsDefinition: string;
  ruTranslation: string;
  physicsTip?: string;
  example: string;
  vocabCardId?: string;
  isPhrase?: boolean;
}

export interface SentenceLookupSegment {
  text: string;
  leadingPunctuation: string;
  trailingPunctuation: string;
  matchedSurface: string;
  entry: WordLookupEntry | null;
}

export interface ContextLookupResult {
  surface: string;
  entry: WordLookupEntry;
  sentenceEn: string;
  sentenceRu: string;
  isSynthesizedRu: boolean;
  matchedRuHighlights: string[];
  explanation: string;
}

const CAT_TOWN_CORE: Record<string, WordLookupEntry> = {
  walk: {
    word: 'walk',
    lemma: 'walk',
    level: 'A1',
    phonetic: '/wɔːk/',
    partOfSpeech: 'verb',
    definition: 'To move steadily on foot from one spot to another.',
    kidsDefinition: 'To step calmly on your paws from one spot to another.',
    ruTranslation: 'идти пешком, гулять',
    physicsTip: 'Steady horizontal ground speed along a connected path.',
    example: 'Walk to the cozy café to grab a warm cup.',
  },
  run: {
    word: 'run',
    lemma: 'run',
    level: 'A1',
    phonetic: '/rʌn/',
    partOfSpeech: 'verb',
    definition: 'To move fast with quick steps across open ground or through a space (also: run a shop/business).',
    kidsDefinition: 'To zoom fast on quick paws!',
    ruTranslation: 'бежать, мчаться; управлять',
    physicsTip: 'Higher forward velocity vector with brisk paw stride.',
    example: 'The cat can run through the mint tunnel.',
    vocabCardId: 'vc-run-a-shop',
  },
  jump: {
    word: 'jump',
    lemma: 'jump',
    level: 'A1',
    phonetic: '/dʒʌmp/',
    partOfSpeech: 'verb',
    definition: 'To push off the ground into the air to clear a barrier or land on top.',
    kidsDefinition: 'To spring up into the air like a bouncy kitty!',
    ruTranslation: 'прыгать, перепрыгивать',
    physicsTip: 'Vertical lift arc (Y > obstacle height) before landing.',
    example: 'Jump over the park bench cleanly.',
  },
  hop: {
    word: 'hop',
    lemma: 'hop',
    level: 'A1',
    phonetic: '/hɒp/',
    partOfSpeech: 'verb',
    definition: 'To make a short, bouncy spring into the air.',
    kidsDefinition: 'To do a cute little bunny-style kitty bounce!',
    ruTranslation: 'подпрыгивать, скакать',
    physicsTip: 'Compact parabolic arc for quick clearance.',
    example: 'Hop onto the wooden bench.',
  },
  sit: {
    word: 'sit',
    lemma: 'sit',
    level: 'A1',
    phonetic: '/sɪt/',
    partOfSpeech: 'verb',
    definition: 'To rest on your paws or seat at a calm spot.',
    kidsDefinition: 'To sit down nicely and relax!',
    ruTranslation: 'сидеть, присесть',
    physicsTip: 'Zero horizontal velocity anchored flush on a surface or beside a landmark.',
    example: 'Sit next to the central fountain.',
  },
  wait: {
    word: 'wait',
    lemma: 'wait',
    level: 'A1',
    phonetic: '/weɪt/',
    partOfSpeech: 'verb',
    definition: 'To stay patiently in one place until something happens or arrives.',
    kidsDefinition: 'To pause patiently in one spot!',
    ruTranslation: 'ждать, подождать',
    physicsTip: 'Stationary anchor right at a boundary point like a doorway or bus stop.',
    example: 'Wait at the bus stop.',
  },
  hide: {
    word: 'hide',
    lemma: 'hide',
    level: 'A1',
    phonetic: '/haɪd/',
    partOfSpeech: 'verb',
    definition: 'To tuck yourself behind or under an object out of direct sight.',
    kidsDefinition: 'To duck out of sight playing hide-and-seek!',
    ruTranslation: 'прятаться',
    physicsTip: 'Positioning behind a solid blocker so the camera line of sight is occluded.',
    example: 'Hide behind the mint sofa.',
  },
  peek: {
    word: 'peek',
    lemma: 'peek',
    level: 'A2',
    phonetic: '/piːk/',
    partOfSpeech: 'verb',
    definition: 'To look quickly or shyly from behind cover.',
    kidsDefinition: 'To take a tiny shy look from behind a box!',
    ruTranslation: 'выглядывать, подглядывать',
    physicsTip: 'Head leans slightly past the edge of a hiding barrier.',
    example: 'The kitten peeks out from behind the sofa.',
  },
  put: {
    word: 'put',
    lemma: 'put',
    level: 'A1',
    phonetic: '/pʊt/',
    partOfSpeech: 'verb',
    definition: 'To carry or move something and leave it in a chosen place.',
    kidsDefinition: 'To set something gently where it goes!',
    ruTranslation: 'класть, положить',
    physicsTip: 'Pick up an object, transport it along XZ, and drop it inside/on the target.',
    example: 'Put the ball in the box.',
  },
  place: {
    word: 'place',
    lemma: 'place',
    level: 'A1',
    phonetic: '/pleɪs/',
    partOfSpeech: 'verb / noun',
    definition: 'To set an object gently at an exact target spot (or a named spot on a map).',
    kidsDefinition: 'To put something neatly in its spot—or a place itself!',
    ruTranslation: 'помещать, ставить; место',
    physicsTip: 'Controlled contact placement onto or inside a container.',
    example: 'Place the coral ball inside the mint box.',
  },
  slide: {
    word: 'slide',
    lemma: 'slide',
    level: 'A2',
    phonetic: '/slaɪd/',
    partOfSpeech: 'verb',
    definition: 'To glide smoothly downward or across a slick inclined surface.',
    kidsDefinition: 'To whoosh smoothly down a slide!',
    ruTranslation: 'скользить, съезжать',
    physicsTip: 'Downward slope vector following the ramp surface angle.',
    example: 'Slide down the delivery ramp.',
  },
  climb: {
    word: 'climb',
    lemma: 'climb',
    level: 'A1',
    phonetic: '/klaɪm/',
    partOfSpeech: 'verb',
    definition: 'To move upward step by step along an incline or stairs.',
    kidsDefinition: 'To step-step-step all the way up!',
    ruTranslation: 'взбираться, подниматься',
    physicsTip: 'Positive Y gain paired with forward motion.',
    example: 'Climb up the ramp at Post Corner.',
  },
  wave: {
    word: 'wave',
    lemma: 'wave',
    level: 'A1',
    phonetic: '/weɪv/',
    partOfSpeech: 'verb',
    definition: 'To raise a paw back and forth as a friendly greeting.',
    kidsDefinition: 'To wiggle your paw to say hello!',
    ruTranslation: 'махать лапкой',
    example: 'Wave hello by the fountain!',
  },
  rest: {
    word: 'rest',
    lemma: 'rest',
    level: 'A1',
    phonetic: '/rest/',
    partOfSpeech: 'verb / noun',
    definition: 'To pause and relax so energy recovers calmly.',
    kidsDefinition: 'To chill and recharge your kitty battery!',
    ruTranslation: 'отдыхать, отдых',
    example: 'Take a calm rest on the café sofa.',
  },
  in: {
    word: 'in',
    lemma: 'in',
    level: 'A1',
    phonetic: '/ɪn/',
    partOfSpeech: 'preposition',
    definition: 'Enclosed inside the walls or boundary of a container or space.',
    kidsDefinition: 'Tucked right inside a box or room!',
    ruTranslation: 'в, внутри',
    physicsTip: '3D containment inside an enclosure (walls surround the actor or ball).',
    example: 'Put the ball in the box.',
  },
  inside: {
    word: 'inside',
    lemma: 'inside',
    level: 'A1',
    phonetic: '/ˌɪnˈsaɪd/',
    partOfSpeech: 'preposition',
    definition: 'Within the interior space of a box, room, or shelter.',
    kidsDefinition: 'Right inside walls or a cozy box!',
    ruTranslation: 'внутри',
    physicsTip: 'Surrounded on all horizontal sides by container walls.',
    example: 'The ball rests inside the cardboard box.',
  },
  into: {
    word: 'into',
    lemma: 'into',
    level: 'A1',
    phonetic: '/ˈɪntuː/',
    partOfSpeech: 'preposition',
    definition: 'Moving from outside across a rim to end up inside.',
    kidsDefinition: 'Jumping from outside straight inside!',
    ruTranslation: 'внутрь (движение)',
    physicsTip: 'Dynamic vector crossing from Exterior -> Rim -> Interior.',
    example: 'Jump into the mint box.',
  },
  on: {
    word: 'on',
    lemma: 'on',
    level: 'A1',
    phonetic: '/ɒn/',
    partOfSpeech: 'preposition',
    definition: 'Resting in direct contact with the top surface of an object.',
    kidsDefinition: 'Sitting right on top of something flat!',
    ruTranslation: 'на (поверхности)',
    physicsTip: 'Direct Y-surface contact supporting weight from below.',
    example: 'The steaming mug sits on the café table.',
  },
  onto: {
    word: 'onto',
    lemma: 'onto',
    level: 'A2',
    phonetic: '/ˈɒntuː/',
    partOfSpeech: 'preposition',
    definition: 'Moving up through space to land on top of a surface.',
    kidsDefinition: 'Hopping up to land on top!',
    ruTranslation: 'наверх, на (движение)',
    physicsTip: 'Arc landing cleanly atop a flat plane.',
    example: 'Hop onto the park bench.',
  },
  over: {
    word: 'over',
    lemma: 'over',
    level: 'A1',
    phonetic: '/ˈəʊvər/',
    partOfSpeech: 'preposition',
    definition: 'Arcing above an obstacle from one side to the other without resting on top.',
    kidsDefinition: 'Going high up and across above something!',
    ruTranslation: 'через, над',
    physicsTip: 'High parabolic trajectory clearing the obstacle summit cleanly.',
    example: 'Jump over the bench.',
  },
  under: {
    word: 'under',
    lemma: 'under',
    level: 'A1',
    phonetic: '/ˈʌndər/',
    partOfSpeech: 'preposition',
    definition: 'Positioned directly beneath a higher roof, bench, or table.',
    kidsDefinition: 'Tucked safely below something overhead!',
    ruTranslation: 'под',
    physicsTip: 'Lower Y position sheltered beneath an overhead surface.',
    example: 'Wait under the bus stop canopy.',
    vocabCardId: 'vc-beneath-under',
  },
  behind: {
    word: 'behind',
    lemma: 'behind',
    level: 'A1',
    phonetic: '/bɪˈhaɪnd/',
    partOfSpeech: 'preposition',
    definition: 'On the far side of an object away from the front viewer.',
    kidsDefinition: 'Tucked around the back side where it hides you!',
    ruTranslation: 'за, позади',
    physicsTip: 'Positioned past the rear face so the prop partially blocks view.',
    example: 'Hide behind the sofa.',
  },
  beside: {
    word: 'beside',
    lemma: 'beside',
    level: 'A2',
    phonetic: '/bɪˈsaɪd/',
    partOfSpeech: 'preposition',
    definition: 'Right next to the outer side of a person, doorway, or landmark.',
    kidsDefinition: 'Standing right next to the edge of something!',
    ruTranslation: 'рядом с, сбоку',
    physicsTip: 'Adjacent XZ clearance outside the prop edge.',
    example: 'Sit beside the central fountain.',
    vocabCardId: 'vc-beside',
  },
  through: {
    word: 'through',
    lemma: 'through',
    level: 'A2',
    phonetic: '/θruː/',
    partOfSpeech: 'preposition',
    definition: 'Entering one opening of a 3D passage and exiting out the other side.',
    kidsDefinition: 'Zooming in one end of a tunnel and out the other!',
    ruTranslation: 'сквозь, через (туннель)',
    physicsTip: 'Continuous path passing inside a hollow tube or arch.',
    example: 'Run through the mint tunnel.',
    vocabCardId: 'vc-through',
  },
  across: {
    word: 'across',
    lemma: 'across',
    level: 'A2',
    phonetic: '/əˈkrɒs/',
    partOfSpeech: 'preposition',
    definition: 'Moving from one side of an open plaza, rug, or street to the opposite side.',
    kidsDefinition: 'Walking from one side of the floor to the other!',
    ruTranslation: 'через (площадь, дорогу, ковёр)',
    physicsTip: 'Flat surface span connecting two opposite boundaries.',
    example: 'Walk across the town square.',
  },
  past: {
    word: 'past',
    lemma: 'past',
    level: 'A2',
    phonetic: '/pɑːst/',
    partOfSpeech: 'preposition',
    definition: 'Gliding cleanly along a bypass lane beside an anchor and continuing beyond it.',
    kidsDefinition: 'Walking right by something without stopping!',
    ruTranslation: 'мимо',
    physicsTip: 'Parallel bypass trajectory beside an object without touching top or entering.',
    example: 'The cat dashed past the armchair.',
    vocabCardId: 'vc-past',
  },
  down: {
    word: 'down',
    lemma: 'down',
    level: 'A1',
    phonetic: '/daʊn/',
    partOfSpeech: 'preposition',
    definition: 'Moving from a higher level toward a lower ground level.',
    kidsDefinition: 'Heading down toward the floor!',
    ruTranslation: 'вниз',
    physicsTip: 'Negative ΔY glide along a ramp or steps.',
    example: 'Slide down the wooden ramp.',
  },
  up: {
    word: 'up',
    lemma: 'up',
    level: 'A1',
    phonetic: '/ʌp/',
    partOfSpeech: 'preposition / adverb',
    definition: 'Moving higher toward the sky, shelf, or standing position.',
    kidsDefinition: 'Going higher up!',
    ruTranslation: 'вверх',
    physicsTip: 'Positive ΔY climb toward an upper surface or air height.',
    example: 'Climb up the mint stairs.',
  },
  out: {
    word: 'out',
    lemma: 'out',
    level: 'A1',
    phonetic: '/aʊt/',
    partOfSpeech: 'adverb / preposition',
    definition: 'Moving from inside an enclosure out into open space.',
    kidsDefinition: 'Popping out from inside!',
    ruTranslation: 'наружу, из',
    physicsTip: 'Exit vector crossing outward beyond an enclosed rim.',
    example: 'The kitten peeked out of the box.',
  },
  to: {
    word: 'to',
    lemma: 'to',
    level: 'A1',
    phonetic: '/tuː/',
    partOfSpeech: 'preposition',
    definition: 'Heading toward a destination, or launching an action verb (to brush).',
    kidsDefinition: 'Pointing toward a place—or starting an action!',
    ruTranslation: 'к, в (направление)',
    physicsTip: 'Directed endpoint vector pointing at a landmark or launching a verb.',
    example: 'Walk to the cozy café.',
  },
  at: {
    word: 'at',
    lemma: 'at',
    level: 'A1',
    phonetic: '/æt/',
    partOfSpeech: 'preposition',
    definition: 'Located right at a specific point, clock time, or meeting landmark.',
    kidsDefinition: 'Right at one exact spot or clock time!',
    ruTranslation: 'у, на, в (точка/время)',
    physicsTip: 'Point-anchored presence at a named spot like a bus stop.',
    example: 'Wait at the bus stop.',
  },
  fountain: { word: 'fountain', lemma: 'fountain', level: 'A2', phonetic: '/ˈfaʊntən/', partOfSpeech: 'noun', definition: 'A stone basin in the center of town that bubbles with fresh water.', kidsDefinition: 'A splashy water fountain in the middle of town!', ruTranslation: 'фонтан', example: 'Meet your friends beside the Central Fountain.' },
  cafe: { word: 'café', lemma: 'cafe', level: 'A1', phonetic: '/ˈkæfeɪ/', partOfSpeech: 'noun', definition: 'A cozy neighborhood spot for tea, coffee, and chatting at small tables.', kidsDefinition: 'A cozy little tea and snack shop!', ruTranslation: 'кафе', example: 'Walk to the Cozy Café.' },
  bench: { word: 'bench', lemma: 'bench', level: 'A2', phonetic: '/bentʃ/', partOfSpeech: 'noun', definition: 'A long wooden or park seat for resting outdoors.', kidsDefinition: 'A long wooden park seat!', ruTranslation: 'скамейка', example: 'Jump over the park bench.' },
  tunnel: { word: 'tunnel', lemma: 'tunnel', level: 'A2', phonetic: '/ˈtʌnəl/', partOfSpeech: 'noun', definition: 'An arched hollow passage you can run straight through.', kidsDefinition: 'A cool hollow tube you can zoom right through!', ruTranslation: 'туннель', example: 'Run through the mint tunnel in the park.' },
  sofa: { word: 'sofa', lemma: 'sofa', level: 'A1', phonetic: '/ˈsəʊfə/', partOfSpeech: 'noun', definition: 'A soft cushioned couch large enough to sit on or hide behind.', kidsDefinition: 'A big squishy couch!', ruTranslation: 'диван', example: 'Hide behind the mint sofa.' },
  box: { word: 'box', lemma: 'box', level: 'A1', phonetic: '/bɒks/', partOfSpeech: 'noun', definition: 'A four-walled open container for holding toys, parcels, or curious cats.', kidsDefinition: 'A four-sided box cats LOVE jumping inside!', ruTranslation: 'коробка', example: 'Put the coral ball in the box.' },
  ball: { word: 'ball', lemma: 'ball', level: 'A1', phonetic: '/bɔːl/', partOfSpeech: 'noun', definition: 'A round bouncy toy you can carry, roll, or place inside a box.', kidsDefinition: 'A bouncy round toy!', ruTranslation: 'мячик', example: 'Pick up the coral ball and drop it in the box.' },
  ramp: { word: 'ramp', lemma: 'ramp', level: 'A2', phonetic: '/ræmp/', partOfSpeech: 'noun', definition: 'A sloped wooden or mint incline connecting high crates to the ground.', kidsDefinition: 'A sloped slide connecting high crates to the ground!', ruTranslation: 'пандус, горка', example: 'Slide down the ramp at Post Corner.' },
  crate: { word: 'crate', lemma: 'crate', level: 'B1', phonetic: '/kreɪt/', partOfSpeech: 'noun', definition: 'A sturdy wooden shipping box stacked at Post Corner.', kidsDefinition: 'A strong wooden delivery box!', ruTranslation: 'ящик', example: 'Delivery crates wait beside the postbox.' },
  table: { word: 'table', lemma: 'table', level: 'A1', phonetic: '/ˈteɪbəl/', partOfSpeech: 'noun', definition: 'A flat raised surface on four legs where mugs and plates rest.', kidsDefinition: 'A flat table with four legs for mugs and books!', ruTranslation: 'стол', example: 'A warm mug sits on the café table.' },
  mug: { word: 'mug', lemma: 'mug', level: 'A2', phonetic: '/mʌɡ/', partOfSpeech: 'noun', definition: 'A sturdy ceramic cup with a handle for hot tea or cocoa.', kidsDefinition: 'A cozy big cup with a handle for hot cocoa!', ruTranslation: 'кружка', example: 'Steam rises from the mug on the table.' },
  tea: { word: 'tea', lemma: 'tea', level: 'A1', phonetic: '/tiː/', partOfSpeech: 'noun', definition: 'A warm fragrant drink brewed from leaves in a teapot or mug.', kidsDefinition: 'A warm yummy tea drink!', ruTranslation: 'чай', example: 'Sip warm tea at the Cozy Café.' },
  park: { word: 'park', lemma: 'park', level: 'A1', phonetic: '/pɑːrk/', partOfSpeech: 'noun', definition: 'A green outdoor play area with trees, benches, and tunnels.', kidsDefinition: 'A sunny green playground outdoors!', ruTranslation: 'парк', example: 'Explore the Mint Park on the east side.' },
  postbox: { word: 'postbox', lemma: 'postbox', level: 'A2', phonetic: '/ˈpəʊstbɒks/', partOfSpeech: 'noun', definition: 'A bright corner pillar box for mailing letters and postcards.', kidsDefinition: 'A bright box where you drop friendly letters!', ruTranslation: 'почтовый ящик', example: 'Drop a letter beside the postbox.' },
  cozy: { word: 'cozy', lemma: 'cozy', level: 'A2', phonetic: '/ˈkəʊzi/', partOfSpeech: 'adjective', definition: 'Warm, comfortable, and inviting like a sunny café corner.', kidsDefinition: 'Super warm, snuggly, and comfy!', ruTranslation: 'уютный', example: 'The cat relaxes in the cozy café.' },
  mint: { word: 'mint', lemma: 'mint', level: 'A2', phonetic: '/mɪnt/', partOfSpeech: 'adjective', definition: 'A fresh, soft pastel green color used across Meowland.', kidsDefinition: 'A fresh soft pastel-green color!', ruTranslation: 'мятный', example: 'Run through the bright mint tunnel.' },
  cat: { word: 'cat', lemma: 'cat', level: 'A1', phonetic: '/kæt/', partOfSpeech: 'noun', definition: 'Your agile vinyl companion exploring English verbs in 3D space.', kidsDefinition: 'Your cute bouncy vinyl kitty friend!', ruTranslation: 'кот, кошка', example: 'Command your cat to jump over the bench!' },
  kitten: { word: 'kitten', lemma: 'kitten', level: 'A1', phonetic: '/ˈkɪtən/', partOfSpeech: 'noun', definition: 'A young playful cat practicing actions around the town.', kidsDefinition: 'A tiny young baby cat!', ruTranslation: 'котёнок', example: 'Watch the ginger kitten hide behind the sofa.' },
  town: { word: 'town', lemma: 'town', level: 'A1', phonetic: '/taʊn/', partOfSpeech: 'noun', definition: 'A friendly neighborhood full of connected landmarks and paths.', kidsDefinition: 'A cheerful little neighborhood of streets and shops!', ruTranslation: 'городок', example: 'Welcome to Meowland!' },
  coral: { word: 'coral', lemma: 'coral', level: 'B1', phonetic: '/ˈkɒrəl/', partOfSpeech: 'adjective', definition: 'A cheerful warm pinkish-orange shade.', kidsDefinition: 'A bright warm pinkish-orange color!', ruTranslation: 'коралловый', example: 'Put the coral ball into the box.' },
  central: { word: 'central', lemma: 'central', level: 'A2', phonetic: '/ˈsentrəl/', partOfSpeech: 'adjective', definition: 'Located right in the middle where paths meet.', kidsDefinition: 'Right in the middle where everything meets!', ruTranslation: 'центральный', example: 'The Central Fountain anchors the plaza.' },
  canopy: { word: 'canopy', lemma: 'canopy', level: 'B2', phonetic: '/ˈkænəpi/', partOfSpeech: 'noun', definition: 'An overhead roof or awning providing shelter from sun or rain.', kidsDefinition: 'A little roof overhead keeping out the rain!', ruTranslation: 'навес, козырёк', example: 'Wait under the bus stop canopy.' },
  square: { word: 'square', lemma: 'square', level: 'A2', phonetic: '/skweər/', partOfSpeech: 'noun', definition: 'An open plaza at the heart of a town where neighbors gather.', kidsDefinition: 'An open sunny plaza in town—or a four-equal-sided shape!', ruTranslation: 'площадь; квадрат', example: 'Walk across the town square.' },
  plaza: { word: 'plaza', lemma: 'plaza', level: 'B1', phonetic: '/ˈplɑːzə/', partOfSpeech: 'noun', definition: 'A paved public meeting square around a landmark.', kidsDefinition: 'A sunny open courtyard by the fountain!', ruTranslation: 'площадь', example: 'The cat starts on the sunlit plaza.' },
  parcel: { word: 'parcel', lemma: 'parcel', level: 'B1', phonetic: '/ˈpɑːrsəl/', partOfSpeech: 'noun', definition: 'A wrapped package ready for delivery at Post Corner.', kidsDefinition: 'A neatly wrapped mail package!', ruTranslation: 'посылка', example: 'Parcels rest beside the delivery ramp.' },
  clear: { word: 'clear', lemma: 'clear', level: 'A2', phonetic: '/klɪər/', partOfSpeech: 'verb / adjective', definition: 'To pass cleanly over an obstacle with empty space underneath (or easy to see).', kidsDefinition: 'Easy to see—or zooming cleanly over something!', ruTranslation: 'чистый, ясный; перелететь без касания', example: 'Jump high enough to clear the bench.' },
  paws: { word: 'paws', lemma: 'paw', level: 'A2', phonetic: '/pɔːz/', partOfSpeech: 'noun', definition: 'A cat’s soft cushioned feet used for walking, jumping, and waving.', kidsDefinition: 'Cute squishy kitty feet!', ruTranslation: 'лапки', example: 'Land softly on all four paws.' },
  paw: { word: 'paw', lemma: 'paw', level: 'A2', phonetic: '/pɔː/', partOfSpeech: 'noun', definition: 'A cat’s soft cushioned foot.', kidsDefinition: 'A cute squishy kitty foot!', ruTranslation: 'лапка', example: 'The latch was opened with a gentle paw.' },
  rug: { word: 'rug', lemma: 'rug', level: 'A1', phonetic: '/rʌɡ/', partOfSpeech: 'noun', definition: 'A soft woven mat covering part of the floor.', kidsDefinition: 'A cozy soft carpet on the floor!', ruTranslation: 'коврик', example: 'The kitten rests on the mint rug.' },
  perch: { word: 'perch', lemma: 'perch', level: 'B1', phonetic: '/pɜːrtʃ/', partOfSpeech: 'noun / verb', definition: 'A high wooden bar where a bird lands and rests.', kidsDefinition: 'A little branch or stand where a bird sits!', ruTranslation: 'жёрдочка; присесть высоко', example: 'Watch the blue bird on the perch.' },
  basket: { word: 'basket', lemma: 'basket', level: 'A1', phonetic: '/ˈbɑːskɪt/', partOfSpeech: 'noun', definition: 'A woven open container for holding cozy blankets or toys.', kidsDefinition: 'A woven tub for toys or cozy naps!', ruTranslation: 'корзинка', example: 'The toy sits inside the basket.' },
  round: { word: 'round', lemma: 'round', level: 'A1', phonetic: '/raʊnd/', partOfSpeech: 'adjective', definition: 'Shaped like a smooth circle or sphere with no sharp corners.', kidsDefinition: 'Shaped like a circle or bouncy ball!', ruTranslation: 'круглый', example: 'You have got a round yarn ball.' },
  yarn: { word: 'yarn', lemma: 'yarn', level: 'A1', phonetic: '/jɑːrn/', partOfSpeech: 'noun', definition: 'Soft spun thread or wool wound into a ball for knitting or cat play.', kidsDefinition: 'Soft colorful string wound into a cozy ball!', ruTranslation: 'пряжа, нитки', example: 'The kitten bats a round yarn ball.' },
  wrap: { word: 'wrap', lemma: 'wrap', level: 'A2', phonetic: '/ræp/', partOfSpeech: 'verb', definition: 'To fold paper or ribbon neatly around a present or parcel.', kidsDefinition: 'To cover a present in pretty paper and ribbon!', ruTranslation: 'заворачивать, упаковывать', example: 'Wrap the gift with a ribbon.' },
  wrapped: { word: 'wrapped', lemma: 'wrapped', level: 'A2', phonetic: '/ræpt/', partOfSpeech: 'adjective', definition: 'Covered neatly in gift paper and tied with a bow.', kidsDefinition: 'Tucked neatly inside gift paper with a bow!', ruTranslation: 'упакованный, завёрнутый', example: 'He has got a wrapped gift.' },
  gift: { word: 'gift', lemma: 'gift', level: 'A1', phonetic: '/ɡɪft/', partOfSpeech: 'noun', definition: 'A present given to someone on a happy occasion.', kidsDefinition: 'A special surprise present for a friend!', ruTranslation: 'подарок', example: 'They have got two bright gifts.' },
  dish: { word: 'dish', lemma: 'dish', level: 'A1', phonetic: '/dɪʃ/', partOfSpeech: 'noun', definition: 'A shallow bowl or plate used for serving food or milk.', kidsDefinition: 'A shallow plate or bowl for snacks and meals!', ruTranslation: 'блюдо, тарелка, миска', example: 'We have got two warm dishes.' },
  red: { word: 'red', lemma: 'red', level: 'A1', phonetic: '/red/', partOfSpeech: 'adjective', definition: 'The bright color of ripe apples and warm ribbons.', kidsDefinition: 'The bright color of a shiny apple!', ruTranslation: 'красный', example: 'He doesn’t have a red ball.' },
  apple: { word: 'apple', lemma: 'apple', level: 'A1', phonetic: '/ˈæpəl/', partOfSpeech: 'noun', definition: 'A crisp, sweet round fruit with smooth red or green skin.', kidsDefinition: 'A crunchy sweet fruit!', ruTranslation: 'яблоко', example: 'Leo has an apple.' },
};

const WORD_DICTIONARY: Record<string, WordLookupEntry> = {};
const PHRASE_DICTIONARY_NORMALIZED: Record<string, WordLookupEntry> = {};

function toEntry(spec: CuratedWordSpec, isPhrase = false): WordLookupEntry {
  return {
    word: spec.word,
    lemma: spec.lemma,
    level: spec.level,
    phonetic: spec.phonetic,
    partOfSpeech: spec.partOfSpeech,
    definition: spec.definition,
    kidsDefinition: spec.kidsDefinition,
    ruTranslation: spec.ruTranslation,
    physicsTip: spec.physicsTip,
    example: spec.example,
    vocabCardId: spec.vocabCardId,
    isPhrase,
  };
}

for (const [key, entry] of Object.entries(CAT_TOWN_CORE)) {
  WORD_DICTIONARY[key] = entry;
}

for (const [key, spec] of Object.entries(SINGLE_WORD_DICTIONARY)) {
  if (!WORD_DICTIONARY[key]) {
    WORD_DICTIONARY[key] = toEntry(spec, false);
  } else {
    // Merge curated Kids / VocabCard enrichment cleanly if missing
    WORD_DICTIONARY[key] = {
      ...WORD_DICTIONARY[key],
      vocabCardId: WORD_DICTIONARY[key].vocabCardId ?? spec.vocabCardId,
      kidsDefinition: WORD_DICTIONARY[key].kidsDefinition || spec.kidsDefinition,
    };
  }
}

for (const [key, spec] of Object.entries(PHRASE_DICTIONARY)) {
  PHRASE_DICTIONARY_NORMALIZED[key] = toEntry(spec, true);
}

// Lazily augment with Word Detective cases & Vocab index entries without bundling full vocabDeck.ts
let curriculumAugmented = false;
function ensureCurriculumDictionaryAugmented() {
  if (curriculumAugmented) return;
  curriculumAugmented = true;

  for (const item of WORD_DETECTIVE_CASES) {
    const lemma = normalizeLookupToken(item.word);
    if (!lemma) continue;
    const existing = WORD_DICTIONARY[lemma];
    const matchedVocab = VOCAB_CARD_SUMMARIES.find((v) => v.sourceDetectiveId === item.id);
    if (!existing) {
      WORD_DICTIONARY[lemma] = {
        word: item.word,
        lemma,
        level: item.level,
        phonetic: item.phonetic,
        partOfSpeech: item.partOfSpeech.toLowerCase().includes('noun')
          ? 'noun'
          : item.partOfSpeech.toLowerCase().includes('verb')
            ? 'verb'
            : item.partOfSpeech,
        definition: item.dictionaryDefinition,
        kidsDefinition: item.explanation,
        ruTranslation: item.ruTranslation,
        physicsTip: item.physicsCue,
        example: item.sentence,
        vocabCardId: matchedVocab?.id,
      };
    } else if (matchedVocab && !existing.vocabCardId) {
      existing.vocabCardId = matchedVocab.id;
    }
  }

  for (const summary of VOCAB_CARD_SUMMARIES) {
    const clean = normalizeLookupToken(summary.word);
    if (!clean || clean.includes(':') || clean.includes('vs.')) continue;
    const targetDict = clean.includes(' ') ? PHRASE_DICTIONARY_NORMALIZED : WORD_DICTIONARY;
    if (!targetDict[clean]) {
      targetDict[clean] = {
        word: summary.word.replace(/\s*\(.*?\)/g, '').trim(),
        lemma: clean,
        level: summary.level,
        phonetic: '',
        partOfSpeech: clean.includes(' ') ? 'phrasal verb' : 'vocabulary',
        definition: summary.meaning,
        kidsDefinition: summary.meaning,
        ruTranslation: summary.word,
        example: summary.word,
        vocabCardId: summary.id,
        isPhrase: clean.includes(' '),
      };
    } else if (!targetDict[clean].vocabCardId) {
      targetDict[clean].vocabCardId = summary.id;
    }
  }
}

export function augmentWordLookupWithVocabCatalog(catalog: VocabCardEntry[]): void {
  ensureCurriculumDictionaryAugmented();
  for (const card of catalog) {
    const clean = normalizeLookupToken(card.word);
    if (!clean || clean.includes(':') || clean.includes('vs.')) continue;
    const targetDict = clean.includes(' ') ? PHRASE_DICTIONARY_NORMALIZED : WORD_DICTIONARY;
    const existing = targetDict[clean];
    if (!existing || !existing.phonetic) {
      targetDict[clean] = {
        word: card.word.replace(/\s*\(.*?\)/g, '').trim(),
        lemma: clean,
        level: card.level,
        phonetic: card.phonetic,
        partOfSpeech: clean.includes(' ') ? 'phrasal verb' : 'vocabulary',
        definition: card.meaning,
        kidsDefinition: card.memoryNote || card.meaning,
        ruTranslation: card.ruMeaning,
        physicsTip: card.physicsCue,
        example: card.example,
        vocabCardId: card.id,
        isPhrase: clean.includes(' '),
      };
    } else if (!existing.vocabCardId) {
      existing.vocabCardId = card.id;
    }
  }
}

export function normalizeLookupToken(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`]/g, "'")
    .replace(/^[^a-z]+|[^a-z']+$/g, '')
    .replace(/'+$/g, '');
}

function lemmatizeSingleToken(clean: string): string[] {
  const candidates: string[] = [];
  const push = (w: string) => {
    if (w && w.length >= 1 && !candidates.includes(w)) {
      candidates.push(w);
    }
  };

  push(clean);
  if (clean.endsWith("'s") && clean.length > 3) {
    push(clean.slice(0, -2));
  }
  const irr = IRREGULAR_MORPH_LEMMAS[clean];
  if (irr) push(irr);

  // Regular inflections (-ies -> y, -ied -> y, -es, -s, -ing, -ed, -er, -est, -ly)
  if (clean.endsWith('ies') && clean.length > 4) push(clean.slice(0, -3) + 'y');
  if (clean.endsWith('ied') && clean.length > 4) push(clean.slice(0, -3) + 'y');
  if (clean.endsWith('ves') && clean.length > 4) {
    push(clean.slice(0, -3) + 'f');
    push(clean.slice(0, -3) + 'fe');
  }
  if (clean.endsWith('es') && clean.length > 3) push(clean.slice(0, -2));
  if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 2) {
    push(clean.slice(0, -1));
  }
  if (clean.endsWith('ing') && clean.length > 5) {
    const stem = clean.slice(0, -3);
    push(stem);
    push(stem + 'e');
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith('ed') && clean.length > 4) {
    const stem = clean.slice(0, -2);
    push(stem);
    push(stem + 'e');
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith('er') && clean.length > 4) {
    const stem = clean.slice(0, -2);
    push(stem);
    push(stem + 'e');
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith('est') && clean.length > 5) {
    const stem = clean.slice(0, -3);
    push(stem);
    push(stem + 'e');
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith('ily') && clean.length > 5) push(clean.slice(0, -3) + 'y');
  if (clean.endsWith('ly') && clean.length > 4) {
    push(clean.slice(0, -2));
    push(clean.slice(0, -2) + 'le');
  }

  return candidates;
}

function buildDynamicMorphEntry(clean: string): WordLookupEntry | null {
  // 1. Productive prefix un- + known adjective/verb (e.g. unlatched, unlocked, unsafe)
  if (clean.startsWith('un') && clean.length > 5) {
    const rest = clean.slice(2);
    const baseEntry = lookupDirectSingle(rest);
    if (baseEntry) {
      return {
        word: clean,
        lemma: clean,
        level: baseEntry.level === 'A1' ? 'A2' : baseEntry.level,
        phonetic: `/ʌnˈ${clean.slice(2)}/`,
        partOfSpeech: baseEntry.partOfSpeech,
        definition: `Opposite of "${baseEntry.word}" (prefix un- flips meaning to "not ${baseEntry.word}").`,
        kidsDefinition: `Means NOT ${baseEntry.word}!`,
        ruTranslation: `не ${baseEntry.ruTranslation.split(',')[0].trim()}`,
        physicsTip: `[un-] acts as a 180° reverse switch before [${baseEntry.word}].`,
        example: `Notice the prefix un- on "${clean}".`,
      };
    }
  }

  // 2. Productive prefix re- + known verb (e.g. recheck, replay, rebuild)
  if (clean.startsWith('re') && clean.length > 5) {
    const rest = clean.slice(2);
    const baseEntry = lookupDirectSingle(rest);
    if (baseEntry && baseEntry.partOfSpeech.includes('verb')) {
      return {
        word: clean,
        lemma: clean,
        level: baseEntry.level === 'A1' ? 'A2' : baseEntry.level,
        phonetic: `/ˌriːˈ${rest}/`,
        partOfSpeech: 'verb',
        definition: `To ${baseEntry.word} again or return to an earlier step (prefix re- = again).`,
        kidsDefinition: `To ${baseEntry.word} one more time!`,
        ruTranslation: `снова ${baseEntry.ruTranslation.split(',')[0].trim()}`,
        physicsTip: `[re-] loops the [${baseEntry.word}] action vector back for a second pass.`,
        example: `Prefix re- adds "again" to "${baseEntry.word}".`,
      };
    }
  }

  // 3. Productive -ly adverb from known adjective (e.g. curiously, warmly, calmly)
  if (clean.endsWith('ly') && clean.length > 4) {
    const stems = [
      clean.endsWith('ily') ? clean.slice(0, -3) + 'y' : '',
      clean.slice(0, -2),
      clean.slice(0, -2) + 'e',
      clean.slice(0, -1) + 'e',
    ].filter(Boolean);
    for (const s of stems) {
      const baseEntry = WORD_DICTIONARY[s];
      if (baseEntry && baseEntry.partOfSpeech.includes('adjective')) {
        return {
          word: clean,
          lemma: clean,
          level: baseEntry.level === 'A1' ? 'A2' : baseEntry.level,
          phonetic: baseEntry.phonetic.replace(/\/$/, 'li/'),
          partOfSpeech: 'adverb',
          definition: `In a ${baseEntry.word} manner (${baseEntry.word} + -ly).`,
          kidsDefinition: `Doing something in a ${baseEntry.word} way!`,
          ruTranslation: `${baseEntry.ruTranslation.split(',')[0].trim()} (как?)`,
          example: `Suffix -ly turns "${baseEntry.word}" into an adverb.`,
        };
      }
    }
  }

  // 4. Productive -er/-or agent noun from known verb (e.g. walker, jumper, listener)
  if ((clean.endsWith('er') || clean.endsWith('or')) && clean.length > 4) {
    const stem = clean.slice(0, -2);
    const stemE = stem + 'e';
    const baseEntry =
      WORD_DICTIONARY[stem] ??
      WORD_DICTIONARY[stemE] ??
      (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]
        ? WORD_DICTIONARY[stem.slice(0, -1)]
        : undefined);
    if (baseEntry && baseEntry.partOfSpeech.includes('verb')) {
      return {
        word: clean,
        lemma: clean,
        level: baseEntry.level === 'A1' ? 'A2' : baseEntry.level,
        phonetic: baseEntry.phonetic.replace(/\/$/, 'ər/'),
        partOfSpeech: 'noun',
        definition: `Someone or something that performs "${baseEntry.word}" (${baseEntry.word} + -er).`,
        kidsDefinition: `A cat or person who does "${baseEntry.word}"!`,
        ruTranslation: `тот, кто ${baseEntry.ruTranslation.split(',')[0].trim()}`,
        example: `The ${clean} followed every clue.`,
      };
    }
  }

  // 5. Productive prefixes dis-, mis-, over-, under-
  const prefixRules: Array<[string, string, string, string]> = [
    ['dis', 'not / reverse of', 'не / обратное к', 'Prefix dis- flips or reverses'],
    ['mis', 'wrongly', 'неправильно', 'Prefix mis- means wrongly or off-target'],
    ['over', 'too much / above', 'слишком / чрезмерно', 'Prefix over- pushes past normal'],
    ['under', 'too little / below', 'недостаточно / под', 'Prefix under- stays below normal'],
  ];
  for (const [pref, enRole, ruRole, tip] of prefixRules) {
    if (clean.startsWith(pref) && clean.length > pref.length + 3) {
      const rest = clean.slice(pref.length);
      const baseEntry = lookupDirectSingle(rest);
      if (baseEntry) {
        return {
          word: clean,
          lemma: clean,
          level: baseEntry.level === 'A1' ? 'B1' : baseEntry.level,
          phonetic: baseEntry.phonetic,
          partOfSpeech: baseEntry.partOfSpeech,
          definition: `${enRole} "${baseEntry.word}" (${pref}- + ${baseEntry.word}).`,
          kidsDefinition: `${enRole} ${baseEntry.word}!`,
          ruTranslation: `${ruRole} (${baseEntry.ruTranslation.split(',')[0].trim()})`,
          physicsTip: `${tip} [${baseEntry.word}].`,
          example: `Notice ${pref}- paired with "${baseEntry.word}".`,
        };
      }
    }
  }

  // 6. Productive suffixes -ness, -ment, -ful, -less, -able, -ible
  const suffixRules: Array<[string, string, string, string]> = [
    ['ness', 'noun', 'state of being', 'состояние/качество'],
    ['ment', 'noun', 'result of', 'результат действия'],
    ['ful', 'adjective', 'full of', 'полный'],
    ['less', 'adjective', 'without', 'без'],
    ['able', 'adjective', 'able to be', 'который можно'],
    ['ible', 'adjective', 'able to be', 'который можно'],
  ];
  for (const [suf, pos, enRole, ruRole] of suffixRules) {
    if (clean.endsWith(suf) && clean.length > suf.length + 3) {
      const rawStem = clean.slice(0, -suf.length);
      const baseEntry =
        lookupDirectSingle(rawStem) ??
        lookupDirectSingle(rawStem + 'e') ??
        (rawStem.endsWith('i') ? lookupDirectSingle(rawStem.slice(0, -1) + 'y') : null);
      if (baseEntry) {
        return {
          word: clean,
          lemma: clean,
          level: baseEntry.level === 'A1' ? 'B1' : baseEntry.level,
          phonetic: baseEntry.phonetic,
          partOfSpeech: pos,
          definition: `${enRole} "${baseEntry.word}" (${baseEntry.word} + -${suf}).`,
          kidsDefinition: `${enRole} ${baseEntry.word}!`,
          ruTranslation: `${ruRole} «${baseEntry.ruTranslation.split(',')[0].trim()}»`,
          example: `Suffix -${suf} builds "${clean}" from "${baseEntry.word}".`,
        };
      }
    }
  }

  return null;
}

function lookupDirectSingle(rawClean: string): WordLookupEntry | null {
  if (!rawClean || rawClean.length < 1) return null;
  if (WORD_DICTIONARY[rawClean]) {
    return WORD_DICTIONARY[rawClean];
  }

  const candidates = lemmatizeSingleToken(rawClean);
  for (const cand of candidates) {
    if (WORD_DICTIONARY[cand]) {
      return WORD_DICTIONARY[cand];
    }
  }
  return null;
}

const SEPARABLE_OBJECT_PRONOUNS = new Set([
  'it',
  'them',
  'me',
  'you',
  'him',
  'her',
  'us',
  'this',
  'that',
  'these',
  'those',
  'one',
]);

const SEPARABLE_PHRASAL_PARTICLES = new Set([
  'up',
  'down',
  'on',
  'off',
  'out',
  'in',
  'away',
  'back',
  'over',
]);

const SURFACE_GLOSSARY_RU: Record<string, string> = {
  eats: 'ест',
  eating: 'ест',
  ate: 'ел',
  drinks: 'пьёт',
  drank: 'пил',
  walks: 'идёт',
  walked: 'шёл',
  runs: 'бежит',
  running: 'бежит',
  ran: 'бежал',
  jumps: 'прыгает',
  jumped: 'прыгнул',
  sits: 'сидит',
  sat: 'сидел',
  sleeps: 'спит',
  slept: 'спал',
  plays: 'играет',
  played: 'играл',
  looks: 'смотрит',
  looked: 'посмотрел',
  watches: 'смотрит',
  watched: 'наблюдал',
  stares: 'пристально смотрит',
  stared: 'пристально смотрел',
  glances: 'мельком смотрит',
  glanced: 'мельком взглянул',
  gazes: 'глядит',
  gazed: 'глядел',
  hears: 'слышит',
  heard: 'услышал',
  listens: 'слушает',
  listened: 'слушал',
  eavesdrops: 'подслушивает',
  eavesdropped: 'подслушивал',
  overhears: 'случайно слышит',
  overheard: 'случайно услышал',
  whispers: 'шепчет',
  whispered: 'прошептал',
  paces: 'ходит взад-вперёд',
  paced: 'ходил взад-вперёд',
  sneaks: 'крадётся',
  sneaked: 'прокрался',
  snuck: 'прокрался',
  reads: 'читает',
  writes: 'пишет',
  wrote: 'написал',
  likes: 'любит',
  liked: 'понравился',
  loves: 'любит',
  loved: 'любил',
  wants: 'хочет',
  wanted: 'хотел',
  needs: 'нуждается',
  needed: 'нуждался',
  goes: 'идёт',
  went: 'пошёл',
  comes: 'приходит',
  came: 'пришёл',
  makes: 'делает',
  made: 'сделал',
  takes: 'берёт',
  took: 'взял',
  sees: 'видит',
  saw: 'увидел',
  knows: 'знает',
  knew: 'знал',
  thinks: 'думает',
  thought: 'подумал',
  feels: 'чувствует',
  felt: 'почувствовал',
  gives: 'даёт',
  gave: 'дал',
  finds: 'находит',
  found: 'нашёл',
  opens: 'открывает',
  opened: 'открыл',
  closes: 'закрывает',
  closed: 'закрыл',
  waits: 'ждёт',
  waited: 'ждал',
  hides: 'прячется',
  hid: 'спрятался',
  gets: 'получает',
  got: 'получил',
  puts: 'кладёт',
  stays: 'остаётся',
  climbs: 'взбирается',
  slides: 'скользит',
  waves: 'машет',
  drops: 'роняет',
  rises: 'поднимается',
  bakes: 'печёт',
  baked: 'испёк',
  uses: 'использует',
  used: 'использовал',
  fills: 'заполняет',
  filled: 'заполнил',
  meets: 'встречает',
  met: 'встретил',
  misses: 'пропускает',
  missed: 'пропустил',
  reminds: 'напоминает',
  reminded: 'напомнил',
  hopes: 'надеется',
  hoped: 'надеялся',
  wishes: 'желает',
  wished: 'пожелал',
  travels: 'путешествует',
  traveled: 'путешествовал',
  aims: 'целится',
  aimed: 'прицелился',
  pauses: 'делает паузу',
  paused: 'сделал паузу',
  cooks: 'готовит',
  cooked: 'приготовил',
  plans: 'планирует',
  planned: 'запланировал',
  follows: 'следует',
  followed: 'последовал',
  stops: 'останавливается',
  stopped: 'остановился',
  starts: 'начинает',
  started: 'начал',
  helps: 'помогает',
  helped: 'помог',
  calls: 'зовёт',
  called: 'позвал',
  asks: 'спрашивает',
  asked: 'спросил',
  tells: 'рассказывает',
  told: 'сказал',
  speaks: 'говорит',
  spoke: 'говорил',
  says: 'говорит',
  said: 'сказал',
  shows: 'показывает',
  showed: 'показал',
  holds: 'держит',
  held: 'держал',
  keeps: 'хранит',
  kept: 'хранил',
  leaves: 'уходит',
  left: 'ушёл',
  brings: 'приносит',
  brought: 'принёс',
  carries: 'несёт',
  carried: 'принёс',
  catches: 'ловит',
  caught: 'поймал',
  throws: 'бросает',
  threw: 'бросил',
  pushes: 'толкает',
  pushed: 'толкнул',
  pulls: 'тянет',
  pulled: 'потянул',
  stands: 'стоит',
  stood: 'стоял',
  turns: 'поворачивает',
  turned: 'повернул',
  picks: 'выбирает',
  picked: 'подобрал',
  falls: 'падает',
  fell: 'упал',
  flies: 'летит',
  flew: 'летел',
  swims: 'плывёт',
  swam: 'плыл',
  sings: 'поёт',
  sang: 'пел',
  studies: 'учит',
  studied: 'учил',
  learns: 'узнаёт',
  learned: 'выучил',
  teaches: 'учит',
  taught: 'научил',
  builds: 'строит',
  built: 'построил',
  buys: 'покупает',
  bought: 'купил',
  sells: 'продаёт',
  sold: 'продал',
  pays: 'платит',
  paid: 'заплатил',
  spends: 'тратит',
  spent: 'потратил',
  chooses: 'выбирает',
  chose: 'выбрал',
  breaks: 'ломает',
  broke: 'сломал',
  fixes: 'чинит',
  fixed: 'починил',
  checks: 'проверяет',
  checked: 'проверил',
  reaches: 'достигает',
  reached: 'достиг',
  passes: 'проходит',
  passed: 'прошёл',
  children: 'дети',
  cats: 'коты',
  dogs: 'собаки',
  birds: 'птицы',
  trees: 'деревья',
  books: 'книги',
  houses: 'дома',
};

const ARTICLE_LEMMAS = new Set(['the', 'a', 'an']);

export interface WordMorphologyHint {
  isInflected: boolean;
  baseLemma: string;
  kind:
    | 'base'
    | 'phrase'
    | 'irregular'
    | 'plural-or-3sg'
    | 'past'
    | 'progressive'
    | 'adverb-ly'
    | 'comparative'
    | 'prefix-un'
    | 'prefix-re'
    | 'agent-er';
  label: string;
  ruLabel: string;
}

export function describeWordMorphology(
  rawSurface: string,
  entry: WordLookupEntry
): WordMorphologyHint {
  const clean = normalizeLookupToken(rawSurface);
  const lemma = normalizeLookupToken(entry.lemma || entry.word);
  if (entry.isPhrase || lemma.includes(' ')) {
    const isSeparable = clean.includes(' ') && clean.split(' ').length === 3;
    return {
      isInflected: clean !== lemma,
      baseLemma: entry.lemma,
      kind: 'phrase',
      label: isSeparable
        ? `Separable phrasal verb (“${entry.lemma}”)`
        : `Multi-word phrase (“${entry.lemma}”)`,
      ruLabel: isSeparable
        ? `Разделяемый фразовый глагол («${entry.lemma}»)`
        : `Устойчивое выражение («${entry.lemma}»)`,
    };
  }
  if (!clean || clean === lemma) {
    if (clean.startsWith('un') && clean.length > 5 && WORD_DICTIONARY[clean.slice(2)]) {
      return {
        isInflected: true,
        baseLemma: clean.slice(2),
        kind: 'prefix-un',
        label: `Prefix un- + ${clean.slice(2)}`,
        ruLabel: `Приставка un- + ${clean.slice(2)} (отрицание)`,
      };
    }
    if (clean.startsWith('re') && clean.length > 5 && WORD_DICTIONARY[clean.slice(2)]) {
      return {
        isInflected: true,
        baseLemma: clean.slice(2),
        kind: 'prefix-re',
        label: `Prefix re- + ${clean.slice(2)}`,
        ruLabel: `Приставка re- + ${clean.slice(2)} (повтор)`,
      };
    }
    if (clean.endsWith('ly') && clean.length > 4 && WORD_DICTIONARY[clean.slice(0, -2)]) {
      return {
        isInflected: true,
        baseLemma: clean.slice(0, -2),
        kind: 'adverb-ly',
        label: `${clean.slice(0, -2)} + -ly (adverb)`,
        ruLabel: `${clean.slice(0, -2)} + -ly (наречие)`,
      };
    }
    return {
      isInflected: false,
      baseLemma: entry.lemma,
      kind: 'base',
      label: `Base form (${entry.partOfSpeech})`,
      ruLabel: `Базовая форма (${entry.partOfSpeech})`,
    };
  }

  if (IRREGULAR_MORPH_LEMMAS[clean] === lemma) {
    return {
      isInflected: true,
      baseLemma: entry.lemma,
      kind: 'irregular',
      label: `Inflected / irregular form of “${entry.lemma}”`,
      ruLabel: `Форма слова «${entry.lemma}»`,
    };
  }
  if (clean.endsWith('ing')) {
    return {
      isInflected: true,
      baseLemma: entry.lemma,
      kind: 'progressive',
      label: `${entry.lemma} + -ing`,
      ruLabel: `${entry.lemma} + -ing (длительное/герундий)`,
    };
  }
  if (clean.endsWith('ed') || clean.endsWith('ied')) {
    return {
      isInflected: true,
      baseLemma: entry.lemma,
      kind: 'past',
      label: `${entry.lemma} + -ed (past form)`,
      ruLabel: `${entry.lemma} + -ed (прошедшая форма)`,
    };
  }
  if (clean.endsWith('er') || clean.endsWith('est')) {
    return {
      isInflected: true,
      baseLemma: entry.lemma,
      kind: 'comparative',
      label: `${entry.lemma} + -${clean.endsWith('est') ? 'est' : 'er'}`,
      ruLabel: `${entry.lemma} + -${clean.endsWith('est') ? 'est' : 'er'} (степень/деятель)`,
    };
  }
  if (clean.endsWith('s')) {
    return {
      isInflected: true,
      baseLemma: entry.lemma,
      kind: 'plural-or-3sg',
      label: `${entry.lemma} + -s/-es (plural or 3rd person)`,
      ruLabel: `${entry.lemma} + -s/-es (мн. число или 3-е лицо ед. ч.)`,
    };
  }
  return {
    isInflected: true,
    baseLemma: entry.lemma,
    kind: 'irregular',
    label: `Form of “${entry.lemma}”`,
    ruLabel: `Форма слова «${entry.lemma}»`,
  };
}

function findPhraseEntryByTokens(cleanWords: string[]): WordLookupEntry | null {
  if (cleanWords.length < 2) return null;
  const exactKey = cleanWords.join(' ');
  if (PHRASE_DICTIONARY_NORMALIZED[exactKey]) {
    return PHRASE_DICTIONARY_NORMALIZED[exactKey];
  }

  const headCandidates = lemmatizeSingleToken(cleanWords[0]);
  if (cleanWords.length === 2) {
    const tailCandidates = lemmatizeSingleToken(cleanWords[1]);
    for (const h of headCandidates) {
      for (const t of tailCandidates) {
        const candKey = `${h} ${t}`;
        if (PHRASE_DICTIONARY_NORMALIZED[candKey]) {
          return PHRASE_DICTIONARY_NORMALIZED[candKey];
        }
      }
    }
    return null;
  }

  const midCandidates = lemmatizeSingleToken(cleanWords[1]);
  const tailCandidates = lemmatizeSingleToken(cleanWords[2]);
  for (const h of headCandidates) {
    const contiguousKey = [h, ...cleanWords.slice(1)].join(' ');
    if (PHRASE_DICTIONARY_NORMALIZED[contiguousKey]) {
      return PHRASE_DICTIONARY_NORMALIZED[contiguousKey];
    }
    for (const m of midCandidates) {
      for (const t of tailCandidates) {
        const fullKey = `${h} ${m} ${t}`;
        if (PHRASE_DICTIONARY_NORMALIZED[fullKey]) {
          return PHRASE_DICTIONARY_NORMALIZED[fullKey];
        }
      }
    }
  }

  // Separable phrasal verb: e.g. "look it up", "looked them up", "put it down"
  if (
    cleanWords.length === 3 &&
    SEPARABLE_OBJECT_PRONOUNS.has(cleanWords[1]) &&
    SEPARABLE_PHRASAL_PARTICLES.has(cleanWords[2])
  ) {
    for (const h of headCandidates) {
      const sepKey = `${h} ${cleanWords[2]}`;
      if (PHRASE_DICTIONARY_NORMALIZED[sepKey]) {
        return PHRASE_DICTIONARY_NORMALIZED[sepKey];
      }
    }
  }

  return null;
}

export function lookupWord(rawWord: string): WordLookupEntry | null {
  ensureCurriculumDictionaryAugmented();
  const clean = normalizeLookupToken(rawWord);
  if (!clean) return null;

  // Check explicit multi-word phrase lookup first if spaces are passed
  if (clean.includes(' ')) {
    const parts = clean.split(/\s+/).filter(Boolean);
    const phraseHit = findPhraseEntryByTokens(parts);
    if (phraseHit) return phraseHit;
  }

  const direct = lookupDirectSingle(clean);
  if (direct) return direct;

  return buildDynamicMorphEntry(clean);
}

function splitLeadingTrailingPunctuation(rawToken: string): {
  leading: string;
  core: string;
  trailing: string;
} {
  const match = rawToken.match(/^([^A-Za-zÀ-ÿ]*)([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’`-]*[A-Za-zÀ-ÿ]|[A-Za-zÀ-ÿ])([^A-Za-zÀ-ÿ]*)$/);
  if (!match) {
    return { leading: '', core: '', trailing: '' };
  }
  return {
    leading: match[1] ?? '',
    core: match[2] ?? '',
    trailing: match[3] ?? '',
  };
}

function matchPhraseWindow(
  tokens: string[],
  startIdx: number,
  windowSize: 2 | 3
): { entry: WordLookupEntry; leading: string; trailing: string; matchedText: string } | null {
  // tokens contains interleaved [word, whitespace, word, whitespace...]
  // Collect next `windowSize` non-whitespace tokens
  const wordIndices: number[] = [];
  for (let i = startIdx; i < tokens.length && wordIndices.length < windowSize; i++) {
    if (tokens[i] && !/^\s+$/.test(tokens[i])) {
      wordIndices.push(i);
    } else if (wordIndices.length > 0 && tokens[i] && !/^[ ]+$/.test(tokens[i])) {
      return null;
    }
  }
  if (wordIndices.length < windowSize) return null;

  const firstRaw = tokens[wordIndices[0]];
  const lastRaw = tokens[wordIndices[windowSize - 1]];
  const firstSplit = splitLeadingTrailingPunctuation(firstRaw);
  const lastSplit = splitLeadingTrailingPunctuation(lastRaw);

  if (!firstSplit.core || !lastSplit.core) return null;
  // Do not glue phrases across sentence punctuation in the middle!
  if (firstSplit.trailing && /[,.;:!?]/.test(firstSplit.trailing)) return null;
  if (windowSize === 3) {
    const midRaw = tokens[wordIndices[1]];
    const midSplit = splitLeadingTrailingPunctuation(midRaw);
    if (!midSplit.core || midSplit.leading || (midSplit.trailing && /[,.;:!?]/.test(midSplit.trailing))) {
      return null;
    }
  }
  if (lastSplit.leading) return null;

  const cleanWords = wordIndices.map((idx, pos) => {
    const part =
      pos === 0
        ? firstSplit.core
        : pos === windowSize - 1
          ? lastSplit.core
          : splitLeadingTrailingPunctuation(tokens[idx]).core;
    return normalizeLookupToken(part);
  });
  if (cleanWords.some((w) => !w)) return null;

  const found = findPhraseEntryByTokens(cleanWords);
  if (found) {
    const endRawIdx = wordIndices[windowSize - 1];
    const middleParts = tokens
      .slice(startIdx + 1, endRawIdx)
      .join('');
    const matchedSurface = `${firstSplit.core}${middleParts}${lastSplit.core}`;
    return {
      entry: found,
      leading: firstSplit.leading,
      trailing: lastSplit.trailing,
      matchedText: matchedSurface,
    };
  }

  return null;
}

export function tokenizeSentenceForLookup(sentence: string): SentenceLookupSegment[] {
  ensureCurriculumDictionaryAugmented();
  if (!sentence) return [];

  const rawParts = sentence.split(/(\s+)/);
  const out: SentenceLookupSegment[] = [];

  for (let i = 0; i < rawParts.length; ) {
    const part = rawParts[i];
    if (!part) {
      i += 1;
      continue;
    }
    if (/^\s+$/.test(part)) {
      out.push({
        text: part,
        leadingPunctuation: '',
        trailingPunctuation: '',
        matchedSurface: '',
        entry: null,
      });
      i += 1;
      continue;
    }

    // Try 3-word phrase window (including separable phrasal verbs like "look it up"), then 2-word
    const phrase3 = matchPhraseWindow(rawParts, i, 3);
    if (phrase3) {
      out.push({
        text: `${phrase3.leading}${phrase3.matchedText}${phrase3.trailing}`,
        leadingPunctuation: phrase3.leading,
        trailingPunctuation: phrase3.trailing,
        matchedSurface: phrase3.matchedText,
        entry: phrase3.entry,
      });
      let nonSpaceSeen = 0;
      while (i < rawParts.length && nonSpaceSeen < 3) {
        if (rawParts[i] && !/^\s+$/.test(rawParts[i])) nonSpaceSeen += 1;
        i += 1;
      }
      continue;
    }

    const phrase2 = matchPhraseWindow(rawParts, i, 2);
    if (phrase2) {
      out.push({
        text: `${phrase2.leading}${phrase2.matchedText}${phrase2.trailing}`,
        leadingPunctuation: phrase2.leading,
        trailingPunctuation: phrase2.trailing,
        matchedSurface: phrase2.matchedText,
        entry: phrase2.entry,
      });
      let nonSpaceSeen = 0;
      while (i < rawParts.length && nonSpaceSeen < 2) {
        if (rawParts[i] && !/^\s+$/.test(rawParts[i])) nonSpaceSeen += 1;
        i += 1;
      }
      continue;
    }

    // Single token lookup
    const split = splitLeadingTrailingPunctuation(part);
    const entry = split.core ? lookupWord(split.core) : null;
    out.push({
      text: part,
      leadingPunctuation: split.leading,
      trailingPunctuation: split.trailing,
      matchedSurface: split.core || part,
      entry,
    });
    i += 1;
  }

  return out;
}

function primaryRussianWord(entry: WordLookupEntry): string {
  const firstClause = entry.ruTranslation.split(/[;/(]/)[0] ?? entry.ruTranslation;
  return (firstClause.split(',')[0] ?? firstClause).trim();
}

function extractHighlightCandidatesRu(entry: WordLookupEntry): string[] {
  const rawParts = entry.ruTranslation
    .split(/[,;/()]/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 2);
  const expanded = new Set<string>();
  for (const part of rawParts) {
    expanded.add(part);
    for (const token of part.split(/\s+/)) {
      if (token.length >= 3) {
        expanded.add(token);
        // Add stem prefix (~first 4 chars for Russian inflection matching)
        if (token.length >= 5) {
          expanded.add(token.slice(0, token.length - 2));
        }
      }
    }
  }
  return Array.from(expanded);
}

export function buildContextLookupResult(
  sentenceEn: string,
  segment: SentenceLookupSegment,
  options?: {
    track?: AgeTrack;
    sentenceRu?: string;
  }
): ContextLookupResult | null {
  if (!segment.entry) return null;
  const entry = segment.entry;
  const track = options?.track ?? 'teens';
  const explanation =
    track === 'kids' ? entry.kidsDefinition : entry.definition;
  const isTargetArticle = ARTICLE_LEMMAS.has(normalizeLookupToken(entry.lemma));

  const explicitRu = options?.sentenceRu?.trim();
  if (explicitRu) {
    const candidates = isTargetArticle ? [] : extractHighlightCandidatesRu(entry);
    const wordsInRu = explicitRu.match(/[А-Яа-яЁё-]+/g) ?? [];
    const matched = wordsInRu.filter((rw) => {
      const low = rw.toLowerCase();
      return candidates.some((c) => low === c || (c.length >= 4 && low.startsWith(c)));
    });
    return {
      surface: segment.matchedSurface || entry.word,
      entry,
      sentenceEn,
      sentenceRu: explicitRu,
      isSynthesizedRu: false,
      matchedRuHighlights: isTargetArticle
        ? []
        : matched.length > 0
          ? Array.from(new Set(matched))
          : [primaryRussianWord(entry)],
      explanation,
    };
  }

  // Synthesize a clean, readable contextual Russian translation / gloss across all segments
  const allSegments = tokenizeSentenceForLookup(sentenceEn);
  const ruPieces: string[] = [];
  let targetRuWord = isTargetArticle ? '' : primaryRussianWord(entry);

  for (const seg of allSegments) {
    if (!seg.matchedSurface) {
      if (seg.text) ruPieces.push(seg.text);
      continue;
    }

    const clean = normalizeLookupToken(seg.matchedSurface);
    const isTarget =
      seg.matchedSurface === segment.matchedSurface &&
      seg.entry?.lemma === entry.lemma;

    if (clean in SURFACE_GLOSSARY_RU) {
      const chosen = SURFACE_GLOSSARY_RU[clean];
      if (isTarget) targetRuWord = chosen;
      ruPieces.push(`${seg.leadingPunctuation}${chosen}${seg.trailingPunctuation}`);
      continue;
    }

    if (clean in WORD_GLOSSARY_RU) {
      const mapped = WORD_GLOSSARY_RU[clean];
      if (!mapped) {
        // Articles (the / a / an) have no standalone Russian word — omit from sentence synthesis
        continue;
      }
      if (isTarget) targetRuWord = mapped;
      ruPieces.push(`${seg.leadingPunctuation}${mapped}${seg.trailingPunctuation}`);
      continue;
    }

    if (seg.entry) {
      const gloss = primaryRussianWord(seg.entry);
      if (isTarget) targetRuWord = gloss;
      ruPieces.push(`${seg.leadingPunctuation}${gloss}${seg.trailingPunctuation}`);
    } else {
      ruPieces.push(seg.text);
    }
  }

  const rawJoined = ruPieces
    .join('')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const sentenceRu =
    rawJoined.length > 0
      ? rawJoined.charAt(0).toUpperCase() + rawJoined.slice(1)
      : isTargetArticle
        ? ''
        : primaryRussianWord(entry);

  return {
    surface: segment.matchedSurface || entry.word,
    entry,
    sentenceEn,
    sentenceRu,
    isSynthesizedRu: true,
    matchedRuHighlights: targetRuWord ? [targetRuWord] : [],
    explanation,
  };
}
