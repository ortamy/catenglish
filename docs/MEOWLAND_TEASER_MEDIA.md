# Meowland launcher gameplay teasers

The right-hand launcher preview uses four prerecorded, silent, native HTML video clips instead of mounting a second 3D world. The rest of the game directory, its progress badge, entry buttons and authored world are unchanged.

## Provenance and limits

Captured locally from Catenglish main `9bf8e86` through the actual guest → Games → Meowland UI. A fresh synthetic guest entered the authored world, navigated Fountain Plaza with keyboard controls, took the game's real ferry to Lantern Cove, used the existing district navigation to visit Lantern Village (`-215.00,4.53,235.00`), and answered the actual English challenge. Only transient HUD chrome was hidden during the three world captures. The quiz includes its genuine UI interaction. No new 3D rig, simulated game scene, third-party artwork, music, narration or user data was added.

The local software renderer captured the actual game frames at a limited frame rate. The clips use selected consecutive game frames compressed in time to 12–15 fps for short previews. This is not a 60 fps cinematic render. The unused black backing area in the browser screencast was cropped to its real 400×250 game render. All four clips have WebM (VP9) and fast-start MP4 (H.264) variants, WebP posters, and **no audio streams**. The complete media set is under 1 MiB, and only one visible clip is requested at a time.

| Clip | Source action | Duration |
|---|---|---|
| city | Fountain Plaza keyboard traversal | 2.87 s |
| sail | Existing ferry voyage | 2.53 s |
| island | Lantern Village exploration | 2.60 s |
| quest | Actual English quiz answer and feedback | 1.92 s |

## Playback

`GAME_TEASERS` is an opt-in, locale-labelled media registry. Only Meowland is registered. Other modes retain their existing imagery. `GameTeaserCarousel` loads an active video after viewport intersection, pauses it when offscreen or document-hidden, and advances on an actual clip-ended event. No countdown loop, external resource or gameplay mount. The controls permit pause/resume and manual previous/next; reduced-motion mode displays only posters. Browser autoplay rejection keeps the poster and exposes manual play. Media failures fall back to the poster, then the existing thumbnail/placeholder if needed.

Local verification: `node --import tsx --test src/engine/gameTeasers.test.ts`, `npm run lint`, `npm run build`, and `scripts/test_game_teaser_browser.py` against an isolated local build. The browser test uses synthetic guest state and blocks external requests.
