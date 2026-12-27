"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2, Star } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { formatINR } from "@/lib/utils";

interface WishlistProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  originalPrice: number;
  discountPercentage: number;
  thumbnail: string;
  rating: number;
  stockQuantity: number;
  categoryName: string;
}

export default function WishlistPage() {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const [items, setItems] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .finally(() => setLoading(false));
  }, [wishlistIds.length]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Saved Wishlist ({items.length})
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Curated favorites persisted across your browser sessions and account.
          </p>
        </div>
        <Link href="/shop" className="text-xs font-semibold text-neutral-900 dark:text-cyan-400 hover:underline">
          Browse Catalog →
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-neutral-200 dark:border-white/15 bg-neutral-100 dark:bg-white/5">
            <Heart className="h-8 w-8 text-rose-500 dark:text-rose-400" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">No saved items yet</h2>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Tap the heart icon on any product card to save items for later comparison.
          </p>
          <Link href="/shop" className="inline-block rounded-xl btn-glow-primary px-6 py-3 text-xs font-bold">
            Discover Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((p) => (
            <div key={p.id} className="glass-card rounded-2xl p-3 flex flex-col justify-between gap-3">
              <div>
                <Link
                  href={`/product/${p.slug}`}
                  className="block aspect-square rounded-xl overflow-hidden border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]"
                >
                  <SmartImage src={p.thumbnail} alt={p.name} className="h-full w-full" zoomOnHover />
                </Link>
                <p className="mt-2.5 text-[10px] font-bold uppercase text-indigo-600 dark:text-cyan-400">{p.brand}</p>
                <Link
                  href={`/product/${p.slug}`}
                  className="mt-0.5 block text-xs sm:text-sm font-semibold text-stone-900 dark:text-white line-clamp-2 hover:text-orange-600 dark:hover:text-cyan-300"
                >
                  {p.name}
                </Link>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-stone-900 dark:text-white">{formatINR(p.price)}</span>
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <Star className="h-3 w-3 fill-current" /> {p.rating.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={p.stockQuantity <= 0}
                  onClick={() => addToCart(p.id, null, 1, true)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl btn-glow-primary py-2 text-xs font-semibold disabled:opacity-50"
                >
                  <ShoppingBag className="h-3.5 w-3.5" /> Move to Bag
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(p.id)}
                  className="rounded-xl border border-neutral-300 dark:border-white/15 p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
