"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import type { ProductDTO } from "@/types/ecommerce";
import { ProductCard } from "./ProductCard";

interface ProductCarouselProps {
  title: string;
  subtitle?: string;
  badge?: string;
  viewAllHref?: string;
  products: ProductDTO[];
  rightSlot?: React.ReactNode;
}

export function ProductCarousel({
  title,
  subtitle,
  badge,
  viewAllHref,
  products,
  rightSlot,
}: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const width = scrollRef.current.clientWidth * 0.78;
    scrollRef.current.scrollBy({ left: dir === "left" ? -width : width, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {badge && (
            <span className="mb-1.5 inline-block rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-700 dark:text-neutral-300">
              {badge}
            </span>
          )}
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {rightSlot}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              className="flex h-9 w-9 items-center justify-center rounded-xl glass-card text-slate-700 dark:text-slate-200 hover:border-blue-500/40"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              className="flex h-9 w-9 items-center justify-center rounded-xl glass-card text-slate-700 dark:text-slate-200 hover:border-blue-500/40"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-cyan-400/40 hover:text-cyan-400 transition-colors"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar"
      >
        {products.map((p) => (
          <div
            key={p.id}
            className="w-[46%] sm:w-[31%] md:w-[24%] lg:w-[19%] shrink-0 snap-start"
          >
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
