// DELETE /api/v1/cart/clear
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";
export async function DELETE(req: NextRequest) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user", "guest"]);
  if (accessCheck) return accessCheck;
  let where = {};
  if (session.isGuest) {
    if (!session.sessionId) return NextResponse.json({ error: "No guest session" }, { status: 400 });
    where = { sessionId: session.sessionId };
  } else {
    where = { userId: session.id };
  }
  await prisma.cartItem.deleteMany({ where });
  return NextResponse.json({ message: "Cart cleared" });
}
