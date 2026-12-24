import { ARCHIPELAGO_TOTAL_BEACONS } from './meowlandArchipelagoEngine.ts';
import type { UiLocale } from '../i18n/types.ts';
import type { AgeTrack, CatPersonaId } from '../types/learning.ts';

export type CatCardVariant = 'share' | 'pass';
export type CatCardThemeMode = 'light' | 'dark';

export interface CatCardCanvasStrings {
  studioBadge: string;
  passStudioBadge: string;
  rankLine: string;
  xpLabel: string;
  streakLabel: string;
  daysValue: string;
  archipelagoLabel: string;
  beaconsValue: string;
  equippedText: string;
  classicLookText: string;
  giftLinkFooter: string;
  residentCodeFooter: string;
  kidsPrivateNotice: string;
}

export interface CatCardThemePalette {
  bgStops: [string, string, string];
  cardFill: string;
  cardBorder: string;
  badgeFill: string;
  badgeText: string;
  titleText: string;
  subtitleText: string;
  statFill: string;
  statBorder: string;
  statLabelText: string;
  statValueText: string;
  equippedText: string;
  emblemOuterFill: string;
  emblemOuterStroke: string;
  emblemText: string;
  qrFill: string;
  qrBorder: string;
  qrModule: string;
  footerFill: string;
  footerBorder: string;
  footerText: string;
}

const TRACK_SHORT_MAP: Record<AgeTrack, string> = {
  kids: 'KD',
  teens: 'TN',
  adults: 'AD',
};

const PERSONA_SHORT_MAP: Record<CatPersonaId, string> = {
  classic: 'CLS',
  'pink-teacher': 'PNK',
};

const PII_QUERY_KEYS = new Set([
  'ref',
  'r',
  'invite',
  'gift',
  'referral',
  'referralcode',
  'playerid',
  'player_id',
  'email',
  'session',
  'sessionid',
  'session_id',
  'token',
  'uid',
]);

/**
 * Generates a neutral, non-sequential resident pass code without exposing
 * registration order or any PII (`email`, `playerId`, `referralCode`, `sessionId`).
 */
export function buildNeutralResidentPassCode(params: {
  track: AgeTrack;
  personaId?: CatPersonaId;
  level: number;
}): string {
  const trackTag = TRACK_SHORT_MAP[params.track] ?? 'ML';
  const personaTag = PERSONA_SHORT_MAP[params.personaId ?? 'classic'] ?? 'CAT';
  const safeLevel = Math.max(1, Math.min(99, Math.floor(params.level || 1)));
  const levelTag = String(safeLevel).padStart(2, '0');
  return `ML-${trackTag}-${personaTag}-L${levelTag}`;
}

/**
 * Strips any email-like strings so canvas renders and captions never contain PII.
 */
export function sanitizeCardLearnerName(
  nickname?: string | null,
  fallback = 'Catenglish Scholar'
): string {
  const trimmed = (nickname ?? '').trim();
  if (!trimmed) return fallback;
  if (trimmed.includes('@') || /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(trimmed)) {
    return fallback;
  }
  return trimmed.slice(0, 28);
}

/**
 * Enforces kids privacy (hiding all external/referral links) and removes referral/PII
 * query parameters on Resident Pass cards while preserving invite links on Share cards.
 */
export function sanitizeCardPublicUrl(
  rawUrl: string,
  options: { variant: CatCardVariant; isKidsRestricted: boolean }
): string {
  if (options.isKidsRestricted) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    if (options.variant === 'pass') {
      for (const key of [...parsed.searchParams.keys()]) {
        if (PII_QUERY_KEYS.has(key.toLowerCase())) {
          parsed.searchParams.delete(key);
        }
      }
      const cleanQuery = parsed.searchParams.toString();
      return `${parsed.origin}${cleanQuery ? `/?${cleanQuery}` : ''}`;
    }
    return trimmed;
  } catch {
    return options.variant === 'pass' ? '' : trimmed;
  }
}

export function resolveCatCardThemePalette(mode: CatCardThemeMode): CatCardThemePalette {
  if (mode === 'dark') {
    return {
      bgStops: ['#0d1318', '#111820', '#161e24'],
      cardFill: '#161e24',
      cardBorder: '#2a3744',
      badgeFill: '#122621',
      badgeText: '#6ed3a7',
      titleText: '#f8fafc',
      subtitleText: '#cbd5e1',
      statFill: '#1c262e',
      statBorder: '#2d3b48',
      statLabelText: '#94a3b8',
      statValueText: '#f1f5f9',
      equippedText: '#6ed3a7',
      emblemOuterFill: '#122621',
      emblemOuterStroke: '#6ed3a7',
      emblemText: '#ffffff',
      qrFill: '#ffffff',
      qrBorder: '#334155',
      qrModule: '#0f172a',
      footerFill: '#0e1419',
      footerBorder: '#273440',
      footerText: '#6ed3a7',
    };
  }

  return {
    bgStops: ['#f8fbf9', '#eef7f2', '#e2f2e9'],
    cardFill: '#ffffff',
    cardBorder: '#cbd5e1',
    badgeFill: '#ecfdf5',
    badgeText: '#047857',
    titleText: '#0f172a',
    subtitleText: '#334155',
    statFill: '#f8fafc',
    statBorder: '#e2e8f0',
    statLabelText: '#64748b',
    statValueText: '#0f172a',
    equippedText: '#065f46',
    emblemOuterFill: '#eef4f0',
    emblemOuterStroke: '#6ed3a7',
    emblemText: '#ffffff',
    qrFill: '#ffffff',
    qrBorder: '#cbd5e1',
    qrModule: '#0f172a',
    footerFill: '#0f172a',
    footerBorder: '#0f172a',
    footerText: '#6ed3a7',
  };
}

export function buildDefaultCanvasStrings(params: {
  personaName: string;
  level: number;
  levelTitle: string;
  streakDays: number;
  equippedNames: string[];
  beaconsLit?: number;
  shareUrl: string;
  residentCode?: string;
}): CatCardCanvasStrings {
  const lit = params.beaconsLit ?? 0;
  const list = params.equippedNames.slice(0, 4).join(' · ');
  return {
    studioBadge: 'CATENGLISH · 3D STUDIO',
    passStudioBadge: 'MEOWLAND · RESIDENT PASS',
    rankLine: `${params.personaName} · Rank ${params.level} (${params.levelTitle})`,
    xpLabel: 'STUDY XP',
    streakLabel: 'STREAK',
    daysValue: `${params.streakDays} DAYS`,
    archipelagoLabel: 'ARCHIPELAGO',
    beaconsValue: `${lit}/${ARCHIPELAGO_TOTAL_BEACONS} BEACONS`,
    equippedText: `Equipped: ${list}`,
    classicLookText: 'Equipped: Classic Studio Look',
    giftLinkFooter: `Gift Link: ${params.shareUrl}`,
    residentCodeFooter: `Resident ID: ${params.residentCode ?? 'ML-RESIDENT'}`,
    kidsPrivateNotice: 'Kids privacy mode · external links hidden',
  };
}

export function buildPassCardCaption(params: {
  personaName: string;
  level: number;
  streakDays: number;
  xp: number;
  equippedCount: number;
  beaconsLit?: number;
  residentCode: string;
  shareUrl?: string;
  hideExternalLinks?: boolean;
  locale?: UiLocale;
}): string {
  const beacons = params.beaconsLit ?? 0;
  const safeUrl = !params.hideExternalLinks && params.shareUrl ? ` ${params.shareUrl}` : '';

  if (params.locale === 'ru') {
    const voyage =
      beacons > 0 ? `, маяки ${beacons}/${ARCHIPELAGO_TOTAL_BEACONS}` : '';
    return `Мой пропуск жителя Meowland в Catenglish (${params.residentCode}) — ${params.personaName}, уровень ${params.level} (${params.xp} XP, серия ${params.streakDays} дн., нарядов: ${params.equippedCount}${voyage}).${safeUrl}`.trim();
  }

  if (params.locale === 'es') {
    const voyage =
      beacons > 0 ? `, faros ${beacons}/${ARCHIPELAGO_TOTAL_BEACONS}` : '';
    return `Mi pase de residente de Meowland en Catenglish (${params.residentCode}) — ${params.personaName}, nivel ${params.level} (${params.xp} XP, racha ${params.streakDays}d, ${params.equippedCount} atuendo(s)${voyage}).${safeUrl}`.trim();
  }

  const voyage =
    beacons > 0 ? `, ${beacons}/${ARCHIPELAGO_TOTAL_BEACONS} Archipelago Beacons lit` : '';
  return `My Meowland Resident Pass in Catenglish (${params.residentCode}) — ${params.personaName}, Level ${params.level} (${params.xp} XP, ${params.streakDays}d streak, ${params.equippedCount} 3D outfits${voyage}).${safeUrl}`.trim();
}
