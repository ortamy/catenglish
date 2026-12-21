# Meowland Physics, Anchored Entities & Interaction Animation Reference

## 1. Terrain & Walkable Decks (`src/engine/catTownWorld.ts`)

*Meowland · Grand Open World* (`GRAND_WORLD_SPEC`, bounds `[-56, 56] × [-48, 48]`) uses continuous analytical elevation `getGrandWorldTerrainHeight(x, z)`:
- **Core Downtown (`Plaza`, `Café & Bakery`, `Sunny Park`, `Harbor Row`, `Library`)**: Flat `y = 0` stone/plaza/turf.
- **Pine Peaks Mountains (`z <= -22.5` or outer ridge plateaus)**: Continuous alpine rise reaching `y = 3.2m` at the Campfire Plateau and `y = 4.55m` beneath the Summit Lookout Gazebo.
- **Emerald Cove & Ocean Pier (`z >= 21.0`)**:
  - Golden sandy beach gently slopes below `y = 0` into shallow wading surf (`z < 34.4`), bordered by `deep-ocean-barrier`.
  - Timber Ocean Pier (`x = -19.5`, `y = 0.24`) extends south to Lighthouse Breakwater Island (`y = 0.28`, `z >= 41.2`).

Walkable elevated surfaces (`BoxCollider.topSurfaceY`, `CylinderCollider.topSurfaceY`, `RampCollider`) are resolved in `resolveSupportSurface()` (`src/engine/catPhysicsEngine.ts`) before gravity integration.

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
- Iterative circle-vs-AABB and circle-vs-cylinder projection runs up to **6 convergence passes** (breaking early after pass 2 once zero penetration occurs), eliminating corner wedging across dense clusters (pines + boulders + walls + other cats) while preserving tangential slide movement.
- `CatActorCollider` proxies guard player-vs-NPC and player-vs-remote-friend spacing (`radius = 0.38m`).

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

## 5. Meowland Archipelago & Lighthouse Port Ferry (`src/engine/meowlandArchipelagoEngine.ts`, `src/three/catTownProps.ts`, `src/three/CatTownStage.tsx`)

South of the mainland breakwater (`z = 60..104`), **Meowland** expands into 4 distinct CEFR-tiered islands reachable via the **Meowland Ferry** docked at **Lighthouse Port** (`(-19.5, 0.28, 43.8)`):
- **`lantern-cove` (`A1–A2`)**, **`compass-atoll` (`B1`)**, **`mist-observatory` (`B2`)**, and **`aurora-citadel` (`C1–C2`)** maintain `>= 5m` open ocean separation and leave mainland `GRAND_WORLD_SPEC.bounds` (`[-56, 56] × [-48, 48]`) intact.
- **Island Terrain & Walkable Pier Parity**: `getArchipelagoIslandTerrainHeight(islandId, x, z)` drives both radial 3D island heightfield meshes (`catTownProps.ts`) and per-island `getArchipelagoIslandPhysicsLayout(islandId)` colliders (`createAnchoredCylinderEntity` for beacon plinths, architectural columns, coastal boulders, palms, cypresses, and pines with `radius >= 0.62 * scale` + `minYPad: 0.45..0.48`, plus walkable timber landing piers `topSurfaceY: 0.28` and side rails).
- **Ferry Trajectory & Atmosphere Blending**: `createArchipelagoBoatTrajectory()` + `evaluateBoatVoyageFrame()` smoothly interpolate boarding -> curved Bezier sailing -> disembarkation (`reducedMotion === true` snaps cleanly to destination dock), while `CatTownStage` blends pre-allocated sky, fog, ambient, and sun `THREE.Color` instances without per-frame allocations.
- **Two-Way Boat Return & Parser Commands**: `catTownParser.ts` recognizes `'sail'` (`'boatSail'` / `'boatReturn'`) via `resolveBoatDestinationFromText()` (returning collision-free water `waypoints` with `y >= 0.04` and mainland dock arrival at `(-17.2, 0.28, 44.2)`). `meowlandProgress.archipelago` persists `isOnIsland`, `currentHarborId`, and `voyageStatus` inside `catenglish_progress_v2`, restores island spawn on reload/re-entry in `CatTownStage`, hides land-only exit buttons while offshore, and replaces them with `44px` **Return by boat** CTAs emitting `boat_voyage_started`, `boat_voyage_completed`, and `boat_return_clicked` analytics.

