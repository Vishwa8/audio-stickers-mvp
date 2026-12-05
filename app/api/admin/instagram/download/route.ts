import { NextRequest, NextResponse } from "next/server";
import { downloadInstagramVideo } from "@/lib/instagram-service";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  try {
    const { shortcode, username } = await request.json();
    if (!shortcode || !username) {
      return NextResponse.json({ error: "shortcode and username required" }, { status: 400 });
    }

    const filePath = await downloadInstagramVideo(shortcode, username);
    return NextResponse.json({
      success: true,
      filePath,
      shortcode,
      previewUrl: `/api/admin/instagram/stream?shortcode=${encodeURIComponent(shortcode)}`,
    });
  } catch (error) {
    console.error("Download video error:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to download Instagram video" },
      { status: 500 }
    );
  }
}
