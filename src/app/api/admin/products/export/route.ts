import { NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const res = await client.execute(`
    SELECT p.sku, p.name, p.brand, c.slug as category_slug, sc.slug as subcategory_slug,
           p.price, p.original_price, p.discount_percentage, p.stock_quantity, p.status, p.rating, p.sold_count
    FROM products p
    JOIN categories c ON p.category_id = c.id
    JOIN subcategories sc ON p.subcategory_id = sc.id
    ORDER BY p.id ASC
    LIMIT 15000
  `);

  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const headers = [
    "sku",
    "name",
    "brand",
    "category_slug",
    "subcategory_slug",
    "price",
    "original_price",
    "discount_percentage",
    "stock_quantity",
    "status",
    "rating",
    "sold_count",
  ];
  const lines = [headers.join(",")];
  for (const r of res.rows) {
    lines.push(headers.map((h) => esc(r[h])).join(","));
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buykart-catalog-export.csv"`,
    },
  });
}
