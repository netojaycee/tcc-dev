import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";

// GET /api/v1/orders/[id] - Get single order (auth required)
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user"]);
  if (accessCheck) return accessCheck;
  const order = await prisma.order.findUnique({ where: { id: params.id } });
  if (!order || order.userId !== session.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ order });
}
