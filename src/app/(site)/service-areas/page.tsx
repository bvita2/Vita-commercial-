import Link from "next/link";
import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/chrome";
import { SERVICE_AREAS } from "@/lib/site";

export const metadata: Metadata = { title: "Service Areas", description: "Commercial cleaning proposal requests accepted in Clermont, Groveland, Winter Garden and Orlando, Florida." };

export default function ServiceAreas() {
  return (
    <>
      <PageHero eyebrow="Service areas" title="Lake County and Orange County, Florida.">
        We&apos;re accepting proposal requests in the communities below. Outside these areas? Ask anyway — we&apos;ll tell you if we can serve you.
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-16 md:grid-cols-2">
        {SERVICE_AREAS.map((a) => (
          <Link key={a.slug} href={`/service-areas/${a.slug}`} className="rounded-sm border border-stone-300 bg-white p-8 hover:border-navy-900">
            <p className="eyebrow">{a.county}</p>
            <h2 className="mt-2 text-2xl font-semibold">{a.name}, FL</h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">{a.blurb}</p>
          </Link>
        ))}
      </section>
      <CtaBand />
    </>
  );
}
