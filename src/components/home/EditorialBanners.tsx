import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";

export function EditorialWideBanner() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-neutral-200 dark:border-white/10 bg-neutral-950 text-white shadow-xl">
        <div className="grid lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 space-y-4 relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-200">
              <Sparkles className="h-3 w-3" /> Seasonal Editorial • Winter / Archive
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.08]">
              The <span className="italic font-normal text-neutral-300">Monochrome</span> Couture &amp; Tailoring Edit
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-md">
              Architectural trench coats, 100% Supima essentials, Italian leather outerwear, and handloom weaves designed for timeless clarity.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/category/mens-fashion"
                className="inline-flex items-center gap-2 rounded-full bg-white text-neutral-950 px-6 py-2.5 text-xs font-bold hover:bg-neutral-200 transition-colors"
              >
                Men&apos;s Atelier <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/category/womens-fashion"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Women&apos;s Couture
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative h-[280px] sm:h-[360px] lg:h-[400px] overflow-hidden">
            <SmartImage
              src="/images/banners/hero-fashion.jpg"
              alt="Monochrome Couture & Tailoring Edit"
              variant="banner"
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-neutral-950 via-neutral-950/35 to-transparent lg:block hidden" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function EditorialDualBanners({
  variant = "tech",
}: {
  variant?: "tech" | "lifestyle";
}) {
  const pair =
    variant === "tech"
      ? [
          {
            eyebrow: "HOROLOGY STUDIO",
            title: "Precision Measured in",
            italicWord: "Sapphire & Titanium",
            subtitle: "Swiss-movement chronographs and dual-GPS AMOLED smartwatches.",
            cta: "Explore Timepieces",
            href: "/category/watches-accessories",
            image: "/images/banners/hero-watches.jpg",
          },
          {
            eyebrow: "ESPORTS & ACOUSTICS",
            title: "Zero-Latency",
            italicWord: "Performance",
            subtitle: "240Hz OLED rigs, Hall-effect controllers, and planar studio headphones.",
            cta: "Shop Gaming & Audio",
            href: "/category/gaming",
            image: "/images/banners/hero-gaming.jpg",
          },
        ]
      : [
          {
            eyebrow: "BEAUTY ATELIER",
            title: "Clinical Botanicals &",
            italicWord: "Reserve Scents",
            subtitle: "Barrier-repair serums, oud extraits, and ionic styling tools.",
            cta: "Shop Beauty",
            href: "/category/beauty-personal-care",
            image: "/images/banners/hero-beauty.jpg",
          },
          {
            eyebrow: "ARCHITECTURAL LIVING",
            title: "Sculptural Home &",
            italicWord: "Barista Kitchen",
            subtitle: "19-bar espresso stations, digital air fryers, and ambient lighting.",
            cta: "Explore Home & Kitchen",
            href: "/category/kitchen-appliances",
            image: "/images/banners/hero-home-kitchen.jpg",
          },
        ];

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="grid gap-4 md:grid-cols-2">
        {pair.map((card) => (
          <Link
            key={card.eyebrow}
            href={card.href}
            className="group relative overflow-hidden rounded-3xl border border-neutral-200 dark:border-white/10 bg-neutral-950 min-h-[280px] sm:min-h-[320px] flex flex-col justify-end p-7 sm:p-9 shadow-lg"
          >
            <div className="absolute inset-0">
              <SmartImage
                src={card.image}
                alt={card.eyebrow}
                variant="banner"
                className="h-full w-full"
                zoomOnHover
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/20" />
            </div>

            <div className="relative z-10 space-y-2 max-w-md">
              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.24em] text-neutral-300">
                {card.eyebrow}
              </span>
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white leading-tight">
                {card.title}{" "}
                <span className="italic font-normal text-neutral-200">{card.italicWord}</span>
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed">{card.subtitle}</p>
              <span className="inline-flex items-center gap-1.5 pt-2 text-xs font-bold text-white group-hover:translate-x-1 transition-transform">
                {card.cta} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function PriceTierStyleStrip() {
  const tiers = [
    {
      label: "EVERYDAY ICONS",
      title: "Under ₹999",
      sub: "Accessories, grooming & stationery",
      href: "/shop?maxPrice=999",
    },
    {
      label: "CURATED VALUE",
      title: "Under ₹4,999",
      sub: "Fashion, audio & smart essentials",
      href: "/shop?minPrice=1000&maxPrice=4999",
    },
    {
      label: "FLAGSHIP TIER",
      title: "₹25,000+",
      sub: "Workstations, OLED TVs & horology",
      href: "/shop?minPrice=25000&sort=rating",
    },
    {
      label: "ARCHIVE SALE",
      title: "35%+ Off",
      sub: "Verified seasonal markdowns",
      href: "/shop?minDiscount=35&sort=discount",
    },
  ];

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {tiers.map((t) => (
          <Link
            key={t.title}
            href={t.href}
            className="group glass-card rounded-2xl p-5 flex flex-col justify-between gap-3 hover:-translate-y-0.5"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-500 dark:text-neutral-400">
                {t.label}
              </span>
              <h3 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold italic text-neutral-950 dark:text-white">
                {t.title}
              </h3>
              <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{t.sub}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-neutral-900 dark:text-white group-hover:translate-x-1 transition-transform">
              Shop Edit <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
