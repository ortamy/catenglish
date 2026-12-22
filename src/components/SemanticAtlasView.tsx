import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Film } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { VERB_CLUSTERS, getVerbClusterById } from '../data/verbClusters.ts';
import {
  buildScenePreset,
  renderStoryboardMarkdown,
  type ScenePresetBeatOverride,
} from '../engine/semanticAtlasEngine.ts';
import {
  deleteAtlasPreset,
  loadSavedAtlasPresets,
  saveAtlasPreset,
  type SavedAtlasPreset,
} from '../engine/semanticAtlasPresetsStorage.ts';
import type { UiLocale } from '../i18n/types.ts';
import { pickLocalizedCopy } from '../types/dictionary.ts';
import type {
  CinemaAspectRatio,
  ScenePresetExportV1,
} from '../types/semanticAtlas.ts';
import {
  ATLAS_CLUSTER_SHORT_LABELS,
  ATLAS_DOMAIN_THEMES,
  ATLAS_PHASE_LABELS,
  ATLAS_UI_COPY,
  resolveAtlasLocale,
} from './atlas/atlasTheme.ts';
import { CinemaHallPreview } from './atlas/CinemaHallPreview.tsx';
import { ClusterRadarChart } from './atlas/ClusterRadarChart.tsx';
import { PresetControlsPanel } from './atlas/PresetControlsPanel.tsx';
import { InteractiveText } from './InteractiveText';

const LazySightCinemaExperience = React.lazy(() =>
  import('./SightCinemaExperience').then((m) => ({
    default: m.SightCinemaExperience,
  }))
);

export interface SemanticAtlasViewProps {
  defaultClusterId?: string;
  reducedMotion?: boolean;
  onBack?: () => void;
}

function usePrefersReducedMotion(propValue?: boolean): boolean {
  const [osReduced, setOsReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setOsReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setOsReduced(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return Boolean(propValue || osReduced);
}

export const SemanticAtlasView: React.FC<SemanticAtlasViewProps> = ({
  defaultClusterId = 'sight',
  reducedMotion: reducedMotionProp,
  onBack,
}) => {
  const { locale: appLocale, scaffoldingMode } = useI18n();
  const reducedMotion = usePrefersReducedMotion(reducedMotionProp);

  const [selectedClusterId, setSelectedClusterId] = useState<string>(() => {
    return getVerbClusterById(defaultClusterId)?.id ?? VERB_CLUSTERS[0].id;
  });
  const [localeOverride, setLocaleOverride] = useState<UiLocale>(appLocale);

  // Per-cluster live overrides so switching tabs keeps edits intact until Reset
  const [aspectOverrides, setAspectOverrides] = useState<
    Record<string, CinemaAspectRatio>
  >({});
  const [beatOverridesByCluster, setBeatOverridesByCluster] = useState<
    Record<string, Record<string, ScenePresetBeatOverride>>
  >({});
  const [selectedNodeByCluster, setSelectedNodeByCluster] = useState<
    Record<string, string>
  >({});
  const [cinemaPreviewOpen, setCinemaPreviewOpen] = useState(false);
  const [savedPresets, setSavedPresets] = useState<SavedAtlasPreset[]>(() =>
    loadSavedAtlasPresets()
  );

  useEffect(() => {
    setLocaleOverride(appLocale);
  }, [appLocale]);

  const effectiveLocale = resolveAtlasLocale(localeOverride, scaffoldingMode);
  const isEnglishOnly = scaffoldingMode === 'english-only';

  const cluster = useMemo(
    () => getVerbClusterById(selectedClusterId) ?? VERB_CLUSTERS[0],
    [selectedClusterId]
  );
  const cinemaClusterId =
    cluster.id === 'sight' || cluster.id === 'hearing' || cluster.id === 'movement'
      ? cluster.id
      : null;
  const supportsSightCinema = cinemaClusterId !== null;

  useEffect(() => {
    if (!supportsSightCinema && cinemaPreviewOpen) {
      setCinemaPreviewOpen(false);
    }
  }, [supportsSightCinema, cinemaPreviewOpen]);

  const theme = ATLAS_DOMAIN_THEMES[cluster.domain];

  const activeNodeId =
    selectedNodeByCluster[cluster.id] &&
    cluster.nodes.some((n) => n.id === selectedNodeByCluster[cluster.id])
      ? selectedNodeByCluster[cluster.id]
      : cluster.nodes[0].id;

  const activeNode = useMemo(
    () => cluster.nodes.find((n) => n.id === activeNodeId) ?? cluster.nodes[0],
    [cluster, activeNodeId]
  );

  const currentAspectRatio =
    aspectOverrides[cluster.id] ?? cluster.nodes[0].directive.optics.aspectRatio;

  const preset = useMemo(
    () =>
      buildScenePreset(cluster, {
        aspectRatio: currentAspectRatio,
        byNodeId: beatOverridesByCluster[cluster.id],
      }),
    [beatOverridesByCluster, cluster, currentAspectRatio]
  );

  const activeBeat = useMemo(
    () => preset.beats.find((b) => b.nodeId === activeNode.id) ?? preset.beats[0],
    [preset.beats, activeNode.id]
  );

  const markdownText = useMemo(
    () => renderStoryboardMarkdown(preset, cluster, effectiveLocale),
    [preset, cluster, effectiveLocale]
  );

  const handleAspectRatioChange = (ratio: CinemaAspectRatio) => {
    setAspectOverrides((prev) => ({ ...prev, [cluster.id]: ratio }));
  };

  const handleBeatParamChange = (patch: {
    roomDimFactor?: number;
    rackFocus?: number;
    durationSec?: number;
  }) => {
    setBeatOverridesByCluster((prev) => {
      const clusterMap = prev[cluster.id] ?? {};
      const existing = clusterMap[activeNode.id] ?? {};
      return {
        ...prev,
        [cluster.id]: {
          ...clusterMap,
          [activeNode.id]: {
            ...existing,
            ...patch,
          },
        },
      };
    });
  };

  const handleResetCluster = () => {
    setAspectOverrides((prev) => {
      const next = { ...prev };
      delete next[cluster.id];
      return next;
    });
    setBeatOverridesByCluster((prev) => {
      const next = { ...prev };
      delete next[cluster.id];
      return next;
    });
  };

  const handleImportPreset = (imported: ScenePresetExportV1): boolean => {
    const targetCluster = getVerbClusterById(imported.clusterId);
    if (!targetCluster) return false;

    const importedByNode: Record<string, ScenePresetBeatOverride> = {};
    imported.beats.forEach((beat) => {
      importedByNode[beat.nodeId] = {
        durationSec: beat.durationSec,
        aspectRatio: beat.directive.optics.aspectRatio,
        roomDimFactor: beat.directive.hallLighting.roomDimFactor,
        rackFocus: beat.directive.camera.rackFocus,
        maskTighten: beat.directive.hallLighting.maskTighten,
        beamIntensity: beat.directive.hallLighting.beamIntensity,
        zoom: beat.directive.optics.zoom,
        bgBlur: beat.directive.optics.bgBlur,
        subjectSoftness: beat.directive.optics.subjectSoftness,
      };
    });

    setSelectedClusterId(targetCluster.id);
    setAspectOverrides((prev) => ({ ...prev, [targetCluster.id]: imported.aspectRatio }));
    setBeatOverridesByCluster((prev) => ({ ...prev, [targetCluster.id]: importedByNode }));
    if (imported.beats[0]) {
      setSelectedNodeByCluster((prev) => ({
        ...prev,
        [targetCluster.id]: imported.beats[0].nodeId,
      }));
    }
    return true;
  };

  return (
    <div
      data-testid="semantic-atlas-view"
      className="w-full max-w-6xl mx-auto px-3 sm:px-5 py-4 space-y-4 overflow-x-clip"
    >
      {/* Header row */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200/80 dark:border-[var(--border-hairline)] pb-3.5">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:bg-slate-50"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnBack, effectiveLocale)}</span>
              </button>
            )}
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
              {pickLocalizedCopy(ATLAS_UI_COPY.title, effectiveLocale)}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-2xl">
            {pickLocalizedCopy(ATLAS_UI_COPY.subtitle, effectiveLocale)}
          </p>
        </div>

        {/* Locale switcher (locked to EN when scaffoldingMode === 'english-only') */}
        <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Atlas language">
          {(['en', 'ru', 'es'] as const).map((code) => {
            const active = effectiveLocale === code;
            const disabled = isEnglishOnly && code !== 'en';
            return (
              <button
                key={code}
                type="button"
                disabled={disabled}
                onClick={() => setLocaleOverride(code)}
                aria-pressed={active}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold uppercase transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                    : disabled
                      ? 'bg-slate-100 dark:bg-[var(--surface-subtle)] text-slate-400 border-slate-200 dark:border-[var(--border-hairline)] cursor-not-allowed'
                      : 'bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50'
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </header>

      {isEnglishOnly && (
        <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
          {pickLocalizedCopy(ATLAS_UI_COPY.englishOnlyNote, 'en')}
        </p>
      )}

      {/* Cluster switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Verb clusters">
          {VERB_CLUSTERS.map((item) => {
            const active = item.id === cluster.id;
            const itemTheme = ATLAS_DOMAIN_THEMES[item.domain];
            const label = ATLAS_CLUSTER_SHORT_LABELS[item.id] ?? item.title;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedClusterId(item.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  active
                    ? itemTheme.activeBtnClass
                    : 'bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50'
                }`}
              >
                {pickLocalizedCopy(label, effectiveLocale)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 min-w-0 justify-between sm:justify-end">
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] min-w-0 truncate">
            {pickLocalizedCopy(cluster.summary, effectiveLocale)}
          </p>
          {supportsSightCinema && (
            <button
              type="button"
              data-testid="semantic-atlas-open-cinema-btn"
              onClick={() => setCinemaPreviewOpen(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Film className="w-3.5 h-3.5 shrink-0" />
              <span>{pickLocalizedCopy(ATLAS_UI_COPY.btnCinema, effectiveLocale)}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-column stage: D3 radar + 2D SVG Cinema Hall preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 min-w-0">
          <ClusterRadarChart
            cluster={cluster}
            selectedNodeId={activeNode.id}
            locale={effectiveLocale}
            reducedMotion={reducedMotion}
            onSelectNode={(nodeId) =>
              setSelectedNodeByCluster((prev) => ({ ...prev, [cluster.id]: nodeId }))
            }
          />
        </div>
        <div className="lg:col-span-7 min-w-0">
          <CinemaHallPreview
            domain={cluster.domain}
            beat={activeBeat}
            locale={effectiveLocale}
            reducedMotion={reducedMotion}
          />
        </div>
      </div>

      {/* Active verb note + strictly English example */}
      <section
        aria-label={activeNode.verb}
        className={`rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-2.5 ${theme.chipBg}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
            {activeNode.verb}
          </h3>
          <span className="text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
            {activeNode.cefr} · {pickLocalizedCopy(ATLAS_PHASE_LABELS[activeNode.phase], effectiveLocale)} ·{' '}
            {activeBeat.durationSec.toFixed(1)}s
          </span>
        </div>

        <p className="text-sm text-slate-800 dark:text-[var(--text-secondary)] leading-relaxed">
          {pickLocalizedCopy(activeNode.caption, effectiveLocale)}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200/70 dark:border-[var(--border-hairline)] text-xs">
          <div className="min-w-0 space-y-0.5">
            <span className="font-semibold text-slate-500 dark:text-[var(--text-muted)]">
              {pickLocalizedCopy(ATLAS_UI_COPY.exampleHeading, effectiveLocale)}
            </span>
            <p className="text-slate-900 dark:text-[var(--text-primary)] font-medium leading-relaxed">
              <InteractiveText
                as="span"
                text={activeNode.exampleEn}
                highlightTerms={[activeNode.verb]}
                showRussian={!isEnglishOnly}
              />
            </p>
          </div>
          <div className="min-w-0 space-y-0.5">
            <span className="font-semibold text-slate-500 dark:text-[var(--text-muted)]">
              {pickLocalizedCopy(ATLAS_UI_COPY.physicalCueHeading, effectiveLocale)}
            </span>
            <p className="text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
              {pickLocalizedCopy(activeNode.physicalCue, effectiveLocale)}
            </p>
          </div>
          <div className="min-w-0 space-y-0.5">
            <span className="font-semibold text-slate-500 dark:text-[var(--text-muted)]">
              {pickLocalizedCopy(ATLAS_UI_COPY.soundHeading, effectiveLocale)}
            </span>
            <p className="text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
              {activeBeat.directive.sound.triggerCue} ({activeBeat.directive.sound.attenuationDb.toFixed(1)} dB)
            </p>
          </div>
        </div>
      </section>

      {/* Parameter controls + JSON/Markdown export & fail-closed import + saved presets */}
      <PresetControlsPanel
        locale={effectiveLocale}
        aspectRatio={currentAspectRatio}
        activeBeat={activeBeat}
        clusterId={cluster.id}
        markdownText={markdownText}
        preset={preset}
        savedPresets={savedPresets}
        onAspectRatioChange={handleAspectRatioChange}
        onBeatParamChange={handleBeatParamChange}
        onReset={handleResetCluster}
        onImportPreset={handleImportPreset}
        onSavePreset={(name) => {
          const result = saveAtlasPreset(name, preset);
          setSavedPresets(result.entries);
          return result.ok
            ? { ok: true }
            : { ok: false, error: result.error, errorCode: result.errorCode };
        }}
        onLoadPreset={handleImportPreset}
        onDeletePreset={(id) => {
          const next = deleteAtlasPreset(id);
          setSavedPresets(next);
        }}
      />

      {/* Lazy-mounted 3D Cinema Room preview — sight/hearing/movement clusters, zero WebGL until clicked */}
      {cinemaClusterId && cinemaPreviewOpen && (
        <Suspense fallback={null}>
          <LazySightCinemaExperience
            clusterId={cinemaClusterId}
            initialBeat={
              activeNode.sightBeatId ??
              activeNode.verb.trim().toLowerCase().replace(/\s+/g, '-')
            }
            preset={preset}
            reducedMotion={reducedMotion}
            onClose={() => setCinemaPreviewOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default SemanticAtlasView;
