// PATCH /api/v1/cart/update/:itemId
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { z } from "zod";
import { checkAccess } from "@/lib/utils";

const UpdateSchema = z.object({ quantity: z.number().min(1) });

export async function PATCH(
  req: NextRequest,
  { params }: { params: { itemId: string } }
) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user", "guest"]);
  if (accessCheck) return accessCheck;
  const body = await req.json();
  const data = UpdateSchema.parse(body);

  const item = await prisma.cartItem.findUnique({
    where: { id: params.itemId },
  });
  if (!item)
    return NextResponse.json({ error: "Item not found" }, { status: 404 });

  // Ownership check
  if (session.isGuest && item.sessionId !== session.sessionId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!session.isGuest && item.userId !== session.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.cartItem.update({
    where: { id: params.itemId },
    data: { quantity: data.quantity },
  });
  return NextResponse.json({ item: updated });
}
