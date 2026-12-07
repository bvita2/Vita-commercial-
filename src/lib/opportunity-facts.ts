import type { OpportunityFacts, Tri } from "@/lib/domain/scoring";

/** Shape of an `opportunities` row as returned by Supabase (subset used for scoring). */
export interface OpportunityRow {
  id: string;
  title: string;
  source: string;
  source_url: string;
  solicitation_number: string | null;
  issuing_organization: string;
  city: string | null;
  county: string | null;
  state: string;
  service_category: string | null;
  scope_summary: string | null;
  disclosed_value_cents: number | null;
  estimated_value_cents: number | null;
  submission_deadline: string | null;
  contract_duration_months: number | null;
  required_experience_years: number | null;
  insurance_requirements: string | null;
  licensing_requirements: string | null;
  bonding_required: Tri;
  mandatory_site_visit: Tri;
  site_visit_at: string | null;
  subcontracting: OpportunityFacts["subcontracting"];
  subcontracting_limit_pct: number | null;
  payment_terms_days: number | null;
  required_documents: string | null;
  procurement_contact: string | null;
  status: string;
  discovered_at: string;
  last_verified_at: string | null;
  is_demo: boolean;
}

/**
 * Converts a stored opportunity into scoring facts. Anything not yet known
 * stays unknown/null — the engine scores unknowns conservatively.
 */
export function factsFromRow(r: OpportunityRow): OpportunityFacts {
  return {
    county: r.county,
    city: r.city,
    state: r.state,
    serviceCategory: r.service_category,
    submissionDeadline: r.submission_deadline,
    subcontracting: r.subcontracting,
    subcontractingLimitPct: r.subcontracting_limit_pct === null ? null : Number(r.subcontracting_limit_pct) / 100,
    vendorSourcingAttempted: false, // Phase 3: from RFQ records
    qualifiedVendorCount: 0,
    requiredLicenses: [],
    heldLicenses: [],
    unmetMandatoryRequirements: [],
    insuranceSatisfiable: "unknown",
    bondingRequired: r.bonding_required === "yes",
    bondingAvailable: false,
    estimatedOperatingMargin: null, // Phase 3: from vendor quotes + finance engine
    requiredWorkingCapitalCents: null,
    paymentTermsDays: r.payment_terms_days,
    contractDurationMonths: r.contract_duration_months,
    complexity: null,
    competitiveRisk: null,
    requiredExperienceYears: r.required_experience_years,
  };
}
