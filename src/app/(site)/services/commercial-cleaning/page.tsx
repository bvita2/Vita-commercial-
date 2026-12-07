import Link from "next/link";
import type { Metadata } from "next";
import { CtaBand, JsonLd, PageHero, PhotoSlot } from "@/components/site/chrome";
import { SERVICE_AREAS, site } from "@/lib/site";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Commercial Cleaning & Janitorial Services in Central Florida",
  description:
    "Recurring commercial cleaning for offices, retail, medical offices, HOAs and light industrial properties in Clermont, Groveland, Winter Garden and Orlando.",
  alternates: { canonical: "/services/commercial-cleaning" },
};

const SCOPE = [
  "Restroom cleaning, sanitizing, and restocking",
  "Trash and recycling removal",
  "Vacuuming, sweeping, and mopping of hard floors",
  "Dusting of reachable surfaces, desks, and fixtures",
  "Breakroom and kitchenette cleaning",
  "Lobby, entry, and glass door cleaning",
  "Common-area and amenity space cleaning",
  "Periodic detail tasks scheduled in the scope (e.g., baseboards, vents)",
];

export default function CommercialCleaning() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Commercial cleaning",
          provider: { "@type": "Organization", name: site.name, url: env.siteUrl },
          areaServed: SERVICE_AREAS.map((a) => `${a.name}, FL`),
        }}
      />
      <PageHero eyebrow="Commercial cleaning" title="Commercial cleaning with a documented scope and one accountable coordinator.">
        Recurring janitorial service for Central Florida properties, delivered by qualified local partners and managed by Vita Commercial.
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">Typical scope</h2>
          <p className="mt-3 text-sm leading-6 text-stone-600">Every property is different. Your proposal lists exactly what is included and how often.</p>
          <ul className="mt-6 space-y-3">
            {SCOPE.map((s) => (
              <li key={s} className="flex gap-3 text-sm">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-brass-500" />
                {s}
              </li>
            ))}
          </ul>
        </div>
        <PhotoSlot label="Janitorial service" className="aspect-[4/3] w-full" />
      </section>
      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-3">
          <div>
            <h3 className="font-semibold">Frequencies</h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">Nightly, several times per week, weekly, or a custom schedule around your operating hours.</p>
          </div>
          <div>
            <h3 className="font-semibold">Quality checks</h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">Inspections against the written scope, with issues tracked until they&apos;re resolved.</p>
          </div>
          <div>
            <h3 className="font-semibold">Clear limits</h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              We don&apos;t offer clinical, biohazard, or other specialized cleaning that requires certifications our partners don&apos;t hold.
            </p>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-14">
        <h2 className="text-xl font-semibold">Commercial cleaning by area</h2>
        <div className="mt-5 flex flex-wrap gap-3">
          {SERVICE_AREAS.map((a) => (
            <Link key={a.slug} href={`/service-areas/${a.slug}`} className="rounded-full border border-stone-300 px-4 py-2 text-sm hover:border-navy-900">
              Commercial cleaning in {a.name}
            </Link>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
