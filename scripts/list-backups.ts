const fs = require('fs');
const path = require('path');

function listBackups() {
  console.log('📋 Available Database Backups\n');
  
  const backupDir = path.join(process.cwd(), 'backups');
  
  if (!fs.existsSync(backupDir)) {
    console.log('❌ No backups directory found');
    return;
  }

  const files = fs.readdirSync(backupDir);
  const backupFiles = files.filter((file: string) => file.startsWith('database-backup-') && file.endsWith('.json'));
  const summaryFiles = files.filter((file: string) => file.startsWith('backup-summary-') && file.endsWith('.md'));

  if (backupFiles.length === 0) {
    console.log('❌ No backup files found');
    return;
  }

  console.log(`Found ${backupFiles.length} backup(s):\n`);

  backupFiles.sort().reverse().forEach((file: string, index: number) => {
    const filePath = path.join(backupDir, file);
    const stats = fs.statSync(filePath);
    const size = (stats.size / 1024 / 1024).toFixed(2);
    
    // Extract timestamp from filename
    const timestamp = file.replace('database-backup-', '').replace('.json', '');
    const date = new Date(timestamp.replace(/-/g, ':').replace(/T/, 'T').replace(/Z$/, 'Z'));
    
    console.log(`${index + 1}. 📁 ${file}`);
    console.log(`   📅 Created: ${date.toLocaleString()}`);
    console.log(`   💾 Size: ${size} MB`);
    console.log(`   🔄 Restore: npm run restore-backup ${file}`);
    console.log('');
  });

  if (summaryFiles.length > 0) {
    console.log('📋 Summary files available:');
    summaryFiles.sort().reverse().forEach((file: string) => {
      console.log(`   - ${file}`);
    });
  }
}

// Run if called directly
if (require.main === module) {
  listBackups();
}

module.exports = { listBackups };
