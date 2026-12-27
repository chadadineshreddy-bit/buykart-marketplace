import { NextRequest, NextResponse } from "next/server";
import { queryProducts, type ProductQueryParams } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const parseArr = (key: string) => {
      const vals = sp.getAll(key).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
      return vals.length > 0 ? vals : undefined;
    };
    const parseNum = (key: string) => {
      const val = sp.get(key);
      if (!val) return undefined;
      const n = Number(val);
      return Number.isFinite(n) ? n : undefined;
    };

    const params: ProductQueryParams = {
      categorySlug: sp.get("category") || undefined,
      subcategorySlug: sp.get("subcategory") || undefined,
      brand: parseArr("brand"),
      q: sp.get("q") || undefined,
      minPrice: parseNum("minPrice"),
      maxPrice: parseNum("maxPrice"),
      minRating: parseNum("minRating"),
      minDiscount: parseNum("minDiscount"),
      inStockOnly: sp.get("inStock") === "1" || sp.get("inStock") === "true",
      color: parseArr("color"),
      size: parseArr("size"),
      material: parseArr("material"),
      storage: parseArr("storage"),
      ram: parseArr("ram"),
      featured: sp.get("featured") === "1" ? true : undefined,
      bestseller: sp.get("bestseller") === "1" ? true : undefined,
      newArrival: sp.get("newArrival") === "1" ? true : undefined,
      flashDeal: sp.get("flashDeal") === "1" ? true : undefined,
      editorsPick: sp.get("editorsPick") === "1" ? true : undefined,
      sort: (sp.get("sort") as ProductQueryParams["sort"]) || "popularity",
      page: parseNum("page") ?? 1,
      limit: parseNum("limit") ?? 24,
    };

    const result = await queryProducts(params);
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}
