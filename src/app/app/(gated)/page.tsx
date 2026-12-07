import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, Empty, Metric, PageHeader, fmtDate, money } from "@/components/app/ui";

export default async function Overview() {
  const supabase = await createClient();
  const [{ data: c }, { data: approvals }, { data: deadlines }, { data: settings }] = await Promise.all([
    supabase.from("v_dashboard_counts").select("*").single(),
    supabase.from("approvals").select("id, summary, action_type, priority, due_at").eq("status", "pending").order("priority").order("due_at", { nullsFirst: false }).limit(5),
    supabase
      .from("opportunities")
      .select("id, title, issuing_organization, submission_deadline, status")
      .eq("is_demo", false)
      .not("status", "in", "(submitted,awarded,contracted,lost,no_bid,expired,cancelled,withdrawn)")
      .gte("submission_deadline", new Date().toISOString())
      .order("submission_deadline")
      .limit(6),
    supabase.from("automation_settings").select("available_working_capital_cents").single(),
  ]);
  const n = (k: string) => Number((c as Record<string, number> | null)?.[k] ?? 0);

  return (
    <>
      <PageHeader title="Overview" subtitle="Live figures from production records only. Demo data is excluded." />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Pipeline</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <Metric label="New (7 days)" value={n("new_opportunities_7d")} />
              <Metric label="Needs review" value={n("opportunities_needing_review")} tone={n("opportunities_needing_review") ? "warn" : "neutral"} />
              <Metric label="Qualified" value={n("qualified_opportunities")} />
              <Metric label="Proposals submitted" value={n("proposals_submitted")} />
              <Metric label="Awarded" value={n("contracts_awarded")} />
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Revenue — reported separately, never summed</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Metric label="Contracted (monthly)" value={money(n("active_monthly_contract_revenue_cents"))} note="Signed, active agreements" />
              <Metric label="Gross profit (monthly)" value={money(n("active_monthly_gross_profit_cents"))} note="Active contracts only" />
              <Metric label="Invoiced" value={money(n("invoiced_cents"))} />
              <Metric label="Collected" value={money(n("collected_cents"))} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Metric label="Outstanding receivables" value={money(Math.max(0, n("invoiced_cents") - n("collected_cents")))} />
              <Metric label="Vendor payments due (14d)" value={money(n("vendor_payments_due_14d_cents"))} />
              <Metric label="Available working capital" value={money(settings?.available_working_capital_cents ?? 0)} note="Set by founder in Settings" />
              <Metric label="Operating expenses" value="—" note="Tracked from Phase 3 (Finance)" />
            </div>
            <p className="mt-2 text-xs text-stone-500">Potential (pipeline) value is shown per opportunity and is never counted as revenue.</p>
          </section>

          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Metric label="New proposal requests" value={n("new_proposal_requests")} />
            <Metric label="Partner applications to review" value={n("unreviewed_partner_applications")} />
            <Metric label="Vendor compliance issues" value={n("vendor_compliance_issues")} tone={n("vendor_compliance_issues") ? "bad" : "neutral"} />
            <Metric label="Contracts near renewal (60d)" value={n("contracts_near_renewal")} />
          </section>

          <Card title="Upcoming submission deadlines">
            {deadlines?.length ? (
              <ul className="divide-y divide-stone-100 text-sm">
                {deadlines.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                    <Link href={`/app/opportunities/${o.id}`} className="truncate hover:underline">{o.title} <span className="text-stone-500">· {o.issuing_organization}</span></Link>
                    <span className="shrink-0 tabular-nums text-stone-600">{fmtDate(o.submission_deadline, true)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No open opportunities with upcoming deadlines. <Link className="underline" href="/app/opportunities/new">Import one</Link>.</Empty>
            )}
          </Card>
        </div>

        <Card title={`Approvals waiting (${n("pending_approvals")})`} className="h-fit">
          {approvals?.length ? (
            <ul className="space-y-3 text-sm">
              {approvals.map((a) => (
                <li key={a.id} className="border-b border-stone-100 pb-3 last:border-0">
                  <div className="flex items-center gap-2">
                    {a.priority === 1 && <Badge tone="bad">Urgent</Badge>}
                    <Badge tone="info">{a.action_type.replaceAll("_", " ")}</Badge>
                  </div>
                  <p className="mt-1">{a.summary}</p>
                  {a.due_at && <p className="text-xs text-stone-500">Due {fmtDate(a.due_at, true)}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing needs your decision.</Empty>
          )}
          <Link href="/app/approvals" className="mt-3 inline-block text-sm font-medium underline">Open approval inbox →</Link>
        </Card>
      </div>
    </>
  );
}
