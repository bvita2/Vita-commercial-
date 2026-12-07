/**
 * Public-site content. Keep claims truthful: Vita Commercial is a new company.
 * Do not add testimonials, client logos, certifications, years-in-business,
 * or headcounts until they are real and documented.
 */
export const site = {
  name: "Vita Commercial",
  headline: "One partner. Every property. Managed.",
  subhead: "Commercial facility services coordinated through a network of qualified local service providers.",
  region: "Central Florida",
  // TODO(founder): add registered business address/phone once obtained (required for outreach compliance).
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null, // hidden until a real address is configured
};

export interface ServiceArea {
  slug: string;
  name: string;
  county: string;
  blurb: string;
  propertyTypes: string[];
}

export const SERVICE_AREAS: ServiceArea[] = [
  {
    slug: "clermont",
    name: "Clermont",
    county: "Lake County",
    blurb:
      "Clermont's growing mix of medical offices, retail centers along State Road 50 and US 27, and community associations needs dependable recurring cleaning.",
    propertyTypes: ["Medical and professional offices", "Retail and shopping centers", "HOA clubhouses and amenity centers"],
  },
  {
    slug: "groveland",
    name: "Groveland",
    county: "Lake County",
    blurb: "Groveland's newer commercial and community properties benefit from a single coordinator for scheduled facility services.",
    propertyTypes: ["Community and amenity centers", "Small office buildings", "Light industrial facilities"],
  },
  {
    slug: "winter-garden",
    name: "Winter Garden",
    county: "Orange County",
    blurb: "From downtown storefronts to office parks near SR 429, Winter Garden properties need consistent, inspected service.",
    propertyTypes: ["Downtown retail and restaurants", "Office parks", "Apartment common areas"],
  },
  {
    slug: "orlando",
    name: "Orlando",
    county: "Orange County",
    blurb: "Orlando-area property managers can consolidate cleaning across multiple sites with one point of contact and one invoice.",
    propertyTypes: ["Multi-tenant office buildings", "Warehouses and distribution", "Hospitality back-of-house"],
  },
];

export const INDUSTRIES = [
  { name: "Commercial property management", text: "One coordinator and one invoice across a portfolio of buildings." },
  { name: "Office buildings", text: "Nightly or weekly janitorial service with documented scopes and inspections." },
  { name: "Retail and shopping centers", text: "Common-area, restroom and storefront cleaning scheduled around business hours." },
  { name: "Medical and professional offices", text: "Routine non-clinical cleaning of waiting areas, offices and restrooms." },
  { name: "HOAs and apartment communities", text: "Clubhouses, fitness rooms, mail areas and amenity spaces." },
  { name: "Warehouses and light industrial", text: "Office, breakroom and restroom cleaning for operating facilities." },
];

export const PRIMARY_NAV = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/industries", label: "Industries" },
  { href: "/service-areas", label: "Service Areas" },
  { href: "/partners", label: "Become a Service Partner" },
  { href: "/about", label: "About" },
];
