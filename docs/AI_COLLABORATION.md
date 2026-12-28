# CatEnglish shared work contract: Dot + Google AI Studio / Helium

**Owner priority:** qualify first-time visitors before study, route by learner/age/goal/level, retain existing curriculum, protect child path and accounts. Keep main as the shared source of truth.

## Split work to reduce duplicated inference
- Dot: account migration, Studio roles/analytics, payments (remain off), CI, code review, Git merging and release guard.
- AI Studio / Helium: teaching content, canonical Three.js scenes, mobile layout and concise visual UX for one scoped branch at a time. Avoid server/payment/SQL/auth changes unless coordinated explicitly.
- Before editing: pull the current main; choose a narrow feature branch, record commit, acceptance criteria and affected files. Never overwrite unrelated branch changes. Avoid reworking work already delivered. Run source tests and build. Ask the other worker for review of the actual diff, not a rewrite.
- Publish updates through a pull request with tests green. Main pushes verify only. Neither worker may change production auth/storage, live payment flags or run Cloud Run release until the legacy account export/import is verified and owner authorizes it.
- No API keys, personal learner data, passwords or tokens in prompts, Git, screenshots or issue descriptions; no paid model invocation or services without permission.

## First independent task for Helium
**Title:** QA and simplify the qualified paths. Start from the merged CatEnglish main.
- Check first entry on mobile 375×812 and desktop: landing → audience selection → correct interface; returning learners are not asked again.
- Inspect ages 6–11, 12–17, 18+, parent, teacher, goals and level. Confirm child choices cannot reach paid/social UI; do not alter auth or payment infrastructure.
- Review the existing 10 visual adventures and the optional A1 grammar route. Fix only clear scene, instruction or spacing issues, avoid new dashboard sections and heavy assets.
- Return branch/diff, screenshots, test output, and 3 specific remaining improvements. Do not deploy, or duplicate the audience engine, Studio or payment work.

The connected Vercel project still produces PR previews. Automatic deployments from main are disabled in vercel.json during the account-preservation window, alongside the Cloud Run manual migration gate. Restore only when the target environment and account migration have been verified.
