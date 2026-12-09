import React, { createContext, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { LookupAnchorRect, WordLookupPopover } from '../components/WordLookupPopover';
import {
  buildContextLookupResult,
  ContextLookupResult,
  SentenceLookupSegment,
  WordLookupEntry,
} from '../engine/wordLookupEngine';
import { AgeTrack } from '../types/learning';

export interface OpenLookupParams {
  sentenceEn: string;
  segment: SentenceLookupSegment;
  anchorEl: HTMLElement;
  sentenceRu?: string;
  trackOverride?: AgeTrack;
  onSpeakOverride?: (word: string) => void;
  onMeowOverride?: () => void;
}

interface ActiveLookupState {
  result: ContextLookupResult;
  anchorRect: LookupAnchorRect;
  track: AgeTrack;
  onSpeak?: (word: string) => void;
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
  onToggleSaveWord: (entry: WordLookupEntry, sentenceEn?: string) => void;
  onSpeak: (word: string) => void;
  onMeow?: () => void;
  children: React.ReactNode;
}

export const WordLookupProvider: React.FC<WordLookupProviderProps> = ({
  track,
  isWordSaved,
  onToggleSaveWord,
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
      isSaved={isWordSaved(activeLookup.result.entry)}
      onToggleSave={() =>
        onToggleSaveWord(
          activeLookup.result.entry,
          activeLookup.result.sentenceEn
        )
      }
      onClose={closeLookup}
      onSpeak={activeLookup.onSpeak}
      onMeow={activeLookup.onMeow}
    />
  ) : null;

  const fullscreenEl =
    typeof document !== 'undefined' ? (document.fullscreenElement as HTMLElement | null) : null;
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
