import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing YouTube URL" }, { status: 400 });
    }

    // Extract quick metadata & direct streaming playback URLs without downloading video file
    const { stdout } = await execFileAsync("yt-dlp", [
      "--print",
      "%(title)s###%(thumbnail)s###%(duration)s",
      "--no-playlist",
      "--no-warnings",
      url,
    ]);

    const parts = stdout.trim().split("###");
    const title = parts[0] || "YouTube Video";
    const thumbnail = parts[1] || "";
    const duration = parseFloat(parts[2] || "60");

    // Get direct streaming video URL for in-browser playback
    let streamUrl = "";
    try {
      const { stdout: urlOut } = await execFileAsync("yt-dlp", [
        "-f",
        "best[ext=mp4]/bestvideo[ext=mp4]+bestaudio/best",
        "-g",
        "--no-playlist",
        url,
      ]);
      const lines = urlOut.trim().split("\n");
      streamUrl = lines[0] || "";
    } catch (e) {
      // fallback
    }

    return NextResponse.json({
      success: true,
      title,
      thumbnail,
      duration: isNaN(duration) ? 60 : duration,
      streamUrl: streamUrl || thumbnail,
    });
  } catch (error) {
    console.error("YouTube metadata fetch error:", error);
    return NextResponse.json({ error: (error as Error).message || "Failed to inspect YouTube URL" }, { status: 500 });
  }
}
