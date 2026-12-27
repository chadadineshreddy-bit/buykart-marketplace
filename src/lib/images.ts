import { COLOR_PALETTE } from "@/db/catalog-taxonomy";

export interface ImageRecord {
  key: string;
  url: string;
  alt: string;
  aspectRatio: string;
  sourceType: "local_studio" | "ai_editorial" | "custom_upload";
}

export const HERO_BANNER_PATHS: Record<string, string> = {
  smartphones: "/images/banners/hero-smartphones.jpg",
  laptops: "/images/banners/hero-laptops.jpg",
  fashion: "/images/banners/hero-fashion.jpg",
  watches: "/images/banners/hero-watches.jpg",
  gaming: "/images/banners/hero-gaming.jpg",
  homeKitchen: "/images/banners/hero-home-kitchen.jpg",
  beauty: "/images/banners/hero-beauty.jpg",
  seasonal: "/images/banners/hero-seasonal.jpg",
};

export const FALLBACK_PRODUCT_IMAGE = "/images/fallback-product.svg";
export const FALLBACK_BANNER_IMAGE = "/images/fallback-banner.svg";

export function colorNameToSlug(colorName: string): string {
  return colorName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * Resolves deterministic, category- and subcategory-matched local studio image URLs.
 * Each subcategory has 4 distinct colorway studio renders + 2 additional angle renders,
 * providing 6+ local WebP assets per subcategory (~600+ product studio assets total)
 * that can also be overridden per-product or via the Admin Image Manager.
 */
export function getSubcategoryImageSet(
  categorySlug: string,
  subcategorySlug: string,
  colorName?: string
): { thumbnail: string; gallery: string[] } {
  const safeColor = colorName ? colorNameToSlug(colorName) : colorNameToSlug(COLOR_PALETTE[0].name);
  const baseDir = `/images/products/${categorySlug}/${subcategorySlug}`;
  const primary = `${baseDir}/${safeColor}-front.webp`;
  const angle = `${baseDir}/${safeColor}-angle.webp`;
  const detail = `${baseDir}/studio-detail.webp`;
  const altColor = colorNameToSlug(COLOR_PALETTE[(COLOR_PALETTE.findIndex((c) => colorNameToSlug(c.name) === safeColor) + 2) % 4].name);
  const altView = `${baseDir}/${altColor}-front.webp`;

  return {
    thumbnail: primary,
    gallery: [primary, angle, detail, altView],
  };
}

export function getCategoryTileImage(categorySlug: string): string {
  return `/images/categories/${categorySlug}.webp`;
}

export function getCategoryBannerImage(categorySlug: string): string {
  return `/images/categories/${categorySlug}-banner.webp`;
}
