# Catenglish Engineering Rules (`AGENTS.md`)

This document is the persistent engineering constitution for **Catenglish**. Read and apply these rules at the start of every task—especially before modifying 3D worlds (*Meowland* / *Pine Peaks* / *Emerald Cove*), physics colliders, interactive props, or character animations.

---

## 1. Mandatory Pre-Flight Check & World Audit

Before writing code on any 3D world, physics, gameplay, or animation change:
1. **Audit First:** Inspect affected engine files (`src/engine/catPhysicsEngine.ts`, `src/engine/catTownWorld.ts`, `src/engine/meowlandInventoryEngine.ts`) and Three.js stage/renderer files (`src/three/catTownProps.ts`, `src/three/CatTownStage.tsx`, `src/three/meowlandDynamicProps.ts`, `src/three/catInteractionAnims.ts`, `src/three/catModel.ts`).
2. **Verify Baseline Health:** Run `npx tsc --noEmit` and `npx tsx --test src/audio/*.test.ts src/engine/*.test.ts src/three/*.test.ts src/data/*.test.ts` before changing behavior so regressions are caught immediately.
3. **Audit Coordinates & Colliders:** Verify every district spawn point, NPC resting coordinate (`npcAction !== 'jumpOver'`), hotspot marker, pickup node, and scenic nature prop against `resolveCatWorldCollisions` and `getGrandWorldTerrainHeight`.

---

## 2. Anchored Physical Objects Rule (Non-Negotiable)

Every new or modified prop, obstacle, nature cluster, pickup, or player-placed item MUST obey the **Anchored Physical Objects Rule**:

1. **Bottom-Center Grounding:** Never leave objects floating at `y = 0` over sloped terrain (*Pine Peaks*, *Emerald Cove*) or raised decks (*Ocean Pier*, *Lighthouse Deck*, *Overlook Gazebo*). Resolve vertical placement via `resolveAnchoredGroundY(x, z, getGrandWorldTerrainHeight, supportY)` (or `resolveSupportSurface`), anchoring the visual base flush to ground/deck (`sinkOffset` only where gentle hill skirts require slope embedding).
2. **Default Paired Collider via Factory Helpers:** Never add visual obstacles (trees, pine boughs, palms, boulders, tents, lamps, bollards, furniture, walls) directly in `catTownProps.ts` without registering matching collision geometry in `catTownWorld.ts` using:
   - `createAnchoredCylinderEntity(...)` (`src/engine/catPhysicsEngine.ts`) for trunks, pines, palms, boulders, tents, bollards, columns, and poles.
   - `createAnchoredBoxEntity(...)` (`src/engine/catPhysicsEngine.ts`) for walls, decks, loungers, benches, buildings, and crates.
3. **Slope-Safe Vertical Bounds (`minYPad`):** On undulating terrain (*Pine Peaks* / *Emerald Cove*), colliders MUST include `minYPad` (e.g., `0.35`–`0.65m`) so cats approaching uphill or downhill cannot horizontally clip underneath the cylinder/box base prior to terrain snapping.
4. **Pine Skirt Clearance:** Conical evergreens (*Pine Peaks*) with low foliage cones inside `DEFAULT_CAT_HEIGHT` (`1.65m`) MUST size `CylinderCollider.radius` to guard the outer trunk/lower boughs (e.g., `0.62 * scale`) rather than just the thin inner core trunk.
5. **Single-Source Registry Parity:** Never duplicate world coordinate arrays inside `src/three/catTownProps.ts`. Export single-source registries from `src/engine/catTownWorld.ts` (`GRAND_WORLD_PINE_TREES`, `GRAND_WORLD_PALM_TREES`, `GRAND_WORLD_BOULDERS`, `GRAND_WORLD_BEACH_UMBRELLAS`, `GRAND_WORLD_CAMPFIRE_TENT`, `GRAND_WORLD_HARBOR_BOLLARDS`, `GRAND_WORLD_LAMP_COORDS`, `LOCATION_TREE_POSITIONS`) and import them in `catTownProps.ts` so visuals and physics cannot drift apart.
6. **Dynamic Placed Props Parity:** Player-placed solids (`paper-lantern`, `mini-boombox`, `message-sign`, `cozy-cushion`) MUST generate anchored runtime colliders via `buildPlacedPropColliders()` (`src/engine/meowlandInventoryEngine.ts`) and merge into `activePhysicsLayout` via `mergeDynamicLayoutColliders()`.

---

## 3. Cat-to-Cat Interaction & Animation Rules

1. **Bidirectional Synchronization:** Item interactions (`MEOWLAND_ITEMS` + `null` high-paw greeting) MUST animate **both** the giver (`actor`) and receiver (`target` — NPC or remote friend cat) through `evaluateSocialPose()` + `applySocialPoseToRig()` (`src/three/catInteractionAnims.ts`) while spawning pooled 3D FX (`spawnSocialBurst` + `spawnSocialExchange` in `src/three/meowlandDynamicProps.ts`).
2. **Facing Alignment:** Both cats smoothly orient toward each other (`partnerYaw`) during active social interactions (without interrupting while the player is actively walking).
3. **Clean Joint Reset:** Whenever a social interaction ends or transitions back to patrol/walk/idle, reset modified joint overrides (`bodyPivot.rotation.x`, `leftEye.scale.y`, `rightEye.scale.y`, `leftEar.rotation.z`, `rightEar.rotation.z`, `headGroup.rotation`, `leftArm.rotation`, `rightArm.rotation`) cleanly so poses never stick.
4. **No Generic Wave Substitution:** Every `MeowlandItemId` (`soft-brush`, `fish-treat`, `yarn-ball`, `espresso-cup`, `snapshot-camera`, `magnifier`, `ribbon-gift`) must preserve a distinct actor + target choreography; only `itemId === null` uses the high-paw greeting.

---

## 4. Three.js Performance, Software-WebGL & Accessibility Guardrails

1. **Zero Per-Frame Allocations:** Pre-allocate `THREE.Vector3`, scratch objects, particle pools (`burstPool`, `exchangePool`), and collider pools outside `tick()`.
2. **Resource Lifecycle:** Track every runtime `BufferGeometry`, `Material`, and `Texture` and dispose them deterministically in scene cleanup/unmount.
3. **Reduced Motion:** `reducedMotion === true` must suppress oscillatory bursts, animated arcs, and camera sweeps cleanly while still resolving deterministic collisions and placement.
4. **Preserve Existing Contracts:** Never remove or break existing `data-testid` attributes, 7 standalone locations (`TOWN_LOCATIONS`), neural TTS audio, word popovers, persistent legal/support footer links (`SiteFooter` + `LegalDocsModal`), or mobile (`375×812` / `390×844`) & desktop layouts.
5. **Transactional Rewards & Canonical Persistence:** Route all top-level progress mutations in `src/App.tsx` through `updateProgress` / `runProgressMutation` (backed by `latestProgressRef`), funnel repeatable rewards through `awardActivityProgress()` (`src/engine/progressEngine.ts`), keep *Meowland* quests/scavenger/NPC/voice progress in `UserProgress.meowlandProgress`, and bound `townCompletedChallengeIds` strictly to unique hotspot IDs (`countSolvedTownHotspots()`).
6. **Fail-Closed Storefront & API Safeguards:** Never permanently unlock `ownedCryptoItemIds` from unverified client inputs or demo simulations; validate strict 64-hex TRON TXIDs server-side via `POST /api/crypto/verify-tron` and protect AI / payment / verification routes with per-IP rate limiting (`src/engine/rateLimiter.ts`).
7. **Platega Pre-Moderation & `<= 10,000 RUB` Cap:** Keep every RUB tariff in `src/engine/plategaEngine.ts` strictly `<= 10,000 RUB`, validate and pre-fill customer `email` (`linkedAccount?.email`), submit through rate-limited `POST /api/platega/create-payment` returning a fail-closed `moderation_unavailable` stub until merchant approval, verified owner-approved dedicated Supabase account store, durable payment migration, and explicit live flag; no credit until independently verified provider confirmation and atomic idempotent ledger commit, and keep the temporary `OPLAT` moderation code configurable via `VITE_PLATEGA_MODERATION_CODE` / `PLATEGA_MODERATION_CODE`.
8. **Social Growth & Mystery Outfit Integrity:** Preserve weighted Mystery Outfit drops (`rollWeightedMysteryOutfit()`), strict `https://` X/Threads URL canonicalization (`validateAndNormalizeSocialPostUrl()`), server-enforced global duplicate post checks (`claimedSocialPosts`), 24h/max-3 social crate limits, self-referral blocking, and server-side referral coin merging inside `ServerAccountStore.syncProgress()` & `App.tsx`.
9. **Multi-Language UI Localization & Study Scaffolding (`src/i18n/`, `I18nContext`):** Localize **UI chrome, navigation, settings, shop/wardrobe labels, legal modals, and study scaffolding instructions** across `en`, `ru`, and `es` (extensible via `SUPPORTED_UI_LOCALES` + `registerLocaleDictionary()` for `pt`, `fr`, `de`, `tr` with automatic `'en'` fallback), while keeping **all target English exercises, prompts, answer choices, word-builder tokens, and core English practice content strictly in English**. Persist `uiLocale` and `scaffoldingMode` (`'guided' | 'light' | 'english-only'`) alongside synchronized `showRussian` in `UserProgress`, `loadProgress()`, and `mergeUserProgress()`, and use explicit `.ts` / `import type` imports in `src/i18n/` because `server.ts` runs under Node 22 native TypeScript ESM.
10. **Retention, Server-Authoritative Economy & 3D Feedback (`retentionEngine.ts`, `economySecurity.ts`, `CatStage.tsx`):** Keep `First60sExperience`, `QuickSessionModal`, and `retentionEngine.ts` free of static `curriculum` / `vocabDeck` imports (use `vocabCardIndex.ts`), keep `first-60s-welcome` / `quick-session:${todayIso}` / `gift-drop-welcome` claims idempotent via `claimedRewardIds` + `POST /api/economy/claim-reward`, enforce `reconcileSyncedProgressWithServer()` on `syncProgress()`, and keep `'celebrate' | 'thinking' | 'tryon'` in `CatStage` allocation-free and `reducedMotion`-safe.
11. **Meowland Archipelago & Lighthouse Port Parity (`meowlandArchipelagoEngine.ts`, `ArchipelagoVoyageModal.tsx`):** Keep mainland `GRAND_WORLD_SPEC.bounds` (`[-56, 56] × [-48, 48]`) untouched while grounding all 4 offshore CEFR islands (`lantern-cove`, `compass-atoll`, `mist-observatory`, `aurora-citadel`) cleanly in southern ocean waters with matching single-source `MEOWLAND_ARCHIPELAGO_ISLANDS` geometry, `minYPad` pine/rock/pillar colliders, `reducedMotion`-safe ferry animations, strictly-English beacon challenges, and union-merged `meowlandProgress.archipelago` persistence.
12. **Single-Line 1-Word Buttons & Icon-Prefixed Coin/Stat Pills:** Keep action buttons (`Buy`, `Equip`, `Play`, `Grant`, `Save`, `Back`, `Send`, `Terms`, etc.) strictly single-line (`whitespace-nowrap shrink-0`) with concise **1-word** labels across `en`/`ru`/`es` locales—avoiding multi-word wrapping inside cards, modals, headers, or toolbars. Render coin prices, status badges, and stat pills on a single horizontal line (`inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums`) prefixed with a relevant leading icon (`<Coins>`, `<Check>`, `<Tag>`, etc.), and keep Shop header actions inline with the title on `sm+` (`sm:flex-row sm:items-center sm:justify-between`) while stacking cleanly below text on mobile (`<sm`).
13. **3D-Only Visual Rule (Non-Negotiable):** All **Catenglish** worlds, scenes, characters, landing hero backdrops, island previews, mode portraits, and interactive environments MUST render in **3D** using the project's canonical Three.js assets (`buildCatRig`, `createCatMaterialLibrary`, `CatStage`, `MeowlandCatParade3D`, `IslandChain3D`, `GameModePortrait3D`). 2D sprites and flat SVG world/character/scene illustrations are strictly forbidden (the only exceptions are small UI icons such as `lucide-react` and typography). For weak devices, `staticSceneMode`, and `prefers-reduced-motion: reduce`, render a **static paused 3D frame** (single on-demand render, paused loop)—never substitute a permanent flat 2D cartoon—while pausing loops on `visibilitychange` and `IntersectionObserver` and keeping a safe `webglcontextlost` fallback (no white screen).

---

## 5. Doc-Sync & Mandatory Verification Rule

Whenever world layouts, colliders, physics rules, animation helpers, reward engines, API routes, billing/moderation configs, or navigation architecture change:
- Update `docs/MEOWLAND_PHYSICS.md` and/or `docs/ARCHITECTURE_AND_PRELAUNCH.md` in the same change set.
- Finish only after all of the following succeed:
  ```bash
  npx tsc --noEmit
  npx tsx --test src/audio/*.test.ts src/engine/*.test.ts src/three/*.test.ts src/data/*.test.ts
  rm -rf dist && npm run build
  npm run lint
  ```

## 6. Design System & Token Governance (`docs/DESIGN_SYSTEM.md`)
- All UI components must adhere to the design tokens and height contracts specified in `docs/DESIGN_SYSTEM.md`.
- Header pills and action buttons must maintain uniform height (`h-9` / `h-10`), single-line labels, and icon-prefixed stat pills.
- The lazy component showcase (`DesignSystemView.tsx`) is accessible via the "Design System" link under Support in `SiteFooter.tsx`.

## 7. UI Microcopy (onboarding, lessons and dialogs)

For new or revised user-facing UI labels, dialogs, settings, recovery messages, shop feedback and onboarding, read the reviewed [better-microcopy skill](.agents/skills/better-microcopy/SKILL.md). Use it to help the user predict what the next action does, not as authority to change the handler or product behavior. Keep the existing 1-word/single-line button rule where applicable; when a short label cannot express scope or consequences, use the nearby title or concise supporting text so the decision remains clear. Keep child-facing scaffolding concrete, simple and age-appropriate; preserve English practice content and existing locale keys/placeholders/plurals. Never imply payment, ownership, account access or moderation succeeded without verified state. Test the affected mobile/desktop view and EN/RU/ES text; leave clear copy untouched. [Pinned upstream provenance](.agents/skills/better-microcopy/UPSTREAM.md).
