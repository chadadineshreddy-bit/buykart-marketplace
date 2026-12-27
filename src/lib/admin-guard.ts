import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import type { UserDTO } from "@/types/ecommerce";

export async function requireAdmin(): Promise<{ user: UserDTO } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  }
  if (user.role !== "admin") {
    return { error: NextResponse.json({ error: "Admin privileges required" }, { status: 403 }) };
  }
  return { user };
}
