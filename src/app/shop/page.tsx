import React from "react";
import type { Metadata } from "next";
import { getAllCategoriesWithCounts, queryProducts, type ProductQueryParams } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/catalog/CatalogExplorer";

export const metadata: Metadata = {
  title: "Shop All Products",
  description: "Explore 10,500+ curated flagship products across 20 departments on BUYKART.",
};

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const getStr = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]);
  const getArr = (k: string) => {
    const raw = getStr(k);
    return raw ? raw.split(",").filter(Boolean) : undefined;
  };
  const getNum = (k: string) => {
    const v = getStr(k);
    return v && Number.isFinite(Number(v)) ? Number(v) : undefined;
  };

  const params: ProductQueryParams = {
    q: getStr("q"),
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
    featured: getStr("featured") === "1",
    bestseller: getStr("bestseller") === "1",
    newArrival: getStr("newArrival") === "1",
    flashDeal: getStr("flashDeal") === "1",
    editorsPick: getStr("editorsPick") === "1",
    sort: (getStr("sort") as ProductQueryParams["sort"]) || "popularity",
    page: getNum("page") ?? 1,
    limit: 24,
  };

  const [categories, result] = await Promise.all([
    getAllCategoriesWithCounts(),
    queryProducts(params),
  ]);

  return (
    <CatalogExplorer
      title="Explore All Products"
      description="Browse our complete multi-category catalog with real-time specification filtering, instant sorting, and verified stock."
      bannerImage="/images/banners/hero-seasonal.jpg"
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Shop All" }]}
      relatedCategories={categories}
      initialItems={result.items}
      initialTotal={result.total}
      initialPage={result.page}
      initialTotalPages={result.totalPages}
      initialFacets={result.facets}
      initialParams={params}
      basePath="/shop"
    />
  );
}
