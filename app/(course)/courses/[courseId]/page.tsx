import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canAccessCourse } from "@/lib/access";

export default async function CourseIdPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  const { courseId } = await params;

  const course = await db.course.findUnique({
    where: {
      id: courseId,
      isPublished: true,
    },
    include: {
      chapters: {
        where: { isPublished: true },
        orderBy: { position: "asc" },
      },
      category: true,
    },
  });

  if (!course || !course.chapters.length) {
    return redirect("/search");
  }

  const hasAccess = await canAccessCourse(userId, course.planTier);
  if (!hasAccess) {
    return redirect("/subscription");
  }

  // ... Keep your existing logic for the startingChapter ...
  const startingChapter = course.chapters.find(chapter =>
    course.category?.type === "video"
      ? chapter.position === 1
      : chapter.position === (chapter.partType === "reading-a" ? 6 : 1)
  ) || course.chapters[0];

  if (course.category?.type === "video") {
    return redirect(`/courses/${course.id}/chapters/${startingChapter.id}`);
  }

  return redirect(
    `/courses/${course.id}/chapters/${startingChapter.id}?position=${startingChapter.position}`
  );
}
