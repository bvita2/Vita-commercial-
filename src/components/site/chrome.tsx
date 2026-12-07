import Link from "next/link";
import Image from "next/image";
import { ArrowRight, UserRound } from "lucide-react";
import { PHOTOS, type PhotoKey } from "@/lib/photos";
import { PRIMARY_NAV, site } from "@/lib/site";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <svg viewBox="0 0 40 32" className="h-8 w-10" aria-hidden>
        <path d="M2 2h9l9 20 9-20h9L24 30h-8z" fill="#d9ad55" />
        <path d="M11 2l9 20-4 8L2 2z" fill="#a57a2c" />
      </svg>
      <span className="leading-none">
        <span className={`font-display block text-xl font-extrabold tracking-wide ${light ? "text-white" : "text-navy-900"}`}>VITA</span>
        <span className={`block text-[9px] font-medium tracking-[0.42em] ${light ? "text-stone-300" : "text-stone-600"}`}>COMMERCIAL</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-navy-950 text-white shadow-sm">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-5">
        <Logo light />
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm text-stone-200 lg:flex">
          {PRIMARY_NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-brass-500">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/sign-in" className="hidden items-center gap-2 rounded-md border border-stone-400 px-4 py-2 text-sm hover:border-white sm:inline-flex">
            <UserRound className="h-4 w-4" aria-hidden /> Sign In
          </Link>
          <Link href="/request-proposal" className="btn-gold whitespace-nowrap !px-3 !py-2 sm:!px-4">
            <span className="sm:hidden">Get a Proposal</span><span className="hidden sm:inline">Request a Proposal</span> <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      <nav aria-label="Primary mobile" className="flex gap-5 overflow-x-auto border-t border-navy-800 px-5 py-2 text-sm text-stone-200 lg:hidden">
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
            {site.email && <li><a href={`mailto:${site.email}`}>{site.email}</a></li>}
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
 * Photo slot. Renders a licensed photo once its file is registered in
 * src/lib/photos.ts; until then, a neutral architectural placeholder.
 * Never use images that imply our own crews, clients or completed jobs.
 */
export function PhotoSlot({ photo, label, className = "", priority = false }: { photo?: PhotoKey; label: string; className?: string; priority?: boolean }) {
  const src = photo ? PHOTOS[photo] : null;
  if (src) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image src={src} alt={label} fill priority={priority} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${label} (photo placeholder)`}
      className={`relative overflow-hidden bg-navy-800 ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
      }}
    >
      <span className="absolute right-4 top-3 text-[10px] uppercase tracking-[0.14em] text-stone-500">Photo: {label}</span>
    </div>
  );
}

export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="bg-navy-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 md:py-20">
        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-stone-300">
          <span className="h-0.5 w-10 bg-brass-500" aria-hidden />{eyebrow}
        </p>
        <h1 className="font-display mt-4 max-w-3xl text-4xl font-extrabold leading-tight md:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-lg leading-8 text-stone-300">{children}</div>}
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="bg-navy-900 text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold md:text-3xl">Tell us about your property.</h2>
          <p className="mt-2 text-stone-300">We&apos;ll review your scope and respond with next steps — no obligation.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/request-proposal" className="btn-gold">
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
