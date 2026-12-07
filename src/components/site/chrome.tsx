import Link from "next/link";
import { PRIMARY_NAV, site } from "@/lib/site";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <span className={`grid h-8 w-8 place-items-center rounded-sm text-sm font-bold ${light ? "bg-white text-navy-900" : "bg-navy-900 text-white"}`}>V</span>
      <span className={`text-[15px] font-semibold tracking-tight ${light ? "text-white" : "text-navy-900"}`}>
        Vita <span className="font-normal">Commercial</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-stone-25/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-6 text-sm text-navy-800 lg:flex">
          {PRIMARY_NAV.slice(1).map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-brass-600">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/sign-in" className="hidden text-sm text-navy-800 hover:text-brass-600 sm:inline">
            Sign In
          </Link>
          <Link href="/request-proposal" className="btn-primary !px-4 !py-2">
            Request a Proposal
          </Link>
        </div>
      </div>
      <nav aria-label="Primary mobile" className="flex gap-5 overflow-x-auto border-t border-stone-200 px-5 py-2 text-sm text-navy-800 lg:hidden">
        {PRIMARY_NAV.slice(1).map((n) => (
          <Link key={n.href} href={n.href} className="whitespace-nowrap">
            {n.label}
          </Link>
        ))}
        <Link href="/sign-in" className="whitespace-nowrap sm:hidden">Sign In</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy-950 text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-6 text-stone-400">{site.subhead}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Company</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/services">Services</Link></li>
            <li><Link href="/industries">Industries</Link></li>
            <li><Link href="/service-areas">Service Areas</Link></li>
            <li><Link href="/about">About</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Get started</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/request-proposal">Request a Service Proposal</Link></li>
            <li><Link href="/partners">Become a Service Partner</Link></li>
            <li><Link href="/sign-in">Sign In</Link></li>
            <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-stone-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. Serving {site.region}.</p>
          <p className="space-x-4"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></p>
        </div>
      </div>
    </footer>
  );
}

/**
 * Photo slot. Renders a neutral architectural placeholder until licensed
 * photography is added (see FOUNDER_ACTIONS.md). Never use stock photos that
 * imply these are our crews, clients or completed jobs without labeling.
 */
export function PhotoSlot({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative overflow-hidden rounded-sm bg-navy-800 ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
      }}
    >
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-navy-950/70 to-transparent" />
      <span className="absolute bottom-3 left-4 text-[11px] uppercase tracking-[0.14em] text-stone-400">{label}</span>
    </div>
  );
}

export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-stone-200 bg-white">
      <div className="mx-auto max-w-7xl px-5 py-16 md:py-20">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight md:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-lg leading-8 text-stone-600">{children}</div>}
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="bg-navy-900 text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-semibold md:text-3xl">Tell us about your property.</h2>
          <p className="mt-2 text-stone-300">We&apos;ll review your scope and respond with next steps — no obligation.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/request-proposal" className="inline-flex rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-stone-100">
            Request a Service Proposal
          </Link>
          <Link href="/partners" className="inline-flex rounded-md border border-stone-400 px-5 py-2.5 text-sm font-semibold text-white hover:border-white">
            Become a Service Partner
          </Link>
        </div>
      </div>
    </section>
  );
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
