"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, Star, ShoppingBag, Heart, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn, formatINR, formatIndianNumber } from "@/lib/utils";

export function QuickViewModal() {
  const router = useRouter();
  const { quickViewProduct, closeQuickView, addToCart, wishlistIds, toggleWishlist } = useStore();
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedSize, setSelectedSize] = useState(0);
  const [qty, setQty] = useState(1);

  if (!quickViewProduct) return null;

  const p = quickViewProduct;
  const activeColor = p.availableColors[selectedColor];
  const displayImg = activeColor?.image || p.thumbnail;
  const isWishlisted = wishlistIds.includes(p.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-md" onClick={closeQuickView} />
      <div className="relative z-10 w-full max-w-3xl glass-panel rounded-3xl p-5 sm:p-7 shadow-2xl border border-white/15 animate-in zoom-in-95 fade-in duration-200 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={closeQuickView}
          className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close quick view"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="aspect-square rounded-2xl overflow-hidden border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]">
            <SmartImage src={displayImg} alt={p.name} className="h-full w-full" />
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">{p.brand}</span>
                <span className="text-neutral-400">•</span>
                <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-current" /> {p.rating.toFixed(1)} ({formatIndianNumber(p.reviewCount)})
                </span>
              </div>

              <h3 className="mt-1.5 font-display text-xl font-extrabold text-stone-900 dark:text-white">
                {p.name}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                {p.shortDescription}
              </p>

              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatINR(p.price)}
                </span>
                {p.originalPrice > p.price && (
                  <>
                    <span className="font-mono text-sm text-slate-400 line-through">
                      {formatINR(p.originalPrice)}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-400">
                      {p.discountPercentage}% OFF
                    </span>
                  </>
                )}
              </div>

              {/* Colors */}
              {p.availableColors.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-400 mb-2">
                    Color: <span className="text-slate-900 dark:text-white">{activeColor?.name}</span>
                  </p>
                  <div className="flex gap-2">
                    {p.availableColors.map((c, idx) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(idx)}
                        className={cn(
                          "h-7 w-7 rounded-full border transition-transform",
                          selectedColor === idx ? "ring-2 ring-cyan-400 ring-offset-2 ring-offset-obsidian scale-105" : "border-white/25"
                        )}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Sizes */}
              {p.availableSizes.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-400 mb-2">Option / Size</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.availableSizes.map((sz, idx) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(idx)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                          selectedSize === idx
                            ? "border-neutral-950 bg-neutral-100 text-neutral-950 font-bold dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300"
                            : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/10"
                        )}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5 text-cyan-400" /> Delivery in {p.deliveryDays} days
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> {p.warranty}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2">
                <select
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value))}
                  className="rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3 py-2.5 text-xs font-semibold text-stone-900 dark:text-white"
                  aria-label="Quantity"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>Qty: {n}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={p.stockQuantity <= 0}
                  onClick={async () => {
                    const ok = await addToCart(p.id, null, qty, true);
                    if (ok) closeQuickView();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl btn-glow-primary py-2.5 text-xs font-semibold disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {p.stockQuantity <= 0 ? "Out of Stock" : "Add to Bag"}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(p.id)}
                  className={cn(
                    "rounded-xl border p-2.5 transition-colors",
                    isWishlisted ? "border-rose-500/50 bg-rose-500/15 text-rose-400" : "border-white/15 hover:bg-white/10"
                  )}
                  aria-label="Toggle wishlist"
                >
                  <Heart className={cn("h-4 w-4", isWishlisted && "fill-current")} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={p.stockQuantity <= 0}
                  onClick={async () => {
                    const ok = await addToCart(p.id, null, qty, false);
                    if (ok) {
                      closeQuickView();
                      router.push("/checkout");
                    }
                  }}
                  className="rounded-xl border border-amber-500/50 bg-amber-50 dark:bg-amber-500/10 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 disabled:opacity-50"
                >
                  Buy Now
                </button>
                <Link
                  href={`/product/${p.slug}`}
                  onClick={closeQuickView}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-neutral-300 dark:border-white/15 py-2 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  Full Details <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
