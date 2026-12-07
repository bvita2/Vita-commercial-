# Testing

## How to run
- `npm test` runs the Vitest unit tests (pure domain logic).
- `npm run test:db` creates a throwaway Postgres, applies the Supabase shim and migrations, and runs `supabase/tests/db_test.sql`.
- `npm run build` runs the type-check and production build. `npx eslint src tests` runs lint.

## Results (2026-12-06)
- Unit: **47/47 passing**
- Database: **12/12 groups passing**
- Build: passing. Lint: clean.
- Visual: home (desktop and mobile), partners and the pricing calculator rendered and reviewed in headless Chrome.

## Coverage against required scenarios
| Scenario | Where | Status |
|---|---|---|
| Duplicate opportunities | dedupe unit tests; DB unique `dedupe_key` | ✅ |
| Expired deadlines | scoring disqualifier; `isExpired`; DB `expire_overdue_opportunities()` | ✅ |
| Missing contract documents | requirement extraction flags `missing_citation` | ✅ (logic); upload flow is Phase 2 |
| Prohibited subcontracting / 50% limitation | scoring disqualifiers | ✅ |
| Unqualified vendors | `assertVendorTransition`; DB vendor trigger | ✅ |
| Expired insurance | unit + DB | ✅ |
| Negative margins | finance + scoring | ✅ |
| Insufficient working capital | cash-flow, `canFinanciallySupport`, scoring | ✅ |
| Late customer payments | scenario analysis | ✅ |
| Vendor cancellation | — | ⏳ Phase 5 (operations) |
| Customer complaints | — | ⏳ Phase 5 |
| Unauthorized access | DB: anon, customer and vendor isolation; role escalation; staff can't approve | ✅ |
| Failed integrations | — | ⏳ Phase 2 (SAM.gov client with retry limits) |
| AI hallucinations | `verifyExtraction` (quote must exist on the cited page) | ✅ |
| Prompt injection | `detectInjection`, `wrapUntrusted`, permission and approval gating | ✅ |
| Duplicate financial transactions | DB unique payment refs and idempotency keys | ✅ |
| Incorrect contract status changes | unit + DB state machine; approval-gated transitions | ✅ |
| Full workflow, discovery → renewal | — | ⏳ Grows each phase; currently covered through `submitted` |

## Not yet tested
- End-to-end auth and MFA against a live Supabase project (no project credentials yet).
- Form submission into a live database (the server actions are written and type-checked; their DB targets are tested via SQL).
- Browser E2E tests (Playwright) — planned once Supabase exists.
