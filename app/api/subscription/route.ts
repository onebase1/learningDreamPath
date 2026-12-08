// File: app/api/subscription/route.ts
import Stripe from "stripe";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { PLANS, type PlanId } from "@/config/subscription";
import { getUserAccess } from "@/lib/access";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await getUserAccess(userId);
    return NextResponse.json({
      ...access,
      currentPeriodEnd: access.currentPeriodEnd?.toISOString() ?? null,
    });
  } catch (error) {
    console.error("Subscription GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscription status" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: { planId?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const { planId } = body;
    if (
      typeof planId !== "string" ||
      !Object.prototype.hasOwnProperty.call(PLANS, planId)
    ) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    const typedPlanId = planId as PlanId;
    const plan = PLANS[typedPlanId];

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.BASE_URL ||
      new URL(req.url).origin;

    // For FREE plan: cancel active recurring Stripe subscription at period end if one exists
    if (plan.mode === "free") {
      const existing = await db.subscription.findUnique({
        where: { userId },
      });

      if (existing?.stripeSubscriptionId) {
        try {
          const updatedSubscription = await stripe.subscriptions.update(
            existing.stripeSubscriptionId,
            { cancel_at_period_end: true }
          );

          const periodEnd = new Date(
            updatedSubscription.current_period_end * 1000
          );

          await db.subscription.update({
            where: { userId },
            data: {
              status: updatedSubscription.status,
              cancelAtPeriodEnd: true,
              currentPeriodStart: new Date(
                updatedSubscription.current_period_start * 1000
              ),
              currentPeriodEnd: periodEnd,
            },
          });

          return NextResponse.json({
            url: `${baseUrl}/`,
            cancelAtPeriodEnd: true,
            currentPeriodEnd: periodEnd.toISOString(),
          });
        } catch (stripeError) {
          const isAlreadyCanceled =
            stripeError instanceof Stripe.errors.StripeInvalidRequestError &&
            (stripeError.code === "resource_missing" ||
              /canceled/i.test(stripeError.message));

          if (!isAlreadyCanceled) {
            throw stripeError;
          }
        }
      }

      await db.subscription.upsert({
        where: { userId },
        update: {
          planId: "FREE",
          status: "active",
          stripeSubscriptionId: null,
          cancelAtPeriodEnd: false,
          currentPeriodStart: new Date(),
          currentPeriodEnd: null,
        },
        create: {
          userId,
          planId: "FREE",
          status: "active",
          stripeSubscriptionId: null,
          currentPeriodStart: new Date(),
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
        },
      });

      return NextResponse.json({ url: `${baseUrl}/` });
    }

    // Reuse or create Stripe customer so the Billing Portal & invoices work cleanly
    let stripeCustomer = await db.stripeCustomer.findUnique({
      where: { userId },
      select: { stripeCustomerId: true },
    });

    if (!stripeCustomer) {
      const user = await currentUser();
      const email = user?.emailAddresses?.[0]?.emailAddress;

      const customer = await stripe.customers.create({
        ...(email ? { email } : {}),
        metadata: { userId },
      });

      stripeCustomer = await db.stripeCustomer.upsert({
        where: { userId },
        update: { stripeCustomerId: customer.id },
        create: {
          userId,
          stripeCustomerId: customer.id,
        },
        select: { stripeCustomerId: true },
      });
    }

    // One-time Exam Pass checkout (90-day PASS_3M or 180-day PASS_6M)
    if (plan.mode === "payment") {
      const durationDays = plan.durationDays ?? 90;
      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
        plan.stripePriceId
          ? [{ price: plan.stripePriceId, quantity: 1 }]
          : [
              {
                quantity: 1,
                price_data: {
                  currency: "gbp",
                  product_data: {
                    name: `DreamPath ${plan.name}`,
                    description: `${durationDays} days unlimited access to DreamPath OET courses (no auto-renewal)`,
                  },
                  unit_amount: Math.round(plan.price * 100),
                },
              },
            ];

      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomer.stripeCustomerId,
        payment_method_types: ["card"],
        mode: "payment",
        line_items: lineItems,
        metadata: {
          type: "exam_pass",
          userId,
          planId: typedPlanId,
          durationDays: String(durationDays),
        },
        success_url: `${baseUrl}/?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/subscription`,
      });

      return NextResponse.json({ url: session.url });
    }

    // Recurring Monthly Flex subscription checkout
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      plan.stripePriceId
        ? [{ price: plan.stripePriceId, quantity: 1 }]
        : [
            {
              quantity: 1,
              price_data: {
                currency: "gbp",
                recurring: { interval: "month" },
                product_data: {
                  name: `DreamPath ${plan.name}`,
                  description:
                    "Unlimited access to all DreamPath OET practice courses. Cancel anytime.",
                },
                unit_amount: Math.round(plan.price * 100),
              },
            },
          ];

    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomer.stripeCustomerId,
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: lineItems,
      metadata: {
        userId,
        planId: typedPlanId,
      },
      subscription_data: {
        metadata: {
          userId,
          planId: typedPlanId,
        },
      },
      success_url: `${baseUrl}/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/subscription`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Subscription API error:", error);
    return NextResponse.json(
      { error: "Failed to process subscription request" },
      { status: 500 }
    );
  }
}
