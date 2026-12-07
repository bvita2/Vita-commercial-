import { notFound } from "next/navigation";
import { COMMAND_NAV, Empty, PageHeader } from "@/components/app/ui";

const DESCRIPTIONS: Record<string, string> = {
  "vendor-quotes": "RFQ packages, secure partner quote submission, and side-by-side comparison (price, capacity, insurance, references, compliance).",
  proposals: "Proposal generation from validated requirements and approved pricing, with versioning and approval routing.",
  contracts: "Signed agreements, obligations, amendments and renewal dates.",
  operations: "Service schedules, quality inspections, issues and partner completion reports.",
  finance: "Pricing calculator, scenario analysis and dated cash-flow projections (engine already built and tested).",
  compliance: "Insurance/license expirations, missing documents and contract restrictions.",
  communications: "Customer and partner communications log, outreach drafts and suppression list.",
  "ai-activity": "Agent runs, costs, blocked actions and prompt-injection flags.",
};

export default async function Planned({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const nav = COMMAND_NAV.find((n) => n.href === `/app/${section}`);
  if (!nav?.phase) notFound();
  return (
    <>
      <PageHeader title={nav.label} subtitle={`Planned for Phase ${nav.phase}`} />
      <Empty>{DESCRIPTIONS[section]} Not built yet — see DEVELOPMENT_ROADMAP.md.</Empty>
    </>
  );
}
