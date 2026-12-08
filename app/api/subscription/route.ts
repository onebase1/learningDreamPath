// File: app/api/subscription/route.ts
import Stripe from "stripe";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { PLANS, type PlanId } from "@/config/subscription";
import { getUserAccess } from "@/lib/access";
import {
  evaluatePlanSelection,
  formatBillingDate,
} from "@/lib/billing-rules";

export const DIGITAL_CONSENT_VERSION = "2026-12-08-v1";
export const DIGITAL_CONSENT_WORDING =
  "I agree to the Terms of Service and Refund Policy, request immediate digital access to DreamPath Learning, and acknowledge that I lose my 14-day statutory right to cancel once digital access begins.";

function getSubscriptionPeriodBounds(subscription: Stripe.Subscription): {
  periodStart: Date;
  periodEnd: Date | null;
} {
  const firstItem = subscription.items?.data?.[0] as
    | { current_period_start?: number; current_period_end?: number }
    | undefined;
  const legacySub = subscription as unknown as {
    current_period_start?: number;
    current_period_end?: number;
  };

  const startSec = firstItem?.current_period_start ?? legacySub.current_period_start;
  const endSec = firstItem?.current_period_end ?? legacySub.current_period_end;

  return {
    periodStart: startSec ? new Date(startSec * 1000) : new Date(),
    periodEnd: endSec ? new Date(endSec * 1000) : null,
  };
}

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

    let body: {
      planId?: unknown;
      digitalConsentAccepted?: unknown;
      consentVersion?: unknown;
    };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const { planId, digitalConsentAccepted, consentVersion } = body;
    if (
      typeof planId !== "string" ||
      !Object.prototype.hasOwnProperty.call(PLANS, planId)
    ) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    const typedPlanId = planId as PlanId;
    const plan = PLANS[typedPlanId];

    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.BASE_URL ||
      new URL(req.url).origin
    ).trim().replace(/\/+$/, "");

    // Resolve current access and enforce canonical plan overlap rules server-side
    const currentAccess = await getUserAccess(userId);
    const transition = evaluatePlanSelection(currentAccess, typedPlanId);

    if (!transition.allowed) {
      return NextResponse.json(
        {
          error:
            transition.message ||
            "This plan change is not available with your current plan.",
          code: transition.action,
        },
        { status: transition.httpStatus ?? 409 }
      );
    }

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

          const { periodStart, periodEnd } =
            getSubscriptionPeriodBounds(updatedSubscription);

          await db.subscription.update({
            where: { userId },
            data: {
              status: updatedSubscription.status,
              cancelAtPeriodEnd: true,
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
            },
          });

          return NextResponse.json({
            url: `${baseUrl}/`,
            cancelAtPeriodEnd: true,
            currentPeriodEnd: periodEnd?.toISOString() ?? null,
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

    // Require explicit UK CCR 2013 immediate digital access & 14-day waiver consent before Checkout
    if (digitalConsentAccepted !== true) {
      return NextResponse.json(
        {
          error:
            "Please tick the digital access & cancellation consent box before continuing to checkout.",
        },
        { status: 400 }
      );
    }

    const recordedConsentVersion =
      typeof consentVersion === "string" && consentVersion.trim().length > 0
        ? consentVersion.trim().slice(0, 64)
        : DIGITAL_CONSENT_VERSION;
    const consentedAt = new Date().toISOString();

    // Persist durable consent audit record tied to userId
    await db.analytics.create({
      data: {
        userId,
        eventType: "digital_access_consent",
        metadata: {
          planId: typedPlanId,
          consentVersion: recordedConsentVersion,
          consentedAt,
          wording: DIGITAL_CONSENT_WORDING,
        },
      },
    });

    // Reuse or create Stripe customer so the Billing Portal & invoices work cleanly.
    // Also verify the stored customer still exists in the active Stripe account
    // (handles sandbox <-> live account switches cleanly).
    let stripeCustomer = await db.stripeCustomer.findUnique({
      where: { userId },
      select: { stripeCustomerId: true },
    });

    if (stripeCustomer) {
      try {
        const retrieved = await stripe.customers.retrieve(
          stripeCustomer.stripeCustomerId
        );
        if ("deleted" in retrieved && retrieved.deleted) {
          stripeCustomer = null;
        }
      } catch (err) {
        if (
          err instanceof Stripe.errors.StripeInvalidRequestError &&
          err.code === "resource_missing"
        ) {
          stripeCustomer = null;
        } else {
          throw err;
        }
      }
    }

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
    // Stripe requires Terms URL configured in Dashboard Public Details before consent_collection.terms_of_service works.
    // Disabled by default in Sandbox (where Public Details are locked); set STRIPE_REQUIRE_TOS_CONSENT="true" in Live.
    const requireStripeTosConsent =
      process.env.STRIPE_REQUIRE_TOS_CONSENT?.trim() === "true";

    // One-time Exam Pass checkout (90-day PASS_3M or 180-day PASS_6M)
    if (plan.mode === "payment") {
      const durationDays = plan.durationDays ?? 90;
      const formattedCurrentEnd = formatBillingDate(currentAccess.currentPeriodEnd);
      const formattedProjectedEnd = formatBillingDate(transition.projectedEnd);

      const passSubmitMessage =
        transition.action === "extend_pass" && formattedCurrentEnd && formattedProjectedEnd
          ? `Adds ${durationDays} days onto your current pass (extending access from ${formattedCurrentEnd} to ${formattedProjectedEnd}, no auto-renewal). By paying, you confirm immediate digital access and waive the 14-day statutory cancellation period.`
          : transition.action === "switch_to_pass" && formattedCurrentEnd && formattedProjectedEnd
          ? `Your Monthly Flex renewal will be stopped on ${formattedCurrentEnd} and your ${durationDays}-day Exam Pass will run from ${formattedCurrentEnd} to ${formattedProjectedEnd} (no auto-renewal). By paying, you confirm immediate digital access and waive the 14-day statutory cancellation period.`
          : `One-time payment for ${durationDays} days of immediate digital access (no auto-renewal). By paying, you confirm immediate digital access begins straight away and waive the 14-day statutory cancellation period.`;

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
        mode: "payment",
        line_items: lineItems,
        ...(requireStripeTosConsent
          ? { consent_collection: { terms_of_service: "required" } }
          : {}),
        custom_text: {
          ...(requireStripeTosConsent
            ? {
                terms_of_service_acceptance: {
                  message: `I agree to the [Terms of Service](${termsUrl}) and [Refund Policy](${refundUrl}), request immediate digital access, and acknowledge losing my 14-day cancellation right once access begins.`,
                },
              }
            : {}),
          submit: {
            message: passSubmitMessage,
          },
        },
        metadata: {
          type: "exam_pass",
          transitionAction: transition.action,
          userId,
          planId: typedPlanId,
          durationDays: String(durationDays),
          consentVersion: recordedConsentVersion,
          consentedAt,
        },
        success_url: `${baseUrl}/?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/subscription`,
      });

      return NextResponse.json({ url: session.url });
    }

    // Recurring Monthly Flex subscription checkout (mode: "subscription" — supports Adaptive Pricing)
    // Active Exam Pass holders and existing Monthly Flex subscribers are blocked above (HTTP 409)
    // so customers are never double-billed or surprised by a future auto-renewal.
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
                    "Unlimited access to all playable DreamPath OET courses. Cancel anytime.",
                  tax_code: "txcd_10000000",
                },
                unit_amount: Math.round(plan.price * 100),
              },
            },
          ];

    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomer.stripeCustomerId,
      mode: "subscription",
      line_items: lineItems,
      ...(requireStripeTosConsent
        ? { consent_collection: { terms_of_service: "required" } }
        : {}),
      custom_text: {
        ...(requireStripeTosConsent
          ? {
              terms_of_service_acceptance: {
                message: `I agree to the [Terms of Service](${termsUrl}) and [Refund Policy](${refundUrl}) and request immediate digital access to DreamPath Learning (cancel anytime).`,
              },
            }
          : {}),
        submit: {
          message:
            "Immediate digital access begins upon payment. Cancel anytime from Manage Billing.",
        },
      },
      metadata: {
        userId,
        planId: typedPlanId,
        consentVersion: recordedConsentVersion,
        consentedAt,
      },
      subscription_data: {
        metadata: {
          userId,
          planId: typedPlanId,
          consentVersion: recordedConsentVersion,
          consentedAt,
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
