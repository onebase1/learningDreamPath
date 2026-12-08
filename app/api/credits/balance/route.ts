import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getCreditBalance } from "@/lib/credit-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const credits = await getCreditBalance(userId);

    return NextResponse.json({ credits });
  } catch (error) {
    console.error("[CREDITS_BALANCE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
