import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, Empty, ErrorBanner, PageHeader, fmtDate, money } from "@/components/app/ui";
import { decideApproval } from "@/app/actions/command";

export default async function Approvals({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const user = await requireStaff();
  const supabase = await createClient();
  const [{ data: pending }, { data: recent }] = await Promise.all([
    supabase.from("approvals").select("*").eq("status", "pending").order("priority").order("due_at", { nullsFirst: false }),
    supabase.from("approvals").select("*").neq("status", "pending").order("decided_at", { ascending: false }).limit(20),
  ]);

  return (
    <>
      <PageHeader title="Approvals" subtitle="Binding bids, contracts, payments, hiring, outreach campaigns and pricing changes wait here for the founder." />
      <ErrorBanner error={error} />
      <Card title={`Pending (${pending?.length ?? 0})`} className="mb-5">
        {pending?.length ? (
          <div className="space-y-4">
            {pending.map((a) => (
              <div key={a.id} className="rounded-md border border-stone-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {a.priority === 1 && <Badge tone="bad">Urgent</Badge>}
                  <Badge tone="info">{a.action_type.replaceAll("_", " ")}</Badge>
                  {a.due_at && <span className="text-xs text-stone-500">Due {fmtDate(a.due_at, true)}</span>}
                  {a.amount_cents !== null && <span className="text-xs">{money(a.amount_cents)}</span>}
                </div>
                <p className="mt-2 text-sm">{a.summary}</p>
                {a.subject_type === "opportunity" && a.subject_id && <Link className="text-xs underline" href={`/app/opportunities/${a.subject_id}`}>Review opportunity</Link>}
                {user.role === "founder" ? (
                  <form action={decideApproval} className="mt-3 flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="note" placeholder="Decision note (optional)" className="field !w-64 !py-1" />
                    <button name="decision" value="approved" className="rounded bg-ok px-3 py-1 text-sm font-semibold text-white">Approve</button>
                    <button name="decision" value="rejected" className="rounded bg-bad px-3 py-1 text-sm font-semibold text-white">Reject</button>
                  </form>
                ) : (
                  <p className="mt-2 text-xs text-stone-500">Only the founder can decide.</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <Empty>Nothing waiting.</Empty>
        )}
      </Card>
      <Card title="Recently decided">
        {recent?.length ? (
          <ul className="space-y-1 text-sm">
            {recent.map((a) => <li key={a.id}><Badge tone={a.status === "approved" ? "ok" : "bad"}>{a.status}</Badge> {a.summary} <span className="text-xs text-stone-500">· {fmtDate(a.decided_at, true)}</span></li>)}
          </ul>
        ) : <Empty>No decisions yet.</Empty>}
      </Card>
    </>
  );
}
