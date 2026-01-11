import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import prisma from "@/lib/prisma";

// Stripe recommends using the raw body for webhook signature verification
export const config = {
  api: {
    bodyParser: false,
  },
};

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  if (!STRIPE_WEBHOOK_SECRET || !sig) {
    return NextResponse.json({ error: "Missing Stripe webhook secret or signature" }, { status: 400 });
  }

  let event;
  try {
    // Next.js API routes: req.body is a ReadableStream
    const buf = Buffer.from(await req.arrayBuffer());
    event = stripe.webhooks.constructEvent(buf, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  switch (event.type) {
    case "payment_intent.succeeded": {
      const paymentIntent = event.data.object;
      // Update order in DB by stripeId
      if (paymentIntent.id) {
        await prisma.order.updateMany({
          where: { stripeId: paymentIntent.id },
          data: { status: "paid" },
        });
      }
      break;
    }
    case "payment_intent.payment_failed": {
      // Optionally handle failed payments
      break;
    }
    // ...handle other event types
    default:
      // Unexpected event type
      break;
  }

  return NextResponse.json({ received: true });
}
