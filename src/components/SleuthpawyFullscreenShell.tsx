import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  Film,
  ListChecks,
  Magnet,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  playCelebrateSound,
  playCorrectSound,
  playCubeTapPop,
  playMorphemeBlockClick,
  playWrongSound,
} from '../audio/soundEffects';
import type { SpeakOptions } from '../audio/ttsVoices';
import { useI18n } from '../context/I18nContext';
import {
  CINEMA_POV_BEATS,
  SLEUTHPAWY_CANONICAL_CASE_COUNT,
  SLEUTHPAWY_HUB_WINGS,
  SLEUTHPAWY_PHASE1_ROOMS,
  TARGET_PERIODIC_SHUFFLE_SEC,
  type SleuthpawyPhysicalTargetSpec,
  type SleuthpawyRoomBlockSpec,
  type SleuthpawyRoomId,
  type SleuthpawyWingId,
  applyFlowMiss,
  applyFlowSolve,
  computeDimmedTargetIds,
  computeShuffledTargetOrder,
  computeWingLanternProgress,
  createInitialFlowState,
  evaluateSleuthpawyBlockPick,
  getSleuthpawyRoomSpec,
  resetFlowIdle,
  rotateTargetOrder,
  stepSoftFlow,
} from '../engine/sleuthpawyRoomsEngine';
import { SLEUTHPAWY_PRACTICE_LIST, SLEUTHPAWY_PRACTICE_ROOMS } from '../engine/sleuthpawyPracticeRooms';
import { SleuthpawyRoomStage } from '../three/SleuthpawyRoomStage';
import type { StageWordAssemblyConfig } from '../three/CatStage';
import {
  CatOutfitId,
  CatPersonaId,
  SceneSpec,
  UserProgress,
} from '../types/learning';

interface SleuthpawyFullscreenShellProps {
  progress: UserProgress;
  initialCaseId?: { caseId: string; nonce: number } | null;
  stageNode?: React.ReactNode;
  catPersona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  slowMoActive?: boolean;
  onToggleSlowMo?: () => void;
  onToggleSound?: () => void;
  onSyncScene?: (scene: SceneSpec, reactionType?: 'happy' | 'oops' | 'pet') => void;
  onSyncWordAssembly?: (config: StageWordAssemblyConfig | undefined) => void;
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onSolveCase: (caseId: string, xpReward?: number) => {
    awardedXp: number;
    alreadySolved: boolean;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  };
  onSolvePracticeRoom?: (roomId: string, xpReward?: number) => {
    awardedXp: number;
    alreadySolved: boolean;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  };
  onSwitchToQuickView: () => void;
  onExit: () => void;
  onPracticeLesson?: (lessonId: string) => void;
  onRecordMistake?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
}

function resolveInitialRoomId(caseId?: string): SleuthpawyRoomId {
  if (caseId && (caseId in SLEUTHPAWY_PHASE1_ROOMS || caseId in SLEUTHPAWY_PRACTICE_ROOMS)) {
    return caseId as SleuthpawyRoomId;
  }
  return 'hub';
}

export const SleuthpawyFullscreenShell: React.FC<SleuthpawyFullscreenShellProps> = ({
  progress,
  initialCaseId,
  catPersona = 'classic',
  equippedOutfits = [],
  slowMoActive = false,
  onToggleSlowMo,
  onToggleSound,
  onSyncWordAssembly,
  onSpeak,
  onSolveCase,
  onSolvePracticeRoom,
  onSwitchToQuickView,
  onExit,
  onRecordMistake,
}) => {
  const { t } = useI18n();
  const [roomId, setRoomId] = useState<SleuthpawyRoomId>(() =>
    resolveInitialRoomId(initialCaseId?.caseId)
  );
  const [hubDrawerMode, setHubDrawerMode] = useState<'core' | 'practice'>('core');
  const [attemptNonce, setAttemptNonce] = useState(0);
  const [targetSlotOrder, setTargetSlotOrder] = useState<string[]>([]);
  const [shuffleTelegraphActive, setShuffleTelegraphActive] = useState(false);
  const [collectedBlockIds, setCollectedBlockIds] = useState<string[]>([]);
  const [wrongTargetIds, setWrongTargetIds] = useState<string[]>([]);
  const [contrastVariant, setContrastVariant] = useState<'A' | 'B'>('A');
  const [cinemaBeat, setCinemaBeat] = useState<'see' | 'look' | 'watch'>('see');
  const [cinemaVisitedBeats, setCinemaVisitedBeats] = useState<string[]>(['see']);
  const [cinemaBonusWatched, setCinemaBonusWatched] = useState(false);
  const [roomSolved, setRoomSolved] = useState(false);
  const [lastSolvedReward, setLastSolvedReward] = useState<{
    awardedXp: number;
    alreadySolved: boolean;
  } | null>(null);
  const [spillNonce, setSpillNonce] = useState(0);
  const [bouncedBlockNonce, setBouncedBlockNonce] = useState<{
    blockId: string;
    nonce: number;
  } | null>(null);
  const [shakeTargetNonce, setShakeTargetNonce] = useState<{
    targetId: string;
    nonce: number;
  } | null>(null);
  const [flow, setFlow] = useState(() => createInitialFlowState());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const telegraphTimerRef = useRef<number | null>(null);
  const missShuffleTimerRef = useRef<number | null>(null);
  const pointerDownActiveRef = useRef(false);
  const lastTapMsRef = useRef(0);
  const enteringDoorIdRef = useRef<SleuthpawyWingId | null>(null);
  const hubExitCooldownUntilRef = useRef(0);
  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const joystickCenterRef = useRef<{ x: number; y: number } | null>(null);
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const activeRoom = roomId === 'hub' ? null : getSleuthpawyRoomSpec(roomId);

  const showToast = useCallback((msg: string, durationMs = 2400) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (telegraphTimerRef.current !== null) {
        window.clearTimeout(telegraphTimerRef.current);
      }
      if (missShuffleTimerRef.current !== null) {
        window.clearTimeout(missShuffleTimerRef.current);
      }
      onSyncWordAssembly?.(undefined);
    };
  }, [onSyncWordAssembly]);

  // Honor explicit initialCaseId jumps when entering from Quick View or case card
  useEffect(() => {
    if (!initialCaseId) return;
    setRoomId(resolveInitialRoomId(initialCaseId.caseId));
  }, [initialCaseId]);

  // Escape exits fullscreen & body scroll lock (when no popover/dialog is active)
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const popoverOrDialogOpen = Boolean(
          document.querySelector('[data-testid="word-lookup-popover"], [role="dialog"]')
        );
        if (popoverOrDialogOpen) return;
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow === 'hidden' ? '' : prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onExit]);

  // Reset per-room state & deterministically shuffle target door order whenever roomId changes
  useEffect(() => {
    if (telegraphTimerRef.current !== null) {
      window.clearTimeout(telegraphTimerRef.current);
      telegraphTimerRef.current = null;
    }
    if (missShuffleTimerRef.current !== null) {
      window.clearTimeout(missShuffleTimerRef.current);
      missShuffleTimerRef.current = null;
    }
    setShuffleTelegraphActive(false);
    touchVectorRef.current.x = 0;
    touchVectorRef.current.z = 0;
    setJoystickKnob({ x: 0, y: 0 });
    setCollectedBlockIds([]);
    setWrongTargetIds([]);
    setContrastVariant('A');
    setCinemaBeat('see');
    setCinemaVisitedBeats(['see']);
    setRoomSolved(false);
    setLastSolvedReward(null);
    setBouncedBlockNonce(null);
    setShakeTargetNonce(null);
    setToast(null);
    setAttemptNonce((n) => {
      const nextNonce = n + 1;
      if (roomId !== 'hub') {
        const spec = getSleuthpawyRoomSpec(roomId);
        setTargetSlotOrder(
          spec.mechanic === 'cinema-pov'
            ? spec.targets.map((t) => t.id)
            : computeShuffledTargetOrder(spec.targets, `${spec.id}-${nextNonce}`)
        );
      } else {
        setTargetSlotOrder([]);
      }
      return nextNonce;
    });
    setFlow((prev) => ({
      ...createInitialFlowState(),
      combo: prev.combo,
      maxComboReached: prev.maxComboReached,
    }));
    onSyncWordAssembly?.(undefined);
  }, [roomId, onSyncWordAssembly]);

  // Bug 3 Fix: Periodic target slot rotation with 0.8s telegraph (never mid-tap)
  useEffect(() => {
    if (roomId === 'hub' || roomSolved || !activeRoom || activeRoom.mechanic === 'cinema-pov') {
      return;
    }
    const intervalMs = Math.round(
      TARGET_PERIODIC_SHUFFLE_SEC * 1000 * (slowMoActive ? 1.6 : 1)
    );
    const id = window.setInterval(() => {
      if (pointerDownActiveRef.current || Date.now() - lastTapMsRef.current < 1200) {
        return;
      }
      setShuffleTelegraphActive(true);
      if (telegraphTimerRef.current !== null) {
        window.clearTimeout(telegraphTimerRef.current);
      }
      telegraphTimerRef.current = window.setTimeout(() => {
        telegraphTimerRef.current = null;
        setShuffleTelegraphActive(false);
        if (pointerDownActiveRef.current || Date.now() - lastTapMsRef.current < 800) {
          return;
        }
        setTargetSlotOrder((prev) => rotateTargetOrder(prev, 1));
      }, 800);
    }, intervalMs);

    return () => {
      window.clearInterval(id);
      if (telegraphTimerRef.current !== null) {
        window.clearTimeout(telegraphTimerRef.current);
        telegraphTimerRef.current = null;
      }
    };
  }, [roomId, roomSolved, activeRoom, slowMoActive]);

  // Soft flow timer (never fails at 0; pauses in Hub, solved state, or Cinema bonus)
  useEffect(() => {
    if (roomId === 'hub' || roomSolved || activeRoom?.isBonusRoom) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      setFlow((prev) =>
        stepSoftFlow(prev, dt, {
          paused: false,
          slowMo: slowMoActive,
          reducedMotion: progress.reducedMotion,
        })
      );
    }, 150);
    return () => window.clearInterval(id);
  }, [roomId, roomSolved, activeRoom?.isBonusRoom, slowMoActive, progress.reducedMotion]);

  const wingProgressList = useMemo(
    () =>
      SLEUTHPAWY_HUB_WINGS.map((wing) =>
        computeWingLanternProgress(wing, progress.solvedDetectiveIds, cinemaBonusWatched)
      ),
    [progress.solvedDetectiveIds, cinemaBonusWatched]
  );

  const solvedCanonicalCount = useMemo(
    () =>
      Math.min(
        SLEUTHPAWY_CANONICAL_CASE_COUNT,
        progress.solvedDetectiveIds.filter((id) => id.startsWith('wd-')).length
      ),
    [progress.solvedDetectiveIds]
  );

  const solvedPracticeIds = progress.sleuthpawyPracticeSolvedIds ?? [];
  const solvedPracticeSet = useMemo(() => new Set(solvedPracticeIds), [solvedPracticeIds]);
  const solvedPracticeCount = useMemo(
    () => SLEUTHPAWY_PRACTICE_LIST.filter((r) => solvedPracticeSet.has(r.id)).length,
    [solvedPracticeSet]
  );

  const dimmedTargetIds = useMemo(
    () => (activeRoom ? computeDimmedTargetIds(activeRoom, wrongTargetIds) : []),
    [activeRoom, wrongTargetIds]
  );

  const enterRoom = useCallback((nextId: SleuthpawyRoomId) => {
    if (nextId === 'hub') {
      enteringDoorIdRef.current = null;
      hubExitCooldownUntilRef.current = Date.now() + 650;
    }
    setRoomId(nextId);
  }, []);

  const handleSelectHubWing = useCallback(
    (wingId: SleuthpawyWingId, openCinema?: boolean) => {
      // One-shot transition guard & exit cooldown to prevent double-fires or re-entry loops
      if (enteringDoorIdRef.current !== null || Date.now() < hubExitCooldownUntilRef.current) {
        return;
      }
      enteringDoorIdRef.current = wingId;
      playCubeTapPop(progress.soundEnabled, wingId === 'forge' ? 1 : wingId === 'contrast' ? 2 : 3);
      if (openCinema) {
        enterRoom('cinema-pov');
        return;
      }
      const wing = SLEUTHPAWY_HUB_WINGS.find((w) => w.id === wingId);
      if (!wing || !wing.entryRoomId) {
        enteringDoorIdRef.current = null;
        return;
      }
      enterRoom(wing.entryRoomId);
    },
    [enterRoom, progress.soundEnabled]
  );

  const handlePickBlock = useCallback(
    (block: SleuthpawyRoomBlockSpec) => {
      if (!activeRoom || roomSolved) return;
      setFlow((prev) => resetFlowIdle(prev));
      const outcome = evaluateSleuthpawyBlockPick(activeRoom, collectedBlockIds, block.id);
      if (outcome.isDecoy) {
        playWrongSound(progress.soundEnabled);
        setBouncedBlockNonce((prev) => ({
          blockId: block.id,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        onRecordMistake?.({
          id: `game:detective:${activeRoom.caseId ?? activeRoom.id}:decoy`,
          lessonId: 'word-parts-noun-suffixes',
          exerciseId: `sleuthpawy-${activeRoom.id}-decoy-${block.id}`,
          reviewTag: 'word-parts',
          prompt: `Meowsleuth "${activeRoom.assembledWord}": avoid false part "${block.text}" (${activeRoom.clueSentence})`,
          correctAnswer: activeRoom.assembledWord,
        });
        showToast(outcome.feedbackText, 2200);
        return;
      }
      if (!outcome.accepted) return;
      playMorphemeBlockClick(progress.soundEnabled, block.kind, true);
      if (!collectedBlockIds.includes(block.id)) {
        setCollectedBlockIds((prev) => [...prev, block.id]);
      }
      if (outcome.completedWord) {
        onSpeak(activeRoom.assembledWord, { role: 'detective' });
        showToast(`“${activeRoom.assembledWord}” ready — pick a door!`, 2400);
      } else {
        onSpeak(block.text.replace(/-/g, ''), { role: 'detective' });
        showToast(outcome.feedbackText, 1800);
      }
    },
    [activeRoom, collectedBlockIds, onRecordMistake, onSpeak, progress.soundEnabled, roomSolved, showToast]
  );

  const handleInspectClueProp = useCallback(() => {
    if (!activeRoom) return;
    setFlow((prev) => resetFlowIdle(prev));
    playCubeTapPop(progress.soundEnabled, 4);
    onSpeak(activeRoom.clueSpokenText, { role: 'detective' });
    showToast(activeRoom.clueSentence, 2600);
  }, [activeRoom, onSpeak, progress.soundEnabled, showToast]);

  const handleToggleContrastVariant = useCallback(() => {
    if (!activeRoom || activeRoom.mechanic !== 'contrast-ab' || !activeRoom.contrastLabels) return;
    const cfg = activeRoom.contrastLabels;
    setFlow((prev) => resetFlowIdle(prev));
    setContrastVariant((prev) => {
      const next = prev === 'A' ? 'B' : 'A';
      playCubeTapPop(progress.soundEnabled, next === 'A' ? 2 : 5);
      onSpeak(next === 'A' ? cfg.aSpeak : cfg.bSpeak, { role: 'detective' });
      showToast(next === 'A' ? cfg.aToast : cfg.bToast, 2000);
      return next;
    });
  }, [activeRoom, onSpeak, progress.soundEnabled, showToast]);

  const handleSelectCinemaBeat = useCallback(
    (beat: 'see' | 'look' | 'watch') => {
      setCinemaBeat(beat);
      playCubeTapPop(progress.soundEnabled, beat === 'see' ? 1 : beat === 'look' ? 3 : 5);
      const spec = CINEMA_POV_BEATS.find((b) => b.id === beat);
      if (spec) {
        onSpeak(spec.spokenCue, { role: 'detective' });
        showToast(spec.captionShort, 2600);
      }
      setCinemaVisitedBeats((prev) => {
        const next = prev.includes(beat) ? prev : [...prev, beat];
        if (next.length >= 3 && !cinemaBonusWatched) {
          setCinemaBonusWatched(true);
          playCelebrateSound(progress.soundEnabled);
        }
        return next;
      });
    },
    [cinemaBonusWatched, onSpeak, progress.soundEnabled, showToast]
  );

  const handleCommitTarget = useCallback(
    (target: SleuthpawyPhysicalTargetSpec) => {
      if (!activeRoom) return;
      if (activeRoom.mechanic === 'cinema-pov') {
        const beatId = target.id.replace('cinema-', '') as 'see' | 'look' | 'watch';
        if (beatId === 'see' || beatId === 'look' || beatId === 'watch') {
          handleSelectCinemaBeat(beatId);
        }
        return;
      }

      if (roomSolved) return;

      if (target.isCorrect) {
        playCorrectSound(progress.soundEnabled);
        setCollectedBlockIds((prev) => {
          const merged = new Set(prev);
          activeRoom.requiredBlockIds.forEach((id) => merged.add(id));
          return Array.from(merged);
        });
        setFlow((prev) => applyFlowSolve(prev));
        setRoomSolved(true);
        if (activeRoom.isPracticeRoom) {
          if (onSolvePracticeRoom) {
            const res = onSolvePracticeRoom(activeRoom.id, activeRoom.xpReward);
            setLastSolvedReward({
              awardedXp: res.awardedXp,
              alreadySolved: res.alreadySolved,
            });
          }
        } else if (activeRoom.caseId) {
          const res = onSolveCase(activeRoom.caseId, activeRoom.xpReward);
          setLastSolvedReward({
            awardedXp: res.awardedXp,
            alreadySolved: res.alreadySolved,
          });
        }
        onSpeak(activeRoom.assembledWord, { role: 'detective' });
        showToast(`Door open · “${activeRoom.assembledWord}”`, 2600);
      } else {
        playWrongSound(progress.soundEnabled);
        setFlow((prev) => applyFlowMiss(prev));
        setWrongTargetIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
        setShakeTargetNonce((prev) => ({
          targetId: target.id,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        const correctTarget = activeRoom.targets.find((t) => t.isCorrect);
        onRecordMistake?.({
          id: `game:detective:${activeRoom.caseId ?? activeRoom.id}`,
          lessonId: 'word-parts-noun-suffixes',
          exerciseId: `sleuthpawy-${activeRoom.id}`,
          reviewTag: 'word-parts',
          prompt: `Meowsleuth "${activeRoom.assembledWord}": ${activeRoom.clueSentence}`,
          correctAnswer: correctTarget?.label ?? activeRoom.assembledWord,
        });
        onSpeak(target.spokenLabel, { role: 'detective' });
        showToast(`Not “${target.label}” — doors shuffled!`, 2200);
        // Re-shuffle slots shortly after miss so player can't brute-force slot positions
        if (missShuffleTimerRef.current !== null) {
          window.clearTimeout(missShuffleTimerRef.current);
        }
        missShuffleTimerRef.current = window.setTimeout(() => {
          missShuffleTimerRef.current = null;
          setTargetSlotOrder((prev) => rotateTargetOrder(prev, 1));
        }, 420);
      }
    },
    [
      activeRoom,
      handleSelectCinemaBeat,
      onRecordMistake,
      onSolveCase,
      onSolvePracticeRoom,
      onSpeak,
      progress.soundEnabled,
      roomSolved,
      showToast,
    ]
  );

  const handleMagnetHint = useCallback(() => {
    if (!activeRoom) {
      showToast('Walk into any glowing doorway to enter automatically.', 2200);
      return;
    }
    if (activeRoom.mechanic === 'cinema-pov') {
      const nextBeat =
        CINEMA_POV_BEATS.find((b) => !cinemaVisitedBeats.includes(b.id))?.id ?? 'watch';
      handleSelectCinemaBeat(nextBeat);
      return;
    }
    setFlow((prev) => resetFlowIdle(prev));
    const missingRequired = activeRoom.requiredBlockIds.find(
      (id) => !collectedBlockIds.includes(id)
    );
    if (missingRequired) {
      const block = activeRoom.blocks.find((b) => b.id === missingRequired);
      if (block) {
        handlePickBlock(block);
        return;
      }
    }
    handleInspectClueProp();
  }, [
    activeRoom,
    cinemaVisitedBeats,
    collectedBlockIds,
    handleInspectClueProp,
    handlePickBlock,
    handleSelectCinemaBeat,
    showToast,
  ]);

  const handleRescatter = useCallback(() => {
    if (!activeRoom || activeRoom.isBonusRoom) return;
    setCollectedBlockIds([]);
    setSpillNonce((n) => n + 1);
    if (activeRoom.mechanic !== 'cinema-pov') {
      const nextNonce = attemptNonce + 1;
      setAttemptNonce(nextNonce);
      setTargetSlotOrder(computeShuffledTargetOrder(activeRoom.targets, `${activeRoom.id}-${nextNonce}`));
    }
    playCubeTapPop(progress.soundEnabled, 0);
  }, [activeRoom, attemptNonce, progress.soundEnabled]);

  const flowProgressRatio = Math.max(0, Math.min(1, flow.remainingSec / flow.maxSec));
  const ringCircumference = 2 * Math.PI * 10;
  const ringDashOffset = ringCircumference * (1 - flowProgressRatio);

  // Mobile optional touch joystick pointer handlers
  const handleJoystickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joystickCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const handleJoystickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joystickCenterRef.current) return;
    const maxR = 30;
    const dx = e.clientX - joystickCenterRef.current.x;
    const dy = e.clientY - joystickCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampScale = dist > maxR ? maxR / dist : 1;
    const cx = dx * clampScale;
    const cy = dy * clampScale;
    setJoystickKnob({ x: cx, y: cy });
    touchVectorRef.current.x = cx / maxR;
    touchVectorRef.current.z = cy / maxR;
  };

  const handleJoystickPointerUp = () => {
    joystickCenterRef.current = null;
    setJoystickKnob({ x: 0, y: 0 });
    touchVectorRef.current.x = 0;
    touchVectorRef.current.z = 0;
  };

  const hudTitle = activeRoom
    ? `${activeRoom.roomLabel} · ${activeRoom.wordTitle}`
    : `Meowsleuth Hub · ${solvedCanonicalCount}/${SLEUTHPAWY_CANONICAL_CASE_COUNT}`;

  return (
    <div
      data-testid="sleuthpawy-fullscreen-shell"
      className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden"
    >
      {/* Minimal translucent-free solid Top HUD Bar (48–52px, zero backdrop-filter over WebGL) */}
      <header
        data-testid="sleuthpawy-fullscreen-hud"
        className="h-12 sm:h-[52px] shrink-0 bg-slate-950/95 border-b border-slate-800 px-2 sm:px-4 flex items-center justify-between gap-2 text-white z-20"
      >
        {/* Left: Hub return + room badge */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {roomId !== 'hub' && (
            <button
              type="button"
              data-testid="sleuthpawy-hub-btn"
              onClick={() => enterRoom('hub')}
              aria-label="Back to Meowsleuth Hub"
              className="min-w-[36px] min-h-[36px] px-2 rounded-lg border border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Hub</span>
            </button>
          )}
          <div className="min-w-0">
            <p className="text-xs sm:text-[13px] font-bold text-white truncate">
              {hudTitle}{' '}
              {activeRoom && (
                <span className="font-mono text-emerald-400">{activeRoom.levelBadge}</span>
              )}
            </p>
          </div>
        </div>

        {/* Center: Compact Soft Flow Ring & Static Combo Badge */}
        {activeRoom && !activeRoom.isBonusRoom && (
          <div className="flex items-center gap-1.5 shrink-0" aria-label="Flow timer and combo">
            <svg width="26" height="26" viewBox="0 0 26 26" className="-rotate-90">
              <circle
                cx="13"
                cy="13"
                r="10"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3"
              />
              <circle
                cx="13"
                cy="13"
                r="10"
                fill="none"
                stroke={flow.remainingSec > 0 ? '#10B981' : '#64748B'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
              />
            </svg>
            <span className="text-[11px] font-bold font-mono text-emerald-300 tabular-nums">
              ×{flow.combo}
            </span>
          </div>
        )}

        {/* Right: Slow-Mo, Sound, Magnet Hint, Re-scatter, Exit */}
        <div className="flex items-center gap-1 shrink-0">
          {onToggleSlowMo && (
            <button
              type="button"
              onClick={onToggleSlowMo}
              aria-pressed={slowMoActive}
              aria-label="Toggle slow motion"
              title="Slow-Mo"
              className={`min-w-[34px] min-h-[34px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                slowMoActive
                  ? 'border-sky-400 bg-sky-500 text-slate-950 dark:text-[var(--text-primary)]'
                  : 'border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-slate-200'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
            </button>
          )}

          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={progress.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              title={progress.soundEnabled ? 'Sound on' : 'Sound muted'}
              className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-slate-200 inline-flex items-center justify-center"
            >
              {progress.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)]" />
              )}
            </button>
          )}

          <button
            type="button"
            data-testid="sleuthpawy-fullscreen-hint-btn"
            onClick={handleMagnetHint}
            aria-label="Magnet hint"
            title="Magnet Hint"
            className={`min-w-[34px] min-h-[34px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
              flow.hintGlowActive && activeRoom && !roomSolved
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-emerald-300'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Hint</span>
          </button>

          {activeRoom && !activeRoom.isBonusRoom && (
            <button
              type="button"
              onClick={handleRescatter}
              aria-label="Re-scatter blocks"
              title="Re-scatter blocks"
              className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-slate-200 inline-flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onSwitchToQuickView}
            aria-label="Quick Word and Case View"
            title="Quick View"
            className="hidden sm:inline-flex min-w-[34px] min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-emerald-400 items-center justify-center"
          >
            <ListChecks className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-testid="sleuthpawy-fullscreen-exit-btn"
            onClick={onExit}
            aria-label={t('common.exit')}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>{t('common.exit')}</span>
          </button>
        </div>
      </header>

      {/* Fullscreen 3D World Canvas */}
      <div
        className="relative flex-1 min-h-0"
        onPointerDownCapture={() => {
          pointerDownActiveRef.current = true;
          lastTapMsRef.current = Date.now();
        }}
        onPointerUpCapture={() => {
          pointerDownActiveRef.current = false;
          lastTapMsRef.current = Date.now();
        }}
        onPointerCancelCapture={() => {
          pointerDownActiveRef.current = false;
        }}
      >
        <SleuthpawyRoomStage
          roomId={roomId}
          catPersona={catPersona}
          equippedOutfits={equippedOutfits}
          professorAccessories={progress.professorAccessories}
          solvedDetectiveIds={progress.solvedDetectiveIds}
          cinemaBonusWatched={cinemaBonusWatched}
          collectedBlockIds={collectedBlockIds}
          wrongTargetIds={wrongTargetIds}
          dimmedTargetIds={dimmedTargetIds}
          roomSolved={roomSolved}
          contrastVariant={contrastVariant}
          cinemaBeat={cinemaBeat}
          spillNonce={spillNonce}
          bouncedBlockNonce={bouncedBlockNonce}
          shakeTargetNonce={shakeTargetNonce}
          targetSlotOrder={targetSlotOrder}
          shuffleTelegraphActive={shuffleTelegraphActive}
          slowMoActive={slowMoActive}
          reducedMotion={progress.reducedMotion}
          touchVectorRef={touchVectorRef}
          onSelectHubWing={handleSelectHubWing}
          onPickBlock={handlePickBlock}
          onInspectClueProp={handleInspectClueProp}
          onToggleContrastVariant={handleToggleContrastVariant}
          onCommitTarget={handleCommitTarget}
          onSelectCinemaBeat={handleSelectCinemaBeat}
          onCatTap={() => onSpeak(activeRoom?.wordTitle ?? 'Meow detective ready', { role: 'detective' })}
        />

        {/* Ultra-thin ephemeral diegetic cue toast */}
        {toast && (
          <div
            role="status"
            className="pointer-events-none fixed sm:absolute top-12 sm:top-2 left-1/2 -translate-x-1/2 max-w-[92vw] rounded-full border border-slate-700 bg-slate-950/95 px-3 py-1 text-[11px] font-semibold text-white shadow-lg z-30 whitespace-nowrap truncate"
          >
            {toast}
          </div>
        )}

        {/* Hub Minimal Quick-Jump Strip with Lantern Dots + Core/Practice Toggle */}
        {roomId === 'hub' && (
          <div
            data-testid="sleuthpawy-hub-wing-strip"
            className="absolute bottom-3 left-3 right-3 flex flex-col items-center gap-1.5 z-20"
          >
            {hubDrawerMode === 'practice' ? (
              <div
                data-testid="sleuthpawy-practice-strip"
                className="max-w-3xl w-full flex flex-wrap justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/95 p-2"
              >
                {SLEUTHPAWY_PRACTICE_LIST.map((pr) => {
                  const solved = solvedPracticeSet.has(pr.id);
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      data-testid={`sleuthpawy-practice-btn-${pr.id}`}
                      onClick={() => enterRoom(pr.id)}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 ${
                        solved
                          ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                          : 'border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-slate-100'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          solved ? 'bg-amber-400' : 'bg-slate-600'
                        }`}
                      />
                      <span>{pr.wordTitle}</span>
                      <span className="font-mono text-[10px] text-emerald-400">{pr.levelBadge}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setHubDrawerMode('core')}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-600 bg-slate-800 text-slate-200 text-[11px] font-semibold"
                >
                  Core (10)
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {SLEUTHPAWY_HUB_WINGS.map((wing) => {
                  const prog = wingProgressList.find((p) => p.wingId === wing.id);
                  return (
                    <button
                      key={wing.id}
                      type="button"
                      data-testid={`sleuthpawy-wing-btn-${wing.id}`}
                      onClick={() => handleSelectHubWing(wing.id)}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-700 bg-slate-950/92 hover:bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-2"
                    >
                      <span className="truncate">{wing.title}</span>
                      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {(prog?.lanternStates ?? []).map((lit, idx) => (
                          <span
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full ${
                              lit ? 'bg-amber-400' : 'bg-slate-600'
                            }`}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-testid="sleuthpawy-wing-btn-cinema"
                  onClick={() => enterRoom('cinema-pov')}
                  className="min-h-[40px] px-3 rounded-xl border border-sky-700/80 bg-slate-950/92 hover:bg-slate-900 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Cinema</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      cinemaBonusWatched ? 'bg-amber-400' : 'bg-slate-600'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  data-testid="sleuthpawy-practice-toggle-btn"
                  onClick={() => setHubDrawerMode('practice')}
                  className="min-h-[40px] px-3 rounded-xl border border-emerald-700/80 bg-slate-950/92 hover:bg-slate-900 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Practice</span>
                  <span className="font-mono text-[11px] text-emerald-400">
                    {solvedPracticeCount}/{SLEUTHPAWY_PRACTICE_LIST.length}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Contrast Room Lever Toggle Pill (synced to 3D lever) */}
        {activeRoom?.mechanic === 'contrast-ab' && activeRoom.contrastLabels && !roomSolved && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20">
            <button
              type="button"
              data-testid="sleuthpawy-contrast-toggle"
              onClick={handleToggleContrastVariant}
              className="min-h-[40px] px-4 rounded-xl border border-amber-500/70 bg-slate-950/95 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <span className={contrastVariant === 'A' ? 'text-amber-300' : 'text-slate-500 dark:text-[var(--text-muted)]'}>
                {activeRoom.contrastLabels.aShort}
              </span>
              <span className="text-slate-500 dark:text-[var(--text-muted)]">↔</span>
              <span className={contrastVariant === 'B' ? 'text-sky-300' : 'text-slate-500 dark:text-[var(--text-muted)]'}>
                {activeRoom.contrastLabels.bShort}
              </span>
            </button>
          </div>
        )}

        {/* Cinema Bonus Room Compact Beat Selector */}
        {activeRoom?.mechanic === 'cinema-pov' && (
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap justify-center gap-1.5 z-20">
            {CINEMA_POV_BEATS.map((b) => {
              const active = cinemaBeat === b.id;
              const visited = cinemaVisitedBeats.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectCinemaBeat(b.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold transition-colors ${
                    active
                      ? 'border-sky-400 bg-sky-500 text-slate-950 dark:text-[var(--text-primary)]'
                      : visited
                      ? 'border-emerald-700 bg-slate-950/95 text-emerald-300'
                      : 'border-slate-700 bg-slate-950/95 text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => enterRoom('hub')}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-700 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <span>Done</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Minimal Post-Solve Ribbon */}
        {activeRoom && roomSolved && (
          <div
            data-testid="sleuthpawy-room-solved-ribbon"
            className="absolute bottom-3 left-3 right-3 flex justify-center z-20"
          >
            <div className="max-w-md w-full rounded-xl border border-emerald-500/70 bg-slate-950/95 px-3.5 py-2.5 text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-300 truncate">
                  “{activeRoom.assembledWord}” solved
                  {lastSolvedReward && !lastSolvedReward.alreadySolved
                    ? ` · +${lastSolvedReward.awardedXp} XP`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => enterRoom('hub')}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-700 bg-slate-900 dark:bg-emerald-600 text-slate-200 text-xs font-semibold"
                >
                  Hub
                </button>
                {activeRoom.nextRoomId && (
                  <button
                    type="button"
                    data-testid="sleuthpawy-next-room-btn"
                    onClick={() => enterRoom(activeRoom.nextRoomId!)}
                    className="min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Optional Mobile Touch Joystick (off by default — enabled in Settings) */}
        {progress.sleuthpawyTouchJoystick && (
          <div
            data-testid="sleuthpawy-touch-joystick"
            onPointerDown={handleJoystickPointerDown}
            onPointerMove={handleJoystickPointerMove}
            onPointerUp={handleJoystickPointerUp}
            onPointerCancel={handleJoystickPointerUp}
            className="sm:hidden absolute bottom-16 left-4 w-20 h-20 rounded-full border border-slate-600/80 bg-slate-950/60 touch-none flex items-center justify-center z-20"
            aria-label="Movement joystick"
          >
            <div
              style={{ transform: `translate3d(${joystickKnob.x}px, ${joystickKnob.y}px, 0)` }}
              className="w-8 h-8 rounded-full bg-emerald-400/90 border border-white/60 pointer-events-none"
            />
          </div>
        )}
      </div>
    </div>
  );
};
