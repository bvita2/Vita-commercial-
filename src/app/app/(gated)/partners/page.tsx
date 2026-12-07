import { createClient } from "@/lib/supabase/server";
import { Badge, Card, Empty, PageHeader, fmtDate } from "@/components/app/ui";
import { convertApplicationToVendor } from "@/app/actions/command";

export default async function Partners() {
  const supabase = await createClient();
  const [{ data: apps }, { data: vendors }] = await Promise.all([
    supabase.from("vendor_applications").select("*").eq("is_demo", false).order("created_at", { ascending: false }).limit(100),
    supabase.from("vendors").select("*, vendor_verifications(kind, result, verified_by)").eq("is_demo", false).order("updated_at", { ascending: false }).limit(200),
  ]);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title="Service Partners" subtitle="A partner is only 'qualified' after registration, insurance, classification review and references are verified by a person. The database enforces this." />
      <Card title={`Applications (${apps?.length ?? 0})`} className="mb-5">
        {apps?.length ? (
          <div className="divide-y divide-stone-100">
            {apps.map((a) => {
              const classificationFlags = [!a.owns_equipment_sets_methods && "Doesn't supply own equipment/methods", !a.serves_other_clients && "No other clients"].filter(Boolean);
              return (
                <div key={a.id} className="grid gap-2 py-3 text-sm md:grid-cols-[1fr_auto]">
                  <div>
                    <p className="font-medium">{a.legal_business_name}{a.dba ? ` (dba ${a.dba})` : ""} <span className="font-normal text-stone-500">· {a.contact_name} · {a.email} · {a.phone}</span></p>
                    <p className="text-xs text-stone-600">
                      {a.years_in_business} yrs · {a.employee_count} employees · {a.service_categories.join(", ").replaceAll("_", " ")} · {a.coverage_areas.join(", ").replaceAll("_", " ")}
                    </p>
                    <p className="text-xs text-stone-600">GL: {a.has_general_liability ? "yes (self-reported)" : "no"} · Workers&apos; comp: {a.workers_comp} · applied {fmtDate(a.created_at)}</p>
                    {classificationFlags.length > 0 && <p className="mt-1 text-xs text-warn">Classification review needed: {classificationFlags.join("; ")}</p>}
                  </div>
                  {a.vendor_id ? <Badge tone="info">In review</Badge> : (
                    <form action={convertApplicationToVendor}><input type="hidden" name="id" value={a.id} /><button className="rounded border border-stone-300 px-3 py-1 text-xs hover:border-navy-900">Start review</button></form>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty>No applications yet. They arrive from the public &quot;Become a Service Partner&quot; form.</Empty>
        )}
      </Card>
      <Card title={`Partners (${vendors?.length ?? 0})`}>
        {vendors?.length ? (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-stone-500"><tr><th className="py-1">Partner</th><th>Status</th><th>Verified</th><th>GL expires</th></tr></thead>
            <tbody>
              {vendors.map((v) => {
                const verified = (v.vendor_verifications ?? []).filter((x: { result: string; verified_by: string | null }) => x.result === "pass" && x.verified_by).map((x: { kind: string }) => x.kind);
                const glBad = !v.general_liability_expires_on || v.general_liability_expires_on < today;
                return (
                  <tr key={v.id} className="border-t border-stone-100">
                    <td className="py-2">{v.legal_name}</td>
                    <td><Badge tone={v.status === "active" ? "ok" : v.status === "suspended" || v.status === "rejected" ? "bad" : "neutral"}>{v.status.replaceAll("_", " ")}</Badge></td>
                    <td className="text-xs">{verified.length ? verified.join(", ").replaceAll("_", " ") : <span className="text-stone-400">none</span>}</td>
                    <td className={`text-xs ${glBad ? "text-bad" : ""}`}>{v.general_liability_expires_on ?? "missing"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <Empty>No partners yet.</Empty>
        )}
        <p className="mt-3 text-xs text-stone-500">Verification workflow screens (document upload, expiration tracking) arrive in Phase 3.</p>
      </Card>
    </>
  );
}
