// File: app/api/user-subscription/route.ts
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getUserAccess } from "@/lib/access";

export async function GET() {
  try {
    const { userId } = await auth();
    const access = await getUserAccess(userId);

    return NextResponse.json({
      planId: access.planId,
      hasPaidAccess: access.hasPaidAccess,
      status: access.status,
      currentPeriodEnd: access.currentPeriodEnd?.toISOString() ?? null,
      isRecurring: access.isRecurring,
      cancelAtPeriodEnd: access.cancelAtPeriodEnd,
    });
  } catch (error) {
    console.error("[USER_SUBSCRIPTION_GET]", error);
    return NextResponse.json(
      { error: "Could not fetch subscription" },
      { status: 500 }
    );
  }
}
