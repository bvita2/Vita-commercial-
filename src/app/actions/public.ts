"use server";

import { isSupabaseConfigured } from "@/lib/env";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/server";
import { formDataToObject, partnerApplicationSchema, proposalRequestSchema } from "@/lib/domain/validation";

export type FormState = { ok: boolean; message?: string; errors?: Record<string, string> } | null;

function flatten(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

async function guard(kind: string): Promise<FormState | string> {
  const ip = await clientIpHash();
  if (!rateLimit(`${kind}:${ip}`, 5, 60 * 60 * 1000)) {
    return { ok: false, message: "Too many submissions from this network. Please try again later or email us." };
  }
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Never pretend a submission succeeded.
    return { ok: false, message: "Online submissions are not connected yet. Please email us directly." };
  }
  return ip;
}

export async function submitProposalRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you." }; // honeypot: silently drop bots
  const raw = formDataToObject(fd, ["services"]);
  raw.consentToContact = raw.consentToContact === "on";
  const parsed = proposalRequestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error.issues), message: "Please correct the highlighted fields." };

  const g = await guard("proposal");
  if (typeof g !== "string") return g;
  const v = parsed.data;
  const db = createServiceClient();
  const { data, error } = await db
    .from("proposal_requests")
    .insert({
      contact_name: v.contactName,
      company_name: v.companyName,
      email: v.email,
      phone: v.phone,
      role: v.role,
      property_type: v.propertyType,
      service_area: v.serviceArea,
      property_address: v.propertyAddress,
      approx_square_feet: v.approxSquareFeet ?? null,
      services: v.services,
      frequency: v.frequency,
      desired_start: v.desiredStart,
      details: v.details,
      consent_to_contact: true,
      submitter_ip_hash: g,
    })
    .select("id")
    .single();
  if (error) {
    console.error("proposal_request insert failed", error.code);
    return { ok: false, message: "We couldn't save your request. Please try again or email us." };
  }
  await db.rpc("write_audit", { p_action: "proposal_request_received", p_entity: "proposal_requests", p_entity_id: data.id, p_detail: {}, p_label: "public_form" });
  return { ok: true, message: "Thank you — your request was received. We'll follow up by email to schedule next steps." };
}

export async function submitPartnerApplication(_prev: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you." };
  const raw = formDataToObject(fd, ["serviceCategories", "coverageAreas"]);
  raw.attestation = raw.attestation === "on";
  const parsed = partnerApplicationSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: flatten(parsed.error.issues), message: "Please correct the highlighted fields." };

  const g = await guard("partner");
  if (typeof g !== "string") return g;
  const v = parsed.data;
  const db = createServiceClient();
  const { data, error } = await db
    .from("vendor_applications")
    .insert({
      legal_business_name: v.legalBusinessName,
      dba: v.dba,
      contact_name: v.contactName,
      email: v.email,
      phone: v.phone,
      website_url: v.websiteUrl,
      service_categories: v.serviceCategories,
      coverage_areas: v.coverageAreas,
      years_in_business: v.yearsInBusiness,
      commercial_experience: v.commercialExperience,
      employee_count: v.employeeCount,
      capacity_description: v.capacityDescription,
      availability: v.availability,
      equipment: v.equipment,
      has_general_liability: v.hasGeneralLiability === "yes",
      workers_comp: v.hasWorkersComp,
      insurance_carrier: v.insuranceCarrier,
      licenses: v.licenses,
      references_text: v.references,
      preferred_contract_size: v.preferredContractSize,
      payment_terms_preference: v.paymentTermsPreference,
      owns_equipment_sets_methods: v.ownsEquipmentAndSetsOwnMethods === "yes",
      serves_other_clients: v.servesOtherClients === "yes",
      submitter_ip_hash: g,
    })
    .select("id")
    .single();
  if (error) {
    console.error("vendor_application insert failed", error.code);
    return { ok: false, message: "We couldn't save your application. Please try again or email us." };
  }
  await db.rpc("write_audit", { p_action: "partner_application_received", p_entity: "vendor_applications", p_entity_id: data.id, p_detail: {}, p_label: "public_form" });
  return { ok: true, message: "Thank you — your application was received. We review applications in order and will contact you about next steps." };
}
