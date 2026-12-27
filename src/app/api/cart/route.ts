import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { client, ensureDbPragmas } from "@/db";
import { ensureCartId, getCartSummary } from "@/lib/cart";

const addSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(20).default(1),
});

const patchSchema = z.object({
  itemId: z.string().optional(),
  quantity: z.number().int().min(0).max(20).optional(),
  savedForLater: z.boolean().optional(),
  couponCode: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const summary = await getCartSummary();
    return NextResponse.json(summary);
  } catch (err) {
    console.error("GET /api/cart error:", err);
    return NextResponse.json({ error: "Failed to load cart" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid cart request", details: parsed.error.flatten() }, { status: 400 });
    }

    await ensureDbPragmas();
    const { cartId } = await ensureCartId();
    const { productId, variantId, quantity } = parsed.data;

    // Validate product & stock
    let availableStock = 0;
    let resolvedVariantId = variantId ?? null;

    const prodRes = await client.execute({
      sql: `SELECT id, stock_quantity, status FROM products WHERE id = ? LIMIT 1`,
      args: [productId],
    });
    if (prodRes.rows.length === 0 || String(prodRes.rows[0].status) !== "active") {
      return NextResponse.json({ error: "Product unavailable" }, { status: 404 });
    }
    availableStock = Number(prodRes.rows[0].stock_quantity);

    if (resolvedVariantId) {
      const varRes = await client.execute({
        sql: `SELECT id, stock_quantity FROM variants WHERE id = ? AND product_id = ? LIMIT 1`,
        args: [resolvedVariantId, productId],
      });
      if (varRes.rows.length === 0) {
        return NextResponse.json({ error: "Selected variant not found" }, { status: 404 });
      }
      availableStock = Number(varRes.rows[0].stock_quantity);
    } else {
      const defaultVar = await client.execute({
        sql: `SELECT id, stock_quantity FROM variants WHERE product_id = ? AND is_default = 1 LIMIT 1`,
        args: [productId],
      });
      if (defaultVar.rows.length > 0) {
        resolvedVariantId = String(defaultVar.rows[0].id);
        availableStock = Number(defaultVar.rows[0].stock_quantity);
      }
    }

    if (availableStock <= 0) {
      return NextResponse.json({ error: "This item is currently out of stock" }, { status: 409 });
    }

    const existing = await client.execute({
      sql: `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND COALESCE(variant_id, '') = COALESCE(?, '') AND saved_for_later = 0 LIMIT 1`,
      args: [cartId, productId, resolvedVariantId ?? ""],
    });

    if (existing.rows.length > 0) {
      const currentQty = Number(existing.rows[0].quantity);
      const nextQty = Math.min(availableStock, Math.min(20, currentQty + quantity));
      if (nextQty === currentQty && currentQty >= availableStock) {
        return NextResponse.json({ error: `Only ${availableStock} units available in stock` }, { status: 409 });
      }
      await client.execute({
        sql: `UPDATE cart_items SET quantity = ? WHERE id = ?`,
        args: [nextQty, String(existing.rows[0].id)],
      });
    } else {
      const clampedQty = Math.min(availableStock, quantity);
      await client.execute({
        sql: `INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, saved_for_later, added_at) VALUES (?, ?, ?, ?, ?, 0, ?)`,
        args: [`ci_${crypto.randomUUID()}`, cartId, productId, resolvedVariantId, clampedQty, new Date().toISOString()],
      });
    }

    const summary = await getCartSummary(cartId);
    return NextResponse.json(summary);
  } catch (err) {
    console.error("POST /api/cart error:", err);
    return NextResponse.json({ error: "Failed to add to cart" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    await ensureDbPragmas();
    const { cartId } = await ensureCartId();
    const { itemId, quantity, savedForLater, couponCode } = parsed.data;

    if (couponCode !== undefined) {
      if (couponCode === null || couponCode.trim() === "") {
        await client.execute({
          sql: `UPDATE carts SET coupon_code = NULL, updated_at = ? WHERE id = ?`,
          args: [new Date().toISOString(), cartId],
        });
      } else {
        const cleanCode = couponCode.trim().toUpperCase();
        const cpnRes = await client.execute({
          sql: `SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1 AND expires_at > ? AND used_count < usage_limit LIMIT 1`,
          args: [cleanCode, new Date().toISOString()],
        });
        if (cpnRes.rows.length === 0) {
          return NextResponse.json({ error: "Invalid or expired coupon code" }, { status: 400 });
        }
        const currentSummary = await getCartSummary(cartId);
        const minOrder = Number(cpnRes.rows[0].min_order_amount);
        if (currentSummary.subtotal < minOrder) {
          return NextResponse.json(
            { error: `Coupon ${cleanCode} requires minimum order of ₹${minOrder}` },
            { status: 400 }
          );
        }
        await client.execute({
          sql: `UPDATE carts SET coupon_code = ?, updated_at = ? WHERE id = ?`,
          args: [cleanCode, new Date().toISOString(), cartId],
        });
      }
    }

    if (itemId) {
      const rowRes = await client.execute({
        sql: `SELECT ci.*, p.stock_quantity as p_stock, v.stock_quantity as v_stock
              FROM cart_items ci
              JOIN products p ON ci.product_id = p.id
              LEFT JOIN variants v ON ci.variant_id = v.id
              WHERE ci.id = ? AND ci.cart_id = ? LIMIT 1`,
        args: [itemId, cartId],
      });
      if (rowRes.rows.length === 0) {
        return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
      }
      const row = rowRes.rows[0];
      const maxStock = row.v_stock !== null ? Number(row.v_stock) : Number(row.p_stock);

      if (quantity !== undefined) {
        if (quantity <= 0) {
          await client.execute({ sql: `DELETE FROM cart_items WHERE id = ? AND cart_id = ?`, args: [itemId, cartId] });
        } else {
          const safeQty = Math.min(Math.max(1, maxStock), quantity);
          if (quantity > maxStock) {
            return NextResponse.json({ error: `Only ${maxStock} units left in stock` }, { status: 409 });
          }
          await client.execute({
            sql: `UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?`,
            args: [safeQty, itemId, cartId],
          });
        }
      }

      if (savedForLater !== undefined) {
        await client.execute({
          sql: `UPDATE cart_items SET saved_for_later = ? WHERE id = ? AND cart_id = ?`,
          args: [savedForLater ? 1 : 0, itemId, cartId],
        });
      }
    }

    const summary = await getCartSummary(cartId);
    return NextResponse.json(summary);
  } catch (err) {
    console.error("PATCH /api/cart error:", err);
    return NextResponse.json({ error: "Failed to update cart" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const itemId = req.nextUrl.searchParams.get("itemId");
    await ensureDbPragmas();
    const { cartId } = await ensureCartId();

    if (itemId) {
      await client.execute({
        sql: `DELETE FROM cart_items WHERE id = ? AND cart_id = ?`,
        args: [itemId, cartId],
      });
    } else {
      await client.execute({ sql: `DELETE FROM cart_items WHERE cart_id = ? AND saved_for_later = 0`, args: [cartId] });
    }

    const summary = await getCartSummary(cartId);
    return NextResponse.json(summary);
  } catch (err) {
    console.error("DELETE /api/cart error:", err);
    return NextResponse.json({ error: "Failed to remove item" }, { status: 500 });
  }
}
