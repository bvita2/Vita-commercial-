/**
 * Revenue is reported in four SEPARATE buckets. There is intentionally no
 * function that sums them: combining them would be misleading.
 */
export interface RevenueRow {
  kind: "potential" | "contracted" | "invoiced" | "collected";
  amountCents: number;
  isDemo: boolean;
}

export interface RevenueBuckets {
  potentialCents: number; // estimated value of qualified pipeline — NOT revenue
  contractedMonthlyCents: number; // signed, active agreements
  invoicedCents: number;
  collectedCents: number;
  outstandingReceivablesCents: number; // invoiced - collected
}

export function revenueBuckets(rows: RevenueRow[]): RevenueBuckets {
  const live = rows.filter((r) => !r.isDemo); // demo data never reaches production metrics
  const sum = (k: RevenueRow["kind"]) => live.filter((r) => r.kind === k).reduce((s, r) => s + r.amountCents, 0);
  const invoiced = sum("invoiced");
  const collected = sum("collected");
  return {
    potentialCents: sum("potential"),
    contractedMonthlyCents: sum("contracted"),
    invoicedCents: invoiced,
    collectedCents: collected,
    outstandingReceivablesCents: Math.max(0, invoiced - collected),
  };
}
