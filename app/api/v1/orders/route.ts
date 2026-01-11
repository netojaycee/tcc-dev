import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";

// GET /api/v1/orders - List user's orders (auth required)
export async function GET(req: NextRequest) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user"]);
  if (accessCheck) return accessCheck;
  const orders = await prisma.order.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ orders });
}
