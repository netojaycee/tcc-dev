import { NextResponse } from "next/server";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { EncryptJWT, jwtDecrypt, type JWTPayload } from "jose";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- JWE Secret Key Logic (hex to Uint8Array) ---
function hexToUint8Array(hexString: string): Uint8Array {
  if (hexString.length % 2 !== 0) {
    throw new Error("Invalid hex string");
  }
  const cleanedHexString = hexString.replace(/"/g, "");
  const bytes = new Uint8Array(cleanedHexString.length / 2);
  for (let i = 0; i < cleanedHexString.length; i += 2) {
    bytes[i / 2] = parseInt(cleanedHexString.substring(i, i + 2), 16);
  }
  return bytes;
}

const secretKey = hexToUint8Array(process.env.COOKIE_SECRET!);

/**
 * Creates a JWE encrypted token for the given payload.
 * @param payload The payload to encrypt (user, guest, etc.)
 * @param expiresIn Expiry time (e.g., '1h', '7d'). Default: '1h'.
 */
export async function encryptToken(
  payload: JWTPayload,
  expiresIn = "1h"
): Promise<string> {
  return await new EncryptJWT(payload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .encrypt(secretKey);
}

/**
 * Decrypts a JWE encrypted token and returns the payload.
 * @param token The encrypted token string.
 */
export async function decryptToken<T = JWTPayload>(token: string): Promise<T> {
  const { payload } = await jwtDecrypt(token, secretKey, {
    clockTolerance: "15s",
  });
  return payload as T;
}

export function setCookie(
  name: string,
  value: string,
  options: {
    path?: string;
    maxAge?: number;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "lax" | "strict" | "none";
    domain?: string;
  } = {}
) {
  // Default options for Next.js: secure in production, lax samesite, path /
  const isProd = process.env.NODE_ENV === "production";
  const envDomain = process.env.COOKIE_DOMAIN; // Set this in your env, e.g., .domain.com
  const defaultOptions = {
    path: "/",
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "lax" : "strict",
    domain: envDomain || undefined,
    ...options,
  };

  let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

  if (defaultOptions.maxAge !== undefined) {
    cookie += `; Max-Age=${defaultOptions.maxAge}`;
  }
  if (defaultOptions.path) {
    cookie += `; Path=${defaultOptions.path}`;
  }
  if (defaultOptions.domain) {
    cookie += `; Domain=${defaultOptions.domain}`;
  }
  if (defaultOptions.httpOnly) {
    cookie += `; HttpOnly`;
  }
  if (defaultOptions.secure) {
    cookie += `; Secure`;
  }
  if (defaultOptions.sameSite) {
    cookie += `; SameSite=${
      defaultOptions.sameSite.charAt(0).toUpperCase() +
      defaultOptions.sameSite.slice(1)
    }`;
  }

  return cookie;
}

export function deleteCookie(
  name: string,
  options: { path?: string; domain?: string } = {}
) {
  // Use same defaults as setCookie for path and domain
  const envDomain = process.env.COOKIE_DOMAIN;
  const defaultOptions = {
    path: "/",
    domain: envDomain || undefined,
    ...options,
  };
  let cookie = `${encodeURIComponent(name)}=; Max-Age=0`;
  if (defaultOptions.path) {
    cookie += `; Path=${defaultOptions.path}`;
  }
  if (defaultOptions.domain) {
    cookie += `; Domain=${defaultOptions.domain}`;
  }
  return cookie;
}

/**
 * Checks if the session matches any allowed roles ("admin", "user", "guest").
 * Returns NextResponse if not allowed, otherwise null.
 */
export function checkAccess(session: any, allowedRoles: string[] = []) {
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  for (const role of allowedRoles) {
    if (role === "admin" && session.role === "admin" && !session.isGuest)
      return null;
    if (role === "user" && !session.isGuest) return null;
    if (role === "guest" && session.isGuest) return null;
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
