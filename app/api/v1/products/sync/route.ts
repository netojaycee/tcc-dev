// @protected access:admin
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";

export async function GET(req: NextRequest) {
  console.log("GET /api/v1/products/sync called", req.url);
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["admin"]);
  if (accessCheck) return accessCheck;

  const PRINTFUL_API_KEY = process.env.PRINTFUL_API_KEY;
  if (!PRINTFUL_API_KEY) {
    return NextResponse.json(
      { error: "Missing Printful API key" },
      { status: 500 }
    );
  }

  try {
    // Fetch all products from Printful
    const { data } = await axios.get(
      `${process.env.PRINTFUL_API_BASE_URL}/store/products`,
      {
        headers: { Authorization: `Bearer ${PRINTFUL_API_KEY}` },
      }
    );
    const products = data.result;
    console.log("Fetched products from Printful:", products.length);

    let upserted = 0;
    for (const p of products) {
      // Fetch product details for variants, images, etc.
      const { data: detail } = await axios.get(
        `${process.env.PRINTFUL_API_BASE_URL}/store/products/${p.id}`,
        { headers: { Authorization: `Bearer ${PRINTFUL_API_KEY}` } }
      );
      const d = detail.result;
      // Save the product detail response to a file
      // await import("fs/promises").then((fs) =>
      //   fs.writeFile(
      //     `./printful-product-${p.id}.json`,
      //     JSON.stringify(d, null, 2)
      //   )
      // );
      // console.log("Processing product:", JSON.stringify(d, null, 2));
      const productData = d.sync_product || d;
      console.log(`Upserting product ${productData.name} (ID: ${p.id})`);

      await prisma.product.upsert({
        where: { printfulId: String(p.id) },
        update: {
          printfulId: String(p.id),
          externalId: productData.external_id ?? null,
          name: productData.name ?? "Unknown Product",
          description: productData.description ?? null,
          basePrice:
            productData.variants &&
            productData.variants > 0 &&
            d.sync_variants?.[0]?.retail_price
              ? Number(d.sync_variants[0].retail_price)
              : 0,
          variants: d.sync_variants ?? [],
          mainImage: productData.thumbnail_url ?? null,
          thumbnailUrl: productData.thumbnail_url ?? null,
          gallery: [],
          type: productData.type ?? null,
          brand: productData.brand ?? null,
          isIgnored: productData.is_ignored ?? null,
          syncedCount: productData.synced ?? null,
          variantCount: productData.variants ?? null,
          active: true,
        },
        create: {
          printfulId: String(p.id),
          externalId: productData.external_id ?? null,
          name: productData.name ?? "Unknown Product",
          description: productData.description ?? null,
          basePrice:
            productData.variants &&
            productData.variants > 0 &&
            d.sync_variants?.[0]?.retail_price
              ? Number(d.sync_variants[0].retail_price)
              : 0,
          variants: d.sync_variants ?? [],
          mainImage: productData.thumbnail_url ?? null,
          thumbnailUrl: productData.thumbnail_url ?? null,
          gallery: [],
          type: productData.type ?? null,
          brand: productData.brand ?? null,
          isIgnored: productData.is_ignored ?? null,
          syncedCount: productData.synced ?? null,
          variantCount: productData.variants ?? null,
          active: true,
        },
      });
      upserted++;
    }
    return NextResponse.json({
      message: `Synced ${upserted} products from Printful.`,
    });
  } catch (error) {
    const errorMessage =
      typeof error === "object" && error !== null && "message" in error
        ? (error as { message?: string }).message
        : undefined;
    return NextResponse.json(
      { error: errorMessage || "Sync failed" },
      { status: 500 }
    );
  }
}
