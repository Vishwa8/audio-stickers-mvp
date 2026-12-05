import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const TOKENS_FILE = path.join(process.cwd(), "data", "instagram_auth.json");

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error_description") || searchParams.get("error");

  if (error) {
    return new Response(
      `<html><body><script>window.opener && window.opener.postMessage({ type: 'INSTAGRAM_AUTH_ERROR', error: '${error}' }, '*'); window.close();</script><p>Auth error: ${error}</p></body></html>`,
      { headers: { "Content-Type": "text/html" } }
    );
  }

  if (code) {
    try {
      const authData = {
        code,
        connectedAt: new Date().toISOString(),
        method: "oauth",
      };
      fs.writeFileSync(TOKENS_FILE, JSON.stringify(authData, null, 2), "utf8");

      return new Response(
        `<html><body><script>window.opener && window.opener.postMessage({ type: 'INSTAGRAM_AUTH_SUCCESS', code: '${code}' }, '*'); window.close();</script><p>Instagram Connected! You can close this window.</p></body></html>`,
        { headers: { "Content-Type": "text/html" } }
      );
    } catch (e) {
      // error saving
    }
  }

  return new Response(
    `<html><body><script>window.opener && window.opener.postMessage({ type: 'INSTAGRAM_AUTH_SUCCESS' }, '*'); window.close();</script><p>Connected! Closing...</p></body></html>`,
    { headers: { "Content-Type": "text/html" } }
  );
}
