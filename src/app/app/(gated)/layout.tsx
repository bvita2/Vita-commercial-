import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { COMMAND_NAV } from "@/components/app/ui";
import { signOut } from "@/app/actions/auth";
import { emergencyStop } from "@/app/actions/command";

export const metadata: Metadata = { title: "Command Center", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CommandLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const supabase = await createClient();
  const [{ data: settings }, { count: pending }] = await Promise.all([
    supabase.from("automation_settings").select("kill_switch_engaged").single(),
    supabase.from("approvals").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <div className="flex min-h-screen bg-stone-100">
      <aside className="hidden w-60 shrink-0 flex-col bg-navy-950 text-stone-300 md:flex">
        <div className="px-5 py-5 text-sm font-semibold text-white">Vita Commercial</div>
        <nav aria-label="Command center" className="flex-1 space-y-0.5 px-2 text-sm">
          {COMMAND_NAV.map((n) => (
            <Link key={n.href} href={n.href} className="flex items-center justify-between rounded px-3 py-1.5 hover:bg-navy-800 hover:text-white">
              <span>{n.label}</span>
              {n.href === "/app/approvals" && (pending ?? 0) > 0 && <span className="rounded bg-brass-500 px-1.5 text-xs text-navy-950">{pending}</span>}
              {n.phase && <span className="text-[10px] text-stone-500">P{n.phase}</span>}
            </Link>
          ))}
        </nav>
        <div className="border-t border-navy-800 p-4 text-xs">
          <p className="truncate text-stone-400">{user.email}</p>
          <p className="capitalize text-stone-500">{user.role}</p>
          <form action={signOut}><button className="mt-2 text-stone-300 underline">Sign out</button></form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-2.5 text-xs">
          <nav className="flex gap-4 overflow-x-auto md:hidden">
            {COMMAND_NAV.filter((n) => !n.phase).map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap">{n.label}</Link>)}
          </nav>
          <span className={settings?.kill_switch_engaged ? "text-warn" : "text-ok"}>
            Automation: {settings?.kill_switch_engaged ? "STOPPED" : "RUNNING"}
          </span>
          {!settings?.kill_switch_engaged && (
            <form action={emergencyStop}><button className="rounded bg-bad px-3 py-1 font-semibold text-white">Emergency stop</button></form>
          )}
        </div>
        <main className="mx-auto max-w-6xl p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
