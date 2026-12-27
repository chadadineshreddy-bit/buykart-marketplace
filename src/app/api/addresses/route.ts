import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { client, ensureDbPragmas } from "@/db";
import { getCurrentUser } from "@/lib/auth";

const addressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8),
  line1: z.string().min(4),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/),
  label: z.enum(["Home", "Work", "Other"]).default("Home"),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ addresses: [] });
  await ensureDbPragmas();
  const res = await client.execute({
    sql: `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`,
    args: [user.id],
  });
  return NextResponse.json({
    addresses: res.rows.map((r) => ({
      id: String(r.id),
      fullName: String(r.full_name),
      phone: String(r.phone),
      line1: String(r.line1),
      line2: r.line2 ? String(r.line2) : "",
      city: String(r.city),
      state: String(r.state),
      pincode: String(r.pincode),
      country: String(r.country),
      label: String(r.label),
      isDefault: Boolean(r.is_default),
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const parsed = addressSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid address details" }, { status: 400 });
  }
  await ensureDbPragmas();
  if (parsed.data.isDefault) {
    await client.execute({ sql: `UPDATE addresses SET is_default = 0 WHERE user_id = ?`, args: [user.id] });
  }
  const id = `addr_${crypto.randomUUID()}`;
  await client.execute({
    sql: `INSERT INTO addresses (id, user_id, full_name, phone, line1, line2, city, state, pincode, country, label, is_default, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'India', ?, ?, ?)`,
    args: [
      id,
      user.id,
      parsed.data.fullName,
      parsed.data.phone,
      parsed.data.line1,
      parsed.data.line2 ?? "",
      parsed.data.city,
      parsed.data.state,
      parsed.data.pincode,
      parsed.data.label,
      parsed.data.isDefault ? 1 : 0,
      new Date().toISOString(),
    ],
  });
  return NextResponse.json({ id }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await ensureDbPragmas();
  await client.execute({ sql: `DELETE FROM addresses WHERE id = ? AND user_id = ?`, args: [id, user.id] });
  return NextResponse.json({ ok: true });
}
