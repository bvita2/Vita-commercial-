import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export type Role = "founder" | "admin" | "staff" | "customer" | "vendor";
export interface SessionUser {
  id: string;
  email: string | null;
  role: Role;
  organizationId: string;
  aal: "aal1" | "aal2" | null;
}

/** Requires an internal staff user. Founders/admins must have completed MFA (AAL2). */
export async function requireStaff(opts: { allowWithoutMfa?: boolean } = {}): Promise<SessionUser> {
  if (!isSupabaseConfigured()) redirect("/sign-in?error=not_configured");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");
  const { data: profile } = await supabase.from("profiles").select("role, organization_id").eq("id", user.id).single();
  if (!profile || !["founder", "admin", "staff"].includes(profile.role)) redirect("/sign-in?error=forbidden");
  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const aal = (aalData?.currentLevel ?? null) as SessionUser["aal"];
  if (!opts.allowWithoutMfa && ["founder", "admin"].includes(profile.role) && aal !== "aal2") {
    redirect("/app/security/mfa");
  }
  return { id: user.id, email: user.email ?? null, role: profile.role as Role, organizationId: profile.organization_id, aal };
}
