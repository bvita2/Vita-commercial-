# Architecture

## Principles
- **Modular monolith.** One Next.js app and one Postgres database. No microservices until load requires them.
- **Deterministic core, AI at the edges.** Money, scoring, deduplication and status rules are pure TypeScript with tests (`src/lib/domain`). AI agents may draft, extract and explain. They never compute money and never take binding actions.
- **The database enforces safety.** The rules that matter most are Postgres triggers and RLS policies, not just UI checks: the approval gates, the vendor verification requirement, outreach suppression, payment idempotency and the append-only audit log. A bug in the app or a compromised agent still can't skip them.
- **Truthful data.** Disclosed and estimated values are stored in separate columns. Every opportunity keeps its `source_url`. Each table has an `is_demo` flag, and production views exclude demo rows.

## Components
```
Browser ──► Next.js (Vercel or similar)
             ├─ (site)/          public pages, SEO, JSON-LD, sitemap
             ├─ actions/public   Zod validation → rate limit → service-role insert
             ├─ middleware       Supabase session refresh, /app gate
             ├─ app/(gated)/     command center (staff only, founder/admin need MFA/AAL2)
             └─ lib/domain/      finance · scoring · dedupe · status · ai-safety · outreach · metrics
                    │
                    ▼
           Supabase: Postgres (RLS on every table) · Auth (email + TOTP) · Storage (private buckets) · Cron
                    ▲
Workers (Phase 2+): Python/TS jobs for SAM.gov ingestion, document parsing, AI extraction.
           They run as service jobs that write drafts only, check automation_settings first, and log to agent_runs.
```

## Data model (summary)
| Area | Tables |
|---|---|
| Identity | organizations (internal/customer/vendor), profiles (role) |
| Intake | proposal_requests, vendor_applications |
| CRM | prospects, contacts, communications, suppression_list |
| Opportunities | opportunities, opportunity_documents, opportunity_requirements (with page/section citation and verification state), opportunity_scores, opportunity_status_history |
| Partners | vendors, vendor_verifications |
| Money | contracts, invoices, payments_received, vendor_payments |
| Control | approvals, automation_settings (kill switch, limits), agent_runs, audit_log |

## Enforced invariants (database)
1. An opportunity can move to `submitted`, `contracted` or `withdrawn` only if an approved founder approval exists for that exact opportunity and action.
2. Status changes must follow the state machine. Every change is written to history and the audit log.
3. Only the `founder` role can approve or reject. A decision can't be changed once made.
4. A vendor can become `qualified` or `active` only when it has passed person-verified checks for business registration, insurance, classification review and references, and its general liability coverage is current.
5. An outbound communication can be marked `sent` only with an approved approval, and never to a suppressed email or domain.
6. Contracts can't become `active` without an approved `sign_agreement` approval. Vendor payments can't become `approved` or `paid` without `initiate_payment`.
7. Duplicate payments are blocked by unique `(invoice_id, external_ref)` and `idempotency_key`.
8. `audit_log` is append-only.
9. Automation defaults to stopped, with integrations set to `read_only`.

## Opportunity flow
`new → under_review → qualified → rfq_out → pricing → proposal_draft → awaiting_approval → [founder approval] → submitted → awarded → [founder approval] → contracted`. At any point before submission an opportunity can exit to `no_bid`, `expired` or `cancelled`. Expiration is detected by `expire_overdue_opportunities()`.

## AI workforce design (Phase 2 and 6)
Each agent has an `AgentPolicy`: allowed actions, a daily cost limit and a retry limit. Every action goes through `authorizeAgentAction()`, which checks the kill switch, permissions, retries, the agent's spend limit, the global spend limit and founder approval for gated actions. External text is wrapped with `wrapUntrusted()` and scanned with `detectInjection()`. Extracted requirements pass through `verifyExtraction()`: if a cited quote isn't actually found on the cited page, the requirement is flagged for human review. Agents communicate through structured tables, not chat memory.

## Recurring cost estimate (verify before purchasing)
| Item | Est. monthly | Notes |
|---|---|---|
| Supabase | $0 free → ~$25 Pro | Free projects pause when inactive and have limited backups. Move to Pro before real customer data. |
| Hosting (Vercel) | $0 → ~$20 Pro | Hobby is for non-commercial use. Plan on Pro for a business site. |
| Domain | ~$1–2 | ~$12–20/yr |
| Business email | ~$6–8 | Google Workspace or Microsoft 365 |
| AI APIs | $0 now, capped | Default global limit is $5/day, and the kill switch is engaged |
| SAM.gov / OpenGov / county portals | $0 | Free registration |
| **Software total** | **~$7–60/mo** | |
