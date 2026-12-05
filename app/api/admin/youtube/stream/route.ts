import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hash = searchParams.get("hash");

    if (!hash) {
      return new NextResponse("Missing hash", { status: 400 });
    }

    const tempDir = path.join("/tmp/opencode", "yt_downloads");
    const videoPath = path.join(tempDir, `yt_${hash}.mp4`);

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

    return new NextResponse("Video not found", { status: 404 });
  } catch (error) {
    return new NextResponse("Stream error", { status: 500 });
  }
}
