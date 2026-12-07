"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dedupeKey, findDuplicate } from "@/lib/domain/dedupe";
import { DEFAULT_SCORING_CONFIG, scoreOpportunity } from "@/lib/domain/scoring";
import { OPPORTUNITY_STATUSES, assertOpportunityTransition, type OpportunityStatus } from "@/lib/domain/status";
import { detectInjection } from "@/lib/domain/ai-safety";
import { opportunityImportSchema } from "@/lib/domain/validation";
import { dollarsToCents } from "@/lib/domain/money";
import { factsFromRow, type OpportunityRow } from "@/lib/opportunity-facts";

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string> } | null;

async function scoreAndStore(supabase: Awaited<ReturnType<typeof createClient>>, row: OpportunityRow) {
  const { data: settings } = await supabase.from("automation_settings").select("available_working_capital_cents").single();
  const result = scoreOpportunity(factsFromRow(row), {
    ...DEFAULT_SCORING_CONFIG,
    availableWorkingCapitalCents: settings?.available_working_capital_cents ?? 0,
  });
  await supabase.from("opportunity_scores").insert({
    opportunity_id: row.id,
    score: result.score,
    band: result.band,
    recommendation: result.recommendation,
    factors: result.factors,
    disqualifiers: result.disqualifiers,
    config_version: result.configVersion,
  });
  return result;
}

export async function createOpportunity(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const raw = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, typeof v === "string" && v === "" ? undefined : v]));
  const parsed = opportunityImportSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, errors, message: "Please correct the highlighted fields." };
  }
  const v = parsed.data;
  const supabase = await createClient();

  const candidate = { source: v.source, solicitationNumber: v.solicitationNumber, title: v.title, issuingOrganization: v.issuingOrganization, submissionDeadline: v.submissionDeadline };
  const { data: sameOrg } = await supabase
    .from("opportunities")
    .select("id, source, solicitation_number, title, issuing_organization, submission_deadline")
    .ilike("issuing_organization", v.issuingOrganization)
    .limit(200);
  const dup = findDuplicate(
    candidate,
    (sameOrg ?? []).map((o) => ({ id: o.id, source: o.source, solicitationNumber: o.solicitation_number, title: o.title, issuingOrganization: o.issuing_organization, submissionDeadline: o.submission_deadline })),
  );
  if (dup && fd.get("confirmNotDuplicate") !== "on") {
    return { ok: false, message: `This looks like a ${dup.kind} duplicate of an existing opportunity (id ${dup.existingId}). Check it, or tick "not a duplicate" to save anyway.` };
  }

  const flags = detectInjection([v.title, v.scopeSummary ?? ""].join("\n"));
  const { data: row, error } = await supabase
    .from("opportunities")
    .insert({
      title: v.title,
      source: v.source,
      source_url: v.sourceUrl,
      solicitation_number: v.solicitationNumber,
      dedupe_key: dup ? `${dedupeKey(candidate)}:${Date.now()}` : dedupeKey(candidate),
      issuing_organization: v.issuingOrganization,
      city: v.city,
      county: v.county,
      state: v.state.toUpperCase(),
      service_category: v.serviceCategory ?? null,
      scope_summary: v.scopeSummary,
      disclosed_value_cents: v.disclosedValueDollars !== undefined ? dollarsToCents(v.disclosedValueDollars) : null,
      estimated_value_cents: v.estimatedValueDollars !== undefined ? dollarsToCents(v.estimatedValueDollars) : null,
      estimate_basis: v.estimatedValueDollars !== undefined ? "Manual estimate entered at import" : null,
      submission_deadline: v.submissionDeadline,
      contract_duration_months: v.contractDurationMonths ?? null,
      required_experience_years: v.requiredExperienceYears ?? null,
      insurance_requirements: v.insuranceRequirements,
      licensing_requirements: v.licensingRequirements,
      bonding_required: v.bondingRequired,
      mandatory_site_visit: v.mandatorySiteVisit,
      site_visit_at: v.siteVisitAt,
      subcontracting: v.subcontracting,
      subcontracting_limit_pct: v.subcontractingLimitPct ?? null,
      payment_terms_days: v.paymentTermsDays ?? null,
      required_documents: v.requiredDocuments,
      procurement_contact: v.procurementContact,
      last_verified_at: new Date().toISOString(),
      created_by: user.id,
    })
    .select("*")
    .single();
  if (error || !row) return { ok: false, message: error?.code === "23505" ? "An opportunity with the same solicitation already exists." : "Could not save the opportunity." };
  await scoreAndStore(supabase, row as OpportunityRow);
  if (flags.length) {
    await supabase.rpc("write_audit", { p_action: "untrusted_content_flagged", p_entity: "opportunities", p_entity_id: row.id, p_detail: { flags }, p_label: null });
  }
  revalidatePath("/app/opportunities");
  redirect(`/app/opportunities/${row.id}`);
}

export async function rescoreOpportunity(id: string) {
  await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase.from("opportunities").select("*").eq("id", id).single();
  if (data) await scoreAndStore(supabase, data as OpportunityRow);
  revalidatePath(`/app/opportunities/${id}`);
}

const transitionSchema = z.object({
  id: z.string().uuid(),
  from: z.enum(OPPORTUNITY_STATUSES),
  to: z.enum(OPPORTUNITY_STATUSES),
  note: z.string().max(1000).optional(),
});

export async function transitionOpportunity(fd: FormData) {
  await requireStaff();
  const p = transitionSchema.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  // Gated transitions use the approved approval for this opportunity, if any.
  const gate = { submitted: "submit_binding_bid", contracted: "accept_contract_award", withdrawn: "withdraw_bid" }[p.to as string];
  let approvalId: string | null = null;
  if (gate) {
    const { data: a } = await supabase
      .from("approvals")
      .select("id")
      .eq("subject_type", "opportunity")
      .eq("subject_id", p.id)
      .eq("action_type", gate)
      .eq("status", "approved")
      .order("decided_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    approvalId = a?.id ?? null;
  }
  try {
    assertOpportunityTransition(p.from as OpportunityStatus, p.to as OpportunityStatus, { approvedActionType: approvalId ? gate : null });
  } catch (e) {
    redirect(`/app/opportunities/${p.id}?error=${encodeURIComponent((e as Error).message)}`);
  }
  const { error } = await supabase.rpc("transition_opportunity", { p_id: p.id, p_to: p.to, p_approval_id: approvalId, p_note: p.note || null });
  if (error) redirect(`/app/opportunities/${p.id}?error=${encodeURIComponent(error.message)}`);
  revalidatePath(`/app/opportunities/${p.id}`);
  redirect(`/app/opportunities/${p.id}`);
}

const approvalRequestSchema = z.object({
  actionType: z.enum(["submit_binding_bid", "accept_contract_award", "withdraw_bid"]),
  subjectId: z.string().uuid(),
  summary: z.string().trim().min(3).max(500),
});

export async function requestOpportunityApproval(fd: FormData) {
  const user = await requireStaff();
  const p = approvalRequestSchema.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  const { data: opp } = await supabase.from("opportunities").select("submission_deadline").eq("id", p.subjectId).single();
  await supabase.from("approvals").insert({
    action_type: p.actionType,
    subject_type: "opportunity",
    subject_id: p.subjectId,
    summary: p.summary,
    priority: 1,
    due_at: opp?.submission_deadline ?? null,
    requested_by: user.id,
  });
  revalidatePath(`/app/opportunities/${p.subjectId}`);
  revalidatePath("/app/approvals");
}

const decisionSchema = z.object({ id: z.string().uuid(), decision: z.enum(["approved", "rejected"]), note: z.string().max(1000).optional() });

export async function decideApproval(fd: FormData) {
  const user = await requireStaff();
  if (user.role !== "founder") redirect("/app/approvals?error=Only%20the%20founder%20can%20decide%20approvals");
  const p = decisionSchema.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  const { error } = await supabase.from("approvals").update({ status: p.decision, decision_note: p.note || null }).eq("id", p.id).eq("status", "pending");
  if (error) redirect(`/app/approvals?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/app/approvals");
  revalidatePath("/app");
}

const settingsSchema = z.object({
  killSwitch: z.enum(["on", "off"]),
  dailyLimitDollars: z.coerce.number().min(0).max(1000),
  outreachDailyLimit: z.coerce.number().int().min(0).max(200),
  workingCapitalDollars: z.coerce.number().min(0).max(10_000_000),
});

export async function updateAutomationSettings(fd: FormData) {
  const user = await requireStaff();
  if (!["founder", "admin"].includes(user.role)) redirect("/app/settings?error=forbidden");
  const p = settingsSchema.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  await supabase
    .from("automation_settings")
    .update({
      kill_switch_engaged: p.killSwitch === "on",
      global_daily_cost_limit_cents: dollarsToCents(p.dailyLimitDollars),
      outreach_daily_limit: p.outreachDailyLimit,
      available_working_capital_cents: dollarsToCents(p.workingCapitalDollars),
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    })
    .eq("id", 1);
  await supabase.rpc("write_audit", { p_action: "automation_settings_updated", p_entity: "automation_settings", p_entity_id: "1", p_detail: p, p_label: null });
  revalidatePath("/app/settings");
}

export async function emergencyStop() {
  await requireStaff();
  const supabase = await createClient();
  await supabase.from("automation_settings").update({ kill_switch_engaged: true, updated_at: new Date().toISOString() }).eq("id", 1);
  await supabase.rpc("write_audit", { p_action: "emergency_stop", p_entity: "automation_settings", p_entity_id: "1", p_detail: {}, p_label: null });
  revalidatePath("/app", "layout");
}

const prospectSchema = z.object({
  companyName: z.string().trim().min(2).max(200),
  segment: z.enum(["property_manager", "office", "retail_center", "hoa", "apartment", "hotel", "warehouse", "industrial", "local_business", "government", "other"]),
  websiteUrl: z.string().trim().url().max(300).optional().or(z.literal("").transform(() => undefined)),
  city: z.string().trim().max(100).optional(),
  county: z.string().trim().max(100).optional(),
  source: z.string().trim().min(2).max(200),
  sourceUrl: z.string().trim().url().max(500).optional().or(z.literal("").transform(() => undefined)),
  notes: z.string().trim().max(4000).optional(),
});

export async function createProspect(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const parsed = prospectSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("prospects").insert({
    company_name: v.companyName,
    segment: v.segment,
    website_url: v.websiteUrl ?? null,
    city: v.city || null,
    county: v.county || null,
    source: v.source,
    source_url: v.sourceUrl ?? null,
    notes: v.notes || null,
    owner_id: user.id,
  });
  if (error) return { ok: false, message: "Could not save prospect." };
  revalidatePath("/app/pipeline");
  return { ok: true, message: `Added ${v.companyName}.` };
}

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "researching", "ready_for_outreach", "contacted", "responded", "qualified", "unqualified", "do_not_contact"]),
});

export async function updateProspectStatus(fd: FormData) {
  await requireStaff();
  const p = statusSchema.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  await supabase.from("prospects").update({ status: p.status, updated_at: new Date().toISOString() }).eq("id", p.id);
  revalidatePath("/app/pipeline");
}

const reqStatus = z.object({ id: z.string().uuid(), status: z.enum(["new", "contacted", "qualified", "proposal_in_progress", "declined", "spam"]) });
export async function updateProposalRequestStatus(fd: FormData) {
  await requireStaff();
  const p = reqStatus.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  await supabase.from("proposal_requests").update({ status: p.status }).eq("id", p.id);
  revalidatePath("/app/pipeline");
}

const appToVendor = z.object({ id: z.string().uuid() });
/** Creates a vendor record (status application_received) from an application. Does NOT qualify it. */
export async function convertApplicationToVendor(fd: FormData) {
  await requireStaff();
  const { id } = appToVendor.parse(Object.fromEntries(fd));
  const supabase = await createClient();
  const { data: a } = await supabase.from("vendor_applications").select("*").eq("id", id).single();
  if (!a || a.vendor_id) return;
  const { data: v } = await supabase
    .from("vendors")
    .insert({
      legal_name: a.legal_business_name,
      dba: a.dba,
      status: "application_received",
      email: a.email,
      phone: a.phone,
      website_url: a.website_url,
      service_categories: a.service_categories,
      coverage_areas: a.coverage_areas,
      years_in_business: a.years_in_business,
      employee_count: a.employee_count,
      source: "application",
    })
    .select("id")
    .single();
  if (v) await supabase.from("vendor_applications").update({ vendor_id: v.id }).eq("id", id);
  revalidatePath("/app/partners");
}
