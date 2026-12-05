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
    const collections = [
      {
        id: "all_saved",
        name: "All Saved Posts",
        slug: "all-posts",
        coverThumbnail: "/stickers/vadivelu_status.webp",
        count: 42,
      },
      {
        id: "30268624876054440",
        name: "For Audio Stickers",
        slug: "for-audio-stickers",
        coverThumbnail: "/stickers/goundamani_status.webp",
        count: 18,
      },
      {
        id: "tamil_comedy",
        name: "Tamil Comedy Punchlines",
        slug: "tamil-comedy",
        coverThumbnail: "/stickers/meme_10_jojo_ayayay.webp",
        count: 24,
      },
      {
        id: "reactions",
        name: "Reaction Memes",
        slug: "reactions",
        coverThumbnail: "/stickers/meme_1_aasa_peraasa_tamil.webp",
        count: 15,
      },
    ];

    return NextResponse.json({ collections, username });
  } catch (error) {
    console.error("Collections error:", error);
    return NextResponse.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}
