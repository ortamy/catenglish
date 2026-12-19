import {
  ALL_TOWN_HOTSPOTS,
  findNearestLandmark,
  getGrandWorldTerrainHeight,
  getLocationSpec,
  TOWN_HOTSPOTS,
  TOWN_PROPS,
  TownHotspot,
  TownLandmarkId,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from './catTownWorld';
import {
  ArchipelagoIslandId,
  createArchipelagoBoatTrajectory,
  getArchipelagoIslandSpec,
  resolveBoatDestinationFromText,
} from './meowlandArchipelagoEngine';

export type TownVerb =
  | 'walk'
  | 'run'
  | 'jump'
  | 'sit'
  | 'wait'
  | 'stand'
  | 'hide'
  | 'put'
  | 'slide'
  | 'climb'
  | 'wave'
  | 'sleep'
  | 'sail';

export type TownPreposition =
  | 'to'
  | 'in'
  | 'inside'
  | 'into'
  | 'on'
  | 'onto'
  | 'on top of'
  | 'over'
  | 'under'
  | 'behind'
  | 'beside'
  | 'next to'
  | 'near'
  | 'between'
  | 'across'
  | 'through'
  | 'down'
  | 'up'
  | 'at'
  | 'around'
  | 'along'
  | 'in front of';

export type TownMotionKind =
  | 'walk'
  | 'run'
  | 'jumpArc'
  | 'jumpOnto'
  | 'tunnelPass'
  | 'hideBehind'
  | 'sitPose'
  | 'slideDown'
  | 'climbUp'
  | 'pickAndPlaceBall'
  | 'waveMeow'
  | 'sleepNap'
  | 'boatSail'
  | 'boatReturn';

export interface TownTrajectoryPoint {
  x: number;
  y: number;
  z: number;
}

export interface ParsedCatTownCommand {
  recognized: boolean;
  source: 'local' | 'gemini';
  rawInput: string;
  normalizedSentence: string;
  verb: TownVerb;
  preposition: TownPreposition | null;
  targetId: TownTargetId;
  landmarkId: TownLandmarkId;
  objectItem?: 'ball';
  motionKind: TownMotionKind;
  waypoints: TownTrajectoryPoint[];
  endYaw: number;
  arcHeight: number;
  durationSec: number;
  vectorFormula: string;
  physicsExplanation: string;
  coachMessage: string;
  coachCorrection?: string;
  suggestedChips: string[];
  matchedHotspotId?: string;
  completedChallengeId?: string;
  boatDestinationId?: ArchipelagoIslandId;
  boatReturnToHarbor?: boolean;
}

const TARGET_SYNONYMS: {
  id: TownTargetId;
  locationHint?: TownLocationId;
  patterns: RegExp[];
}[] = [
  { id: 'lighthouse', patterns: [/\blighthouse\b/, /\bbeacon\b/, /\bbreakwater\b/] },
  { id: 'ocean-pier', patterns: [/\bocean\s*pier\b/, /\blong\s*pier\b/] },
  { id: 'surfboard', patterns: [/\bsurfboard\b/, /\bsurf\b/, /\bboard\b/] },
  { id: 'beach', patterns: [/\bbeach\b/, /\bcove\b/, /\bsand\b/, /\bshore\b/, /\bsea\b/, /\bocean\b/, /\bwaves\b/] },
  { id: 'waterfall', patterns: [/\bwaterfall\b/, /\bcascade\b/, /\bfalls\b/] },
  { id: 'campfire', patterns: [/\bcampfire\b/, /\bfirepit\b/, /\bcamp\b/, /\bfire\b/] },
  { id: 'overlook', patterns: [/\boverlook\b/, /\bsummit\b/, /\bpeak\b/, /\bmountain\s*gazebo\b/] },
  { id: 'mountain-trail', patterns: [/\bmountain(?:\s*trail)?\b/, /\bstream\s*bridge\b/, /\bpine\s*peaks?\b/, /\btrail\b/, /\bhill\b/, /\bbridge\b/] },
  { id: 'fountain', patterns: [/\bfountain\b/, /\bwater\b/, /\bplaza\b/, /\bsquare\b/] },
  { id: 'noticeboard', patterns: [/\bnoticeboard\b/, /\bbulletin\b/, /\bnotice\s*board\b/, /\bboard\b/] },
  { id: 'plaza-bench', locationHint: 'plaza', patterns: [/\bplaza\s*bench\b/, /\bbench\b/, /\bseat\b/] },
  { id: 'lantern', locationHint: 'plaza', patterns: [/\blantern\b/, /\bplanter\b/] },
  { id: 'bakery', patterns: [/\bbakery\b/, /\bpatisserie\b/, /\bbread\b/] },
  { id: 'sofa', patterns: [/\bsofa\b/, /\bcouch\b/, /\blounge\b/] },
  { id: 'cafe-counter', patterns: [/\bcafe\s*counter\b/, /\bcounter\b/, /\bmenu\b/, /\bespresso\b/, /\blatte\b/, /\bcroissant\b/, /\bpastry\b/, /\border\b/, /\bbarista\b/] },
  { id: 'bistro-table', patterns: [/\bbistro(?:\s*table)?\b/] },
  { id: 'cafe-table', patterns: [/\btable\b/, /\bmug\b/, /\bcup\b/, /\btea\b/, /\bcoffee\b/] },
  { id: 'umbrella', patterns: [/\bumbrella\b/, /\bparasol\b/] },
  { id: 'cafe', patterns: [/\bcafe\b/, /\bcoffee\s*shop\b/, /\bpatio\b/, /\bkiosk\b/] },
  { id: 'market-stall', patterns: [/\bmarket\s*stall\b/, /\bmarket\b/, /\bstall\b/, /\bfish\s*stall\b/] },
  { id: 'harbor-dock', patterns: [/\bharbor\b/, /\bharbour\b/, /\bpier\b/, /\bdock\b/, /\bquay\b/, /\bboardwalk\b/] },
  { id: 'clocktower', patterns: [/\bclock\s*tower\b/, /\bclocktower\b/, /\bclock\b/, /\btower\b/] },
  { id: 'library', patterns: [/\blibrary\b/, /\bbooks\b/, /\bportico\b/] },
  { id: 'lectern', patterns: [/\blectern\b/, /\bpodium\b/, /\breading\b/] },
  { id: 'bench', patterns: [/\bbench\b/, /\bseat\b/] },
  { id: 'tunnel', patterns: [/\bmint\s*tunnel\b/, /\btunnel\b/, /\btube\b/] },
  { id: 'box', patterns: [/\bbox\b/, /\bcardboard\b/] },
  { id: 'ball', patterns: [/\bball\b/, /\btoy\b/] },
  { id: 'ramp', patterns: [/\bramp\b/, /\bslide\b/, /\bslope\b/] },
  { id: 'crate', patterns: [/\bcrate\b/, /\bcrates\b/, /\bparcel\b/, /\bdeck\b/] },
  { id: 'postbox', patterns: [/\bpostbox\b/, /\bmailbox\b/, /\bletterbox\b/] },
  { id: 'post', patterns: [/\bpost\b/, /\bpost\s*office\b/, /\bmail\b/] },
  { id: 'crosswalk', patterns: [/\bcrosswalk\b/, /\bzebra\b/, /\bstripes\b/, /\bstreet\b/, /\broad\b/] },
  { id: 'streetlamp', patterns: [/\bstreetlamp\b/, /\blamp\b/, /\blight\b/] },
  { id: 'bus-stop', patterns: [/\bbus\s*stop\b/, /\bbus\b/, /\bshelter\b/, /\bcanopy\b/, /\bstop\b/] },
  { id: 'arch', patterns: [/\barch\b/, /\barchway\b/, /\bcolumns\b/, /\bpillars\b/, /\bruins\b/] },
  { id: 'column', patterns: [/\bcolumn\b/, /\bpillar\b/] },
  { id: 'plinth', patterns: [/\bplinth\b/, /\bpedestal\b/, /\bsteps\b/, /\bstone\b/] },
  { id: 'urn', patterns: [/\burn\b/, /\bamphora\b/, /\bvase\b/, /\bpot\b/] },
  { id: 'telescope', patterns: [/\btelescope\b/, /\bscope\b/, /\btripod\b/] },
  { id: 'dome', patterns: [/\bdome\b/, /\bobservatory\b/, /\brooftop\b/] },
  { id: 'star-lantern', locationHint: 'observatory', patterns: [/\blantern\b/, /\bstar\b/] },
  { id: 'parapet', patterns: [/\bparapet\b/, /\bwall\b/, /\bledge\b/, /\brailing\b/] },
  { id: 'park', patterns: [/\bpark\b/, /\blawn\b/, /\bpergola\b/, /\bgazebo\b/] },
];

function cleanInputText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/tunnell/g, 'tunnel')
    .replace(/fountian|foutain/g, 'fountain')
    .replace(/bech/g, 'bench')
    .replace(/coffe|caffee/g, 'cafe')
    .replace(/telescop\b/g, 'telescope')
    .replace(/sitt/g, 'sit')
    .replace(/jumped|jumping|hops|hopped/g, (m) => (m.startsWith('hop') ? 'hop' : 'jump'))
    .replace(/\s+/g, ' ');
}

function detectVerb(text: string): { verb: TownVerb | null } {
  if (/\b(put|place|drop|carry|bring|toss|tuck)\b/.test(text)) return { verb: 'put' };
  if (/\b(hide|duck|peek|crouch)\b/.test(text)) return { verb: 'hide' };
  if (/\b(slide|glide|coast)\b/.test(text)) return { verb: 'slide' };
  if (/\b(climb|ascend)\b/.test(text)) return { verb: 'climb' };
  if (/\b(jump|hop|leap|bounce|vault)\b/.test(text)) return { verb: 'jump' };
  if (/\b(run|sprint|dash|rush|jog)\b/.test(text)) return { verb: 'run' };
  if (/\b(stand)\b/.test(text)) return { verb: 'stand' };
  if (/\b(sit|rest|stay|perch|relax)\b/.test(text)) return { verb: 'sit' };
  if (/\b(wait|halt)\b/.test(text)) return { verb: 'wait' };
  if (/\b(wave|greet|hello|hi|meow|purr)\b/.test(text)) return { verb: 'wave' };
  if (/\b(sleep|nap|snooze|calm)\b/.test(text)) return { verb: 'sleep' };
  if (/\b(sail|embark|ferry|voyage|row|paddle)\b/.test(text)) return { verb: 'sail' };
  if (/\b(walk|go|move|head|stroll|explore|visit|come|cross)\b/.test(text)) return { verb: 'walk' };
  return { verb: null };
}

function detectPreposition(text: string): TownPreposition | null {
  if (/\bnext to\b/.test(text)) return 'next to';
  if (/\bon top of\b/.test(text)) return 'on top of';
  if (/\bin front of\b/.test(text)) return 'in front of';
  if (/\bthrough\b|\bthru\b/.test(text)) return 'through';
  if (/\bacross\b/.test(text)) return 'across';
  if (/\bbetween\b/.test(text)) return 'between';
  if (/\bbehind\b/.test(text)) return 'behind';
  if (/\bunder\b|\bbeneath\b|\bbelow\b/.test(text)) return 'under';
  if (/\bnear\b/.test(text)) return 'near';
  if (/\bbeside\b|\bby\b/.test(text)) return 'beside';
  if (/\bover\b/.test(text)) return 'over';
  if (/\binto\b/.test(text)) return 'into';
  if (/\binside\b/.test(text)) return 'inside';
  if (/\bin\b/.test(text)) return 'in';
  if (/\bonto\b/.test(text)) return 'onto';
  if (/\bon\b/.test(text)) return 'on';
  if (/\bdown\b/.test(text)) return 'down';
  if (/\bup\b/.test(text)) return 'up';
  if (/\baround\b/.test(text)) return 'around';
  if (/\balong\b/.test(text)) return 'along';
  if (/\bat\b/.test(text)) return 'at';
  if (/\bto\b|\btoward\b|\btowards\b/.test(text)) return 'to';
  return null;
}

function detectTarget(
  text: string,
  activeLocationId: TownLocationId
): { targetId: TownTargetId; explicit: boolean } {
  const loc = getLocationSpec(activeLocationId);
  const localPropIds = new Set(loc.props.map((p) => p.id));

  // Prefer matching props that belong to the active standalone location first
  for (const entry of TARGET_SYNONYMS) {
    if (!localPropIds.has(entry.id)) continue;
    if (entry.patterns.some((re) => re.test(text))) {
      return { targetId: entry.id, explicit: true };
    }
  }

  // Next check global targets (e.g., cross-location unit tests calling parseCatTownCommand without locationId)
  for (const entry of TARGET_SYNONYMS) {
    if (entry.locationHint && entry.locationHint !== activeLocationId && activeLocationId !== 'plaza') {
      continue;
    }
    if (entry.patterns.some((re) => re.test(text))) {
      return { targetId: entry.id, explicit: true };
    }
  }

  return { targetId: loc.props[0]?.id ?? 'fountain', explicit: false };
}

function buildPlanFromStructured(params: {
  rawInput: string;
  source: 'local' | 'gemini';
  verb: TownVerb;
  preposition: TownPreposition | null;
  targetId: TownTargetId;
  objectItem?: 'ball';
  catPos: Vec3Town;
  locationId?: TownLocationId;
  activeChallengeHotspotId?: string | null;
  customCoachMessage?: string;
}): ParsedCatTownCommand {
  const { rawInput, source, verb, preposition, targetId, objectItem, catPos } = params;
  const activeSpec = params.locationId ? getLocationSpec(params.locationId) : null;
  const prop =
    activeSpec?.props.find((p) => p.id === targetId) ??
    TOWN_PROPS[targetId] ??
    TOWN_PROPS.fountain;
  const locationId = params.locationId ?? prop.locationId;
  const locSpec = getLocationSpec(locationId);
  const getScopedProp = (id: TownTargetId) =>
    locSpec.props.find((p) => p.id === id) ?? TOWN_PROPS[id];

  // 1. Special multi-step ball-in-box command (Park / Grand Open World)
  if (
    (objectItem === 'ball' || /\bball\b/.test(rawInput.toLowerCase())) &&
    (targetId === 'box' || targetId === 'ball' || verb === 'put')
  ) {
    const ballProp = getScopedProp('ball');
    const boxProp = getScopedProp('box');
    const waypoints: TownTrajectoryPoint[] = [
      { x: catPos.x, y: 0, z: catPos.z },
      { x: ballProp.center.x + 0.35, y: 0, z: ballProp.center.z + 0.3 },
      { x: boxProp.center.x - 1.0, y: 0, z: boxProp.center.z + 0.25 },
      { x: boxProp.center.x - 0.85, y: 0.42, z: boxProp.center.z + 0.1 },
    ];
    const matchedHotspot =
      locationId === 'park'
        ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-park-box-ball')
        : locationId === 'grand-world'
          ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-park-box')
          : undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: 'Put the coral ball in the mint box.',
      verb: 'put',
      preposition: preposition ?? 'in',
      targetId: 'box',
      landmarkId: locationId,
      objectItem: 'ball',
      motionKind: 'pickAndPlaceBall',
      waypoints,
      endYaw: Math.atan2(
        boxProp.center.x - waypoints[3].x,
        boxProp.center.z - waypoints[3].z
      ),
      arcHeight: 0.55,
      durationSec: 2.3,
      vectorFormula: '[Pick Ball] ──▶ [Clear Box Rim] ──▶ [Drop IN Box]',
      physicsExplanation:
        'Your cat trots to the coral ball, picks it up in her paws, clears the box rim, and drops it cleanly inside.',
      coachMessage:
        params.customCoachMessage ??
        'Awesome teamwork! Notice how "put ... IN the box" sends the ball inside all four walls.',
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 2. Run / move through the Mint Tunnel (Park / Grand Open World)
  if (
    targetId === 'tunnel' &&
    (preposition === 'through' || verb === 'run' || verb === 'walk')
  ) {
    const tunnel = getScopedProp('tunnel');
    const entryX = tunnel.center.x - 2.1;
    const exitX = tunnel.center.x + 2.1;
    const z = tunnel.center.z;
    const hsId = locationId === 'grand-world' ? 'hs-grand-tunnel' : 'hs-park-tunnel';
    const matchedHotspot = ALL_TOWN_HOTSPOTS.find((h) => h.id === hsId);
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: 'Run through the mint tunnel.',
      verb: verb === 'walk' ? 'walk' : 'run',
      preposition: 'through',
      targetId: 'tunnel',
      landmarkId: locationId,
      motionKind: 'tunnelPass',
      waypoints: [
        { x: catPos.x, y: 0, z: catPos.z },
        { x: entryX, y: 0, z },
        { x: tunnel.center.x, y: 0, z },
        { x: exitX, y: 0, z },
      ],
      endYaw: Math.PI / 2,
      arcHeight: 0,
      durationSec: 2.1,
      vectorFormula: '[Tunnel Entry] ──(THROUGH)──▶ [Tunnel Exit]',
      physicsExplanation:
        'Passing THROUGH enters the arched tube cleanly and exits out the far side.',
      coachMessage:
        params.customCoachMessage ??
        'Smooth sprint! "Through" traces a complete entry-to-exit line inside the hollow tunnel.',
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 3. Walk through Roman Stone Arch / between columns (Roman Ruins / Grand Open World)
  if (targetId === 'arch' || targetId === 'column') {
    const arch = getScopedProp('arch');
    const column = getScopedProp('column');
    const hsId = locationId === 'grand-world' ? 'hs-grand-arch' : 'hs-ruins-arch';
    const matchedHotspot = ALL_TOWN_HOTSPOTS.find((h) => h.id === hsId);
    const isBetween = preposition === 'between' || targetId === 'column';
    const betweenMidX = locationId === 'grand-world' ? column.center.x + 3.0 : 0;
    const betweenZ = column.center.z;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: isBetween
        ? 'Stand between the marble columns and arch.'
        : 'Walk through the ancient stone arch.',
      verb: isBetween ? 'stand' : 'walk',
      preposition: isBetween ? 'between' : 'through',
      targetId: 'arch',
      landmarkId: locationId,
      motionKind: 'tunnelPass',
      waypoints: isBetween
        ? [
            { x: catPos.x, y: 0, z: catPos.z },
            { x: betweenMidX - 1.1, y: 0, z: betweenZ },
            { x: betweenMidX, y: 0, z: betweenZ - 0.15 },
          ]
        : [
            { x: catPos.x, y: 0, z: catPos.z },
            { x: arch.center.x, y: 0, z: arch.center.z + 2.0 },
            { x: arch.center.x, y: 0, z: arch.center.z },
            { x: arch.center.x, y: 0, z: arch.center.z - 2.1 },
          ],
      endYaw: Math.PI,
      arcHeight: 0,
      durationSec: 2.0,
      vectorFormula: isBetween
        ? '[Left Column] ◀── [Cat BETWEEN] ──▶ [Right Column]'
        : '[Courtyard] ──(THROUGH Archway)──▶ [North Terrace]',
      physicsExplanation: isBetween
        ? 'Positions the cat cleanly inside the balanced span between two marble pillars.'
        : 'Walks straight underneath the stone keystone from the front courtyard to the north terrace.',
      coachMessage:
        params.customCoachMessage ??
        'Imperator paws! "Through the arch" passes cleanly inside the stone span.',
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 4. Walk across the Zebra Crosswalk (Bus Stop / Grand Open World)
  if (targetId === 'crosswalk' || preposition === 'across') {
    const cw = getScopedProp('crosswalk');
    const matchedHotspot =
      locationId === 'bus-stop'
        ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-bus-crosswalk')
        : undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: 'Walk across the painted crosswalk.',
      verb: verb === 'run' ? 'run' : 'walk',
      preposition: 'across',
      targetId: 'crosswalk',
      landmarkId: locationId,
      motionKind: verb === 'run' ? 'run' : 'walk',
      waypoints: [
        { x: catPos.x, y: 0, z: catPos.z },
        { x: cw.center.x - 2.5, y: 0, z: cw.center.z },
        { x: cw.center.x + 2.6, y: 0, z: cw.center.z },
      ],
      endYaw: Math.PI / 2,
      arcHeight: 0,
      durationSec: 2.1,
      vectorFormula: '[West Curb] ──(ACROSS Stripes)──▶ [East Curb]',
      physicsExplanation:
        'Crosses laterally over the illuminated white stripes from one sidewalk edge to the opposite curb.',
      coachMessage:
        params.customCoachMessage ??
        'Safe crossing! "Walk ACROSS the crosswalk" moves directly from one curb to the other.',
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 5. Walk around Fountain or Observatory Dome
  if (preposition === 'around' && (targetId === 'fountain' || targetId === 'dome')) {
    const radius = targetId === 'fountain' ? 2.45 : 2.35;
    const c = prop.center;
    const orbitWaypoints: TownTrajectoryPoint[] = [
      { x: catPos.x, y: 0, z: catPos.z },
      { x: c.x, y: 0, z: c.z + radius },
      { x: c.x + radius, y: 0, z: c.z },
      { x: c.x, y: 0, z: c.z - radius },
      { x: c.x - radius, y: 0, z: c.z },
      { x: c.x - 1.65, y: 0, z: c.z + 1.65 },
    ];
    const hsId =
      targetId === 'fountain'
        ? locationId === 'grand-world'
          ? 'hs-grand-fountain'
          : 'hs-plaza-around'
        : 'hs-obs-dome';
    const matchedHotspot = ALL_TOWN_HOTSPOTS.find((h) => h.id === hsId);
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `Walk around the ${prop.label.toLowerCase()}.`,
      verb: verb === 'run' ? 'run' : 'walk',
      preposition: 'around',
      targetId,
      landmarkId: locationId,
      motionKind: verb === 'run' ? 'run' : 'walk',
      waypoints: orbitWaypoints,
      endYaw: Math.PI * 0.25,
      arcHeight: 0,
      durationSec: 2.6,
      vectorFormula: `[Start] ──(ORBIT AROUND ${prop.label})──▶ [Full Loop]`,
      physicsExplanation: `Follows a curved perimeter orbit maintaining steady clearance outside the ${prop.label.toLowerCase()}.`,
      coachMessage:
        params.customCoachMessage ??
        `Lovely loop! "Walk AROUND" traces a curved path around the outside without clipping.`,
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 6. Slide down / Climb up the Post Office Ramp
  if (targetId === 'ramp' || (!targetId && (verb === 'slide' || verb === 'climb'))) {
    const ramp = getScopedProp('ramp');
    const isClimb = verb === 'climb' || preposition === 'up';
    const highPos = { x: ramp.center.x - 1.25, y: 0.95, z: ramp.center.z };
    const lowPos = { x: ramp.center.x + 1.45, y: 0, z: ramp.center.z };
    const matchedHotspot =
      locationId === 'grand-world'
        ? isClimb
          ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-ramp')
          : undefined
        : ALL_TOWN_HOTSPOTS.find((h) => h.id === (isClimb ? 'hs-post-climb' : 'hs-post-ramp'));
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: isClimb
        ? 'Climb up the delivery ramp.'
        : 'Slide down the delivery ramp.',
      verb: isClimb ? 'climb' : 'slide',
      preposition: isClimb ? 'up' : 'down',
      targetId: 'ramp',
      landmarkId: locationId,
      motionKind: isClimb ? 'climbUp' : 'slideDown',
      waypoints: isClimb
        ? [
            { x: catPos.x, y: 0, z: catPos.z },
            lowPos,
            { x: ramp.center.x, y: 0.48, z: ramp.center.z },
            highPos,
          ]
        : [
            { x: catPos.x, y: 0, z: catPos.z },
            { x: highPos.x - 0.35, y: 0, z: ramp.center.z + 0.95 },
            highPos,
            { x: ramp.center.x, y: 0.48, z: ramp.center.z },
            lowPos,
          ],
      endYaw: isClimb ? -Math.PI / 2 : Math.PI / 2,
      arcHeight: 0,
      durationSec: 2.0,
      vectorFormula: isClimb
        ? '[Ground y=0] ──(CLIMB UP)──▶ [Crate Deck y=0.95]'
        : '[Crate Deck y=0.95] ──(SLIDE DOWN)──▶ [Courtyard y=0]',
      physicsExplanation: isClimb
        ? 'Positive slope motion climbs from ground level onto the crate platform.'
        : 'Gravity-assisted glide slides down the mint incline from y = 0.95 to y = 0.',
      coachMessage:
        params.customCoachMessage ??
        (isClimb
          ? 'Nice climb! "Climb UP" gains vertical height along the incline.'
          : 'Wheee! "Slide DOWN" lowers height smoothly from the top crate to the ground.'),
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 7. Stand under Café Umbrella or Bus Stop Canopy
  if (preposition === 'under' && (targetId === 'umbrella' || targetId === 'bus-stop')) {
    const underPos =
      targetId === 'umbrella'
        ? { x: prop.center.x - 0.55, y: 0, z: prop.center.z + 0.45 }
        : { x: prop.center.x - 0.45, y: 0, z: prop.center.z + 0.25 };
    const matchedHotspot =
      targetId === 'bus-stop'
        ? TOWN_HOTSPOTS.find((h) => h.id === 'hs-bus-stop')
        : undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `Stand under the ${prop.label.toLowerCase()}.`,
      verb: verb === 'wait' ? 'wait' : 'stand',
      preposition: 'under',
      targetId,
      landmarkId: locationId,
      motionKind: 'sitPose',
      waypoints: [{ x: catPos.x, y: 0, z: catPos.z }, underPos],
      endYaw: 0.25,
      arcHeight: 0,
      durationSec: 1.5,
      vectorFormula: `[Approach] ──▶ [Sheltered UNDER ${prop.label}]`,
      physicsExplanation: `Moves beneath the overhead canopy plane of the ${prop.label.toLowerCase()}.`,
      coachMessage:
        params.customCoachMessage ??
        `Cozy shelter! "Under" positions your cat directly beneath the overhead roof.`,
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 8. Hide behind the sofa (or any prop with behindOffset)
  if (
    verb === 'hide' ||
    preposition === 'behind' ||
    (targetId === 'sofa' && verb !== 'sit' && preposition !== 'on' && preposition !== 'onto')
  ) {
    const behind = prop.behindOffset ?? { x: 0, y: 0, z: -1.25 };
    const endPos = {
      x: prop.center.x + behind.x,
      y: 0,
      z: prop.center.z + behind.z,
    };
    const matchedHotspot =
      targetId === 'sofa'
        ? ALL_TOWN_HOTSPOTS.find(
            (h) => h.id === (locationId === 'grand-world' ? 'hs-grand-cafe' : 'hs-cafe-sofa')
          )
        : undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `Hide behind the ${prop.label.toLowerCase()}.`,
      verb: 'hide',
      preposition: 'behind',
      targetId,
      landmarkId: locationId,
      motionKind: 'hideBehind',
      waypoints: [
        { x: catPos.x, y: 0, z: catPos.z },
        {
          x: prop.center.x + prop.approachOffset.x,
          y: 0,
          z: prop.center.z + prop.approachOffset.z,
        },
        endPos,
      ],
      endYaw: 0.12,
      arcHeight: 0,
      durationSec: 1.9,
      vectorFormula: `[Viewer] ──▶ [${prop.label} Blocker] ──▶ [Cat BEHIND]`,
      physicsExplanation: `Your cat tucks behind the ${prop.label.toLowerCase()} so the prop blocks direct front sightlines.`,
      coachMessage:
        params.customCoachMessage ??
        `Sneaky! "Hide BEHIND the ${prop.label.toLowerCase()}" uses the furniture as an occlusion shield.`,
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 9. Jump over obstacle (bench, box, crate, sofa, urn)
  if (verb === 'jump' && (preposition === 'over' || targetId === 'bench')) {
    const startSide = {
      x: prop.center.x,
      y: 0,
      z: prop.center.z + prop.halfExtents.hz + 0.85,
    };
    const farSide = {
      x: prop.center.x,
      y: 0,
      z: prop.center.z - prop.halfExtents.hz - 0.85,
    };
    const matchedHotspot =
      targetId === 'bench'
        ? ALL_TOWN_HOTSPOTS.find(
            (h) => h.id === (locationId === 'grand-world' ? 'hs-grand-park-bench' : 'hs-park-bench')
          )
        : undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `Jump over the ${prop.label.toLowerCase()}.`,
      verb: 'jump',
      preposition: 'over',
      targetId,
      landmarkId: locationId,
      motionKind: 'jumpArc',
      waypoints: [{ x: catPos.x, y: 0, z: catPos.z }, startSide, farSide],
      endYaw: Math.PI,
      arcHeight: Math.max(1.28, prop.halfExtents.hy + 0.55),
      durationSec: 1.95,
      vectorFormula: `[Near Side] ──(ARC OVER y > ${(prop.halfExtents.hy + 0.3).toFixed(1)})──▶ [Far Side]`,
      physicsExplanation: `Parabolic jump arc rises above the ${prop.label.toLowerCase()} and lands cleanly on the far side.`,
      coachMessage:
        params.customCoachMessage ??
        `Clean clearance! "Jump OVER" arcs high above the ${prop.label.toLowerCase()} without resting on top.`,
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 10. Jump into / inside box (Park)
  if (
    targetId === 'box' &&
    (preposition === 'in' || preposition === 'inside' || preposition === 'into' || verb === 'jump' || verb === 'sit')
  ) {
    const startEdge = {
      x: prop.center.x - 1.35,
      y: 0,
      z: prop.center.z + 0.2,
    };
    const insidePos = {
      x: prop.center.x,
      y: prop.topSurfaceY,
      z: prop.center.z,
    };
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: 'Jump into the mint box.',
      verb: 'jump',
      preposition: 'into',
      targetId: 'box',
      landmarkId: locationId,
      motionKind: 'jumpOnto',
      waypoints: [{ x: catPos.x, y: 0, z: catPos.z }, startEdge, insidePos],
      endYaw: 0.15,
      arcHeight: 1.1,
      durationSec: 1.8,
      vectorFormula: '[Outside] ──(ARC INTO Rim)──▶ [Box Interior]',
      physicsExplanation: 'Clears the cardboard wall rim and lands inside all four walls.',
      coachMessage:
        params.customCoachMessage ??
        'Purrfect landing! Notice how "INTO" captures crossing from outside to inside the box.',
      suggestedChips: locSpec.suggestedCommands,
    };
  }

  // 11. Jump / sit onto or on top of surface (table, plinth, crate, bench, sofa, parapet)
  if (
    (preposition === 'on' || preposition === 'onto' || preposition === 'on top of' || targetId === 'plinth') &&
    prop.topSurfaceY > 0
  ) {
    const edgeStart = {
      x: prop.center.x + prop.approachOffset.x,
      y: 0,
      z: prop.center.z + prop.approachOffset.z,
    };
    const topPos = {
      x: prop.center.x + (targetId === 'cafe-table' ? -0.32 : 0),
      y: prop.topSurfaceY,
      z: prop.center.z,
    };
    const matchedHotspot =
      targetId === 'cafe-table'
        ? TOWN_HOTSPOTS.find((h) => h.id === 'hs-cafe-table')
        : targetId === 'plinth'
          ? TOWN_HOTSPOTS.find((h) => h.id === 'hs-ruins-plinth')
          : undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `${verb === 'sit' ? 'Sit on' : 'Jump onto'} the ${prop.label.toLowerCase()}.`,
      verb: verb === 'sit' ? 'sit' : 'jump',
      preposition: verb === 'sit' ? 'on' : 'onto',
      targetId,
      landmarkId: locationId,
      motionKind: 'jumpOnto',
      waypoints: [{ x: catPos.x, y: 0, z: catPos.z }, edgeStart, topPos],
      endYaw: 0.25,
      arcHeight: prop.topSurfaceY + 0.55,
      durationSec: 1.85,
      vectorFormula: `[Floor] ──(LIFT ONTO)──▶ [${prop.label} Top y=${prop.topSurfaceY.toFixed(2)}]`,
      physicsExplanation: `Arcs up to make direct surface contact on top of the ${prop.label.toLowerCase()}.`,
      coachMessage:
        params.customCoachMessage ??
        `Great contact! "Onto" describes lifting up to rest ON the top surface.`,
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matchedHotspot?.id,
      completedChallengeId: matchedHotspot?.id,
    };
  }

  // 12. Wave / Sleep
  if (verb === 'wave') {
    const matched = params.activeChallengeHotspotId ?? undefined;
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `Wave cheerfully at the ${prop.label.toLowerCase()}.`,
      verb: 'wave',
      preposition: 'at',
      targetId,
      landmarkId: locationId,
      motionKind: 'waveMeow',
      waypoints: [
        { x: catPos.x, y: 0, z: catPos.z },
        {
          x: prop.center.x + prop.approachOffset.x,
          y: 0,
          z: prop.center.z + prop.approachOffset.z,
        },
      ],
      endYaw: 0,
      arcHeight: 0,
      durationSec: 1.4,
      vectorFormula: `[Approach ${prop.label}] ──▶ [Friendly Paw Wave]`,
      physicsExplanation: 'Trots to the landmark edge and waves a greeting paw.',
      coachMessage:
        params.customCoachMessage ??
        'Meow! Your cat trots over and waves cheerfully.',
      suggestedChips: locSpec.suggestedCommands,
      matchedHotspotId: matched,
    };
  }

  if (verb === 'sleep') {
    return {
      recognized: true,
      source,
      rawInput,
      normalizedSentence: `Rest calmly beside the ${prop.label.toLowerCase()}.`,
      verb: 'sleep',
      preposition: preposition ?? 'beside',
      targetId,
      landmarkId: locationId,
      motionKind: 'sleepNap',
      waypoints: [
        { x: catPos.x, y: 0, z: catPos.z },
        {
          x: prop.center.x + prop.approachOffset.x,
          y: 0,
          z: prop.center.z + prop.approachOffset.z,
        },
      ],
      endYaw: 0.2,
      arcHeight: 0,
      durationSec: 1.5,
      vectorFormula: `[Walk] ──▶ [Low-Energy Rest at ${prop.label}]`,
      physicsExplanation: 'Lowers posture and rests quietly beside the target.',
      coachMessage:
        params.customCoachMessage ??
        'Cozy catnap! Notice the low-energy posture dropping smoothly into calm rest.',
      suggestedChips: locSpec.suggestedCommands,
    };
  }

  // 13. Standard Walk / Run / Sit / Wait / Stand at/beside/near/next to prop (terrain-height aware)
  const arrX = prop.center.x + prop.approachOffset.x;
  const arrZ = prop.center.z + prop.approachOffset.z;
  const arrY =
    locationId === 'grand-world'
      ? prop.approachOffset.y !== 0
        ? prop.approachOffset.y
        : getGrandWorldTerrainHeight(arrX, arrZ)
      : prop.approachOffset.y;
  const arrival = {
    x: arrX,
    y: arrY,
    z: arrZ,
  };
  const facing = Math.atan2(prop.center.x - arrival.x, prop.center.z - arrival.z);
  const prepLabel: TownPreposition =
    preposition ??
    (verb === 'wait' && targetId === 'bus-stop'
      ? 'at'
      : targetId === 'telescope'
        ? 'near'
        : verb === 'sit'
          ? 'next to'
          : 'to');

  const isAnchorPose = verb === 'sit' || verb === 'wait' || verb === 'stand';
  const matchedHotspot =
    targetId === 'fountain' && (verb === 'sit' || preposition === 'next to' || preposition === 'beside')
      ? TOWN_HOTSPOTS.find((h) => h.id === 'hs-fountain-sit')
      : targetId === 'cafe-counter' && locationId === 'grand-world'
        ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-cafe-order')
        : targetId === 'lighthouse' && locationId === 'grand-world'
          ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-lighthouse')
          : targetId === 'beach' && locationId === 'grand-world'
            ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-beach')
            : targetId === 'campfire' && locationId === 'grand-world'
              ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-campfire')
              : targetId === 'overlook' && locationId === 'grand-world'
                ? ALL_TOWN_HOTSPOTS.find((h) => h.id === 'hs-grand-overlook')
                : targetId === 'bus-stop' && (verb === 'wait' || verb === 'stand' || preposition === 'at' || preposition === 'under')
                  ? TOWN_HOTSPOTS.find((h) => h.id === 'hs-bus-stop')
                  : targetId === 'telescope'
                    ? TOWN_HOTSPOTS.find((h) => h.id === 'hs-obs-telescope')
                    : undefined;

  return {
    recognized: true,
    source,
    rawInput,
    normalizedSentence: `${verb[0].toUpperCase() + verb.slice(1)} ${prepLabel} the ${prop.label.toLowerCase()}.`,
    verb,
    preposition: prepLabel,
    targetId,
    landmarkId: locationId,
    motionKind: isAnchorPose ? 'sitPose' : verb === 'run' ? 'run' : 'walk',
    waypoints: [{ x: catPos.x, y: catPos.y, z: catPos.z }, arrival],
    endYaw: facing,
    arcHeight: 0,
    durationSec: verb === 'run' ? 1.25 : 1.65,
    vectorFormula: `[Current Spot] ──(${verb.toUpperCase()} ${prepLabel.toUpperCase()})──▶ [${prop.label}]`,
    physicsExplanation: isAnchorPose
      ? `Moves calmly and anchors ${prepLabel} the ${prop.label.toLowerCase()} with steady posture.`
      : `Steers smoothly toward the ${prop.label.toLowerCase()}.`,
    coachMessage:
      params.customCoachMessage ??
      `Spot on! "${verb} ${prepLabel} the ${prop.label.toLowerCase()}" gives both an action vector and a clear destination.`,
    suggestedChips: locSpec.suggestedCommands,
    matchedHotspotId: matchedHotspot?.id,
    completedChallengeId: matchedHotspot?.id,
  };
}

export function parseCatTownCommand(
  rawInput: string,
  context: {
    catPos: Vec3Town;
    locationId?: TownLocationId;
    activeChallengeHotspotId?: string | null;
    activeIslandId?: ArchipelagoIslandId;
  }
): ParsedCatTownCommand {
  const cleaned = cleanInputText(rawInput);
  const activeLoc =
    context.locationId ?? findNearestLandmark(context.catPos).landmark.id;
  const locSpec = getLocationSpec(activeLoc);

  if (!cleaned) {
    return {
      recognized: false,
      source: 'local',
      rawInput,
      normalizedSentence: '',
      verb: 'walk',
      preposition: null,
      targetId: locSpec.props[0]?.id ?? 'fountain',
      landmarkId: activeLoc,
      motionKind: 'walk',
      waypoints: [{ x: context.catPos.x, y: 0, z: context.catPos.z }],
      endYaw: 0,
      arcHeight: 0,
      durationSec: 0,
      vectorFormula: '[Verb] + [Preposition] + [Object]',
      physicsExplanation: 'Type an action verb plus a preposition and prop in this location.',
      coachMessage: `Try telling your cat what to do here! For example: "${locSpec.suggestedCommands[0]}".`,
      coachCorrection: 'Include an action verb and a nearby object.',
      suggestedChips: locSpec.suggestedCommands,
    };
  }

  // Two-way boat travel commands between Lighthouse Port (mainland) and archipelago islands
  const currentIslandId: ArchipelagoIslandId = context.activeIslandId ?? 'lighthouse-port';
  const boatIntent = resolveBoatDestinationFromText(cleaned, currentIslandId);
  if (boatIntent) {
    const destId = boatIntent.destinationId;
    const isReturn = boatIntent.action === 'return' || destId === 'lighthouse-port';
    const fromSpec = getArchipelagoIslandSpec(currentIslandId);
    const toSpec = getArchipelagoIslandSpec(destId);
    const trajectory = createArchipelagoBoatTrajectory(currentIslandId, destId);
    const boatWaypoints: TownTrajectoryPoint[] = [
      { ...trajectory.startPos },
      { ...trajectory.controlPos },
      { ...trajectory.endPos },
      { ...trajectory.toSpawnPos },
    ];
    const endYaw = Math.atan2(
      trajectory.toSpawnPos.x - trajectory.endPos.x,
      trajectory.toSpawnPos.z - trajectory.endPos.z
    );
    const motionKind: TownMotionKind = isReturn ? 'boatReturn' : 'boatSail';
    const labelVerb = isReturn ? 'BOAT RETURN' : 'BOAT SAIL';
    return {
      recognized: true,
      source: 'local',
      rawInput,
      normalizedSentence: isReturn
        ? `Sail back to ${toSpec.name}`
        : `Sail to ${toSpec.name}`,
      verb: 'sail',
      preposition: 'to',
      targetId: isReturn ? 'harbor-dock' : 'lighthouse',
      landmarkId: activeLoc,
      motionKind,
      waypoints: boatWaypoints,
      endYaw,
      arcHeight: 0,
      durationSec: trajectory.totalSec,
      vectorFormula: `[${fromSpec.name}] ══(${labelVerb})══▶ [${toSpec.name}]`,
      physicsExplanation: isReturn
        ? `Follows a collision-free water curve back to the ${toSpec.name} mainland dock (y >= 0.04m).`
        : `Follows a collision-free water curve across open sea to ${toSpec.name} (y >= 0.04m).`,
      coachMessage: isReturn
        ? `All aboard! Sailing back to ${toSpec.name} on the mainland.`
        : `All aboard! Sailing across the sea to ${toSpec.name} (${toSpec.tierLabel}).`,
      suggestedChips: isReturn
        ? ['Sail to Lantern Cove', 'Walk to the lighthouse']
        : ['Return by boat', 'Sail back to mainland'],
      boatDestinationId: destId,
      boatReturnToHarbor: isReturn,
    };
  }

  const { verb } = detectVerb(cleaned);
  const preposition = detectPreposition(cleaned);
  const { targetId, explicit: hasExplicitTarget } = detectTarget(cleaned, activeLoc);

  if (!verb && hasExplicitTarget) {
    const isTunnelOrArch = targetId === 'tunnel' || targetId === 'arch';
    return buildPlanFromStructured({
      rawInput,
      source: 'local',
      verb: targetId === 'tunnel' ? 'run' : 'walk',
      preposition: isTunnelOrArch ? 'through' : targetId === 'crosswalk' ? 'across' : 'to',
      targetId,
      catPos: context.catPos,
      locationId: activeLoc,
      activeChallengeHotspotId: context.activeChallengeHotspotId,
      customCoachMessage: `Heading to ${TOWN_PROPS[targetId].label}! Pro tip: add a full verb + preposition like "${locSpec.suggestedCommands[0]}" for full points.`,
    });
  }

  if (verb && !hasExplicitTarget) {
    if (verb === 'put') {
      return buildPlanFromStructured({
        rawInput,
        source: 'local',
        verb: 'put',
        preposition: 'in',
        targetId: 'box',
        objectItem: 'ball',
        catPos: context.catPos,
        locationId: activeLoc,
        activeChallengeHotspotId: context.activeChallengeHotspotId,
        customCoachMessage:
          'I matched the Park ball & box! Try the full phrase: "Put the ball in the box".',
      });
    }

    if (verb === 'jump' || verb === 'slide' || verb === 'hide' || verb === 'wave' || verb === 'sleep') {
      const smartTarget: TownTargetId =
        verb === 'slide'
          ? 'ramp'
          : verb === 'hide'
            ? 'sofa'
            : verb === 'jump' && activeLoc === 'plaza'
              ? 'bench'
              : locSpec.props[0]?.id ?? 'fountain';
      const smartPrep: TownPreposition =
        verb === 'slide'
          ? 'down'
          : verb === 'hide'
            ? 'behind'
            : verb === 'jump'
              ? 'over'
              : 'beside';
      return buildPlanFromStructured({
        rawInput,
        source: 'local',
        verb,
        preposition: preposition ?? smartPrep,
        targetId: smartTarget,
        catPos: context.catPos,
        locationId: activeLoc,
        activeChallengeHotspotId: context.activeChallengeHotspotId,
        customCoachMessage: `Good action verb "${verb}"! Try naming the prop too, like "${verb} ${smartPrep} the ${TOWN_PROPS[smartTarget].label.toLowerCase()}".`,
      });
    }

    return {
      recognized: false,
      source: 'local',
      rawInput,
      normalizedSentence: rawInput.trim(),
      verb,
      preposition,
      targetId: locSpec.props[0]?.id ?? 'fountain',
      landmarkId: activeLoc,
      motionKind: 'walk',
      waypoints: [{ x: context.catPos.x, y: 0, z: context.catPos.z }],
      endYaw: 0,
      arcHeight: 0,
      durationSec: 0,
      vectorFormula: `[${verb.toUpperCase()}] + [PREPOSITION] + [TARGET PROP]`,
      physicsExplanation:
        'A clear English movement command needs both a direction preposition and a target object.',
      coachMessage: `I heard "${verb}", but where should your cat go? Try: "${locSpec.suggestedCommands[0]}".`,
      coachCorrection: `Try: "${locSpec.suggestedCommands[0]}"`,
      suggestedChips: locSpec.suggestedCommands,
    };
  }

  if (!verb && !hasExplicitTarget) {
    return {
      recognized: false,
      source: 'local',
      rawInput,
      normalizedSentence: rawInput.trim(),
      verb: 'walk',
      preposition: null,
      targetId: locSpec.props[0]?.id ?? 'fountain',
      landmarkId: activeLoc,
      motionKind: 'walk',
      waypoints: [{ x: context.catPos.x, y: 0, z: context.catPos.z }],
      endYaw: 0,
      arcHeight: 0,
      durationSec: 0,
      vectorFormula: '[Verb] + [Preposition] + [Object]',
      physicsExplanation: 'Unknown town action or place.',
      coachMessage: `Hmm, I’m not sure how to act out "${rawInput.trim()}" yet! Try: "${locSpec.suggestedCommands[0]}".`,
      coachCorrection: 'Use verbs like walk, run, jump, hide, sit, climb, slide, wait, or stand.',
      suggestedChips: locSpec.suggestedCommands,
    };
  }

  const resolvedVerb = verb ?? 'walk';
  const resolvedTarget = targetId;
  let gentleCoach: string | undefined;
  if (!preposition && resolvedVerb !== 'wave' && resolvedVerb !== 'sleep') {
    const idealPrep =
      resolvedVerb === 'jump'
        ? 'over'
        : resolvedVerb === 'hide'
          ? 'behind'
          : resolvedVerb === 'slide'
            ? 'down'
            : resolvedVerb === 'sit'
              ? 'next to'
              : 'to';
    gentleCoach = `Your cat got the idea! To sound even more natural, add "${idealPrep}": "${resolvedVerb} ${idealPrep} the ${TOWN_PROPS[resolvedTarget].label.toLowerCase()}".`;
  }

  return buildPlanFromStructured({
    rawInput,
    source: 'local',
    verb: resolvedVerb,
    preposition,
    targetId: resolvedTarget,
    catPos: context.catPos,
    locationId: activeLoc,
    activeChallengeHotspotId: context.activeChallengeHotspotId,
    customCoachMessage: gentleCoach,
  });
}

export function buildStructuredGeminiCommand(params: {
  rawInput: string;
  verb: TownVerb;
  preposition: TownPreposition | null;
  targetId: TownTargetId;
  objectItem?: 'ball';
  coachMessage?: string;
  catPos: Vec3Town;
  activeChallengeHotspotId?: string | null;
}): ParsedCatTownCommand {
  return buildPlanFromStructured({
    ...params,
    source: 'gemini',
    customCoachMessage: params.coachMessage,
  });
}

export function getContextualCoachPrompt(
  catPos: Vec3Town,
  completedIds: string[] = [],
  locationId?: TownLocationId
): {
  landmarkName: string;
  prompt: string;
  targetHotspot: TownHotspot;
  quickChips: string[];
} {
  const loc = locationId
    ? getLocationSpec(locationId)
    : findNearestLandmark(catPos).landmark;
  const localHotspots = loc.hotspots;
  const unfinishedLocal = localHotspots.find((h) => !completedIds.includes(h.id));
  const unfinishedGlobal = TOWN_HOTSPOTS.find((h) => !completedIds.includes(h.id));
  const targetHotspot =
    unfinishedLocal ?? localHotspots[0] ?? unfinishedGlobal ?? TOWN_HOTSPOTS[0];

  return {
    landmarkName: loc.title,
    prompt: `${loc.shortName}: Try "${targetHotspot.tryCommand}" (+${targetHotspot.coinReward} coins)!`,
    targetHotspot,
    quickChips: loc.suggestedCommands,
  };
}
