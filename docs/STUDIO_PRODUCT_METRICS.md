# CatEnglish Studio: product decision cockpit
The owner-only Studio has an Overview hypothesis card and a Product tab. It uses the same authorized read-only response as Analytics and Payments; no new endpoint or third-party service is required. Migration 007 extends the anonymous event allowlist for the two practice counters; older installations remain readable.

## Validation targets, not achieved metrics
Use a first cohort of 100 target visitors to test:
- Activation ≥40%: first-time target visitors finishing a lesson in their first session / eligible first-time target visitors.
- D1 ≥25%: members of the same cohort who return on the following UTC calendar day / cohort members eligible for D1.
- D7 ≥10%: members returning on the seventh UTC calendar day / cohort members eligible for D7.

All actual percentages are **unavailable** with the current daily aggregate data. Do not divide event counts into a conversion rate, use last-sync as retention, or present these hypotheses as industry benchmarks. Only measure mature cohorts with a privacy-safe, reviewed, first-party and consent-aware mechanism; do not use child identity, fingerprints, IP addresses, names, words, or device identifiers for this reporting. If that collection is unavailable, retain the unknown display. No new person-level tracking is introduced here.

## Observed evidence
The Product tab shows recorded `first_lesson_started`, `first_lesson_completed`, `kids_adventure_started`, `kids_adventure_completed`, `kids_practice_started`, `kids_practice_completed`, `lesson_task_correct`, and `signup_after_success` counts from daily event aggregates, filtered to the selected period. A missing counter is represented as a dash, an explicitly returned zero as zero. First lesson completions may include a first child adventure, which has a different start event. Counts are not users, proficiency or conversion.

## Product priority checklist
P0 release preservation and first-session completion; P1 ten flagship 3D scenes, delayed recall, family experience and return habit; P2 adult/parent monetization and acquisition through original learning clips. This is a decision and validation checklist rather than a claim that features are shipped. The payment status reflects only the observed backend live-checkout flag; revenue stays in the confirmed provider journal.

Use a small targeted learning test, not a catalog expansion or a launch before verified legacy account export/import and authorization. No child storefront, pressure, gambling or paid gate.
