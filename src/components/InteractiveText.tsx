import React, { useMemo, useState } from 'react';
import { useWordLookup } from '../context/WordLookupContext';
import {
  buildContextLookupResult,
  ContextLookupResult,
  tokenizeSentenceForLookup,
} from '../engine/wordLookupEngine';
import type { VocabCaptureSourceContext } from '../engine/vocabDeckEngine';
import { SpeakOptions } from '../audio/ttsVoices';
import { AgeTrack } from '../types/learning';
import { LookupAnchorRect, WordLookupPopover } from './WordLookupPopover';

interface InteractiveTextProps {
  text: string;
  as?: 'span' | 'div' | 'p';
  sentenceEn?: string;
  sentenceRu?: string;
  highlightTerms?: string[];
  track?: AgeTrack;
  showRussian?: boolean;
  sourceContext?: VocabCaptureSourceContext;
  onSpeak?: (word: string, options?: SpeakOptions) => void;
  onMeow?: () => void;
  className?: string;
}

export const InteractiveText: React.FC<InteractiveTextProps> = ({
  text,
  as = 'span',
  sentenceEn,
  sentenceRu,
  highlightTerms,
  track,
  sourceContext,
  onSpeak,
  onMeow,
  className = '',
}) => {
  const lookupCtx = useWordLookup();
  const [localFallback, setLocalFallback] = useState<{
    result: ContextLookupResult;
    anchorRect: LookupAnchorRect;
  } | null>(null);
  const [localSaved, setLocalSaved] = useState(false);

  const segments = useMemo(() => tokenizeSentenceForLookup(text), [text]);
  const fullContextEn = sentenceEn ?? text;
  const effectiveTrack: AgeTrack = track ?? lookupCtx?.track ?? 'teens';

  const normalizedHighlights = useMemo(
    () =>
      (highlightTerms ?? [])
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    [highlightTerms]
  );

  const Tag = as;

  return (
    <>
      <Tag className={className}>
        {segments.map((seg, idx) => {
          if (!seg.entry) {
            return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
          }

          const entry = seg.entry;
          const surface = seg.matchedSurface || seg.text;
          const isHighlightedTarget = normalizedHighlights.some(
            (term) =>
              term === surface.toLowerCase() || term === entry.lemma.toLowerCase()
          );

          const isActive = lookupCtx
            ? lookupCtx.activeLookup?.result.entry.lemma === entry.lemma &&
              lookupCtx.activeLookup?.result.surface === surface &&
              lookupCtx.activeLookup?.result.sentenceEn === fullContextEn
            : localFallback?.result.entry.lemma === entry.lemma &&
              localFallback?.result.surface === surface;

          const testIdSlug = entry.lemma.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '');

          return (
            <React.Fragment key={`${surface}-${idx}`}>
              {seg.leadingPunctuation}
              <button
                type="button"
                data-lookup-token="true"
                data-testid={`lookup-word-${testIdSlug || 'word'}`}
                aria-label={`Look up ${surface}`}
                onClick={(e) => {
                  e.stopPropagation();
                  const targetEl = e.currentTarget;
                  if (lookupCtx) {
                    lookupCtx.openLookup({
                      sentenceEn: fullContextEn,
                      segment: seg,
                      anchorEl: targetEl,
                      sentenceRu,
                      trackOverride: track,
                      sourceContext,
                      onSpeakOverride: onSpeak,
                      onMeowOverride: onMeow,
                    });
                    return;
                  }

                  const built = buildContextLookupResult(fullContextEn, seg, {
                    track: effectiveTrack,
                    sentenceRu,
                  });
                  if (!built) return;
                  const rect = targetEl.getBoundingClientRect();
                  setLocalFallback((prev) =>
                    prev &&
                    prev.result.entry.lemma === built.entry.lemma &&
                    prev.result.surface === built.surface
                      ? null
                      : {
                          result: built,
                          anchorRect: {
                            top: rect.top,
                            bottom: rect.bottom,
                            left: rect.left,
                            width: rect.width,
                          },
                        }
                  );
                }}
                className={`inline text-inherit underline decoration-dotted underline-offset-4 rounded-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-200/80 text-emerald-950 dark:text-emerald-300 font-semibold px-0.5 decoration-emerald-700'
                    : isHighlightedTarget
                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-950 dark:text-emerald-300 font-bold px-1.5 py-0.5 rounded-md decoration-emerald-600'
                      : 'decoration-emerald-500/70 hover:bg-emerald-500/15'
                }`}
                title={`Tap to look up "${surface}"`}
              >
                {surface}
              </button>
              {seg.trailingPunctuation}
            </React.Fragment>
          );
        })}
      </Tag>

      {!lookupCtx && localFallback && (
        <WordLookupPopover
          result={localFallback.result}
          anchorRect={localFallback.anchorRect}
          track={effectiveTrack}
          sourceContext={sourceContext}
          isSaved={localSaved}
          onToggleSave={() => setLocalSaved((s) => !s)}
          onClose={() => setLocalFallback(null)}
          onSpeak={onSpeak}
          onMeow={onMeow}
        />
      )}
    </>
  );
};
