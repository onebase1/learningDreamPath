import { PLANS, type PlanId } from "@/config/subscription";

export interface BillingAccessSnapshot {
  hasPaidAccess: boolean;
  planId: string;
  isRecurring: boolean;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd?: boolean;
}

export type PlanTransitionAction =
  | "start"
  | "extend_pass"
  | "switch_to_pass"
  | "cancel_recurring"
  | "blocked_pass_to_monthly"
  | "blocked_already_monthly"
  | "blocked_pass_to_free"
  | "noop_already_free";

export interface PlanTransitionDecision {
  allowed: boolean;
  action: PlanTransitionAction;
  httpStatus?: number;
  message?: string;
  projectedEnd?: Date;
  ctaLabel: string;
  helperNote?: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function formatBillingDate(
  input: Date | string | null | undefined
): string {
  if (!input) return "";
  const parsed = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

/**
 * Computes the new Exam Pass expiry date without ever losing paid days:
 * newEnd = max(now, currentPeriodEnd) + durationDays
 */
export function computeExtendedPassEnd(
  currentPeriodEnd: Date | null | undefined,
  durationDays: number,
  now: Date = new Date()
): Date {
  const safeDays =
    Number.isInteger(durationDays) && durationDays > 0 && durationDays <= 730
      ? durationDays
      : 90;
  const baseStart =
    currentPeriodEnd && currentPeriodEnd.getTime() > now.getTime()
      ? currentPeriodEnd
      : now;
  return new Date(baseStart.getTime() + safeDays * MS_PER_DAY);
}

/**
 * When extending an active Exam Pass, preserve PASS_6M if the user already holds
 * an active 6-Month Pass and adds a 3-Month Pass; otherwise use the purchased pass tier.
 */
export function resolvePassPlanId(
  existingPlanId: string | null | undefined,
  existingPeriodEnd: Date | null | undefined,
  purchasedPlanId: PlanId,
  now: Date = new Date()
): PlanId {
  const existingActive =
    Boolean(existingPeriodEnd) &&
    (existingPeriodEnd as Date).getTime() > now.getTime();
  if (
    existingActive &&
    existingPlanId?.toUpperCase() === "PASS_6M" &&
    purchasedPlanId === "PASS_3M"
  ) {
    return "PASS_6M";
  }
  return purchasedPlanId;
}

/**
 * Canonical overlap and transition rules shared by /subscription UI,
 * POST /api/subscription, and unit/E2E tests.
 *
 * Rules (zero lost paid days, zero double billing):
 * 1. Free -> any paid plan: allowed ("start").
 * 2. Active Pass -> Pass (3M or 6M): allowed ("extend_pass"), stacks durationDays onto max(now, currentPeriodEnd).
 * 3. Active Pass -> Monthly Flex: BLOCKED (409) until the pass ends, avoiding accidental double billing / forgotten future trials.
 * 4. Active Monthly Flex -> Monthly Flex: BLOCKED (409) — already subscribed, direct to Manage Billing.
 * 5. Active Monthly Flex -> Pass (3M or 6M): allowed ("switch_to_pass") — sets recurring sub to cancel_at_period_end and starts pass days from currentPeriodEnd.
 * 6. Active Pass -> Free: BLOCKED (400) — passes never auto-renew and cannot be wiped early via checkout endpoint.
 */
export function evaluatePlanSelection(
  current: BillingAccessSnapshot,
  targetPlanId: PlanId,
  now: Date = new Date()
): PlanTransitionDecision {
  const targetPlan = PLANS[targetPlanId];
  const hasActivePass = current.hasPaidAccess && !current.isRecurring;
  const hasActiveMonthly = current.hasPaidAccess && current.isRecurring;
  const formattedCurrentEnd = formatBillingDate(current.currentPeriodEnd);

  // Target: FREE
  if (targetPlan.mode === "free") {
    if (!current.hasPaidAccess) {
      return {
        allowed: true,
        action: "noop_already_free",
        ctaLabel: "Current Plan",
      };
    }

    if (hasActiveMonthly) {
      return {
        allowed: true,
        action: "cancel_recurring",
        ctaLabel: "Manage Billing",
        helperNote: formattedCurrentEnd
          ? `Cancel anytime in Billing Portal — access stays active until ${formattedCurrentEnd}.`
          : "Cancel anytime in Billing Portal.",
      };
    }

    // Active Exam Pass
    return {
      allowed: false,
      action: "blocked_pass_to_free",
      httpStatus: 400,
      message: formattedCurrentEnd
        ? `Your Exam Pass does not auto-renew. Your access continues until ${formattedCurrentEnd}, then returns to Free automatically.`
        : "Your Exam Pass does not auto-renew and will return to Free automatically when it ends.",
      ctaLabel: "Included in Pass",
    };
  }

  // Target: MONTHLY FLEX (recurring subscription)
  if (targetPlan.mode === "subscription") {
    if (hasActiveMonthly) {
      return {
        allowed: false,
        action: "blocked_already_monthly",
        httpStatus: 409,
        message:
          "You already have an active Monthly Flex subscription. Use Manage Billing to update your payment method or cancel.",
        ctaLabel: "Current Plan",
      };
    }

    if (hasActivePass) {
      return {
        allowed: false,
        action: "blocked_pass_to_monthly",
        httpStatus: 409,
        message: formattedCurrentEnd
          ? `You already have full access until ${formattedCurrentEnd}. Wait until your Exam Pass ends before starting Monthly Flex, or extend with another Exam Pass.`
          : "You already have an active Exam Pass. Wait until your pass ends before starting Monthly Flex, or extend with another Exam Pass.",
        ctaLabel: formattedCurrentEnd
          ? `Access Active Until ${formattedCurrentEnd}`
          : "Included in Pass",
        helperNote: formattedCurrentEnd
          ? `Already covered by your Exam Pass until ${formattedCurrentEnd}.`
          : "Already covered by your active Exam Pass.",
      };
    }

    return {
      allowed: true,
      action: "start",
      ctaLabel: targetPlan.ctaLabel,
    };
  }

  // Target: ONE-TIME EXAM PASS (PASS_3M or PASS_6M)
  const durationDays = targetPlan.durationDays ?? 90;

  if (hasActivePass) {
    const projectedEnd = computeExtendedPassEnd(
      current.currentPeriodEnd,
      durationDays,
      now
    );
    const formattedProjectedEnd = formatBillingDate(projectedEnd);
    const shortName = targetPlanId === "PASS_6M" ? "6-Month Pass" : "3-Month Pass";

    return {
      allowed: true,
      action: "extend_pass",
      projectedEnd,
      ctaLabel: `Extend with ${shortName}`,
      helperNote: formattedCurrentEnd
        ? `Adds ${durationDays} days after ${formattedCurrentEnd} (new end: ${formattedProjectedEnd}).`
        : `Adds ${durationDays} days to your current pass.`,
    };
  }

  if (hasActiveMonthly) {
    const projectedEnd = computeExtendedPassEnd(
      current.currentPeriodEnd,
      durationDays,
      now
    );
    const formattedProjectedEnd = formatBillingDate(projectedEnd);
    const shortName = targetPlanId === "PASS_6M" ? "6-Month Pass" : "3-Month Pass";

    return {
      allowed: true,
      action: "switch_to_pass",
      projectedEnd,
      ctaLabel: `Switch to ${shortName}`,
      helperNote: formattedCurrentEnd
        ? `Stops Monthly Flex renewal on ${formattedCurrentEnd} and adds ${durationDays} days from there (until ${formattedProjectedEnd}).`
        : `Stops Monthly Flex renewal at period end and adds ${durationDays} days.`,
    };
  }

  return {
    allowed: true,
    action: "start",
    ctaLabel: targetPlan.ctaLabel,
  };
}

/**
 * Protects an active Exam Pass or newer subscription row from being overwritten
 * by delayed or auto-cancel webhooks from an older recurring Stripe subscription.
 */
export function shouldIgnoreSubscriptionWebhookEvent(
  existing: {
    stripeSubscriptionId: string | null;
    currentPeriodEnd: Date | null;
  } | null,
  eventType:
    | "customer.subscription.created"
    | "customer.subscription.updated"
    | "customer.subscription.deleted",
  incomingSub: {
    id: string;
    status: string;
    cancel_at_period_end: boolean;
  },
  now: Date = new Date()
): boolean {
  const existingId = existing?.stripeSubscriptionId ?? null;
  const existingIsActivePass =
    Boolean(existingId?.startsWith("pass:")) &&
    Boolean(
      existing?.currentPeriodEnd &&
        existing.currentPeriodEnd.getTime() > now.getTime()
    );

  // Never let a deleted old subscription overwrite a different active subscription or pass
  if (
    eventType === "customer.subscription.deleted" ||
    incomingSub.status === "canceled"
  ) {
    if (!existingId || existingId !== incomingSub.id) {
      return true;
    }
    return false;
  }

  // When a Monthly Flex subscriber switches to an Exam Pass, the webhook sets
  // cancel_at_period_end=true on the old recurring sub, which immediately fires
  // customer.subscription.updated. Never let that overwrite the new active Exam Pass.
  if (
    existingIsActivePass &&
    (incomingSub.cancel_at_period_end || eventType === "customer.subscription.updated")
  ) {
    return true;
  }

  return false;
}
