import React, { createContext, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { getFullscreenElement } from '../engine/fullscreenHelper';
import { LookupAnchorRect, WordLookupPopover } from '../components/WordLookupPopover';
import {
  buildContextLookupResult,
  ContextLookupResult,
  SentenceLookupSegment,
  WordLookupEntry,
} from '../engine/wordLookupEngine';
import type { VocabCaptureSourceContext } from '../engine/vocabDeckEngine';
import { SpeakOptions } from '../audio/ttsVoices';
import { AgeTrack } from '../types/learning';

export interface OpenLookupParams {
  sentenceEn: string;
  segment: SentenceLookupSegment;
  anchorEl: HTMLElement;
  sentenceRu?: string;
  trackOverride?: AgeTrack;
  sourceContext?: VocabCaptureSourceContext;
  onSpeakOverride?: (word: string, options?: SpeakOptions) => void;
  onMeowOverride?: () => void;
}

interface ActiveLookupState {
  result: ContextLookupResult;
  anchorRect: LookupAnchorRect;
  track: AgeTrack;
  sourceContext?: VocabCaptureSourceContext;
  onSpeak?: (word: string, options?: SpeakOptions) => void;
  onMeow?: () => void;
}

interface WordLookupContextValue {
  track: AgeTrack;
  activeLookup: ActiveLookupState | null;
  openLookup: (params: OpenLookupParams) => void;
  closeLookup: () => void;
}

const WordLookupContext = createContext<WordLookupContextValue | null>(null);

interface WordLookupProviderProps {
  track: AgeTrack;
  isWordSaved: (entry: WordLookupEntry) => boolean;
  onToggleSaveWord: (
    entry: WordLookupEntry,
    sentenceEn?: string,
    sourceContext?: VocabCaptureSourceContext
  ) => void;
  onOpenDictionary?: (word: string) => void;
  onSpeak: (word: string, options?: SpeakOptions) => void;
  onMeow?: () => void;
  children: React.ReactNode;
}

export const WordLookupProvider: React.FC<WordLookupProviderProps> = ({
  track,
  isWordSaved,
  onToggleSaveWord,
  onOpenDictionary,
  onSpeak,
  onMeow,
  children,
}) => {
  const [activeLookup, setActiveLookup] = useState<ActiveLookupState | null>(null);

  const closeLookup = useCallback(() => {
    setActiveLookup(null);
  }, []);

  const openLookup = useCallback(
    (params: OpenLookupParams) => {
      const effectiveTrack = params.trackOverride ?? track;
      const result = buildContextLookupResult(params.sentenceEn, params.segment, {
        track: effectiveTrack,
        sentenceRu: params.sentenceRu,
      });
      if (!result) return;

      const rect = params.anchorEl.getBoundingClientRect();
      const anchorRect: LookupAnchorRect = {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
      };

      setActiveLookup((prev) => {
        if (
          prev &&
          prev.result.entry.lemma === result.entry.lemma &&
          prev.result.surface === result.surface &&
          prev.result.sentenceEn === result.sentenceEn &&
          Math.abs(prev.anchorRect.left - anchorRect.left) < 4 &&
          Math.abs(prev.anchorRect.top - anchorRect.top) < 4
        ) {
          return null;
        }
        return {
          result,
          anchorRect,
          track: effectiveTrack,
          sourceContext: params.sourceContext,
          onSpeak: params.onSpeakOverride ?? onSpeak,
          onMeow: params.onMeowOverride ?? onMeow,
        };
      });
    },
    [onMeow, onSpeak, track]
  );

  const popoverNode = activeLookup ? (
    <WordLookupPopover
      result={activeLookup.result}
      anchorRect={activeLookup.anchorRect}
      track={activeLookup.track}
      sourceContext={activeLookup.sourceContext}
      isSaved={isWordSaved(activeLookup.result.entry)}
      onToggleSave={() =>
        onToggleSaveWord(
          activeLookup.result.entry,
          activeLookup.result.sentenceEn,
          activeLookup.sourceContext
        )
      }
      onClose={closeLookup}
      onOpenDictionary={onOpenDictionary}
      onSpeak={activeLookup.onSpeak}
      onMeow={activeLookup.onMeow}
    />
  ) : null;

  const fullscreenEl =
    typeof document !== 'undefined' ? (getFullscreenElement() as HTMLElement | null) : null;
  const shouldPortalIntoFullscreen =
    Boolean(fullscreenEl) &&
    fullscreenEl !== document.documentElement &&
    fullscreenEl !== document.body;

  return (
    <WordLookupContext.Provider
      value={{
        track,
        activeLookup,
        openLookup,
        closeLookup,
      }}
    >
      {children}
      {popoverNode &&
        (shouldPortalIntoFullscreen && fullscreenEl
          ? createPortal(popoverNode, fullscreenEl)
          : popoverNode)}
    </WordLookupContext.Provider>
  );
};

export function useWordLookup(): WordLookupContextValue | null {
  return useContext(WordLookupContext);
}
