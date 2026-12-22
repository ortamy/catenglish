import React, { useRef, useState } from 'react';
import { Bookmark, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { UiLocale } from '../../i18n/types.ts';
import { pickLocalizedCopy } from '../../types/dictionary.ts';
import type {
  CinemaAspectRatio,
  ScenePresetBeatV1,
  ScenePresetExportV1,
} from '../../types/semanticAtlas.ts';
import { validateScenePresetJson } from '../../engine/semanticAtlasEngine.ts';
import type { AtlasStorageErrorCode, SavedAtlasPreset } from '../../engine/semanticAtlasPresetsStorage.ts';
import {
  ATLAS_CLUSTER_SHORT_LABELS,
  ATLAS_STORAGE_ERROR_COPY,
  ATLAS_UI_COPY,
} from './atlasTheme.ts';

interface PresetControlsPanelProps {
  locale: UiLocale;
  aspectRatio: CinemaAspectRatio;
  activeBeat: ScenePresetBeatV1;
  clusterId: string;
  markdownText: string;
  preset: ScenePresetExportV1;
  savedPresets: SavedAtlasPreset[];
  onAspectRatioChange: (ratio: CinemaAspectRatio) => void;
  onBeatParamChange: (patch: {
    roomDimFactor?: number;
    rackFocus?: number;
    durationSec?: number;
  }) => void;
  onReset: () => void;
  onImportPreset: (preset: ScenePresetExportV1) => boolean;
  onSavePreset: (name: string) => {
    ok: boolean;
    error?: string;
    errorCode?: AtlasStorageErrorCode;
  };
  onLoadPreset: (preset: ScenePresetExportV1) => boolean;
  onDeletePreset: (id: string) => void;
}

function triggerBlobDownload(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const PresetControlsPanel: React.FC<PresetControlsPanelProps> = ({
  locale,
  aspectRatio,
  activeBeat,
  clusterId,
  markdownText,
  preset,
  savedPresets,
  onAspectRatioChange,
  onBeatParamChange,
  onReset,
  onImportPreset,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [rawJson, setRawJson] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; message: string } | null>(
    null
  );

  const d = activeBeat.directive;

  const handleExportJson = () => {
    const json = JSON.stringify(preset, null, 2);
    triggerBlobDownload(json, 'application/json;charset=utf-8', `catenglish-${clusterId}-preset.json`);
    setFeedback({
      kind: 'ok',
      message: `${pickLocalizedCopy(ATLAS_UI_COPY.downloadStarted, locale)}: catenglish-${clusterId}-preset.json`,
    });
  };

  const handleExportMd = () => {
    triggerBlobDownload(markdownText, 'text/markdown;charset=utf-8', `catenglish-${clusterId}-storyboard.md`);
    setFeedback({
      kind: 'ok',
      message: `${pickLocalizedCopy(ATLAS_UI_COPY.downloadStarted, locale)}: catenglish-${clusterId}-storyboard.md`,
    });
  };

  const applyRawPresetJson = (text: string) => {
    const result = validateScenePresetJson(text);
    if (!result.ok) {
      setFeedback({
        kind: 'error',
        message: `${pickLocalizedCopy(ATLAS_UI_COPY.importErrorPrefix, locale)} ${result.error}`,
      });
      return;
    }
    const accepted = onImportPreset(result.preset);
    if (!accepted) {
      setFeedback({
        kind: 'error',
        message: `${pickLocalizedCopy(ATLAS_UI_COPY.importErrorPrefix, locale)} ${pickLocalizedCopy(ATLAS_UI_COPY.importClusterMismatch, locale)}`,
      });
      return;
    }
    setFeedback({
      kind: 'ok',
      message: pickLocalizedCopy(ATLAS_UI_COPY.importSuccess, locale),
    });
    setImportOpen(false);
    setRawJson('');
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      applyRawPresetJson(content);
    };
    reader.onerror = () => {
      setFeedback({
        kind: 'error',
        message: pickLocalizedCopy(ATLAS_UI_COPY.fileReadError, locale),
      });
    };
    reader.readAsText(file);
  };

  return (
    <section
      aria-label={pickLocalizedCopy(ATLAS_UI_COPY.controlsTitle, locale)}
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 flex flex-col gap-4 min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
          {pickLocalizedCopy(ATLAS_UI_COPY.controlsTitle, locale)}
        </h3>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs text-slate-500 dark:text-[var(--text-muted)] mr-1">
            {pickLocalizedCopy(ATLAS_UI_COPY.aspectLabel, locale)}
          </span>
          {(['2.35:1', '2.39:1'] as const).map((ratio) => {
            const active = aspectRatio === ratio;
            return (
              <button
                key={ratio}
                type="button"
                onClick={() => onAspectRatioChange(ratio)}
                aria-pressed={active}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                    : 'bg-white dark:bg-[var(--surface-subtle)] text-slate-700 dark:text-[var(--text-secondary)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50'
                }`}
              >
                {ratio}
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameter Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)]">
            <span>{pickLocalizedCopy(ATLAS_UI_COPY.roomDimLabel, locale)}</span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {d.hallLighting.roomDimFactor.toFixed(2)}
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={d.hallLighting.roomDimFactor}
            onChange={(e) => onBeatParamChange({ roomDimFactor: parseFloat(e.target.value) })}
            className="w-full accent-slate-900 dark:accent-emerald-500 h-2 cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)]">
            <span>{pickLocalizedCopy(ATLAS_UI_COPY.rackFocusLabel, locale)}</span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {d.camera.rackFocus.toFixed(2)}
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={d.camera.rackFocus}
            onChange={(e) => onBeatParamChange({ rackFocus: parseFloat(e.target.value) })}
            className="w-full accent-slate-900 dark:accent-emerald-500 h-2 cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)]">
            <span>{pickLocalizedCopy(ATLAS_UI_COPY.durationLabel, locale)}</span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {activeBeat.durationSec.toFixed(1)}s
            </span>
          </span>
          <input
            type="range"
            min={1}
            max={12}
            step={0.1}
            value={activeBeat.durationSec}
            onChange={(e) => onBeatParamChange({ durationSec: parseFloat(e.target.value) })}
            className="w-full accent-slate-900 dark:accent-emerald-500 h-2 cursor-pointer"
          />
        </label>
      </div>

      {/* Action buttons: strictly single-line 1-word labels */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={handleExportJson}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnJson, locale)}</span>
        </button>

        <button
          type="button"
          onClick={handleExportMd}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-subtle)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnMd, locale)}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setImportOpen((v) => !v);
            setSaveOpen(false);
            setFeedback(null);
          }}
          aria-expanded={importOpen}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-subtle)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnImport, locale)}</span>
        </button>

        <button
          type="button"
          data-testid="semantic-atlas-save-toggle"
          onClick={() => {
            setSaveOpen((v) => !v);
            setImportOpen(false);
            setFeedback(null);
          }}
          aria-expanded={saveOpen}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-subtle)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <Bookmark className="w-3.5 h-3.5 shrink-0" />
          <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnSave, locale)}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onReset();
            setFeedback(null);
          }}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-subtle)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnReset, locale)}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="sr-only"
          tabIndex={-1}
        />
      </div>

      {/* Save preset to isolated localStorage */}
      {saveOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3 flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            maxLength={60}
            placeholder={pickLocalizedCopy(ATLAS_UI_COPY.presetNamePlaceholder, locale)}
            data-testid="semantic-atlas-save-name-input"
            className="flex-1 min-w-0 min-h-[36px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-slate-900 dark:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="semantic-atlas-save-confirm"
              onClick={() => {
                const clusterLabel = ATLAS_CLUSTER_SHORT_LABELS[clusterId]
                  ? pickLocalizedCopy(ATLAS_CLUSTER_SHORT_LABELS[clusterId], locale)
                  : clusterId;
                const name = presetName.trim() || `${clusterLabel} ${aspectRatio}`;
                const res = onSavePreset(name);
                if (res.ok) {
                  setPresetName('');
                  setSaveOpen(false);
                  setFeedback({
                    kind: 'ok',
                    message: pickLocalizedCopy(ATLAS_UI_COPY.presetSaved, locale),
                  });
                } else {
                  const localizedError = res.errorCode
                    ? pickLocalizedCopy(ATLAS_STORAGE_ERROR_COPY[res.errorCode], locale)
                    : (res.error ?? '');
                  setFeedback({
                    kind: 'error',
                    message: `${pickLocalizedCopy(ATLAS_UI_COPY.importErrorPrefix, locale)} ${localizedError}`,
                  });
                }
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {pickLocalizedCopy(ATLAS_UI_COPY.btnSave, locale)}
            </button>
            <button
              type="button"
              onClick={() => setSaveOpen(false)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-200/60 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {pickLocalizedCopy(ATLAS_UI_COPY.btnCancel, locale)}
            </button>
          </div>
        </div>
      )}

      {/* Saved presets list (from catenglish_atlas_presets_v1) */}
      {savedPresets.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-[var(--border-hairline)]">
          <p className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)]">
            {pickLocalizedCopy(ATLAS_UI_COPY.savedPresetsHeading, locale)}
          </p>
          <ul className="space-y-1.5">
            {savedPresets.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 dark:border-[var(--border-hairline)] bg-slate-50/50 dark:bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0 truncate text-slate-800 dark:text-[var(--text-primary)]">
                  <span className="font-semibold">{item.name}</span>
                  <span className="text-slate-500 dark:text-[var(--text-muted)]">
                    {' '}
                    · {item.clusterId} · {item.preset.aspectRatio}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const ok = onLoadPreset(item.preset);
                      setFeedback({
                        kind: ok ? 'ok' : 'error',
                        message: ok
                          ? pickLocalizedCopy(ATLAS_UI_COPY.importSuccess, locale)
                          : pickLocalizedCopy(ATLAS_UI_COPY.importClusterMismatch, locale),
                      });
                    }}
                    className="min-h-[30px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-800 dark:text-[var(--text-primary)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                  >
                    {pickLocalizedCopy(ATLAS_UI_COPY.btnLoad, locale)}
                  </button>
                  <button
                    type="button"
                    aria-label={pickLocalizedCopy(ATLAS_UI_COPY.btnDelete, locale)}
                    onClick={() => onDeletePreset(item.id)}
                    className="min-h-[30px] min-w-[30px] px-2 py-1 rounded-md border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-rose-700 dark:text-rose-300 text-[11px] font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Fail-closed JSON import drawer */}
      {importOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3 flex flex-col gap-2.5">
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
            {pickLocalizedCopy(ATLAS_UI_COPY.importHint, locale)}
          </p>
          <textarea
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            rows={4}
            spellCheck={false}
            placeholder='{"schemaVersion": 1, "clusterId": "sight", ...}'
            data-testid="semantic-atlas-import-textarea"
            className="w-full rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyRawPresetJson(rawJson)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {pickLocalizedCopy(ATLAS_UI_COPY.btnApply, locale)}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {pickLocalizedCopy(ATLAS_UI_COPY.btnFile, locale)}
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-transparent text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-200/60 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {pickLocalizedCopy(ATLAS_UI_COPY.btnCancel, locale)}
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          data-testid={feedback.kind === 'error' ? 'semantic-atlas-import-error' : 'semantic-atlas-status'}
          className={`text-xs font-medium break-words ${
            feedback.kind === 'error'
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.message}
        </p>
      )}
    </section>
  );
};
