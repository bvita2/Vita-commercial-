"use client";

import { useActionState } from "react";
import { createOpportunity, type ActionState } from "@/app/actions/command";
import { Field, FormStatus, Select } from "@/components/forms/fields";

const SOURCES: [string, string][] = [
  ["sam_gov", "SAM.gov"], ["myfloridamarketplace", "MyFloridaMarketPlace (VIP)"], ["lake_county", "Lake County Procurement"],
  ["orange_county", "Orange County Procurement (OpenGov)"], ["city_of_clermont", "City of Clermont (OpenGov)"], ["city_of_orlando", "City of Orlando (OpenGov)"],
  ["opengov", "Other OpenGov portal"], ["demandstar", "DemandStar"], ["bidnet", "BidNet Direct"], ["other_municipal", "Other municipal site"],
  ["private_referral", "Private referral"], ["customer_request", "Customer request"], ["other", "Other"],
];
const TRI: [string, string][] = [["unknown", "Unknown"], ["yes", "Yes"], ["no", "No"]];

export function OpportunityForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createOpportunity, null);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="space-y-8 rounded-md border border-stone-200 bg-white p-6">
      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Source (required)</legend>
        <div className="md:col-span-2"><Field name="title" label="Opportunity title" error={e.title}><input id="title" name="title" className="field" required /></Field></div>
        <Field name="source" label="Source" error={e.source}><Select name="source" options={SOURCES} /></Field>
        <Field name="sourceUrl" label="Original source URL" error={e.sourceUrl}><input id="sourceUrl" name="sourceUrl" type="url" className="field" required /></Field>
        <Field name="issuingOrganization" label="Issuing organization" error={e.issuingOrganization}><input id="issuingOrganization" name="issuingOrganization" className="field" required /></Field>
        <Field name="solicitationNumber" label="Solicitation number" error={e.solicitationNumber}><input id="solicitationNumber" name="solicitationNumber" className="field" /></Field>
      </fieldset>
      <fieldset className="grid gap-5 md:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold">Location &amp; category</legend>
        <Field name="city" label="City" error={e.city}><input id="city" name="city" className="field" /></Field>
        <Field name="county" label="County" error={e.county}><input id="county" name="county" className="field" placeholder="Lake" /></Field>
        <Field name="state" label="State" error={e.state}><input id="state" name="state" className="field" defaultValue="FL" maxLength={2} /></Field>
        <Field name="serviceCategory" label="Service category" error={e.serviceCategory}>
          <Select name="serviceCategory" required={false} options={[["commercial_cleaning","Commercial cleaning"],["pressure_washing","Pressure washing"],["window_cleaning","Window cleaning"],["parking_lot_sweeping","Parking lot sweeping"],["landscaping","Landscaping"],["grounds_maintenance","Grounds maintenance"],["property_maintenance","Property maintenance"],["pool_maintenance","Pool maintenance"],["waste_coordination","Waste coordination"],["facility_management","Facility management"]]} />
        </Field>
        <div className="md:col-span-2"><Field name="scopeSummary" label="Scope of work (summary, from the solicitation)" error={e.scopeSummary}><textarea id="scopeSummary" name="scopeSummary" rows={3} className="field" /></Field></div>
      </fieldset>
      <fieldset className="grid gap-5 md:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold">Dates &amp; value</legend>
        <Field name="submissionDeadline" label="Submission deadline (Eastern)" error={e.submissionDeadline}><input id="submissionDeadline" name="submissionDeadline" type="datetime-local" className="field" /></Field>
        <Field name="contractDurationMonths" label="Contract duration (months)" error={e.contractDurationMonths}><input id="contractDurationMonths" name="contractDurationMonths" inputMode="numeric" className="field" /></Field>
        <Field name="paymentTermsDays" label="Payment terms (net days)" error={e.paymentTermsDays}><input id="paymentTermsDays" name="paymentTermsDays" inputMode="numeric" className="field" /></Field>
        <Field name="disclosedValueDollars" label="Disclosed value ($)" hint="Only if stated in the solicitation" error={e.disclosedValueDollars}><input id="disclosedValueDollars" name="disclosedValueDollars" inputMode="decimal" className="field" /></Field>
        <Field name="estimatedValueDollars" label="Our estimate ($)" hint="Labeled as an estimate everywhere" error={e.estimatedValueDollars}><input id="estimatedValueDollars" name="estimatedValueDollars" inputMode="decimal" className="field" /></Field>
      </fieldset>
      <fieldset className="grid gap-5 md:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold">Requirements &amp; restrictions</legend>
        <Field name="subcontracting" label="Subcontracting" error={e.subcontracting}>
          <Select name="subcontracting" defaultValue="unknown" options={[["unknown","Not yet verified"],["permitted","Permitted"],["permitted_with_approval","Permitted with owner approval"],["limited","Limited (% cap)"],["prohibited","Prohibited"]]} />
        </Field>
        <Field name="subcontractingLimitPct" label="Max % subcontracted (if limited)" error={e.subcontractingLimitPct}><input id="subcontractingLimitPct" name="subcontractingLimitPct" inputMode="numeric" className="field" /></Field>
        <Field name="requiredExperienceYears" label="Required experience (years)" error={e.requiredExperienceYears}><input id="requiredExperienceYears" name="requiredExperienceYears" inputMode="numeric" className="field" /></Field>
        <Field name="bondingRequired" label="Bonding required" error={e.bondingRequired}><Select name="bondingRequired" defaultValue="unknown" options={TRI} /></Field>
        <Field name="mandatorySiteVisit" label="Mandatory site visit" error={e.mandatorySiteVisit}><Select name="mandatorySiteVisit" defaultValue="unknown" options={TRI} /></Field>
        <Field name="siteVisitAt" label="Site visit date/time" error={e.siteVisitAt}><input id="siteVisitAt" name="siteVisitAt" className="field" /></Field>
        <div className="md:col-span-3 grid gap-5 md:grid-cols-2">
          <Field name="insuranceRequirements" label="Insurance requirements" error={e.insuranceRequirements}><textarea id="insuranceRequirements" name="insuranceRequirements" rows={2} className="field" /></Field>
          <Field name="licensingRequirements" label="Licensing requirements" error={e.licensingRequirements}><textarea id="licensingRequirements" name="licensingRequirements" rows={2} className="field" /></Field>
          <Field name="requiredDocuments" label="Required documents" error={e.requiredDocuments}><textarea id="requiredDocuments" name="requiredDocuments" rows={2} className="field" /></Field>
          <Field name="procurementContact" label="Procurement contact (as published)" error={e.procurementContact}><textarea id="procurementContact" name="procurementContact" rows={2} className="field" /></Field>
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="confirmNotDuplicate" className="accent-navy-900" /> I checked — this is not a duplicate</label>
      <FormStatus state={state} />
      <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save & score"}</button>
    </form>
  );
}
