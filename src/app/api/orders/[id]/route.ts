import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";
import crypto from "crypto";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await ensureDbPragmas();
    const res = await client.execute({
      sql: `SELECT * FROM orders WHERE id = ? OR order_number = ? LIMIT 1`,
      args: [id, id],
    });
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const o = res.rows[0];
    const itemsRes = await client.execute({
      sql: `SELECT * FROM order_items WHERE order_id = ?`,
      args: [String(o.id)],
    });

    return NextResponse.json({
      order: {
        id: String(o.id),
        orderNumber: String(o.order_number),
        guestEmail: String(o.guest_email),
        contactPhone: String(o.contact_phone),
        shippingAddress: safeJsonParse(String(o.shipping_address), {}),
        deliveryMethod: String(o.delivery_method),
        paymentMethod: String(o.payment_method),
        paymentStatus: String(o.payment_status),
        paymentReference: o.payment_reference ? String(o.payment_reference) : null,
        status: String(o.status),
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discount_amount),
        couponCode: o.coupon_code ? String(o.coupon_code) : null,
        shippingFee: Number(o.shipping_fee),
        taxAmount: Number(o.tax_amount),
        totalAmount: Number(o.total_amount),
        statusHistory: safeJsonParse(String(o.status_history), []),
        cancellationReason: o.cancellation_reason ? String(o.cancellation_reason) : null,
        createdAt: String(o.created_at),
        items: itemsRes.rows.map((it) => ({
          id: String(it.id),
          productId: String(it.product_id),
          variantId: it.variant_id ? String(it.variant_id) : null,
          productName: String(it.product_name),
          productImage: String(it.product_image),
          sku: String(it.sku),
          variantLabel: it.variant_label ? String(it.variant_label) : null,
          unitPrice: Number(it.unit_price),
          originalUnitPrice: Number(it.original_unit_price),
          quantity: Number(it.quantity),
          lineTotal: Number(it.line_total),
        })),
      },
    });
  } catch (err) {
    console.error("GET /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { action, reason } = (await req.json()) as { action?: "cancel" | "return"; reason?: string };
    await ensureDbPragmas();
    const user = await getCurrentUser();

    const res = await client.execute({
      sql: `SELECT * FROM orders WHERE id = ? OR order_number = ? LIMIT 1`,
      args: [id, id],
    });
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const order = res.rows[0];
    if (order.user_id && user?.role !== "admin" && user?.id !== String(order.user_id)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const currentStatus = String(order.status);
    const history = safeJsonParse<{ status: string; label: string; note: string; timestamp: string }[]>(
      String(order.status_history),
      []
    );
    const nowIso = new Date().toISOString();

    if (action === "cancel") {
      if (!["placed", "confirmed", "packed"].includes(currentStatus)) {
        return NextResponse.json({ error: "Order already shipped and cannot be cancelled directly" }, { status: 400 });
      }
      history.push({
        status: "cancelled",
        label: "Order Cancelled",
        note: reason || "Cancelled by customer",
        timestamp: nowIso,
      });

      const itemsRes = await client.execute({
        sql: `SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?`,
        args: [String(order.id)],
      });
      for (const it of itemsRes.rows) {
        const qty = Number(it.quantity);
        await client.execute({
          sql: `UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?`,
          args: [qty, String(it.product_id)],
        });
        if (it.variant_id) {
          await client.execute({
            sql: `UPDATE variants SET stock_quantity = stock_quantity + ? WHERE id = ?`,
            args: [qty, String(it.variant_id)],
          });
        }
        await client.execute({
          sql: `INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, previous_stock, new_stock, reason, actor_id, created_at)
                VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)`,
          args: [
            `inv_${crypto.randomUUID()}`,
            String(it.product_id),
            it.variant_id ? String(it.variant_id) : null,
            qty,
            qty,
            `Cancelled Order ${order.order_number}`,
            user?.id ?? "customer",
            nowIso,
          ],
        });
      }

      await client.execute({
        sql: `UPDATE orders SET status = 'cancelled', cancellation_reason = ?, status_history = ?, updated_at = ? WHERE id = ?`,
        args: [reason || "Cancelled by customer", JSON.stringify(history), nowIso, String(order.id)],
      });
      return NextResponse.json({ ok: true, status: "cancelled" });
    }

    if (action === "return") {
      if (currentStatus !== "delivered") {
        return NextResponse.json({ error: "Only delivered orders are eligible for return requests" }, { status: 400 });
      }
      history.push({
        status: "return_requested",
        label: "Return Requested",
        note: reason || "Return pickup requested by customer",
        timestamp: nowIso,
      });
      await client.execute({
        sql: `UPDATE orders SET status = 'return_requested', cancellation_reason = ?, status_history = ?, updated_at = ? WHERE id = ?`,
        args: [reason || "Return requested", JSON.stringify(history), nowIso, String(order.id)],
      });
      return NextResponse.json({ ok: true, status: "return_requested" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
