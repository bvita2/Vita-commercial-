# Compliance Requirements (research notes, not legal advice)
Each item below needs confirmation by a Florida business attorney and/or CPA. Status: **⚠ needs professional review** unless noted.

## Business setup
- **Entity registration:** Florida Division of Corporations (Sunbiz). An LLC is typical. Get an EIN from the IRS. Register with the FL Department of Revenue.
- **Licensing:** Florida does not issue a state license for commercial cleaning (DBPR doesn't regulate it), but **local business tax receipts (BTRs)** are required by many counties and cities, including potentially Lake County and the city where the business is based. BTRs expire **September 30** each year (F.S. ch. 205).
- **Sales tax:** Sources say commercial (non-residential) cleaning may be taxable in Florida, while residential cleaning is not. ⚠ Confirm with a CPA whether our coordinated services are taxable, how to handle partner invoices (resale certificate), and how to register and collect.
- **Regulated trades (pest control, pool chemical work, electrical, roofing, etc.):** don't pursue these until the licensing is verified. The scoring engine disqualifies any opportunity with missing licenses.

## Workers' compensation (Chapter 440)
- Non-construction employers need coverage at **4 or more employees**, counting corporate officers and LLC members. Construction needs it at 1 or more.
- **Contractor/subcontractor liability:** under F.S. 440.10, when a contractor sublets contract work, the subcontractor's employees can be treated as the contractor's employees if the subcontractor lacks coverage. The FL Division of Workers' Compensation states that the contractor becomes responsible when a subcontractor's injured worker is uninsured. **Our control:** require each partner to provide a certificate of insurance plus carrier or producer confirmation (or a Proof of Coverage database screenshot), or documented eligibility for exemption. Then ask counsel whether Vita should carry its own policy (even a minimum or "if-any" policy) to protect against gaps.

## Independent contractor classification
- A signed contractor agreement **does not** make a worker an independent contractor. F.S. 440.02 has non-construction independent-contractor criteria. The IRS and DOL use their own tests.
- **Our design:** partners must be **established businesses**. They're registered, insured, serve other clients, supply their own equipment and direct their own crews' methods. The partner application captures these signals, and a `classification_review` verification must pass before a vendor can be qualified (database-enforced).
- Never contract directly with individual cleaners as "1099s" for core work without counsel.

## Government contracts
- **Federal small-business set-asides:** FAR 52.219-14 limits service contracts. The prime **can't pay more than 50%** of the amount paid by the government to subcontractors that aren't similarly situated. **A 100% pass-through model is incompatible with set-aside janitorial contracts.** The scoring engine disqualifies these (`subcontracting_limit`).
- **State and local:** each solicitation has its own rules. Many require approval of subcontractors, local business tax receipts, insurance at set limits, E-Verify affidavits (Florida requires E-Verify for public contractors and their subcontractors under F.S. 448.095, ⚠ confirm applicability) and public-entity-crime and drug-free-workplace forms.
- Never assume a contract can be assigned or subcontracted. Capture `subcontracting` and `assignment_restricted` for every opportunity.

## Marketing & outreach
- **CAN-SPAM:** truthful headers and subject lines, a valid **physical postal address**, a working opt-out honored within 10 business days, and identification as an ad where applicable. The system requires an address and an opt-out link before sending (`canSendOutreach`), and suppression is enforced in the database.
- **Calls and texts:** the Florida Telephone Solicitation Act and the federal TCPA carry significant liability. **Automated calls and texts are disabled** in the system pending legal review.
- Don't present AI-drafted messages as personally written by a human when that would mislead. Founder-reviewed drafts sent under the founder's name are fine.

## Insurance (obtain quotes — none purchased)
- Commercial general liability (customers commonly require $1M per occurrence / $2M aggregate).
- Contractor's or "janitorial" coverage that includes **third-party crime/fidelity (janitorial bond)**, since customers often require it.
- Hired and non-owned auto, and workers' compensation as applicable.
- Require partners to name Vita Commercial (and the customer, when required) as additional insured.

## Employer conflict
- Never use confidential information, systems, contacts or time from the founder's current employer. ⚠ Review the employment agreement for outside-business and non-solicit clauses.
