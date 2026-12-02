import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cat,
  CheckCircle2,
  Coins,
  Lightbulb,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import {
  buildSceneForTalkAction,
  generateLocalCatReply,
  getDifficultyDefaultFromTrack,
  getRecommendedNextMicroTask,
  TALK_DIFFICULTY_OPTIONS,
  TALK_MICRO_TASKS,
  TALK_TOPICS,
  TalkDifficulty,
  TalkSceneActionId,
  TalkTopicId,
} from '../engine/talkWithCatEngine';
import { SceneSpec, UserProgress } from '../types/learning';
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

interface TalkChatMessage {
  id: string;
  role: 'cat' | 'user';
  text: string;
  gentleCoach?: string;
  actionLabel?: string;
  rewardCoins?: number;
  rewardXp?: number;
  taskTitle?: string;
}

interface TalkWithCatViewProps {
  progress: UserProgress;
  currentScene: SceneSpec;
  onSyncScene: (scene: SceneSpec, react?: 'happy' | 'oops' | 'pet') => void;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenOutfitShop: () => void;
  onCompleteTalkTask: (
    taskId: string,
    coinReward: number,
    xpReward: number
  ) => { awardedCoins: number; awardedXp: number; alreadyCompleted: boolean };
}

const QUICK_STAGE_TRIGGERS: {
  id: TalkSceneActionId;
  label: string;
  sayPrompt: string;
}[] = [
  { id: 'lounge-chat', label: 'Cozy Lounge', sayPrompt: 'Let us sit on the cozy sofas and chat!' },
  { id: 'box-jump', label: 'Jump in Box', sayPrompt: 'You jumped into the mint box!' },
  { id: 'tunnel-run', label: 'Run Tunnel', sayPrompt: 'You ran through the mint tunnel!' },
  { id: 'calm-down', label: 'Calm / Low Battery', sayPrompt: 'Let us calm down and rest.' },
  { id: 'fence-jump', label: 'Jump Fence', sayPrompt: 'You jumped over the fence!' },
];

export const TalkWithCatView: React.FC<TalkWithCatViewProps> = ({
  progress,
  currentScene,
  onSyncScene,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onCompleteTalkTask,
}) => {
  const persona = progress.activeCatPersona ?? 'classic';
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );

  const [difficulty, setDifficulty] = useState<TalkDifficulty>(() =>
    getDifficultyDefaultFromTrack(progress.track)
  );
  const [topicId, setTopicId] = useState<TalkTopicId>('routine');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(progress.voiceEnabled);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [isReplying, setIsReplying] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micStatusNote, setMicStatusNote] = useState<string | null>(null);

  const initialTopic = TALK_TOPICS[0];
  const [hintChips, setHintChips] = useState<string[]>(
    () => initialTopic.hintsByDifficulty[getDifficultyDefaultFromTrack(progress.track)]
  );
  const [messages, setMessages] = useState<TalkChatMessage[]>(() => [
    {
      id: 'talk-welcome',
      role: 'cat',
      text: initialTopic.openingByDifficulty[getDifficultyDefaultFromTrack(progress.track)],
      actionLabel: buildSceneForTalkAction(
        initialTopic.defaultActionId,
        persona,
        equippedOutfits
      ).actionLabel,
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
  const initializedSceneRef = useRef(false);

  const completedTaskIds = progress.talkCompletedTaskIds ?? [];
  const activeTask = useMemo(
    () => getRecommendedNextMicroTask(completedTaskIds),
    [completedTaskIds]
  );

  const speechCtor = useMemo<SpeechRecognitionCtor | null>(() => {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }, []);

  const micSupported = Boolean(speechCtor);

  useEffect(() => {
    if (initializedSceneRef.current) return;
    initializedSceneRef.current = true;
    const starter = buildSceneForTalkAction(
      initialTopic.defaultActionId,
      persona,
      equippedOutfits
    );
    onSyncScene(starter.scene, starter.reactionType);
  }, [equippedOutfits, initialTopic.defaultActionId, onSyncScene, persona]);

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

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const speakCatLine = useCallback(
    (text: string) => {
      if (!autoSpeak) return;
      onSpeak(text);
    },
    [autoSpeak, onSpeak]
  );

  const handleSelectTopic = (nextTopicId: TalkTopicId) => {
    const topic = TALK_TOPICS.find((t) => t.id === nextTopicId) ?? TALK_TOPICS[0];
    setTopicId(nextTopicId);
    setHintChips(topic.hintsByDifficulty[difficulty]);

    const built = buildSceneForTalkAction(topic.defaultActionId, persona, equippedOutfits);
    onSyncScene(built.scene, built.reactionType);
    onMeow(built.meowMood);

    const opening = topic.openingByDifficulty[difficulty];
    setMessages((prev) => [
      ...prev.slice(-14),
      {
        id: nextMsgId(),
        role: 'cat',
        text: opening,
        actionLabel: built.actionLabel,
      },
    ]);
    speakCatLine(opening);
  };

  const handleSelectDifficulty = (nextDiff: TalkDifficulty) => {
    setDifficulty(nextDiff);
    const topic = TALK_TOPICS.find((t) => t.id === topicId) ?? TALK_TOPICS[0];
    setHintChips(topic.hintsByDifficulty[nextDiff]);
  };

  const handleQuickStageAction = (actionId: TalkSceneActionId, samplePhrase: string) => {
    const built = buildSceneForTalkAction(actionId, persona, equippedOutfits);
    onSyncScene(built.scene, built.reactionType);
    onMeow(built.meowMood);
    setChatInput(samplePhrase);
    inputRef.current?.focus();
  };

  const handleInsertHint = (hintText: string) => {
    setChatInput(hintText);
    inputRef.current?.focus();
  };

  const handleToggleMic = () => {
    if (!speechCtor) {
      setMicStatusNote(
        'Voice microphone is not available in this browser. Type below or tap a phrase hint!'
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setMicStatusNote('Transcript ready — edit below or tap Send.');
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
        setMicStatusNote('Could not capture voice right now — you can type or tap a hint.');
      };

      recognition.onend = () => {
        setIsListening(false);
        setMicStatusNote((prev) =>
          prev === 'Listening... speak in English, then edit or send.'
            ? 'Voice captured — review or edit below before sending!'
            : prev
        );
        inputRef.current?.focus();
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      setMicStatusNote('Listening... speak in English, then edit or send.');
      recognition.start();
    } catch {
      setIsListening(false);
      setMicStatusNote('Microphone could not start — type below or tap a phrase hint.');
    }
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

    setMessages((prev) => [
      ...prev.slice(-14),
      {
        id: nextMsgId(),
        role: 'user',
        text: trimmed,
      },
    ]);

    const localTurn = generateLocalCatReply({
      userText: trimmed,
      difficulty,
      topicId,
      persona,
      equippedOutfits,
      currentScene,
      completedTaskIds,
      activeTaskId: activeTask?.id ?? null,
      turnCount: messages.length,
    });

    let finalReply = localTurn.reply;
    let finalCoach = localTurn.gentleCoach;
    let finalScene = localTurn.scene;
    let finalSceneChanged = localTurn.sceneChanged;
    let finalActionLabel = localTurn.actionLabel;
    let finalReaction = localTurn.reactionType;
    let finalMeow = localTurn.meowMood;

    if (geminiEnabled) {
      setIsReplying(true);
      try {
        const topicTitle =
          TALK_TOPICS.find((t) => t.id === topicId)?.title ?? 'Daily Routine';
        const resp = await fetch('/api/talk-with-cat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            difficulty,
            topicTitle,
            persona,
            outfits: equippedOutfits,
            sceneCaption: currentScene.caption,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            reply?: string;
            gentleCoach?: string;
            actionId?: TalkSceneActionId | null;
          };
          if (data.reply) finalReply = data.reply;
          if (data.gentleCoach) finalCoach = data.gentleCoach;
          if (!finalSceneChanged && data.actionId) {
            const built = buildSceneForTalkAction(data.actionId, persona, equippedOutfits);
            finalScene = built.scene;
            finalSceneChanged = true;
            finalActionLabel = built.actionLabel;
            finalReaction = built.reactionType;
            finalMeow = built.meowMood;
          }
        }
      } catch {
        // Use localTurn fallback seamlessly
      } finally {
        setIsReplying(false);
      }
    }

    if (finalSceneChanged) {
      onSyncScene(finalScene, finalReaction);
    }
    onMeow(finalMeow);

    let awardedCoins = 0;
    let awardedXp = 0;
    let completedTaskTitle: string | undefined;
    if (localTurn.completedTask) {
      const rewardRes = onCompleteTalkTask(
        localTurn.completedTask.id,
        localTurn.completedTask.coinReward,
        localTurn.completedTask.xpReward
      );
      if (!rewardRes.alreadyCompleted) {
        awardedCoins = rewardRes.awardedCoins;
        awardedXp = rewardRes.awardedXp;
        completedTaskTitle = localTurn.completedTask.title;
      }
    }

    setHintChips(localTurn.followUpHints);
    setMessages((prev) => [
      ...prev.slice(-14),
      {
        id: nextMsgId(),
        role: 'cat',
        text: finalReply,
        gentleCoach: finalCoach,
        actionLabel: finalSceneChanged ? finalActionLabel : undefined,
        rewardCoins: awardedCoins > 0 ? awardedCoins : undefined,
        rewardXp: awardedXp > 0 ? awardedXp : undefined,
        taskTitle: completedTaskTitle,
      },
    ]);

    speakCatLine(finalReply);
  };

  const personaLabel = persona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat';
  const coins = progress.coins ?? 60;

  return (
    <section
      className="bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden"
      data-testid="talk-with-cat-view"
    >
      {/* Top Bar: Title, Persona, Difficulty, Auto-Voice, Coins & Shop */}
      <div className="px-4 py-3 border-b border-slate-200 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              Talk with Cat
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Cozy Lounge · {personaLabel} · {completedTaskIds.length}/{TALK_MICRO_TASKS.length} chat tasks
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              data-testid="talk-coin-balance"
              className="min-h-[34px] px-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins}
            </span>

            <button
              type="button"
              data-testid="talk-toggle-voice"
              onClick={() => setAutoSpeak((v) => !v)}
              aria-pressed={autoSpeak}
              className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                autoSpeak
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {autoSpeak ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
              {autoSpeak ? 'Voice On' : 'Muted'}
            </button>

            <button
              type="button"
              data-testid="talk-meow-btn"
              onClick={() => onMeow('happy')}
              className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700" />
              Meow
            </button>

            <button
              type="button"
              data-testid="talk-open-shop"
              onClick={onOpenOutfitShop}
              className="min-h-[34px] px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#6ED3A7]" />
              Shop
            </button>
          </div>
        </div>

        {/* Difficulty Selector + Topic Starters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Conversation difficulty"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 border border-slate-200"
          >
            {TALK_DIFFICULTY_OPTIONS.map((opt) => {
              const active = difficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`talk-difficulty-${opt.id}`}
                  onClick={() => handleSelectDifficulty(opt.id)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {TALK_TOPICS.map((topic) => {
              const active = topicId === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  data-testid={`talk-topic-${topic.id}`}
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`min-h-[30px] px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {topic.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Smooth In-Chat Micro-Task Strip */}
      <div className="px-4 py-2.5 bg-emerald-50/60 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
        {activeTask ? (
          <>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-emerald-950">
                  Next step: {activeTask.title}
                </span>
                <span className="font-mono text-[11px] font-bold text-amber-800 bg-amber-100/90 border border-amber-200 rounded-md px-1.5 py-0.5 tabular-nums whitespace-nowrap shrink-0">
                  +{activeTask.coinReward} coins
                </span>
              </div>
              <p className="text-xs text-emerald-900/85 mt-0.5 leading-snug">
                {activeTask.promptHint}
              </p>
            </div>
            <button
              type="button"
              data-testid="talk-use-task-example"
              onClick={() => handleInsertHint(activeTask.exampleByDifficulty[difficulty])}
              className="min-h-[32px] px-2.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-xs font-semibold text-emerald-900 shrink-0"
            >
              Use example
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-950">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            All {TALK_MICRO_TASKS.length} chat micro-tasks completed! Keep chatting freely or trigger 3D moves.
          </div>
        )}
      </div>

      {/* Quick 3D Stage Action Triggers */}
      <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0 mr-0.5">
          Act out:
        </span>
        {QUICK_STAGE_TRIGGERS.map((btn) => (
          <button
            key={btn.id}
            type="button"
            data-testid={`talk-stage-trigger-${btn.id}`}
            onClick={() => handleQuickStageAction(btn.id, btn.sayPrompt)}
            className="min-h-[28px] px-2.5 rounded-lg border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Conversation Thread */}
      <div
        className="px-4 py-3 space-y-3 h-[280px] sm:h-[310px] overflow-y-auto bg-[#fafcfb]"
        data-testid="talk-message-list"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white rounded-br-sm'
                  : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm shadow-2xs'
              }`}
            >
              {msg.role === 'cat' ? (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 text-sm text-slate-900">
                      <InteractiveText
                        text={msg.text}
                        showRussian={progress.showRussian}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeak(msg.text)}
                      aria-label="Listen to cat reply"
                      className="min-w-[30px] min-h-[30px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800 flex items-center justify-center shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {(msg.actionLabel || msg.rewardCoins) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {msg.actionLabel && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-900">
                          <Sparkles className="w-3 h-3 text-emerald-600" />
                          {msg.actionLabel}
                        </span>
                      )}
                      {msg.rewardCoins && (
                        <span
                          data-testid="talk-reward-badge"
                          className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-300 px-2 py-0.5 font-bold text-amber-900 tabular-nums"
                        >
                          <Coins className="w-3 h-3 text-amber-600" />
                          +{msg.rewardCoins} Coins · +{msg.rewardXp} XP
                          {msg.taskTitle ? ` (${msg.taskTitle})` : ''}
                        </span>
                      )}
                    </div>
                  )}

                  {msg.gentleCoach && (
                    <div className="rounded-lg bg-amber-50/70 border border-amber-200 px-2.5 py-1.5 text-xs text-slate-700 leading-snug">
                      <Lightbulb className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-amber-600" />
                      {msg.gentleCoach}
                    </div>
                  )}
                </div>
              ) : (
                <p className="leading-relaxed">{msg.text}</p>
              )}
            </div>
          </div>
        ))}
        <div ref={scrollEndRef} />
      </div>

      {/* Phrase-Building Hint Chips */}
      <div className="px-4 pt-2.5 pb-2.5 border-t border-slate-200 bg-white space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0 flex items-center gap-1 mr-0.5">
            <Lightbulb className="w-3 h-3 text-amber-500" />
            Ideas:
          </span>
          {hintChips.slice(0, 3).map((hint) => (
            <button
              key={hint}
              type="button"
              data-testid="talk-hint-chip"
              onClick={() => handleInsertHint(hint)}
              className="min-h-[30px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50/60 text-xs font-medium text-slate-700 text-left transition-colors"
            >
              {hint}
            </button>
          ))}
        </div>

        {/* Voice Status / Graceful Fallback Notice */}
        {(micStatusNote || !micSupported) && (
          <p
            data-testid="talk-mic-status"
            className={`text-[11px] leading-snug ${
              isListening ? 'text-emerald-700 font-semibold' : 'text-slate-500'
            }`}
          >
            {micStatusNote ??
              'Tip: Type in English below or tap any phrase idea above. Voice mic activates on supported browsers.'}
          </p>
        )}

        {/* Editable Voice + Text Composer */}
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
            className={`min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              isListening
                ? 'border-rose-500 bg-rose-50 text-rose-700 animate-pulse'
                : micSupported
                  ? 'border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-400 text-slate-700'
                  : 'border-slate-200 bg-slate-100 text-slate-400'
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
            placeholder="Say or type something to your cat..."
            aria-label="Message to your cat"
            className="flex-1 min-w-0 min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
          />

          <button
            type="submit"
            data-testid="talk-send-btn"
            disabled={!chatInput.trim() || isReplying}
            className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            {isReplying ? 'Thinking...' : 'Send'}
          </button>
        </form>
      </div>
    </section>
  );
};
