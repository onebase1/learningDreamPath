import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();

    console.log("Onboarding API called by user:", userId);

    if (!userId) {
      console.log("Unauthorized access attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { profession, experienceLevel } = body;

    console.log("Received onboarding data:", { userId, profession, experienceLevel });

    // Validate profession and experience level
    const validProfessions = ["nursing", "medicine", "veterinary", "pharmacy", "physiotherapy"];
    const validExperienceLevels = ["beginner", "intermediate", "advanced", "standard"];

    if (!validProfessions.includes(profession)) {
      return NextResponse.json({ error: "Invalid profession" }, { status: 400 });
    }

    if (!validExperienceLevels.includes(experienceLevel)) {
      return NextResponse.json({ error: "Invalid experience level" }, { status: 400 });
    }

    // Update user profile with onboarding data
    console.log("Updating user in database...");

    const updatedUser = await db.user.upsert({
      where: { id: userId },
      update: {
        profession,
        experienceLevel,
        onboardingCompleted: true,
      },
      create: {
        id: userId,
        profession,
        experienceLevel,
        onboardingCompleted: true,
      },
    });

    console.log("User updated successfully:", updatedUser);

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        profession: updatedUser.profession,
        experienceLevel: updatedUser.experienceLevel,
        onboardingCompleted: updatedUser.onboardingCompleted,
      }
    });

  } catch (error) {
    console.error("Onboarding completion error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
