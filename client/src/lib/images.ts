/**
 * Seeded event photos, downloaded from Unsplash and served from /images.
 * Each seeded category maps to its closest image; anything without a good
 * match falls back to performance.jpg.
 */
const EVENT_IMAGES: Record<string, string> = {
  music: "/images/music1.jpg",
  conference: "/images/conference.jpg",
  sports: "/images/performance.jpg",
  comedy: "/images/comedy.jpg",
  theatre: "/images/theatre.jpg",
  food: "/images/food1.jpg",
  film: "/images/performance.jpg",
};

const DEFAULT_IMAGE = "/images/performance.jpg";

export function eventImage(category: string): string {
  return EVENT_IMAGES[category] ?? DEFAULT_IMAGE;
}

export const homeHeroImage = "/images/music1.jpg";
export const authImage = "/images/music1.jpg";
