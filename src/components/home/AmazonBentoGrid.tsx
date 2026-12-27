import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import type { CategoryDTO } from "@/types/ecommerce";

interface QuadTile {
  label: string;
  image: string;
  href: string;
  tag?: string;
}

interface BentoCardDef {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  tiles: QuadTile[];
}

export function AmazonBentoGrid({ categories }: { categories: CategoryDTO[] }) {
  const getSubImg = (catSlug: string, subSlug: string) => {
    const cat = categories.find((c) => c.slug === catSlug);
    const sub = cat?.subcategories?.find((s) => s.slug === subSlug);
    return sub?.image || cat?.image || "/images/fallback-product.svg";
  };

  const cards: BentoCardDef[] = [
    {
      title: "Pick up where you left off",
      subtitle: "Flagship Computing & Mobile",
      ctaLabel: "Explore Electronics",
      ctaHref: "/category/electronics",
      tiles: [
        { label: "5G Smartphones", image: getSubImg("electronics", "smartphones"), href: "/category/electronics/smartphones", tag: "Up to 35% off" },
        { label: "OLED Laptops", image: getSubImg("electronics", "laptops"), href: "/category/electronics/laptops", tag: "No-Cost EMI" },
        { label: "4K Monitors", image: getSubImg("electronics", "monitors"), href: "/category/electronics/monitors", tag: "144Hz Pro" },
        { label: "Mirrorless Cameras", image: getSubImg("electronics", "cameras"), href: "/category/electronics/cameras", tag: "Creator Kits" },
      ],
    },
    {
      title: "Up to 55% off | Audio & Gaming",
      subtitle: "Esports & Studio Gear",
      ctaLabel: "Shop Gaming & Audio",
      ctaHref: "/category/gaming",
      tiles: [
        { label: "ANC Headphones", image: getSubImg("audio", "headphones"), href: "/category/audio/headphones", tag: "Hi-Res" },
        { label: "Wireless Earbuds", image: getSubImg("audio", "earbuds"), href: "/category/audio/earbuds", tag: "Spatial" },
        { label: "Mech Keyboards", image: getSubImg("gaming", "keyboards"), href: "/category/gaming/keyboards", tag: "Gasket Mount" },
        { label: "Pro Controllers", image: getSubImg("gaming", "controllers"), href: "/category/gaming/controllers", tag: "Hall Effect" },
      ],
    },
    {
      title: "Revamp your home in style",
      subtitle: "Kitchen & Architectural Living",
      ctaLabel: "Shop Home & Kitchen",
      ctaHref: "/category/home-living",
      tiles: [
        { label: "Espresso Makers", image: getSubImg("kitchen-appliances", "coffee-makers"), href: "/category/kitchen-appliances/coffee-makers", tag: "19-Bar" },
        { label: "Digital Air Fryers", image: getSubImg("kitchen-appliances", "air-fryers"), href: "/category/kitchen-appliances/air-fryers", tag: "Dual Zone" },
        { label: "Designer Lighting", image: getSubImg("home-living", "lighting"), href: "/category/home-living/lighting", tag: "Warm Glow" },
        { label: "600TC Bedding", image: getSubImg("home-living", "bedding"), href: "/category/home-living/bedding", tag: "Egyptian Cotton" },
      ],
    },
    {
      title: "Couture, Horology & Footwear",
      subtitle: "Signature Wardrobe Essentials",
      ctaLabel: "See all luxury offers",
      ctaHref: "/category/watches-accessories",
      tiles: [
        { label: "Chronographs", image: getSubImg("watches-accessories", "watches"), href: "/category/watches-accessories/watches", tag: "Sapphire" },
        { label: "AMOLED Watches", image: getSubImg("watches-accessories", "smartwatches"), href: "/category/watches-accessories/smartwatches", tag: "Titanium" },
        { label: "Leather Jackets", image: getSubImg("mens-fashion", "mens-jackets"), href: "/category/mens-fashion/mens-jackets", tag: "Atelier Edit" },
        { label: "Court Sneakers", image: getSubImg("footwear", "sneakers"), href: "/category/footwear/sneakers", tag: "Limited Drop" },
      ],
    },
  ];

  return (
    <section className="relative z-20 mx-auto max-w-[1440px] px-3 sm:px-6 -mt-12 sm:-mt-20 lg:-mt-24">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 border border-neutral-200 dark:border-white/10 shadow-xl hover:border-neutral-400 dark:hover:border-white/25 transition-all"
          >
            <div>
              <div className="rounded-xl bg-neutral-100 dark:bg-white/5 px-3 py-1.5 mb-3 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-600 dark:text-neutral-300">
                  {card.subtitle}
                </span>
              </div>
              <h2 className="font-editorial text-lg sm:text-xl font-semibold text-neutral-950 dark:text-white leading-snug mb-3">
                {card.title}
              </h2>

              <div className="grid grid-cols-2 gap-2.5">
                {card.tiles.map((t) => (
                  <Link
                    key={t.label}
                    href={t.href}
                    className="group rounded-xl border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12] p-2 hover:border-neutral-400 dark:hover:border-white/30 transition-all"
                  >
                    <div className="aspect-square rounded-lg overflow-hidden mb-1.5 relative">
                      <SmartImage src={t.image} alt={t.label} className="h-full w-full" zoomOnHover />
                      {t.tag && (
                        <span className="absolute left-1 bottom-1 rounded bg-neutral-950/90 text-white dark:bg-white/95 dark:text-neutral-950 px-1.5 py-0.5 text-[9px] font-bold">
                          {t.tag}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-neutral-900 dark:text-neutral-200 truncate">
                      {t.label}
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href={card.ctaHref}
              className="inline-flex items-center gap-1 text-xs font-bold text-neutral-950 dark:text-white hover:underline pt-1"
            >
              {card.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
