import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaBand, JsonLd, PageHero } from "@/components/site/chrome";
import { SERVICE_AREAS, site } from "@/lib/site";
import { env } from "@/lib/env";

export function generateStaticParams() {
  return SERVICE_AREAS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = SERVICE_AREAS.find((x) => x.slug === slug);
  if (!a) return {};
  return {
    title: `Commercial Cleaning in ${a.name}, FL`,
    description: `Commercial cleaning and janitorial service proposals for ${a.name}, ${a.county}, Florida properties — coordinated by ${site.name}.`,
    alternates: { canonical: `/service-areas/${a.slug}` },
  };
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = SERVICE_AREAS.find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Commercial cleaning",
          areaServed: { "@type": "City", name: `${a.name}, FL` },
          provider: { "@type": "Organization", name: site.name, url: env.siteUrl },
        }}
      />
      <PageHero eyebrow={`${a.county} · Florida`} title={`Commercial cleaning in ${a.name}, FL`}>
        {a.blurb}
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">Properties we&apos;re set up to quote</h2>
          <ul className="mt-5 space-y-3">
            {a.propertyTypes.map((p) => (
              <li key={p} className="flex gap-3 text-sm">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-brass-500" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-sm border border-stone-300 bg-white p-8">
          <h2 className="text-lg font-semibold">How a proposal works in {a.name}</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-stone-600">
            <li>Send us your property details and the service you need.</li>
            <li>We schedule a walkthrough and confirm the scope in writing.</li>
            <li>We match a qualified local partner and send a priced proposal.</li>
          </ol>
          <Link href="/request-proposal" className="btn-primary mt-6">Request a Service Proposal</Link>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
