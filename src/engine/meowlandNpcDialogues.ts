import type { ArchipelagoIslandId, CefrLevel } from '../types/learning.ts';
import type { MeowlandItemId } from './meowlandInventoryEngine.ts';
import { getItemSpec } from './meowlandInventoryEngine.ts';
import { MEOWLAND_ARCHIPELAGO_ISLANDS } from './meowlandArchipelagoEngine.ts';

export interface NpcRoleplayChoice {
  id: string;
  label: string;
  replyText: string;
  vocabTip: string;
  xpReward: number;
  coinReward: number;
}

export interface NpcDialogueProfile {
  hotspotId: string;
  npcName: string;
  roleTitle: string;
  cefr: CefrLevel;
  greeting: string;
  favoriteItemId: MeowlandItemId;
  favorPrompt: string;
  favorThanks: string;
  favorBonusCoins: number;
  favorBonusXp: number;
  choices: [NpcRoleplayChoice, NpcRoleplayChoice];
}

export const MEOWLAND_NPC_PROFILES: Record<string, NpcDialogueProfile> = {
  'hs-grand-fountain': {
    hotspotId: 'hs-grand-fountain',
    npcName: 'Ginger Plaza Cat',
    roleTitle: 'Plaza Guide',
    cefr: 'A1',
    greeting: 'Welcome to Fountain Plaza! Travelers toss wishing coins into the clear water here.',
    favoriteItemId: 'soft-brush',
    favorPrompt: 'My fur got windswept by the breeze—could you brush my coat with a Soft Brush?',
    favorThanks: 'Purr~ So silky and neat! You are the kindest friend in Fountain Plaza!',
    favorBonusCoins: 10,
    favorBonusXp: 15,
    choices: [
      {
        id: 'ask-plaza-directions',
        label: 'Where can I explore next?',
        replyText: 'Walk north to the Library, west to the Café, or south past Harbor to Emerald Cove!',
        vocabTip: '"Past" means going beyond a landmark toward a farther place.',
        xpReward: 6,
        coinReward: 3,
      },
      {
        id: 'compliment-fountain',
        label: 'The fountain looks sparkling today!',
        replyText: 'It really does! Every breeze scatters cool mist across the plaza benches.',
        vocabTip: '"Sparkling" describes bright points of light reflecting on water.',
        xpReward: 6,
        coinReward: 3,
      },
    ],
  },
  'hs-grand-noticeboard': {
    hotspotId: 'hs-grand-noticeboard',
    npcName: 'Inspector Whiskers',
    roleTitle: 'City Clue Keeper',
    cefr: 'B1',
    greeting: 'Every bulletin pinned onto this board hides a clue about Meowland’s seven biomes.',
    favoriteItemId: 'magnifier',
    favorPrompt: 'I lost my tiny notes on the board—can we inspect them together with your Brass Loupe?',
    favorThanks: 'Aha! Sharp eyes! Now every district clue reads crystal clear.',
    favorBonusCoins: 14,
    favorBonusXp: 20,
    choices: [
      {
        id: 'ask-clues',
        label: 'Any tips for the City Scavenger Hunt?',
        replyText: 'Check the compass bearing—and remember that "beneath", "behind", and "beside" tell you exact spots!',
        vocabTip: 'Prepositions of place anchor a riddle to an exact side of a landmark.',
        xpReward: 8,
        coinReward: 4,
      },
      {
        id: 'promise-help',
        label: 'I will look carefully around every district.',
        replyText: 'Splendid! Keep an ear out for chimes whenever a hidden trinket glimmers nearby.',
        vocabTip: '"Keep an ear out" is an idiom meaning listen attentively.',
        xpReward: 8,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-cafe': {
    hotspotId: 'hs-grand-cafe',
    npcName: 'Barista Kitten',
    roleTitle: 'Espresso Artist',
    cefr: 'A1',
    greeting: 'Morning sunbeams always warm up the mint velvet sofa right beside our counter!',
    favoriteItemId: 'espresso-cup',
    favorPrompt: 'Could you hand me an Oat Cortado Cup so I can serve our next customer?',
    favorThanks: 'Steaming oat foam perfection! Grab a warm seat anytime you like.',
    favorBonusCoins: 12,
    favorBonusXp: 16,
    choices: [
      {
        id: 'order-tea',
        label: 'May I sit on the cozy mint sofa?',
        replyText: 'Of course! Hop right onto the velvet cushion and watch friends stroll down the street.',
        vocabTip: 'Use "sit on" for chairs and sofas, and "sit at" for a table.',
        xpReward: 6,
        coinReward: 3,
      },
      {
        id: 'ask-special',
        label: 'What is today’s café special?',
        replyText: 'Warm butter croissants and creamy oat cortados straight from our pastry counter!',
        vocabTip: '"Straight from" shows fresh origin right out of the kitchen.',
        xpReward: 6,
        coinReward: 3,
      },
    ],
  },
  'hs-grand-cafe-order': {
    hotspotId: 'hs-grand-cafe-order',
    npcName: 'Pastry Chef Cat',
    roleTitle: 'Terrace Pâtissier',
    cefr: 'A2',
    greeting: 'Welcome to Cat Café & Bakery! Warm croissants and cream puffs are stacked on the counter.',
    favoriteItemId: 'espresso-cup',
    favorPrompt: 'Could you pass me an Oat Cortado Cup to pair with these fresh croissants?',
    favorThanks: 'Purr-fect pairing! Enjoy the sunny terrace bistro tables!',
    favorBonusCoins: 12,
    favorBonusXp: 16,
    choices: [
      {
        id: 'ask-order-phrase',
        label: 'How do I order politely at a café?',
        replyText: 'Say "Could I have a warm croissant, please?"—polite modals make requests sound friendly!',
        vocabTip: '"Could I have..." is a polite everyday request pattern in restaurants.',
        xpReward: 7,
        coinReward: 4,
      },
      {
        id: 'ask-bakery-next',
        label: 'What is next door to the terrace?',
        replyText: 'Walk west past the yellow umbrellas and you will reach Baker Mochi’s Cat Bakery!',
        vocabTip: '"Next door to" means directly beside another building.',
        xpReward: 7,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-bakery': {
    hotspotId: 'hs-grand-bakery',
    npcName: 'Baker Mochi',
    roleTitle: 'Head Pâtissier',
    cefr: 'A2',
    greeting: 'Step inside my sweet dreams—fresh cinnamon buns cool along the bakery sill!',
    favoriteItemId: 'ribbon-gift',
    favorPrompt: 'We are wrapping festive boxes—do you have a Mint Ribbon Parcel to share?',
    favorThanks: 'What a thoughtful ribbon parcel! Our bakery window looks celebratory now.',
    favorBonusCoins: 16,
    favorBonusXp: 22,
    choices: [
      {
        id: 'praise-aroma',
        label: 'Everything smells freshly baked!',
        replyText: 'Thank you! Between you and me, the secret is slow-whisked cream and patience.',
        vocabTip: '"Freshly baked" pairs an adverb + past participle as a compound adjective.',
        xpReward: 7,
        coinReward: 4,
      },
      {
        id: 'ask-crosswalk',
        label: 'Should I walk to the sunny terrace?',
        replyText: 'Yes! Carry a treat out to the yellow bistro umbrella and enjoy the breeze.',
        vocabTip: '"Carry out" or "bring outside" describes taking snacks from indoors to a patio.',
        xpReward: 7,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-tunnel': {
    hotspotId: 'hs-grand-tunnel',
    npcName: 'Park Runner Cat',
    roleTitle: 'Agility Coach',
    cefr: 'A2',
    greeting: 'Dash through the mint tunnel and see how fast your paws glide across the lawn!',
    favoriteItemId: 'yarn-ball',
    favorPrompt: 'Warm-up time! Have you got a Mint Yarn Ball to toss across the grass?',
    favorThanks: 'Awesome toss! Nothing beats chasing a spinning yarn arc through Sunny Park!',
    favorBonusCoins: 12,
    favorBonusXp: 16,
    choices: [
      {
        id: 'ask-run-technique',
        label: 'How do I hurdle the park bench?',
        replyText: 'Build gentle momentum and press Space just before the backrest so you arc cleanly over!',
        vocabTip: '"Hurdle" or "jump over" clears the entire height of an obstacle.',
        xpReward: 7,
        coinReward: 4,
      },
      {
        id: 'challenge-race',
        label: 'Try a District Dash race with me!',
        replyText: 'Open Friends & Mini-Games anytime—I bet you can beat the timer across biomes!',
        vocabTip: '"Beat the timer" means finishing a race before time runs out.',
        xpReward: 7,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-park-bench': {
    hotspotId: 'hs-grand-park-bench',
    npcName: 'Stargazer Kitten',
    roleTitle: 'Park Acrobat',
    cefr: 'A2',
    greeting: 'Watch my jump loop right over the wooden park bench without touching the backrest!',
    favoriteItemId: 'snapshot-camera',
    favorPrompt: 'Can you snap a mid-air photo with your Retro Camera while I leap?',
    favorThanks: 'Click! What a crisp action shot over Sunny Park!',
    favorBonusCoins: 12,
    favorBonusXp: 16,
    choices: [
      {
        id: 'ask-over-vs-on',
        label: 'How are "jump over" and "sit on" different?',
        replyText: '"Jump over" arcs clear above something from one side to the other, while "sit on" rests atop it.',
        vocabTip: 'Prepositions "over" (across above) vs "on" (resting contact) describe distinct trajectories.',
        xpReward: 7,
        coinReward: 4,
      },
      {
        id: 'ask-park-whistle',
        label: 'Seen any hidden trinkets in Sunny Park?',
        replyText: 'Follow the breeze east past the mint tunnel onto the sunlit picnic lawn!',
        vocabTip: '"Sunlit" combines "sun" + "lit" to describe warm natural brightness.',
        xpReward: 7,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-park-box': {
    hotspotId: 'hs-grand-park-box',
    npcName: 'Playful Tabby',
    roleTitle: 'Toy Keeper',
    cefr: 'A1',
    greeting: 'My coral ball loves bouncing over the rim and landing neatly inside this mint box!',
    favoriteItemId: 'yarn-ball',
    favorPrompt: 'Want to play catch? Toss a Mint Yarn Ball with me by the park box!',
    favorThanks: 'Meow! Paws up—best catch of the afternoon!',
    favorBonusCoins: 10,
    favorBonusXp: 15,
    choices: [
      {
        id: 'ask-put-in',
        label: 'When do we use "put ... in"?',
        replyText: 'Use "put X in Y" when moving something from outside into an enclosed container like a box!',
        vocabTip: '"In" or "inside" marks placement surrounded by walls or borders.',
        xpReward: 6,
        coinReward: 3,
      },
      {
        id: 'ask-command-tip',
        label: 'Can I say "Put the ball in the box"?',
        replyText: 'Yes! Type or speak that exact phrase in Action Chat and watch the 3D physics!',
        vocabTip: 'Imperative verbs ("Put...", "Jump...", "Walk...") start clear action commands.',
        xpReward: 6,
        coinReward: 3,
      },
    ],
  },
  'hs-grand-harbor-market': {
    hotspotId: 'hs-grand-harbor-market',
    npcName: 'Harbor Merchant Cat',
    roleTitle: 'Pier Provisioner',
    cefr: 'B1',
    greeting: 'Fresh harbor fish treats and travel supplies right beside the striped market stall!',
    favoriteItemId: 'fish-treat',
    favorPrompt: 'Care to sample or share a Salmon Treat before heading out onto Ocean Pier?',
    favorThanks: 'Fresh catch approval! May your satchel stay full for every biome!',
    favorBonusCoins: 14,
    favorBonusXp: 18,
    choices: [
      {
        id: 'ask-across',
        label: 'Why do we say "walk across the boardwalk"?',
        replyText: '"Across" describes moving from one edge of an open surface or square to the opposite side.',
        vocabTip: '"Across" pairs naturally with plazas, bridges, and flat decks.',
        xpReward: 8,
        coinReward: 4,
      },
      {
        id: 'ask-lighthouse-way',
        label: 'Where does the wooden Ocean Pier lead?',
        replyText: 'Stroll straight south from the bollards and you will spot the red-and-white Lighthouse!',
        vocabTip: '"Stroll" means walking in a relaxed, unhurried way.',
        xpReward: 8,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-ramp': {
    hotspotId: 'hs-grand-ramp',
    npcName: 'Courier Cat',
    roleTitle: 'Harbor Express',
    cefr: 'A2',
    greeting: 'Up the wooden delivery ramp onto the parcel crate, then slide smoothly back down!',
    favoriteItemId: 'fish-treat',
    favorPrompt: 'Delivering parcels across Harbor Row makes me hungry—got a Salmon Treat?',
    favorThanks: 'Delicious! Now I have energy to carry mail all the way to Pine Peaks!',
    favorBonusCoins: 12,
    favorBonusXp: 16,
    choices: [
      {
        id: 'ask-ramp-grammar',
        label: 'Why do we say climb up vs. slide down?',
        replyText: '"Climb up" gains elevation along a slope, while "slide down" coasts back to ground level.',
        vocabTip: '"Up" and "down" express opposite vertical directions along the same ramp.',
        xpReward: 7,
        coinReward: 4,
      },
      {
        id: 'ask-harbor-ships',
        label: 'Are the harbor sailboats arriving soon?',
        replyText: 'Look south past the bollards—sailboats drift gently along Emerald Cove!',
        vocabTip: '"Drift" describes unhurried, graceful movement on water or wind.',
        xpReward: 7,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-arch': {
    hotspotId: 'hs-grand-arch',
    npcName: 'Centurion Cat',
    roleTitle: 'Arch Guardian',
    cefr: 'B1',
    greeting: 'March cleanly through the Roman Stone Arch, then leap onto the stepped marble plinth!',
    favoriteItemId: 'soft-brush',
    favorPrompt: 'Even a noble Centurion’s crest gets dusty—mind brushing my fur with a Soft Brush?',
    favorThanks: 'Spotless and dignified! The Roman quarter salutes your impeccable manners!',
    favorBonusCoins: 14,
    favorBonusXp: 20,
    choices: [
      {
        id: 'ask-through-onto',
        label: 'How do "through" and "onto" work together?',
        replyText: 'Pass "through" the stone piers horizontally, then jump "onto" the raised plinth vertically!',
        vocabTip: 'Chaining prepositions ("Walk through X and jump onto Y") builds fluent multi-step commands.',
        xpReward: 8,
        coinReward: 4,
      },
      {
        id: 'ask-library-north',
        label: 'What lies just north of this arch?',
        replyText: 'The Public Library portico and the tall Clocktower—Librarian Professor Cat awaits there!',
        vocabTip: '"Lies" is often used in geography to mean is located or situated.',
        xpReward: 8,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-library-lectern': {
    hotspotId: 'hs-grand-library-lectern',
    npcName: 'Librarian Professor Cat',
    roleTitle: 'Curator of Words',
    cefr: 'B2',
    greeting: 'Carefully phrased sentences unlock deeper quests and crisp conversational mastery.',
    favoriteItemId: 'magnifier',
    favorPrompt: 'This illuminated manuscript has tiny footnotes—could you lend your Brass Loupe?',
    favorThanks: 'Splendid precision! Every suffix and subtle nuance shines vividly now.',
    favorBonusCoins: 15,
    favorBonusXp: 22,
    choices: [
      {
        id: 'ask-vocab-deck',
        label: 'How do I remember tricky words faster?',
        replyText: 'Tap any underlined word in dialogue to inspect its picture context and save it straight to your Deck!',
        vocabTip: 'Active context cards anchor new words to places you have actually visited.',
        xpReward: 8,
        coinReward: 5,
      },
      {
        id: 'ask-clocktower',
        label: 'Tell me about the Roman Arch nearby.',
        replyText: 'The arch bridges our modern library street with ancient marble columns and plinths.',
        vocabTip: '"Bridges" can work as a verb meaning connects two eras or places.',
        xpReward: 8,
        coinReward: 5,
      },
    ],
  },
  'hs-grand-lighthouse': {
    hotspotId: 'hs-grand-lighthouse',
    npcName: 'Captain Sailor Cat',
    roleTitle: 'Harbor Keeper',
    cefr: 'B2',
    greeting: 'The steady lighthouse beam guides every cat safely across the wooden ocean pier!',
    favoriteItemId: 'fish-treat',
    favorPrompt: 'Keeping watch over the sea works up an appetite—care to share a Salmon Treat?',
    favorThanks: 'Ahoy and thank you! Even the harbor seagulls salute your generosity.',
    favorBonusCoins: 15,
    favorBonusXp: 20,
    choices: [
      {
        id: 'ask-sailboats',
        label: 'How far out do the sailboats go?',
        replyText: 'They circle calmly out beyond the pier while emerald waves lap against the sandy cove.',
        vocabTip: '"Beyond" means further away past an object or boundary.',
        xpReward: 8,
        coinReward: 5,
      },
      {
        id: 'ask-storm-signal',
        label: 'Why is the lighthouse painted red and white?',
        replyText: 'High contrast stripes stay clearly visible against misty skies and bright ocean spray.',
        vocabTip: '"Visible" describes something easy to spot from a distance.',
        xpReward: 8,
        coinReward: 5,
      },
    ],
  },
  'hs-grand-beach': {
    hotspotId: 'hs-grand-beach',
    npcName: 'Surfer Tabby',
    roleTitle: 'Wave Watcher',
    cefr: 'B1',
    greeting: 'Golden sand, warm teal surf, and painted surfboards ready for summer waves!',
    favoriteItemId: 'snapshot-camera',
    favorPrompt: 'This cove sunset is legendary—snap a quick photo with your Retro Camera!',
    favorThanks: 'Click! Frame that shot—best beach memory in all of Emerald Cove!',
    favorBonusCoins: 14,
    favorBonusXp: 20,
    choices: [
      {
        id: 'ask-surf-spot',
        label: 'Can cats wade into the shallow surf?',
        replyText: 'Sure can! Step carefully down the sandy slope and feel the cool teal tide.',
        vocabTip: '"Wade" means walking slowly through shallow water.',
        xpReward: 8,
        coinReward: 4,
      },
      {
        id: 'ask-beach-umbrellas',
        label: 'Who set up the striped beach umbrellas?',
        replyText: 'Plaza friends placed loungers beneath them for peaceful afternoon reading.',
        vocabTip: '"Beneath" is a graceful synonym for "under".',
        xpReward: 8,
        coinReward: 4,
      },
    ],
  },
  'hs-grand-campfire': {
    hotspotId: 'hs-grand-campfire',
    npcName: 'Ranger Whiskers',
    roleTitle: 'Alpine Trail Guide',
    cefr: 'B2',
    greeting: 'Cross the stone stream bridge and gather around the crackling highland pine fire!',
    favoriteItemId: 'espresso-cup',
    favorPrompt: 'Mountain air is brisk up here at 3.2m—have you brought a warm Oat Cortado Cup?',
    favorThanks: 'Mmm, warmth right down to my whiskers! Nothing beats hot coffee beside pine trees.',
    favorBonusCoins: 15,
    favorBonusXp: 22,
    choices: [
      {
        id: 'ask-mountain-trail',
        label: 'Which path leads up to the Summit Gazebo?',
        replyText: 'Follow the gravel ridge trail eastward past the granite boulders—stay clear of the pine trunks!',
        vocabTip: '"Eastward" adds "-ward" to show travel direction toward the east.',
        xpReward: 8,
        coinReward: 5,
      },
      {
        id: 'ask-stream',
        label: 'Where does the clear alpine stream flow?',
        replyText: 'It tumbles from the misty north waterfall straight under our timber stream bridge!',
        vocabTip: '"Tumbles" vividly describes water cascading down rocks.',
        xpReward: 8,
        coinReward: 5,
      },
    ],
  },
  'hs-grand-overlook': {
    hotspotId: 'hs-grand-overlook',
    npcName: 'Summit Astronomer Cat',
    roleTitle: 'Sky & Horizon Sage',
    cefr: 'C2',
    greeting: 'Standing 4.78 meters above the cove, every lighthouse beacon and city roof unfolds below.',
    favoriteItemId: 'ribbon-gift',
    favorPrompt: 'Rarely do climbers reach the gazebo bearing a Mint Ribbon Parcel—might that be one?',
    favorThanks: 'Seldom have I felt so honored atop Pine Peaks! May fair winds guide your English journey.',
    favorBonusCoins: 20,
    favorBonusXp: 30,
    choices: [
      {
        id: 'ask-horizon-grammar',
        label: 'Notice how "Were you to look south" sounds!',
        replyText: 'Inverted C2 conditionals drop "if" and place "Were" first to evoke poetic imagination.',
        vocabTip: 'Inverted second conditional: "Were + subject + to-infinitive..." expresses formal hypotheticals.',
        xpReward: 10,
        coinReward: 6,
      },
      {
        id: 'admire-view',
        label: 'You can see all seven biomes from here!',
        replyText: 'Indeed—from frosted pine needles at your paws to harbor sailboats glittering on the southern bay.',
        vocabTip: '"Glittering" portrays countless tiny flashes of reflected sunlight.',
        xpReward: 10,
        coinReward: 6,
      },
    ],
  },
};

const ISLAND_NPC_CEFR: Record<Exclude<ArchipelagoIslandId, 'lighthouse-port'>, CefrLevel> = {
  'lantern-cove': 'A1',
  'compass-atoll': 'B1',
  'mist-observatory': 'B2',
  'aurora-citadel': 'C1',
  'oasis-dunes': 'A2',
  'coral-lagoon': 'B1',
  'citrus-harbor': 'B2',
  'frost-hearth': 'C1',
};

const ISLAND_FAVORITE_ITEMS: Record<string, MeowlandItemId> = {
  pier: 'fish-treat',
  village: 'espresso-cup',
  hill: 'magnifier',
};

for (const island of MEOWLAND_ARCHIPELAGO_ISLANDS) {
  if (island.id === 'lighthouse-port') continue;
  const cefr = ISLAND_NPC_CEFR[island.id];
  const hearthTip =
    island.id === 'frost-hearth'
      ? 'Walk beside our glowing stone hearth stove or the frozen cove pond, then climb up to the northern beacon cairn!'
      : island.id === 'oasis-dunes'
        ? 'Follow the twin emerald oases through Caravan Bazaar, then hike up to Sun-Dial Ridge!'
        : island.id === 'coral-lagoon'
          ? 'Stroll past the stilt huts and turquoise coral lagoon up to Cascade Overlook!'
          : island.id === 'citrus-harbor'
            ? 'Enjoy the citrus garden fountains along Terrace Port before climbing to the Belvedere!'
            : `Follow the timber trail from the Harbor Pier through ${island.districts[1]?.shortName ?? 'the village'} up to ${island.districts[2]?.shortName ?? 'the hilltop'}.`;

  for (const npc of island.npcs) {
    const suffix = npc.id.endsWith('-pier')
      ? 'pier'
      : npc.id.endsWith('-village')
        ? 'village'
        : 'hill';
    const favoriteItemId =
      island.id === 'frost-hearth' && suffix === 'village'
        ? 'espresso-cup'
        : island.id === 'coral-lagoon' && suffix === 'hill'
          ? 'snapshot-camera'
          : island.id === 'citrus-harbor' && suffix === 'village'
            ? 'ribbon-gift'
            : ISLAND_FAVORITE_ITEMS[suffix] ?? 'soft-brush';
    const favSpec = getItemSpec(favoriteItemId);

    MEOWLAND_NPC_PROFILES[npc.hotspotId] = {
      hotspotId: npc.hotspotId,
      npcName: npc.name,
      roleTitle: `${npc.roleTitle} · ${island.name}`,
      cefr,
      greeting: npc.sentence,
      favoriteItemId,
      favorPrompt: `Out here on ${island.name}, a ${favSpec.name} would make my shift unforgettable!`,
      favorThanks: `Purr~ Thank you! This ${favSpec.name} warms every corner of ${island.name}!`,
      favorBonusCoins: cefr === 'C1' || cefr === 'C2' ? 18 : cefr === 'B2' ? 15 : 12,
      favorBonusXp: cefr === 'C1' || cefr === 'C2' ? 24 : cefr === 'B2' ? 20 : 16,
      choices: [
        {
          id: `${npc.id}-explore`,
          label: `What should I see on ${island.name}?`,
          replyText: hearthTip,
          vocabTip: `"${island.climateLabel}" describes the signature weather and scenery of ${island.name}.`,
          xpReward: 7,
          coinReward: 4,
        },
        {
          id: `${npc.id}-boat`,
          label: 'Where is our boat moored?',
          replyText: `Our sailboat waits peacefully beside ${island.name}'s Harbor Pier—tap the boat or type "Return by boat" anytime to head back to Lighthouse Port.`,
          vocabTip: '"Moored" means secured neatly beside a dock or pier.',
          xpReward: 7,
          coinReward: 4,
        },
      ],
    };
  }
}

export function getNpcDialogueProfile(
  hotspotId?: string | null,
  fallbackName = 'Meowland Friend',
  fallbackSentence = 'Explore Meowland and tap any glowing landmark!'
): NpcDialogueProfile {
  if (hotspotId && MEOWLAND_NPC_PROFILES[hotspotId]) {
    return MEOWLAND_NPC_PROFILES[hotspotId];
  }
  return {
    hotspotId: hotspotId ?? 'generic-npc',
    npcName: fallbackName,
    roleTitle: 'City Friend',
    cefr: 'A1',
    greeting: fallbackSentence,
    favoriteItemId: 'soft-brush',
    favorPrompt: 'Equip a Soft Brush and brush your friend beside this landmark!',
    favorThanks: 'Purr~ Thank you so much for stopping by to say hello!',
    favorBonusCoins: 8,
    favorBonusXp: 12,
    choices: [
      {
        id: 'generic-hello',
        label: 'Nice to meet you here!',
        replyText: 'Great to see you exploring Meowland! Try typing a preposition command too.',
        vocabTip: '"Explore" means traveling through an area to discover new things.',
        xpReward: 5,
        coinReward: 3,
      },
      {
        id: 'generic-tip',
        label: 'What should I try next?',
        replyText: 'Look for gleaming scavenger trinkets across all seven districts!',
        vocabTip: '"Gleaming" means shining softly and catching the eye.',
        xpReward: 5,
        coinReward: 3,
      },
    ],
  };
}

export function getFavoriteItemLabel(itemId: MeowlandItemId): string {
  const spec = getItemSpec(itemId);
  return `${spec.icon} ${spec.name}`;
}
