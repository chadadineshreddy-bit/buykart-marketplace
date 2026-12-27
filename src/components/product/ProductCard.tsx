"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Eye, ShoppingBag, Star, Truck, Minus, Plus } from "lucide-react";
import type { ProductDTO } from "@/types/ecommerce";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn, formatINR, formatIndianNumber } from "@/lib/utils";

export function ProductCard({ product }: { product: ProductDTO }) {
  const { cart, addToCart, updateCartItem, setCartOpen, wishlistIds, toggleWishlist, openQuickView } = useStore();
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const cartItem = cart.items.find((it) => it.productId === product.id);
  const activeColor = product.availableColors[selectedColorIdx];
  const displayImage = activeColor?.image || product.thumbnail;
  const outOfStock = product.stockQuantity <= 0;
  const lowStock = product.stockQuantity > 0 && product.stockQuantity <= 5;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || busy) return;
    setBusy(true);
    await addToCart(product.id, null, 1, false);
    setBusy(false);
  };

  const handleQtyDelta = async (e: React.MouseEvent, delta: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem || busy) return;
    setBusy(true);
    await updateCartItem({ itemId: cartItem.id, quantity: cartItem.quantity + delta });
    setBusy(false);
  };

  return (
    <article className="group glass-card rounded-2xl p-3 flex flex-col h-full relative hover:-translate-y-1">
      {/* Product Image Box matched to White Theme (#F5F5F7) or Dark Theme (#0D0E12) */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#F5F5F7] dark:bg-[#0D0E12] border border-neutral-200/80 dark:border-white/10">
        <Link href={`/product/${product.slug}`} className="block h-full w-full p-2">
          <SmartImage
            src={displayImage}
            alt={product.name}
            className="h-full w-full rounded-lg"
            zoomOnHover
          />
        </Link>

        {/* Top-left crisp monochrome badge */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {product.discountPercentage >= 15 && (
            <span className="rounded-lg bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 px-2 py-0.5 text-[10px] font-bold shadow-sm">
              -{product.discountPercentage}%
            </span>
          )}
          {product.flashDeal && (
            <span className="rounded-lg border border-neutral-300 dark:border-white/20 bg-white/95 dark:bg-black/85 px-2 py-0.5 text-[10px] font-bold text-neutral-900 dark:text-white">
              FLASH
            </span>
          )}
        </div>

        {/* Top-right floating action buttons */}
        <div className="absolute right-2 top-2 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200",
              isWishlisted
                ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950 scale-105"
                : "border-neutral-300/80 bg-white/90 text-neutral-800 dark:border-white/15 dark:bg-black/75 dark:text-neutral-200 hover:scale-105"
            )}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart className={cn("h-3.5 w-3.5", isWishlisted && "fill-current")} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openQuickView(product);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300/80 bg-white/90 text-neutral-800 dark:border-white/15 dark:bg-black/75 dark:text-neutral-200 backdrop-blur-md opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200"
            aria-label="Quick view product"
            title="Quick View"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
        </div>

        {outOfStock && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-neutral-950/90 text-white py-1.5 text-center text-[11px] font-semibold">
            Out of Stock
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="mt-3 flex flex-1 flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
              {product.brand}
            </span>
            <div className="inline-flex items-center gap-1 shrink-0 text-[11px]">
              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
              <span className="font-semibold text-neutral-900 dark:text-neutral-200">{product.rating.toFixed(1)}</span>
              <span className="text-neutral-400">({formatIndianNumber(product.reviewCount)})</span>
            </div>
          </div>

          <Link href={`/product/${product.slug}`} className="mt-1 block">
            <h3 className="text-xs sm:text-sm font-semibold leading-[1.35] text-neutral-950 dark:text-white group-hover:opacity-75 transition-opacity line-clamp-2 h-[2.7em] overflow-hidden">
              {product.name}
            </h3>
          </Link>

          {/* Color Swatches */}
          {product.availableColors.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5">
              {product.availableColors.slice(0, 4).map((c, idx) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColorIdx(idx)}
                  className={cn(
                    "h-3.5 w-3.5 rounded-full border transition-transform",
                    selectedColorIdx === idx
                      ? "ring-2 ring-neutral-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-black scale-110 border-white"
                      : "border-neutral-300 dark:border-white/25 hover:scale-110"
                  )}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                  aria-label={`Select color ${c.name}`}
                />
              ))}
              {lowStock && (
                <span className="ml-auto text-[10px] font-semibold text-neutral-600 dark:text-neutral-300">
                  Only {product.stockQuantity} left
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom aligned price + Add to Cart */}
        <div className="pt-2 border-t border-neutral-200 dark:border-white/10 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-mono text-sm sm:text-base font-extrabold text-neutral-950 dark:text-white whitespace-nowrap">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="font-mono text-[11px] text-neutral-400 line-through whitespace-nowrap">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-neutral-600 dark:text-neutral-300 font-semibold shrink-0">
              <Truck className="h-3 w-3" />
              {product.deliveryDays === 1 ? "Tomorrow" : `${product.deliveryDays}d`}
            </span>
          </div>
          {product.soldCount >= 1000 && (
            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
              {formatIndianNumber(Math.floor(product.soldCount / 100) * 100)}+ bought recently •{" "}
              <span className="font-semibold text-neutral-900 dark:text-white">BUYKART Assured</span>
            </p>
          )}

          {cartItem ? (
            <div className="flex items-center justify-between rounded-xl border border-neutral-900 dark:border-white bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 overflow-hidden">
              <button
                type="button"
                disabled={busy}
                onClick={(e) => handleQtyDelta(e, -1)}
                className="px-3 py-2 hover:bg-white/15 dark:hover:bg-black/10 disabled:opacity-40 transition-colors"
                aria-label="Decrease quantity in bag"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCartOpen(true);
                }}
                className="flex-1 py-2 text-center text-xs font-bold hover:underline"
              >
                In Bag ({cartItem.quantity})
              </button>
              <button
                type="button"
                disabled={busy || cartItem.quantity >= product.stockQuantity}
                onClick={(e) => handleQtyDelta(e, 1)}
                className="px-3 py-2 hover:bg-white/15 dark:hover:bg-black/10 disabled:opacity-40 transition-colors"
                aria-label="Increase quantity in bag"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={outOfStock || busy}
              onClick={handleAdd}
              className={cn(
                "w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold transition-all duration-200",
                outOfStock
                  ? "cursor-not-allowed bg-neutral-200 dark:bg-neutral-800 text-neutral-500"
                  : "btn-glow-primary"
              )}
            >
              {outOfStock ? (
                "Unavailable"
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" /> {busy ? "Adding..." : "Add to Bag"}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
