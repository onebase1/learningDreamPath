import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import OnboardingFlow from "./_components/OnboardingFlow";

export default async function OnboardingPage() {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  // Check if user has already completed onboarding
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { 
      onboardingCompleted: true, 
      profession: true,
      experienceLevel: true 
    }
  });

  // If user already completed onboarding, redirect to dashboard
  if (user?.onboardingCompleted && user?.profession) {
    return redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <OnboardingFlow userId={userId} />
    </div>
  );
}
