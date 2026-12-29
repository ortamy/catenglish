# Catenglish: relational compatibility storage and Studio

## Current scope

Catenglish still uses its existing server-side password authentication and
HttpOnly sessions. Migration 002 moves the private persistence layout to rows:
accounts (profile + stable, DB-issued UUID), separate credentials, learning
progress per account, hashed sessions, referral/social/redemption ledger
entries, private admin role grants and aggregated daily product event counters.
The login/register/sync API and its compare-and-swap contract are unchanged.
Legacy JSON nulls, unknown fields and all six state collections round-trip.
The migration is transactional and keeps the original 001 table as a frozen
pre-migration backup; it verifies exact reconstruction before committing the
initial backfill. Reapplying 002 uses the current rows, not the frozen backup.
Do not reapply 001 alone after 002: it defines the previous RPC implementation.

The SQL fixture tests 001 -> 002, stale revision handling, migration replay,
private RLS/permissions, complete round-trip, admin expiry and role checks,
credential-change/deletion role revocation, bounded analytics/pagination
and invalid-event rejection. No production data was accessed or modified.

**Constraint:** This is a compatibility stage, not independent row-level
write traffic yet. Existing account code still reads/writes a complete snapshot,
limited to 16 MiB, with a global revision lock. Changed rows are only updated
when different, but the network and CPU cost of snapshot serialization and
conflict contention remain. Remove that transport in a later tested staged
migration to narrow account/session/ledger RPCs. Learning progress remains one
JSONB record per account, not normalized lesson/vocabulary/reward analytics.
There is no Supabase Auth cutover, email verification, password reset,
or recovery flow in this stage. Never silently replace existing credentials.

## API contract

The service key stays on the Express server, never the Vite/browser build.
All private tables and helper functions are inaccessible to anon,
authenticated and service_role; only the narrow public SECURITY DEFINER
functions are executable by service_role.

- `catenglish_account_store_read()` and
  `catenglish_account_store_write(p_expected_revision integer,p_payload jsonb)`:
  exact compatibility API. Only an explicit CAS miss returns false.
- `catenglish_record_product_event(p_name text)`: increments today's UTC
  allowlisted count; false for unrecognized events. There is no metadata,
  raw URL, user/session identifier, IP, text, email, or source stored. A
  failed transport has unknown commit outcome and must not be automatically
  replayed as if guaranteed uncommitted.
- `catenglish_studio_read(p_token_hash text,p_days integer default 30,
  p_limit integer default 50,p_offset integer default 0)`: only if the token
  SHA-256 matches a valid, non-expired server session linked to a private DB
  admin grant. Caller must hash the authenticated request token server-side,
  never accept a client-supplied hash. Unauthorized returns only
  `{"authorized":false}`. Successful result includes `totalUsers`,
  `registeredToday`, `activeToday`, `days` (1–90), `analyticsSince` (UTC day of
  first recorded event; null if none), `totalUserRows`, `users` (bounded
  1–100 rows) and zero-filled `daily` entries. Users expose only opaque
  DB UUID, nickname, linked timestamp, last-sync timestamp and completed
  record count. No email, password credentials, private note, reward or
  conversation content is returned.

### Measurement semantics

The UTC event rows are event counts, not distinct visitors or accounts,
and unauthenticated events may be inaccurate or duplicated. Do not
fabricate conversion rates or infer revenue from the legacy `purchase` event
(used for game items). `activeToday` is specifically **accounts last synced
today**, not DAU; some background actions can update last sync. Registration
counts are derived from currently retained account rows and will omit deleted
accounts; historical event counts before migration are unavailable. D1/D7
retention, unique guest visits, per-mode cohorts, financial metrics and
server-verified event attribution are not measured by this SQL stage.

## Setup and release gate

1. The owner deliberately approved a dedicated Catenglish fresh-start Supabase
   project. Existing accounts in that project must be preserved. This runtime
   cleanup does **not** delete any cloud service, reset data, change Supabase
   migrations, initialize users or migrate data between projects.
2. Use migrations 001–007 on the existing approved project; never replay 001
   alone over 002+. Verify private RLS, service-only RPCs and current data
   before any authorized release. Securely preserve legacy exports; a
   [separate offline verified import](../scripts/LEGACY_MIGRATION.md) remains
   available for approved future recovery into a pristine destination only.
3. Configure three server-side database settings:
   `CATENGLISH_SUPABASE_URL`, `CATENGLISH_SUPABASE_SERVICE_ROLE_KEY`,
   `CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF`. The last setting must be the
   explicitly approved project ref; its existing name is retained for
   deployment compatibility. It never triggers a reset, initial write or
   import. The runtime always uses Supabase and ignores obsolete driver/import
   settings. Startup reads and validates the snapshot before listening;
   missing/mismatched config or unavailable/invalid data fails closed. Valid
   empty initial stores are accepted only on the explicitly selected project.
   Existing stored accounts, sessions and progress remain unchanged by startup.
   File/memory test fixtures cannot be selected by runtime configuration.
4. No admin is created by migration or startup. After independently verifying
   the owner-controlled account and immutable database UUID, grant exactly that
   UUID using the privileged SQL template (never a client-supplied email/id):

   ```sql
   insert into catenglish_private.user_roles(account_id,role)
   values ('VERIFIED-DB-UUID-HERE'::uuid,'admin');
   ```

   No private data or secret may be put in GitHub, browser Vite variables,
   prompts, or logs. Admin revocation takes effect on the next Studio read.
5. Rehearse login, sync/reload, registration, guest/user isolation, logout,
   admin denial, failure recovery and real page rendering in isolated fixtures
   or approved staging. Never use live money for regression testing.
6. Roll back code against the same durable DB. Preserve/reconcile current
   state if a recovery is needed; do not restore the frozen 001 table or
   use an old ephemeral account store. No production change is automatic.

Verify locally:

```sh
node --test supabase/tests/account_store.test.mjs supabase/tests/relational_studio.test.mjs scripts/import-legacy-accounts.test.mjs
npm run build && node --test scripts/account-entry.test.mjs
```

The entry smoke runs the production server with a local synthetic imported
account and actual PGlite schema/RPC implementation. No external network or
credentials are used. It confirms missing/wrong/unavailable project config cannot begin listening,
accepts a deliberately selected valid empty target without creating an admin,
and verifies `/studio`, previous-password login, cross-account rejection,
progress sync/reload, ordinary-user admin denial, and session logout. It
is not a visual browser or live production test.

## Owner metrics (migration 005/006)
The owner cabinet has five sections: Overview, Payments, Users, Analytics, Settings.
- visit_started measures reported per-tab browser sessions; landing_viewed measures landing displays, not unique human visitors. No device ID, email, IP, cross-site tracker or raw metadata is stored. Counts before tracking started are unknown; no attribution or unique visitor rate is inferred.
- Funnel cards show raw first-party selections, account registrations, lesson completion events, checkout starts and provider confirmations. The cohort metric counts confirmed orders among checkouts created in the period, not a visitor-to-paid conversion rate.
- Gross confirmed RUB is the total for distinct orders with an independently verified CONFIRMED event, dated by first receipt, before commissions/refunds. Pending, canceled and ordinary in-game purchase events never count as paid. Partially refunded/chargeback states are visible; exact refund amounts and net proceeds cannot be derived from current provider schema. The journal shows at most 50 records and excludes payer emails, provider links and any secret.
- Admin RPC checks the legacy session and private immutable admin UUID. Older databases without the owner reporting RPC render “unavailable”, not zero money. Use migrations 005/006 only against the approved durable store with an appropriate backup; never enable Platega until merchant and real test verification. Owner credentials must be the verified owner-controlled CatEnglish account, not a generated shared password. Role is assigned using the UUID after successful verified sign-in; ordinary accounts cannot view any counts.
- Local QA: node --test supabase/tests/studio_business.test.mjs and node --test scripts/account-entry.test.mjs. The browser fixture optionally seeds a synthetic 149 RUB confirmation only in isolated PGlite; it never calls payment APIs. Do not inject these fixtures in production.
