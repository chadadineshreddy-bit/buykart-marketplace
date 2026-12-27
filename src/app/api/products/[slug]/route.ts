import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { getProductBySlug, queryProducts } from "@/lib/catalog";
import { getCurrentUser, getReadOnlyGuestToken } from "@/lib/auth";
import crypto from "crypto";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await ensureDbPragmas();

    // Record recently viewed if user or guest cookie exists
    const user = await getCurrentUser();
    const guestToken = await getReadOnlyGuestToken();
    if (user || guestToken) {
      try {
        await client.execute({
          sql: `DELETE FROM recently_viewed WHERE product_id = ? AND ((? IS NOT NULL AND user_id = ?) OR (? IS NOT NULL AND guest_token = ?))`,
          args: [product.id, user?.id ?? null, user?.id ?? null, guestToken, guestToken],
        });
        await client.execute({
          sql: `INSERT INTO recently_viewed (id, user_id, guest_token, product_id, viewed_at) VALUES (?, ?, ?, ?, ?)`,
          args: [`rv_${crypto.randomUUID()}`, user?.id ?? null, guestToken, product.id, new Date().toISOString()],
        });
      } catch {
        // non-blocking
      }
    }

    const [reviewsRes, relatedRes, similarRes] = await Promise.all([
      client.execute({
        sql: `SELECT * FROM reviews WHERE product_id = ? AND status = 'published' ORDER BY created_at DESC LIMIT 20`,
        args: [product.id],
      }),
      queryProducts({
        categorySlug: product.categorySlug,
        limit: 8,
        page: 1,
        sort: "popularity",
      }),
      queryProducts({
        subcategorySlug: product.subcategorySlug,
        limit: 8,
        page: 1,
        sort: "rating",
      }),
    ]);

    const related = relatedRes.items.filter((p) => p.id !== product.id).slice(0, 6);
    const similar = similarRes.items.filter((p) => p.id !== product.id).slice(0, 6);
    const frequentlyBoughtTogether = relatedRes.items
      .filter((p) => p.id !== product.id && p.price < Math.max(15000, product.price))
      .slice(0, 3);

    return NextResponse.json({
      product,
      reviews: reviewsRes.rows.map((r) => ({
        id: String(r.id),
        authorName: String(r.author_name),
        rating: Number(r.rating),
        title: String(r.title),
        comment: String(r.comment),
        verifiedPurchase: Boolean(r.verified_purchase),
        helpfulCount: Number(r.helpful_count),
        createdAt: String(r.created_at),
      })),
      related,
      similar,
      frequentlyBoughtTogether,
    });
  } catch (err) {
    console.error("GET /api/products/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}
