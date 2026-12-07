/**
 * Configurable bid/no-bid engine. Hard disqualifiers ALWAYS override the
 * numerical score. Every factor returns human-readable reasoning.
 */

export type Tri = "yes" | "no" | "unknown";
export type Level = "low" | "medium" | "high";
export type SubcontractingPolicy = "permitted" | "permitted_with_approval" | "limited" | "prohibited" | "unknown";

export interface OpportunityFacts {
  county: string | null;
  city: string | null;
  state: string | null;
  serviceCategory: string | null;
  submissionDeadline: string | null; // ISO datetime
  subcontracting: SubcontractingPolicy;
  /** Max share of the work that may be subcontracted (0-1), when "limited". */
  subcontractingLimitPct: number | null;
  vendorSourcingAttempted: boolean;
  qualifiedVendorCount: number;
  requiredLicenses: string[];
  heldLicenses: string[];
  unmetMandatoryRequirements: string[];
  insuranceSatisfiable: Tri;
  bondingRequired: boolean;
  bondingAvailable: boolean;
  estimatedOperatingMargin: number | null;
  requiredWorkingCapitalCents: number | null;
  paymentTermsDays: number | null;
  contractDurationMonths: number | null;
  complexity: Level | null;
  competitiveRisk: Level | null;
  requiredExperienceYears: number | null;
}

export interface ScoringConfig {
  version: string;
  targetCounties: string[];
  targetCities: string[];
  activeCategories: string[];
  expansionCategories: string[];
  /** Share of contract value we expect to subcontract under our model (0-1). */
  plannedSubcontractPct: number;
  availableWorkingCapitalCents: number;
  companyExperienceYears: number;
  minDaysBeforeDeadline: number;
  targetOperatingMargin: number;
  weights: Record<FactorKey, number>;
}

export type FactorKey =
  | "geographic_fit"
  | "category_fit"
  | "vendor_availability"
  | "qualifications"
  | "profitability"
  | "working_capital"
  | "payment_terms"
  | "contract_duration"
  | "complexity"
  | "competitive_risk"
  | "subcontracting"
  | "deadline"
  | "insurance_bonding";

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  version: "2026-12-v1",
  targetCounties: ["lake", "orange"],
  targetCities: ["clermont", "groveland", "winter garden", "orlando", "minneola", "mascotte", "ocoee", "windermere"],
  activeCategories: ["commercial_cleaning"],
  expansionCategories: ["pressure_washing", "window_cleaning", "parking_lot_sweeping"],
  plannedSubcontractPct: 1,
  availableWorkingCapitalCents: 300_000,
  companyExperienceYears: 0,
  minDaysBeforeDeadline: 7,
  targetOperatingMargin: 0.15,
  weights: {
    geographic_fit: 10,
    category_fit: 10,
    vendor_availability: 10,
    qualifications: 10,
    profitability: 12,
    working_capital: 10,
    payment_terms: 6,
    contract_duration: 5,
    complexity: 5,
    competitive_risk: 4,
    subcontracting: 8,
    deadline: 5,
    insurance_bonding: 5,
  },
};

export interface FactorResult {
  key: FactorKey;
  value: number; // 0..1
  weight: number;
  points: number;
  reason: string;
  unknown: boolean;
}

export interface Disqualifier {
  code: string;
  reason: string;
}

export type Band = "strong" | "investigate" | "conditional" | "low" | "disqualified";

export interface ScoreResult {
  configVersion: string;
  score: number; // 0..100 (computed even when disqualified, for transparency)
  band: Band;
  recommendation: "bid" | "investigate" | "no_bid";
  factors: FactorResult[];
  disqualifiers: Disqualifier[];
  unknowns: FactorKey[];
}

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase().replace(/\s+county$/, "");

function daysUntil(deadline: string, now: Date): number {
  return (new Date(deadline).getTime() - now.getTime()) / 86_400_000;
}

function levelValue(l: Level | null, low = 1, med = 0.6, high = 0.2) {
  if (l === null) return null;
  return l === "low" ? low : l === "medium" ? med : high;
}

export function scoreOpportunity(
  f: OpportunityFacts,
  config: ScoringConfig = DEFAULT_SCORING_CONFIG,
  now: Date = new Date(),
): ScoreResult {
  const factors: FactorResult[] = [];
  const disq: Disqualifier[] = [];
  const add = (key: FactorKey, value: number | null, reason: string) => {
    const unknown = value === null;
    const v = unknown ? 0.5 : Math.max(0, Math.min(1, value));
    const weight = config.weights[key] ?? 0;
    factors.push({ key, value: v, weight, points: v * weight, reason: unknown ? `${reason} (unknown — verify)` : reason, unknown });
  };

  // Geography
  const county = norm(f.county);
  const city = norm(f.city);
  if (!county && !city) add("geographic_fit", null, "Location not captured");
  else if (config.targetCities.includes(city)) add("geographic_fit", 1, `${f.city} is a target city`);
  else if (config.targetCounties.includes(county)) add("geographic_fit", 0.85, `${f.county} County is a target county`);
  else if (norm(f.state) === "fl" || norm(f.state) === "florida") add("geographic_fit", 0.3, "In Florida but outside the initial market");
  else add("geographic_fit", 0, "Outside service market");

  // Category
  const cat = f.serviceCategory;
  if (!cat) add("category_fit", null, "Service category not determined");
  else if (config.activeCategories.includes(cat)) add("category_fit", 1, `${cat} is an active launch category`);
  else if (config.expansionCategories.includes(cat)) add("category_fit", 0.4, `${cat} is a planned expansion category`);
  else add("category_fit", 0, `${cat} is not a category we currently pursue`);

  // Vendors
  if (!f.vendorSourcingAttempted) add("vendor_availability", 0.3, "Service partners not yet sourced for this scope");
  else if (f.qualifiedVendorCount >= 3) add("vendor_availability", 1, `${f.qualifiedVendorCount} qualified partners available`);
  else if (f.qualifiedVendorCount >= 1) add("vendor_availability", 0.6, `Only ${f.qualifiedVendorCount} qualified partner(s) — thin coverage`);
  else {
    add("vendor_availability", 0, "No qualified service partner available");
    disq.push({ code: "no_vendor", reason: "No qualified service provider available after sourcing." });
  }

  // Qualifications & licenses
  const held = new Set(f.heldLicenses.map((l) => l.toLowerCase()));
  const missing = f.requiredLicenses.filter((l) => !held.has(l.toLowerCase()));
  if (missing.length) disq.push({ code: "missing_license", reason: `Missing required license(s): ${missing.join(", ")}` });
  if (f.unmetMandatoryRequirements.length) {
    disq.push({ code: "unmet_mandatory", reason: `Cannot meet mandatory requirement(s): ${f.unmetMandatoryRequirements.join("; ")}` });
  }
  if (missing.length || f.unmetMandatoryRequirements.length) add("qualifications", 0, "Mandatory qualifications not met");
  else if (f.requiredExperienceYears === null) add("qualifications", null, "Experience requirement not extracted");
  else if (f.requiredExperienceYears <= config.companyExperienceYears) add("qualifications", 1, "Experience requirement met");
  else
    add(
      "qualifications",
      0.35,
      `Requires ${f.requiredExperienceYears} yrs experience; company has ${config.companyExperienceYears} — may rely on partner experience if solicitation allows`,
    );

  // Profitability
  const m = f.estimatedOperatingMargin;
  if (m === null) add("profitability", null, "No vendor pricing yet — profitability not calculated");
  else if (m < 0) {
    add("profitability", 0, `Negative estimated margin (${(m * 100).toFixed(1)}%)`);
    disq.push({ code: "negative_margin", reason: "Estimated operating margin is negative." });
  } else add("profitability", Math.min(1, m / (config.targetOperatingMargin * 1.5)), `Estimated operating margin ${(m * 100).toFixed(1)}% vs target ${(config.targetOperatingMargin * 100).toFixed(0)}%`);

  // Working capital
  const wc = f.requiredWorkingCapitalCents;
  if (wc === null) add("working_capital", null, "Cash-flow exposure not yet modeled");
  else if (wc > config.availableWorkingCapitalCents) {
    add("working_capital", 0, "Required working capital exceeds available cash");
    disq.push({ code: "working_capital", reason: "Unacceptable financial exposure: required working capital exceeds available cash." });
  } else add("working_capital", 1 - wc / Math.max(1, config.availableWorkingCapitalCents) * 0.8, "Exposure within available working capital");

  // Payment terms
  const p = f.paymentTermsDays;
  if (p === null) add("payment_terms", null, "Payment terms not stated");
  else add("payment_terms", p <= 15 ? 1 : p <= 30 ? 0.8 : p <= 45 ? 0.5 : p <= 60 ? 0.3 : 0.1, `Customer pays net ${p}`);

  // Duration
  const d = f.contractDurationMonths;
  if (d === null) add("contract_duration", null, "Contract duration not stated");
  else add("contract_duration", d >= 12 ? 1 : d >= 6 ? 0.7 : d >= 3 ? 0.4 : 0.2, `${d}-month term`);

  add("complexity", levelValue(f.complexity), f.complexity ? `${f.complexity} operational complexity` : "Complexity not assessed");
  add("competitive_risk", levelValue(f.competitiveRisk, 1, 0.6, 0.3), f.competitiveRisk ? `${f.competitiveRisk} competitive risk` : "Competition not assessed");

  // Subcontracting — core to our model
  switch (f.subcontracting) {
    case "prohibited":
      add("subcontracting", 0, "Subcontracting prohibited");
      disq.push({ code: "subcontracting_prohibited", reason: "Solicitation prohibits subcontracting, which our operating model requires." });
      break;
    case "limited": {
      const lim = f.subcontractingLimitPct;
      if (lim === null) add("subcontracting", null, "Subcontracting limited but limit not extracted");
      else if (lim < config.plannedSubcontractPct) {
        add("subcontracting", 0, `Only ${(lim * 100).toFixed(0)}% may be subcontracted; model requires ${(config.plannedSubcontractPct * 100).toFixed(0)}%`);
        disq.push({ code: "subcontracting_limit", reason: `Limitation on subcontracting (${(lim * 100).toFixed(0)}%) is below our planned pass-through.` });
      } else add("subcontracting", 0.8, "Subcontracting limit compatible with model");
      break;
    }
    case "permitted":
      add("subcontracting", 1, "Subcontracting permitted");
      break;
    case "permitted_with_approval":
      add("subcontracting", 0.7, "Subcontracting permitted with owner approval — approval required before award");
      break;
    default:
      add("subcontracting", null, "Subcontracting terms not yet verified");
  }

  // Deadline
  if (!f.submissionDeadline) add("deadline", null, "No submission deadline captured");
  else {
    const days = daysUntil(f.submissionDeadline, now);
    if (days <= 0) {
      add("deadline", 0, "Submission deadline has passed");
      disq.push({ code: "deadline_passed", reason: "Submission deadline has expired." });
    } else if (days < config.minDaysBeforeDeadline) add("deadline", 0.2, `Only ${Math.floor(days)} day(s) to deadline`);
    else add("deadline", days >= 14 ? 1 : 0.6, `${Math.floor(days)} days to deadline`);
  }

  // Insurance & bonding
  if (f.insuranceSatisfiable === "no") {
    disq.push({ code: "insurance", reason: "Insurance requirements cannot be satisfied." });
  }
  if (f.bondingRequired && !f.bondingAvailable) {
    disq.push({ code: "bonding", reason: "Bonding required and not available." });
  }
  if (f.insuranceSatisfiable === "no" || (f.bondingRequired && !f.bondingAvailable)) add("insurance_bonding", 0, "Insurance/bonding cannot be met");
  else if (f.insuranceSatisfiable === "unknown") add("insurance_bonding", null, "Insurance requirements not yet compared to our coverage");
  else add("insurance_bonding", f.bondingRequired ? 0.7 : 1, f.bondingRequired ? "Insurance OK; bond required" : "Insurance requirements satisfiable");

  const totalWeight = factors.reduce((s, x) => s + x.weight, 0) || 1;
  const score = Math.round((factors.reduce((s, x) => s + x.points, 0) / totalWeight) * 100);

  let band: Band;
  if (disq.length) band = "disqualified";
  else if (score >= 90) band = "strong";
  else if (score >= 75) band = "investigate";
  else if (score >= 60) band = "conditional";
  else band = "low";

  return {
    configVersion: config.version,
    score,
    band,
    recommendation: band === "disqualified" || band === "low" ? "no_bid" : band === "strong" ? "bid" : "investigate",
    factors,
    disqualifiers: disq,
    unknowns: factors.filter((x) => x.unknown).map((x) => x.key),
  };
}

export const BAND_LABEL: Record<Band, string> = {
  strong: "Strong candidate",
  investigate: "Worth investigating",
  conditional: "Conditional opportunity",
  low: "Low priority",
  disqualified: "Disqualified",
};
