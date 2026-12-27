import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryDTO } from "@/types/ecommerce";
import { SmartImage } from "@/components/ui/SmartImage";
import { formatIndianNumber } from "@/lib/utils";

export function CategoryGrid({ categories }: { categories: CategoryDTO[] }) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <span className="mb-1.5 inline-block rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-700 dark:text-neutral-300">
            20 Curated Departments
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">
            Shop by <span className="italic font-normal text-neutral-500 dark:text-neutral-400">Category</span>
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Explore dedicated departments with tailored specification filters and curated sub-collections.
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3.5 py-2 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/10 shrink-0"
        >
          Browse Catalog <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/category/${cat.slug}`}
            className="group glass-card relative overflow-hidden rounded-2xl p-3 flex items-center gap-3 hover:-translate-y-0.5"
          >
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-xl overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]">
              <SmartImage src={cat.image} alt={cat.name} className="h-full w-full" zoomOnHover />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-sm font-bold text-neutral-950 dark:text-white truncate">
                {cat.name}
              </h3>
              <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                {formatIndianNumber(cat.productCount ?? 0)} items
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 truncate">
                {(cat.subcategories?.length ?? 0)} subcategories →
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
