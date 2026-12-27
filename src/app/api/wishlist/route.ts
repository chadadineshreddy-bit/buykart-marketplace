import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser, getOrCreateGuestToken, getReadOnlyGuestToken } from "@/lib/auth";

async function loadWishlist(userId: string | null, guestToken: string | null) {
  if (!userId && !guestToken) return [];
  const res = await client.execute({
    sql: `
      SELECT DISTINCT p.id, p.slug, p.name, p.brand, p.price, p.original_price, p.discount_percentage,
             p.thumbnail, p.rating, p.review_count, p.stock_quantity, p.delivery_days, p.primary_color,
             c.name as category_name, c.slug as category_slug
      FROM wishlists w
      JOIN products p ON w.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      WHERE ((? IS NOT NULL AND w.user_id = ?) OR (? IS NOT NULL AND w.guest_token = ?))
      ORDER BY w.created_at DESC
    `,
    args: [userId, userId, guestToken, guestToken],
  });
  return res.rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    brand: String(r.brand),
    price: Number(r.price),
    originalPrice: Number(r.original_price),
    discountPercentage: Number(r.discount_percentage),
    thumbnail: String(r.thumbnail),
    rating: Number(r.rating),
    reviewCount: Number(r.review_count),
    stockQuantity: Number(r.stock_quantity),
    deliveryDays: Number(r.delivery_days),
    primaryColor: r.primary_color ? String(r.primary_color) : null,
    categoryName: String(r.category_name),
    categorySlug: String(r.category_slug),
  }));
}

export async function GET() {
  try {
    await ensureDbPragmas();
    const user = await getCurrentUser();
    const guestToken = await getReadOnlyGuestToken();
    const items = await loadWishlist(user?.id ?? null, guestToken);
    return NextResponse.json({ items, productIds: items.map((i) => i.id) });
  } catch (err) {
    console.error("GET /api/wishlist error:", err);
    return NextResponse.json({ error: "Failed to load wishlist" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { productId } = (await req.json()) as { productId?: string };
    if (!productId) {
      return NextResponse.json({ error: "productId required" }, { status: 400 });
    }
    await ensureDbPragmas();
    const user = await getCurrentUser();
    const guestToken = await getOrCreateGuestToken();

    const existing = await client.execute({
      sql: `SELECT id FROM wishlists WHERE product_id = ? AND ((? IS NOT NULL AND user_id = ?) OR (? IS NOT NULL AND guest_token = ?)) LIMIT 1`,
      args: [productId, user?.id ?? null, user?.id ?? null, guestToken, guestToken],
    });

    let added = false;
    if (existing.rows.length > 0) {
      await client.execute({
        sql: `DELETE FROM wishlists WHERE product_id = ? AND ((? IS NOT NULL AND user_id = ?) OR (? IS NOT NULL AND guest_token = ?))`,
        args: [productId, user?.id ?? null, user?.id ?? null, guestToken, guestToken],
      });
    } else {
      await client.execute({
        sql: `INSERT INTO wishlists (id, user_id, guest_token, product_id, created_at) VALUES (?, ?, ?, ?, ?)`,
        args: [`wsh_${crypto.randomUUID()}`, user?.id ?? null, guestToken, productId, new Date().toISOString()],
      });
      added = true;
    }

    const items = await loadWishlist(user?.id ?? null, guestToken);
    return NextResponse.json({ added, items, productIds: items.map((i) => i.id) });
  } catch (err) {
    console.error("POST /api/wishlist error:", err);
    return NextResponse.json({ error: "Failed to update wishlist" }, { status: 500 });
  }
}
