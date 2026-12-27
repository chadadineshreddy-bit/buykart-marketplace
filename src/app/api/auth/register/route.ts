import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, ensureDbPragmas } from "@/db";
import { users } from "@/db/schema";
import { createSession, getReadOnlyGuestToken, hashPassword } from "@/lib/auth";
import { mergeGuestCartIntoUser } from "@/lib/cart";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(20).optional(),
  password: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid name, email, and password (8+ characters)." },
        { status: 400 }
      );
    }

    await ensureDbPragmas();
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const id = `usr_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    await db.insert(users).values({
      id,
      name: parsed.data.name.trim(),
      email,
      phone: parsed.data.phone?.trim() ?? null,
      passwordHash: hashPassword(parsed.data.password),
      role: "customer",
      avatar: null,
      notifyOrders: 1,
      notifyPromos: 1,
      notifyRestock: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    await createSession(id);
    const guestToken = await getReadOnlyGuestToken();
    await mergeGuestCartIntoUser(id, guestToken);

    return NextResponse.json(
      {
        user: {
          id,
          name: parsed.data.name.trim(),
          email,
          phone: parsed.data.phone?.trim() ?? null,
          role: "customer",
          notifyOrders: true,
          notifyPromos: true,
          notifyRestock: true,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
