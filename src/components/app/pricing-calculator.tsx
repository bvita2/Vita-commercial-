"use client";

import { useMemo, useState } from "react";
import { canFinanciallySupport, computeEconomics, maxAffordableVendorQuote, runScenarios, type CashFlowInput } from "@/lib/domain/finance";
import { dollarsToCents, formatUSD } from "@/lib/domain/money";

type Inputs = Record<string, string>;
const pct = (n: number | null) => (n === null ? "—" : `${(n * 100).toFixed(1)}%`);

const FIELDS: [string, string, string][] = [
  ["customer", "Customer price / month ($)", "5000"],
  ["vendor", "Service partner quote / month ($)", "3500"],
  ["insurance", "Insurance allocation / month ($)", "100"],
  ["admin", "Admin & software / month ($)", "150"],
  ["inspection", "Site inspections / month ($)", "50"],
  ["procRate", "Payment processing (%)", "1"],
  ["procFixed", "Processing fee per invoice ($)", "0"],
  ["contingency", "Contingency reserve (% of partner cost)", "3"],
  ["oneTime", "One-time startup costs ($)", "250"],
  ["term", "Term (months)", "12"],
  ["custDays", "Customer pays (net days)", "30"],
  ["vendDays", "We pay partner (net days)", "15"],
  ["target", "Target operating margin (%)", "15"],
];

export function PricingCalculator({ availableWorkingCapitalCents }: { availableWorkingCapitalCents: number }) {
  const [v, setV] = useState<Inputs>(() => ({
    ...Object.fromEntries(FIELDS.map(([k, , d]) => [k, d])),
    start: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    wc: (availableWorkingCapitalCents / 100).toFixed(2),
  }));
  const num = (k: string) => Number(v[k] || 0);

  const out = useMemo(() => {
    try {
      const economics = {
        customerMonthlyCents: dollarsToCents(num("customer")),
        vendorMonthlyCents: dollarsToCents(num("vendor")),
        insuranceAllocationMonthlyCents: dollarsToCents(num("insurance")),
        adminMonthlyCents: dollarsToCents(num("admin")),
        siteInspectionMonthlyCents: dollarsToCents(num("inspection")),
        paymentProcessingRate: num("procRate") / 100,
        paymentProcessingFixedCents: dollarsToCents(num("procFixed")),
        contingencyRate: num("contingency") / 100,
      };
      const base: CashFlowInput = {
        economics,
        startDate: v.start,
        termMonths: Math.round(num("term")),
        customerPaymentDays: Math.round(num("custDays")),
        vendorPaymentDays: Math.round(num("vendDays")),
        oneTimeStartupCents: dollarsToCents(num("oneTime")),
        availableWorkingCapitalCents: dollarsToCents(num("wc")),
      };
      const scenarios = runScenarios(base);
      const { vendorMonthlyCents: _omit, ...rest } = economics;
      void _omit;
      return {
        kind: "ok" as const,
        e: computeEconomics(economics),
        maxVendor: maxAffordableVendorQuote(rest, num("target") / 100),
        scenarios,
        verdict: canFinanciallySupport(scenarios),
      };
    } catch (err) {
      return { kind: "error" as const, error: (err as Error).message };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <form className="space-y-3 rounded-md border border-stone-200 bg-white p-5 text-sm" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map(([k, label]) => (
          <label key={k} className="grid gap-1">
            <span className="text-xs font-medium text-navy-800">{label}</span>
            <input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="field !py-1.5" />
          </label>
        ))}
        <label className="grid gap-1"><span className="text-xs font-medium text-navy-800">Service start date</span>
          <input type="date" value={v.start} onChange={(e) => setV({ ...v, start: e.target.value })} className="field !py-1.5" /></label>
        <label className="grid gap-1"><span className="text-xs font-medium text-navy-800">Available working capital ($)</span>
          <input inputMode="decimal" value={v.wc} onChange={(e) => setV({ ...v, wc: e.target.value })} className="field !py-1.5" /></label>
      </form>

      {out.kind === "error" ? (
        <p className="rounded-md bg-red-50 p-4 text-sm text-bad">Check inputs: {out.error}</p>
      ) : (
        <div className="space-y-5">
          <div className={`rounded-md border p-4 text-sm ${out.verdict.ok ? "border-ok/40 bg-green-50 text-ok" : "border-bad/30 bg-red-50 text-bad"}`}>
            <b>{out.verdict.ok ? "Financially supportable under all three scenarios." : "Do not commit:"}</b> {out.verdict.reasons.join(" ")}
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["Gross profit / mo", formatUSD(out.e.grossProfitCents), pct(out.e.grossMargin) + " gross margin"],
              ["Operating profit / mo", formatUSD(out.e.operatingProfitCents), pct(out.e.operatingMargin) + " operating margin"],
              ["Break-even price / mo", formatUSD(out.e.breakEvenCustomerMonthlyCents), "at this partner quote"],
              ["Max partner quote / mo", formatUSD(out.maxVendor), `to keep ${v.target}% operating margin`],
            ].map(([l, val, n]) => (
              <div key={l} className="rounded-md border border-stone-200 bg-white p-4">
                <p className="text-xs uppercase tracking-wide text-stone-500">{l}</p>
                <p className={`mt-1 text-xl font-semibold tabular-nums ${val.startsWith("-") ? "text-bad" : ""}`}>{val}</p>
                <p className="text-xs text-stone-500">{n}</p>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto rounded-md border border-stone-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase text-stone-500">
                <tr><th className="p-3">Scenario</th><th className="p-3">Partner cost</th><th className="p-3">Operating profit / mo</th><th className="p-3">Cash you must front</th><th className="p-3">Lowest point</th><th className="p-3">Term total</th></tr>
              </thead>
              <tbody>
                {out.scenarios.map((s) => (
                  <tr key={s.name} className="border-t border-stone-100">
                    <td className="p-3 capitalize">{s.name}</td>
                    <td className="p-3 tabular-nums">{formatUSD(s.economics.vendorMonthlyCents)}</td>
                    <td className={`p-3 tabular-nums ${s.economics.isNegativeMargin ? "text-bad" : ""}`}>{formatUSD(s.economics.operatingProfitCents)}</td>
                    <td className={`p-3 tabular-nums ${s.cashFlow.exceedsAvailableWorkingCapital ? "font-semibold text-bad" : ""}`}>{formatUSD(s.cashFlow.requiredWorkingCapitalCents)}</td>
                    <td className="p-3 tabular-nums">{s.cashFlow.lowestBalanceDate ?? "—"}</td>
                    <td className="p-3 tabular-nums">{formatUSD(s.cashFlow.endingCumulativeCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="p-3 text-xs text-stone-500">
              Best: partner −5%, customer on time. Expected: customer pays 15 days late. Worst: partner +10%, customer 45 days late, +$250 one-time. Cash timing uses actual dated payments (invoice at month end), not monthly averages.
            </p>
          </div>
          <details className="rounded-md border border-stone-200 bg-white p-4 text-sm">
            <summary className="cursor-pointer font-medium">Expected-case dated cash flow</summary>
            <ul className="mt-3 max-h-80 space-y-1 overflow-auto text-xs tabular-nums">
              {(out.scenarios.find((s) => s.name === "expected")?.cashFlow.events ?? []).map((ev, i) => (
                <li key={i} className="flex justify-between gap-4 border-b border-stone-50 py-0.5"><span>{ev.date} · {ev.label}</span><span className={ev.amountCents < 0 ? "text-bad" : "text-ok"}>{formatUSD(ev.amountCents)}</span></li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </div>
  );
}
