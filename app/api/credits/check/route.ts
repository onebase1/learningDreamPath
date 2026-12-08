import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CREDIT_COSTS,
  getCreditBalance,
  type CreditUsageType,
} from "@/lib/credit-service";

const creditUsageTypeKeys = Object.keys(CREDIT_COSTS) as [
  CreditUsageType,
  ...CreditUsageType[],
];

const checkCreditsSchema = z.object({
  courseType: z.enum(creditUsageTypeKeys),
});

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new NextResponse("Invalid JSON payload", { status: 400 });
    }

    const parsed = checkCreditsSchema.safeParse(body);
    if (!parsed.success) {
      return new NextResponse("Invalid course type", { status: 400 });
    }

    const requiredCredits = CREDIT_COSTS[parsed.data.courseType];
    const currentBalance = await getCreditBalance(userId);
    const hasCredits = currentBalance >= requiredCredits;

    return NextResponse.json({
      hasCredits,
      requiredCredits,
      currentBalance,
    });
  } catch (error) {
    console.error("[CREDITS_CHECK_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
