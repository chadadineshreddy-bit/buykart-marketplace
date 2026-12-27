import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";
import { safeJsonParse } from "@/lib/utils";

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const res = await client.execute(`
    SELECT * FROM orders ORDER BY created_at DESC LIMIT 50
  `);
  return NextResponse.json({ orders: res.rows });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();
  const { orderId, status, note } = (await req.json()) as { orderId: string; status: string; note?: string };
  if (!orderId || !status) {
    return NextResponse.json({ error: "orderId and status required" }, { status: 400 });
  }

  const res = await client.execute({ sql: `SELECT status_history FROM orders WHERE id = ?`, args: [orderId] });
  if (res.rows.length === 0) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const history = safeJsonParse<{ status: string; label: string; note: string; timestamp: string }[]>(
    String(res.rows[0].status_history),
    []
  );
  const labelMap: Record<string, string> = {
    placed: "Order Placed",
    confirmed: "Seller Confirmed",
    packed: "Packed at Hub",
    shipped: "Shipped via BUYKART Express",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
    return_requested: "Return Requested",
  };
  history.push({
    status,
    label: labelMap[status] || status,
    note: note || `Updated to ${labelMap[status] || status} by Admin`,
    timestamp: new Date().toISOString(),
  });

  await client.execute({
    sql: `UPDATE orders SET status = ?, status_history = ?, updated_at = ? WHERE id = ?`,
    args: [status, JSON.stringify(history), new Date().toISOString(), orderId],
  });
  return NextResponse.json({ ok: true });
}
