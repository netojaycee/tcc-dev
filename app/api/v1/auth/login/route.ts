import { loginSchema } from "@/lib/schema";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { deleteCookie, encryptToken, setCookie } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401,
      });
    }

    // Ensure user.password is not null
    if (!user.password) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401,
      });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), {
        status: 401,
      });
    }

    // Omit password from user object before tokenizing
    const { password: _pw, ...userWithoutPassword } = user;
    const token = await encryptToken(userWithoutPassword, "7d");
    const userCookie = setCookie(process.env.NEXT_PUBLIC_COOKIE_NAME!, token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });
    // Clear guest cookie if present
    const guestCookieName = process.env.NEXT_PUBLIC_GUEST_COOKIE_NAME!;
    const guestCookieClear = deleteCookie(guestCookieName);
    // Login successful
    return new Response(JSON.stringify({ message: "Login successful" }), {
      status: 200,
      headers: {
        "Set-Cookie": [userCookie, guestCookieClear].join(", "),
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error processing login:", error);
    return new Response(JSON.stringify({ error: "Failed to login" }), {
      status: 500,
    });
  }
}
