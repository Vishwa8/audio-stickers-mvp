import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);

export interface ProcessMediaOptions {
  sourcePath?: string;
  youtubeUrl?: string;
  startTime: number;
  duration: number;
  id: string;
}

export interface ProcessMediaResult {
  webpUrl: string;
  opusUrl: string;
  webpKb: number;
  opusKb: number;
}

export async function processMediaToSticker(
  options: ProcessMediaOptions
): Promise<ProcessMediaResult> {
  const { sourcePath, youtubeUrl, startTime, duration, id } = options;

  const tempDir = path.join("/tmp/opencode", "stickers-processing", id);
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const publicStickersDir = path.join(process.cwd(), "public", "stickers");
  if (!fs.existsSync(publicStickersDir)) {
    fs.mkdirSync(publicStickersDir, { recursive: true });
  }

  let inputVideoPath = sourcePath;

  try {
    // 1. Download YouTube clip if URL provided
    if (youtubeUrl) {
      const ytOutput = path.join(tempDir, "yt_source.mp4");
      const endSec = startTime + duration + 1; // download slight buffer
      const startSec = Math.max(0, startTime - 0.5);

      const ytArgs = [
        "-f",
        "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "--download-sections",
        `*${startSec}-${endSec}`,
        "--force-keyframes-at-cuts",
        "-o",
        ytOutput,
        youtubeUrl,
      ];

      await execFileAsync("yt-dlp", ytArgs);
      inputVideoPath = ytOutput;
    }

    if (!inputVideoPath || !fs.existsSync(inputVideoPath)) {
      throw new Error("No valid input video or audio stream available for processing");
    }

    const outputWebpName = `custom_${id}.webp`;
    const outputOpusName = `custom_${id}.opus`;
    const destWebpPath = path.join(publicStickersDir, outputWebpName);
    const destOpusPath = path.join(publicStickersDir, outputOpusName);

    // 2. FFmpeg: Render 512x512 Animated WebP with 1:1 center crop
    // Use ss before -i for fast seek
    const ffmpegWebpArgs = [
      "-y",
      "-ss",
      startTime.toFixed(2),
      "-t",
      duration.toFixed(2),
      "-i",
      inputVideoPath,
      "-vf",
      "scale=512:512:force_original_aspect_ratio=increase,crop=512:512,fps=15",
      "-c:v",
      "libwebp",
      "-lossless",
      "0",
      "-compression_level",
      "4",
      "-q:v",
      "60",
      "-loop",
      "0",
      "-an",
      destWebpPath,
    ];

    await execFileAsync("ffmpeg", ffmpegWebpArgs);

    // 3. FFmpeg: Render 48kHz Opus Audio Track
    const ffmpegOpusArgs = [
      "-y",
      "-ss",
      startTime.toFixed(2),
      "-t",
      duration.toFixed(2),
      "-i",
      inputVideoPath,
      "-vn",
      "-c:a",
      "libopus",
      "-b:a",
      "48k",
      "-ar",
      "48000",
      "-ac",
      "2",
      destOpusPath,
    ];

    try {
      await execFileAsync("ffmpeg", ffmpegOpusArgs);
    } catch (audioErr) {
      console.warn("Audio extraction failed (source may lack audio track):", audioErr);
      // Fallback: create silent audio file if video had no audio
      await execFileAsync("ffmpeg", [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=48000:cl=stereo",
        "-t",
        duration.toFixed(2),
        "-c:a",
        "libopus",
        "-b:a",
        "48k",
        destOpusPath,
      ]);
    }

    const webpStats = fs.statSync(destWebpPath);
    const opusStats = fs.statSync(destOpusPath);

    return {
      webpUrl: `/stickers/${outputWebpName}`,
      opusUrl: `/stickers/${outputOpusName}`,
      webpKb: Math.round(webpStats.size / 1024),
      opusKb: Math.round(opusStats.size / 1024),
    };
  } finally {
    // Cleanup temporary files
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {
      // ignore cleanup errors
    }
  }
}
