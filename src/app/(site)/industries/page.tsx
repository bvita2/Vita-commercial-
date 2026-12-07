import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/chrome";
import { INDUSTRIES } from "@/lib/site";

export const metadata: Metadata = { title: "Industries", description: "Commercial cleaning for property managers, offices, retail, HOAs, apartments and warehouses in Central Florida." };

export default function Industries() {
  return (
    <>
      <PageHero eyebrow="Industries" title="For the people responsible for keeping properties running.">
        Property managers and facility owners use one coordinator instead of managing multiple vendors directly.
      </PageHero>
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-px overflow-hidden rounded-sm border border-stone-200 bg-stone-200 md:grid-cols-2">
          {INDUSTRIES.map((i) => (
            <div key={i.name} className="bg-white p-8">
              <h2 className="text-xl font-semibold">{i.name}</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">{i.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-stone-500">
          Government and public-sector buyers: we review each solicitation&apos;s eligibility and subcontracting requirements before responding.
        </p>
      </section>
      <CtaBand />
    </>
  );
}
