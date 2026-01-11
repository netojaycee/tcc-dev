import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";
import { createPaymentIntent } from "@/lib/stripe";
import axios from "axios";
import { sendOrderConfirmation } from "@/lib/resend";

// POST /api/v1/orders/create - Create order from cart
export async function POST(req: NextRequest) {
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["user", "guest"]);
  if (accessCheck) return accessCheck;

  const body = await req.json();
  const { address, email } = body;
  // 1. Get cart items
  let cartItems = [];
  if (session.isGuest) {
    if (!session.sessionId)
      return NextResponse.json({ error: "No guest session" }, { status: 400 });
    cartItems = await prisma.cartItem.findMany({
      where: { sessionId: session.sessionId },
    });
  } else {
    cartItems = await prisma.cartItem.findMany({
      where: { userId: session.id },
    });
  }
  if (!cartItems.length)
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

  // 2. Calculate total (DB prices, Printful shipping)
  let subtotal = 0;
  for (const item of cartItems) {
    subtotal += item.priceAtAdd * item.quantity;
  }
  // Fetch shipping from Printful (pseudo, you may want to expand this)
  let shipping = 10; // fallback
  try {
    const PRINTFUL_API_KEY = process.env.PRINTFUL_API_KEY;
    const { data } = await axios.post(
      `${process.env.PRINTFUL_API_BASE_URL}/shipping/rates`,
      {
        recipient: address,
        items: cartItems.map((i) => ({
          variant_id: i.variantId,
          quantity: i.quantity,
        })),
      },
      { headers: { Authorization: `Bearer ${PRINTFUL_API_KEY}` } }
    );
    shipping = data.result?.[0]?.rate || shipping;
  } catch {
    // fallback to default shipping
  }
  const total = subtotal + shipping;

  // 3. Create Stripe PaymentIntent
  const paymentIntent = await createPaymentIntent({
    amount: total,
    currency: "usd",
    metadata: {
      userId: session.id || "guest",
      email: email || session.email || "",
    },
  });

  // 4. (Pseudo) On payment success, create Printful order
  // In real flow, you should confirm payment on the client, then call Printful
  let printfulOrderId = null;
  try {
    const PRINTFUL_API_KEY = process.env.PRINTFUL_API_KEY;
    const { data } = await axios.post(
      `${process.env.PRINTFUL_API_BASE_URL}/orders`,
      {
        recipient: address,
        items: cartItems.map((i) => ({
          variant_id: i.variantId,
          quantity: i.quantity,
          files: [], // add print files if needed
        })),
        external_id: paymentIntent.id,
      },
      { headers: { Authorization: `Bearer ${PRINTFUL_API_KEY}` } }
    );
    printfulOrderId = data.result?.id || null;
  } catch {
    // handle Printful error
  }

  // 5. Save Order in DB
  const order = await prisma.order.create({
    data: {
      userId: session.id || null,
      guestEmail: session.isGuest ? email : null,
      printfulOrderId,
      stripeId: paymentIntent.id,
      status: "pending",
      total,
      shippingAddress: address,
      items: cartItems.map(({ id, ...rest }) => rest),
    },
  });

  // 6. Clear ordered cart items
  if (session.isGuest) {
    await prisma.cartItem.deleteMany({
      where: { sessionId: session.sessionId },
    });
  } else {
    await prisma.cartItem.deleteMany({ where: { userId: session.id } });
  }

  // 7. Send confirmation email (pseudo, use React Email for html)
  try {
    await sendOrderConfirmation({
      to: email || session.email,
      subject: "Order Confirmation",
      html: `<h1>Thank you for your order!</h1><p>Order ID: ${order.id}</p>`,
    });
  } catch {
    // log email error
  }

  return NextResponse.json({
    order,
    paymentIntentClientSecret: paymentIntent.client_secret,
  });
}
