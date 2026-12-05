import fs from "fs";
import path from "path";
import { StickerItem } from "@/types/sticker";
import initialCatalog from "@/data/catalog.json";

const DB_FILE = path.join(process.cwd(), "data", "stickers-db.json");

function ensureDbFile(): void {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    const seeded: StickerItem[] = (initialCatalog as StickerItem[]).map((item) => ({
      ...item,
      isPublic: true,
      createdAt: new Date().toISOString(),
      sourceType: "preset",
    }));
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), "utf8");
  }
}

export function getAllStickers(options: { publicOnly?: boolean } = {}): StickerItem[] {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const list: StickerItem[] = JSON.parse(raw);
    if (options.publicOnly) {
      return list.filter((s) => s.isPublic !== false);
    }
    return list;
  } catch (err) {
    console.error("Error reading stickers DB:", err);
    return [];
  }
}

export function addSticker(sticker: StickerItem): StickerItem {
  ensureDbFile();
  const list = getAllStickers();
  const existingIdx = list.findIndex((s) => s.id === sticker.id);

  if (existingIdx >= 0) {
    list[existingIdx] = sticker;
  } else {
    list.unshift(sticker);
  }

  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2), "utf8");
  return sticker;
}

export function updateStickerVisibility(id: string, isPublic: boolean): StickerItem | null {
  ensureDbFile();
  const list = getAllStickers();
  const item = list.find((s) => s.id === id);
  if (!item) return null;

  item.isPublic = isPublic;
  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2), "utf8");
  return item;
}

export function deleteSticker(id: string): boolean {
  ensureDbFile();
  const list = getAllStickers();
  const target = list.find((s) => s.id === id);
  if (!target) return false;

  const filtered = list.filter((s) => s.id !== id);
  fs.writeFileSync(DB_FILE, JSON.stringify(filtered, null, 2), "utf8");

  // Attempt to delete public files if they are not shared preset files
  try {
    if (target.webpUrl.startsWith("/stickers/custom_")) {
      const webpPath = path.join(process.cwd(), "public", target.webpUrl);
      if (fs.existsSync(webpPath)) fs.unlinkSync(webpPath);
    }
    if (target.opusUrl.startsWith("/stickers/custom_")) {
      const opusPath = path.join(process.cwd(), "public", target.opusUrl);
      if (fs.existsSync(opusPath)) fs.unlinkSync(opusPath);
    }
  } catch (e) {
    console.warn("Failed removing sticker files:", e);
  }

  return true;
}
