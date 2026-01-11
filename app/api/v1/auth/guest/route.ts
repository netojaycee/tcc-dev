import { NextRequest, NextResponse } from "next/server";
import cuid from "cuid";
import { deleteCookie, encryptToken, setCookie } from "@/lib/utils";

// POST /api/v1/auth/guest
export async function POST(req: NextRequest) {
  // Generate a unique sessionId for the guest
  const sessionId = cuid();
  // Create a session payload (no user, just sessionId and isGuest)
  const sessionPayload = {
    sessionId,
    isGuest: true,
    createdAt: new Date().toISOString(),
  };
  // Encrypt the session
  const token = await encryptToken(sessionPayload, "7d");
  // Use guest cookie name from env
  const guestCookie = setCookie(
    process.env.NEXT_PUBLIC_GUEST_COOKIE_NAME!,
    token,
    {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60, // 7 days
    }
  );
  // Clear user cookie if present
  const userCookieName = process.env.NEXT_PUBLIC_COOKIE_NAME!;
  const userCookieClear = deleteCookie(userCookieName);
  return new NextResponse(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "Set-Cookie": [guestCookie, userCookieClear].join(", "),
      "Content-Type": "application/json",
    },
  });
}
