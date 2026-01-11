// @protected access:admin
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";

// PATCH /api/v1/orders/[id]/status - Admin only
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["admin"]);
  if (accessCheck) return accessCheck;
  const { status } = await req.json();
  const order = await prisma.order.update({
    where: { id: params.id },
    data: { status },
  });
  return NextResponse.json({ order });
}
