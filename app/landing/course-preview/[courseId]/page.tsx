import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { CoursePreviewPlayer } from "./_components/course-preview-player";

interface CoursePreviewPageProps {
  params: Promise<{ courseId: string }>;
}

export default async function CoursePreviewPage({ params }: CoursePreviewPageProps) {
  const { courseId } = await params;

  // Fetch course with first 2 chapters only
  const course = await db.course.findUnique({
    where: {
      id: courseId,
      isPublished: true,
      planTier: "FREE", // Only allow preview of free courses
    },
    include: {
      category: true,
      chapters: {
        where: { isPublished: true },
        orderBy: { position: "asc" },
        take: 2, // Only first 2 chapters for preview
        include: {
          questions: {
            orderBy: { questionNumber: "asc" },
          },
        },
      },
    },
  });

  if (!course || !course.chapters.length) {
    return redirect("/landing");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CoursePreviewPlayer course={course} />
    </div>
  );
}
