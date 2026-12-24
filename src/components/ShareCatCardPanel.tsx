import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Copy,
  Download,
  Flame,
  Lock,
  Share2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  buildDefaultCanvasStrings,
  buildNeutralResidentPassCode,
  buildPassCardCaption,
  resolveCatCardThemePalette,
  sanitizeCardLearnerName,
  sanitizeCardPublicUrl,
  type CatCardCanvasStrings,
  type CatCardThemeMode,
  type CatCardVariant,
} from '../engine/catCardPassEngine';
import {
  CAT_OUTFIT_CATALOG,
  CAT_PERSONA_CATALOG,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { isKidsRestrictedTrack } from '../engine/dashboardBannerEngine';
import { ARCHIPELAGO_TOTAL_BEACONS } from '../engine/meowlandArchipelagoEngine';
import { computeLevelFromXp } from '../engine/progressEngine';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import type { UiLocale } from '../i18n/types';
import type { UserProgress } from '../types/learning';
import { generateQrCodeMatrix } from '../utils/qrCodeMatrix';

export type NativeShareChannel =
  | 'web-share-file'
  | 'web-share-text'
  | 'download-fallback';

interface ShareCatCardPanelProps {
  progress: UserProgress;
  shareUrl: string;
  nickname?: string;
  variant?: CatCardVariant;
  theme?: CatCardThemeMode;
  onCaptionCopied?: () => void;
  onPngDownloaded?: () => void;
  onNativeShared?: (channel: NativeShareChannel) => void;
}

function detectDocumentThemeMode(): CatCardThemeMode {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  return 'light';
}

/**
 * Ensures QR payload fits within ISO/IEC 18004 Version 4-L (<= 78 UTF-8 bytes)
 * while preserving referral/gift query parameters on share cards.
 */
export function buildCompactShareQrUrl(shareUrl: string): string {
  const trimmed = shareUrl.trim();
  const enc = new TextEncoder();
  if (enc.encode(trimmed).length <= 78) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const keep = new URLSearchParams();
    for (const key of ['ref', 'gift', 'invite', 'r']) {
      const val = parsed.searchParams.get(key);
      if (val) keep.set(key, val);
    }
    const qs = keep.toString();
    const compact = `${parsed.origin}${qs ? `/?${qs}` : '/'}`;
    if (enc.encode(compact).length <= 78) return compact;
    if (enc.encode(parsed.origin).length <= 78) return parsed.origin;
  } catch {
    // Fall through to safe truncation
  }
  return trimmed.slice(0, 72);
}

function tryBuildQrMatrix(shareUrl: string) {
  if (!shareUrl.trim()) return null;
  try {
    return generateQrCodeMatrix(buildCompactShareQrUrl(shareUrl));
  } catch {
    return null;
  }
}

export function buildCatShareCaption(params: {
  personaName: string;
  level: number;
  streakDays: number;
  xp: number;
  equippedCount: number;
  beaconsLit?: number;
  shareUrl: string;
  variant?: CatCardVariant;
  residentCode?: string;
  hideExternalLinks?: boolean;
  locale?: UiLocale;
}): string {
  if (params.variant === 'pass') {
    return buildPassCardCaption({
      personaName: params.personaName,
      level: params.level,
      streakDays: params.streakDays,
      xp: params.xp,
      equippedCount: params.equippedCount,
      beaconsLit: params.beaconsLit,
      residentCode: params.residentCode ?? 'ML-RESIDENT',
      shareUrl: params.shareUrl,
      hideExternalLinks: params.hideExternalLinks,
      locale: params.locale,
    });
  }

  const voyageNote =
    typeof params.beaconsLit === 'number' && params.beaconsLit > 0
      ? `, ${params.beaconsLit}/${ARCHIPELAGO_TOTAL_BEACONS} Archipelago Beacons lit`
      : '';
  if (params.hideExternalLinks || !params.shareUrl.trim()) {
    return `Meet my ${params.personaName} in Catenglish — Level ${params.level} (${params.xp} XP, ${params.streakDays}d streak, ${params.equippedCount} 3D outfits equipped${voyageNote})!`;
  }
  return `Meet my ${params.personaName} in Catenglish — Level ${params.level} (${params.xp} XP, ${params.streakDays}d streak, ${params.equippedCount} 3D outfits equipped${voyageNote})! Grab a random 3D cat outfit gift here: ${params.shareUrl}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderCatShareCardToCanvas(
  canvas: HTMLCanvasElement,
  params: {
    learnerName: string;
    personaName: string;
    accentHex: string;
    level: number;
    levelTitle: string;
    xp: number;
    streakDays: number;
    equippedNames: string[];
    beaconsLit?: number;
    shareUrl: string;
    variant?: CatCardVariant;
    theme?: CatCardThemeMode;
    residentCode?: string;
    hideExternalLinks?: boolean;
    strings?: Partial<CatCardCanvasStrings>;
  }
): void {
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const variant: CatCardVariant = params.variant ?? 'share';
  const theme: CatCardThemeMode = params.theme ?? 'light';
  const hideExternalLinks = Boolean(params.hideExternalLinks);
  const palette = resolveCatCardThemePalette(theme);
  const safeName = sanitizeCardLearnerName(params.learnerName);
  const safeUrl = sanitizeCardPublicUrl(params.shareUrl, {
    variant,
    isKidsRestricted: hideExternalLinks,
  });

  const defaultStrings = buildDefaultCanvasStrings({
    personaName: params.personaName,
    level: params.level,
    levelTitle: params.levelTitle,
    streakDays: params.streakDays,
    equippedNames: params.equippedNames,
    beaconsLit: params.beaconsLit,
    shareUrl: safeUrl,
    residentCode: params.residentCode,
  });
  const strings: CatCardCanvasStrings = {
    ...defaultStrings,
    ...params.strings,
  };

  // Studio Backdrop (Light Daylight or Dark Opaque #161e24 Surface)
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, palette.bgStops[0]);
  bg.addColorStop(0.55, palette.bgStops[1]);
  bg.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  // Studio Frame Card
  ctx.fillStyle = palette.cardFill;
  drawRoundedRectPath(ctx, 48, 48, 1104, 534, 32);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  // Brand / Pass Header Badge
  const headerBadgeText = variant === 'pass' ? strings.passStudioBadge : strings.studioBadge;
  ctx.fillStyle = palette.badgeFill;
  drawRoundedRectPath(ctx, 88, 88, variant === 'pass' ? 340 : 300, 44, 14);
  ctx.fill();
  ctx.fillStyle = palette.badgeText;
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(headerBadgeText, 110, 117);

  if (variant === 'pass' && params.residentCode) {
    ctx.fillStyle = palette.statFill;
    drawRoundedRectPath(ctx, 444, 88, 224, 44, 14);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.statBorder;
    ctx.stroke();
    ctx.fillStyle = palette.statValueText;
    ctx.font = 'bold 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(params.residentCode, 464, 117);
  }

  // Learner & Persona Title
  ctx.fillStyle = palette.titleText;
  ctx.font = 'bold 52px system-ui, -apple-system, sans-serif';
  ctx.fillText(safeName, 88, 206);

  ctx.fillStyle = palette.subtitleText;
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(strings.rankLine, 88, 254);

  // KPI Stat Boxes
  const stats = [
    { label: strings.xpLabel, value: `${params.xp} XP` },
    { label: strings.streakLabel, value: strings.daysValue },
    { label: strings.archipelagoLabel, value: strings.beaconsValue },
  ];
  stats.forEach((st, idx) => {
    const bx = 88 + idx * 240;
    ctx.fillStyle = palette.statFill;
    drawRoundedRectPath(ctx, bx, 296, 218, 108, 18);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.statBorder;
    ctx.stroke();

    ctx.fillStyle = palette.statLabelText;
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.label, bx + 20, 334);

    ctx.fillStyle = palette.statValueText;
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.value, bx + 20, 380);
  });

  // Equipped Outfits line
  const lookSummary =
    params.equippedNames.length > 0 ? strings.equippedText : strings.classicLookText;
  ctx.fillStyle = palette.equippedText;
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(lookSummary.slice(0, 74), 88, 456);

  // Right Studio Emblem Circle (shifted up when QR is rendered below)
  const qr = !hideExternalLinks && safeUrl ? tryBuildQrMatrix(safeUrl) : null;
  const emblemY = qr ? 222 : 295;
  const emblemOuterR = qr ? 96 : 130;
  const emblemInnerR = qr ? 58 : 76;

  ctx.fillStyle = palette.emblemOuterFill;
  ctx.beginPath();
  ctx.arc(980, emblemY, emblemOuterR, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = palette.emblemOuterStroke;
  ctx.stroke();

  ctx.fillStyle = params.accentHex || '#10b981';
  ctx.beginPath();
  ctx.arc(980, emblemY, emblemInnerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.emblemText;
  ctx.font = qr
    ? 'bold 32px system-ui, -apple-system, sans-serif'
    : 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Lv.${params.level}`, 980, emblemY + (qr ? 12 : 15));
  ctx.textAlign = 'left';

  if (qr) {
    const qrBoxSize = 138;
    const qrX = 980 - qrBoxSize / 2;
    const qrY = 336;
    const pad = 10;
    const cell = (qrBoxSize - pad * 2) / qr.size;
    ctx.fillStyle = palette.qrFill;
    drawRoundedRectPath(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 12);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.qrBorder;
    ctx.stroke();
    ctx.fillStyle = palette.qrModule;
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect(
            qrX + pad + c * cell,
            qrY + pad + r * cell,
            Math.ceil(cell * 10) / 10,
            Math.ceil(cell * 10) / 10
          );
        }
      }
    }
  }

  // Footer strip (zero PII, external links suppressed for kids track)
  ctx.fillStyle = palette.footerFill;
  drawRoundedRectPath(ctx, 88, 492, 1024, 54, 14);
  ctx.fill();
  if (theme === 'dark') {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.footerBorder;
    ctx.stroke();
  }
  ctx.fillStyle = palette.footerText;
  ctx.font = 'bold 18px ui-monospace, SFMono-Regular, monospace';

  let footerText: string;
  if (hideExternalLinks) {
    footerText =
      variant === 'pass' && params.residentCode
        ? `${strings.residentCodeFooter} · ${strings.kidsPrivateNotice}`
        : strings.kidsPrivateNotice;
  } else if (variant === 'pass') {
    let hostSuffix = '';
    if (safeUrl) {
      try {
        hostSuffix = ` · ${new URL(safeUrl).host}`;
      } catch {
        hostSuffix = '';
      }
    }
    footerText = `${strings.residentCodeFooter}${hostSuffix}`;
  } else {
    footerText = safeUrl ? strings.giftLinkFooter : strings.residentCodeFooter;
  }

  ctx.fillText(footerText.slice(0, 82), 112, 526);
}

export const ShareCatCardPanel: React.FC<ShareCatCardPanelProps> = ({
  progress,
  shareUrl,
  nickname,
  variant = 'share',
  theme,
  onCaptionCopied,
  onPngDownloaded,
  onNativeShared,
}) => {
  const { t, locale } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [detectedTheme, setDetectedTheme] = useState<CatCardThemeMode>(detectDocumentThemeMode);

  useEffect(() => {
    if (theme || typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }
    const syncTheme = () => setDetectedTheme(detectDocumentThemeMode());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [theme]);

  const activeTheme: CatCardThemeMode = theme ?? detectedTheme;
  const isKidsRestricted = isKidsRestrictedTrack({
    track: progress.track,
    learnerFor: progress.learnerFor,
  });

  const levelInfo = useMemo(() => computeLevelFromXp(progress.xp), [progress.xp]);
  const activePersona =
    CAT_PERSONA_CATALOG.find((p) => p.id === (progress.activeCatPersona ?? 'classic')) ??
    CAT_PERSONA_CATALOG[0];
  const equippedIds = useMemo(() => resolveEffectiveEquippedOutfits(progress), [progress]);
  const equippedNames = useMemo(
    () =>
      equippedIds
        .map((id) => CAT_OUTFIT_CATALOG.find((o) => o.id === id)?.name)
        .filter((name): name is string => Boolean(name)),
    [equippedIds]
  );
  const beaconsLit = progress.meowlandProgress?.archipelago?.litBeaconIslandIds?.length ?? 0;

  // Single module-cached lookup; never spawns redundant WebGL loops inside this panel.
  const thumbnails = useMemo(() => getShopThumbnailSet(), []);
  const personaThumb = thumbnails.personas[activePersona.id];

  const learnerName = useMemo(() => sanitizeCardLearnerName(nickname), [nickname]);
  const residentCode = useMemo(
    () =>
      buildNeutralResidentPassCode({
        track: progress.track,
        personaId: activePersona.id,
        level: levelInfo.level,
      }),
    [activePersona.id, levelInfo.level, progress.track]
  );

  const safeShareUrl = useMemo(
    () =>
      sanitizeCardPublicUrl(shareUrl, {
        variant,
        isKidsRestricted,
      }),
    [isKidsRestricted, shareUrl, variant]
  );

  const shareCaption = useMemo(
    () =>
      buildCatShareCaption({
        personaName: activePersona.name,
        level: levelInfo.level,
        streakDays: progress.streakDays,
        xp: progress.xp,
        equippedCount: equippedNames.length,
        beaconsLit,
        shareUrl: safeShareUrl,
        variant,
        residentCode,
        hideExternalLinks: isKidsRestricted,
        locale,
      }),
    [
      activePersona.name,
      beaconsLit,
      equippedNames.length,
      isKidsRestricted,
      levelInfo.level,
      locale,
      progress.streakDays,
      progress.xp,
      residentCode,
      safeShareUrl,
      variant,
    ]
  );

  const qrMatrix = useMemo(
    () => (isKidsRestricted ? null : tryBuildQrMatrix(safeShareUrl)),
    [isKidsRestricted, safeShareUrl]
  );

  const canvasStrings = useMemo<CatCardCanvasStrings>(
    () => ({
      studioBadge: t('shareCard.studioBadge'),
      passStudioBadge: t('shareCard.passStudioBadge'),
      rankLine: t('shareCard.canvasRankLine', {
        persona: activePersona.name,
        level: levelInfo.level,
        title: levelInfo.title,
      }),
      xpLabel: t('shareCard.canvasXpLabel'),
      streakLabel: t('shareCard.canvasStreakLabel'),
      daysValue: t('shareCard.canvasDaysUnit', { days: progress.streakDays }),
      archipelagoLabel: t('shareCard.canvasArchipelagoLabel'),
      beaconsValue: t('shareCard.canvasBeaconsUnit', {
        lit: beaconsLit,
        total: ARCHIPELAGO_TOTAL_BEACONS,
      }),
      equippedText: t('shareCard.canvasEquippedPrefix', {
        list: equippedNames.slice(0, 4).join(' · '),
      }),
      classicLookText: t('shareCard.canvasClassicLook'),
      giftLinkFooter: t('shareCard.canvasGiftLinkPrefix', { url: safeShareUrl }),
      residentCodeFooter: t('shareCard.canvasResidentCodePrefix', { code: residentCode }),
      kidsPrivateNotice: t('shareCard.kidsPrivateNotice'),
    }),
    [
      activePersona.name,
      beaconsLit,
      equippedNames,
      levelInfo.level,
      levelInfo.title,
      progress.streakDays,
      residentCode,
      safeShareUrl,
      t,
    ]
  );

  const renderCardCanvas = () => {
    const canvas = canvasRef.current ?? document.createElement('canvas');
    renderCatShareCardToCanvas(canvas, {
      learnerName,
      personaName: activePersona.name,
      accentHex: activePersona.coatColors[0] ?? '#10b981',
      level: levelInfo.level,
      levelTitle: levelInfo.title,
      xp: progress.xp,
      streakDays: progress.streakDays,
      equippedNames,
      beaconsLit,
      shareUrl: safeShareUrl,
      variant,
      theme: activeTheme,
      residentCode,
      hideExternalLinks: isKidsRestricted,
      strings: canvasStrings,
    });
    return canvas;
  };

  const fileName =
    variant === 'pass'
      ? `meowland-pass-lv${levelInfo.level}.png`
      : `catenglish-card-lv${levelInfo.level}.png`;

  const triggerPngDownload = (canvas: HTMLCanvasElement) => {
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      // Canvas export blocked in headless environment
    }
  };

  const handleDownloadPng = () => {
    const canvas = renderCardCanvas();
    triggerPngDownload(canvas);
    onPngDownloaded?.();
  };

  const handleCopyCaption = () => {
    const finish = () => {
      setCopiedCaption(true);
      onCaptionCopied?.();
      window.setTimeout(() => setCopiedCaption(false), 2000);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareCaption)
        .then(finish)
        .catch(finish);
    } else {
      finish();
    }
  };

  const handleNativeShare = async () => {
    const canvas = renderCardCanvas();
    const markShared = (channel: NativeShareChannel) => {
      setSharedFeedback(true);
      onNativeShared?.(channel);
      window.setTimeout(() => setSharedFeedback(false), 2000);
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const shareTitle =
        variant === 'pass' ? t('shareCard.passTitle') : t('shareCard.title');
      let pngBlob: Blob | null = null;
      try {
        pngBlob = await new Promise<Blob | null>((resolve) => {
          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob((blob) => resolve(blob), 'image/png');
          } else {
            resolve(null);
          }
        });
      } catch {
        pngBlob = null;
      }

      if (pngBlob && typeof File !== 'undefined') {
        const pngFile = new File([pngBlob], fileName, { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [pngFile] });
        if (canShareFiles) {
          try {
            await navigator.share({
              files: [pngFile],
              title: shareTitle,
              text: shareCaption,
            });
            markShared('web-share-file');
            return;
          } catch (err) {
            if ((err as { name?: string })?.name === 'AbortError') {
              return;
            }
          }
        }
      }

      try {
        await navigator.share({
          title: shareTitle,
          text: shareCaption,
          ...(safeShareUrl ? { url: safeShareUrl } : {}),
        });
        markShared('web-share-text');
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
      }
    }

    triggerPngDownload(canvas);
    markShared('download-fallback');
  };

  const panelTestId = variant === 'pass' ? 'meowland-resident-pass-card' : 'share-cat-card-panel';

  return (
    <div
      data-testid={panelTestId}
      className="min-w-0 w-full rounded-2xl border border-emerald-200/90 dark:border-white/10 bg-white dark:bg-[#161e24] p-4 sm:p-5 flex flex-col gap-3.5"
    >
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="flex items-start gap-3 min-w-0">
        <div className="w-16 h-16 sm:w-20 sm:h-20 aspect-square rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-[#eef4f0] dark:bg-[var(--stage-backdrop)] shrink-0 flex items-center justify-center overflow-hidden">
          {personaThumb ? (
            <img
              src={personaThumb}
              alt={activePersona.name}
              className="w-full h-full object-contain p-1.5"
            />
          ) : (
            <Sparkles className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                  {variant === 'pass' ? t('shareCard.passTitle') : t('shareCard.title')}
                </p>
                {variant === 'pass' && (
                  <span
                    data-testid="resident-pass-code-badge"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-600/45 bg-emerald-50/70 dark:bg-[#122420] text-[11px] font-bold text-emerald-800 dark:text-emerald-300 font-mono whitespace-nowrap shrink-0"
                  >
                    <BadgeCheck className="w-3 h-3 shrink-0" />
                    {residentCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-snug mt-0.5">
                {variant === 'pass' ? t('shareCard.passSubtitle') : t('shareCard.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] tabular-nums">
            <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              {t('shareCard.rankLabel', { level: levelInfo.level })}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              {t('shareCard.streakLabel', { days: progress.streakDays })}
            </span>
            <span className="whitespace-nowrap">
              {t('shareCard.outfitsLabel', { count: equippedNames.length })}
            </span>
            {beaconsLit > 0 && (
              <span className="text-sky-800 dark:text-sky-300 whitespace-nowrap">
                {t('archipelago.beaconsLit', { lit: beaconsLit })}
              </span>
            )}
          </div>
        </div>
      </div>

      {(equippedNames.length > 0 || qrMatrix || isKidsRestricted) && (
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-[var(--border-subtle)] min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
            {equippedNames.slice(0, 5).map((name) => (
              <span
                key={name}
                className="px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-[#122621] text-[11px] font-semibold text-emerald-950 dark:text-emerald-200"
              >
                {name}
              </span>
            ))}
            {isKidsRestricted && (
              <span
                data-testid="share-card-kids-privacy-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-medium text-slate-600 dark:text-[var(--text-muted)]"
              >
                <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                {t('shareCard.kidsPrivateNotice')}
              </span>
            )}
          </div>
          {qrMatrix && !isKidsRestricted && (
            <div
              className="shrink-0 p-1.5 rounded-lg bg-white border border-slate-200 dark:border-white/20 shadow-xs"
              title={buildCompactShareQrUrl(safeShareUrl)}
            >
              <svg
                data-testid="share-card-qr-svg"
                viewBox={`0 0 ${qrMatrix.size + 4} ${qrMatrix.size + 4}`}
                className="w-14 h-14 sm:w-16 sm:h-16 block"
                role="img"
                aria-label="Catenglish card QR code"
                shapeRendering="crispEdges"
              >
                <rect width={qrMatrix.size + 4} height={qrMatrix.size + 4} fill="#ffffff" />
                {qrMatrix.modules.map((row, r) =>
                  row.map((dark, c) =>
                    dark ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c + 2}
                        y={r + 2}
                        width={1}
                        height={1}
                        fill="#0f172a"
                      />
                    ) : null
                  )
                )}
              </svg>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 min-w-0">
        <button
          type="button"
          data-testid="share-card-copy-caption-btn"
          onClick={handleCopyCaption}
          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          {copiedCaption ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{t('social.copied')}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)] shrink-0" />
              <span className="truncate">
                {variant === 'pass' ? t('shareCard.passCopyText') : t('shareCard.copyText')}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          data-testid="share-card-download-btn"
          onClick={handleDownloadPng}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          <Download className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
          <span className="truncate">{t('shareCard.downloadPng')}</span>
        </button>

        <button
          type="button"
          data-testid="share-card-native-share-btn"
          onClick={handleNativeShare}
          className="w-full min-h-[44px] px-3.5 rounded-xl border border-emerald-200 dark:border-emerald-600/45 bg-emerald-50/70 dark:bg-[#122420] hover:bg-emerald-100/80 dark:hover:bg-[#16312b] text-emerald-900 dark:text-emerald-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          {sharedFeedback ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{t('social.copied')}</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300 shrink-0" />
              <span>{t('shareCard.nativeShare')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
