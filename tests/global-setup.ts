import { chromium, FullConfig } from '@playwright/test';
import { db } from '../lib/db';

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting global test setup...');

  try {
    // Test database connection
    console.log('🔗 Testing database connection...');
    await db.$queryRaw`SELECT 1`;
    console.log('✅ Database connection successful');

    // Clean up any existing test data
    console.log('🧹 Cleaning up existing test data...');
    await db.user.deleteMany({
      where: {
        email: {
          contains: '@dreampath.test'
        }
      }
    });
    console.log('✅ Test data cleanup completed');

    // Verify the application is running
    console.log('🌐 Verifying application is accessible...');
    const browser = await chromium.launch();
    const page = await browser.newPage();
    
    const baseURL = config.projects[0].use.baseURL || 'http://localhost:3006';
    
    try {
      await page.goto(`${baseURL}/landing`, { timeout: 30000 });
      console.log('✅ Application is accessible');
    } catch (error) {
      console.error('❌ Application is not accessible:', error);
      throw new Error('Application is not running or not accessible');
    } finally {
      await browser.close();
    }

    // Verify database schema
    console.log('🗄️ Verifying database schema...');
    
    // Check if User table has profession fields
    const userTableInfo = await db.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'User' 
      AND column_name IN ('profession', 'experienceLevel', 'onboardingCompleted')
    `;
    
    if (Array.isArray(userTableInfo) && userTableInfo.length === 3) {
      console.log('✅ User table schema is correct');
    } else {
      console.warn('⚠️ User table schema may be incomplete');
    }

    // Check if Course table has targetProfession field
    const courseTableInfo = await db.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Course' 
      AND column_name = 'targetProfession'
    `;
    
    if (Array.isArray(courseTableInfo) && courseTableInfo.length === 1) {
      console.log('✅ Course table schema is correct');
    } else {
      console.warn('⚠️ Course table schema may be incomplete');
    }

    // Verify we have courses with profession targeting
    const courseCount = await db.course.count({
      where: {
        isPublished: true,
        targetProfession: {
          not: null
        }
      }
    });
    
    console.log(`📚 Found ${courseCount} published courses with profession targeting`);
    
    if (courseCount === 0) {
      console.warn('⚠️ No courses found with profession targeting - tests may fail');
    }

    // Verify we have nursing and medicine courses
    const nursingCourses = await db.course.count({
      where: {
        isPublished: true,
        targetProfession: 'nursing'
      }
    });

    const medicineCourses = await db.course.count({
      where: {
        isPublished: true,
        targetProfession: 'medicine'
      }
    });

    console.log(`🩺 Nursing courses: ${nursingCourses}`);
    console.log(`⚕️ Medicine courses: ${medicineCourses}`);

    if (nursingCourses === 0 || medicineCourses === 0) {
      console.warn('⚠️ Missing profession-specific courses - some tests may fail');
    }

    console.log('🎉 Global setup completed successfully');

  } catch (error) {
    console.error('❌ Global setup failed:', error);
    throw error;
  }
}

export default globalSetup;
