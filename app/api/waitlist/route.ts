import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contactRateLimit } from "@/lib/rate-limit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const rateLimitResponse = contactRateLimit(req);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const { email } = await req.json();

    if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const inviteCode = crypto.randomBytes(6).toString("hex").toUpperCase();

    await db.waitList.create({
      data: {
        email: normalizedEmail,
        inviteCode,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[WAITLIST_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
