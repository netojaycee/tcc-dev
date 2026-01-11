import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { encryptToken, setCookie, deleteCookie } from "@/lib/utils";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const REDIRECT_URI = process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI!;

// GET /api/v1/auth/google/callback?code=...
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.redirect("/");
  }
  // Exchange code for tokens
  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    return NextResponse.redirect("/");
  }
  // Get user info
  const userRes = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await userRes.json();
  if (!profile.email) {
    return NextResponse.redirect("/");
  }
  // Find or create user in DB
  let user = await prisma.user.findUnique({ where: { email: profile.email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email: profile.email,
        firstName: profile.given_name || "Google",
        lastName: profile.family_name || "User",
        password: null,
        // role: "user",
      },
    });
  }
  // Clear guest cookie if present
  const guestCookieName = process.env.NEXT_PUBLIC_GUEST_COOKIE_NAME!;
  const guestCookieClear = deleteCookie(guestCookieName);
  // Generate your own JWT and set cookie
  const { password: _pw, ...userWithoutPassword } = user;
  const token = await encryptToken(userWithoutPassword, "7d");
  const userCookie = setCookie(process.env.NEXT_PUBLIC_COOKIE_NAME!, token, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60,
  });
  // Redirect to homepage with cookies set
  return new NextResponse(null, {
    status: 302,
    headers: {
      "Location": "/",
      "Set-Cookie": [userCookie, guestCookieClear].join(", "),
    },
  });
}
