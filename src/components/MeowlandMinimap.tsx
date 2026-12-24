import React from 'react';
import { Compass, MapPin, X } from 'lucide-react';
import {
  getGrandWorldDistrictAt,
  GRAND_WORLD_DISTRICTS,
  type GrandWorldDistrictSpec,
  type Vec3Town,
} from '../engine/catTownWorld';
import {
  MEOWLAND_WORLD_PICKUPS,
} from '../engine/meowlandInventoryEngine';
import { MEOWLAND_SCAVENGER_TRINKETS } from '../engine/meowlandScavengerEngine';
import {
  getArchipelagoIslandSpec,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
  type ArchipelagoIslandId,
} from '../engine/meowlandArchipelagoEngine';
import type {
  MultiplayerGatherSpot,
  MultiplayerPlayerState,
  PlacedWorldProp,
} from '../types/multiplayer';

interface MeowlandMinimapProps {
  playerPos: Vec3Town;
  playerYaw: number;
  remotePlayers: MultiplayerPlayerState[];
  placedProps: PlacedWorldProp[];
  pickupCooldownUntil: Record<string, number>;
  gatherSpot: MultiplayerGatherSpot | null;
  foundTrinketIds?: string[];
  highlightTrinketPos?: Vec3Town | null;
  activeIslandId?: ArchipelagoIslandId;
  litBeaconIslandIds?: ArchipelagoIslandId[];
  onSelectArchipelagoIsland?: (islandId: ArchipelagoIslandId) => void;
  onJumpToDistrict: (district: GrandWorldDistrictSpec) => void;
  onClose?: () => void;
}

const WORLD_MIN_Z = -48;
const MAINLAND_MAX_Z = 54;
const SEA_MAX_Z = 430;
const MAINLAND_BOTTOM_Y = 165;
const SVG_W = 280;
const SVG_H = 340;

function hexNumToCss(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

function toMapCoords(x: number, z: number): { mx: number; my: number } {
  let my: number;
  let mxRaw: number;
  if (z <= MAINLAND_MAX_Z) {
    my = ((z - WORLD_MIN_Z) / (MAINLAND_MAX_Z - WORLD_MIN_Z)) * MAINLAND_BOTTOM_Y;
    mxRaw = ((x + 56) / 112) * SVG_W;
  } else {
    const seaT = Math.min(1, (z - MAINLAND_MAX_Z) / (SEA_MAX_Z - MAINLAND_MAX_Z));
    my = MAINLAND_BOTTOM_Y + seaT * (SVG_H - 8 - MAINLAND_BOTTOM_Y);
    const blend = Math.min(1, (z - MAINLAND_MAX_Z) / 70);
    const centerX = -10 * blend;
    const halfSpanX = 56 + (295 - 56) * blend;
    mxRaw = ((x - (centerX - halfSpanX)) / (halfSpanX * 2)) * SVG_W;
  }
  const mx = Math.max(4, Math.min(SVG_W - 4, mxRaw));
  const clampedMy = Math.max(4, Math.min(SVG_H - 4, my));
  return { mx, my: clampedMy };
}

export const MeowlandMinimap: React.FC<MeowlandMinimapProps> = ({
  playerPos,
  playerYaw,
  remotePlayers,
  placedProps,
  pickupCooldownUntil,
  gatherSpot,
  foundTrinketIds = [],
  highlightTrinketPos = null,
  activeIslandId = 'lighthouse-port',
  litBeaconIslandIds = [],
  onSelectArchipelagoIsland,
  onJumpToDistrict,
  onClose,
}) => {
  const district = getGrandWorldDistrictAt(playerPos);
  const zoneLabel =
    activeIslandId !== 'lighthouse-port'
      ? getArchipelagoIslandSpec(activeIslandId).name
      : district.shortName;
  const playerMap = toMapCoords(playerPos.x, playerPos.z);
  const headingX = playerMap.mx + Math.sin(playerYaw) * 9;
  const headingY = playerMap.my + Math.cos(playerYaw) * 9;
  const nowMs = Date.now();

  const jumpById = (id: GrandWorldDistrictSpec['id']) => {
    const target = GRAND_WORLD_DISTRICTS.find((d) => d.id === id);
    if (target) onJumpToDistrict(target);
  };

  const xW30 = toMapCoords(-30.5, 0).mx;
  const xE30 = toMapCoords(30.5, 0).mx;
  const xCafeSplit = toMapCoords(-6.8, 0).mx;
  const xParkSplit = toMapCoords(6.4, 0).mx;
  const xBeachStart = toMapCoords(2.2, 0).mx;
  const zMountainEdge = toMapCoords(0, -22.5).my;
  const zLibSouth = toMapCoords(0, -4.4).my;
  const zParkNorth = toMapCoords(0, 0.4).my;
  const zHarborNorth = toMapCoords(0, 9.0).my;
  const zCoveStart = toMapCoords(0, 21.0).my;
  const zShore = toMapCoords(0, 32.5).my;

  const pierPt = toMapCoords(-19.5, 20.5);
  const lhPt = toMapCoords(-19.5, 43.8);
  const campPt = toMapCoords(-22, -38);
  const summitPt = toMapCoords(24, -42);

  return (
    <section
      data-testid="town-minimap"
      aria-label="Meowland 2D World Minimap"
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-hidden shadow-xs"
    >
      <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
              World Minimap · {zoneLabel}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
              Tap any biome, district, or archipelago island
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide minimap"
            className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-3 space-y-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto rounded-xl border border-slate-200 dark:border-white/10 bg-[#dff0e5] dark:bg-[#161e24] select-none"
          role="img"
          aria-label="Top-down map of all 7 Meowland districts and biomes"
        >
          {/* Pine Peaks Highlands (North ridge & East/West alpine slopes) */}
          <rect
            x="0"
            y="0"
            width={SVG_W}
            height={zCoveStart}
            fill="#d1fae5"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => jumpById('pine-peaks')}
          />
          {/* Subtle highland contour band */}
          <path
            d={`M 0 ${toMapCoords(-56, -34).my} Q ${SVG_W * 0.5} ${toMapCoords(0, -28).my} ${SVG_W} ${toMapCoords(56, -36).my} L ${SVG_W} 0 L 0 0 Z`}
            fill="#a7f3d0"
            opacity="0.7"
            className="pointer-events-none"
          />
          {/* Alpine Stream */}
          <path
            d={`M ${toMapCoords(-3.2, -48).mx} 0 Q ${toMapCoords(-1.5, -36).mx} ${toMapCoords(0, -34).my} ${toMapCoords(-4.0, -23).mx} ${zMountainEdge}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="pointer-events-none"
          />

          {/* Emerald Cove Sea & Sandy Beach (South z >= 21) */}
          <rect
            x="0"
            y={zCoveStart}
            width={SVG_W}
            height={SVG_H - zCoveStart}
            fill="#38bdf8"
            className="cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => jumpById('sunny-cove')}
          />
          <path
            d={`M ${xBeachStart} ${zCoveStart} L ${SVG_W} ${zCoveStart} L ${SVG_W} ${zShore} Q ${(xBeachStart + SVG_W) / 2} ${zShore + 5} ${xBeachStart} ${zShore} Z`}
            fill="#fde68a"
            className="cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => jumpById('sunny-cove')}
          />

          {/* Urban Core Blocks (x in [-30.5, 30.5], z in [-22.5, 21.0]) */}
          {/* North: Library & Clocktower */}
          <rect
            x={xW30}
            y={zMountainEdge}
            width={xE30 - xW30}
            height={zLibSouth - zMountainEdge}
            fill="#eef2ff"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => jumpById('library-clocktower')}
          />
          {/* West: Cat Cafe & Bakery */}
          <rect
            x={xW30}
            y={zLibSouth}
            width={xCafeSplit - xW30}
            height={zHarborNorth - zLibSouth}
            fill="#fff7ed"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => jumpById('cat-cafe')}
          />
          {/* East: Sunny Park & Trail */}
          <rect
            x={xParkSplit}
            y={zParkNorth}
            width={xE30 - xParkSplit}
            height={zCoveStart - zParkNorth}
            fill="#dcfce7"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => jumpById('sunny-park')}
          />
          {/* South-West: Harbor & Market */}
          <rect
            x={xW30}
            y={zHarborNorth}
            width={xParkSplit - xW30}
            height={zCoveStart - zHarborNorth}
            fill="#fef3c7"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => jumpById('harbor-market')}
          />
          {/* Center Plaza */}
          <rect
            x={xCafeSplit}
            y={zLibSouth}
            width={xParkSplit - xCafeSplit}
            height={zHarborNorth - zLibSouth}
            fill="#f8fafc"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => jumpById('fountain-plaza')}
          />

          {/* Main Boulevards & Highland Trail */}
          <line
            x1={toMapCoords(0, -22).mx}
            y1={toMapCoords(0, -22).my}
            x2={toMapCoords(0, 20.5).mx}
            y2={toMapCoords(0, 20.5).my}
            stroke="#cbd5e1"
            strokeWidth="5"
          />
          <line
            x1={toMapCoords(-29, 0).mx}
            y1={toMapCoords(-29, 0).my}
            x2={toMapCoords(29, 0).mx}
            y2={toMapCoords(29, 0).my}
            stroke="#cbd5e1"
            strokeWidth="5"
          />
          <path
            d={`M ${campPt.mx} ${campPt.my} Q ${toMapCoords(0, -34).mx} ${toMapCoords(0, -34).my} ${summitPt.mx} ${summitPt.my}`}
            fill="none"
            stroke="#d97706"
            strokeWidth="2"
            strokeDasharray="3 3"
            className="pointer-events-none"
          />

          {/* Ocean Pier & Lighthouse Port Hub */}
          <line
            x1={pierPt.mx}
            y1={pierPt.my}
            x2={lhPt.mx}
            y2={lhPt.my}
            stroke="#b45309"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="cursor-pointer"
            onClick={() =>
              onSelectArchipelagoIsland
                ? onSelectArchipelagoIsland('lighthouse-port')
                : jumpById('sunny-cove')
            }
          />
          <circle
            cx={lhPt.mx}
            cy={lhPt.my}
            r="6.5"
            fill="#fef3c7"
            stroke={activeIslandId === 'lighthouse-port' ? '#059669' : '#dc2626'}
            strokeWidth={activeIslandId === 'lighthouse-port' ? '2.4' : '1.8'}
            className="cursor-pointer"
            onClick={() =>
              onSelectArchipelagoIsland
                ? onSelectArchipelagoIsland('lighthouse-port')
                : jumpById('sunny-cove')
            }
          />
          <circle cx={lhPt.mx} cy={lhPt.my} r="2.2" fill="#f59e0b" className="pointer-events-none" />

          {/* Archipelago Ferry Routes & 8 Open-Sea Climate Islands */}
          {MEOWLAND_ARCHIPELAGO_ISLANDS.filter((isle) => isle.id !== 'lighthouse-port').map(
            (isle) => {
              const ipt = toMapCoords(isle.center.x, isle.center.z);
              const isLit = litBeaconIslandIds.includes(isle.id);
              const isActive = activeIslandId === isle.id;
              const sandFill = hexNumToCss(isle.sandColorHex);
              const turfFill = hexNumToCss(isle.turfColorHex);
              const shortTag = isle.name.split(' ')[0];
              return (
                <g
                  key={isle.id}
                  className={onSelectArchipelagoIsland ? 'cursor-pointer' : undefined}
                  onClick={() => onSelectArchipelagoIsland?.(isle.id)}
                >
                  <line
                    x1={lhPt.mx}
                    y1={lhPt.my}
                    x2={ipt.mx}
                    y2={ipt.my}
                    stroke={isActive ? '#ffffff' : '#bae6fd'}
                    strokeWidth={isActive ? '1.8' : '0.9'}
                    strokeDasharray="3 3"
                    opacity={isActive ? '0.95' : '0.68'}
                    className="pointer-events-none"
                  />
                  <circle
                    cx={ipt.mx}
                    cy={ipt.my}
                    r="11.5"
                    fill={sandFill}
                    stroke={isActive ? '#0f172a' : isLit ? '#fbbf24' : '#ffffff'}
                    strokeWidth={isActive ? '2.2' : '1.4'}
                  />
                  <circle
                    cx={ipt.mx}
                    cy={ipt.my}
                    r="8.2"
                    fill={turfFill}
                  />
                  <circle
                    cx={ipt.mx}
                    cy={ipt.my - 2.4}
                    r="2.6"
                    fill={isLit ? '#f59e0b' : '#94a3b8'}
                    stroke="#ffffff"
                    strokeWidth="0.8"
                  />
                  <text
                    x={ipt.mx}
                    y={ipt.my + 6.2}
                    textAnchor="middle"
                    fontSize="5.4"
                    fontWeight="800"
                    fill="#0f172a"
                    className="pointer-events-none"
                  >
                    {isle.tierLabel}
                  </text>
                  <text
                    x={ipt.mx}
                    y={ipt.my + 17.5}
                    textAnchor="middle"
                    fontSize="5.6"
                    fontWeight="700"
                    fill="#082f49"
                    className="pointer-events-none"
                  >
                    {shortTag}
                  </text>
                </g>
              );
            }
          )}

          {/* Pine Peaks Landmarks (Campfire & Summit) */}
          <circle cx={campPt.mx} cy={campPt.my} r="3.2" fill="#f97316" stroke="#fff" strokeWidth="1" className="pointer-events-none" />
          <polygon
            points={`${summitPt.mx},${summitPt.my - 4.5} ${summitPt.mx - 4},${summitPt.my + 3} ${summitPt.mx + 4},${summitPt.my + 3}`}
            fill="#475569"
            stroke="#ffffff"
            strokeWidth="1"
            className="pointer-events-none"
          />

          {/* Central Fountain Plaza */}
          <circle
            cx={toMapCoords(0, 0).mx}
            cy={toMapCoords(0, 0).my}
            r="10"
            fill="#ecfdf5"
            stroke="#34d399"
            strokeWidth="1.8"
            className="cursor-pointer"
            onClick={() => jumpById('fountain-plaza')}
          />
          <circle cx={toMapCoords(0, 0).mx} cy={toMapCoords(0, 0).my} r="3.6" fill="#38bdf8" className="pointer-events-none" />

          {/* District Short Labels */}
          <text x={SVG_W * 0.5} y="16" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#065f46" className="pointer-events-none">
            Pine Peaks Mountains
          </text>
          <text x={SVG_W * 0.5} y={zMountainEdge + 14} textAnchor="middle" fontSize="8" fontWeight="700" fill="#3730a3" className="pointer-events-none">
            Library &amp; Clocktower
          </text>
          <text x={(xW30 + xCafeSplit) / 2} y={(zLibSouth + zHarborNorth) / 2 + 2} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#9a3412" className="pointer-events-none">
            Café
          </text>
          <text x={(xParkSplit + xE30) / 2} y={(zParkNorth + zCoveStart) / 2 + 2} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#166534" className="pointer-events-none">
            Park
          </text>
          <text x={(xW30 + xParkSplit) / 2} y={(zHarborNorth + zCoveStart) / 2 + 2} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#92400e" className="pointer-events-none">
            Harbor
          </text>
          <text x={toMapCoords(26, 28).mx} y={zCoveStart + 16} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0c4a6e" className="pointer-events-none">
            Emerald Cove &amp; Beach
          </text>

          {/* World Pickups */}
          {MEOWLAND_WORLD_PICKUPS.map((p) => {
            const ready = nowMs >= (pickupCooldownUntil[p.id] ?? 0);
            if (!ready) return null;
            const pt = toMapCoords(p.pos.x, p.pos.z);
            return (
              <rect
                key={p.id}
                x={pt.mx - 3}
                y={pt.my - 3}
                width="6"
                height="6"
                transform={`rotate(45 ${pt.mx} ${pt.my})`}
                fill={p.itemId === 'fish-treat' ? '#f97316' : '#10b981'}
                stroke="#ffffff"
                strokeWidth="1"
              />
            );
          })}

          {/* Placed Props */}
          {placedProps.map((prop) => {
            const pt = toMapCoords(prop.pos.x, prop.pos.z);
            return (
              <rect
                key={prop.id}
                x={pt.mx - 2.5}
                y={pt.my - 2.5}
                width="5"
                height="5"
                rx="1"
                fill="#6366f1"
                stroke="#ffffff"
                strokeWidth="1"
              />
            );
          })}

          {/* Scavenger Trinkets (Unfound) */}
          {MEOWLAND_SCAVENGER_TRINKETS.map((trinket) => {
            if (foundTrinketIds.includes(trinket.id)) return null;
            const tt = toMapCoords(trinket.pos.x, trinket.pos.z);
            return (
              <circle
                key={trinket.id}
                cx={tt.mx}
                cy={tt.my}
                r="2.9"
                fill="#fbbf24"
                stroke="#78350f"
                strokeWidth="0.9"
              />
            );
          })}

          {highlightTrinketPos && (() => {
            const ht = toMapCoords(highlightTrinketPos.x, highlightTrinketPos.z);
            return (
              <circle
                cx={ht.mx}
                cy={ht.my}
                r="6.2"
                fill="none"
                stroke="#d97706"
                strokeWidth="1.8"
                strokeDasharray="2.5 2"
              />
            );
          })()}

          {/* Gather / Clue Tag Beacon */}
          {gatherSpot && (() => {
            const gt = toMapCoords(gatherSpot.targetPos.x, gatherSpot.targetPos.z);
            return (
              <circle
                cx={gt.mx}
                cy={gt.my}
                r="7"
                fill="none"
                stroke={gatherSpot.id.startsWith('clue-') ? '#8b5cf6' : '#f59e0b'}
                strokeWidth="2.2"
              />
            );
          })()}

          {/* Remote Friends */}
          {remotePlayers.map((rp) => {
            const rt = toMapCoords(rp.pos.x, rp.pos.z);
            return (
              <circle
                key={rp.playerId}
                cx={rt.mx}
                cy={rt.my}
                r="4.2"
                fill="#ec4899"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Player Cat + Heading Vector */}
          <line
            x1={playerMap.mx}
            y1={playerMap.my}
            x2={headingX}
            y2={headingY}
            stroke="#065f46"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx={playerMap.mx}
            cy={playerMap.my}
            r="5.2"
            fill="#10b981"
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> You
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block ml-1.5" /> Friends
            <span className="w-2.5 h-2.5 rotate-45 bg-emerald-500 inline-block ml-1.5" /> Pickups
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-900 inline-block ml-1.5" /> Trinkets
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
            <MapPin className="w-3 h-3 text-emerald-600" />
            ({playerPos.x.toFixed(0)}m, {playerPos.z.toFixed(0)}m)
          </span>
        </div>
      </div>
    </section>
  );
};
