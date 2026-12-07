import type { Metadata } from "next";
import { PageHero } from "@/components/site/chrome";

export const metadata: Metadata = { title: "Terms", robots: { index: false } };

export default function Terms() {
  return (
    <>
      <PageHero eyebrow="Draft — pending legal review" title="Website terms" />
      <section className="mx-auto max-w-3xl space-y-4 px-5 py-12 text-sm leading-7 text-stone-700">
        <p className="rounded-sm border border-amber-300 bg-amber-50 p-3 text-amber-900">This is a draft and has not been reviewed by counsel.</p>
        <p>Information on this website is general and does not constitute an offer. Services, pricing, and terms are established only in a written proposal and signed agreement.</p>
        <p>Submitting a proposal request or partner application does not create a contract or obligation for either party.</p>
      </section>
    </>
  );
}
