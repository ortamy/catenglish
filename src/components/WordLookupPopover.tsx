import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  BookOpenText,
  Cat,
  Clapperboard,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { SpeakOptions } from '../audio/ttsVoices';
import { useI18n } from '../context/I18nContext';
import type { VocabCaptureSourceContext } from '../engine/vocabDeckEngine';
import { ContextLookupResult } from '../engine/wordLookupEngine';
import { AgeTrack, CefrLevel } from '../types/learning';

export interface LookupAnchorRect {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

interface WordLookupPopoverProps {
  result: ContextLookupResult;
  anchorRect: LookupAnchorRect;
  track: AgeTrack;
  sourceContext?: VocabCaptureSourceContext;
  isSaved: boolean;
  saveDisabled?: boolean;
  onToggleSave: () => void;
  onClose: () => void;
  onOpenDictionary?: (word: string) => void;
  onSpeak?: (word: string, options?: SpeakOptions) => void;
  onMeow?: () => void;
}

function getCefrBadgeClasses(level: CefrLevel): string {
  if (level === 'A1' || level === 'A2') {
    return 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/80';
  }
  if (level === 'B1' || level === 'B2') {
    return 'bg-sky-100 dark:bg-sky-900/45 text-sky-900 dark:text-sky-300 border-sky-300';
  }
  return 'bg-violet-100 dark:bg-violet-900/45 text-violet-900 dark:text-violet-300 border-violet-300';
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedSentence(
  sentence: string,
  terms: string[],
  highlightClassName: string
): React.ReactNode {
  const cleanTerms = terms
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (cleanTerms.length === 0) return sentence;

  const pattern = cleanTerms.map(escapeRegExp).join('|');
  const regex = new RegExp(`(${pattern})`, 'gi');
  const parts = sentence.split(regex);

  return parts.map((part, idx) => {
    const isMatch = cleanTerms.some((t) => t.toLowerCase() === part.toLowerCase());
    return isMatch ? (
      <mark key={idx} className={highlightClassName}>
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    );
  });
}

export const WordLookupPopover: React.FC<WordLookupPopoverProps> = ({
  result,
  anchorRect,
  track,
  sourceContext,
  isSaved,
  saveDisabled = false,
  onToggleSave,
  onClose,
  onOpenDictionary,
  onSpeak,
  onMeow,
}) => {
  const { scaffolding, t } = useI18n();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [justSavedToast, setJustSavedToast] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: Math.max(12, anchorRect.bottom + 8),
    left: Math.max(12, anchorRect.left),
  });

  const isMobile = viewport.width < 640;

  useEffect(() => {
    setJustSavedToast(false);
  }, [result.entry.lemma, result.sentenceEn]);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useLayoutEffect(() => {
    if (isMobile) return;
    const el = popoverRef.current;
    const popWidth = el ? el.offsetWidth : Math.min(390, viewport.width - 24);
    const popHeight = el ? el.offsetHeight : 340;
    const margin = 12;

    const centeredLeft = anchorRect.left + anchorRect.width / 2 - popWidth / 2;
    const left = Math.min(
      Math.max(margin, centeredLeft),
      Math.max(margin, viewport.width - popWidth - margin)
    );

    const belowTop = anchorRect.bottom + 8;
    const aboveTop = anchorRect.top - popHeight - 8;
    let top = belowTop;
    if (belowTop + popHeight > viewport.height - margin && aboveTop >= margin) {
      top = aboveTop;
    } else {
      top = Math.min(
        Math.max(margin, belowTop),
        Math.max(margin, viewport.height - popHeight - margin)
      );
    }

    setCoords({ top, left });
  }, [anchorRect, isMobile, result, viewport.height, viewport.width]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('[data-lookup-token="true"]')) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const { entry } = result;
  const surfaceClean = result.surface.trim();
  const showBaseLemma =
    surfaceClean.toLowerCase() !== entry.lemma.toLowerCase();

  const cardBody = (
    <>
      {/* Header: Word, Base Lemma, IPA, CEFR & Part of Speech */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-[var(--border-subtle)]">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-tight">
              {surfaceClean || entry.word}
            </span>
            {showBaseLemma && (
              <span
                data-testid="lookup-lemma"
                className="text-[11px] font-semibold text-slate-600 dark:text-[var(--text-muted)] bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-1.5 py-0.5"
              >
                lemma: <strong className="text-slate-900 dark:text-[var(--text-primary)]">{entry.lemma}</strong>
              </span>
            )}
            <span
              data-testid="lookup-cefr-badge"
              className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md border ${getCefrBadgeClasses(
                entry.level
              )}`}
            >
              {entry.level}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span data-testid="lookup-phonetic" className="font-mono text-slate-500 dark:text-[var(--text-muted)]">
              {entry.phonetic}
            </span>
            <span
              data-testid="lookup-pos"
              className="font-semibold text-emerald-700 dark:text-emerald-400"
            >
              {entry.partOfSpeech}
            </span>
            {entry.isPhrase && (
              <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded px-1.5 py-0.5">
                phrase
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          data-testid="lookup-close-btn"
          onClick={onClose}
          aria-label={t('common.close')}
          className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] flex items-center justify-center shrink-0 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Section A: Context Sentence */}
      <div
        data-testid="lookup-context-section"
        className="mt-3 rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/90 dark:border-[var(--border-hairline)] p-3 space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
            Context
          </span>
          {!scaffolding.englishImmersionOnly && (
            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
              {result.isSynthesizedRu ? 'Контекст' : 'Перевод предложения'}
            </span>
          )}
        </div>

        <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
          {renderHighlightedSentence(
            result.sentenceEn,
            [surfaceClean || entry.word],
            'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-950 dark:text-emerald-300 font-bold px-1 rounded'
          )}
        </p>

        {!scaffolding.englishImmersionOnly && result.sentenceRu && (
          <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-slate-200/70">
            {renderHighlightedSentence(
              result.sentenceRu,
              result.matchedRuHighlights,
              'bg-amber-100 dark:bg-amber-900/45 text-slate-950 dark:text-[var(--text-primary)] font-semibold px-1 rounded'
            )}
          </p>
        )}
      </div>

      {/* Section B: Word Breakdown */}
      <div
        data-testid="lookup-breakdown-section"
        className="mt-3 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]">
            Word Breakdown
          </span>
          {track === 'kids' && (
            <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 rounded-md px-1.5 py-0.5 inline-flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              {t('settings.track.kids.label')}
            </span>
          )}
        </div>

        {!scaffolding.englishImmersionOnly && (
          <p className="text-sm font-bold text-emerald-900 dark:text-emerald-300">
            {entry.ruTranslation}
          </p>
        )}

        <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
          {result.explanation}
        </p>

        {entry.physicsTip && (
          <p className="text-[11px] text-emerald-900 dark:text-emerald-200 bg-emerald-50/75 dark:bg-[#122621] border border-emerald-200 dark:border-emerald-500/40 rounded-lg px-2.5 py-1.5 leading-snug">
            <BookOpen className="w-3 h-3 inline mr-1 -mt-0.5 text-emerald-700 dark:text-emerald-400" />
            {entry.physicsTip}
          </p>
        )}

        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] italic">
          “{entry.example}”
        </p>

        {sourceContext && (
          <div
            data-testid="lookup-memory-anchor-preview"
            className="rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-2.5 py-2 flex items-center gap-2 text-[11px] text-slate-700 dark:text-[var(--text-secondary)]"
          >
            {sourceContext.originMode === 'cinema' ? (
              <Clapperboard className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            ) : sourceContext.originMode === 'town' ? (
              <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            ) : sourceContext.originMode === 'detective' ? (
              <Search className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            ) : (
              <Compass className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 dark:text-[var(--text-primary)] truncate">
                Anchor: {sourceContext.originLabel}
                {sourceContext.originDetail ? ` · ${sourceContext.originDetail}` : ''}
              </p>
              {(sourceContext.visualTag || sourceContext.sceneOverride?.caption) && (
                <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                  Scene: {sourceContext.visualTag ?? sourceContext.sceneOverride?.caption}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions: Pronounce + Save to Flashcards + Meow */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {onSpeak && (
            <button
              type="button"
              data-testid="lookup-speak-btn"
              onClick={() => onSpeak(entry.word, { isSingleWord: !entry.isPhrase })}
              className="min-h-[42px] sm:min-h-[38px] px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {t('common.speak')}
            </button>
          )}

          <button
            type="button"
            data-testid="lookup-save-flashcard-btn"
            disabled={saveDisabled}
            aria-pressed={saveDisabled ? false : isSaved}
            title={
              saveDisabled
                ? 'Saving requires an active study session context.'
                : undefined
            }
            onClick={() => {
              if (saveDisabled) return;
              const willSave = !isSaved;
              onToggleSave();
              setJustSavedToast(willSave);
            }}
            className={`min-h-[42px] sm:min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
              saveDisabled
                ? 'bg-slate-100 dark:bg-[var(--surface-muted)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 dark:text-[var(--text-muted)] cursor-not-allowed'
                : isSaved
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                  : 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
            }`}
          >
            {saveDisabled ? (
              <>
                <BookmarkPlus className="w-3.5 h-3.5 opacity-60" />
                Save unavailable
              </>
            ) : isSaved ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Saved in Deck ✓
              </>
            ) : (
              <>
                <BookmarkPlus className="w-3.5 h-3.5" />
                + Save to Flashcards
              </>
            )}
          </button>

          {onOpenDictionary && (
            <button
              type="button"
              data-testid="lookup-open-dictionary-btn"
              onClick={() => {
                onClose();
                onOpenDictionary(entry.lemma || entry.word);
              }}
              className="min-h-[42px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <BookOpenText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              {t('dictionary.quickOpenBtn')}
            </button>
          )}

          {onMeow && (
            <button
              type="button"
              onClick={onMeow}
              aria-label="Cat meow"
              className="min-h-[42px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors ml-auto"
            >
              <Cat className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Meow
            </button>
          )}
        </div>

        {justSavedToast && isSaved && (
          <p
            data-testid="lookup-saved-feedback"
            className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            {sourceContext
              ? `Saved with ${sourceContext.originLabel} scene anchor to your 3D Deck.`
              : 'Saved to your 3D Vocab Deck.'}
          </p>
        )}
      </div>
    </>
  );

  if (typeof document === 'undefined') return null;

  if (isMobile) {
    return createPortal(
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40"
        style={{
          paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        <div
          ref={popoverRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Dictionary entry for ${entry.word}`}
          data-testid="word-lookup-popover"
          data-layout="mobile-sheet"
          className="w-full max-w-md max-h-[82dvh] overflow-y-auto overflow-x-hidden rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[var(--surface-card)] shadow-2xl p-4 text-left"
        >
          {cardBody}
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Dictionary entry for ${entry.word}`}
      data-testid="word-lookup-popover"
      data-layout="desktop-anchored"
      style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
      className="fixed z-[70] w-[390px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-24px)] overflow-y-auto rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[var(--surface-card)] shadow-2xl p-4 text-left"
    >
      {cardBody}
    </div>,
    document.body
  );
};
