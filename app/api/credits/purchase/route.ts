import Stripe from "stripe";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import {
  getCreditPackageById,
  getStripePriceIdForPackage,
} from "@/lib/credit-service";

const purchaseCreditsSchema = z.object({
  packageId: z.string().trim().min(1),
});

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new NextResponse("Invalid JSON payload", { status: 400 });
    }

    const parsed = purchaseCreditsSchema.safeParse(body);
    if (!parsed.success) {
      return new NextResponse("Invalid package", { status: 400 });
    }

    // Validate packageId strictly against the server-side allowlist
    const pkg = getCreditPackageById(parsed.data.packageId);
    if (!pkg) {
      return new NextResponse("Invalid package", { status: 400 });
    }

    // Ensure user exists in our database (uses Prisma schema default credits)
    await db.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
      },
    });

    let stripeCustomer = await db.stripeCustomer.findUnique({
      where: { userId },
      select: { stripeCustomerId: true },
    });

    if (!stripeCustomer) {
      const customer = await stripe.customers.create({
        metadata: { userId },
      });

      stripeCustomer = await db.stripeCustomer.create({
        data: {
          userId,
          stripeCustomerId: customer.id,
        },
      });
    }

    const stripePriceId = getStripePriceIdForPackage(pkg.id);
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      stripePriceId
        ? [
            {
              price: stripePriceId,
              quantity: 1,
            },
          ]
        : [
            {
              quantity: 1,
              price_data: {
                currency: "usd",
                product_data: {
                  name: `${pkg.name} (${pkg.credits.toLocaleString()} Credits)`,
                  description: pkg.features.join(" • "),
                },
                unit_amount: Math.round(pkg.price * 100),
              },
            },
          ];

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      new URL(req.url).origin;

    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomer.stripeCustomerId,
      line_items: lineItems,
      mode: "payment",
      success_url: `${appUrl}/credits?success=true`,
      cancel_url: `${appUrl}/credits?canceled=true`,
      metadata: {
        type: "credit_purchase",
        userId,
        packageId: pkg.id,
        creditsAmount: String(pkg.credits),
        amountPaid: String(pkg.price),
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[CREDITS_PURCHASE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
