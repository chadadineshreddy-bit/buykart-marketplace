import { NextResponse } from "next/server";
import { getActiveCampaigns } from "@/lib/campaigns";

export async function GET() {
  try {
    const campaigns = await getActiveCampaigns();
    return NextResponse.json({ campaigns });
  } catch (err) {
    console.error("GET /api/campaigns error:", err);
    return NextResponse.json({ error: "Failed to load campaigns" }, { status: 500 });
  }
}
