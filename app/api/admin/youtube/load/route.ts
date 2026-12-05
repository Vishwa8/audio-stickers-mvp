import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);
export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing or invalid YouTube URL" }, { status: 400 });
    }

    const tempDir = path.join("/tmp/opencode", "yt_downloads");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    // Get metadata title first
    let videoTitle = "YouTube Video";
    try {
      const { stdout: titleOut } = await execFileAsync("yt-dlp", ["--get-title", "--no-warnings", url]);
      if (titleOut.trim()) {
        videoTitle = titleOut.trim().split("\n")[0];
      }
    } catch (e) {
      // ignore
    }

    // Generate output filename based on URL hash
    const safeHash = Buffer.from(url).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
    const outPath = path.join(tempDir, `yt_${safeHash}.mp4`);

    if (!fs.existsSync(outPath) || fs.statSync(outPath).size < 1024) {
      await execFileAsync("yt-dlp", [
        "-f", "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "--merge-output-format", "mp4",
        "-o", outPath,
        "--max-filesize", "80M",
        "--no-playlist",
        url,
      ]);
    }

    return NextResponse.json({
      success: true,
      title: videoTitle,
      previewUrl: `/api/admin/youtube/stream?hash=${encodeURIComponent(safeHash)}`,
      filePath: outPath,
    });
  } catch (error) {
    console.error("YouTube download error:", error);
    return NextResponse.json({ error: (error as Error).message || "Failed to download YouTube video" }, { status: 500 });
  }
}
