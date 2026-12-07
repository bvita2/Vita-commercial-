# Data Sources — Access & Permitted Automation
Researched 2026-12-06. Re-verify terms before automating any source. The rule: **no bypassing authentication, CAPTCHAs, rate limits, paywalls or terms of service.** If a source has no API, use a manual import, email-notification forwarding or an authorized document upload.

| Source | What it covers | Access | Automation plan |
|---|---|---|---|
| **SAM.gov** | Federal opportunities | Official Get Opportunities API (`api.sam.gov/opportunities/v2/search`). Free key under SAM.gov Account Details. Strict daily rate limits; non-federal personal keys get a small daily quota. | **Phase 2 integration.** Daily scheduled pull filtered by NAICS 561720 (janitorial) and FL place of performance. Respect the quota. Use only the official API, never undocumented internal endpoints. |
| **MyFloridaMarketPlace (VIP)** | State agency solicitations | Next Gen VIP at vendor.myfloridamarketplace.com. Searching doesn't require login. Registered vendors get email notices by commodity code. No public API identified. | **Email forwarding.** Register as a vendor, select janitorial commodity codes, and forward notices to an ingestion inbox. Manual import for the rest. |
| **Lake County BCC** | County solicitations | Posted on lakecountyfl.gov/procurement-services. Responses go through procurement.lakecountyfl.gov. Vendor accounts carry commodity codes. | Register and pick commodity codes for email notices. Manual import. Light polling of the public list page only if its terms allow, and slowly. |
| **Orange County** | County solicitations | Moved to OpenGov Procurement in Dec 2021. Free vendor registration. The legacy "OrangeBids" pages still list expiring contracts, which helps predict rebids. | OpenGov email notifications and manual import. Track the expiring-contracts list monthly for rebid timing. |
| **City of Clermont** | City solicitations | OpenGov portal `procurement.opengov.com/portal/clermontfl`. Questions go through the portal's Q&A. | OpenGov notifications and manual import. |
| **City of Orlando** | City solicitations | OpenGov since May 2023 (`portal/orlando`). Free. Small and Local Business Enterprise certification gives bid preferences. | OpenGov notifications and manual import. Consider SBE certification (see FOUNDER_ACTIONS). |
| **Other OpenGov portals** | GOAA (MCO airport), many FL municipalities | Free vendor accounts | Same pattern |
| **DemandStar** | Many FL local governments | Account-based. Has historically enforced its terms against automated access by competitors. | **Manual only** (free agency notifications where offered). No scraping. |
| **BidNet Direct** | Aggregator | Account/subscription | Manual review. Paid subscription only if ROI is shown. |
| **Commercial property directories / business directories** | Prospects | Varies; many prohibit scraping | Manual research from public company websites. Record `source_url` for every prospect. |
| **Customer-submitted requests** | Inbound | Our website form | Live (Phase 1) |

## Market notes from research
- Lake County's solicitation list is dominated by construction and engineering. Janitorial and facility bids appear less often and are often "on-call" or term contracts.
- Orange County's expiring-contracts page and Lake County's term-contracts page show **who currently holds contracts and when they expire**. That is the best early-warning signal for rebids.
- Municipal portals (Clermont, Orlando) post across all categories. Commercial cleaning appears periodically, so expect a low volume of directly relevant public bids. **Private commercial customers (property managers, HOAs, offices) are likely the faster path to the first contract.**
