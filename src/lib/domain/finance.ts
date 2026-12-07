/**
 * Deterministic financial engine.
 *
 * AI agents may EXPLAIN these results but must never compute money themselves.
 * Everything here is pure, integer-cent math covered by unit tests.
 */
import { applyRate, assertCents, type Cents } from "./money";

export interface EconomicsInput {
  /** What the customer pays us per month. */
  customerMonthlyCents: Cents;
  /** What we pay the service partner per month. */
  vendorMonthlyCents: Cents;
  insuranceAllocationMonthlyCents: Cents;
  adminMonthlyCents: Cents;
  siteInspectionMonthlyCents: Cents;
  /** Card/ACH processing as a fraction of customer revenue, e.g. 0.029. */
  paymentProcessingRate: number;
  /** Fixed processing fee per customer invoice. */
  paymentProcessingFixedCents: Cents;
  /** Reserve held against vendor cost overruns, as a fraction of vendor cost. */
  contingencyRate: number;
}

export interface EconomicsResult {
  customerMonthlyCents: Cents;
  vendorMonthlyCents: Cents;
  grossProfitCents: Cents;
  /** Gross profit / customer revenue. null when revenue is 0. */
  grossMargin: number | null;
  paymentProcessingCents: Cents;
  contingencyReserveCents: Cents;
  operatingExpensesCents: Cents;
  operatingProfitCents: Cents;
  operatingMargin: number | null;
  /** Lowest customer monthly price at which operating profit is >= 0. */
  breakEvenCustomerMonthlyCents: Cents;
  isNegativeMargin: boolean;
}

function validate(input: EconomicsInput) {
  assertCents(input.customerMonthlyCents, "customerMonthlyCents");
  assertCents(input.vendorMonthlyCents, "vendorMonthlyCents");
  assertCents(input.insuranceAllocationMonthlyCents, "insuranceAllocationMonthlyCents");
  assertCents(input.adminMonthlyCents, "adminMonthlyCents");
  assertCents(input.siteInspectionMonthlyCents, "siteInspectionMonthlyCents");
  assertCents(input.paymentProcessingFixedCents, "paymentProcessingFixedCents");
  for (const [k, v] of [
    ["paymentProcessingRate", input.paymentProcessingRate],
    ["contingencyRate", input.contingencyRate],
  ] as const) {
    if (!Number.isFinite(v) || v < 0 || v >= 1) throw new Error(`${k} must be in [0, 1)`);
  }
  if (input.customerMonthlyCents < 0 || input.vendorMonthlyCents < 0) {
    throw new Error("prices cannot be negative");
  }
}

export function computeEconomics(input: EconomicsInput): EconomicsResult {
  validate(input);
  const revenue = input.customerMonthlyCents;
  const vendor = input.vendorMonthlyCents;
  const gross = revenue - vendor;
  const processing =
    revenue === 0 ? 0 : applyRate(revenue, input.paymentProcessingRate) + input.paymentProcessingFixedCents;
  const contingency = applyRate(vendor, input.contingencyRate);
  const fixed =
    input.insuranceAllocationMonthlyCents + input.adminMonthlyCents + input.siteInspectionMonthlyCents;
  const opex = fixed + processing + contingency;
  const operating = gross - opex;

  const breakEvenRaw =
    (vendor + contingency + fixed + input.paymentProcessingFixedCents) / (1 - input.paymentProcessingRate);

  return {
    customerMonthlyCents: revenue,
    vendorMonthlyCents: vendor,
    grossProfitCents: gross,
    grossMargin: revenue === 0 ? null : gross / revenue,
    paymentProcessingCents: processing,
    contingencyReserveCents: contingency,
    operatingExpensesCents: opex,
    operatingProfitCents: operating,
    operatingMargin: revenue === 0 ? null : operating / revenue,
    breakEvenCustomerMonthlyCents: Math.ceil(breakEvenRaw),
    isNegativeMargin: operating < 0,
  };
}

/**
 * Highest monthly vendor quote we can accept and still hit `targetOperatingMargin`
 * on the given customer price. Returns 0 if no vendor price works.
 */
export function maxAffordableVendorQuote(
  input: Omit<EconomicsInput, "vendorMonthlyCents">,
  targetOperatingMargin: number,
): Cents {
  if (targetOperatingMargin < 0 || targetOperatingMargin >= 1) {
    throw new Error("targetOperatingMargin must be in [0, 1)");
  }
  const revenue = input.customerMonthlyCents;
  const processing =
    revenue === 0 ? 0 : applyRate(revenue, input.paymentProcessingRate) + input.paymentProcessingFixedCents;
  const fixed =
    input.insuranceAllocationMonthlyCents + input.adminMonthlyCents + input.siteInspectionMonthlyCents;
  const requiredProfit = Math.ceil(revenue * targetOperatingMargin);
  const budget = revenue - processing - fixed - requiredProfit;
  if (budget <= 0) return 0;
  // vendor * (1 + contingencyRate) <= budget, with rounding verified below
  let candidate = Math.floor(budget / (1 + input.contingencyRate));
  while (candidate > 0) {
    const r = computeEconomics({ ...input, vendorMonthlyCents: candidate });
    if (r.operatingProfitCents >= requiredProfit) return candidate;
    candidate -= 1;
  }
  return 0;
}

/* ------------------------------------------------------------------ */
/* Cash flow based on actual expected payment dates                    */
/* ------------------------------------------------------------------ */

export interface CashFlowInput {
  economics: EconomicsInput;
  /** ISO date (YYYY-MM-DD) the first service month begins. */
  startDate: string;
  termMonths: number;
  /** Days after customer invoice (sent at end of each service month) until payment arrives. */
  customerPaymentDays: number;
  /** Days after vendor invoice (end of service month) until we must pay the vendor. */
  vendorPaymentDays: number;
  /** One-time costs paid on startDate (site visit, onboarding, supplies). */
  oneTimeStartupCents: Cents;
  /** Cash we can commit right now. */
  availableWorkingCapitalCents: Cents;
}

export interface CashEvent {
  date: string;
  label: string;
  amountCents: Cents;
}

export interface CashFlowResult {
  events: CashEvent[];
  /** Largest cumulative negative cash position (positive number = cash we must front). */
  requiredWorkingCapitalCents: Cents;
  lowestBalanceDate: string | null;
  endingCumulativeCents: Cents;
  exceedsAvailableWorkingCapital: boolean;
  /** First date cumulative cash returns to >= 0 after going negative; null if never. */
  recoveryDate: string | null;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseISODate(s: string): Date {
  if (!ISO.test(s)) throw new Error(`invalid ISO date ${s}`);
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new Error(`invalid date ${s}`);
  return d;
}

export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

/** Add calendar months, clamping to the last day of the target month. */
export function addMonths(iso: string, months: number): string {
  const d = parseISODate(iso);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return toISODate(target);
}

export function computeCashFlow(input: CashFlowInput): CashFlowResult {
  if (!Number.isInteger(input.termMonths) || input.termMonths < 1 || input.termMonths > 120) {
    throw new Error("termMonths must be an integer between 1 and 120");
  }
  for (const k of ["customerPaymentDays", "vendorPaymentDays"] as const) {
    const v = input[k];
    if (!Number.isInteger(v) || v < 0 || v > 365) throw new Error(`${k} must be 0-365`);
  }
  assertCents(input.oneTimeStartupCents, "oneTimeStartupCents");
  assertCents(input.availableWorkingCapitalCents, "availableWorkingCapitalCents");
  parseISODate(input.startDate);

  const econ = computeEconomics(input.economics);
  const fixedOpex =
    input.economics.insuranceAllocationMonthlyCents +
    input.economics.adminMonthlyCents +
    input.economics.siteInspectionMonthlyCents;

  const events: CashEvent[] = [];
  if (input.oneTimeStartupCents > 0) {
    events.push({ date: input.startDate, label: "One-time startup costs", amountCents: -input.oneTimeStartupCents });
  }
  for (let m = 0; m < input.termMonths; m++) {
    const monthEnd = addDays(addMonths(input.startDate, m + 1), -1);
    const n = m + 1;
    events.push({
      date: addDays(monthEnd, input.customerPaymentDays),
      label: `Customer payment, month ${n} (net of processing)`,
      amountCents: econ.customerMonthlyCents - econ.paymentProcessingCents,
    });
    events.push({
      date: addDays(monthEnd, input.vendorPaymentDays),
      label: `Service partner payment, month ${n}`,
      amountCents: -econ.vendorMonthlyCents,
    });
    if (fixedOpex + econ.contingencyReserveCents > 0) {
      events.push({
        date: monthEnd,
        label: `Operating costs & contingency, month ${n}`,
        amountCents: -(fixedOpex + econ.contingencyReserveCents),
      });
    }
  }
  // Outflows before inflows on the same day (conservative).
  events.sort((a, b) => (a.date === b.date ? a.amountCents - b.amountCents : a.date < b.date ? -1 : 1));

  let balance = 0;
  let lowest = 0;
  let lowestDate: string | null = null;
  let recovery: string | null = null;
  for (const e of events) {
    balance += e.amountCents;
    if (balance < lowest) {
      lowest = balance;
      lowestDate = e.date;
      recovery = null;
    }
    if (lowest < 0 && balance >= 0 && recovery === null) recovery = e.date;
  }
  const required = -lowest;
  return {
    events,
    requiredWorkingCapitalCents: required,
    lowestBalanceDate: lowestDate,
    endingCumulativeCents: balance,
    exceedsAvailableWorkingCapital: required > input.availableWorkingCapitalCents,
    recoveryDate: lowest < 0 ? recovery : null,
  };
}

/* ------------------------------------------------------------------ */
/* Scenario analysis                                                   */
/* ------------------------------------------------------------------ */

export interface ScenarioAdjustments {
  vendorCostChangePct: number; // +0.10 = vendor 10% more expensive
  customerPaymentDelayDays: number; // extra days customer pays late
  extraOneTimeCents: Cents;
}

export const DEFAULT_SCENARIOS: Record<"best" | "expected" | "worst", ScenarioAdjustments> = {
  best: { vendorCostChangePct: -0.05, customerPaymentDelayDays: 0, extraOneTimeCents: 0 },
  expected: { vendorCostChangePct: 0, customerPaymentDelayDays: 15, extraOneTimeCents: 0 },
  worst: { vendorCostChangePct: 0.1, customerPaymentDelayDays: 45, extraOneTimeCents: 25_000 },
};

export interface ScenarioResult {
  name: string;
  economics: EconomicsResult;
  cashFlow: CashFlowResult;
}

export function runScenarios(
  base: CashFlowInput,
  scenarios: Record<string, ScenarioAdjustments> = DEFAULT_SCENARIOS,
): ScenarioResult[] {
  return Object.entries(scenarios).map(([name, adj]) => {
    const vendor = Math.round(base.economics.vendorMonthlyCents * (1 + adj.vendorCostChangePct));
    const input: CashFlowInput = {
      ...base,
      economics: { ...base.economics, vendorMonthlyCents: vendor },
      customerPaymentDays: Math.min(365, base.customerPaymentDays + adj.customerPaymentDelayDays),
      oneTimeStartupCents: base.oneTimeStartupCents + adj.extraOneTimeCents,
    };
    return { name, economics: computeEconomics(input.economics), cashFlow: computeCashFlow(input) };
  });
}

/**
 * Guard used before any binding commitment: refuses when the WORST case
 * needs more cash than we have, or when expected operating profit is negative.
 */
export function canFinanciallySupport(results: ScenarioResult[]): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const worst = results.find((r) => r.name === "worst") ?? results[results.length - 1];
  const expected = results.find((r) => r.name === "expected") ?? results[0];
  if (worst?.cashFlow.exceedsAvailableWorkingCapital) {
    reasons.push("Worst-case cash exposure exceeds available working capital.");
  }
  if (expected?.economics.isNegativeMargin) {
    reasons.push("Expected-case operating profit is negative.");
  }
  return { ok: reasons.length === 0, reasons };
}
