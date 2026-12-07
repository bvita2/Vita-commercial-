import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/ui";
import { PricingCalculator } from "@/components/app/pricing-calculator";

export default async function Finance() {
  const supabase = await createClient();
  const { data } = await supabase.from("automation_settings").select("available_working_capital_cents").single();
  return (
    <>
      <PageHeader
        title="Pricing & profitability"
        subtitle="Deterministic, unit-tested calculations in integer cents. Use before any quote: it blocks contracts whose worst-case cash needs exceed what you have."
      />
      <PricingCalculator availableWorkingCapitalCents={data?.available_working_capital_cents ?? 0} />
    </>
  );
}
