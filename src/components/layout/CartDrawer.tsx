"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X, ShoppingBag, Minus, Plus, Trash2, Bookmark, ArrowRight, Tag, Truck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const { cart, cartLoading, isCartOpen, setCartOpen, updateCartItem, removeCartItem } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  if (!isCartOpen) return null;

  const progress = Math.min(100, Math.round((cart.subtotal / cart.freeShippingThreshold) * 100));
  const remainingForFree = Math.max(0, cart.freeShippingThreshold - cart.subtotal);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponMsg(null);
    const res = await updateCartItem({ couponCode: couponInput.trim() || null });
    if (!res.ok) {
      setCouponMsg(res.error || "Invalid coupon");
    } else {
      setCouponInput("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => setCartOpen(false)}
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col glass-panel border-l border-white/15 shadow-2xl animate-in slide-in-from-right duration-200"
        aria-label="Shopping Cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Shopping Bag ({cart.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-xl p-2 text-neutral-500 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-white/10 hover:text-neutral-950 dark:hover:text-white"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {cart.items.length > 0 && (
          <div className="border-b border-white/10 bg-blue-500/5 px-5 py-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                <Truck className="h-3.5 w-3.5 text-cyan-400" />
                {remainingForFree === 0
                  ? "You unlocked Free Express Delivery!"
                  : `Add ${formatINR(remainingForFree)} more for Free Express Delivery`}
              </span>
              <span className="font-mono text-[11px] text-cyan-400">{progress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/40">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                <ShoppingBag className="h-8 w-8 text-slate-400" />
              </div>
              <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Explore 10,500+ curated products across Electronics, Fashion, Horology, and Living.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="mt-5 rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-semibold"
              >
                Explore Marketplace
              </Link>
            </div>
          ) : (
            cart.items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 transition-colors"
              >
                <Link
                  href={`/product/${item.product.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="h-20 w-20 rounded-xl overflow-hidden shrink-0 border border-white/10"
                >
                  <SmartImage src={item.product.thumbnail} alt={item.product.name} className="h-full w-full" />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/product/${item.product.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="text-xs font-semibold text-slate-900 dark:text-white hover:text-cyan-400 line-clamp-2"
                    >
                      {item.product.name}
                    </Link>
                    <button
                      type="button"
                      disabled={cartLoading}
                      onClick={() => removeCartItem(item.id)}
                      className="text-slate-400 hover:text-rose-400 p-1 shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.variant && (
                    <p className="mt-0.5 text-[11px] text-slate-400 truncate">{item.variant.name}</p>
                  )}

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/40">
                      <button
                        type="button"
                        disabled={cartLoading}
                        onClick={() => updateCartItem({ itemId: item.id, quantity: item.quantity - 1 })}
                        className="px-2 py-1 text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2 font-mono text-xs font-bold text-stone-900 dark:text-white">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={cartLoading || item.quantity >= item.product.stockQuantity}
                        onClick={() => updateCartItem({ itemId: item.id, quantity: item.quantity + 1 })}
                        className="px-2 py-1 text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {formatINR(item.product.price * item.quantity)}
                      </p>
                      <button
                        type="button"
                        onClick={() => updateCartItem({ itemId: item.id, savedForLater: true })}
                        className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-cyan-400"
                      >
                        <Bookmark className="h-2.5 w-2.5" /> Save for later
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals & Checkout */}
        {cart.items.length > 0 && (
          <div className="border-t border-stone-200 dark:border-white/10 bg-[#FAF6EE] dark:bg-obsidian/40 p-5 space-y-3">
            {/* Coupon form */}
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder={cart.couponCode ? `Applied: ${cart.couponCode}` : "Coupon (try BUYKART15)"}
                  className="w-full rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 py-2 pl-8 pr-3 text-xs text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={cartLoading}
                className="rounded-xl border border-blue-500/40 bg-blue-500/15 px-3 py-2 text-xs font-semibold text-blue-500 dark:text-cyan-300 hover:bg-blue-500/25"
              >
                Apply
              </button>
              {cart.couponCode && (
                <button
                  type="button"
                  onClick={() => updateCartItem({ couponCode: null })}
                  className="rounded-xl border border-white/10 px-2.5 text-xs text-rose-400 hover:bg-rose-500/10"
                >
                  Clear
                </button>
              )}
            </form>
            {couponMsg && <p className="text-[11px] text-rose-400">{couponMsg}</p>}

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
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
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-slate-900 dark:text-white">
                <span>Total</span>
                <span className="font-mono text-cyan-500 dark:text-cyan-300">{formatINR(cart.totalAmount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-transparent py-2.5 text-center text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
              >
                View Full Cart
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl btn-glow-primary py-2.5 text-xs font-semibold"
              >
                Checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
