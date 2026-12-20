import React from 'react';
import { RotateCcw } from 'lucide-react';
import { SceneSpec } from '../types/learning';

interface StaticSceneFallbackProps {
  scene: SceneSpec;
  onReplay?: () => void;
  hideCaption?: boolean;
}

export const StaticSceneFallback: React.FC<StaticSceneFallbackProps> = ({
  scene,
  onReplay,
  hideCaption = false,
}) => {
  const count = scene.characterCount ?? 1;
  const themeBg =
    scene.sceneId === 'cozy-lounge' || scene.stageTheme === 'cafe' || scene.stageTheme === 'kitchen'
      ? 'bg-[#f6efe4] dark:bg-[#191512]'
      : scene.stageTheme === 'rainy'
        ? 'bg-[#eef3f8] dark:bg-[#11171f]'
        : scene.stageTheme === 'space'
          ? 'bg-[#eef0fb] dark:bg-[#141422]'
          : scene.stageTheme === 'garden'
            ? 'bg-[#eef7ef] dark:bg-[#101813]'
            : 'bg-[#f4f7f5] dark:bg-[var(--stage-backdrop)]';

  return (
    <div
      data-testid="static-scene-fallback"
      className={`w-full h-full flex flex-col items-center justify-center p-4 text-center ${themeBg}`}
    >
      {/* Clean geometric SVG representation of the current scene */}
      <svg
        viewBox="0 0 280 150"
        className="w-full max-w-[260px] h-auto"
        role="img"
        aria-label={scene.accessibleText}
      >
        <ellipse
          cx="140"
          cy="134"
          rx={scene.sceneId === 'cozy-lounge' ? 105 : 88}
          ry={scene.sceneId === 'cozy-lounge' ? 12 : 10}
          fill={scene.sceneId === 'cozy-lounge' ? '#E4CEB2' : '#E2E8F0'}
        />

        {(scene.sceneId === 'box-place' || scene.sceneId === 'tiny-vs-fit-box') && (
          <g>
            {Array.from({ length: Math.min(3, scene.propCount ?? 1) }).map((_, idx, arr) => {
              const w = arr.length > 1 ? 46 : scene.boxSize === 'tiny' ? 50 : 104;
              const h = arr.length > 1 ? 36 : scene.boxSize === 'tiny' ? 40 : 58;
              const x =
                arr.length === 1
                  ? scene.boxSize === 'tiny'
                    ? 115
                    : 88
                  : 76 + idx * 54;
              const y = 132 - h;
              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="6"
                  fill="#73D5A8"
                  stroke="#5BC294"
                  strokeWidth="3"
                />
              );
            })}
          </g>
        )}

        {scene.sceneId === 'table-counter' && (
          <g>
            <rect x="70" y="76" width="140" height="12" rx="4" fill="#73D5A8" />
            <rect x="82" y="88" width="8" height="44" fill="#5BC294" />
            <rect x="190" y="88" width="8" height="44" fill="#5BC294" />
          </g>
        )}

        {scene.sceneId === 'doorway' && (
          <g>
            <rect x="165" y="34" width="54" height="98" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
            <rect x="172" y="42" width="40" height="88" fill="#73D5A8" />
            <circle cx="179" cy="86" r="3" fill="#253248" />
          </g>
        )}

        {scene.sceneId === 'calendar-clock' && scene.timeDisplay && (
          <g>
            <rect x="152" y="34" width="82" height="82" rx="10" fill="#FFFFFF" stroke="#6ED3A7" strokeWidth="3" />
            <rect x="152" y="34" width="82" height="22" rx="6" fill="#253248" />
            <text x="193" y="49" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">
              {scene.timeDisplay.kind.toUpperCase()}
            </text>
            <text x="193" y="88" textAnchor="middle" fill="#0F172A" fontSize="16" fontWeight="800">
              {scene.timeDisplay.label}
            </text>
          </g>
        )}

        {scene.sceneId === 'tunnel-path' && (
          <path d="M 75 130 A 65 54 0 0 1 205 130" fill="none" stroke="#73D5A8" strokeWidth="18" strokeLinecap="round" />
        )}

        {scene.sceneId === 'stairs' && (
          <g fill="#73D5A8">
            <rect x="70" y="114" width="35" height="18" rx="2" />
            <rect x="105" y="96" width="35" height="36" rx="2" />
            <rect x="140" y="78" width="35" height="54" rx="2" />
            <rect x="175" y="60" width="35" height="72" rx="2" />
          </g>
        )}

        {scene.sceneId === 'fence' && (
          <g>
            <rect x="100" y="72" width="8" height="60" fill="#CBD5E1" />
            <rect x="172" y="72" width="8" height="60" fill="#CBD5E1" />
            <rect x="92" y="85" width="96" height="8" rx="3" fill="#73D5A8" />
            <rect x="92" y="106" width="96" height="8" rx="3" fill="#73D5A8" />
          </g>
        )}

        {(scene.sceneId === 'bird-perch' || scene.showBird) && (
          <g>
            <line x1="206" y1="54" x2="206" y2="132" stroke="#94A3B8" strokeWidth="5" />
            <circle cx="206" cy="44" r="10" fill="#38BDF8" />
            <polygon points="196,44 189,47 196,50" fill="#F4726C" />
          </g>
        )}

        {scene.sceneId === 'classroom-lecture' && (
          <g>
            <rect x="130" y="28" width="84" height="62" rx="6" fill="#FFFFFF" stroke="#6ED3A7" strokeWidth="3" />
            <circle cx="152" cy="48" r="5" fill="#BDECD4" />
            <circle cx="172" cy="48" r="5" fill="#BDECD4" />
            <circle cx="192" cy="48" r="5" fill="#BDECD4" />
            <circle cx="152" cy="66" r="5" fill="#BDECD4" />
            <circle cx="172" cy="66" r="5" fill="#BDECD4" />
            <circle cx="192" cy="66" r="5" fill="#BDECD4" />
          </g>
        )}

        {scene.sceneId === 'word-blocks' && (
          <g>
            {(scene.wordBlocksLabels ?? ['un-', 'happy']).slice(0, 3).map((lbl, idx) => (
              <g key={lbl + idx} transform={`translate(154, ${42 + idx * 28})`}>
                <rect x="0" y="0" width="82" height="24" rx="5" fill={idx === 0 ? '#6ED3A7' : '#BDECD4'} stroke="#3DA97C" strokeWidth="2" />
                <text x="41" y="16" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="800">
                  {lbl}
                </text>
              </g>
            ))}
          </g>
        )}

        {scene.sceneId === 'shop-counter' && (
          <g>
            <rect x="78" y="88" width="124" height="44" rx="6" fill="#73D5A8" />
            <rect x="72" y="82" width="136" height="9" rx="3" fill="#5BC294" />
            <rect x="166" y="64" width="24" height="18" rx="3" fill="#FFFFFF" stroke="#5BC294" strokeWidth="2" />
          </g>
        )}

        {scene.sceneId === 'cushion-stool' && (
          <g>
            <ellipse cx="106" cy="122" rx="44" ry="11" fill="#73D5A8" stroke="#5BC294" strokeWidth="2" />
            <rect x="172" y="92" width="42" height="8" rx="4" fill="#5BC294" />
            <line x1="180" y1="100" x2="176" y2="132" stroke="#73D5A8" strokeWidth="4" />
            <line x1="206" y1="100" x2="210" y2="132" stroke="#73D5A8" strokeWidth="4" />
          </g>
        )}

        {scene.sceneId === 'passive-stage' && (
          <g>
            <rect x="64" y="108" width="28" height="22" rx="4" fill="#5BC294" />
            <rect x="150" y="100" width="54" height="28" rx="6" fill="#FFFFFF" stroke="#6ED3A7" strokeWidth="2.5" />
            <rect x="154" y="96" width="46" height="7" rx="3" fill="#73D5A8" />
            {(scene.action === 'focusReceiver' || scene.highlight === 'toy') && (
              <ellipse cx="177" cy="128" rx="32" ry="7" fill="none" stroke="#10B981" strokeWidth="2.5" />
            )}
            <g transform={scene.action === 'focusReceiver' ? 'translate(164, 78)' : 'translate(132, 112)'}>
              <ellipse cx="12" cy="8" rx="11" ry="6" fill="#F4726C" />
              <polygon points="22,8 29,3 29,13" fill="#F4726C" />
            </g>
          </g>
        )}

        {scene.sceneId === 'clause-bridge' && (
          <g>
            <rect x="64" y="20" width="152" height="36" rx="7" fill="#FFFFFF" stroke="#253248" strokeWidth="2" />
            <rect x="64" y="20" width="152" height="12" rx="5" fill="#253248" />
            <text x="140" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="700">
              {(scene.clauseLabels?.[2] ?? 'CLAUSE LINK').toUpperCase()}
            </text>
            <text x="102" y="46" textAnchor="middle" fill="#0F172A" fontSize="7.5" fontWeight="700">
              {(scene.clauseLabels?.[0] ?? 'CLAUSE A').slice(0, 16)}
            </text>
            <text x="140" y="46" textAnchor="middle" fill="#10B981" fontSize="9" fontWeight="800">
              →
            </text>
            <text x="178" y="46" textAnchor="middle" fill="#0F172A" fontSize="7.5" fontWeight="700">
              {(scene.clauseLabels?.[1] ?? 'CLAUSE B').slice(0, 16)}
            </text>
            <rect x="66" y="106" width="46" height="24" rx="4" fill="#FFFFFF" stroke="#6ED3A7" strokeWidth="2" />
            <rect x="112" y="112" width="56" height="8" rx="2" fill="#5BC294" />
            <rect
              x="168"
              y={scene.action === 'correlateRise' ? 88 : 104}
              width="46"
              height={scene.action === 'correlateRise' ? 42 : 26}
              rx="4"
              fill="#73D5A8"
            />
          </g>
        )}

        {scene.sceneId === 'cozy-lounge' && (
          <g>
            {/* Left & Right Oak Bookshelves */}
            <rect x="26" y="18" width="44" height="72" rx="3" fill="#C99E72" stroke="#8F6341" strokeWidth="2" />
            <rect x="31" y="25" width="34" height="16" rx="1" fill="#F6EFE4" />
            <rect x="33" y="28" width="6" height="13" fill="#324B6E" />
            <rect x="40" y="29" width="6" height="12" fill="#D4745E" />
            <rect x="47" y="27" width="6" height="14" fill="#D59A4B" />
            <rect x="31" y="47" width="34" height="16" rx="1" fill="#F6EFE4" />
            <rect x="33" y="50" width="6" height="13" fill="#5D877D" />
            <rect x="40" y="49" width="6" height="14" fill="#324B6E" />

            <rect x="210" y="18" width="44" height="72" rx="3" fill="#C99E72" stroke="#8F6341" strokeWidth="2" />
            <rect x="215" y="25" width="34" height="16" rx="1" fill="#F6EFE4" />
            <rect x="217" y="28" width="6" height="13" fill="#D4745E" />
            <rect x="224" y="27" width="6" height="14" fill="#5D877D" />
            <rect x="231" y="29" width="6" height="12" fill="#324B6E" />
            <rect x="215" y="47" width="34" height="16" rx="1" fill="#F6EFE4" />
            <rect x="217" y="50" width="6" height="13" fill="#D59A4B" />
            <rect x="224" y="49" width="6" height="14" fill="#324B6E" />

            {/* Framed botanical wall prints */}
            <rect x="114" y="22" width="22" height="28" rx="2" fill="#F7F1E7" stroke="#C99E72" strokeWidth="2.5" />
            <circle cx="125" cy="36" r="5" fill="#6F9473" opacity="0.8" />
            <rect x="144" y="22" width="22" height="28" rx="2" fill="#F7F1E7" stroke="#C99E72" strokeWidth="2.5" />
            <circle cx="155" cy="36" r="5" fill="#5D877D" opacity="0.8" />

            {/* Left Sage Therapist Sofa & Right Cream Companion Sofa */}
            <rect x="24" y="84" width="76" height="42" rx="10" fill="#5D877D" />
            <rect x="30" y="102" width="64" height="16" rx="6" fill="#73A195" />
            <rect x="180" y="84" width="76" height="42" rx="10" fill="#EAE0D1" stroke="#C99E72" strokeWidth="1.5" />
            <rect x="186" y="102" width="64" height="16" rx="6" fill="#F7F1E7" />

            {/* Center Walnut Coffee Table */}
            <rect x="112" y="108" width="56" height="8" rx="4" fill="#8F6341" />
            <rect x="122" y="116" width="6" height="14" fill="#785032" />
            <rect x="152" y="116" width="6" height="14" fill="#785032" />
          </g>
        )}

        {/* Primary Cat Avatar */}
        <g
          transform={`translate(${
            scene.sceneId === 'cozy-lounge'
              ? 48
              : scene.action === 'sitBetween' && count >= 3
              ? 124
              : count >= 2 || scene.action === 'compareBig'
                ? 88
                : scene.action === 'waitBeside' && (scene.sceneId === 'box-place' || scene.sceneId === 'table-counter')
                  ? 44
                  : scene.action === 'jumpOver' || scene.action === 'hoverAbove'
                    ? 124
                    : scene.action === 'sitOn' && scene.sceneId === 'table-counter'
                      ? 124
                      : scene.sceneId === 'word-blocks' || scene.action === 'focusReceiver'
                        ? 90
                        : scene.action === 'correlateRise'
                          ? 172
                          : scene.action === 'invertClauses'
                            ? 74
                            : 125
          }, ${
            scene.sceneId === 'cozy-lounge'
              ? 52
              : scene.action === 'hoverAbove'
              ? 18
              : scene.action === 'sitOn' && scene.sceneId === 'table-counter'
                ? 22
                : scene.action === 'jumpOver'
                  ? 30
                  : scene.action === 'sitBehind'
                    ? 46
                    : scene.action === 'sitInFront'
                      ? 84
                      : scene.action === 'hideUnder'
                        ? 88
                        : scene.action === 'correlateRise'
                          ? 40
                          : 72
          })`}
        >
          {(scene.highlight === 'speaker' || scene.highlight === 'group') && (
            <ellipse cx="18" cy="56" rx="24" ry="7" fill="none" stroke="#10B981" strokeWidth="3" />
          )}
          <ellipse cx="18" cy="40" rx="16" ry="18" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="18" cy="18" r="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <polygon points="7,10 12,0 16,10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <polygon points="20,10 24,0 29,10" fill="#253248" />
          <circle cx="13" cy="17" r="2" fill="#0F172A" />
          <circle cx="23" cy="17" r="2" fill="#0F172A" />
          {scene.showHeadphones && (
            <path d="M 4 18 A 14 14 0 0 1 32 18" fill="none" stroke="#10B981" strokeWidth="4" />
          )}
          {scene.professorMode && (
            <g stroke="#1E293B" strokeWidth="1.5" fill="none">
              <circle cx="13" cy="17" r="4" />
              <circle cx="23" cy="17" r="4" />
            </g>
          )}
        </g>

        {/* Companion Cat when characterCount >= 2 or compareBig */}
        {(count >= 2 || scene.action === 'compareBig') && (
          <g
            transform={
              scene.sceneId === 'cozy-lounge'
                ? 'translate(198, 54)'
                : scene.action === 'compareBig'
                  ? 'translate(154, 48) scale(1.38)'
                  : scene.action === 'sitBetween' && count >= 3
                    ? 'translate(54, 74)'
                    : 'translate(162, 74)'
            }
          >
            {(scene.highlight === 'listener' || scene.highlight === 'friend-cat' || scene.highlight === 'group') && (
              <ellipse cx="18" cy="54" rx="24" ry="7" fill="none" stroke="#10B981" strokeWidth="3" />
            )}
            <ellipse cx="18" cy="38" rx="15" ry="17" fill="#F6E6D5" stroke="#D98A4E" strokeWidth="2" />
            <circle cx="18" cy="17" r="13" fill="#F6E6D5" stroke="#D98A4E" strokeWidth="2" />
            <polygon points="7,9 12,0 16,9" fill="#F6E6D5" stroke="#D98A4E" strokeWidth="1.5" />
            <polygon points="20,9 24,0 28,9" fill="#D98A4E" />
            <circle cx="13" cy="16" r="2" fill="#0F172A" />
            <circle cx="23" cy="16" r="2" fill="#0F172A" />
          </g>
        )}

        {/* Third Cat when characterCount === 3 */}
        {count >= 3 && (
          <g transform={scene.action === 'sitBetween' ? 'translate(196, 74)' : 'translate(206, 78)'}>
            {(scene.highlight === 'friend-cat' || scene.highlight === 'group') && (
              <ellipse cx="15" cy="50" rx="20" ry="6" fill="none" stroke="#10B981" strokeWidth="2.5" />
            )}
            <ellipse cx="15" cy="35" rx="13" ry="15" fill="#DCE2EA" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="15" cy="16" r="11" fill="#DCE2EA" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="11" cy="15" r="1.8" fill="#0F172A" />
            <circle cx="19" cy="15" r="1.8" fill="#0F172A" />
          </g>
        )}

        {/* Toy fish prop */}
        {scene.showToyItem && (
          <g transform="translate(132, 114)">
            <ellipse cx="12" cy="8" rx="11" ry="6" fill="#F4726C" />
            <polygon points="22,8 29,3 29,13" fill="#F4726C" />
          </g>
        )}

        {/* Synchronized Spatial Vector Arrows */}
        <defs>
          <marker id="vec-mint" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#10B981" />
          </marker>
          <marker id="vec-coral" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#F4726C" />
          </marker>
        </defs>

        {scene.action === 'jumpInto' && (
          <path d="M 52 94 Q 88 42 134 86" fill="none" stroke="#10B981" strokeWidth="3" strokeDasharray="4 3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'jumpOutOf' && (
          <path d="M 134 86 Q 88 42 52 94" fill="none" stroke="#F4726C" strokeWidth="3" strokeDasharray="4 3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'moveThrough' && (
          <line x1="58" y1="98" x2="222" y2="98" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'moveAcross' && (
          <line x1="66" y1="126" x2="214" y2="126" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'movePast' && (
          <line x1="205" y1="48" x2="205" y2="128" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'jumpOver' && (
          <path d="M 78 106 Q 140 26 202 106" fill="none" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'jumpOff' && (
          <path d="M 142 62 Q 186 58 206 116" fill="none" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'climbUp' && (
          <line x1="72" y1="108" x2="196" y2="48" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'climbDown' && (
          <line x1="196" y1="48" x2="72" y2="108" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'giveObject' && scene.sceneId === 'requester-path' && (
          <line x1="186" y1="92" x2="98" y2="92" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'receiveObject' && scene.sceneId === 'requester-path' && (
          <line x1="98" y1="92" x2="186" y2="92" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'giveObject' && scene.sceneId !== 'requester-path' && (
          <path d="M 116 92 Q 142 66 168 92" fill="none" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'receiveObject' && scene.sceneId !== 'requester-path' && (
          <path d="M 168 92 Q 142 66 116 92" fill="none" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {(scene.action === 'watchBird' || scene.action === 'noticeBird') && (
          <line x1="146" y1="84" x2="194" y2="49" stroke="#10B981" strokeWidth="2.5" strokeDasharray="3 3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'waitBeside' && (scene.sceneId === 'doorway' || scene.sceneId === 'calendar-clock') && (
          <circle cx={scene.sceneId === 'doorway' ? 142 : 193} cy={scene.sceneId === 'doorway' ? 88 : 75} r="8" fill="none" stroke="#10B981" strokeWidth="2.5" />
        )}
        {scene.action === 'riseSelf' && (
          <line x1="143" y1="112" x2="143" y2="42" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'raiseObject' && (
          <line x1="158" y1="112" x2="158" y2="52" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'pounceSpring' && (
          <path d="M 74 108 Q 134 44 196 106" fill="none" stroke="#10B981" strokeWidth="3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'sayWords' && (
          <path d="M 150 74 Q 180 48 212 68" fill="none" stroke="#10B981" strokeWidth="2.5" strokeDasharray="3 3" markerEnd="url(#vec-mint)" />
        )}
        {scene.action === 'tellListener' && (
          <line x1="116" y1="86" x2="170" y2="86" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
        {scene.action === 'remindTrigger' && (
          <line x1="176" y1="86" x2="122" y2="86" stroke="#F4726C" strokeWidth="3" markerEnd="url(#vec-coral)" />
        )}
      </svg>

      {!hideCaption && (
        <p className="text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)] mt-1 max-w-xs leading-snug">
          {scene.accessibleText}
        </p>
      )}

      {onReplay && (
        <button
          type="button"
          onClick={onReplay}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 px-3 py-1 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Replay state
        </button>
      )}
    </div>
  );
};
