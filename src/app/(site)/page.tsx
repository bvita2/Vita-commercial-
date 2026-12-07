import Link from "next/link";
import { CtaBand, JsonLd, PhotoSlot } from "@/components/site/chrome";
import { INDUSTRIES, SERVICE_AREAS, site } from "@/lib/site";
import { env } from "@/lib/env";

const STEPS = [
  { n: "01", t: "Scope", d: "We walk the property, document square footage, frequency, and site rules, and write a clear scope of work." },
  { n: "02", t: "Match", d: "We assign a vetted local service partner with the crew, equipment, and insurance the job requires." },
  { n: "03", t: "Manage", d: "You get one point of contact, one invoice, and scheduled quality inspections against the scope." },
];

export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: site.name,
          url: env.siteUrl,
          description: site.subhead,
          areaServed: SERVICE_AREAS.map((a) => ({ "@type": "City", name: `${a.name}, FL` })),
        }}
      />
      <section className="bg-navy-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-[1.15fr_1fr] md:py-28">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-500">Commercial facility services · {site.region}</p>
            <h1 className="mt-5 text-5xl font-semibold leading-[1.05] md:text-6xl">{site.headline}</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-stone-300">{site.subhead}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/request-proposal" className="inline-flex rounded-md bg-white px-6 py-3 text-sm font-semibold text-navy-900 hover:bg-stone-100">
                Request a Service Proposal
              </Link>
              <Link href="/partners" className="inline-flex rounded-md border border-stone-500 px-6 py-3 text-sm font-semibold text-white hover:border-white">
                Become a Service Partner
              </Link>
            </div>
          </div>
          <PhotoSlot label="Commercial lobby" className="aspect-[4/5] w-full" />
        </div>
      </section>

      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-px bg-stone-200 md:grid-cols-3">
          {[
            ["One point of contact", "Every request, issue, and invoice runs through one coordinator — however many providers are involved."],
            ["Qualified local providers", "Partners are reviewed for business registration, insurance, references, and commercial experience before assignment."],
            ["Documented scopes", "Written scopes of work and inspection checklists, so expectations are clear on both sides."],
          ].map(([t, d]) => (
            <div key={t} className="bg-white p-8">
              <h2 className="text-lg font-semibold">{t}</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <p className="eyebrow">Commercial cleaning</p>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Recurring janitorial service, coordinated end to end.</h2>
            <p className="mt-5 leading-7 text-stone-600">
              We are launching with commercial cleaning for offices, retail, medical offices, community associations, and light industrial
              facilities across Lake and Orange counties. Additional facility services will be added as our partner network grows.
            </p>
            <Link href="/services/commercial-cleaning" className="mt-7 inline-block text-sm font-semibold text-navy-900 underline decoration-brass-500 underline-offset-4">
              Commercial cleaning services →
            </Link>
          </div>
          <PhotoSlot label="Office interior" className="aspect-[16/11] w-full" />
        </div>
      </section>

      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold">A managed model, not a directory.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="border-t-2 border-navy-900 pt-5">
                <span className="text-sm font-semibold text-brass-600">{s.n}</span>
                <h3 className="mt-2 text-xl font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Industries</p>
            <h2 className="mt-3 text-3xl font-semibold">Built for the properties property managers run.</h2>
          </div>
          <Link href="/industries" className="text-sm font-semibold underline decoration-brass-500 underline-offset-4">All industries →</Link>
        </div>
        <div className="mt-10 grid gap-px overflow-hidden rounded-sm border border-stone-200 bg-stone-200 sm:grid-cols-2 lg:grid-cols-3">
          {INDUSTRIES.map((i) => (
            <div key={i.name} className="bg-white p-6">
              <h3 className="font-semibold">{i.name}</h3>
              <p className="mt-1.5 text-sm leading-6 text-stone-600">{i.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16">
          <p className="eyebrow">Service areas</p>
          <h2 className="mt-3 text-3xl font-semibold">Accepting proposal requests in Central Florida.</h2>
          <div className="mt-8 flex flex-wrap gap-3">
            {SERVICE_AREAS.map((a) => (
              <Link key={a.slug} href={`/service-areas/${a.slug}`} className="rounded-full border border-stone-300 px-4 py-2 text-sm hover:border-navy-900">
                {a.name}, FL
              </Link>
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
