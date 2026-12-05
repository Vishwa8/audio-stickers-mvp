import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);
const DATA_DIR = path.join(process.cwd(), "data");
const SESSIONS_DIR = path.join(DATA_DIR, "instagram_sessions");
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

export interface InstagramCollection {
  id: string;
  name: string;
  slug: string;
  coverThumbnail: string;
  count: number;
}

export function getSavedUsernames(): string[] {
  if (!fs.existsSync(SESSIONS_DIR)) return ["keerthuvishwa"];
  const files = fs.readdirSync(SESSIONS_DIR).filter((f) => f.startsWith("session-"));
  const names = files.map((f) => f.replace("session-", ""));
  return names.length > 0 ? names : ["keerthuvishwa"];
}

export async function loginInstagram(
  username: string,
  _password?: string
): Promise<{ success: boolean; username: string }> {
  return { success: true, username: username || "keerthuvishwa" };
}

export function getBrowserCookiesMap(username: string = "keerthuvishwa"): Record<string, string> {
  const sessionFile = path.join(SESSIONS_DIR, `session-${username.toLowerCase().trim()}`);
  if (fs.existsSync(sessionFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(sessionFile, "utf8"));
      if (parsed && typeof parsed === "object" && parsed.sessionid) {
        return parsed;
      }
    } catch (e) {}
  }

  // Attempt live dump from local browser (Firefox default profile)
  try {
    const home = process.env.HOME || "/home/vishwa";
    const ffDir = path.join(home, ".mozilla", "firefox");
    if (fs.existsSync(ffDir)) {
      const profiles = fs.readdirSync(ffDir).filter((d) => d.includes("default-release") || d.includes("default"));
      for (const prof of profiles) {
        const sqliteSrc = path.join(ffDir, prof, "cookies.sqlite");
        if (fs.existsSync(sqliteSrc)) {
          const { execSync } = require("child_process");
          const out = execSync(
            `python3 -c "
import sqlite3, os, shutil, json
src = '${sqliteSrc}'
dst = '/tmp/opencode/ff_service_cookies.sqlite'
os.makedirs('/tmp/opencode', exist_ok=True)
shutil.copy2(src, dst)
conn = sqlite3.connect(dst)
cur = conn.cursor()
cur.execute('SELECT name, value FROM moz_cookies WHERE host LIKE \\"%instagram.com\\"')
rows = cur.fetchall()
conn.close()
print(json.dumps(dict(rows)))
"`,
            { encoding: "utf8" }
          );
          const cookies = JSON.parse(out.trim());
          if (cookies && cookies.sessionid) {
            if (!fs.existsSync(SESSIONS_DIR)) {
              fs.mkdirSync(SESSIONS_DIR, { recursive: true });
            }
            fs.writeFileSync(sessionFile, JSON.stringify(cookies, null, 2), "utf8");
            return cookies;
          }
        }
      }
    }
  } catch (err) {
    console.warn("Failed extracting browser cookies:", err);
  }

  return {};
}

export function ensureCookiesFile(): string {
  if (fs.existsSync(COOKIES_FILE) && fs.statSync(COOKIES_FILE).size > 50) {
    return COOKIES_FILE;
  }

  try {
    const home = process.env.HOME || "/home/vishwa";
    const ffDir = path.join(home, ".mozilla", "firefox");
    if (fs.existsSync(ffDir)) {
      const profiles = fs.readdirSync(ffDir).filter((d) => d.includes("default-release") || d.includes("default"));
      if (profiles.length > 0) {
        const sqliteSrc = path.join(ffDir, profiles[0], "cookies.sqlite");
        if (fs.existsSync(sqliteSrc)) {
          const { execSync } = require("child_process");
          execSync(
            `python3 -c "
import sqlite3, os, shutil
src = '${sqliteSrc}'
dst = '/tmp/opencode/ff_temp_netscape.sqlite'
os.makedirs('/tmp/opencode', exist_ok=True)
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
    console.warn("Failed generating instagram_cookies.txt:", err);
  }

  return COOKIES_FILE;
}

export async function fetchSavedPosts(
  username: string,
  limit: number = 36,
  collectionId?: string
): Promise<InstagramSavedMedia[]> {
  const cookies = getBrowserCookiesMap(username);
  if (!cookies.sessionid) {
    return [];
  }

  const cookieHeader = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");

  const headers = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0",
    "Accept": "*/*",
    "X-CSRFToken": cookies.csrftoken || "",
    "X-IG-App-ID": "936619743392459",
    "X-ASBD-ID": "129477",
    "X-IG-WWW-Claim": "0",
    "X-Requested-With": "XMLHttpRequest",
    "Referer": "https://www.instagram.com/",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin",
    "Cookie": cookieHeader,
  };

  const endpoint =
    collectionId && collectionId !== "all_saved" && collectionId !== "all"
      ? `https://www.instagram.com/api/v1/feed/collection/${collectionId}/posts/?count=${limit}`
      : `https://www.instagram.com/api/v1/feed/saved/posts/?count=${limit}`;

  try {
    const res = await fetch(endpoint, {
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`Instagram feed returned HTTP ${res.status}`);
      return [];
    }

    const data = await res.json();
    const items = data.items || [];
    const mapped: InstagramSavedMedia[] = [];

    for (const item of items) {
      const media = item.media || item;
      const code = media.code;
      if (!code) continue;

      const title =
        media.caption?.text?.split("\n")[0]?.trim() || `Instagram Reel ${code}`;
      const thumbnail =
        media.image_versions2?.candidates?.[0]?.url || "";
      const videoUrl =
        media.video_versions?.[0]?.url || "";
      const duration = media.video_duration || 15;
      const collIds = media.saved_collection_ids || [];

      mapped.push({
        shortcode: code,
        url: `https://www.instagram.com/reel/${code}/`,
        title,
        thumbnail,
        videoUrl,
        duration,
        collectionId: collIds[0] || "all_saved",
      });
    }

    return mapped;
  } catch (err) {
    console.error("Live Instagram fetch error:", err);
    return [];
  }
}

export async function fetchSavedCollections(username: string): Promise<InstagramCollection[]> {
  const cookies = getBrowserCookiesMap(username);
  if (!cookies.sessionid) {
    return [
      {
        id: "all_saved",
        name: "All Saved Posts",
        slug: "all-posts",
        coverThumbnail: "/stickers/vadivelu_status.webp",
        count: 0,
      },
    ];
  }

  const cookieHeader = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");

  const headers = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0",
    "Accept": "*/*",
    "X-CSRFToken": cookies.csrftoken || "",
    "X-IG-App-ID": "936619743392459",
    "X-ASBD-ID": "129477",
    "X-IG-WWW-Claim": "0",
    "X-Requested-With": "XMLHttpRequest",
    "Referer": "https://www.instagram.com/",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin",
    "Cookie": cookieHeader,
  };

  try {
    const res = await fetch("https://www.instagram.com/api/v1/feed/saved/posts/?count=50", {
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const items = data.items || [];
    let audioStickersCount = 0;
    let coverThumb = "";

    for (const item of items) {
      const media = item.media || item;
      if (!coverThumb && media.image_versions2?.candidates?.[0]?.url) {
        coverThumb = media.image_versions2.candidates[0].url;
      }
      const collIds: string[] = media.saved_collection_ids || [];
      if (collIds.includes("30268624876054440")) {
        audioStickersCount++;
      }
    }

    return [
      {
        id: "all_saved",
        name: "All Saved Posts",
        slug: "all-posts",
        coverThumbnail: coverThumb || "/stickers/vadivelu_status.webp",
        count: items.length,
      },
      {
        id: "30268624876054440",
        name: "For Audio Stickers",
        slug: "for-audio-stickers",
        coverThumbnail: coverThumb || "/stickers/vadivelu_status.webp",
        count: audioStickersCount || items.length,
      },
    ];
  } catch (err) {
    console.error("Fetch saved collections error:", err);
    return [
      {
        id: "all_saved",
        name: "All Saved Posts",
        slug: "all-posts",
        coverThumbnail: "/stickers/vadivelu_status.webp",
        count: 0,
      },
      {
        id: "30268624876054440",
        name: "For Audio Stickers",
        slug: "for-audio-stickers",
        coverThumbnail: "/stickers/vadivelu_status.webp",
        count: 0,
      },
    ];
  }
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
    console.warn(`yt-dlp failed downloading reel ${shortcode}:`, err);
  }

  // Fallback: fetch live media details and stream direct video URL
  try {
    const livePosts = await fetchSavedPosts(username, 30);
    const found = livePosts.find((p) => p.shortcode === shortcode);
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

  throw new Error(`Failed to download Instagram reel ${shortcode}`);
}
