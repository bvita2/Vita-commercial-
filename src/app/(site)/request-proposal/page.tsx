import type { Metadata } from "next";
import { PageHero } from "@/components/site/chrome";
import { ProposalForm } from "@/components/forms/proposal-form";

export const metadata: Metadata = {
  title: "Request a Service Proposal",
  description: "Request a commercial cleaning proposal for your Central Florida property.",
  alternates: { canonical: "/request-proposal" },
};

export default function RequestProposal() {
  return (
    <>
      <PageHero eyebrow="Request a proposal" title="Request a Service Proposal">
        Tell us about your property. We&apos;ll review it, follow up to schedule a walkthrough, and send a written scope and price.
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 lg:grid-cols-[1fr_320px]">
        <ProposalForm />
        <aside className="h-fit rounded-sm border border-stone-200 bg-white p-6 text-sm leading-6 text-stone-600">
          <h2 className="font-semibold text-navy-900">What happens next</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-4">
            <li>We review your request and reply by email.</li>
            <li>We schedule a walkthrough to confirm scope.</li>
            <li>You receive a written proposal. No obligation.</li>
          </ol>
        </aside>
      </section>
    </>
  );
}
