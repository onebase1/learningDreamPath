/**
 * Migrates legacy dreampath-platform.com Course.imageUrl entries (and any null
 * course thumbnails) to local static files under /images/courses/.
 *
 * - Always verifies target files exist on disk under public/ before writing.
 * - Saves a JSON backup of all affected rows to scripts/backups/ (gitignored)
 *   before applying live updates.
 *
 * Usage:
 *   npx tsx scripts/migrate-course-images.ts --dry-run
 *   npx tsx scripts/migrate-course-images.ts
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const isDryRun = process.argv.includes("--dry-run");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const FILENAME_MAP: Record<string, string> = {
  "reading-a.jpg": "/images/courses/reading-a.jpg",
  "reading-bc.jpg": "/images/courses/reading-bc.jpg",
  "1.jpg": "/images/courses/listening.jpg",
  "2.jpg": "/images/courses/writing.jpg",
  "3.jpg": "/images/courses/speaking.jpg",
};

const NULL_CATEGORY_MAP: Record<string, string> = {
  listening: "/images/courses/listening.jpg",
  reading: "/images/courses/reading-bc.jpg",
  writing: "/images/courses/writing.jpg",
  speaking: "/images/courses/speaking.jpg",
};

function resolveNewImageUrl(
  imageUrl: string | null,
  categoryName: string | null | undefined,
  title: string
): string | null {
  if (imageUrl && imageUrl.toLowerCase().includes("dreampath-platform.com")) {
    const filename = path.basename(imageUrl.split("?")[0]).toLowerCase();
    return FILENAME_MAP[filename] ?? null;
  }

  if (!imageUrl || imageUrl.trim() === "") {
    if (title.toLowerCase().includes("part a")) {
      return "/images/courses/reading-a.jpg";
    }
    const catKey = (categoryName ?? "").toLowerCase().trim();
    return NULL_CATEGORY_MAP[catKey] ?? "/images/courses/listening.jpg";
  }

  return null;
}

async function main() {
  console.log(
    `=== Course Image Migration (${isDryRun ? "DRY RUN" : "LIVE UPDATE"}) ===`
  );

  // Verify every target file exists on disk under public/
  const requiredTargets = new Set([
    ...Object.values(FILENAME_MAP),
    ...Object.values(NULL_CATEGORY_MAP),
  ]);
  const missingFiles: string[] = [];
  for (const relUrl of requiredTargets) {
    const diskPath = path.join(process.cwd(), "public", relUrl.replace(/^\//, ""));
    if (!fs.existsSync(diskPath)) {
      missingFiles.push(diskPath);
    }
  }
  if (missingFiles.length > 0) {
    throw new Error(
      `Missing target image file(s) on disk:\n  - ${missingFiles.join("\n  - ")}`
    );
  }

  const courses = await prisma.course.findMany({
    select: {
      id: true,
      title: true,
      imageUrl: true,
      targetProfession: true,
      isPublished: true,
      category: { select: { name: true } },
    },
    orderBy: { title: "asc" },
  });

  const planned: Array<{
    id: string;
    title: string;
    category: string | null;
    oldImageUrl: string | null;
    newImageUrl: string;
  }> = [];

  for (const course of courses) {
    const nextUrl = resolveNewImageUrl(
      course.imageUrl,
      course.category?.name,
      course.title
    );
    if (nextUrl && nextUrl !== course.imageUrl) {
      planned.push({
        id: course.id,
        title: course.title,
        category: course.category?.name ?? null,
        oldImageUrl: course.imageUrl,
        newImageUrl: nextUrl,
      });
    }
  }

  // Group summary
  const byMapping = new Map<string, number>();
  for (const p of planned) {
    const key = `${p.oldImageUrl ?? "(null)"} -> ${p.newImageUrl}`;
    byMapping.set(key, (byMapping.get(key) ?? 0) + 1);
  }

  console.log(`Total courses inspected: ${courses.length}`);
  console.log(`Rows to update: ${planned.length}`);
  for (const [k, count] of byMapping.entries()) {
    console.log(`  [${count}x] ${k}`);
  }

  if (planned.length === 0) {
    console.log("Nothing to update.");
    return;
  }

  if (isDryRun) {
    console.log("\nDry run complete — no database rows were modified.");
    return;
  }

  // Back up affected rows to gitignored scripts/backups/
  const backupDir = path.join(process.cwd(), "scripts", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(
    backupDir,
    `course-images-backup-${stamp}.json`
  );
  fs.writeFileSync(
    backupPath,
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        affectedCount: planned.length,
        rows: planned,
      },
      null,
      2
    ),
    "utf8"
  );
  console.log(`\nBackup written to: ${backupPath}`);

  // Apply updates inside a single transaction
  await prisma.$transaction(
    planned.map((row) =>
      prisma.course.update({
        where: { id: row.id },
        data: { imageUrl: row.newImageUrl },
      })
    )
  );

  const remainingLegacy = await prisma.course.count({
    where: { imageUrl: { contains: "dreampath-platform.com", mode: "insensitive" } },
  });
  const remainingNull = await prisma.course.count({
    where: { OR: [{ imageUrl: null }, { imageUrl: "" }] },
  });

  console.log(`Updated ${planned.length} Course.imageUrl rows successfully.`);
  console.log(`Remaining dreampath-platform.com rows: ${remainingLegacy}`);
  console.log(`Remaining null/empty Course.imageUrl rows: ${remainingNull}`);
}

main()
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
