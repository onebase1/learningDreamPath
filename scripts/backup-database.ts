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
  schema: string;
  metadata: {
    totalRecords: number;
    tableCount: number;
    backupSize: string;
  };
}

async function createDatabaseBackup() {
  console.log('🗄️ Starting database backup...');
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(process.cwd(), 'backups');
  
  // Create backups directory if it doesn't exist
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  try {
    const backup: BackupData = {
      timestamp: new Date().toISOString(),
      tables: {},
      schema: '',
      metadata: {
        totalRecords: 0,
        tableCount: 0,
        backupSize: ''
      }
    };

    console.log('📊 Backing up User table...');
    const users = await prisma.user.findMany();
    backup.tables.users = users;
    console.log(`✅ Users: ${users.length} records`);

    console.log('📚 Backing up Course table...');
    const courses = await prisma.course.findMany({
      include: {
        category: true,
        chapters: {
          include: {
            muxData: true
          }
        },
        attachments: true,
        purchases: true
      }
    });
    backup.tables.courses = courses;
    console.log(`✅ Courses: ${courses.length} records`);

    console.log('📂 Backing up Category table...');
    const categories = await prisma.category.findMany({
      include: {
        courses: true
      }
    });
    backup.tables.categories = categories;
    console.log(`✅ Categories: ${categories.length} records`);

    console.log('📖 Backing up Chapter table...');
    const chapters = await prisma.chapter.findMany({
      include: {
        muxData: true,
        userProgress: true
      }
    });
    backup.tables.chapters = chapters;
    console.log(`✅ Chapters: ${chapters.length} records`);

    console.log('🛒 Backing up Purchase table...');
    const purchases = await prisma.purchase.findMany();
    backup.tables.purchases = purchases;
    console.log(`✅ Purchases: ${purchases.length} records`);

    console.log('💳 Backing up Subscription table...');
    const subscriptions = await prisma.subscription.findMany();
    backup.tables.subscriptions = subscriptions;
    console.log(`✅ Subscriptions: ${subscriptions.length} records`);

    console.log('📈 Backing up UserProgress table...');
    const userProgress = await prisma.userProgress.findMany();
    backup.tables.userProgress = userProgress;
    console.log(`✅ User Progress: ${userProgress.length} records`);

    console.log('🎥 Backing up MuxData table...');
    const muxData = await prisma.muxData.findMany();
    backup.tables.muxData = muxData;
    console.log(`✅ Mux Data: ${muxData.length} records`);

    console.log('📎 Backing up Attachment table...');
    const attachments = await prisma.attachment.findMany();
    backup.tables.attachments = attachments;
    console.log(`✅ Attachments: ${attachments.length} records`);

    // Calculate metadata
    backup.metadata.totalRecords = Object.values(backup.tables).reduce((sum, table) => sum + table.length, 0);
    backup.metadata.tableCount = Object.keys(backup.tables).length;

    // Save backup to file
    const backupFileName = `database-backup-${timestamp}.json`;
    const backupFilePath = path.join(backupDir, backupFileName);
    
    const backupJson = JSON.stringify(backup, null, 2);
    fs.writeFileSync(backupFilePath, backupJson);
    
    backup.metadata.backupSize = `${(backupJson.length / 1024 / 1024).toFixed(2)} MB`;

    // Create a summary file
    const summaryFileName = `backup-summary-${timestamp}.md`;
    const summaryFilePath = path.join(backupDir, summaryFileName);
    
    const summary = `# Database Backup Summary

**Backup Date:** ${backup.timestamp}
**Backup File:** ${backupFileName}
**Total Records:** ${backup.metadata.totalRecords}
**Tables Backed Up:** ${backup.metadata.tableCount}
**Backup Size:** ${backup.metadata.backupSize}

## Table Details:
${Object.entries(backup.tables).map(([table, data]) => `- **${table}**: ${data.length} records`).join('\n')}

## Files Created:
- \`${backupFileName}\` - Full database backup
- \`${summaryFileName}\` - This summary file

## Restore Instructions:
To restore this backup, use the restore script:
\`\`\`bash
npm run restore-backup ${backupFileName}
\`\`\`
`;

    fs.writeFileSync(summaryFilePath, summary);

    console.log('\n🎉 Database backup completed successfully!');
    console.log(`📁 Backup saved to: ${backupFilePath}`);
    console.log(`📋 Summary saved to: ${summaryFilePath}`);
    console.log(`📊 Total records backed up: ${backup.metadata.totalRecords}`);
    console.log(`💾 Backup size: ${backup.metadata.backupSize}`);

    return {
      backupFile: backupFilePath,
      summaryFile: summaryFilePath,
      metadata: backup.metadata
    };

  } catch (error) {
    console.error('❌ Database backup failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run backup if called directly
if (require.main === module) {
  createDatabaseBackup()
    .then(() => {
      console.log('✅ Backup process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Backup process failed:', error);
      process.exit(1);
    });
}

module.exports = { createDatabaseBackup };
