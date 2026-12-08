import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Cat,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Copy,
  Flag,
  Gamepad2,
  Gauge,
  Hand,
  LogOut,
  MapPin,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Music,
  Navigation,
  Send,
  ShoppingBag,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { CatPhysicsEvents } from '../engine/catPhysicsEngine';
import {
  getContextualCoachPrompt,
  ParsedCatTownCommand,
  parseCatTownCommand,
} from '../engine/catTownParser';
import {
  getSuggestedVoiceChallenges,
  interpretVoiceCommandWithAi,
  resolveVoiceChallengeLevel,
  VoiceActionStep,
  VoiceCommandPlan,
  VoiceExecutionVerification,
} from '../engine/voiceCommandParser';
import {
  ALL_TOWN_HOTSPOTS,
  filterLocationsByLevel,
  getGrandWorldDistrictAt,
  getLocationSpec,
  GRAND_WORLD_DISTRICTS,
  GRAND_WORLD_SPEC,
  GrandWorldDistrictSpec,
  TOWN_LEVEL_FILTERS,
  TOWN_LOCATIONS,
  TownCefrFilter,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import {
  createInitialCityQuestState,
  evaluateCityQuestProgress,
  GRAND_WORLD_QUESTS,
  GrandWorldQuestProgressState,
  type CityQuestEvalInput,
} from '../engine/grandWorldQuests';
import { useGrandWorldMultiplayer } from '../engine/useGrandWorldMultiplayer';
import {
  cycleSlowMoPlaybackRate,
  formatPlaybackRateLabel,
  SlowMoPlaybackRate,
} from '../engine/slowMoPhysicsEngine';
import { CatTownStage, CatTownStageSample } from '../three/CatTownStage';
import { getCatTownThumbnailSet } from '../three/catTownThumbnailRenderer';
import { UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface TownSpeechAlternativeLike {
  transcript?: string;
}
interface TownSpeechResultLike {
  isFinal?: boolean;
  0: TownSpeechAlternativeLike;
}
interface TownSpeechEventLike {
  results: ArrayLike<TownSpeechResultLike>;
}
interface TownSpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: TownSpeechEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type TownSpeechCtor = new () => TownSpeechRecognitionLike;

interface ChatMessageItem {
  id: string;
  role: 'user' | 'coach';
  text: string;
  formula?: string;
  source?: 'local' | 'gemini';
  rewardCoins?: number;
}

interface CatTownViewProps {
  progress: UserProgress;
  guestNickname?: string;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenOutfitShop: () => void;
  onCompleteTownChallenge: (
    challengeId: string,
    coinReward: number
  ) => { awardedCoins: number; awardedXp: number; alreadyCompleted: boolean };
  onVisitLandmark: (landmarkId: string) => void;
}

const LEVEL_BADGE_STYLES: Record<string, string> = {
  A1: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  'A1–A2': 'bg-teal-100 text-teal-900 border-teal-300',
  A2: 'bg-sky-100 text-sky-900 border-sky-300',
  'A2–B1': 'bg-amber-100 text-amber-900 border-amber-300',
  B1: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  'B1–B2': 'bg-violet-100 text-violet-900 border-violet-300',
  'A1–B2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  B2: 'bg-slate-900 text-amber-300 border-slate-700',
};

export const CatTownView: React.FC<CatTownViewProps> = ({
  progress,
  guestNickname,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onCompleteTownChallenge,
  onVisitLandmark,
}) => {
  const [selectedLocationId, setSelectedLocationId] = useState<TownLocationId | null>(null);
  const [levelFilter, setLevelFilter] = useState<TownCefrFilter>('all');
  const [thumbnails, setThumbnails] = useState<Partial<Record<TownLocationId, string>>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeLocationSpec = useMemo(
    () => (selectedLocationId ? getLocationSpec(selectedLocationId) : null),
    [selectedLocationId]
  );

  const [catPos, setCatPos] = useState<Vec3Town>({ ...TOWN_LOCATIONS[0].spawn.position });
  const [companionPositions, setCompanionPositions] = useState<Vec3Town[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<TownHotspot | null>(null);
  const [commandRequest, setCommandRequest] = useState<{
    command: ParsedCatTownCommand;
    nonce: number;
  } | null>(null);
  const [voiceCommandRequest, setVoiceCommandRequest] = useState<{
    plan: VoiceCommandPlan;
    nonce: number;
  } | null>(null);
  const [curiousTiltNonce, setCuriousTiltNonce] = useState(0);
  const [jumpNonce, setJumpNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<SlowMoPlaybackRate>(1);
  const [physicsNote, setPhysicsNote] = useState<string | null>(null);

  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [lastExecutedCommand, setLastExecutedCommand] =
    useState<ParsedCatTownCommand | null>(null);
  const [lastVoicePlan, setLastVoicePlan] = useState<VoiceCommandPlan | null>(null);
  const [voiceActiveStep, setVoiceActiveStep] = useState<{
    index: number;
    total: number;
    step: VoiceActionStep;
  } | null>(null);
  const [voiceCorrection, setVoiceCorrection] = useState<{
    heard: string;
    message: string;
    hint: string;
  } | null>(null);
  const [voiceSuccessBanner, setVoiceSuccessBanner] = useState<string | null>(null);
  const [showVoiceHints, setShowVoiceHints] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [mobileDpadOpen, setMobileDpadOpen] = useState(false);
  const [mobileDrawerTab, setMobileDrawerTab] = useState<
    'hotspots' | 'coach' | 'quests' | 'friends' | null
  >(null);
  const [fullscreenDpadOpen, setFullscreenDpadOpen] = useState(false);
  const [fullscreenHotspotsOpen, setFullscreenHotspotsOpen] = useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micFallbackNote, setMicFallbackNote] = useState<string | null>(null);
  const [fullscreenCoachNote, setFullscreenCoachNote] = useState<string | null>(null);

  // Grand Open World: District Jump, City Quests & Multiplayer Friends
  const [focusDestination, setFocusDestination] = useState<{
    pos: Vec3Town;
    yaw?: number;
    nonce: number;
  } | null>(null);
  const [grandSidePanel, setGrandSidePanel] = useState<'quests' | 'friends' | null>(null);
  const [friendChatInput, setFriendChatInput] = useState('');
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [questToast, setQuestToast] = useState<string | null>(null);
  const [cityQuests, setCityQuests] = useState<GrandWorldQuestProgressState>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('catenglish_gw_quests_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as GrandWorldQuestProgressState;
          if (Array.isArray(parsed.completedStepIds) && Array.isArray(parsed.completedQuestIds)) {
            return parsed;
          }
        }
      } catch {
        // Ignore storage error
      }
    }
    return createInitialCityQuestState();
  });

  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const recognitionRef = useRef<TownSpeechRecognitionLike | null>(null);
  const runCommandRef = useRef<(rawText: string) => Promise<void>>(async () => {});
  const lastDistrictSentRef = useRef<string | null>(null);
  const msgSeqRef = useRef(1);
  const nextMsgId = () => {
    msgSeqRef.current += 1;
    return `town-msg-${msgSeqRef.current}`;
  };

  const speechCtor = useMemo<TownSpeechCtor | null>(() => {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: TownSpeechCtor;
      webkitSpeechRecognition?: TownSpeechCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }, []);
  const micSupported = Boolean(speechCtor);

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const completedIds = progress.townCompletedChallengeIds ?? [];
  const visitedIds = progress.townVisitedLandmarks ?? [];
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );

  const mp = useGrandWorldMultiplayer({
    enabled: selectedLocationId === 'grand-world',
    nickname: guestNickname ?? 'CatExplorer',
    catPersona: progress.activeCatPersona ?? 'classic',
    equippedOutfits,
    professorAccessories: Boolean(progress.professorAccessories),
    onAwardMultiplayerReward: (_xp, coinsReward) => {
      onCompleteTownChallenge(`gw-gather-${Date.now()}`, coinsReward);
      onMeow('happy');
    },
  });

  const advanceCityQuests = useCallback(
    (input: CityQuestEvalInput) => {
      if (selectedLocationId !== 'grand-world') return;
      setCityQuests((prev) => {
        const res = evaluateCityQuestProgress(prev, input);
        if (
          res.newlyCompletedSteps.length === 0 &&
          res.newlyCompletedQuests.length === 0 &&
          res.next.visitedDistrictIds.length === prev.visitedDistrictIds.length
        ) {
          return prev;
        }
        try {
          window.localStorage.setItem('catenglish_gw_quests_v1', JSON.stringify(res.next));
        } catch {
          // Ignore storage error
        }
        if (res.newlyCompletedQuests.length > 0) {
          const q = res.newlyCompletedQuests[0];
          onCompleteTownChallenge(`gw-${q.id}`, q.coinReward);
          onMeow('happy');
          const msg = `City Quest Complete: ${q.title}! +${q.coinReward} Coins & +${q.xpReward} XP!`;
          setQuestToast(msg);
          setFullscreenCoachNote(msg);
          window.setTimeout(() => setQuestToast(null), 4800);
        } else if (res.newlyCompletedSteps.length > 0) {
          const step = res.newlyCompletedSteps[0];
          setQuestToast(`Quest step done: ${step.label}`);
          window.setTimeout(() => setQuestToast(null), 3200);
        }
        return res.next;
      });
    },
    [onCompleteTownChallenge, onMeow, selectedLocationId]
  );

  // Render 3D diorama thumbnails once for the Grand Open World + standalone Location Hub cards
  useEffect(() => {
    const generated = getCatTownThumbnailSet([GRAND_WORLD_SPEC, ...TOWN_LOCATIONS]);
    if (Object.keys(generated).length > 0) {
      setThumbnails(generated);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cat-town/status')
      .then((res) => (res.ok ? res.json() : { geminiEnabled: false }))
      .then((data: { geminiEnabled?: boolean }) => {
        if (!cancelled) {
          setGeminiEnabled(Boolean(data?.geminiEnabled));
        }
      })
      .catch(() => {
        if (!cancelled) setGeminiEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Escape exits full-screen immersive mode when no dictionary popover is open
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const popoverOpen = Boolean(document.querySelector('[data-testid="word-lookup-popover"]'));
        if (!popoverOpen) {
          setIsFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const enterLocation = useCallback(
    (locId: TownLocationId) => {
      const spec = getLocationSpec(locId);
      recognitionRef.current?.abort();
      setIsListeningMic(false);
      setInterimTranscript('');
      setMicFallbackNote(null);
      setSelectedLocationId(locId);
      setIsFullscreen(false);
      setCatPos({ ...spec.spawn.position });
      setCompanionPositions(spec.hotspots.map((hs) => hs.npcPos));
      setLastExecutedCommand(null);
      setLastVoicePlan(null);
      setVoiceActiveStep(null);
      setVoiceCorrection(null);
      setVoiceSuccessBanner(null);
      setFullscreenCoachNote(null);
      setPhysicsNote(null);
      setCommandRequest(null);
      setVoiceCommandRequest(null);
      setResetNonce((n) => n + 1);
      touchVectorRef.current = { x: 0, z: 0 };

      const firstUnfinished =
        spec.hotspots.find((h) => !completedIds.includes(h.id)) ?? spec.hotspots[0] ?? null;
      setActiveHotspot(firstUnfinished);
      setMessages([
        {
          id: nextMsgId(),
          role: 'coach',
          text: `Welcome to ${spec.title} (${spec.level})! Speak into the mic or type "${spec.suggestedCommands[0]}".`,
        },
      ]);
      onVisitLandmark(locId);
      onMeow('curious');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [completedIds, onMeow, onVisitLandmark]
  );

  const exitToHub = useCallback(() => {
    recognitionRef.current?.abort();
    setIsListeningMic(false);
    setInterimTranscript('');
    touchVectorRef.current = { x: 0, z: 0 };
    setIsFullscreen(false);
    setSelectedLocationId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const coachPromptState = useMemo(
    () =>
      getContextualCoachPrompt(
        catPos,
        completedIds,
        selectedLocationId ?? undefined
      ),
    [catPos, completedIds, selectedLocationId]
  );

  const voiceLevel = useMemo(() => resolveVoiceChallengeLevel(progress), [progress]);
  const voiceChallenges = useMemo(
    () =>
      activeLocationSpec
        ? getSuggestedVoiceChallenges(activeLocationSpec.id, voiceLevel)
        : [],
    [activeLocationSpec, voiceLevel]
  );
  const activeVoiceChallenge = useMemo(() => {
    if (voiceChallenges.length === 0) return null;
    return (
      voiceChallenges.find((vc) => !completedIds.includes(vc.id)) ?? voiceChallenges[0]
    );
  }, [completedIds, voiceChallenges]);

  const handleSampleState = useCallback(
    (sample: CatTownStageSample) => {
      setCatPos(sample.pos);
      if (sample.companionPositions && sample.companionPositions.length > 0) {
        setCompanionPositions(sample.companionPositions);
      }
      if (sample.locationId === 'grand-world') {
        const curDistrict = getGrandWorldDistrictAt(sample.pos).id;
        if (curDistrict !== lastDistrictSentRef.current) {
          lastDistrictSentRef.current = curDistrict;
          advanceCityQuests({ pos: sample.pos });
        }
      }
      if (sample.nearbyHotspotId && activeLocationSpec) {
        const hs = activeLocationSpec.hotspots.find((h) => h.id === sample.nearbyHotspotId);
        if (hs && hs.id !== activeHotspot?.id) {
          setActiveHotspot(hs);
        }
      }
    },
    [activeHotspot?.id, activeLocationSpec, advanceCityQuests]
  );

  const handlePhysicsEvent = useCallback(
    (events: CatPhysicsEvents) => {
      if (events.passedThroughPortalId) {
        advanceCityQuests({ passedPortalId: events.passedThroughPortalId });
        const note = `Walked cleanly through ${events.passedThroughPortalLabel ?? events.passedThroughPortalId}.`;
        setPhysicsNote(note);
        setFullscreenCoachNote(note);
        if (activeLocationSpec) {
          const matchedHs = activeLocationSpec.hotspots.find(
            (h) => h.targetId === events.passedThroughPortalId && h.prepositionTag === 'through'
          );
          if (matchedHs) {
            const res = onCompleteTownChallenge(matchedHs.id, matchedHs.coinReward);
            advanceCityQuests({ completedHotspotId: matchedHs.id });
            if (!res.alreadyCompleted && res.awardedCoins > 0) {
              onMeow('happy');
              const winMsg = `${note} +${res.awardedCoins} Coins!`;
              setFullscreenCoachNote(winMsg);
              setPhysicsNote(winMsg);
            }
          }
        }
        return;
      }

      if (events.justLanded && events.standingOnSurfaceId) {
        advanceCityQuests({ standingOnSurfaceId: events.standingOnSurfaceId });
        const note = `Landed on ${events.standingOnLabel ?? events.standingOnSurfaceId}.`;
        setPhysicsNote(note);
        if (activeLocationSpec) {
          const matchedHs = activeLocationSpec.hotspots.find(
            (h) =>
              h.targetId === events.standingOnSurfaceId &&
              (h.prepositionTag === 'onto' || h.prepositionTag === 'up')
          );
          if (matchedHs) {
            const res = onCompleteTownChallenge(matchedHs.id, matchedHs.coinReward);
            advanceCityQuests({ completedHotspotId: matchedHs.id });
            if (!res.alreadyCompleted && res.awardedCoins > 0) {
              onMeow('happy');
              const winMsg = `${note} Challenge solved! +${res.awardedCoins} Coins.`;
              setFullscreenCoachNote(winMsg);
              setPhysicsNote(winMsg);
            }
          }
        }
        return;
      }

      if (events.blockedByCatId) {
        setPhysicsNote('Stepping around companion cat.');
      }
    },
    [activeLocationSpec, advanceCityQuests, onCompleteTownChallenge, onMeow]
  );

  const handleSelectHotspot = useCallback(
    (hotspot: TownHotspot) => {
      setActiveHotspot(hotspot);
      onSpeak(hotspot.sentence);
    },
    [onSpeak]
  );

  const handlePropClick = useCallback(
    (targetId: TownTargetId) => {
      advanceCityQuests({ commandTargetId: targetId });
      if (!activeLocationSpec) return;
      const hs = activeLocationSpec.hotspots.find((h) => h.targetId === targetId);
      if (hs) {
        setActiveHotspot(hs);
      }
    },
    [activeLocationSpec, advanceCityQuests]
  );

  const handleNpcInteract = useCallback(
    (hotspot: TownHotspot) => {
      setActiveHotspot(hotspot);
      onMeow('friendly');
      const line = hotspot.greetingLine ?? hotspot.sentence;
      setPhysicsNote(line);
      setFullscreenCoachNote(line);
      onSpeak(hotspot.sentence);
    },
    [onMeow, onSpeak]
  );

  const handleVoiceStepProgress = useCallback(
    (stepIndex: number, step: VoiceActionStep) => {
      setVoiceActiveStep((prev) => ({
        index: stepIndex,
        total: prev?.total ?? lastVoicePlan?.steps.length ?? 1,
        step,
      }));
    },
    [lastVoicePlan?.steps.length]
  );

  const handleVoicePlanComplete = useCallback(
    (plan: VoiceCommandPlan, verification: VoiceExecutionVerification) => {
      setVoiceActiveStep(null);
      if (plan.isStopCommand) {
        setPhysicsNote('Cat stopped cleanly.');
        setFullscreenCoachNote('Cat stopped cleanly.');
        return;
      }

      const proofParts: string[] = [];
      if (verification.passedPortalIds.length > 0) {
        proofParts.push(`passed through ${verification.passedPortalIds.join(', ')}`);
      }
      if (verification.landedSurfaceIds.length > 0) {
        proofParts.push(`landed on ${verification.landedSurfaceIds[verification.landedSurfaceIds.length - 1]}`);
      }

      const rewardId = plan.completedChallengeId ?? plan.voiceRewardId;
      const matchingChallenge = voiceChallenges.find(
        (vc) =>
          vc.prompt.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() ===
          plan.rawInput.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      );
      const finalRewardId = matchingChallenge?.id ?? rewardId;
      let rewardText = '';

      const firstStepTarget = plan.steps[0]?.targetId;
      const commandTargetId =
        firstStepTarget &&
        firstStepTarget !== 'companion' &&
        firstStepTarget !== 'tree' &&
        firstStepTarget !== 'stop'
          ? firstStepTarget
          : null;

      if (finalRewardId) {
        const rewardCoins = matchingChallenge?.rewardCoins ?? plan.coinReward;
        const res = onCompleteTownChallenge(finalRewardId, rewardCoins);
        advanceCityQuests({
          completedHotspotId: finalRewardId,
          commandTargetId,
          passedPortalId: verification.passedPortalIds[0] ?? null,
          standingOnSurfaceId:
            verification.landedSurfaceIds[verification.landedSurfaceIds.length - 1] ?? null,
        });
        if (!res.alreadyCompleted && (res.awardedCoins > 0 || res.awardedXp > 0)) {
          rewardText = ` · +${res.awardedXp} XP & +${res.awardedCoins} Coins!`;
        }
      } else if (commandTargetId) {
        advanceCityQuests({ commandTargetId });
      }

      onMeow('happy');
      const summary = `${plan.normalizedSentence}${proofParts.length > 0 ? ` (${proofParts.join(' & ')})` : ''}${rewardText}`;
      setVoiceSuccessBanner(summary);
      setPhysicsNote(summary);
      setFullscreenCoachNote(summary);

      setMessages((prev) => [
        ...prev.slice(-10),
        {
          id: nextMsgId(),
          role: 'coach',
          text: `Completed: ${summary}`,
          rewardCoins: rewardText ? matchingChallenge?.rewardCoins ?? plan.coinReward : undefined,
        },
      ]);
    },
    [advanceCityQuests, onCompleteTownChallenge, onMeow, voiceChallenges]
  );

  const handleRunCommand = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || !activeLocationSpec) return;

    setChatInput('');
    setInterimTranscript('');
    setVoiceCorrection(null);
    setVoiceSuccessBanner(null);
    setMessages((prev) => [
      ...prev.slice(-10),
      { id: nextMsgId(), role: 'user', text: trimmed },
    ]);

    setIsInterpreting(true);
    try {
      const plan = await interpretVoiceCommandWithAi({
        rawInput: trimmed,
        locationId: activeLocationSpec.id,
        catPos,
        companionPositions,
        aiConfig: progress.aiProviderConfig,
        serverGeminiEnabled: geminiEnabled,
      });

      if (!plan.recognized) {
        setLastVoicePlan(plan);
        setVoiceActiveStep(null);
        setCuriousTiltNonce((n) => n + 1);
        onMeow('curious');
        const hint = plan.correctionHint ?? `Try: "${activeLocationSpec.suggestedCommands[0]}"`;
        setVoiceCorrection({
          heard: trimmed,
          message: plan.coachMessage,
          hint,
        });
        setFullscreenCoachNote(`${plan.coachMessage} ${hint}`);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: `${plan.coachMessage} ${hint}`,
            formula: plan.vectorFormula,
          },
        ]);
        return;
      }

      // Special Coral Ball pickup/drop uses the ball-carry sequence cleanly
      if (plan.steps.length === 1 && plan.steps[0].motion === 'pickAndPlace') {
        const legacyBallCmd = parseCatTownCommand('Put the ball in the box', {
          catPos,
          locationId: activeLocationSpec.id,
          activeChallengeHotspotId: activeHotspot?.id ?? null,
        });
        setLastExecutedCommand(legacyBallCmd);
        setCommandRequest((prev) => ({
          command: legacyBallCmd,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        onMeow('happy');
        onSpeak(legacyBallCmd.normalizedSentence);
        setFullscreenCoachNote(legacyBallCmd.coachMessage);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: legacyBallCmd.coachMessage,
            formula: legacyBallCmd.vectorFormula,
          },
        ]);
        return;
      }

      setLastVoicePlan(plan);
      setLastExecutedCommand(null);
      if (plan.steps[0]?.matchedHotspotId) {
        const hs = ALL_TOWN_HOTSPOTS.find((h) => h.id === plan.steps[0].matchedHotspotId);
        if (hs) setActiveHotspot(hs);
      }

      if (!plan.isStopCommand) {
        setVoiceActiveStep({
          index: 0,
          total: plan.steps.length,
          step: plan.steps[0],
        });
        onSpeak(plan.normalizedSentence);
      } else {
        setVoiceActiveStep(null);
      }

      setVoiceCommandRequest((prev) => ({
        plan,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      setPhysicsNote(plan.coachMessage);
      setFullscreenCoachNote(plan.coachMessage);
      setMessages((prev) => [
        ...prev.slice(-10),
        {
          id: nextMsgId(),
          role: 'coach',
          text: plan.coachMessage,
          formula: plan.vectorFormula,
          source: plan.source === 'ai' ? 'gemini' : 'local',
        },
      ]);
    } finally {
      setIsInterpreting(false);
    }
  };

  runCommandRef.current = handleRunCommand;

  const handleToggleVoiceMic = useCallback(() => {
    if (!speechCtor) {
      setMicFallbackNote(
        'Microphone speech recognition is not supported in this browser — type your command below!'
      );
      return;
    }

    if (isListeningMic) {
      recognitionRef.current?.stop();
      setIsListeningMic(false);
      return;
    }

    try {
      const recognition = new speechCtor();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      let latestHeard = '';

      recognition.onresult = (event: TownSpeechEventLike) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          combined += r?.[0]?.transcript ?? '';
          if (r?.isFinal) hasFinal = true;
        }
        const cleaned = combined.trim();
        latestHeard = cleaned;
        setInterimTranscript(cleaned);
        if (hasFinal && cleaned) {
          setChatInput(cleaned);
        }
      };

      recognition.onerror = (ev) => {
        setIsListeningMic(false);
        setInterimTranscript('');
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setMicFallbackNote('Microphone permission denied — use the text input fallback below.');
        } else {
          setMicFallbackNote('Voice capture paused — speak again or type your command.');
        }
      };

      recognition.onend = () => {
        setIsListeningMic(false);
        const finalPhrase = latestHeard.trim();
        setInterimTranscript('');
        if (finalPhrase) {
          void runCommandRef.current(finalPhrase);
        }
      };

      recognitionRef.current = recognition;
      setMicFallbackNote(null);
      setVoiceCorrection(null);
      setInterimTranscript('');
      setIsListeningMic(true);
      recognition.start();
    } catch {
      setIsListeningMic(false);
      setMicFallbackNote('Could not access microphone right now — type your command instead.');
    }
  }, [isListeningMic, speechCtor]);

  const handleStopVoiceMotion = useCallback(() => {
    if (isListeningMic) {
      recognitionRef.current?.abort();
      setIsListeningMic(false);
      setInterimTranscript('');
    }
    void runCommandRef.current('Stop');
  }, [isListeningMic]);

  const handleCommandComplete = useCallback(
    (cmd: ParsedCatTownCommand) => {
      advanceCityQuests({
        completedHotspotId: cmd.completedChallengeId ?? null,
        commandTargetId: cmd.targetId,
      });
      if (!cmd.completedChallengeId) return;
      const hs = ALL_TOWN_HOTSPOTS.find((h) => h.id === cmd.completedChallengeId);
      const reward = hs?.coinReward ?? 15;
      const res = onCompleteTownChallenge(cmd.completedChallengeId, reward);
      if (!res.alreadyCompleted && res.awardedCoins > 0) {
        onMeow('happy');
        const winMsg = `Challenge complete! Earned +${res.awardedCoins} Coins and +${res.awardedXp} XP.`;
        setFullscreenCoachNote(winMsg);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: winMsg,
            rewardCoins: res.awardedCoins,
          },
        ]);
      }
    },
    [advanceCityQuests, onCompleteTownChallenge, onMeow]
  );

  const setTouchMove = (x: number, z: number) => {
    touchVectorRef.current.x = x;
    touchVectorRef.current.z = z;
  };

  const filteredLocations = useMemo(
    () => filterLocationsByLevel(levelFilter),
    [levelFilter]
  );

  const coins = progress.coins ?? 60;
  const personaLabel =
    progress.activeCatPersona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat';

  // =========================================================================
  // STEP 1: CAT TOWN LOCATION HUB
  // =========================================================================
  if (!activeLocationSpec) {
    const visitedCount = TOWN_LOCATIONS.filter((l) => visitedIds.includes(l.id)).length;
    const grandSolvedCount = GRAND_WORLD_SPEC.hotspots.filter((h) =>
      completedIds.includes(h.id)
    ).length;
    const grandTotalCount = GRAND_WORLD_SPEC.hotspots.length;
    const grandThumb = thumbnails['grand-world'];
    const grandAllDone = grandSolvedCount === grandTotalCount && grandTotalCount > 0;

    return (
      <div className="space-y-6" data-testid="cat-town-view">
        {/* Hub Top Header */}
        <header className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <Compass className="w-6 h-6 text-emerald-600 shrink-0" />
              Meowland · 3D Neighborhood Worlds
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 tabular-nums">
              {guestNickname ? `${guestNickname} · ` : ''}
              {completedIds.length}/{ALL_TOWN_HOTSPOTS.length} challenges solved ·{' '}
              {visitedCount}/{TOWN_LOCATIONS.length} neighborhoods explored · {personaLabel}
              {equippedOutfits.length > 0 ? ` · ${equippedOutfits.length} equipped` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <span
              data-testid="town-coin-balance"
              className="min-h-[42px] sm:min-h-[40px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins}
            </span>

            <button
              type="button"
              data-testid="town-meow-btn"
              onClick={() => onMeow('friendly')}
              className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700" />
              Meow
            </button>

            <button
              type="button"
              data-testid="town-open-shop"
              onClick={onOpenOutfitShop}
              className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#6ED3A7]" />
              Outfit Shop
            </button>
          </div>
        </header>

        {/* Featured Hero Card: Meowland · Grand Open World */}
        <section
          data-testid="town-grand-world-hero"
          aria-label="Meowland Grand Open World"
          className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 transition-colors overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[260px] bg-[#eef5f1] border-b lg:border-b-0 lg:border-r border-slate-100 overflow-hidden">
            {grandThumb ? (
              <img
                src={grandThumb}
                alt="Meowland Grand Open World 3D diorama preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <Compass className="w-8 h-8 text-emerald-600 mb-2" />
                <span className="text-xs font-semibold text-slate-700">
                  Meowland Grand Open World 3D Diorama
                </span>
              </div>
            )}

            <span
              className={`absolute top-3.5 left-3.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-wide ${
                LEVEL_BADGE_STYLES[GRAND_WORLD_SPEC.level] ??
                'bg-slate-900 text-white border-slate-700'
              }`}
            >
              {GRAND_WORLD_SPEC.level}
            </span>

            <span
              data-testid="town-grand-world-progress"
              className={`absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums inline-flex items-center gap-1 ${
                grandAllDone
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/95 text-slate-800 border border-slate-200'
              }`}
            >
              {grandAllDone && <CheckCircle2 className="w-3 h-3" />}
              {grandSolvedCount}/{grandTotalCount} solved
            </span>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 tabular-nums">
                Expanded Open World · 4 Connected Districts · Quests &amp; Friends
              </p>
              <h2 className="font-display text-2xl sm:text-[26px] font-bold text-slate-900 leading-tight [text-wrap:balance]">
                {GRAND_WORLD_SPEC.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {GRAND_WORLD_SPEC.description}
              </p>
              <p className="text-xs font-medium text-slate-500 pt-0.5">
                Fountain Plaza · Cat Café Quarter · Sunny Park &amp; Tunnel · Arch &amp; Promenade
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
                <Mic className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate font-medium">
                  Speak to Move · Real 3D collisions, portals &amp; climbing physics
                </span>
              </div>

              <button
                type="button"
                data-testid="town-enter-grand-world"
                onClick={() => enterLocation('grand-world')}
                className="w-full sm:w-auto min-h-[46px] sm:min-h-[44px] px-5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                Enter Grand Open World
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* CEFR Difficulty Level Filter Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-3"
          role="region"
          aria-label="Filter Meowland locations by CEFR difficulty"
        >
          <div className="flex flex-wrap items-center gap-2">
            {TOWN_LEVEL_FILTERS.map((f) => {
              const active = levelFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`town-filter-${f.id}`}
                  onClick={() => setLevelFilter(f.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-slate-500 tabular-nums">
            Showing {filteredLocations.length} of {TOWN_LOCATIONS.length} standalone 3D worlds
          </p>
        </div>

        {/* Location Card Grid */}
        <div
          data-testid="town-location-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredLocations.map((loc) => {
            const solvedInLoc = loc.hotspots.filter((h) => completedIds.includes(h.id)).length;
            const totalInLoc = loc.hotspots.length;
            const allDone = solvedInLoc === totalInLoc && totalInLoc > 0;
            const thumb = thumbnails[loc.id];
            const isDarkScene = loc.atmosphere !== 'day';

            return (
              <button
                key={loc.id}
                type="button"
                data-testid={`town-location-card-${loc.id}`}
                onClick={() => enterLocation(loc.id)}
                className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-md overflow-hidden flex flex-col transition-all"
              >
                {/* 3D Preview Thumbnail */}
                <div
                  className={`relative w-full aspect-[5/3] overflow-hidden border-b border-slate-100 ${
                    isDarkScene ? 'bg-slate-900' : 'bg-[#eef5f1]'
                  }`}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`${loc.title} 3D diorama preview`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                      <MapPin
                        className={`w-7 h-7 mb-1.5 ${
                          isDarkScene ? 'text-amber-300' : 'text-emerald-600'
                        }`}
                      />
                      <span
                        className={`text-xs font-semibold ${
                          isDarkScene ? 'text-slate-200' : 'text-slate-700'
                        }`}
                      >
                        {loc.shortName} 3D World
                      </span>
                    </div>
                  )}

                  {/* Level Badge */}
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-wide shadow-xs ${
                      LEVEL_BADGE_STYLES[loc.level] ??
                      'bg-white text-slate-800 border-slate-200'
                    }`}
                  >
                    {loc.level}
                  </span>

                  {/* Challenge Progress Badge */}
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums shadow-xs inline-flex items-center gap-1 ${
                      allDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/95 text-slate-800 border border-slate-200'
                    }`}
                  >
                    {allDone && <CheckCircle2 className="w-3 h-3" />}
                    {solvedInLoc}/{totalInLoc} solved
                  </span>
                </div>

                {/* Location Metadata */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                      {loc.title}
                    </h2>
                    <p className="text-xs font-semibold text-emerald-700">
                      {loc.focusLabel}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {loc.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {loc.grammarTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <span className="text-xs font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                      Enter World
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: STANDALONE 3D LOCATION GAMEPLAY (+ FULL-SCREEN IMMERSIVE MODE)
  // =========================================================================
  const solvedInActive = activeLocationSpec.hotspots.filter((h) =>
    completedIds.includes(h.id)
  ).length;
  const totalInActive = activeLocationSpec.hotspots.length;

  const touchDpadPad = (
    <div
      className="grid grid-cols-3 gap-1.5 w-[138px] shrink-0 select-none touch-none"
      aria-label="On-screen movement controls"
    >
      <div />
      <button
        type="button"
        aria-label="Move forward"
        onPointerDown={() => setTouchMove(0, -1)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowUp className="w-4 h-4" />
      </button>
      <div />
      <button
        type="button"
        aria-label="Move left"
        onPointerDown={() => setTouchMove(-1, 0)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Move backward"
        onPointerDown={() => setTouchMove(0, 1)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowDown className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Move right"
        onPointerDown={() => setTouchMove(1, 0)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:bg-emerald-100 text-slate-800 flex items-center justify-center shadow-xs"
      >
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );

  const isGrandWorld = activeLocationSpec.id === 'grand-world';
  const currentDistrict = isGrandWorld ? getGrandWorldDistrictAt(catPos) : null;
  const completedQuestsCount = cityQuests.completedQuestIds.length;

  const handleJumpToDistrict = (district: GrandWorldDistrictSpec) => {
    setFocusDestination((prev) => ({
      pos: { ...district.spawnPoint },
      yaw: district.spawnYaw,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setCatPos({ ...district.spawnPoint });
    advanceCityQuests({ pos: district.spawnPoint });
    onMeow('curious');
    setPhysicsNote(`Entered ${district.title} — ${district.subtitle}.`);
  };

  const handleCopyInviteCode = () => {
    if (!mp.activeRoomId || typeof navigator === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(mp.activeRoomId)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedRoomCode(true);
    window.setTimeout(() => setCopiedRoomCode(false), 2000);
  };

  // Unified Standalone Location Split View + Full-Screen Immersive Mode (single CatTownStage mount)
  return (
    <div
      data-testid={isFullscreen ? 'cat-town-fullscreen' : 'cat-town-view'}
      className={isFullscreen ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col' : 'space-y-3 sm:space-y-4'}
    >
      {/* Standalone Location Top Bar (normal mode) */}
      {!isFullscreen && (
        <header className="bg-white rounded-2xl border border-slate-200 px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="town-back-to-locations"
              onClick={exitToHub}
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Locations</span>
              <span className="sm:hidden">Back</span>
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-base sm:text-xl font-bold text-slate-900 truncate">
                  {activeLocationSpec.title}
                </h1>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                    LEVEL_BADGE_STYLES[activeLocationSpec.level] ??
                    'bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  {activeLocationSpec.level}
                </span>
                <span className="sm:hidden text-[11px] font-bold text-emerald-700 tabular-nums">
                  {solvedInActive}/{totalInActive}
                </span>
              </div>
              <p className="hidden sm:block text-xs text-slate-500 mt-0.5 tabular-nums">
                {guestNickname ? `${guestNickname} · ` : ''}
                {solvedInActive}/{totalInActive} challenges solved here
                {currentDistrict ? ` · ${currentDistrict.title}` : ` · ${activeLocationSpec.focusLabel}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="town-coin-balance"
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins}
            </span>

            {isGrandWorld && (
              <>
                <button
                  type="button"
                  data-testid="town-quests-toggle"
                  onClick={() =>
                    setGrandSidePanel((cur) => (cur === 'quests' ? null : 'quests'))
                  }
                  aria-expanded={grandSidePanel === 'quests'}
                  className={`hidden lg:inline-flex min-h-[36px] px-3 rounded-xl border text-xs font-semibold items-center gap-1.5 whitespace-nowrap transition-colors ${
                    grandSidePanel === 'quests'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  Quests {completedQuestsCount}/{GRAND_WORLD_QUESTS.length}
                </button>

                <button
                  type="button"
                  data-testid="town-friends-toggle"
                  onClick={() =>
                    setGrandSidePanel((cur) => (cur === 'friends' ? null : 'friends'))
                  }
                  aria-expanded={grandSidePanel === 'friends'}
                  className={`hidden lg:inline-flex min-h-[36px] px-3 rounded-xl border text-xs font-semibold items-center gap-1.5 whitespace-nowrap transition-colors ${
                    grandSidePanel === 'friends' || mp.activeRoomId || mp.demoBuddyActive
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-[#6ED3A7]" />
                  <span>
                    {mp.remotePlayers.length > 0
                      ? `Friends · ${mp.remotePlayers.length}`
                      : 'Play with Friends'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              data-testid="town-meow-btn"
              onClick={() => onMeow('friendly')}
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700" />
              Meow
            </button>

            <button
              type="button"
              data-testid="town-open-shop"
              onClick={onOpenOutfitShop}
              className="min-h-[40px] lg:min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Outfit Shop</span>
              <span className="sm:hidden">Shop</span>
            </button>

            <button
              type="button"
              data-testid="town-fullscreen-btn"
              onClick={() => setIsFullscreen(true)}
              className="flex-1 sm:flex-initial min-h-[40px] lg:min-h-[36px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#6ED3A7]" />
              Full Screen
            </button>
          </div>
        </header>
      )}

      {/* Grand Open World District Compass & Quick-Jump Strip */}
      {!isFullscreen && isGrandWorld && (
        <nav
          data-testid="town-district-compass"
          aria-label="City districts quick navigation"
          className="bg-white rounded-2xl border border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1 shrink-0 pr-1">
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            Districts
          </span>
          {GRAND_WORLD_DISTRICTS.map((d) => {
            const active = currentDistrict?.id === d.id;
            const visited = cityQuests.visitedDistrictIds.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                data-testid={`town-district-${d.id}`}
                onClick={() => handleJumpToDistrict(d)}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300'
                }`}
              >
                <span>{d.shortName}</span>
                {visited && !active && (
                  <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                )}
              </button>
            );
          })}
          {questToast && (
            <span
              data-testid="town-quest-toast"
              className="ml-auto px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-900 whitespace-nowrap shrink-0"
            >
              {questToast}
            </span>
          )}
        </nav>
      )}

      {/* Main Split View / Fullscreen Stage */}
      <div
        className={
          isFullscreen
            ? 'flex-1 flex flex-col min-h-0'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-start'
        }
      >
        <div
          className={
            isFullscreen ? 'flex-1 flex flex-col min-h-0' : 'lg:col-span-8 space-y-2.5 sm:space-y-3'
          }
        >
          <div
            className={
              isFullscreen ? 'flex-1 min-h-0' : 'h-[265px] sm:h-[400px] lg:h-[540px]'
            }
          >
            <CatTownStage
              key={activeLocationSpec.id}
              locationId={activeLocationSpec.id}
              catPersona={progress.activeCatPersona ?? 'classic'}
              equippedOutfits={equippedOutfits}
              professorAccessories={progress.professorAccessories}
              reducedMotion={progress.reducedMotion}
              playbackRate={playbackRate}
              activeHotspotId={activeHotspot?.id ?? null}
              commandRequest={commandRequest}
              voiceCommandRequest={voiceCommandRequest}
              curiousTiltNonce={curiousTiltNonce}
              jumpNonce={jumpNonce}
              resetNonce={resetNonce}
              touchVectorRef={touchVectorRef}
              isFullscreen={isFullscreen}
              focusDestination={focusDestination}
              remotePlayers={isGrandWorld ? mp.remotePlayers : []}
              chatBubblesByPlayer={isGrandWorld ? mp.chatBubblesByPlayer : {}}
              gatherSpot={isGrandWorld ? mp.activeGatherSpot : null}
              gatherArrived={isGrandWorld ? mp.gatherArrived : false}
              onReachGatherSpot={isGrandWorld ? mp.reportGatherReached : undefined}
              onEmitMultiplayerMove={isGrandWorld ? mp.sendMove : undefined}
              onSelectHotspot={handleSelectHotspot}
              onPropClick={handlePropClick}
              onNpcInteract={handleNpcInteract}
              onSampleState={handleSampleState}
              onPhysicsEvent={handlePhysicsEvent}
              onCommandComplete={handleCommandComplete}
              onVoiceStepProgress={handleVoiceStepProgress}
              onVoicePlanComplete={handleVoicePlanComplete}
              onCatTap={() => onMeow('happy')}
              className={isFullscreen ? 'flex-1 h-full' : ''}
            />
          </div>

          {/* Speak to Move Voice + Unified Command Bar (directly under stage!) */}
          {!isFullscreen && (
            <div className="space-y-2.5">
              {/* Unified Voice + Text Command Card */}
              <section
                data-testid="town-voice-hud"
                aria-label="Speak to Move voice and text command controls"
                className="bg-white rounded-2xl border border-slate-200 px-3.5 py-3 sm:px-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      data-testid="town-voice-mic-btn"
                      onClick={handleToggleVoiceMic}
                      aria-pressed={isListeningMic}
                      className={`min-h-[44px] lg:min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                        isListeningMic
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {isListeningMic ? (
                        <>
                          <MicOff className="w-4 h-4 text-white" />
                          <span>Listening... Stop</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4 text-[#6ED3A7]" />
                          <span>{micSupported ? 'Speak to Move' : 'Mic Unavailable'}</span>
                        </>
                      )}
                    </button>

                    {(isListeningMic || voiceActiveStep) && (
                      <button
                        type="button"
                        data-testid="town-voice-stop-btn"
                        onClick={handleStopVoiceMotion}
                        className="min-h-[44px] lg:min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Square className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
                        Stop
                      </button>
                    )}

                    {/* Audio Listening Waveform Bars (only while actively listening) */}
                    {isListeningMic && (
                      <div
                        aria-hidden="true"
                        className="flex items-end gap-0.5 h-5 px-1.5"
                      >
                        {[0.55, 0.95, 0.7, 1.0, 0.6].map((h, idx) => (
                          <span
                            key={idx}
                            className={`w-1 rounded-sm bg-emerald-500 ${
                              progress.reducedMotion ? '' : 'animate-bounce'
                            }`}
                            style={{
                              height: `${Math.round(h * 16)}px`,
                              animationDelay: `${idx * 90}ms`,
                              animationDuration: '650ms',
                            }}
                          />
                        ))}
                      </div>
                    )}

                    <div className="min-w-0 hidden sm:block">
                      {isListeningMic ? (
                        <p
                          data-testid="town-voice-interim"
                          className="text-xs font-semibold text-emerald-800 truncate"
                        >
                          {interimTranscript
                            ? `"${interimTranscript}"`
                            : 'Listening in English — say e.g. "Walk through the arch"...'}
                        </p>
                      ) : voiceActiveStep ? (
                        <p
                          data-testid="town-voice-step-progress"
                          className="text-xs font-semibold text-slate-900 truncate"
                        >
                          Step {voiceActiveStep.index + 1}/{voiceActiveStep.total}:{' '}
                          {voiceActiveStep.step.sentence}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-600 truncate">
                          Speak English commands or type below — real 3D collision &amp; climbing physics active.
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="town-voice-hints-toggle"
                    onClick={() => setShowVoiceHints((v) => !v)}
                    className="min-h-[40px] lg:min-h-[34px] px-3 rounded-xl lg:rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0"
                  >
                    {showVoiceHints ? 'Hide Challenge' : 'Voice Challenge'}
                  </button>
                </div>

                {/* Live status on <sm */}
                {(isListeningMic || voiceActiveStep) && (
                  <p className="sm:hidden text-xs font-semibold text-emerald-800 truncate">
                    {isListeningMic
                      ? interimTranscript
                        ? `"${interimTranscript}"`
                        : 'Listening in English...'
                      : voiceActiveStep
                        ? `Step ${voiceActiveStep.index + 1}/${voiceActiveStep.total}: ${voiceActiveStep.step.sentence}`
                        : ''}
                  </p>
                )}

                {/* Unified Text Command Input + Jump directly beneath 3D stage */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleRunCommand(chatInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    data-testid="town-chat-input"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Command cat, e.g. "${activeLocationSpec.suggestedCommands[0]}"`}
                    aria-label="Enter an English cat command"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    data-testid="town-chat-submit"
                    disabled={isInterpreting || !chatInput.trim()}
                    aria-label="Send command"
                    className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Go</span>
                  </button>
                  <button
                    type="button"
                    data-testid="town-jump-btn"
                    onClick={() => setJumpNonce((n) => n + 1)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    Hop
                  </button>
                </form>

                {/* Live Suggested Voice Challenge (level-adapted A1/A2/B1 from Settings) */}
                {showVoiceHints && activeVoiceChallenge && (
                  <div
                    data-testid="town-voice-challenge"
                    className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                        Voice Directive · {voiceLevel}
                      </p>
                      <p className="text-xs font-semibold text-slate-900">
                        Say: &ldquo;{activeVoiceChallenge.prompt}&rdquo;
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {activeVoiceChallenge.hint}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="town-voice-try-challenge"
                      onClick={() => void handleRunCommand(activeVoiceChallenge.prompt)}
                      className="w-full sm:w-auto min-h-[40px] lg:min-h-[34px] px-3 rounded-xl lg:rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      Run Example (+{activeVoiceChallenge.rewardCoins}c)
                    </button>
                  </div>
                )}

                {micFallbackNote && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    {micFallbackNote}
                  </p>
                )}

                {/* Subtle Grammar / Preposition Correction Card */}
                {voiceCorrection && (
                  <div
                    data-testid="town-voice-correction"
                    className="rounded-xl bg-amber-50/90 border border-amber-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {voiceCorrection.message}
                      </p>
                      <p className="text-amber-900 font-medium mt-0.5">
                        {voiceCorrection.hint}
                      </p>
                    </div>
                  </div>
                )}

                {voiceSuccessBanner && !voiceCorrection && (
                  <div
                    data-testid="town-voice-status"
                    className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{voiceSuccessBanner}</span>
                  </div>
                )}
              </section>

              {/* Mobile Collapsible Drawers Bar (<lg): D-Pad, Tasks, Coach, plus Quests & Friends in Grand World */}
              <div className={`lg:hidden grid gap-2 ${isGrandWorld ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-3'}`}>
                <button
                  type="button"
                  data-testid="town-dpad-toggle"
                  onClick={() => setMobileDpadOpen((v) => !v)}
                  aria-expanded={mobileDpadOpen}
                  className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mobileDpadOpen
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>D-Pad</span>
                </button>

                <button
                  type="button"
                  data-testid="town-mobile-hotspots-toggle"
                  onClick={() =>
                    setMobileDrawerTab((cur) => (cur === 'hotspots' ? null : 'hotspots'))
                  }
                  aria-expanded={mobileDrawerTab === 'hotspots'}
                  className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mobileDrawerTab === 'hotspots'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="truncate">
                    Tasks {solvedInActive}/{totalInActive}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="town-mobile-coach-toggle"
                  onClick={() =>
                    setMobileDrawerTab((cur) => (cur === 'coach' ? null : 'coach'))
                  }
                  aria-expanded={mobileDrawerTab === 'coach'}
                  className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mobileDrawerTab === 'coach'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Coach ({messages.length})</span>
                </button>

                {isGrandWorld && (
                  <>
                    <button
                      type="button"
                      data-testid="town-mobile-quests-toggle"
                      onClick={() =>
                        setMobileDrawerTab((cur) => (cur === 'quests' ? null : 'quests'))
                      }
                      aria-expanded={mobileDrawerTab === 'quests'}
                      className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        mobileDrawerTab === 'quests'
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <Award className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        Quests {completedQuestsCount}/{GRAND_WORLD_QUESTS.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="town-mobile-friends-toggle"
                      onClick={() =>
                        setMobileDrawerTab((cur) => (cur === 'friends' ? null : 'friends'))
                      }
                      aria-expanded={mobileDrawerTab === 'friends'}
                      className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors col-span-2 sm:col-span-1 ${
                        mobileDrawerTab === 'friends'
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <Users className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {mp.remotePlayers.length > 0
                          ? `Friends (${mp.remotePlayers.length})`
                          : 'Friends'}
                      </span>
                    </button>
                  </>
                )}
              </div>

              {/* Touch D-Pad + Trajectory Formula + Slow-Mo (collapsible on <lg, always open on lg+) */}
              <div
                className={`${
                  mobileDpadOpen ? 'flex' : 'hidden lg:flex'
                } bg-white rounded-2xl border border-slate-200 px-3.5 py-3 sm:px-4 flex-wrap items-center justify-between gap-3 text-xs`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {touchDpadPad}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-slate-900 line-clamp-2 sm:truncate">
                        {lastVoicePlan?.recognized
                          ? lastVoicePlan.normalizedSentence
                          : lastExecutedCommand
                            ? lastExecutedCommand.normalizedSentence
                            : physicsNote ?? coachPromptState.prompt}
                      </span>
                    </div>
                    {(lastVoicePlan?.recognized || lastExecutedCommand) && (
                      <code className="hidden sm:inline-block font-mono text-[11px] bg-slate-50 border border-slate-200 rounded-md px-2 py-0.5 text-emerald-800">
                        {lastVoicePlan?.recognized
                          ? lastVoicePlan.vectorFormula
                          : lastExecutedCommand?.vectorFormula}
                      </code>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="town-slowmo-btn"
                    onClick={() => setPlaybackRate((r) => cycleSlowMoPlaybackRate(r))}
                    title="Toggle Slow-Mo physics playback speed"
                    className={`min-h-[42px] lg:min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                      playbackRate < 1
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Gauge className="w-3.5 h-3.5 text-emerald-700" />
                    {formatPlaybackRateLabel(playbackRate)}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Unobstructed Ultra-Slim Floating HUD (fullscreen mode only) */}
        {isFullscreen && (
          <div className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-2.5 sm:p-4">
            {/* Slim Single-Row Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  data-testid="town-back-to-locations"
                  onClick={exitToHub}
                  className="min-h-[40px] lg:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-white/95 border border-slate-200 hover:bg-white text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Back to Locations</span>
                  <span className="sm:hidden">Back</span>
                </button>

                <div className="rounded-xl bg-white/95 border border-slate-200 px-2.5 py-1.5 shadow-sm flex items-center gap-1.5 text-xs min-w-0">
                  <span className="font-bold text-slate-900 truncate max-w-[115px] sm:max-w-none">
                    <span className="sm:hidden">{activeLocationSpec.shortName}</span>
                    <span className="hidden sm:inline">{activeLocationSpec.title}</span>
                  </span>
                  <span
                    className={`hidden sm:inline-block px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${
                      LEVEL_BADGE_STYLES[activeLocationSpec.level] ?? 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {activeLocationSpec.level}
                  </span>
                  <span className="text-emerald-700 font-bold tabular-nums shrink-0">
                    {solvedInActive}/{totalInActive}
                  </span>
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="town-meow-btn"
                  onClick={() => onMeow('friendly')}
                  aria-label="Meow"
                  className="min-w-[40px] min-h-[40px] lg:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-white/95 border border-slate-200 hover:bg-white text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <Cat className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-700" />
                  <span className="hidden sm:inline">Meow</span>
                </button>

                <button
                  type="button"
                  data-testid="town-exit-fullscreen-btn"
                  onClick={() => setIsFullscreen(false)}
                  className="min-h-[40px] lg:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-[#6ED3A7]" />
                  <span className="hidden sm:inline">Exit Full Screen</span>
                  <span className="sm:hidden">Exit</span>
                </button>
              </div>
            </div>

            {/* Bottom Floating HUD: Optional D-Pad + Slim Command Dock */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div
                className={`pointer-events-auto ${
                  fullscreenDpadOpen ? 'flex' : 'hidden lg:flex'
                } items-center gap-2 bg-white/95 border border-slate-200 rounded-2xl p-2 shadow-sm self-start`}
              >
                {touchDpadPad}
              </div>

              <div className="pointer-events-auto w-full sm:max-w-md lg:max-w-lg space-y-1.5 ml-auto">
                {/* Collapsible Hotspot Details Popover (collapsed by default so canvas stays open) */}
                {fullscreenHotspotsOpen && (
                  <div className="bg-white/95 border border-slate-200 rounded-2xl p-2.5 shadow-md space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {activeLocationSpec.hotspots.map((hs) => {
                          const active = activeHotspot?.id === hs.id;
                          const done = completedIds.includes(hs.id);
                          return (
                            <button
                              key={hs.id}
                              type="button"
                              onClick={() => handleSelectHotspot(hs)}
                              className={`min-h-[32px] px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                active
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {done && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                              {hs.verbTag} {hs.prepositionTag}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => setFullscreenHotspotsOpen(false)}
                        aria-label="Close hotspot details"
                        className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {activeHotspot && (
                      <div className="text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                        <InteractiveText
                          text={activeHotspot.sentence}
                          showRussian={progress.showRussian}
                          onSpeak={onSpeak}
                          onMeow={() => onMeow('curious')}
                        />
                      </div>
                    )}

                    {fullscreenCoachNote && (
                      <p className="text-[11px] font-medium text-emerald-800 truncate">
                        {interimTranscript ? `Listening: "${interimTranscript}"` : fullscreenCoachNote}
                      </p>
                    )}
                  </div>
                )}

                {/* Slim Always-Accessible Floating Command Dock */}
                <div className="bg-white/95 border border-slate-200 rounded-2xl p-2 shadow-sm space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5 overflow-x-auto">
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid="town-fullscreen-dpad-toggle"
                        onClick={() => setFullscreenDpadOpen((v) => !v)}
                        className={`lg:hidden min-h-[36px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                          fullscreenDpadOpen
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                        D-Pad
                      </button>
                      <button
                        type="button"
                        data-testid="town-jump-btn"
                        onClick={() => setJumpNonce((n) => n + 1)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-[11px] font-bold whitespace-nowrap"
                      >
                        Jump
                      </button>
                      <button
                        type="button"
                        data-testid="town-slowmo-btn"
                        onClick={() => setPlaybackRate((r) => cycleSlowMoPlaybackRate(r))}
                        className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold whitespace-nowrap"
                      >
                        {formatPlaybackRateLabel(playbackRate)}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid="town-fullscreen-hotspots-toggle"
                        onClick={() => setFullscreenHotspotsOpen((v) => !v)}
                        className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                          fullscreenHotspotsOpen
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <MapPin className="w-3 h-3 text-amber-500" />
                        <span>
                          {activeHotspot
                            ? `${activeHotspot.verbTag} ${activeHotspot.prepositionTag}`
                            : 'Tasks'}
                        </span>
                        <ChevronUp
                          className={`w-3 h-3 transition-transform ${
                            fullscreenHotspotsOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {activeHotspot && (
                        <button
                          type="button"
                          data-testid="town-try-hotspot-btn"
                          onClick={() => handleRunCommand(activeHotspot.tryCommand)}
                          className="min-h-[36px] px-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-[11px] font-bold whitespace-nowrap"
                        >
                          Try It
                        </button>
                      )}
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleRunCommand(chatInput);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <button
                      type="button"
                      data-testid="town-voice-mic-btn"
                      onClick={handleToggleVoiceMic}
                      aria-label={isListeningMic ? 'Stop listening' : 'Speak to Move'}
                      className={`min-w-[40px] min-h-[40px] px-2 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors ${
                        isListeningMic
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    <input
                      type="text"
                      data-testid="town-chat-input"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onFocus={() => {
                        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                          setFullscreenHotspotsOpen(false);
                          setFullscreenDpadOpen(false);
                        }
                      }}
                      placeholder={`Try "${activeLocationSpec.suggestedCommands[0]}"`}
                      aria-label="Enter an English cat command"
                      className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      data-testid="town-chat-submit"
                      disabled={isInterpreting || !chatInput.trim()}
                      aria-label="Send command"
                      className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Side Panel: City Quests, Friends Multiplayer, Location Hotspots & Action Chat (normal mode) */}
        {!isFullscreen && (
          <div className="lg:col-span-4 space-y-4 min-w-0">
            {/* Grand Open World: City Quests Panel */}
            {isGrandWorld && (
              <section
                data-testid="town-city-quests-panel"
                className={`${
                  mobileDrawerTab === 'quests' || grandSidePanel === 'quests'
                    ? 'block'
                    : 'hidden'
                } bg-white rounded-2xl border border-slate-200 overflow-hidden`}
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <h2 className="font-display text-sm font-bold text-slate-900">
                        City Quests · {completedQuestsCount}/{GRAND_WORLD_QUESTS.length}
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Explore all 4 districts &amp; earn bonus Coins + XP
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setGrandSidePanel(null);
                      if (mobileDrawerTab === 'quests') setMobileDrawerTab(null);
                    }}
                    aria-label="Close city quests"
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-3.5 space-y-3 max-h-[380px] overflow-y-auto">
                  {GRAND_WORLD_QUESTS.map((quest) => {
                    const done = cityQuests.completedQuestIds.includes(quest.id);
                    const doneSteps = quest.steps.filter((s) =>
                      cityQuests.completedStepIds.includes(s.id)
                    ).length;
                    return (
                      <div
                        key={quest.id}
                        className={`rounded-xl border p-3 space-y-2 ${
                          done
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">
                              {quest.title} · {quest.level}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-0.5">{quest.summary}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                              done
                                ? 'bg-emerald-600 text-white'
                                : 'bg-amber-50 border border-amber-200 text-amber-900'
                            }`}
                          >
                            {done ? 'Complete ✓' : `+${quest.coinReward}c`}
                          </span>
                        </div>

                        <div className="space-y-1">
                          {quest.steps.map((step) => {
                            const stepDone = cityQuests.completedStepIds.includes(step.id);
                            return (
                              <div
                                key={step.id}
                                className={`rounded-lg px-2.5 py-1.5 text-[11px] flex items-start gap-2 ${
                                  stepDone
                                    ? 'bg-white text-emerald-900 border border-emerald-200'
                                    : 'bg-white text-slate-700 border border-slate-200'
                                }`}
                              >
                                <CheckCircle2
                                  className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                    stepDone ? 'text-emerald-600' : 'text-slate-300'
                                  }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold">{step.label}</p>
                                  <div className="text-slate-500">
                                    <InteractiveText
                                      text={step.cue}
                                      showRussian={progress.showRussian}
                                      onSpeak={onSpeak}
                                      onMeow={() => onMeow('curious')}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-[10px] font-semibold text-slate-500 tabular-nums">
                          Progress: {doneSteps}/{quest.steps.length} steps
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Grand Open World: Real-Time Play with Friends Multiplayer Panel */}
            {isGrandWorld && (
              <section
                data-testid="town-friends-panel"
                className={`${
                  mobileDrawerTab === 'friends' || grandSidePanel === 'friends'
                    ? 'block'
                    : 'hidden'
                } bg-white rounded-2xl border border-slate-200 overflow-hidden`}
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-bold text-slate-900 truncate">
                        Play with Friends
                      </h2>
                      <p className="text-[11px] text-slate-500 truncate">
                        {mp.connectionState === 'connected'
                          ? `Live Room: ${mp.activeRoomId} (${mp.remotePlayers.length + 1} cats)`
                          : mp.demoBuddyActive
                            ? 'Buddy Companion active (MochiFriend)'
                            : 'Share a room code to explore together'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setGrandSidePanel(null);
                      if (mobileDrawerTab === 'friends') setMobileDrawerTab(null);
                    }}
                    aria-label="Close friends panel"
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-3.5 space-y-3 text-xs">
                  {mp.roomError && (
                    <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                      {mp.roomError}
                    </p>
                  )}

                  {!mp.activeRoomId ? (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        data-testid="town-friends-create"
                        onClick={() => mp.createFriendRoom()}
                        className="w-full min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center justify-center gap-1.5"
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
                          className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono text-xs"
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
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-emerald-900 truncate">
                          Room Code: <span className="font-mono">{mp.activeRoomId}</span>
                        </p>
                        <p className="text-[11px] text-emerald-800">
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
                          onClick={handleCopyInviteCode}
                          className="min-h-[34px] px-2.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 font-semibold inline-flex items-center gap-1"
                        >
                          {copiedRoomCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedRoomCode ? 'Copied' : 'Invite'}
                        </button>
                        <button
                          type="button"
                          data-testid="town-friends-leave"
                          onClick={mp.leaveFriendRoom}
                          aria-label="Leave friend room"
                          className="min-h-[34px] px-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Practice Buddy Toggle + Gather Meetup Challenge + Emotes */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="town-friends-buddy-toggle"
                      onClick={() => mp.setDemoBuddyActive((v) => !v)}
                      className={`min-h-[36px] px-2.5 rounded-xl border font-semibold inline-flex items-center gap-1.5 ${
                        mp.demoBuddyActive
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Cat className="w-3.5 h-3.5" />
                      {mp.demoBuddyActive ? 'Buddy On' : 'Add Buddy'}
                    </button>

                    <button
                      type="button"
                      data-testid="town-friends-gather-btn"
                      onClick={mp.startGatherChallenge}
                      className="min-h-[36px] px-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 font-semibold inline-flex items-center gap-1.5"
                    >
                      <Flag className="w-3.5 h-3.5 text-amber-600" />
                      District Meetup
                    </button>

                    <button
                      type="button"
                      onClick={() => mp.sendEmote('wave')}
                      className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
                    >
                      <Hand className="w-3.5 h-3.5 text-emerald-600" />
                      Wave
                    </button>
                    <button
                      type="button"
                      onClick={() => mp.sendEmote('dance')}
                      className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
                    >
                      <Music className="w-3.5 h-3.5 text-emerald-600" />
                      Dance
                    </button>
                  </div>

                  {mp.activeGatherSpot && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-950 flex items-center justify-between gap-2">
                      <span>{mp.activeGatherSpot.prompt}</span>
                      <span className="shrink-0">
                        {mp.gatherArrived ? 'Arrived ✓' : 'Run to beacon!'}
                      </span>
                    </div>
                  )}

                  {/* Friend Chat Feed & Input */}
                  <div className="max-h-[130px] overflow-y-auto space-y-1.5 pr-1">
                    {mp.chatMessages.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        Say hello to nearby friends or turn on Practice Buddy!
                      </p>
                    ) : (
                      mp.chatMessages.slice(-8).map((m) => (
                        <div
                          key={m.id}
                          className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-800"
                        >
                          <span className="font-bold text-slate-900">{m.nickname}: </span>
                          <span>{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!friendChatInput.trim()) return;
                      mp.sendChat(friendChatInput);
                      setFriendChatInput('');
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      data-testid="town-friends-chat-input"
                      value={friendChatInput}
                      onChange={(e) => setFriendChatInput(e.target.value)}
                      placeholder="Chat with friends..."
                      className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                    />
                    <button
                      type="submit"
                      data-testid="town-friends-chat-send"
                      disabled={!friendChatInput.trim()}
                      aria-label="Send friend chat"
                      className="min-w-[38px] min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white inline-flex items-center justify-center"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </section>
            )}

            {/* Hotspots & Inspector (collapsible drawer on <lg, always visible on lg+) */}
            <div className={`${mobileDrawerTab === 'hotspots' ? 'block' : 'hidden lg:block'} space-y-3`}>
              {/* Location Hotspot Switcher */}
              <div className="flex flex-wrap items-center gap-1.5">
                {activeLocationSpec.hotspots.map((hs) => {
                  const active = activeHotspot?.id === hs.id;
                  const solved = completedIds.includes(hs.id);
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      data-testid={`town-hotspot-pill-${hs.id}`}
                      onClick={() => handleSelectHotspot(hs)}
                      className={`min-h-[40px] lg:min-h-[34px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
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

              {/* Active Hotspot Inspector Card */}
              {activeHotspot && (
                <section
                  data-testid="town-hotspot-card"
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        Physics Hotspot · {activeHotspot.verbTag} {activeHotspot.prepositionTag}
                      </p>
                      <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
                        {activeHotspot.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSpeak(activeHotspot.sentence)}
                        aria-label="Speak hotspot sentence"
                        className="min-w-[40px] min-h-[40px] lg:min-w-[32px] lg:min-h-[32px] rounded-xl lg:rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center"
                      >
                        <Volume2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                      </button>
                      <span
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums ${
                          completedIds.includes(activeHotspot.id)
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {completedIds.includes(activeHotspot.id)
                          ? 'Solved ✓'
                          : `+${activeHotspot.coinReward} Coins`}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-900">
                    <InteractiveText
                      text={activeHotspot.sentence}
                      showRussian={progress.showRussian}
                      onSpeak={onSpeak}
                      onMeow={() => onMeow('curious')}
                    />
                    <p className="text-[11px] font-normal text-slate-500 mt-1">
                      Tap any underlined word for dictionary &amp; context card.
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {progress.showRussian ? activeHotspot.ruPhysicsCue : activeHotspot.physicsCue}
                  </p>

                  <div className="flex flex-col gap-2 pt-1">
                    <code className="hidden sm:block text-[11px] font-mono text-emerald-800 bg-emerald-50/60 border border-emerald-200 rounded-md px-2.5 py-1.5 break-words">
                      {activeHotspot.vectorFormula}
                    </code>
                    <button
                      type="button"
                      data-testid="town-try-hotspot-btn"
                      onClick={() => handleRunCommand(activeHotspot.tryCommand)}
                      className="w-full min-h-[44px] lg:min-h-[38px] px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      Try It Yourself
                    </button>
                  </div>
                </section>
              )}
            </div>

            {/* Collapsible Chat Command Log + Quick Phrases + Built-in AI Coach */}
            <section
              data-testid="town-chat-console"
              className={`${
                mobileDrawerTab === 'coach' ? 'block' : 'hidden lg:block'
              } bg-white rounded-2xl border border-slate-200 overflow-hidden`}
            >
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-bold text-slate-900 truncate">
                      Action Chat &amp; AI Coach
                    </h2>
                    <p className="text-[11px] text-slate-500 truncate">
                      {geminiEnabled ? 'Gemini AI + Physics Engine' : 'Deterministic Physics Coach'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="town-chat-toggle"
                  onClick={() => setChatCollapsed((c) => !c)}
                  aria-expanded={!chatCollapsed}
                  aria-label={chatCollapsed ? 'Expand chat console' : 'Collapse chat console'}
                  className="min-w-[40px] min-h-[40px] lg:min-w-[32px] lg:min-h-[32px] rounded-xl lg:rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0"
                >
                  {chatCollapsed ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              </div>

              {!chatCollapsed && (
                <div className="p-3.5 space-y-3">
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 text-xs text-emerald-950">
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
                            ? 'bg-slate-900 text-white ml-6'
                            : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'
                        }`}
                      >
                        <InteractiveText
                          text={m.text}
                          showRussian={progress.showRussian}
                          onSpeak={onSpeak}
                          onMeow={() => onMeow('curious')}
                        />
                        {m.formula && (
                          <code className="hidden sm:block mt-1 font-mono text-[10px] text-emerald-800">
                            {m.formula}
                          </code>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Quick Action Phrases
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {coachPromptState.quickChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          data-testid={`town-chip-${chip.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                          onClick={() => handleRunCommand(chip)}
                          className="min-h-[38px] lg:min-h-[30px] px-2.5 py-1 rounded-xl lg:rounded-lg border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 text-xs font-medium text-slate-700 transition-colors"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
