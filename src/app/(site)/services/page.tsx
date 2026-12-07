import Link from "next/link";
import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/chrome";

export const metadata: Metadata = {
  title: "Services",
  description: "Commercial cleaning and janitorial services in Central Florida, coordinated by Vita Commercial.",
};

const PLANNED = ["Pressure washing", "Window cleaning", "Parking lot sweeping", "Grounds maintenance", "Property maintenance coordination"];

export default function Services() {
  return (
    <>
      <PageHero eyebrow="Services" title="Facility services, coordinated through one partner.">
        We are launching with commercial cleaning. We add a service only after we have qualified local providers to deliver it well.
      </PageHero>
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-8 md:grid-cols-2">
          <Link href="/services/commercial-cleaning" className="group rounded-sm border border-stone-300 bg-white p-8 hover:border-navy-900">
            <p className="eyebrow">Available now</p>
            <h2 className="mt-2 text-2xl font-semibold">Commercial cleaning &amp; janitorial</h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              Recurring nightly, weekly, or custom-frequency cleaning for offices, retail, medical offices, HOAs and light industrial facilities.
            </p>
            <span className="mt-5 inline-block text-sm font-semibold underline decoration-brass-500 underline-offset-4">Learn more →</span>
          </Link>
          <div className="rounded-sm border border-dashed border-stone-300 p-8">
            <p className="eyebrow !text-stone-500">Planned</p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-700">Additional services</h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              Not yet offered. If you need one of these alongside cleaning, mention it in your proposal request and we&apos;ll tell you honestly whether we can help.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {PLANNED.map((p) => (
                <li key={p} className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-600">{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
