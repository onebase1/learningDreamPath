import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCourses } from "@/actions/get-courses";
import { SearchInput } from "@/components/search-input";
import { ProfessionSelector } from "./_components/profession-selector";
import { StatsBanner } from "./_components/stats-banner";
import { CoursesList } from "../search/_components/courses-list";

interface BrowsePageProps {
  searchParams: {
    title?: string;
    categoryId?: string;
    profession?: string;
  };
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
  const { userId } = await auth();
  if (!userId) {
    return redirect("/sign-in");
  }

  // Get user's profession for default selection
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { profession: true }
  });

  // Use selected profession or user's default profession
  const selectedProfession = searchParams.profession || user?.profession || 'all';

  // Get categories for the selected profession
  const categories = await db.category.findMany({
    where: {
      OR: [
        { profession: selectedProfession },
        { profession: 'all' },
        { profession: null }
      ]
    },
    orderBy: { name: "asc" }
  });

  // Get courses filtered by profession
  const courses = await getCourses({
    userId,
    title: searchParams.title,
    categoryId: searchParams.categoryId,
    profession: selectedProfession === 'all' ? undefined : selectedProfession,
  });

  // Count courses by profession for stats
  const allCourses = await db.course.count({
    where: { isPublished: true }
  });

  const nursingCourses = await db.course.count({
    where: {
      isPublished: true,
      category: {
        OR: [
          { profession: 'nursing' },
          { profession: 'all' }
        ]
      }
    }
  });

  const medicineCourses = await db.course.count({
    where: {
      isPublished: true,
      category: {
        OR: [
          { profession: 'medicine' },
          { profession: 'all' }
        ]
      }
    }
  });

  const veterinaryCourses = await db.course.count({
    where: {
      isPublished: true,
      category: {
        OR: [
          { profession: 'veterinary' },
          { profession: 'all' }
        ]
      }
    }
  });

  const professionStats = {
    all: allCourses,
    nursing: nursingCourses,
    medicine: medicineCourses,
    veterinary: veterinaryCourses
  };

  return (
    <div className="mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          OET Mock Exam
        </h1>
        <p className="text-lg text-gray-600 mb-6">
          Occupational English Test practice for healthcare professionals
        </p>

        {/* Stats */}
        <StatsBanner
          totalCourses={allCourses}
          totalProfessions={3}
          mockExams={true}
        />
      </div>

      {/* Profession Selector */}
      <ProfessionSelector 
        selectedProfession={selectedProfession}
        professionStats={professionStats}
      />

      {/* Search Bar */}
      <div className="mb-6">
        <SearchInput />
      </div>

      {/* Courses List */}
      <div className="mt-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">
          All Available Courses
        </h2>
        <div className="flex justify-between items-center mb-4">
          <div className="text-sm text-gray-500">
            Showing {courses.length} courses for {selectedProfession === 'all' ? 'all professions' : selectedProfession}
          </div>
          <div className="text-sm text-gray-500">
            {courses.filter(course => !course.locked).length} courses available
          </div>
        </div>
        <CoursesList items={courses} />
      </div>
    </div>
  );
}
