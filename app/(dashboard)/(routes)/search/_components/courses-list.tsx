"use client";

// We’ll import our CourseCard from a file named "course-card.tsx" in the same folder
import { CourseCard } from "./course-card";

// Match the shape from getCourses:
interface CategoryData {
  name?: string; // or string | null
}

interface CourseItem {
  id: string;
  title: string;
  locked?: boolean; // allow undefined or boolean
  category: CategoryData | null;
  imageUrl?: string | null;
  progress?: number | null;
}

// Groups courses by category name
function groupByCategory(courses: CourseItem[]) {
  const map: Record<string, CourseItem[]> = {};
  for (const c of courses) {
    const catName = c.category?.name || "Uncategorized";
    if (!map[catName]) {
      map[catName] = [];
    }
    map[catName].push(c);
  }
  return map;
}

interface CoursesListProps {
  items: CourseItem[];
  hasPaidAccess?: boolean;
}

export function CoursesList({ items, hasPaidAccess = false }: CoursesListProps) {
  const grouped = groupByCategory(items);

  return (
    <div className="space-y-10 lg:space-y-12">
      {Object.entries(grouped).map(([catName, catCourses], categoryIndex) => {
        // Sort so unlocked come first
        catCourses.sort(
          (a, b) => Number(!!a.locked) - Number(!!b.locked)
          // "!!" forces locked? boolean => true/false => numeric 0/1
        );

        return (
          <div
            key={catName}
            className="animate-in fade-in slide-in-from-bottom duration-700"
            style={{ animationDelay: `${categoryIndex * 200}ms` }}
          >
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">{catName}</h2>
              <div className="flex-1 h-px bg-gradient-to-r from-gray-300 to-transparent"></div>
              <span className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                {catCourses.length} course{catCourses.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7 gap-4 lg:gap-6">
              {catCourses.map((course, courseIndex) => (
                <div
                  key={course.id}
                  className="animate-slide-up"
                  style={{
                    animationDelay: `${(categoryIndex * 200) + (courseIndex * 100)}ms`,
                    animationFillMode: 'both'
                  }}
                >
                  <CourseCard course={course} hasPaidAccess={hasPaidAccess} />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
