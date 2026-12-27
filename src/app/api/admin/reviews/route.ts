import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const res = await client.execute(`
    SELECT r.*, p.name as product_name, p.sku
    FROM reviews r
    JOIN products p ON r.product_id = p.id
    ORDER BY r.created_at DESC
    LIMIT 40
  `);
  return NextResponse.json({ reviews: res.rows });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const { id, status } = (await req.json()) as { id: string; status: "published" | "pending" | "hidden" };
  await client.execute({ sql: `UPDATE reviews SET status = ? WHERE id = ?`, args: [status, id] });
  return NextResponse.json({ ok: true });
}
