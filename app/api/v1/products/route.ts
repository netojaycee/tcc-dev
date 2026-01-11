import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET /api/v1/products?type=&brand=&active=
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || undefined;
  const brand = searchParams.get("brand") || undefined;
  const active = searchParams.get("active");

  const where: any = {};
  if (type) where.type = type;
  if (brand) where.brand = brand;
  if (active === "true") where.active = true;
  else if (active === "false") where.active = false;
  const products = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      printfulId: true,
      name: true,
      mainImage: true,
      basePrice: true,
      type: true,
      brand: true,
      active: true,
    },
  });
  return NextResponse.json({ products });
}
