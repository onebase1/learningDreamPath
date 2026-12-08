"use client";

import Link from "next/link";
import { Lock, BookOpen, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCategoryColor, getShortCategoryName } from "@/lib/get-category-color";
import { CourseImage } from "@/components/course-image";

interface CategoryData {
  name?: string;
}

interface ChapterData {
  id: string;
}

interface CourseItem {
  id: string;
  title: string;
  locked?: boolean;
  category: CategoryData | null;
  imageUrl?: string | null;
  progress?: number | null;
  chapters?: ChapterData[];
}

interface Props {
  course: CourseItem;
  hasPaidAccess?: boolean;
}

function getProgressLabelAndColor(progress: number, hasPaidAccess: boolean) {
  if (progress === 100) {
    return {
      label: "Review",
      style: "bg-emerald-600 group-hover:bg-emerald-700",
      isCompleted: true,
    };
  } else if (progress > 0) {
    return {
      label: "Continue",
      style: "bg-blue-500 group-hover:bg-blue-600",
      isCompleted: false,
    };
  }
  if (hasPaidAccess) {
    return {
      label: "Start",
      style: "bg-indigo-600 group-hover:bg-indigo-700",
      isCompleted: false,
    };
  }
  return {
    label: "Try Free",
    style: "bg-orange-500 group-hover:bg-orange-600",
    isCompleted: false,
  };
}

export function CourseCard({ course, hasPaidAccess = false }: Props) {
  const isLocked = !!course.locked;
  const progress = course.progress ?? 0;
  const chapterCount = course.chapters?.length ?? 0;

  const categoryName = course.category?.name || "";
  const categoryColorClass = getCategoryColor(categoryName);
  const shortCatName = getShortCategoryName(categoryName);

  const {
    label: buttonLabel,
    style: buttonStyle,
    isCompleted,
  } = getProgressLabelAndColor(progress, hasPaidAccess);

  const href = isLocked ? "/subscription" : `/courses/${course.id}`;

  return (
    <Link
      href={href}
      data-testid="course-card"
      className="block group rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
    >
      <div
        className={cn(
          "relative h-full border-4 rounded-lg overflow-hidden transition-all duration-200 group-hover:shadow-lg group-hover:-translate-y-0.5 bg-gray-100",
          categoryColorClass
        )}
      >
        {/* Course Image */}
        <div className="relative aspect-video overflow-hidden">
          <CourseImage
            src={course.imageUrl}
            alt={course.title}
            fallbackLabel={shortCatName || categoryName || course.title}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
          {/* Completed badge for finished unlocked courses */}
          {!isLocked && isCompleted && (
            <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </div>
          )}
          {/* FREE badge shown only to free-tier users on free sample courses */}
          {!isLocked && !hasPaidAccess && (
            <div
              data-testid="course-free-badge"
              className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold bg-green-500 text-white shadow-lg animate-pulse"
            >
              FREE
            </div>
          )}
        </div>

        {/* Title and Category */}
        <div className="p-4">
          <h3 className="font-bold text-slate-600 group-hover:text-slate-900 transition-colors mb-2 line-clamp-2">
            {course.title}
          </h3>

          {/* Number of chapters */}
          <div className="mt-2 flex items-center gap-x-2 text-sm text-slate-600">
            <BookOpen className="h-4 w-4" />
            <span>
              {chapterCount} {chapterCount === 1 ? "Chapter" : "Chapters"}
            </span>
          </div>

          <div className="mt-4">
            {isLocked ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 bg-gray-500 group-hover:bg-gray-600 text-white rounded transition-colors">
                <Lock className="w-4 h-4" />
                Upgrade to View
              </span>
            ) : (
              <span
                data-testid="start-course"
                className={cn(
                  "inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 text-white rounded transition-colors shadow-sm",
                  buttonStyle
                )}
              >
                {buttonLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
