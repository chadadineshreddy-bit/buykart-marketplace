import { NextResponse } from "next/server";
import { getAllCategoriesWithCounts } from "@/lib/catalog";

export async function GET() {
  try {
    const categories = await getAllCategoriesWithCounts();
    return NextResponse.json({ categories });
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}
