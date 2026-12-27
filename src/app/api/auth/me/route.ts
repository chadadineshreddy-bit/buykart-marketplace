import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbPragmas } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const body = await req.json();
  await ensureDbPragmas();
  await db
    .update(users)
    .set({
      name: typeof body.name === "string" && body.name.trim().length >= 2 ? body.name.trim() : user.name,
      phone: typeof body.phone === "string" ? body.phone.trim() : user.phone,
      notifyOrders: typeof body.notifyOrders === "boolean" ? (body.notifyOrders ? 1 : 0) : user.notifyOrders ? 1 : 0,
      notifyPromos: typeof body.notifyPromos === "boolean" ? (body.notifyPromos ? 1 : 0) : user.notifyPromos ? 1 : 0,
      notifyRestock: typeof body.notifyRestock === "boolean" ? (body.notifyRestock ? 1 : 0) : user.notifyRestock ? 1 : 0,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, user.id));

  const updated = await getCurrentUser();
  return NextResponse.json({ user: updated });
}
