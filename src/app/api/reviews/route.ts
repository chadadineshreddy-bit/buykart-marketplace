import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser } from "@/lib/auth";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(120),
  comment: z.string().min(10).max(1500),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to post a review" }, { status: 401 });
    }
    const parsed = reviewSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide rating, title, and detailed review" }, { status: 400 });
    }
    await ensureDbPragmas();
    const id = `rev_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    await client.execute({
      sql: `INSERT INTO reviews (id, product_id, user_id, author_name, rating, title, comment, verified_purchase, helpful_count, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, 'published', ?)`,
      args: [id, parsed.data.productId, user.id, user.name, parsed.data.rating, parsed.data.title, parsed.data.comment, nowIso],
    });

    await client.execute({
      sql: `UPDATE products SET review_count = review_count + 1 WHERE id = ?`,
      args: [parsed.data.productId],
    });

    return NextResponse.json({
      review: {
        id,
        authorName: user.name,
        rating: parsed.data.rating,
        title: parsed.data.title,
        comment: parsed.data.comment,
        verifiedPurchase: true,
        helpfulCount: 0,
        createdAt: nowIso,
      },
    });
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: "Failed to post review" }, { status: 500 });
  }
}
