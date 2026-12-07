import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHeader, fmtDate, money } from "@/components/app/ui";
import { BAND_LABEL, type Band } from "@/lib/domain/scoring";

const bandTone: Record<Band, "ok" | "info" | "warn" | "neutral" | "bad"> = { strong: "ok", investigate: "info", conditional: "warn", low: "neutral", disqualified: "bad" };

export default async function Opportunities({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const supabase = await createClient();
  let q = supabase
    .from("opportunities")
    .select("id, title, issuing_organization, source, status, submission_deadline, disclosed_value_cents, estimated_value_cents, is_demo, opportunity_scores(score, band, computed_at)")
    .order("submission_deadline", { ascending: true, nullsFirst: false })
    .limit(200);
  if (status) q = q.eq("status", status);
  const { data } = await q;

  return (
    <>
      <PageHeader
        title="Opportunities"
        subtitle="Every record keeps its original source. Estimated values are never shown as disclosed values."
        actions={<Link href="/app/opportunities/new" className="btn-primary">Import opportunity</Link>}
      />
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {["", "new", "under_review", "qualified", "awaiting_approval", "submitted", "no_bid", "expired"].map((s) => (
          <Link key={s} href={s ? `/app/opportunities?status=${s}` : "/app/opportunities"} className={`rounded-full border px-3 py-1 ${status === s || (!status && !s) ? "border-navy-900 bg-navy-900 text-white" : "border-stone-300 bg-white"}`}>
            {s ? s.replaceAll("_", " ") : "all"}
          </Link>
        ))}
      </div>
      {data?.length ? (
        <div className="overflow-x-auto rounded-md border border-stone-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr><th className="p-3">Opportunity</th><th className="p-3">Score</th><th className="p-3">Status</th><th className="p-3">Deadline</th><th className="p-3">Value</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.map((o) => {
                const latest = [...(o.opportunity_scores ?? [])].sort((a, b) => (a.computed_at < b.computed_at ? 1 : -1))[0];
                return (
                  <tr key={o.id} className="align-top">
                    <td className="p-3">
                      <Link href={`/app/opportunities/${o.id}`} className="font-medium hover:underline">{o.title}</Link>
                      <div className="text-xs text-stone-500">{o.issuing_organization} · {o.source.replaceAll("_", " ")} {o.is_demo && <Badge tone="warn">DEMO</Badge>}</div>
                    </td>
                    <td className="p-3">{latest ? <Badge tone={bandTone[latest.band as Band]}>{latest.score} · {BAND_LABEL[latest.band as Band]}</Badge> : "—"}</td>
                    <td className="p-3"><Badge>{o.status.replaceAll("_", " ")}</Badge></td>
                    <td className="p-3 tabular-nums">{fmtDate(o.submission_deadline, true)}</td>
                    <td className="p-3 tabular-nums">
                      {o.disclosed_value_cents !== null ? <>{money(o.disclosed_value_cents)} <span className="text-xs text-stone-500">disclosed</span></> : o.estimated_value_cents !== null ? <>{money(o.estimated_value_cents)} <span className="text-xs text-warn">estimate</span></> : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No opportunities yet. Import real solicitations from the sources in DATA_SOURCES.md.</Empty>
      )}
    </>
  );
}
