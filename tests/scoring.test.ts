import { describe, expect, it } from "vitest";
import { scoreOpportunity, type OpportunityFacts } from "@/lib/domain/scoring";

const now = new Date("2027-01-10T12:00:00Z");
const strong: OpportunityFacts = {
  county: "Lake",
  city: "Clermont",
  state: "FL",
  serviceCategory: "commercial_cleaning",
  submissionDeadline: "2027-02-15T19:00:00Z",
  subcontracting: "permitted",
  subcontractingLimitPct: null,
  vendorSourcingAttempted: true,
  qualifiedVendorCount: 3,
  requiredLicenses: [],
  heldLicenses: [],
  unmetMandatoryRequirements: [],
  insuranceSatisfiable: "yes",
  bondingRequired: false,
  bondingAvailable: false,
  estimatedOperatingMargin: 0.25,
  requiredWorkingCapitalCents: 50_000,
  paymentTermsDays: 30,
  contractDurationMonths: 12,
  complexity: "low",
  competitiveRisk: "low",
  requiredExperienceYears: 0,
};

describe("scoreOpportunity", () => {
  it("rates a well-fitting opportunity as a strong candidate with reasoning", () => {
    const r = scoreOpportunity(strong, undefined, now);
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.band).toBe("strong");
    expect(r.factors.every((f) => f.reason.length > 0)).toBe(true);
    expect(r.disqualifiers).toHaveLength(0);
  });

  const cases: [string, Partial<OpportunityFacts>, string][] = [
    ["prohibited subcontracting", { subcontracting: "prohibited" }, "subcontracting_prohibited"],
    ["federal 50% limitation", { subcontracting: "limited", subcontractingLimitPct: 0.5 }, "subcontracting_limit"],
    ["expired deadline", { submissionDeadline: "2027-01-01T00:00:00Z" }, "deadline_passed"],
    ["missing license", { requiredLicenses: ["Pest control"] }, "missing_license"],
    ["insurance", { insuranceSatisfiable: "no" }, "insurance"],
    ["bonding", { bondingRequired: true, bondingAvailable: false }, "bonding"],
    ["no vendor", { qualifiedVendorCount: 0 }, "no_vendor"],
    ["negative margin", { estimatedOperatingMargin: -0.02 }, "negative_margin"],
    ["working capital", { requiredWorkingCapitalCents: 10_000_000 }, "working_capital"],
    ["mandatory requirement", { unmetMandatoryRequirements: ["5 years as prime contractor"] }, "unmet_mandatory"],
  ];
  it.each(cases)("hard-disqualifies on %s even with a high score", (_n, patch, code) => {
    const r = scoreOpportunity({ ...strong, ...patch }, undefined, now);
    expect(r.band).toBe("disqualified");
    expect(r.recommendation).toBe("no_bid");
    expect(r.disqualifiers.map((d) => d.code)).toContain(code);
  });

  it("treats missing information as unknown, not as good", () => {
    const r = scoreOpportunity(
      { ...strong, subcontracting: "unknown", estimatedOperatingMargin: null, paymentTermsDays: null, requiredWorkingCapitalCents: null },
      undefined,
      now,
    );
    expect(r.unknowns).toEqual(expect.arrayContaining(["subcontracting", "profitability", "payment_terms", "working_capital"]));
    expect(r.score).toBeLessThan(90);
  });

  it("does not disqualify for lack of vendors before sourcing is attempted", () => {
    const r = scoreOpportunity({ ...strong, vendorSourcingAttempted: false, qualifiedVendorCount: 0 }, undefined, now);
    expect(r.disqualifiers.find((d) => d.code === "no_vendor")).toBeUndefined();
  });
});
