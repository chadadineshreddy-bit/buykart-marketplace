import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";
import { slugify } from "@/lib/utils";

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();

  const [cats, subs, brds, custs, assets] = await Promise.all([
    client.execute(`SELECT * FROM categories ORDER BY display_order ASC`),
    client.execute(`SELECT s.*, c.name as category_name FROM subcategories s JOIN categories c ON s.category_id = c.id ORDER BY s.display_order ASC`),
    client.execute(`SELECT * FROM brands ORDER BY name ASC`),
    client.execute(`SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC LIMIT 50`),
    client.execute(`SELECT * FROM image_assets ORDER BY category_slug ASC, label ASC LIMIT 80`),
  ]);

  return NextResponse.json({
    categories: cats.rows,
    subcategories: subs.rows,
    brands: brds.rows,
    customers: custs.rows,
    imageAssets: assets.rows,
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const body = await req.json();

  if (body.kind === "brand") {
    const id = `brd_${crypto.randomUUID().slice(0, 8)}`;
    await client.execute({
      sql: `INSERT INTO brands (id, slug, name, logo, description, tier, featured, country) VALUES (?, ?, ?, '', ?, ?, ?, ?)`,
      args: [id, slugify(body.name), body.name, body.description || "", body.tier || "premium", body.featured ? 1 : 0, body.country || "India"],
    });
    return NextResponse.json({ id }, { status: 201 });
  }

  if (body.kind === "image_asset") {
    await client.execute({
      sql: `UPDATE image_assets SET url = ?, alt_text = COALESCE(?, alt_text), source_type = 'custom_upload', updated_at = ? WHERE id = ?`,
      args: [String(body.url), body.altText ?? null, new Date().toISOString(), String(body.id)],
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported kind" }, { status: 400 });
}
