"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { formatINR } from "@/lib/utils";

interface RecentItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  originalPrice: number;
  discountPercentage: number;
  thumbnail: string;
}

export function RecentlyViewedStrip() {
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    fetch("/api/recently-viewed")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items ?? []))
      .catch(() => {});
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Recently Viewed
            </h2>
          </div>
          <Link href="/shop" className="text-xs font-semibold text-cyan-400 hover:underline">
            Continue Exploring →
          </Link>
        </div>

        <div className="flex gap-3.5 overflow-x-auto pb-1 no-scrollbar">
          {items.map((p) => (
            <Link
              key={p.id}
              href={`/product/${p.slug}`}
              className="group glass-card w-40 sm:w-44 shrink-0 rounded-2xl p-2.5 flex flex-col"
            >
              <div className="aspect-square rounded-xl overflow-hidden bg-[#F5F5F7] dark:bg-[#0D0E12] border border-neutral-200 dark:border-white/10">
                <SmartImage src={p.thumbnail} alt={p.name} className="h-full w-full" zoomOnHover />
              </div>
              <p className="mt-2 text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400 truncate">{p.brand}</p>
              <p className="text-xs font-semibold text-neutral-950 dark:text-white line-clamp-1">
                {p.name}
              </p>
              <p className="mt-1 font-mono text-xs font-bold text-neutral-950 dark:text-white">
                {formatINR(p.price)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
