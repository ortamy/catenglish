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

1. The owner's dedicated free CatEnglish project `mluwgjadsvbzxtwoisia`
   was provisioned separately from MONO. The previous portfolio project was
   removed by explicit owner choice. Do not use or change MONO. Keep production
   file storage unchanged until account preservation is proven.
2. Before any Cloud Run storage switch, obtain a consistent, encrypted,
   server-only export of current state (existing file/other driver) and
   confirm preservation of accounts, sessions, progress and reward claims.
   Plan a write-quiesced cutover and a reversible restore. Do not initialize
   an empty store in place of existing accounts or publish any backup/keys.
3. The dedicated target was initialized with 001 and 002, and verified empty
   at revision 0. See [legacy import runbook](../scripts/LEGACY_MIGRATION.md).
   Import the complete trusted snapshot only with the reviewed CLI: exact
   destination, nonempty source, verified SHA-256 and independent account count,
   pristine target CAS, exact readback and no automatic uncertain-write replay.
   The 002 RPC supports this directly; do not reapply 001 to a live database.
   Verify row counts and revision under a secure admin connection. Preserve
   the encrypted source export until the validated rollback plan permits removal.
4. No admin is created by migration. Have the owner create/sign into a
   controlled account, verify account ownership separately (legacy email
   claims alone are unverified), identify its immutable DB-issued UUID in
   the dedicated DB, then grant exactly that verified UUID through a
   privileged SQL operator. Do not grant by a self-claimed email/nickname,
   a browser-provided playerId, or an HTTP parameter. Template (replace the
   parameter only after verification; no secrets in the repo):

   ```sql
   insert into catenglish_private.user_roles(account_id,role)
   values ('VERIFIED-DB-UUID-HERE'::uuid,'admin');
   ```

   Revoke with a privileged delete for that exact UUID. Role deletion
   takes effect immediately on the next Studio read; account deletion and
   any change to credentials/linked identity also revoke its grant.
5. Keep the existing Cloud Run config until staging proves backup/import,
   concurrent registration/sync, guest/user isolation, reused sessions,
   normal/expired/ordinary-user/admin access, logout, progress preservation,
   real page rendering and temporary DB failure recovery. Apply the
   dedicated URL and service key only in server secret settings. Production or
   Cloud Run with explicit `AUTH_STORAGE_DRIVER=supabase` must also set
   `CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF=mluwgjadsvbzxtwoisia` and
   `CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS` to the independently verified
   positive imported account count. At startup the app checks the configured
   URL matches the project ref, reads the snapshot without writing, and aborts
   if the store is unavailable, revision is zero or account count is below
   that floor. This supplements (does not prove) exact migration readback.
   If legitimate future account deletions lower the count, revise the floor
   only after verification of account deletion and preservation; never guess.
6. Roll back application code against the **current** DB snapshot API
   (it remains compatible). Do not restore the frozen 001 row or replay 001
   over live data; for a required provider rollback, pause writes, securely
   export current row-backed state and verify reconciliation before changing
   storage. Do not activate live payments during verification.

Verify locally:

```sh
node --test supabase/tests/account_store.test.mjs supabase/tests/relational_studio.test.mjs scripts/import-legacy-accounts.test.mjs
npm run build && node --test scripts/account-entry.test.mjs
```

The entry smoke runs the production server with a local synthetic imported
account and actual PGlite schema/RPC implementation. No external network or
credentials are used. It confirms an empty target cannot begin listening,
and verifies `/studio`, previous-password login, cross-account rejection,
progress sync/reload, ordinary-user admin denial, and session logout. It
is not a visual browser or live production test.

## Owner metrics (migration 005/006)
The owner cabinet has five sections: Overview, Payments, Users, Analytics, Settings.
- visit_started measures reported per-tab browser sessions; landing_viewed measures landing displays, not unique human visitors. No device ID, email, IP, cross-site tracker or raw metadata is stored. Counts before tracking started are unknown; no attribution or unique visitor rate is inferred.
- Funnel cards show raw first-party selections, account registrations, lesson completion events, checkout starts and provider confirmations. The cohort metric counts confirmed orders among checkouts created in the period, not a visitor-to-paid conversion rate.
- Gross confirmed RUB is the total for distinct orders with an independently verified CONFIRMED event, dated by first receipt, before commissions/refunds. Pending, canceled and ordinary in-game purchase events never count as paid. Partially refunded/chargeback states are visible; exact refund amounts and net proceeds cannot be derived from current provider schema. The journal shows at most 50 records and excludes payer emails, provider links and any secret.
- Admin RPC checks the legacy session and private immutable admin UUID. Older databases without the owner reporting RPC render “unavailable”, not zero money. Use migration 005/006 only after preserving the legacy store; never enable Platega until merchant and real test verification. Owner credentials must be the verified owner-controlled CatEnglish account, not a generated shared password. Role is assigned using the UUID after successful verified sign-in; ordinary accounts cannot view any counts.
- Local QA: node --test supabase/tests/studio_business.test.mjs and node --test scripts/account-entry.test.mjs. The browser fixture optionally seeds a synthetic 149 RUB confirmation only in isolated PGlite; it never calls payment APIs. Do not inject these fixtures in production.
