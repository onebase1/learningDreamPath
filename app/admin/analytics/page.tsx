// app/admin/analytics/page.tsx

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { isTeacher } from "@/lib/teacher";
import { AnalyticsDashboard } from "./_components/analytics-dashboard";

export default async function AnalyticsPage() {
  const { userId } = await auth();

  if (!userId || !isTeacher(userId)) {
    return redirect("/");
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Analytics</h1>
      <AnalyticsDashboard />
    </div>
  );
}
