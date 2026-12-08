import { db } from "@/lib/db";
import { isTeacher } from "@/lib/teacher";
import { PAID_PLAN_IDS } from "@/config/subscription";

export interface UserAccessInfo {
  hasPaidAccess: boolean;
  isTeacherUser: boolean;
  planId: string;
  status: string;
  currentPeriodEnd: Date | null;
  isRecurring: boolean;
  cancelAtPeriodEnd: boolean;
}

const ACTIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing"]);
const PAST_DUE_GRACE_MS = 3 * 24 * 60 * 60 * 1000; // 3-day grace window during Stripe Smart Retries

/**
 * Single source of truth for whether a signed-in user currently has active paid access.
 *
 * - Teachers always have full access.
 * - Active/trialing paid plans (MONTHLY, PASS_3M, PASS_6M, or legacy BASIC/PRO/PREMIUM)
 *   grant access while currentPeriodEnd (if set) is in the future (checked at request time).
 * - Recurring subscriptions in `past_due` retain a 3-day grace period past currentPeriodEnd
 *   while Stripe retries payment, then lock automatically.
 * - Refunded/canceled/unpaid subscriptions lock immediately.
 */
export async function getUserAccess(userId: string | null | undefined): Promise<UserAccessInfo> {
  if (!userId) {
    return {
      hasPaidAccess: false,
      isTeacherUser: false,
      planId: "FREE",
      status: "inactive",
      currentPeriodEnd: null,
      isRecurring: false,
      cancelAtPeriodEnd: false,
    };
  }

  const teacherUser = isTeacher(userId);
  const subscription = await db.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) {
    return {
      hasPaidAccess: teacherUser,
      isTeacherUser: teacherUser,
      planId: teacherUser ? "PASS_6M" : "FREE",
      status: teacherUser ? "active" : "inactive",
      currentPeriodEnd: null,
      isRecurring: false,
      cancelAtPeriodEnd: false,
    };
  }

  const normalizedPlan = (subscription.planId || "FREE").toUpperCase();
  const normalizedStatus = (subscription.status || "").toLowerCase();
  const now = new Date();
  const isRecurringSub = Boolean(
    subscription.stripeSubscriptionId &&
      !subscription.stripeSubscriptionId.startsWith("pass:")
  );

  const isPaidPlan = PAID_PLAN_IDS.has(normalizedPlan);
  const notExpired =
    !subscription.currentPeriodEnd || subscription.currentPeriodEnd > now;

  // Allow a 3-day grace period on recurring subscriptions in past_due while Stripe Smart Retries run
  const withinPastDueGrace =
    normalizedStatus === "past_due" &&
    isRecurringSub &&
    Boolean(
      subscription.currentPeriodEnd &&
        subscription.currentPeriodEnd.getTime() + PAST_DUE_GRACE_MS > now.getTime()
    );

  const subscriptionActive =
    isPaidPlan &&
    ((ACTIVE_SUBSCRIPTION_STATUSES.has(normalizedStatus) && notExpired) ||
      withinPastDueGrace);

  return {
    hasPaidAccess: teacherUser || subscriptionActive,
    isTeacherUser: teacherUser,
    planId: subscriptionActive ? normalizedPlan : "FREE",
    status: subscriptionActive ? normalizedStatus : "inactive",
    currentPeriodEnd: subscription.currentPeriodEnd,
    isRecurring: isRecurringSub,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
  };
}

/**
 * Pure helper to evaluate whether a user's access state unlocks a given Course.planTier.
 * FREE courses are accessible to all signed-in users; any non-FREE tier requires paid access.
 */
export function canAccessCourseTier(
  access: Pick<UserAccessInfo, "hasPaidAccess">,
  coursePlanTier: string | null | undefined
): boolean {
  const tier = (coursePlanTier ?? "FREE").toUpperCase();
  if (tier === "FREE") {
    return true;
  }
  return access.hasPaidAccess;
}

export async function canAccessCourse(
  userId: string | null | undefined,
  coursePlanTier: string | null | undefined
): Promise<boolean> {
  const tier = (coursePlanTier ?? "FREE").toUpperCase();
  if (tier === "FREE") {
    return true;
  }
  const access = await getUserAccess(userId);
  return access.hasPaidAccess;
}

export async function hasActivePaidAccess(
  userId: string | null | undefined
): Promise<boolean> {
  const access = await getUserAccess(userId);
  return access.hasPaidAccess;
}
