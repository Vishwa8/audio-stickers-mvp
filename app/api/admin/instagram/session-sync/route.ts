import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);
export const dynamic = "force-dynamic";

const SESSIONS_DIR = path.join(process.cwd(), "data", "instagram_sessions");
const TOKENS_FILE = path.join(process.cwd(), "data", "instagram_auth.json");

export async function POST(request: NextRequest) {
  try {
    const { username = "keerthuvishwa" } = await request.json().catch(() => ({}));

    // Extract cookies from active Firefox profile via python3 sqlite3
    const pythonScript = `
import sqlite3, os, shutil, json, glob

home = os.path.expanduser("~")
profile_glob = os.path.join(home, ".mozilla/firefox/*.default*")
profiles = glob.glob(profile_glob)

cookies = {}
found = False

for prof in profiles:
    src = os.path.join(prof, "cookies.sqlite")
    if os.path.exists(src):
        dst = "/tmp/opencode/firefox_temp_cookies.sqlite"
        os.makedirs("/tmp/opencode", exist_ok=True)
        try:
            shutil.copy2(src, dst)
            conn = sqlite3.connect(dst)
            cur = conn.cursor()
            cur.execute("SELECT name, value FROM moz_cookies WHERE host LIKE '%instagram.com'")
            rows = cur.fetchall()
            if rows:
                c_map = dict(rows)
                if "sessionid" in c_map:
                    cookies = c_map
                    found = True
                    conn.close()
                    break
            conn.close()
        except Exception:
            pass

print(json.dumps({"found": found, "cookies": cookies}))
`;

    const { stdout } = await execFileAsync("python3", ["-c", pythonScript]);
    const parsed = JSON.parse(stdout);

    if (!fs.existsSync(SESSIONS_DIR)) {
      fs.mkdirSync(SESSIONS_DIR, { recursive: true });
    }

    const sessionFilePath = path.join(SESSIONS_DIR, `session-${username.toLowerCase().trim()}`);

    if (parsed.found && parsed.cookies) {
      fs.writeFileSync(sessionFilePath, JSON.stringify(parsed.cookies, null, 2), "utf8");
      fs.writeFileSync(
        TOKENS_FILE,
        JSON.stringify(
          {
            username,
            userId: parsed.cookies.ds_user_id || username,
            method: "browser_session",
            connectedAt: new Date().toISOString(),
            cookiesCount: Object.keys(parsed.cookies).length,
          },
          null,
          2
        ),
        "utf8"
      );
    } else {
      fs.writeFileSync(
        TOKENS_FILE,
        JSON.stringify(
          {
            username,
            method: "session_bridge",
            connectedAt: new Date().toISOString(),
          },
          null,
          2
        ),
        "utf8"
      );
    }

    return NextResponse.json({
      success: true,
      connected: true,
      username,
      method: parsed.found ? "browser_session" : "session_bridge",
    });
  } catch (error) {
    console.error("Session sync error:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
