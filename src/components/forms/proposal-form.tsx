"use client";

import { useActionState } from "react";
import { submitProposalRequest, type FormState } from "@/app/actions/public";
import { AREA_OPTIONS, CheckGroup, Field, FormStatus, Honeypot, SERVICE_OPTIONS, Select } from "./fields";

export function ProposalForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitProposalRequest, null);
  const e = state?.errors ?? {};
  if (state?.ok) return <FormStatus state={state} />;
  return (
    <form action={action} className="relative space-y-6" noValidate>
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="contactName" label="Your name" error={e.contactName}><input id="contactName" name="contactName" className="field" autoComplete="name" required /></Field>
        <Field name="companyName" label="Company / property" error={e.companyName}><input id="companyName" name="companyName" className="field" autoComplete="organization" required /></Field>
        <Field name="email" label="Work email" error={e.email}><input id="email" name="email" type="email" className="field" autoComplete="email" required /></Field>
        <Field name="phone" label="Phone (optional)" error={e.phone}><input id="phone" name="phone" type="tel" className="field" autoComplete="tel" /></Field>
        <Field name="role" label="Your role (optional)" error={e.role}><input id="role" name="role" className="field" placeholder="Property manager, owner…" /></Field>
        <Field name="propertyType" label="Property type" error={e.propertyType}>
          <Select name="propertyType" options={[["office","Office"],["retail","Retail / shopping center"],["medical_office","Medical / professional office"],["industrial_warehouse","Warehouse / industrial"],["hoa_common_area","HOA common areas"],["apartment_common_area","Apartment common areas"],["hospitality","Hospitality"],["government","Government facility"],["other","Other"]]} />
        </Field>
        <Field name="serviceArea" label="Location" error={e.serviceArea}><Select name="serviceArea" options={AREA_OPTIONS} /></Field>
        <Field name="approxSquareFeet" label="Approx. square feet (optional)" error={e.approxSquareFeet}><input id="approxSquareFeet" name="approxSquareFeet" inputMode="numeric" className="field" /></Field>
      </div>
      <Field name="propertyAddress" label="Property address (optional)" error={e.propertyAddress}><input id="propertyAddress" name="propertyAddress" className="field" autoComplete="street-address" /></Field>
      <CheckGroup name="services" legend="Services needed" options={SERVICE_OPTIONS} error={e.services} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="frequency" label="Frequency" error={e.frequency}>
          <Select name="frequency" options={[["daily","Daily / nightly"],["2_3_per_week","2–3 times per week"],["weekly","Weekly"],["monthly","Monthly"],["one_time","One-time"],["not_sure","Not sure yet"]]} />
        </Field>
        <Field name="desiredStart" label="Desired start (optional)" error={e.desiredStart}><input id="desiredStart" name="desiredStart" className="field" placeholder="e.g., February 2027" /></Field>
      </div>
      <Field name="details" label="Anything else we should know? (optional)" error={e.details}>
        <textarea id="details" name="details" rows={4} className="field" placeholder="Current provider issues, access hours, special areas…" />
      </Field>
      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input type="checkbox" name="consentToContact" className="mt-1 accent-navy-900" required />
        <span>I agree that Vita Commercial may contact me about this request by email or phone.</span>
      </label>
      {e.consentToContact && <p role="alert" className="text-xs text-bad">{e.consentToContact}</p>}
      <FormStatus state={state} />
      <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Sending…" : "Request a Service Proposal"}</button>
    </form>
  );
}
