# Development Roadmap & Backlog
Priorities set by the founder on 2026-12-06:

| Component | Priority | State |
|---|---|---|
| Professional public website | Immediate | ✅ Built (needs licensed photos, domain, deployment) |
| Customer acquisition CRM | Immediate | 🟡 Prospects, inbound requests, statuses done. Next: contacts UI, outreach drafts, follow-up queue |
| Opportunity discovery | Immediate | 🟡 Manual import, dedupe, scoring, deadlines, expiration done. Next: SAM.gov API, email-notice ingestion |
| Service partner recruitment | Immediate | 🟡 Public application and review queue done. Next: verification workflow UI, prospect-vendor sourcing list |
| Contract analysis | Immediate | 🔴 Next up: document upload, text extraction, cited requirement extraction, review queue (schema and verification logic already exist) |
| Pricing and profitability | Immediate | ✅ Calculator on a tested engine. Next: save scenarios per opportunity and feed margin/WC into scoring |
| Founder approval center | Immediate | ✅ Inbox, founder-only decisions, DB-enforced gates |
| Customer portal | After first customer | ⏸ |
| Service partner mobile portal | After first contract | ⏸ |
| Advanced AI workforce | After workflow validation | ⏸ (guardrails already built) |

## Next sprint (ordered)
1. **Contract analysis v1:** upload PDF/DOCX to a private bucket with SHA-256, extract page-wise text (Python worker: `pypdf`/`python-docx`), run an AI extraction behind `authorizeAgentAction`, run `verifyExtraction`, and add a review UI to confirm or edit requirements, then auto-fill opportunity facts.
2. **Save pricing to opportunities:** store a scenario per opportunity, then push `estimatedOperatingMargin` and `requiredWorkingCapitalCents` into scoring.
3. **SAM.gov ingestion:** a daily job (NAICS 561720, FL) with quota tracking, retry limits, `agent_runs` logging, and kill-switch checks.
4. **Notice-email ingestion:** a forwarding address that parses VIP and OpenGov notices into `new` opportunities with source links.
5. **CRM v2:** contacts per prospect, outreach drafts that go through the approval inbox, suppression list UI, and follow-up dates on the dashboard.
6. **Partner verification UI:** upload COI and W-9 (secure), record verifications, and add an insurance expiration watchlist.
7. **RFQ v1:** generate an RFQ from an opportunity, invite qualified partners, and enter quotes manually, then compare (Phase 3 core).

## Later phases (unchanged from spec)
Phase 4: proposals, contracts and communications. Phase 5: scheduling, QA, invoicing and reconciliation, then the portals. Phase 6: scheduled agents and briefings — only after the underlying workflows prove reliable.
