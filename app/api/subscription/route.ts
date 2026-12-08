// File: app/api/subscription/route.ts
import Stripe from "stripe";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { PLANS, type PlanId } from "@/config/subscription";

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

    // For free plan: cancel active Stripe subscription at period end if one exists
    if (plan.price === 0) {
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
            url: `${baseUrl}/dashboard`,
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

      return NextResponse.json({ url: `${baseUrl}/dashboard` });
    }

    // Verify Stripe price ID environment variable is configured
    if (!plan.stripePriceId) {
      return NextResponse.json(
        {
          error:
            "Subscription billing for this plan is not yet configured. Please contact support.",
        },
        { status: 503 }
      );
    }

    // Reuse or create Stripe customer so the Billing Portal works for subscribers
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

    // For paid plans: create a Stripe Checkout session with subscription metadata
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomer.stripeCustomerId,
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [
        {
          price: plan.stripePriceId,
          quantity: 1,
        },
      ],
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
      success_url: `${baseUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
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
