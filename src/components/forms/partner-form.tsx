"use client";

import { useActionState } from "react";
import { submitPartnerApplication, type FormState } from "@/app/actions/public";
import { AREA_OPTIONS, CheckGroup, Field, FormStatus, Honeypot, SERVICE_OPTIONS, Select } from "./fields";

const YN: [string, string][] = [["yes", "Yes"], ["no", "No"]];

export function PartnerForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitPartnerApplication, null);
  const e = state?.errors ?? {};
  if (state?.ok) return <FormStatus state={state} />;
  return (
    <form action={action} className="relative space-y-8" noValidate>
      <Honeypot />
      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold">Business</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="legalBusinessName" label="Legal business name" error={e.legalBusinessName} hint="As registered with the Florida Division of Corporations"><input id="legalBusinessName" name="legalBusinessName" className="field" required /></Field>
          <Field name="dba" label="DBA (optional)" error={e.dba}><input id="dba" name="dba" className="field" /></Field>
          <Field name="contactName" label="Contact name" error={e.contactName}><input id="contactName" name="contactName" className="field" required /></Field>
          <Field name="email" label="Business email" error={e.email}><input id="email" name="email" type="email" className="field" required /></Field>
          <Field name="phone" label="Business phone" error={e.phone}><input id="phone" name="phone" type="tel" className="field" required /></Field>
          <Field name="websiteUrl" label="Website (optional)" error={e.websiteUrl}><input id="websiteUrl" name="websiteUrl" className="field" /></Field>
          <Field name="yearsInBusiness" label="Years in business" error={e.yearsInBusiness}><input id="yearsInBusiness" name="yearsInBusiness" inputMode="numeric" className="field" required /></Field>
          <Field name="employeeCount" label="Number of employees" error={e.employeeCount}><input id="employeeCount" name="employeeCount" inputMode="numeric" className="field" required /></Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold">Services &amp; coverage</legend>
        <CheckGroup name="serviceCategories" legend="Services you provide" options={SERVICE_OPTIONS} error={e.serviceCategories} />
        <CheckGroup name="coverageAreas" legend="Areas you cover" options={AREA_OPTIONS} error={e.coverageAreas} />
        <Field name="commercialExperience" label="Commercial experience" error={e.commercialExperience} hint="Types of commercial properties you currently service and for how long">
          <textarea id="commercialExperience" name="commercialExperience" rows={4} className="field" required />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="capacityDescription" label="Capacity (optional)" error={e.capacityDescription} hint="e.g., crews available, sq ft per night"><textarea id="capacityDescription" name="capacityDescription" rows={3} className="field" /></Field>
          <Field name="availability" label="Availability (optional)" error={e.availability} hint="Days/hours you can take new work"><textarea id="availability" name="availability" rows={3} className="field" /></Field>
        </div>
        <Field name="equipment" label="Equipment (optional)" error={e.equipment}><textarea id="equipment" name="equipment" rows={2} className="field" placeholder="Floor machines, backpack vacuums, vehicles…" /></Field>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold">Insurance, licenses &amp; references</legend>
        <p className="text-sm text-stone-600">Don&apos;t upload documents or tax/banking details here. If we move forward, we&apos;ll request certificates through a secure process.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="hasGeneralLiability" label="Do you carry general liability insurance?" error={e.hasGeneralLiability}><Select name="hasGeneralLiability" options={YN} /></Field>
          <Field name="hasWorkersComp" label="Workers' compensation" error={e.hasWorkersComp}><Select name="hasWorkersComp" options={[["yes","Yes, we carry coverage"],["exempt","Exempt (state exemption)"],["no","No"]]} /></Field>
          <Field name="insuranceCarrier" label="Insurance carrier (optional)" error={e.insuranceCarrier}><input id="insuranceCarrier" name="insuranceCarrier" className="field" /></Field>
          <Field name="licenses" label="Licenses / local business tax receipts (optional)" error={e.licenses}><input id="licenses" name="licenses" className="field" /></Field>
        </div>
        <Field name="references" label="Commercial references (optional)" error={e.references} hint="Business name and contact for 2–3 current commercial clients who agreed to be contacted"><textarea id="references" name="references" rows={3} className="field" /></Field>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold">Working together</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="preferredContractSize" label="Preferred monthly contract size" error={e.preferredContractSize}><Select name="preferredContractSize" options={[["under_1k","Under $1,000/mo"],["1k_5k","$1,000–$5,000/mo"],["5k_15k","$5,000–$15,000/mo"],["15k_plus","$15,000+/mo"],["any","Any"]]} /></Field>
          <Field name="paymentTermsPreference" label="Payment terms preference" error={e.paymentTermsPreference}><Select name="paymentTermsPreference" options={[["net_15","Net 15"],["net_30","Net 30"],["net_45","Net 45"],["flexible","Flexible"]]} /></Field>
          <Field name="ownsEquipmentAndSetsOwnMethods" label="Do you supply your own equipment and direct how your crews work?" error={e.ownsEquipmentAndSetsOwnMethods}><Select name="ownsEquipmentAndSetsOwnMethods" options={YN} /></Field>
          <Field name="servesOtherClients" label="Do you currently serve other commercial clients?" error={e.servesOtherClients}><Select name="servesOtherClients" options={YN} /></Field>
        </div>
      </fieldset>
      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input type="checkbox" name="attestation" className="mt-1 accent-navy-900" required />
        <span>The information above is accurate. I understand submitting this application does not create a contract or guarantee work.</span>
      </label>
      {e.attestation && <p role="alert" className="text-xs text-bad">{e.attestation}</p>}
      <FormStatus state={state} />
      <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Submitting…" : "Submit application"}</button>
    </form>
  );
}
