"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  SlidersHorizontal,
  X,
  Search,
  ChevronRight,
  ChevronLeft,
  Star,
  RotateCcw,
  Sparkles,
  LayoutGrid,
  List,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { CategoryDTO, ProductDTO, SubcategoryDTO } from "@/types/ecommerce";
import type { FacetCounts, ProductQueryParams } from "@/lib/catalog";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn, formatINR, formatIndianNumber } from "@/lib/utils";

interface CatalogExplorerProps {
  title: string;
  description: string;
  bannerImage?: string;
  accentColor?: string;
  breadcrumbs: { label: string; href?: string }[];
  category?: CategoryDTO;
  activeSubcategory?: SubcategoryDTO;
  relatedCategories?: CategoryDTO[];
  initialItems: ProductDTO[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialFacets: FacetCounts;
  initialParams: ProductQueryParams;
  basePath: string;
  didYouMean?: string | null;
}

export function CatalogExplorer({
  title,
  description,
  bannerImage,
  accentColor = "#3B82F6",
  breadcrumbs,
  category,
  activeSubcategory,
  relatedCategories = [],
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialFacets,
  initialParams,
  basePath,
  didYouMean,
}: CatalogExplorerProps) {
  const router = useRouter();
  const { cart, addToCart, updateCartItem, setCartOpen } = useStore();
  const [items, setItems] = useState<ProductDTO[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [facets, setFacets] = useState<FacetCounts>(initialFacets);
  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Filter states
  const [searchInput, setSearchInput] = useState(initialParams.q || "");
  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    Array.isArray(initialParams.brand) ? initialParams.brand : initialParams.brand ? [initialParams.brand] : []
  );
  const [selectedColors, setSelectedColors] = useState<string[]>(
    Array.isArray(initialParams.color) ? initialParams.color : initialParams.color ? [initialParams.color] : []
  );
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>(
    Array.isArray(initialParams.material) ? initialParams.material : initialParams.material ? [initialParams.material] : []
  );
  const [selectedStorages, setSelectedStorages] = useState<string[]>(
    Array.isArray(initialParams.storage) ? initialParams.storage : initialParams.storage ? [initialParams.storage] : []
  );
  const [selectedRams, setSelectedRams] = useState<string[]>(
    Array.isArray(initialParams.ram) ? initialParams.ram : initialParams.ram ? [initialParams.ram] : []
  );
  const [minPrice, setMinPrice] = useState<string>(initialParams.minPrice ? String(initialParams.minPrice) : "");
  const [maxPrice, setMaxPrice] = useState<string>(initialParams.maxPrice ? String(initialParams.maxPrice) : "");
  const [minRating, setMinRating] = useState<number | undefined>(initialParams.minRating);
  const [minDiscount, setMinDiscount] = useState<number | undefined>(initialParams.minDiscount);
  const [inStockOnly, setInStockOnly] = useState<boolean>(Boolean(initialParams.inStockOnly));
  const [sort, setSort] = useState<NonNullable<ProductQueryParams["sort"]>>(initialParams.sort || "popularity");

  // Sync props when route changes
  useEffect(() => {
    setItems(initialItems);
    setTotal(initialTotal);
    setPage(initialPage);
    setTotalPages(initialTotalPages);
    setFacets(initialFacets);
  }, [initialItems, initialTotal, initialPage, initialTotalPages, initialFacets]);

  const fetchFiltered = useCallback(
    async (nextPage = 1, override?: Partial<{
      q: string;
      brands: string[];
      colors: string[];
      materials: string[];
      storages: string[];
      rams: string[];
      minP: string;
      maxP: string;
      rating: number | undefined;
      discount: number | undefined;
      inStock: boolean;
      sortVal: NonNullable<ProductQueryParams["sort"]>;
    }>) => {
      setLoading(true);
      const qVal = override?.q !== undefined ? override.q : searchInput;
      const bVal = override?.brands !== undefined ? override.brands : selectedBrands;
      const cVal = override?.colors !== undefined ? override.colors : selectedColors;
      const mVal = override?.materials !== undefined ? override.materials : selectedMaterials;
      const sVal = override?.storages !== undefined ? override.storages : selectedStorages;
      const rVal = override?.rams !== undefined ? override.rams : selectedRams;
      const minP = override?.minP !== undefined ? override.minP : minPrice;
      const maxP = override?.maxP !== undefined ? override.maxP : maxPrice;
      const rat = override && "rating" in override ? override.rating : minRating;
      const disc = override && "discount" in override ? override.discount : minDiscount;
      const stock = override?.inStock !== undefined ? override.inStock : inStockOnly;
      const sortVal = override?.sortVal !== undefined ? override.sortVal : sort;

      const qs = new URLSearchParams();
      if (category?.slug) qs.set("category", category.slug);
      if (activeSubcategory?.slug) qs.set("subcategory", activeSubcategory.slug);
      if (qVal.trim()) qs.set("q", qVal.trim());
      if (bVal.length > 0) qs.set("brand", bVal.join(","));
      if (cVal.length > 0) qs.set("color", cVal.join(","));
      if (mVal.length > 0) qs.set("material", mVal.join(","));
      if (sVal.length > 0) qs.set("storage", sVal.join(","));
      if (rVal.length > 0) qs.set("ram", rVal.join(","));
      if (minP) qs.set("minPrice", minP);
      if (maxP) qs.set("maxPrice", maxP);
      if (rat) qs.set("minRating", String(rat));
      if (disc) qs.set("minDiscount", String(disc));
      if (stock) qs.set("inStock", "1");
      if (initialParams.featured) qs.set("featured", "1");
      if (initialParams.bestseller) qs.set("bestseller", "1");
      if (initialParams.newArrival) qs.set("newArrival", "1");
      if (initialParams.flashDeal) qs.set("flashDeal", "1");
      if (initialParams.editorsPick) qs.set("editorsPick", "1");
      qs.set("sort", sortVal);
      qs.set("page", String(nextPage));
      qs.set("limit", "24");

      try {
        const res = await fetch(`/api/products?${qs.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setItems(data.items);
          setTotal(data.total);
          setPage(data.page);
          setTotalPages(data.totalPages);
          setFacets(data.facets);
        }

        // Update browser URL cleanly without category/subcategory/limit clutter
        const urlQs = new URLSearchParams(qs);
        urlQs.delete("category");
        urlQs.delete("subcategory");
        urlQs.delete("limit");
        if (nextPage === 1) urlQs.delete("page");
        const qStr = urlQs.toString();
        window.history.replaceState(window.history.state, "", qStr ? `${basePath}?${qStr}` : basePath);
      } finally {
        setLoading(false);
      }
    },
    [
      activeSubcategory?.slug,
      basePath,
      category?.slug,
      inStockOnly,
      initialParams.bestseller,
      initialParams.editorsPick,
      initialParams.featured,
      initialParams.flashDeal,
      initialParams.newArrival,
      maxPrice,
      minDiscount,
      minPrice,
      minRating,
      searchInput,
      selectedBrands,
      selectedColors,
      selectedMaterials,
      selectedRams,
      selectedStorages,
      sort,
    ]
  );

  const toggleArr = (list: string[], val: string) =>
    list.includes(val) ? list.filter((x) => x !== val) : [...list, val];

  const clearAll = () => {
    setSearchInput("");
    setSelectedBrands([]);
    setSelectedColors([]);
    setSelectedMaterials([]);
    setSelectedStorages([]);
    setSelectedRams([]);
    setMinPrice("");
    setMaxPrice("");
    setMinRating(undefined);
    setMinDiscount(undefined);
    setInStockOnly(false);
    setSort("popularity");
    fetchFiltered(1, {
      q: "",
      brands: [],
      colors: [],
      materials: [],
      storages: [],
      rams: [],
      minP: "",
      maxP: "",
      rating: undefined,
      discount: undefined,
      inStock: false,
      sortVal: "popularity",
    });
  };

  // Active filter chips
  const activeChips: { label: string; onRemove: () => void }[] = [
    ...selectedBrands.map((b) => ({
      label: `Brand: ${b}`,
      onRemove: () => {
        const next = selectedBrands.filter((x) => x !== b);
        setSelectedBrands(next);
        fetchFiltered(1, { brands: next });
      },
    })),
    ...selectedColors.map((c) => ({
      label: `Color: ${c}`,
      onRemove: () => {
        const next = selectedColors.filter((x) => x !== c);
        setSelectedColors(next);
        fetchFiltered(1, { colors: next });
      },
    })),
    ...selectedMaterials.map((m) => ({
      label: `Material: ${m}`,
      onRemove: () => {
        const next = selectedMaterials.filter((x) => x !== m);
        setSelectedMaterials(next);
        fetchFiltered(1, { materials: next });
      },
    })),
    ...selectedStorages.map((s) => ({
      label: `Storage: ${s}`,
      onRemove: () => {
        const next = selectedStorages.filter((x) => x !== s);
        setSelectedStorages(next);
        fetchFiltered(1, { storages: next });
      },
    })),
    ...selectedRams.map((r) => ({
      label: `RAM: ${r}`,
      onRemove: () => {
        const next = selectedRams.filter((x) => x !== r);
        setSelectedRams(next);
        fetchFiltered(1, { rams: next });
      },
    })),
    ...(minPrice || maxPrice
      ? [
          {
            label: `Price: ${minPrice ? formatINR(Number(minPrice)) : "₹0"} – ${maxPrice ? formatINR(Number(maxPrice)) : "Any"}`,
            onRemove: () => {
              setMinPrice("");
              setMaxPrice("");
              fetchFiltered(1, { minP: "", maxP: "" });
            },
          },
        ]
      : []),
    ...(minRating
      ? [
          {
            label: `${minRating}★ & above`,
            onRemove: () => {
              setMinRating(undefined);
              fetchFiltered(1, { rating: undefined });
            },
          },
        ]
      : []),
    ...(minDiscount
      ? [
          {
            label: `${minDiscount}%+ Discount`,
            onRemove: () => {
              setMinDiscount(undefined);
              fetchFiltered(1, { discount: undefined });
            },
          },
        ]
      : []),
    ...(inStockOnly
      ? [
          {
            label: "In Stock Only",
            onRemove: () => {
              setInStockOnly(false);
              fetchFiltered(1, { inStock: false });
            },
          },
        ]
      : []),
  ];

  const FilterPanelContent = () => (
    <div className="space-y-5 text-xs">
      {/* Search within */}
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          Search Within
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchFiltered(1);
          }}
          className="flex gap-1.5"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Model, spec, keyword..."
              className="w-full rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 py-2 pl-8 pr-2 text-xs text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-500"
          >
            Go
          </button>
        </form>
      </div>

      {/* Availability */}
      <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 cursor-pointer">
        <span className="font-semibold text-slate-800 dark:text-slate-200">In Stock Only</span>
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => {
            setInStockOnly(e.target.checked);
            fetchFiltered(1, { inStock: e.target.checked });
          }}
          className="h-4 w-4 accent-blue-500"
        />
      </label>

      {/* Price Range */}
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          Price Range (₹)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder={`Min ${facets.priceRange.min}`}
            className="rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 px-2.5 py-2 text-xs text-stone-900 dark:text-white"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={`Max ${facets.priceRange.max}`}
            className="rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 px-2.5 py-2 text-xs text-stone-900 dark:text-white"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { label: "Under ₹999", min: "", max: "999" },
            { label: "Under ₹4,999", min: "", max: "4999" },
            { label: "₹5k–₹25k", min: "5000", max: "25000" },
            { label: "₹25k+", min: "25000", max: "" },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setMinPrice(preset.min);
                setMaxPrice(preset.max);
                fetchFiltered(1, { minP: preset.min, maxP: preset.max });
              }}
              className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] hover:border-cyan-400/40"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => fetchFiltered(1)}
          className="mt-2 w-full rounded-xl border border-blue-500/35 bg-blue-500/10 py-1.5 font-semibold text-blue-500 dark:text-cyan-300 hover:bg-blue-500/20"
        >
          Apply Price
        </button>
      </div>

      {/* Brands */}
      {facets.brands.length > 0 && (
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
            Brands
          </p>
          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {facets.brands.map((b) => (
              <label key={b.value} className="flex items-center justify-between gap-2 cursor-pointer py-0.5">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(b.value)}
                    onChange={() => {
                      const next = toggleArr(selectedBrands, b.value);
                      setSelectedBrands(next);
                      fetchFiltered(1, { brands: next });
                    }}
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                  <span className="truncate">{b.value}</span>
                </span>
                <span className="text-[11px] text-slate-400">{b.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* RAM (only when relevant to category) */}
      {facets.rams.length > 0 && (
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
            Memory (RAM)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {facets.rams.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => {
                  const next = toggleArr(selectedRams, r.value);
                  setSelectedRams(next);
                  fetchFiltered(1, { rams: next });
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-[11px]",
                  selectedRams.includes(r.value)
                    ? "border-neutral-950 bg-neutral-950 text-white dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-300 font-bold"
                    : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                )}
              >
                {r.value}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Storage (only when relevant to category) */}
      {facets.storages.length > 0 && (
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
            Storage Capacity
          </p>
          <div className="flex flex-wrap gap-1.5">
            {facets.storages.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => {
                  const next = toggleArr(selectedStorages, s.value);
                  setSelectedStorages(next);
                  fetchFiltered(1, { storages: next });
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-[11px]",
                  selectedStorages.includes(s.value)
                    ? "border-neutral-950 bg-neutral-950 text-white dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-300 font-bold"
                    : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                )}
              >
                {s.value}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Color */}
      {facets.colors.length > 0 && (
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
            Color / Finish
          </p>
          <div className="flex flex-wrap gap-1.5">
            {facets.colors.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => {
                  const next = toggleArr(selectedColors, c.value);
                  setSelectedColors(next);
                  fetchFiltered(1, { colors: next });
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px]",
                  selectedColors.includes(c.value)
                    ? "border-neutral-950 bg-neutral-950 text-white dark:border-blue-400 dark:bg-blue-500/20 dark:text-blue-300 font-bold"
                    : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                )}
              >
                {c.value}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Material */}
      {facets.materials.length > 0 && (
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
            Material
          </p>
          <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
            {facets.materials.map((m) => (
              <label key={m.value} className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={selectedMaterials.includes(m.value)}
                    onChange={() => {
                      const next = toggleArr(selectedMaterials, m.value);
                      setSelectedMaterials(next);
                      fetchFiltered(1, { materials: next });
                    }}
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                  <span className="truncate">{m.value}</span>
                </span>
                <span className="text-[11px] text-slate-400">{m.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Rating */}
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          Customer Rating
        </p>
        <div className="space-y-1">
          {[4.5, 4.0, 3.5].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                const next = minRating === r ? undefined : r;
                setMinRating(next);
                fetchFiltered(1, { rating: next });
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors",
                minRating === r ? "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300 font-bold" : "text-neutral-700 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-white/5"
              )}
            >
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{r} &amp; above</span>
            </button>
          ))}
        </div>
      </div>

      {/* Discount */}
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          Discount
        </p>
        <div className="flex flex-wrap gap-1.5">
          {[10, 25, 35, 45].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                const next = minDiscount === d ? undefined : d;
                setMinDiscount(next);
                fetchFiltered(1, { discount: next });
              }}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-[11px]",
                minDiscount === d
                  ? "border-emerald-600 bg-emerald-100 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold"
                  : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              )}
            >
              {d}%+ Off
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-6">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap" aria-label="Breadcrumb">
        {breadcrumbs.map((bc, idx) => (
          <React.Fragment key={bc.label}>
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
            {bc.href ? (
              <Link href={bc.href} className="hover:text-cyan-400 transition-colors">
                {bc.label}
              </Link>
            ) : (
              <span className="font-semibold text-slate-900 dark:text-white">{bc.label}</span>
            )}
          </React.Fragment>
        ))}
      </nav>

      {/* Promotional Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-obsidian p-6 sm:p-9">
        {bannerImage && (
          <div className="absolute inset-0 opacity-35">
            <SmartImage src={bannerImage} alt={title} variant="banner" className="h-full w-full" />
          </div>
        )}
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-[110px] opacity-40"
          style={{ backgroundColor: accentColor }}
        />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
              <Sparkles className="h-3 w-3 text-amber-400" /> BUYKART Curated Department
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-4xl font-extrabold text-white">
              {title}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300">{description}</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/5 backdrop-blur-md px-4 py-2.5 text-right shrink-0">
            <p className="font-mono text-xl font-extrabold text-cyan-300">
              {formatIndianNumber(total)}
            </p>
            <p className="text-[11px] text-slate-400">Matching Products</p>
          </div>
        </div>

        {/* Subcategory Navigation Pills */}
        {category?.subcategories && category.subcategories.length > 0 && (
          <div className="relative z-10 mt-6 flex gap-2 overflow-x-auto py-1.5 px-0.5 no-scrollbar">
            <Link
              href={`/category/${category.slug}`}
              className={cn(
                "shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
                !activeSubcategory
                  ? "border-cyan-400/60 bg-cyan-500/20 text-white"
                  : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              All {category.name}
            </Link>
            {category.subcategories.map((sub) => (
              <Link
                key={sub.id}
                href={`/category/${category.slug}/${sub.slug}`}
                className={cn(
                  "shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
                  activeSubcategory?.slug === sub.slug
                    ? "border-cyan-400/60 bg-cyan-500/20 text-white"
                    : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                )}
              >
                {sub.name} ({sub.productCount})
              </Link>
            ))}
          </div>
        )}

        {/* Quick Department Strip on /shop */}
        {!category && relatedCategories.length > 0 && (
          <div className="relative z-10 mt-6 flex gap-2 overflow-x-auto py-1.5 px-0.5 no-scrollbar">
            {relatedCategories.map((rc) => (
              <Link
                key={rc.id}
                href={`/category/${rc.slug}`}
                className="shrink-0 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:bg-white/10 transition-all"
              >
                <span>{rc.name}</span>
                <span className="font-mono text-[10px] text-cyan-400">{rc.productCount}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Typo Tolerance Suggestion */}
      {didYouMean && (
        <div className="glass-panel rounded-2xl px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between">
          <span>
            Showing results or suggestions near your query. Did you mean{" "}
            <button
              type="button"
              onClick={() => router.push(`/search?q=${encodeURIComponent(didYouMean)}`)}
              className="font-bold underline text-neutral-950 dark:text-white"
            >
              {didYouMean}
            </button>
            ?
          </span>
        </div>
      )}

      {/* Main Content Layout: Filter Sidebar + Product Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 glass-panel rounded-2xl p-5 sticky top-24 max-h-[82vh] overflow-y-auto">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" /> Filters
            </span>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-rose-400 hover:underline"
              >
                Clear All
              </button>
            )}
          </div>
          <FilterPanelContent />
        </aside>

        {/* Right Product Area */}
        <div className="lg:col-span-9 space-y-4">
          {/* Toolbar: Mobile Filter Trigger + Active Count + Sort */}
          <div className="glass-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex lg:hidden items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-blue-500/40 bg-neutral-100 dark:bg-blue-500/15 px-3 py-2 text-xs font-semibold text-neutral-900 dark:text-cyan-300"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-neutral-950 text-white dark:bg-cyan-500 px-1.5 text-[10px] dark:text-obsidian font-bold">
                    {activeChips.length}
                  </span>
                )}
              </button>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Page <span className="font-bold text-slate-900 dark:text-white">{page}</span> of{" "}
                <span className="font-bold text-slate-900 dark:text-white">{totalPages}</span> •{" "}
                <span className="font-mono font-semibold text-neutral-900 dark:text-cyan-400">{formatIndianNumber(total)}</span> products
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden sm:inline-flex items-center rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "rounded-lg p-1.5 transition-colors",
                    viewMode === "grid" ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                  )}
                  aria-label="Grid view"
                  title="Grid View"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "rounded-lg p-1.5 transition-colors",
                    viewMode === "list" ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                  )}
                  aria-label="List view"
                  title="Detailed List View"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
              <label htmlFor="sort-select" className="text-xs text-slate-400">
                Sort:
              </label>
                <select
                id="sort-select"
                value={sort}
                onChange={(e) => {
                  const val = e.target.value as NonNullable<ProductQueryParams["sort"]>;
                  setSort(val);
                  fetchFiltered(1, { sortVal: val });
                }}
                className="rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/80 px-3 py-2 text-xs font-semibold text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
              >
                <option value="popularity">Popularity</option>
                <option value="bestselling">Best Selling</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Newest Arrivals</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-600 dark:text-cyan-300 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-300 transition-colors"
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 dark:text-slate-400 hover:text-neutral-950 dark:hover:text-white ml-1"
              >
                <RotateCcw className="h-3 w-3" /> Clear All
              </button>
            </div>
          )}

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div key={idx} className="glass-card rounded-2xl p-3 space-y-3">
                  <div className="aspect-square rounded-xl skeleton-shimmer" />
                  <div className="h-3 w-1/3 rounded skeleton-shimmer" />
                  <div className="h-4 w-full rounded skeleton-shimmer" />
                  <div className="h-8 w-full rounded-xl skeleton-shimmer" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                No products match your selected filters
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Try clearing one or more filters or broadening your price range to explore our 10,500+ item catalog.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-2 rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-semibold"
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-3">
              {items.map((p) => (
                <div key={p.id} className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <Link
                    href={`/product/${p.slug}`}
                    className="h-36 w-full sm:w-36 rounded-xl overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]"
                  >
                    <SmartImage src={p.thumbnail} alt={p.name} className="h-full w-full" zoomOnHover />
                  </Link>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold uppercase text-cyan-400">{p.brand}</span>
                      <span className="text-slate-500">•</span>
                      <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                        <Star className="h-3.5 w-3.5 fill-current" /> {p.rating.toFixed(1)} ({formatIndianNumber(p.reviewCount)})
                      </span>
                    </div>
                    <Link
                      href={`/product/${p.slug}`}
                      className="block font-display text-base font-bold text-slate-900 dark:text-white hover:text-cyan-300"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{p.shortDescription}</p>
                    <p className="text-[11px] text-emerald-400 flex items-center gap-1 pt-1">
                      <Truck className="h-3.5 w-3.5" /> Free BUYKART Assured Delivery in {p.deliveryDays}{" "}
                      {p.deliveryDays === 1 ? "day" : "days"}
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                    <div className="sm:text-right">
                      <p className="font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                        {formatINR(p.price)}
                      </p>
                      {p.originalPrice > p.price && (
                        <p className="font-mono text-xs text-slate-400 line-through">{formatINR(p.originalPrice)}</p>
                      )}
                    </div>
                    {(() => {
                      const ci = cart.items.find((x) => x.productId === p.id);
                      if (ci) {
                        return (
                          <div className="inline-flex items-center rounded-xl border border-neutral-900 dark:border-white bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateCartItem({ itemId: ci.id, quantity: ci.quantity - 1 })}
                              className="px-2.5 py-2 hover:bg-white/15 dark:hover:bg-black/10"
                              aria-label="Decrease quantity"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => setCartOpen(true)}
                              className="px-3 py-2 text-xs font-bold hover:underline"
                            >
                              In Bag ({ci.quantity})
                            </button>
                            <button
                              type="button"
                              disabled={ci.quantity >= p.stockQuantity}
                              onClick={() => updateCartItem({ itemId: ci.id, quantity: ci.quantity + 1 })}
                              className="px-2.5 py-2 hover:bg-white/15 dark:hover:bg-black/10 disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        );
                      }
                      return (
                        <button
                          type="button"
                          disabled={p.stockQuantity <= 0}
                          onClick={() => addToCart(p.id, null, 1, false)}
                          className="inline-flex items-center gap-1.5 rounded-xl btn-glow-primary px-4 py-2 text-xs font-bold disabled:opacity-50"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {p.stockQuantity <= 0 ? "Unavailable" : "Add to Bag"}
                        </button>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="glass-panel rounded-2xl px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                  fetchFiltered(page - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold disabled:opacity-40 hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(7, totalPages) }).map((_, idx) => {
                  let pNum = idx + 1;
                  if (totalPages > 7 && page > 4) {
                    pNum = Math.min(totalPages - 6 + idx, page - 3 + idx);
                  }
                  if (pNum < 1 || pNum > totalPages) return null;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => {
                        fetchFiltered(pNum);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={cn(
                        "h-8 min-w-[32px] rounded-lg px-2 font-mono text-xs font-bold transition-colors",
                        pNum === page
                          ? "btn-glow-primary"
                          : "border border-neutral-300 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/10 text-neutral-700 dark:text-slate-400"
                      )}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => {
                  fetchFiltered(page + 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-900 dark:text-white disabled:opacity-40 hover:bg-neutral-100 dark:hover:bg-white/10"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Related Collections */}
      {relatedCategories.length > 0 && (
        <section className="pt-8 border-t border-white/10">
          <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white mb-4">
            Related Departments
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {relatedCategories.slice(0, 4).map((rc) => (
              <Link
                key={rc.id}
                href={`/category/${rc.slug}`}
                className="glass-card rounded-2xl p-3 flex items-center gap-3 hover:-translate-y-0.5"
              >
                <div className="h-12 w-12 rounded-xl overflow-hidden shrink-0 border border-white/10">
                  <SmartImage src={rc.image} alt={rc.name} className="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{rc.name}</p>
                  <p className="text-[11px] text-slate-400">{rc.productCount} products</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Mobile Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMobileFiltersOpen(false)} />
            <div className="relative z-10 w-full max-h-[85vh] rounded-t-3xl glass-panel border-t border-neutral-200 dark:border-white/20 p-5 overflow-y-auto animate-in slide-in-from-bottom duration-200">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-neutral-200 dark:border-white/10">
                <span className="font-display text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-neutral-900 dark:text-cyan-400" /> Filter Products
                </span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={clearAll} className="text-xs font-semibold text-rose-400">
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="rounded-xl p-1.5 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <FilterPanelContent />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-5 w-full rounded-xl btn-glow-primary py-3 text-xs font-bold"
            >
              Show {formatIndianNumber(total)} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
