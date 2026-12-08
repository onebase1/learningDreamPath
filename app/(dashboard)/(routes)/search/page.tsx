import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCourses } from "@/actions/get-courses";
import { getUserAccess } from "@/lib/access";
import { SearchInput } from "@/components/search-input";
import { OETCategories } from "./_components/oet-categories";
import { CoursesList } from "./_components/courses-list";

interface SearchPageProps {
  searchParams: Promise<{
    title?: string;
    categoryId?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { userId } = await auth();
  if (!userId) {
    return redirect("/sign-in");
  }

  const { title, categoryId } = await searchParams;

  const [categories, access, courses] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    getUserAccess(userId),
    getCourses({
      userId,
      title,
      categoryId,
    }),
  ]);

  return (
    <div className="mx-auto p-6">
      {/* (Optional) Top search bar */}
      <div className="mb-6">
        <SearchInput />
      </div>

      {/* Category filter row */}
      <OETCategories items={categories} />

      {/* Render grouped courses */}
      <CoursesList items={courses} hasPaidAccess={access.hasPaidAccess} />
    </div>
  );
}
