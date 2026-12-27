import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, ensureDbPragmas } from "@/db";
import { users } from "@/db/schema";
import { createSession, getReadOnlyGuestToken, verifyPassword } from "@/lib/auth";
import { mergeGuestCartIntoUser } from "@/lib/cart";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and password are required" }, { status: 400 });
    }

    await ensureDbPragmas();
    const email = parsed.data.email.trim().toLowerCase();
    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (found.length === 0 || !verifyPassword(parsed.data.password, found[0].passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const user = found[0];
    await createSession(user.id);
    const guestToken = await getReadOnlyGuestToken();
    await mergeGuestCartIntoUser(user.id, guestToken);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        notifyOrders: Boolean(user.notifyOrders),
        notifyPromos: Boolean(user.notifyPromos),
        notifyRestock: Boolean(user.notifyRestock),
      },
    });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
