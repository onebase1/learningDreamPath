import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

dotenv.config();

const prisma = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })),
});

async function main() {
  const exportFile =
    process.argv[2] || "supabase-export-2025-07-12T05-05-19-474Z.json";
  const filePath = path.isAbsolute(exportFile)
    ? exportFile
    : path.join(process.cwd(), "supabase-exports", exportFile);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Export file not found: ${filePath}`);
  }

  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const data = raw.data;

  console.log(`Importing from ${filePath}...`);

  if (data.users?.length) {
    const res = await prisma.user.createMany({
      data: data.users,
      skipDuplicates: true,
    });
    console.log(`User: inserted ${res.count} (source: ${data.users.length})`);
  }

  if (data.categories?.length) {
    const res = await prisma.category.createMany({
      data: data.categories,
      skipDuplicates: true,
    });
    console.log(`Category: inserted ${res.count} (source: ${data.categories.length})`);
  }

  if (data.courses?.length) {
    const cleanCourses = data.courses.map((c: any) => {
      const { chapters, attachments, purchases, category, ...rest } = c;
      return rest;
    });
    const res = await prisma.course.createMany({
      data: cleanCourses,
      skipDuplicates: true,
    });
    console.log(`Course: inserted ${res.count} (source: ${cleanCourses.length})`);
  }

  if (data.chapters?.length) {
    const cleanChapters = data.chapters.map((ch: any) => {
      const { muxData, userProgress, ...rest } = ch;
      return rest;
    });
    const res = await prisma.chapter.createMany({
      data: cleanChapters,
      skipDuplicates: true,
    });
    console.log(`Chapter: inserted ${res.count} (source: ${cleanChapters.length})`);
  }

  if (data.questions?.length) {
    // Batch in groups of 250 for reliable pgbouncer performance
    let inserted = 0;
    for (let i = 0; i < data.questions.length; i += 250) {
      const slice = data.questions.slice(i, i + 250);
      const res = await prisma.question.createMany({
        data: slice,
        skipDuplicates: true,
      });
      inserted += res.count;
    }
    console.log(`Question: inserted ${inserted} (source: ${data.questions.length})`);
  }

  if (data.subscriptions?.length) {
    const cleanSubs = data.subscriptions.map((s: any) => ({
      ...s,
      planId: (s.planId || "FREE").toUpperCase(),
      stripeSubscriptionId: s.stripeSubscriptionId || null,
    }));
    const res = await prisma.subscription.createMany({
      data: cleanSubs,
      skipDuplicates: true,
    });
    console.log(`Subscription: inserted ${res.count} (source: ${cleanSubs.length})`);
  }

  if (data.userProgress?.length) {
    const res = await prisma.userProgress.createMany({
      data: data.userProgress,
      skipDuplicates: true,
    });
    console.log(`UserProgress: inserted ${res.count} (source: ${data.userProgress.length})`);
  }

  if (data.courseProgress?.length) {
    const res = await prisma.courseProgress.createMany({
      data: data.courseProgress,
      skipDuplicates: true,
    });
    console.log(`CourseProgress: inserted ${res.count} (source: ${data.courseProgress.length})`);
  }

  const counts = {
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    courses: await prisma.course.count(),
    chapters: await prisma.chapter.count(),
    questions: await prisma.question.count(),
    subscriptions: await prisma.subscription.count(),
    userProgress: await prisma.userProgress.count(),
    courseProgress: await prisma.courseProgress.count(),
  };

  console.log("\nFinal verified table counts:", JSON.stringify(counts, null, 2));
}

main()
  .catch((err) => {
    console.error("Import failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
