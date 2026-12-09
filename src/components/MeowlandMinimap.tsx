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
  onJumpToDistrict: (district: GrandWorldDistrictSpec) => void;
  onClose?: () => void;
}

const WORLD_MIN_X = -32;
const WORLD_SPAN_X = 64;
const WORLD_MIN_Z = -26;
const WORLD_SPAN_Z = 52;
const SVG_W = 256;
const SVG_H = 208;

function toMapCoords(x: number, z: number): { mx: number; my: number } {
  const mx = Math.max(4, Math.min(SVG_W - 4, ((x - WORLD_MIN_X) / WORLD_SPAN_X) * SVG_W));
  const my = Math.max(4, Math.min(SVG_H - 4, ((z - WORLD_MIN_Z) / WORLD_SPAN_Z) * SVG_H));
  return { mx, my };
}

export const MeowlandMinimap: React.FC<MeowlandMinimapProps> = ({
  playerPos,
  playerYaw,
  remotePlayers,
  placedProps,
  pickupCooldownUntil,
  gatherSpot,
  onJumpToDistrict,
  onClose,
}) => {
  const district = getGrandWorldDistrictAt(playerPos);
  const playerMap = toMapCoords(playerPos.x, playerPos.z);
  const headingX = playerMap.mx + Math.sin(playerYaw) * 9;
  const headingY = playerMap.my + Math.cos(playerYaw) * 9;
  const nowMs = Date.now();

  return (
    <section
      data-testid="town-minimap"
      aria-label="Meowland 2D City Minimap"
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
    >
      <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs sm:text-sm font-bold text-slate-900 truncate">
              City Minimap · {district.shortName}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Tap any district on the map to jump there
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide minimap"
            className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-3 space-y-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto rounded-xl border border-slate-200 bg-[#eef5f1] select-none"
          role="img"
          aria-label="Top-down map of all 5 Meowland city districts"
        >
          {/* District Zones */}
          {/* North: Library & Clocktower */}
          <rect
            x="0"
            y="0"
            width={SVG_W}
            height={toMapCoords(0, -4.4).my}
            fill="#eef2ff"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => {
              const target = GRAND_WORLD_DISTRICTS.find((d) => d.id === 'library-clocktower');
              if (target) onJumpToDistrict(target);
            }}
          />
          {/* West: Cat Cafe & Bakery */}
          <rect
            x="0"
            y={toMapCoords(0, -4.4).my}
            width={toMapCoords(-6.8, 0).mx}
            height={toMapCoords(0, 9.0).my - toMapCoords(0, -4.4).my}
            fill="#fff7ed"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => {
              const target = GRAND_WORLD_DISTRICTS.find((d) => d.id === 'cat-cafe');
              if (target) onJumpToDistrict(target);
            }}
          />
          {/* East: Sunny Park & Trail */}
          <rect
            x={toMapCoords(6.4, 0).mx}
            y={toMapCoords(0, 0.4).my}
            width={SVG_W - toMapCoords(6.4, 0).mx}
            height={SVG_H - toMapCoords(0, 0.4).my}
            fill="#dcfce7"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => {
              const target = GRAND_WORLD_DISTRICTS.find((d) => d.id === 'sunny-park');
              if (target) onJumpToDistrict(target);
            }}
          />
          {/* South-West: Harbor & Market + Water */}
          <rect
            x="0"
            y={toMapCoords(0, 9.0).my}
            width={toMapCoords(6.4, 0).mx}
            height={toMapCoords(0, 20.5).my - toMapCoords(0, 9.0).my}
            fill="#fef3c7"
            className="cursor-pointer hover:opacity-85 transition-opacity"
            onClick={() => {
              const target = GRAND_WORLD_DISTRICTS.find((d) => d.id === 'harbor-market');
              if (target) onJumpToDistrict(target);
            }}
          />
          {/* Harbor Sea */}
          <rect
            x="0"
            y={toMapCoords(0, 20.5).my}
            width={toMapCoords(6.4, 0).mx}
            height={SVG_H - toMapCoords(0, 20.5).my}
            fill="#7dd3fc"
          />

          {/* Main Boulevards */}
          <line
            x1={toMapCoords(0, -24).mx}
            y1={toMapCoords(0, -24).my}
            x2={toMapCoords(0, 20).mx}
            y2={toMapCoords(0, 20).my}
            stroke="#cbd5e1"
            strokeWidth="8"
          />
          <line
            x1={toMapCoords(-28, 0).mx}
            y1={toMapCoords(-28, 0).my}
            x2={toMapCoords(28, 0).mx}
            y2={toMapCoords(28, 0).my}
            stroke="#cbd5e1"
            strokeWidth="8"
          />

          {/* Central Fountain Plaza */}
          <circle
            cx={toMapCoords(0, 0).mx}
            cy={toMapCoords(0, 0).my}
            r="14"
            fill="#ecfdf5"
            stroke="#34d399"
            strokeWidth="2"
            className="cursor-pointer"
            onClick={() => {
              const target = GRAND_WORLD_DISTRICTS.find((d) => d.id === 'fountain-plaza');
              if (target) onJumpToDistrict(target);
            }}
          />
          <circle cx={toMapCoords(0, 0).mx} cy={toMapCoords(0, 0).my} r="5" fill="#38bdf8" />

          {/* District Short Labels */}
          <text x="128" y="22" textAnchor="middle" fontSize="9" fontWeight="700" fill="#3730a3">
            Library &amp; Clocktower
          </text>
          <text x="46" y="108" textAnchor="middle" fontSize="9" fontWeight="700" fill="#9a3412">
            Cat Café
          </text>
          <text x="206" y="150" textAnchor="middle" fontSize="9" fontWeight="700" fill="#166534">
            Sunny Park
          </text>
          <text x="72" y="162" textAnchor="middle" fontSize="9" fontWeight="700" fill="#92400e">
            Harbor &amp; Market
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

          {/* Gather Meetup Beacon */}
          {gatherSpot && (() => {
            const gt = toMapCoords(gatherSpot.targetPos.x, gatherSpot.targetPos.z);
            return (
              <circle
                cx={gt.mx}
                cy={gt.my}
                r="7"
                fill="none"
                stroke="#f59e0b"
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

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> You
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block ml-1.5" /> Friends
            <span className="w-2.5 h-2.5 rotate-45 bg-emerald-500 inline-block ml-1.5" /> Pickups
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 tabular-nums">
            <MapPin className="w-3 h-3 text-emerald-600" />
            ({playerPos.x.toFixed(0)}m, {playerPos.z.toFixed(0)}m)
          </span>
        </div>
      </div>
    </section>
  );
};
