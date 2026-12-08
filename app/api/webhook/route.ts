// app/api/webhook/route.ts
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { PLANS, type PlanId } from "@/config/subscription";
import {
  computeExtendedPassEnd,
  resolvePassPlanId,
  shouldIgnoreSubscriptionWebhookEvent,
} from "@/lib/billing-rules";

function resolvePlanId(subscription: Stripe.Subscription): string {
  if (subscription.status === "canceled") {
    return "FREE";
  }

  const priceId = subscription.items.data[0]?.price?.id;
  if (priceId) {
    for (const [key, plan] of Object.entries(PLANS)) {
      if (plan.stripePriceId && plan.stripePriceId === priceId) {
        return key;
      }
    }
  }

  const metadataPlanId = subscription.metadata?.planId;
  if (
    metadataPlanId &&
    Object.prototype.hasOwnProperty.call(PLANS, metadataPlanId)
  ) {
    return metadataPlanId;
  }

  return priceId ?? "FREE";
}

function getSubscriptionPeriodBounds(subscription: Stripe.Subscription): {
  periodStart: Date;
  periodEnd: Date | null;
} {
  // Stripe API >= 2025-03-31 (incl. 2026-11-18.endive) stores period bounds on subscription.items.data[0]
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

function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | undefined {
  // Stripe API >= 2025-03-31 (incl. 2026-11-18.endive) moves subscription onto invoice.parent.subscription_details
  const parentSub = invoice.parent?.subscription_details?.subscription;
  if (typeof parentSub === "string") return parentSub;
  if (parentSub && typeof parentSub === "object" && "id" in parentSub) {
    return parentSub.id;
  }

  const legacyInvoice = invoice as unknown as {
    subscription?: string | { id?: string } | null;
  };
  if (typeof legacyInvoice.subscription === "string") {
    return legacyInvoice.subscription;
  }
  return legacyInvoice.subscription?.id;
}

export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return new NextResponse("Webhook not configured", { status: 500 });
  }

  const body = await req.text();
  const signature = (await headers()).get("Stripe-Signature");

  if (!signature) {
    return new NextResponse("Missing Stripe-Signature header", { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("Webhook signature verification failed:", error);
    return new NextResponse("Invalid webhook signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.payment_status === "unpaid") {
          break;
        }

        const userId = session.metadata?.userId;
        const courseId = session.metadata?.courseId;

        // Keep StripeCustomer mapping in sync for billing portal access
        if (userId && typeof session.customer === "string") {
          const existingCustomer = await db.stripeCustomer.findUnique({
            where: { userId },
            select: { id: true },
          });

          if (!existingCustomer) {
            await db.stripeCustomer
              .create({
                data: {
                  userId,
                  stripeCustomerId: session.customer,
                },
              })
              .catch((err) => {
                if (
                  !(
                    err instanceof Prisma.PrismaClientKnownRequestError &&
                    err.code === "P2002"
                  )
                ) {
                  console.error("Failed to sync StripeCustomer:", err);
                }
              });
          }
        }

        const isExamPass =
          session.metadata?.type === "exam_pass" &&
          session.mode === "payment" &&
          Boolean(userId) &&
          Boolean(session.metadata?.planId);

        if (isExamPass && userId) {
          const passPlanId = session.metadata!.planId;
          const rawDays = session.metadata?.durationDays;
          const durationDays = rawDays ? Number.parseInt(rawDays, 10) : 90;
          const safeDays =
            Number.isInteger(durationDays) && durationDays > 0 && durationDays <= 730
              ? durationDays
              : 90;
          const passIdempotencyKey = `pass:${session.id}`;

          const now = new Date();
          const existingSub = await db.subscription.findUnique({
            where: { userId },
          });

          // Idempotency guard: if this exact Checkout Session was already fulfilled, skip
          if (existingSub?.stripeSubscriptionId === passIdempotencyKey) {
            break;
          }

          // If user had an active recurring Monthly Flex subscription, set it to
          // cancel_at_period_end so they keep every paid day and are never billed again,
          // then stack the new Exam Pass days starting from their currentPeriodEnd.
          if (
            existingSub?.stripeSubscriptionId &&
            !existingSub.stripeSubscriptionId.startsWith("pass:")
          ) {
            try {
              await stripe.subscriptions.update(
                existingSub.stripeSubscriptionId,
                { cancel_at_period_end: true }
              );
            } catch (cancelErr) {
              console.warn(
                "Could not set cancel_at_period_end on previous recurring subscription during pass switch:",
                cancelErr
              );
            }
          }

          // Stack onto remaining active pass/period window so zero paid days are lost
          const periodEnd = computeExtendedPassEnd(
            existingSub?.currentPeriodEnd,
            safeDays,
            now
          );
          const resolvedPlanId = resolvePassPlanId(
            existingSub?.planId,
            existingSub?.currentPeriodEnd,
            passPlanId as PlanId,
            now
          );

          await db.$transaction(async (tx) => {
            const latest = await tx.subscription.findUnique({
              where: { userId },
              select: { stripeSubscriptionId: true },
            });
            if (latest?.stripeSubscriptionId === passIdempotencyKey) {
              return;
            }
            await tx.subscription.upsert({
              where: { userId },
              update: {
                planId: resolvedPlanId,
                status: "active",
                stripeSubscriptionId: passIdempotencyKey,
                currentPeriodStart: now,
                currentPeriodEnd: periodEnd,
                cancelAtPeriodEnd: true,
              },
              create: {
                userId,
                planId: resolvedPlanId,
                status: "active",
                stripeSubscriptionId: passIdempotencyKey,
                currentPeriodStart: now,
                currentPeriodEnd: periodEnd,
                cancelAtPeriodEnd: true,
              },
            });
          });
          break;
        }

        const isCreditPurchase =
          session.metadata?.type === "credit_purchase" ||
          (session.mode === "payment" &&
            !courseId &&
            Boolean(session.metadata?.packageId) &&
            Boolean(
              session.metadata?.creditsAmount ?? session.metadata?.credits
            ));

        if (isCreditPurchase) {
          const rawCredits =
            session.metadata?.creditsAmount ?? session.metadata?.credits;
          const creditsAmount = rawCredits
            ? Number.parseInt(rawCredits, 10)
            : Number.NaN;

          if (
            !userId ||
            !Number.isInteger(creditsAmount) ||
            creditsAmount <= 0
          ) {
            console.error("Invalid credit purchase webhook metadata", {
              sessionId: session.id,
              hasUserId: Boolean(userId),
              rawCredits,
            });
            break;
          }

          const packageId = session.metadata?.packageId || "custom";
          const metadataAmount = session.metadata?.amountPaid
            ? Number(session.metadata.amountPaid)
            : Number.NaN;
          const amountPaid =
            typeof session.amount_total === "number"
              ? session.amount_total / 100
              : Number.isFinite(metadataAmount) && metadataAmount >= 0
                ? metadataAmount
                : 0;

          try {
            await db.$transaction(async (tx) => {
              // Idempotency guard keyed on unique Stripe Checkout Session ID
              const existingPurchase = await tx.creditPurchase.findUnique({
                where: { id: session.id },
                select: { id: true },
              });

              if (existingPurchase) {
                return;
              }

              await tx.creditPurchase.create({
                data: {
                  id: session.id,
                  userId,
                  packageId,
                  creditsAmount,
                  amountPaid,
                },
              });

              const existingUser = await tx.user.findUnique({
                where: { id: userId },
                select: { id: true, credits: true },
              });

              if (!existingUser) {
                await tx.user.create({
                  data: {
                    id: userId,
                    credits: creditsAmount,
                  },
                });
              } else if (existingUser.credits === null) {
                await tx.user.update({
                  where: { id: userId },
                  data: { credits: creditsAmount },
                });
              } else {
                await tx.user.update({
                  where: { id: userId },
                  data: {
                    credits: {
                      increment: creditsAmount,
                    },
                  },
                });
              }
            });
          } catch (err) {
            if (
              err instanceof Prisma.PrismaClientKnownRequestError &&
              err.code === "P2002"
            ) {
              // Duplicate webhook delivery already fulfilled this session
              break;
            }
            throw err;
          }
        } else if (session.mode === "payment" && userId && courseId) {
          await db.purchase.upsert({
            where: {
              userId_courseId: {
                userId,
                courseId,
              },
            },
            update: {},
            create: {
              userId,
              courseId,
            },
          });
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const isDeleted =
          event.type === "customer.subscription.deleted" ||
          subscription.status === "canceled";
        const isPaused = Boolean(subscription.pause_collection);
        const effectiveStatus = isDeleted
          ? "canceled"
          : isPaused
          ? "paused"
          : subscription.status;
        const userId = subscription.metadata?.userId;
        const planId = isDeleted ? "FREE" : resolvePlanId(subscription);
        const { periodStart, periodEnd: rawPeriodEnd } =
          getSubscriptionPeriodBounds(subscription);
        const periodEnd = isDeleted ? null : rawPeriodEnd;
        const stripeSubscriptionId = isDeleted ? null : subscription.id;
        const cancelAtPeriodEnd = isDeleted
          ? false
          : subscription.cancel_at_period_end;

        if (userId) {
          const existing = await db.subscription.findUnique({
            where: { userId },
            select: { stripeSubscriptionId: true, currentPeriodEnd: true },
          });

          if (
            shouldIgnoreSubscriptionWebhookEvent(existing, event.type, {
              id: subscription.id,
              status: subscription.status,
              cancel_at_period_end: subscription.cancel_at_period_end,
            })
          ) {
            break;
          }

          if (isDeleted) {
            await db.subscription.updateMany({
              where: {
                userId,
                stripeSubscriptionId: subscription.id,
              },
              data: {
                stripeSubscriptionId: null,
                status: "canceled",
                planId: "FREE",
                currentPeriodStart: periodStart,
                currentPeriodEnd: null,
                cancelAtPeriodEnd: false,
              },
            });
            break;
          }

          // Upsert by unique userId so it cleanly upgrades or resets the subscription row
          await db.subscription.upsert({
            where: { userId },
            update: {
              stripeSubscriptionId,
              status: effectiveStatus,
              planId,
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              cancelAtPeriodEnd,
            },
            create: {
              userId,
              stripeSubscriptionId,
              status: effectiveStatus,
              planId,
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              cancelAtPeriodEnd,
            },
          });
        } else {
          // Fallback when metadata.userId wasn't attached on legacy subscriptions
          await db.subscription.updateMany({
            where: { stripeSubscriptionId: subscription.id },
            data: {
              stripeSubscriptionId,
              status: effectiveStatus,
              planId,
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              cancelAtPeriodEnd,
            },
          });
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const stripeSubId = getInvoiceSubscriptionId(invoice);

        if (stripeSubId) {
          // Mark subscription past_due — lib/access.ts grants a 3-day grace window
          // during Stripe Smart Retries before locking access automatically.
          await db.subscription.updateMany({
            where: { stripeSubscriptionId: stripeSubId },
            data: { status: "past_due" },
          });
        }
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        // Revoke access immediately on full refund
        if (charge.amount > 0 && charge.amount_refunded >= charge.amount) {
          const customerId =
            typeof charge.customer === "string"
              ? charge.customer
              : charge.customer?.id;

          if (customerId) {
            const stripeCustomer = await db.stripeCustomer.findUnique({
              where: { stripeCustomerId: customerId },
              select: { userId: true },
            });

            if (stripeCustomer) {
              await db.subscription.updateMany({
                where: { userId: stripeCustomer.userId },
                data: {
                  planId: "FREE",
                  status: "refunded",
                  currentPeriodEnd: new Date(),
                  cancelAtPeriodEnd: false,
                },
              });
            }
          }
        }
        break;
      }
    }

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);
    return new NextResponse("Webhook handler error", { status: 500 });
  }
}
