import type { Metadata } from "next";
import { Logo } from "@/components/site/chrome";
import { signIn } from "@/app/actions/auth";

export const metadata: Metadata = { title: "Sign In", robots: { index: false } };

const ERRORS: Record<string, string> = {
  not_configured: "Sign-in isn't connected yet. The database and authentication provider must be configured first.",
  forbidden: "Your account doesn't have access to this area.",
  invalid: "Email or password is incorrect.",
  rate: "Too many attempts. Please wait and try again.",
};

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center bg-stone-100 px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <form action={signIn} className="space-y-4 rounded-md border border-stone-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-semibold">Sign in</h1>
          <p className="text-sm text-stone-600">For Vita Commercial staff, customers, and service partners.</p>
          {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-bad">{ERRORS[error] ?? "Sign-in failed."}</p>}
          <input type="hidden" name="next" value={next && next.startsWith("/app") ? next : "/app"} />
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required className="field" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} className="field" />
          </div>
          <button className="btn-primary w-full">Sign in</button>
          <p className="text-xs text-stone-500">Accounts are created by invitation. Administrative accounts require two-factor authentication.</p>
        </form>
      </div>
    </main>
  );
}
