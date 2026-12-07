import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, PageHeader, fmtDate } from "@/components/app/ui";
import { updateAutomationSettings } from "@/app/actions/command";

export default async function Settings() {
  const user = await requireStaff();
  const supabase = await createClient();
  const { data: s } = await supabase.from("automation_settings").select("*").single();
  const canEdit = ["founder", "admin"].includes(user.role);
  return (
    <>
      <PageHeader title="Settings" subtitle="Automation controls. Defaults are safe: automation stopped, integrations read-only, no outreach." />
      <Card title="Automation & limits">
        <form action={updateAutomationSettings} className="grid max-w-xl gap-4 text-sm">
          <fieldset disabled={!canEdit} className="grid gap-4">
            <label className="grid gap-1">
              <span className="label">Emergency stop</span>
              <select name="killSwitch" defaultValue={s?.kill_switch_engaged ? "on" : "off"} className="field">
                <option value="on">Engaged — all automation stopped</option>
                <option value="off">Released — automation may run within limits</option>
              </select>
            </label>
            <label className="grid gap-1"><span className="label">Global AI/automation spend limit per day ($)</span>
              <input name="dailyLimitDollars" inputMode="decimal" defaultValue={((s?.global_daily_cost_limit_cents ?? 0) / 100).toFixed(2)} className="field" /></label>
            <label className="grid gap-1"><span className="label">Max outreach emails per day</span>
              <input name="outreachDailyLimit" inputMode="numeric" defaultValue={s?.outreach_daily_limit ?? 0} className="field" /></label>
            <label className="grid gap-1"><span className="label">Available working capital ($)</span>
              <input name="workingCapitalDollars" inputMode="decimal" defaultValue={((s?.available_working_capital_cents ?? 0) / 100).toFixed(2)} className="field" />
              <span className="text-xs text-stone-500">Used by the bid/no-bid engine to block contracts we can&apos;t fund.</span></label>
            <p className="text-xs text-stone-500">External integrations mode: <b>{s?.integrations_mode}</b> (changing this requires a code change and review).</p>
            <button className="btn-primary w-fit">Save settings</button>
          </fieldset>
        </form>
        <p className="mt-3 text-xs text-stone-500">Last updated {fmtDate(s?.updated_at, true)}</p>
      </Card>
    </>
  );
}
