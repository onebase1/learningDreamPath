"use client";

import { useState, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryColor, getShortCategoryName } from "@/lib/get-category-color";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
}

interface Chapter {
  id: string;
  title: string;
  position: number;
}

interface Course {
  id: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  category: Category | null;
  chapters: Chapter[];
}

interface CourseShowcaseProps {
  courses: Course[];
}

// Memoized course card component for better performance
const CourseCard = React.memo(({ course, onTryFree }: { course: Course; onTryFree: (course: Course) => void }) => {
  const categoryName = course.category?.name || "";
  const categoryColorClass = getCategoryColor(categoryName);
  const shortCatName = getShortCategoryName(categoryName);
  const chapterCount = course.chapters.length;

  const handleTryFree = useCallback(() => {
    onTryFree(course);
  }, [course, onTryFree]);

  return (
    <div className={cn(
      "group relative bg-white rounded-xl shadow-lg overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1",
      "border-2 border-transparent hover:border-indigo-200"
    )}>
      {/* Course Image */}
      <div className="relative aspect-video overflow-hidden">
        {course.imageUrl ? (
          <Image
            src={course.imageUrl}
            alt={course.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={false}
            quality={85}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
            <BookOpen className="h-12 w-12 text-indigo-400" />
          </div>
        )}
        
        {/* Category Badge */}
        <div className={cn(
          "absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold text-gray-700",
          categoryColorClass
        )}>
          {shortCatName}
        </div>

        {/* Play Button Overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="bg-white rounded-full p-3 shadow-lg">
              <Play className="h-6 w-6 text-indigo-600 ml-1" />
            </div>
          </div>
        </div>
      </div>

      {/* Course Content */}
      <div className="p-6">
        <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2 group-hover:text-indigo-600 transition-colors">
          {course.title}
        </h3>
        
        {course.description && (
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {course.description}
          </p>
        )}

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center text-sm text-gray-500">
            <BookOpen className="h-4 w-4 mr-1" />
            <span>{chapterCount} lessons</span>
          </div>
          <div className="text-sm font-semibold text-emerald-600">
            2 free lessons
          </div>
        </div>

        <Button 
          onClick={handleTryFree}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
        >
          Try Free
        </Button>
      </div>
    </div>
  );
});

CourseCard.displayName = 'CourseCard';

export default function CourseShowcaseOptimized({ courses }: CourseShowcaseProps) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleTryFree = useCallback((course: Course) => {
    setSelectedCourse(course);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedCourse(null);
  }, []);

  // Memoize the course cards to prevent unnecessary re-renders
  const courseCards = useMemo(() => 
    courses.map((course) => (
      <CourseCard
        key={course.id}
        course={course}
        onTryFree={handleTryFree}
      />
    )), [courses, handleTryFree]
  );

  if (!courses.length) {
    return (
      <section id="courses" className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Try Our Courses Free
          </h2>
          <p className="text-xl text-gray-600 mb-12">
            No courses available at the moment. Check back soon!
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section id="courses" className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Try Our Courses Free
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Get started with 2 free lessons from each course. Experience our expert-designed OET preparation materials before committing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {courseCards}
          </div>

          <div className="text-center mt-12">
            <p className="text-gray-600 mb-4">
              Ready for full access to all courses and features?
            </p>
            <Link href="/sign-up">
              <Button 
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors duration-200"
              >
                Sign Up Now
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Modal would go here - keeping existing modal code */}
    </>
  );
}
