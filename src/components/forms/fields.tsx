import type { ReactNode } from "react";

export function Field({ name, label, error, hint, children }: { name: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      {error && <p id={`${name}-error`} role="alert" className="mt-1 text-xs text-bad">{error}</p>}
    </div>
  );
}

export function CheckGroup({ name, legend, options, error }: { name: string; legend: string; options: [string, string][]; error?: string }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(([value, text]) => (
          <label key={value} className="flex items-center gap-2 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm">
            <input type="checkbox" name={name} value={value} className="accent-navy-900" />
            {text}
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-bad">{error}</p>}
    </fieldset>
  );
}

export function Select({ name, options, required = true, defaultValue }: { name: string; options: [string, string][]; required?: boolean; defaultValue?: string }) {
  return (
    <select id={name} name={name} required={required} className="field" defaultValue={defaultValue ?? ""}>
      <option value="" disabled>Select…</option>
      {options.map(([v, t]) => (
        <option key={v} value={v}>{t}</option>
      ))}
    </select>
  );
}

export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

export function FormStatus({ state }: { state: { ok: boolean; message?: string } | null }) {
  if (!state?.message) return null;
  return (
    <div role="status" className={`rounded-md border p-4 text-sm ${state.ok ? "border-ok/40 bg-green-50 text-ok" : "border-bad/30 bg-red-50 text-bad"}`}>
      {state.message}
    </div>
  );
}

export const SERVICE_OPTIONS: [string, string][] = [
  ["commercial_cleaning", "Commercial cleaning / janitorial"],
  ["window_cleaning", "Window cleaning"],
  ["pressure_washing", "Pressure washing"],
  ["parking_lot_sweeping", "Parking lot sweeping"],
  ["landscaping", "Landscaping"],
  ["property_maintenance", "Property maintenance"],
];

export const AREA_OPTIONS: [string, string][] = [
  ["clermont", "Clermont"],
  ["groveland", "Groveland"],
  ["winter_garden", "Winter Garden"],
  ["orlando", "Orlando"],
  ["lake_county_other", "Other Lake County"],
  ["orange_county_other", "Other Orange County"],
  ["other_central_florida", "Other Central Florida"],
];
