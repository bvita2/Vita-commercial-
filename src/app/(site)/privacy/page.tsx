import type { Metadata } from "next";
import { PageHero } from "@/components/site/chrome";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy", robots: { index: false } };

export default function Privacy() {
  return (
    <>
      <PageHero eyebrow="Draft — pending legal review" title="Privacy notice" />
      <section className="mx-auto max-w-3xl space-y-4 px-5 py-12 text-sm leading-7 text-stone-700">
        <p className="rounded-sm border border-amber-300 bg-amber-50 p-3 text-amber-900">This is a draft and has not been reviewed by counsel.</p>
        <p>We collect the information you submit in our proposal request and service partner forms (such as your name, company, email, phone, and property or business details) to respond to you and evaluate a working relationship.</p>
        <p>We do not sell personal information. We share information with service partners only as needed to scope and deliver services you request.</p>
        <p>We keep a hashed (not raw) network identifier with submissions to prevent abuse. Form data is stored with our database provider.</p>
        <p>To ask us to access, correct, or delete your information, or to stop receiving email from us, contact us{site.email ? ` at ${site.email}` : " through the proposal request form"}.</p>
      </section>
    </>
  );
}
