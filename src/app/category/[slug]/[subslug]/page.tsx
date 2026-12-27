import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllCategoriesWithCounts, queryProducts, type ProductQueryParams } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/catalog/CatalogExplorer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; subslug: string }>;
}): Promise<Metadata> {
  const { slug, subslug } = await params;
  const cats = await getAllCategoriesWithCounts();
  const cat = cats.find((c) => c.slug === slug);
  const sub = cat?.subcategories?.find((s) => s.slug === subslug);
  if (!cat || !sub) return { title: "Collection Not Found" };
  return {
    title: `${sub.name} — ${cat.name}`,
    description: sub.description,
  };
}

export default async function SubcategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; subslug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug, subslug } = await params;
  const sp = await searchParams;
  const categories = await getAllCategoriesWithCounts();
  const category = categories.find((c) => c.slug === slug);
  const sub = category?.subcategories?.find((s) => s.slug === subslug);
  if (!category || !sub) notFound();

  const getStr = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]);
  const getArr = (k: string) => {
    const raw = getStr(k);
    return raw ? raw.split(",").filter(Boolean) : undefined;
  };
  const getNum = (k: string) => {
    const v = getStr(k);
    return v && Number.isFinite(Number(v)) ? Number(v) : undefined;
  };

  const queryParams: ProductQueryParams = {
    categorySlug: category.slug,
    subcategorySlug: sub.slug,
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
    sort: (getStr("sort") as ProductQueryParams["sort"]) || "popularity",
    page: getNum("page") ?? 1,
    limit: 24,
  };

  const result = await queryProducts(queryParams);
  const related = categories.filter((c) => c.id !== category.id).slice(0, 4);

  return (
    <CatalogExplorer
      title={`${sub.name}`}
      description={`${sub.description} — Part of our ${category.name} collection.`}
      bannerImage={category.bannerImage}
      accentColor={category.accentColor}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: category.name, href: `/category/${category.slug}` },
        { label: sub.name },
      ]}
      category={category}
      activeSubcategory={sub}
      relatedCategories={related}
      initialItems={result.items}
      initialTotal={result.total}
      initialPage={result.page}
      initialTotalPages={result.totalPages}
      initialFacets={result.facets}
      initialParams={queryParams}
      basePath={`/category/${category.slug}/${sub.slug}`}
    />
  );
}
