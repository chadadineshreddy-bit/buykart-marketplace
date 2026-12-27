import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";
import { calculateDiscount, slugify } from "@/lib/utils";
import { getSubcategoryImageSet } from "@/lib/images";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim().toLowerCase() || "";
  const stockFilter = sp.get("stock") || "all"; // all | low | out
  const statusFilter = sp.get("status") || "all";
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit") ?? 20)));
  const offset = (page - 1) * limit;

  const where: string[] = ["1=1"];
  const args: (string | number)[] = [];
  if (q) {
    where.push("(LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.brand) LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (stockFilter === "low") where.push("p.stock_quantity > 0 AND p.stock_quantity <= 5");
  if (stockFilter === "out") where.push("p.stock_quantity = 0");
  if (statusFilter !== "all") {
    where.push("p.status = ?");
    args.push(statusFilter);
  }

  const whereSql = where.join(" AND ");
  const countRes = await client.execute({
    sql: `SELECT COUNT(*) as total FROM products p WHERE ${whereSql}`,
    args,
  });
  const total = Number(countRes.rows[0]?.total ?? 0);

  const itemsRes = await client.execute({
    sql: `
      SELECT p.id, p.sku, p.slug, p.name, p.brand, p.price, p.original_price, p.discount_percentage,
             p.stock_quantity, p.status, p.thumbnail, p.rating, p.sold_count,
             c.name as category_name, sc.name as subcategory_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      JOIN subcategories sc ON p.subcategory_id = sc.id
      WHERE ${whereSql}
      ORDER BY p.updated_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [...args, limit, offset],
  });

  return NextResponse.json({
    items: itemsRes.rows,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const body = await req.json();
  const name = String(body.name || "").trim();
  const brand = String(body.brand || "").trim();
  const categoryId = String(body.categoryId || "");
  const subcategoryId = String(body.subcategoryId || "");
  const price = Number(body.price);
  const originalPrice = Number(body.originalPrice || price);
  const stockQuantity = Math.max(0, Number(body.stockQuantity ?? 25));

  if (!name || !brand || !categoryId || !subcategoryId || !Number.isFinite(price) || price <= 0) {
    return NextResponse.json({ error: "Name, brand, category, subcategory, and valid price are required" }, { status: 400 });
  }

  const catRes = await client.execute({ sql: `SELECT slug, name FROM categories WHERE id = ?`, args: [categoryId] });
  const subRes = await client.execute({ sql: `SELECT slug, name FROM subcategories WHERE id = ?`, args: [subcategoryId] });
  if (catRes.rows.length === 0 || subRes.rows.length === 0) {
    return NextResponse.json({ error: "Invalid category or subcategory" }, { status: 400 });
  }
  const catSlug = String(catRes.rows[0].slug);
  const subSlug = String(subRes.rows[0].slug);

  const brandRes = await client.execute({ sql: `SELECT id FROM brands WHERE LOWER(name) = LOWER(?) LIMIT 1`, args: [brand] });
  let brandId = brandRes.rows[0]?.id ? String(brandRes.rows[0].id) : "";
  if (!brandId) {
    brandId = `brd_${crypto.randomUUID().slice(0, 8)}`;
    await client.execute({
      sql: `INSERT INTO brands (id, slug, name, logo, description, tier, featured, country) VALUES (?, ?, ?, '', ?, 'premium', 0, 'Global')`,
      args: [brandId, slugify(brand), brand, `${brand} Marketplace Partner`],
    });
  }

  const id = `prd_${crypto.randomUUID().slice(0, 10)}`;
  const sku = String(body.sku || `VXR-ADM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`);
  const slug = `${slugify(name)}-${sku.toLowerCase()}`;
  const discountPercentage = calculateDiscount(Math.max(price, originalPrice), price);
  const imgs = getSubcategoryImageSet(catSlug, subSlug, body.primaryColor || "Obsidian Black");
  const thumbnail = body.thumbnail ? String(body.thumbnail) : imgs.thumbnail;
  const nowIso = new Date().toISOString();
  const shortDesc = String(body.shortDescription || `${brand} ${name} crafted for everyday reliability.`);
  const fullDesc = String(body.fullDescription || shortDesc);
  const keywords = `${name} ${brand} ${catRes.rows[0].name} ${subRes.rows[0].name} ${sku}`.toLowerCase();

  await client.execute({
    sql: `INSERT INTO products (
      id, sku, slug, name, brand_id, brand, category_id, subcategory_id,
      short_description, full_description, price, original_price, discount_percentage,
      currency, stock_quantity, rating, review_count, sold_count,
      thumbnail, image_gallery, available_colors, available_sizes,
      primary_color, material, storage, ram, specifications, tags, search_keywords,
      seller_id, delivery_days, warranty, return_policy,
      featured, bestseller, new_arrival, flash_deal, editors_pick, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, 4.7, 1, 0, ?, ?, '[]', '["Standard"]', ?, ?, ?, ?, '{}', '[]', ?, 'sel_01', 2, '1 Year Brand Warranty', '10-Day Replacement', 0, 0, 1, 0, 0, ?, ?, ?)`,
    args: [
      id, sku, slug, name, brandId, brand, categoryId, subcategoryId,
      shortDesc, fullDesc, price, Math.max(price, originalPrice), discountPercentage,
      stockQuantity, thumbnail, JSON.stringify([thumbnail, ...imgs.gallery.slice(1)]),
      body.primaryColor || "Obsidian Black", body.material || "Premium Composite",
      body.storage || null, body.ram || null, keywords,
      body.status || "active", nowIso, nowIso,
    ],
  });

  await client.execute({
    sql: `INSERT INTO products_fts (product_id, name, brand, short_description, search_keywords, category_name, subcategory_name)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [id, name, brand, shortDesc, keywords, String(catRes.rows[0].name), String(subRes.rows[0].name)],
  });

  return NextResponse.json({ id, sku, slug }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const body = await req.json();
  const nowIso = new Date().toISOString();

  // Bulk price percentage update across a category or list of IDs
  if (body.action === "bulk_price_update") {
    const pct = Number(body.percentageDelta); // e.g., -10 for 10% markdown, +5 for 5% increase
    if (!Number.isFinite(pct) || pct <= -90 || pct >= 200) {
      return NextResponse.json({ error: "Invalid percentage delta" }, { status: 400 });
    }
    const factor = 1 + pct / 100;
    if (body.categoryId) {
      await client.execute({
        sql: `UPDATE products
              SET price = MAX(99, CAST(ROUND(price * ?) AS INTEGER)),
                  discount_percentage = CASE WHEN original_price > MAX(99, CAST(ROUND(price * ?) AS INTEGER))
                    THEN CAST(ROUND(((original_price - MAX(99, CAST(ROUND(price * ?) AS INTEGER))) * 100.0) / original_price) AS INTEGER)
                    ELSE 0 END,
                  updated_at = ?
              WHERE category_id = ?`,
        args: [factor, factor, factor, nowIso, String(body.categoryId)],
      });
    }
    return NextResponse.json({ ok: true });
  }

  const productId = String(body.id || "");
  if (!productId) return NextResponse.json({ error: "Product id required" }, { status: 400 });

  const existing = await client.execute({ sql: `SELECT * FROM products WHERE id = ? LIMIT 1`, args: [productId] });
  if (existing.rows.length === 0) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  const cur = existing.rows[0];

  const nextPrice = body.price !== undefined ? Number(body.price) : Number(cur.price);
  const nextOrig = body.originalPrice !== undefined ? Number(body.originalPrice) : Number(cur.original_price);
  const nextDiscount = calculateDiscount(Math.max(nextPrice, nextOrig), nextPrice);
  const nextStock = body.stockQuantity !== undefined ? Math.max(0, Number(body.stockQuantity)) : Number(cur.stock_quantity);
  const nextStatus = body.status ? String(body.status) : String(cur.status);
  const nextName = body.name ? String(body.name) : String(cur.name);
  const nextThumb = body.thumbnail ? String(body.thumbnail) : String(cur.thumbnail);

  await client.execute({
    sql: `UPDATE products
          SET name = ?, price = ?, original_price = ?, discount_percentage = ?, stock_quantity = ?, status = ?, thumbnail = ?, updated_at = ?
          WHERE id = ?`,
    args: [nextName, nextPrice, Math.max(nextPrice, nextOrig), nextDiscount, nextStock, nextStatus, nextThumb, nowIso, productId],
  });

  if (nextStock !== Number(cur.stock_quantity)) {
    await client.execute({
      sql: `INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, previous_stock, new_stock, reason, actor_id, created_at)
            VALUES (?, ?, NULL, ?, ?, ?, 'Admin Adjustment', ?, ?)`,
      args: [
        `inv_${crypto.randomUUID()}`,
        productId,
        nextStock - Number(cur.stock_quantity),
        Number(cur.stock_quantity),
        nextStock,
        guard.user.id,
        nowIso,
      ],
    });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await ensureDbPragmas();
  await client.execute({ sql: `DELETE FROM products_fts WHERE product_id = ?`, args: [id] });
  await client.execute({ sql: `DELETE FROM products WHERE id = ?`, args: [id] });
  return NextResponse.json({ ok: true });
}
