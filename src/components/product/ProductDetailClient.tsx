"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Heart,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Maximize2,
  X,
  ChevronRight,
  MapPin,
  Check,
  Plus,
  Minus,
  Store,
  ThumbsUp,
} from "lucide-react";
import type { ProductDTO } from "@/types/ecommerce";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { ProductCarousel } from "@/components/product/ProductCarousel";
import { RecentlyViewedStrip } from "@/components/home/RecentlyViewedStrip";
import { cn, formatINR, formatIndianNumber, calculateDiscount } from "@/lib/utils";

interface ReviewDTO {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
}

interface ProductDetailClientProps {
  product: ProductDTO;
  initialReviews: ReviewDTO[];
  related: ProductDTO[];
  similar: ProductDTO[];
  frequentlyBoughtTogether: ProductDTO[];
}

export function ProductDetailClient({
  product,
  initialReviews,
  related,
  similar,
  frequentlyBoughtTogether,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { cart, addToCart, updateCartItem, setCartOpen, wishlistIds, toggleWishlist, user, notify } = useStore();

  const variants = useMemo(() => product.variants ?? [], [product.variants]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants.find((v) => v.isDefault)?.id ?? variants[0]?.id ?? null
  );
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? null;

  const activePrice = selectedVariant ? selectedVariant.price : product.price;
  const activeOrigPrice = selectedVariant ? selectedVariant.originalPrice : product.originalPrice;
  const activeDiscount = calculateDiscount(activeOrigPrice, activePrice);
  const activeStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;

  const galleryImages = useMemo(() => {
    const imgs = new Set<string>();
    if (selectedVariant?.image) imgs.add(selectedVariant.image);
    imgs.add(product.thumbnail);
    for (const g of product.imageGallery) imgs.add(g);
    return Array.from(imgs);
  }, [product.imageGallery, product.thumbnail, selectedVariant?.image]);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [selectedSize, setSelectedSize] = useState(product.availableSizes[0] || "");
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<"specs" | "description" | "warranty" | "reviews">("specs");

  // Pincode delivery checker
  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState<string | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Record recently viewed via API on mount
  useEffect(() => {
    fetch(`/api/products/${encodeURIComponent(product.slug)}`).catch(() => {});
  }, [product.slug]);

  useEffect(() => {
    setActiveImgIdx(0);
  }, [selectedVariantId]);

  const isWishlisted = wishlistIds.includes(product.id);
  const matchingCartItem = cart.items.find(
    (it) => it.productId === product.id && (it.variantId ?? null) === (selectedVariantId ?? null)
  );
  const activeImage = galleryImages[activeImgIdx] || product.thumbnail;

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeResult("Please enter a valid 6-digit Indian pincode.");
      return;
    }
    const firstDigit = pincode.trim()[0];
    const isMetro = ["1", "4", "5", "6"].includes(firstDigit);
    const estDays = isMetro ? Math.max(1, product.deliveryDays) : product.deliveryDays + 2;
    const estDate = new Date(Date.now() + estDays * 86400000).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    setPincodeResult(
      `Estimated delivery by ${estDate} (${estDays} ${estDays === 1 ? "day" : "days"}) • Cash on Delivery available for ${pincode}.`
    );
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify("Sign in required", "Please sign in to publish a verified review.", "info");
      router.push(`/login?redirect=/product/${product.slug}`);
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("Review error", data.error || "Could not submit review.", "error");
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setRevTitle("");
      setRevComment("");
      notify("Review published", "Thank you for sharing your feedback.", "success");
    } finally {
      setSubmittingReview(false);
    }
  };

  const bundleItems = [product, ...frequentlyBoughtTogether.slice(0, 2)];
  const bundleTotal = bundleItems.reduce((sum, p) => sum + p.price, 0);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-12 pb-24 md:pb-12">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
        <Link href="/" className="hover:text-cyan-400">Home</Link>
        <ChevronRight className="h-3.5 w-3.5 opacity-60" />
        {product.categorySlug && (
          <>
            <Link href={`/category/${product.categorySlug}`} className="hover:text-cyan-400">
              {product.categoryName}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          </>
        )}
        {product.subcategorySlug && product.categorySlug && (
          <>
            <Link
              href={`/category/${product.categorySlug}/${product.subcategorySlug}`}
              className="hover:text-cyan-400"
            >
              {product.subcategoryName}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          </>
        )}
        <span className="font-semibold text-slate-900 dark:text-white truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main PDP Hero Grid */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Interactive Gallery + Hover Zoom + Fullscreen */}
        <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-24">
          <div
            className="group relative aspect-square w-full overflow-hidden rounded-3xl border border-neutral-200 dark:border-white/15 bg-[#F5F5F7] dark:bg-[#0D0E12] cursor-zoom-in"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({ x, y });
            }}
            onMouseLeave={() => setZoomOrigin(null)}
            onClick={() => setLightboxOpen(true)}
          >
            <SmartImage
              src={activeImage}
              alt={product.name}
              priority
              className="h-full w-full"
              imgClassName={cn(
                "transition-transform duration-200",
                zoomOrigin ? "scale-[1.75]" : "scale-100"
              )}
            />
            {zoomOrigin && (
              <style>{`.group:hover img { transform-origin: ${zoomOrigin.x}% ${zoomOrigin.y}%; }`}</style>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-obsidian/80 backdrop-blur-md px-3 py-1.5 text-xs font-semibold text-white hover:border-cyan-400"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Full Screen
            </button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {galleryImages.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={cn(
                  "h-20 w-20 rounded-2xl overflow-hidden shrink-0 border-2 transition-all bg-[#F5F5F7] dark:bg-[#0D0E12]",
                  idx === activeImgIdx
                    ? "border-neutral-950 dark:border-white scale-[1.02]"
                    : "border-neutral-200 dark:border-white/10 opacity-70 hover:opacity-100"
                )}
              >
                <SmartImage src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="h-full w-full" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Details, Variants, Pricing, Pincode & Purchase Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/shop?brand=${encodeURIComponent(product.brand)}`}
                className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-500 dark:text-cyan-300"
              >
                {product.brand}
              </Link>
              <span className="font-mono text-[11px] text-slate-400">SKU: {selectedVariant?.sku || product.sku}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {selectedVariant
                ? product.name.replace(/\s*\([^)]+\)\s*$/, ` (${selectedVariant.name.replace(" • ", ", ")})`)
                : product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 font-bold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" /> {product.rating.toFixed(1)}
              </span>
              <span className="text-slate-400">
                {formatIndianNumber(product.reviewCount)} Ratings • {formatIndianNumber(product.soldCount)}+ Sold
              </span>
              <span
                className={cn(
                  "font-semibold",
                  activeStock > 5 ? "text-emerald-400" : activeStock > 0 ? "text-amber-400" : "text-rose-400"
                )}
              >
                {activeStock > 5
                  ? "In Stock & Ready to Ship"
                  : activeStock > 0
                  ? `Hurry — Only ${activeStock} Left`
                  : "Currently Out of Stock"}
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {product.shortDescription}
            </p>

            {/* Price Block */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
                  {formatINR(activePrice)}
                </span>
                {activeOrigPrice > activePrice && (
                  <>
                    <span className="font-mono text-base text-slate-400 line-through">
                      {formatINR(activeOrigPrice)}
                    </span>
                    <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-400">
                      Save {formatINR(activeOrigPrice - activePrice)} ({activeDiscount}% OFF)
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Inclusive of all taxes • Extra 15% off with code <span className="font-mono text-cyan-400 font-semibold">BUYKART15</span>
              </p>
            </div>

            {/* Variant Selector */}
            {variants.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Configuration / Colorway
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border p-3 text-left transition-all",
                        v.id === selectedVariantId
                          ? "border-neutral-950 bg-neutral-100 dark:border-cyan-400 dark:bg-cyan-500/15"
                          : "border-neutral-200 bg-white hover:border-neutral-400 dark:border-white/15 dark:bg-white/5 dark:hover:border-white/30"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {v.colorHex && (
                          <span
                            className="h-5 w-5 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: v.colorHex }}
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{v.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {v.stockQuantity > 0 ? `${v.stockQuantity} in stock` : "Out of stock"}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-neutral-900 dark:text-cyan-400 ml-2 shrink-0">
                        {formatINR(v.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size / Spec Selector */}
            {product.availableSizes.length > 1 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Select Size / Edition
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.availableSizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={cn(
                        "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
                        selectedSize === sz
                          ? "border-indigo-500 bg-indigo-50 dark:bg-blue-500/20 text-indigo-800 dark:text-white"
                          : "border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10"
                      )}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Action Buttons */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-3 text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 font-mono text-sm font-bold text-stone-900 dark:text-white">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, activeStock), Math.min(10, q + 1)))}
                    className="p-3 text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {matchingCartItem ? (
                  <div className="flex-1 flex items-center justify-between rounded-xl border border-neutral-900 dark:border-white bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateCartItem({ itemId: matchingCartItem.id, quantity: matchingCartItem.quantity - 1 })}
                      className="px-4 py-3.5 hover:bg-white/15 dark:hover:bg-black/10"
                      aria-label="Decrease quantity in bag"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="flex-1 py-3.5 text-center text-sm font-bold hover:underline"
                    >
                      In Bag ({matchingCartItem.quantity}) • View Bag
                    </button>
                    <button
                      type="button"
                      disabled={matchingCartItem.quantity >= activeStock}
                      onClick={() => updateCartItem({ itemId: matchingCartItem.id, quantity: matchingCartItem.quantity + 1 })}
                      className="px-4 py-3.5 hover:bg-white/15 dark:hover:bg-black/10 disabled:opacity-40"
                      aria-label="Increase quantity in bag"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={activeStock <= 0}
                    onClick={() => addToCart(product.id, selectedVariantId, qty, true)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl btn-glow-primary py-3.5 px-6 text-sm font-bold disabled:opacity-50"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {activeStock <= 0 ? "Out of Stock" : "Add to Bag"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={cn(
                    "rounded-xl border p-3.5 transition-colors",
                    isWishlisted
                      ? "border-rose-500/60 bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400"
                      : "border-neutral-300 dark:border-white/15 bg-white dark:bg-white/5 text-neutral-700 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
                  )}
                  aria-label="Wishlist"
                >
                  <Heart className={cn("h-5 w-5", isWishlisted && "fill-current")} />
                </button>
              </div>

              <button
                type="button"
                disabled={activeStock <= 0}
                onClick={async () => {
                  const ok = await addToCart(product.id, selectedVariantId, qty, false);
                  if (ok) router.push("/checkout");
                }}
                className="w-full rounded-xl border border-amber-500/50 bg-amber-50 dark:bg-amber-500/15 py-3 text-sm font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors disabled:opacity-50"
              >
                Buy Now — Instant Checkout
              </button>
            </div>

            {/* Pincode Delivery Checker */}
            <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <MapPin className="h-4 w-4 text-cyan-400" /> Check Delivery Availability
              </p>
              <form onSubmit={checkPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit pincode (e.g. 560038)"
                  className="flex-1 rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3 py-2 text-xs text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-indigo-400/50 bg-indigo-50 dark:bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-indigo-700 dark:text-cyan-300 hover:bg-indigo-100 dark:hover:bg-cyan-500/25"
                >
                  Check
                </button>
              </form>
              {pincodeResult && <p className="text-xs text-emerald-400">{pincodeResult}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-[11px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                  <span>{product.deliveryDays}-Day Express Dispatch</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{product.warranty}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  <span className="truncate">{product.returnPolicy}</span>
                </div>
              </div>
            </div>

            {/* Seller Card */}
            {product.sellerName && (
              <div className="flex items-center justify-between rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <Store className="h-4 w-4 text-cyan-400" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Sold by {product.sellerName}
                    </p>
                    <p className="text-[11px] text-slate-400">{product.sellerFulfillment}</p>
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-500/15 px-2 py-1 font-mono font-bold text-emerald-400">
                  {product.sellerRating?.toFixed(1)} ★
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Frequently Bought Together */}
      {bundleItems.length > 1 && (
        <section className="glass-panel rounded-3xl p-6">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mb-4">
            Frequently Bought Together
          </h2>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-3">
              {bundleItems.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <Plus className="h-5 w-5 text-slate-400" />}
                  <Link
                    href={`/product/${item.slug}`}
                    className="glass-card rounded-2xl p-3 flex items-center gap-3 w-full sm:w-64"
                  >
                    <div className="h-14 w-14 rounded-xl overflow-hidden shrink-0 border border-white/10">
                      <SmartImage src={item.thumbnail} alt={item.name} className="h-full w-full" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-stone-900 dark:text-white line-clamp-1">{item.name}</p>
                      <p className="font-mono text-xs font-bold text-indigo-600 dark:text-cyan-400 mt-0.5">{formatINR(item.price)}</p>
                    </div>
                  </Link>
                </React.Fragment>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
              <div className="text-left lg:text-right">
                <p className="text-xs text-stone-500 dark:text-slate-400">Bundle Total ({bundleItems.length} items)</p>
                <p className="font-mono text-2xl font-extrabold text-stone-900 dark:text-white">{formatINR(bundleTotal)}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  for (const item of bundleItems) {
                    if (item.stockQuantity > 0) {
                      await addToCart(item.id, null, 1, false);
                    }
                  }
                  notify("Bundle Added", `${bundleItems.length} items added to your bag.`, "success");
                }}
                className="rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-bold"
              >
                Add Bundle to Bag
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Detailed Tabs: Specs, Description, Warranty, Reviews */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex gap-2 overflow-x-auto border-b border-neutral-200 dark:border-white/10 pt-1.5 pb-3 px-0.5 mb-6 no-scrollbar">
          {[
            { id: "specs", label: "Technical Specifications" },
            { id: "description", label: "Product Overview" },
            { id: "warranty", label: "Warranty & Returns" },
            { id: "reviews", label: `Customer Reviews (${reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                "shrink-0 rounded-xl border px-4 py-2 text-xs font-bold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/35 dark:focus-visible:ring-white/40",
                activeTab === tab.id
                  ? "border-neutral-950 bg-neutral-950 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                  : "border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 text-neutral-600 dark:text-slate-400 hover:text-neutral-950 dark:hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "specs" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(product.specifications).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-4 py-3 text-xs"
              >
                <span className="font-semibold text-slate-400">{key}</span>
                <span className="font-medium text-slate-900 dark:text-white text-right">{val}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === "description" && (
          <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-3xl">
            <p>{product.fullDescription}</p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-400">
              <li>Verified SKU: {product.sku}</li>
              <li>Fulfilled via {product.sellerFulfillment || "BUYKART Assured"}</li>
              <li>Dispatched in tamper-evident protective packaging</li>
            </ul>
          </div>
        )}

        {activeTab === "warranty" && (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500 dark:text-emerald-400" /> Official Warranty Coverage
              </p>
              <p className="text-neutral-600 dark:text-slate-400">{product.warranty}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-indigo-600 dark:text-cyan-400" /> Return & Replacement Policy
              </p>
              <p className="text-neutral-600 dark:text-slate-400">{product.returnPolicy} with free doorstep pickup on eligible orders.</p>
            </div>
          </div>
        )}

        {activeTab === "reviews" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-3">
              {reviews.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-slate-400">No written reviews yet. Be the first to review this product!</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                          {rev.rating} ★
                        </span>
                        <span className="text-xs font-bold text-neutral-950 dark:text-white">{rev.title}</span>
                      </div>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <Check className="h-3 w-3" /> Verified Buyer
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-700 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                    <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-slate-400 pt-1">
                      <span>{rev.authorName} • {new Date(rev.createdAt).toLocaleDateString("en-IN")}</span>
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="h-3 w-3" /> Helpful ({rev.helpfulCount})
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleReviewSubmit} className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-5 space-y-3 h-fit">
              <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">Write a Review</h3>
              <div>
                <label className="block text-xs text-neutral-600 dark:text-slate-400 mb-1">Rating</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-xs font-bold",
                        revRating >= star
                          ? "border-amber-500 bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300"
                          : "border-neutral-300 dark:border-white/15 text-neutral-500 dark:text-slate-400"
                      )}
                    >
                      {star}★
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Headline summary"
                className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3 py-2 text-xs text-neutral-950 dark:text-white"
              />
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share build quality, performance, and fit impressions..."
                className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3 py-2 text-xs text-neutral-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-xl btn-glow-primary py-2.5 text-xs font-bold"
              >
                {submittingReview ? "Publishing..." : "Submit Review"}
              </button>
            </form>
          </div>
        )}
      </section>

      {/* Related & Similar Products */}
      <ProductCarousel
        badge="SIMILAR SPECIFICATIONS"
        title="Similar Products"
        products={similar}
        viewAllHref={
          product.categorySlug && product.subcategorySlug
            ? `/category/${product.categorySlug}/${product.subcategorySlug}`
            : "/shop"
        }
      />

      <ProductCarousel
        badge="MORE IN THIS DEPARTMENT"
        title="Related Products"
        products={related}
        viewAllHref={product.categorySlug ? `/category/${product.categorySlug}` : "/shop"}
      />

      <RecentlyViewedStrip />

      {/* Mobile Sticky Purchase Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex md:hidden items-center justify-between gap-3 glass-nav border-t border-neutral-200 dark:border-white/15 px-4 py-3">
        <div>
          <p className="font-mono text-base font-extrabold text-neutral-950 dark:text-white">{formatINR(activePrice)}</p>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
            {activeStock > 0 ? "In Stock • Express" : "Out of Stock"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={activeStock <= 0}
            onClick={() => addToCart(product.id, selectedVariantId, qty, true)}
            className="rounded-xl btn-glow-primary px-4 py-2.5 text-xs font-bold disabled:opacity-50"
          >
            Add to Bag
          </button>
          <button
            type="button"
            disabled={activeStock <= 0}
            onClick={async () => {
              const ok = await addToCart(product.id, selectedVariantId, qty, false);
              if (ok) router.push("/checkout");
            }}
            className="rounded-xl border border-amber-500/50 bg-amber-50 dark:bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-300 disabled:opacity-50"
          >
            Buy Now
          </button>
        </div>
      </div>

      {/* Full-Screen Lightbox Image Viewer */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 p-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-5 top-5 rounded-full border border-white/20 bg-white/10 p-2.5 text-white hover:bg-white/20"
            aria-label="Close fullscreen image"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="relative h-[80vh] w-full max-w-4xl rounded-2xl overflow-hidden">
            <SmartImage src={activeImage} alt={product.name} className="h-full w-full" imgClassName="object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
