import crypto from "crypto";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser, getOrCreateGuestToken, getReadOnlyGuestToken } from "@/lib/auth";
import type { CartItemDTO, CartSummaryDTO } from "@/types/ecommerce";

const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_FEE = 79;

async function findCartId(userId: string | null, guestToken: string | null): Promise<string | null> {
  if (userId) {
    const r = await client.execute({ sql: `SELECT id FROM carts WHERE user_id = ? LIMIT 1`, args: [userId] });
    if (r.rows.length > 0) return String(r.rows[0].id);
  }
  if (guestToken) {
    const r = await client.execute({ sql: `SELECT id FROM carts WHERE guest_token = ? LIMIT 1`, args: [guestToken] });
    if (r.rows.length > 0) return String(r.rows[0].id);
  }
  return null;
}

export async function ensureCartId(): Promise<{ cartId: string; userId: string | null; guestToken: string }> {
  await ensureDbPragmas();
  const user = await getCurrentUser();
  const guestToken = await getOrCreateGuestToken();
  const existing = await findCartId(user?.id ?? null, guestToken);
  if (existing) {
    return { cartId: existing, userId: user?.id ?? null, guestToken };
  }
  const cartId = `crt_${crypto.randomUUID()}`;
  await client.execute({
    sql: `INSERT INTO carts (id, user_id, guest_token, coupon_code, updated_at) VALUES (?, ?, ?, NULL, ?)`,
    args: [cartId, user?.id ?? null, guestToken, new Date().toISOString()],
  });
  return { cartId, userId: user?.id ?? null, guestToken };
}

export async function mergeGuestCartIntoUser(userId: string, guestToken: string | null): Promise<void> {
  if (!guestToken) return;
  await ensureDbPragmas();
  const guestCartRes = await client.execute({
    sql: `SELECT id, coupon_code FROM carts WHERE guest_token = ? AND user_id IS NULL LIMIT 1`,
    args: [guestToken],
  });
  if (guestCartRes.rows.length === 0) return;

  const guestCartId = String(guestCartRes.rows[0].id);
  const userCartRes = await client.execute({
    sql: `SELECT id FROM carts WHERE user_id = ? LIMIT 1`,
    args: [userId],
  });

  if (userCartRes.rows.length === 0) {
    await client.execute({
      sql: `UPDATE carts SET user_id = ?, updated_at = ? WHERE id = ?`,
      args: [userId, new Date().toISOString(), guestCartId],
    });
  } else {
    const userCartId = String(userCartRes.rows[0].id);
    const guestItems = await client.execute({
      sql: `SELECT * FROM cart_items WHERE cart_id = ?`,
      args: [guestCartId],
    });
    for (const gi of guestItems.rows) {
      const existing = await client.execute({
        sql: `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND COALESCE(variant_id, '') = COALESCE(?, '') LIMIT 1`,
        args: [userCartId, String(gi.product_id), gi.variant_id ? String(gi.variant_id) : ""],
      });
      if (existing.rows.length > 0) {
        await client.execute({
          sql: `UPDATE cart_items SET quantity = quantity + ? WHERE id = ?`,
          args: [Number(gi.quantity), String(existing.rows[0].id)],
        });
      } else {
        await client.execute({
          sql: `UPDATE cart_items SET cart_id = ? WHERE id = ?`,
          args: [userCartId, String(gi.id)],
        });
      }
    }
    await client.execute({ sql: `DELETE FROM carts WHERE id = ?`, args: [guestCartId] });
  }

  // Merge guest wishlist too
  await client.execute({
    sql: `UPDATE wishlists SET user_id = ? WHERE guest_token = ? AND user_id IS NULL`,
    args: [userId, guestToken],
  });
}

export async function getCartSummary(explicitCartId?: string): Promise<CartSummaryDTO> {
  await ensureDbPragmas();
  let cartId = explicitCartId ?? null;
  if (!cartId) {
    const user = await getCurrentUser();
    const guestToken = await getReadOnlyGuestToken();
    cartId = await findCartId(user?.id ?? null, guestToken);
  }

  const campaignRes = await client.execute(
    `SELECT free_shipping_threshold FROM campaigns WHERE type = 'announcement' AND active = 1 LIMIT 1`
  );
  const freeShippingThreshold = Number(campaignRes.rows[0]?.free_shipping_threshold ?? FREE_SHIPPING_THRESHOLD);

  if (!cartId) {
    return {
      items: [],
      savedItems: [],
      itemCount: 0,
      subtotal: 0,
      originalSubtotal: 0,
      productSavings: 0,
      couponCode: null,
      couponDiscount: 0,
      shippingFee: 0,
      freeShippingThreshold,
      taxAmount: 0,
      totalAmount: 0,
    };
  }

  const cartRowRes = await client.execute({
    sql: `SELECT coupon_code FROM carts WHERE id = ? LIMIT 1`,
    args: [cartId],
  });
  const couponCode = cartRowRes.rows[0]?.coupon_code ? String(cartRowRes.rows[0].coupon_code) : null;

  const itemsRes = await client.execute({
    sql: `
      SELECT ci.id as ci_id, ci.product_id, ci.variant_id, ci.quantity, ci.saved_for_later,
             p.slug, p.name, p.brand, p.price as p_price, p.original_price as p_orig,
             p.discount_percentage, p.thumbnail, p.stock_quantity as p_stock, p.delivery_days, p.sku as p_sku,
             v.id as v_id, v.sku as v_sku, v.name as v_name, v.color_name, v.color_hex, v.size, v.storage, v.ram, v.material,
             v.price as v_price, v.original_price as v_orig, v.stock_quantity as v_stock, v.image as v_image, v.is_default
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      LEFT JOIN variants v ON ci.variant_id = v.id
      WHERE ci.cart_id = ?
      ORDER BY ci.added_at DESC
    `,
    args: [cartId],
  });

  const activeItems: CartItemDTO[] = [];
  const savedItems: CartItemDTO[] = [];

  for (const r of itemsRes.rows) {
    const hasVariant = Boolean(r.v_id);
    const dto: CartItemDTO = {
      id: String(r.ci_id),
      productId: String(r.product_id),
      variantId: r.variant_id ? String(r.variant_id) : null,
      quantity: Number(r.quantity),
      savedForLater: Boolean(r.saved_for_later),
      product: {
        id: String(r.product_id),
        slug: String(r.slug),
        name: String(r.name),
        brand: String(r.brand),
        price: hasVariant ? Number(r.v_price) : Number(r.p_price),
        originalPrice: hasVariant ? Number(r.v_orig) : Number(r.p_orig),
        discountPercentage: Number(r.discount_percentage),
        thumbnail: hasVariant && r.v_image ? String(r.v_image) : String(r.thumbnail),
        stockQuantity: hasVariant ? Number(r.v_stock) : Number(r.p_stock),
        deliveryDays: Number(r.delivery_days),
        sku: hasVariant ? String(r.v_sku) : String(r.p_sku),
      },
      variant: hasVariant
        ? {
            id: String(r.v_id),
            productId: String(r.product_id),
            sku: String(r.v_sku),
            name: String(r.v_name),
            colorName: r.color_name ? String(r.color_name) : null,
            colorHex: r.color_hex ? String(r.color_hex) : null,
            size: r.size ? String(r.size) : null,
            storage: r.storage ? String(r.storage) : null,
            ram: r.ram ? String(r.ram) : null,
            material: r.material ? String(r.material) : null,
            price: Number(r.v_price),
            originalPrice: Number(r.v_orig),
            stockQuantity: Number(r.v_stock),
            image: String(r.v_image),
            isDefault: Boolean(r.is_default),
          }
        : null,
    };
    if (dto.savedForLater) savedItems.push(dto);
    else activeItems.push(dto);
  }

  let subtotal = 0;
  let originalSubtotal = 0;
  let itemCount = 0;
  for (const item of activeItems) {
    subtotal += item.product.price * item.quantity;
    originalSubtotal += item.product.originalPrice * item.quantity;
    itemCount += item.quantity;
  }

  let validCouponCode: string | null = null;
  let couponDiscount = 0;
  if (couponCode && subtotal > 0) {
    const cpnRes = await client.execute({
      sql: `SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1 AND expires_at > ? AND used_count < usage_limit LIMIT 1`,
      args: [couponCode, new Date().toISOString()],
    });
    if (cpnRes.rows.length > 0) {
      const cpn = cpnRes.rows[0];
      const minOrder = Number(cpn.min_order_amount);
      if (subtotal >= minOrder) {
        validCouponCode = String(cpn.code);
        if (String(cpn.discount_type) === "percentage") {
          couponDiscount = Math.round((subtotal * Number(cpn.discount_value)) / 100);
          if (cpn.max_discount_amount !== null) {
            couponDiscount = Math.min(couponDiscount, Number(cpn.max_discount_amount));
          }
        } else {
          couponDiscount = Number(cpn.discount_value);
        }
        couponDiscount = Math.min(couponDiscount, subtotal);
      }
    }
  }

  const afterCoupon = Math.max(0, subtotal - couponDiscount);
  const shippingFee = activeItems.length === 0 ? 0 : afterCoupon >= freeShippingThreshold ? 0 : STANDARD_SHIPPING_FEE;
  // GST included / displayed transparently (5% estimated GST breakdown included or added cleanly)
  const taxAmount = Math.round(afterCoupon * 0.05);
  const totalAmount = afterCoupon + shippingFee;

  return {
    items: activeItems,
    savedItems,
    itemCount,
    subtotal,
    originalSubtotal,
    productSavings: Math.max(0, originalSubtotal - subtotal),
    couponCode: validCouponCode,
    couponDiscount,
    shippingFee,
    freeShippingThreshold,
    taxAmount,
    totalAmount,
  };
}
