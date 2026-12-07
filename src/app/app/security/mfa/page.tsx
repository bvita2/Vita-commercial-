import { requireStaff } from "@/lib/auth";
import { MfaSetup } from "./mfa-setup";

export const dynamic = "force-dynamic";

export default async function MfaPage() {
  await requireStaff({ allowWithoutMfa: true });
  return (
    <main className="grid min-h-screen place-items-center bg-stone-100 px-5">
      <div className="w-full max-w-md rounded-md border border-stone-200 bg-white p-7">
        <h1 className="text-xl font-semibold">Two-factor authentication required</h1>
        <p className="mt-2 text-sm text-stone-600">Founder and admin accounts must use an authenticator app before accessing the command center.</p>
        <MfaSetup />
      </div>
    </main>
  );
}
