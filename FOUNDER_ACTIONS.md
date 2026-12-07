# Founder Actions
Things only you can do. Nothing here has been purchased, registered or submitted by the system.

## Decisions needed now
- [ ] **Approve the startup budget allocation** (BUSINESS_PLAN.md). The key decision is how much cash to hold as the working-capital reserve.
- [ ] **Partner payment terms policy:** pursue "paid when paid" or net-45 with partners (it greatly reduces the cash you must front) or net-15 (easier recruiting).
- [ ] **Prime contractor vs. disclosed coordinator** as the default model for private customers.
- [ ] **Hosting:** Supabase + Vercel (recommended, ~$0 now, ~$45/mo at production tier) or an alternative.
- [ ] **Photography:** license or shoot photos for 6 slots (`src/lib/photos.ts`). Unsplash/Pexels licenses allow commercial use. Avoid images implying they show our crews or clients.
- [ ] **Data retention policy** (proposed: delete declined requests and applications after 24 months).

## Business registration & legal
- [ ] Form a Florida LLC on Sunbiz. Get an EIN. Open a business bank account.
- [ ] Local business tax receipt(s) for your business location (Lake County / city). Renews every Sept 30.
- [ ] FL Department of Revenue registration. Ask a CPA about sales tax on commercial cleaning and resale certificates for partner invoices.
- [ ] Insurance quotes: GL ($1M/$2M), janitorial/third-party crime bond, hired and non-owned auto, workers' comp guidance.
- [ ] Attorney review: customer service agreement, subcontractor agreement (independent business, insurance, indemnity, non-solicit, payment terms), and website privacy/terms (currently labeled DRAFT).
- [ ] Review your current employment agreement for outside-business and conflict clauses. Never use employer information or time.
- [ ] Get a physical mailing address (required in every marketing email).

## Procurement registration (free)
- [ ] SAM.gov entity registration (UEI) plus a **public API key** (Account Details) → give it to the system as `SAM_GOV_API_KEY`.
- [ ] MyFloridaMarketPlace VIP vendor registration. Select janitorial commodity codes.
- [ ] Lake County vendor account (commodity codes).
- [ ] OpenGov vendor account. Follow City of Clermont, City of Orlando, Orange County and GOAA.
- [ ] Later: City of Orlando Small/Local Business certification (bid preferences); state certifications if eligible.

## Getting the software live
- [ ] Create the Supabase project. Apply the migrations. Create your user and founder profile (README).
- [ ] Set environment variables on the host. Point the domain. Deploy (needs your approval).
- [ ] Enroll TOTP MFA on first sign-in.
- [ ] Enter **available working capital** in Settings so scoring and pricing can block unaffordable contracts.

## Customer acquisition (start this week)
- [ ] Add your first 25 prospects in Sales Pipeline: property management companies, HOA management firms and office/medical parks.
- [ ] Identify 10 local cleaning companies to recruit. Send them to `/partners`.
