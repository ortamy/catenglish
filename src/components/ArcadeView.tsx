import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Layers,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  ARCADE_CHALLENGES,
  ARCADE_PROP_CATALOG,
  ARCADE_PROP_LIST,
  ArcadeCatState,
  ArcadePlacedObject,
  ArcadePropKind,
  checkArcadeChallenge,
  clampArenaPosition,
  createStarterArcadeObjects,
  resolveSupportSurfaceY,
  roundCoord,
  Vec3,
} from '../engine/arcadeSpatialEngine';
import { ArcadeStage } from '../three/ArcadeStage';
import { CatOutfitId, CatPersonaId } from '../types/learning';

interface ArcadeViewProps {
  showRussian: boolean;
  professorAccessories: boolean;
  catPersona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  reducedMotion: boolean;
  onSpeak: (text: string) => void;
  onCatTap?: () => void;
}

let nextArcadeUid = 100;

export const ArcadeView: React.FC<ArcadeViewProps> = ({
  showRussian,
  professorAccessories,
  catPersona = 'classic',
  equippedOutfits = [],
  reducedMotion,
  onSpeak,
  onCatTap,
}) => {
  const [objects, setObjects] = useState<ArcadePlacedObject[]>(() =>
    createStarterArcadeObjects()
  );
  const [selectedUid, setSelectedUid] = useState<string | null>(
    () => createStarterArcadeObjects()[2]?.uid ?? null
  );
  const [catState, setCatState] = useState<ArcadeCatState>({
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    mood: 'curious',
  });
  const [tuckUnderMode, setTuckUnderMode] = useState(false);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [showChallengeBar, setShowChallengeBar] = useState(true);
  const [mobilePanelTab, setMobilePanelTab] = useState<'tray' | 'controls' | 'scene'>('tray');

  const selectedObject = useMemo(
    () => objects.find((o) => o.uid === selectedUid) ?? objects[0] ?? null,
    [objects, selectedUid]
  );

  const activeChallenge = ARCADE_CHALLENGES[challengeIdx];
  const challengeStatus = useMemo(
    () => checkArcadeChallenge(activeChallenge, objects, catState),
    [activeChallenge, objects, catState]
  );

  const handleMoveObject = (uid: string, nextPos: Vec3) => {
    setObjects((prev) =>
      prev.map((o) => (o.uid === uid ? { ...o, position: clampArenaPosition(nextPos) } : o))
    );
  };

  const handleSpawnObjectAt = (kind: ArcadePropKind, pos: Vec3) => {
    const meta = ARCADE_PROP_CATALOG[kind];
    nextArcadeUid += 1;
    const uid = `prop-${kind}-${nextArcadeUid}`;
    const newObj: ArcadePlacedObject = {
      uid,
      kind,
      label: meta.label,
      position: clampArenaPosition(pos),
      rotationY: 0.15,
    };
    setObjects((prev) => [...prev, newObj]);
    setSelectedUid(uid);
  };

  const handleQuickSpawn = (kind: ArcadePropKind) => {
    // Pick a clean non-overlapping floor offset near the cat
    const index = objects.length;
    const angle = index * 1.05 + 0.4;
    const radius = kind === 'wooden-table' || kind === 'mint-box' ? 1.55 : 1.05;
    const x = roundCoord(Math.cos(angle) * radius);
    const z = roundCoord(Math.sin(angle) * radius);
    const restY = resolveSupportSurfaceY(x, z, '__new__', kind, objects, tuckUnderMode);
    handleSpawnObjectAt(kind, { x, y: restY, z });
  };

  const handleDeleteObject = (uid: string) => {
    setObjects((prev) => {
      const remaining = prev.filter((o) => o.uid !== uid);
      if (selectedUid === uid) {
        setSelectedUid(remaining[0]?.uid ?? null);
      }
      return remaining;
    });
  };

  const handleRotateSelected = () => {
    if (!selectedObject) return;
    setObjects((prev) =>
      prev.map((o) =>
        o.uid === selectedObject.uid
          ? { ...o, rotationY: o.rotationY + Math.PI / 4 }
          : o
      )
    );
  };

  const handleSetElevation = (nextY: number) => {
    if (!selectedObject) return;
    handleMoveObject(selectedObject.uid, {
      ...selectedObject.position,
      y: nextY,
    });
  };

  const handleSnapSelectedToSurface = () => {
    if (!selectedObject) return;
    const restY = resolveSupportSurfaceY(
      selectedObject.position.x,
      selectedObject.position.z,
      selectedObject.uid,
      selectedObject.kind,
      objects,
      tuckUnderMode
    );
    handleSetElevation(restY);
  };

  const handleResetStarter = () => {
    const starter = createStarterArcadeObjects();
    setObjects(starter);
    setSelectedUid(starter[2]?.uid ?? null);
    setCatState({ position: { x: 0, y: 0, z: 0 }, rotationY: 0, mood: 'curious' });
  };

  return (
    <div
      data-testid="arcade-mode-view"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start"
    >
      {/* Left: Full Interactive 3D CatStage + Responsive Spatial HUD */}
      <div className="lg:col-span-8 space-y-3 min-w-0">
        <div className="sm:h-[520px] lg:h-[600px]">
          <ArcadeStage
            objects={objects}
            selectedUid={selectedObject?.uid ?? null}
            catState={catState}
            professorAccessories={professorAccessories}
            catPersona={catPersona}
            equippedOutfits={equippedOutfits}
            reducedMotion={reducedMotion}
            tuckUnderMode={tuckUnderMode}
            onSelectObject={setSelectedUid}
            onMoveObject={handleMoveObject}
            onSpawnObjectAt={handleSpawnObjectAt}
            onDeleteObject={handleDeleteObject}
            onMoveCat={(pos) =>
              setCatState((prev) => ({ ...prev, position: clampArenaPosition(pos) }))
            }
            onCatTap={onCatTap}
            onSpeak={onSpeak}
          />
        </div>

        {/* Optional Non-Restrictive Practice Prompt Bar */}
        <section
          data-testid="arcade-prompt-card"
          className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          {showChallengeBar ? (
            <>
              <div className="flex items-start gap-2.5 min-w-0 w-full sm:flex-1">
                {challengeStatus.satisfied ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Layers className="w-5 h-5 text-slate-400 dark:text-[var(--text-subtle)] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 leading-snug">
                    Optional Spatial Prompt · Free Play Never Restricted
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] mt-1 leading-snug">
                    <span>{activeChallenge.prompt}</span>
                    {challengeStatus.satisfied && challengeStatus.matchedObjectLabel && (
                      <span className="inline-block sm:ml-2 mt-1 sm:mt-0 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        ({challengeStatus.matchedObjectLabel} matched!)
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                    {activeChallenge.hint}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 w-full sm:w-auto pt-2 sm:pt-0 border-t border-slate-100 dark:border-[var(--border-subtle)] sm:border-t-0">
                <button
                  type="button"
                  data-testid="arcade-next-prompt"
                  onClick={() =>
                    setChallengeIdx((i) => (i + 1) % ARCADE_CHALLENGES.length)
                  }
                  className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  Next Prompt
                </button>
                <button
                  type="button"
                  onClick={() => setShowChallengeBar(false)}
                  className="min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] whitespace-nowrap"
                >
                  Hide
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                Free-form 3D sandbox active. Drag and drop any props to test prepositions.
              </p>
              <button
                type="button"
                onClick={() => setShowChallengeBar(true)}
                className="self-start sm:self-auto min-h-[40px] sm:min-h-0 inline-flex items-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                Show optional prompts
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Right: Mobile Panel Tabs (<lg) + Draggable Object Palette + Precision Height & Scene Controls */}
      <div className="lg:col-span-4 space-y-3 sm:space-y-4 min-w-0">
        <div
          role="tablist"
          aria-label="Arcade controls sections"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] lg:hidden"
        >
          {(
            [
              { id: 'tray', label: 'Object Tray' },
              { id: 'controls', label: 'Position & Y' },
              { id: 'scene', label: `In Scene (${objects.length})` },
            ] as const
          ).map((tab) => {
            const active = mobilePanelTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-testid={`arcade-mobile-tab-${tab.id}`}
                aria-selected={active}
                onClick={() => setMobilePanelTab(tab.id)}
                className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                    : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Draggable Object Tray */}
        <section
          className={`${
            mobilePanelTab === 'tray' ? 'block' : 'hidden lg:block'
          } bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-4 space-y-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                3D Object Tray
              </h2>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                Drag into 3D or tap Drop in 3D
              </p>
            </div>
            <button
              type="button"
              data-testid="arcade-reset-scene"
              onClick={handleResetStarter}
              className="min-h-[40px] sm:min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2">
            {ARCADE_PROP_LIST.map((prop) => (
              <div
                key={prop.kind}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-catenglish-prop', prop.kind);
                  e.dataTransfer.setData('text/plain', prop.kind);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                data-testid={`arcade-palette-item-${prop.kind}`}
                className="group rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] hover:border-emerald-400 p-2.5 transition-colors flex flex-col justify-between gap-2 cursor-grab active:cursor-grabbing min-w-0"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0 border border-slate-900/10"
                        style={{ backgroundColor: prop.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                        {prop.label}
                      </span>
                    </div>
                    {showRussian && (
                      <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate mt-0.5">
                        {prop.ruLabel}
                      </p>
                    )}
                  </div>
                  <GripVertical className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" aria-hidden="true" />
                </div>

                <button
                  type="button"
                  data-testid={`arcade-spawn-${prop.kind}`}
                  onClick={() => handleQuickSpawn(prop.kind)}
                  className="w-full min-h-[40px] sm:min-h-[36px] px-2 py-1.5 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs sm:text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  Drop in 3D
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Selected Object Height, Under-Mode & Orientation Controls */}
        <section
          className={`${
            mobilePanelTab === 'controls' ? 'block' : 'hidden lg:block'
          } bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-4 space-y-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Position &amp; Height Controls
            </h2>
            <button
              type="button"
              data-testid="arcade-tuck-under-toggle"
              onClick={() => setTuckUnderMode((v) => !v)}
              aria-pressed={tuckUnderMode}
              className={`min-h-[40px] sm:min-h-[34px] px-3 py-1 rounded-lg border text-xs sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                tuckUnderMode
                  ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                  : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
              }`}
            >
              {tuckUnderMode ? 'Under Mode: On' : 'Under Mode: Off'}
            </button>
          </div>

          {selectedObject ? (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <label
                    htmlFor="arcade-elevation-slider"
                    className="font-semibold text-slate-700 dark:text-[var(--text-secondary)] min-w-0 truncate"
                  >
                    Elevation (Y) · {selectedObject.label}
                  </label>
                  <span className="font-mono font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums shrink-0">
                    {selectedObject.position.y.toFixed(2)} u
                  </span>
                </div>
                <input
                  id="arcade-elevation-slider"
                  data-testid="arcade-elevation-slider"
                  type="range"
                  min={0}
                  max={2.4}
                  step={0.05}
                  value={selectedObject.position.y}
                  onChange={(e) => handleSetElevation(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid="arcade-snap-floor"
                  onClick={() => handleSetElevation(0)}
                  className="min-h-[44px] sm:min-h-[38px] px-2 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs sm:text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                  Floor
                </button>
                <button
                  type="button"
                  data-testid="arcade-lift-above"
                  onClick={() =>
                    handleMoveObject(selectedObject.uid, {
                      x: catState.position.x,
                      y: 1.85,
                      z: catState.position.z,
                    })
                  }
                  className="min-h-[44px] sm:min-h-[38px] px-2 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs sm:text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  Above Cat
                </button>
                <button
                  type="button"
                  data-testid="arcade-rotate-btn"
                  onClick={handleRotateSelected}
                  className="min-h-[44px] sm:min-h-[38px] px-2 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs sm:text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5 shrink-0" />
                  Rotate
                </button>
              </div>

              <button
                type="button"
                onClick={handleSnapSelectedToSurface}
                className="w-full min-h-[42px] sm:min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]"
              >
                Auto-Snap to Underlying Surface / Floor
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
              Select or drop an object in the 3D scene to adjust its elevation and rotation.
            </p>
          )}
        </section>

        {/* Placed Objects List */}
        <section
          className={`${
            mobilePanelTab === 'scene' ? 'block' : 'hidden lg:block'
          } bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-2.5`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
              In Scene ({objects.length})
            </h2>
            {objects.length > 0 && (
              <button
                type="button"
                data-testid="arcade-clear-all"
                onClick={() => {
                  setObjects([]);
                  setSelectedUid(null);
                }}
                className="min-h-[40px] sm:min-h-0 px-2 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/55 inline-flex items-center"
              >
                Clear all
              </button>
            )}
          </div>

          {objects.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] py-2">
              The 3D studio floor is clear. Drop an object from the tray above.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {objects.map((obj) => {
                const active = obj.uid === selectedObject?.uid;
                return (
                  <div
                    key={obj.uid}
                    className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-400'
                        : 'bg-slate-50/60 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedUid(obj.uid)}
                      className="min-w-0 flex-1 min-h-[40px] text-left"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                        {obj.label}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums truncate">
                        ({obj.position.x.toFixed(2)}, {obj.position.y.toFixed(2)},{' '}
                        {obj.position.z.toFixed(2)})
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteObject(obj.uid)}
                      aria-label={`Remove ${obj.label}`}
                      className="min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/55 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
