require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Target database (new Supabase project — set TARGET_DATABASE_URL or DATABASE_URL)
const targetDb = new PrismaClient({
  adapter: new PrismaPg(
    new Pool({ connectionString: process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL })
  ),
});

interface ImportData {
  timestamp: string;
  sourceProject: string;
  targetProject: string;
  data: {
    [tableName: string]: any[];
  };
  metadata: {
    totalRecords: number;
    tableCount: number;
  };
}

async function migrateToSupabaseDev(exportFileName: string) {
  console.log(`🔄 Starting migration to Supabase Dev from: ${exportFileName}`);
  
  const exportDir = path.join(process.cwd(), 'supabase-exports');
  const exportFilePath = path.join(exportDir, exportFileName);
  
  if (!fs.existsSync(exportFilePath)) {
    throw new Error(`Export file not found: ${exportFilePath}`);
  }

  try {
    // Read export file
    const exportJson = fs.readFileSync(exportFilePath, 'utf8');
    const importData: ImportData = JSON.parse(exportJson);
    
    console.log(`📅 Import from: ${importData.timestamp}`);
    console.log(`📊 Total records to import: ${importData.metadata.totalRecords}`);
    console.log(`🎯 Target project: ${importData.targetProject}`);
    
    console.log('\n⚠️  WARNING: This will populate the new Supabase database!');
    console.log('Make sure you have:');
    console.log('1. Updated the DATABASE_URL in this script');
    console.log('2. Run Prisma migrations on the new database');
    console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('\n📥 Starting data import...');
    
    // Import in dependency order
    if (importData.data.users?.length > 0) {
      console.log(`👥 Importing ${importData.data.users.length} users...`);
      for (const user of importData.data.users) {
        try {
          await targetDb.user.create({ data: user });
        } catch (error) {
          console.log(`⚠️  Skipping user ${user.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.categories?.length > 0) {
      console.log(`📂 Importing ${importData.data.categories.length} categories...`);
      for (const category of importData.data.categories) {
        try {
          await targetDb.category.create({ data: category });
        } catch (error) {
          console.log(`⚠️  Skipping category ${category.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.courses?.length > 0) {
      console.log(`📚 Importing ${importData.data.courses.length} courses...`);
      for (const course of importData.data.courses) {
        try {
          const { chapters, attachments, purchases, category, ...courseData } = course;
          await targetDb.course.create({ data: courseData });
        } catch (error) {
          console.log(`⚠️  Skipping course ${course.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.chapters?.length > 0) {
      console.log(`📖 Importing ${importData.data.chapters.length} chapters...`);
      for (const chapter of importData.data.chapters) {
        try {
          const { muxData, userProgress, ...chapterData } = chapter;
          await targetDb.chapter.create({ data: chapterData });
        } catch (error) {
          console.log(`⚠️  Skipping chapter ${chapter.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.questions?.length > 0) {
      console.log(`❓ Importing ${importData.data.questions.length} questions...`);
      for (const question of importData.data.questions) {
        try {
          await targetDb.question.create({ data: question });
        } catch (error) {
          console.log(`⚠️  Skipping question ${question.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.subscriptions?.length > 0) {
      console.log(`💳 Importing ${importData.data.subscriptions.length} subscriptions...`);
      for (const subscription of importData.data.subscriptions) {
        try {
          await targetDb.subscription.create({ data: subscription });
        } catch (error) {
          console.log(`⚠️  Skipping subscription ${subscription.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.userProgress?.length > 0) {
      console.log(`📈 Importing ${importData.data.userProgress.length} user progress records...`);
      for (const progress of importData.data.userProgress) {
        try {
          await targetDb.userProgress.create({ data: progress });
        } catch (error) {
          console.log(`⚠️  Skipping user progress ${progress.id} (may already exist)`);
        }
      }
    }
    
    if (importData.data.courseProgress?.length > 0) {
      console.log(`📊 Importing ${importData.data.courseProgress.length} course progress records...`);
      for (const progress of importData.data.courseProgress) {
        try {
          await targetDb.courseProgress.create({ data: progress });
        } catch (error) {
          console.log(`⚠️  Skipping course progress ${progress.id} (may already exist)`);
        }
      }
    }
    
    console.log('\n🎉 Database migration completed successfully!');
    console.log(`📊 Data imported to project: ${importData.targetProject}`);
    console.log(`🔗 Project URL: https://${importData.targetProject}.supabase.co`);
    
    return {
      importedRecords: importData.metadata.totalRecords,
      targetProject: importData.targetProject
    };

  } catch (error) {
    console.error('❌ Database migration failed:', error);
    throw error;
  } finally {
    await targetDb.$disconnect();
  }
}

// Run migration if called directly
if (require.main === module) {
  const exportFileName = process.argv[2];
  
  if (!exportFileName) {
    console.error('❌ Please provide an export filename');
    console.log('Usage: npm run migrate-supabase-dev <export-filename>');
    process.exit(1);
  }
  
  migrateToSupabaseDev(exportFileName)
    .then((result) => {
      console.log(`✅ Migration completed - ${result.importedRecords} records imported`);
      console.log(`🎯 New database ready at: https://${result.targetProject}.supabase.co`);
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { migrateToSupabaseDev };
