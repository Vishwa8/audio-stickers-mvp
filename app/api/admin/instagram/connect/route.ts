import { NextRequest, NextResponse } from "next/server";
import { loginInstagram, getSavedUsernames } from "@/lib/instagram-service";

export async function GET() {
  const accounts = getSavedUsernames();
  return NextResponse.json({ accounts });
}

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    if (!username) {
      return NextResponse.json({ error: "Username is required" }, { status: 400 });
    }

    const res = await loginInstagram(username.trim(), password);
    return NextResponse.json(res);
  } catch (error) {
    console.error("Instagram connect error:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Instagram authentication failed" },
      { status: 401 }
    );
  }
}
