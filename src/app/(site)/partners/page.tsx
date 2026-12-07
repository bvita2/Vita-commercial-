import type { Metadata } from "next";
import { PageHero } from "@/components/site/chrome";
import { PartnerForm } from "@/components/forms/partner-form";

export const metadata: Metadata = {
  title: "Become a Service Partner",
  description: "Established Central Florida commercial cleaning companies: apply to receive commercial work opportunities from Vita Commercial.",
  alternates: { canonical: "/partners" },
};

export default function Partners() {
  return (
    <>
      <PageHero eyebrow="Service partners" title="Become a Service Partner">
        We work with established, independent local service businesses that already have the crews, equipment, insurance, and commercial
        experience to do excellent work.
      </PageHero>
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3">
          {[
            ["What you get", "Access to commercial opportunities we source, written scopes, and a single point of contact for the customer relationship."],
            ["What we look for", "Florida-registered business, general liability coverage, workers' comp where required, commercial references, and reliable capacity."],
            ["How it works", "Apply → review → document verification → invitations to quote on specific jobs. You set your price; nothing is binding until both sides sign."],
          ].map(([t, d]) => (
            <div key={t}>
              <h2 className="font-semibold">{t}</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-5 py-14">
        <PartnerForm />
      </section>
    </>
  );
}
