import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Coins,
  Lightbulb,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { stopSpeaking } from '../audio/soundEffects';
import type { SpeakOptions } from '../audio/ttsVoices';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { DEFAULT_AI_PROVIDER_CONFIG } from '../engine/progressEngine';
import {
  buildCozyLoungeIntentSeed,
  detectTargetWordMatches,
  evaluateQuickCheckAnswer,
  extractActiveTargetWords,
  formatTalkDifficultyLabel,
  requestTalkStudioTurn,
  resolveCozyLoungeTurnScene,
  resolveTalkDifficultyFromSettings,
  TALK_INTENT_CHIPS,
  TalkQuickCheck,
  TalkTargetWord,
  WritingUpgradeNote,
} from '../engine/talkAiService';
import { buildSceneForTalkAction } from '../engine/talkWithCatEngine';
import { isPhraseSavedInVocabDeck } from '../engine/vocabDeckEngine';
import {
  CefrLevel,
  SceneSpec,
  TalkFocusMode,
  UserProgress,
} from '../types/learning';
import { StageThinkingBubbleConfig } from '../three/CatStage';
import { CatHeadAvatar } from './CatHeadAvatar';
import { InteractiveText } from './InteractiveText';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface QuickCheckSubmissionState {
  answer: string;
  passed: boolean;
  feedback: string;
}

interface TalkStudioMessage {
  id: string;
  role: 'cat' | 'user';
  text: string;
  writingUpgrade?: WritingUpgradeNote;
  matchedTargets?: TalkTargetWord[];
  targetBonusXp?: number;
  quickCheck?: TalkQuickCheck;
  fallbackNotice?: string;
}

interface TalkWithCatViewProps {
  progress: UserProgress;
  currentScene: SceneSpec;
  initialFocusMode?: TalkFocusMode;
  focusModeNonce?: number;
  controlledFocusMode?: TalkFocusMode;
  onFocusModeChange?: (mode: TalkFocusMode) => void;
  layoutVariant?: 'classic' | 'overlay';
  hideHeaderChrome?: boolean;
  onSyncScene: (scene: SceneSpec, react?: 'happy' | 'oops' | 'pet') => void;
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onThinkingBubbleChange?: (bubble: StageThinkingBubbleConfig | null) => void;
  onTurnTelemetryChange?: (telemetry: {
    isReplying: boolean;
    isDrafting: boolean;
  }) => void;
  onAwardTalkBonus: (
    xpReward: number,
    coinReward?: number
  ) => { awardedXp: number; awardedCoins: number };
  onSaveTalkPhrase: (payload: {
    phrase: string;
    meaning: string;
    example: string;
    level?: CefrLevel;
    tip?: string;
    scene?: SceneSpec;
  }) => void;
}

const FOCUS_OPTIONS: { id: TalkFocusMode; label: string }[] = [
  { id: 'friendly', label: 'Friendly Chat' },
  { id: 'coach', label: 'Writing Coach' },
  { id: 'quiz', label: 'Quick Quiz' },
];

export const TalkWithCatView: React.FC<TalkWithCatViewProps> = ({
  progress,
  currentScene,
  initialFocusMode,
  focusModeNonce,
  controlledFocusMode,
  onFocusModeChange,
  layoutVariant = 'classic',
  hideHeaderChrome = false,
  onSyncScene,
  onSpeak,
  onMeow,
  onThinkingBubbleChange,
  onTurnTelemetryChange,
  onAwardTalkBonus,
  onSaveTalkPhrase,
}) => {
  const persona = progress.activeCatPersona ?? 'classic';
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );
  const difficulty = useMemo(
    () => resolveTalkDifficultyFromSettings(progress),
    [progress]
  );
  const aiConfig = progress.aiProviderConfig ?? DEFAULT_AI_PROVIDER_CONFIG;

  const [internalFocusMode, setInternalFocusMode] = useState<TalkFocusMode>(
    initialFocusMode ?? 'friendly'
  );
  const focusMode = controlledFocusMode ?? internalFocusMode;
  const setFocusMode = useCallback(
    (next: TalkFocusMode) => {
      if (controlledFocusMode === undefined) {
        setInternalFocusMode(next);
      }
      onFocusModeChange?.(next);
    },
    [controlledFocusMode, onFocusModeChange]
  );

  useEffect(() => {
    if (initialFocusMode && controlledFocusMode === undefined) {
      setInternalFocusMode(initialFocusMode);
    }
  }, [initialFocusMode, focusModeNonce, controlledFocusMode]);
  const [serverGeminiEnabled, setServerGeminiEnabled] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [expandedUpgradeIds, setExpandedUpgradeIds] = useState<Record<string, boolean>>({});
  const [quickCheckStates, setQuickCheckStates] = useState<
    Record<string, QuickCheckSubmissionState>
  >({});
  const [quickDraftInputs, setQuickDraftInputs] = useState<Record<string, string>>({});
  const [claimedTargets, setClaimedTargets] = useState<string[]>([]);

  const [chatInput, setChatInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micStatusNote, setMicStatusNote] = useState<string | null>(null);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobilePromptsOpen, setMobilePromptsOpen] = useState(false);

  const activeTargets = useMemo(
    () => extractActiveTargetWords(progress, claimedTargets, 2),
    [progress, claimedTargets]
  );

  const initialGreeting = useMemo(() => {
    if (difficulty === 'kids') {
      return 'Meow! Pull up a cozy sofa spot with us! How are you feeling today?';
    }
    if (difficulty === 'easy-a2') {
      return 'Welcome to the Cozy Lounge! Grab a seat across from me — how is your day going so far?';
    }
    if (difficulty === 'fluent-c1') {
      return 'Settle into the Cozy Lounge — take a breather, and tell me what has been occupying your thoughts today.';
    }
    return 'Make yourself comfortable in the Cozy Lounge. Take a breath and tell me how your day has been feeling so far.';
  }, [difficulty]);

  const [messages, setMessages] = useState<TalkStudioMessage[]>(() => [
    {
      id: 'talk-welcome',
      role: 'cat',
      text: initialGreeting,
    },
  ]);

  const msgSeqRef = useRef(1);
  const nextMsgId = () => {
    msgSeqRef.current += 1;
    return `talk-msg-${msgSeqRef.current}`;
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const initializedSceneRef = useRef(false);

  const speechCtor = useMemo<SpeechRecognitionCtor | null>(() => {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }, []);

  const micSupported = Boolean(speechCtor);
  const isDrafting = chatInput.trim().length > 0 && !isReplying;

  // Lock 3D viewport strictly to Cozy Lounge on entry
  useEffect(() => {
    if (initializedSceneRef.current && currentScene.sceneId === 'cozy-lounge') {
      return;
    }
    initializedSceneRef.current = true;
    const starter = buildSceneForTalkAction('lounge-chat', persona, equippedOutfits);
    onSyncScene(starter.scene, starter.reactionType);
  }, [currentScene.sceneId, equippedOutfits, onSyncScene, persona]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cat-town/status')
      .then((res) => (res.ok ? res.json() : { geminiEnabled: false }))
      .then((data: { geminiEnabled?: boolean }) => {
        if (!cancelled) {
          setServerGeminiEnabled(Boolean(data?.geminiEnabled));
        }
      })
      .catch(() => {
        if (!cancelled) setServerGeminiEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync live 3D thinking/typing bubble above the active cat
  useEffect(() => {
    if (isReplying) {
      onThinkingBubbleChange?.({
        active: true,
        speaker: 'companion',
        label:
          focusMode === 'coach'
            ? 'Checking writing...'
            : focusMode === 'quiz'
              ? 'Preparing a quick check...'
              : 'Thinking...',
      });
    } else if (isDrafting) {
      onThinkingBubbleChange?.({
        active: true,
        speaker: 'primary',
        label: 'Drafting reply...',
      });
    } else {
      onThinkingBubbleChange?.(null);
    }
  }, [focusMode, isDrafting, isReplying, onThinkingBubbleChange]);

  useEffect(() => {
    onTurnTelemetryChange?.({ isReplying, isDrafting });
  }, [isReplying, isDrafting, onTurnTelemetryChange]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      onThinkingBubbleChange?.(null);
      if (speakTimerRef.current) {
        window.clearTimeout(speakTimerRef.current);
      }
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, [onThinkingBubbleChange]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isReplying, isDrafting]);

  const triggerSpeakMessage = useCallback(
    (msgId: string, text: string, forceAudio = false) => {
      if (!forceAudio && !progress.voiceEnabled) return;
      onSpeak(text, { role: 'friend' });
      setSpeakingMessageId(msgId);
      if (speakTimerRef.current) {
        window.clearTimeout(speakTimerRef.current);
      }
      const approxMs = Math.max(1400, Math.min(5200, text.length * 46));
      speakTimerRef.current = window.setTimeout(() => {
        setSpeakingMessageId((curr) => (curr === msgId ? null : curr));
      }, approxMs);
    },
    [onSpeak, progress.voiceEnabled]
  );

  const toggleUpgradeDrawer = (userMessageId: string) => {
    setExpandedUpgradeIds((prev) => ({
      ...prev,
      [userMessageId]: !prev[userMessageId],
    }));
  };

  const handleToggleMic = () => {
    if (!speechCtor) {
      setMicStatusNote('Voice input is not supported in this browser. Type your reply below!');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setMicStatusNote('Transcript ready — edit below or send.');
      return;
    }

    try {
      const recognition = new speechCtor();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      const baseText = chatInput.trim();

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i]?.[0]?.transcript ?? '';
        }
        const cleaned = combined.trim();
        setChatInput(baseText ? `${baseText} ${cleaned}` : cleaned);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setMicStatusNote('Could not capture voice right now — type below instead.');
      };

      recognition.onend = () => {
        setIsListening(false);
        setMicStatusNote('Voice captured — review before sending!');
        inputRef.current?.focus();
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      setMicStatusNote('Listening... speak in English.');
      recognition.start();
    } catch {
      setIsListening(false);
      setMicStatusNote('Microphone could not start — type below instead.');
    }
  };

  const handleIntentChipClick = (chipId: (typeof TALK_INTENT_CHIPS)[number]['id']) => {
    const seed = buildCozyLoungeIntentSeed(chipId, difficulty, activeTargets);
    setChatInput(seed);
    inputRef.current?.focus();
  };

  const handleSendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isReplying) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    setMicStatusNote(null);
    setChatInput('');

    const userMsgId = nextMsgId();
    // Show user message right away and set companion sofa listening animation
    const immediateTargets = detectTargetWordMatches(trimmed, activeTargets);
    setMessages((prev) => [
      ...prev.slice(-16),
      {
        id: userMsgId,
        role: 'user',
        text: trimmed,
        matchedTargets: immediateTargets,
      },
    ]);

    const userTurnScene = resolveCozyLoungeTurnScene({
      userText: trimmed,
      currentScene,
      persona,
      equippedOutfits,
    });
    onSyncScene(userTurnScene.scene, userTurnScene.reactionType);

    setIsReplying(true);
    try {
      const result = await requestTalkStudioTurn({
        userText: trimmed,
        difficulty,
        focusMode,
        persona,
        equippedOutfits,
        currentScene: userTurnScene.scene,
        activeTargets,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
        turnIndex: messages.length,
        aiConfig,
        serverGeminiEnabled,
      });

      // Award target word XP bonus if matched
      if (result.targetBonusXp > 0 && result.matchedTargets.length > 0) {
        onAwardTalkBonus(result.targetBonusXp, 4);
        setClaimedTargets((prev) => [
          ...prev,
          ...result.matchedTargets.map((t) => t.word.toLowerCase()),
        ]);
      }

      // Attach Writing Upgrade directly onto the user's message
      setMessages((prev) =>
        prev.map((m) =>
          m.id === userMsgId
            ? {
                ...m,
                writingUpgrade: result.writingUpgrade,
                matchedTargets: result.matchedTargets,
                targetBonusXp: result.targetBonusXp > 0 ? result.targetBonusXp : undefined,
              }
            : m
        )
      );

      // Auto-expand writing upgrade in Writing Coach mode when a fix/upgrade stands out
      if (focusMode === 'coach') {
        setExpandedUpgradeIds((prev) => ({ ...prev, [userMsgId]: true }));
      }

      onSyncScene(result.scene, result.reactionType);
      onMeow(result.meowMood);

      const catMsgId = nextMsgId();
      setMessages((prev) => [
        ...prev.slice(-16),
        {
          id: catMsgId,
          role: 'cat',
          text: result.reply,
          quickCheck: result.quickCheck,
          fallbackNotice: result.fallbackNotice,
        },
      ]);

      triggerSpeakMessage(catMsgId, result.reply, false);
    } finally {
      setIsReplying(false);
    }
  };

  const handleSubmitQuickCheck = (check: TalkQuickCheck, answer: string) => {
    if (quickCheckStates[check.id]?.passed) return;
    const evaluation = evaluateQuickCheckAnswer(check, answer);
    setQuickCheckStates((prev) => ({
      ...prev,
      [check.id]: {
        answer,
        passed: evaluation.passed,
        feedback: evaluation.feedback,
      },
    }));
    if (evaluation.passed) {
      onAwardTalkBonus(check.xpReward, check.coinReward);
      onMeow('happy');
      const celebrateScene = buildSceneForTalkAction('happy-smile', persona, equippedOutfits);
      onSyncScene(celebrateScene.scene, 'happy');
    } else {
      onMeow('curious');
    }
  };

  const liveAiStatusLabel =
    focusMode === 'coach'
      ? 'Checking writing...'
      : focusMode === 'quiz'
        ? 'Preparing a quick check...'
        : 'Thinking...';

  const providerSummary =
    aiConfig.mode === 'paid'
      ? `Paid (${aiConfig.paidModel || 'API'})`
      : aiConfig.mode === 'local'
        ? `Local (${aiConfig.localModel || 'Model'})`
        : serverGeminiEnabled
          ? 'Free Cloud AI'
          : 'Built-in Studio';

  const isOverlay = layoutVariant === 'overlay';

  return (
    <section
      className={
        isOverlay
          ? 'bg-white/90 dark:bg-slate-950/88 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xl flex flex-col overflow-hidden'
          : 'bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] flex flex-col overflow-hidden'
      }
      data-testid="talk-with-cat-view"
    >
      {/* Clean Header: Title, Level from Settings, AI Tier & Collapsible Controls on <lg */}
      {!hideHeaderChrome ? (
        <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-slate-200 dark:border-[var(--border-hairline)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-2 truncate">
                <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0" />
                <span className="truncate">Cozy Lounge · Meowchat</span>
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 truncate">
                {formatTalkDifficultyLabel(difficulty)} · {providerSummary}
              </p>
            </div>

            <button
              type="button"
              data-testid="talk-mobile-tools-toggle"
              onClick={() => setMobileToolsOpen((v) => !v)}
              aria-expanded={mobileToolsOpen}
              className={`lg:hidden min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                mobileToolsOpen
                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>
                {FOCUS_OPTIONS.find((f) => f.id === focusMode)?.label.split(' ')[0] ?? 'Mode'}
                {activeTargets.length > 0 ? ` · ${activeTargets.length}` : ''}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${mobileToolsOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {/* Mode Switcher + Target Words (collapsible drawer on <lg, always visible on lg+) */}
          <div className={`${mobileToolsOpen ? 'block' : 'hidden lg:block'} space-y-2.5 pt-0.5`}>
            <div
              role="group"
              aria-label="Companion focus"
              className="grid grid-cols-3 lg:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] w-full lg:w-auto"
            >
              {FOCUS_OPTIONS.map((opt) => {
                const active = focusMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`talk-focus-${opt.id}`}
                    onClick={() => setFocusMode(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[38px] lg:min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-colors ${
                      active
                        ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                        : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Active Target Words from Recent Lessons for Bonus XP */}
            {activeTargets.length > 0 && (
              <div
                data-testid="talk-target-words-bar"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70 px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span className="font-semibold text-emerald-950 dark:text-emerald-300">Target Words (+8 XP):</span>
                  {activeTargets.map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => {
                        setChatInput((prev) =>
                          prev.trim() ? `${prev.trim()} ${target.word}` : target.word
                        );
                        inputRef.current?.focus();
                      }}
                      title={`${target.meaning} (${target.sourceLabel})`}
                      className="min-h-[36px] lg:min-h-0 px-2.5 py-1 lg:py-0.5 rounded-lg lg:rounded-md bg-white dark:bg-[var(--surface-card)] border border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 font-semibold hover:bg-emerald-100/60 transition-colors"
                    >
                      {target.word}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-emerald-800/85 hidden sm:inline">
                  Use naturally in your reply
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        activeTargets.length > 0 && (
          <div
            data-testid="talk-target-words-bar"
            className="px-3 py-1.5 border-b border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2 bg-emerald-50/55 dark:bg-emerald-950/35 text-[11px] overflow-x-auto"
          >
            <div className="flex items-center gap-1.5 shrink-0">
              <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold text-emerald-950 dark:text-emerald-300 whitespace-nowrap">
                +8 XP:
              </span>
              {activeTargets.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => {
                    setChatInput((prev) =>
                      prev.trim() ? `${prev.trim()} ${target.word}` : target.word
                    );
                    inputRef.current?.focus();
                  }}
                  title={`${target.meaning} (${target.sourceLabel})`}
                  className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-900/90 border border-emerald-300/80 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 font-semibold whitespace-nowrap shrink-0 hover:bg-emerald-100/70 transition-colors"
                >
                  {target.word}
                </button>
              ))}
            </div>
            <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              {formatTalkDifficultyLabel(difficulty)} · {providerSummary}
            </span>
          </div>
        )
      )}

      {/* Conversation Stream */}
      <div
        className={
          isOverlay
            ? 'px-3 sm:px-3.5 py-2.5 space-y-2.5 min-h-[104px] max-h-[24dvh] sm:max-h-[26dvh] lg:max-h-[220px] overflow-y-auto bg-transparent'
            : 'px-3 sm:px-4 py-3 space-y-3 min-h-[230px] max-h-[44dvh] sm:max-h-[48dvh] lg:h-[360px] lg:max-h-none overflow-y-auto bg-[#fafcfb] dark:bg-[var(--stage-backdrop)]'
        }
        data-testid="talk-message-list"
      >
        {messages.map((msg) => {
          const isCat = msg.role === 'cat';
          const upgrade = msg.writingUpgrade;
          const isUpgradeOpen = Boolean(expandedUpgradeIds[msg.id]);
          const isPhraseSaved = upgrade
            ? isPhraseSavedInVocabDeck(progress, upgrade.saveablePhrase)
            : false;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                isCat ? 'justify-start' : 'justify-end'
              }`}
            >
              {isCat && (
                <CatHeadAvatar
                  role="companion"
                  animateState={speakingMessageId === msg.id ? 'speaking' : 'idle'}
                  reducedMotion={progress.reducedMotion}
                  className="mt-0.5"
                />
              )}

              <div
                className={`flex flex-col min-w-0 ${
                  msg.quickCheck
                    ? 'flex-1 max-w-full sm:max-w-[90%]'
                    : 'max-w-[88%] sm:max-w-[85%]'
                } ${isCat ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                    msg.quickCheck ? 'w-full' : ''
                  } ${
                    isCat
                      ? 'bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] rounded-tl-sm shadow-2xs'
                      : 'bg-slate-900 dark:bg-emerald-600 text-white rounded-tr-sm'
                  }`}
                >
                  {isCat ? (
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 text-sm text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
                          <InteractiveText
                            text={msg.text}
                            showRussian={progress.showRussian}
                            sourceContext={{
                              originMode: 'talk',
                              originLabel: 'Meowchat · Cozy Lounge',
                              originDetail:
                                focusMode === 'coach'
                                  ? 'Writing Coach'
                                  : focusMode === 'quiz'
                                    ? 'Quick Quiz'
                                    : 'Friendly Chat',
                              visualTag: 'Cozy Cat Lounge',
                              sceneOverride: currentScene,
                            }}
                            onSpeak={onSpeak}
                            onMeow={() => onMeow('curious')}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerSpeakMessage(msg.id, msg.text, true)}
                          aria-label="Listen to cat reply"
                          className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-600 dark:text-[var(--text-muted)] hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center justify-center shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {msg.fallbackNotice && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-2 py-1">
                          {msg.fallbackNotice}
                        </p>
                      )}

                      {/* Inline Quick Test / Mini Writing Prompt */}
                      {msg.quickCheck && (() => {
                        const qc = msg.quickCheck;
                        const state = quickCheckStates[qc.id];
                        return (
                          <div
                            data-testid={`talk-quick-check-${qc.id}`}
                            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/80 dark:bg-[var(--surface-subtle)] p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                                {qc.prompt}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                                <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                +{qc.xpReward} XP · +{qc.coinReward}
                              </span>
                            </div>

                            {qc.kind === 'mcq' && qc.options && (
                              <div className="grid grid-cols-1 gap-1.5">
                                {qc.options.map((option) => {
                                  const picked = state?.answer === option;
                                  const isRight = state?.passed && picked;
                                  const isWrong = state && !state.passed && picked;
                                  return (
                                    <button
                                      key={option}
                                      type="button"
                                      data-testid="talk-quick-check-option"
                                      disabled={Boolean(state?.passed)}
                                      onClick={() => handleSubmitQuickCheck(qc, option)}
                                      className={`w-full min-h-[40px] text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                                        isRight
                                          ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300 font-semibold'
                                          : isWrong
                                            ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 text-rose-900 dark:text-rose-300'
                                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 text-slate-800 dark:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {option}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {(qc.kind === 'fill-blank' || qc.kind === 'mini-write') && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  handleSubmitQuickCheck(qc, quickDraftInputs[qc.id] ?? '');
                                }}
                                className="flex flex-col sm:flex-row sm:items-center gap-2"
                              >
                                <input
                                  type="text"
                                  data-testid="talk-quick-check-input"
                                  disabled={Boolean(state?.passed)}
                                  value={quickDraftInputs[qc.id] ?? ''}
                                  onChange={(e) =>
                                    setQuickDraftInputs((prev) => ({
                                      ...prev,
                                      [qc.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={qc.hint ?? 'Type your answer...'}
                                  className="w-full sm:flex-1 min-w-0 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-sm sm:text-xs text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                                />
                                <button
                                  type="submit"
                                  disabled={
                                    Boolean(state?.passed) ||
                                    !(quickDraftInputs[qc.id] ?? '').trim()
                                  }
                                  className="w-full sm:w-auto min-h-[40px] px-3.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:bg-slate-300 text-white text-xs font-semibold shrink-0"
                                >
                                  Check
                                </button>
                              </form>
                            )}

                            {state && (
                              <p
                                data-testid="talk-quick-check-feedback"
                                className={`text-xs flex items-start gap-1.5 ${
                                  state.passed ? 'text-emerald-800 dark:text-emerald-300 font-medium' : 'text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {state.passed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                )}
                                <span>{state.feedback}</span>
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.targetBonusXp && msg.matchedTargets && msg.matchedTargets.length > 0 && (
                        <p
                          data-testid="talk-target-bonus-badge"
                          className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1 tabular-nums"
                        >
                          <Coins className="w-3 h-3" />
                          Target word used ({msg.matchedTargets.map((t) => t.word).join(', ')}): +
                          {msg.targetBonusXp} XP
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Collapsible Writing Upgrade Drawer attached under user message */}
                {!isCat && upgrade && (
                  <div className="mt-1.5 flex flex-col items-end w-full">
                    <button
                      type="button"
                      data-testid={`talk-writing-upgrade-toggle-${msg.id}`}
                      onClick={() => toggleUpgradeDrawer(msg.id)}
                      aria-expanded={isUpgradeOpen}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>Writing Upgrade</span>
                      {isUpgradeOpen ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>

                    {isUpgradeOpen && (
                      <div
                        data-testid={`talk-writing-upgrade-panel-${msg.id}`}
                        className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-3 text-left text-xs space-y-2 shadow-2xs"
                      >
                        <div>
                          <span className="font-bold text-slate-800 dark:text-[var(--text-primary)]">
                            {upgrade.grammarStatus === 'clean'
                              ? 'Grammar Check: Clean & clear'
                              : 'Suggested Polish:'}
                          </span>
                          <p className="text-slate-700 dark:text-[var(--text-secondary)] mt-0.5">{upgrade.correctedText}</p>
                        </div>

                        <div>
                          <span className="font-bold text-emerald-900 dark:text-emerald-300">Natural Phrasing:</span>
                          <p className="text-slate-800 dark:text-[var(--text-primary)] mt-0.5 font-medium">
                            “{upgrade.naturalPhrasing}”
                          </p>
                        </div>

                        <p className="text-slate-600 dark:text-[var(--text-muted)] flex items-start gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>{upgrade.tip}</span>
                        </p>

                        <div className="pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                            Phrase: <strong className="text-slate-800 dark:text-[var(--text-primary)]">{upgrade.saveablePhrase}</strong>
                          </span>
                          <button
                            type="button"
                            data-testid="talk-save-phrase-btn"
                            disabled={isPhraseSaved}
                            onClick={() =>
                              onSaveTalkPhrase({
                                phrase: upgrade.saveablePhrase,
                                meaning: upgrade.saveableMeaning,
                                example: upgrade.naturalPhrasing,
                                level: upgrade.saveableLevel,
                                tip: upgrade.tip,
                                scene: currentScene,
                              })
                            }
                            className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                              isPhraseSaved
                                ? 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300'
                                : 'border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)]'
                            }`}
                          >
                            {isPhraseSaved ? (
                              <>
                                <BookmarkCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                                Saved
                              </>
                            ) : (
                              <>
                                <Bookmark className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                                Save
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!isCat && (
                <CatHeadAvatar
                  role="user"
                  persona={persona}
                  equippedOutfits={equippedOutfits}
                  animateState="idle"
                  reducedMotion={progress.reducedMotion}
                  className="mt-0.5"
                />
              )}
            </div>
          );
        })}

        {/* Live AI Thinking Indicator Row */}
        {isReplying && (
          <div
            data-testid="talk-live-thinking-row"
            className="flex items-center gap-2.5 justify-start"
          >
            <CatHeadAvatar
              role="companion"
              animateState="thinking"
              reducedMotion={progress.reducedMotion}
            />
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2 text-xs text-slate-600 dark:text-[var(--text-muted)] shadow-2xs">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-emerald-600 ${
                    progress.reducedMotion ? '' : 'catenglish-dot-1'
                  }`}
                />
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-emerald-600 ${
                    progress.reducedMotion ? '' : 'catenglish-dot-2'
                  }`}
                />
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-emerald-600 ${
                    progress.reducedMotion ? '' : 'catenglish-dot-3'
                  }`}
                />
              </span>
              <span className="font-medium text-slate-700 dark:text-[var(--text-secondary)]">{liveAiStatusLabel}</span>
            </div>
          </div>
        )}

        {/* Live User Drafting Indicator Row */}
        {isDrafting && (
          <div
            data-testid="talk-live-drafting-row"
            className="flex items-center gap-2.5 justify-end"
          >
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tr-sm bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-1.5 text-xs text-slate-600 dark:text-[var(--text-muted)]">
              <span className="font-medium">Drafting reply...</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-slate-500 ${
                    progress.reducedMotion ? '' : 'catenglish-dot-1'
                  }`}
                />
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-slate-500 ${
                    progress.reducedMotion ? '' : 'catenglish-dot-2'
                  }`}
                />
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-slate-500 ${
                    progress.reducedMotion ? '' : 'catenglish-dot-3'
                  }`}
                />
              </span>
            </div>
            <CatHeadAvatar
              role="user"
              persona={persona}
              equippedOutfits={equippedOutfits}
              animateState="thinking"
              reducedMotion={progress.reducedMotion}
            />
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Sticky Bottom Composer + Collapsible Smart Intent Prompts */}
      <div
        className={
          isOverlay
            ? 'px-3 pt-1.5 pb-2 border-t border-slate-200/70 dark:border-slate-800/80 bg-white/75 dark:bg-slate-950/75 space-y-1.5'
            : 'sticky bottom-0 z-10 px-3 sm:px-4 pt-2 pb-2.5 sm:pb-3 border-t border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] space-y-2'
        }
      >
        <div
          className={`${
            micStatusNote || !micSupported ? 'flex' : 'flex lg:hidden'
          } items-center justify-between gap-2`}
        >
          <button
            type="button"
            data-testid="talk-mobile-prompts-toggle"
            onClick={() => setMobilePromptsOpen((v) => !v)}
            aria-expanded={mobilePromptsOpen}
            className="lg:hidden min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 shrink-0"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>{mobilePromptsOpen ? 'Hide prompt ideas' : 'Prompt ideas'}</span>
            <ChevronDown
              className={`w-3 h-3 transition-transform ${mobilePromptsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {(micStatusNote || !micSupported) && (
            <p
              data-testid="talk-mic-status"
              className={`text-[11px] leading-snug truncate lg:whitespace-normal ${
                isListening ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-[var(--text-muted)]'
              }`}
            >
              {micStatusNote ??
                'Write naturally in English below or tap a prompt idea to get started.'}
            </p>
          )}
        </div>

        <div
          className={`${
            mobilePromptsOpen ? 'flex flex-wrap' : 'hidden lg:flex'
          } items-center gap-1.5 lg:overflow-x-auto pb-0.5`}
        >
          <span className="hidden lg:flex text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap shrink-0 items-center gap-1">
            <Lightbulb className="w-3 h-3 text-amber-500" />
            Prompts:
          </span>
          {TALK_INTENT_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              data-testid={`talk-intent-${chip.id}`}
              onClick={() => {
                handleIntentChipClick(chip.id);
                setMobilePromptsOpen(false);
              }}
              title={chip.description}
              className="min-h-[36px] lg:min-h-[28px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:border-emerald-400 hover:bg-emerald-50/60 text-[11px] font-medium text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors"
            >
              {chip.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(chatInput);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            data-testid="talk-mic-btn"
            onClick={handleToggleMic}
            aria-label={isListening ? 'Stop voice recording' : 'Speak with microphone'}
            title={
              micSupported
                ? isListening
                  ? 'Stop listening'
                  : 'Speak in English'
                : 'Speech recognition unavailable in this browser'
            }
            className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              isListening
                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300'
                : micSupported
                  ? 'border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-400 text-slate-700 dark:text-[var(--text-secondary)]'
                  : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)]'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            ref={inputRef}
            type="text"
            data-testid="talk-chat-input"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Write a message in English..."
            aria-label="Message to your cat"
            className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
          />

          <button
            type="submit"
            data-testid="talk-send-btn"
            disabled={!chatInput.trim() || isReplying}
            className="min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:bg-slate-300 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{isReplying ? '...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
