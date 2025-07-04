"use client";

import React, { useState } from "react";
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

interface CourseCardProps {
  course: Course;
  onTryFree: (course: Course) => void;
}

const CourseCard = ({ course, onTryFree }: CourseCardProps) => {
  const categoryName = course.category?.name || "";
  const categoryColorClass = getCategoryColor(categoryName);
  const shortCatName = getShortCategoryName(categoryName);
  const chapterCount = course.chapters.length;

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
          onClick={() => onTryFree(course)}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
        >
          Try Free
        </Button>
      </div>
    </div>
  );
};

const CoursePreviewModal = ({ 
  course, 
  isOpen, 
  onClose 
}: { 
  course: Course | null; 
  isOpen: boolean; 
  onClose: () => void; 
}) => {
  if (!isOpen || !course) return null;

  const handleStartFreeLessons = () => {
    // Store course intent in localStorage for conversion tracking
    localStorage.setItem('courseIntent', JSON.stringify({
      courseId: course.id,
      courseTitle: course.title,
      timestamp: Date.now()
    }));

    // Navigate to course preview
    window.location.href = `/landing/course-preview/${course.id}`;
  };

  const handleSignUpForFullAccess = () => {
    // Store course intent in localStorage for conversion tracking
    localStorage.setItem('courseIntent', JSON.stringify({
      courseId: course.id,
      courseTitle: course.title,
      timestamp: Date.now()
    }));

    // Navigate to sign up
    window.location.href = '/sign-up';
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white shadow-lg hover:bg-gray-50 transition-colors"
        >
          <X className="h-5 w-5 text-gray-600" />
        </button>

        {/* Course Image */}
        <div className="relative aspect-video">
          {course.imageUrl ? (
            <Image
              src={course.imageUrl}
              alt={course.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
              <BookOpen className="h-16 w-16 text-indigo-400" />
            </div>
          )}
        </div>

        {/* Modal Content */}
        <div className="p-6">
          <h2 id="modal-title" className="text-2xl font-bold text-gray-900 mb-2">
            {course.title}
          </h2>
          
          {course.description && (
            <p className="text-gray-600 mb-4">
              {course.description}
            </p>
          )}

          <div className="flex items-center mb-6 text-sm text-gray-500">
            <BookOpen className="h-4 w-4 mr-2" />
            <span>{course.chapters.length} total lessons</span>
            <span className="mx-2">•</span>
            <span className="text-emerald-600 font-semibold">2 free lessons</span>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={handleStartFreeLessons}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
            >
              Start Free Lessons
            </Button>
            
            <Button 
              onClick={handleSignUpForFullAccess}
              variant="outline"
              className="w-full border-indigo-600 text-indigo-600 hover:bg-indigo-50 font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
            >
              Sign Up for Full Access
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function CourseShowcase({ courses }: CourseShowcaseProps) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleTryFree = (course: Course) => {
    setSelectedCourse(course);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCourse(null);
  };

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
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onTryFree={handleTryFree}
              />
            ))}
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

      <CoursePreviewModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </>
  );
}
