/**
 * State machines. Invalid status changes throw. Binding steps require a
 * founder approval id — mirrored by database triggers.
 */

export const OPPORTUNITY_STATUSES = [
  "new",
  "under_review",
  "qualified",
  "rfq_out",
  "pricing",
  "proposal_draft",
  "awaiting_approval",
  "submitted",
  "awarded",
  "contracted",
  "lost",
  "no_bid",
  "expired",
  "cancelled",
  "withdrawn",
] as const;
export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];

const TERMINAL: OpportunityStatus[] = ["lost", "no_bid", "expired", "cancelled", "withdrawn", "contracted"];

const OPP_TRANSITIONS: Record<OpportunityStatus, OpportunityStatus[]> = {
  new: ["under_review", "no_bid", "expired", "cancelled"],
  under_review: ["qualified", "no_bid", "expired", "cancelled"],
  qualified: ["rfq_out", "no_bid", "expired", "cancelled"],
  rfq_out: ["pricing", "no_bid", "expired", "cancelled"],
  pricing: ["proposal_draft", "rfq_out", "no_bid", "expired", "cancelled"],
  proposal_draft: ["awaiting_approval", "pricing", "no_bid", "expired", "cancelled"],
  awaiting_approval: ["submitted", "proposal_draft", "no_bid", "expired", "cancelled"],
  submitted: ["awarded", "lost", "withdrawn", "cancelled"],
  awarded: ["contracted", "withdrawn", "cancelled"],
  contracted: [],
  lost: [],
  no_bid: [],
  expired: [],
  cancelled: [],
  withdrawn: [],
};

/** Transitions that represent binding commitments and need founder approval. */
export const APPROVAL_GATED: Partial<Record<OpportunityStatus, string>> = {
  submitted: "submit_binding_bid",
  contracted: "accept_contract_award",
  withdrawn: "withdraw_bid",
};

export class TransitionError extends Error {}

export function assertOpportunityTransition(
  from: OpportunityStatus,
  to: OpportunityStatus,
  ctx: { approvedActionType?: string | null } = {},
): void {
  if (!OPP_TRANSITIONS[from]?.includes(to)) {
    throw new TransitionError(`Invalid opportunity status change: ${from} → ${to}`);
  }
  const gate = APPROVAL_GATED[to];
  if (gate && ctx.approvedActionType !== gate) {
    throw new TransitionError(`Status ${to} requires an approved "${gate}" founder approval`);
  }
}

export function isTerminal(s: OpportunityStatus) {
  return TERMINAL.includes(s);
}

/* ---------------- Vendors ---------------- */

export const VENDOR_STATUSES = [
  "prospect",
  "contacted",
  "application_received",
  "under_review",
  "documents_required",
  "qualified",
  "active",
  "suspended",
  "rejected",
] as const;
export type VendorStatus = (typeof VENDOR_STATUSES)[number];

const VENDOR_TRANSITIONS: Record<VendorStatus, VendorStatus[]> = {
  prospect: ["contacted", "application_received", "rejected"],
  contacted: ["application_received", "rejected"],
  application_received: ["under_review", "rejected"],
  under_review: ["documents_required", "qualified", "rejected"],
  documents_required: ["under_review", "rejected"],
  qualified: ["active", "suspended", "rejected"],
  active: ["suspended"],
  suspended: ["under_review", "rejected"],
  rejected: [],
};

export interface VendorCompliance {
  insuranceVerified: boolean;
  insuranceExpiresOn: string | null; // ISO date
  businessRegistrationVerified: boolean;
  classificationReviewPassed: boolean; // independent-business review (not just a signed contract)
  referencesChecked: boolean;
}

export function vendorComplianceGaps(c: VendorCompliance, today: string): string[] {
  const gaps: string[] = [];
  if (!c.businessRegistrationVerified) gaps.push("Business registration not verified (Sunbiz)");
  if (!c.insuranceVerified) gaps.push("Insurance certificate not verified with carrier/agent");
  if (!c.insuranceExpiresOn) gaps.push("Insurance expiration date missing");
  else if (c.insuranceExpiresOn < today) gaps.push(`Insurance expired ${c.insuranceExpiresOn}`);
  if (!c.classificationReviewPassed) gaps.push("Independent-business classification review not completed");
  if (!c.referencesChecked) gaps.push("References not checked");
  return gaps;
}

export function assertVendorTransition(from: VendorStatus, to: VendorStatus, c: VendorCompliance, today: string) {
  if (!VENDOR_TRANSITIONS[from]?.includes(to)) {
    throw new TransitionError(`Invalid vendor status change: ${from} → ${to}`);
  }
  if (to === "qualified" || to === "active") {
    const gaps = vendorComplianceGaps(c, today);
    if (gaps.length) throw new TransitionError(`Cannot mark vendor ${to}: ${gaps.join("; ")}`);
  }
}
