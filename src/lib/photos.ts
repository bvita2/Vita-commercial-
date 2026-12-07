/**
 * Licensed photography registry. Drop files in /public/images and set the path.
 * Until a path is set, PhotoSlot shows a neutral placeholder (no fake imagery).
 * Use only photos you own or have licensed (e.g., Unsplash/Pexels license, or
 * your own shots of properties you have permission to photograph).
 */
export const PHOTOS = {
  hero: null as string | null, // e.g. "/images/hero-office-building.jpg" — modern Central Florida office exterior at dusk
  office: null as string | null, // office lobby / elevator bank
  retail: null as string | null, // shopping center storefronts
  multifamily: null as string | null, // apartment / HOA building
  cleaning: null as string | null, // janitorial work in a commercial interior
  skyline: null as string | null, // Orlando skyline at dusk (footer band)
};
export type PhotoKey = keyof typeof PHOTOS;
