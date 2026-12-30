import {VerifiedAdminBadge} from './RoomModerationPanel';
import React from 'react';
import {
  Anchor,
  Award,
  Backpack,
  BookOpen,
  Cat,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Copy,
  Flag,
  Gauge,
  Gem,
  Hand,
  HelpCircle,
  Star,
  LogOut,
  MapPin,
  MessageSquare,
  Music,
  Navigation,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  GRAND_WORLD_DISTRICTS,
  GrandWorldDistrictSpec,
  TownHotspot,
  TownLocationSpec,
  Vec3Town,
  getGrandWorldDistrictAt,
} from '../engine/catTownWorld';
import {
  GRAND_WORLD_QUESTS,
  GrandWorldQuestProgressState,
  type CityQuestEvalInput,
} from '../engine/grandWorldQuests';
import {
  MEOWLAND_ITEMS,
  MEOWLAND_PLACEABLES,
  getPlaceableSpec,
  type MeowlandItemId,
  type MeowlandLocalInventoryState,
  type MeowlandPlaceableId,
} from '../engine/meowlandInventoryEngine';
import {
  MEOWLAND_SCAVENGER_TRINKETS,
  getCompassBearingHint,
  getScavengerTrinketById,
  type MeowlandScavengerState,
} from '../engine/meowlandScavengerEngine';
import {
  ARCHIPELAGO_TOTAL_BEACONS,
  getArchipelagoIslandSpec,
  type ArchipelagoIslandDistrictSpec,
  type ArchipelagoIslandId,
} from '../engine/meowlandArchipelagoEngine';
import {
  DAILY_PATROL_COINS,
  DAILY_PATROL_XP,
  MEOWLAND_SANCTUARY_TRIALS,
  type MeowlandTrialId,
} from '../engine/meowlandTrialsEngine';
import { useI18n } from '../context/I18nContext';
import { SlowMoPlaybackRate, formatPlaybackRateLabel } from '../engine/slowMoPhysicsEngine';
import type { VoiceChallengePrompt } from '../engine/voiceCommandParser';
import type {
  MultiplayerActivityState,
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  PlacedWorldProp,
} from '../types/multiplayer';
import { InteractiveText } from './InteractiveText';
import { MeowlandMinimap } from './MeowlandMinimap';

export type MeowlandToolSheet =
  | 'districts'
  | 'bag'
  | 'quests'
  | 'friends'
  | 'hotspots'
  | 'coach';

export interface MeowlandChatMessageItem {
  id: string;
  role: 'user' | 'coach';
  text: string;
  formula?: string;
  source?: 'local' | 'gemini';
  rewardCoins?: number;
}

interface MeowlandWorldDrawersProps {
  activeSheet: MeowlandToolSheet;
  onClose: () => void;
  inModal?: boolean;
  isGrandWorld: boolean;
  activeLocationSpec: TownLocationSpec;
  catPos: Vec3Town;
  playerYaw: number;
  currentDistrict: GrandWorldDistrictSpec | null;
  completedIds: string[];
  showRussian: boolean;
  geminiEnabled: boolean;
  playbackRate: SlowMoPlaybackRate;
  onCyclePlaybackRate: () => void;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenOutfitShop: () => void;
  onStartLessonById?: (lessonId: string) => void;
  // Districts & Minimap + Archipelago
  onJumpToDistrict: (district: GrandWorldDistrictSpec) => void;
  onJumpToIslandDistrict?: (district: ArchipelagoIslandDistrictSpec) => void;
  activeIslandId?: ArchipelagoIslandId;
  litBeaconIslandIds?: ArchipelagoIslandId[];
  onOpenArchipelagoModal?: (islandId?: ArchipelagoIslandId) => void;
  // Bag & Props
  inventoryState: MeowlandLocalInventoryState;
  signCustomText: string;
  onChangeSignText: (val: string) => void;
  propFeedback: string | null;
  onDismissPropFeedback: () => void;
  onEquipItem: (itemId: MeowlandItemId) => void;
  onBuyItem: (itemId: MeowlandItemId) => void;
  onBuyPlaceable: (propId: MeowlandPlaceableId) => void;
  onPlaceSelectedProp: () => void;
  // Quests
  effectiveCityQuests: GrandWorldQuestProgressState;
  completedQuestsCount: number;
  questCefrFilter: 'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  onChangeQuestCefrFilter: (lvl: 'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2') => void;
  quickCheckFeedback: Record<string, 'correct' | 'wrong'>;
  onQuickCheckAnswer: (checkId: string, correct: boolean, answerText: string) => void;
  onAdvanceCityQuests: (input: CityQuestEvalInput) => void;
  // Sanctuary Trials & Daily Patrol
  completedTrialIds?: string[];
  trialBestStars?: Record<string, number>;
  dailyPatrolCompletedToday?: boolean;
  dailyPatrolCount?: number;
  onOpenTrial?: (trialId: MeowlandTrialId) => void;
  onClaimDailyPatrol?: () => void;
  // Multiplayer / Friends
  mp: {
    connectionState: string;
    activeRoomId: string | null;
    roomCodeInput: string;
    setRoomCodeInput: (v: string) => void;
    roomError: string | null;
    selfPlayerId: string;
    remotePlayers: MultiplayerPlayerState[];
    placedProps: PlacedWorldProp[];
    activeGatherSpot: MultiplayerGatherSpot | null;
    gatherArrived: boolean;
    activeMiniGame: MultiplayerActivityState | null;
    demoBuddyActive: boolean;
    setDemoBuddyActive: (fn: (prev: boolean) => boolean) => void;
    chatMessages: Array<{ id: string; nickname: string; text: string; kind: string }>;
    createFriendRoom: () => void;
    joinFriendRoom: () => void;
    leaveFriendRoom: () => void;
    startGatherChallenge: () => void;
    startMiniGame: (
      mode: 'spatial-gather' | 'quiz-relay' | 'clue-tag' | 'scavenger-hunt'
    ) => void;
    stopMiniGame: () => void;
    sendEmote: (emote: 'wave' | 'dance' | 'meow') => void;
    sendChat: (text: string) => void;
    removeWorldProp: (propId: string) => void;
  };
  scavengerState: MeowlandScavengerState;
  onSelectHintTrinket: (trinketId: string) => void;
  copiedRoomCode: boolean;
  onCopyInviteCode: () => void;
  onJumpToFriend: (pos: Vec3Town, name: string) => void;
  friendChatInput: string;
  onChangeFriendChatInput: (v: string) => void;
  onSwitchToQuests: () => void;
  kidsSafeMode?: boolean;
  kidsSafeBadge?: string;
  kidsSafeNotice?: string;
  // Hotspots & Voice Challenge
  activeHotspot: TownHotspot | null;
  onSelectHotspot: (hs: TownHotspot) => void;
  onRunCommand: (rawText: string) => Promise<void> | void;
  voiceLevel: string;
  activeVoiceChallenge: VoiceChallengePrompt | null;
  showVoiceHints: boolean;
  onToggleVoiceHints: () => void;
  // Coach
  coachPromptState: { prompt: string; quickChips: string[] };
  messages: MeowlandChatMessageItem[];
  // Vocab Deck spotlight
  deckHighlightWords?: string[];
  onOpenVocabDeck?: () => void;
}

const SHEET_META: Record<MeowlandToolSheet, { title: string; subtitle: string }> = {
  districts: {
    title: 'Districts & Minimap',
    subtitle: 'Jump to any district or tap a city waypoint',
  },
  bag: {
    title: 'Bag & Props',
    subtitle: 'Equip paw tools or place props in the 3D city',
  },
  quests: {
    title: 'City Quests (A1–C2)',
    subtitle: 'Curriculum missions synced solo or with friends',
  },
  friends: {
    title: 'Play with Friends',
    subtitle: 'Share a room code, buddy up, or send emotes',
  },
  hotspots: {
    title: 'Hotspots & Challenges',
    subtitle: 'Inspect glowing world tasks and test English phrases',
  },
  coach: {
    title: 'Action Chat & AI Coach',
    subtitle: 'Command history, formulas, and quick action phrases',
  },
};

export const MeowlandWorldDrawers: React.FC<MeowlandWorldDrawersProps> = ({
  activeSheet,
  onClose,
  inModal = false,
  isGrandWorld,
  activeLocationSpec,
  catPos,
  playerYaw,
  currentDistrict,
  completedIds,
  showRussian,
  geminiEnabled,
  playbackRate,
  onCyclePlaybackRate,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onStartLessonById,
  onJumpToDistrict,
  onJumpToIslandDistrict,
  activeIslandId = 'lighthouse-port',
  litBeaconIslandIds = [],
  onOpenArchipelagoModal,
  inventoryState,
  signCustomText,
  onChangeSignText,
  propFeedback,
  onDismissPropFeedback,
  onEquipItem,
  onBuyItem,
  onBuyPlaceable,
  onPlaceSelectedProp,
  effectiveCityQuests,
  completedQuestsCount,
  questCefrFilter,
  onChangeQuestCefrFilter,
  quickCheckFeedback,
  onQuickCheckAnswer,
  onAdvanceCityQuests,
  completedTrialIds = [],
  trialBestStars = {},
  dailyPatrolCompletedToday = false,
  dailyPatrolCount = 0,
  onOpenTrial,
  onClaimDailyPatrol,
  mp,
  scavengerState,
  onSelectHintTrinket,
  copiedRoomCode,
  onCopyInviteCode,
  onJumpToFriend,
  friendChatInput,
  onChangeFriendChatInput,
  onSwitchToQuests,
  kidsSafeMode = false,
  kidsSafeBadge = 'Safe',
  kidsSafeNotice = 'Safe mode is on for kids: chat uses preset English phrases and NPCs stay open.',
  activeHotspot,
  onSelectHotspot,
  onRunCommand,
  voiceLevel,
  activeVoiceChallenge,
  showVoiceHints,
  onToggleVoiceHints,
  coachPromptState,
  messages,
  deckHighlightWords,
  onOpenVocabDeck,
}) => {
  const { t } = useI18n();
  const meta = SHEET_META[activeSheet];
  const activeHintTrinket =
    (scavengerState.activeHintTrinketId
      ? getScavengerTrinketById(scavengerState.activeHintTrinketId)
      : undefined) ??
    MEOWLAND_SCAVENGER_TRINKETS.find((t) => !scavengerState.foundTrinketIds.includes(t.id)) ??
    null;
  const activeClueTargetPos =
    mp.activeGatherSpot?.targetPos ??
    (mp.activeMiniGame?.mode === 'scavenger-hunt' ? mp.activeMiniGame.scavenger?.targetPos : null) ??
    activeHintTrinket?.pos ??
    null;

  return (
    <div
      data-testid="town-drawer-sheet"
      className={`bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl overflow-hidden flex flex-col w-full ${
        inModal ? 'max-h-full min-h-0' : 'max-h-[58vh] sm:max-h-[68vh]'
      }`}
    >
      {/* Unified Drawer Header */}
      <div className="px-4 py-3 border-b border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[var(--surface-card)]">
        <div className="flex items-center gap-2 min-w-0">
          {activeSheet === 'districts' && <Compass className="w-4 h-4 text-emerald-600 shrink-0" />}
          {activeSheet === 'bag' && <Backpack className="w-4 h-4 text-emerald-600 shrink-0" />}
          {activeSheet === 'quests' && <Award className="w-4 h-4 text-emerald-600 shrink-0" />}
          {activeSheet === 'friends' && <Users className="w-4 h-4 text-emerald-600 shrink-0" />}
          {activeSheet === 'hotspots' && <MapPin className="w-4 h-4 text-amber-500 shrink-0" />}
          {activeSheet === 'coach' && <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />}

          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
              {meta.title}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
              {activeSheet === 'coach'
                ? geminiEnabled
                  ? 'Gemini AI + Physics Engine'
                  : 'Deterministic Physics Coach'
                : meta.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="town-drawer-close-btn"
          onClick={onClose}
          aria-label={`Close ${meta.title}`}
          className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Sheet Body */}
      <div className="p-3.5 sm:p-4 overflow-y-auto overflow-x-hidden flex-1 min-h-0 space-y-3.5 text-xs">
        {/* 1. DISTRICTS & MINIMAP */}
        {activeSheet === 'districts' && isGrandWorld && (
          <div className="space-y-3.5">
            {activeIslandId !== 'lighthouse-port' &&
              onJumpToIslandDistrict &&
              (() => {
                const isle = getArchipelagoIslandSpec(activeIslandId);
                return (
                  <nav
                    data-testid="town-island-district-compass"
                    aria-label="Current island districts quick navigation"
                    className="rounded-xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/70 p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-sky-950 dark:text-sky-200 inline-flex items-center gap-1">
                        <Anchor className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                        {isle.name} · {isle.climateLabel}
                      </span>
                      <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        {isle.tierLabel}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {isle.districts.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          data-testid={`town-island-district-${d.id}`}
                          onClick={() => onJumpToIslandDistrict(d)}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-white dark:bg-[var(--surface-card)] hover:bg-sky-100/70 dark:hover:bg-sky-900/50 text-left transition-colors"
                        >
                          <p className="text-[11px] font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                            {d.name.split('·')[1]?.trim() ?? d.name}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                            {d.subtitle}
                          </p>
                        </button>
                      ))}
                    </div>
                  </nav>
                );
              })()}

            <nav
              data-testid="town-district-compass"
              aria-label="City districts quick navigation"
              className="space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                  7 Biomes &amp; Districts
                </span>
                <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                  {effectiveCityQuests.visitedDistrictIds.length}/{GRAND_WORLD_DISTRICTS.length} visited
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {GRAND_WORLD_DISTRICTS.map((d) => {
                  const active = currentDistrict?.id === d.id;
                  const visited = effectiveCityQuests.visitedDistrictIds.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      data-testid={`town-district-${d.id}`}
                      onClick={() => onJumpToDistrict(d)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{d.shortName}</p>
                        <p
                          className={`text-[10px] truncate ${
                            active ? 'text-emerald-100' : 'text-slate-500 dark:text-[var(--text-muted)]'
                          }`}
                        >
                          {d.subtitle}
                        </p>
                      </div>
                      {visited && !active && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* City Scavenger Hunt Clue Tracker */}
            <section
              data-testid="town-scavenger-panel"
              className="rounded-xl bg-amber-50/75 dark:bg-[#241e13] border border-amber-200 dark:border-amber-600/45 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-950 dark:text-amber-300 inline-flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-amber-600" />
                  City Trinket Hunt · {scavengerState.foundTrinketIds.length}/{MEOWLAND_SCAVENGER_TRINKETS.length}
                </span>
                <button
                  type="button"
                  data-testid="town-scavenger-room-btn"
                  onClick={() => mp.startMiniGame('scavenger-hunt')}
                  className="min-h-[28px] px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold whitespace-nowrap"
                >
                  Live Hunt
                </button>
              </div>

              {activeHintTrinket ? (
                <div className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-amber-200/80 dark:border-amber-800/70 p-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {activeHintTrinket.icon} {activeHintTrinket.name} ({activeHintTrinket.cefr})
                    </span>
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                      {getCompassBearingHint(catPos, activeHintTrinket.pos)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-[var(--text-secondary)] leading-snug">
                    <InteractiveText
                      text={activeHintTrinket.clue}
                      showRussian={showRussian}
                      sourceContext={{
                        originMode: 'town',
                        originLabel: 'Meowland · Scavenger Hunt',
                        originDetail: activeHintTrinket.name,
                        districtId: activeHintTrinket.districtId,
                      }}
                      onSpeak={onSpeak}
                      onMeow={() => onMeow('curious')}
                    />
                  </div>
                  {showRussian && (
                    <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)]">{activeHintTrinket.ruClue}</p>
                  )}
                </div>
              ) : (
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  All {MEOWLAND_SCAVENGER_TRINKETS.length} Meowland trinkets discovered!
                </p>
              )}

              <div className="flex flex-wrap gap-1">
                {MEOWLAND_SCAVENGER_TRINKETS.map((t) => {
                  const found = scavengerState.foundTrinketIds.includes(t.id);
                  const isActiveHint = activeHintTrinket?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={found}
                      onClick={() => onSelectHintTrinket(t.id)}
                      title={found ? `${t.name} (Found)` : `Track clue: ${t.shortLabel}`}
                      className={`min-h-[28px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        found
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 opacity-85'
                          : isActiveHint
                            ? 'bg-amber-200 dark:bg-[#332712] border-amber-500 text-amber-950 dark:text-amber-200'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-amber-100 dark:hover:bg-amber-900/60'
                      }`}
                    >
                      <span>{t.icon}</span>
                      {found && <Check className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </section>

            {onOpenArchipelagoModal && (
              <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-sky-950 inline-flex items-center gap-1.5">
                    <Anchor className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                    Archipelago &amp; Lighthouse Port
                  </p>
                  <p className="text-[11px] text-sky-800 dark:text-sky-300">
                    {litBeaconIslandIds.length}/{ARCHIPELAGO_TOTAL_BEACONS} crystal beacons lit · Sail from Lighthouse Jetty
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="town-drawer-voyage-btn"
                  onClick={() => onOpenArchipelagoModal(activeIslandId)}
                  className="min-h-[34px] px-3 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
                >
                  Open Chart
                </button>
              </div>
            )}

            <MeowlandMinimap
              playerPos={catPos}
              playerYaw={playerYaw}
              remotePlayers={mp.remotePlayers}
              placedProps={mp.placedProps}
              pickupCooldownUntil={inventoryState.pickupCooldownUntil}
              gatherSpot={mp.activeGatherSpot}
              foundTrinketIds={scavengerState.foundTrinketIds}
              highlightTrinketPos={activeClueTargetPos}
              activeIslandId={activeIslandId}
              litBeaconIslandIds={litBeaconIslandIds}
              onSelectArchipelagoIsland={onOpenArchipelagoModal}
              onJumpToDistrict={onJumpToDistrict}
            />
          </div>
        )}

        {/* 2. BAG & PROPS */}
        {activeSheet === 'bag' && isGrandWorld && (
          <section data-testid="town-bag-panel" className="space-y-3.5">
            {/* Quick-Equip + Place Prop Controls */}
            <div
              data-testid="town-quick-equip-bar"
              className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-2.5 space-y-2"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {MEOWLAND_ITEMS.map((item) => {
                  const count = inventoryState.ownedItemCounts[item.id] ?? 0;
                  if (count <= 0) return null;
                  const equipped = inventoryState.equippedItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`town-equip-${item.id}`}
                      onClick={() => onEquipItem(item.id)}
                      title={`${item.name} (${item.cefr}) — ${item.interactionLabel}`}
                      className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        equipped
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                      }`}
                    >
                      <span>{item.icon}</span>
                      <span>{item.shortLabel}</span>
                      <span
                        className={`text-[10px] tabular-nums ${
                          equipped ? 'text-emerald-100' : 'text-slate-500 dark:text-[var(--text-muted)]'
                        }`}
                      >
                        ×{count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70">
                {inventoryState.selectedPlaceableId === 'message-sign' && (
                  <input
                    type="text"
                    data-testid="town-sign-text-input"
                    value={signCustomText}
                    onChange={(e) => onChangeSignText(e.target.value)}
                    maxLength={42}
                    placeholder="Sign text..."
                    aria-label="Chalkboard sign message"
                    className="flex-1 min-w-[120px] min-h-[38px] px-2.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-xs text-slate-900 dark:text-[var(--text-primary)]"
                  />
                )}
                <button
                  type="button"
                  data-testid="town-place-prop-btn"
                  onClick={onPlaceSelectedProp}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#6ED3A7]" />
                  Place {getPlaceableSpec(inventoryState.selectedPlaceableId).shortLabel}
                </button>
                <button
                  type="button"
                  data-testid="town-open-shop"
                  onClick={onOpenOutfitShop}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  Outfit Shop
                </button>
              </div>
            </div>

            {propFeedback && (
              <p
                data-testid="town-prop-feedback"
                className="text-xs font-medium text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
              >
                <span>{propFeedback}</span>
                <button
                  type="button"
                  onClick={onDismissPropFeedback}
                  aria-label="Dismiss note"
                  className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-950 font-bold"
                >
                  ×
                </button>
              </p>
            )}

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)]">
                Carryable Items (Hold in Paw)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {MEOWLAND_ITEMS.map((item) => {
                  const count = inventoryState.ownedItemCounts[item.id] ?? 0;
                  const equipped = inventoryState.equippedItemId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                          {item.icon} {item.name} · {item.cefr}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                          {item.interactionLabel} · {count} owned
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {count > 0 && (
                          <button
                            type="button"
                            onClick={() => onEquipItem(item.id)}
                            className={`min-h-[34px] px-2.5 rounded-lg font-semibold border ${
                              equipped
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                            }`}
                          >
                            {equipped ? 'Equipped' : 'Equip'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onBuyItem(item.id)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 font-bold tabular-nums"
                        >
                          +{item.price}c
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
              <p className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)]">
                Placeable City Props ({mp.placedProps.length}/16 active)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {MEOWLAND_PLACEABLES.map((prop) => {
                  const owned = inventoryState.ownedPlaceables.includes(prop.id);
                  const selected = inventoryState.selectedPlaceableId === prop.id;
                  return (
                    <div
                      key={prop.id}
                      className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                          {prop.icon} {prop.name} · {prop.cefr}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">{prop.phrase}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBuyPlaceable(prop.id)}
                        className={`min-h-[34px] px-2.5 rounded-lg font-bold shrink-0 border ${
                          owned
                            ? selected
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                        }`}
                      >
                        {owned ? (selected ? 'Selected' : 'Select') : `Buy ${prop.price}c`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {mp.placedProps.length > 0 && (
                <div className="pt-2 space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">Placed in City</p>
                  {mp.placedProps.map((placed) => {
                    const pSpec = getPlaceableSpec(placed.propType);
                    const isOwn = placed.ownerId === mp.selfPlayerId;
                    return (
                      <div
                        key={placed.id}
                        className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] text-slate-700 dark:text-[var(--text-secondary)] truncate">
                          {pSpec.icon} {pSpec.name}
                          {placed.customText ? `: "${placed.customText}"` : ''} · by{' '}
                          {placed.ownerNickname}
                        </span>
                        {isOwn && (
                          <button
                            type="button"
                            onClick={() => mp.removeWorldProp(placed.id)}
                            aria-label={`Remove ${pSpec.name}`}
                            className="min-w-[28px] min-h-[28px] rounded-md border border-slate-200 dark:border-[var(--border-hairline)] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/55 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. QUESTS */}
        {activeSheet === 'quests' && isGrandWorld && (
          <section data-testid="town-city-quests-panel" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                {completedQuestsCount}/{GRAND_WORLD_QUESTS.length} Quests Completed
              </span>
              {(mp.connectionState === 'connected' || mp.demoBuddyActive) && (
                <span
                  data-testid="town-coop-quest-badge"
                  className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 text-[11px] font-bold"
                >
                  {mp.connectionState === 'connected' ? 'Co-Op Synced' : 'Buddy Co-Op'}
                </span>
              )}
            </div>

            {/* Daily Patrol + Sanctuary Trials Quick Console */}
            <div
              data-testid="town-trials-patrol-card"
              className="rounded-2xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/55 dark:bg-indigo-950/30 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                    {t('meowland.patrol.title')}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-[10px] font-bold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap shrink-0 tabular-nums">
                    <Coins className="w-3 h-3 text-amber-500" />
                    +{DAILY_PATROL_XP} XP · +{DAILY_PATROL_COINS}
                  </span>
                </div>

                {dailyPatrolCompletedToday ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t('meowland.patrol.claimed')} ({dailyPatrolCount})
                  </span>
                ) : (
                  onClaimDailyPatrol && (
                    <button
                      type="button"
                      data-testid="town-claim-daily-patrol-btn"
                      onClick={onClaimDailyPatrol}
                      className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
                    >
                      {t('meowland.patrol.claimBtn')}
                    </button>
                  )
                )}
              </div>

              {onOpenTrial && (
                <div className="space-y-1.5 pt-1 border-t border-indigo-200/70 dark:border-indigo-800/60">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      {t('meowland.trial.panelTitle')}
                    </span>
                    <span className="font-semibold text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
                      {t('meowland.trial.panelProgress', {
                        cleared: completedTrialIds.length,
                        total: MEOWLAND_SANCTUARY_TRIALS.length,
                      })}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {MEOWLAND_SANCTUARY_TRIALS.map((trial) => {
                      const done = completedTrialIds.includes(trial.id);
                      const best = trialBestStars[trial.id] ?? 0;
                      return (
                        <button
                          key={trial.id}
                          type="button"
                          data-testid={`town-open-trial-${trial.id}`}
                          onClick={() => onOpenTrial(trial.id)}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-indigo-400 text-left flex items-center justify-between gap-1.5 transition-colors"
                        >
                          <div className="min-w-0">
                            <span className="block text-[11px] font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                              {trial.title}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                              {trial.level}
                            </span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[10px] font-bold whitespace-nowrap shrink-0 tabular-nums ${
                              done
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-indigo-700 dark:text-indigo-300'
                            }`}
                          >
                            {done && <Star className="w-3 h-3 fill-amber-400 text-amber-500" />}
                            {best > 0 ? `${best}/3` : t('meowland.trial.enterBtn')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  data-testid={`town-quest-filter-${lvl}`}
                  onClick={() => onChangeQuestCefrFilter(lvl)}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold shrink-0 ${
                    questCefrFilter === lvl
                      ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                      : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  {lvl === 'all' ? 'All A1–C2' : lvl}
                </button>
              ))}
            </div>

            {deckHighlightWords && deckHighlightWords.length > 0 && (
              <div
                data-testid="town-quests-deck-spotlight"
                className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="text-emerald-950 dark:text-emerald-300 truncate">
                  <strong>Words in your Deck:</strong> {deckHighlightWords.join(' · ')}
                </span>
                {onOpenVocabDeck && (
                  <button
                    type="button"
                    onClick={onOpenVocabDeck}
                    className="font-bold text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 underline shrink-0 whitespace-nowrap"
                  >
                    Practice
                  </button>
                )}
              </div>
            )}

            <div className="space-y-3">
              {GRAND_WORLD_QUESTS.filter(
                (q) => questCefrFilter === 'all' || q.level === questCefrFilter
              ).map((quest) => {
                const done = effectiveCityQuests.completedQuestIds.includes(quest.id);
                const doneSteps = quest.steps.filter((s) =>
                  effectiveCityQuests.completedStepIds.includes(s.id)
                ).length;
                const qc = quest.quickCheck;
                const qcDone = qc
                  ? effectiveCityQuests.completedStepIds.some((id) =>
                      quest.steps.some((st) => st.id === id && st.matchCheckId === qc.id)
                    )
                  : false;

                return (
                  <div
                    key={quest.id}
                    className={`rounded-xl border p-3 space-y-2 ${
                      done
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-slate-50/70 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                          {quest.title} · {quest.level}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5">{quest.summary}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300'
                        }`}
                      >
                        {done ? 'Complete ✓' : `+${quest.coinReward}c`}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {quest.steps.map((step) => {
                        const stepDone = effectiveCityQuests.completedStepIds.includes(step.id);
                        return (
                          <div
                            key={step.id}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] flex items-start gap-2 ${
                              stepDone
                                ? 'bg-white dark:bg-[var(--surface-card)] text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                                : 'bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] border border-slate-200 dark:border-[var(--border-hairline)]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                stepDone ? 'text-emerald-600' : 'text-slate-300'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold">{step.label}</p>
                              <div className="text-slate-500 dark:text-[var(--text-muted)]">
                                <InteractiveText
                                  text={step.cue}
                                  showRussian={showRussian}
                                  sourceContext={{
                                    originMode: 'town',
                                    originLabel: `Meowland · ${quest.title}`,
                                    originDetail: step.label,
                                    visualTag: `${quest.level} Quest`,
                                    districtId: step.districtId,
                                    lessonId: quest.lessonId,
                                  }}
                                  onSpeak={onSpeak}
                                  onMeow={() => onMeow('curious')}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {qc && !qcDone && (
                      <div className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 p-2.5 space-y-1.5">
                        <p className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">{qc.prompt}</p>
                        <div className="flex flex-wrap gap-1">
                          {qc.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                const isRight = opt === qc.correctAnswer;
                                onQuickCheckAnswer(qc.id, isRight, opt);
                                if (isRight) {
                                  onAdvanceCityQuests({ completedCheckId: qc.id });
                                }
                              }}
                              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-400 text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)]"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                        {quickCheckFeedback[qc.id] === 'wrong' && (
                          <p className="text-[10px] font-medium text-amber-800 dark:text-amber-300">
                            Hint: {qc.explanation}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                        {doneSteps}/{quest.steps.length} steps
                      </p>
                      {onStartLessonById && (
                        <button
                          type="button"
                          onClick={() => onStartLessonById(quest.lessonId)}
                          className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-400 text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1"
                        >
                          <BookOpen className="w-3 h-3 text-emerald-600" />
                          Lesson: {quest.lessonTitle}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. PLAY WITH FRIENDS */}
        {activeSheet === 'friends' && isGrandWorld && (
          <section data-testid="town-friends-panel" className="space-y-3">
            {mp.roomError && (
              <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3 py-2 text-amber-900 dark:text-amber-300">
                {mp.roomError}
              </p>
            )}

            {!mp.activeRoomId ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  data-testid="town-friends-create"
                  onClick={() => mp.createFriendRoom()}
                  className="w-full min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#6ED3A7]" />
                  Create Friend Room
                </button>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    data-testid="town-friends-code-input"
                    value={mp.roomCodeInput}
                    onChange={(e) => mp.setRoomCodeInput(e.target.value)}
                    placeholder="Room code (e.g. gw-cat1)"
                    aria-label="Friend room code"
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] font-mono text-xs"
                  />
                  <button
                    type="button"
                    data-testid="town-friends-join"
                    onClick={() => mp.joinFriendRoom()}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-bold shrink-0"
                  >
                    Join
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 truncate">
                    Room Code: <span className="font-mono">{mp.activeRoomId}</span>
                  </p>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    {mp.connectionState === 'connected'
                      ? 'WebSocket live sync active'
                      : mp.connectionState === 'connecting'
                        ? 'Connecting...'
                        : 'Offline practice buddy active'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="town-friends-copy"
                    onClick={onCopyInviteCode}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 font-semibold inline-flex items-center gap-1"
                  >
                    {copiedRoomCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedRoomCode ? 'Copied' : 'Invite'}
                  </button>
                  <button
                    type="button"
                    data-testid="town-friends-leave"
                    onClick={mp.leaveFriendRoom}
                    aria-label="Leave friend room"
                    className="min-h-[34px] px-2 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] inline-flex items-center justify-center"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  Mini-Games (Solo &amp; Friends)
                </span>
                {mp.activeMiniGame && (
                  <button
                    type="button"
                    onClick={mp.stopMiniGame}
                    className="text-[10px] font-bold text-rose-600 hover:underline"
                  >
                    End Round
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="town-friends-gather-btn"
                  onClick={mp.startGatherChallenge}
                  className="min-h-[36px] px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-950 dark:text-amber-300 font-semibold inline-flex items-center gap-1.5 text-[11px]"
                >
                  <Flag className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  District Dash
                </button>
                <button
                  type="button"
                  data-testid="town-minigame-clue-tag"
                  onClick={() => mp.startMiniGame('clue-tag')}
                  className="min-h-[36px] px-2.5 rounded-xl border border-violet-300 bg-violet-50 dark:bg-violet-950/40 hover:bg-violet-100 text-violet-950 font-semibold inline-flex items-center gap-1.5 text-[11px]"
                >
                  <Compass className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  Clue Tag
                </button>
                <button
                  type="button"
                  data-testid="town-minigame-quiz-relay"
                  onClick={() => mp.startMiniGame('quiz-relay')}
                  className="min-h-[36px] px-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-950 dark:text-emerald-300 font-semibold inline-flex items-center gap-1.5 text-[11px]"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Word Relay
                </button>
                <button
                  type="button"
                  data-testid="town-minigame-scavenger-hunt"
                  onClick={() => mp.startMiniGame('scavenger-hunt')}
                  className="min-h-[36px] px-2.5 rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 text-sky-950 font-semibold inline-flex items-center gap-1.5 text-[11px]"
                >
                  <Search className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  Trinket Hunt
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="town-friends-buddy-toggle"
                onClick={() => mp.setDemoBuddyActive((v) => !v)}
                className={`min-h-[36px] px-2.5 rounded-xl border font-semibold inline-flex items-center gap-1.5 ${
                  mp.demoBuddyActive
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                }`}
              >
                <Cat className="w-3.5 h-3.5" />
                {mp.demoBuddyActive ? 'Buddy On' : 'Add Buddy'}
              </button>

              <button
                type="button"
                data-testid="town-emote-wave"
                onClick={() => mp.sendEmote('wave')}
                className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] font-medium inline-flex items-center gap-1"
              >
                <Hand className="w-3.5 h-3.5 text-emerald-600" />
                Wave
              </button>
              <button
                type="button"
                data-testid="town-emote-dance"
                onClick={() => mp.sendEmote('dance')}
                className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] font-medium inline-flex items-center gap-1"
              >
                <Music className="w-3.5 h-3.5 text-emerald-600" />
                Dance
              </button>
              <button
                type="button"
                data-testid="town-emote-meow"
                onClick={() => {
                  mp.sendEmote('meow');
                  onMeow('happy');
                }}
                className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] font-medium inline-flex items-center gap-1"
              >
                <Cat className="w-3.5 h-3.5 text-emerald-600" />
                Meow
              </button>
            </div>

            {(mp.connectionState === 'connected' || mp.demoBuddyActive) && (
              <div
                data-testid="town-friends-coop-status"
                className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="font-semibold text-emerald-950 dark:text-emerald-300">
                  Co-Op Quests · {completedQuestsCount}/{GRAND_WORLD_QUESTS.length} done together
                </span>
                <button
                  type="button"
                  onClick={onSwitchToQuests}
                  className="font-bold text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 underline shrink-0"
                >
                  View Quests
                </button>
              </div>
            )}

            {mp.remotePlayers.length > 0 && (
              <div data-testid="town-friends-roster" className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)]">
                  Cats Nearby ({mp.remotePlayers.length})
                </p>
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-0.5">
                  {mp.remotePlayers.map((rp) => {
                    const heldSpec = rp.equippedItemId
                      ? MEOWLAND_ITEMS.find((i) => i.id === rp.equippedItemId)
                      : null;
                    const distSpec = getGrandWorldDistrictAt(rp.pos);
                    return (
                      <div
                        key={rp.playerId}
                        className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                            {rp.nickname} <VerifiedAdminBadge player={rp}/>
                            {heldSpec ? ` · ${heldSpec.icon}` : ''}
                            {rp.equippedOutfits.length > 0
                              ? ` · ${rp.equippedOutfits.length} outfit${rp.equippedOutfits.length > 1 ? 's' : ''}`
                              : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                            {distSpec.shortName} · {rp.score} pts
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`town-friend-meet-${rp.playerId}`}
                          onClick={() => onJumpToFriend(rp.pos, rp.nickname)}
                          className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] shrink-0"
                        >
                          Meet
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {mp.activeGatherSpot && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3 py-2 text-[11px] font-semibold text-amber-950 dark:text-amber-300 flex items-center justify-between gap-2">
                <span>{mp.activeGatherSpot.prompt}</span>
                <span className="shrink-0">
                  {mp.gatherArrived ? 'Arrived ✓' : 'Run to beacon!'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-1">
              {['Meet at Fountain!', 'Brush my cat!', "Let's do a quest!"].map((quickLine) => (
                <button
                  key={quickLine}
                  type="button"
                  onClick={() => mp.sendChat(quickLine)}
                  className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-300 text-[11px] font-medium text-slate-700 dark:text-[var(--text-secondary)]"
                >
                  {quickLine}
                </button>
              ))}
            </div>

            <div className="max-h-[120px] overflow-y-auto space-y-1.5 pr-1">
              {mp.chatMessages.length === 0 ? (
                <p className="text-[11px] text-slate-400 dark:text-[var(--text-subtle)]">
                  Say hello to nearby friends or turn on Practice Buddy!
                </p>
              ) : (
                mp.chatMessages.slice(-8).map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] ${
                      m.kind === 'system'
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{m.nickname}: </span>
                    <span>{m.text}</span>
                  </div>
                ))
              )}
            </div>

            {kidsSafeMode ? (
              <div
                data-testid="town-friends-kids-safe-notice"
                className="rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 text-[11px] text-emerald-950 dark:text-emerald-200"
              >
                <span className="font-extrabold mr-1.5">{kidsSafeBadge}:</span>
                <span>{kidsSafeNotice}</span>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!friendChatInput.trim()) return;
                  mp.sendChat(friendChatInput);
                  onChangeFriendChatInput('');
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  data-testid="town-friends-chat-input"
                  value={friendChatInput}
                  onChange={(e) => onChangeFriendChatInput(e.target.value)}
                  placeholder="Chat with friends..."
                  className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-xs text-slate-900 dark:text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  data-testid="town-friends-chat-send"
                  disabled={!friendChatInput.trim()}
                  aria-label="Send friend chat"
                  className="min-w-[38px] min-h-[38px] px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:bg-slate-200 text-white inline-flex items-center justify-center"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </section>
        )}

        {/* 5. HOTSPOTS & VOICE CHALLENGE */}
        {activeSheet === 'hotspots' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeLocationSpec.hotspots.map((hs) => {
                const active = activeHotspot?.id === hs.id;
                const solved = completedIds.includes(hs.id);
                return (
                  <button
                    key={hs.id}
                    type="button"
                    data-testid={`town-hotspot-pill-${hs.id}`}
                    onClick={() => onSelectHotspot(hs)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    {solved ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                    {hs.title}
                  </button>
                );
              })}
            </div>

            {activeHotspot && (
              <section
                data-testid="town-hotspot-card"
                className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      Physics Hotspot · {activeHotspot.verbTag} {activeHotspot.prepositionTag}
                    </p>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
                      {activeHotspot.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSpeak(activeHotspot.sentence)}
                      aria-label="Speak hotspot sentence"
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] flex items-center justify-center"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums ${
                        completedIds.includes(activeHotspot.id)
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70'
                      }`}
                    >
                      {completedIds.includes(activeHotspot.id)
                        ? 'Solved ✓'
                        : `+${activeHotspot.coinReward}c`}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2 text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                  <InteractiveText
                    text={activeHotspot.sentence}
                    showRussian={showRussian}
                    sourceContext={{
                      originMode: 'town',
                      originLabel: `Meowland · ${currentDistrict?.title ?? activeLocationSpec.title}`,
                      originDetail: activeHotspot.title,
                      visualTag: `${activeHotspot.verbTag} ${activeHotspot.prepositionTag}`,
                      districtId: currentDistrict?.id,
                    }}
                    onSpeak={onSpeak}
                    onMeow={() => onMeow('curious')}
                  />
                  <p className="text-[11px] font-normal text-slate-500 dark:text-[var(--text-muted)] mt-1">
                    Tap any underlined word for dictionary &amp; context card.
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                  {showRussian ? activeHotspot.ruPhysicsCue : activeHotspot.physicsCue}
                </p>

                <button
                  type="button"
                  data-testid="town-try-hotspot-btn"
                  onClick={() => void onRunCommand(activeHotspot.tryCommand)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap transition-colors"
                >
                  Try It Yourself
                </button>
              </section>
            )}

            {activeVoiceChallenge && (
              <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    Voice Challenge · {voiceLevel}
                  </span>
                  <button
                    type="button"
                    data-testid="town-voice-hints-toggle"
                    onClick={onToggleVoiceHints}
                    className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)]"
                  >
                    {showVoiceHints ? 'Hide' : 'Show'}
                  </button>
                </div>

                {showVoiceHints && (
                  <div
                    data-testid="town-voice-challenge"
                    className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                        Say: &ldquo;{activeVoiceChallenge.prompt}&rdquo;
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)]">{activeVoiceChallenge.hint}</p>
                    </div>
                    <button
                      type="button"
                      data-testid="town-voice-try-challenge"
                      onClick={() => void onRunCommand(activeVoiceChallenge.prompt)}
                      className="w-full sm:w-auto min-h-[36px] px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      Run (+{activeVoiceChallenge.rewardCoins}c)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. ACTION CHAT & AI COACH */}
        {activeSheet === 'coach' && (
          <section data-testid="town-chat-console" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                data-testid="town-meow-btn"
                onClick={() => onMeow('friendly')}
                className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
              >
                <Cat className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Meow
              </button>

              <button
                type="button"
                data-testid="town-slowmo-btn"
                onClick={onCyclePlaybackRate}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  playbackRate < 1
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)]'
                }`}
              >
                <Gauge className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                {formatPlaybackRateLabel(playbackRate)}
              </button>
            </div>

            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 text-xs text-emerald-950 dark:text-emerald-300">
              <p className="font-semibold">{coachPromptState.prompt}</p>
            </div>

            <div
              data-testid="town-chat-messages"
              className="max-h-[180px] overflow-y-auto space-y-2 pr-1"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white ml-6'
                      : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] mr-4'
                  }`}
                >
                  <InteractiveText
                    text={m.text}
                    showRussian={showRussian}
                    sourceContext={{
                      originMode: 'town',
                      originLabel: `Meowland · ${currentDistrict?.title ?? activeLocationSpec.title}`,
                      originDetail: 'Action Coach',
                      visualTag: currentDistrict?.title ?? activeLocationSpec.title,
                      districtId: currentDistrict?.id,
                    }}
                    onSpeak={onSpeak}
                    onMeow={() => onMeow('curious')}
                  />
                  {m.formula && (
                    <code className="block mt-1 font-mono text-[10px] text-emerald-800 dark:text-emerald-300">
                      {m.formula}
                    </code>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">Quick Action Phrases</p>
              <div className="flex flex-wrap gap-1.5">
                {coachPromptState.quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    data-testid={`town-chip-${chip.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    onClick={() => void onRunCommand(chip)}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/50 text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)] transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
