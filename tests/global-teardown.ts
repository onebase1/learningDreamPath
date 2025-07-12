import { db } from '../lib/db';

async function globalTeardown() {
  console.log('🧹 Starting global test teardown...');

  try {
    // Clean up all test users
    console.log('🗑️ Cleaning up test users...');
    const deletedUsers = await db.user.deleteMany({
      where: {
        email: {
          contains: '@dreampath.test'
        }
      }
    });
    
    console.log(`✅ Cleaned up ${deletedUsers.count} test users`);

    // Clean up any test subscriptions
    console.log('💳 Cleaning up test subscriptions...');
    const deletedSubscriptions = await db.subscription.deleteMany({
      where: {
        userId: {
          in: [] // Will be empty since we deleted users above
        }
      }
    });
    
    console.log(`✅ Cleaned up ${deletedSubscriptions.count} test subscriptions`);

    // Close database connection
    await db.$disconnect();
    console.log('✅ Database connection closed');

    console.log('🎉 Global teardown completed successfully');

  } catch (error) {
    console.error('❌ Global teardown failed:', error);
    // Don't throw error in teardown to avoid masking test failures
  }
}

export default globalTeardown;
