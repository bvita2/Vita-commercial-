import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { SERVICE_AREAS } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.siteUrl.replace(/\/$/, "");
  const paths = ["", "/services", "/services/commercial-cleaning", "/industries", "/service-areas", "/partners", "/about", "/request-proposal", ...SERVICE_AREAS.map((a) => `/service-areas/${a.slug}`)];
  return paths.map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly", priority: p === "" ? 1 : 0.7 }));
}
