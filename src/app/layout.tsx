import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800.css";
import "./globals.css";
import { env } from "@/lib/env";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `${site.name} | Commercial Facility Services in Central Florida`, template: `%s | ${site.name}` },
  description: site.subhead,
  openGraph: { siteName: site.name, type: "website", locale: "en_US" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
