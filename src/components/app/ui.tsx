import type { ReactNode } from "react";
import { formatUSD } from "@/lib/domain/money";

export const COMMAND_NAV: { href: string; label: string; phase?: number }[] = [
  { href: "/app", label: "Overview" },
  { href: "/app/opportunities", label: "Opportunities" },
  { href: "/app/pipeline", label: "Sales Pipeline" },
  { href: "/app/partners", label: "Service Partners" },
  { href: "/app/vendor-quotes", label: "Vendor Quotes", phase: 3 },
  { href: "/app/proposals", label: "Proposals", phase: 4 },
  { href: "/app/contracts", label: "Active Contracts", phase: 4 },
  { href: "/app/operations", label: "Operations", phase: 5 },
  { href: "/app/finance", label: "Finance", phase: 3 },
  { href: "/app/compliance", label: "Compliance", phase: 3 },
  { href: "/app/communications", label: "Communications", phase: 4 },
  { href: "/app/ai-activity", label: "AI Activity", phase: 6 },
  { href: "/app/approvals", label: "Approvals" },
  { href: "/app/settings", label: "Settings" },
];

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-600">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-md border border-stone-200 bg-white p-5 ${className}`}>
      {title && <h2 className="mb-3 text-sm font-semibold text-navy-800">{title}</h2>}
      {children}
    </section>
  );
}

export function Metric({ label, value, note, tone = "neutral" }: { label: string; value: string | number; note?: string; tone?: "neutral" | "warn" | "bad" }) {
  const color = tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "text-navy-900";
  return (
    <div className="rounded-md border border-stone-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-stone-500">{note}</p>}
    </div>
  );
}

export function money(cents: number | null | undefined) {
  return cents === null || cents === undefined ? "—" : formatUSD(cents);
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "ok" | "warn" | "bad" | "info" }) {
  const cls = {
    neutral: "bg-stone-100 text-stone-700",
    ok: "bg-green-50 text-ok",
    warn: "bg-amber-50 text-warn",
    bad: "bg-red-50 text-bad",
    info: "bg-navy-100 text-navy-800",
  }[tone];
  return <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">{children}</p>;
}

export function fmtDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });
}

export function ErrorBanner({ error }: { error?: string }) {
  if (!error) return null;
  return <p role="alert" className="mb-4 rounded-md border border-bad/30 bg-red-50 p-3 text-sm text-bad">{error}</p>;
}
