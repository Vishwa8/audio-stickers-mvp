import { NextRequest, NextResponse } from "next/server";
import { getAllStickers } from "@/lib/stickers-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all") === "true";

    const stickers = getAllStickers({ publicOnly: !all });
    return NextResponse.json({ stickers });
  } catch (error) {
    console.error("GET /api/stickers failed:", error);
    return NextResponse.json({ error: "Failed to fetch stickers" }, { status: 500 });
  }
}
