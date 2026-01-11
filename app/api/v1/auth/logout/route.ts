import { NextRequest, NextResponse } from "next/server";
import { deleteCookie } from "@/lib/utils";

// POST /api/v1/auth/logout
export async function POST(req: NextRequest) {
  console.log("Processing logout request", req.url);
  // Get cookie names from env
  const userCookie = process.env.NEXT_PUBLIC_COOKIE_NAME!;
  const guestCookie = process.env.NEXT_PUBLIC_GUEST_COOKIE_NAME!;

  // Always clear both cookies for safety
  const userClear = deleteCookie(userCookie);
  const guestClear = deleteCookie(guestCookie);

  const response = new NextResponse(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
  response.headers.append("Set-Cookie", userClear);
  response.headers.append("Set-Cookie", guestClear);
  return response;
}
