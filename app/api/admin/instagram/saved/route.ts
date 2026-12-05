import { NextRequest, NextResponse } from "next/server";
import { fetchSavedPosts } from "@/lib/instagram-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username") || "keerthuvishwa";
    const collectionId = searchParams.get("collectionId") || undefined;
    const limit = parseInt(searchParams.get("limit") || "24", 10);

    const posts = await fetchSavedPosts(username, limit, collectionId);
    return NextResponse.json({ posts, collectionId });
  } catch (error) {
    console.error("Fetch saved posts error:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to load saved posts" },
      { status: 500 }
    );
  }
}
