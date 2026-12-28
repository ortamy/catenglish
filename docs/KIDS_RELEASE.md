# CatEnglish Kids-first release candidate

## Scope
- Separate child interface for ages 6–11 (A1); new root guests begin on the public landing, then qualify by age, intended learner, goal and level without registration; enrolled children are routed here even on legacy mode links. Full curriculum remains available for established adult/teen users and through the grown-up route.
- 10 visual adventures × 3 vocabulary displays + 3 questions. Three compact games: matching a word to a 3D scene, selecting the missing first letter, and a three-scene chronological story. Completion earns one non-purchasable star per adventure; game replays do not affect monetary or legacy XP/coins. Progress is local first and union-merged in authenticated account snapshots.
- 30 pre-rendered WebP frames of the existing 3D scene graph, alongside live Three.js renderer. No scraped assets, new third-party runtime, subscription, or live payment integration.
- Parent controls use a simple friction gate; not a real parent authentication proof, age-verification or a financial authorization. Privacy and account access are parent-space actions; child route excludes shop, invite, external social links, open chat, mic, gambling-like and paid actions. Do not enable child-facing paid features without a separate server-authorized parent flow and a privacy review.

## Developer validation
```sh
npm run lint
node --import tsx --test src/audio/*.test.ts src/engine/*.test.ts src/three/*.test.ts src/data/*.test.ts
npm run build
```
Local Chrome smoke tests (requires free Python Playwright/Pillow, installed Chromium; the script mocks API responses and blocks external HTTPS):
```sh
npx vite --host 127.0.0.1 --port 5183
# another terminal
CHROMIUM_PATH=/path/to/chromium python scripts/test_kids_browser.py
# regenerate assets only when scene source changes:
CHROMIUM_PATH=/path/to/chromium python scripts/render_kids_frames.py
```
Validated: 375×812, 390×844, 1440×900; first lesson including incorrect answer/retry, refresh persistence, all three games, parent friction gate, legacy shop/multiplayer links while in child track, and WebGL-disabled scene fallback. Audio controls and existing synthesis path reused; actual listening quality and physical mobile GPU performance still require device validation.

## Rollout
- Combined release on account PR #2; no production DB/auth/payment migration or deployment. Keep prior account backup requirement.
- Before publishing, run tests against actual verified staging account and ensure 5-child supervised usability evaluation, at least four completing the first lesson unaided. Measure learning separately; stars are completion counts, not mastery.
- Only then expand the visual course (30–50 lessons); do not replace or delete the 311 existing lessons. The Platega candidate is present but stays disabled; migration 004 adds anonymous audience counters after the verified database migration.

## Integration with AI Studio main
The newer A1 simplified grammar engine from upstream main is retained and available as **Grammar lessons** inside the parent area. It renders the existing Watch/Pick/Build lesson player and canonical 3D stage inside a child-safe shell, without mounting adult commerce/navigation. Legacy lesson progress still writes to its canonical records. The ten vocabulary adventures remain the default experience.
