# Vita Commercial

The operating system for an AI-assisted commercial facility services company in Central Florida. It covers the public website, customer acquisition, opportunity discovery, service partner recruitment, pricing, and founder approvals.

> Status: **Phase 1 complete, plus the opportunity foundation and the pricing calculator.** See `PROGRESS.md`.

## Stack
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Zod · Vitest. The system is a modular monolith: one deployable app with the business logic kept in `src/lib/domain`.

## Quick start
```bash
npm install
cp .env.example .env.local        # fill in Supabase keys (see below)
npm run dev                       # http://localhost:3000
```
The public site runs without Supabase. The forms don't save until Supabase is configured, and they never pretend that a submission succeeded.

### Connect Supabase
1. Create a Supabase project (the free tier is fine to start).
2. Apply the migrations in `supabase/migrations/` in order, using `supabase db push` or the SQL editor.
3. Put the URL, anon key and service-role key in `.env.local`.
4. Create the founder user under Auth → Users, then run:
   ```sql
   insert into organizations (name, kind) values ('Vita Commercial','internal') returning id;
   insert into profiles (id, organization_id, role) values ('<auth-user-id>','<org-id>','founder');
   ```
5. Sign in at `/sign-in`. You'll be asked to enroll TOTP two-factor authentication before you can reach `/app`.
6. Schedule `select expire_overdue_opportunities();` hourly with Supabase Cron.

## Tests
```bash
npm test               # 47 unit tests: finance, scoring, dedupe, state machines, AI safety, outreach, validation
npm run test:db        # database integration tests on a throwaway local Postgres (RLS, approval gates, idempotency)
npm run build          # type-check + production build
```

## Layout
```
src/lib/domain/      pure, tested business logic (finance, scoring, dedupe, status, ai-safety, outreach, metrics, validation)
src/app/(site)/      public website
src/app/app/         founder command center (auth + MFA gated)
src/app/actions/     server actions (all inputs validated with Zod)
supabase/migrations/ schema, RLS policies, database-enforced approval gates
supabase/tests/      SQL integration tests
```

## Project documents
ARCHITECTURE · BUSINESS_PLAN · DEVELOPMENT_ROADMAP · DATA_SOURCES · COMPLIANCE_REQUIREMENTS · SECURITY · TESTING · PROGRESS · FOUNDER_ACTIONS
