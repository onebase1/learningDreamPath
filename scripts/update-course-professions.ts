// Script to update existing courses with profession targeting
// Run with: npx tsx scripts/update-course-professions.ts

import { db } from "../lib/db";

async function updateCourseProfessions() {
  console.log("🔍 Analyzing existing courses...");

  try {
    // Get all published courses
    const courses = await db.course.findMany({
      where: { isPublished: true },
      include: {
        category: true,
        chapters: {
          where: { isPublished: true },
          select: { id: true }
        }
      },
      orderBy: { createdAt: "asc" }
    });

    console.log(`📊 Found ${courses.length} published courses`);

    // Categorize courses by type
    const coursesByCategory = {
      readingA: courses.filter(c => c.category?.type === "reading-a"),
      readingBC: courses.filter(c => c.category?.type === "reading-bc" || c.category?.type === "reading-complete"),
      listening: courses.filter(c => c.category?.type === "listening"),
      writing: courses.filter(c => c.category?.name?.toLowerCase().includes("writing")),
      speaking: courses.filter(c => c.category?.name?.toLowerCase().includes("speaking")),
      other: courses.filter(c => !["reading-a", "reading-bc", "reading-complete", "listening"].includes(c.category?.type || "") && 
                              !c.category?.name?.toLowerCase().includes("writing") && 
                              !c.category?.name?.toLowerCase().includes("speaking"))
    };

    console.log("\n📋 Course breakdown:");
    console.log(`Reading A: ${coursesByCategory.readingA.length} courses`);
    console.log(`Reading B&C: ${coursesByCategory.readingBC.length} courses`);
    console.log(`Listening: ${coursesByCategory.listening.length} courses`);
    console.log(`Writing: ${coursesByCategory.writing.length} courses`);
    console.log(`Speaking: ${coursesByCategory.speaking.length} courses`);
    console.log(`Other: ${coursesByCategory.other.length} courses`);

    // Update Reading A courses - split 50/50 between nursing and medicine
    console.log("\n🔄 Updating Reading A courses...");
    const readingACourses = coursesByCategory.readingA;
    const halfPoint = Math.ceil(readingACourses.length / 2);
    
    for (let i = 0; i < readingACourses.length; i++) {
      const course = readingACourses[i];
      const profession = i < halfPoint ? "nursing" : "medicine";
      
      await db.course.update({
        where: { id: course.id },
        data: { 
          targetProfession: profession,
          title: course.title.includes("(") ? course.title : `${course.title} (${profession.charAt(0).toUpperCase() + profession.slice(1)})`
        }
      });
      
      console.log(`✅ Updated: ${course.title} → ${profession}`);
    }

    // Update Listening courses - split 50/50 between nursing and medicine
    console.log("\n🔄 Updating Listening courses...");
    const listeningCourses = coursesByCategory.listening;
    const listeningHalfPoint = Math.ceil(listeningCourses.length / 2);
    
    for (let i = 0; i < listeningCourses.length; i++) {
      const course = listeningCourses[i];
      const profession = i < listeningHalfPoint ? "nursing" : "medicine";
      
      await db.course.update({
        where: { id: course.id },
        data: { 
          targetProfession: profession,
          title: course.title.includes("(") ? course.title : `${course.title} (${profession.charAt(0).toUpperCase() + profession.slice(1)})`
        }
      });
      
      console.log(`✅ Updated: ${course.title} → ${profession}`);
    }

    // Update Reading B&C courses - mark as nursing for now, can create medicine versions later
    console.log("\n🔄 Updating Reading B&C courses...");
    for (const course of coursesByCategory.readingBC) {
      await db.course.update({
        where: { id: course.id },
        data: { 
          targetProfession: "nursing",
          title: course.title.includes("(") ? course.title : `${course.title} (Nursing)`
        }
      });
      
      console.log(`✅ Updated: ${course.title} → nursing`);
    }

    // Update Writing courses - mark as nursing for now
    console.log("\n🔄 Updating Writing courses...");
    for (const course of coursesByCategory.writing) {
      await db.course.update({
        where: { id: course.id },
        data: { 
          targetProfession: "nursing",
          title: course.title.includes("(") ? course.title : `${course.title} (Nursing)`
        }
      });
      
      console.log(`✅ Updated: ${course.title} → nursing`);
    }

    // Update Speaking courses - mark as nursing for now
    console.log("\n🔄 Updating Speaking courses...");
    for (const course of coursesByCategory.speaking) {
      await db.course.update({
        where: { id: course.id },
        data: { 
          targetProfession: "nursing",
          title: course.title.includes("(") ? course.title : `${course.title} (Nursing)`
        }
      });
      
      console.log(`✅ Updated: ${course.title} → nursing`);
    }

    // Mark other courses as available to all professions
    console.log("\n🔄 Updating other courses...");
    for (const course of coursesByCategory.other) {
      await db.course.update({
        where: { id: course.id },
        data: { targetProfession: "all" }
      });
      
      console.log(`✅ Updated: ${course.title} → all professions`);
    }

    console.log("\n🎉 Course profession targeting completed!");
    console.log("\n📊 Summary:");
    console.log(`- Reading A: Split between nursing (${halfPoint}) and medicine (${readingACourses.length - halfPoint})`);
    console.log(`- Listening: Split between nursing (${listeningHalfPoint}) and medicine (${listeningCourses.length - listeningHalfPoint})`);
    console.log(`- Reading B&C: ${coursesByCategory.readingBC.length} courses marked as nursing`);
    console.log(`- Writing: ${coursesByCategory.writing.length} courses marked as nursing`);
    console.log(`- Speaking: ${coursesByCategory.speaking.length} courses marked as nursing`);
    console.log(`- Other: ${coursesByCategory.other.length} courses available to all professions`);

  } catch (error) {
    console.error("❌ Error updating courses:", error);
  }
}

// Run the script
updateCourseProfessions()
  .then(() => {
    console.log("✅ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
