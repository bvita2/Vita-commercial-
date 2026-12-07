"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(200),
  next: z.string().regex(/^\/app(\/[\w\-/]*)?$/).catch("/app"),
});

export async function signIn(fd: FormData) {
  if (!isSupabaseConfigured()) redirect("/sign-in?error=not_configured");
  const ip = await clientIpHash();
  if (!rateLimit(`signin:${ip}`, 10, 15 * 60 * 1000)) redirect("/sign-in?error=rate");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) redirect("/sign-in?error=invalid");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) redirect("/sign-in?error=invalid");
  redirect(parsed.data.next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
