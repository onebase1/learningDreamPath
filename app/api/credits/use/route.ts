import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CREDIT_COSTS,
  deductCreditsAtomic,
  type CreditUsageType,
} from "@/lib/credit-service";

const creditUsageTypeKeys = Object.keys(CREDIT_COSTS) as [
  CreditUsageType,
  ...CreditUsageType[],
];

const useCreditsSchema = z.object({
  courseId: z.string().trim().min(1).max(128),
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

    const parsed = useCreditsSchema.safeParse(body);
    if (!parsed.success) {
      return new NextResponse("Invalid request payload", { status: 400 });
    }

    const { courseId, courseType } = parsed.data;
    const requiredCredits = CREDIT_COSTS[courseType];

    const result = await deductCreditsAtomic({
      userId,
      courseId,
      amount: requiredCredits,
      usageType: courseType,
      deduplicateByCourse: true,
    });

    if (result.status === "already_paid") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        remainingCredits: result.remainingCredits,
      });
    }

    if (result.status === "insufficient_credits") {
      return NextResponse.json(
        {
          error: "Insufficient credits",
          requiredCredits: result.requiredCredits,
          remainingCredits: result.remainingCredits,
        },
        { status: 402 }
      );
    }

    return NextResponse.json({
      success: true,
      remainingCredits: result.remainingCredits,
      usage: result.usage,
    });
  } catch (error) {
    console.error("[CREDITS_USE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
