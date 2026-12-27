import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { levenshtein } from "@/lib/utils";

const TRENDING_SEARCHES = [
  "wireless headphones",
  "titanium smartphone",
  "oled laptop",
  "mechanical keyboard",
  "luxury watch",
  "air fryer",
  "running sneakers",
  "silk saree",
];

export async function GET(req: NextRequest) {
  try {
    await ensureDbPragmas();
    const qRaw = req.nextUrl.searchParams.get("q") || "";
    const q = qRaw.trim();

    if (!q) {
      return NextResponse.json({
        query: "",
        products: [],
        categories: [],
        brands: [],
        trending: TRENDING_SEARCHES,
        didYouMean: null,
      });
    }

    const qLower = q.toLowerCase();
    const tokens = qLower.split(/\s+/).filter(Boolean).slice(0, 6);

    // 1. Category & Subcategory suggestions
    const catRes = await client.execute({
      sql: `
        SELECT id, slug, name, image FROM categories WHERE LOWER(name) LIKE ? LIMIT 4
      `,
      args: [`%${qLower}%`],
    });
    const subRes = await client.execute({
      sql: `
        SELECT s.id, s.slug, s.name, c.slug as cat_slug, c.name as cat_name
        FROM subcategories s JOIN categories c ON s.category_id = c.id
        WHERE LOWER(s.name) LIKE ? LIMIT 5
      `,
      args: [`%${qLower}%`],
    });

    // 2. Brand suggestions
    const brandRes = await client.execute({
      sql: `SELECT id, slug, name, tier FROM brands WHERE LOWER(name) LIKE ? LIMIT 5`,
      args: [`%${qLower}%`],
    });

    // 3. FTS5 search with prefix wildcard for partial word matching
    let ftsIds: string[] = [];
    try {
      const ftsQuery = tokens.map((t) => `${t.replace(/[^a-z0-9]/g, "")}*`).filter((t) => t.length > 1).join(" AND ");
      if (ftsQuery) {
        const ftsRes = await client.execute({
          sql: `SELECT product_id FROM products_fts WHERE products_fts MATCH ? LIMIT 12`,
          args: [ftsQuery],
        });
        ftsIds = ftsRes.rows.map((r) => String(r.product_id));
      }
    } catch {
      // Fallback gracefully if query contains special FTS characters
    }

    let productRows: Record<string, unknown>[] = [];
    if (ftsIds.length > 0) {
      const prodRes = await client.execute({
        sql: `
          SELECT p.id, p.slug, p.name, p.brand, p.price, p.original_price, p.discount_percentage,
                 p.thumbnail, p.rating, p.primary_color, c.name as category_name, c.slug as category_slug
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.id IN (${ftsIds.map(() => "?").join(",")}) AND p.status = 'active'
          ORDER BY p.sold_count DESC
          LIMIT 8
        `,
        args: ftsIds,
      });
      productRows = prodRes.rows as unknown as Record<string, unknown>[];
    }

    // Fallback LIKE token intersection if FTS returned < 4 results (e.g., partial mid-word or attribute match)
    if (productRows.length < 4 && tokens.length > 0) {
      const likes = tokens.map(() => `p.search_keywords LIKE ?`).join(" AND ");
      const likeArgs = tokens.map((t) => `%${t}%`);
      const fallbackRes = await client.execute({
        sql: `
          SELECT p.id, p.slug, p.name, p.brand, p.price, p.original_price, p.discount_percentage,
                 p.thumbnail, p.rating, p.primary_color, c.name as category_name, c.slug as category_slug
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.status = 'active' AND (${likes})
          ORDER BY p.sold_count DESC
          LIMIT 8
        `,
        args: likeArgs,
      });
      const existingIds = new Set(productRows.map((r) => String(r.id)));
      for (const r of fallbackRes.rows as unknown as Record<string, unknown>[]) {
        if (!existingIds.has(String(r.id))) {
          productRows.push(r);
          existingIds.add(String(r.id));
        }
      }
    }

    // 4. Typo tolerance ("Did you mean") when 0 results found
    let didYouMean: string | null = null;
    if (productRows.length === 0 && qLower.length >= 3) {
      const vocabRes = await client.execute(
        `SELECT name FROM categories UNION SELECT name FROM subcategories UNION SELECT name FROM brands`
      );
      let bestTerm: string | null = null;
      let bestDist = Infinity;
      for (const row of vocabRes.rows) {
        const candidate = String(row.name).toLowerCase();
        const words = candidate.split(/\s+/);
        for (const w of [candidate, ...words]) {
          if (Math.abs(w.length - qLower.length) > 3) continue;
          const d = levenshtein(qLower, w);
          if (d < bestDist && d <= Math.max(2, Math.floor(qLower.length / 3))) {
            bestDist = d;
            bestTerm = String(row.name);
          }
        }
      }
      if (bestTerm) {
        didYouMean = bestTerm;
      }
    }

    return NextResponse.json({
      query: q,
      products: productRows.slice(0, 8).map((p) => ({
        id: String(p.id),
        slug: String(p.slug),
        name: String(p.name),
        brand: String(p.brand),
        price: Number(p.price),
        originalPrice: Number(p.original_price),
        discountPercentage: Number(p.discount_percentage),
        thumbnail: String(p.thumbnail),
        rating: Number(p.rating),
        categoryName: String(p.category_name),
        categorySlug: String(p.category_slug),
      })),
      categories: [
        ...catRes.rows.map((c) => ({
          type: "category",
          name: String(c.name),
          href: `/category/${c.slug}`,
          image: String(c.image),
        })),
        ...subRes.rows.map((s) => ({
          type: "subcategory",
          name: `${s.name} in ${s.cat_name}`,
          href: `/category/${s.cat_slug}/${s.slug}`,
          image: null,
        })),
      ].slice(0, 6),
      brands: brandRes.rows.map((b) => ({
        name: String(b.name),
        slug: String(b.slug),
        href: `/shop?brand=${encodeURIComponent(String(b.name))}`,
      })),
      trending: TRENDING_SEARCHES,
      didYouMean,
    });
  } catch (err) {
    console.error("GET /api/search error:", err);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
