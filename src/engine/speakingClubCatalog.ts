import type { CefrLevel } from '../types/learning.ts';
import type {
  AiCoHostPersona,
  MultiplayerChatMessage,
  MultiplayerRoomSummary,
  SpeakingClubLevelFilter,
  SpeakingClubQuestion,
  SpeakingClubThemeId,
  SpeakingClubTopicState,
} from '../types/multiplayer.ts';
import type {
  BoxCollider,
  CylinderCollider,
  WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import type { TownBounds, TownLocationId, Vec3Town } from './catTownWorld.ts';

export interface SpeakingClubRoomSpec {
  themeId: SpeakingClubThemeId;
  roomId: string;
  title: string;
  topicTitle: string;
  subtitle: string;
  description: string;
  level: CefrLevel;
  atmosphere: 'day' | 'twilight' | 'night';
  accentHex: string;
  locationId: TownLocationId;
  envLabel: string;
  propLabels: string[];
  keywords: string[];
  questions: SpeakingClubQuestion[];
  coHosts: [AiCoHostPersona, AiCoHostPersona];
  bounds: TownBounds;
  spawn: { position: Vec3Town; yaw: number };
  cameraOffset: Vec3Town;
  cameraTargetOffset: Vec3Town;
  cylinders: CylinderCollider[];
  boxes: BoxCollider[];
}

export const SPEAKING_ROUND_QUESTION_TARGET = 3;
export const SPEAKING_ROUND_XP_REWARD = 25;
export const SPEAKING_ROUND_COIN_REWARD = 15;
export const SPEAKING_TIMER_DURATION_SEC = 180;

export const SPEAKING_CLUB_LEVEL_FILTERS: {
  id: SpeakingClubLevelFilter;
  label: string;
}[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'A1', label: 'Kids / A1' },
  { id: 'A2', label: 'A2' },
  { id: 'B1', label: 'B1' },
  { id: 'B2', label: 'B2' },
  { id: 'C1', label: 'C1' },
  { id: 'C2', label: 'C2' },
];

export const SPEAKING_CLUB_ROOMS: SpeakingClubRoomSpec[] = [
  {
    themeId: 'cozy-real-estate-lounge',
    roomId: 'real-estate-lounge',
    title: 'Cozy Real Estate Lounge',
    topicTitle: 'Housing & Renting',
    subtitle: 'Own vs. rent, house vs. housing, neighborhoods & dream homes',
    description:
      'Settle beside the architectural scale-home model and blueprint wall to compare cozy apartments, suburbs, and dream rooms.',
    level: 'A2',
    atmosphere: 'day',
    accentHex: '#10B981',
    locationId: 'cafe',
    envLabel: 'Model Home Plinth & Emerald Sofa Lounge',
    propLabels: ['Scale House Plinth', 'Warm Floor Lamp', 'Emerald Lounge Sofas', 'Blueprint Board'],
    keywords: ['own', 'rent', 'house', 'housing', 'suburbs', 'deposit'],
    questions: [
      {
        id: 're-q1',
        prompt: 'Would you rather rent a bright city apartment or own a quiet house in the suburbs? Why?',
        starter: 'I would rather rent / own in the suburbs because...',
        focusTip: 'Remember: "house" is countable ("a house"), while "housing" is uncountable ("affordable housing").',
      },
      {
        id: 're-q2',
        prompt: 'What three details make an apartment or house feel truly cozy to you?',
        starter: 'For me, good housing feels cozy when it has...',
        focusTip: 'Use "there is / there are" cleanly for furniture and natural light.',
      },
      {
        id: 're-q3',
        prompt: 'What surprises people most about deposits or moving costs when renting a new place?',
        starter: 'When you rent a new place, a deposit can be...',
        focusTip: '"Own" describes property belonging to you; "rent" means paying monthly.',
      },
      {
        id: 're-q4',
        prompt: 'If you could redesign one room in your dream home, what would you add first?',
        starter: 'If I redesigned one room, I would add...',
        focusTip: 'Practice second conditional: "If I redesigned..., I would..."',
      },
    ],
    coHosts: [
      {
        id: 'ai-hazel',
        name: 'Hazel',
        roleLabel: 'City Renter',
        stanceLabel: 'Loves flexible renting downtown',
        voiceStyle: 'warm, energetic city-dweller who prefers short leases and nearby cafés',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['mint-scarf'],
        anchorPos: { x: -2.4, y: 0, z: -1.1 },
        anchorYaw: 0.45,
        openingByQuestionIndex: [
          'Renting downtown keeps life flexible — no surprise roof repairs for me! Which side sounds better to you?',
          'Warm lamps and big windows beat huge empty rooms any day.',
          'The security deposit always catches first-time renters off guard!',
          'I would turn a sunny balcony into a mini herb garden.',
        ],
      },
      {
        id: 'ai-barnaby',
        name: 'Barnaby',
        roleLabel: 'Suburb Planner',
        stanceLabel: 'Prefers owning a quiet house with a garden',
        voiceStyle: 'thoughtful homeowner who values stability, suburbs, and long-term housing value',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['dapper-bowtie', 'monocle-mustache'],
        anchorPos: { x: 2.45, y: 0, z: -1.0 },
        anchorYaw: -0.45,
        openingByQuestionIndex: [
          'Owning a quiet house in the suburbs gives you peace, a garden, and real housing stability.',
          'Quiet neighbors and solid storage space matter just as much as sunlight.',
          'Saving ahead for a deposit makes moving day much calmer.',
          'I would build a quiet reading library with floor-to-ceiling shelves!',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.8, y: 4.9, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.75, z: -0.6 },
    cylinders: [
      { id: 'floor-lamp', label: 'Warm Floor Lamp', x: -4.2, z: -2.8, radius: 0.55, minY: 0, maxY: 2.5, kind: 'lamp' },
      { id: 'lounge-plant-sw', label: 'Corner Plant West', x: -5.6, z: 2.4, radius: 0.52, minY: 0, maxY: 1.4, kind: 'tree' },
      { id: 'lounge-plant-ne', label: 'Corner Plant East', x: 5.6, z: -5.2, radius: 0.48, minY: 0, maxY: 1.4, kind: 'tree' },
    ],
    boxes: [
      { id: 'model-plinth', label: 'Scale House Plinth', minX: -1.15, maxX: 1.15, minY: 0, maxY: 1.45, minZ: -1.55, maxZ: -0.05, kind: 'prop' },
      { id: 'lounge-coffee-table', label: 'Oak Coffee Table', minX: -0.68, maxX: 0.68, minY: 0, maxY: 0.48, minZ: 0.72, maxZ: 1.58, kind: 'furniture' },
      { id: 'lounge-sofa-west', label: 'Emerald Sofa West', minX: -4.1, maxX: -2.5, minY: 0, maxY: 0.9, minZ: 0.2, maxZ: 2.1, kind: 'furniture' },
      { id: 'lounge-sofa-east', label: 'Emerald Sofa East', minX: 2.5, maxX: 4.1, minY: 0, maxY: 0.9, minZ: 0.2, maxZ: 2.1, kind: 'furniture' },
      { id: 'blueprint-wall', label: 'Blueprint Board', minX: -2.2, maxX: 2.2, minY: 0, maxY: 2.6, minZ: -4.6, maxZ: -3.9, kind: 'prop' },
      { id: 'lounge-bookshelf', label: 'Corner Bookshelf', minX: -6.45, maxX: -4.75, minY: 0, maxY: 2.25, minZ: -6.75, maxZ: -6.15, kind: 'furniture' },
    ],
  },
  {
    themeId: 'starlight-observatory',
    roomId: 'observatory-club',
    title: 'Starlight Observatory',
    topicTitle: 'Future, Tech & Dreams',
    subtitle: 'AI, space exploration & personal milestones',
    description:
      'Gaze under a twinkling night dome beside a brass telescope and star globe to share bold predictions and future goals.',
    level: 'B1',
    atmosphere: 'night',
    accentHex: '#6366F1',
    locationId: 'observatory',
    envLabel: 'Star Dome, Brass Telescope & Starlight Parapet',
    propLabels: ['Observatory Dome', 'Brass Telescope', 'Celestial Globe', 'Starlight Lanterns'],
    keywords: ['forecast', 'orbit', 'innovation', 'ambition', 'curious', 'milestone'],
    questions: [
      {
        id: 'st-q1',
        prompt: 'Which future innovation do you forecast will help everyday life most in the next ten years?',
        starter: 'I forecast that... will make daily life easier because...',
        focusTip: 'Use "will probably" or "might" when making measured future predictions.',
      },
      {
        id: 'st-q2',
        prompt: 'If you could join a calm weekend trip into Earth orbit, would you go—or stay grounded?',
        starter: 'Even if orbit looked amazing, I would...',
        focusTip: 'Keep "would + base verb" clean without adding "-s" or "to".',
      },
      {
        id: 'st-q3',
        prompt: 'What is one personal milestone you feel genuinely curious and ambitious to reach next year?',
        starter: 'My next big milestone is... and my first step is...',
        focusTip: 'Connect goals smoothly with "in order to" or "so that".',
      },
      {
        id: 'st-q4',
        prompt: 'Should smart AI helpers stay invisible background tools or playful visible characters?',
        starter: 'Personally, I think helpful AI should...',
        focusTip: 'Express balanced opinions with "On one hand... on the other hand..."',
      },
    ],
    coHosts: [
      {
        id: 'ai-nova',
        name: 'Nova',
        roleLabel: 'Space Optimist',
        stanceLabel: 'Thrilled by orbit, AI, and bold tech leaps',
        voiceStyle: 'curious optimist who cheers for ambitious moonshots and sci-fi tools',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['star-crown', 'neon-visor'],
        anchorPos: { x: -2.3, y: 0, z: 0.4 },
        anchorYaw: 0.65,
        openingByQuestionIndex: [
          'Instant translation glasses and clean micro-grids will transform daily life faster than we think!',
          'Sign me up for orbit immediately — imagine sipping cocoa while watching a blue sunrise!',
          'My next milestone is mapping three new constellations from this deck.',
          'Playful characters make complex tools feel welcoming instead of cold.',
        ],
      },
      {
        id: 'ai-orion',
        name: 'Prof. Orion',
        roleLabel: 'Mindful Futurist',
        stanceLabel: 'Asks how tech serves calm human connection',
        voiceStyle: 'thoughtful astronomer who balances innovation with quiet human craft',
        catPersona: 'pink-teacher',
        variant: 'companionB',
        equippedOutfits: ['wizard-hat', 'mint-scarf'],
        anchorPos: { x: 2.35, y: 0, z: 0.3 },
        anchorYaw: -0.65,
        openingByQuestionIndex: [
          'True innovation succeeds when it gives people back quiet time, not just faster screens.',
          'Earth looks pretty magical from down here with tea and warm blankets, though orbit sounds tempting!',
          'Small steady milestones beat loud overnight promises every time.',
          'Clear design matters most so learners always stay in control.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 5.0, y: 5.1, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.8 },
    cylinders: [
      { id: 'obs-dome', label: 'Observatory Dome', x: -3.2, z: -2.9, radius: 1.65, minY: 0, maxY: 3.0, kind: 'dome' },
      { id: 'brass-scope', label: 'Brass Telescope', x: 2.4, z: -2.2, radius: 0.72, minY: 0, maxY: 1.8, kind: 'prop' },
      { id: 'celestial-globe', label: 'Celestial Globe', x: 0, z: -1.6, radius: 0.68, minY: 0, maxY: 1.6, kind: 'prop' },
      { id: 'star-lectern', label: 'Star Chart Lectern', x: -1.4, z: -4.6, radius: 0.52, minY: 0, maxY: 1.25, kind: 'prop' },
    ],
    boxes: [],
  },
  {
    themeId: 'cozy-cat-cafe',
    roomId: 'cat-cafe-club',
    title: 'Cozy Cat Café',
    topicTitle: 'Food, Habits & Daily Routine',
    subtitle: 'Cafés, simple cooking & your ideal weekend',
    description:
      'Gather on a warm wooden patio with striped café awnings, steaming mugs, and pastry displays for relaxed everyday English.',
    level: 'A1',
    atmosphere: 'day',
    accentHex: '#F59E0B',
    locationId: 'cafe',
    envLabel: 'Striped Espresso Counter & Steaming Tea Patio',
    propLabels: ['Pastry Counter', 'Steaming Mug Table', 'Striped Awning', 'Cozy Patio Chairs'],
    keywords: ['routine', 'mug', 'habit', 'weekend', 'relax', 'cozy'],
    questions: [
      {
        id: 'cf-q1',
        prompt: 'What is the very first thing in your morning routine—warm tea, coffee, or a quick stretch?',
        starter: 'Every morning, I usually start my routine with...',
        focusTip: 'Frequency words like "usually" and "always" go right before the main verb ("I usually drink").',
      },
      {
        id: 'cf-q2',
        prompt: 'Do you prefer relaxing at home on the weekend or visiting a busy neighborhood café?',
        starter: 'On the weekend, I love to relax at... because...',
        focusTip: 'Say "on the weekend" or "at the weekend"—both sound natural!',
      },
      {
        id: 'cf-q3',
        prompt: 'What simple snack or warm drink always puts you in a cozy mood?',
        starter: 'A warm mug of... always makes me feel cozy!',
        focusTip: 'Use "a mug of tea" or "a slice of toast" for snacks and drinks.',
      },
    ],
    coHosts: [
      {
        id: 'ai-mochi',
        name: 'Mochi',
        roleLabel: 'Early Barista',
        stanceLabel: 'Loves crisp morning routines & fresh tea',
        voiceStyle: 'cheerful pastry-loving cat who wakes up early and enjoys tidy habits',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['chef-hat'],
        anchorPos: { x: -2.2, y: 0, z: -0.5 },
        anchorYaw: 0.5,
        openingByQuestionIndex: [
          'A hot mug of green tea at 7:30 a.m. makes my whole morning feel bright and calm!',
          'Cafés on Saturday morning are the best—sunlight, pastries, and friendly chatter.',
          'Warm cinnamon toast with tea is my #1 cozy treat.',
        ],
      },
      {
        id: 'ai-latte',
        name: 'Latte',
        roleLabel: 'Weekend Sleeper',
        stanceLabel: 'Loves slow cozy mornings & late brunch',
        voiceStyle: 'easygoing cat who loves slow pajamas, late cocoa, and zero alarm clocks',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['bunny-ears', 'mint-scarf'],
        anchorPos: { x: 2.25, y: 0, z: -0.4 },
        anchorYaw: -0.5,
        openingByQuestionIndex: [
          'My favorite routine is sleeping 15 extra minutes before even touching a mug!',
          'Staying curled up at home with cozy blankets wins every Sunday.',
          'Hot chocolate with marshmallows tastes twice as good when it rains.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.8, y: 4.8, z: 6.2 },
    cameraTargetOffset: { x: 0, y: 0.7, z: -0.7 },
    cylinders: [
      { id: 'cafe-bistro-w', label: 'Patio Table West', x: -3.2, z: 1.5, radius: 0.72, minY: 0, maxY: 0.85, kind: 'prop' },
      { id: 'cafe-bistro-e', label: 'Patio Table East', x: 3.2, z: 1.5, radius: 0.72, minY: 0, maxY: 0.85, kind: 'prop' },
    ],
    boxes: [
      { id: 'pastry-kiosk', label: 'Espresso Counter', minX: -1.9, maxX: 1.9, minY: 0, maxY: 2.3, minZ: -3.8, maxZ: -2.2, kind: 'prop' },
      { id: 'center-tea-table', label: 'Tea Table', minX: -0.9, maxX: 0.9, minY: 0, maxY: 0.82, minZ: -0.5, maxZ: 0.7, kind: 'furniture' },
    ],
  },
  {
    themeId: 'sunset-departure-gate',
    roomId: 'departure-gate-club',
    title: 'Sunset Departure Gate',
    topicTitle: 'Travel & Culture',
    subtitle: 'Flights, itineraries, local food & living abroad',
    description:
      'Wait at a glowing twilight boarding gate with a split-flap departure sign and rolling suitcases while swapping travel stories.',
    level: 'B1',
    atmosphere: 'twilight',
    accentHex: '#FB7185',
    locationId: 'bus-stop',
    envLabel: 'Departure Split-Flap Gate & Sunset Tarmac',
    propLabels: ['Departure Board', 'Gate Canopy Bench', 'Rolling Suitcases', 'Runway Beacon'],
    keywords: ['boarding', 'itinerary', 'abroad', 'luggage', 'local', 'discover'],
    questions: [
      {
        id: 'tr-q1',
        prompt: 'Do you enjoy planning a detailed itinerary before flying, or discovering local spots spontaneously?',
        starter: 'When I travel, I usually prefer... because...',
        focusTip: 'Remember: "luggage" and "baggage" stay singular—say "a piece of luggage", never "luggages".',
      },
      {
        id: 'tr-q2',
        prompt: 'If you could live abroad for six months to practice English, which neighborhood or city would you pick?',
        starter: 'I would love to spend six months abroad in... because...',
        focusTip: 'Notice "live abroad" takes no preposition ("in abroad" is not needed).',
      },
      {
        id: 'tr-q3',
        prompt: 'What is the very first thing you pack in your carry-on luggage before heading to boarding?',
        starter: 'I never pass boarding without packing...',
        focusTip: '"Boarding" describes stepping onto a flight; "board" is the verb.',
      },
      {
        id: 'tr-q4',
        prompt: 'Tell us about one memorable local food, street market, or train ride you discovered while traveling.',
        starter: 'One local highlight I discovered was...',
        focusTip: 'Use past simple ("discovered", "tasted", "missed") for finished trips.',
      },
    ],
    coHosts: [
      {
        id: 'ai-milo-cap',
        name: 'Capt. Milo',
        roleLabel: 'Checklist Pro',
        stanceLabel: 'Never travels without a color-coded itinerary',
        voiceStyle: 'organized pilot cat who arrives early at the gate with backup maps',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['pilot-goggles', 'explorer-pack'],
        anchorPos: { x: -2.4, y: 0, z: 0.1 },
        anchorYaw: 0.6,
        openingByQuestionIndex: [
          'A clear itinerary lets you breeze past boarding stress without missing the best museum hours!',
          'A rainy coastal town in Scotland or Vancouver sounds amazing for cozy café reading.',
          'Noise-canceling headphones, passport pouch, and a spare pen go straight into my carry-on.',
          'Riding a wooden mountain tram at sunrise stays with you forever.',
        ],
      },
      {
        id: 'ai-sora',
        name: 'Sora',
        roleLabel: 'Free Wanderer',
        stanceLabel: 'Packs one light bag and asks locals for tips',
        voiceStyle: 'easygoing wanderer who loves unplanned street food and surprise alleys',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['mint-scarf'],
        anchorPos: { x: 2.4, y: 0, z: 0.15 },
        anchorYaw: -0.6,
        openingByQuestionIndex: [
          'Half the fun is getting slightly lost and finding a tiny local noodle shop not on any itinerary!',
          'Tokyo or Lisbon would keep me exploring tiny side streets every single evening.',
          'Light luggage with just two sweaters saves my shoulders on long staircases.',
          'Fresh warm pastries from a 6 a.m. harbor bakery beat any guidebook stop!',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 4.9, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.8, z: -0.7 },
    cylinders: [
      { id: 'tarmac-beacon', label: 'Runway Beacon', x: 4.2, z: -2.5, radius: 0.45, minY: 0, maxY: 2.8, kind: 'lamp' },
      { id: 'gate-palm-sw', label: 'Terminal Palm West', x: -5.6, z: 2.2, radius: 0.52, minY: 0, maxY: 1.5, kind: 'tree' },
      { id: 'gate-palm-ne', label: 'Terminal Palm East', x: 5.6, z: -5.2, radius: 0.48, minY: 0, maxY: 1.5, kind: 'tree' },
    ],
    boxes: [
      { id: 'departure-board', label: 'Departure Gate Board', minX: -2.1, maxX: 2.1, minY: 0, maxY: 2.6, minZ: -4.1, maxZ: -3.2, kind: 'prop' },
      { id: 'gate-podium', label: 'Boarding Podium', minX: -4.42, maxX: -3.18, minY: 0, maxY: 1.15, minZ: -2.9, maxZ: -2.1, kind: 'prop' },
      { id: 'checkin-kiosk', label: 'Self Check-In Kiosk', minX: 3.2, maxX: 4.0, minY: 0, maxY: 1.5, minZ: -3.75, maxZ: -3.05, kind: 'prop' },
      { id: 'gate-column-nw', label: 'Terminal Brick Column', minX: -6.85, maxX: -5.95, minY: 0, maxY: 3.8, minZ: -6.25, maxZ: -5.35, kind: 'prop' },
      { id: 'gate-bench', label: 'Gate Waiting Bench', minX: -2.8, maxX: -0.9, minY: 0, maxY: 0.85, minZ: -1.4, maxZ: -0.4, kind: 'furniture' },
      { id: 'suitcase-stack', label: 'Rolling Suitcases', minX: 1.5, maxX: 2.7, minY: 0, maxY: 0.9, minZ: -1.5, maxZ: -0.5, kind: 'prop' },
    ],
  },
  {
    themeId: 'midnight-jazz-rooftop',
    roomId: 'jazz-rooftop-club',
    title: 'Midnight Jazz Rooftop',
    topicTitle: 'Movies, Music & Games',
    subtitle: 'Stories, soundtracks, characters & favorite worlds',
    description:
      'Hang out under warm bistro string lights beside a brass sax stage and neon lounge tables to talk films, music, and games.',
    level: 'A2',
    atmosphere: 'night',
    accentHex: '#A855F7',
    locationId: 'plaza',
    envLabel: 'String-Lit Jazz Stage & Rooftop Bistro Deck',
    propLabels: ['Bistro Lantern String', 'Stage Mic & Sax Stand', 'Acoustic Speaker', 'Neon Vinyl Table'],
    keywords: ['soundtrack', 'plot', 'rhythm', 'scene', 'character', 'genre'],
    questions: [
      {
        id: 'jz-q1',
        prompt: 'What movie, song, or game soundtrack gives you instant energy whenever a favorite scene starts?',
        starter: 'My favorite soundtrack is from... because the rhythm feels...',
        focusTip: 'Use adjectives after "feels" or "sounds": "the music sounds upbeat / dramatic".',
      },
      {
        id: 'jz-q2',
        prompt: 'Which matters more to you in a film or story game: an unforgettable character or a surprising plot?',
        starter: 'I care more about a great character / plot because...',
        focusTip: 'Compare smoothly using "even though" or "while".',
      },
      {
        id: 'jz-q3',
        prompt: 'What genre of music or game helps you focus or wind down late at night?',
        starter: 'Late at night, my go-to genre is... since...',
        focusTip: 'Say "listen to jazz" (always include "to" after "listen"!).',
      },
    ],
    coHosts: [
      {
        id: 'ai-biscuit',
        name: 'Biscuit',
        roleLabel: 'Story Buff',
        stanceLabel: 'Judges everything by clever plot and character',
        voiceStyle: 'cinematic cat who remembers dialogue scenes and character arcs',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['detective-loupe'],
        anchorPos: { x: -2.25, y: 0, z: -0.6 },
        anchorYaw: 0.5,
        openingByQuestionIndex: [
          'A quiet piano theme during an emotional scene gives me goosebumps every single time!',
          'Give me a flawed, witty character any day—even a slow plot feels alive with great dialogue.',
          'Cozy mystery audiobooks and gentle lo-fi jazz are undefeated.',
        ],
      },
      {
        id: 'ai-cleo',
        name: 'Cleo',
        roleLabel: 'Rhythm Maker',
        stanceLabel: 'Follows rhythm, groove, and atmosphere first',
        voiceStyle: 'cool rooftop DJ cat who cares deeply about rhythm and vibe',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['star-shades'],
        anchorPos: { x: 2.35, y: 0, z: -0.5 },
        anchorYaw: -0.5,
        openingByQuestionIndex: [
          'A crisp walking bassline and upbeat rhythm can turn any rainy Tuesday into a movie!',
          'Twist plots hook me fast—especially when hints were hiding in plain sight in scene one.',
          'Late-night rooftop jazz and rhythm games keep my paws tapping!',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.8, y: 5.0, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'jazz-stage', label: 'Jazz Stage Platform', x: 0, z: -2.2, radius: 1.55, minY: 0, maxY: 1.4, topSurfaceY: 0.32, kind: 'prop' },
      { id: 'rooftop-lamp-l', label: 'String Post West', x: -4.1, z: -3.2, radius: 0.35, minY: 0, maxY: 2.9, kind: 'lamp' },
      { id: 'rooftop-lamp-r', label: 'String Post East', x: 4.1, z: -3.2, radius: 0.35, minY: 0, maxY: 2.9, kind: 'lamp' },
    ],
    boxes: [
      { id: 'neon-table-l', label: 'Bistro Table West', minX: -3.7, maxX: -2.5, minY: 0, maxY: 0.9, minZ: 0.5, maxZ: 1.7, kind: 'furniture' },
      { id: 'neon-table-r', label: 'Bistro Table East', minX: 2.5, maxX: 3.7, minY: 0, maxY: 0.9, minZ: 0.5, maxZ: 1.7, kind: 'furniture' },
    ],
  },
  {
    themeId: 'emerald-botanical-deck',
    roomId: 'botanical-deck-club',
    title: 'Emerald Botanical Deck',
    topicTitle: 'Health, Stress & Balance',
    subtitle: 'Habits, calm energy & smart recharging',
    description:
      'Breathe easy on a sunlit timber conservatory deck filled with lush monstera planters, a soothing water basin, and garden pergola.',
    level: 'B1',
    atmosphere: 'day',
    accentHex: '#059669',
    locationId: 'park',
    envLabel: 'Sunlit Conservatory Pergola & Koi Water Basin',
    propLabels: ['Timber Pergola', 'Monstera Planters', 'Water Basin', 'Garden Lounge Bench'],
    keywords: ['balance', 'recharge', 'calm', 'focus', 'stretch', 'recover'],
    questions: [
      {
        id: 'bo-q1',
        prompt: 'What small habit helps you recover your focus when screens start draining your battery?',
        starter: 'Whenever my focus drops, I recharge by...',
        focusTip: 'Notice "by + -ing" explains a method: "by taking a walk" or "by stretching".',
      },
      {
        id: 'bo-q2',
        prompt: 'Do you recharge faster through stillness—like quiet tea—or active movement like stretching outside?',
        starter: 'For me, true balance comes more from... because...',
        focusTip: 'Use "calm" as an adjective ("stay calm") or verb ("calm down").',
      },
      {
        id: 'bo-q3',
        prompt: 'What does a balanced week actually look like when study, hobbies, and rest work together?',
        starter: 'A healthy balance in my week includes...',
        focusTip: 'Avoid "spend times"—keep "time" singular ("spend quiet time outdoors").',
      },
    ],
    coHosts: [
      {
        id: 'ai-willow',
        name: 'Willow',
        roleLabel: 'Zen Gardener',
        stanceLabel: 'Finds balance in quiet leaves, breath, and calm',
        voiceStyle: 'gentle plant-loving cat who prefers herbal tea and unhurried stillness',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['mint-scarf'],
        anchorPos: { x: -2.4, y: 0, z: -0.4 },
        anchorYaw: 0.55,
        openingByQuestionIndex: [
          'Stepping outside for five slow breaths without checking my phone resets everything.',
          'Watering plants slowly in silence helps me recover twice as fast as rushing.',
          'Leaving one empty evening each week keeps stress from piling up.',
        ],
      },
      {
        id: 'ai-dash',
        name: 'Dash',
        roleLabel: 'Active Mover',
        stanceLabel: 'Recharges energy with brisk stretches and runs',
        voiceStyle: 'upbeat athletic cat who shakes off stress through movement and sunlight',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['propeller-beanie'],
        anchorPos: { x: 2.35, y: 0, z: -0.4 },
        anchorYaw: -0.55,
        openingByQuestionIndex: [
          'A brisk ten-minute walk around the block clears brain fog way faster than another snack!',
          'Movement burns off tight shoulders—even a quick 3-minute stretch changes my focus.',
          'Packing exercise into short morning bursts leaves the whole evening free to chill.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 4.9, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.75, z: -0.6 },
    cylinders: [
      { id: 'water-basin', label: 'Conservatory Water Basin', x: 0, z: -1.4, radius: 1.35, minY: 0, maxY: 0.7, kind: 'fountain' },
      { id: 'planter-nw', label: 'Monstera Planter West', x: -3.9, z: -2.8, radius: 0.65, minY: 0, maxY: 1.5, kind: 'tree' },
      { id: 'planter-ne', label: 'Monstera Planter East', x: 3.9, z: -2.8, radius: 0.65, minY: 0, maxY: 1.5, kind: 'tree' },
      { id: 'pergola-post-w', label: 'Pergola Timber Post West', x: -4.8, z: -4.4, radius: 0.28, minY: 0, maxY: 3.4, kind: 'column' },
      { id: 'pergola-post-e', label: 'Pergola Timber Post East', x: 4.8, z: -4.4, radius: 0.28, minY: 0, maxY: 3.4, kind: 'column' },
      { id: 'garden-lantern-w', label: 'Stone Lantern West', x: -4.8, z: -5.4, radius: 0.42, minY: 0, maxY: 1.4, kind: 'lamp' },
      { id: 'garden-lantern-e', label: 'Stone Lantern East', x: 4.8, z: -5.4, radius: 0.42, minY: 0, maxY: 1.4, kind: 'lamp' },
      { id: 'garden-planter-sw', label: 'Conservatory Planter West', x: -5.6, z: 2.6, radius: 0.48, minY: 0, maxY: 1.35, kind: 'tree' },
      { id: 'garden-planter-se', label: 'Conservatory Planter East', x: 5.4, z: 2.2, radius: 0.48, minY: 0, maxY: 1.35, kind: 'tree' },
    ],
    boxes: [
      { id: 'garden-bench-w', label: 'Conservatory Bench', minX: -4.2, maxX: -2.6, minY: 0, maxY: 0.85, minZ: 0.6, maxZ: 1.8, kind: 'furniture' },
    ],
  },
  {
    themeId: 'lantern-night-market',
    roomId: 'night-market-club',
    title: 'Lantern Night Market',
    topicTitle: 'Money, Shopping & Value',
    subtitle: 'Budgets, smart bargains & online vs. local shops',
    description:
      'Stroll between glowing red-gold lantern arches and wooden market stalls to debate smart budgets, local crafts, and real value.',
    level: 'A2',
    atmosphere: 'twilight',
    accentHex: '#EA580C',
    locationId: 'post-office',
    envLabel: 'Glowing Lantern Arch & Craft Market Stalls',
    propLabels: ['Glowing Lantern Arch', 'Timber Market Cart', 'Craft Crates', 'Bazaar Counter'],
    keywords: ['budget', 'bargain', 'spend', 'worth', 'compare', 'value'],
    questions: [
      {
        id: 'mk-q1',
        prompt: 'When shopping, do you hunt for the best bargain or spend more for lasting quality and value?',
        starter: 'Usually, I prefer to... because it feels more worth the money when...',
        focusTip: 'Remember: "worth + noun / -ing" ("worth buying", "worth the price").',
      },
      {
        id: 'mk-q2',
        prompt: 'What is one simple rule that helps you stick to a weekly budget?',
        starter: 'To protect my budget, I always compare... before I spend...',
        focusTip: '"Spend money on + noun" ("spend coins on books", not "for books").',
      },
      {
        id: 'mk-q3',
        prompt: 'Would you rather browse lively local night markets or compare reviews online from home?',
        starter: 'I enjoy... more because you can...',
        focusTip: 'Practice comparatives cleanly: "more reliable", "easier to compare".',
      },
    ],
    coHosts: [
      {
        id: 'ai-penny',
        name: 'Penny',
        roleLabel: 'Budget Hawk',
        stanceLabel: 'Loves smart comparisons and clever bargains',
        voiceStyle: 'sharp cheerful bargain-hunter who checks every price tag before buying',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['pearl-necklace'],
        anchorPos: { x: -2.3, y: 0, z: 0.2 },
        anchorYaw: 0.55,
        openingByQuestionIndex: [
          'Finding a handmade bowl at half price feels way better than paying full retail!',
          'Wait 24 hours before buying anything non-essential—half the time the urge vanishes.',
          'Online comparison tables stop me from overpaying on impulse.',
        ],
      },
      {
        id: 'ai-kuro',
        name: 'Kuro',
        roleLabel: 'Craft Supporter',
        stanceLabel: 'Invests in durable local work and real value',
        voiceStyle: 'calm craft enthusiast who backs neighborhood makers and long-lasting goods',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['explorer-pack'],
        anchorPos: { x: 2.3, y: 0, z: 0.2 },
        anchorYaw: -0.55,
        openingByQuestionIndex: [
          'Cheap items break fast—one sturdy coat is worth paying extra once.',
          'Separating "fun coins" into a small jar lets you enjoy treats guilt-free.',
          'Chatting directly with local makers under warm market lanterns beats sterile web pages!',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 4.9, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'arch-pillar-w', label: 'Lantern Pillar West', x: -1.75, z: -2.8, radius: 0.32, minY: 0, maxY: 2.8, kind: 'column' },
      { id: 'arch-pillar-e', label: 'Lantern Pillar East', x: 1.75, z: -2.8, radius: 0.32, minY: 0, maxY: 2.8, kind: 'column' },
    ],
    boxes: [
      { id: 'market-stall-w', label: 'Night Market Cart', minX: -4.2, maxX: -2.2, minY: 0, maxY: 2.1, minZ: -2.1, maxZ: -0.7, kind: 'prop' },
      { id: 'market-stall-e', label: 'Craft Stall Counter', minX: 2.2, maxX: 4.2, minY: 0, maxY: 1.6, minZ: -2.1, maxZ: -0.7, kind: 'prop' },
    ],
  },
  {
    themeId: 'startup-loft',
    roomId: 'startup-loft-club',
    title: 'Startup Loft',
    topicTitle: 'Work, Skills & Side Projects',
    subtitle: 'Remote work, learning sprints & building products',
    description:
      'Collaborate around a glass sticky-note whiteboard and standing desk loft to practice workplace English, launches, and feedback.',
    level: 'B2',
    atmosphere: 'day',
    accentHex: '#0EA5E9',
    locationId: 'roman-ruins',
    envLabel: 'Sticky-Note Whiteboard & Co-Working Huddle Loft',
    propLabels: ['Glass Idea Whiteboard', 'Dual-Monitor Desk', 'Modular Huddle Sofa', 'Shelf Bookcase'],
    keywords: ['remote', 'prototype', 'deadline', 'launch', 'feedback', 'adapt'],
    questions: [
      {
        id: 'su-q1',
        prompt: 'What is the biggest advantage—and hidden trap—of remote teamwork across different cities?',
        starter: 'Working remote gives great flexibility, though one tricky challenge is...',
        focusTip: 'Remember: "feedback" and "advice" are uncountable—never write "feedbacks" or "advices".',
      },
      {
        id: 'su-q2',
        prompt: 'Should builders launch a rough working prototype early for real feedback, or polish quietly until every detail shines?',
        starter: 'If we launch a small prototype early, we can adapt faster because...',
        focusTip: 'Use crisp cause-effect links: "Consequently", "Which allows teams to..."',
      },
      {
        id: 'su-q3',
        prompt: 'Tell us about one practical skill or side project you would love to build this year—and how you would meet a calm deadline.',
        starter: 'A side project I would love to ship is... and to hit my deadline I would...',
        focusTip: '"Meet a deadline" or "hit a deadline" are natural collocations.',
      },
      {
        id: 'su-q4',
        prompt: 'How do you give honest, constructive feedback to a teammate without hurting team momentum?',
        starter: 'When sharing tough feedback, I try to start with... and then suggest...',
        focusTip: 'Soften suggestions cleanly: "Have we considered...?" or "It might help if..."',
      },
    ],
    coHosts: [
      {
        id: 'ai-ada',
        name: 'Ada',
        roleLabel: 'Rapid Shipper',
        stanceLabel: 'Ships tiny prototypes early and adapts fast',
        voiceStyle: 'energetic product builder who tests ideas fast with real learners',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['star-shades', 'walkie-strap'],
        anchorPos: { x: -2.35, y: 0, z: 0.1 },
        anchorYaw: 0.55,
        openingByQuestionIndex: [
          'Remote focus blocks let makers do deep work without noisy commutes!',
          'Ship the tiny prototype on Friday—real feedback teaches ten times more than guessing alone.',
          'Two focused 45-minute sprints a week can bring an entire side project to launch.',
          'Specific feedback paired with one concrete experiment keeps teammates energized.',
        ],
      },
      {
        id: 'ai-julian',
        name: 'Julian',
        roleLabel: 'Systems Strategist',
        stanceLabel: 'Protects clarity, craft, and sustainable deadlines',
        voiceStyle: 'measured architect who prioritizes clean foundations and thoughtful reviews',
        catPersona: 'pink-teacher',
        variant: 'companionB',
        equippedOutfits: ['monocle-mustache', 'pencil-quiver'],
        anchorPos: { x: 1.95, y: 0, z: 0.65 },
        anchorYaw: -0.6,
        openingByQuestionIndex: [
          'Without clear written handoffs, remote teams easily drown in endless chat pings.',
          'Polishing core reliability before launch earns trust so first-time users stick around.',
          'Cutting scope in half is my favorite secret for meeting any tight deadline calmly.',
          'Always praise the intent behind the prototype before unpacking edge cases.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 5.0, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'coffee-bar-stool', label: 'Huddle Stool', x: -3.5, z: 1.5, radius: 0.45, minY: 0, maxY: 0.65, kind: 'prop' },
      { id: 'loft-pouf', label: 'Lounge Pouf', x: 2.4, z: 1.55, radius: 0.46, minY: 0, maxY: 0.45, kind: 'prop' },
      { id: 'loft-plant-sw', label: 'Loft Corner Plant', x: -5.6, z: 2.2, radius: 0.48, minY: 0, maxY: 1.35, kind: 'tree' },
    ],
    boxes: [
      { id: 'idea-whiteboard', label: 'Glass Whiteboard', minX: -1.7, maxX: 1.7, minY: 0, maxY: 2.3, minZ: -3.5, maxZ: -2.6, kind: 'prop' },
      { id: 'standing-desk', label: 'Dual-Monitor Desk', minX: -3.9, maxX: -2.0, minY: 0, maxY: 1.4, minZ: -1.6, maxZ: -0.4, kind: 'furniture' },
      { id: 'huddle-sofa', label: 'Huddle Sofa', minX: 2.45, maxX: 3.45, minY: 0, maxY: 0.95, minZ: -1.6, maxZ: 0.2, kind: 'furniture' },
      { id: 'loft-shelf', label: 'Industrial Shelf', minX: 4.0, maxX: 5.6, minY: 0, maxY: 2.0, minZ: -6.38, maxZ: -5.82, kind: 'furniture' },
    ],
  },
  {
    themeId: 'midnight-press-salon',
    roomId: 'midnight-press-salon-club',
    title: 'Midnight Press & Editorial Salon',
    topicTitle: 'Media, Framing & Persuasion',
    subtitle: 'Headline framing, subtext, editorial nuance & spin',
    description:
      'Step beside a warm oak-and-brass printing press under amber banker lamps to dissect how framing, tone, and subtext sway public opinion.',
    level: 'C1',
    atmosphere: 'night',
    accentHex: '#D97706',
    locationId: 'roman-ruins',
    envLabel: 'Ink & Oak Pressroom with Proof Sheets & Banker Lamps',
    propLabels: ['Platen Printing Press', 'Compositor Type Case', 'Editorial Proof Desk', 'Reading Armchair'],
    keywords: ['framing', 'subtext', 'persuade', 'editorial', 'nuance', 'spin'],
    questions: [
      {
        id: 'mp-q1',
        prompt: 'How can two headlines report the exact same factual event yet evoke opposite emotions through framing alone?',
        starter: 'Often, a subtle shift in framing or verb choice implies that...',
        focusTip: 'Practice hedging & stance verbs: "implies", "casts doubt on", "frames X as".',
      },
      {
        id: 'mp-q2',
        prompt: 'Where do you draw the ethical line between compelling editorial persuasion and misleading spin?',
        starter: 'While strong persuasion still honors nuance and context, spin tends to...',
        focusTip: 'Contrast smoothly using "Whereas..." or "While X seeks to..., Y..."',
      },
      {
        id: 'mp-q3',
        prompt: 'What unspoken subtext do seasoned readers spot immediately in corporate apologies or press statements?',
        starter: 'When a statement relies heavily on passive voice, the subtext usually signals...',
        focusTip: 'Note passive distancing ("mistakes were made") vs. accountable active phrasing.',
      },
      {
        id: 'mp-q4',
        prompt: 'Should opinion columns prioritize vivid narrative rhythm or detached, clinical neutrality?',
        starter: 'Even in persuasive writing, an editorial earns lasting trust when it balances...',
        focusTip: 'Use "persuade someone to + verb" or "convince someone that + clause".',
      },
    ],
    coHosts: [
      {
        id: 'ai-clive',
        name: 'Clive',
        roleLabel: 'Chief Editor',
        stanceLabel: 'Prioritizes factual rigor, restraint, and verifiable context',
        voiceStyle: 'sharp veteran broadsheet editor who distrusts sensational phrasing',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['scholar-blazer', 'monocle-mustache'],
        anchorPos: { x: -2.15, y: 0, z: -0.1 },
        anchorYaw: 0.5,
        openingByQuestionIndex: [
          'Swap "soared" for "rose modestly" and the entire reader reaction flips—wording is never neutral.',
          'Spin cherry-picks one glowing metric while quietly burying the caveat in paragraph nine.',
          'Passive phrasing like "delays occurred" dodges agency; good editors circle it in red ink immediately.',
          'Vivid prose is welcome, provided every claim still withstands scrutiny in the morning edition.',
        ],
      },
      {
        id: 'ai-nadia',
        name: 'Nadia',
        roleLabel: 'Op-Ed Columnist',
        stanceLabel: 'Studies emotional resonance, metaphor, and reader subtext',
        voiceStyle: 'incisive cultural columnist attuned to tone, metaphor, and persuasion',
        catPersona: 'pink-teacher',
        variant: 'companionB',
        equippedOutfits: ['beret', 'pastel-cardigan'],
        anchorPos: { x: 2.1, y: 0, z: 0.3 },
        anchorYaw: -0.55,
        openingByQuestionIndex: [
          'Readers rarely memorize raw tables—they remember the human metaphor guiding the headline.',
          'Persuasion fails the moment readers sense spin; candor about uncertainty actually wins credibility.',
          'Look at what is omitted rather than said—often the real editorial subtext lives in the missing comparison.',
          'Detached prose risks putting people to sleep; caring deeply about nuance is what makes essays breathe.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 5.0, z: 6.5 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'press-floor-lamp', label: 'Brass Salon Lamp', x: -4.6, z: -0.3, radius: 0.45, minY: 0, maxY: 2.4, kind: 'lamp' },
    ],
    boxes: [
      { id: 'printing-press', label: 'Platen Printing Press', minX: -1.45, maxX: 1.45, minY: 0, maxY: 1.45, minZ: -2.55, maxZ: -1.15, kind: 'prop' },
      { id: 'type-cabinet', label: 'Compositor Type Case', minX: -4.75, maxX: -2.85, minY: 0, maxY: 1.65, minZ: -5.3, maxZ: -4.3, kind: 'furniture' },
      { id: 'proof-desk', label: 'Editorial Proof Desk', minX: 2.75, maxX: 4.35, minY: 0, maxY: 1.1, minZ: -2.05, maxZ: -0.75, kind: 'furniture' },
      { id: 'press-armchair', label: 'Reading Armchair', minX: -4.2, maxX: -2.9, minY: 0, maxY: 0.95, minZ: 0.2, maxZ: 1.5, kind: 'furniture' },
    ],
  },
  {
    themeId: 'velvet-debate-amphitheater',
    roomId: 'velvet-debate-club',
    title: 'Velvet Debate Amphitheater',
    topicTitle: 'Ethics, Trade-Offs & Argumentation',
    subtitle: 'Dilemmas, steelmanning, hedging & structured rebuttals',
    description:
      'Take the floor inside a brass-and-burgundy tiered mini-amphitheater to weigh moral dilemmas, concede strong counterpoints, and sharpen rebuttals.',
    level: 'C2',
    atmosphere: 'night',
    accentHex: '#BE123C',
    locationId: 'roman-ruins',
    envLabel: 'Tiered Velvet Debate Hall, Brass Lectern & Sand Hourglass',
    propLabels: ['Brass Debate Lectern', 'Sand Hourglass', 'Opposing Side Podiums', 'Velvet Gallery Tiers'],
    keywords: ['dilemma', 'concession', 'tradeoff', 'rebuttal', 'hedging', 'ethics'],
    questions: [
      {
        id: 'vd-q1',
        prompt: 'Why does acknowledging a thoughtful concession often strengthen rather than weaken a complex rebuttal?',
        starter: 'Granting a measured concession shows intellectual honesty, yet it still leaves room to argue that...',
        focusTip: 'Try concessive clauses: "Granted, X may hold; nevertheless..." or "Admittedly..."',
      },
      {
        id: 'vd-q2',
        prompt: 'When an autonomous city system faces a genuine ethical tradeoff—safety versus privacy—which principle ought to take precedence?',
        starter: 'Navigating that dilemma requires hedging against extremes: on balance, I would contend...',
        focusTip: 'Use precise C2 modals & hedging: "ought to", "tends to", "to a considerable extent".',
      },
      {
        id: 'vd-q3',
        prompt: 'In public policy debates, when does cautious hedging clarify truth and when does it sound evasive?',
        starter: 'Academic hedging earns respect when evidence is mixed, whereas over-hedging obscures...',
        focusTip: 'Distinguish measured qualifiers ("largely", "insofar as") from vague filler.',
      },
      {
        id: 'vd-q4',
        prompt: 'Should innovators be judged chiefly by their stated intentions or by foreseeable second-order consequences?',
        starter: 'Good intentions matter morally, yet mature ethics demand weighing foreseeable tradeoffs such as...',
        focusTip: 'Weave in "in light of", "at the expense of", or "weighing X against Y".',
      },
    ],
    coHosts: [
      {
        id: 'ai-soren',
        name: 'Soren',
        roleLabel: 'Principled Ethicist',
        stanceLabel: 'Defends universal duties and non-negotiable rights',
        voiceStyle: 'composed Oxford-style debater who probes underlying principles first',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['scholar-blazer', 'necktie', 'professor-set'],
        anchorPos: { x: -2.15, y: 0, z: -0.05 },
        anchorYaw: 0.55,
        openingByQuestionIndex: [
          'Refusing to concede an obvious strength makes a speaker sound brittle rather than persuasive.',
          'Privacy is not a minor convenience to trade away lightly—once eroded, accountability vanishes with it.',
          'Precision hedging signals intellectual rigor: state your boundary conditions before your rival does.',
          'Foreseeable harm cannot hide behind noble intentions; responsibility begins with anticipation.',
        ],
      },
      {
        id: 'ai-tessa',
        name: 'Tessa',
        roleLabel: 'Pragmatic Strategist',
        stanceLabel: 'Tests measurable outcomes and real-world trade-offs',
        voiceStyle: 'crisp policy strategist who stresses empirical evidence and practical tradeoffs',
        catPersona: 'pink-teacher',
        variant: 'companionB',
        equippedOutfits: ['ruffle-collar', 'navy-beret'],
        anchorPos: { x: 2.15, y: 0, z: -0.05 },
        anchorYaw: -0.55,
        openingByQuestionIndex: [
          'Steelmanning the strongest version of your opponent’s case turns your rebuttal into the decisive moment.',
          'Every real-world policy lives inside tradeoffs; pretending both goals have zero friction solves nothing.',
          'Hedging serves truth in science, yet decision-makers still owe the public a clear commitment.',
          'Wait too long for theoretical perfection and communities miss tangible improvements today.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 5.2, z: 6.6 },
    cameraTargetOffset: { x: 0, y: 0.9, z: -0.75 },
    cylinders: [
      { id: 'debate-podium-w', label: 'Opposition Podium West', x: -3.45, z: -1.1, radius: 0.58, minY: 0, maxY: 1.35, kind: 'prop' },
      { id: 'debate-podium-e', label: 'Proposition Podium East', x: 3.45, z: -1.1, radius: 0.58, minY: 0, maxY: 1.35, kind: 'prop' },
    ],
    boxes: [
      { id: 'debate-lectern', label: 'Brass Debate Lectern', minX: -0.7, maxX: 0.7, minY: 0, maxY: 1.45, minZ: -2.6, maxZ: -1.6, kind: 'prop' },
      { id: 'debate-tier-back', label: 'Velvet Amphitheater Tiers', minX: -5.4, maxX: 5.4, minY: 0, maxY: 1.65, minZ: -6.3, maxZ: -4.2, kind: 'furniture' },
    ],
  },
  {
    themeId: 'sunken-archive-vault',
    roomId: 'sunken-archive-club',
    title: 'Sunken Archive & Rare Folio Vault',
    topicTitle: 'Idioms, Etymology & Subtext',
    subtitle: 'Word origins, dry understatement, register & literary allusion',
    description:
      'Explore towering mahogany folio stacks lit by emerald glass banker lamps, illuminated manuscripts, and rolling ladders to unpack English wit and origins.',
    level: 'C2',
    atmosphere: 'twilight',
    accentHex: '#047857',
    locationId: 'observatory',
    envLabel: 'Mahogany Folio Vault, Rolling Ladder & Illuminated Manuscript',
    propLabels: ['Illuminated Folio Pedestal', 'Rolling Library Ladder', 'Emerald Banker Lamps', 'Mahogany Stacks'],
    keywords: ['idiom', 'etymology', 'irony', 'register', 'understatement', 'allusion'],
    questions: [
      {
        id: 'sa-q1',
        prompt: 'Why can dry understatement feel far sharper or funnier in English than loud exaggeration?',
        starter: 'Classic understatement creates quiet irony because the gap between tone and reality...',
        focusTip: 'Notice how litotes ("not half bad", "hardly ideal") softens or sharpens critique.',
      },
      {
        id: 'sa-q2',
        prompt: 'What everyday English idiom or word etymology surprised you once you learned its literal backstory?',
        starter: 'Once I discovered the etymology behind that idiom, it suddenly made vivid sense why...',
        focusTip: 'Use "trace back to", "stem from", or "originally referred to" cleanly.',
      },
      {
        id: 'sa-q3',
        prompt: 'How do skilled speakers shift register seamlessly—blending formal vocabulary with warm colloquial idioms without sounding stiff?',
        starter: 'Switching register effectively depends on reading the room and pairing...',
        focusTip: 'Contrast high register ("forthcoming", "mitigate") with conversational warmth.',
      },
      {
        id: 'sa-q4',
        prompt: 'When does a literary or historical allusion deepen conversation—and when does it risk shutting newcomers out?',
        starter: 'An allusion shines when shared context invites curiosity, whereas overuse...',
        focusTip: 'Notice "allusion" (indirect reference) vs. "illusion" (false perception).',
      },
    ],
    coHosts: [
      {
        id: 'ai-alistair',
        name: 'Alistair',
        roleLabel: 'Etymology Keeper',
        stanceLabel: 'Traces living expressions back to ancient roots and craft',
        voiceStyle: 'erudite archive curator who delights in forgotten word histories',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['wizard-hat', 'professor-set'],
        anchorPos: { x: -2.05, y: 0, z: 0.45 },
        anchorYaw: 0.48,
        openingByQuestionIndex: [
          'Calling a three-hour storm "a spot of drizzle" invites the listener to smile and decode the irony themselves.',
          'Think of "clue"—it began as a ball of yarn guiding travelers out of a labyrinth!',
          'Rich English lives in the interplay between brisk Anglo-Saxon verbs and Latinate precision.',
          'A well-placed allusion acts like a lantern held up to an older story.',
        ],
      },
      {
        id: 'ai-beatrice',
        name: 'Beatrice',
        roleLabel: 'Idiom Sleuth',
        stanceLabel: 'Listens for modern register shifts, irony, and street wit',
        voiceStyle: 'quick-witted linguist who tracks how living idioms evolve in daily conversation',
        catPersona: 'pink-teacher',
        variant: 'companionB',
        equippedOutfits: ['detective-trench', 'detective-loupe'],
        anchorPos: { x: 2.05, y: 0, z: 0.45 },
        anchorYaw: -0.48,
        openingByQuestionIndex: [
          'Understatement is a wink between speaker and listener—it trusts your audience to catch the subtext.',
          'Old nautical idioms like "by and large" or "know the ropes" still steer everyday boardrooms!',
          'Over-formal register at a casual coffee table feels like wearing armor to breakfast.',
          'If an allusion needs a three-minute footnote, try a fresher image so everyone stays in the circle.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.9, y: 5.0, z: 6.5 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'folio-pedestal', label: 'Illuminated Folio Pedestal', x: 0, z: -1.9, radius: 0.95, minY: 0, maxY: 1.35, kind: 'prop' },
    ],
    boxes: [
      { id: 'archive-stacks-nw', label: 'Mahogany Stacks West', minX: -5.8, maxX: -3.0, minY: 0, maxY: 2.8, minZ: -6.5, maxZ: -5.2, kind: 'furniture' },
      { id: 'archive-stacks-ne', label: 'Mahogany Stacks East', minX: 3.0, maxX: 5.8, minY: 0, maxY: 2.8, minZ: -6.5, maxZ: -5.2, kind: 'furniture' },
      { id: 'archive-desk-w', label: 'Scholar Reading Table West', minX: -4.45, maxX: -2.85, minY: 0, maxY: 1.05, minZ: -1.7, maxZ: -0.5, kind: 'furniture' },
      { id: 'archive-desk-e', label: 'Scholar Reading Table East', minX: 2.85, maxX: 4.45, minY: 0, maxY: 1.05, minZ: -1.7, maxZ: -0.5, kind: 'furniture' },
    ],
  },
  {
    themeId: 'glass-boardroom-terrace',
    roomId: 'glass-boardroom-club',
    title: 'Glass Boardroom & Deal Terrace',
    topicTitle: 'Negotiations, Strategy & Diplomacy',
    subtitle: 'Tactful pushback, leverage, concessions & lasting consensus',
    description:
      'Meet beside a sunlit walnut conference table and glass strategy board overlooking the skyline to practice executive diplomacy and win-win dealmaking.',
    level: 'C1',
    atmosphere: 'day',
    accentHex: '#0284C7',
    locationId: 'post-office',
    envLabel: 'Walnut Deal Table, Strategy Glass Board & Skyline Terrace',
    propLabels: ['Walnut Conference Table', 'Glass Strategy Wall', 'Terrace Planters', 'Executive Lounge Chairs'],
    keywords: ['negotiate', 'diplomacy', 'tactful', 'leverage', 'consensus', 'compromise'],
    questions: [
      {
        id: 'gb-q1',
        prompt: 'What is the most tactful way to push back on an unrealistic deadline without sounding defensive or rigid?',
        starter: 'A tactful way to reframe the timeline is to align on quality first, then propose...',
        focusTip: 'Use diplomatic softeners: "Would it be feasible to...", "From a risk standpoint..."',
      },
      {
        id: 'gb-q2',
        prompt: 'When entering high-stakes talks, how do you build genuine leverage without turning the conversation adversarial?',
        starter: 'Quiet preparation creates the strongest leverage because when you understand both sides’ priorities...',
        focusTip: 'Note "negotiate a deal / terms" (no "about" needed before direct objects like "terms").',
      },
      {
        id: 'gb-q3',
        prompt: 'How do teams tell the difference between healthy consensus and slow decision paralysis?',
        starter: 'True consensus leaves everyone committed to next steps, whereas endless consensus-seeking...',
        focusTip: 'Practice "reach a compromise" and "build consensus" (collocations, not "make").',
      },
      {
        id: 'gb-q4',
        prompt: 'Describe a negotiation where yielding a small concession unlocked a far better long-term partnership.',
        starter: 'By offering flexibility on... we were able to secure...',
        focusTip: 'Use conditional leverage: "Provided we lock X, we would be happy to accommodate Y."',
      },
    ],
    coHosts: [
      {
        id: 'ai-claire',
        name: 'Claire',
        roleLabel: 'Lead Diplomat',
        stanceLabel: 'Protects relationships, tactful phrasing, and durable consensus',
        voiceStyle: 'calm executive mediator known for turning tense stalemates into joint wins',
        catPersona: 'pink-teacher',
        variant: 'companionA',
        equippedOutfits: ['pearl-necklace', 'pastel-cardigan'],
        anchorPos: { x: -2.1, y: 0, z: 0.9 },
        anchorYaw: 0.5,
        openingByQuestionIndex: [
          'Saying "Here is what we can deliver reliably by Friday" beats a flat "No" every single time.',
          'Empathy is quiet leverage—understanding why the other side cares about a clause opens creative trades.',
          'Consensus means everyone was genuinely heard, not that everyone agrees on every comma.',
          'Giving ground on a low-cost item for you that means the world to them builds instant goodwill.',
        ],
      },
      {
        id: 'ai-victor',
        name: 'Victor',
        roleLabel: 'Deal Strategist',
        stanceLabel: 'Sharpens clear boundaries, alternatives, and measurable terms',
        voiceStyle: 'crisp strategic advisor who enters every meeting with clear walk-away options',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['dapper-bowtie', 'scholar-blazer'],
        anchorPos: { x: 2.1, y: 0, z: 0.9 },
        anchorYaw: -0.5,
        openingByQuestionIndex: [
          'Give options rather than ultimatums: "We can hit Tuesday with core scope, or Friday with full polish."',
          'Having a calm backup plan is the cleanest leverage—you never negotiate out of panic.',
          'Set a clear decision owner before the clock runs out so consensus never drifts into delay.',
          'Never grant an unprompted concession; always pair flexibility with a clear reciprocal step.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 5.0, y: 5.0, z: 6.5 },
    cameraTargetOffset: { x: 0, y: 0.8, z: -0.65 },
    cylinders: [
      { id: 'terrace-planter-nw', label: 'Terrace Olive Tree West', x: -5.1, z: -4.5, radius: 0.58, minY: 0, maxY: 1.6, kind: 'tree' },
      { id: 'terrace-planter-ne', label: 'Terrace Olive Tree East', x: 5.1, z: -4.5, radius: 0.58, minY: 0, maxY: 1.6, kind: 'tree' },
      { id: 'terrace-planter-sw', label: 'Terrace Planter South', x: -5.4, z: 2.2, radius: 0.52, minY: 0, maxY: 1.4, kind: 'tree' },
    ],
    boxes: [
      { id: 'strategy-wall', label: 'Glass Strategy Board', minX: -2.0, maxX: 2.0, minY: 0, maxY: 2.4, minZ: -4.5, maxZ: -3.9, kind: 'prop' },
      { id: 'boardroom-table', label: 'Walnut Deal Table', minX: -1.7, maxX: 1.7, minY: 0, maxY: 0.95, minZ: -2.25, maxZ: -0.75, kind: 'furniture' },
      { id: 'terrace-chair-w', label: 'Executive Chair West', minX: -4.05, maxX: -2.95, minY: 0, maxY: 0.95, minZ: -0.85, maxZ: 0.25, kind: 'furniture' },
      { id: 'terrace-chair-e', label: 'Executive Chair East', minX: 2.95, maxX: 4.05, minY: 0, maxY: 0.95, minZ: -0.85, maxZ: 0.25, kind: 'furniture' },
    ],
  },
  {
    themeId: 'vintage-vinyl-booth',
    roomId: 'vintage-vinyl-club',
    title: 'Vintage Vinyl & Radio Booth',
    topicTitle: 'Storytelling, Tone & Pop Culture',
    subtitle: 'Retro records, radio voice, nostalgia & memorable stories',
    description:
      'Spin glowing vinyl turntables beside an analog broadcast mic and record crates to share favorite songs, movie moments, and nostalgic stories.',
    level: 'A2',
    atmosphere: 'twilight',
    accentHex: '#EC4899',
    locationId: 'cafe',
    envLabel: 'Analog Radio Console, Spinning Turntables & Record Crates',
    propLabels: ['Spinning Vinyl Console', 'ON AIR Neon Sign', 'Vinyl Record Crates', 'Retro Studio Lamp'],
    keywords: ['vinyl', 'broadcast', 'encore', 'nostalgia', 'melody', 'audience'],
    questions: [
      {
        id: 'vv-q1',
        prompt: 'What song or melody instantly brings back a warm feeling of nostalgia for you?',
        starter: 'Whenever I hear that melody, it reminds me of...',
        focusTip: 'Remember: "remind someone OF a memory" ("It reminds me of summer").',
      },
      {
        id: 'vv-q2',
        prompt: 'If you hosted a cozy 15-minute evening radio broadcast, what would you talk about with your audience?',
        starter: 'On my radio broadcast, I would tell my audience about...',
        focusTip: 'Notice "talk to my audience about..." vs. "tell my audience about...".',
      },
      {
        id: 'vv-q3',
        prompt: 'What makes a concert or show so unforgettable that the crowd cheers for an encore?',
        starter: 'An audience cheers for an encore when the energy feels...',
        focusTip: 'Use vivid adjectives smoothly: "lively", "heartwarming", "unforgettable".',
      },
    ],
    coHosts: [
      {
        id: 'ai-mimi',
        name: 'Mimi',
        roleLabel: 'Radio Host',
        stanceLabel: 'Loves warm storytelling and upbeat on-air energy',
        voiceStyle: 'friendly late-evening FM presenter who connects every track to a story',
        catPersona: 'pink-teacher',
        variant: 'companionA',
        equippedOutfits: ['headphones', 'mint-scarf'],
        anchorPos: { x: -2.15, y: 0, z: 0.65 },
        anchorYaw: 0.5,
        openingByQuestionIndex: [
          'Acoustic guitar melodies from family road trips still make me smile within three notes!',
          'I would read short cozy listener postcards between upbeat indie tracks.',
          'Nothing beats the moment the band smiles and walks back out for one extra encore song.',
        ],
      },
      {
        id: 'ai-otis',
        name: 'Otis',
        roleLabel: 'Crate Digger',
        stanceLabel: 'Admires classic vinyl craft, warm analog sound, and liner notes',
        voiceStyle: 'laid-back record collector who cherishes tactile sleeves and crisp melodies',
        catPersona: 'classic',
        variant: 'companionB',
        equippedOutfits: ['star-shades', 'beret'],
        anchorPos: { x: 2.15, y: 0, z: 0.65 },
        anchorYaw: -0.5,
        openingByQuestionIndex: [
          'Pulling an old vinyl record from its sleeve brings instant nostalgia before the needle even drops.',
          'I would unpack surprising backstories behind famous one-hit-wonder melodies!',
          'When an artist pauses to thank the audience sincerely, the whole room glows.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 4.8, y: 4.9, z: 6.4 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'vinyl-floor-lamp', label: 'Retro Studio Lamp', x: -4.6, z: -3.8, radius: 0.45, minY: 0, maxY: 2.2, kind: 'lamp' },
    ],
    boxes: [
      { id: 'radio-console', label: 'Spinning Vinyl Console', minX: -1.6, maxX: 1.6, minY: 0, maxY: 1.35, minZ: -2.55, maxZ: -1.25, kind: 'prop' },
      { id: 'record-crate-w', label: 'Record Crate Bench West', minX: -4.25, maxX: -2.95, minY: 0, maxY: 0.9, minZ: -1.25, maxZ: 0.05, kind: 'furniture' },
      { id: 'record-crate-e', label: 'Record Crate Bench East', minX: 2.95, maxX: 4.25, minY: 0, maxY: 0.9, minZ: -1.25, maxZ: 0.05, kind: 'furniture' },
    ],
  },
  {
    themeId: 'harbor-ferry-deck',
    roomId: 'harbor-ferry-club',
    title: 'Harbor Night Ferry Deck',
    topicTitle: 'Cross-Cultural Journeys & Decisions',
    subtitle: 'Turning points, harbor crossings, curiosity & wise choices',
    description:
      'Stand beside a brass ship helm and lantern-lit teak ferry deck beneath a sweeping lighthouse beam to trade stories of crossroads and bold decisions.',
    level: 'B1',
    atmosphere: 'night',
    accentHex: '#0EA5E9',
    locationId: 'bus-stop',
    envLabel: 'Teak Ferry Deck, Brass Helm & Sweeping Harbor Lighthouse',
    propLabels: ['Brass Ship Helm', 'Wheelhouse Cabin', 'Teak Deck Benches', 'Mooring Bollards'],
    keywords: ['harbor', 'horizon', 'ferry', 'crossroads', 'lantern', 'decision'],
    questions: [
      {
        id: 'hf-q1',
        prompt: 'Think of a big crossroads or turning-point decision in your life: what helped you choose your direction?',
        starter: 'When I reached that crossroads, I made my decision by...',
        focusTip: 'Remember: we "make a decision" (not "do a decision")!',
      },
      {
        id: 'hf-q2',
        prompt: 'What is something new you noticed about another culture—or your own—during a trip or ferry ride?',
        starter: 'Crossing into a new harbor or neighborhood taught me that...',
        focusTip: 'Use past simple vs. present perfect cleanly ("Since that trip, I have noticed...").',
      },
      {
        id: 'hf-q3',
        prompt: 'When the horizon feels uncertain, do you trust careful planning or step aboard and adapt on the way?',
        starter: 'Before boarding the ferry toward a new goal, I usually prefer to...',
        focusTip: 'Practice "even if" vs. "as long as" for travel & life plans.',
      },
    ],
    coHosts: [
      {
        id: 'ai-pip',
        name: 'Captain Pip',
        roleLabel: 'Ferry Navigator',
        stanceLabel: 'Welcomes bold horizons and learning by sailing out',
        voiceStyle: 'adventurous sea-cat captain who trusts compass bearings and steady courage',
        catPersona: 'classic',
        variant: 'companionA',
        equippedOutfits: ['sailor-hat', 'sailor-scarf'],
        anchorPos: { x: -2.05, y: 0, z: 0.95 },
        anchorYaw: 0.5,
        openingByQuestionIndex: [
          'Waiting for zero clouds means never leaving the harbor—sometimes you set sail and learn the winds!',
          'Every coastal town greets visitors differently; watching harbor greetings is my favorite cultural lesson.',
          'Check the lantern chart first, then trust your paws once the ferry leaves the pier.',
        ],
      },
      {
        id: 'ai-marina',
        name: 'Marina',
        roleLabel: 'Deck Chronicler',
        stanceLabel: 'Values quiet reflection, weather checks, and thoughtful turns',
        voiceStyle: 'observant traveler who keeps a leather logbook of harbors and wise choices',
        catPersona: 'pink-teacher',
        variant: 'companionB',
        equippedOutfits: ['explorer-hat', 'sailor-jacket'],
        anchorPos: { x: 2.05, y: 0, z: 0.95 },
        anchorYaw: -0.5,
        openingByQuestionIndex: [
          'Talking through a decision with someone I trust always clears fog at a busy crossroads.',
          'Slow ferry rides invite real conversations you would rush right past on an express train.',
          'Studying tides and weather first lets you enjoy the open horizon without unnecessary storms.',
        ],
      },
    ],
    bounds: { minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
    spawn: { position: { x: 0, y: 0, z: 3.1 }, yaw: Math.PI },
    cameraOffset: { x: 5.0, y: 5.0, z: 6.5 },
    cameraTargetOffset: { x: 0, y: 0.85, z: -0.7 },
    cylinders: [
      { id: 'ferry-helm', label: 'Brass Ship Helm & Chart', x: 0, z: -2.0, radius: 0.95, minY: 0, maxY: 1.45, kind: 'prop' },
      { id: 'harbor-bollard-w', label: 'Mooring Bollard West', x: -5.2, z: 2.0, radius: 0.42, minY: 0, maxY: 0.9, kind: 'prop' },
      { id: 'harbor-bollard-e', label: 'Mooring Bollard East', x: 5.2, z: 2.0, radius: 0.42, minY: 0, maxY: 0.9, kind: 'prop' },
    ],
    boxes: [
      { id: 'ferry-wheelhouse', label: 'Ferry Wheelhouse Cabin', minX: -2.4, maxX: 2.4, minY: 0, maxY: 2.8, minZ: -6.5, maxZ: -4.8, kind: 'prop' },
      { id: 'ferry-bench-w', label: 'Teak Deck Bench West', minX: -4.15, maxX: -2.85, minY: 0, maxY: 0.9, minZ: -0.95, maxZ: 0.35, kind: 'furniture' },
      { id: 'ferry-bench-e', label: 'Teak Deck Bench East', minX: 2.85, maxX: 4.15, minY: 0, maxY: 0.9, minZ: -0.95, maxZ: 0.35, kind: 'furniture' },
    ],
  },
];

export function getSpeakingClubRoomById(roomIdOrThemeId: string): SpeakingClubRoomSpec | null {
  return (
    SPEAKING_CLUB_ROOMS.find(
      (r) => r.roomId === roomIdOrThemeId || r.themeId === roomIdOrThemeId
    ) ?? null
  );
}

export function getSpeakingClubRoomByTheme(themeId: SpeakingClubThemeId): SpeakingClubRoomSpec {
  return SPEAKING_CLUB_ROOMS.find((r) => r.themeId === themeId) ?? SPEAKING_CLUB_ROOMS[0];
}

export function filterSpeakingRoomsByLevel(
  rooms: MultiplayerRoomSummary[],
  filter: SpeakingClubLevelFilter
): MultiplayerRoomSummary[] {
  if (filter === 'all') return rooms;
  return rooms.filter((r) => {
    if (r.level) return r.level === filter;
    const spec = r.themeId ? getSpeakingClubRoomByTheme(r.themeId) : null;
    if (spec) return spec.level === filter;
    return filter === 'A1';
  });
}

export function selectQuickJoinRoom(
  rooms: MultiplayerRoomSummary[],
  preferredLevel: CefrLevel = 'A2',
  activeFilter: SpeakingClubLevelFilter = 'all'
): MultiplayerRoomSummary | null {
  const candidates = filterSpeakingRoomsByLevel(rooms, activeFilter).filter(
    (r) => r.playerCount < r.maxCapacity
  );
  const pool =
    candidates.length > 0
      ? candidates
      : rooms.filter((r) => r.playerCount < r.maxCapacity);
  if (pool.length === 0) return null;

  const sorted = [...pool].sort((a, b) => {
    const aHasFriends = a.playerCount > 0 ? 0 : 1;
    const bHasFriends = b.playerCount > 0 ? 0 : 1;
    if (aHasFriends !== bHasFriends) return aHasFriends - bHasFriends;

    const aExact = a.level === preferredLevel ? 0 : 1;
    const bExact = b.level === preferredLevel ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;

    const aPreset = a.isCustom ? 1 : 0;
    const bPreset = b.isCustom ? 1 : 0;
    if (aPreset !== bPreset) return aPreset - bPreset;

    return b.playerCount - a.playerCount;
  });

  return sorted[0] ?? null;
}

export function getBreakoutPhysicsLayout(themeId: SpeakingClubThemeId): WorldPhysicsLayout {
  const spec = getSpeakingClubRoomByTheme(themeId);
  return {
    locationId: spec.locationId,
    bounds: {
      minX: spec.bounds.minX,
      maxX: spec.bounds.maxX,
      minZ: spec.bounds.minZ,
      maxZ: spec.bounds.maxZ,
      margin: 0.45,
    },
    cylinders: spec.cylinders,
    boxes: spec.boxes,
    ramps: [],
    portals: [],
  };
}

export function clampToBreakoutBounds(
  pos: Vec3Town,
  themeId: SpeakingClubThemeId,
  margin = 0.45
): Vec3Town {
  const { bounds } = getSpeakingClubRoomByTheme(themeId);
  return {
    x: Math.max(bounds.minX + margin, Math.min(bounds.maxX - margin, pos.x)),
    y: Math.max(0, pos.y),
    z: Math.max(bounds.minZ + margin, Math.min(bounds.maxZ - margin, pos.z)),
  };
}

export function createInitialTopicState(
  themeId: SpeakingClubThemeId,
  now = Date.now()
): SpeakingClubTopicState {
  const spec = getSpeakingClubRoomByTheme(themeId);
  const questionOrder = spec.questions.map((_, idx) => idx);
  return {
    themeId,
    questionIndex: 0,
    questionOrder,
    discussedIndices: [0],
    roundCompletedCount: 0,
    timerRunning: false,
    timerSecondsRemaining: SPEAKING_TIMER_DURATION_SEC,
    timerUpdatedAt: now,
    lastAiTurnAt: 0,
    turnCount: 0,
  };
}

export function getActiveTopicQuestion(topic: SpeakingClubTopicState): {
  question: SpeakingClubQuestion;
  displayNumber: number;
  totalQuestions: number;
  roundProgress: number;
  roundTarget: number;
} {
  const spec = getSpeakingClubRoomByTheme(topic.themeId);
  const order =
    topic.questionOrder.length === spec.questions.length
      ? topic.questionOrder
      : spec.questions.map((_, i) => i);
  const safeCursor = ((topic.questionIndex % order.length) + order.length) % order.length;
  const realIdx = order[safeCursor] ?? 0;
  const question = spec.questions[realIdx] ?? spec.questions[0];

  return {
    question,
    displayNumber: safeCursor + 1,
    totalQuestions: order.length,
    roundProgress: Math.min(SPEAKING_ROUND_QUESTION_TARGET, topic.discussedIndices.length),
    roundTarget: SPEAKING_ROUND_QUESTION_TARGET,
  };
}

export function advanceTopicQuestion(
  topic: SpeakingClubTopicState,
  markCurrentDiscussed = true,
  now = Date.now()
): { nextTopic: SpeakingClubTopicState; newlyCompletedRound: boolean } {
  const spec = getSpeakingClubRoomByTheme(topic.themeId);
  const total = spec.questions.length;
  const nextCursor = (topic.questionIndex + 1) % total;
  const realNextIdx = topic.questionOrder[nextCursor] ?? nextCursor;

  const discussedSet = new Set(topic.discussedIndices);
  if (markCurrentDiscussed) {
    const currentRealIdx = topic.questionOrder[topic.questionIndex] ?? topic.questionIndex;
    discussedSet.add(currentRealIdx);
  }
  discussedSet.add(realNextIdx);

  let discussedIndices = Array.from(discussedSet);
  let roundCompletedCount = topic.roundCompletedCount;
  let newlyCompletedRound = false;

  if (discussedIndices.length >= SPEAKING_ROUND_QUESTION_TARGET) {
    newlyCompletedRound = true;
    roundCompletedCount += 1;
    // Keep the newly opened question as the 1st of the next round if they keep discussing
    discussedIndices = [realNextIdx];
  }

  return {
    newlyCompletedRound,
    nextTopic: {
      ...topic,
      questionIndex: nextCursor,
      discussedIndices,
      roundCompletedCount,
      timerSecondsRemaining: topic.timerRunning ? SPEAKING_TIMER_DURATION_SEC : topic.timerSecondsRemaining,
      timerUpdatedAt: now,
    },
  };
}

export function shuffleTopicQuestion(
  topic: SpeakingClubTopicState,
  seed = Date.now(),
  now = Date.now()
): SpeakingClubTopicState {
  const spec = getSpeakingClubRoomByTheme(topic.themeId);
  const total = spec.questions.length;
  const order = [...topic.questionOrder];
  const currentReal = order[topic.questionIndex] ?? 0;
  const candidates = order.filter((idx) => idx !== currentReal);
  const picked = candidates[Math.abs(seed) % Math.max(1, candidates.length)] ?? 0;
  const nextCursor = Math.max(0, order.indexOf(picked));
  const discussed = topic.discussedIndices.includes(picked)
    ? topic.discussedIndices
    : [...topic.discussedIndices, picked].slice(0, SPEAKING_ROUND_QUESTION_TARGET);

  return {
    ...topic,
    questionIndex: nextCursor < total ? nextCursor : 0,
    discussedIndices: discussed,
    timerUpdatedAt: now,
  };
}

export function computeLiveTimerRemaining(
  topic: SpeakingClubTopicState,
  now = Date.now()
): number {
  if (!topic.timerRunning) return topic.timerSecondsRemaining;
  const elapsedSec = Math.max(0, Math.floor((now - topic.timerUpdatedAt) / 1000));
  return Math.max(0, topic.timerSecondsRemaining - elapsedSec);
}

export function detectGentleCoachHint(
  userText: string,
  themeId: SpeakingClubThemeId
): string | undefined {
  const clean = userText.trim();
  if (!clean) return undefined;

  if (/\bluggages\b/i.test(clean)) {
    return 'Quick phrasing tip: "luggage" is uncountable in English — try "a piece of luggage" or "my luggage".';
  }
  if (/\bfeedbacks\b/i.test(clean)) {
    return 'Quick phrasing tip: say "some feedback" or "helpful feedback" (uncountable noun).';
  }
  if (/\b(?:an|a)\s+housing\b/i.test(clean)) {
    return 'Quick phrasing tip: say "a house" for one building, or "good housing" (without "a") for homes in general.';
  }
  if (/\bin\s+abroad\b/i.test(clean)) {
    return 'Quick phrasing tip: "abroad" already includes the place — just say "live abroad" or "travel abroad".';
  }
  if (/\blisten\s+(?:the\s+)?(?:music|songs?|podcasts?|jazz)\b/i.test(clean)) {
    return 'Quick phrasing tip: aim "listen" with "to" — e.g., "listen to jazz" or "listen to music".';
  }
  if (/\bspend\s+(?:money\s+)?for\b/i.test(clean)) {
    return 'Quick phrasing tip: we say "spend money ON something" ("spend coins on books").';
  }
  if (/\bvery\s+(?:like|enjoy|love|want|prefer)\b/i.test(clean)) {
    return 'Quick phrasing tip: use "really" instead of "very" before verbs ("I really enjoy...").';
  }
  if (/\b(?:I|me)\s+(?:tired|happy|excited|busy|calm|curious)\b/i.test(clean) && !/\b(?:am|feel|'m)\b/i.test(clean)) {
    return 'Quick phrasing tip: include "am" or "feel" before adjectives ("I feel curious" / "I am excited").';
  }
  if (/\b(?:he|she|it)\s+have\b/i.test(clean)) {
    return 'Quick phrasing tip: singular subjects take "has" ("she has", "it has").';
  }
  if (/\bwork\s+in\s+remote\b/i.test(clean)) {
    return 'Quick phrasing tip: say "work remotely" or "a remote job".';
  }
  if (/\baccording\s+to\s+me\b/i.test(clean)) {
    return 'Quick phrasing tip: English uses "in my view" or "in my opinion" instead of "according to me".';
  }
  if (/\bon\s+the\s+other\s+side\b/i.test(clean)) {
    return 'Quick phrasing tip: for contrasting arguments, say "on the other hand" rather than "on the other side".';
  }
  if (/\bmake\s+(?:a\s+)?compromise\b/i.test(clean)) {
    return 'Quick phrasing tip: pair "compromise" or "consensus" with "reach" ("reach a compromise", "build consensus").';
  }
  if (/\bdo\s+(?:a\s+)?decision\b/i.test(clean)) {
    return 'Quick phrasing tip: in English we "make a decision" (not "do a decision").';
  }

  // Optional level-calibrated enhancement if sentence is very short (< 5 words)
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length > 0 && words.length <= 4 && !clean.endsWith('?')) {
    const spec = getSpeakingClubRoomByTheme(themeId);
    const sampleWord = spec.keywords[0] ?? 'because';
    return `Bonus stretch: try adding "because..." or weaving in "${sampleWord}" to build a fuller speaking turn!`;
  }
  return undefined;
}

export function buildDeterministicCoHostTurn(params: {
  themeId: SpeakingClubThemeId;
  questionIndex: number;
  turnIndex: number;
  userText?: string;
  speakerName?: string;
  quietParticipants?: string[];
  mode: 'reply' | 'nudge';
}): {
  host: AiCoHostPersona;
  reply: string;
  coachHint?: string;
} {
  const spec = getSpeakingClubRoomByTheme(params.themeId);
  const hostIdx = params.turnIndex % 2 === 0 ? 0 : 1;
  const host = spec.coHosts[hostIdx];
  const otherHost = spec.coHosts[hostIdx === 0 ? 1 : 0];
  const activeQ = spec.questions[params.questionIndex % spec.questions.length] ?? spec.questions[0];

  const coachHint = params.userText
    ? detectGentleCoachHint(params.userText, params.themeId)
    : undefined;

  if (params.mode === 'nudge') {
    const quiet = params.quietParticipants?.[0];
    const opening =
      host.openingByQuestionIndex[params.questionIndex % host.openingByQuestionIndex.length] ??
      activeQ.starter;
    const promptBack = quiet
      ? `Hey ${quiet}, what is your take on this question?`
      : `Who here agrees with ${otherHost.name}, or sees it differently?`;
    return {
      host,
      reply: `${opening} ${promptBack}`,
    };
  }

  const raw = (params.userText ?? '').trim();
  const lower = raw.toLowerCase();
  const speaker = params.speakerName || 'friend';
  const matchedKw = spec.keywords.find((kw) => lower.includes(kw.toLowerCase()));

  let reaction = '';
  if (matchedKw) {
    reaction = `Nice point using "${matchedKw}", ${speaker}!`;
  } else if (raw.includes('?')) {
    reaction = `Great question, ${speaker}!`;
  } else if (/\b(agree|same|yes|definitely|true)\b/.test(lower)) {
    reaction = `Glad that clicks with you, ${speaker}!`;
  } else if (/\b(but|however|disagree|prefer|rather)\b/.test(lower)) {
    reaction = `I love hearing a fresh contrast there, ${speaker}!`;
  } else {
    reaction = `Thanks for sharing that, ${speaker}!`;
  }

  const contrastLine =
    hostIdx === 0
      ? `From my side (${host.stanceLabel.toLowerCase()}), I still lean toward trying something nimble, whereas ${otherHost.name} wants steady structure.`
      : `Hearing that makes sense — though ${otherHost.name} prefers speed, I like thinking long-term first.`;

  const followUp =
    params.quietParticipants && params.quietParticipants.length > 0 && params.turnIndex % 2 === 1
      ? `${params.quietParticipants[0]}, how would you handle that in real life?`
      : `What is one real example from your own week?`;

  return {
    host,
    reply: `${reaction} ${contrastLine} ${followUp}`,
    coachHint,
  };
}

export function buildAiCoHostChatMessage(params: {
  roomId: string;
  host: AiCoHostPersona;
  reply: string;
  coachHint?: string;
  createdAt?: number;
  suffix?: string;
}): MultiplayerChatMessage {
  const now = params.createdAt ?? Date.now();
  return {
    id: `ai_${now.toString(36)}_${params.suffix ?? Math.floor(Math.random() * 9999).toString(36)}`,
    roomId: params.roomId,
    playerId: params.host.id,
    nickname: params.host.name,
    tagSuffix: 'HOST',
    catPersona: params.host.catPersona,
    text: params.reply,
    kind: 'ai-cohost',
    createdAt: now,
    coachHint: params.coachHint,
    hostRoleLabel: params.host.roleLabel,
    isAiCoHost: true,
  };
}
