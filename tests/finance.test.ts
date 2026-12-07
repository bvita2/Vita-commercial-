import { describe, expect, it } from "vitest";
import {
  addMonths,
  canFinanciallySupport,
  computeCashFlow,
  computeEconomics,
  maxAffordableVendorQuote,
  runScenarios,
  type EconomicsInput,
} from "@/lib/domain/finance";
import { formatUSD } from "@/lib/domain/money";

const zeroOpex: Omit<EconomicsInput, "customerMonthlyCents" | "vendorMonthlyCents"> = {
  insuranceAllocationMonthlyCents: 0,
  adminMonthlyCents: 0,
  siteInspectionMonthlyCents: 0,
  paymentProcessingRate: 0,
  paymentProcessingFixedCents: 0,
  contingencyRate: 0,
};

describe("computeEconomics", () => {
  it("matches the founder's worked example ($5,000 / $3,500 / $300)", () => {
    const r = computeEconomics({ ...zeroOpex, customerMonthlyCents: 500_000, vendorMonthlyCents: 350_000, adminMonthlyCents: 30_000 });
    expect(r.grossProfitCents).toBe(150_000);
    expect(r.grossMargin).toBeCloseTo(0.3, 10);
    expect(r.operatingExpensesCents).toBe(30_000);
    expect(r.operatingProfitCents).toBe(120_000);
    expect(formatUSD(r.operatingProfitCents)).toBe("$1,200.00");
  });

  it("includes processing fees and contingency", () => {
    const r = computeEconomics({
      ...zeroOpex,
      customerMonthlyCents: 500_000,
      vendorMonthlyCents: 350_000,
      paymentProcessingRate: 0.03,
      paymentProcessingFixedCents: 30,
      contingencyRate: 0.05,
    });
    expect(r.paymentProcessingCents).toBe(15_030);
    expect(r.contingencyReserveCents).toBe(17_500);
    expect(r.operatingProfitCents).toBe(150_000 - 15_030 - 17_500);
  });

  it("flags negative margins", () => {
    const r = computeEconomics({ ...zeroOpex, customerMonthlyCents: 300_000, vendorMonthlyCents: 310_000 });
    expect(r.isNegativeMargin).toBe(true);
    expect(r.grossProfitCents).toBe(-10_000);
  });

  it("break-even price yields non-negative profit and one cent less does not", () => {
    const base = { ...zeroOpex, vendorMonthlyCents: 350_000, adminMonthlyCents: 30_000, paymentProcessingRate: 0.029, paymentProcessingFixedCents: 30, contingencyRate: 0.05 };
    const be = computeEconomics({ ...base, customerMonthlyCents: 1 }).breakEvenCustomerMonthlyCents;
    expect(computeEconomics({ ...base, customerMonthlyCents: be }).operatingProfitCents).toBeGreaterThanOrEqual(0);
    expect(computeEconomics({ ...base, customerMonthlyCents: be - 2 }).operatingProfitCents).toBeLessThan(0);
  });

  it("rejects floats and invalid rates", () => {
    expect(() => computeEconomics({ ...zeroOpex, customerMonthlyCents: 10.5, vendorMonthlyCents: 0 })).toThrow();
    expect(() => computeEconomics({ ...zeroOpex, customerMonthlyCents: 1, vendorMonthlyCents: 0, contingencyRate: 1.2 })).toThrow();
  });
});

describe("maxAffordableVendorQuote", () => {
  it("returns the highest vendor price that still hits target margin", () => {
    const input = { ...zeroOpex, customerMonthlyCents: 500_000, adminMonthlyCents: 30_000, contingencyRate: 0.05 };
    const max = maxAffordableVendorQuote(input, 0.15);
    const at = computeEconomics({ ...input, vendorMonthlyCents: max });
    const over = computeEconomics({ ...input, vendorMonthlyCents: max + 1 });
    expect(at.operatingProfitCents).toBeGreaterThanOrEqual(75_000);
    expect(over.operatingProfitCents).toBeLessThan(75_000);
  });
  it("returns 0 when nothing works", () => {
    expect(maxAffordableVendorQuote({ ...zeroOpex, customerMonthlyCents: 10_000, adminMonthlyCents: 20_000 }, 0.1)).toBe(0);
  });
});

describe("computeCashFlow", () => {
  const econ: EconomicsInput = { ...zeroOpex, customerMonthlyCents: 500_000, vendorMonthlyCents: 350_000, adminMonthlyCents: 30_000 };

  it("models fronting vendor payments when customer pays slower", () => {
    const r = computeCashFlow({ economics: econ, startDate: "2027-01-01", termMonths: 3, customerPaymentDays: 45, vendorPaymentDays: 15, oneTimeStartupCents: 50_000, availableWorkingCapitalCents: 1_000_000 });
    // Startup 500 + admin 300 (Jan 31) + vendor 3,500 (Feb 15) + admin 300 (Feb 28)
    // + vendor 3,500 (Mar 15) all land before the first customer payment on Mar 17.
    expect(r.requiredWorkingCapitalCents).toBe(50_000 + 30_000 + 350_000 + 30_000 + 350_000);
    expect(r.lowestBalanceDate).toBe("2027-03-15");
    expect(r.endingCumulativeCents).toBe(-50_000 + 3 * 120_000);
    expect(r.exceedsAvailableWorkingCapital).toBe(false);
    expect(r.recoveryDate).not.toBeNull();
  });

  it("flags insufficient working capital", () => {
    const r = computeCashFlow({ economics: econ, startDate: "2027-01-01", termMonths: 12, customerPaymentDays: 60, vendorPaymentDays: 0, oneTimeStartupCents: 0, availableWorkingCapitalCents: 200_000 });
    expect(r.exceedsAvailableWorkingCapital).toBe(true);
  });

  it("late customer payments increase exposure (scenario analysis)", () => {
    const results = runScenarios({ economics: econ, startDate: "2027-01-01", termMonths: 6, customerPaymentDays: 30, vendorPaymentDays: 15, oneTimeStartupCents: 0, availableWorkingCapitalCents: 500_000 });
    const by = Object.fromEntries(results.map((r) => [r.name, r]));
    expect(by.worst.cashFlow.requiredWorkingCapitalCents).toBeGreaterThan(by.expected.cashFlow.requiredWorkingCapitalCents);
    expect(by.expected.cashFlow.requiredWorkingCapitalCents).toBeGreaterThanOrEqual(by.best.cashFlow.requiredWorkingCapitalCents);
    expect(by.best.economics.operatingProfitCents).toBeGreaterThan(by.worst.economics.operatingProfitCents);
  });

  it("canFinanciallySupport blocks contracts we cannot fund", () => {
    const results = runScenarios({ economics: econ, startDate: "2027-01-01", termMonths: 12, customerPaymentDays: 45, vendorPaymentDays: 7, oneTimeStartupCents: 0, availableWorkingCapitalCents: 300_000 });
    const verdict = canFinanciallySupport(results);
    expect(verdict.ok).toBe(false);
    expect(verdict.reasons[0]).toMatch(/working capital/);
  });

  it("addMonths clamps month ends", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
  });

  it("rejects invalid terms", () => {
    expect(() => computeCashFlow({ economics: econ, startDate: "2027-02-30", termMonths: 3, customerPaymentDays: 30, vendorPaymentDays: 15, oneTimeStartupCents: 0, availableWorkingCapitalCents: 0 })).toThrow();
    expect(() => computeCashFlow({ economics: econ, startDate: "2027-01-01", termMonths: 0, customerPaymentDays: 30, vendorPaymentDays: 15, oneTimeStartupCents: 0, availableWorkingCapitalCents: 0 })).toThrow();
  });
});
