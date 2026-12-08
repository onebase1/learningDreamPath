// File: app/api/user-info/route.ts
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ userId });
  } catch (error) {
    console.error("[USER_INFO_GET]", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
