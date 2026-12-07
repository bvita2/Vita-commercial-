"use client";

import { useActionState } from "react";
import { createProspect, type ActionState } from "@/app/actions/command";
import { FormStatus } from "@/components/forms/fields";

export function ProspectForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createProspect, null);
  return (
    <form action={action} className="space-y-3 text-sm">
      <input name="companyName" placeholder="Company name" className="field" required />
      <select name="segment" className="field" defaultValue="property_manager">
        {["property_manager", "office", "retail_center", "hoa", "apartment", "hotel", "warehouse", "industrial", "local_business", "government", "other"].map((s) => (
          <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
        ))}
      </select>
      <input name="websiteUrl" placeholder="Website (https://…)" className="field" />
      <div className="grid grid-cols-2 gap-2">
        <input name="city" placeholder="City" className="field" />
        <input name="county" placeholder="County" className="field" />
      </div>
      <input name="source" placeholder="Where found (e.g., company website)" className="field" required />
      <input name="sourceUrl" placeholder="Source URL" className="field" />
      <textarea name="notes" placeholder="Notes" rows={2} className="field" />
      <FormStatus state={state} />
      <button className="btn-primary w-full !py-2" disabled={pending}>Add prospect</button>
    </form>
  );
}
