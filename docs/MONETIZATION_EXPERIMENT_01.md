# Monetization experiment 01 — demonstrate learning value first

**Status:** design/measurement contract only; not running. No new runtime code, checkout, price, offer, tracking, dependency, customer account or database change. CatEnglish is a web-first learning experience, including a dedicated child path; this is not an App Store subscription launch.

## Evidence and decision

[Adapty, State of Paywalls 2026, placement and timing / testing](https://adapty.io/state-of-paywalls/report/) (accessed 2027-01-01): observations from over 78,000 paywalls and 30,000 App Store apps in Oct 2025–Sep 2026, across five regions and eight categories. Benchmarks are principally app-level medians; segments with fewer than 20 qualifying apps are omitted. Revenue is USD after refunds and before store fees. The design sample is observational, not proof of uplift.

In that dataset, onboarding placements sold subscriptions more frequently than later placements (median 0.85% vs 0.23% of views). Localization, trial and plan-length experiments increased lifetime value more frequently than cosmetic/copy tests; the report also links early trial cancellations and conversion. These are direction-setting observations, not CatEnglish conversion/revenue targets, causal claims or reasons to pressure learners. See [conversion analytics](https://adapty.io/docs/analytics-conversion) for the importance of cohort maturity.

**Hypothesis:** adults will better understand a learning offer after experiencing a tangible success (complete a real interaction and recall the English phrase) than before experiencing it. Prioritize when/what we offer over more decorative redesign. There is no established recurring CatEnglish subscription model or measured paywall funnel to optimize today.

## Step 0 — executable now, no payments

1. Use the existing first-learning-action completion path and existing storefront entry; inspect available learning outcomes in the actual app, not new promised premium features. The child flow is excluded completely, including unknown-age sessions.
2. Create two *nonfunctional* mock frames locally for a consented adult-only usability test: A shows an optional information panel before the first learning interaction, B shows the same optional panel after first real successful practice. Identical information and visual treatment, no displayed invented price or plan, no buy/trial/signup CTA. Example heading: “See practice options”. If an adult chooses to keep learning, the same free lesson remains available immediately.
3. At least five consented adults try both in counterbalanced order (A-first/B-first). Ask one question before revealing any offers: “What did you learn and what would you want to practice next?” Then ask which placement better explains options, whether continuing free is obvious and if any screen seems to charge/block progress. Record only aggregate observations, no names, age, recording or identifiers. If comprehension is poor or anybody thinks free learning is blocked, revise locally. This is qualitative evidence, not a conversion A/B result. This document does not authorize contacting or recruiting anyone.

## Step 1 — later, subject to explicit release approval

Prerequisites: payment merchant, legal terms and provider capability independently verified; existing free/child path preserved; actual optional adult offering approved and supportable; privacy/consent review; accurate provider ledger and test fixtures; documented approved data collection and sufficient eligible traffic. No work begins merely because this file is merged.

One variable: **placement**. A = information/offer during adult onboarding; B = after first successfully completed practice. Both are dismissible immediately; same copy, price/duration, product and currency, no automatic reopening. No child/teen/unknown-age offer, parent-gate changes, forced subscription, false countdown, default opt-in, rewards or discounts. Adult-only eligibility and voluntary opt-in are separate from learning choice.

Future experiment would randomize eligible adult participants once, use an owner-approved cohort mechanism (never a new persistent device identifier), preserve assignment on repeated views, exclude test/staff transactions and avoid comparing unmatched cohorts. Run one variant change at a time; hold price/package/localization constant (UI languages en/ru/es). Do not personalize based on age, vulnerability, location tracking, child behavior or private learning records.

If a real subscription becomes viable, test a clearly explained optional seven-day trial versus a transparent direct-paid option *later*, after establishing baseline; only compare identical approved duration/terms and payment instrument. A trial does not count as payment; trial benefits, renewal charge, timing and cancellation must be true and visible before consent. No trial now. Do not copy Adapty price points or add weekly plans merely because benchmarks report them.

## Measurement contract and actual data coverage

The current [Studio contract](CATENGLISH_DATABASE_STUDIO.md) and `src/engine/productAnalytics.ts` deliberately store allowlisted daily event counts, not people or longitudinal cohorts. `visit_started` is per-browser-tab, `landing_viewed` is displays. `/api/analytics/event` sends event name only. Existing owner metrics keep checkout/verified provider confirmation separate; legacy `purchase` is game items (not revenue); gross confirmed RUB is before refund/fees. Do not send additional events, store IDs, or combine current counters into these cohort ratios.

| Metric | Numerator / denominator | Status today |
|---|---|---|
| Eligible exposure | distinct consenting eligible adults with offer viewed once / distinct eligible assigned adults | unavailable |
| First learning success | assigned eligible adults completing one real learning interaction within first session / all eligible assigned adults | existing raw event counts only, rates unavailable |
| Offer → trial | distinct exposed adults with valid trial start / distinct exposed adults | no approved trial; N/A |
| Trial → first payment | paid once within trial end + 7d / trial starters with that complete follow-up window | N/A |
| Offer → paid (30d) | distinct exposed adults with verified first paid order within 30d / distinct exposed adults with 30d follow-up | no cohort instrumentation; N/A |
| Assigned → paid (30d, primary) | first verified paying adults within 30d / eligible adults assigned with mature follow-up | N/A; prevents conditioning solely on people who saw the offer |
| D7 learning retention | assigned adults returning for learning on day 7 (UTC day) / assigned adults with 7 full days of follow-up | unavailable; last sync is not activity |
| First renewal | subscriptions renewed when due / paid subscriptions with due date + reconciled window | N/A |
| Refund rate | distinct initially paid orders refunded or charged back in 30d / verified first payments with that 30d window | exact financial attribution not established |
| Net collected per assigned adult (90d) | provider-settled money minus reconciled refunds, chargebacks and fees, by currency / mature eligible adult assignments | exact net not available |

Only an approved future measurement pipeline with durable provider transaction deduplication, bounded aggregate output and cohort follow-up could produce these values. Keep zero (known observed zero), unavailable (no coverage), pending (immature cohort) and not applicable (no trial/subscription) distinct. Never interpret failed data loads as zero; do not compare cohorts with unequal observation windows or sum unrelated currencies.

For actual future rollout: record the start/end, eligible population, assigned/exposed counts, first-learning success and D7, dismissals, payment/renewal/refund counts, and mature-window availability. Inspect learning and complaint guardrails before revenue. Stop any child/unknown-age exposure, any blocked free path, consent issue, incorrect disclosure, duplicate charge or unsupported provider action immediately. No winning variant claimed from tiny samples: pre-register a meaningful minimum effect and sample requirement with statistical uncertainty before a live test; use 95% intervals and do not stop on early favorable numbers. Hold test duration fixed, await full 30-day cohorts and only treat 90-day net as mature when available. If traffic is insufficient, report inconclusive and continue qualitative learning work instead.

## Acceptance tests (synthetic, no live data)

For future fixture/owner review, use this checklist and exact expected outcomes; none are claims about CatEnglish users.

- A receives ten adult assignments, six distinct exposures, of which two mature verified adult first purchases occur. Eight adults completed first learning action, and count of offer views is nine due to repeats. After enough follow-up, expected: 60% exposure, 20% assigned→paid, 2/6 = 33.33% exposed→paid, 80% first-learning success; never divide by nine repeated views. If only six assignments are mature and both payments fall within that subset, primary mature denominator is six, not ten, and the full cohort is pending.
- B has no approved trial: trial metrics **N/A**, not 0%. Three verified trial starters in a later hypothetical enabled trial fixture, one converted and two not mature: denominator one only; show incomplete cohort, not 33.33% or a final winner.
- A verified checkout is pending or canceled: no paid numerator. Duplicate CONFIRMED event for one order: count exactly once. Existing game-item `purchase`: cannot count as paid. Refund/chargeback exists but amount unknown: gross can stay known, exact net unavailable. Distinct currencies stay separate.
- Missing daily counters, inaccessible Studio RPC, or an immature cohort: explicitly unavailable/pending. A verified mature denominator of zero: rate undefined, never 0/0 or 100%. Staff/fixture rows excluded.
- Child, teen, unknown age, opted-out adult, absent provider authorization, or dismissed offer: no upsell/trial/checkout call; existing free lesson path works including navigation/reload. Existing account and parent gate remain unchanged.
- Mobile 375×812 / 390×844, desktop, keyboard and EN/RU/ES: dismiss action obvious, never clipped; no ineligible view or invented trial/price. Existing source payment safeguards and no new network event names remain intact.

**Current next action:** approve local qualitative frames before spending development effort. At next decision, inspect actual data coverage and freeze offer/eligibility/measurement contract. Until then do not change live prices, payment configuration, child paths, payment APIs, database or telemetry. No Adapty SDK installation is required.
