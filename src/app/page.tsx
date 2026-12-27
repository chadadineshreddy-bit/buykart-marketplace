import React from "react";
import Link from "next/link";
import { ArrowRight, Zap, Crown, Flame, Sparkles } from "lucide-react";
import { getAllCategoriesWithCounts, getHomepageCollections, queryProducts } from "@/lib/catalog";
import { getActiveCampaigns } from "@/lib/campaigns";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { AmazonBentoGrid } from "@/components/home/AmazonBentoGrid";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { LookbookSlider } from "@/components/home/LookbookSlider";
import { DepartmentTabbedShowcase } from "@/components/home/DepartmentTabbedShowcase";
import { EditorialWideBanner, EditorialDualBanners, PriceTierStyleStrip } from "@/components/home/EditorialBanners";
import { BrandSpotlight } from "@/components/home/BrandSpotlight";
import { RecentlyViewedStrip } from "@/components/home/RecentlyViewedStrip";
import { ProductCarousel } from "@/components/product/ProductCarousel";
import { ProductCard } from "@/components/product/ProductCard";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { RevealSection } from "@/components/ui/RevealSection";
import { formatIndianNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    categories,
    campaigns,
    collections,
    recommended,
    elecTab,
    audioTab,
    gamingTab,
    fashionTab,
    watchesTab,
    kitchenTab,
  ] = await Promise.all([
    getAllCategoriesWithCounts(),
    getActiveCampaigns(),
    getHomepageCollections(),
    queryProducts({ sort: "rating", limit: 10, page: 4, includeFacets: false }),
    queryProducts({ categorySlug: "electronics", sort: "popularity", limit: 5, page: 1, includeFacets: false }),
    queryProducts({ categorySlug: "audio", sort: "popularity", limit: 5, page: 1, includeFacets: false }),
    queryProducts({ categorySlug: "gaming", sort: "popularity", limit: 5, page: 1, includeFacets: false }),
    queryProducts({ categorySlug: "mens-fashion", sort: "popularity", limit: 5, page: 1, includeFacets: false }),
    queryProducts({ categorySlug: "watches-accessories", sort: "popularity", limit: 5, page: 1, includeFacets: false }),
    queryProducts({ categorySlug: "kitchen-appliances", sort: "popularity", limit: 5, page: 1, includeFacets: false }),
  ]);

  const heroBanners = campaigns.filter((c) => c.type === "hero_banner");
  const flashCampaign = campaigns.find((c) => c.type === "flash_sale");
  const dealCampaign = campaigns.find((c) => c.type === "deal_of_day");
  const totalCatalogCount = categories.reduce((acc, c) => acc + (c.productCount ?? 0), 0);

  return (
    <div className="space-y-14 pb-10">
      {/* 1. Full-Bleed Amazon-Style Hero Carousel (12 Cinematic Transition Slides) */}
      <div>
        <HeroCarousel banners={heroBanners} />
        {/* 2. Overlapping 4-Quad Bento Discovery Cards */}
        <AmazonBentoGrid categories={categories} />
      </div>

      {/* 3. Flash Deals with Live Campaign End Timestamp */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="LIGHTNING DEALS"
          title={flashCampaign?.title || "Flash Deals"}
          subtitle={flashCampaign?.subtitle || "Limited-hour markdowns across flagship tech and luxury."}
          products={collections.flashDeals}
          viewAllHref="/shop?flashDeal=1"
          rightSlot={
            flashCampaign ? (
              <CountdownTimer endsAt={flashCampaign.endsAt} label="Ends in" />
            ) : null
          }
        />
      </RevealSection>

      {/* 4. Price Tier Quick Style Strip */}
      <RevealSection variant="scale">
        <PriceTierStyleStrip />
      </RevealSection>

      {/* 5. Interactive Editorial Lookbook Slider (4 multi-product slides) */}
      <RevealSection variant="up">
        <LookbookSlider
          electronics={elecTab.items}
          fashion={fashionTab.items}
          watches={watchesTab.items}
          kitchen={kitchenTab.items}
        />
      </RevealSection>

      {/* 6. Wide Monochrome Couture Banner */}
      <RevealSection variant="scale">
        <EditorialWideBanner />
      </RevealSection>

      {/* 7. Shop by Category (20 Departments) */}
      <RevealSection variant="up">
        <CategoryGrid categories={categories} />
      </RevealSection>

      {/* 8. Dual Tech Editorial Banners */}
      <RevealSection variant="up">
        <EditorialDualBanners variant="tech" />
      </RevealSection>

      {/* 6. Interactive Department-Tabbed Best Picks */}
      <RevealSection variant="up">
        <DepartmentTabbedShowcase
          groups={[
            { slug: "electronics", label: "Electronics", products: elecTab.items },
            { slug: "audio", label: "Audio", products: audioTab.items },
            { slug: "gaming", label: "Gaming", products: gamingTab.items },
            { slug: "mens-fashion", label: "Men's Fashion", products: fashionTab.items },
            { slug: "watches-accessories", label: "Watches", products: watchesTab.items },
            { slug: "kitchen-appliances", label: "Kitchen", products: kitchenTab.items },
          ]}
        />
      </RevealSection>

      {/* 7. Trending Products Carousel */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="TRENDING NOW"
          title="Trending Products"
          subtitle="Most explored products across India this week."
          products={collections.trending}
          viewAllHref="/shop?sort=popularity"
        />
      </RevealSection>

      {/* 8. Editorial Deal of the Day + Seasonal Sale Split Banner */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-neutral-200 dark:border-white/10 bg-neutral-950 p-6 sm:p-9 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
                <Flame className="h-3.5 w-3.5" /> {dealCampaign?.badge || "24HR SPOTLIGHT"}
              </span>
              <h2 className="mt-4 font-display text-2xl sm:text-3xl font-extrabold text-white">
                {dealCampaign?.title || "Deal of the Day"} — {dealCampaign?.discountText || "Up to 45% Off"}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-lg">
                {dealCampaign?.subtitle}
              </p>
              {dealCampaign && (
                <div className="mt-4">
                  <CountdownTimer endsAt={dealCampaign.endsAt} label="Deal resets in" />
                </div>
              )}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={dealCampaign?.linkUrl || "/shop?sort=discount"}
                className="inline-flex items-center gap-2 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 px-5 py-2.5 text-xs font-bold transition-colors"
              >
                {dealCampaign?.ctaLabel || "Claim Deal"} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop?maxPrice=4999"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Curated Under ₹4,999
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-neutral-200 dark:border-white/15 bg-neutral-100 dark:bg-[#0D0E12] p-6 sm:p-9 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 dark:border-white/20 bg-white dark:bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-neutral-900 dark:text-white">
                <Zap className="h-3.5 w-3.5" /> SEASONAL MEGA SALE
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-neutral-950 dark:text-white">
                {formatIndianNumber(totalCatalogCount)}+ Verified Catalog Items
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
                Unlock instant ₹500 off with code <span className="font-mono font-bold text-neutral-950 dark:text-white">WELCOME500</span> or 20% off luxury picks with <span className="font-mono font-bold text-neutral-950 dark:text-white">LUXE20</span>.
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/shop?minDiscount=35&sort=discount"
                className="inline-flex items-center gap-2 rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-bold"
              >
                Browse Seasonal Sale <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Best Sellers Grid */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <span className="mb-1.5 inline-block rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-700 dark:text-neutral-300">
              Customer Favorites
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-neutral-950 dark:text-white">
              Best <span className="italic font-normal text-neutral-500 dark:text-neutral-400">Sellers</span>
            </h2>
          </div>
          <Link href="/shop?bestseller=1&sort=bestselling" className="text-xs font-bold text-neutral-900 dark:text-white hover:underline">
            View All Best Sellers →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {collections.bestsellers.slice(0, 12).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 10. Featured Brands */}
      <RevealSection variant="up">
        <BrandSpotlight brands={collections.featuredBrands} />
      </RevealSection>

      {/* 11. New Arrivals Carousel */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="JUST DROPPED"
          title="New Arrivals"
          subtitle="Freshly cataloged releases across electronics, couture, and living."
          products={collections.newArrivals}
          viewAllHref="/shop?newArrival=1&sort=newest"
        />
      </RevealSection>

      {/* 11. Dual Lifestyle Editorial Banners */}
      <RevealSection variant="scale">
        <EditorialDualBanners variant="lifestyle" />
      </RevealSection>

      {/* 12. Editor's Picks Grid */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-700 dark:text-neutral-300">
              <Sparkles className="h-3 w-3" /> Curated Excellence
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-neutral-950 dark:text-white">
              Editor&apos;s <span className="italic font-normal text-neutral-500 dark:text-neutral-400">Picks</span>
            </h2>
          </div>
          <Link href="/shop?editorsPick=1&sort=rating" className="text-xs font-bold text-neutral-900 dark:text-white hover:underline">
            Explore Picks →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {collections.editorsPicks.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 13. Top-Rated Products */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="4.7★ & ABOVE"
          title="Top-Rated Products"
          subtitle="Highest customer satisfaction across verified orders."
          products={collections.topRated}
          viewAllHref="/shop?minRating=4.7&sort=rating"
        />
      </RevealSection>

      {/* 14. Under ₹999 & Under ₹4,999 Smart Budget Edits */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="EVERYDAY ESSENTIALS"
          title="Curated Under ₹999"
          subtitle="High-utility accessories, grooming, stationery, and lifestyle steals."
          products={collections.under999}
          viewAllHref="/shop?maxPrice=999"
        />
      </RevealSection>

      <RevealSection variant="up">
        <ProductCarousel
          badge="VALUE LUXURY"
          title="Signature Picks Under ₹4,999"
          subtitle="Standout fashion, audio gear, home decor, and smart peripherals."
          products={collections.under4999}
          viewAllHref="/shop?minPrice=1000&maxPrice=4999"
        />
      </RevealSection>

      {/* 15. Premium Flagship Collection */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="FLAGSHIP TIER"
          title="The Obsidian Premium Collection"
          subtitle="Flagship workstations, Swiss-movement chronographs, and designer ateliers."
          products={collections.premiumCollection}
          viewAllHref="/shop?minPrice=25000&sort=rating"
        />
      </RevealSection>

      {/* 16. Seasonal Sale Carousel */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="35%+ MARKDOWNS"
          title="Seasonal Sale Showcase"
          subtitle="Deep seasonal discounts verified against original retail pricing."
          products={collections.seasonalSale}
          viewAllHref="/shop?minDiscount=35&sort=discount"
        />
      </RevealSection>

      {/* 17. Recommended For You */}
      <RevealSection variant="up">
        <ProductCarousel
          badge="PERSONALIZED"
          title="Recommended for You"
          subtitle="Handpicked across top-performing departments tailored to your session."
          products={recommended.items}
          viewAllHref="/shop"
        />
      </RevealSection>

      {/* 18. Recently Viewed (Dynamic Client Strip) */}
      <RecentlyViewedStrip />

      {/* 19. Explore All Products Callout */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="relative z-10 mx-auto max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3.5 py-1 text-xs font-semibold text-neutral-800 dark:text-white">
              <Crown className="h-3.5 w-3.5" /> Full Marketplace Directory
            </span>
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-neutral-950 dark:text-white">
              Explore All <span className="italic font-normal">{formatIndianNumber(totalCatalogCount)}+</span> Products
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
              Filter by price, brand, RAM, storage, material, color, rating, and discount across all 20 main categories and 99 subcategories with instant server-side pagination.
            </p>
            <div className="pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-xl btn-glow-primary px-7 py-3.5 text-sm font-bold"
              >
                Open Full Marketplace Catalog <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
