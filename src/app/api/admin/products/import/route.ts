import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";
import { calculateDiscount, slugify } from "@/lib/utils";
import { getSubcategoryImageSet } from "@/lib/images";

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const { csv } = (await req.json()) as { csv?: string };
  if (!csv || !csv.trim()) {
    return NextResponse.json({ error: "CSV text is required" }, { status: 400 });
  }

  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    return NextResponse.json({ error: "CSV must include header row and at least 1 product row" }, { status: 400 });
  }

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  let imported = 0;
  const nowIso = new Date().toISOString();

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });

    const name = row.name;
    const brand = row.brand || "BUYKART";
    const catSlug = row.category_slug || "electronics";
    const subSlug = row.subcategory_slug || "smartphones";
    const price = Number(row.price);
    const originalPrice = Number(row.original_price || price);
    const stock = Math.max(0, Number(row.stock_quantity || 20));
    if (!name || !Number.isFinite(price) || price <= 0) continue;

    const catRes = await client.execute({ sql: `SELECT id, name FROM categories WHERE slug = ? LIMIT 1`, args: [catSlug] });
    const subRes = await client.execute({ sql: `SELECT id, name FROM subcategories WHERE slug = ? LIMIT 1`, args: [subSlug] });
    if (catRes.rows.length === 0 || subRes.rows.length === 0) continue;

    const brandRes = await client.execute({ sql: `SELECT id FROM brands WHERE LOWER(name) = LOWER(?) LIMIT 1`, args: [brand] });
    let brandId = brandRes.rows[0]?.id ? String(brandRes.rows[0].id) : "";
    if (!brandId) {
      brandId = `brd_${crypto.randomUUID().slice(0, 8)}`;
      await client.execute({
        sql: `INSERT OR IGNORE INTO brands (id, slug, name, logo, description, tier, featured, country) VALUES (?, ?, ?, '', ?, 'premium', 0, 'Global')`,
        args: [brandId, slugify(brand), brand, `${brand} Partner`],
      });
    }

    const id = `prd_${crypto.randomUUID().slice(0, 10)}`;
    const sku = row.sku || `VXR-CSV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const slug = `${slugify(name)}-${sku.toLowerCase()}`;
    const imgs = getSubcategoryImageSet(catSlug, subSlug, "Obsidian Black");
    const discount = calculateDiscount(Math.max(price, originalPrice), price);
    const keywords = `${name} ${brand} ${catRes.rows[0].name} ${subRes.rows[0].name} ${sku}`.toLowerCase();

    await client.execute({
      sql: `INSERT OR IGNORE INTO products (
        id, sku, slug, name, brand_id, brand, category_id, subcategory_id,
        short_description, full_description, price, original_price, discount_percentage,
        currency, stock_quantity, rating, review_count, sold_count,
        thumbnail, image_gallery, available_colors, available_sizes,
        primary_color, material, storage, ram, specifications, tags, search_keywords,
        seller_id, delivery_days, warranty, return_policy,
        featured, bestseller, new_arrival, flash_deal, editors_pick, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, 4.6, 1, 0, ?, ?, '[]', '["Standard"]', 'Obsidian Black', 'Premium Build', NULL, NULL, '{}', '[]', ?, 'sel_01', 2, '1 Year Brand Warranty', '10-Day Replacement', 0, 0, 1, 0, 0, 'active', ?, ?)`,
      args: [
        id, sku, slug, name, brandId, brand, String(catRes.rows[0].id), String(subRes.rows[0].id),
        `${brand} ${name}`, `${brand} ${name} imported via BUYKART catalog pipeline.`,
        price, Math.max(price, originalPrice), discount, stock, imgs.thumbnail, JSON.stringify(imgs.gallery),
        keywords, nowIso, nowIso,
      ],
    });
    await client.execute({
      sql: `INSERT INTO products_fts (product_id, name, brand, short_description, search_keywords, category_name, subcategory_name)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [id, name, brand, name, keywords, String(catRes.rows[0].name), String(subRes.rows[0].name)],
    });
    imported++;
  }

  return NextResponse.json({ imported });
}
