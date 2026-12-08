// app/api/beta-access/route.ts
import { currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { betaAccessRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const rateLimitResponse = await betaAccessRateLimit(req);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const user = await currentUser();

    if (!user?.emailAddresses?.[0]?.emailAddress) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const inviteCode =
      typeof body?.inviteCode === "string" ? body.inviteCode.trim() : "";

    if (!inviteCode) {
      return new NextResponse("Invalid invite code", { status: 400 });
    }

    const waitlistEntry = await db.waitList.findFirst({
      where: {
        email: user.emailAddresses[0].emailAddress,
        inviteCode,
      },
    });

    if (!waitlistEntry) {
      return new NextResponse("Invalid invite code", { status: 400 });
    }

    await db.waitList.update({
      where: { id: waitlistEntry.id },
      data: { isInvited: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[BETA_ACCESS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
