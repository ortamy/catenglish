# Performance cleanup — release candidate

Baseline: `19cd70b`; identical package lock/dependencies and Vite production build with `--manifest`. The only deleted blob is an exact byte-for-byte duplicate root favicon (476,900 bytes, matching public/favicon.ico). Public copy, other artwork, 311 lessons, 3D models, data, and user-generated/media assets are preserved. Seven unreferenced-looking AI Studio media assets are retained because absence of static references does not establish nonuse or permission to remove them.

## Static request closure

Measured only unique JS files in the Vite manifest static-import closure of the entry plus selected route. Gzip is computed per file and summed. CSS excluded, cache/RTT not modeled, runtime nested lazy imports not included. No Lighthouse or production speed claims.

| Entry | Before raw / gzip | After raw / gzip | Gzip reduction |
| --- | ---: | ---: | ---: |
| Initial bootstrap | 4,764,901 / 1,347,442 B | 778,828 / 230,281 B | 83% |
| Studio | 4,802,496 / 1,359,054 B | 859,066 / 255,647 B | 81% |
| Owner QA | 4,778,093 / 1,352,481 B | 1,843,162 / 541,156 B | 60% |
| Public landing | 4,764,901 / 1,347,442 B | 3,858,258 / 1,112,371 B | 17% |

Payload now loads the selected app entrypoint rather than eagerly initializing the full learning UI for administrative routes. CatTown, dashboard, landing and games use the existing lazy-with-retry abstraction and existing Suspense boundaries, so the heavy Meowland renderer is deferred until selected. Explicitly retained large curriculum data chunk (loaded only when curriculum is requested); not rewritten. Vite still flags large shared chunks, and extra lazy transitions may add a request round trip. Total dist size remains near 26 MB because all playable assets and lessons remain shipped; this is a network startup improvement, not a disk-space redesign.

Environment inventory consolidated separately in ENVIRONMENT_VARIABLES.md; no changes to actual environment configuration, defaults, payment authority, or secrets.

## Browser readback

Chromium, cold context 1280×720, local static build, all external requests blocked, mocked guest authorization, inspected heading/readiness and no page errors. Raw unique requested JS bytes (including dynamic chunks actually requested during initial render):

- Studio: 18 requests / 4,802,496 B → 7 / 859,066 B (-82.1%).
- Denied owner QA: 18 / 4,778,093 B → 9 / 1,843,162 B (-61.4%).
- Guest landing: 18 / 4,767,601 B → 27 / 3,860,958 B (-19.0% bytes; more chunks, not a latency benchmark).

Full regression 673/673 passed, typecheck and production build passed. No production deployment or paid calls performed. Alternative storage-variable documentation is for this baseline and must be refreshed when the separate storage cleanup changes that contract.
