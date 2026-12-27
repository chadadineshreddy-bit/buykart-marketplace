import React from "react";
import Link from "next/link";
import { Award, ArrowUpRight } from "lucide-react";

interface BrandSpotlightItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  tier: string;
  country: string;
}

export function BrandSpotlight({ brands }: { brands: BrandSpotlightItem[] }) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-500 dark:text-amber-300">
            <Award className="h-3 w-3" /> Official Flagship Partners
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Featured Brands
          </h2>
        </div>
        <Link href="/shop" className="text-xs font-semibold text-cyan-400 hover:underline">
          All Brands →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {brands.map((b) => (
          <Link
            key={b.id}
            href={`/shop?brand=${encodeURIComponent(b.name)}`}
            className="group glass-card rounded-2xl p-4 flex flex-col justify-between gap-3 hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-blue-500/20 to-violet-500/20 font-display text-base font-extrabold text-white">
                {b.name.slice(0, 2).toUpperCase()}
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-cyan-400 transition-colors" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-300">
                {b.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                {b.country} • {b.tier.toUpperCase()}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
