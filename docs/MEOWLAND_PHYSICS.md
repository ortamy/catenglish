# Meowland Physics, Anchored Entities & Interaction Animation Reference

## 1. Terrain & Walkable Decks (`src/engine/catTownWorld.ts`)

*Meowland · Grand Open World* (`GRAND_WORLD_SPEC`, bounds `[-56, 56] × [-48, 48]`) uses continuous analytical elevation `getGrandWorldTerrainHeight(x, z)`:
- **Core Downtown (`Plaza`, `Café & Bakery`, `Sunny Park`, `Harbor Row`, `Library`)**: Flat `y = 0` stone/plaza/turf.
- **Pine Peaks Mountains (`z <= -22.5` or outer ridge plateaus)**: Continuous alpine rise reaching `y = 3.2m` at the Campfire Plateau and `y = 4.55m` beneath the Summit Lookout Gazebo.
- **Emerald Cove & Ocean Pier (`z >= 21.0`)**:
  - Golden sandy beach gently slopes below `y = 0` into shallow wading surf (`z < 34.4`), bordered by `deep-ocean-barrier`.
  - Timber Ocean Pier (`x = -19.5`, `y = 0.24`) extends south to Lighthouse Breakwater Island (`y = 0.28`, `z >= 41.2`).

Walkable elevated surfaces (`BoxCollider.topSurfaceY`, `CylinderCollider.topSurfaceY`, `RampCollider`) are resolved in `resolveSupportSurface()` (`src/engine/catPhysicsEngine.ts`) before gravity integration. Descending fixed steps sweep from the previous foot height, so thin decks are not missed when the next foot position crosses their step-up allowance; tops above the previous foot height cannot cause an upward landing snap.

Server multiplayer rooms (`MultiplayerRoomManager` in `src/engine/multiplayerRoomManager.ts`) clamp `'grand-world'` coordinates to `[-54, 54] × [-46, 46]` with Y in `[-0.5, 6.5]` (allowing both Emerald Cove shallow wading and Pine Peaks Summit Overlook props/players), while compact rooms clamp Y to `[0, 4.5]`.

Grounded City Scavenger Trinkets (`MEOWLAND_SCAVENGER_TRINKETS` in `src/engine/meowlandScavengerEngine.ts`) resolve Y via `getGrandWorldTerrainHeight` / pier deck heights (`0.24`/`0.28`) and are verified collision-free against `getLocationPhysicsLayout('grand-world')`.

---

## 2. Anchored Physical Entity Pattern (`src/engine/catPhysicsEngine.ts`)

All new static props, biome obstacles, and player-placed solids use explicit grounding + collider construction:

- **`resolveAnchoredGroundY(x, z, terrainHeightAt, supportY)`**: Computes `Math.max(terrainHeightAt(x, z), supportY ?? -Infinity)`.
- **`createAnchoredCylinderEntity(spec)`**: Anchors `(x, groundY - sinkOffset, z)` and builds a matching `CylinderCollider` with `minY = groundY - minYPad`, `maxY = groundY + height`, and optional walkable `topSurfaceY`.
- **`createAnchoredBoxEntity(spec)`**: Anchors bottom-center `(x, groundY - sinkOffset, z)` and builds a `BoxCollider` with optional `walkableTop` and `minYPad`.
- **`mergeDynamicLayoutColliders(baseLayout, extra)`**: Non-destructively augments static location layouts with live runtime colliders (e.g., player-placed props from `buildPlacedPropColliders()`).

### Collision & Unstuck Safeguards (`resolveCatWorldCollisions`)
- Iterative circle-vs-AABB and circle-vs-cylinder projection runs up to **6 convergence passes** (breaking immediately after a pass without penetration or boundary correction), eliminating corner wedging across dense clusters (pines + boulders + walls + other cats) while preserving tangential slide movement.
- `CatActorCollider` proxies guard player-vs-NPC and player-vs-remote-friend spacing (`radius = 0.38m`).
- Box/cylinder/actor broad-phase rejection skips distant primitives before allocating detailed collision projections. Boundary correction forces another convergence pass, preserving contact resolution.

---

## 3. Single-Source-of-Truth Scenic Registries

Static world registries exported by `src/engine/catTownWorld.ts` are consumed identically by `buildLocationPhysicsLayout()` and `buildCatTownEnvironment()` (`src/three/catTownProps.ts`):

| Registry Constant | Count | Grounding / Collider Spec |
| --- | --- | --- |
| `LOCATION_TREE_POSITIONS['grand-world']` | 11 park + 4 cypress | `createAnchoredCylinderEntity`, `minYPad: 0.35` |
| `GRAND_WORLD_PINE_TREES` | 58 | `createAnchoredCylinderEntity`, `radius: 0.62 * sc` (guards trunk + lower cone skirt), `minYPad: 0.65` |
| `GRAND_WORLD_PALM_TREES` | 14 | `createAnchoredCylinderEntity`, `radius: 0.24 * sc`, `minYPad: 0.4` |
| `GRAND_WORLD_BOULDERS` | 16 | `createAnchoredCylinderEntity`, `radius: 0.66 * sc`, `minYPad: 0.4` |
| `GRAND_WORLD_BEACH_UMBRELLAS` | 3 poles + 3 loungers | Pole `CylinderCollider` (`radius: 0.22`) + independently sand-grounded walkable `beach-lounger-*` `BoxCollider` |
| `GRAND_WORLD_CAMPFIRE_TENT` | 1 | `createAnchoredCylinderEntity` (`radius: 1.28`, `sinkOffset: 0.08`, `minYPad: 0.45`) |
| `GRAND_WORLD_HARBOR_BOLLARDS` | 4 | Unifies `[-24.2, -22.2, -16.8, -10.2]` outside Ocean Pier opening |
| `GRAND_WORLD_LAMP_COORDS` | 4 | Streetlamps along main boulevard (`radius: 0.28`) |
| `MEOWLAND_CHEST_SPAWNS` | 5 | `createAnchoredBoxEntity` (`halfX: 0.42`, `halfZ: 0.34`, `height: 0.62`, `minYPad: 0.4`), grounded via `resolveAnchoredGroundY` and animated in `meowlandDynamicProps.ts` (`lidPivot` hinge, `reducedMotion`-safe, persisted in `openedChestIds`) |

### Player-Placed Props (`buildPlacedPropColliders` in `src/engine/meowlandInventoryEngine.ts`)
- `picnic-blanket`: flat wearable mat (walk-over allowed).
- `cozy-cushion`: walkable top `CylinderCollider` (`radius: 0.44`, `walkableTopHeight: 0.24`).
- `paper-lantern`: solid stand `CylinderCollider` (`radius: 0.26`, `height: 1.5`).
- `mini-boombox`: solid `BoxCollider` (`0.56 × 0.44m`, `height: 0.34`).
- `message-sign`: yaw-rotated AABB `BoxCollider` (`height: 0.84`).

---

## 4. Bidirectional Cat-to-Cat Item Interaction Animations (`src/three/catInteractionAnims.ts`)

Social interactions (`SocialInteractionEvent` triggered by clicking `[E] / Interact`) drive **both** participants synchronously inside `CatTownStage.tsx`:
- `playerCat` (resolved via `localPlayerId`) animates via `stateRef.current.activeSocialAnim`.
- Target NPC (`npc:${hs.id}:${idx}`) or remote friend cat (`remoteSlots.get(id)`) animates concurrently via `slot.activeSocialAnim`.
- Dynamic FX layer (`src/three/meowlandDynamicProps.ts`) triggers `spawnSocialBurst()` + pooled 3D `spawnSocialExchange()` between `actorPos` and `targetPos`:
  - **`fish-treat`**: actor extends paw forward; receiver faces actor and eats with rhythmic head nibbles, happy tail wag, and ear wiggles.
  - **`espresso-cup`**: actor serves warm cup; receiver reaches and tilts head in cozy sips.
  - **`soft-brush`**: actor leans in sweeping brush paw side-to-side; receiver leans into strokes with half-closed eyes (`eyeScaleY = 0.32`).
  - **`yarn-ball`**: two-stage actor windup & throw paired with pooled parabolic yarn arc; receiver crouches and leaps (`bodyOffsetY` hop) batting paws to catch.
  - **`magnifier`**: actor holds loupe to eye; receiver tilts head inquisitively and nods.
  - **`snapshot-camera`**: actor steadies camera with both paws while pooled flash ring fires toward receiver; receiver strikes a cheerful pose + paw wave.
  - **`ribbon-gift`**: actor offers gift with both paws + polite bow; receiver hops joyfully and waves both paws.
  - **`null` (High-Paw Greeting)**: synchronized bilateral high-paw wave and bounce.

All animations honor `reducedMotion` (returning neutral resting joints immediately with zero jitter).

---

## 5. Meowland Archipelago & Open-Sea Ferry (`src/engine/meowlandArchipelagoEngine.ts`, `src/three/archipelagoIslandProps.ts`, `src/three/catTownProps.ts`, `src/three/CatTownStage.tsx`)

South of the mainland breakwater, **Meowland** fans out into **8 large, climate-distinct offshore islands** (canonical radius 56–68m from `MEOWLAND_ARCHIPELAGO_ISLANDS`) from **Lighthouse Port** at `(-19.5, 0.28, 43.8)`. The render-only open sea is `1440 × 1040` at `(10, GRAND_WORLD_WATER_LEVEL, 320)` (X −710..730, Z −200..840), covering the outer ring's actual transformed visual bounds. Mainland `GRAND_WORLD_SPEC.bounds` (`[-56, 56] × [-48, 48]`) and sailing physics remain intact:
- **CEFR & Climate Roster**: **`lantern-cove`** (`A1–A2`, coastal pine), **`compass-atoll`** (`B1`, tropical reef), **`mist-observatory`** (`B2`, alpine mist), **`aurora-citadel`** (`C1–C2`, nordic aurora), **`oasis-dunes`** (`A2–B1`, desert oasis), **`coral-lagoon`** (`B1–B2`, tropical lagoon & palms), **`citrus-harbor`** (`B2–C1`, subtropical harbor & gardens), and **`frost-hearth`** (`C1`, northern frost, frosted pines, ice pond & glowing `hearth-stove`). Each island includes a landing pier (`topSurfaceY: 0.28`), docked return vessel, village cluster, 3 named districts, an elevated hill landmark/beacon plinth, and 3 CEFR-dialogued island NPC cats (`islandNpcSlots` + `islandNpcColliderPool`).
- **Horizon Silhouettes & Single-Island LOD (`createArchipelagoIslandManager`)**: Helium's Sunlit Painted Coastal Storybook visual slice replaces oversized terrain cones with 24-sector, 408-triangle fogged heightfield shells (3,264 terrain triangles for eight islands), actual `getArchipelagoIslandTerrainHeight`, canonical `getArchipelagoShoreRadiusAtAngle`, and the same submerged detailed skirt. No changes to LOD thresholds, nav, gameplay or collision data. Compass Atoll's detailed terrain receives normal-based warm rock strata; other detailed climate palettes stay unchanged. Two vertex-colored, low-poly instanced ridge archetypes replace outer wall/peak shapes, retaining the canonical node positions and counts; no separately floating cone caps. `camera.far = 840`, `fogNear = 135`, `fogFar = 560` remain unchanged. Full terrain meshes, village buildings, climate props, water bodies (`oasis`, `lagoon`, `garden-fountain`, `ice-pond`), `hearth-stove`, beacon crystal, and `islandNpcSlots` mount strictly on demand (`syncLod`) for the active or approaching island and dispose deterministically on departure.
- **Ferry visual-only surface spacing**: the original deck top stays at 0.590m; hull top 0.540m and gunwale top 0.560m avoid the original deck/gunwale coplanarity without creating a new hull/gunwale coplanar plane. Seat, helm, collider and voyage positions are unchanged.
- **Island Terrain & Anchored Collider Parity**: `getArchipelagoIslandTerrainHeight(islandId, x, z)` drives both radial heightfield meshes and per-island `getArchipelagoIslandPhysicsLayout(islandId)` colliders (`createAnchoredCylinderEntity` for beacon plinths, columns, boulders, palms, frosted pines with `radius >= 0.62 * scale` + `minYPad: 0.45..0.52`; `createAnchoredBoxEntity` for village buildings, `hearth-stove`, docks, piers, and rails).
- **Curved Long-Haul Voyages & Two-Way Return**: `createArchipelagoBoatTrajectory()` + `evaluateBoatVoyageFrame()` interpolate boarding -> multi-waypoint curved sea crossing (`4.4s–8.0s`) -> disembarkation (`reducedMotion === true` snaps cleanly), while `catTownParser.ts` (`resolveBoatDestinationFromText()`) parses desert/tropical/subtropical/northern island names and mainland return (`(-17.2, 0.28, 44.2)`), persisted in `meowlandProgress.archipelago`.

---

## 6. Sanctuary Trial Shrines & Daily Patrol (`src/engine/meowlandTrialsEngine.ts`, `src/three/meowlandDynamicProps.ts`, `src/three/archipelagoIslandProps.ts`)

Six multi-stage CEFR **Sanctuary Trials** (`A2`–`C2`, 3 strictly-English stages each) anchor physically in the 3D world with zero circular engine imports:
- **Mainland (`MEOWLAND_MAINLAND_TRIAL_SHRINES` in `src/engine/catTownWorld.ts`)**: `trial-sunbeam-market` (`-11.2, 7.2`, A2), `trial-reef-shrine` (`14.5, 21.0`, B2), and `trial-clocktower-crypt` (`4.8, -14.8`, C1), rendered inside `meowlandDynamicProps.ts` (`trialHitMeshes`, `syncTrials()`).
- **Offshore Islands (`ARCHIPELAGO_TRIAL_SHRINE_SPECS` in `src/engine/meowlandArchipelagoEngine.ts`)**: `trial-mist-lantern` (`mist-observatory`, B1–B2), `trial-frost-sanctum` (`frost-hearth`, C1), and `trial-aurora-vault` (`aurora-citadel`, C2), mounted on demand inside `archipelagoIslandProps.ts` (`getActiveTrialHitMeshes()`, `setCompletedTrials()`).
- **Anchored Colliders**: Each shrine registers a `createAnchoredCylinderEntity` (`radius: 0.85`, `height: 2.4`, `sinkOffset: 0.14`, `minYPad: 0.45`, `kind: 'prop'`) in its owning physics layout. Cleared shrines shift to luminous gold, honor `reducedMotion`, queue missed stages to the Stumble Deck, grant idempotent 3★ pending milestone chests (`trial-chest:${trialId}`), and auto-trigger `daily-patrol:${todayIso}`.

---

## 7. Open Sea World, Vessels & Events (`src/data/openSeaConfig.ts`, `src/engine/openSeaEngine.ts`, `src/three/openSeaProps.ts`, `src/components/OpenSeaHUD.tsx`, `src/components/OpenSeaEventModal.tsx`)

Extends the offshore Archipelago waters (`x: [-320, 300]`, `z: [42, 455]`) without touching mainland `GRAND_WORLD_SPEC.bounds` or any existing island geometry:
- **Dual Sailing Modes**: Route autopilot (`Sail to Island` -> `helmMode: 'autopilot'`) stays intact while players can switch anytime to manual `free-sail` (`Take Helm` / `Course`) with WASD/Arrows steering, drag, island shoreline push-out, and whirlpool radial pull + tangential swirl. Entering pirate aggro radius or a whirlpool pauses autopilot automatically.
- **Deterministic Seeded Generation**: `mulberry32(OPEN_SEA_WORLD_SEED)` places flotsam rafts (coins/planks/fragments), 4 message bottles pointing to lesson islands, and 8 sea mines guaranteed clear of all 9 archipelago islands, dock entrances (`boatDockPos`), 3 micro-islands, derelicts, and whirlpools.
- **Composite 3D Assets (`openSeaProps.ts`)**: Lantern merchant brigs, striped-sail sailor pirates, tricorne captain galleons with shield aura, tilted derelict brig, 3 micro-island hubs (lighthouse outpost, smuggler cove, riddle atoll), swirling whirlpools, spiked mines, glowing bottles, and gold-violet SRS Rematch buoys — zero per-frame allocations, deterministic disposal, `reducedMotion`-safe.
- **Weather Fog & SRS Rematch Sync**: Smooth `THREE.Fog` color/`near`/`far` interpolation inside `SEA_WEATHER_ZONES`, plus `meowlandProgress.openSea` persisted/merged/reconciled across `progressEngine.ts`, `storage.ts`, `progressMergeEngine.ts`, and `economySecurity.ts`. Every mistake in combat, bargaining, derelicts, micro-islands, or bottles enqueues into `reviewQueue` (`enqueueStumbleItemInProgress`) and drops a glowing Rematch marker on the sea chart & compass.




### Foundation 2.0 renderer recovery
The world renderer retains its canvas across WebGL context loss so the browser can restore the same context. The frame loop pauses on loss, input keys clear, and successful restoration resumes gameplay without recreating the world. Explicit Retry 3D recreates the renderer and may respawn the cat; persistent progress is preserved. No terrain coordinates, colliders, NPC registries or animations were changed. Real-device context-loss and performance validation remain release gates.

### Gameplay / rendering pass (night 2026-12-27)
- Mainland terrain stays 280 × 280m with 140 × 140 quads (**39,200 triangles**): remapped that unchanged budget to 1.00 × 0.86m central cells across the playable area, coarser distant terrain, using the existing analytical height function. Tests compare triangle interpolation with collision height over >25k samples and require reduced mean error. Deterministic, ±3% world-space tint adds subdued grass/sand variation without extra assets or draw calls. Semantic biome palettes, colliders, island coordinates, bounds and props remain unchanged.
- In the Meowland stage reduced-motion translation follows the same fixed physics steps as usual; click destinations never teleport through solid obstacles. Decorative gait, camera sweeps, orbit damping and unsolicited jumps remain suppressed. UI-focused fields and buttons retain native keyboard semantics; input-locked scenes ignore touch motion and clear pending jumps/click paths.
- Static scene setting is observed without rebuilding WebGL. Visibility/intersection changes cancel the live frame chain; resumption resets the time origin and starts at most one chain. Context recovery uses the same path. Static mode remains a paused 3D render, not a flat fallback. The release still requires real-device WebGL/FPS validation; tests here cover deterministic engine math and source integration.

### Voyage request and boarding HUD continuity

A voyage request uses a monotonic counter for the mounted view's lifetime; clearing the current request after arrival must not reset its identity, because the stage ignores previously processed nonces. This preserves outbound, return and repeat voyages without changing paths or island physics. In fullscreen, the nearby boarding/exit prompt is anchored above the measured command/sea dock using `--hud-dock-h`; in windowed mode its existing lower offset remains unchanged. Regression: `scripts/test_archipelago_layout_browser.py` exercises the chart and consecutive trips in desktop and touch layouts.

### Storybook visual-slice validation (2026-12-29)

The 3D candidate is based on Gemini Helium's art direction and actual patch; the integration corrects its shoreline sampling, uses the engine's legitimate height range, widens ocean depth an extra 60m to cover measured ridge bounds, and keeps all three overlapping ferry surfaces vertically separated. Full before/after local guest Compass Atoll voyages (departure, dock/board prompt, return) passed at 1280×720 normal motion and 390×844 reduced motion in headless Chromium with SwiftShader, with no unhandled JS exceptions. The matched fixed views below are separate local diagnostic renders from the actual game scene at FOV 42; they are not fabricated gameplay screenshots or measurements on a physical GPU. The diagnostic camera hook exists only in temporary QA builds, not the shipped source.

| Fixed view | Renderer calls, before → after | Triangles, before → after |
|---|---:|---:|
| Harbor, (−14,7.5,58) → (−25,6,246) | 284 → 275 | 126,300 → 123,518 |
| Mid-channel, (−18,9,148) → (−25,5.5,246) | 54 → 48 | 109,350 → 106,320 |
| Perimeter, (−340,26,360) → (−490,12,360) | 14 → 11 | 68,586 → 64,516 |
| Ferry, (−11.8,2.14,47.4) → (−13.6,.60,45) | 124 → 123 | 129,626 → 125,282 |
| Docked Compass, (−21,3.2,174) → (−25,6.5,256) | 1,190 → 1,191 | 218,432 → 214,978 |

The counts cover the entire visible game scene in `renderer.info`, not just the new art meshes. Direct counts show lower rendered triangles in all five samples; total calls for the detailed docked scene remain high (not an FPS improvement or achievement of the proposed full-scene budget). Mobile is reduced-motion validation. Hardware GPU FPS, live multiplayer on this candidate, and repeated real-GPU resource leak measurement remain unverified. Unit tests cover exact terrain/shore/winding, finite geometry, fog, disposal events, actual transformed outer-ring bounds, and real ferry top planes; the existing all-islands mount/update suite passed. Reproduce the isolated browser route with `scripts/test_storybook_browser.py` against a local preview only.

### Helium phase 2: bounded static-dressing batching (2026-12-29)

This incorporates Helium's shared flower-material cache, material-based mesh batching and dedicated static dressing groups. Only island trees/boulders/understory, Compass extra flora and static lamp posts, vine curtains and Lost Compass decorative flora are eligible. The proposed whole-Compass dressing batch is intentionally omitted: animated tower parts, banners, fire/smoke, interactive architecture, cargo, signposts and quest hit meshes are not passed into the batcher. No routes, terrain, colliders, seat/helm, quest logic or gameplay dispatch changed.

Indexed sources retain indexing, normals and attribute layouts. Only opaque stock materials and ordinary static object subtrees are accepted. Hidden or named descendants, user data, custom render/raycast hooks, uncommon attributes, morphs, mirrored transforms, incompatible materials, layers, render order and unsupported object classes are rejected rather than silently altered. Buckets are separated into 20m XZ cells, limited to 32,768 vertices; source materials/geometries remain owned by existing trackers and only newly merged geometry is disposed by the new batch result. Spatial batching reduces submissions, not the total mesh triangle inventory; merged bounds can render a small number of formerly individually culled triangles.

Measured exact baseline d04d60e versus local phase-2 candidate, both with the same temporary fixed-camera renderer instrumentation and reduced-motion desktop guest Compass voyage (1280×800, software SwiftShader):

| Measurement | Before | After |
|---|---:|---:|
| Actual manager visible mesh inventory, detailed Compass fixture | 1,299 | 734 |
| Actual manager total visible triangle inventory (same fixture) | 94,754 | 94,754 |
| Harbor fixed camera renderer calls / triangles | 265 / 122,934 | 265 / 122,934 |
| Mid-channel, before detailed LOD renderer calls / triangles | 47 / 105,912 | 47 / 105,912 |
| Detailed Compass fixed camera renderer calls / triangles | 1,089 / 207,144 | 738 / 209,124 |
| Detailed Compass renderer geometries / textures | 1,321 / 30 | 1,255 / 30 |

Fixed island submissions fall 32.2% with ~0.96% more drawn triangles from spatial culling; whole-island fixture visible meshes fall 43.5% without adding triangles. Mean absolute RGB error (0–255) between matching fixed images is 0.047 harbor, 0.001 mid-channel, 0.068 island; pixels with any channel difference >8 are 0.07%, 0.00%, 0.18% respectively. Minor timed character, particle and water state differs. These are actual software-rendered scene counts, not physical-GPU FPS or a promise of faster every-frame rendering. The short non-equivalent normal-camera software sampling does not establish a hardware frame-time improvement.

Tests cover indexed transform/normal/UV fidelity, material and render flag isolation, whole-subtree rejection and exactly-once disposal. Repeated mount/return fixture verifies all three actual Compass hit meshes remain attached and raycastable across three cycles. The pre-existing Lost Compass interaction dispatch gap is independent: CatTownStage.tsx declares lostCompassState/onLostCompassEvent (lines 256–257) but has no dispatch references, and catTownProps.ts does not expose the manager's getActiveLostCompassHitMeshes. Both actual guest journeys displayed the journal Ready 0/3; no completion or repaired quest interaction is claimed.

At 390×844 reduced-motion touch viewport, fixed harbor calls/triangles remain 82 / 108,902, pre-LOD channel 15 / 104,272, and detailed Compass 692 / 187,382 → 451 / 187,990 (34.8% fewer submissions, 0.32% extra drawn triangles; 806 → 748 geometry resources). Matching island fixed PNGs are pixel-identical in this particular run (mean RGB error rounds to 0.000). The independent uninstrumented normal-motion desktop guest route asserted departure, docking, return to Lighthouse Port and zero uncaught page errors. No login/account data, production API or hardware device was involved.

### Lost Compass gameplay dispatch repair (2026-12-29)

On exact main 58f8c43 (prior art/batching unchanged), the actual guest voyage to Compass Atoll and walking from dock (−25,0.28,175.5) to the brass stump approach (−25,3.9322,221.96), pressing E and clicking the real stump (world −25,4.7799,225) left the journal Ready 0/3. The root cause was no stage prop/state binding or event dispatch, no environment exposure of the existing quest hit meshes, no visual state synchronization, and a permanently closed cached gate collider.

The repair uses the existing Lost Compass engine as the only quest mutation/reward path; actual on-foot grounded proximity starts the trail, lights the existing seven stones, activates the plate, and opens the chest. E and pointer interactions are accepted only in the correct quest phase and within existing trigger radius/height tolerance; no far-click grant, no action while jailed, input-locked, boarding, piloting, voyaging or on unrelated islands. State transition callback duplicates are suppressed; the parent produces speech/sound only on actual transitions. Phase changes update existing visual setpiece; only the existing temple gate collider is removed when PUSH is completed, via a separate immutable cached layout. No terrain, boat, other world physics, quest reward amounts, authorization or backend code changed. The reveal timer settles the existing reward state once; the existing server claim path is unchanged, and linked-account payment/economy writes were not exercised.

Automated tests cover real terrain/bridge coordinates, ordered actions, wrong-target/too-high/far rejection, single gate-cache isolation and idempotent reward completion. A genuine guest browser route (isolated local preview with no live backend/credentials) uses keyboard movement or actual 390px onscreen D-pad touch holds to follow the path and traverse the opened gate, not synthetic avatar teleport or injected progress. QA-only readout reports real avatar location and projected actual hit meshes, then checks application-written local quest/wallet state. Initial desktop run reached all three steps and visible reward toast; 390px touch run reached persisted COMPLETED, seven stones, rewardClaimed=true and journal Done 3/3 with Golden Fish. Headless software rendering is not physical-device validation.

Extended guest replay checks on both 1280×800 keyboard desktop and 390×844 real touch D-pad confirmed canonical COMPLETED and journal Done 3/3; actual local wallet changed 0 XP / 60 coins → 45 XP / 120 coins, and repeated nearby E/tap actions kept exactly 45 XP / 120 coins. Both returned to Lighthouse Port, retaining rewardClaimed=true and all seven stones/three steps. The real Exit control returned directly to the Meowland launcher with PLAY visible (desktop also showed 45 XP/120 coins); a redundant QA attempt to click a second back button after successful exit timed out because that button no longer existed. No uncaught page exceptions occurred in either extended run. All 721 source tests, 15 isolated SQL/import fixtures, TypeScript and build passed.

### Lighthouse Port living ferry crew & storybook PBR slice (2026-12-30)

Adds 3 autonomous non-player cat crew members (`isNpc: true`) aboard the moving Lighthouse Port player ferry (`createCustomShip({ archetype: 'ferry', playerCockpit: true })`), mounted directly inside the ferry group so they ride mooring, boarding, open-sea sailing, pitch/roll bobbing, and island docking in exact deck-local space (`topSurfaceY = 0.590m`). Exact `ExtrudeGeometry` top surfaces stay unchanged (`hull: 0.540m`, `deck: 0.590m`, `gunwale: 0.560m`).

- **Pure deck-local engine (`src/engine/ferryCrewEngine.ts`)**: Single-source `FERRY_DECK_OBSTACLES` (`stern-cabin`, `player-cockpit` keep-out, `helm-pedestal`, `main-mast`, `rope-coil`, `starboard-cargo-crate`), `FERRY_CARGO_CRATE_ANCHOR`, `FERRY_YARN_TETHER_ANCHOR`, tapered rail half-beam `getFerryDeckHalfBeamAtZ(z)`, smooth yaw turning, iterative 5-pass deck collision/rail clamping/pairwise separation, `reducedMotion` snap-to-rest, and zero-allocation `evaluateFerryCrewPose()`.
- **Procedural PBR textures (`src/three/ferryPbrTextures.ts`)**: Node-safe (`typeof document === 'undefined'` guard) storybook canvas textures for teak deck planks, stitched canvas sail seams, braided hemp rope, painted teal hull boards, and rolled parchment archipelago map, disposed deterministically in `ship.dispose()`.
- **3D crew props & pier dressing (`src/three/ferryCrewProps.ts`, `src/three/customShipsBuilder.ts`, `src/three/catTownProps.ts`)**: Captain Barnaby (`read-map` / `yawn`), Mate Pip (`fish-over-rail` / `yawn`), and Deckhand Milo (`yarn-play` / `read-map`) with contact shadows, fishing rod + dipping bobber, deck-tethered yarn ball, brass porthole bezels, mast collar, port/starboard safety handrails (open port gangway gap `z ∈ [-0.25, 0.25]`), anchored starboard cargo crate, pier cleat mooring rope coil, iron collar, and 5 anti-slip gangplank plank treads.
- **No route/physics/backend changes**: Mainland bounds, boarding hops, player cockpit, autopilot/free-sail, multiplayer, and Lost Compass dispatch remain untouched. Unit suite `src/engine/ferryCrewEngine.test.ts` covers NPC markers, 900-step collision/spacing stability, `reducedMotion`, distinct poses, and real `createCustomShip` mount/animate/dispose.

### Compact HUD & Living Archipelago Islands (2026-12-30)

- **Compact Meowland HUD (`src/engine/meowlandHudEngine.ts`, `src/components/MeowlandCompactHud.tsx`, `src/components/CatTownView.tsx`)**: Replaces the legacy 10-circle vertical rail and crowded top-left status badge in fullscreen docked mode with:
  - Top-left **Catenglish** logo menu (zone/progress/coins/beacons summary, Bag, Shop, Games, Profile, D-Pad toggle, Minimal HUD toggle, Quality tier cycle, Settings, Exit).
  - Compact top hubs (**Explore**: Map/Islands/Compass journal on Compass Atoll; **Learn**: Quests/Tasks/Coach/Deck; **Social**: NPCs/Friends/Meow) with keyboard (`Escape`), tap-outside dismiss, 44px touch targets, and concise single-word `en`/`ru`/`es` labels.
  - **Contextual pier/boat transport bar**: `isNearHarborOrPier()` displays Sail / Return / Chart **only** when near the mainland Ocean Pier (`x ∈ [-29,-10], z ∈ [25,49]`) or Lighthouse Port boat dock (`<= 16.5m`), near an offshore island landing jetty / dock (`<= 15.0m`), or while voyaging / free-sailing.
  - **Age-appropriate Social safeguards**: `getSocialSafeguardPolicy()` reuses `isKidsRestrictedTrack()` to disable open free-text room chat for kids profiles in both fullscreen and windowed `MeowlandWorldDrawers`, while keeping NPC roleplay, preset English phrases, and emotes open. All legacy `data-testid` contracts remain preserved.
- **Living Archipelago Islands across A1–C2 (`src/engine/archipelagoLivingEngine.ts`, `src/three/archipelagoIslandProps.ts`, `src/three/CatTownStage.tsx`)**:
  - Distinct horizon landmark silhouettes for all 8 offshore islands (`coral-pavilion`, `compass-terrace`, `cloud-observatory`, `aurora-colonnade`, `desert-sun-arch`, `tropical-overlook`, `subtropical-belvedere`, `northern-hearth-cairn`), reusing shared silhouette geometries and materials with zero extra geometry allocations.
  - Grounded, collider-safe patrol waypoints (`buildSafeIslandNpcPatrolWaypoints()`) and zero-allocation biome-distinct upper-body gestures (`evaluateIslandNpcGesture()`, neutralized cleanly under `reducedMotion`) for all 24 offshore island NPCs (`isNpc: true`).
  - Ordered A1–C2 activity matrix (`getOrderedArchipelagoActivityMatrices()`) guaranteeing ≥3 distinct learning activities per island without changing the 24-challenge `ARCHIPELAGO_ISLAND_CHALLENGES` contract.
  - Unit tests: `src/engine/meowlandHudEngine.test.ts` and `src/engine/archipelagoLivingEngine.test.ts`.

### All Ships Alive, Global Shore Fix & Mainland PBR Art Pass (2026-12-30)

- **All Ships Alive (`src/engine/shipCrewEngine.ts`, `src/three/shipCrewProps.ts`, `src/three/shipPbrShared.ts`, `src/three/customShipsBuilder.ts`, `src/three/openSeaProps.ts`)**:
  - Replaces static capsule mannequins and flat untextured hulls/sails on all **12 non-ferry vessels** (6 harbor vessels: `harbor-skiff-west`, `harbor-skiff-east`, `bay-merchant-brig`, `offshore-pirate-caravel`, `west-headland-schooner`, `outer-cove-skiff`; 2 open-sea merchants: `merchant-biscuit`, `merchant-saffron`; 3 open-sea pirates: `pirate-sailor-moss`, `pirate-sailor-brine`, `pirate-captain-squall`; 1 derelict: `derelict-bellwether`) while leaving the player cockpit ferry (`archipelago-player-ferry`, `ferryCrewEngine.ts`, 3 NPC crew) untouched.
  - Pure deck-local crew simulation (`shipCrewEngine.ts`) defines tapered half-beam profiles, obstacle registries, and zero-allocation role poses (`captain`, `tricorne`, `bandana`, `sailor`, `sunhat`, `castaway`) with `isNpc: true` on every member; `shipCrewProps.ts` mounts articulated blinking cat rigs, role props (fishing rod + bobber, parchment map, brass spyglass, swab/mop, yarn ball, signal lantern), contact shadows, and `78m` distance LOD.
  - Ref-counted shared PBR texture pool (`acquireSharedShipPbr()` / `releaseSharedShipPbr()`) textures hulls, decks, and sails without duplicating canvas assets; `createSailBandGeo()` eliminates sail stripe clipping on `brig` and `caravel` rigs; `openSeaProps.ts` forwards camera `{ x, z }` distances for LOD and adds gentle rocking to pirates & derelicts.
- **Global Shore Fix & Swim Buoyancy (`src/engine/shoreNavigation.ts`, `src/engine/catPhysicsEngine.ts`, `src/engine/catTownWorld.ts`, `src/engine/meowlandArchipelagoEngine.ts`, `src/three/CatTownStage.tsx`)**:
  - Single-source `MAINLAND_HARBOR_EXITS` registry defines 4 paired visual + physics shore exits: `harbor-stairs-west`, `harbor-stairs-east`, `harbor-cove-slipway`, and `lighthouse-stairs-west`. Both `catTownWorld.ts` colliders and `catTownProps.ts` visual quay walls split identically around each opening with zero drift.
  - `RampCollider` now supports Z-axis ramps (`axis: 'x' | 'z'`, `centerX`, `halfX`, `highZ`, `lowZ`) with `0.42m` vertical catch allowance; `harbor-dock` `stepUpTolerance` is `0.44m` and offshore island timber piers use `0.55m`.
  - `WorldPhysicsLayout.waterLevel` (`-0.22m` synced with `GRAND_WORLD_WATER_LEVEL`) activates swim buoyancy floor `Math.max(rawTerrainY, waterLevel - CAT_SWIM_FOOT_OFFSET)` (`CAT_SWIM_FOOT_OFFSET = 0.14m`) inside `resolveSupportSurface`, `resolveCatWorldCollisions`, and `stepCatPhysics`, preventing cats from sinking below stairs, slipways, or beaches while preserving `deep-ocean-barrier`. `CatTownStage.tsx` plays subtle swimming pitch/paddle/bob motion on foot below `waterLevel - 0.18m`.
- **Mainland Sunlit Coastal Storybook PBR Art Pass (`src/three/worldPbrTextures.ts`, `src/three/catTownProps.ts`)**:
  - Node-safe (`typeof document === 'undefined'`) repeating procedural canvas PBR textures (`<= 256px`: terrain detail, grass, cobble, asphalt road with curbs & dashes, wood deck planks with nail pegs, stone masonry, plaster stucco, terracotta roof tiles, corkboard, and radial contact shadows) applied across mainland terrain, courtyard, boardwalk, park lawns, roads, buildings, and noticeboard, paired with shoreline quay foam, Bakery/Library door handles & mullions, and deterministic disposal on unmount.
- **Unit tests**: `src/engine/shipCrewEngine.test.ts` (4 tests) and `src/engine/shoreNavigation.test.ts` (4 tests); full suite `744/744` passing.

