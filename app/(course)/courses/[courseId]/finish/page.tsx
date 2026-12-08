import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import FinishFeedbackForm from "../_components/FinishFeedbackForm";

export default async function FinishPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  // Check if user is authenticated
  const { userId } = await auth();
  if (!userId) {
    return redirect("/");
  }

  const { courseId } = await params;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-4xl bg-white shadow p-6 rounded">
        <FinishFeedbackForm courseId={courseId} userId={userId} />
      </div>
    </div>
  );
}
