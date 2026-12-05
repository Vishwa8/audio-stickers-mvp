import { NextRequest, NextResponse } from "next/server";
import { processMediaToSticker } from "@/lib/media-processor";
import { addSticker } from "@/lib/stickers-store";
import { StickerItem } from "@/types/sticker";
import fs from "fs";
import path from "path";

export const maxDuration = 120; // 2 minutes processing timeout for Next.js

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const title = (formData.get("title") as string)?.trim() || "Untitled Meme";
    const category = (formData.get("category") as string)?.trim() || "Reactions";
    const tagsRaw = (formData.get("tags") as string) || "";
    const isPublic = formData.get("isPublic") === "true";
    const startTime = parseFloat((formData.get("startTime") as string) || "0");
    const duration = Math.min(10, Math.max(0.5, parseFloat((formData.get("duration") as string) || "3")));
    const youtubeUrl = (formData.get("youtubeUrl") as string)?.trim();
    const instagramFilePath = (formData.get("instagramFilePath") as string)?.trim();
    const instagramShortcode = (formData.get("instagramShortcode") as string)?.trim();
    const instagramUsername = (formData.get("instagramUsername") as string)?.trim() || "keerthuvishwa";
    const file = formData.get("file") as File | null;
    const cropJson = formData.get("crop") as string | null;
    let crop: { x: number; y: number; size: number } | undefined;
    if (cropJson) {
      try {
        crop = JSON.parse(cropJson);
      } catch (e) {
        // ignore
      }
    }

    const id = `sticker_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let sourceFilePath: string | undefined = instagramFilePath;

    // If Instagram reel selected without pre-downloaded file, download slice now
    if (!sourceFilePath && instagramShortcode) {
      const { downloadInstagramVideo } = await import("@/lib/instagram-service");
      sourceFilePath = await downloadInstagramVideo(instagramShortcode, instagramUsername);
    }

    // Handle uploaded file if present
    if (file && file.size > 0) {
      const tempUploadDir = path.join("/tmp/opencode", "uploads");
      if (!fs.existsSync(tempUploadDir)) {
        fs.mkdirSync(tempUploadDir, { recursive: true });
      }
      const ext = path.extname(file.name) || ".mp4";
      sourceFilePath = path.join(tempUploadDir, `${id}${ext}`);
      const arrayBuffer = await file.arrayBuffer();
      fs.writeFileSync(sourceFilePath, Buffer.from(arrayBuffer));
    }

    if (!sourceFilePath && !youtubeUrl) {
      return NextResponse.json(
        { error: "Provide either a video/media file or a YouTube URL" },
        { status: 400 }
      );
    }

    // Process media into 512x512 WebP and 48kHz Opus
    const mediaResult = await processMediaToSticker({
      sourcePath: sourceFilePath,
      youtubeUrl,
      startTime,
      duration,
      id,
      crop,
    });

    // Clean up uploaded temp file
    if (sourceFilePath && fs.existsSync(sourceFilePath)) {
      try {
        fs.unlinkSync(sourceFilePath);
      } catch (e) {
        // ignore
      }
    }

    const tags = Array.from(
      new Set(
        [
          title.toLowerCase(),
          category.toLowerCase(),
          ...tagsRaw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
        ]
      )
    );

    const newSticker: StickerItem = {
      id,
      title,
      category,
      webpUrl: mediaResult.webpUrl,
      opusUrl: mediaResult.opusUrl,
      webpKb: mediaResult.webpKb,
      opusKb: mediaResult.opusKb,
      tags,
      isPublic,
      createdAt: new Date().toISOString(),
      sourceType: youtubeUrl ? "youtube" : instagramFilePath ? "upload" : "upload",
    };

    addSticker(newSticker);

    return NextResponse.json({ success: true, sticker: newSticker });
  } catch (error) {
    console.error("POST /api/admin/process error:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Media processing failed" },
      { status: 500 }
    );
  }
}
