"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles, Tag } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import type { ProductDTO } from "@/types/ecommerce";
import { cn, formatINR } from "@/lib/utils";

interface LookbookSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  offer: string;
  href: string;
  accent: string;
  banner: string;
  products: ProductDTO[];
}

export function LookbookSlider({
  electronics,
  fashion,
  watches,
  kitchen,
}: {
  electronics: ProductDTO[];
  fashion: ProductDTO[];
  watches: ProductDTO[];
  kitchen: ProductDTO[];
}) {
  const slides: LookbookSlide[] = [
    {
      id: "lb-1",
      eyebrow: "CURATED SHOWCASE 01",
      title: "The Obsidian Flagship Desk",
      description: "Pair OLED ultrabooks, 4K monitors, and studio acoustics for an uncompromising creative command center.",
      offer: "Up to 35% Off Workspace Tech",
      href: "/category/electronics",
      accent: "#3B82F6",
      banner: "/images/banners/hero-laptops.jpg",
      products: electronics.slice(0, 3),
    },
    {
      id: "lb-2",
      eyebrow: "CURATED SHOWCASE 02",
      title: "Midnight Atelier & Tailoring",
      description: "Structured coats, pure Supima cotton, and heritage selvedge tailored for sharp evening transitions.",
      offer: "Extra 15% Off with BUYKART15",
      href: "/category/mens-fashion",
      accent: "#F59E0B",
      banner: "/images/banners/hero-fashion.jpg",
      products: fashion.slice(0, 3),
    },
    {
      id: "lb-3",
      eyebrow: "CURATED SHOWCASE 03",
      title: "Precision Horology & Titanium Wearables",
      description: "Automatic sapphire chronographs and dual-GPS AMOLED smartwatches engineered for enduring elegance.",
      offer: "Up to 40% Off Signature Timepieces",
      href: "/category/watches-accessories",
      accent: "#06B6D4",
      banner: "/images/banners/hero-watches.jpg",
      products: watches.slice(0, 3),
    },
    {
      id: "lb-4",
      eyebrow: "CURATED SHOWCASE 04",
      title: "Barista Counter & Smart Kitchen",
      description: "19-bar PID espresso machines, dual-zone digital air fryers, and surgical tri-ply cookware.",
      offer: "Seasonal Appliance Savings",
      href: "/category/kitchen-appliances",
      accent: "#10B981",
      banner: "/images/banners/hero-home-kitchen.jpg",
      products: kitchen.slice(0, 3),
    },
  ];

  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIdx((p) => (p + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  const current = slides[idx];

  return (
    <section
      className="mx-auto max-w-[1440px] px-4 sm:px-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-700 dark:text-neutral-300">
            <Sparkles className="h-3 w-3" /> Interactive Lookbook Slides
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-neutral-950 dark:text-white">
            Curated Editorial <span className="italic font-normal text-neutral-500 dark:text-neutral-400">Spotlights</span>
          </h2>
        </div>

        <div className="flex items-center gap-2 py-1 px-0.5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors duration-150 focus:outline-none",
                i === idx
                  ? "border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                  : "border-neutral-300 dark:border-white/15 bg-white dark:bg-white/5 text-neutral-700 dark:text-slate-400 hover:bg-neutral-100 dark:hover:text-white"
              )}
            >
              0{i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-neutral-200 dark:border-white/15 bg-obsidian shadow-2xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={idx % 2 === 0 ? { opacity: 0, x: 40, scale: 0.98 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={idx % 2 === 0 ? { opacity: 0, x: -32, scale: 0.98 } : { opacity: 0, y: -18, scale: 0.98 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="grid lg:grid-cols-12 min-h-[340px]"
          >
            {/* Left Editorial Visual */}
            <div className="relative lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between overflow-hidden min-h-[260px]">
              <motion.div
                initial={{ scale: 1.08 }}
                animate={{ scale: 1.01 }}
                transition={{ duration: 4.5, ease: "easeOut" }}
                className="absolute inset-0"
              >
                <SmartImage src={current.banner} alt={current.title} variant="banner" className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/75 to-obsidian/35" />
              </motion.div>
              <div className="relative z-10 space-y-3 max-w-md my-auto">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  <Tag className="h-3 w-3 text-amber-400" /> {current.eyebrow}
                </span>
                <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                  {current.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{current.description}</p>
                <p className="text-xs font-bold text-amber-300">{current.offer}</p>
                <div className="pt-2 flex items-center gap-3">
                  <Link href={current.href} className="inline-flex items-center gap-1.5 rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-bold">
                    Explore Collection <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right 3 Featured Products in that Lookbook */}
            <div className="lg:col-span-6 bg-white dark:bg-[#0B0C10] backdrop-blur-xl p-5 sm:p-7 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Featured Pieces in This Look
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIdx((p) => (p - 1 + slides.length) % slides.length)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 text-neutral-900 dark:text-white hover:border-neutral-500"
                    aria-label="Previous lookbook"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIdx((p) => (p + 1) % slides.length)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 text-neutral-900 dark:text-white hover:border-neutral-500"
                    aria-label="Next lookbook"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {current.products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    className="group glass-card rounded-2xl p-2.5 flex flex-col justify-between hover:-translate-y-0.5"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden bg-[#F5F5F7] dark:bg-[#0D0E12] border border-neutral-200 dark:border-white/10 mb-2">
                      <SmartImage src={p.thumbnail} alt={p.name} className="h-full w-full" zoomOnHover />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-neutral-500 dark:text-neutral-400 truncate">{p.brand}</p>
                      <p className="text-xs font-semibold text-neutral-950 dark:text-white line-clamp-2 leading-snug">
                        {p.name}
                      </p>
                      <p className="mt-1.5 font-mono text-xs font-extrabold text-neutral-950 dark:text-white">{formatINR(p.price)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
