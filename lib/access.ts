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

/**
 * Single source of truth for whether a signed-in user currently has active paid access.
 *
 * - Teachers always have full access.
 * - Paid plans (MONTHLY, PASS_3M, PASS_6M, or legacy BASIC/PRO/PREMIUM) grant access
 *   only when status is active/trialing AND currentPeriodEnd (if set) is in the future.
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
  const notExpired =
    !subscription.currentPeriodEnd || subscription.currentPeriodEnd > now;

  const subscriptionActive =
    PAID_PLAN_IDS.has(normalizedPlan) &&
    ACTIVE_SUBSCRIPTION_STATUSES.has(normalizedStatus) &&
    notExpired;

  return {
    hasPaidAccess: teacherUser || subscriptionActive,
    isTeacherUser: teacherUser,
    planId: subscriptionActive ? normalizedPlan : "FREE",
    status: subscriptionActive ? normalizedStatus : "inactive",
    currentPeriodEnd: subscription.currentPeriodEnd,
    isRecurring: Boolean(subscription.stripeSubscriptionId),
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
