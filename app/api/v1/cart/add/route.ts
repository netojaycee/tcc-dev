// POST /api/v1/cart/add
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { CartAddSchema } from "@/lib/schema";
import { checkAccess } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user", "guest"]);
  if (accessCheck) return accessCheck;
  const body = await req.json();
  const data = CartAddSchema.parse(body);

  let where = {};
  if (session.isGuest) {
    if (!session.sessionId)
      return NextResponse.json({ error: "No guest session" }, { status: 400 });
    where = { sessionId: session.sessionId };
  } else {
    where = { userId: session.id };
  }

  // Check for duplicate
  const existing = await prisma.cartItem.findFirst({
    where: {
      ...where,
      productId: data.productId,
      variantId: data.variantId,
      customData: { equals: data.customData },
    },
  });

  let item;
  if (existing) {
    // Increase quantity
    item = await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + data.quantity },
    });
  } else {
    // Fetch current price from product's variants
    const product = await prisma.product.findUnique({
      where: { id: data.productId },
      select: { variants: true },
    });
    let priceAtAdd = 0;
    if (product && product.variants) {
      let variantsArr: any[] = [];
      if (typeof product.variants === "string") {
        try {
          variantsArr = JSON.parse(product.variants);
        } catch {
          variantsArr = [];
        }
      } else if (Array.isArray(product.variants)) {
        variantsArr = product.variants;
      }
      // console.log("Variants array:", variantsArr);
      const variant = variantsArr.find(
        (v: any) => String(v.variant_id) === String(data.variantId)
      );
      // console.log("Matched variant:", variant);
      if (variant && typeof variant.retail_price !== "undefined") {
        const price =
          typeof variant.retail_price === "string"
            ? parseFloat(variant.retail_price)
            : Number(variant.retail_price);
        if (!isNaN(price)) priceAtAdd = price;
        else
          console.warn(
            "retail_price is not a valid number",
            variant.retail_price
          );
      } else {
        console.warn("No retail_price found for variant", variant);
      }
    } else {
      console.warn("No variants found for product", product);
    }
    item = await prisma.cartItem.create({
      data: {
        ...where,
        productId: data.productId,
        variantId: data.variantId,
        quantity: data.quantity,
        customData: data.customData,
        priceAtAdd,
      },
    });
  }
  return NextResponse.json({ item, message: "Added" });
}
