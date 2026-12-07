# Security

| Requirement | Implementation | Status |
|---|---|---|
| Role-based access control | `app_role` (founder/admin/staff/customer/vendor) and RLS policies on every table | ✅ tested |
| Organization isolation | `my_org()` policies. Customers and vendors see only their own organization's records | ✅ tested |
| Secure authentication | Supabase Auth with email/password. Invite-only accounts | ✅ built (needs live Supabase to verify end to end) |
| MFA for admins | Founder and admin must reach AAL2 (TOTP) before `/app` loads (`requireStaff`) | ✅ built (needs live verification) |
| Encrypted communications | HTTPS (hosting) and TLS to Supabase | Provider default |
| Secure document storage | Private Storage buckets, staff-only policies, MIME and size limits | ✅ migration (Supabase-only) |
| Audit logging | `audit_log` append-only (trigger), written by `write_audit()` | ✅ tested |
| Secret management | Environment variables only. Service role is server-only (`server-only`, runtime guard). `.env*` gitignored | ✅ |
| Backups / recovery | Supabase daily backups (Pro). Point-in-time recovery optional | ⚠ needs the Pro plan |
| Rate limiting | Public forms 5/hour/IP, sign-in 10/15 min/IP (in-memory, per instance) | ✅ (move to a shared store before scaling out) |
| Input validation | Zod on every server action. DB check constraints | ✅ tested |
| Bot protection | Honeypot field. Add Cloudflare Turnstile if spam appears | ✅ basic |
| File upload validation | Bucket MIME/size limits. SHA-256 dedupe column | Partial (upload UI in Phase 2) |
| Data retention | Proposal requests and applications: review yearly, delete declined after 24 months (policy proposal) | ⚠ founder decision |
| Restricted financial permissions | Payments, contracts and bids gated by founder approvals in the DB | ✅ tested |
| Emergency stop | `automation_settings.kill_switch_engaged` (default ON) and a one-click stop in the command center header | ✅ |
| Prompt injection | `wrapUntrusted`, `detectInjection` and a permissioned `authorizeAgentAction`. Gated actions are impossible without DB approval anyway | ✅ unit-tested |

## Notes
- The service role key bypasses RLS. It's used only in `actions/public.ts` (validated inserts) and future system jobs. Never import `lib/supabase/server#createServiceClient` into client components.
- `transition_opportunity()` is `security invoker`, so RLS and staff checks still apply.
- Report suspected compromise by engaging the kill switch, rotating Supabase keys, then reviewing `audit_log` and `agent_runs`.
