import Link from "next/link";
import {
  ArrowRight, Building2, CalendarCheck, Check, ClipboardCheck, Droplets, Handshake, MapPin, PanelsTopLeft,
  SprayCan, Trash2, Trees, Waves, Wrench,
} from "lucide-react";
import { CtaBand, JsonLd, PhotoSlot } from "@/components/site/chrome";
import { SERVICE_AREAS, site } from "@/lib/site";
import { env } from "@/lib/env";
import type { PhotoKey } from "@/lib/photos";

/** Only commercial cleaning is offered today; the rest are shown as planned, not as current capabilities. */
const SERVICES = [
  { name: "Commercial Cleaning", icon: SprayCan, href: "/services/commercial-cleaning", live: true },
  { name: "Landscaping & Grounds", icon: Trees },
  { name: "Pressure Washing", icon: Droplets },
  { name: "Window Cleaning", icon: PanelsTopLeft },
  { name: "Property Maintenance", icon: Wrench },
  { name: "Pool Maintenance", icon: Waves },
  { name: "Waste Management", icon: Trash2 },
  { name: "Facility Services", icon: Building2 },
];

const TRUST = [
  { icon: Handshake, text: ["Qualified", "Service Providers"] },
  { icon: CalendarCheck, text: ["Flexible", "Service Programs"] },
  { icon: ClipboardCheck, text: ["Documented Scopes", "& Inspections"] },
];

const CARDS: { title: string; photo: PhotoKey; href: string }[] = [
  { title: "Office & Commercial", photo: "office", href: "/industries" },
  { title: "Retail & Shopping Centers", photo: "retail", href: "/industries" },
  { title: "Multi-Family & HOA", photo: "multifamily", href: "/industries" },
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

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-y-0 right-0 hidden w-[58%] md:block">
          <PhotoSlot photo="hero" label="Commercial office building" priority className="h-full w-full" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-[40%] hidden w-[22%] md:block" style={{ background: "linear-gradient(90deg, #0b1622, rgba(11,22,34,0))" }} />
        <div className="relative mx-auto max-w-7xl px-5 py-16 md:py-24">
          <div className="max-w-xl">
            <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-stone-200">
              <span className="h-0.5 w-10 bg-brass-500" aria-hidden /> Commercial facility services
            </p>
            <h1 className="font-display mt-5 text-5xl font-extrabold leading-[1.05] md:text-6xl">{site.headline}</h1>
            <p className="mt-5 text-lg leading-8 text-stone-200">{site.subhead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/request-proposal" className="btn-gold">Request a Service Proposal <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              <Link href="/partners" className="inline-flex items-center rounded-md border border-stone-300 px-6 py-3 text-sm font-semibold hover:border-white">
                Become a Service Partner
              </Link>
            </div>
            <ul className="mt-10 flex flex-col gap-y-4 sm:flex-row sm:flex-wrap text-[13px] text-stone-200 lg:flex-nowrap">
              {TRUST.map(({ icon: Icon, text }, i) => (
                <li key={text[0]} className={`flex shrink-0 items-center gap-2.5 pr-5 ${i ? "sm:border-l sm:border-navy-700 sm:pl-5" : ""}`}>
                  <Icon className="h-8 w-8 text-brass-500" strokeWidth={1.5} aria-hidden />
                  <span className="leading-tight">{text[0]}<br />{text[1]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Service strip */}
      <section className="border-b border-stone-200 bg-white" aria-label="Services">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 py-5 sm:grid-cols-4 lg:grid-cols-8">
          {SERVICES.map(({ name, icon: Icon, href, live }) => {
            const inner = (
              <>
                <Icon className={`h-8 w-8 shrink-0 ${live ? "text-navy-900" : "text-stone-400"}`} strokeWidth={1.4} aria-hidden />
                <span className="text-sm font-medium leading-tight">
                  {name}
                  {!live && <span className="mt-0.5 block text-[10px] font-normal uppercase tracking-wider text-stone-400">Coming soon</span>}
                </span>
              </>
            );
            return live ? (
              <Link key={name} href={href!} className="flex items-center gap-3 rounded-md bg-brass-100 p-3 text-navy-900">{inner}</Link>
            ) : (
              <div key={name} className="flex items-center gap-3 p-3 text-stone-500">{inner}</div>
            );
          })}
        </div>
      </section>

      {/* Intro + industry cards */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[360px_1fr]">
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight">Professional Facility Services for Central Florida</h2>
          <span className="mt-4 block h-1 w-16 bg-brass-500" aria-hidden />
          <p className="mt-5 leading-7 text-stone-600">
            We help property managers, businesses and organizations maintain clean, well-managed facilities through a vetted network of local service providers.
          </p>
          <ul className="mt-5 space-y-2 text-sm">
            {["Commercial & multi-site service", "Custom service programs", "Local service partner network", "One point of contact & consolidated billing"].map((t) => (
              <li key={t} className="flex items-center gap-2.5"><Check className="h-4 w-4 text-brass-600" strokeWidth={3} aria-hidden />{t}</li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {CARDS.map((c) => (
            <Link key={c.title} href={c.href} className="group relative block overflow-hidden rounded-lg">
              <PhotoSlot photo={c.photo} label={c.title} className="aspect-[4/5] w-full transition duration-300 group-hover:scale-[1.02]" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 pt-16 text-white" style={{ background: "linear-gradient(0deg, rgba(11,22,34,0.92), rgba(11,22,34,0))" }}>
                <span className="font-display text-xl font-bold leading-tight">{c.title}</span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-brass-500 text-brass-500"><ArrowRight className="h-4 w-4" aria-hidden /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16">
          <p className="eyebrow">How it works</p>
          <h2 className="font-display mt-3 max-w-2xl text-3xl font-bold">A managed model, not a directory.</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {[
              ["01", "Scope", "We walk the property and document square footage, frequency, and site rules in a written scope of work."],
              ["02", "Match", "We assign a vetted local service partner with the crew, equipment, and insurance the job requires."],
              ["03", "Manage", "You get one point of contact, one invoice, and scheduled quality inspections against the scope."],
            ].map(([n, t, d]) => (
              <li key={n} className="border-t-2 border-brass-500 pt-5">
                <span className="text-sm font-semibold text-brass-600">{n}</span>
                <h3 className="mt-2 text-xl font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Service area band */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="absolute inset-0 opacity-40"><PhotoSlot photo="skyline" label="Central Florida skyline" className="h-full w-full" /></div>
        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight">Proudly Serving<br />Central Florida</h2>
            <span className="mt-3 block h-1 w-16 bg-brass-500" aria-hidden />
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {[...SERVICE_AREAS.map((a) => ({ name: a.name, href: `/service-areas/${a.slug}` })), { name: "Lake County", href: "/service-areas" }, { name: "Orange County", href: "/service-areas" }].map((a) => (
              <li key={a.name}>
                <Link href={a.href} className="flex items-center gap-2 hover:text-brass-500"><MapPin className="h-4 w-4 text-brass-500" aria-hidden />{a.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
