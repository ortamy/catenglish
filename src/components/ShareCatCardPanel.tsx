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
import type { UserProgress } from '../types/learning';

interface ShareCatCardPanelProps {
  progress: UserProgress;
  shareUrl: string;
  nickname?: string;
  onCaptionCopied?: () => void;
  onPngDownloaded?: () => void;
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

  // Light Studio Daylight Gradient Background
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#f8fbf9');
  bg.addColorStop(0.55, '#eef7f2');
  bg.addColorStop(1, '#e2f2e9');
  ctx.fillStyle = bg;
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

  // Right Studio Emblem Circle
  ctx.fillStyle = '#eef4f0';
  ctx.beginPath();
  ctx.arc(980, 295, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6ed3a7';
  ctx.stroke();

  ctx.fillStyle = params.accentHex || '#10b981';
  ctx.beginPath();
  ctx.arc(980, 295, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Lv.${params.level}`, 980, 310);
  ctx.textAlign = 'left';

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

  return (
    <div
      data-testid="share-cat-card-panel"
      className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-gradient-to-br from-[#f8fbf9] via-white to-[#eef7f2] p-3.5 sm:p-4 space-y-3"
    >
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-14 h-14 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-[#eef4f0] dark:bg-[var(--stage-backdrop)] shrink-0 flex items-center justify-center overflow-hidden">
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
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">{t('shareCard.title')}</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] leading-snug">{t('shareCard.subtitle')}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] tabular-nums">
              <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300">
                <Trophy className="w-3 h-3" />
                {t('shareCard.rankLabel', { level: levelInfo.level })}
              </span>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-600" />
                {t('shareCard.streakLabel', { days: progress.streakDays })}
              </span>
              <span className="text-slate-300">·</span>
              <span>{t('shareCard.outfitsLabel', { count: equippedNames.length })}</span>
              {beaconsLit > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-sky-800 dark:text-sky-300">
                    {t('archipelago.beaconsLit', { lit: beaconsLit })}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            data-testid="share-card-copy-caption-btn"
            onClick={handleCopyCaption}
            className="w-full sm:w-auto min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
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
            className="w-full sm:w-auto min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Download className="w-3.5 h-3.5 text-emerald-300" />
            <span>{t('shareCard.downloadPng')}</span>
          </button>
        </div>
      </div>

      {equippedNames.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
          {equippedNames.slice(0, 5).map((name) => (
            <span
              key={name}
              className="px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-950 dark:text-emerald-300"
            >
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
