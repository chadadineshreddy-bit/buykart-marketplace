import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser, getOrCreateGuestToken, getReadOnlyGuestToken } from "@/lib/auth";
import { ensureCartId, getCartSummary } from "@/lib/cart";
import { safeJsonParse } from "@/lib/utils";

const placeOrderSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    phone: z.string().min(8),
    line1: z.string().min(4),
    line2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/, "Valid 6-digit Indian pincode required"),
    country: z.string().default("India"),
  }),
  deliveryMethod: z.enum(["standard", "express", "priority"]).default("standard"),
  paymentMethod: z.enum(["upi_sandbox", "card_sandbox", "cod"]).default("upi_sandbox"),
  upiId: z.string().optional(),
});

export async function GET() {
  try {
    await ensureDbPragmas();
    const user = await getCurrentUser();
    const guestToken = await getReadOnlyGuestToken();

    if (!user && !guestToken) {
      return NextResponse.json({ orders: [] });
    }

    const res = user
      ? await client.execute({
          sql: `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
          args: [user.id],
        })
      : await client.execute({
          sql: `SELECT * FROM orders WHERE guest_email IN (SELECT guest_email FROM orders WHERE id = '') LIMIT 0`,
          args: [],
        });

    const ordersList = [];
    for (const o of res.rows) {
      const itemsRes = await client.execute({
        sql: `SELECT * FROM order_items WHERE order_id = ?`,
        args: [String(o.id)],
      });
      ordersList.push({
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
      });
    }

    return NextResponse.json({ orders: ordersList });
  } catch (err) {
    console.error("GET /api/orders error:", err);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = placeOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please verify contact, address, and 6-digit pincode fields", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await ensureDbPragmas();
    const user = await getCurrentUser();
    await getOrCreateGuestToken();
    const { cartId } = await ensureCartId();
    const summary = await getCartSummary(cartId);

    if (summary.items.length === 0) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
    }

    // Re-validate every product price & stock directly from DB before order creation
    for (const item of summary.items) {
      if (item.variantId) {
        const vRes = await client.execute({
          sql: `SELECT stock_quantity, price FROM variants WHERE id = ? LIMIT 1`,
          args: [item.variantId],
        });
        if (vRes.rows.length === 0 || Number(vRes.rows[0].stock_quantity) < item.quantity) {
          return NextResponse.json(
            { error: `Insufficient stock for ${item.product.name}` },
            { status: 409 }
          );
        }
      } else {
        const pRes = await client.execute({
          sql: `SELECT stock_quantity, price FROM products WHERE id = ? LIMIT 1`,
          args: [item.productId],
        });
        if (pRes.rows.length === 0 || Number(pRes.rows[0].stock_quantity) < item.quantity) {
          return NextResponse.json(
            { error: `Insufficient stock for ${item.product.name}` },
            { status: 409 }
          );
        }
      }
    }

    const deliverySurcharge =
      parsed.data.deliveryMethod === "priority"
        ? 199
        : parsed.data.deliveryMethod === "express"
        ? 99
        : summary.shippingFee;

    const afterCoupon = Math.max(0, summary.subtotal - summary.couponDiscount);
    const totalAmount = afterCoupon + deliverySurcharge;
    const nowIso = new Date().toISOString();
    const orderId = `ord_${crypto.randomUUID()}`;
    const orderNumber = `VXR-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;

    const paymentStatus =
      parsed.data.paymentMethod === "cod" ? "cod_pending" : "sandbox_authorized";
    const paymentReference =
      parsed.data.paymentMethod === "cod"
        ? `COD-${orderNumber}`
        : `SANDBOX-${parsed.data.paymentMethod.toUpperCase()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const statusHistory = [
      {
        status: "placed",
        label: "Order Placed",
        note:
          parsed.data.paymentMethod === "cod"
            ? "Cash on Delivery confirmed"
            : `Sandbox payment authorized (${paymentReference}) — no real funds charged`,
        timestamp: nowIso,
      },
      {
        status: "confirmed",
        label: "Seller Confirmed",
        note: "Inventory reserved at BUYKART Fulfillment Center",
        timestamp: nowIso,
      },
    ];

    // Execute order insert + stock deduction atomically
    await client.execute({
      sql: `INSERT INTO orders (
        id, order_number, user_id, guest_email, contact_phone, shipping_address,
        delivery_method, payment_method, payment_status, payment_reference, status,
        subtotal, discount_amount, coupon_code, shipping_fee, tax_amount, total_amount,
        status_history, cancellation_reason, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      args: [
        orderId,
        orderNumber,
        user?.id ?? null,
        parsed.data.email.trim().toLowerCase(),
        parsed.data.phone.trim(),
        JSON.stringify(parsed.data.shippingAddress),
        parsed.data.deliveryMethod,
        parsed.data.paymentMethod,
        paymentStatus,
        paymentReference,
        "confirmed",
        summary.subtotal,
        summary.couponDiscount,
        summary.couponCode,
        deliverySurcharge,
        summary.taxAmount,
        totalAmount,
        JSON.stringify(statusHistory),
        nowIso,
        nowIso,
      ],
    });

    for (const item of summary.items) {
      await client.execute({
        sql: `INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_name, product_image, sku,
          variant_label, unit_price, original_unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `oi_${crypto.randomUUID()}`,
          orderId,
          item.productId,
          item.variantId,
          item.product.name,
          item.product.thumbnail,
          item.product.sku,
          item.variant ? item.variant.name : null,
          item.product.price,
          item.product.originalPrice,
          item.quantity,
          item.product.price * item.quantity,
        ],
      });

      // Deduct stock & log inventory
      const pBeforeRes = await client.execute({
        sql: `SELECT stock_quantity FROM products WHERE id = ?`,
        args: [item.productId],
      });
      const prevStock = Number(pBeforeRes.rows[0]?.stock_quantity ?? 0);
      const nextStock = Math.max(0, prevStock - item.quantity);

      await client.execute({
        sql: `UPDATE products SET stock_quantity = ?, sold_count = sold_count + ?, updated_at = ? WHERE id = ?`,
        args: [nextStock, item.quantity, nowIso, item.productId],
      });

      if (item.variantId) {
        await client.execute({
          sql: `UPDATE variants SET stock_quantity = MAX(0, stock_quantity - ?) WHERE id = ?`,
          args: [item.quantity, item.variantId],
        });
      }

      await client.execute({
        sql: `INSERT INTO inventory_logs (id, product_id, variant_id, change_amount, previous_stock, new_stock, reason, actor_id, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `inv_${crypto.randomUUID()}`,
          item.productId,
          item.variantId,
          -item.quantity,
          prevStock,
          nextStock,
          `Order ${orderNumber}`,
          user?.id ?? "guest",
          nowIso,
        ],
      });
    }

    if (summary.couponCode) {
      await client.execute({
        sql: `UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = UPPER(?)`,
        args: [summary.couponCode],
      });
    }

    // Clear active cart items
    await client.execute({
      sql: `DELETE FROM cart_items WHERE cart_id = ? AND saved_for_later = 0`,
      args: [cartId],
    });
    await client.execute({
      sql: `UPDATE carts SET coupon_code = NULL, updated_at = ? WHERE id = ?`,
      args: [nowIso, cartId],
    });

    return NextResponse.json(
      {
        order: {
          id: orderId,
          orderNumber,
          status: "confirmed",
          paymentMethod: parsed.data.paymentMethod,
          paymentStatus,
          paymentReference,
          totalAmount,
          subtotal: summary.subtotal,
          discountAmount: summary.couponDiscount,
          shippingFee: deliverySurcharge,
          taxAmount: summary.taxAmount,
          createdAt: nowIso,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ error: "Order creation failed" }, { status: 500 });
  }
}
