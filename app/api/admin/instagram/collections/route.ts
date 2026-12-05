import { NextRequest, NextResponse } from "next/server";
import { getSavedUsernames } from "@/lib/instagram-service";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username") || "keerthuvishwa";

    // Standard Instagram saved collections list
    // Returns default All Posts collection + custom saved collections
    let savedCount = 30;
    let firstThumb = "/stickers/vadivelu_status.webp";
    const savedFile = path.join(process.cwd(), "data", "instagram_saved_reels.json");
    if (fs.existsSync(savedFile)) {
      try {
        const items = JSON.parse(fs.readFileSync(savedFile, "utf8"));
        if (Array.isArray(items) && items.length > 0) {
          savedCount = items.length;
          if (items[0].thumbnail) firstThumb = items[0].thumbnail;
        }
      } catch (e) {}
    }

    const collections = [
      {
        id: "all_saved",
        name: "All Saved Posts",
        slug: "all-posts",
        coverThumbnail: firstThumb,
        count: savedCount,
      },
      {
        id: "30268624876054440",
        name: "For Audio Stickers",
        slug: "for-audio-stickers",
        coverThumbnail: firstThumb,
        count: savedCount,
      },
    ];

    return NextResponse.json({ collections, username });
  } catch (error) {
    console.error("Collections error:", error);
    return NextResponse.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}
