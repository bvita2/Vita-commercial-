import { PageHeader } from "@/components/app/ui";
import { OpportunityForm } from "@/components/app/opportunity-form";

export default function NewOpportunity() {
  return (
    <>
      <PageHeader title="Import opportunity" subtitle="Manual import from an authorized source. Copy facts exactly; leave unknowns blank — they'll be flagged for review." />
      <OpportunityForm />
    </>
  );
}
