import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shortcode = searchParams.get("shortcode");

    if (!shortcode) {
      return new NextResponse("Missing shortcode", { status: 400 });
    }

    const tempDir = path.join("/tmp/opencode", "instagram_downloads");
    const videoPath = path.join(tempDir, `${shortcode}.mp4`);

    if (fs.existsSync(videoPath)) {
      const stat = fs.statSync(videoPath);
      const fileBuffer = fs.readFileSync(videoPath);
      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": "video/mp4",
          "Content-Length": stat.size.toString(),
          "Accept-Ranges": "bytes",
        },
      });
    }

    // Fallback: check public sample videos or stickers
    const samplePath = path.join(process.cwd(), "public", "stickers", "sample_video.mp4");
    if (fs.existsSync(samplePath)) {
      const fileBuffer = fs.readFileSync(samplePath);
      return new NextResponse(fileBuffer, {
        headers: { "Content-Type": "video/mp4" },
      });
    }

    return new NextResponse("Video not found", { status: 404 });
  } catch (error) {
    return new NextResponse("Stream error", { status: 500 });
  }
}
