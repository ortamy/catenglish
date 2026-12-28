# CatEnglish — Platega checkout rollout
## Tariffs (RUB, one-time coin packs)
| Pack | RUB | Coins |
|---|---:|---:|
| Mini Coin Pouch | 149 | 100 |
| Starter Coin Pouch | 290 | 250 |
| Scholar Wardrobe Pass | 790 | 800 |
| Meowland Collector Pack | 1,990 | 2,400 |
| Academy Supporter Pack | 4,990 | 6,500 |

149 RUB is a pricing hypothesis. Confirm the merchant's minimum and enabled payment methods first. No changes to existing packages or guest lessons.

## Acceptance
- Signed-in account, server-selected tariff and payer email, unique request/order IDs.
- Hosted checkout via official v2 transaction endpoint. No card information or secrets in frontend.
- Verify provider transaction over authenticated GET; validate ID, order, amount, currency.
- Atomic paid coin credit and storage revision; duplicate notifications do not credit twice.
- Unknown create response is quarantined; no blind re-POST. Pending orders can reconcile on authenticated polling or callback.
- Refund/dispute/chargeback statuses recorded; no automatic debit or refund initiation. Manual reconciliation is required. Existing earned-coin system still uses plausibility checks rather than a complete authoritative spending ledger.
- Disable new checkout without disabling reconciliation for existing orders.

## Before production (not performed)
1. Back up the existing file-backed accounts and progress and verify the restored account counts and hashes. Never switch auth to an empty database.
2. Apply migrations 001–003 to a non-production environment; confirm service role isolation and exact existing balances. Apply to production only after backup/restore is verified and rollout approved.
3. Confirm Platega merchant approval, 149 RUB minimum, allowed methods, secret and merchant ID in server secret storage, HTTPS callback URL `https://cat-english.ai.studio/api/platega/webhook`. Do not send credentials in chat, logs, or build.
4. Merchant sandbox/test-mode configuration if available; otherwise user authorizes a controlled actual payment. Verify create → hosted checkout → provider confirmation → durable order → account balance → duplicate webhook. Until then keep `PLATEGA_LIVE_ENABLED=false` and `PLATEGA_MERCHANT_APPROVED=false`.
5. Verify production UI as guest and returning user, legal documents and support, and mobile checkout return. Enable real creation only after successful tests and approval. For temporary suspension, set LIVE_ENABLED=false while retaining merchant config for pending orders.
6. For unknown POST outcome, locate provider transaction using order payload in merchant dashboard, confirm exact amount/account, and reconcile via authenticated callback. Do not create a replacement until provider status is known. Refunds/chargebacks require manual review of transaction/refund records.

Reference: https://docs.platega.com/ and merchant integration instruction supplied by owner.
