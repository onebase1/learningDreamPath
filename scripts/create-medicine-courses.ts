// Script to create sample medicine courses for testing
// Run with: npx tsx scripts/create-medicine-courses.ts

import { db } from "../lib/db";

async function createMedicineCourses() {
  console.log("🏥 Creating sample medicine courses for testing...");

  try {
    // Get categories
    const categories = await db.category.findMany();
    const writingCategory = categories.find(c => c.name?.toLowerCase().includes("writing"));
    const speakingCategory = categories.find(c => c.name?.toLowerCase().includes("speaking"));
    const readingBCCategory = categories.find(c => c.type === "reading-bc" || c.type === "reading-complete");

    // Create medicine-specific Writing course
    if (writingCategory) {
      const medicineWritingCourse = await db.course.create({
        data: {
          userId: "system", // You might need to use an actual user ID
          title: "OET Writing - Medical Reports (Medicine)",
          description: "Learn to write professional medical reports, referral letters, and clinical documentation for medical doctors.",
          planTier: "FREE",
          targetProfession: "medicine",
          isPublished: true,
          categoryId: writingCategory.id,
          totalQuestions: 10,
          timeLimit: 45,
          attempts: 3,
        }
      });

      // Create sample chapters for medicine writing
      await db.chapter.create({
        data: {
          title: "Medical Report Writing Fundamentals",
          description: "Learn the structure and format of medical reports",
          position: 1,
          isPublished: true,
          isFree: true,
          courseId: medicineWritingCourse.id,
          partType: "writing",
        }
      });

      await db.chapter.create({
        data: {
          title: "Referral Letter Writing",
          description: "Master the art of writing professional referral letters",
          position: 2,
          isPublished: true,
          courseId: medicineWritingCourse.id,
          partType: "writing",
        }
      });

      console.log(`✅ Created: ${medicineWritingCourse.title}`);
    }

    // Create medicine-specific Speaking course
    if (speakingCategory) {
      const medicineSpeakingCourse = await db.course.create({
        data: {
          userId: "system",
          title: "OET Speaking - Doctor-Patient Consultations (Medicine)",
          description: "Practice doctor-patient consultations, medical interviews, and professional communication scenarios.",
          planTier: "FREE",
          targetProfession: "medicine",
          isPublished: true,
          categoryId: speakingCategory.id,
          totalQuestions: 8,
          timeLimit: 20,
          attempts: 3,
        }
      });

      // Create sample chapters for medicine speaking
      await db.chapter.create({
        data: {
          title: "Patient Consultation Basics",
          description: "Learn effective doctor-patient communication techniques",
          position: 1,
          isPublished: true,
          isFree: true,
          courseId: medicineSpeakingCourse.id,
          partType: "speaking",
        }
      });

      await db.chapter.create({
        data: {
          title: "Medical History Taking",
          description: "Practice taking comprehensive medical histories",
          position: 2,
          isPublished: true,
          courseId: medicineSpeakingCourse.id,
          partType: "speaking",
        }
      });

      console.log(`✅ Created: ${medicineSpeakingCourse.title}`);
    }

    // Create medicine-specific Reading B&C course
    if (readingBCCategory) {
      const medicineReadingCourse = await db.course.create({
        data: {
          userId: "system",
          title: "OET Reading B&C - Medical Cases (Medicine)",
          description: "Practice reading comprehension with medical case studies, clinical scenarios, and healthcare documentation.",
          planTier: "FREE",
          targetProfession: "medicine",
          isPublished: true,
          categoryId: readingBCCategory.id,
          totalQuestions: 22,
          timeLimit: 45,
          attempts: 3,
        }
      });

      // Create sample chapters for medicine reading
      await db.chapter.create({
        data: {
          title: "Medical Case Studies - Part B",
          description: "Analyze complex medical cases and clinical scenarios",
          position: 1,
          isPublished: true,
          isFree: true,
          courseId: medicineReadingCourse.id,
          partType: "reading-b",
        }
      });

      await db.chapter.create({
        data: {
          title: "Clinical Documentation - Part C",
          description: "Practice reading and interpreting clinical documentation",
          position: 2,
          isPublished: true,
          courseId: medicineReadingCourse.id,
          partType: "reading-c",
        }
      });

      console.log(`✅ Created: ${medicineReadingCourse.title}`);
    }

    console.log("\n🎉 Medicine courses created successfully!");
    console.log("\n📊 Created courses:");
    console.log("- OET Writing - Medical Reports (Medicine)");
    console.log("- OET Speaking - Doctor-Patient Consultations (Medicine)");
    console.log("- OET Reading B&C - Medical Cases (Medicine)");
    console.log("\nThese courses will only be visible to users who select 'Medicine' as their profession.");

  } catch (error) {
    console.error("❌ Error creating medicine courses:", error);
  }
}

// Run the script
createMedicineCourses()
  .then(() => {
    console.log("✅ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
