import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const TOKENS_FILE = path.join(process.cwd(), "data", "instagram_auth.json");

function getStoredAuth() {
  if (fs.existsSync(TOKENS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(TOKENS_FILE, "utf8"));
    } catch (e) {
      return null;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  // Check auth status
  if (action === "status") {
    const auth = getStoredAuth();
    return NextResponse.json({
      connected: Boolean(auth && (auth.accessToken || auth.sessionId)),
      username: auth?.username || null,
      method: auth?.method || null,
    });
  }

  // Generate OAuth URL or direct login popup
  const clientId = process.env.INSTAGRAM_CLIENT_ID || "1214023603417387";
  const redirectUri = `${new URL(request.url).origin}/api/admin/instagram/oauth/callback`;

  // Standard Instagram Basic Display / Graph API auth endpoint
  const authUrl = `https://api.instagram.com/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&scope=user_profile,user_media&response_type=code`;

  return NextResponse.json({
    authUrl,
    fallbackUrl: "https://www.instagram.com/accounts/login/",
  });
}
