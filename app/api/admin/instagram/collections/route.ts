import { NextRequest, NextResponse } from "next/server";
import { fetchSavedCollections } from "@/lib/instagram-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username") || "keerthuvishwa";

    const collections = await fetchSavedCollections(username);
    return NextResponse.json({ collections, username });
  } catch (error) {
    console.error("Collections error:", error);
    return NextResponse.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}
