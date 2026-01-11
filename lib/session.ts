import { cookies } from "next/headers";
import { decryptToken } from "@/lib/utils";


const userCookieName = process.env.NEXT_PUBLIC_COOKIE_NAME!;
const guestCookieName = process.env.NEXT_PUBLIC_GUEST_COOKIE_NAME!;

// Returns user object if authenticated, guest object if guest, or null if neither
export async function getAppSession(): Promise<any | null> {
  const cookieStore = await cookies();
  const userToken = cookieStore.get(userCookieName)?.value;
  const guestToken = cookieStore.get(guestCookieName)?.value;

  if (userToken) {
    try {
      const user = await decryptToken<any>(userToken);
      if (user) return { ...user, isGuest: false };
    } catch {}
  }
  if (guestToken) {
    try {
      const guest = await decryptToken<any>(guestToken);
      if (guest) return { ...guest, isGuest: true };
    } catch {}
  }
  return null;
}
