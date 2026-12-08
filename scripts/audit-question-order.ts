/**
 * Read-only audit script: inspects question ordering, questionNumber, section,
 * section_order, and createdAt across ALL Listening & Reading chapters in the DB,
 * and checks for ordering mismatches vs default (unordered) Postgres return order.
 *
 * Usage: npx tsx scripts/audit-question-order.ts
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    select: {
      id: true,
      title: true,
      category: { select: { name: true } },
      chapters: {
        where: { isPublished: true },
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          position: true,
          partType: true,
          videoUrl: true,
          // Deliberately fetch UNORDERED (same as actions/get-chapter.ts!)
          questions: {
            select: {
              id: true,
              questionNumber: true,
              section: true,
              section_order: true,
              subtopic: true,
              question: true,
              createdAt: true,
            },
          },
        },
      },
    },
    orderBy: [{ category: { name: "asc" } }, { title: "asc" }],
  });

  let totalChaptersWithQuestions = 0;
  let chaptersWithQuestionNumber = 0;
  let chaptersOutOfOrderByQNum = 0;
  let chaptersOutOfOrderBySectionOrder = 0;
  let chaptersOutOfOrderByCreatedAt = 0;

  const criticalMismatches: string[] = [];

  for (const course of courses) {
    const cat = course.category?.name ?? "Unknown";
    for (const ch of course.chapters) {
      if (ch.questions.length <= 1) continue;
      totalChaptersWithQuestions++;

      const qNums = ch.questions.map((q) => q.questionNumber);
      const secOrders = ch.questions.map((q) => q.section_order);
      const sections = ch.questions.map((q) => q.section);
      const hasQNums = qNums.some((n) => n !== null);
      const hasAllQNums = qNums.every((n) => n !== null);
      const hasSecOrder = secOrders.some((n) => n !== null);

      if (hasQNums) chaptersWithQuestionNumber++;

      // Check if unordered result differs from questionNumber asc
      const isSortedByQNum =
        !hasAllQNums ||
        qNums.every((n, i) => i === 0 || (n as number) >= (qNums[i - 1] as number));

      // Check if unordered result differs from (section asc, section_order asc)
      const isSortedBySec =
        !hasSecOrder ||
        ch.questions.every((q, i) => {
          if (i === 0) return true;
          const prev = ch.questions[i - 1];
          const sA = prev.section ?? 0;
          const sB = q.section ?? 0;
          if (sB !== sA) return sB > sA;
          return (q.section_order ?? 0) >= (prev.section_order ?? 0);
        });

      const isSortedByCreated = ch.questions.every(
        (q, i) => i === 0 || q.createdAt.getTime() >= ch.questions[i - 1].createdAt.getTime()
      );

      if (!isSortedByQNum) chaptersOutOfOrderByQNum++;
      if (!isSortedBySec) chaptersOutOfOrderBySectionOrder++;
      if (!isSortedByCreated) chaptersOutOfOrderByCreatedAt++;

      if (!isSortedByQNum || !isSortedBySec || (cat === "Listening" && ch.position === 3)) {
        const tag = !isSortedByQNum
          ? "CRITICAL_QNUM_OUT_OF_ORDER"
          : !isSortedBySec
          ? "CRITICAL_SEC_OUT_OF_ORDER"
          : "LISTENING_PART_B_CHECK";

        criticalMismatches.push(
          `[${tag}] ${cat} | "${course.title}" | ch pos=${ch.position} ("${ch.title}") | count=${ch.questions.length}` +
            `\n   questionNumber seq: [${qNums.join(", ")}]` +
            `\n   section/order seq : [${ch.questions.map((q) => `${q.section ?? "-"}:${q.section_order ?? "-"}`).join(", ")}]` +
            `\n   createdAt sorted? : ${isSortedByCreated}`
        );
      }
    }
  }

  console.log("=== QUESTION ORDERING AUDIT REPORT ===");
  console.log(`Chapters with >1 question             : ${totalChaptersWithQuestions}`);
  console.log(`Chapters with questionNumber set      : ${chaptersWithQuestionNumber}`);
  console.log(`Out-of-order by questionNumber (live) : ${chaptersOutOfOrderByQNum}`);
  console.log(`Out-of-order by section_order (live)  : ${chaptersOutOfOrderBySectionOrder}`);
  console.log(`Out-of-order by createdAt (live)      : ${chaptersOutOfOrderByCreatedAt}`);

  console.log("\n=== DETAILED LISTENING PART B & MISMATCHES ===");
  for (const m of criticalMismatches) {
    console.log(m);
  }

  // Also print full detail for Listening Mock Test 1 (Nursing) Part B & Part C
  const sample = courses.find((c) => c.title.includes("Listening Mock Test 1"));
  if (sample) {
    console.log(`\n=== SAMPLE FULL DETAIL: ${sample.title} ===`);
    for (const ch of sample.chapters) {
      console.log(`Chapter pos=${ch.position} title="${ch.title}" videoUrl=${ch.videoUrl}`);
      ch.questions.forEach((q, idx) => {
        console.log(
          `  idx=${idx} qNum=${q.questionNumber} sec=${q.section} secOrd=${q.section_order} created=${q.createdAt.toISOString()} sub="${(q.subtopic ?? "").slice(0, 45)}" q="${q.question.slice(0, 60).replace(/\s+/g, " ")}"`
        );
      });
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
