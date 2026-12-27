import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Search, TrendingUp } from "lucide-react";
import { client } from "@/db";
import { getAllCategoriesWithCounts, queryProducts, type ProductQueryParams } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/catalog/CatalogExplorer";
import { levenshtein } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Search Catalog",
  description: "Search across 10,500+ curated products, brands, and technical attributes.",
};

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const getStr = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]);
  const q = (getStr("q") || "").trim();

  const categories = await getAllCategoriesWithCounts();

  if (!q) {
    const popular = await queryProducts({ sort: "popularity", limit: 12, page: 1 });
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-8">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-cyan-400 border border-blue-500/30">
            <Search className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Search the BUYKART Marketplace
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Use the search bar above or select a trending search below to explore 10,500+ products across 20 categories.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {[
              "laptop",
              "black wireless headphones",
              "titanium smartphone",
              "mechanical keyboard",
              "luxury watch",
              "espresso",
              "running sneakers",
            ].map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
              >
                <TrendingUp className="h-3.5 w-3.5" /> {term}
              </Link>
            ))}
          </div>
        </div>

        <CatalogExplorer
          title="Popular Across Marketplace"
          description="Explore top-selling products while you refine your search."
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
          relatedCategories={categories.slice(0, 4)}
          initialItems={popular.items}
          initialTotal={popular.total}
          initialPage={popular.page}
          initialTotalPages={popular.totalPages}
          initialFacets={popular.facets}
          initialParams={{ sort: "popularity", page: 1 }}
          basePath="/search"
        />
      </div>
    );
  }

  const getArr = (k: string) => {
    const raw = getStr(k);
    return raw ? raw.split(",").filter(Boolean) : undefined;
  };
  const getNum = (k: string) => {
    const v = getStr(k);
    return v && Number.isFinite(Number(v)) ? Number(v) : undefined;
  };

  const queryParams: ProductQueryParams = {
    q,
    brand: getArr("brand"),
    color: getArr("color"),
    material: getArr("material"),
    storage: getArr("storage"),
    ram: getArr("ram"),
    minPrice: getNum("minPrice"),
    maxPrice: getNum("maxPrice"),
    minRating: getNum("minRating"),
    minDiscount: getNum("minDiscount"),
    inStockOnly: getStr("inStock") === "1",
    sort: (getStr("sort") as ProductQueryParams["sort"]) || "popularity",
    page: getNum("page") ?? 1,
    limit: 24,
  };

  const result = await queryProducts(queryParams);

  let didYouMean: string | null = null;
  if (result.total === 0 && q.length >= 3) {
    const vocabRes = await client.execute(
      `SELECT name FROM categories UNION SELECT name FROM subcategories UNION SELECT name FROM brands`
    );
    let bestDist = Infinity;
    for (const r of vocabRes.rows) {
      const cand = String(r.name);
      const d = levenshtein(q.toLowerCase(), cand.toLowerCase());
      if (d < bestDist && d <= Math.max(2, Math.floor(q.length / 3))) {
        bestDist = d;
        didYouMean = cand;
      }
    }
  }

  return (
    <CatalogExplorer
      title={`Search: "${q}"`}
      description={`Showing indexed results matching "${q}" across titles, brands, specifications, and finishes.`}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Search", href: "/search" },
        { label: q },
      ]}
      relatedCategories={categories.slice(0, 4)}
      initialItems={result.items}
      initialTotal={result.total}
      initialPage={result.page}
      initialTotalPages={result.totalPages}
      initialFacets={result.facets}
      initialParams={queryParams}
      basePath="/search"
      didYouMean={didYouMean}
    />
  );
}
