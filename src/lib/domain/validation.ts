import { z } from "zod";

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const SERVICE_CATEGORIES = [
  "commercial_cleaning",
  "pressure_washing",
  "window_cleaning",
  "parking_lot_sweeping",
  "landscaping",
  "grounds_maintenance",
  "vacation_rental_cleaning",
  "property_maintenance",
  "pool_maintenance",
  "waste_coordination",
  "facility_management",
  "commercial_supplies",
] as const;

export const SERVICE_AREAS = [
  "clermont",
  "groveland",
  "winter_garden",
  "orlando",
  "lake_county_other",
  "orange_county_other",
  "other_central_florida",
] as const;

const phone = z
  .string()
  .trim()
  .max(30)
  .regex(/^[0-9+().\-\s]{7,30}$/, "Enter a valid phone number")
  .optional()
  .or(z.literal("").transform(() => undefined))
  .transform((v) => v ?? null);

const url = z
  .string()
  .trim()
  .max(300)
  .optional()
  .transform((v) => (v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null))
  .refine((v) => v === null || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(v), "Enter a valid website");

export const proposalRequestSchema = z.object({
  contactName: trimmed(120).min(2, "Name is required"),
  companyName: trimmed(160).min(2, "Company is required"),
  email: z.string().trim().toLowerCase().max(254).email("Enter a valid email"),
  phone,
  role: optionalText(120),
  propertyType: z.enum(["office", "retail", "medical_office", "industrial_warehouse", "hoa_common_area", "apartment_common_area", "hospitality", "government", "other"]),
  serviceArea: z.enum(SERVICE_AREAS),
  propertyAddress: optionalText(300),
  approxSquareFeet: z.coerce.number().int().min(0).max(5_000_000).optional().catch(undefined),
  services: z.array(z.enum(SERVICE_CATEGORIES)).min(1, "Select at least one service").max(12),
  frequency: z.enum(["one_time", "weekly", "2_3_per_week", "daily", "monthly", "not_sure"]),
  desiredStart: optionalText(60),
  details: optionalText(4000),
  consentToContact: z.literal(true, { error: "Consent is required so we can respond" }),
  website: z.string().max(0).optional(), // honeypot — must be empty
});
export type ProposalRequestInput = z.infer<typeof proposalRequestSchema>;

export const partnerApplicationSchema = z.object({
  legalBusinessName: trimmed(200).min(2, "Legal business name is required"),
  dba: optionalText(200),
  contactName: trimmed(120).min(2, "Contact name is required"),
  email: z.string().trim().toLowerCase().max(254).email("Enter a valid email"),
  phone: z.string().trim().regex(/^[0-9+().\-\s]{7,30}$/, "Enter a valid phone number"),
  websiteUrl: url,
  serviceCategories: z.array(z.enum(SERVICE_CATEGORIES)).min(1, "Select at least one service").max(12),
  coverageAreas: z.array(z.enum(SERVICE_AREAS)).min(1, "Select at least one area"),
  yearsInBusiness: z.coerce.number().int().min(0).max(100),
  commercialExperience: trimmed(3000).min(10, "Describe your commercial experience"),
  employeeCount: z.coerce.number().int().min(0).max(100_000),
  capacityDescription: optionalText(2000),
  availability: optionalText(1000),
  equipment: optionalText(2000),
  hasGeneralLiability: z.enum(["yes", "no"]),
  hasWorkersComp: z.enum(["yes", "no", "exempt"]),
  insuranceCarrier: optionalText(160),
  licenses: optionalText(1000),
  references: optionalText(3000),
  preferredContractSize: z.enum(["under_1k", "1k_5k", "5k_15k", "15k_plus", "any"]),
  paymentTermsPreference: z.enum(["net_15", "net_30", "net_45", "flexible"]),
  ownsEquipmentAndSetsOwnMethods: z.enum(["yes", "no"]),
  servesOtherClients: z.enum(["yes", "no"]),
  attestation: z.literal(true, { error: "Please confirm the information is accurate" }),
  website: z.string().max(0).optional(), // honeypot
});
export type PartnerApplicationInput = z.infer<typeof partnerApplicationSchema>;

export const opportunityImportSchema = z.object({
  title: trimmed(300).min(3),
  source: z.enum(["sam_gov", "myfloridamarketplace", "lake_county", "orange_county", "city_of_clermont", "city_of_orlando", "demandstar", "bidnet", "opengov", "other_municipal", "private_referral", "customer_request", "other"]),
  sourceUrl: z.string().trim().url().max(1000),
  solicitationNumber: optionalText(100),
  issuingOrganization: trimmed(200).min(2),
  city: optionalText(100),
  county: optionalText(100),
  state: trimmed(2).default("FL"),
  serviceCategory: z.enum(SERVICE_CATEGORIES).optional().nullable(),
  scopeSummary: optionalText(8000),
  disclosedValueDollars: z.coerce.number().min(0).max(1_000_000_000).optional().catch(undefined),
  estimatedValueDollars: z.coerce.number().min(0).max(1_000_000_000).optional().catch(undefined),
  submissionDeadline: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? easternLocalToISO(v) : null))
    .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "Invalid date"),
  contractDurationMonths: z.coerce.number().int().min(0).max(240).optional().catch(undefined),
  requiredExperienceYears: z.coerce.number().int().min(0).max(50).optional().catch(undefined),
  insuranceRequirements: optionalText(2000),
  licensingRequirements: optionalText(2000),
  bondingRequired: z.enum(["yes", "no", "unknown"]).default("unknown"),
  mandatorySiteVisit: z.enum(["yes", "no", "unknown"]).default("unknown"),
  siteVisitAt: optionalText(60),
  subcontracting: z.enum(["permitted", "permitted_with_approval", "limited", "prohibited", "unknown"]).default("unknown"),
  subcontractingLimitPct: z.coerce.number().min(0).max(100).optional().catch(undefined),
  paymentTermsDays: z.coerce.number().int().min(0).max(365).optional().catch(undefined),
  requiredDocuments: optionalText(3000),
  procurementContact: optionalText(500),
});
export type OpportunityImportInput = z.infer<typeof opportunityImportSchema>;

/**
 * Converts a wall-clock "YYYY-MM-DDTHH:mm" in America/New_York (procurement
 * deadlines are local) to a UTC ISO string, independent of server timezone.
 */
export function easternLocalToISO(local: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return local.includes("T") || local.includes("Z") ? new Date(local).toISOString() : "invalid";
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (t: number) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(t))
      .reduce<Record<string, number>>((a, p) => (p.type !== "literal" ? { ...a, [p.type]: Number(p.value) } : a), {});
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - t;
  };
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t);
  return new Date(t).toISOString();
}

/** Helper for FormData with repeated checkbox names. */
export function formDataToObject(fd: FormData, arrayKeys: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (arrayKeys.includes(key)) out[key] = fd.getAll(key).map(String);
    else {
      const v = fd.get(key);
      out[key] = typeof v === "string" ? v : undefined;
    }
  }
  for (const k of arrayKeys) if (!(k in out)) out[k] = [];
  return out;
}

export function checkbox(v: unknown): boolean {
  return v === "on" || v === "true" || v === true;
}
