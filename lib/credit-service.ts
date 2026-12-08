import { db } from "@/lib/db";
import type { CreditUsage, CreditPurchase } from "@prisma/client";
import {
  CREDIT_COSTS,
  CREDIT_PACKAGES,
  CREDIT_PACKAGE_LIST,
  getCreditPackageById,
  type CreditPackage,
  type CreditPackageId,
  type CreditUsageType,
} from "@/app/(dashboard)/(routes)/credits/_components/credit-packages-data";

export {
  CREDIT_COSTS,
  CREDIT_PACKAGES,
  CREDIT_PACKAGE_LIST,
  getCreditPackageById,
};
export type { CreditPackage, CreditPackageId, CreditUsageType };

const STRIPE_PRICE_ENV_MAP: Record<CreditPackageId, string> = {
  basic_credits: "STRIPE_PRICE_CREDITS_BASIC",
  standard_credits: "STRIPE_PRICE_CREDITS_STANDARD",
  premium_credits: "STRIPE_PRICE_CREDITS_PREMIUM",
};

export function getStripePriceIdForPackage(
  packageId: CreditPackageId
): string | undefined {
  const envKey = STRIPE_PRICE_ENV_MAP[packageId];
  const value = process.env[envKey]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export async function trackCreditUsage(
  userId: string,
  courseId: string,
  creditsUsed: number,
  usageType: string
): Promise<CreditUsage> {
  return db.creditUsage.create({
    data: {
      userId,
      courseId,
      creditsUsed,
      usageType,
    },
  });
}

export async function getCreditBalance(userId: string): Promise<number> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { credits: true },
  });
  return user?.credits ?? 0;
}

export async function hasEnoughCredits(
  userId: string,
  requiredCredits: number
): Promise<boolean> {
  if (!Number.isFinite(requiredCredits) || requiredCredits < 0) {
    return false;
  }
  if (requiredCredits === 0) {
    return true;
  }
  const balance = await getCreditBalance(userId);
  return balance >= requiredCredits;
}

class AlreadyPaidRollbackError extends Error {
  constructor() {
    super("ALREADY_PAID");
    this.name = "AlreadyPaidRollbackError";
  }
}

export type DeductCreditsResult =
  | {
      status: "deducted";
      remainingCredits: number;
      usage: CreditUsage;
    }
  | {
      status: "already_paid";
      remainingCredits: number;
    }
  | {
      status: "insufficient_credits";
      remainingCredits: number;
      requiredCredits: number;
    };

export async function deductCreditsAtomic(params: {
  userId: string;
  courseId: string;
  amount: number;
  usageType: string;
  deduplicateByCourse?: boolean;
}): Promise<DeductCreditsResult> {
  const {
    userId,
    courseId,
    amount,
    usageType,
    deduplicateByCourse = true,
  } = params;

  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Credit deduction amount must be a positive integer");
  }

  try {
    return await db.$transaction(async (tx) => {
      if (deduplicateByCourse) {
        const existingBefore = await tx.creditUsage.findFirst({
          where: { userId, courseId },
          select: { id: true },
        });

        if (existingBefore) {
          const user = await tx.user.findUnique({
            where: { id: userId },
            select: { credits: true },
          });
          return {
            status: "already_paid" as const,
            remainingCredits: user?.credits ?? 0,
          };
        }
      }

      // Atomic conditional decrement: acquires row lock and prevents negative balance
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          credits: {
            gte: amount,
          },
        },
        data: {
          credits: {
            decrement: amount,
          },
        },
      });

      if (updated.count === 0) {
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { credits: true },
        });
        return {
          status: "insufficient_credits" as const,
          remainingCredits: user?.credits ?? 0,
          requiredCredits: amount,
        };
      }

      // Re-check after acquiring User row lock to guard against concurrent double-charges
      if (deduplicateByCourse) {
        const existingAfter = await tx.creditUsage.findFirst({
          where: { userId, courseId },
          select: { id: true },
        });

        if (existingAfter) {
          throw new AlreadyPaidRollbackError();
        }
      }

      const usage = await tx.creditUsage.create({
        data: {
          userId,
          courseId,
          creditsUsed: amount,
          usageType,
        },
      });

      const updatedUser = await tx.user.findUnique({
        where: { id: userId },
        select: { credits: true },
      });

      return {
        status: "deducted" as const,
        remainingCredits: updatedUser?.credits ?? 0,
        usage,
      };
    });
  } catch (error) {
    if (error instanceof AlreadyPaidRollbackError) {
      const remainingCredits = await getCreditBalance(userId);
      return {
        status: "already_paid",
        remainingCredits,
      };
    }
    throw error;
  }
}

export async function addCreditsAtomic(params: {
  userId: string;
  packageId: string;
  creditsAmount: number;
  amountPaid: number;
}): Promise<{ credits: number; purchase: CreditPurchase }> {
  const { userId, packageId, creditsAmount, amountPaid } = params;

  if (!Number.isInteger(creditsAmount) || creditsAmount <= 0) {
    throw new Error("Credits amount must be a positive integer");
  }

  return db.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, credits: true },
    });

    let newBalance: number;
    if (!existingUser) {
      const createdUser = await tx.user.create({
        data: {
          id: userId,
          credits: creditsAmount,
        },
        select: { credits: true },
      });
      newBalance = createdUser.credits ?? creditsAmount;
    } else if (existingUser.credits === null) {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { credits: creditsAmount },
        select: { credits: true },
      });
      newBalance = updatedUser.credits ?? creditsAmount;
    } else {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          credits: {
            increment: creditsAmount,
          },
        },
        select: { credits: true },
      });
      newBalance = updatedUser.credits ?? creditsAmount;
    }

    const purchase = await tx.creditPurchase.create({
      data: {
        userId,
        packageId,
        creditsAmount,
        amountPaid,
      },
    });

    return {
      credits: newBalance,
      purchase,
    };
  });
}
