require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Source database (current production)
const sourceDb = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })),
});

interface SupabaseExport {
  timestamp: string;
  sourceProject: string;
  targetProject: string;
  schema: {
    tables: any[];
  };
  data: {
    [tableName: string]: any[];
  };
  metadata: {
    totalRecords: number;
    tableCount: number;
    exportSize: string;
  };
}

async function exportForSupabaseDuplication() {
  console.log('🚀 Starting Supabase database export...');
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const exportDir = path.join(process.cwd(), 'supabase-exports');
  
  // Create exports directory if it doesn't exist
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }

  try {
    const exportData: SupabaseExport = {
      timestamp: new Date().toISOString(),
      sourceProject: 'wwjtdsbniynpiciqpbng',
      targetProject: 'emwcwtaulvnbovodsidn',
      schema: { tables: [] },
      data: {},
      metadata: {
        totalRecords: 0,
        tableCount: 0,
        exportSize: ''
      }
    };

    console.log('👥 Exporting Users...');
    const users = await sourceDb.user.findMany();
    exportData.data.users = users;
    console.log(`✅ Users: ${users.length} records`);

    console.log('📂 Exporting Categories...');
    const categories = await sourceDb.category.findMany();
    exportData.data.categories = categories;
    console.log(`✅ Categories: ${categories.length} records`);

    console.log('📚 Exporting Courses...');
    const courses = await sourceDb.course.findMany({
      include: {
        category: true,
        chapters: true,
        attachments: true,
        purchases: true
      }
    });
    exportData.data.courses = courses;
    console.log(`✅ Courses: ${courses.length} records`);

    console.log('📖 Exporting Chapters...');
    const chapters = await sourceDb.chapter.findMany({
      include: {
        muxData: true,
        userProgress: true
      }
    });
    exportData.data.chapters = chapters;
    console.log(`✅ Chapters: ${chapters.length} records`);

    console.log('❓ Exporting Questions...');
    const questions = await sourceDb.question.findMany();
    exportData.data.questions = questions;
    console.log(`✅ Questions: ${questions.length} records`);

    console.log('💳 Exporting Subscriptions...');
    const subscriptions = await sourceDb.subscription.findMany();
    exportData.data.subscriptions = subscriptions;
    console.log(`✅ Subscriptions: ${subscriptions.length} records`);

    console.log('📈 Exporting UserProgress...');
    const userProgress = await sourceDb.userProgress.findMany();
    exportData.data.userProgress = userProgress;
    console.log(`✅ User Progress: ${userProgress.length} records`);

    console.log('📊 Exporting CourseProgress...');
    const courseProgress = await sourceDb.courseProgress.findMany();
    exportData.data.courseProgress = courseProgress;
    console.log(`✅ Course Progress: ${courseProgress.length} records`);

    console.log('🛒 Exporting Purchases...');
    const purchases = await sourceDb.purchase.findMany();
    exportData.data.purchases = purchases;
    console.log(`✅ Purchases: ${purchases.length} records`);

    console.log('📎 Exporting Attachments...');
    const attachments = await sourceDb.attachment.findMany();
    exportData.data.attachments = attachments;
    console.log(`✅ Attachments: ${attachments.length} records`);

    console.log('🎥 Exporting MuxData...');
    const muxData = await sourceDb.muxData.findMany();
    exportData.data.muxData = muxData;
    console.log(`✅ Mux Data: ${muxData.length} records`);

    console.log('📊 Exporting Analytics...');
    const analytics = await sourceDb.analytics.findMany();
    exportData.data.analytics = analytics;
    console.log(`✅ Analytics: ${analytics.length} records`);

    // Calculate metadata
    exportData.metadata.totalRecords = Object.values(exportData.data).reduce((sum, table) => sum + table.length, 0);
    exportData.metadata.tableCount = Object.keys(exportData.data).length;

    // Save export to file
    const exportFileName = `supabase-export-${timestamp}.json`;
    const exportFilePath = path.join(exportDir, exportFileName);
    
    const exportJson = JSON.stringify(exportData, null, 2);
    fs.writeFileSync(exportFilePath, exportJson);
    
    exportData.metadata.exportSize = `${(exportJson.length / 1024 / 1024).toFixed(2)} MB`;

    // Create SQL migration file for schema
    const sqlFileName = `schema-migration-${timestamp}.sql`;
    const sqlFilePath = path.join(exportDir, sqlFileName);
    
    const schemaSql = `-- Supabase Schema Migration
-- Source: wwjtdsbniynpiciqpbng
-- Target: emwcwtaulvnbovodsidn
-- Generated: ${exportData.timestamp}

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- This file should be run after Prisma migration
-- The schema will be created by Prisma, this is for reference
`;
    
    fs.writeFileSync(sqlFilePath, schemaSql);

    // Create summary
    const summaryFileName = `export-summary-${timestamp}.md`;
    const summaryFilePath = path.join(exportDir, summaryFileName);
    
    const summary = `# Supabase Database Export Summary

**Export Date:** ${exportData.timestamp}
**Source Project:** ${exportData.sourceProject} (DreamPath Production)
**Target Project:** ${exportData.targetProject} (DreamPath Dev Copy)
**Total Records:** ${exportData.metadata.totalRecords}
**Tables Exported:** ${exportData.metadata.tableCount}
**Export Size:** ${exportData.metadata.exportSize}

## Table Details:
${Object.entries(exportData.data).map(([table, data]) => `- **${table}**: ${data.length} records`).join('\n')}

## Files Created:
- \`${exportFileName}\` - Complete data export
- \`${sqlFileName}\` - Schema migration reference
- \`${summaryFileName}\` - This summary file

## Next Steps:
1. Update .env with new Supabase project details
2. Run Prisma migration on new project
3. Import data using the export file

## New Project Details:
- **Project ID:** emwcwtaulvnbovodsidn
- **Project URL:** https://emwcwtaulvnbovodsidn.supabase.co
- **Region:** eu-central-1
`;

    fs.writeFileSync(summaryFilePath, summary);

    console.log('\n🎉 Supabase export completed successfully!');
    console.log(`📁 Export saved to: ${exportFilePath}`);
    console.log(`📋 Summary saved to: ${summaryFilePath}`);
    console.log(`📊 Total records exported: ${exportData.metadata.totalRecords}`);
    console.log(`💾 Export size: ${exportData.metadata.exportSize}`);

    return {
      exportFile: exportFilePath,
      summaryFile: summaryFilePath,
      metadata: exportData.metadata,
      targetProject: exportData.targetProject
    };

  } catch (error) {
    console.error('❌ Supabase export failed:', error);
    throw error;
  } finally {
    await sourceDb.$disconnect();
  }
}

// Run export if called directly
if (require.main === module) {
  exportForSupabaseDuplication()
    .then((result) => {
      console.log('✅ Export process completed');
      console.log(`🎯 Target project: ${result.targetProject}`);
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Export process failed:', error);
      process.exit(1);
    });
}

module.exports = { exportForSupabaseDuplication };
