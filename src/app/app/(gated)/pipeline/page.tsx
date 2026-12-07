import { createClient } from "@/lib/supabase/server";
import { Badge, Card, Empty, PageHeader, fmtDate } from "@/components/app/ui";
import { ProspectForm } from "@/components/app/prospect-form";
import { updateProposalRequestStatus, updateProspectStatus } from "@/app/actions/command";

const PROSPECT_STATUSES = ["new", "researching", "ready_for_outreach", "contacted", "responded", "qualified", "unqualified", "do_not_contact"];
const REQUEST_STATUSES = ["new", "contacted", "qualified", "proposal_in_progress", "declined", "spam"];

export default async function Pipeline() {
  const supabase = await createClient();
  const [{ data: requests }, { data: prospects }] = await Promise.all([
    supabase.from("proposal_requests").select("*").eq("is_demo", false).order("created_at", { ascending: false }).limit(50),
    supabase.from("prospects").select("*").eq("is_demo", false).order("updated_at", { ascending: false }).limit(200),
  ]);
  const byStatus = (s: string) => (prospects ?? []).filter((p) => p.status === s).length;

  return (
    <>
      <PageHeader title="Sales Pipeline" subtitle="Inbound proposal requests and researched prospects. Outreach is drafted and approved before anything is sent." />
      <Card title={`Inbound proposal requests (${requests?.length ?? 0})`} className="mb-5">
        {requests?.length ? (
          <div className="divide-y divide-stone-100">
            {requests.map((r) => (
              <div key={r.id} className="grid gap-2 py-3 text-sm md:grid-cols-[1fr_auto]">
                <div>
                  <p className="font-medium">{r.company_name} <span className="font-normal text-stone-500">· {r.contact_name} · {r.email}{r.phone ? ` · ${r.phone}` : ""}</span></p>
                  <p className="text-xs text-stone-600">
                    {r.property_type.replaceAll("_", " ")} · {r.service_area.replaceAll("_", " ")} · {r.services.join(", ").replaceAll("_", " ")} · {r.frequency.replaceAll("_", " ")}
                    {r.approx_square_feet ? ` · ${r.approx_square_feet.toLocaleString()} sq ft` : ""} · received {fmtDate(r.created_at, true)}
                  </p>
                  {r.details && <p className="mt-1 text-xs text-stone-500">{r.details}</p>}
                </div>
                <form action={updateProposalRequestStatus} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <select name="status" defaultValue={r.status} className="field !w-auto !py-1 text-xs">
                    {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                  </select>
                  <button className="text-xs underline">Save</button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <Empty>No proposal requests yet. They arrive from the public website form.</Empty>
        )}
      </Card>

      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        {PROSPECT_STATUSES.map((s) => <Badge key={s}>{s.replaceAll("_", " ")}: {byStatus(s)}</Badge>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card title={`Prospects (${prospects?.length ?? 0})`}>
          {prospects?.length ? (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-stone-500"><tr><th className="py-1">Company</th><th>Segment</th><th>Source</th><th>Status</th></tr></thead>
              <tbody>
                {prospects.map((p) => (
                  <tr key={p.id} className="border-t border-stone-100 align-top">
                    <td className="py-2 pr-2">
                      <p className="font-medium">{p.company_name}</p>
                      <p className="text-xs text-stone-500">{[p.city, p.county].filter(Boolean).join(", ")}{p.website_url && <> · <a className="underline" href={p.website_url} target="_blank" rel="noopener noreferrer nofollow">site</a></>}</p>
                    </td>
                    <td className="pr-2 text-xs">{p.segment.replaceAll("_", " ")}</td>
                    <td className="pr-2 text-xs">{p.source_url ? <a className="underline" href={p.source_url} target="_blank" rel="noopener noreferrer nofollow">{p.source}</a> : p.source}</td>
                    <td>
                      <form action={updateProspectStatus} className="flex gap-1">
                        <input type="hidden" name="id" value={p.id} />
                        <select name="status" defaultValue={p.status} className="field !w-auto !py-1 text-xs">
                          {PROSPECT_STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                        </select>
                        <button className="text-xs underline">Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>No prospects yet. Add real businesses found through permitted sources (see BUSINESS_PLAN.md target: 100 in 30 days).</Empty>
          )}
        </Card>
        <Card title="Add prospect" className="h-fit"><ProspectForm /></Card>
      </div>
    </>
  );
}
