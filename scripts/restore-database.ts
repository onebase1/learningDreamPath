require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })),
});

interface BackupData {
  timestamp: string;
  tables: {
    [tableName: string]: any[];
  };
  metadata: {
    totalRecords: number;
    tableCount: number;
    backupSize: string;
  };
}

async function restoreDatabaseBackup(backupFileName: string) {
  console.log(`🔄 Starting database restore from: ${backupFileName}`);
  
  const backupDir = path.join(process.cwd(), 'backups');
  const backupFilePath = path.join(backupDir, backupFileName);
  
  if (!fs.existsSync(backupFilePath)) {
    throw new Error(`Backup file not found: ${backupFilePath}`);
  }

  try {
    // Read backup file
    const backupJson = fs.readFileSync(backupFilePath, 'utf8');
    const backup: BackupData = JSON.parse(backupJson);
    
    console.log(`📅 Backup from: ${backup.timestamp}`);
    console.log(`📊 Total records to restore: ${backup.metadata.totalRecords}`);
    
    // Confirm restore
    console.log('\n⚠️  WARNING: This will DELETE all existing data and replace it with backup data!');
    console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('\n🗑️ Clearing existing data...');
    
    // Delete in reverse dependency order
    await prisma.userProgress.deleteMany();
    await prisma.muxData.deleteMany();
    await prisma.attachment.deleteMany();
    await prisma.purchase.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.chapter.deleteMany();
    await prisma.course.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
    
    console.log('✅ Existing data cleared');
    
    console.log('\n📥 Restoring data...');
    
    // Restore in dependency order
    if (backup.tables.users?.length > 0) {
      console.log(`👥 Restoring ${backup.tables.users.length} users...`);
      for (const user of backup.tables.users) {
        await prisma.user.create({ data: user });
      }
    }
    
    if (backup.tables.categories?.length > 0) {
      console.log(`📂 Restoring ${backup.tables.categories.length} categories...`);
      for (const category of backup.tables.categories) {
        const { courses, ...categoryData } = category;
        await prisma.category.create({ data: categoryData });
      }
    }
    
    if (backup.tables.courses?.length > 0) {
      console.log(`📚 Restoring ${backup.tables.courses.length} courses...`);
      for (const course of backup.tables.courses) {
        const { chapters, attachments, purchases, category, ...courseData } = course;
        await prisma.course.create({ data: courseData });
      }
    }
    
    if (backup.tables.chapters?.length > 0) {
      console.log(`📖 Restoring ${backup.tables.chapters.length} chapters...`);
      for (const chapter of backup.tables.chapters) {
        const { muxData, userProgress, ...chapterData } = chapter;
        await prisma.chapter.create({ data: chapterData });
      }
    }
    
    if (backup.tables.muxData?.length > 0) {
      console.log(`🎥 Restoring ${backup.tables.muxData.length} mux data records...`);
      for (const mux of backup.tables.muxData) {
        await prisma.muxData.create({ data: mux });
      }
    }
    
    if (backup.tables.attachments?.length > 0) {
      console.log(`📎 Restoring ${backup.tables.attachments.length} attachments...`);
      for (const attachment of backup.tables.attachments) {
        await prisma.attachment.create({ data: attachment });
      }
    }
    
    if (backup.tables.purchases?.length > 0) {
      console.log(`🛒 Restoring ${backup.tables.purchases.length} purchases...`);
      for (const purchase of backup.tables.purchases) {
        await prisma.purchase.create({ data: purchase });
      }
    }
    
    if (backup.tables.subscriptions?.length > 0) {
      console.log(`💳 Restoring ${backup.tables.subscriptions.length} subscriptions...`);
      for (const subscription of backup.tables.subscriptions) {
        await prisma.subscription.create({ data: subscription });
      }
    }
    
    if (backup.tables.userProgress?.length > 0) {
      console.log(`📈 Restoring ${backup.tables.userProgress.length} user progress records...`);
      for (const progress of backup.tables.userProgress) {
        await prisma.userProgress.create({ data: progress });
      }
    }
    
    console.log('\n🎉 Database restore completed successfully!');
    console.log(`📊 Total records restored: ${backup.metadata.totalRecords}`);
    
    return {
      restoredRecords: backup.metadata.totalRecords,
      backupTimestamp: backup.timestamp
    };

  } catch (error) {
    console.error('❌ Database restore failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run restore if called directly
if (require.main === module) {
  const backupFileName = process.argv[2];
  
  if (!backupFileName) {
    console.error('❌ Please provide a backup filename');
    console.log('Usage: npm run restore-backup <backup-filename>');
    process.exit(1);
  }
  
  restoreDatabaseBackup(backupFileName)
    .then((result) => {
      console.log(`✅ Restore process completed - ${result.restoredRecords} records restored`);
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Restore process failed:', error);
      process.exit(1);
    });
}

module.exports = { restoreDatabaseBackup };
