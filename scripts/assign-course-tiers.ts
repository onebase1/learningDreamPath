/**
 * Aligns Course.isPublished and Course.planTier with the DreamPath v1 pricing model:
 *  - Unpublishes unplayable 0-question / 0-chapter stub courses so paying students
 *    never open an empty test.
 *  - Sets planTier = "FREE" on 1 flagship sample course per playable skill/profession
 *    (Nursing: 1 Reading Part A, 1 Reading Part BC, 1 Listening [Mock Test 1], 1 Writing;
 *     Medicine: shares Reading Part A + 1 Listening [Mock Test 6]).
 *  - Sets planTier = "PRO" on all remaining playable courses (unlocked by Monthly Flex,
 *    3-Month Exam Pass, or 6-Month Complete Pass).
 *
 * Always writes a JSON backup to gitignored scripts/backups/ before modifying rows.
 *
 * Usage:
 *   npx tsx scripts/assign-course-tiers.ts --dry-run
 *   npx tsx scripts/assign-course-tiers.ts
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { PrismaClient, PlanTier } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const isDryRun = process.argv.includes("--dry-run");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  console.log(
    `=== Course Tier & Stub Cleanup (${isDryRun ? "DRY RUN" : "LIVE UPDATE"}) ===`
  );

  const courses = await prisma.course.findMany({
    select: {
      id: true,
      title: true,
      isPublished: true,
      planTier: true,
      targetProfession: true,
      createdAt: true,
      category: { select: { name: true } },
      chapters: {
        where: { isPublished: true },
        select: {
          id: true,
          pdfUrl: true,
          _count: { select: { questions: true } },
        },
      },
    },
    orderBy: [{ createdAt: "asc" }, { title: "asc" }],
  });

  // Group playable courses by (categoryName, targetProfession) to pick 1 flagship FREE sample each
  const freePicked = new Set<string>();
  const updates: Array<{
    id: string;
    title: string;
    category: string;
    profession: string;
    oldPublished: boolean;
    newPublished: boolean;
    oldTier: PlanTier | null;
    newTier: PlanTier;
    reason: string;
  }> = [];

  // First pass: prefer explicit flagship courses for FREE slots
  const preferredFreeTitles = [
    "Listening Mock Test 1 (Nursing)",
    "Listening Mock Test 6 (Medicine)",
  ];
  const preferredIds = new Set<string>();
  for (const c of courses) {
    if (preferredFreeTitles.includes(c.title)) {
      const cat = c.category?.name ?? "Other";
      const prof = c.targetProfession ?? "all";
      freePicked.add(`${cat}::${prof}`);
      preferredIds.add(c.id);
    }
  }

  // Also ensure the first Reading Part A course with a PDF chapter is FREE
  const firstReadingAWithPdf = courses.find(
    (c) =>
      c.category?.name === "Reading Part A" &&
      c.chapters.some((ch) => Boolean(ch.pdfUrl) && ch._count.questions > 0)
  );
  if (firstReadingAWithPdf) {
    freePicked.add(`Reading Part A::${firstReadingAWithPdf.targetProfession ?? "all"}`);
    preferredIds.add(firstReadingAWithPdf.id);
  }

  for (const c of courses) {
    const cat = c.category?.name ?? "Other";
    const prof = c.targetProfession ?? "all";
    const totalQuestions = c.chapters.reduce(
      (sum, ch) => sum + ch._count.questions,
      0
    );
    const isPlayable = c.chapters.length > 0 && totalQuestions > 0;

    if (!isPlayable) {
      if (c.isPublished) {
        updates.push({
          id: c.id,
          title: c.title,
          category: cat,
          profession: prof,
          oldPublished: c.isPublished,
          newPublished: false,
          oldTier: c.planTier,
          newTier: PlanTier.PRO,
          reason: `Unpublish empty stub (chapters=${c.chapters.length}, questions=${totalQuestions})`,
        });
      }
      continue;
    }

    const bucketKey = `${cat}::${prof}`;
    let targetTier: PlanTier = PlanTier.PRO;
    let reason = "Paid catalog course (PRO)";

    // Keep 1 free sample per playable skill bucket (skip Speaking since only 2 playable exist and AI speaking is paid)
    if (preferredIds.has(c.id)) {
      targetTier = PlanTier.FREE;
      reason = "Flagship FREE sample course";
    } else if (cat !== "Speaking" && !freePicked.has(bucketKey)) {
      freePicked.add(bucketKey);
      targetTier = PlanTier.FREE;
      reason = `1 FREE sample for ${bucketKey}`;
    }

    if (c.planTier !== targetTier || !c.isPublished) {
      updates.push({
        id: c.id,
        title: c.title,
        category: cat,
        profession: prof,
        oldPublished: c.isPublished,
        newPublished: true,
        oldTier: c.planTier,
        newTier: targetTier,
        reason,
      });
    }
  }

  const freeList = updates.filter((u) => u.newPublished && u.newTier === PlanTier.FREE);
  const proList = updates.filter((u) => u.newPublished && u.newTier === PlanTier.PRO);
  const unpubList = updates.filter((u) => !u.newPublished);

  console.log(`Total courses inspected : ${courses.length}`);
  console.log(`Unpublishing stubs      : ${unpubList.length}`);
  for (const u of unpubList) {
    console.log(`  [UNPUB] ${u.category} (${u.profession}) | ${u.title} — ${u.reason}`);
  }
  console.log(`Setting FREE samples    : ${freeList.length}`);
  for (const u of freeList) {
    console.log(`  [FREE ] ${u.category} (${u.profession}) | ${u.title} — ${u.reason}`);
  }
  console.log(`Setting PRO (paid)      : ${proList.length}`);

  if (isDryRun) {
    // Also print courses that stay FREE (already FREE and selected)
    console.log("\nAll FREE published courses after migration:");
    for (const c of courses) {
      const u = updates.find((x) => x.id === c.id);
      const finalPub = u ? u.newPublished : c.isPublished;
      const finalTier = u ? u.newTier : c.planTier;
      if (finalPub && finalTier === PlanTier.FREE) {
        console.log(`  - [${c.category?.name} / ${c.targetProfession}] ${c.title}`);
      }
    }
    console.log("\nDry run complete — no database rows were modified.");
    return;
  }

  const backupDir = path.join(process.cwd(), "scripts", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(backupDir, `course-tiers-backup-${stamp}.json`);
  fs.writeFileSync(
    backupPath,
    JSON.stringify({ createdAt: new Date().toISOString(), updates }, null, 2),
    "utf8"
  );
  console.log(`\nBackup written to: ${backupPath}`);

  await prisma.$transaction(
    updates.map((u) =>
      prisma.course.update({
        where: { id: u.id },
        data: {
          isPublished: u.newPublished,
          planTier: u.newTier,
        },
      })
    )
  );

  const summary = await prisma.course.groupBy({
    by: ["isPublished", "planTier"],
    _count: { _all: true },
  });
  console.log("Post-migration course breakdown:", summary);
}

main()
  .catch((err) => {
    console.error("Failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
