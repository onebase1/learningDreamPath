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

      if (
        existing?.stripeSubscriptionId &&
        !existing.stripeSubscriptionId.startsWith("pass:")
      ) {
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

    const termsUrl = `${baseUrl}/legal/terms`;
    const refundUrl = `${baseUrl}/legal/refund`;

    // One-time Exam Pass checkout (90-day PASS_3M or 180-day PASS_6M)
    // Uses Stripe Checkout Sessions (mode: "payment") so Adaptive Pricing works natively.
    // Includes UK Consumer Contracts Regulations 2013 immediate-access consent & 14-day waiver notice.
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
                  tax_behavior: "inclusive",
                  product_data: {
                    name: `DreamPath ${plan.name}`,
                    description: `${durationDays} days unlimited access to DreamPath OET courses (no auto-renewal)`,
                    tax_code: "txcd_10000000",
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
        consent_collection: {
          terms_of_service: "required",
        },
        custom_text: {
          terms_of_service_acceptance: {
            message: `I agree to the [Terms of Service](${termsUrl}) and [Refund Policy](${refundUrl}), request immediate digital access to DreamPath Learning, and acknowledge that I lose my 14-day statutory right to cancel once digital access begins.`,
          },
          submit: {
            message: `One-time payment for ${durationDays} days of immediate digital access (no auto-renewal).`,
          },
        },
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

    // Recurring Monthly Flex subscription checkout (mode: "subscription" — supports Adaptive Pricing)
    // If the user already holds an active non-recurring Exam Pass, defer billing via trial_end
    // until their existing pass expires so they are never double-charged.
    const currentAccess = await getUserAccess(userId);
    const now = new Date();
    const minTrialEndMs = now.getTime() + 48 * 60 * 60 * 1000; // Stripe requires trial_end >= 48h in future
    const deferredTrialEnd =
      currentAccess.hasPaidAccess &&
      !currentAccess.isRecurring &&
      currentAccess.currentPeriodEnd &&
      currentAccess.currentPeriodEnd.getTime() > minTrialEndMs
        ? Math.floor(currentAccess.currentPeriodEnd.getTime() / 1000)
        : undefined;

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      plan.stripePriceId
        ? [{ price: plan.stripePriceId, quantity: 1 }]
        : [
            {
              quantity: 1,
              price_data: {
                currency: "gbp",
                tax_behavior: "inclusive",
                recurring: { interval: "month" },
                product_data: {
                  name: `DreamPath ${plan.name}`,
                  description:
                    "Unlimited access to all DreamPath OET practice courses. Cancel anytime.",
                  tax_code: "txcd_10000000",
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
      consent_collection: {
        terms_of_service: "required",
      },
      custom_text: {
        terms_of_service_acceptance: {
          message: `I agree to the [Terms of Service](${termsUrl}) and [Refund Policy](${refundUrl}) and request immediate digital access to DreamPath Learning (cancel anytime).`,
        },
      },
      metadata: {
        userId,
        planId: typedPlanId,
      },
      subscription_data: {
        ...(deferredTrialEnd ? { trial_end: deferredTrialEnd } : {}),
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
