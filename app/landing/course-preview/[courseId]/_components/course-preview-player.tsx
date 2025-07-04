"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Lock, Play, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryColor, getShortCategoryName } from "@/lib/get-category-color";
import { cn } from "@/lib/utils";

interface Question {
  id: string;
  question: string;
  answer: string;
  options: any;
  questionNumber: number | null;
}

interface Chapter {
  id: string;
  title: string;
  description?: string | null;
  position: number;
  videoUrl?: string | null;
  imageUrl?: string | null;
  pdfUrl?: string | null;
  questions: Question[];
}

interface Category {
  id: string;
  name: string;
}

interface Course {
  id: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  category: Category | null;
  chapters: Chapter[];
}

interface CoursePreviewPlayerProps {
  course: Course;
}

const UpgradePrompt = ({ course }: { course: Course }) => {
  const handleSignUp = () => {
    // Store course intent for conversion tracking
    localStorage.setItem('courseIntent', JSON.stringify({
      courseId: course.id,
      courseTitle: course.title,
      timestamp: Date.now()
    }));
    
    window.location.href = '/sign-up';
  };

  return (
    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-8 rounded-2xl shadow-xl">
      <div className="text-center">
        <div className="mb-6">
          <Lock className="h-16 w-16 mx-auto mb-4 text-indigo-200" />
          <h2 className="text-3xl font-bold mb-2">
            You've completed the free preview!
          </h2>
          <p className="text-xl text-indigo-100">
            Sign up now to access all {course.title} lessons and unlock your full potential.
          </p>
        </div>

        <div className="bg-white bg-opacity-10 rounded-xl p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">What you'll get with full access:</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-3 text-green-300" />
              <span>Complete course content</span>
            </div>
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-3 text-green-300" />
              <span>Progress tracking</span>
            </div>
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-3 text-green-300" />
              <span>Detailed explanations</span>
            </div>
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-3 text-green-300" />
              <span>Practice exercises</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Button 
            onClick={handleSignUp}
            size="lg"
            className="w-full bg-white text-indigo-600 hover:bg-gray-100 font-bold py-4 px-8 rounded-xl text-lg transition-colors duration-200"
          >
            Sign Up for Full Access
          </Button>
          
          <Link href="/landing">
            <Button 
              variant="outline"
              size="lg"
              className="w-full border-white text-white hover:bg-white hover:text-indigo-600 font-semibold py-4 px-8 rounded-xl text-lg transition-colors duration-200"
            >
              Back to Courses
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

const ChapterContent = ({ chapter }: { chapter: Chapter }) => {
  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {chapter.title}
        </h2>
        {chapter.description && (
          <p className="text-gray-600">
            {chapter.description}
          </p>
        )}
      </div>

      {/* Chapter Image */}
      {chapter.imageUrl && (
        <div className="relative aspect-video mb-6 rounded-lg overflow-hidden">
          <Image
            src={chapter.imageUrl}
            alt={chapter.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 800px"
            priority={true}
            quality={90}
          />
        </div>
      )}

      {/* Video Player */}
      {chapter.videoUrl && (
        <div className="relative aspect-video mb-6 rounded-lg overflow-hidden bg-gray-900">
          <video
            controls
            className="w-full h-full"
            poster={chapter.imageUrl || undefined}
          >
            <source src={chapter.videoUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      )}

      {/* Questions */}
      {chapter.questions.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-900">
            Practice Questions
          </h3>
          {chapter.questions.map((question, index) => (
            <div key={question.id} className="border border-gray-200 rounded-lg p-6">
              <h4 className="font-semibold text-gray-900 mb-4">
                Question {index + 1}: {question.question}
              </h4>
              
              {/* Display options if available */}
              {question.options && typeof question.options === 'object' && (
                <div className="space-y-2 mb-4">
                  {Object.entries(question.options).map(([key, value]) => (
                    <div key={key} className="flex items-center p-3 border border-gray-200 rounded-lg">
                      <span className="font-medium mr-3">{key})</span>
                      <span>{String(value)}</span>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm font-medium text-green-800 mb-1">Answer:</p>
                <p className="text-green-700">{question.answer}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export function CoursePreviewPlayer({ course }: CoursePreviewPlayerProps) {
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);

  const currentChapter = course.chapters[currentChapterIndex];
  const isLastChapter = currentChapterIndex === course.chapters.length - 1;
  const categoryName = course.category?.name || "";
  const categoryColorClass = getCategoryColor(categoryName);
  const shortCatName = getShortCategoryName(categoryName);

  const handleNext = () => {
    if (isLastChapter) {
      setShowUpgradePrompt(true);
    } else {
      setCurrentChapterIndex(currentChapterIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentChapterIndex > 0) {
      setCurrentChapterIndex(currentChapterIndex - 1);
    }
  };

  if (showUpgradePrompt) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full">
          <UpgradePrompt course={course} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/landing" className="flex items-center text-gray-600 hover:text-gray-900 transition-colors">
              <ArrowLeft className="h-5 w-5 mr-2" />
              Back to Courses
            </Link>
            
            <div className={cn(
              "px-3 py-1 rounded-full text-sm font-semibold text-gray-700",
              categoryColorClass
            )}>
              {shortCatName}
            </div>
          </div>
          
          <div className="mt-4">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {course.title}
            </h1>
            <div className="flex items-center text-sm text-gray-500">
              <BookOpen className="h-4 w-4 mr-1" />
              <span>Lesson {currentChapterIndex + 1} of {course.chapters.length}</span>
              <span className="mx-2">•</span>
              <span className="text-emerald-600 font-semibold">Free Preview</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ChapterContent chapter={currentChapter} />

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8">
          <Button
            onClick={handlePrevious}
            disabled={currentChapterIndex === 0}
            variant="outline"
            className="flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          <div className="text-sm text-gray-500">
            {currentChapterIndex + 1} / {course.chapters.length}
          </div>

          <Button
            onClick={handleNext}
            className="flex items-center bg-indigo-600 hover:bg-indigo-700"
          >
            {isLastChapter ? (
              <>
                Unlock Full Course
                <Lock className="h-4 w-4 ml-2" />
              </>
            ) : (
              <>
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
