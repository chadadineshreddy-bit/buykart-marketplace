import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";
import { formatINR } from "@/lib/utils";

function buildCouponDescription(
  discountType: "percentage" | "fixed",
  discountValue: number,
  minOrderAmount: number,
  maxDiscountAmount: number | null
): string {
  const minText = minOrderAmount > 0 ? `on orders above ${formatINR(minOrderAmount)}` : "on all orders";
  if (discountType === "percentage") {
    const capText = maxDiscountAmount && maxDiscountAmount > 0 ? ` up to ${formatINR(maxDiscountAmount)}` : "";
    return `${discountValue}% off${capText} ${minText}`;
  }
  return `Flat ${formatINR(discountValue)} off ${minText}`;
}

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();
  const res = await client.execute(`SELECT * FROM coupons ORDER BY created_at DESC`);
  return NextResponse.json({ coupons: res.rows });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();

  const body = await req.json();
  const code = String(body.code || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  const discountType: "percentage" | "fixed" = body.discountType === "fixed" ? "fixed" : "percentage";
  const discountValue = Number(body.discountValue);
  const minOrderAmount = body.minOrderAmount !== undefined && body.minOrderAmount !== "" ? Number(body.minOrderAmount) : 0;
  const maxDiscountAmount =
    discountType === "percentage" &&
    body.maxDiscountAmount !== undefined &&
    body.maxDiscountAmount !== "" &&
    Number(body.maxDiscountAmount) > 0
      ? Number(body.maxDiscountAmount)
      : null;
  const usageLimit = body.usageLimit && Number(body.usageLimit) > 0 ? Number(body.usageLimit) : 10000;

  if (!code || code.length < 2) {
    return NextResponse.json({ error: "Coupon code must be at least 2 characters" }, { status: 400 });
  }
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return NextResponse.json({ error: "Discount value must be greater than 0" }, { status: 400 });
  }
  if (discountType === "percentage" && discountValue > 100) {
    return NextResponse.json({ error: "Percentage discount must be between 1% and 100%" }, { status: 400 });
  }
  if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
    return NextResponse.json({ error: "Minimum order amount cannot be negative" }, { status: 400 });
  }

  const existing = await client.execute({
    sql: `SELECT id FROM coupons WHERE UPPER(code) = ? LIMIT 1`,
    args: [code],
  });
  if (existing.rows.length > 0) {
    return NextResponse.json(
      { error: `Coupon code "${code}" already exists. Edit it in the list or choose another code.` },
      { status: 409 }
    );
  }

  const customDesc = String(body.description || "").trim();
  const description = customDesc || buildCouponDescription(discountType, discountValue, minOrderAmount, maxDiscountAmount);
  const id = `cpn_${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();
  const expiresAt = body.expiresAt || new Date(Date.now() + 60 * 86400000).toISOString();

  await client.execute({
    sql: `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, active, expires_at, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`,
    args: [
      id,
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      expiresAt,
      nowIso,
    ],
  });

  return NextResponse.json(
    {
      id,
      code,
      description,
      discount_type: discountType,
      discount_value: discountValue,
      min_order_amount: minOrderAmount,
      max_discount_amount: maxDiscountAmount,
      usage_limit: usageLimit,
      used_count: 0,
      active: 1,
      expires_at: expiresAt,
      created_at: nowIso,
    },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();

  const body = await req.json();
  const id = String(body.id || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Coupon ID required" }, { status: 400 });
  }

  const curRes = await client.execute({ sql: `SELECT * FROM coupons WHERE id = ? LIMIT 1`, args: [id] });
  if (curRes.rows.length === 0) {
    return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  }
  const cur = curRes.rows[0];

  const active = body.active !== undefined ? (body.active ? 1 : 0) : Number(cur.active);
  const discountType: "percentage" | "fixed" =
    body.discountType !== undefined
      ? body.discountType === "fixed"
        ? "fixed"
        : "percentage"
      : String(cur.discount_type) === "fixed"
      ? "fixed"
      : "percentage";
  const discountValue =
    body.discountValue !== undefined ? Number(body.discountValue) : Number(cur.discount_value);
  const minOrderAmount =
    body.minOrderAmount !== undefined ? Number(body.minOrderAmount) : Number(cur.min_order_amount);
  const maxDiscountAmount =
    body.maxDiscountAmount !== undefined
      ? body.maxDiscountAmount === "" || body.maxDiscountAmount === null || Number(body.maxDiscountAmount) <= 0
        ? null
        : Number(body.maxDiscountAmount)
      : cur.max_discount_amount !== null
      ? Number(cur.max_discount_amount)
      : null;

  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return NextResponse.json({ error: "Discount value must be greater than 0" }, { status: 400 });
  }
  if (discountType === "percentage" && discountValue > 100) {
    return NextResponse.json({ error: "Percentage discount must be between 1% and 100%" }, { status: 400 });
  }
  if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
    return NextResponse.json({ error: "Minimum order amount cannot be negative" }, { status: 400 });
  }

  const description =
    body.description !== undefined && String(body.description).trim()
      ? String(body.description).trim()
      : body.discountType !== undefined ||
        body.discountValue !== undefined ||
        body.minOrderAmount !== undefined ||
        body.maxDiscountAmount !== undefined
      ? buildCouponDescription(discountType, discountValue, minOrderAmount, maxDiscountAmount)
      : String(cur.description);

  await client.execute({
    sql: `UPDATE coupons
          SET active = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, max_discount_amount = ?, description = ?
          WHERE id = ?`,
    args: [active, discountType, discountValue, minOrderAmount, maxDiscountAmount, description, id],
  });

  return NextResponse.json({ ok: true, description });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  await ensureDbPragmas();

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Coupon ID required" }, { status: 400 });
  }

  const cur = await client.execute({ sql: `SELECT code FROM coupons WHERE id = ? LIMIT 1`, args: [id] });
  if (cur.rows.length > 0) {
    await client.execute({
      sql: `UPDATE carts SET coupon_code = NULL WHERE UPPER(coupon_code) = UPPER(?)`,
      args: [String(cur.rows[0].code)],
    });
  }
  await client.execute({ sql: `DELETE FROM coupons WHERE id = ?`, args: [id] });
  return NextResponse.json({ ok: true });
}
