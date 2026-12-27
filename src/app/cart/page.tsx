"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Minus, Plus, Trash2, Bookmark, ArrowRight, Tag, Truck, ShieldCheck, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { formatINR } from "@/lib/utils";

export default function CartPage() {
  const { cart, cartLoading, updateCartItem, removeCartItem } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [couponErr, setCouponErr] = useState<string | null>(null);
  const [availableCoupons, setAvailableCoupons] = useState<{ code: string; description: string }[]>([]);

  useEffect(() => {
    fetch("/api/coupons", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAvailableCoupons(d.coupons ?? []))
      .catch(() => {});
  }, []);

  const applyCode = async (code: string) => {
    setCouponErr(null);
    const res = await updateCartItem({ couponCode: code || null });
    if (!res.ok) setCouponErr(res.error || "Invalid coupon");
    else setCouponInput("");
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Shopping Bag ({cart.itemCount})
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Items are reserved for checkout and synchronized across sessions.
          </p>
        </div>
        <Link href="/shop" className="text-xs font-semibold text-cyan-400 hover:underline">
          ← Continue Shopping
        </Link>
      </div>

      {cart.items.length === 0 && cart.savedItems.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-neutral-200 dark:border-white/15 bg-neutral-100 dark:bg-white/5">
            <ShoppingBag className="h-8 w-8 text-neutral-500 dark:text-slate-400" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Your shopping bag is empty</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Browse 10,500+ curated products across Electronics, Horology, Fashion, and Home Living.
          </p>
          <Link href="/shop" className="inline-block rounded-xl btn-glow-primary px-6 py-3 text-xs font-bold">
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Cart Items & Saved For Later */}
          <div className="lg:col-span-8 space-y-6">
            {cart.items.length > 0 && (
              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
                {cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4"
                  >
                    <Link
                      href={`/product/${item.product.slug}`}
                      className="h-24 w-24 rounded-xl overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]"
                    >
                      <SmartImage src={item.product.thumbnail} alt={item.product.name} className="h-full w-full" />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase text-cyan-400">{item.product.brand}</p>
                          <Link
                            href={`/product/${item.product.slug}`}
                            className="text-sm font-bold text-slate-900 dark:text-white hover:text-cyan-300"
                          >
                            {item.product.name}
                          </Link>
                          {item.variant && (
                            <p className="text-xs text-slate-400 mt-0.5">{item.variant.name}</p>
                          )}
                          <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                            <Truck className="h-3 w-3" /> Delivery in {item.product.deliveryDays} days
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                            {formatINR(item.product.price * item.quantity)}
                          </p>
                          {item.product.originalPrice > item.product.price && (
                            <p className="font-mono text-xs text-slate-400 line-through">
                              {formatINR(item.product.originalPrice * item.quantity)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-200 dark:border-white/10">
                        <div className="inline-flex items-center rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-obsidian/50">
                          <button
                            type="button"
                            disabled={cartLoading}
                            onClick={() => updateCartItem({ itemId: item.id, quantity: item.quantity - 1 })}
                            className="px-3 py-1.5 text-neutral-700 dark:text-slate-300 hover:text-neutral-950 dark:hover:text-white"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-3 font-mono text-xs font-bold text-neutral-950 dark:text-white">{item.quantity}</span>
                          <button
                            type="button"
                            disabled={cartLoading || item.quantity >= item.product.stockQuantity}
                            onClick={() => updateCartItem({ itemId: item.id, quantity: item.quantity + 1 })}
                            className="px-3 py-1.5 text-neutral-700 dark:text-slate-300 hover:text-neutral-950 dark:hover:text-white"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => updateCartItem({ itemId: item.id, savedForLater: true })}
                            className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-400"
                          >
                            <Bookmark className="h-3.5 w-3.5" /> Save for Later
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.id)}
                            className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Saved For Later */}
            {cart.savedItems.length > 0 && (
              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Saved for Later ({cart.savedItems.length})
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {cart.savedItems.map((item) => (
                    <div key={item.id} className="flex gap-3 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-3">
                      <div className="h-16 w-16 rounded-xl overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]">
                        <SmartImage src={item.product.thumbnail} alt={item.product.name} className="h-full w-full" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-neutral-950 dark:text-white truncate">{item.product.name}</p>
                        <p className="font-mono text-xs font-bold text-neutral-900 dark:text-cyan-400 mt-0.5">{formatINR(item.product.price)}</p>
                        <div className="mt-2 flex gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => updateCartItem({ itemId: item.id, savedForLater: false })}
                            className="font-semibold text-blue-400 hover:underline"
                          >
                            Move to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.id)}
                            className="text-rose-400 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Order Summary & Coupons */}
          <aside className="lg:col-span-4 glass-panel rounded-3xl p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Order Summary
            </h2>

            {/* Coupons */}
            <div className="space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyCode(couponInput.trim());
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter coupon code"
                  className="w-full rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 py-2 pl-9 pr-3 text-xs text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={cartLoading}
                className="rounded-xl border border-indigo-400/50 bg-indigo-50 dark:bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-cyan-300"
              >
                Apply
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(availableCoupons.length > 0
                ? availableCoupons
                : [
                    { code: "BUYKART15", description: "15% off up to ₹3,000" },
                    { code: "WELCOME500", description: "Flat ₹500 off" },
                    { code: "LUXE20", description: "20% off up to ₹8,000" },
                    { code: "FLASH300", description: "Flat ₹300 off" },
                  ]
              ).map((c) => {
                const isApplied = cart.couponCode?.toUpperCase() === c.code.toUpperCase();
                return (
                  <button
                    key={c.code}
                    type="button"
                    title={c.description}
                    onClick={() => applyCode(c.code)}
                    className={
                      isApplied
                        ? "rounded-lg border border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 px-2 py-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-300"
                        : "rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-2 py-0.5 font-mono text-neutral-800 dark:text-cyan-300 hover:border-neutral-400 dark:hover:border-cyan-400"
                    }
                  >
                    {c.code}
                  </button>
                );
              })}
            </div>
              {cart.couponCode && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <span>
                    Applied <strong className="font-mono">{cart.couponCode}</strong> (-{formatINR(cart.couponDiscount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => applyCode("")}
                    className="inline-flex items-center gap-0.5 font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    <X className="h-3 w-3" /> Remove
                  </button>
                </div>
              )}
              {couponErr && <p className="text-xs text-rose-500 dark:text-rose-400">{couponErr}</p>}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>MRP Subtotal</span>
                <span className="font-mono">{formatINR(cart.originalSubtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Product Discount</span>
                <span className="font-mono">-{formatINR(cart.productSavings)}</span>
              </div>
              <div className="flex justify-between text-stone-600 dark:text-slate-300">
                <span>Selling Subtotal</span>
                <span className="font-mono">{formatINR(cart.subtotal)}</span>
              </div>
              {cart.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Coupon ({cart.couponCode})</span>
                  <span className="font-mono">-{formatINR(cart.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Shipping</span>
                <span className="font-mono">{cart.shippingFee === 0 ? "FREE" : formatINR(cart.shippingFee)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Estimated GST (Included)</span>
                <span className="font-mono">{formatINR(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 dark:border-white/10 pt-3 text-base font-extrabold text-neutral-950 dark:text-white">
                <span>Total Payable</span>
                <span className="font-mono text-neutral-950 dark:text-cyan-400">{formatINR(cart.totalAmount)}</span>
              </div>
            </div>

            <Link
              href={cart.items.length > 0 ? "/checkout" : "/shop"}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-glow-primary py-3.5 text-sm font-bold"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Server-verified prices & stock
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
