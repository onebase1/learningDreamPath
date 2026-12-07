import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await db.$queryRawUnsafe("SELECT 1");
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[HEALTH_CHECK_DB_ERROR]", error);
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        timestamp,
      },
      { status: 503 }
    );
  }
}
