import { NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";

export async function GET() {
  await ensureDbPragmas();
  const res = await client.execute({
    sql: `SELECT code, description, discount_type, discount_value, min_order_amount, max_discount_amount
          FROM coupons
          WHERE active = 1 AND expires_at > ? AND used_count < usage_limit
          ORDER BY created_at DESC
          LIMIT 12`,
    args: [new Date().toISOString()],
  });
  return NextResponse.json({ coupons: res.rows });
}
