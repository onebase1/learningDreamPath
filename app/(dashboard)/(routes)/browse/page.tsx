import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCourses } from "@/actions/get-courses";
import { getUserAccess } from "@/lib/access";
import { SearchInput } from "@/components/search-input";
import { ProfessionSelector } from "./_components/profession-selector";
import { StatsBanner } from "./_components/stats-banner";
import { CoursesList } from "../search/_components/courses-list";
import { OETCategories } from "../search/_components/oet-categories";

interface BrowsePageProps {
  searchParams: Promise<{
    title?: string;
    categoryId?: string;
    profession?: string;
  }>;
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
  const { userId } = await auth();
  if (!userId) {
    return redirect("/sign-in");
  }

  const { title, categoryId, profession } = await searchParams;

  // Get user's profession for default selection
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { profession: true }
  });

  // Use selected profession or user's default profession
  const selectedProfession = profession || user?.profession || 'all';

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

  // Get user access state and courses filtered by profession
  const [access, courses] = await Promise.all([
    getUserAccess(userId),
    getCourses({
      userId,
      title,
      categoryId,
      profession: selectedProfession === 'all' ? undefined : selectedProfession,
    }),
  ]);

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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50">
      <div className="w-full max-w-none">
        {/* Header */}
        <div className="text-center py-8 px-4 lg:px-6 xl:px-8 2xl:px-12 bg-white/80 backdrop-blur-sm border-b border-gray-100">
          <div className="w-full">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-4 animate-in fade-in slide-in-from-top duration-700">
              OET Mock Exam
            </h1>
            <p className="text-lg md:text-xl text-gray-600 mb-8 animate-in fade-in slide-in-from-top duration-700 delay-200">
              Occupational English Test practice for healthcare professionals
            </p>

            {/* Stats */}
            <div className="animate-in fade-in slide-in-from-top duration-700 delay-300">
              <StatsBanner
                totalCourses={allCourses}
                totalProfessions={3}
                mockExams={true}
              />
            </div>
          </div>
        </div>

        {/* Profession Selector */}
        <div className="py-8 px-4 animate-in fade-in slide-in-from-bottom duration-700 delay-400">
          <ProfessionSelector
            selectedProfession={selectedProfession}
            professionStats={professionStats}
          />
        </div>

        {/* Search Bar */}
        <div className="px-4 lg:px-6 xl:px-8 2xl:px-12 mb-8 animate-in fade-in slide-in-from-bottom duration-700 delay-500">
          <div className="max-w-2xl mx-auto">
            <SearchInput />
          </div>
        </div>

        {/* OET Categories Filter */}
        <div className="px-4 lg:px-6 xl:px-8 2xl:px-12 mb-8 animate-in fade-in slide-in-from-bottom duration-700 delay-550">
          <div className="w-full">
            <OETCategories items={categories} />
          </div>
        </div>

        {/* Courses List */}
        <div className="px-4 lg:px-6 xl:px-8 2xl:px-12 pb-8 animate-in fade-in slide-in-from-bottom duration-700 delay-600">
          <div className="w-full">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 lg:p-8">
              <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-6 gap-4">
                <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">
                  All Available Courses
                </h2>

                {/* Access Status Badge */}
                {access.hasPaidAccess ? (
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-indigo-600 rounded-full"></div>
                      <span className="text-sm font-medium text-indigo-800">
                        Full Access Active — All playable courses unlocked
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium text-green-800">
                        Free Plan: Sample tests across Reading, Listening &amp; Writing
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
                <div className="text-sm lg:text-base text-gray-600">
                  Showing <span className="font-semibold text-gray-900">{courses.length} courses</span> for{' '}
                  <span className="font-semibold text-blue-600">
                    {selectedProfession === 'all' ? 'all professions' : selectedProfession}
                  </span>
                </div>
                {access.hasPaidAccess ? (
                  <div className="text-sm lg:text-base text-gray-600">
                    <span className="font-semibold text-indigo-600">
                      {courses.filter(course => !course.locked).length} unlocked courses
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-sm lg:text-base">
                    <div className="text-gray-600">
                      <span className="font-semibold text-green-600">
                        {courses.filter(course => !course.locked).length} free sample courses
                      </span>
                    </div>
                    <div className="text-gray-600">
                      <span className="font-semibold text-orange-600">
                        {courses.filter(course => course.locked).length} full-access courses
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <CoursesList items={courses} hasPaidAccess={access.hasPaidAccess} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
