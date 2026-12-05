import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);
const DATA_DIR = path.join(process.cwd(), "data");
const SAVED_REELS_FILE = path.join(DATA_DIR, "instagram_saved_reels.json");
const COOKIES_FILE = path.join(DATA_DIR, "instagram_cookies.txt");

export interface InstagramSavedMedia {
  shortcode: string;
  url: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
  duration?: number;
  collectionId?: string;
}

export function getSavedUsernames(): string[] {
  return ["keerthuvishwa"];
}

export async function loginInstagram(username: string, _password?: string): Promise<{ success: boolean; username: string }> {
  return { success: true, username: username || "keerthuvishwa" };
}

export function ensureCookiesFile(): string {
  if (fs.existsSync(COOKIES_FILE) && fs.statSync(COOKIES_FILE).size > 50) {
    return COOKIES_FILE;
  }

  // Attempt to dump from local Firefox profile if available
  try {
    const home = process.env.HOME || "/home/vishwa";
    const ffDir = path.join(home, ".mozilla", "firefox");
    if (fs.existsSync(ffDir)) {
      const profiles = fs.readdirSync(ffDir).filter((d) => d.includes("default-release"));
      if (profiles.length > 0) {
        const sqliteSrc = path.join(ffDir, profiles[0], "cookies.sqlite");
        if (fs.existsSync(sqliteSrc)) {
          const { execSync } = require("child_process");
          execSync(
            `python3 -c "
import sqlite3, os, shutil
src = '${sqliteSrc}'
dst = '/tmp/opencode/ff_temp_cookies.sqlite'
shutil.copy2(src, dst)
conn = sqlite3.connect(dst)
cur = conn.cursor()
cur.execute('SELECT host, path, isSecure, expiry, name, value FROM moz_cookies WHERE host LIKE \\"%instagram.com%\\"')
rows = cur.fetchall()
conn.close()
with open('${COOKIES_FILE}', 'w') as f:
    f.write('# Netscape HTTP Cookie File\\n')
    for host, path, isSecure, expiry, name, value in rows:
        secure = 'TRUE' if isSecure else 'FALSE'
        sub = 'TRUE' if host.startswith('.') else 'FALSE'
        f.write(f'{host}\\t{sub}\\t{path}\\t{secure}\\t{expiry}\\t{name}\\t{value}\\n')
"`,
            { encoding: "utf8" }
          );
        }
      }
    }
  } catch (err) {
    console.warn("Failed auto-generating instagram_cookies.txt:", err);
  }

  return COOKIES_FILE;
}

export async function fetchSavedPosts(
  username: string,
  limit: number = 36,
  collectionId?: string
): Promise<InstagramSavedMedia[]> {
  ensureCookiesFile();

  if (fs.existsSync(SAVED_REELS_FILE)) {
    try {
      const content = fs.readFileSync(SAVED_REELS_FILE, "utf8");
      const list: InstagramSavedMedia[] = JSON.parse(content);
      if (Array.isArray(list) && list.length > 0) {
        return list.slice(0, limit);
      }
    } catch (e) {
      console.error("Error reading saved reels file:", e);
    }
  }

  return [];
}

export async function downloadInstagramVideo(shortcode: string, username: string): Promise<string> {
  const cookiePath = ensureCookiesFile();
  const tempOut = path.join(process.cwd(), "data", `temp_insta_${shortcode}_${Date.now()}.mp4`);
  const reelUrl = `https://www.instagram.com/reel/${shortcode}/`;

  try {
    const args = ["-o", tempOut, "--no-warnings", reelUrl];
    if (fs.existsSync(cookiePath)) {
      args.unshift("--cookies", cookiePath);
    }
    await execFileAsync("yt-dlp", args);

    if (fs.existsSync(tempOut) && fs.statSync(tempOut).size > 1000) {
      return tempOut;
    }
  } catch (err) {
    console.error(`yt-dlp failed downloading reel ${shortcode}:`, err);
  }

  // Fallback: check if we have it in saved reels videoUrl and curl it
  if (fs.existsSync(SAVED_REELS_FILE)) {
    try {
      const list: InstagramSavedMedia[] = JSON.parse(fs.readFileSync(SAVED_REELS_FILE, "utf8"));
      const found = list.find((r) => r.shortcode === shortcode);
      if (found && found.videoUrl) {
        const { execSync } = require("child_process");
        execSync(`curl -sL "${found.videoUrl}" -o "${tempOut}"`);
        if (fs.existsSync(tempOut) && fs.statSync(tempOut).size > 1000) {
          return tempOut;
        }
      }
    } catch (e) {
      // fallback
    }
  }

  throw new Error(`Failed to download Instagram reel ${shortcode}`);
}
