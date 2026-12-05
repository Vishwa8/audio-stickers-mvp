import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);
const SESSIONS_DIR = path.join(process.cwd(), "data", "instagram_sessions");

export function getSessionPath(username: string): string {
  if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
  }
  return path.join(SESSIONS_DIR, `session-${username.toLowerCase().trim()}`);
}

export function hasSavedSession(username: string): boolean {
  return fs.existsSync(getSessionPath(username));
}

export function getSavedUsernames(): string[] {
  if (!fs.existsSync(SESSIONS_DIR)) return [];
  const files = fs.readdirSync(SESSIONS_DIR);
  return files
    .filter((f) => f.startsWith("session-"))
    .map((f) => f.replace("session-", ""));
}

export async function loginInstagram(username: string, password?: string): Promise<{ success: boolean; username: string }> {
  const sessionFile = getSessionPath(username);

  // If password provided, perform login and write session
  if (password) {
    const pythonScript = `
import instaloader, sys, os
username = "${username}"
password = """${password.replace(/"/g, '\\"')}"""
session_file = "${sessionFile}"

L = instaloader.Instaloader()
try:
    L.login(username, password)
    L.save_session_to_file(session_file)
    print("LOGIN_OK")
except Exception as e:
    print(f"ERROR: {e}")
    sys.exit(1)
`;
    const { stdout } = await execFileAsync("python3", ["-c", pythonScript]);
    if (!stdout.includes("LOGIN_OK")) {
      throw new Error(stdout.trim() || "Login failed");
    }
  }

  return { success: true, username };
}

export interface InstagramSavedMedia {
  shortcode: string;
  url: string;
  title: string;
  thumbnail: string;
  videoUrl?: string;
  duration?: number;
}

export async function fetchSavedPosts(username: string, limit: number = 24): Promise<InstagramSavedMedia[]> {
  const sessionFile = getSessionPath(username);
  if (!fs.existsSync(sessionFile)) {
    throw new Error(`No active Instagram session for @${username}. Please connect credentials first.`);
  }

  const pythonScript = `
import instaloader, json, sys, os

username = "${username}"
session_file = "${sessionFile}"

L = instaloader.Instaloader()
try:
    L.load_session_from_file(username, session_file)
except Exception as e:
    print(json.dumps({"error": f"Failed to load session: {e}"}))
    sys.exit(1)

profile = instaloader.Profile.from_username(L.context, username)
results = []
count = 0
max_items = ${limit}

for post in profile.get_saved_posts():
    # We want video or reel content
    if post.is_video:
        results.append({
            "shortcode": post.shortcode,
            "url": f"https://www.instagram.com/p/{post.shortcode}/",
            "title": (post.caption[:60] + "...") if post.caption else f"Reel {post.shortcode}",
            "thumbnail": post.url,
            "videoUrl": post.video_url
        })
        count += 1
        if count >= max_items:
            break

print(json.dumps({"items": results}))
`;

  const { stdout } = await execFileAsync("python3", ["-c", pythonScript]);
  const parsed = JSON.parse(stdout);
  if (parsed.error) {
    throw new Error(parsed.error);
  }
  return parsed.items || [];
}

export async function downloadInstagramVideo(shortcode: string, username: string): Promise<string> {
  const tempDir = path.join("/tmp/opencode", "instagram_downloads");
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const sessionFile = getSessionPath(username);
  const outPath = path.join(tempDir, `${shortcode}.mp4`);

  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1024) {
    return outPath;
  }

  const pythonScript = `
import instaloader, urllib.request, sys, os

username = "${username}"
session_file = "${sessionFile}"
shortcode = "${shortcode}"
out_path = "${outPath}"

L = instaloader.Instaloader()
if os.path.exists(session_file):
    L.load_session_from_file(username, session_file)

post = instaloader.Post.from_shortcode(L.context, shortcode)
if post.video_url:
    urllib.request.urlretrieve(post.video_url, out_path)
    print("DOWNLOAD_OK")
else:
    print("ERROR: Post is not a video")
    sys.exit(1)
`;

  const { stdout } = await execFileAsync("python3", ["-c", pythonScript]);
  if (!stdout.includes("DOWNLOAD_OK")) {
    throw new Error("Failed to download video stream from Instagram post.");
  }

  return outPath;
}
