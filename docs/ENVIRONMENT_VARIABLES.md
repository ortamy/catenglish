# Catenglish environment contract (names only)

This is a configuration inventory, not a list of all secrets to populate. AI Studio may request every variable found in source or `.env.example`, including mutually exclusive storage drivers and disabled features. Do not fabricate key values, switch storage drivers, expose privileged keys in frontend variables, or change payment flags solely to dismiss the prompts.

| Group | Environment names | Required when |
| --- | --- | --- |
| Current Supabase account storage | `AUTH_STORAGE_DRIVER`, `CATENGLISH_SUPABASE_URL`, `CATENGLISH_SUPABASE_SERVICE_ROLE_KEY` | Dedicated Supabase driver. Service role key server-only, project ref must match the intended database. |
| Verified legacy import gate | `CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF`, `CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS` | Only the independently verified legacy-import path. Do not invent count or reuse another project. |
| Deliberate fresh-start alternative | `CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF` | Only an explicitly authorized fresh start with the exact dedicated project ref. Alternative to verified legacy import gate, not an additional requirement. |
| Gemini | `GEMINI_API_KEY` | AI-powered features only, server-side. Not needed for deterministic lessons/local games. |
| Live Platega | `PLATEGA_MERCHANT_ID`, `PLATEGA_SECRET`, `PLATEGA_MERCHANT_APPROVED`, `PLATEGA_LIVE_ENABLED` | Only when approved merchant credentials, durable payment RPC/migration and a verified rollout are ready. Both approval and live flags are gated. No fake credential or test transaction. |
| Pre-moderation label | `VITE_PLATEGA_MODERATION_CODE`, `PLATEGA_MODERATION_CODE` | Optional public moderation label; existing fallback covers pre-moderation. Not a secret/key. |
| Alternative Firestore (legacy/optional) | `AUTH_FIRESTORE_PROJECT_ID`, `AUTH_FIRESTORE_COLLECTION`, `FIRESTORE_PROJECT_ID`, `GOOGLE_CLOUD_PROJECT`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `GOOGLE_APPLICATION_CREDENTIALS`, `FIRESTORE_EMULATOR_HOST` | Only Firestore driver / auto selection; unused by explicit Supabase driver. Service-account JSON/credential file server-only; emulator only for local/staging. |
| Alternative PostgreSQL | `DATABASE_URL` | Only explicit PostgreSQL driver; unused by Supabase. Server-only. |
| TRON staging | `TRON_STAGING_REDEMPTION_ENABLED`, `TRONGRID_API_KEY` | Non-production isolated staging only; production code denies regardless of flag. Key must remain private. |
| Optional feature switches | `VITE_MEOWLAND_PASS_CARD`, `MEOWLAND_PASS_CARD`, `VITE_MEOWBOUND_ENABLED`, `MEOWBOUND_ENABLED` | Optional; pass card defaults on; Meowbound defaults off. No credentials. `VITE_*` values are public. |
| Platform/build metadata | `APP_URL`, `PORT`, `NODE_ENV`, `SERVE_DIST`, `DISABLE_HMR`, `APP_COMMIT_SHA`, `VITE_APP_COMMIT`, `APP_BRANCH`, `VITE_APP_BRANCH`, `GITHUB_SHA`, `GITHUB_REF_NAME`, `COMMIT_SHA`, `SOURCE_VERSION`, `K_SERVICE`, `K_REVISION` | Hosting or optional metadata with existing defaults. Don't paste secrets into build metadata. |
| Test-only scripts | `CATENGLISH_TEST_BUSINESS_SAMPLE`, `CATENGLISH_TEST_EMPTY_STORE` | Test fixtures only; never production. |
| Obsolete prompt candidate | `PLATEGA_WEBHOOK_SECRET` | Not read by this source revision. Webhook processing instead independently fetches provider truth and reconciles idempotently. Do not invent this key. |

For an existing explicit Supabase fresh-start deployment, the migration project/count and alternative Firestore/Postgres fields are not required. The actual active configuration must be verified in the provider UI or health response rather than inferred from this inventory. Do not overwrite existing secret values. See `PLATEGA_ROLLOUT.md` for payment gates and the dedicated Supabase import/fresh-start documentation for verification.
