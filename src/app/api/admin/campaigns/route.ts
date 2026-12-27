import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const res = await client.execute(`SELECT * FROM campaigns ORDER BY type ASC, display_order ASC`);
  return NextResponse.json({ campaigns: res.rows });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const b = await req.json();
  const id = `cmp_${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();
  const endsAt = b.endsAt || new Date(Date.now() + 7 * 86400000).toISOString();

  await client.execute({
    sql: `INSERT INTO campaigns (id, type, title, subtitle, badge, cta_label, secondary_cta_label, link_url, image_url, accent_color, discount_text, free_shipping_threshold, starts_at, ends_at, display_order, active, metadata)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}')`,
    args: [
      id,
      String(b.type || "promo_banner"),
      String(b.title || "Featured Campaign"),
      String(b.subtitle || ""),
      b.badge ? String(b.badge) : null,
      String(b.ctaLabel || "Shop Now"),
      b.secondaryCtaLabel ? String(b.secondaryCtaLabel) : null,
      String(b.linkUrl || "/shop"),
      b.imageUrl ? String(b.imageUrl) : null,
      String(b.accentColor || "#3B82F6"),
      b.discountText ? String(b.discountText) : null,
      Number(b.freeShippingThreshold ?? 999),
      nowIso,
      endsAt,
      Number(b.displayOrder ?? 10),
      b.active === false ? 0 : 1,
    ],
  });
  return NextResponse.json({ id }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const b = await req.json();
  if (!b.id) return NextResponse.json({ error: "Campaign id required" }, { status: 400 });

  await client.execute({
    sql: `UPDATE campaigns SET title = COALESCE(?, title), subtitle = COALESCE(?, subtitle),
          link_url = COALESCE(?, link_url), discount_text = COALESCE(?, discount_text),
          ends_at = COALESCE(?, ends_at), active = COALESCE(?, active),
          free_shipping_threshold = COALESCE(?, free_shipping_threshold)
          WHERE id = ?`,
    args: [
      b.title ?? null,
      b.subtitle ?? null,
      b.linkUrl ?? null,
      b.discountText ?? null,
      b.endsAt ?? null,
      b.active !== undefined ? (b.active ? 1 : 0) : null,
      b.freeShippingThreshold !== undefined ? Number(b.freeShippingThreshold) : null,
      String(b.id),
    ],
  });
  return NextResponse.json({ ok: true });
}
