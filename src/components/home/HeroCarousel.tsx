"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import type { CampaignDTO } from "@/types/ecommerce";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn } from "@/lib/utils";

const EXTRA_BANNERS: CampaignDTO[] = [
  {
    id: "cmp_hero_09",
    type: "hero_banner",
    title: "Studio Reference Hi-Fi & ANC Audio",
    subtitle: "Planar magnetic headphones, lossless spatial earbuds, and 360° wireless bookshelf speakers.",
    badge: "AUDIOPHILE EDIT",
    ctaLabel: "Shop Audio",
    secondaryCtaLabel: "Explore Headphones",
    linkUrl: "/category/audio",
    imageUrl: "/images/banners/hero-audio.jpg",
    accentColor: "#18181B",
    discountText: "Up to 42% Off Hi-Fi Drop",
    freeShippingThreshold: 999,
    startsAt: "2026-12-20T00:00:00.000Z",
    endsAt: "2027-01-15T00:00:00.000Z",
    displayOrder: 9,
    active: true,
    metadata: { secondaryLink: "/category/audio/headphones" },
  },
  {
    id: "cmp_hero_10",
    type: "hero_banner",
    title: "Carbon-Plate Runners & Court Sneakers",
    subtitle: "Nitrogen-infused marathon trainers, Italian calfskin Oxfords, and limited street silhouettes.",
    badge: "FOOTWEAR STUDIO",
    ctaLabel: "Shop Footwear",
    secondaryCtaLabel: "Explore Sneakers",
    linkUrl: "/category/footwear",
    imageUrl: "/images/banners/hero-footwear.jpg",
    accentColor: "#18181B",
    discountText: "Flat 30% Off Performance Line",
    freeShippingThreshold: 999,
    startsAt: "2026-12-20T00:00:00.000Z",
    endsAt: "2027-01-15T00:00:00.000Z",
    displayOrder: 10,
    active: true,
    metadata: { secondaryLink: "/category/footwear/sneakers" },
  },
  {
    id: "cmp_hero_11",
    type: "hero_banner",
    title: "Architectural Lighting & Modular Living",
    subtitle: "Sculptural brass floor lamps, solid teak lounges, and 600-thread-count Egyptian cotton bedding.",
    badge: "INTERIOR ATELIER",
    ctaLabel: "Shop Home & Living",
    secondaryCtaLabel: "Explore Lighting",
    linkUrl: "/category/home-living",
    imageUrl: "/images/banners/hero-living.jpg",
    accentColor: "#18181B",
    discountText: "Up to 45% Off Home Refresh",
    freeShippingThreshold: 999,
    startsAt: "2026-12-20T00:00:00.000Z",
    endsAt: "2027-01-15T00:00:00.000Z",
    displayOrder: 11,
    active: true,
    metadata: { secondaryLink: "/category/home-living/lighting" },
  },
  {
    id: "cmp_hero_12",
    type: "hero_banner",
    title: "Makrolon Polycarbonate & Travel Luggage",
    subtitle: "Silent 360° Hinomoto spinner trunks, ballistic tech backpacks, and full-grain weekenders.",
    badge: "VOYAGER COLLECTION",
    ctaLabel: "Shop Bags & Luggage",
    secondaryCtaLabel: "Explore Suitcases",
    linkUrl: "/category/bags-luggage",
    imageUrl: "/images/banners/hero-travel.jpg",
    accentColor: "#18181B",
    discountText: "Save Up to ₹8,000 on Cabin Sets",
    freeShippingThreshold: 999,
    startsAt: "2026-12-20T00:00:00.000Z",
    endsAt: "2027-01-15T00:00:00.000Z",
    displayOrder: 12,
    active: true,
    metadata: { secondaryLink: "/category/bags-luggage/suitcases" },
  },
];

export function HeroCarousel({ banners }: { banners: CampaignDTO[] }) {
  const allSlides = React.useMemo(() => {
    const existingIds = new Set(banners.map((b) => b.id));
    return [...banners, ...EXTRA_BANNERS.filter((e) => !existingIds.has(e.id))];
  }, [banners]);

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = allSlides.length;

  const choreoPresets = [
    // 0: Depth Zoom + Soft De-Blur
    {
      initial: { opacity: 0, scale: 1.12, filter: "blur(6px)" },
      animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
      exit: { opacity: 0, scale: 0.94, filter: "blur(4px)" },
    },
    // 1: Cinema Parallax Glide
    {
      initial: { opacity: 0, x: "8%", scale: 1.06, filter: "blur(2px)" },
      animate: { opacity: 1, x: "0%", scale: 1, filter: "blur(0px)" },
      exit: { opacity: 0, x: "-6%", scale: 0.98, filter: "blur(2px)" },
    },
    // 2: Silk Curtain Wipe Reveal
    {
      initial: { opacity: 0.35, clipPath: "inset(0 0 0 100%)", scale: 1.05 },
      animate: { opacity: 1, clipPath: "inset(0 0 0 0%)", scale: 1 },
      exit: { opacity: 0, clipPath: "inset(0 100% 0 0)", scale: 0.98 },
    },
    // 3: Horizon Panorama Rise
    {
      initial: { opacity: 0, y: "6%", clipPath: "inset(16% 0 0 0)", scale: 1.04 },
      animate: { opacity: 1, y: "0%", clipPath: "inset(0% 0 0 0)", scale: 1 },
      exit: { opacity: 0, y: "-4%", scale: 0.97 },
    },
    // 4: Diagonal Blade Sweep
    {
      initial: { opacity: 0.4, clipPath: "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)", scale: 1.07 },
      animate: { opacity: 1, clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)", scale: 1 },
      exit: { opacity: 0, scale: 0.96, filter: "blur(4px)" },
    },
    // 5: Focus Pull Crossfade
    {
      initial: { opacity: 0, scale: 1.15, filter: "blur(10px) brightness(1.08)" },
      animate: { opacity: 1, scale: 1, filter: "blur(0px) brightness(1)" },
      exit: { opacity: 0, scale: 0.95, filter: "blur(6px)" },
    },
  ];
  const choreo = choreoPresets[active % choreoPresets.length];

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 5200);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;

  const current = allSlides[active];
  const secondaryLink = (current.metadata?.secondaryLink as string) || "/shop";

  const goTo = (nextIdx: number) => {
    setActive((nextIdx + count) % count);
  };

  return (
    <section
      className="relative w-full overflow-hidden bg-neutral-950"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured Collections Carousel"
    >
      {/* Full-bleed Hero Stage with Choreographed Multi-Slide Transitions & White/Black bottom blend */}
      <div className="relative mx-auto max-w-[1600px] min-h-[480px] sm:min-h-[540px] lg:min-h-[600px] overflow-hidden">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={current.id}
            initial={choreo.initial}
            animate={choreo.animate}
            exit={choreo.exit}
            transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <motion.div
              initial={{ scale: 1.01 }}
              animate={{ scale: 1.06 }}
              transition={{ duration: 6.5, ease: "linear" }}
              className="h-full w-full"
            >
              <SmartImage
                src={current.imageUrl || "/images/fallback-banner.svg"}
                alt={current.title}
                variant="banner"
                priority={active === 0}
                className="h-full w-full"
                imgClassName="object-cover object-center"
              />
            </motion.div>

            {/* Left editorial scrim */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent" />
            {/* Smooth bottom dissolve into pure White (#FFFFFF) or pure Black (#050507) */}
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-white via-white/55 to-transparent dark:from-[#050507] dark:via-[#050507]/70 dark:to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* Slide Content Overlay (No Pause/Play button!) */}
        <div className="relative z-10 mx-auto flex max-w-[1440px] min-h-[480px] sm:min-h-[540px] lg:min-h-[600px] flex-col justify-between px-4 sm:px-8 pt-6 pb-24 sm:pb-32 lg:pb-36">
          {/* Minimal Counter */}
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 backdrop-blur-md px-3 py-1 text-[11px] font-mono text-white">
              <span>
                {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
            </div>
          </div>

          {/* Headline & CTA Block */}
          <div className="flex items-center justify-between gap-4 my-auto">
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-black/45 text-white backdrop-blur-md hover:bg-black/70 transition-all"
              aria-label="Previous banner"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <div className="flex-1 max-w-2xl">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${current.id}-copy`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.32, ease: "easeOut" }}
                  className="space-y-4"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    {current.badge && (
                      <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
                        {current.badge}
                      </span>
                    )}
                    {current.discountText && (
                      <span className="rounded-full border border-white/25 bg-black/50 px-3 py-1 text-[11px] font-bold text-neutral-100">
                        {current.discountText}
                      </span>
                    )}
                  </motion.div>

                  <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.44, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                    className="font-editorial text-3xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-white leading-[1.06] drop-shadow-lg"
                  >
                    {current.title.split(" ").slice(0, -1).join(" ")}{" "}
                    <span className="italic font-normal text-neutral-200">
                      {current.title.split(" ").slice(-1)[0]}
                    </span>
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="text-sm sm:text-base text-neutral-200 leading-relaxed max-w-xl"
                  >
                    {current.subtitle}
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-wrap items-center gap-3 pt-1"
                  >
                    <Link
                      href={current.linkUrl}
                      className="inline-flex items-center gap-2 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 px-6 py-3 text-sm font-bold transition-colors shadow-lg"
                    >
                      {current.ctaLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    {current.secondaryCtaLabel && (
                      <Link
                        href={secondaryLink}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-black/40 backdrop-blur-md px-5 py-3 text-sm font-semibold text-white hover:bg-black/65 transition-colors"
                      >
                        {current.secondaryCtaLabel}
                      </Link>
                    )}
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => goTo(active + 1)}
              className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-black/45 text-white backdrop-blur-md hover:bg-black/70 transition-all"
              aria-label="Next banner"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Slide Preview Pills + Mobile Arrows */}
          <div className="flex items-center justify-between gap-3 pt-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {allSlides.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${b.title}`}
                  className={cn(
                    "group relative shrink-0 rounded-xl border px-2.5 py-1.5 text-left transition-all duration-300 backdrop-blur-md",
                    idx === active
                      ? "border-white bg-black/75 text-white shadow-lg"
                      : "border-white/20 bg-black/40 text-neutral-300 hover:bg-black/60"
                  )}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider truncate max-w-[92px]">
                    {b.badge?.split(" ")[0] || `Slide ${idx + 1}`}
                  </span>
                  {idx === active && !paused && (
                    <motion.span
                      key={`bar-${active}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 5.2, ease: "linear" }}
                      className="mt-1 block h-0.5 w-full origin-left rounded-full bg-white"
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="flex sm:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => goTo(active - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-black/50 text-white"
                aria-label="Previous banner"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => goTo(active + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-black/50 text-white"
                aria-label="Next banner"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
