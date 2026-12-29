# CatEnglish: product learning loop and release choice

2026-12-29 product decision: focus on the best short, visual English learning loop; owner accepted starting fresh if preserving the current two test accounts is not practical. This does not authorize deleting any historical data. GitHub main is the source of truth. Keep AI Studio changes on their own branch or use a single writer while release work is in flight.

## Deployment paths

- Historical recovery remains an offline, independently verified import task. Do not point the running server at an alternate store or replay legacy data over an active database.
- Explicit fresh start: apply migrations 001–007 to the dedicated CatEnglish Supabase project, verify RLS and service-only RPCs, and configure server-side `CATENGLISH_SUPABASE_URL`, `CATENGLISH_SUPABASE_SERVICE_ROLE_KEY`, and `CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF` (exact dedicated project ref). Supabase is the sole runtime driver. The ref is retained as a project-identity guard, not a reset or import flag. Never paste credentials into prompts, GitHub, or VITE variables. This path checks the real snapshot and project origin without pretending that an import happened; it doesn't clear any store. On subsequent restarts the same durable database is retained. Confirm `authStorage=supabase`, register an owner account, verify its immutable account ID, and assign admin server-side. Do not grant roles by email alone. The GitHub deployment workflow remains gated; AI Studio publication must be an explicit owner-approved release, not an automatic push.
- Payments remain disabled until merchant approval, credentials, provider-tested webhook, durable storage and transactional DB readiness are verified. No charge to children; no claims of revenue from fixtures.

## Product milestones

| Priority | Work | Acceptance |
|---|---|---|
| P0 | Landing, audience qualification, first 3D mission | First-time guest sees landing, selects audience, can learn without sign-in. 10 existing child missions remain available; no text-heavy adult shell or checkout in child path. |
| P0 | Owner Studio product control | Anonymous start/completion events; correct distinction between event counts and unique users, real provider-confirmed payments, honest unavailable cohort metrics. |
| P1 | Child repeat practice | Adaptive review from completed missions, mixed scenes, prioritized session mistakes, replay; no duplicate XP/reward or new account data. Parent area reports encountered words, not assessed mastery. |
| P1 | Adult vocabulary practice | Existing SRS remains the source of truth. Correct-answer feedback stays on the answered card even after it leaves today's due queue. |
| P2 | Commercial route | Theme-based paid access is a future validation experiment; existing paywall is not silently changed into a new entitlement. Parent/adult-only purchases after provider approval. |
| P2 | Acquisition | Original short demonstrations (IN/ON/UNDER, EAT/SLEEP/JUMP, café/travel), each with landing UTM link. No external publishing or paid ads by this change. |

Targets to validate with first 100 relevant visitors, not market averages: at least 40% first-lesson completion, 25% D1, 10% D7. Report cohorts only when a reliable permission-appropriate method exists; aggregate event counters cannot establish retention. Track comprehension on fresh contexts before adding more content. No manipulative streak penalties, child purchase pressure, or gambling as motivation.

Sources: [Duolingo path](https://blog.duolingo.com/new-duolingo-home-screen-design/), [Studycat](https://studycat.com/products/english/), [Lingokids parent area](https://lingokids.com/why-lingokids/parents-area/), [Khan Academy Kids](https://go.learn.khanacademy.org/khanacademy/blog), [Babbel](https://www.babbel.com/how-babbel-works), [Busuu review](https://help.busuu.com/hc/en-us/articles/16911730266513-What-is-Vocabulary-Review), [Memrise](https://www.memrise.com/en/learn-english), [Drops](https://languagedrops.com/welcome).
