import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/chrome";

export const metadata: Metadata = { title: "About", description: "Vita Commercial is a Central Florida commercial facility services company." };

export default function About() {
  return (
    <>
      <PageHero eyebrow="About" title="A new kind of facility services company for Central Florida.">
        Vita Commercial is a founder-led company based in Central Florida. We&apos;re new, and we&apos;d rather tell you that than pretend otherwise.
      </PageHero>
      <section className="mx-auto max-w-3xl space-y-6 px-5 py-16 leading-7 text-stone-700">
        <p>
          Property managers juggle too many vendors. Each one has its own schedule, invoice, and quality standard. We coordinate commercial
          facility services through a network of established local service businesses, so our customers deal with one accountable partner.
        </p>
        <p>
          We focus on the parts customers find hardest to manage: clear written scopes, vetting providers for registration, insurance and
          references, following up on issues, and consolidated billing. Our local partners focus on what they do best — the work itself.
        </p>
        <p>
          We use modern software to keep scopes, schedules, inspections and communication organized. Every proposal, contract, and commitment is
          reviewed and approved by our founder.
        </p>
        <h2 className="pt-4 text-2xl font-semibold text-navy-900">What we won&apos;t do</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Claim experience, certifications, or clients we don&apos;t have.</li>
          <li>Accept work we can&apos;t staff with a qualified partner.</li>
          <li>Offer specialized or licensed trades without verifying the required licenses and insurance.</li>
        </ul>
      </section>
      <CtaBand />
    </>
  );
}
