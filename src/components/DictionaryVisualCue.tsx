import React from 'react';
import type { DictionaryVisualMotif } from '../types/dictionary';

interface DictionaryVisualCueProps {
  motif: DictionaryVisualMotif;
  formula: string;
  caption: string;
  reducedMotion?: boolean;
}

const MOTIF_ACCENTS: Record<
  DictionaryVisualMotif,
  { stroke: string; fillSoft: string; chipBg: string }
> = {
  'lens-beam': { stroke: '#0f766e', fillSoft: '#ccfbf1', chipBg: 'bg-teal-50/70 dark:bg-[#172124]' },
  'speech-wave': { stroke: '#0369a1', fillSoft: '#e0f2fe', chipBg: 'bg-sky-50/70 dark:bg-[#17212a]' },
  'send-arc': { stroke: '#059669', fillSoft: '#d1fae5', chipBg: 'bg-emerald-50/70 dark:bg-[#152220]' },
  'carry-bridge': { stroke: '#0f766e', fillSoft: '#ccfbf1', chipBg: 'bg-teal-50/70 dark:bg-[#172124]' },
  'step-yield': { stroke: '#047857', fillSoft: '#d1fae5', chipBg: 'bg-emerald-50/70 dark:bg-[#152220]' },
  'arch-build': { stroke: '#4338ca', fillSoft: '#e0e7ff', chipBg: 'bg-indigo-50/70 dark:bg-[#1b1f2c]' },
  'vector-path': { stroke: '#059669', fillSoft: '#d1fae5', chipBg: 'bg-emerald-50/70 dark:bg-[#152220]' },
  'polarity-flip': { stroke: '#b45309', fillSoft: '#fef3c7', chipBg: 'bg-amber-50/70 dark:bg-[#221f19]' },
  'shield-cushion': { stroke: '#6d28d9', fillSoft: '#ede9fe', chipBg: 'bg-violet-50/70 dark:bg-[#1e1b29]' },
  'idiom-spark': { stroke: '#be185d', fillSoft: '#fce7f3', chipBg: 'bg-pink-50/70 dark:bg-[#241b22]' },
};

function renderMotifDiagram(motif: DictionaryVisualMotif, stroke: string, fillSoft: string) {
  switch (motif) {
    case 'lens-beam':
      return (
        <>
          <rect x="44" y="16" width="38" height="28" rx="6" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <circle cx="22" cy="30" r="9" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          <circle cx="22" cy="30" r="3" fill={stroke} />
          <path d="M31 30 L56 30" stroke={stroke} strokeWidth="2" strokeDasharray="3 2" />
          <path d="M52 25 L58 30 L52 35" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'speech-wave':
      return (
        <>
          <circle cx="22" cy="30" r="10" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <path d="M38 22 C44 26, 44 34, 38 38" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M47 17 C56 24, 56 36, 47 43" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M56 13 C67 22, 67 38, 56 47" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <rect x="70" y="21" width="16" height="18" rx="4" fill="#ffffff" stroke={stroke} strokeWidth="2" />
        </>
      );
    case 'send-arc':
      return (
        <>
          <rect x="10" y="34" width="18" height="12" rx="3" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <rect x="66" y="34" width="20" height="12" rx="3" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          <path d="M26 32 C38 12, 60 12, 72 30" fill="none" stroke={stroke} strokeWidth="2" strokeDasharray="4 3" />
          <path d="M67 27 L73 31 L74 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'carry-bridge':
      return (
        <>
          <path d="M12 42 L84 42" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <rect x="20" y="24" width="16" height="14" rx="3" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <path d="M40 31 L66 31" stroke={stroke} strokeWidth="2" />
          <path d="M60 26 L67 31 L60 36" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="70" y="24" width="14" height="14" rx="3" fill="#ffffff" stroke={stroke} strokeWidth="1.8" strokeDasharray="3 2" />
        </>
      );
    case 'step-yield':
      return (
        <>
          <path d="M12 44 H32 V34 H52 V24 H76" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="22" cy="36" r="4" fill={fillSoft} stroke={stroke} strokeWidth="1.8" />
          <circle cx="66" cy="17" r="5" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <path d="M28 32 L57 18" fill="none" stroke={stroke} strokeWidth="1.8" strokeDasharray="3 2" />
        </>
      );
    case 'arch-build':
      return (
        <>
          <rect x="16" y="34" width="28" height="12" rx="3" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <rect x="52" y="34" width="28" height="12" rx="3" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <rect x="30" y="18" width="36" height="12" rx="3" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          <path d="M48 11 V17" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'vector-path':
      return (
        <>
          <rect x="36" y="18" width="24" height="24" rx="5" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <circle cx="16" cy="30" r="5" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          <path d="M21 30 C28 10, 68 10, 79 29" fill="none" stroke={stroke} strokeWidth="2" strokeDasharray="4 2" />
          <path d="M74 26 L80 30 L76 35" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'polarity-flip':
      return (
        <>
          <circle cx="26" cy="30" r="11" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <circle cx="70" cy="30" r="11" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          <path d="M38 22 C44 16, 52 16, 58 22" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M54 22 L59 23 L58 18" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 38 C52 44, 44 44, 38 38" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'shield-cushion':
      return (
        <>
          <path d="M48 12 L68 20 V32 C68 41, 58 47, 48 50 C38 47, 28 41, 28 32 V20 Z" fill={fillSoft} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 30 H27" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M72 30 H82" stroke={stroke} strokeWidth="1.6" strokeDasharray="2 2" strokeLinecap="round" />
        </>
      );
    case 'idiom-spark':
    default:
      return (
        <>
          <rect x="14" y="16" width="68" height="28" rx="7" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <path d="M32 30 L44 22 L48 30 L60 22" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="68" cy="30" r="4" fill="#ffffff" stroke={stroke} strokeWidth="2" />
        </>
      );
  }
}

export const DictionaryVisualCue: React.FC<DictionaryVisualCueProps> = ({
  motif,
  formula,
  caption,
  reducedMotion = false,
}) => {
  const palette = MOTIF_ACCENTS[motif] ?? MOTIF_ACCENTS['lens-beam'];

  return (
    <div
      data-testid="dictionary-visual-cue"
      className={`rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] ${palette.chipBg} p-3 flex flex-col sm:flex-row sm:items-center gap-3`}
    >
      <div
        className={`w-24 h-[60px] rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200/90 dark:border-[var(--border-hairline)] flex items-center justify-center shrink-0 ${
          reducedMotion ? '' : 'transition-transform duration-200 hover:scale-[1.02]'
        }`}
      >
        <svg
          viewBox="0 0 96 60"
          className="w-24 h-[60px]"
          aria-hidden="true"
        >
          {renderMotifDiagram(motif, palette.stroke, palette.fillSoft)}
        </svg>
      </div>

      <div className="min-w-0 space-y-1">
        <p className="font-mono text-xs sm:text-[13px] font-bold text-slate-900 dark:text-[var(--text-primary)] break-words">
          {formula}
        </p>
        <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">{caption}</p>
      </div>
    </div>
  );
};
