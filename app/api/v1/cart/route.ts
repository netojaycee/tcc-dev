// GET /api/v1/cart
// Returns cart items for user or guest
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user", "guest"]);
  if (accessCheck) return accessCheck;
  let items = [];
  let total = 0;
  if (session.isGuest) {
    if (!session.sessionId) {
      return NextResponse.json({ items: [], total: 0 });
    }
    items = await prisma.cartItem.findMany({
      where: { sessionId: session.sessionId },
    });
  } else {
    items = await prisma.cartItem.findMany({
      where: { userId: session.id },
    });
  }
  total = items.reduce(
    (sum: any, item: any) => sum + item.priceAtAdd * item.quantity,
    0
  );
  return NextResponse.json({ items, total });
}
