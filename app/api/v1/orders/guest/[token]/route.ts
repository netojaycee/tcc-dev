import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET /api/v1/orders/guest/[token] - Guest order tracking
export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  // Assume token is a guest order lookup token (e.g., sent by email)
  const order = await prisma.order.findFirst({ where: { guestEmail: params.token } });
  if (!order) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ order });
}
