import { NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser, getReadOnlyGuestToken } from "@/lib/auth";

export async function GET() {
  try {
    await ensureDbPragmas();
    const user = await getCurrentUser();
    const guestToken = await getReadOnlyGuestToken();
    if (!user && !guestToken) {
      return NextResponse.json({ items: [] });
    }

    const res = await client.execute({
      sql: `
        SELECT p.id, p.slug, p.name, p.brand, p.price, p.original_price, p.discount_percentage,
               p.thumbnail, p.rating, p.review_count, p.stock_quantity, p.delivery_days,
               c.slug as category_slug, c.name as category_name
        FROM recently_viewed rv
        JOIN products p ON rv.product_id = p.id
        JOIN categories c ON p.category_id = c.id
        WHERE ((? IS NOT NULL AND rv.user_id = ?) OR (? IS NOT NULL AND rv.guest_token = ?))
          AND p.status = 'active'
        ORDER BY rv.viewed_at DESC
        LIMIT 12
      `,
      args: [user?.id ?? null, user?.id ?? null, guestToken, guestToken],
    });

    return NextResponse.json({
      items: res.rows.map((r) => ({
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
        categorySlug: String(r.category_slug),
        categoryName: String(r.category_name),
      })),
    });
  } catch (err) {
    console.error("GET /api/recently-viewed error:", err);
    return NextResponse.json({ items: [] });
  }
}
