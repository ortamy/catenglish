# Catenglish — Architecture & Pre-Launch Readiness Guide

## 1. Bundle Splitting & Lazy Dataset Architecture

Catenglish serves 311 A1–C2 curriculum lessons, a 41-card interactive vocabulary catalog, 7 open-world 3D districts (*Meowland*), 3D cinema episodes (*Meowscreeny*), detective morphology rooms (*Sleuthpawy*), and voice/tutor modes without forcing upfront download of heavy lesson content on unrelated entry screens.

### Key Architectural Boundaries
- **Heavy Datasets (Async Only)**
  - `src/data/curriculum.ts` & `src/data/curriculumRoadmap.ts` (full 311 lessons, exercises, and 3D contrast scenes)
  - `src/data/vocabDeck.ts` (full curated vocabulary cards, usage notes, and visual memory metadata)
- **Cached Dynamic Loader (`src/data/lazyDatasets.ts`)**
  - Exposes singleton promise-deduplicated loaders: `loadCurriculumBundle()`, `loadCurriculumLessons()`, `loadCurriculumRoadmap()`, and `loadVocabDeckCatalog()`.
  - Failed dynamic imports clear the cached promise cleanly so callers can retry without reloading the page.
  - `loadVocabDeckCatalog()` automatically enriches `wordLookupEngine` via `augmentWordLookupWithVocabCatalog()`.
- **Lightweight Summary Indexes (Zero Heavy Imports)**
  - `src/data/curriculumIndex.ts`: Metadata stubs (`CURRICULUM_LESSON_SUMMARIES`, `DASHBOARD_LESSON_STUBS`, `DASHBOARD_ROADMAP_STUBS`, `TOTAL_CURRICULUM_LESSONS_COUNT`) used by `DashboardView`, `ProfileView`, `ProgressView`, and `CatLabView`. Clicking any stub dynamically hydrates the full lesson on launch (`launchFullLesson` in `src/App.tsx`).
  - `src/data/vocabCardIndex.ts`: Compact card summaries (`VOCAB_CARD_SUMMARIES`, `VOCAB_CARD_SUMMARY_ENTRIES`) used for card counts, word lookup, tutor context, and distractor pools.
  - `src/data/badges.ts`: Badge definitions shared across `progressEngine.ts`, `BadgesGallery.tsx`, `DashboardView.tsx`, `ProfileView.tsx`, and `ProgressView.tsx`.
  - `src/engine/vocabMatcher.ts`: Lightweight deck-word inflection matcher decoupled from `worldBridgeEngine.ts` so `CatTownView` and `CatCinemaView` do not pull heavy curriculum or unrelated bridge data.
- **Vendor Chunking (`vite.config.ts`)**
  - `rolldownOptions.output.manualChunks` isolates `vendor-three`, `vendor-charts`, `vendor-icons`, `vendor-motion`, and `vendor-react` for long-lived browser caching.

### Before vs. After Build Metrics
Measured via `rm -rf dist && npm run build`:

| Metric / Chunk | Before Optimization | After Optimization | Notes |
| --- | --- | --- | --- |
| Initial Entry (`dist/assets/index-*.js`) | `454.38 kB` (`145.64 kB` gzip) | `376.90 kB` (`119.91 kB` gzip) | `-77.48 kB` raw / `-25.73 kB` gzip; no eager `curriculum` or `vocabDeck` imports |
| Full Curriculum Chunk (`curriculum-*.js`) | Eagerly imported by entry/world views | `3,215.11 kB` (`952.23 kB` gzip) | Loaded strictly on-demand when opening `Lessons` or launching a lesson |
| Full Vocab Catalog (`vocabDeck-*.js`) | Eagerly bundled via `vocabDeckEngine` | `59.69 kB` (`21.05 kB` gzip) | Loaded asynchronously for `VocabDeck` or on word-save enrichment |
| Summary Index (`curriculumIndex-*.js`) | N/A | `152.51 kB` (`47.90 kB` gzip) | Only loaded by lazy progress/dashboard/lab chunks |
| Total Production `dist/` Size | `7.4 MB` | `7.5 MB` | Well under the `250 MB` Cloud Run deployment cap |

`dist/index.html` modulepreloads contain only `rolldown-runtime`, `vendor-react`, `vendor-icons`, `vendor-charts`, `vocabCardIndex`, and `wordDetectiveCases`—never `curriculum`, `vocabDeck`, or `vendor-three`.

---

## 2. Neural TTS Engine & CDN Resilience

Text-to-speech runs off the main thread in `src/audio/kokoroTts.worker.ts`, orchestrated by `src/audio/neuralTtsService.ts` and persisted via `src/audio/ttsCache.ts`:

- **Worker Execution & Backend Negotiation**:
  - Dynamically loads `kokoro-js@1.2.1` (`onnx-community/Kokoro-82M-v1.0-ONNX`, `q8` / `q4`).
  - Probes WebGPU adapter support first and automatically falls back to WASM if WebGPU is unavailable or initialization fails.
- **Timeout Guards & CDN Mirror Fallback**:
  - `loadKokoroRuntime()` tries `cdn.jsdelivr.net` then `unpkg.com`, wrapping each dynamic import in a `10,000 ms` `withTimeout` guard (`KOKORO_IMPORT_TIMEOUT_MS`).
  - `KokoroTTS.from_pretrained()` is guarded by a `45,000 ms` initialization timeout (`KOKORO_MODEL_LOAD_TIMEOUT_MS`).
  - Main-thread `NeuralTtsService.warmup()` arms a `60,000 ms` watchdog (`DEFAULT_WARMUP_TIMEOUT_MS`) that terminates a silently stalled worker and moves cleanly to `'error'` for manual retry, while `requestWorkerSynthesis()` enforces a `12,000 ms` synthesis timeout (`DEFAULT_SYNTH_TIMEOUT_MS`).
- **Two-Tier Caching & Instant Fallback**:
  - `src/audio/ttsCache.ts` keeps a 120-clip in-memory LRU cache backed by a 180-clip IndexedDB store (`catenglish_tts_audio_cache_v1`). `openTtsDb()` resets its memoized promise on `onerror`, `onblocked`, or synchronous exception so transient storage issues never permanently disable caching.
  - While the neural voice warms up—or if Workers/WebAudio/CDN are unavailable—`neuralTts.speak()` plays immediately through `window.speechSynthesis` without blocking UI interaction or rejecting promises.

---

## 3. 3D Rendering, Navigation & Mode Storefront Architecture

- **Global `Games` Hub, Burger Menu & Per-Mode Overview Flow**:
  - `TopNav` renders a single clean sticky header containing the `Catenglish` brand mark, compact progression indicators (`streak`, `XP`, `coins`), and an accessible burger menu (`topnav-burger-btn` / `topnav-burger-menu`, supporting `Escape`, backdrop click-outside, and `aria-expanded`) housing `Home`, `Lessons`, `Games`, unified `Landing · About & Tour` (`topnav-landing-btn`, replacing standalone `Showcase`), `Daily Lesson`, `Outfit Shop`, `Cat Profile`, `Settings`, and `Save / Sign In` (`topnav-auth-btn`). Mobile bottom navigation keeps 5 primary thumb-zone tabs (`Home`, `Lessons`, `Deck`, `Progress`, `Games`) inside `grid-cols-5 h-14` without horizontal overflow at `375×812` / `390×844`.
  - `GamesHubView` (`src/components/GamesHubView.tsx` + `src/engine/gamesCatalog.ts`) presents an App Store-style storefront listing all 8 interactive/game modes (*Meowland*, *PurrChat*, *Meowhub*, *Tinkerdeny*, *Sleuthpawy*, *Meowbloxy*, *Meowscreeny*, *Meowclawy*) with category filters, personalized ordering (`getOrderedGameModes`, `getRecommendedModeIds`), live user progress summaries, dynamic per-mode 3D cat portraits (`GameModePortrait3D` + `src/three/gameModePortraitSpec.ts`), and responsive mobile/desktop cards.
  - Every interactive mode opens its dedicated App Store-style overview screen before active play: *Meowland* (`MeowlandLauncherView`), *Sleuthpawy* (`SleuthpawyIntroView`), and *PurrChat* / *Meowhub* / *Tinkerdeny* / *Meowbloxy* / *Meowscreeny* / *Meowclawy* (`ModeDetailView`). Each hero card integrates the localized `← All Games` back action, mode metadata, and its live `GameModePortrait3D` avatar cleanly inside its white card header/hero without duplicate above-card coin, `Meow`, or `Outfit Shop` controls (`TopNav` and the burger menu serve as the single source of truth). Clicking **`Play`** enters active play (fullscreen 3D for *Meowland* and *Sleuthpawy*, sub-mode launchers for *Tinkerdeny*), and `ActiveModeBreadcrumb` provides direct return paths to the mode overview and Games Hub.
  - Deep links `?town=1` and `?room=CODE` enter fullscreen *Meowland* (`selectedLocationId = 'grand-world'`, `enteredModePlay = true`) directly on first load (`Friends` drawer open on `?room=`).
- **Full-Viewport Storefront-to-3D Flow**: Active play views keep secondary drawers (`Districts & Minimap`, `Bag & Props`, `City Quests`, `Play with Friends`, `Hotspots & Challenges`, `Action Chat & AI Coach`) tucked inside collapsible drawers/sheets so both desktop and mobile (`375×812` / `390×844`) viewports stay uncluttered.
- **Meowland Replayable English Loops (Solo & Live Rooms)**:
  - **City Scavenger Hunt** (`src/engine/meowlandScavengerEngine.ts`): 10 terrain/deck-anchored 3D trinkets spanning all 7 biomes with English riddle clues, compass bearings, minimap pins, celebration FX bursts, and WebSocket room rounds (`scavenger-hunt`).
  - **Friend & Solo Mini-Games** (`src/engine/multiplayerEngine.ts`, `useGrandWorldMultiplayer.ts`): `District Dash` (`spatial-gather`), `Clue Tag` (`clue-tag` hide-and-seek across 7 biome landmarks), `Word Relay` (`quiz-relay` A1–C1), and `Trinket Hunt` (`scavenger-hunt`), playable live over WebSockets or locally with `MochiFriend`.
  - **Named NPC Conversations & Favors** (`src/engine/meowlandNpcDialogues.ts`): 11 named biome NPCs offering 2-choice English roleplay replies, vocabulary tips, clickable `InteractiveText`, and favorite-item favors synced with `catInteractionAnims.ts`.
- **Physics, Anchored Props & Social Animations**: All 311 lessons, *Word Detective* rooms, *Physics Puzzles*, and *Meowland* districts obey `catPhysicsEngine.ts` anchored bottom-center grounding (`createAnchoredCylinderEntity`, `createAnchoredBoxEntity`), single-source biome registries (`GRAND_WORLD_PINE_TREES`, `GRAND_WORLD_PALM_TREES`, `GRAND_WORLD_BOULDERS`, beach umbrellas/loungers, highland tent), dynamic player-placed prop colliders (`buildPlacedPropColliders()`), and synchronized cat-to-cat item interaction animations (`src/three/catInteractionAnims.ts`). See [`AGENTS.md`](../AGENTS.md) and [`docs/MEOWLAND_PHYSICS.md`](./MEOWLAND_PHYSICS.md) for engineering invariants.
- **Meowhub 3D Diorama Speaking-Club Rooms (`src/three/meowhubProps.ts`, `src/three/meowhubTextures.ts`, `src/engine/speakingClubCatalog.ts`, `src/i18n/meowhubCatalogI18n.ts`)**: All 14 A1–C2 speaking-club rooms (*Cozy Real Estate Lounge*, *Starlight Observatory*, *Cozy Cat Café*, *Sunset Departure Gate*, *Midnight Jazz Rooftop*, *Emerald Botanical Deck*, *Lantern Night Market*, *Startup Loft*, *Midnight Press & Editorial Salon* (`C1`), *Velvet Debate Amphitheater* (`C2`), *Sunken Archive & Rare Folio Vault* (`C2`), *Glass Boardroom & Deal Terrace* (`C1`), *Vintage Vinyl & Radio Booth* (`A2`), and *Harbor Night Ferry Deck* (`B1`)) share procedural `SRGBColorSpace` `CanvasTexture` builders (`meowhubTextures.ts`), layered multi-part furniture/backdrops, location lighting moods, synced interior colliders, zero-allocation `updateIdle()` ambient motion, `C1`/`C2` CEFR filters, localized `en`/`ru`/`es` UI & room metadata (keeping target English speaking prompts, starters, focus tips, and vocabulary strictly in English), and deterministic texture/material/geometry disposal across both `MeowhubRoomPreview3D` cards and `CatMultiplayerStage`.
- **WebGL Lifecycle**: 3D views (`CatLoadingStage`, `CatStage`, `CatTownView`, `GameModePortrait3D` / `SharedGameModePortraitPool`, `MeowhubRoomPreview3D` / `SharedMeowhubRoomPreviewPool`, thumbnail renderers) manage `requestAnimationFrame` / software-WebGL pacing cancellation, `IntersectionObserver` + `document.hidden` visibility pausing, `webglcontextlost` recovery, `pixelRatio <= 2`, and Three.js geometry/material/texture/renderer disposal on unmount; `CatLoadingStage`, `GameModePortrait3D`, and `MeowhubRoomPreview3D` load `three` dynamically (sharing one WebGL context across card grids) so `vendor-three` stays out of initial entry preloads.

---

## 4. Transactional Progress, Security & Onboarding Integrity

- **Transactional Progress Engine (`src/engine/progressEngine.ts`, `src/App.tsx`)**:
  - Top-level handlers use `updateProgress` / `runProgressMutation` chained synchronously through `latestProgressRef` so back-to-back or React-batched updates never clobber XP, coins, streaks, or badges.
  - Repeatable side activities (*Meowland* events, multiplayer rounds, *PurrChat* bonuses) flow through `awardActivityProgress()` so midnight `todayXp` resets, `streakDays`, `activityHistory`, `resolveDailyGoalCoinBonus()`, `evaluateUnlockedBadges()`, and `townActivityCount` stay unified.
  - *Meowland* quests, scavenger progress, NPC roleplay choices/favors, and voice challenges persist inside `UserProgress.meowlandProgress` (migrated & sanitized from legacy local keys in `src/engine/storage.ts`), keeping `townCompletedChallengeIds` strictly bounded to unique hotspot IDs (`countSolvedTownHotspots`).
- **Fail-Closed TRON Checkout & API Rate Limiting (`server.ts`, `src/engine/cryptoStoreEngine.ts`, `src/engine/rateLimiter.ts`)**:
  - `isValidTronTxid()` enforces exact 64-hex transaction IDs. `TronCheckoutModal` verifies payments via `POST /api/crypto/verify-tron` (which queries `https://api.trongrid.io/v1/transactions/${txid}` + `/events` and verifies recipient wallet, currency, and expected amount via `verifyTronTransactionPayloads()`, failing closed on mismatch or upstream errors).
  - The `"Preview Only (Demo)"` button grants only an ephemeral session preview (`previewCryptoLoadout`) and never unlocks permanent ownership (`ownedCryptoItemIds`).
  - Express sets `app.set('trust proxy', 1)` and applies per-IP sliding-window rate limiters (`createIpRateLimiter()`) with `429` + `Retry-After` on `/api/cat-town/interpret`, `/api/talk-with-cat`, `/api/meowhub/cohost`, `/api/crypto/verify-tron`, and `/api/platega/*`.
- **Platega Pre-Moderation Tariffs, Legal/Support Footer & `OPLAT` Toggle (`src/engine/plategaEngine.ts`, `src/config/legalAndModerationConfig.ts`, `src/components/PlategaTariffsSection.tsx`, `src/components/LegalDocsModal.tsx`, `src/components/SiteFooter.tsx`, `server.ts`)**:
  - Transparent RUB tariffs (`290 ₽` – `4,990 ₽`) inside `CatOutfitShopView` (`RUB Tariffs` tab) are strictly capped at `PLATEGA_MAX_TRANSACTION_RUB = 10_000` in both client validation and server lookup.
  - Checkout collects and validates `customerEmail` (auto-pre-filled from `linkedAccount?.email` when signed in), submits to rate-limited `POST /api/platega/create-payment` (alongside `GET /api/platega/status` and fail-closed `POST /api/platega/webhook`), and renders a clear pre-moderation notice (`status: 'moderation_unavailable'`, `granted: false`) with zero real charges or unverified unlocks.
  - `SiteFooter` + `LegalDocsModal` provide always-accessible desktop & mobile links for Privacy Policy (`Политика конфиденциальности`), Terms of Use (`Пользовательское соглашение`), direct support (`support@catenglish.app`), `Tariffs (RUB)`, and the temporary moderation code (`OPLAT`, removable via `VITE_PLATEGA_MODERATION_CODE=""` / `PLATEGA_MODERATION_CODE=""`).
- **First-Entry Track, CEFR Picker & First 60 Seconds 3D Onboarding (`src/components/First60sExperience.tsx`, `src/components/DashboardView.tsx`, `src/engine/retentionEngine.ts`)**:
  - New visitors immediately experience a skip-anytime (`first60s-skip-btn`) 3-prompt live 3D cat showcase (`First60sExperience`) on a clean light studio canvas with instant **`A1`** vs. **`B1–B2`** CEFR calibration (`FIRST_60S_PROMPTS_BY_LEVEL`), audio pronunciation, and idempotent `+25 Coins` / `+20 XP` completion reward (`first-60s-welcome`), alongside the dismissible track/CEFR quick selector and a `"Replay 60s Tour"` trigger (`dashboard-replay-first60s`).
- **Smart Mistake Spaced Repetition ("Stumble Deck") & 2–3 Min Quick Sessions (`src/engine/retentionEngine.ts`, `src/components/QuickSessionModal.tsx`, `src/components/LessonPlayer.tsx`)**:
  - `LessonPlayer` tracks per-exercise hesitation (`HESITATION_THRESHOLD_MS = 15_000`) and missed attempts via `enqueueStumbleItemInProgress()`, scheduling retries with SM-2 intervals (`again` / `good` / `easy` in `reviewStumbleItemInProgress()`).
  - Both Home (`dashboard-quick-session-card` / `quick-session-launch-btn`) and Lessons (`learn-quick-session-btn`) launch a 5-card 3D **Quick Session** (`QuickSessionModal`, `buildQuickSessionItems()` importing lightweight `vocabCardIndex.ts`) with daily idempotent bonus rewards (`quick-session:${todayIso}`).
- **Server-Authoritative Economy Anti-Spoofing (`src/engine/economySecurity.ts`, `src/engine/serverAccountStore.ts`, `server.ts`)**:
  - `ServerAccountStore.syncProgress()` reconciles client payloads through `reconcileSyncedProgressWithServer()`—stripping unverified `ownedCryptoItemIds` / `equippedCryptoLoadout` (retaining only server-verified unlocks from `recordVerifiedCryptoUnlock()`), union-merging `claimedRewardIds`, enforcing server referral tallies, and clamping anomalous unearned coin spikes (`MAX_PLAUSIBLE_COIN_BALANCE`).
  - `POST /api/economy/claim-reward` resolves fixed whitelisted rewards (`resolveAuthoritativeRewardSpec()` for `first-60s-welcome`, `quick-session-daily`, `gift-drop-welcome`) idempotently per session account.
- **3D Studio Reactions, Shop Clarity & Shareable 3D Cat Card (`src/three/CatStage.tsx`, `src/components/CatOutfitShopView.tsx`, `src/components/ShareCatCardPanel.tsx`)**:
  - `CatStage` extends `StageReactionType` with `'celebrate'`, `'thinking'`, and `'tryon'` zero-allocation animations (honoring `reducedMotion`): First 60s answers, Lesson physics hints & completions, Quick Sessions, Shop try-on/purchases, and `?ref=`/`?gift=` mystery drops drive expressive feedback.
  - `CatOutfitShopView` highlights a transparent **Free Forever Core vs. Optional Cosmetic Support** comparison (`shop-free-vs-paid-card`), while `PlategaTariffsSection` and `SocialGrowthCard` render localized UI copy (`en`, `ru`, `es`) and embed `ShareCatCardPanel` (`renderCatShareCardToCanvas()` 1200×630 PNG export + caption copy).
- **Social Growth & Mystery Outfit Reward Loop (`src/engine/socialGrowthEngine.ts`, `src/engine/serverAccountStore.ts`, `src/components/MysteryDropBanner.tsx`, `src/components/SocialGrowthCard.tsx`, `server.ts`)**:
  - **Lucky Gift & Referral Links (`?ref=CODE` / `?gift=1`)**: New visitors arriving via a gift or invite link trigger `applyReferralGiftDropInProgress()`, rolling an unowned outfit from `CAT_OUTFIT_CATALOG` weighted by rarity (`common: 50`, `rare: 30`, `epic: 15`, `legendary: 5`), equipping it into guest inventory, and awarding `+15` welcome coins (`MysteryDropBanner`). Registering or linking an account with a friend's referral code via `POST /api/auth/register` (aliased to `/api/account/link`) or `POST /api/growth/activate-referral` awards `+35` extra starter coins to the newcomer and atomically credits `+75` coins + `referralCount += 1` to the referrer (merged cleanly on subsequent `syncProgress()` calls without overwriting offline-earned rewards).
  - **Two-Step Share on X / Threads & Unlock Crate (`SocialGrowthCard`)**: Displayed in `CatOutfitShopView` (`Coin Wardrobe`) and compactly on `DashboardView`. Guides users through sharing their `?ref=CODE&gift=1` post on X/Threads, pasting the post URL, and confirming `@Catenglish` follow (`POST /api/growth/claim-social-crate`). Server enforces strict HTTPS + host/path validation (`validateAndNormalizeSocialPostUrl()`), canonicalizes URLs to block cross-account duplicate claims (`409`), applies `24h` cooldown / max-3 claims (`429`), and protects `/api/growth/*` via `growthRateLimiter`.
- **Guest-First Auth, Persistent Sessions, Smart Cloud Merge & Durable Storage (`src/engine/accountPersistenceAdapter.ts`, `src/engine/progressMergeEngine.ts`, `src/engine/serverAccountStore.ts`, `src/components/AccountSyncModal.tsx`, `server.ts`)**:
  - **Frictionless Guest Play + Clear Auth Entry Points**: Visitors play immediately with zero login wall. `TopNav` (`topnav-auth-btn` on desktop), `DashboardView` (`dashboard-auth-prompt`), `ProfileView` (`profile-account-card`), `SettingsModal`, and `AccountSyncModal` provide one-tap Create Account / Log In, editable Cat Nickname on registration, password show/hide toggle, inline validation, and a live Guest Progress Migration Preview (`XP`, `Coins`, `Lessons`, `Outfits`).
  - **Persistent `HttpOnly` Sessions + Startup Hydration**: Passwords are salted and hashed with `crypto.scryptSync` (`N=16384, r=8, p=1`) and verified via `crypto.timingSafeEqual`. Random 32-byte session tokens (`SESSION_TTL_MS = 7 days`) are SHA-256 hashed in durable storage (never stored in browser `localStorage`/`sessionStorage`), issued via `HttpOnly` cookies (`catenglish_session`, `SameSite=None; Secure; Partitioned` over HTTPS / Cloud Run iframes, `SameSite=Lax` on local HTTP) + optional Bearer headers, protected by `verifyCookieCsrf()` (`X-Requested-With: CatenglishApp` / verified `Origin`), and rate-limited (`authRegisterRateLimiter`, `authLoginRateLimiter`, `authSyncRateLimiter`). Startup `GET /api/auth/me` auto-hydrates active sessions without wiping local guest progress on `401`.
  - **Non-Destructive Smart Merge (`mergeUserProgress`)**: Both `POST /api/auth/login` (with `guestProgress`) and startup `/api/auth/me` hydration union-merge local and cloud state (`Math.max` on XP/coins/streaks, union of lessons keeping highest accuracy/completions, union of outfits/crypto items/badges/vocab SRS/custom cards/*Meowland* state).
  - **Pluggable Durable Persistence (`AccountPersistenceAdapter`)**: Configured via `AUTH_STORAGE_DRIVER` (`file` | `firestore` | `postgres` | `memory` in `.env.example`): atomic temp-rename `FileAccountPersistenceAdapter` for local/dev, `FirestoreRestAccountPersistenceAdapter` (with emulator or GCP service-account/metadata auth) for serverless Cloud Run persistence, and parameterized `PostgresAccountPersistenceAdapter` for Cloud SQL/PostgreSQL (`DATABASE_URL`).
- **Multi-Language UI Localization & Study Scaffolding (`src/i18n/`, `I18nContext.tsx`)**:
  - **Built-In & Extensible Locales**: Supports **English (`en`)**, **Russian (`ru`)**, and **Spanish (`es`)** out of the box via `SUPPORTED_UI_LOCALES`, typed `UiTranslationKey` dictionaries (`src/i18n/locales/en.ts`, `ru.ts`, `es.ts`), automatic `'en'` fallback in `translate()`, and runtime/compile-time extension via `registerLocaleDictionary()` (`EXTENSIBLE_FUTURE_LOCALES` includes `pt`, `fr`, `de`, `tr`). All `src/i18n/*` imports use explicit `.ts` extensions and `import type` for Node 22 ESM compatibility.
  - **Strict UI vs. English Practice Boundary**: UI chrome (`TopNav`, `SettingsModal`, `AccountSyncModal`, `SiteFooter`, `LegalDocsModal`, `DashboardView`, `GamesHubView`, `ProfileView`, `CatOutfitShopView`, `MysteryDropBanner`, `WordLookupPopover`, `LessonPlayer`, `WordDetectiveView`, `ErrorBoundary`, `CatLoadingStage`, `First60sExperience`, `QuickSessionModal`, `PlategaTariffsSection`, `SocialGrowthCard`, `ShareCatCardPanel`) localizes immediately on switch and updates `document.documentElement.lang`, while **target English lessons, exercise prompts, answer choices, tokens, vocabulary examples, and core English practice content remain strictly in English**.
  - **Study Scaffolding Modes & Persistence**: Settings exposes both **Interface Language** (`en` | `ru` | `es`) and **Study Scaffolding Mode** (`guided` | `light` | `english-only`). `UserProgress.uiLocale`, `scaffoldingMode`, and synchronized `showRussian` persist locally via `loadProgress()` (migrating legacy `showRussian: true` -> `'ru'`) and merge non-destructively across guest-to-account linking and cloud sync in `mergeUserProgress()`. When `english-only` is active, native bilingual translation aids inside `LessonPlayer`, `WordDetectiveView`, and `WordLookupPopover` are suppressed for full English immersion.
- **Meowland Archipelago & Lighthouse Port (`src/engine/meowlandArchipelagoEngine.ts`, `src/components/ArchipelagoVoyageModal.tsx`, `src/components/MeowlandMinimap.tsx`)**:
  - **Lighthouse Port & 4 CEFR Islands**: Connects mainland *Meowland* to `lantern-cove` (`A1–A2`), `compass-atoll` (`B1`), `mist-observatory` (`B2`), and `aurora-citadel` (`C1–C2`) via curved 3D boat voyages (`CatTownStage.tsx`) and an interactive expanded `MeowlandMinimap`. All islands remain open for free exploration alongside dynamic `getRecommendedIslandForProgress()` guidance.
  - **Strictly-English Island Challenges, Beacons & Sailor Milestones**: Each offshore island provides 3 strictly-English challenges with `1.0x`/`0.78x` TTS playback, capturing misses into `reviewQueue` (`enqueueStumbleItemInProgress`), illuminating 3D island Crystal Beacons (`completeIslandChallengeInProgress`), unlocking `sailor-scarf` / `sailor-hat` / `sailor-jacket`, syncing through `UserProgress.meowlandProgress.archipelago` (`mergeUserProgress` + `reconcileSyncedProgressWithServer`), and surfacing lit beacon progress on `ShareCatCardPanel`.

---

## 5. Verification Commands & Pre-Launch Checklist

### Automated Checks (Run Before Every Release)
```bash
npx tsc --noEmit
npx tsx --test src/audio/*.test.ts src/engine/*.test.ts src/three/*.test.ts src/data/*.test.ts
rm -rf dist && npm run build
npm run lint
```

### Pre-Launch Checklist
- [x] **TypeScript Strict Check**: `npx tsc --noEmit` passes with 0 errors.
- [x] **Automated Unit, Physics & Smoke Suite**: Full suite passing across `src/audio/`, `src/engine/`, `src/three/`, and `src/data/` (including lazy dataset deduplication, static import isolation checks, biome/pine-tree anchoring & collision checks, social interaction animation solver tests, neural TTS timeout recovery, transactional progress, rate limiter, and TRON verification tests).
- [x] **Production Bundle Cap**: `dist/` stays ~7.5 MB (< 250 MB Cloud Run limit), with `curriculum-*.js` isolated outside `index.html` preloads.
- [x] **Offline / Degraded Network Audio Resilience**: Multi-CDN mirror failover, worker/warmup timeout watchdogs, IndexedDB error recovery, and instant browser `speechSynthesis` fallback verified.
- [ ] **Target Classroom / Region CDN Check (Ops)**: If deploying to restricted school networks that block `cdn.jsdelivr.net`, `unpkg.com`, or HuggingFace ONNX endpoints, mirror `kokoro-js` and `Kokoro-82M-v1.0-ONNX` artifacts onto first-party static hosting or rely on the automatic browser voice fallback.
- [ ] **Real-Device Mobile Smoke Check**: Spot-check WebGL canvas framing, safe-area padding, drawer toggles, and iOS/Android audio unlock gesture on physical `375×812` / `390×844` devices prior to public announcement.
