/**
 * Money helpers. All financial math in Vita Commercial uses integer cents
 * to avoid floating-point drift. Never store or compute currency as floats.
 */

export type Cents = number;

export function assertCents(value: number, label = "amount"): Cents {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new Error(`${label} must be an integer number of cents (got ${value})`);
  }
  return value;
}

export function dollarsToCents(dollars: number): Cents {
  if (!Number.isFinite(dollars)) throw new Error("dollars must be finite");
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: Cents): number {
  return cents / 100;
}

export function formatUSD(cents: Cents): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${(abs / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Multiply cents by a rate and round half away from zero to whole cents. */
export function applyRate(cents: Cents, rate: number): Cents {
  if (!Number.isFinite(rate)) throw new Error("rate must be finite");
  const raw = cents * rate;
  return raw < 0 ? -Math.round(-raw) : Math.round(raw);
}
