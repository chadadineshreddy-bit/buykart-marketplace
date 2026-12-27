"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Flame } from "lucide-react";
import type { ProductDTO } from "@/types/ecommerce";
import { ProductCard } from "@/components/product/ProductCard";
import { cn } from "@/lib/utils";

interface DepartmentGroup {
  slug: string;
  label: string;
  products: ProductDTO[];
}

export function DepartmentTabbedShowcase({ groups }: { groups: DepartmentGroup[] }) {
  const [activeSlug, setActiveSlug] = useState(groups[0]?.slug || "");
  const current = groups.find((g) => g.slug === activeSlug) || groups[0];

  if (!current) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-neutral-700 dark:text-neutral-300">
            <Flame className="h-3 w-3" /> Department Spotlights
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950 dark:text-white">
            Top Picks by Department
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto py-1.5 px-0.5 no-scrollbar">
          {groups.map((g) => (
            <button
              key={g.slug}
              type="button"
              onClick={() => setActiveSlug(g.slug)}
              className={cn(
                "shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/35 dark:focus-visible:ring-white/40",
                g.slug === current.slug
                  ? "border-neutral-950 bg-neutral-950 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                  : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.slug}
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.985 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5"
        >
          {current.products.slice(0, 5).map((p, idx) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04, ease: "easeOut" }}
            >
              <ProductCard product={p} />
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 flex justify-end">
        <Link
          href={`/category/${current.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-cyan-400 hover:underline"
        >
          Explore all {current.label} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
