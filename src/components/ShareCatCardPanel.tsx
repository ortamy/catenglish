import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Flame, Sparkles, Trophy } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  CAT_OUTFIT_CATALOG,
  CAT_PERSONA_CATALOG,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { computeLevelFromXp } from '../engine/progressEngine';
import { ARCHIPELAGO_TOTAL_BEACONS } from '../engine/meowlandArchipelagoEngine';
import { getShopThumbnailSet } from '../three/outfitThumbnailRenderer';
import { generateQrCodeMatrix } from '../utils/qrCodeMatrix';
import type { UserProgress } from '../types/learning';

interface ShareCatCardPanelProps {
  hideOwnHeader?: boolean;
  progress: UserProgress;
  shareUrl: string;
  nickname?: string;
  onCaptionCopied?: () => void;
  onPngDownloaded?: () => void;
}

/**
 * Ensures QR payload fits within ISO/IEC 18004 Version 4-L (<= 78 UTF-8 bytes)
 * while preserving referral/gift query parameters.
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
}): string {
  const voyageNote =
    typeof params.beaconsLit === 'number' && params.beaconsLit > 0
      ? `, ${params.beaconsLit}/${ARCHIPELAGO_TOTAL_BEACONS} Archipelago Beacons lit`
      : '';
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
  }
): void {
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Flat studio background (no gradient)
  ctx.fillStyle = '#eef7f2';
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle decorative studio frame card
  ctx.fillStyle = '#ffffff';
  drawRoundedRectPath(ctx, 48, 48, 1104, 534, 32);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  // Brand header badge
  ctx.fillStyle = '#ecfdf5';
  drawRoundedRectPath(ctx, 88, 88, 290, 44, 14);
  ctx.fill();
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('CATENGLISH · 3D STUDIO', 110, 117);

  // Learner & Persona Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 52px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.learnerName, 88, 206);

  ctx.fillStyle = '#334155';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${params.personaName} · Rank ${params.level} (${params.levelTitle})`, 88, 254);

  // KPI Stat Boxes
  const stats = [
    { label: 'STUDY XP', value: `${params.xp} XP` },
    { label: 'STREAK', value: `${params.streakDays} DAYS` },
    { label: 'ARCHIPELAGO', value: `${params.beaconsLit ?? 0}/${ARCHIPELAGO_TOTAL_BEACONS} BEACONS` },
  ];
  stats.forEach((st, idx) => {
    const bx = 88 + idx * 240;
    ctx.fillStyle = '#f8fafc';
    drawRoundedRectPath(ctx, bx, 296, 218, 108, 18);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.label, bx + 20, 334);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.value, bx + 20, 380);
  });

  // Equipped Outfits line
  const lookSummary =
    params.equippedNames.length > 0
      ? `Equipped: ${params.equippedNames.slice(0, 4).join(' · ')}`
      : 'Equipped: Classic Studio Look';
  ctx.fillStyle = '#065f46';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(lookSummary.slice(0, 74), 88, 456);

  // Right Studio Emblem Circle (shifted slightly up when QR code is rendered below)
  const qr = tryBuildQrMatrix(params.shareUrl);
  const emblemY = qr ? 222 : 295;
  const emblemOuterR = qr ? 96 : 130;
  const emblemInnerR = qr ? 58 : 76;

  ctx.fillStyle = '#eef4f0';
  ctx.beginPath();
  ctx.arc(980, emblemY, emblemOuterR, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6ed3a7';
  ctx.stroke();

  ctx.fillStyle = params.accentHex || '#10b981';
  ctx.beginPath();
  ctx.arc(980, emblemY, emblemInnerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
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
    ctx.fillStyle = '#ffffff';
    drawRoundedRectPath(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 12);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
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

  // Footer gift link strip
  ctx.fillStyle = '#0f172a';
  drawRoundedRectPath(ctx, 88, 492, 1024, 54, 14);
  ctx.fill();
  ctx.fillStyle = '#6ed3a7';
  ctx.font = 'bold 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`Gift Link: ${params.shareUrl}`.slice(0, 82), 112, 526);
}

export const ShareCatCardPanel: React.FC<ShareCatCardPanelProps> = ({
  progress,
  shareUrl,
  nickname,
  hideOwnHeader = false,
  onCaptionCopied,
  onPngDownloaded,
}) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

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
  const thumbnails = useMemo(() => getShopThumbnailSet(), []);
  const personaThumb = thumbnails.personas[activePersona.id];
  const learnerName = nickname?.trim() || 'Catenglish Scholar';

  const shareCaption = useMemo(
    () =>
      buildCatShareCaption({
        personaName: activePersona.name,
        level: levelInfo.level,
        streakDays: progress.streakDays,
        xp: progress.xp,
        equippedCount: equippedNames.length,
        beaconsLit,
        shareUrl,
      }),
    [activePersona.name, beaconsLit, equippedNames.length, levelInfo.level, progress.streakDays, progress.xp, shareUrl]
  );

  const qrMatrix = useMemo(() => tryBuildQrMatrix(shareUrl), [shareUrl]);

  const handleDownloadPng = () => {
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
      shareUrl,
    });
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `catenglish-card-lv${levelInfo.level}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      // Canvas export blocked in headless environment
    }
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

  const statChips = [
    { label: t('shareCard.rankLabel', { level: levelInfo.level }), icon: <Trophy className="w-3 h-3 shrink-0" />, tone: 'text-emerald-800 dark:text-emerald-300' },
    { label: t('shareCard.streakLabel', { days: progress.streakDays }), icon: <Flame className="w-3 h-3 shrink-0 text-amber-600" />, tone: 'text-slate-700 dark:text-[var(--text-secondary)]' },
    { label: t('shareCard.outfitsLabel', { count: equippedNames.length }), icon: null, tone: 'text-slate-700 dark:text-[var(--text-secondary)]' },
  ];

  return (
    <div
      data-testid="share-cat-card-panel"
      className="flex-1 min-w-0 flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3"
    >
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {!hideOwnHeader && (
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
          <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
            {t('shareCard.title')}
          </p>
        </div>
      )}

      {/* Preview: 3D cat portrait + identity on the left, QR on the right (no overlap at any width) */}
      <div className="flex items-stretch gap-3 min-w-0">
        <div className="flex flex-1 min-w-0 items-center gap-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-2.5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-[#eef4f0] dark:bg-[var(--stage-backdrop)] shrink-0 flex items-center justify-center overflow-hidden">
            {personaThumb ? (
              <img
                src={personaThumb}
                alt={activePersona.name}
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <Sparkles className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
              {learnerName}
            </p>
            <p className="text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] truncate">
              {activePersona.name}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] leading-snug line-clamp-2">
              {t('shareCard.subtitle')}
            </p>
          </div>
        </div>

        <div
          data-testid="share-card-qr-box"
          className="shrink-0 self-center rounded-lg bg-white border border-slate-200 p-1 shadow-xs"
          title={buildCompactShareQrUrl(shareUrl)}
        >
          {qrMatrix ? (
            <svg
              data-testid="share-card-qr-svg"
              viewBox={`0 0 ${qrMatrix.size + 4} ${qrMatrix.size + 4}`}
              className="w-[72px] h-[72px] sm:w-20 sm:h-20 block"
              role="img"
              aria-label="Invite link QR code"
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
          ) : (
            <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 flex items-center justify-center text-[10px] font-semibold text-slate-500 text-center px-1">
              {t('shareCard.title')}
            </div>
          )}
        </div>
      </div>

      {/* Stat chips row (wraps freely, never pushes into the QR column) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {statChips.map((chip) => (
          <span
            key={chip.label}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-[11px] font-semibold tabular-nums whitespace-nowrap ${chip.tone}`}
          >
            {chip.icon}
            {chip.label}
          </span>
        ))}
        {beaconsLit > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-[11px] font-semibold text-sky-800 dark:text-sky-300 whitespace-nowrap tabular-nums">
            {t('archipelago.beaconsLit', { lit: beaconsLit })}
          </span>
        )}
      </div>

      {equippedNames.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {equippedNames.slice(0, 5).map((name) => (
            <span
              key={name}
              className="px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-950 dark:text-emerald-300 max-w-full truncate"
            >
              {name}
            </span>
          ))}
        </div>
      )}

      {/* Pin actions to the bottom so both columns share the same height on desktop */}
      <div className="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="share-card-copy-caption-btn"
          onClick={handleCopyCaption}
          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          {copiedCaption ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('social.copied')}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-[var(--text-muted)]" />
              <span>{t('shareCard.copyText')}</span>
            </>
          )}
        </button>

        <button
          type="button"
          data-testid="share-card-download-btn"
          onClick={handleDownloadPng}
          className="w-full min-h-[42px] px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          <Download className="w-3.5 h-3.5 text-emerald-300" />
          <span>{t('shareCard.downloadPng')}</span>
        </button>
      </div>
    </div>
  );
};
