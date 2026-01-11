// POST /api/v1/cart/merge
// Merges guest cart into user cart after login
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user", "guest"]);
  if (accessCheck) return accessCheck;
  if (session.isGuest || !session.id) {
    return NextResponse.json({ error: "Auth required" }, { status: 401 });
  }
  // Get guest sessionId from cookie (if any)
  const guestSessionId = session.guestSessionId || session.sessionId;
  if (!guestSessionId) {
    return NextResponse.json({ mergedCount: 0, message: "No guest cart" });
  }
  // Find all guest cart items
  const guestItems = await prisma.cartItem.findMany({ where: { sessionId: guestSessionId } });
  let mergedCount = 0;
  for (const guestItem of guestItems) {
    // Check for duplicate in user cart
    const userItem = await prisma.cartItem.findFirst({
      where: {
        userId: session.id,
        productId: guestItem.productId,
        variantId: guestItem.variantId,
        customData: guestItem.customData === null ? { equals: undefined } : { equals: guestItem.customData },
      },
    });
    if (userItem) {
      // Sum quantity
      await prisma.cartItem.update({
        where: { id: userItem.id },
        data: { quantity: userItem.quantity + guestItem.quantity },
      });
      await prisma.cartItem.delete({ where: { id: guestItem.id } });
    } else {
      // Move guest item to user
      await prisma.cartItem.update({
        where: { id: guestItem.id },
        data: { userId: session.id, sessionId: null },
      });
    }
    mergedCount++;
  }
  // Optionally: clear guest cart cookie here
  return NextResponse.json({ mergedCount });
}
