import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, ErrorBanner, PageHeader, fmtDate, money } from "@/components/app/ui";
import { BAND_LABEL, type Band, type Disqualifier, type FactorResult } from "@/lib/domain/scoring";
import { isTerminal, type OpportunityStatus } from "@/lib/domain/status";
import { requestOpportunityApproval, rescoreOpportunity, transitionOpportunity } from "@/app/actions/command";

const NEXT: Partial<Record<OpportunityStatus, OpportunityStatus[]>> = {
  new: ["under_review", "no_bid"],
  under_review: ["qualified", "no_bid"],
  qualified: ["rfq_out", "no_bid"],
  rfq_out: ["pricing", "no_bid"],
  pricing: ["proposal_draft", "no_bid"],
  proposal_draft: ["awaiting_approval", "no_bid"],
  awaiting_approval: ["submitted", "proposal_draft", "no_bid"],
  submitted: ["awarded", "lost", "withdrawn"],
  awarded: ["contracted", "withdrawn"],
};

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] gap-3 border-b border-stone-100 py-2 text-sm last:border-0">
      <dt className="text-stone-500">{k}</dt>
      <dd className="whitespace-pre-wrap">{v ?? "—"}</dd>
    </div>
  );
}

export default async function OpportunityDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: o }, { data: scores }, { data: history }, { data: approvals }] = await Promise.all([
    supabase.from("opportunities").select("*").eq("id", id).single(),
    supabase.from("opportunity_scores").select("*").eq("opportunity_id", id).order("computed_at", { ascending: false }).limit(1),
    supabase.from("opportunity_status_history").select("*").eq("opportunity_id", id).order("changed_at", { ascending: false }),
    supabase.from("approvals").select("id, action_type, status, summary, created_at").eq("subject_type", "opportunity").eq("subject_id", id).order("created_at", { ascending: false }),
  ]);
  if (!o) notFound();
  const s = scores?.[0];
  const status = o.status as OpportunityStatus;
  const rescore = rescoreOpportunity.bind(null, id);

  return (
    <>
      <PageHeader
        title={o.title}
        subtitle={`${o.issuing_organization}${o.solicitation_number ? ` · ${o.solicitation_number}` : ""}`}
        actions={<a href={o.source_url} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary">Original source ↗</a>}
      />
      <ErrorBanner error={error} />
      {o.is_demo && <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-warn">DEMO record — synthetic data, excluded from production metrics.</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card title="Bid / no-bid assessment">
            {s ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-3xl font-semibold tabular-nums">{s.score}</span>
                  <Badge tone={s.band === "disqualified" ? "bad" : s.band === "strong" ? "ok" : "info"}>{BAND_LABEL[s.band as Band]}</Badge>
                  <span className="text-xs text-stone-500">Recommendation: {s.recommendation.replace("_", "-")} · config {s.config_version} · {fmtDate(s.computed_at, true)}</span>
                </div>
                {(s.disqualifiers as Disqualifier[]).length > 0 && (
                  <ul className="mt-3 space-y-1 rounded-md border border-bad/30 bg-red-50 p-3 text-sm text-bad">
                    {(s.disqualifiers as Disqualifier[]).map((d) => <li key={d.code}>Hard stop: {d.reason}</li>)}
                  </ul>
                )}
                <table className="mt-4 w-full text-sm">
                  <thead className="text-left text-xs uppercase text-stone-500"><tr><th className="py-1">Factor</th><th>Points</th><th>Reasoning</th></tr></thead>
                  <tbody>
                    {(s.factors as FactorResult[]).map((f) => (
                      <tr key={f.key} className="border-t border-stone-100">
                        <td className="py-1.5 pr-3 capitalize">{f.key.replaceAll("_", " ")}</td>
                        <td className="pr-3 tabular-nums">{f.points.toFixed(1)}/{f.weight}</td>
                        <td className={f.unknown ? "text-warn" : "text-stone-700"}>{f.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <p className="text-sm text-stone-500">Not scored yet.</p>
            )}
            <form action={rescore} className="mt-3"><button className="text-sm underline">Re-score with current facts</button></form>
          </Card>

          <Card title="Captured facts">
            <dl>
              <Row k="Source" v={<>{o.source.replaceAll("_", " ")} · discovered {fmtDate(o.discovered_at)} · verified {fmtDate(o.last_verified_at)}</>} />
              <Row k="Location" v={[o.city, o.county && `${o.county} County`, o.state].filter(Boolean).join(", ")} />
              <Row k="Category" v={o.service_category?.replaceAll("_", " ")} />
              <Row k="Submission deadline" v={fmtDate(o.submission_deadline, true)} />
              <Row k="Disclosed value" v={o.disclosed_value_cents !== null ? money(o.disclosed_value_cents) : "Not disclosed"} />
              <Row k="Our estimate" v={o.estimated_value_cents !== null ? <span className="text-warn">{money(o.estimated_value_cents)} (estimate — not an official figure)</span> : "—"} />
              <Row k="Duration" v={o.contract_duration_months ? `${o.contract_duration_months} months` : null} />
              <Row k="Payment terms" v={o.payment_terms_days !== null ? `Net ${o.payment_terms_days}` : null} />
              <Row k="Subcontracting" v={`${o.subcontracting.replaceAll("_", " ")}${o.subcontracting_limit_pct !== null ? ` (max ${o.subcontracting_limit_pct}%)` : ""}`} />
              <Row k="Bonding / site visit" v={`Bond: ${o.bonding_required} · Mandatory site visit: ${o.mandatory_site_visit}${o.site_visit_at ? ` (${o.site_visit_at})` : ""}`} />
              <Row k="Experience required" v={o.required_experience_years !== null ? `${o.required_experience_years} years` : null} />
              <Row k="Insurance" v={o.insurance_requirements} />
              <Row k="Licensing" v={o.licensing_requirements} />
              <Row k="Required documents" v={o.required_documents} />
              <Row k="Procurement contact" v={o.procurement_contact} />
              <Row k="Scope" v={o.scope_summary} />
            </dl>
            <p className="mt-3 text-xs text-stone-500">Document upload and AI requirement extraction (with page citations) arrive in Phase 2.</p>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Status">
            <p className="mb-3"><Badge tone="info">{status.replaceAll("_", " ")}</Badge></p>
            {!isTerminal(status) && (
              <div className="space-y-2">
                {(NEXT[status] ?? []).map((to) => (
                  <form key={to} action={transitionOpportunity} className="flex gap-2">
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="from" value={status} />
                    <input type="hidden" name="to" value={to} />
                    {to === "no_bid" && <input name="note" placeholder="Reason" className="field !py-1" required />}
                    <button className="rounded border border-stone-300 px-3 py-1 text-sm hover:border-navy-900">→ {to.replaceAll("_", " ")}</button>
                  </form>
                ))}
              </div>
            )}
            {status === "awaiting_approval" && (
              <form action={requestOpportunityApproval} className="mt-4 space-y-2 border-t border-stone-100 pt-4">
                <input type="hidden" name="actionType" value="submit_binding_bid" />
                <input type="hidden" name="subjectId" value={id} />
                <label className="label" htmlFor="summary">Request founder approval to submit</label>
                <input id="summary" name="summary" className="field" defaultValue={`Submit binding bid: ${o.title}`} />
                <button className="btn-primary !py-1.5">Request approval</button>
              </form>
            )}
            <p className="mt-3 text-xs text-stone-500">Submitting, accepting an award, or withdrawing requires an approved founder decision. The database enforces this.</p>
          </Card>

          <Card title="Approvals">
            {approvals?.length ? (
              <ul className="space-y-2 text-sm">{approvals.map((a) => <li key={a.id}><Badge tone={a.status === "approved" ? "ok" : a.status === "rejected" ? "bad" : "warn"}>{a.status}</Badge> {a.action_type.replaceAll("_", " ")}</li>)}</ul>
            ) : <p className="text-sm text-stone-500">None.</p>}
          </Card>

          <Card title="History">
            <ul className="space-y-1.5 text-xs text-stone-600">
              {history?.map((h) => <li key={h.id}>{fmtDate(h.changed_at, true)}: {h.from_status} → <b>{h.to_status}</b>{h.note ? ` — ${h.note}` : ""}</li>)}
              <li>{fmtDate(o.discovered_at, true)}: imported</li>
            </ul>
          </Card>
          <Link href="/app/opportunities" className="text-sm underline">← All opportunities</Link>
        </div>
      </div>
    </>
  );
}
